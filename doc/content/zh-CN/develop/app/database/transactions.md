---
title: 事务
metaDescription: 在 NocoBase 3 中划分事务边界、使用嵌套 Savepoint 与 afterCommit/afterRollback 回调、处理唯一约束与乐观锁 409 冲突，并区分事务与幂等回执、并发锁、迁移锁的分工。
---

事务用于让同一数据库连接中的一组操作共同提交或回滚。面对并发修改或客户端超时重试时，仅靠事务还不够，还需要结合数据库唯一约束、乐观锁版本校验与幂等回执共同保障数据一致性。

## 使用事务连接

将需要一起成功或失败的读写放进同一事务，且回调内所有操作都必须使用传入的事务连接 `tx`：

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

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

- **切勿混用外层连接**：在事务内调用外层 `db.repository()` 或 `db.query()` 会脱离当前事务；在事务内吞掉错误并正常返回会导致部分提交。
- **向下传递 `tx`**：业务服务拆分成多个协作方法时，将 `tx` 作为参数传下去，不要保存到单例字段，也不要在事务结束后交给后台任务复用。
- **嵌套事务自动创建 Savepoint**：在事务内再次调用 `tx.transaction(...)` 会自动创建 Savepoint；内层抛错仅回滚该 Savepoint，外层捕获后仍可继续提交其余变更。
- **命名连接与跨连接边界**：命名连接使用 `db.connection('analytics').transaction(...)`；多个数据库连接之间**不构成分布式事务**，详见 [多数据库与外部数据库](external-databases.md)。
- **伴随结构变更时隔离缓存**：仅在事务内修改表结构或元数据时，可传入 `{ collectionCache: 'isolated' }`，避免未提交元数据污染共享缓存。

## 提交后与回滚后回调

需要在事务确认提交后清理缓存、通知下游，或在回滚时清理临时资源时，可在事务连接上注册 `afterCommit()` 与 `afterRollback()`：

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // 此时最外层事务已提交，原 tx 已结束，不可再复用 tx
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`**：等待最外层事务提交后才执行；在嵌套 Savepoint 中注册的回调会随外层一并提交，若该 Savepoint 回滚则被丢弃。外层 `transaction()` 会等所有 `afterCommit` 完成后再 resolve。回调抛错不会撤销已提交的数据；如需在回调中再次写库，应通过外层 `db` 开启新事务。
- **`tx.afterRollback(callback)`**：在所属事务或 Savepoint 回滚（含提交失败）时接收错误对象执行；在事务外调用时会被忽略。

> **提交后回调不等于可靠投递**
>
> 邮件、外部 HTTP 调用与异步消息不会随数据库回滚，进程崩溃时 `afterCommit` 也可能来不及执行。要求「数据提交后最终一定送达」时，应将待发送记录与业务变更写入同一事务（Outbox 模式），再交给可恢复的 [后台任务](../server/jobs.md) 或 [状态机](../server/state-machine.md) 异步投递。

## 事务与并发一致性

### 事务不能替代业务约束

| 需求 | 事务外还需要的机制 |
| --- | --- |
| 业务键不可重复 | 数据库唯一约束 + `409` 冲突转换 |
| 引用必须指向有效记录 | 匹配业务的外键约束与删除规则 |
| 避免后写覆盖先写 | 乐观锁 `ifVersion`（`VERSION_CONFLICT`）或并发锁 |
| 防止超时重试导致重复写入 | 同连接上的 `Idempotency-Key` 幂等回执 |
| 只能修改有权限的记录 | 事务内 Repository 绑定 `withPolicy()` |

### 处理唯一约束与乐观锁冲突

插入前先查重在并发下仍有竞态窗口，应由数据库唯一约束兜底，并用 `@nocobase/db` 导出的 `isUniqueConstraintViolation()` 转换为 HTTP `409`：

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await tx.repository('orders').withPolicy(policy).createOne({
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

`isUniqueConstraintViolation()` 会自动识别所有官方支持数据库的唯一约束冲突（并穿透检查嵌套 `cause`），无需手写数据库错误码判断。

对于乐观锁更新冲突，Repository 会抛出 `VERSION_CONFLICT` 并映射为 HTTP `409`（`ABORTED`）；在路由中直接向上传播即可，详见 [路由](../server/routes.md)。

### 配合幂等回执防重复提交

面对网络超时重试或前端双击提交，单靠事务无法防止同一业务请求被执行两次。标准 Repository 写接口默认已启用 `Idempotency-Key` 保护；自定义写接口可通过 `@nocobase/app-server/router` 的 `executeIdempotentMutation()`，让**回执记录与业务写入在同一个事务 `tx` 中原子提交或回滚**（失败不残留回执，并发重放自动读取胜出方结果）。完整接入方式、键格式与客户端表单配合见 [路由](../server/routes.md)。

### 与并发锁、迁移锁的分工

| 机制 | 保护目标 | 边界与入口 |
| --- | --- | --- |
| **数据库事务** | 单连接内多条 SQL 的原子提交与回滚 | `db.transaction()`，不跨连接 |
| **唯一约束 / 乐观锁** | 防止重复业务键与并发写覆盖 | 建表约束 + `ifVersion` |
| **幂等回执** | 防止网络重试与重复提交触发二次写入 | `executeIdempotentMutation()` + `Idempotency-Key` |
| **并发锁** | 串行化外部同步、单号分配等临界区 | `@nocobase/app-plugin-concurrency`，多实例可切换 Redis 后端，详见 [并发锁](../server/concurrency.md) |
| **迁移 / Seed 锁** | 防止多进程同时执行结构迁移或初始化 | `__nocobase_migration_lock` / `__nocobase_seed_lock`，失联超时自动接管，详见 [数据库迁移](migrations.md) |

## 相关文档

- 带权限策略的 Repository 读写与乐观锁（`ifVersion`）：[使用 Repository 读写数据](repositories.md)
- 事务内同步与提交后异步数据变更事件监听：[数据变更事件](events.md)
- 跨实例临界区互斥与共享并发锁：[并发锁](../server/concurrency.md)
- 幂等写接口（`executeIdempotentMutation`）与冲突错误响应规范：[路由](../server/routes.md)
