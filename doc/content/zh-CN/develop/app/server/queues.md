---
title: 队列
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/queue 与 queueServiceToken：两步跑通通道消费与发布、延迟/优先级/jobIdProducer 去重、多处理器扇出、运行时限速与取消、工作线程消费及企业版 Redis 后端。"
---

当业务不仅需要把任务丢到后台执行，还需要**延迟投递、消息优先级、自定义去重键、跨实例全局限速或主动取消运行中任务**时，可以使用 NocoBase 3 内置的队列服务（`@nocobase/queue` 与 `@nocobase/app-server/queue`）。

默认模板已在 `server/app.ts` 注册 `QueueServiceProvider`（提供 `queueServiceToken`），并在 `server/config/queue.ts` 预置了开箱即用的单进程 `inMemory` 后端——**开发阶段无需额外配置，直接写消费者和发布代码即可运行**。

> [!TIP]
> 常规一次性后台任务和周期性定时任务优先使用 [后台任务](jobs.md)；需要与业务数据库事务原子一致的异步事件（发件箱 / 收件箱），见 [消息代理](message-broker.md)。

## 什么时候用队列

| 需求特性 | [后台任务](jobs.md)（`@nocobase/jobs`） | 队列（`@nocobase/queue`，本文） |
| --- | --- | --- |
| 延迟投递（`delay`）与消息优先级（`priority`） | 不支持 | 支持 |
| 自定义 `jobIdProducer` 去重与批量发布（`publishMany`） | 不支持 | 支持 |
| 跨实例全局限速（`rateLimit`）与运行时 `configure` / `drain` | 不支持 | 支持 |
| 主动取消运行中任务（`cancelJob` / `cancelAllJobs`） | 不支持 | 支持 |
| 单消费实例内按通道（`withChannel`）多处理器并行扇出 | 不支持 | 支持 |
| 事务性事件发布与消费幂等去重 | 见 [消息代理](message-broker.md) | 见 [消息代理](message-broker.md) |

## 快速上手：消费与发布

在 NocoBase 3 中，队列围绕「逻辑队列名（`queue`）+ 消息通道（`channel`）」组织。消费者必须在应用启动前（`ServiceProvider.boot()`）注册好，应用就绪后再在业务代码中发布消息。

### 第一步：在 Provider 中注册消费者

在 `ServiceProvider.boot()`（`QueueServiceProvider.start()` 执行 `setup()` 之前）解析 `queueServiceToken`，通过 `withChannel()` 按通道过滤并注册消费处理器，在 `shutdown()` 中等待注销函数完成：

```ts
// server/providers/order-queue.ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **切勿在消费处理器内部 `await unregister()`**：`unregister()` 会等待所有正在执行的处理器返回，自调用会造成永久死锁。当队列的最后一个处理器注销时，本地消费会自动暂停。

### 第二步：在业务接口或服务中发布消息

`QueueServiceProvider.start()` 完成初始化后，即可在路由处理函数或业务服务中调用 `producer.publish()` 或 `publishMany()` 投递消息：

```ts
// 在路由处理函数或业务服务中
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// 单条发布（支持延迟、优先级与自定义去重键生成函数）
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// 批量发布（所有条目先通过序列化与选项校验，再统一写入）
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **自定义任务 ID 只能通过 `jobIdProducer`**：`PublishOptions` 经过严格白名单校验，不存在 `jobId` 字段；传入未声明字段会在运行期直接抛出 `TypeError`。
- **后端键永久绑定**：同一个逻辑队列名在首次调用 `producer` / `consumer` / `manager(queue, configKey?)` 时会永久绑定到所解析的后端配置键；之后对同一队列传入解析结果不同的 `configKey` 会直接抛错。

## 关键语义与运行时控制

### 消费语义、优先级与去重边界

- **跨实例竞争，单实例并行扇出**：集群中同一条消息只会被**一个**实例认领；该实例会并行调用当前队列已注册的全部处理器（各自拿到独立反序列化的消息副本）。任意一个处理器抛错都会使整条任务失败，重试时**所有处理器都会再次执行**；若所有处理器都因 `withChannel` 跳过该通道，任务直接视为完成。
- **优先级顺序陷阱**：与 BullMQ 一致，**未设置优先级（`priority: 0` 或省略）的任务最先执行**，其后才按 `1..2097151` 从小到大执行（数字越小优先级越高）。
- **自定义 `jobId` 约束**：`jobIdProducer` 必须返回非空字符串，**禁止纯数字字符串**（如 `'123'`），且**不能包含 `:`，除非恰好由 3 段冒号分隔组成**。去重仅在任务仍处于等待 / 延迟 / 活跃状态或留在完成 / 失败历史中时有效（`inMemory` 重启后不保留历史）。
- **序列化与 10 秒发布预算**：顶层 `undefined` 消息会转为 `{}`、`Date` 转为 ISO 字符串、`BigInt` 与循环引用抛错。单次发布硬上限为 **10 秒**（含惰性打开队列），超时抛错不保证消息未写入；Redis 下的 `publishMany` 经管道提交，网络故障可能部分写入，重试批量发布应配合稳定的 `jobIdProducer`。

### 动态配置、清空、取消与优雅停机

通过 `const manager = queue.manager('order-sync')` 可在运行时管理队列：

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`**：动态调整运行参数。注意只有 **`rateLimit` 会跨实例全局生效**（传入 `null` 清除已存限速），其余选项仅修改当前实例。
- **`await manager.drain({ delayed?: boolean })`**：清空物理队列中等待中（以及可选的延迟）任务，影响共享该物理队列的所有实例。
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`**（**同步方法，无需 `await`**）：仅向**本实例正在运行**的任务发出取消信号，`cancelJob` 返回 `boolean` 表示是否命中运行中任务。被取消的任务会以 `UnrecoverableError` 失败且不再重试，即使处理器忽略 `signal` 正常返回也是如此。
- **优雅停机与中断重入队**：`queueService.shutdown()` 停止拉取新任务后，先等待运行中任务完成（最多 `shutdownTimeoutMs`，默认 30 秒，期间仍可继续 `publish`）；超时后发出停机中断并再等 `cancellationGraceMs`（默认 5 秒）。因停机中断而中止的任务会重新放回等待队列，**不消耗 `attempts`**；若处理器无视信号超过宽限期，`shutdown()` 会 reject。

## 进阶：工作线程消费

当消费逻辑包含 CPU 密集型计算时，可用 `queue.createWorker(entry, options?)` 同步创建一个运行在 Node.js Worker Thread 中的 `ConsumeHandler`：

```ts
// server/workers/export-order.ts（模块模式，默认导出 WorkerConsumeHandler）
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// 在 Provider 的 boot() 中注册（仅 import type 避免主线程加载副作用）
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- 除模块模式外，也支持原生模式 `{ mode: 'native', workerOptions }`（配合 `defineWorker`，传入 `transferList` 时 `workerOptions` 须为按次返回函数），双向 RPC 使用 `@nocobase/worker-thread` 的 `createWorkerRpc`。
- 停机或取消触发宽限后，`createWorker` 会直接终止工作线程；注意高 `concurrency` 会按并发槽位乘以工作线程数量。

## 生产配置：调优与企业版 Redis 后端

### 调整本地并发与重试（config.yml）

与 `jobs` 一样，`queue` 配置根节点只允许 `default` 与 `backends`（旧版扁平顶层键会被 `validateAppQueueConfig` 直接拒绝，无内置 `QUEUE_*` 环境变量）。**特别注意：队列的内置内存适配器名为驼峰 `inMemory`**（不是 `memory`）。

默认模板的 `server/config/queue.ts` 仅预置了单进程 `inMemory` 后端（默认 `persistence.path: storage/queue`，`concurrency` 与 `attempts` 默认均为 `1`）。如需调优并发、重试或退避策略，可在 `config.yml` 中覆盖：

```yaml
# config.yml 调优示例
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

完整后端配置项与生效优先级（单次发布选项 > `manager.configure()` > 后端配置 > 默认值）：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `adapter` | 必填 | `'inMemory'`（内置）或 `'redis'`（企业版插件） |
| `namespace` | `appName` | 物理命名空间（非空、无控制字符、最大 256 UTF-8 字节） |
| `concurrency` | `1` | 每实例每队列的并发数（正整数） |
| `rateLimit` | 无 | `{ max, duration }`（毫秒，跨实例全局限速）；传入 `null` 清除已存限速 |
| `attempts` | `1` | 失败最大尝试次数（含首次） |
| `backoff` | 无 | 毫秒数或 `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }`（仅支持 BullMQ 内置策略） |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | 完成与失败历史保留策略（`age` 单位为秒） |
| `jobIdProducer` | 无 | 仅代码配置：`(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | 仅 `inMemory` 可用（非 `inMemory` 传入会报错） |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | 启动、停机等待与强制中断宽限时间（毫秒） |

内置 `inMemory` 禁止传入 `connection` 与 `queueBackend`，状态文件仅在正常关闭时写入 `<persistence.path>/queue.<base64url>.state.json`，崩溃会丢失未落盘变动，仅限单进程开发与测试使用。

### 多实例部署：切换企业版 Redis 后端

> [!NOTE]
> Redis 队列后端由企业版插件 `@nocobase/app-plugin-queue-redis`（基于 BullMQ）提供。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，使用前须在每个实例的 `server/plugins.ts` 中显式注册 `@nocobase/app-plugin-queue-redis/server`。

注册插件后，在 `config.yml` 中将默认后端切为 `redis`：

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- **不静默降级**：选中未注册适配器时启动直接抛错，绝不静默降级为 `inMemory`；`setup()` 会校验所有已注册适配器对应的后端配置。
- **Redis 运维要求**：须开启持久化与 `maxmemory-policy noeviction`；**不支持 Redis Cluster，也不可设置 ioredis `keyPrefix`**。需要自定义 BullMQ `BackendFactory` 时，可在应用自有 Provider 中注册 `new RedisQueueImplementation({ custom: factory })` 并通过 `queueBackend` 选择。

> [!NOTE]
> **旧版插件声明迁移提示**：旧版 `defineServerPlugin({ queue: { jobs } })` 已废弃并会被运行时忽略（启动时输出告警，`pnpm nocobase plugin inspect` 会报告 `SERVER_QUEUE_JOBS_DEPRECATED`）。请统一在 `ServiceProvider.boot()` 中通过 `queueServiceToken` 注册消费者，或改用 [后台任务](jobs.md)。

## 相关文档

- 常规一次性后台任务、定时任务执行器与工作线程：[后台任务](jobs.md)
- 基于事务发件箱与幂等收件箱的跨模块持久化领域事件：[消息代理](message-broker.md)
- 企业版共享 Redis 配置与多实例集群就绪检查：[使用手册 › 集群部署概览](../../../manual/operations/cluster/overview.md)
- 隔离测试环境、单机队列测试与多实例集成验证：[测试](../testing.md)
