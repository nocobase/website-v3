---
title: 使用 Repository 读写数据
metaDescription: 使用 @nocobase/db Repository 进行业务记录读写：查询筛选与游标分页、流式遍历、聚合与分组、增删改与嵌套关联写入、乐观锁及权限策略绑定。
---

**Repository** 是应用服务端最常用的数据访问层。它基于 Collection 元数据工作，自动处理逻辑字段名、命名映射、四种关联关系、乐观锁与权限策略。下文示例均基于 [数据表与字段](collections.md) 中的 `customers`、`orders`、`orderItems`、`tags` 与 `orderTags` 模型。

## 获取 Repository 与选型边界

在服务端路由或业务服务中从容器解析 `databaseManagerToken`，再按 Collection 逻辑名称获取 Repository：

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

在事务回调中，始终通过回调参数 `tx.repository(...)` 获取实例，不要使用外层 `db.repository(...)`（详见 [事务](transactions.md)）。

| 业务场景 | 推荐入口 |
| --- | --- |
| 业务记录 CRUD、关系读取、嵌套关联写入 | **Repository** |
| 行级/字段级权限策略（`withPolicy`）、乐观锁、变更事件 | **Repository** |
| 无关联定义的复杂报表 Join、子查询或迁移批量回填 | [Query 底层查询](query.md) |
| 建表、改表、加索引与外键 | 迁移中的 [CollectionBuilder](collections.md) |

## 查询记录

### 常用查询方法

| 方法 | 说明与注意 |
| --- | --- |
| `findOne(options)` | 返回匹配的第一条记录或 `null`；必须提供 `filter` 或非空 `sort` |
| `findMany(options)` | 返回 `RepositoryQuery<T>`，可直接 `await` 获取数组，也可用 `for await` 流式遍历 |
| `count(options?)` | 统计匹配记录数；列表与总数统计应使用同一份 `withPolicy` 与 `filter` |
| `exists(options?)` | 返回 `boolean`，判断是否存在匹配记录 |

### 筛选、字段选择与关联读取

简单等值条件可直接传对象（如 `orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`）；复杂条件、字段投影与关联读取推荐使用类型安全的回调写法：

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `select` 显式列出返回字段；关联 `include()` 同样受权限策略约束，不会自动放开目标表的未授权字段。
- 需要按指定字段去重取代表行时，可传入 `distinct` 并与分页组合使用。

### 排序、分页与流式遍历

- **偏移分页（`limit` + `offset`）**：适合后台常规页码翻页，建议总是把主键放在 `sort` 最后一项以保证翻页顺序稳定。
- **游标分页（`cursor` + `direction`）**：适合深度翻页和并发增删场景，按排序值排他边界继续读取（与 `offset` 互斥）：

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // 反向翻页传 'backward'，返回顺序仍保持原 sort 顺序
  limit: 20,
});
```

使用游标分页时，必须显式传入非空 `sort`（仅限当前表的非空标量字段，且包含完整主键或唯一键），`cursor` 的键必须与排序字段完全一致。

- **流式遍历**：`findMany()` 没有单独的 `stream()` 方法，直接 `for await (const row of orders.findMany(...))` 即可按需消费，避免一次性把大结果集载入内存。注意同一个 `RepositoryQuery` 实例只能消费一次（重复消费会抛 `QUERY_ALREADY_CONSUMED`），事务内创建的查询必须在事务结束前消费完毕。

### 聚合与分组

常规统计无需降级到原始 SQL，可直接使用 `aggregate()` 与 `groupBy()`：

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` 返回安全整数 `number`；`sum()` / `avg()` 对整数与 `decimal` 返回字符串以保留精度，对 `float` / `double` 返回 `number`；空范围时 `count` 为 `0`，其余聚合为 `null`。
- `groupBy()` 的 `having` 与 `sort` 仅针对 `by` 字段和聚合别名，不支持 `limit` / `offset` / `cursor`（需要对分组结果分页时使用 [Query 底层查询](query.md)）。

## 写入与关联写入

### 常用写入方法

| 方法 | 核心参数 | 返回值与边界 |
| --- | --- | --- |
| `createOne` | `values`、`select?`、`meta?` | 返回 `{ record, createdTargets, version? }` |
| `createMany` | `values: [...]`、`select?`、`meta?` | 返回 `{ createdCount, records? }`；不支持嵌套关联写入 |
| `updateOne` | `filter`、`values`、`ifVersion?`、`select?`、`meta?` | 要求范围内恰好命中 1 条，返回 `{ record, createdTargets, version? }` |
| `updateMany` | `filter`、`values`、`all?`、`select?`、`meta?` | 返回 `{ updatedCount, records? }`；默认拒绝无 `filter` 的全表更新（除非显式传 `all: true`） |
| `upsertOne` | `filter`、`create`、`update`、`ifVersion?` | `filter` 须为完整主键或唯一键等值条件，`create` 须包含该唯一键值，`ifVersion` 仅约束更新分支；无 `upsertMany` |
| `deleteOne` | `filter`、`select?`、`meta?` | 要求恰好命中 1 条，返回 `{ deleted: true, record? }` |
| `deleteMany` | `filter`、`all?`、`select?`、`meta?` | 返回 `{ deletedCount, records? }`；默认拒绝无条件全表删除 |

常见单条创建、带乐观锁更新与删除示例：

```ts
// 1. 创建记录并仅返回需要字段
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. 带乐观锁版本号更新（若记录已被并发修改会抛 VERSION_CONFLICT / HTTP 409）
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. 删除单条记录
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### 嵌套关联写入

在 `createOne`、`updateOne`、`upsertOne` 的 `values` 中可直接操作已声明的关联，单次调用自动在事务内完成：

```ts
await orders.updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

支持的关系动作包括 `connect`、`disconnect`、`create`、`update`、`upsert`、`delete` 与 `set`（覆盖式替换目标集合）。处理外部请求时，务必通过权限策略的 `relations` 白名单严格限制允许的动作和嵌套字段。

### 乐观锁、事件元数据与预校验

- **乐观锁（`ifVersion`）**：对声明了 `optimisticLock('version')` 的 Collection，更新时传入当前版本号 `ifVersion`；若记录已被并发修改则抛出 `VERSION_CONFLICT`（HTTP `409`）。
- **事件元数据（`meta`）**：所有写方法均支持传入 `meta`，配合 `defineRepositoryEventMeta()` 将操作者或请求来源透传给 [数据变更事件](events.md) 监听器。
- **进阶能力（通用接口封装）**：封装通用表单或接口层时，可使用 `describeMutation()` 读取关系基数与允许动作，用 `validateMutation()` 在写库前校验输入结构（不替代数据库约束或权限检查）。

## 绑定权限策略与写入白名单

Repository 默认**不自动推断当前用户或权限**。处理外部请求时，应先获取 `RepositoryPolicy` 并通过 `withPolicy()` 绑定行范围与字段白名单。

### 与授权层配合（常规推荐）

在服务端路由中，通常直接把授权守卫生成的策略传给 `withPolicy()`，无需手写规则对象（详见 [授权](../server/authorization.md)）：

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### 手动构造与连接级策略

在独立任务、测试或需要按业务条件进一步收窄范围时，也可手动传入策略对象：

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

绑定策略时遵循四条核心安全规则：

- **四项显式声明**：`read`、`create`、`update`、`delete` 必须全部显式声明（`true`、`false` 或带 `scope` 的对象）；`fields` 与 `relations` 为白名单，省略等于不允许。
- **不泄露存在性**：记录不在 `scope` 内时，`findOne` 返回 `null`，`updateOne` / `deleteOne` 抛出 `RECORD_NOT_FOUND`（HTTP `404`），与记录不存在表现一致。
- **写后范围校验与字段拦截**：创建或更新后的记录必须仍满足 `scope`，否则回滚并抛出 `SCOPE_VIOLATION`；访问未授权字段或关系时直接抛出 `403` 禁止错误。
- **只收窄不放宽**：已绑定的 `ScopedRepository` 不再暴露 `withPolicy()`，只能调用 `narrow(patch)` 进一步收窄；单次内部写入如需额外限制字段或关系动作，可在写方法选项中传入 `writePolicy`。

当一次请求涉及多张表并在事务中操作多个 Repository 时，可在连接级直接绑定策略映射：

- **`connection.withPolicies(policies, principal)`**：在事务中自动延续已绑定的各表策略，同时保留底层连接能力。
- **`connection.restrict(policies, principal)`**：返回受限数据库句柄，仅允许访问策略表中列出的 Collection，适合传给隔离或不可信模块。

## 相关文档

- 定义逻辑数据表、字段类型与关联关系：[数据表与字段](collections.md)
- 编写自定义多表联接、CTE 与统计聚合查询：[使用 Query 编写底层查询](query.md)
- 事务原子边界、乐观锁冲突处理与数据变更事件：[事务](transactions.md)、[数据变更事件](events.md)
- 从服务端授权守卫生成行级范围与字段白名单策略：[授权](../server/authorization.md)
