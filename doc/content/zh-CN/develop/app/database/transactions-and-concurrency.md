---
title: 事务与并发控制
metaDescription: 在 NocoBase 3 业务服务中划分事务边界，处理唯一约束与版本冲突（409），通过 executeIdempotentMutation 实现幂等写入，并使用 @nocobase/app-plugin-concurrency 协调并发锁。
---

事务用于让同一数据库连接中的一组操作共同提交或回滚。它应围绕一个明确的业务结果组织，例如确认任务和目标项目都允许操作后，再保存归属。当多个请求同时竞争同一记录，或客户端在网络异常后重试时，还需要结合数据库约束、幂等回执与并发锁共同保障数据一致性。

本篇保留[历史项目的数据准备](https://github.com/nocobase/website-v3/blob/e7f20aeea2f9e63d396cb99a4e3775902823f3cb/doc/content/zh-CN/core/developing-apps/data-models-and-migrations.md)的历史 `tutorialTasks` 与 `tutorialProjects` 示例及其准备条件，不是当前入门教程的 `tasks` 模型。完整服务见[旧版项目服务源码](https://github.com/nocobase/website-v3/blob/963e7d7570b6f4b0a4bb37ba48af54bff2f219e6/doc/content/zh-CN/core/developing-apps/server-business-services.md)。

## 在服务中使用事务连接

需要一起成功或失败的读写放进同一事务，且所有操作都使用回调收到的 `connection`：

```ts
await database.transaction(async (connection) => {
  const tasks = connection.repository('tutorialTasks').withPolicy(taskPolicy);
  const projects = connection
    .repository('tutorialProjects')
    .withPolicy(projectPolicy);

  const task = await tasks.findOne({ filter: { id: taskId } });
  if (!task) throw new Error('Task unavailable.');
  const project = await projects.findOne({ filter: { id: projectId } });
  if (!project) throw new Error('Project unavailable.');

  await tasks.updateOne({
    filter: { id: taskId },
    values: { projectId, updatedAt: new Date() },
  });
});
```

这是事务结构示意；正式服务使用可区分的业务错误，再由路由转换为 API 错误，见[HTTP 路由与接口](../server/routes-and-apis.md)。事务中调用外层的 `database.repository()` 会离开本次事务；捕获错误后正常返回则可能提交部分工作。

事务不自动解决并发覆盖。同一任务被两个人修改时，如果业务不接受“最后一次成功写入生效”，还需要版本条件或并发锁等控制手段。通知等外部副作用放到提交之后处理；`connection.afterCommit()` 适合提交后触发工作，但其失败不能撤销已经提交的数据，也不保证外部消息可靠送达。

## 把事务连接传给协作方法

如果服务拆成多个方法，让调用方把事务连接传下去。不要让内部方法自行回到全局数据库管理器，也不要把连接保存到单例字段。事务结束后连接不能交给后台任务继续使用。

只需操作指定连接时，可用 `database.connection('analytics').transaction(...)`；默认连接的事务不能覆盖 `analytics` 中的写入。多个连接不是一个分布式事务，详见[多数据库连接与接入已有数据库](multiple-and-existing-databases.md)。

## 事务不能替代业务约束

| 需求 | 还需要什么 |
| --- | --- |
| 同一业务键不可重复 | 数据库唯一约束，以及 409 冲突处理 |
| 引用必须指向存在的记录 | 适合业务的外键和删除规则 |
| 不允许覆盖别人刚保存的修改 | 乐观锁版本前置条件或并发锁 |
| 防止客户端重试导致重复写入 | 同一数据库连接上的 `Idempotency-Key` 幂等回执 |
| 只能修改获授权的记录 | 在事务中的 Repository 上绑定授权策略 |

先查询再更新，并不自动避免并发覆盖。需要版本控制时，明确模型字段与版本条件，并用目标数据库测试并发行为，不能只根据单人操作成功判断正确。

### 处理唯一约束与版本冲突（409）

插入前先查重在并发请求下仍存在竞争窗口。应由数据库唯一约束或唯一索引兜底，再使用 `@nocobase/db` 提供的 `isUniqueConstraintViolation()` 识别驱动层冲突错误，并转换为 `409` 的 `ApiError`：

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await connection.repository('projects').withPolicy(policy).createOne({
    values: { code, title },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'PROJECT_CODE_TAKEN',
      domain: 'myApp',
      message: 'A project with this code already exists.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` 会自动识别各受支持方言的错误码（包括 PostgreSQL `23505`、MySQL、MariaDB 与 OceanBase 的 `ER_DUP_ENTRY` 或 `1062`、SQLite `SQLITE_CONSTRAINT_UNIQUE` 与 `SQLITE_CONSTRAINT_PRIMARYKEY`、Oracle `1`、SQL Server `2601` 与 `2627`，以及达梦 `-6602`），并穿透检查嵌套 `cause`，无需解析错误消息文本。

对于更新时的乐观锁冲突，Repository 版本校验失败会抛出 `VERSION_CONFLICT` 并映射为 HTTP `409`（`ABORTED`）。路由中应让 Repository 错误直接向上传播，而不是吞掉或改写为模糊错误。详见[请求校验与错误处理](../server/validation-and-errors.md)。

## 幂等写入与防重复提交

网络超时、响应丢失或连续点击都可能导致客户端重复发送同一写请求。NocoBase 3 默认应用已注册 `SubmissionProvider`，要求标准 Repository 的 `createOne`、`updateOne`、`deleteOne` 接口（以及内置用户管理、权限集与默认访问写接口）携带 `Idempotency-Key` 请求头。

操作键格式为 `<13位 Unix 毫秒时间戳>.<UUIDv4>`，默认重试窗口为 24 小时，允许 1 分钟的客户端时钟超前容忍。幂等回执保存在与业务写入相同的受管理连接的内部集合 `mutationReceipts` 中，由模板内置定时任务每小时调用 `pruneMutationReceipts(connection, limit)` 分批清理。

### 使用 `executeIdempotentMutation` 适配自定义写接口

标准 Repository 写接口自动启用回执机制；自定义业务写路由可使用 `@nocobase/app-server/router` 导出的 `executeIdempotentMutation` 显式接入：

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

使用 `executeIdempotentMutation` 时需遵守以下契约：

- **单事务一致性**：首次执行会在同一个事务内抢占唯一回执键、运行 `execute(tx)` 并保存响应结果。所有数据库写入必须使用回调传入的 `tx`；一旦回滚，不会残留已提交的回执。
- **并发竞争处理**：同一操作键并发到达时只会在回执键上竞争；落败事务自动回滚，随后读取胜出方提交的回执，避免重复执行业务逻辑。
- **重放与错误码**：匹配的重放返回 `{ data, replayed: true }` 且不重新触发写副作用，路由可附带响应头 `Idempotency-Replayed: true`。相同键但规范化请求体不同返回 `OPERATION_CONFLICT`（`409` `ALREADY_EXISTS`）；超时返回 `OPERATION_EXPIRED`（`400`）；时间戳超前超过容忍范围返回 `OPERATION_CLOCK_SKEW`（`400`）；重放结果当前无权查看则返回 `REPLAY_FORBIDDEN`。
- **实时权限校验**：`authorize` 与 `authorizeReplay` 每次都会按当前权限执行。不要在 `authorizeReplay` 中重跑旧的状态流转前置条件，只校验调用方当前是否有权查看该操作结果。
- **前端配合**：客户端表单应使用 `@nocobase/app-client` 的 `useSubmission({ scope })`（多步可重试写流程结合 `deriveSubmissionKey(groupKey, fixedStepLabel)`），而不仅靠禁用按钮防重。幂等键不能替代权限检查、唯一约束或乐观版本控制。

## 使用并发锁协调临界区

当并发流程需要串行访问共享逻辑资源（例如外部同步、单号分配或非数据库副作用）时，使用 `@nocobase/app-plugin-concurrency` 提供的并发服务以及 `@nocobase/concurrency` 中的公共契约。

默认应用已预装并启用 `@nocobase/app-plugin-concurrency`，通过 `concurrencyServiceToken` 提供默认的进程内 `memory` 后端（`adapter: mutex`，可通过 `CONCURRENCY_DEFAULT` 覆盖默认后端名）：

```ts
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous('orders:sync', {
  ttl: 10_000,
});

const outcome = await executor.tryRun(async () => {
  await syncOrdersBatch();
  return 'synced';
}, 500);

if (!outcome.acquired) {
  // 在 500 ms 尝试预算内，另一调用方持有该锁。
}
```

### 锁与执行器语义

- **`createLock(name, options?)`**：返回 `Lock`，支持 `lock({ signal })`（等待直至获取或取消）和 `tryLock(timeoutMs?, { signal })`（繁忙时返回 `undefined`，成功返回 `Lease`）。务必在 `finally` 中调用 `await lease.release()`；释放是幂等的，失败时允许在同一句柄上显式重试。
- **`createSynchronous(name, options?)`**：返回 `SynchronousExecutor`，支持 `run(runner, { signal })` 与 `tryRun(runner, timeoutMs?, { signal })`（返回 `{ acquired: true, value }` 或 `{ acquired: false }`），自动完成加锁、等待回调结束与释放，且清理异常不会覆盖业务返回值或业务异常。
- **同域竞争与错误类型**：同名的 Lock 与 Executor 在同一锁域内互斥，不受 TTL 差异影响。请使用有限且稳定的资源名，避免进程内 Mutex 表无限增长。`@nocobase/concurrency` 统一导出 `ConcurrentConfigurationError`、`ConcurrentAcquireError`、`ConcurrentAbortError`、`ConcurrentReleaseError` 与 `ConcurrentCloseError`。
- **单实例与多实例边界**：内置 `memory` 后端仅在当前 Node.js 进程内协调，校验但忽略 `ttl`。多实例部署需安装企业版插件 `@nocobase/app-plugin-concurrency-redis`，将其注册在 `@nocobase/app-plugin-concurrency/server` 之后，并在 `concurrency.backends.<name>` 中配置 `adapter: redis`、可续约 `ttl`（毫秒）及独立 Redis `connection`。详见[多实例与集群适配](../engineering/cluster-adaptation.md)。

并发锁和 Redis 自动续约都不是数据库的 fencing 协议，关键状态变更仍必须依赖数据库事务、唯一约束和幂等键。

## 提交后执行不等于可靠投递

`connection.afterCommit()` 的回调只在提交后执行，回滚时丢弃。回调失败不会撤销已提交数据，也不会因此让事务 Promise 失败；错误由 `onTransactionCallbackError` 处理，未配置时产生警告。具体等待与嵌套语义见[数据库引擎](../../framework/database-engine.md)。

邮件、HTTP 调用和任务投递不随数据库回滚。要求“数据提交后最终一定发送”时，把待发送记录与业务变更写入同一个事务，再由可恢复的后台流程投递，并使用业务幂等键。任务接入见[后台任务与队列](../server/background-tasks-and-queues.md)。

需要将记录流转、处理历史和提交后的待执行工作一起保存时，参见[业务工作流与生命周期](../server/workflows-and-lifecycle.md)。外部调用仍在事务提交后执行，外部系统的幂等与结果核对仍需应用接入。

### 迁移与 Seed 锁

数据库迁移和 Seed 执行也会通过带心跳的锁表（`__nocobase_migration_lock` 与 `__nocobase_seed_lock`）防止并发冲突。如果进程异常终止，心跳停止 30 秒后下一次执行会自动接管锁。需要立即查看持锁状态或释放失效锁时，可运行 `pnpm nocobase db unlock`（仅在确认无活跃执行时使用 `--force`）。

## 验证数据结果

在隔离数据库中，至少覆盖成功提交、第一步写入后第二步失败，以及提交后回调失败。失败后必须重新读取数据，确认是否回滚；只断言抛错不能证明原记录未改变。

再验证唯一键竞争（确认返回 HTTP `409` `ALREADY_EXISTS`）、乐观锁版本冲突、`Idempotency-Key` 重放与参数冲突（`OPERATION_CONFLICT`）、并发锁竞争与 `AbortSignal` 取消、权限范围和连接隔离。SQLite 测试可以验证基础规则，但不能替代目标数据库的隔离级别、锁及 DDL 行为验证。项目示例的真实接口测试见[历史项目接口示例](https://github.com/nocobase/website-v3/blob/963e7d7570b6f4b0a4bb37ba48af54bff2f219e6/doc/content/zh-CN/core/developing-apps/apis-and-services.md)，通用测试组织见[测试与质量门禁](../engineering/testing-and-checks.md)。
