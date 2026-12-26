---
title: 队列
metaDescription: "在 NocoBase 3 服务端使用 @nocobase/queue 与 queueServiceToken 实现带延迟、优先级、去重键、全局限速、主动取消与多处理器通道分发的消息队列，并配置内置 inMemory 与企业版 BullMQ Redis 后端。"
---

`@nocobase/queue` 与 `@nocobase/app-server/queue` 提供基于通道（channel）的 JSON 消息队列能力（`producer`、`consumer`、`manager`）。默认模板已在 `server/app.ts` 注册 `QueueServiceProvider`（提供 `queueServiceToken`），并在 `server/config/queue.ts` 中预置进程内持久化配置。

## 队列与后台任务的选型边界

常规后台任务和定时任务优先使用 [后台任务](jobs.md)（`@nocobase/jobs`）。只有当业务明确需要以下特性之一时再选用 `@nocobase/queue`：

| 特性 | `@nocobase/jobs` | `@nocobase/queue` |
| --- | --- | --- |
| 延迟投递（`delay`）与消息优先级（`priority`） | 不支持 | 支持 |
| 自定义 `jobIdProducer` 消息去重与批量发布（`publishMany`） | 不支持 | 支持 |
| 跨实例全局限速（`rateLimit`）与运行时 `configure` / `drain` | 不支持 | 支持 |
| 主动取消运行中任务（`cancelJob` / `cancelAllJobs`） | 不支持 | 支持 |
| 单个消费实例内按通道（`withChannel`）多处理器并行扇出 | 不支持 | 支持 |
| 事务性事件发布（Outbox）与消费幂等去重（Inbox） | 见 [消息代理](message-broker.md) | 见 [消息代理](message-broker.md) |

## 配置与后端选项

### server/config/queue.ts 与严格配置结构

与 `jobs` 一样，`queue` 配置根节点仅允许 `default` 与 `backends`（旧版扁平顶层键会被 `validateAppQueueConfig` 直接拒绝，无内置 `QUEUE_*` 环境变量）。**特别注意：队列的内置内存适配器名为驼峰 `inMemory`**（不是 `memory`）：

```yaml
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

完整后端配置项与优先级（单次发布选项 > `manager.configure()` > 后端配置 > 默认值）：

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

### 内置 inMemory 与企业版 Redis 后端

- **内置 `inMemory`**：禁止传入 `connection` 与 `queueBackend`；状态文件仅在正常关闭时写入 `<persistence.path>/queue.<base64url>.state.json`，崩溃会丢失变动，仅限单进程开发测试。
- **企业版 `@nocobase/app-plugin-queue-redis`**（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`）：基于 BullMQ 6.3.6，企业版模板预装在 `devDependencies` 中，启用前须在 `server/plugins.ts` 显式注册 `@nocobase/app-plugin-queue-redis/server`：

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

- 选中未注册适配器时启动直接抛错（绝不静默降级为 `inMemory`）；`setup()` 会校验所有已注册适配器对应的后端配置。
- Redis 须开启持久化与 `maxmemory-policy noeviction`；**不支持 Redis Cluster，也不可设置 ioredis `keyPrefix`**。需要自定义 BullMQ `BackendFactory` 时，可在应用自有 Provider 中注册 `new RedisQueueImplementation({ custom: factory })` 并通过 `queueBackend` 选择。

## 发布消息

### 使用 producer 发布与批量发布

`QueueServiceProvider.start()` 会调用 `queueService.setup()`，因此发布操作只能在应用启动完成后的运行时执行：

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// 单条发布（支持延迟、优先级、重试与自定义去重 ID）
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  { delay: 5_000, priority: 10, jobId: 'export-order-1' },
);

// 批量发布
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

同一逻辑队列名在首次调用 `producer` / `consumer` / `manager(queue, configKey?)` 时会永久绑定到所解析的后端配置键；之后若对同一队列传入解析结果不同的 `configKey`，会直接抛错。

### 优先级顺序、去重键与序列化边界

- **优先级顺序陷阱**：与 BullMQ 6.3.6 一致，**未设置优先级（`priority: 0` 或省略）的任务最先执行**，其后才按 `1..2097151` 从小到大执行（数字越小优先级越高）。
- **自定义 `jobId` 规则**：必须为非空字符串，**禁止纯数字字符串**（如 `'123'`），且**不能包含 `:`，除非恰好由 3 段冒号分隔组成**。去重仅在任务仍处于等待/延迟/活跃状态或留在完成/失败历史中时有效（`inMemory` 重启后不保留历史）。
- **序列化与发布预算**：顶层 `undefined` 消息会被转为 `{}`、`Date` 转为 ISO 字符串、`BigInt` 和循环引用抛错。单次发布硬上限为 **10 秒**（含惰性打开队列），超时抛错不保证消息未写入；Redis 下的 `publishMany` 经管道提交，网络故障可能部分写入，重试批量发布应配合稳定的 `jobIdProducer`。

## 消费消息与通道分发

### 在 boot 中注册消费者与 withChannel

必须在 `ServiceProvider.boot()`（`QueueServiceProvider.start()` 执行 `setup()` 之前）注册消费者，并在 `shutdown()` 中等待注销函数完成：

```ts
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
      withChannel('order.export', async (channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

### 多实例竞争与单实例多处理器语义

- **跨实例竞争**：同一条消息只会被集群中的**一个**实例认领。
- **单实例并行扇出**：认领消息的实例会抓取当前队列已注册的所有处理器并**并行调用**（各自拿到独立反序列化的消息副本）。任意一个处理器抛错都会导致整条任务失败，重试时**所有处理器都会再次执行**；若所有处理器都因 `withChannel` 跳过该通道，任务直接视为完成。
- **死锁警示**：**绝不可在消费处理器内部 `await unregister()`**，因为 `unregister()` 会等待正在执行的处理器结束，导致永久死锁。当队列最后一个处理器注销时，本地消费会自动暂停。

### 工作线程消费

需要隔离 CPU 密集消费时，调用 `queue.createWorker(entry, options?)` 生成 `ConsumeHandler`（模块模式默认导出 `WorkerConsumeHandler<T, THost>`，或 `mode: 'native'` 配合 `defineWorker`；双向 RPC 使用 `@nocobase/worker-thread` 的 `createWorkerRpc`）。停机或取消触发宽限后，`createWorker` 会立即终止工作线程；注意高 `concurrency` 会按并发槽位乘以工作线程数。

## 运行时管理、取消与优雅关闭

### 动态配置、清空与取消任务

通过 `const manager = queue.manager('order-sync')` 控制队列运行时：

- `await manager.configure({ concurrency, rateLimit, attempts, backoff })`：动态调整当前队列运行参数。
- `await manager.drain({ delayed?: boolean })`：清空等待中（及可选延迟）任务。
- `await manager.cancelJob(jobId, reason?)` / `cancelAllJobs(reason?)`：仅向**本实例正在运行**的任务发出取消信号；被取消的任务以 `UnrecoverableError` 失败且不再重试，即使处理器忽略 `signal` 正常返回也是如此。

### 优雅停机与中断重入队

`queueService.shutdown()` 停止拉取新任务后，先等待运行中任务完成（最多 `shutdownTimeoutMs`，默认 30 秒，期间运行中任务仍可继续 `publish`）；超时后触发中断并再等 `cancellationGraceMs`（默认 5 秒）。响应停机中断而中止的任务会重新放回队列头部/等待队列，**不消耗 `attempts`**；若处理器无视信号超过宽限期，`shutdown()` 会 reject。

## 插件旧声明废弃说明与验证测试

> [!WARNING]
> **旧插件声明 `defineServerPlugin({ queue: { jobs } })` 已废弃并被运行时忽略**：应用启动时若检测到插件声明了 `queue.jobs`，会打印一次告警，且 `pnpm nocobase plugin inspect` 会报告 `SERVER_QUEUE_JOBS_DEPRECATED`。请一律在 `ServiceProvider.boot()` 中通过 `queueServiceToken` 注册处理器，或迁移到 [后台任务](jobs.md)。

测试建议（见 [测试](../testing.md)）：使用独立 `persistence.path` 的 `inMemory` 后端验证延迟、优先级（确认 `priority: 0` 先于 `1`）、`jobId` 去重、`withChannel` 过滤、`cancelJob` 不重试以及停机重入队；多实例限速与 BullMQ 恢复须在真实 Redis 上验证。
