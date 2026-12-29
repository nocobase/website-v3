---
title: 数据变更事件
metaDescription: "使用 connection.onRepositoryMutation 订阅 NocoBase 3 Repository 行级变更事件（含嵌套关联写入）：生命周期注册、inTransaction 与 afterCommit 事务语义、keys: false 批量写优化、meta 与 values 透传及多节点部署边界。"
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
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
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
| `collections` | 必填 | 非空逻辑 Collection 名数组，任一项被触及即触发 |
| `id` | 无 | 诊断标识，出现在错误回调上下文与 `explainRepositoryEvents()` 结果中 |
| `keys` | `true` | 批量写是否需要行级键；仅需知道「某表变了」时设为 `false` 可避免锁行开销 |
| `values` | `false` | 是否在 `created` / `updated` 变更中附带本次规范化逻辑写入值（注意敏感字段风险，按需开启） |

订阅挂在根连接上，该连接派生的事务连接和 `withPolicies()` 连接共享同一组订阅，不同命名连接彼此独立（受限句柄 `restrict()` 不暴露 `onRepositoryMutation()`）。当表上没有任何匹配订阅时，Repository 写入零额外开销。

### 事件对象与行级变更

对 `orders` 执行一次单行更新（`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`），`afterCommit` 收到的事件数组结构如下：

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

- **公共字段**：`operationId` 为本次调用唯一 ID（监听器内发起连锁写入时会额外携带 `parentOperationId`）；`collection` 为调用入口的根表；`operation` 为触发的 Repository 写方法名；`scope` 标明写入发生在显式事务（`'transaction'`）还是单次隐式调用（`'connection'`）。
- **两种粒度**：`granularity === 'rows'` 时携带 `changes: RowChange[]`；`granularity === 'count'` 时仅携带受影响行数 `count`。访问 `event.changes` 前应先判断 `event.granularity === 'rows'`。
- **`key` 与 `fields`**：`key` 取自表的主键或首个全非空唯一约束；`fields` 列出本次写入的逻辑字段名（启用乐观锁时版本字段也会列入）；`deleted` 变更不含 `fields` 和 `values`。

### 嵌套关联写入的事件映射

一次单行写入同时操作多个关联时，所有受影响的主表、子表与中间表行都会汇总到同一个事件的 `changes` 数组中：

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
> - **多对多中间表 `key` 规则**：中间表的 `key` 一律由两侧外键组成（如 `{ orderId, tagId }`），无论中间表是否定义了独立主键。
> - **订阅命中与过滤**：系统按「根表 + `changes` 中实际被写到的所有表」匹配订阅。例如 `customer: { connect }` 只改 `orders.customerId`、未写 `customers`，不会触发只订阅 `customers` 的监听器；关心订单标签关联变化应订阅中间表 `orderTags`，且监听器应按 `change.collection` 过滤只关心的表。

## `inTransaction` 与 `afterCommit`

注册订阅时至少提供 `inTransaction` 或 `afterCommit` 之一，同一阶段内的多个订阅按注册顺序依次 `await` 执行：

| 阶段 | 触发时机与参数 | 抛错后果 | 适用场景 |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | 本次调用写入完成后、事务结束前；收到单个事件与**当前事务连接** | 中止后续监听器、撤回本次 `afterCommit` 并回滚事务 | 同事务写审计行、派生表、Outbox 记录，或做写后不变量校验 |
| `afterCommit(events, rootConn)` | 最外层事务提交后；收到该事务内匹配的全部事件数组与**根连接** | 不回滚已提交数据，不影响其他订阅，交给 `onRepositoryEventError` | 清理共享缓存、投递后台任务、推送实时通知 |

### 写后校验、同事务审计与提交后投递

在 `inTransaction` 中可以做写后校验并抛错回滚，或与业务变更同事务写入审计表：

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // 写后校验：仍有未发货明细时拒绝删除订单
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`Order ${String(change.key.id)} still has pending items.`);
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

`@nocobase/db` 刻意不提供 `before` 阶段或可改写 `values` 的事件钩子：默认值、类型编解码与写入白名单由 Collection 定义和 [权限策略](repositories.md#绑定权限策略与写入白名单) 负责；需要拒绝某次写入时，在 `inTransaction` 中检查写后状态并抛错即可，单行删除、批量 `deleteMany` 或父表嵌套删除都无法绕过。

提交后异步通知或入队任务使用 `afterCommit`，同一外层事务内的多次写入会合并为一个有序的 `events` 数组：

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### 事务、权限与防循环规则

- **回滚与 Savepoint**：外层事务回滚时，`afterCommit` 不会触发；嵌套 `tx.transaction()`（Savepoint）回滚时仅丢弃该 Savepoint 内的事件。注意在显式事务内不要用 `try / catch` 吞掉 `inTransaction` 异常并继续提交（已执行的 SQL 仍会提交但 `afterCommit` 已被撤回）；确需隔离可选步骤时，请用嵌套 `tx.transaction()` 包裹 Savepoint。
- **不继承调用方权限策略**：通过 `withPolicies()` 或 `restrict()` 发起的写入也会触发事件，但监听器收到的 `tx` 和 `rootConn` 本身**不带调用方的策略限制**；若监听器内需要受权限约束，主动调用 `tx.withPolicies(...)` 或 `tx.restrict(...)`。
- **防止循环触发**：当两张表的监听器互相写入对方超过嵌套深度上限（默认 `8`）时，写入在执行前会被拒绝并抛出 `REPOSITORY_EVENT_RECURSION`。
- **错误回调与上限配置**：`db.transaction()` 会等待全部 `afterCommit` 完成后再返回，耗时操作请交给 [后台任务](../server/jobs.md)。在 `server/config/database.ts` 的对应连接下可配置递归上限与 `afterCommit` 异常回调：

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Repository event listener failed:', subscriptionId, operationIds, error);
},
```

> [!TIP]
> 监听器内再次写库时，务必使用回调参数传入的 `tx` 或 `rootConn`，不要绕开它直接用外层 `db.repository(...)`，否则会丢失 `parentOperationId` 链路与递归深度防护；同时注意 `afterCommit` 执行时原事务已结束，不可复用原事务连接。

## 批量写优化（`keys: false`）与诊断

单行写天然已知行键，事件粒度始终为 `rows`。而批量写（`updateMany`、`deleteMany`、`createMany`）默认因为订阅 `keys: true` 需要拿到每一行的主键，会对 `updateMany` / `deleteMany` 先锁行取键再分批写入，对数据库自增主键的 `createMany` 也会增加取键开销。

- **仅做表级通知时关闭 `keys`**：如果监听器只关心「某张表变了，需要整体失效缓存」，显式设置 `keys: false` 即可走单语句直出（收到 `granularity: 'count'`），避免锁行开销：

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **同表联动规则**：只要同一张表上**任意一个**匹配订阅保持默认 `keys: true`（或调用传了 `select` 返回记录），该次批量写就会走取键路径，所有匹配订阅都会收到 `granularity: 'rows'`。
- **排查执行路径**：排查批量写性能时，可调用 `await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })`，预先查看当前订阅列表、执行策略（`strategy`）、事件粒度与是否开启隐式事务。

## 透传上下文（`meta`）与写入值（`values`）

### 使用 `meta` 传递业务上下文

事件默认不包含「谁触发了这次写入」或操作原因。需要审计操作者、来源请求等业务上下文时，用 `defineRepositoryEventMeta<T>(namespace)` 定义带类型的命名空间句柄，在写方法传入 `meta` 数组，在监听器用 `.read(event)` 读取：

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// 定义在共享模块，不同插件使用独立命名空间互不冲突
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// 写入点传入
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Customer request' })],
});

// 监听器读取
db.connection('main').onRepositoryMutation(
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

- **覆盖嵌套写入，不跨监听器继承**：单次调用传入的 `meta` 会随整个事件传给该调用触及的全部嵌套变更，但监听器内发起的新写入不会自动继承 `meta`，需要延续时应显式再次传入。
- **与 `context` 的区别**：Repository 选项里的 `context` 仅用于筛选和写入变量求值，不会进入事件；`meta` 仅面向事件监听器，不影响权限判定。

### 按需开启 `values`

默认情况下 `RowChange` 只提供被写入的字段名（`fields`），不含具体值。确需读取本次写入值时，在订阅选项中开启 `values: true`：

```ts
db.connection('main').onRepositoryMutation(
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

开启前注意三条边界：

- **按订阅隔离**：同一张表上未开启 `values: true` 的其他订阅不会收到 `values`。
- **只含本次规范化写入值**：`values` 不是修改前快照，不能直接对比「从什么改成了什么」，也不包含数据库默认值、触发器改写值或递增后的乐观锁版本号。
- **敏感字段风险**：`values: true` 会把本次写入的密码哈希、令牌等字段原样带入事件。尽量少开 `values: true`；需要写后完整且可控的字段视图时，优先在 `inTransaction` 中按 `change.key` 定向回读。

## 使用边界与多节点部署

### 不会触发事件的写入

| 写入方式 | 原因与应对 |
| --- | --- |
| `query` 或底层 `connection.client()` | 绕过 Repository 写入层；需要触发事件时改用 Repository 写方法 |
| 数据库外键 `ON DELETE CASCADE` / `SET NULL` 级联变更的子表行 | 由数据库引擎内部执行，应用层不可见；需要监听子行删除时，在 Repository 层显式删除子记录 |
| [数据库迁移](migrations.md) 与 [初始数据与示例数据](seeds.md) 中的全部写入 | 执行期间业务服务可能尚未就绪，事件被强制静默；派生数据应在迁移或 Seed 中显式写出 |
| 命中 0 行或执行失败的调用（如 `RECORD_NOT_FOUND`、`VERSION_CONFLICT`） | 未产生实际行变更 |
| 其他 Node.js 进程或外部工具对同一数据库的写入 | 事件仅在执行写入的当前进程内投递，见下方多节点说明 |

### 多节点部署与可靠性选择

Repository 变更事件只在**执行该次写入的当前进程内**投递，既不跨进程广播也不持久化。多节点部署下按监听器行为选择正确方案：

| 监听器做的事 | 多节点下 | 说明 |
| --- | --- | --- |
| `inTransaction` 写审计表、汇总表或 Outbox 表 | 正确 | 与业务数据原子写入同一共享数据库 |
| `afterCommit` 投递 [后台任务](../server/jobs.md) | 正确（尽力投递） | 由共享队列消费一次；若要求进程崩溃也不丢消息，改在 `inTransaction` 写 Outbox 表再由后台任务补偿 |
| `afterCommit` 清理共享 [缓存](../server/cache.md)（如 Redis） | 正确 | 缓存本身跨节点共享，且配合 `keys: false` 无锁行开销 |
| `afterCommit` 推送 [实时推送](../server/realtime.md) | 视部署方式 | 当实时服务自身配置跨节点分发时可触达所有在线客户端 |
| `afterCommit` 清理进程内内存缓存 | 错误 | 仅执行写入的节点生效，其余节点仍持有旧缓存；应改用共享缓存 |

## 相关文档

- 数据库事务边界与 `afterCommit` / `afterRollback` 回调：[事务](transactions.md)
- 会触发变更事件的 Repository 写入方法：[使用 Repository 读写数据](repositories.md)
- 将提交后副作用可靠转交给后台任务或事务型消息代理：[后台任务](../server/jobs.md)、[消息代理](../server/message-broker.md)
- 在事务提交后清理共享缓存并向在线客户端推送实时更新：[缓存](../server/cache.md)、[实时通信](../server/realtime.md)
