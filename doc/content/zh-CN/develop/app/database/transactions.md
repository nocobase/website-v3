---
title: 事务
metaDescription: 在 NocoBase 3 中划分事务边界、使用 afterCommit 与 afterRollback、处理唯一约束与乐观锁 409 冲突、接入 executeIdempotentMutation 幂等写入，并区分事务与并发锁、迁移锁的分工。
---

事务用于让同一数据库连接中的一组操作共同提交或回滚。面对并发修改或客户端超时重试时，仅靠事务还不够，需要结合数据库唯一约束、乐观锁版本校验与幂等回执共同保障数据一致性。

## 在服务中使用事务连接

将需要一起成功或失败的读写放进同一事务，且回调内所有操作都必须使用传入的事务连接 `connection`：

```ts
await database.transaction(async (connection) => {
  const orders = connection.repository('orders').withPolicy(orderPolicy);
  const customers = connection
    .repository('customers')
    .withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Order unavailable.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Customer unavailable.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **切勿混用外层连接**：在事务中调用外层 `database.repository()` 会脱离当前事务；在事务内捕获错误却正常返回会导致部分提交。
- **向下传递连接**：业务服务拆分成多个协作方法时，把 `connection` 作为参数传下去，不要保存到单例字段，也不要在事务结束后交给后台任务复用。
- **指定连接与跨连接边界**：对命名连接使用 `database.connection('analytics').transaction(...)`；多个数据库连接之间**不构成分布式事务**，详见 [接入外部数据库](external-databases.md)。
- **隔离 Collection 缓存**：若事务内伴随结构或元数据变更，可传入 `DatabaseTransactionOptions`（`{ collectionCache: 'isolated' }`），让事务独立解析元数据而不污染共享缓存。

## 提交后与回滚后回调

`DatabaseConnection` 提供两个事务生命周期回调：

- **`connection.afterCommit(callback)`**：在最外层事务提交且元数据变更生效后运行；在嵌套事务（savepoint）中注册的回调会等待最外层提交，若该 savepoint 回滚则被丢弃。`transaction()` 会在所有 `afterCommit` 完成后才 resolve。回调抛错不会撤销已提交数据，错误交给 `onTransactionCallbackError`（未配置时发出 `TRANSACTION_CALLBACK_FAILED` 进程警告）。回调执行时原事务连接已结束，如需再次写库应使用根连接开启新事务。
- **`connection.afterRollback(callback)`**：在所属事务或 savepoint 回滚（含提交失败）时接收错误对象执行；在事务外调用时会被忽略。

**提交后回调不等于可靠投递**：邮件、外部 HTTP 调用与异步消息不随数据库回滚，进程崩溃时 `afterCommit` 也可能来不及执行。要求「数据提交后最终一定投递」时，将待发送记录与业务变更写入同一事务（Outbox 模式），再交给可恢复的 [后台任务](../server/jobs.md) 或 [状态机](../server/state-machine.md) 异步投递。

## 事务不能替代业务约束

| 需求 | 事务外还需要的机制 |
| --- | --- |
| 业务键不可重复 | 数据库唯一约束 + `409` 冲突转换 |
| 引用必须指向有效记录 | 匹配业务的外键约束与删除规则 |
| 避免后写覆盖先写 | 乐观锁 `ifVersion`（`VERSION_CONFLICT`）或并发锁 |
| 防止超时重试导致重复写入 | 同连接上的 `Idempotency-Key` 幂等回执 |
| 只能修改有权限的记录 | 事务内 Repository 绑定 `withPolicy()` |

### 处理唯一约束与版本冲突

插入前先查重在并发下仍有竞态窗口，应由数据库唯一约束兜底，并用 `@nocobase/db` 导出的 `isUniqueConstraintViolation()` 转换为 HTTP `409`：

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await connection.repository('orders').withPolicy(policy).createOne({
    values: { orderNo, amount },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'ORDER_NO_TAKEN',
      domain: 'orders',
      message: 'An order with this number already exists.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` 自动识别全部 8 种官方方言的唯一冲突错误码（PostgreSQL 与人大金仓 KingbaseES `23505`、MySQL / MariaDB / OceanBase `ER_DUP_ENTRY` 或 `1062`、SQLite `SQLITE_CONSTRAINT_UNIQUE` / `SQLITE_CONSTRAINT_PRIMARYKEY`、Oracle `1`、SQL Server `2601` / `2627`、达梦 `-6602`），并穿透检查嵌套 `cause`。

对于乐观锁更新冲突，Repository 会抛出 `VERSION_CONFLICT` 并映射为 HTTP `409`（`ABORTED`）；路由中直接让该错误向上传播即可，见 [路由](../server/routes.md)。

### 幂等写入与防重复提交

默认应用已注册 `SubmissionProvider`，为标准 Repository 写接口（`createOne`/`updateOne`/`deleteOne`）及内置核心写接口启用 `Idempotency-Key` 保护。操作键格式为 `<13位毫秒时间戳>.<UUIDv4>`，默认重放窗口 24 小时、允许 1 分钟客户端时钟超前；回执保存在同一连接的 `mutationReceipts` 集合中，由内置定时任务定期调用 `pruneMutationReceipts(connection, limit)` 清理。

自定义写接口可通过 `@nocobase/app-server/router` 的 `executeIdempotentMutation` 接入：

```ts
import { executeIdempotentMutation } from '@nocobase/app-server/router';

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `user:${actor.id}`,
  operation: `orders:approve:${orderId}`,
  input: body,
  authorize: async () => {
    await ensureCanApproveOrder(actor, orderId);
  },
  authorizeReplay: async (result) => {
    await ensureCanReadOrder(actor, result.id);
  },
  execute: async (tx) => {
    return approveOrderInTransaction(tx, actor, orderId, body);
  },
});
```

核心契约：

- **单事务一致性**：首次执行在同一个事务中抢占唯一回执键、运行 `execute(tx)` 并保存结果；业务写入必须使用 `tx`，回滚后不残留回执。
- **并发竞争与重放**：同键并发请求落败方自动回滚并读取胜出方回执；匹配的重放返回 `{ data, replayed: true }`（路由可附带 `Idempotency-Replayed` 响应头）。参数不一致返回 `OPERATION_CONFLICT`（`409 ALREADY_EXISTS`），键过期、格式错误或时钟超前返回 `OPERATION_EXPIRED` / `INVALID_OPERATION_KEY` / `OPERATION_CLOCK_SKEW`（`400 FAILED_PRECONDITION`）。
- **重放权限校验**：`authorizeReplay` 每次按调用方当前权限实时执行，只校验是否有权查看结果，不重跑旧状态流转条件；若无权查看，由调用方的 `authorizeReplay` 拒绝（标准 Repository 路由会抛出 `REPLAY_FORBIDDEN`）。
- **客户端配合**：前端提交表单使用 `@nocobase/app-client` 的 `useSubmission({ scope })`（多步流程配合 `deriveSubmissionKey()`）。

### 与并发锁、迁移锁的分工

| 机制 | 保护目标 | 边界与入口 |
| --- | --- | --- |
| **数据库事务** | 单连接内多条 SQL 的原子提交与回滚 | `database.transaction()`，不跨连接 |
| **唯一约束 / 乐观锁** | 防止重复业务键与并发写覆盖 | 建表约束 + `ifVersion` |
| **幂等回执** | 防止网络重试与重复提交触发二次写入 | `executeIdempotentMutation` + `Idempotency-Key` |
| **并发锁** | 串行化外部同步、单号分配等临界区 | `@nocobase/app-plugin-concurrency`，多实例可切企业版 Redis（单机 Redis）；详见 [并发锁](../server/concurrency.md) |
| **迁移 / Seed 锁** | 防止多进程同时执行结构迁移或初始化 | `__nocobase_migration_lock` / `__nocobase_seed_lock`，30 秒失联自动接管；详见 [数据库迁移](migrations.md) |

## 验证数据结果

在隔离测试数据库中覆盖：正常提交、中途抛错后重读确认原记录未变、`afterCommit`/`afterRollback` 行为、唯一键竞争（`409 ALREADY_EXISTS`）、乐观锁版本冲突（`409 ABORTED`）以及同键重放与参数冲突（`OPERATION_CONFLICT`）。涉及目标数据库隔离级别与锁语义时，应在对应真实方言上验证；测试组织方式见 [测试](../testing.md)。
