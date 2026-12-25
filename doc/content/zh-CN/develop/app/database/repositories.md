---
title: 使用 Repository 读写数据
metaDescription: 使用 @nocobase/db Repository 进行业务记录读写：权限策略绑定、查询与游标分页、流式迭代、聚合与分组、嵌套关联写入、乐观锁与写入校验。
---

**Repository** 是应用服务端最常用的数据访问层。它基于已解析的 Collection 元数据工作，自动理解逻辑字段名、命名映射、四种关系、乐观锁和权限策略。下文示例均基于 [数据表与字段](collections.md) 中的 `customers`、`orders`、`orderItems`、`tags` 与 `orderTags` 模型。

## 获取 Repository 与选型边界

在服务端路由工厂或业务服务中从容器解析 `databaseManagerToken`，再按 Collection 逻辑名称获取 Repository：

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

在事务回调中，始终通过回调收到的 `connection.repository(...)` 获取实例，不要使用外层 `db.repository(...)`。

| 业务场景 | 推荐入口 |
| --- | --- |
| 业务记录 CRUD、关系读取、嵌套关联写入 | **Repository** |
| 行级/字段级授权策略（`withPolicy`）、乐观锁、变更事件 | **Repository** |
| 无关联定义的复杂报表 Join、子查询或迁移批量回填 | [Query 底层查询](query.md) |
| 建表、改表、加索引与外键 | 迁移中的 [CollectionBuilder](collections.md) |

## 绑定权限策略与写入白名单

### 单集合策略与 writePolicy

Repository 默认**不自动推断当前用户或权限**。处理外部请求时，应先通过授权层取得 `RepositoryPolicy`，再用 `withPolicy(policy)` 绑定行范围与字段白名单：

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

绑定策略的关键规则：

- **四项齐全**：`read`、`create`、`update`、`delete` 四个节点必须全部显式声明（`true`、`false` 或带 `scope` 的对象）；`fields` 与 `relations` 为白名单，省略等于空白名单。
- **不泄露存在性**：记录不在 `scope` 范围内时，`findOne` 返回 `null`、`updateOne`/`deleteOne` 抛出 `RECORD_NOT_FOUND`（HTTP `404`），与记录不存在保持一致。
- **写后范围校验**：更新或创建后的记录必须仍满足该操作的 `scope`，否则回滚并抛出 `SCOPE_VIOLATION`；显式请求未授权字段或关系时抛出 `FIELD_READ_FORBIDDEN` / `FIELD_WRITE_FORBIDDEN` / `RELATION_READ_FORBIDDEN`（HTTP `403`）。
- **只收窄不放宽**：已绑定的 `ScopedRepository` 不再暴露 `withPolicy()`，只允许调用 `narrow(patch)` 进一步收窄范围，并可通过 `explainPolicy()` 查看生效策略。
- **`writePolicy`**：需要针对单次内部写入额外收窄允许字段、关系动作或中间表 payload 时，可在写方法选项中传入服务端 `writePolicy`。

与授权插件的集成方式见 [授权](../server/authorization.md)。

### 连接级策略与受限连接

一次请求通常涉及多张表并在事务内获取多个 Repository，可以直接在连接级绑定策略映射：

- **`connection.withPolicies(policies, principal)`**：返回 `ScopedDatabaseConnection`，在事务中保留已绑定策略，同时仍保留底层连接访问能力。
- **`connection.restrict(policies, principal)`**：返回 `RestrictedDatabase`，仅允许访问策略表中列出的 Collection，未列出的表一律拒绝，适合将受限数据库句柄传给不可信或隔离模块。

## 查询记录

### 单条与列表查询

| 方法 | 说明与注意 |
| --- | --- |
| `findOne(options)` | 返回匹配的第一条记录或 `null`；必须提供 `filter` 或非空 `sort` |
| `findMany(options)` | 返回 `RepositoryQuery<T>`，可直接 `await` 得数组或 `for await` 流式遍历 |
| `count(options?)` | 统计匹配记录数；分页列表与总数必须使用同一份 `withPolicy` 和 `filter` |
| `exists(options?)` | 返回 `boolean`，判断是否存在匹配记录 |

### 筛选、字段选择与关联读取

```ts
const data = await scopedOrders.findMany({
  filter: (f) =>
    f.and([
      f.string('status').eq('paid'),
      q ? f.string('orderNo').includes(q) : undefined,
    ].filter(Boolean)),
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

- `filter` 支持简单等值对象（`{ status: 'paid' }`）与类型安全的回调 DSL，并支持 `context` 变量注入（`f.variable('$minAmount')`）。
- `select` 显式列出返回字段；关联 `include()` 仍受权限策略约束，不会自动放开目标表的未授权字段。
- `distinct` 支持按指定字段选出每组代表行并可与分页组合。

### 排序、分页与流式遍历

- **偏移分页（`limit` + `offset`）**：适合后台常规页码翻页，建议总是把主键写入最后一项 `sort` 以保证顺序稳定。
- **游标分页（`cursor` + `direction`）**：适合深度翻页和并发增删场景，按排序值排他边界继续读取（与 `offset` 互斥）：

```ts
const nextPage = await scopedOrders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // 反向翻页传 'backward'，返回顺序仍保持原 sort 顺序
  limit: 20,
});
```

使用游标分页时，必须显式传入非空 `sort`（仅限当前表的非空标量字段且包含完整主键/唯一键），`cursor` 键必须与最终排序字段完全一致。

- **流式遍历**：`findMany()` 没有单独的 `stream()` 方法，直接用 `for await (const row of orders.findMany(...))` 即可按需消费，避免一次性把大结果集全部加载进内存。注意一个 `RepositoryQuery` 实例只能消费一次（重复消费抛出 `QUERY_ALREADY_CONSUMED`），事务内创建的查询必须在事务结束前消费完毕。

## 聚合与分组

无需降级到原始 SQL，Repository 原生提供 `aggregate()` 与 `groupBy()`：

```ts
const summary = await scopedOrders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await scopedOrders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` 返回安全整数 `number`；`sum()`/`avg()` 对整数与 `decimal` 返回字符串以保留精度，对 `float`/`double` 返回 `number`；空范围时 `count` 为 `0`，其余聚合为 `null`。
- `groupBy()` 的 `having` 和 `sort` 仅针对 `by` 字段和聚合别名，不支持 `limit`/`offset`/`cursor`（需要分组结果再分页时使用 [Query 底层查询](query.md)）。

## 写入与关联写入

### 单条与批量写操作

| 方法 | 参数要点 | 返回结果与边界 |
| --- | --- | --- |
| `createOne` | `{ values, select?, meta? }` | 返回 `{ record, createdTargets, version? }` |
| `createMany` | `{ values: [...], select?, meta? }` | 返回 `{ createdCount, records? }`；不支持嵌套关联写入 |
| `updateOne` | `{ filter, values, ifVersion?, select?, meta? }` | 要求范围内恰好命中 1 条，返回 `{ record, version? }` |
| `updateMany` | `{ filter, values, all?, select?, meta? }` | 返回 `{ updatedCount, records? }`；无 `filter` 时默认拒绝，避免滥用 `all: true` |
| `upsertOne` | `{ filter, create, update, ifVersion?, select?, meta? }` | `filter` 须为完整主键或唯一键等值条件，`create` 须包含该唯一键值，`ifVersion` 仅约束更新分支；无 `upsertMany` |
| `deleteOne` | `{ filter, select?, meta? }` | 要求恰好命中 1 条，返回 `{ deleted: true, record? }`（传 `select` 时附带 `record`） |
| `deleteMany` | `{ filter, all?, select?, meta? }` | 返回 `{ deletedCount, records? }`；同样默认拒绝无条件全表删除 |

### 嵌套关联写入

在 `createOne`、`updateOne`、`upsertOne` 的 `values` 中可直接操作已声明的关联（支持纯 JSON 或回调 Builder），单次调用自动在事务内完成：

```ts
await db.repository('orders').updateOne({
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

支持的关系动作包括 `connect`、`disconnect`、`create`、`update`、`upsert`、`delete` 与 `set`（覆盖式替换目标集合）。外部请求务必通过 `RepositoryPolicy` 的 `relations` 白名单严格限制可写的关系动作和嵌套字段。

### 乐观锁、事件上下文与写入校验

- **乐观锁（`ifVersion`）**：对声明了 `optimisticLock('version')` 的 Collection，更新时传入 `ifVersion: currentVersion`；若记录已被并发修改则抛出 `VERSION_CONFLICT`（HTTP `409`）。
- **事件元数据（`meta`）**：7 个写方法均支持 `meta`，配合 `defineRepositoryEventMeta()` 将操作者或请求来源透传给 [数据变更事件](events.md) 监听器。
- **能力描述与预校验**：
  - `describeMutation({ operation: 'createOne' | 'updateOne' })`：返回关系基数、允许动作与嵌套限制元数据；
  - `validateMutation({ operation, filter?, values, ifVersion?, context? })`：在不写库的前提下校验输入结构与变量绑定，返回 `{ valid, errors }`（不替代数据库约束或权限检查）。

## 验证结果

在隔离测试数据库中，针对业务服务验证以下场景（不要通过 mock Repository 替代真实数据库测试）：

- 筛选、稳定排序、偏移与游标分页边界、空结果及 `aggregate`/`groupBy` 精度；
- 绑定普通角色的 `RepositoryPolicy` 后，范围外记录不可见、越权字段返回 `403`、写后越界触发 `SCOPE_VIOLATION` 回滚；
- 多步写入与并发更新的回滚与版本冲突行为（详见 [事务](transactions.md) 与 [测试](../testing.md)）。
