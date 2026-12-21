---
title: 后台任务、消息队列与 Worker 线程
metaDescription: 了解 @nocobase/jobs、@nocobase/queue、@nocobase/message-broker 与 @nocobase/worker-thread，涵盖后台任务、定时调度、任务队列、事务 Outbox/Inbox 消息队列和 Worker 线程。
---

NocoBase 3 提供四个协同工作的包处理 HTTP 请求之外的工作：`@nocobase/jobs` 负责后台任务与周期调度，`@nocobase/queue` 负责支持通道、延迟、优先级和限流的任务队列，`@nocobase/message-broker` 负责事务性 Outbox/Inbox 消息队列与外部系统通信，`@nocobase/worker-thread` 负责把 CPU 密集计算卸载到 Node.js Worker 线程。

## 选择后台任务、任务队列还是消息队列

后台任务、任务队列和消息队列都能在请求之外执行代码并在失败后重试，区别在于由谁消费、能保证什么：

| 需求 | 后台任务（`@nocobase/jobs`） | 任务队列（`@nocobase/queue`） | 消息队列（`@nocobase/message-broker`） |
| --- | --- | --- | --- |
| 主要用途 | 执行后台工作 | 为本应用的工作排队，并控制执行方式 | 把消息投递给相互独立的订阅，并与业务事务保持一致 |
| 业务事务提交后才发出 | 不支持 | 不支持 | `publish(message, { transaction })` 在同一事务中写入 Outbox |
| 一条消息由多方处理 | 不支持，一次提交只运行一个任务类 | 队列上的所有处理器都处理同一任务，全部成功才算完成，重试时全部重新执行 | 每个订阅各自确认、重试和进入死信 |
| 去重 | 无，每次提交都是新任务 | 同一任务 ID 仍存在时不重复添加；从历史中移除后可再次添加 | Inbox 在处理器的事务中记录（订阅，`messageId`） |
| 延迟、优先级、限流、取消 | 不支持 | 支持 | 只支持延迟重试 |
| 物理名称与消息格式 | 自动生成 | 自动生成，JSON 私有封装 | 按逻辑名称配置，与中间件中的资源对应；消息体为字节，附带消息头 |

以下情况使用消息队列：事件必须在业务数据提交后才发出；处理器写入数据库的结果对每条消息只能生效一次；多个订阅都要收到每一条消息；或者消息由其他系统产生或消费。只需在请求之外完成一项工作时使用后台任务；需要延迟、优先级、限流或取消时使用任务队列。是否涉及外部系统不是选择的依据。

在订阅处理器中再提交后台任务或任务队列时，提交操作与 Inbox 事务不是原子的：在事务内提交，重试时可能重复提交；事务提交后再提交，进程崩溃时可能丢失。提交任务队列时可以使用由消息派生的固定任务 ID 去重；后台任务的 `addJob()` 不接受 ID，需要在任务写入的结果上去重，例如为写入的数据加唯一约束。

## 后台任务

耗时处理可以交给 `@nocobase/jobs`，让请求只负责接收任务。宿主的 `jobExecutorServiceToken` 位于 `@nocobase/app-server/jobs`；通过它取得按插件或业务范围隔离的执行器。

### 定义与投递任务

将实现放在应用或插件的服务端目录，例如 `server/jobs/count-orders-job.ts`：

```ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export class CountOrdersJob extends Job<{ orderIds: string[] }> {
  static readonly jobName: string = 'orders.count';

  async execute(context: JobExecutionContext): Promise<void> {
    context.signal.throwIfAborted();
    for (let index = 0; index < this.payload.orderIds.length; index += 1) {
      context.signal.throwIfAborted();
      await context.reportProgress(
        ((index + 1) / this.payload.orderIds.length) * 100,
      );
    }
  }
}
```

载荷是可持久化的 JSON 数据，任务每次尝试都创建新实例。只传记录 ID 和必要参数；不要传连接、服务容器、函数、`Date`、`bigint` 或 `undefined`。需要日期时传 ISO 字符串。

将应用或插件的 `app.container` 传给启动逻辑，由公开 Token 解析宿主服务：

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { CountOrdersJob } from './count-orders-job.js';

export async function startOrderJobs(container: ServiceResolver) {
  const service = container.resolve(jobExecutorServiceToken);
  const executor = service.getJobExecutor('@example/orders');
  executor.registerJob(CountOrdersJob);
  await executor.setup();
  const receipt = await executor.addJob(
    new CountOrdersJob({ orderIds: ['order-1', 'order-2'] }),
  );
  return { executor, receipt };
}
```

所有消费进程都应在 `setup()` 前注册任务类。生产者本地知道这个类，不代表其他进程已经注册它。只投递的进程可用 `setup({ consume: false })`。实际业务中在 Provider 启动阶段初始化执行器，在接口或业务服务中 `addJob()`，关闭阶段等待执行器 `shutdown()`。

回执表示任务已被接收，不表示处理成功。`jobName`、应用命名空间和执行器 scope 共同影响持久任务的身份，已有任务尚未处理完时不要随意更名。

### 职责、存储、失败和停止

应用提供 jobs 配置与适配器，插件使用稳定的包名作为 scope 并注册自己的任务。示例把初始化和一次投递写在一起，便于看清流程；实际接入应保存执行器，在业务触发时投递。插件关闭自己的执行器，不关闭宿主共享的 Jobs 服务。

任务提交不自动与业务数据库事务组成原子操作。对于不能遗漏的后续处理，应设计持久待处理记录或 Outbox，并让任务消费保持幂等。应用接入见[后台任务与队列](../app/server/background-tasks-and-queues.md)，插件的完整 Provider 示例见[后台任务与国际化](../plugins/server/background-jobs-and-i18n.md)。

开发可用 memory，跨进程消费使用 Redis。内存适配器不能提供进程崩溃后的可靠恢复；Redis 的可靠性仍依赖其持久化和淘汰策略。

重试可能再次执行业务操作，外部请求和数据库写入需要幂等设计。`reportProgress()` 报告进度，不能作为业务完成的唯一依据；本地事件也不是持久任务历史。执行时检查 `signal` 并配合停止，避免关闭服务时继续使用已经释放的资源。CPU 密集的计算会阻塞主线程，可以放到下方的 Worker 线程中运行。

## 定时任务

`ScheduleExecutor` 按 Cron 或固定间隔触发任务，适合应用代码声明的清理、汇总和同步任务。需要可操作的定时任务列表、启停控制和执行记录时，接入定时任务插件。

### 声明规则与时间参数

从宿主 `jobExecutorServiceToken` 解析服务，并在 Provider 中调用下面的启动函数：

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

export async function startOrderSchedule(
  container: ServiceResolver,
  runDigest: (signal: AbortSignal) => Promise<void>,
) {
  const service = container.resolve(jobExecutorServiceToken);
  const executor = service.getScheduleExecutor('@example/orders');
  await executor.addJob({
    name: 'daily-digest',
    payload: {},
    options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
    execute: async ({ signal }) => runDigest(signal),
  });
  await executor.setup();
  return executor;
}
```

`runDigest` 是调用方提供的业务函数。规则注册应先于 `setup()`，这样消费开始时对应处理函数已经可用。相同稳定名称用于更新已有规则；更名不会自动删除旧名称的规则。

| 参数 | 含义 |
| --- | --- |
| `cron` | 五段或六段 Cron 表达式 |
| `every` | 固定间隔，毫秒；与 `cron` 二选一 |
| `tz` | Cron 时区，默认 UTC |
| `startDate` / `endDate` | 调度时间边界 |
| `limit` | 限制触发次数 |
| `immediately` | Cron 首次注册时立即触发的选项；受开始时间设置约束 |

显式声明业务时区，不要依赖部署机器的时区。周期调度不是实时保证：进程负载、暂停和重试都可能影响实际执行时间。汇总任务最好以业务时间窗口为输入，并能重复运行。

### 更新和关闭

`addJob()` 用稳定名称写入或更新规则；未变化的定义不会无故重置计划。修改规则可能重新安排后续执行，次数限制也会重新计算。需要明确处理旧规则的迁移。

应用关闭时调用 `shutdown()` 释放执行器，保留持久规则；`removeJob()` 用于业务上删除规则，不应在每次进程关闭时调用。配置并发、重试和保留策略时使用宿主的 jobs 配置。

任务处理应响应取消信号并保持幂等。本地执行事件不等于全局历史；需要历史、权限和管理页面时使用插件。

## 任务队列

`@nocobase/queue` 提供消息生产与消费。大多数后台业务可先用 `@nocobase/jobs`；需要通道、延迟、优先级、批量投递或限流控制时，再直接使用任务队列。

### 宿主服务与消息通道

应用通过 `@nocobase/app-server/queue` 的 `queueServiceToken` 共享队列连接和生命周期。`producer(name)` 和 `consumer(name)` 使用同一队列名，消息再按 channel 区分用途：

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

export function consumeOrderRefresh(
  container: ServiceResolver,
  refresh: (message: unknown, signal: AbortSignal) => Promise<void>,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.consumer('orders').consume(
    withChannel('refresh', async (_channel, message, signal) => {
      await refresh(message, signal);
    }),
  );
}

export async function requestOrderRefresh(container: ServiceResolver, orderId: string) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('refresh', { orderId });
}
```

这里的 `refresh` 由业务层提供，负责校验消息并执行操作。Provider 在 `boot()` 注册消费者，宿主 Queue Provider 在 `start()` 启动消费；投递应发生在启动完成后。保存 `consume()` 返回的注销函数，关闭时等待它完成，再释放业务依赖。

应用和插件都可以把 `app.container` 传给这两个函数。队列名应体现所属业务或插件，并让生产者和消费者使用相同约定。连接、适配器和命名空间由应用统一配置；插件只注销自己注册的消费者，不停止宿主共享的 Queue 服务。

需要任务类、执行进度与周期规则时优先使用 Jobs。需要页面订阅业务变更时使用[实时通信与 WebSocket](realtime-and-websocket.md)。队列适合让一个工作进程处理消息，不承担向每个在线页面广播的职责。

### 消费语义、配置与持久化

同一进程注册的处理器会并行处理该进程领取的消息，任一失败都可能让整条消息重试。因此其他已经成功的处理器也可能再次执行。不同进程之间竞争领取消息，这不是向所有进程广播。

`withChannel()` 只筛选通道，不校验载荷。`publish()` 的回执表示接收成功，不代表消费完成。自定义 Job ID 可在队列保留该任务期间去重，但不能替代业务幂等键。

队列适配器名称是 `inMemory` 和 `redis`，与 jobs 的 `memory` 配置名称不同。队列配置包含默认项、连接、命名空间、并发、重试、退避和限流等；同一队列第一次解析时绑定配置，后续不能用另一配置重解释它。

内存队列适合单机开发，正常关闭时保存的状态不能保证突然退出后恢复。Redis 需要匹配数据持久化和资源限制。批量消息会先做输入检查，但网络或 Redis 服务端失败仍可能导致部分投递成功。

处理器应响应取消信号。不要在处理器内部等待注销自身，否则可能等待自己的完成。CPU 密集的处理器可以放到 Worker 线程中运行。将成功记录与业务结果保存在可靠存储中，便于重复投递和故障恢复。

## 消息队列

`@nocobase/message-broker` 用于在应用内部、应用之间以及应用与外部系统之间发布和接收消息。业务代码只使用发布者和订阅的逻辑名称，由应用配置决定消息经由哪种中间件传递、对应哪些交换机和队列。默认模板已经注册了宿主的消息队列服务，以及提供 Outbox 和 Inbox 的 `@nocobase/app-plugin-message-broker`。

### 发布与订阅消息

下面以订单为例：创建订单时发布“订单已创建”事件，发货订阅收到后创建发货单。

从 `@nocobase/app-server/message-broker` 的 `messageBrokerServiceToken` 获取应用共享的服务。不要自己创建同名 Token，同名的 Token 也是另一个键，解析不到宿主服务。

在 Provider 的 `boot()` 中注册订阅。宿主的 `MessageBrokerServiceProvider` 在所有 Provider 完成 `boot()` 后，于 `start()` 中初始化服务，并按后端能力检查每个订阅的选项：

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { DatabaseConnection } from '@nocobase/db';
import type { StandardSchema, UnregisterHandler } from '@nocobase/message-broker';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

export interface OrderPlaced {
  readonly orderId: string;
  readonly customer: string;
}

export const orderPlacedSchema: StandardSchema<OrderPlaced> = z.object({
  orderId: z.string().min(1),
  customer: z.string().min(1),
});

export class OrderShipmentsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@example/order-shipments';
  private unregister?: UnregisterHandler;

  public override boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const transaction = context.transaction as DatabaseConnection;
        await transaction.repository('shipments').createOne({
          values: { orderId: message.body.orderId, customer: message.body.customer },
        });
      });
    return Promise.resolve();
  }

  public override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

每个订阅只能注册一个处理器。服务初始化后才注册的订阅会立即开始消费。`consume()` 返回注销函数，等它完成时，已经开始的处理都已结束；在 `shutdown()` 中调用并等待它，再释放处理器依赖的资源。

把业务事务传给 `publish()`，消息会和业务数据在同一事务中写入 Outbox，事务提交后再发送；事务回滚时，消息也不会发出：

```ts
import type { DatabaseConnection } from '@nocobase/db';
import type { MessageBrokerService } from '@nocobase/message-broker';
import type { OrderPlaced } from './order-shipments-provider.js';

export async function placeOrder(
  broker: MessageBrokerService,
  transaction: DatabaseConnection,
  order: { id: string; customer: string },
) {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
}
```

带事务的 `publish()` 在 Outbox 记录写入后即返回，回执中的 `deferred` 为 `true`。它需要注册 `@nocobase/app-plugin-message-broker`，可以在服务初始化前调用。Outbox 表位于默认数据库连接上，业务事务也要使用这个连接。

不带事务的 `publish()` 直接交给后端，等后端确认收到后返回，超过 10 秒未确认则失败。它要求服务已经初始化，所以不能在 `boot()` 中直接发布。

| 字段 | 说明 |
| --- | --- |
| `body` | 消息体，经编解码器转换为字节 |
| `messageId` | 标识一个业务事件，重新投递时保持不变；默认生成随机 UUID |
| `key` | 分区或排序键 |
| `type` | 消息类型，例如 `order.placed` |
| `headers` | 消息头，值必须是字符串 |
| `contentType` | 覆盖编解码器给出的内容类型 |
| `correlationId`、`replyTo` | 原样传递，需要请求与应答时由业务自行实现 |
| `timestamp` | 默认为发布时间 |

默认使用 `jsonCodec`。传入 `Buffer` 并原样发送时使用 `rawCodec`；也可以提供带有 `contentType`、`encode()` 和 `decode()` 的对象。编解码器通过 `publisher(name, { codec })` 或 `subscription(name, { codec })` 指定。

订阅的 `schema` 接受任意符合 [Standard Schema](https://standardschema.dev) 的校验器，例如 zod。解码或校验失败的消息不会进入处理器，也不会重试，直接按最终失败处理。

处理器正常返回即确认消息，抛出异常则请求重试。也可以从 `@nocobase/message-broker` 导入以下函数并返回其结果：

| 返回值 | 结果 |
| --- | --- |
| `ack()` | 确认消息 |
| `retry({ delay })` | 在 `delay` 毫秒后重试；后端不支持延迟重试时按最终失败处理 |
| `reject(reason)` | 不再重试，按最终失败处理 |

```ts
import { reject, retry } from '@nocobase/message-broker';

broker.subscription<ErpOrder>('erpOrders', { schema: erpOrderSchema, inbox: true })
  .consume(async (message, { transaction }) => {
    if (message.type !== 'order.updated') return reject('unknown type');
    if (!(await erpIsReady())) return retry({ delay: 30_000 });
    await saveErpOrder(message.body, transaction);
  });
```

示例中的 `ErpOrder`、`erpOrderSchema`、`erpIsReady()` 和 `saveErpOrder()` 由业务提供。

处理次数达到订阅的 `maxAttempts`，或处理器返回 `reject()` 时，后端按最终失败处理，例如把消息转入死信队列。失败原因可能随消息一起转发到死信，不要在异常信息和拒绝原因中写入敏感数据。

`context.attempt` 从 1 开始。服务关闭时 `context.signal` 会中止；中止后抛出异常或返回 `retry()`，消息会立即重新投递，即使已经达到次数上限，也不会因此转入死信。

### 投递语义与消息顺序

发送和接收两个方向都是“至少一次”：

- Outbox 只在中间件确认收到后才把记录标记为已发送。中间件确认后、标记前进程崩溃，这条消息会再发一次。
- 确认信息在途中丢失时，中间件会重新投递消息。

因此每条消息都需要一个固定的 `messageId`，标识这个业务事件，并在每次重发时保持不变。可以由事件派生，例如 `order-placed:<订单 ID>`；也可以为事件生成一次 UUID，与事件一起保存后重复使用。通过 Outbox 发布时，默认生成的 UUID 会随记录保存，重发时不变；不带事务的 `publish()` 重复调用而不指定 `messageId` 时，每次都会得到新的 ID。同一条记录的后续变更是新的事件，应使用新的 `messageId`。

处理器要能承受重复消息。可以自己检查结果是否已经生效，也可以在订阅上设置 `inbox: true`：

- 服务在一个事务中记录（订阅，`messageId`）并执行处理器，处理器通过 `context.transaction` 写入数据库。已经记录过的消息会被确认并跳过，不再执行处理器。
- 处理器抛出异常、返回 `retry()` 或 `reject()` 时，业务写入和 Inbox 记录一起回滚。
- Inbox 只在 `inboxRetention`（默认 7 天）内记得一条消息，也只保护经 `context.transaction` 写入的数据。调用外部接口、发送邮件等操作需要业务自行防止重复执行。

只有同时满足以下条件时，相同 `key` 的消息才按发布顺序处理：

- 后端声明了 `orderedByKey` 能力；
- 订阅配置了 `ordered: true`。

Outbox 在同一轮发送中，会让失败消息之后、相同 `key` 的消息等待，不越过它；跨轮次的重试仍可能打乱顺序。发送状态快照时，在消息中携带版本号，由接收方丢弃过期的版本；必须按顺序应用的增量事件，需要自行设计排序方案，例如为每个 `key` 维护序号。

### 后端配置、能力与资源检查

应用配置中的 `messageBroker` 一节定义后端，并把逻辑名称映射到物理资源。默认模板在 `server/config/message-broker.ts` 中使用进程内的 `inMemory` 后端：

```ts
defaults: () => ({
  default: 'memory',
  backends: { memory: { adapter: 'inMemory' } },
}),
```

生产环境通常在运行配置中替换为实际的中间件，例如：

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection: # 账号、端口和 TLS 等参数见集群适配
        host: rabbitmq.internal
        vhost: my-app-production
      publishers:
        orderEvents:
          exchange: orders.events
          routingKey: order.placed
      subscriptions:
        orderShipments:
          queue: orders.shipments
          maxAttempts: 5
          retryDelay: 10000
          concurrency: 4
```

绑定规则如下：

- 逻辑名称绑定到在 `publishers` 或 `subscriptions` 中声明它的后端，未声明时使用 `default` 指定的后端。
- 只有允许隐式绑定的后端才接受未声明的名称。`inMemory` 允许，生产后端不允许。
- 同一个名称在两个后端中声明会报错。

更换中间件只需修改这一节，业务代码不变。每种后端的连接参数和物理名称由其实现定义，RabbitMQ 的完整配置见[多实例与集群适配](../app/engineering/cluster-adaptation.md)。

除后端定义的物理名称外，每个订阅绑定都接受以下选项：

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `maxAttempts` | 后端的默认值，没有则为 `3` | 每条消息的最多处理次数，包含第一次 |
| `retryDelay` | `0` | 失败后等待多少毫秒再重新投递 |
| `concurrency` | `1` | 每个实例同时处理的消息数 |
| `ordered` | `false` | 是否按 `key` 保持顺序 |

`inMemory` 只在当前进程内传递消息，不在实例之间共享。进程退出时，所有消息都会丢失，包括 Outbox 已经交给它、标记为已发送的消息。它适合开发和测试，不适合生产或多实例部署。`inMemory` 使用 topic 组织消息：`publishers.<名称>.topic` 和 `subscriptions.<名称>.topic` 指定绑定的 topic（未指定时等于逻辑名称），同一 topic 的每个订阅都会收到发布到该 topic 的每条消息，设置 `topics` 列表后所有绑定的 topic 都必须在列表中：

```ts
defaults: () => ({
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents' },
      },
    },
  },
}),
```

每个后端都声明自己支持的能力。配置或调用需要后端不支持的能力时，服务会直接拒绝，而不是悄悄降级：

| 能力 | 需要它的配置或调用 | 检查时机 |
| --- | --- | --- |
| `perMessageAck` | `concurrency` 大于 1 | 初始化时 |
| `delayedRetry` | `retryDelay` 大于 0 | 初始化时 |
| `delayedRetry` | 处理器返回 `retry({ delay })` | 调用时，不支持则按最终失败处理 |
| `orderedByKey` | `ordered: true` | 初始化时 |
| `deadLetter` | 最终失败处理 | 初始化时 |

`inMemory` 支持全部四项能力。订阅设置 `inbox: true` 需要已注册 Inbox，带事务的 `publish()` 需要已注册 Outbox，这两项也会检查。

应用不会创建交换机、队列、topic 或消费组，这些资源由运维人员创建，其他系统也依赖它们的名称和设置。初始化时，每个后端都会检查配置中引用的资源是否存在，缺少时启动失败，并在一条错误中列出每个缺少的资源及使用它的逻辑名称，例如：

```text
Message broker backend "rabbit" is missing exchange "shop.orders" (publisher "orderEvents")
```

初始化之后才首次使用的名称，在首次调用时绑定并检查，带事务的发布也一样，这样中间件无法路由的消息会让调用方立即失败，而不是滞留在 Outbox 中。检查失败后，下次调用会再次检查，运维人员补建资源后无需重启即可生效。

`describe()` 返回默认后端、各后端的适配器和能力、是否在实例之间共享，正在使用的逻辑名称及其后端，以及 Outbox 和 Inbox 是否已注册。状态页可以据此提示配置问题。

### Outbox、Inbox 与 RabbitMQ 接入

`@nocobase/app-plugin-message-broker` 在默认数据库连接上创建 `messageBrokerOutbox` 和 `messageBrokerInbox` 两张表，并运行 Outbox 的发送进程。它不提供后端，可以与任意后端配合；注册中间件后端时，不要移除这个插件。

Outbox 发送消息的机制如下：

- 带事务的发布在业务事务中增加一次写入。事务提交后，当前实例立即发送；此外每个实例每隔 `pollInterval` 检查一次，发送崩溃或繁忙的实例遗留的消息。
- 每轮最多读取 100 条到期记录并发布，中间件确认的记录标记为已发送。未确认的记录按 2 秒起、逐次加倍、最长 5 分钟的间隔重试，不限次数：业务数据已经提交，消息不会被丢弃。记录的 `attempts` 和 `lastError` 显示重试次数和最近一次失败原因。
- 空闲时每轮只执行一次索引查询，不加锁。有到期记录时，实例取得并发锁 `message-broker:outbox` 后再读取并发送，因此同一时间只有一个实例在发送某条记录。多实例部署时需要共享的并发控制后端，例如 Redis；使用进程内锁时，各实例会各自发送，接收方只能依靠 `messageId` 去重。
- 存入 Outbox 的消息体在所有数据库上都限制为 64 KB。数据较大时，在消息中发布它的引用，例如记录 ID 或文件地址。

已发送的 Outbox 记录和 Inbox 记录会定期删除，每个实例每小时最多清理一次，清理同样使用上述并发锁。保留时间在 `messageBrokerOutbox` 一节中配置，单位为毫秒，所有字段都可省略：

```yaml
messageBrokerOutbox:
  pollInterval: 5000
  outboxRetention: 86400000
  inboxRetention: 604800000
```

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `pollInterval` | `5000`（5 秒） | 每个实例检查待发送消息的间隔 |
| `outboxRetention` | `86400000`（1 天） | 已发送记录保留多久，便于排查；`0` 表示在下次清理时删除 |
| `inboxRetention` | `604800000`（7 天） | 已处理消息记录保留多久，即能识别重复投递的时间范围 |

`inboxRetention` 应长于中间件可能重新投递同一消息的时间，否则超出保留期的重复消息会再次执行处理器。

生产环境和多实例部署需要把 `inMemory` 换成在实例之间共享的中间件。目前提供的生产后端是商业插件 `@nocobase/app-plugin-message-broker-rabbitmq`：

- 在应用中注册 RabbitMQ 插件，保留 `@nocobase/app-plugin-message-broker`，由后者继续提供事务内发布和 Inbox 去重。
- 在 `messageBroker` 中新增 `rabbitmq` 后端：发布者对应交换机和路由键，订阅对应队列，失败重试和死信分别对应重试队列和死信队列。
- 由 RabbitMQ 管理员预先创建交换机、队列、绑定和死信设置，并为应用账号授予相应权限。
- 多实例部署时，并发控制同时改用 Redis 后端，避免多个实例重复发送 Outbox 中的消息。

接收外部系统的消息时，把订阅映射到外部系统发布消息的队列；外部系统也可以通过同一中间件读取应用发布的消息。消息体不是 JSON 时，为订阅指定 `rawCodec` 或自定义编解码器。插件注册、RabbitMQ 配置、资源清单和账号权限见[多实例与集群适配](../app/engineering/cluster-adaptation.md)。

## Worker 线程

后台任务和任务队列的处理函数默认运行在主线程。处理函数中的长时间同步计算会阻塞事件循环，在计算结束前，应用无法响应其他请求。`@nocobase/jobs` 和 `@nocobase/queue` 都提供 `createWorker`，可以把这类计算放到 Node.js 的 Worker 线程中运行，同时保留原有的投递、重试和关闭流程。两者都基于 `@nocobase/worker-thread`，要求 Node.js 24 或更高版本。

### 什么时候使用 Worker 线程

适合 CPU 密集的处理，例如压缩或生成文件、汇总大量记录、解析大文档。主要时间花在等待数据库、HTTP 或文件读写的处理不会阻塞事件循环，继续在主线程运行即可。

每次执行（后台任务的每次尝试、定时任务的每次触发、队列消息的每次处理和重试）都会启动一个新的 Worker 线程，执行结束后线程退出，没有线程池。启动 Worker 线程有固定开销，耗时很短的处理不值得放进 Worker 线程。

Worker 线程不改变排队方式：并发、重试、持久化和恢复仍由执行器或队列及其后端负责，不会多出第二层队列或额外的重试。同时运行的 Worker 线程数等于同时进行的执行数：

- 后台任务中，执行器的 `concurrency` 同时限制它运行的 Worker 线程数。
- 任务队列中，每条消息上每个匹配的 Worker 处理器各占一个 Worker 线程。`concurrency` 为 4、有两个匹配的 Worker 处理器时，最多同时运行 8 个 Worker 线程。

### 在后台任务与定时任务中使用

下面的例子用 Brotli 压缩订单导出文件。`brotliCompressSync` 是同步的 CPU 密集操作，放在主线程会阻塞请求，放在 Worker 线程中则不会。

每个 Worker 任务放在单独的模块中，并从 `@nocobase/jobs/worker` 导入声明类型。普通任务继承 `WorkerJob<TPayload>`，而不是 `Job`：

```ts
// server/order-exports/compress.worker.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export interface CompressExportInput {
  readonly filePath: string;
}

export default class CompressExportJob extends WorkerJob<CompressExportInput> {
  static readonly jobName = 'orders.compress-export';

  override async execute({
    signal,
    reportProgress,
  }: JobExecutionContext): Promise<void> {
    const contents = await readFile(this.payload.filePath, { signal });
    signal.throwIfAborted();
    // 同步压缩在 Worker 线程中执行，不阻塞主线程
    const compressed = brotliCompressSync(contents);
    await writeFile(`${this.payload.filePath}.br`, compressed, { signal });
    await reportProgress(100);
  }
}
```

类必须声明自己的 `static readonly jobName`，规则与普通任务相同。`execute` 接收常规的 `JobExecutionContext`，可以读取 `signal`、`jobId`、`attempt`，并通过 `reportProgress` 报告进度。Worker 线程中可以直接使用 `node:fs`、`node:zlib` 等 Node.js 模块，但拿不到应用的服务容器和数据库连接；需要业务数据时可使用下方介绍的 Worker RPC。`WorkerJob` 不是 `Job`，不能直接注册，要先经过 `createWorker` 转换。

定时任务仍是带 `name`、`options` 和 `payload` 的对象，用 `WorkerScheduleJob<TPayload>` 标注类型：

```ts
// server/order-exports/compress.schedule.worker.ts
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerScheduleJob } from '@nocobase/jobs/worker';

const schedule: WorkerScheduleJob<{ directory: string }> = {
  name: 'nightly-export-compression',
  options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
  payload: { directory: '/data/order-exports' },
  async execute({ signal }) {
    const names = await readdir(this.payload.directory);
    const pending = names.filter(
      (name) => name.endsWith('.csv') && !names.includes(`${name}.br`),
    );
    for (const name of pending) {
      signal.throwIfAborted();
      const filePath = join(this.payload.directory, name);
      const contents = await readFile(filePath, { signal });
      await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
    }
  },
};

export default schedule;
```

触发时 `execute` 的 `this` 指向声明的对象，因此可以读取 `this.payload`。上下文是常规的 `ScheduleExecutionContext`，没有进度和尝试次数。示例中的目录只作演示，实际应使用应用配置的存储目录。

从宿主的 `jobExecutorServiceToken` 取得服务，把 Worker 模块的文件 URL 和导出的类型传给 `createWorker`：

```ts
// server/order-exports/start.ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressSchedule from './compress.schedule.worker.js';
import type CompressExportWorker from './compress.worker.js';

export async function startExportCompression(container: ServiceResolver) {
  const jobs = container.resolve(jobExecutorServiceToken);

  const CompressExportJob = await jobs.createWorker<
    typeof CompressExportWorker
  >(new URL('./compress.worker.js', import.meta.url));
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(CompressExportJob);
  await executor.setup();

  const schedule = await jobs.createWorker<typeof compressSchedule>(
    new URL('./compress.schedule.worker.js', import.meta.url),
  );
  const scheduler = jobs.getScheduleExecutor('@example/orders');
  await scheduler.addJob(schedule);
  await scheduler.setup();

  return {
    executor,
    scheduler,
    compress: (filePath: string) =>
      executor.addJob(new CompressExportJob({ filePath })),
  };
}
```

`createWorker` 在主线程导入模块，检查导出并读取 `jobName`，或者定时任务的 `name`、`options` 和 `payload`；它不运行 `execute`，也不启动 Worker 线程。载荷类型从导出推断，投递时不用重复声明。

- 普通任务得到一个继承 `Job` 的类，`registerJob` 和 `addJob` 都要使用这同一个类。每次调用 `createWorker` 都会返回新类，执行器会拒绝同名的第二个类，所以只创建一次并保存下来。
- 定时任务得到普通的 `ScheduleJob` 对象，交给 `ScheduleExecutor.addJob`，规则比较和更新方式与其他定时任务相同。
- URL 指向运行时实际加载的文件。TypeScript 编译后应指向输出的 `.js` 文件。
- 模块用具名导出时，通过 `exportName` 选择导出，默认是 `default`。

和其他后台任务一样，在 Provider 的 `start()` 中调用启动函数并保存执行器，业务代码通过保存的类投递，`shutdown()` 中关闭执行器。

### 在任务队列中使用

消费函数放在单独的模块中，作为默认导出。参数与普通消费处理器相同：

```ts
// server/order-exports/compress.consumer.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerConsumeHandler } from '@nocobase/queue';

const consume: WorkerConsumeHandler<{ filePath: string }> = async (
  _channel,
  { filePath },
  signal,
) => {
  const contents = await readFile(filePath, { signal });
  signal.throwIfAborted();
  // 同步压缩在 Worker 线程中执行，不阻塞主线程
  await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
};

export default consume;
```

队列忽略返回值；写文件等必须完成的操作，要在返回前等待完成。

`queue.createWorker` 同步返回一个普通的消费处理器，可以像其他处理器一样用 `withChannel` 筛选通道：

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressConsumer from './compress.consumer.js';

export function consumeExportCompression(container: ServiceResolver) {
  const queue = container.resolve(queueServiceToken);
  const handler = queue.createWorker<typeof compressConsumer>(
    new URL('./compress.consumer.js', import.meta.url),
  );
  return queue.consumer('orders').consume(withChannel('compress', handler));
}

export async function requestExportCompression(
  container: ServiceResolver,
  filePath: string,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('compress', { filePath });
}
```

注册时不加载模块，处理消息时才在 Worker 线程中加载默认导出。与其他消费者一样，在 Provider 的 `boot()` 中注册并保存返回的注销函数，关闭时等待它完成；投递在队列启动后进行。注销会等待已开始的处理结束，包括其中的 Worker 线程退出。

### 通过 RPC 调用主线程服务

Worker 线程中拿不到应用的服务容器、数据库连接或请求上下文。需要读写业务数据时，由主线程定义一组方法，通过 `createWorkerRpc` 交给 `createWorker`，Worker 线程再通过 `host` 调用这些方法。下面的例子按客户汇总一个销售渠道的订单金额：Worker 线程向主线程读取订单明细，在 Worker 线程中计算，再交给主线程保存。

先在主线程一侧定义方法。`OrderSummaryServices` 由应用提供，可以是 Repository 或业务服务；`createOrderSummaryHost` 只暴露 Worker 线程需要的两个方法：

```ts
// server/order-summary/host.ts
export interface OrderLine {
  readonly customerId: string;
  readonly amount: number;
}

export interface OrderSummaryServices {
  readonly orders: {
    listLines(salesChannel: string): Promise<OrderLine[]>;
  };
  readonly summaries: {
    save(salesChannel: string, totals: Record<string, number>): Promise<void>;
  };
}

export function createOrderSummaryHost(services: OrderSummaryServices) {
  return {
    loadOrderLines: (salesChannel: string) =>
      services.orders.listLines(salesChannel),
    saveSummary: (salesChannel: string, totals: Record<string, number>) =>
      services.summaries.save(salesChannel, totals),
  };
}

export type OrderSummaryHost = ReturnType<typeof createOrderSummaryHost>;
```

Worker 模块用第二个类型参数声明需要的主线程方法，并通过 `execute` 的第二个参数取得 `host`。在 Worker 线程中，每个主线程方法都返回 Promise：

```ts
// server/order-summary/summary.worker.ts
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob, type WorkerContext } from '@nocobase/jobs/worker';

import type { OrderSummaryHost } from './host.js';

export default class OrderSummaryJob extends WorkerJob<
  { salesChannel: string },
  OrderSummaryHost
> {
  static readonly jobName = 'orders.summary';

  override async execute(
    { signal }: JobExecutionContext,
    { host }: WorkerContext<OrderSummaryHost>,
  ): Promise<void> {
    const lines = await host.loadOrderLines(this.payload.salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const line of lines) {
      totals[line.customerId] = (totals[line.customerId] ?? 0) + line.amount;
    }
    await host.saveSummary(this.payload.salesChannel, totals);
  }
}
```

注册时用 `createWorkerRpc` 包装这些方法，作为 `rpc` 传给 `createWorker`：

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { createWorkerRpc } from '@nocobase/worker-thread';

import { createOrderSummaryHost, type OrderSummaryServices } from './host.js';
import type OrderSummaryWorker from './summary.worker.js';

export async function startOrderSummaries(
  container: ServiceResolver,
  services: OrderSummaryServices,
) {
  const jobs = container.resolve(jobExecutorServiceToken);
  const rpc = createWorkerRpc(createOrderSummaryHost(services));
  const OrderSummaryJob = await jobs.createWorker<typeof OrderSummaryWorker>(
    new URL('./summary.worker.js', import.meta.url),
    { rpc },
  );
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(OrderSummaryJob);
  await executor.setup();
  return { executor, OrderSummaryJob };
}
```

定时任务的写法相同：`WorkerScheduleJob<TPayload, THost>` 的 `execute` 同样从第二个参数取得 `host`。任务队列中，`host` 位于消费函数的第四个参数，注册时同样传入 `rpc`：

```ts
const consume: WorkerConsumeHandler<{ salesChannel: string }, OrderSummaryHost> =
  async (_channel, { salesChannel }, signal, { host }) => {
    const lines = await host.loadOrderLines(salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const { customerId, amount } of lines) {
      totals[customerId] = (totals[customerId] ?? 0) + amount;
    }
    await host.saveSummary(salesChannel, totals);
  };

const handler = queue.createWorker<typeof consume>(
  new URL('./summary.consumer.js', import.meta.url),
  { rpc: createWorkerRpc(createOrderSummaryHost(services)) },
);
```

调用 `createWorkerRpc` 的应用或插件要把 `@nocobase/worker-thread` 声明为依赖。

- `createWorkerRpc` 接收由函数和嵌套命名空间组成的普通对象，只有对象自身可枚举的函数属性能被调用，`then` 不能用作命名空间名。只暴露 Worker 线程需要的方法，并在这些方法中校验参数和权限。
- Worker 模块声明的主线程类型在 `createWorker` 处做类型检查：缺少方法或签名不兼容时编译失败。不调用主线程方法的 Worker 模块可以不传 `rpc`。提供的方法可以多于某个 Worker 模块需要的，同一组方法可以供多个 Worker 模块共用。
- 参数和返回值经过结构化克隆，只传 ID 和记录这类数据，不传服务对象、函数或连接。
- 一次主线程调用默认最多等待 30 秒。超时、取消或 Worker 线程结束只会停止 Worker 线程一侧的等待，主线程上已经开始的操作仍可能完成并提交。支持取消的操作应接收取消信号，可能被重试的写入要保持幂等。

### 编写 Worker 模块与原生 Worker 入口

编写 Worker 模块时需遵守以下约定：

- **模块会被加载多次。** 每次执行都会在新的 Worker 线程中重新加载模块，后台任务的 `createWorker` 还会先在主线程导入一次。主线程和 Worker 线程之间不共享类、单例或静态状态，每次执行开始时模块状态都是全新的。
- **顶层只放声明。** 不要在模块顶层建立连接、启动定时器、调用 `defineWorker` 或执行计算。
- **只按类型导入主线程服务。** 模块的依赖也会在 Worker 线程中加载，因此主线程一侧的服务和 `host.ts` 这类文件只用 `import type` 导入。
- **数据会被复制。** 后台任务的载荷以结构化克隆传入 Worker 线程；队列消息先经过队列的 JSON 序列化，再传入 Worker 线程。在 Worker 线程中修改它们不会影响主线程。
- **文件扩展名以运行时为准。** 使用 TypeScript 构建时，`new URL()` 和导入路径都写编译后的 `.js`。

不经过后台任务或任务队列，也可以用 `@nocobase/worker-thread` 的 `runWorker` 直接在 Worker 线程中执行一次计算，并在主线程等待结果。例如导入订单 CSV 前，在 Worker 线程中解析并校验整个文件，再把结果返回给接口。

入口文件在顶层调用一次 `defineWorker`，处理函数接收任务数据和 Worker 上下文，返回值就是结果：

```ts
// server/order-imports/validate-worker.ts
import { readFile } from 'node:fs/promises';

import { defineWorker } from '@nocobase/worker-thread/worker';

export interface ValidateTask {
  readonly filePath: string;
}

export interface ValidateResult {
  readonly rows: number;
  readonly errors: string[];
}

defineWorker<ValidateTask, ValidateResult>(async ({ filePath }, { signal }) => {
  const text = await readFile(filePath, { encoding: 'utf8', signal });
  const lines = text.split('\n').filter((line) => line.length > 0);
  const errors: string[] = [];
  for (const [index, line] of lines.entries()) {
    const [orderNo, , amount] = line.split(',');
    if (!orderNo || Number.isNaN(Number(amount))) {
      errors.push(`Line ${index + 1}: invalid order row`);
    }
  }
  return { rows: lines.length, errors };
});
```

主线程用 `runWorker` 启动 Worker 线程。每次调用启动一个新的 Worker 线程，等它退出后才返回结果：

```ts
// server/order-imports/validate.ts
import { runWorker } from '@nocobase/worker-thread';

import type { ValidateResult, ValidateTask } from './validate-worker.js';

export async function validateOrderImport(
  filePath: string,
  signal: AbortSignal,
): Promise<ValidateResult> {
  const outcome = await runWorker<ValidateTask, ValidateResult>({
    entry: new URL('./validate-worker.js', import.meta.url),
    task: { filePath },
    signal,
    taskTimeout: 60_000,
  });
  if (outcome.status === 'done') return outcome.value;
  if (outcome.status === 'failed') throw outcome.error;
  throw signal.reason;
}
```

`runWorker` 返回三种结果：`done` 带返回值，`failed` 带错误，`interrupted` 表示 `signal` 中止。它不限制并发，由请求触发时要自己控制同时运行的 Worker 线程数，避免大量请求同时启动线程。

| 选项 | 含义 |
| --- | --- |
| `entry` | `new Worker` 接受的任何形式：绝对路径、相对工作目录的路径、`file:` 或 `data:` URL，或配合 `workerOptions: { eval: true }` 的源码。只使用服务端自己的可信入口 |
| `task` | 传给处理函数的数据，经过结构化克隆 |
| `signal` | 中止时通知 Worker 线程；已中止时不启动 Worker 线程 |
| `abortTimeout` | 中止后等待 Worker 线程自行结束的毫秒数，超时则终止，默认 5000，`0` 表示立即 |
| `startupTimeout` | 等待入口完成握手的毫秒数，默认 30000 |
| `taskTimeout` | 握手后执行的最长毫秒数，超时则终止 Worker 线程；默认不限制 |
| `onProgress` | 接收处理函数通过 `reportProgress` 报告的进度；不提供时进度被丢弃 |
| `rpc` | `createWorkerRpc` 创建的主线程方法 |
| `workerOptions` | 原样传给 `new Worker`。传递缓冲区或端口时提供函数，为每次执行生成新的 `workerData` 和 `transferList` |

后台任务和任务队列的 `createWorker` 也接受 `mode: 'native'`，用于包装这种 `defineWorker` 入口。后台任务需要另外提供 `type: 'job'` 和 `name`，或者 `type: 'schedule'` 以及 `name`、`options`、`payload`；任务队列的入口接收 `{ channel, message }`。

### 失败、取消与关闭

Worker 线程中抛出的错误会带着名称、消息、堆栈以及可克隆的 `code` 和 `cause` 回到主线程。以下情况都算作一次失败，按后台任务的 `attempts` 或队列的重试设置处理：

- 处理函数抛出错误
- 模块导出无效或 Worker 线程启动失败
- 载荷无法克隆，或 Worker 线程中出现未捕获的异常
- Worker 线程没有返回结果就退出
- 主线程方法调用失败

后台任务中，这类失败的事件原因为 `execute-failed`。队列中，Worker 处理器失败与其他处理器失败一样，会让整条消息重试。

取消和关闭时，后台任务与任务队列的处理不同：

| 情况 | 后台任务 | 任务队列 |
| --- | --- | --- |
| 执行器或队列关闭 | Worker 线程的 `signal` 中止；超过 `abortTimeout`（默认 5000 毫秒，`0` 表示立即）仍未结束时终止 Worker 线程 | 先等待队列配置的关闭时长，再停止 Worker 线程，被中断的消息回到等待状态 |
| 主动取消 | 无单独取消接口 | 管理器 `cancelJob()` 立即终止 Worker 线程，消息失败且不重试 |
| 中断后的结果 | 普通任务保留原任务 ID，下次启动时恢复，不消耗尝试次数；定时任务的这次触发失败，规则保留 | 关闭前已经返回结果的消息保持完成 |

纯同步的计算看不到中止信号，例如正在执行的 `brotliCompressSync`，只能在宽限期后被终止。后台任务中，被中止的普通任务只要仍然正常完成，就按完成处理；中止后出现的其他错误，例如处理函数自己的超时导致的 `AbortError`，仍算作普通失败。

Worker 线程被终止后，它发起的主线程操作仍可能继续执行，因此写入要保持幂等，可以使用后台任务的 `jobId` 或稳定的业务键。

## 接口与实现

- [Job contracts、execution 与 schedule executor](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/jobs/README.md)
- [Jobs worker threads](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/README.md#running-cpu-heavy-work-in-worker-threads)
- [Jobs worker examples](https://github.com/nocobase/nocobase/tree/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/examples)
- [Host jobs service](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/jobs/index.ts)
- [Host jobs service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/jobs/token.ts)
- [Queue API and guarantees](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/queue/README.md)
- [Queue Worker handlers](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/README.md#running-cpu-intensive-handlers-in-worker-threads)
- [Queue Worker RPC example](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/examples/with-rpc.ts)
- [Host queue service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/queue/token.ts)
- [Worker thread runner](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/worker-thread/README.md)
- [Message broker API, semantics and backend contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/libs/message-broker/README.md)
- [Outbox, inbox and relay](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/plugins/app-plugin-message-broker/README.md)
- [Host message broker service contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/app/app-server/src/message-broker/token.ts)
- [Example plugin: orders, shipments and payments](https://github.com/nocobase/nocobase/tree/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/examples/app-plugin-message-broker-example)
