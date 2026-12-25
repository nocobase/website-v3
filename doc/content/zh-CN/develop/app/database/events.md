---
title: 数据变更事件
metaDescription: "使用 connection.onRepositoryMutation 订阅 NocoBase 3 Repository 行级变更事件（含嵌套关联写入）：生命周期注册、inTransaction 与 afterCommit 事务语义、批量写策略诊断、meta 与 values 及多节点部署边界。"
---

一次 Repository 写入可能同时修改主记录、关联目标记录与多对多中间表。`connection.onRepositoryMutation()` 让关心特定 Collection 的模块集中订阅这些行级变更，无需在每个写入点手动埋点通知。如果只需在单个已知写入点提交后做收尾，优先使用更轻量的 [事务 `afterCommit`](transactions.md)。

## 订阅变更与事件结构

### 注册、选项与生命周期管理

在应用或插件中，通常在 [服务提供者](../server/services-and-container.md) 的 `boot()` 或 `ready()` 解析 `databaseManagerToken` 注册订阅，并在 `shutdown()` 调用返回的退订函数释放监听器：

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const database = this.app.container.resolve(databaseManagerToken);

    this.off = database.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

订阅选项说明：

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `collections` | 必填 | 非空逻辑 Collection 名数组；任意一项在本次调用中被触及即匹配 |
| `id` | 无 | 诊断标识，出现在 `explainRepositoryEvents()` 结果与错误回调上下文中 |
| `keys` | `true` | 批量写是否需要行级键；仅需知道「某表变了」时设为 `false` 可避免加锁开销 |
| `values` | `false` | 是否在 `created`/`updated` 变更中附带本次规范化逻辑写入值（含敏感字段风险，按需开启） |

订阅作用域与校验规则：

- **连接共享**：订阅注册表挂在根连接上，该连接派生的事务连接和 `withPolicies()` 连接共享同一组订阅（即使通过事务连接注册也会观测整个根连接）；不同命名连接彼此独立。受限数据库 `restrict()` 不暴露 `onRepositoryMutation()`。
- **参数校验**：`collections` 为空或包含空字符串，或 `inTransaction` 与 `afterCommit` 均未提供时，`onRepositoryMutation()` 会同步抛出 `TypeError`。
- **零侵入开销**：没有任何匹配订阅时，Repository 写入路径保持原样，不记录变更也不改变 SQL 执行方式。

### 事件对象与行级变更

对 `orders` 执行一次单行更新：

```ts
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'paid' },
});
```

`afterCommit` 收到包含单个事件的数组：

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

事件字段与记录规则：

- **公共字段**：`operationId` 为本次调用唯一 ID；`parentOperationId` 仅在监听器内发起连锁写入时出现；`collection` 为调用入口的根 Collection；`operation` 为 7 个写方法之一（`createOne`、`createMany`、`updateOne`、`upsertOne`、`updateMany`、`deleteOne`、`deleteMany`）；`scope` 标明写入发生在调用方显式事务（`'transaction'`）还是 Repository 隐式事务或单语句（`'connection'`）。
- **两种粒度**：`granularity === 'rows'` 时携带 `changes: RowChange[]`；`granularity === 'count'` 时仅携带受影响行数 `count`。访问 `event.changes` 前必须先判断 `event.granularity === 'rows'`。
- **`key` 与 `fields`**：`key` 取自 Collection 的主键或首个全非空、非部分唯一约束；`fields` 列出本次写入的逻辑字段名（即使新值与旧值相同也会包含；若启用乐观锁，递增的版本字段也会列入 `fields`）；`deleted` 变更不含 `fields` 和 `values`。
- **同行合并与竞态收敛**：单次调用对同一 `(collection, key)` 的多次写入会合并报告——先建后改报 `created` 并合并 `fields`/`values`，先建后删不报告，先改后删报 `deleted`。`upsertOne` 在并发插入冲突时回滚内部 savepoint 转走更新路径，只报告最终的 `updated`，不会误报失败的 `created`。

### 嵌套关联写入的事件映射

一次单行写入同时操作多个关联时，所有受影响的行都会汇总到同一个事件的 `changes` 数组中：

```ts
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: {
    customer: { connect: { id: 'cust-2' } },
    items: {
      create: { id: 'item-9', sku: 'BOOK-01', quantity: 1 },
      disconnect: { id: 'item-2' },
      update: {
        filter: { id: 'item-1' },
        values: { quantity: { increment: 1 } },
      },
    },
    tags: { connect: [{ id: 'tag-vip' }] },
  },
});
```

实际收到的 `changes`（`collection` 仍为根表 `"orders"`）：

```json
[
  {
    "collection": "orders",
    "kind": "updated",
    "key": { "id": "order-1" },
    "fields": ["customerId"]
  },
  {
    "collection": "orderItems",
    "kind": "created",
    "key": { "id": "item-9" },
    "fields": ["id", "sku", "quantity", "orderId"]
  },
  {
    "collection": "orderItems",
    "kind": "updated",
    "key": { "id": "item-2" },
    "fields": ["orderId"]
  },
  {
    "collection": "orderItems",
    "kind": "updated",
    "key": { "id": "item-1" },
    "fields": ["quantity"]
  },
  {
    "collection": "orderTags",
    "kind": "created",
    "key": { "orderId": "order-1", "tagId": "tag-vip" },
    "fields": ["orderId", "tagId"]
  }
]
```

不同关系操作的事件映射：

| 关系类型 | 关联操作 | 事件中的 `RowChange` |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | 源表外键字段记为 `updated`（不触及目标表） |
| `belongsTo` | `create` / `delete` | 目标表记为 `created` / `deleted`，源表外键字段记为 `updated` |
| `hasOne` / `hasMany` | `create` / `delete` | 目标表记为 `created` / `deleted` |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | 目标表外键字段记为 `updated` |
| `belongsToMany` | `connect` / `create` | 中间表行记为 `created`（已有关系更新负载字段记为 `updated`）；`create` 另附目标表 `created` |
| `belongsToMany` | `disconnect` / `set` 移除 | 中间表行记为 `deleted` |
| `belongsToMany` | `delete` | 目标表行及关联的中间表行均记为 `deleted` |

> [!NOTE]
> - **中间表主键规则**：多对多中间表的 `key` 一律由两侧外键组成（如 `{ orderId, tagId }`），无论中间表是否定义了独立主键。
> - **订阅命中规则**：系统按「根 Collection + `changes` 中实际被写到的所有 Collection」匹配订阅。仅修改嵌套行（例如只给订单加标签）仍会命中订阅了 `orders` 的监听器；但 `customer: { connect }` 只改 `orders.customerId`、未写 `customers`，不会触发只订阅 `customers` 的监听器。同理，关心订单标签关联变化应订阅中间表 `orderTags`，且监听器应自行按 `change.collection` 过滤只关心的表。

## 执行阶段与事务语义

### inTransaction 与 afterCommit

注册订阅时至少提供 `inTransaction` 或 `afterCommit` 之一。同一阶段内的多个订阅按注册顺序依次 `await` 执行：

| 阶段 | 触发时机与参数 | 抛错后果 | 适用场景 |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | 本次调用写入完成后、事务结束前；收到单个事件与**当前事务连接** | 立即中止后续监听器，撤回本次 `afterCommit`，调用 reject | 同事务写审计行、派生表、Outbox 记录，或做写后不变量校验 |
| `afterCommit(events, rootConn)` | 最外层事务提交后；收到该事务内匹配的全部事件数组与**根连接** | 不回滚已提交数据，不影响其他订阅，交给 `onRepositoryEventError` | 清理共享缓存、投递后台任务、推送实时通知 |

在 `inTransaction` 中可以与业务写入同事务落库，也可以检查写入后的状态并抛错回滚：

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // 写后不变量校验：仍有未发货明细时拒绝删除订单
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(
              `Order ${String(change.key.id)} still has pending items.`,
            );
          }
        }
      }

      // 与业务写入同一事务记录审计行
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` 刻意不提供 `before` 阶段或可改写 `values` 的事件钩子：字段默认值、类型编解码与写入白名单由 Collection 定义与 [权限策略](repositories.md#绑定权限策略与写入白名单) 负责；需要拒绝某次写入时，在 `inTransaction` 中检查写后状态并抛错即可，这样无论单行删除、批量 `deleteMany` 还是通过父表嵌套删除都无法绕过规则。

需要在提交后通知外部系统或触发异步任务时使用 `afterCommit`。同一个外层事务中的多次写入会合并为一次调用，传入按发生顺序排列的 `events` 数组：

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') {
            ids.add(String(change.key.id));
          }
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### 事务回滚、保存点与错误处理

- **整体回滚**：外层事务回滚时，`afterCommit` 不会收到任何事件；无调用方事务时，Repository 为单行写、需要行键的批量写以及含 `inTransaction` 监听器的调用自动开启隐式事务，`inTransaction` 抛错会直接回滚该隐式事务。
- **保存点局部丢弃**：嵌套 `connection.transaction()` 形成的 savepoint 回滚时，仅丢弃该 savepoint 内产生的事件，外层其余写入的事件仍在最外层提交后正常投递。
- **显式事务内不要吞掉 `inTransaction` 错误**：调用方持有事务时，Repository 复用当前事务而不会为每次写操作自动建 savepoint。若调用方用 `try / catch` 捕获 `inTransaction` 异常并继续提交，已执行的 SQL 仍会提交而该调用的 `afterCommit` 已被撤回。确需「某步失败但不影响外层提交」时，必须用嵌套 `connection.transaction()` 显式包一层 savepoint：

```ts
await database.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'confirmed' },
  });

  // 用 savepoint 隔离可选步骤，失败时自动回滚该步骤并丢弃其事件
  await tx
    .transaction((savepoint) =>
      savepoint.repository('orderItems').createOne({
        values: { orderId, sku: 'GIFT-01', quantity: 1 },
      }),
    )
    .catch((error) => logger.warn({ error }, 'Optional gift item skipped.'));
});
```

- **`afterCommit` 耗时与异常处理**：`database.transaction()` 会等待全部 `afterCommit` 监听器完成后才 resolve，耗时操作应交给 [后台任务](../server/jobs.md)。`afterCommit` 抛错不会影响已提交数据或其他订阅，错误交给连接配置 `onRepositoryEventError(error, { subscriptionId, operationIds })`；未配置时发出 `code` 为 `REPOSITORY_EVENT_LISTENER_FAILED` 的进程警告（原始错误位于 `cause`）。即使 `onRepositoryEventError` 自身抛错，也会与原错误合并为 `AggregateError` 警告，不会把已提交的写入变成失败调用。

在 `server/config/database.ts` 中可统一配置错误回调与递归上限：

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        repositoryEventMaxDepth: 8,
        onRepositoryEventError(error, { subscriptionId, operationIds }) {
          console.error(
            'Repository event listener failed:',
            subscriptionId,
            operationIds,
            error,
          );
        },
      },
    },
  }),
  { env: connectionEnvironment('main') },
);
```

### 权限作用域与递归深度防护

- **策略连接下的观测与权限边界**：通过 `connection.withPolicies()` 或 `connection.restrict()` 发起的写入同样会触发事件。监听器收到的第二个参数连接（`inTransaction` 中的 `tx` 与 `afterCommit` 中的 `rootConn`）本身**不带调用方的策略限制**；如果监听器内的写入需要受权限约束，调用 `tx.restrict(policies, principal)` 或 `tx.withPolicies(policies, principal)` 即可。
- **链路追踪与递归上限**：`inTransaction` 与 `afterCommit` 拿到的连接都经过包装，经它（以及它派生的 `restrict()`、`withPolicies()`、嵌套 `transaction()`）发起的新写入都会自动携带 `parentOperationId` 并累计嵌套深度（`afterCommit` 批量事件以批次最后一条的 `operationId` 为父 ID、批次最大深度加一为新深度）。
- **防止循环触发**：当两张表的监听器互相写入对方并超过 `repositoryEventMaxDepth`（默认 `8`）时，写入在执行前即被拒绝并抛出 `RepositoryError`（错误码 `REPOSITORY_EVENT_RECURSION`）。在 `inTransaction` 中超限会触发当前事务回滚；在 `afterCommit` 中超限不会影响已返回的主调用，超限的那次写入失败并交给 `onRepositoryEventError`。

> [!TIP]
> 监听器内再次写库时，务必使用回调参数传入的 `tx` 或 `rootConn`，而不要绕开它直接用外层 `database.repository(...)`，否则会丢失 `parentOperationId` 链路与递归防护；同时注意 `afterCommit` 执行时原事务已结束，不可复用外层已结束的事务连接。

## 批量写策略与执行诊断

### 执行路径与粒度规则

单行写（`createOne`、`updateOne`、`upsertOne`、`deleteOne`）天然已知行键，执行策略始终为 `unchanged`、粒度为 `rows`。批量写（`updateMany`、`deleteMany`、`createMany`）的执行路径由三个因素共同决定：匹配订阅的 `keys` 设置、Collection 是否具备可靠行标识（主键，或所有字段均 `nullable: false` 的非部分唯一约束），以及调用本身是否因传了 `select` 或权限作用域检查而需要取键：

| 操作与条件 | 执行策略（`strategy`） | 事件粒度 | 隐式事务 |
| --- | --- | --- | --- |
| 无匹配订阅 | `unchanged` | `none` | 单行写开启；普通批量写不开 |
| 单行写（有匹配订阅） | `unchanged` | `rows` | 开启 |
| 批量写，且所有订阅均 `keys: false`（或表无可靠行标识），且未传 `select` | `single-statement` | `count` | 仅存在 `inTransaction` 时开启；仅 `afterCommit` 时单语句直出 |
| `updateMany` / `deleteMany`，任一订阅 `keys: true` 且表有行标识 | `lock-then-write-by-key` | `rows` | 开启（先 `SELECT ... FOR UPDATE` 锁行取键，每批最多 200 键写入） |
| `createMany`，任一订阅 `keys: true` 且表有行标识，且每行均显式传入完整标识键 | 保持单条批量 `INSERT` | `rows` | 开启 |
| `createMany`，任一订阅 `keys: true` 且表有行标识，由数据库生成主键 | `insert-returning` 或 `insert-per-row` | `rows` | 开启（方言支持多行 `RETURNING` 走前者，当前为 SQLite；其余走逐行插入） |

两条容易忽略的联动规则：

- 只要同一 Collection 上**任意一个**匹配订阅使用默认的 `keys: true`，或者调用传了 `select` 返回记录，批量写就会走取键路径，所有匹配订阅（包括声明 `keys: false` 的订阅）都会收到 `granularity: 'rows'`。
- 仅需「表有变化就整体失效缓存」时，显式声明 `keys: false` 可避免大批量更新时的行锁与分批写入开销：

```ts
database.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

### 使用 explainRepositoryEvents 诊断

上线前或排查批量写性能时，可用 `await connection.explainRepositoryEvents()` 预先查看指定表和写操作在当前订阅集合下会走哪条执行路径（若 Collection 不存在则抛出 `COLLECTION_NOT_FOUND`）：

```ts
const plan = await database.connection('main').explainRepositoryEvents({
  collection: 'orderItems',
  operation: 'updateMany',
});
```

典型返回结果：

```json
{
  "subscriptions": [
    {
      "id": "order-search-sync",
      "keys": true,
      "values": false,
      "phases": ["afterCommit"]
    },
    {
      "id": "order-items-cache",
      "keys": false,
      "values": false,
      "phases": ["afterCommit"]
    }
  ],
  "strategy": "lock-then-write-by-key",
  "granularity": "rows",
  "implicitTransaction": true
}
```

## 透传上下文与写入值

### 使用 meta 传递业务上下文

事件本身不包含「谁触发了这次写入」等业务上下文。需要审计操作者、来源请求或业务原因时，用 `defineRepositoryEventMeta<T>(namespace)` 定义带类型的命名空间句柄，在写方法通过 `meta` 数组传入，在监听器用 `.read(event)` 读取：

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// 通常定义在共享模块，不同插件使用各自命名空间互不冲突
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// 写入点传入
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Customer request' })],
});

// 监听器读取（类型自动推断为 { actorId: string; reason?: string } | undefined）
database.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

使用 `meta` 的注意事项：

- **覆盖嵌套写入，不跨监听器继承**：单次调用传的 `meta` 会随整个事件传给该调用触及的全部嵌套变更，但监听器自己发起的新写入**不会**自动继承 `meta`；需要延续时应显式再次传入 `meta: [auditMeta(audit)]`。
- **与 `context` 的区别**：Repository 选项里的 `context` 仅用于 Filter 与 Values 中变量求值，不会进入事件；`meta` 仅面向事件监听器，不影响写什么或权限判定。
- **格式校验**：传入未经句柄构造的普通对象，或在单次调用中重复传入同一个命名空间，都会在执行写入前抛出 `RepositoryError`（错误码 `INVALID_MUTATION`）。

### 按需开启 values 与边界

默认情况下 `RowChange` 只包含被写入的字段名（`fields`），不携带写入值。确需判断写入内容时，在订阅选项中开启 `values: true`：

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

此时该订阅收到的变更会附带 `values`（例如 `{ "status": "paid" }`）。开启前务必清楚以下边界：

- **按订阅隔离**：即使同一表上有其他订阅开启了 `values: true`，未开启 `values: true` 的订阅收到的事件仍会自动剔除 `values`，不会意外暴露数据。
- **只含本次规范化写入值**：`values` 不是修改前快照，不能对比「从什么改成了什么」；也不包含数据库自动生成的默认值、触发器改写值或递增后的乐观锁版本号（版本号仅出现在 `fields` 中）。
- **原子数值运算差异**：对 `{ increment: 2 }` 等原子运算，单行写（含嵌套单行更新）会回读并在 `values` 中给出运算后的新值；批量 `updateMany` 不会逐行回读，因此 `fields` 包含该字段名，但 `values` 中会省略该字段。
- **敏感字段风险**：`values: true` 会将本次写入的密码哈希、令牌等字段原样带入事件。尽量少开 `values: true`；需要写后完整且可控的字段视图时，优先在 `inTransaction` 中按 `change.key` 定向回读。

## 使用边界与多节点部署

### 不会触发事件的写入

| 写入方式 | 不触发原因 | 应对方式 |
| --- | --- | --- |
| `connection.query`、`connection.client()`、`upsertPhysicalRow()` | 绕过 Repository 写入层 | 需要触发事件时改用 Repository 写方法 |
| 数据库外键 `ON DELETE CASCADE` / `SET NULL` 级联变更的子表行 | 由数据库引擎内部执行，`@nocobase/db` 不可见 | 需要监听子行删除时，在 Repository 层显式删除子记录（被 `deleteMany` 直接锁定的本表行仍会报告） |
| [数据库迁移](migrations.md) 与 [初始化数据](seeds.md) 中的全部写入（含 `context.repository()`） | 任务执行期间应用服务可能尚未就绪，事件被强制静默（无论 `transaction` 为 `true` 或 `false`），也不暴露 `afterCommit` | 所需派生数据在 Seed 中显式写出，或提供应用启动后的重建任务 |
| 嵌套解除没有行标识的目标表关联（如无主键表上的 `set: []`） | 无法按键追踪受影响行，SQL 照常执行但变更不入 `changes` | 需要事件追踪的 Collection 应定义主键或全非空唯一键 |
| 未改动任何行或执行失败的调用（如 `updateMany` 命中 0 行、`RECORD_NOT_FOUND`、`VERSION_CONFLICT`） | 没有产生实际行变更 | 正常行为 |
| 其他 Node.js 进程或外部工具对同一数据库的写入 | 事件仅在执行写入的当前进程内投递 | 见下方多节点部署说明 |

### 多节点部署与可靠性选择

Repository 变更事件只在**执行该次写入的当前进程内**投递，既不跨进程广播也不持久化。多节点部署下按监听器动作区分是否成立：

| 监听器做的事 | 多节点下 | 说明 |
| --- | --- | --- |
| `inTransaction` 写审计表、汇总表或 Outbox 表 | 正确 | 与业务数据原子写入同一共享数据库 |
| `afterCommit` 投递 [后台任务](../server/jobs.md) | 正确（尽力投递） | 任务由共享队列消费一次；若要求进程崩溃也不丢消息，改在 `inTransaction` 写 Outbox 表再由后台任务补偿 |
| `afterCommit` 清理共享 [缓存](../server/cache.md)（如 Redis） | 正确 | 缓存本身跨节点共享，且配合 `keys: false` 无锁行开销 |
| `afterCommit` 推送 [实时推送](../server/realtime.md) | 视部署方式 | 当实时服务自身配置跨节点分发时可触达所有在线客户端 |
| `afterCommit` 清理进程内内存缓存 | 错误 | 仅执行写入的节点生效，其余节点仍持有旧缓存；应改用共享缓存 |

## 验证与测试

在隔离的真实测试数据库中重点验证以下行为（测试组织方式见 [测试](../testing.md)）：

- **事务与回滚**：`inTransaction` 抛错时主写入与关联写入完整回滚且不触发 `afterCommit`；嵌套 `transaction()` savepoint 回滚仅丢弃内部事件；同一显式事务内多次写操作在提交后合并为一次 `afterCommit` 批次。
- **嵌套写入与过滤**：验证 `belongsTo`、`hasMany`、`belongsToMany` 产出的 `changes` 与中间表 `key` 是否符合预期。
- **批量策略与诊断**：使用 `explainRepositoryEvents()` 确认高流量表上的只读通知订阅保持 `single-statement` 与 `count`，未意外引入行锁。
- **递归上限与错误回调**：测试 `afterCommit` 异常进入 `onRepositoryEventError` 而不影响主调用，且监听器连锁写入超过 `repositoryEventMaxDepth` 时按预期以 `REPOSITORY_EVENT_RECURSION` 中断。

```ts
import { afterEach, describe, expect, it } from 'vitest';

describe('order mutation events', () => {
  const disposers: Array<() => void> = [];

  afterEach(() => {
    for (const off of disposers.splice(0)) off();
  });

  it('batches committed events and rolls back when inTransaction throws', async () => {
    const batches: number[] = [];
    disposers.push(
      connection.onRepositoryMutation(
        { id: 'order-batch-test', collections: ['orders'] },
        {
          afterCommit: (events) => {
            batches.push(events.length);
          },
        },
      ),
    );

    await database.transaction(async (tx) => {
      await tx.repository('orders').createOne({ values: { id: 'o-1', status: 'draft' } });
      await tx.repository('orders').updateOne({
        filter: { id: 'o-1' },
        values: { status: 'paid' },
      });
    });

    expect(batches).toEqual([2]);

    const plan = await connection.explainRepositoryEvents({
      collection: 'orders',
      operation: 'updateMany',
    });
    expect(plan.strategy).toBe('lock-then-write-by-key');
  });
});
```
