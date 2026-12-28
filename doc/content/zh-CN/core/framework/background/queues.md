---
title: 消息队列
deprecated: true
---

`@nocobase/message-broker` 用于在应用内部、应用之间以及应用与外部系统之间发布和接收消息。业务代码只使用发布者和订阅的逻辑名称，由应用配置决定消息经由哪种中间件传递、对应哪些交换机和队列。默认模板已经注册了宿主的消息队列服务，以及提供 Outbox 和 Inbox 的 `@nocobase/app-plugin-message-broker`。

## 选择后台任务、任务队列还是消息队列

三者都能在请求之外执行代码并在失败后重试，区别在于由谁消费、能保证什么：

| 需求 | [后台任务](jobs.md) `@nocobase/jobs` | [任务队列](task-queues.md) `@nocobase/queue` | 消息队列 `@nocobase/message-broker` |
| --- | --- | --- | --- |
| 主要用途 | 执行后台工作 | 为本应用的工作排队，并控制执行方式 | 把消息投递给相互独立的订阅，并与业务事务保持一致 |
| 业务事务提交后才发出 | 不支持 | 不支持 | `publish(message, { transaction })` 在同一事务中写入 Outbox |
| 一条消息由多方处理 | 不支持，一次提交只运行一个任务类 | 队列上的所有处理器都处理同一任务，全部成功才算完成，重试时全部重新执行 | 每个订阅各自确认、重试和进入死信 |
| 去重 | 无，每次提交都是新任务 | 同一任务 ID 仍存在时不重复添加；从历史中移除后可再次添加 | Inbox 在处理器的事务中记录（订阅，`messageId`） |
| 延迟、优先级、限流、取消 | 不支持 | 支持 | 只支持延迟重试 |
| 物理名称与消息格式 | 自动生成 | 自动生成，JSON 私有封装 | 按逻辑名称配置，与中间件中的资源对应；消息体为字节，附带消息头 |

以下情况使用消息队列：事件必须在业务数据提交后才发出；处理器写入数据库的结果对每条消息只能生效一次；多个订阅都要收到每一条消息；或者消息由其他系统产生或消费。只需在请求之外完成一项工作时使用后台任务；需要延迟、优先级、限流或取消时使用任务队列。是否涉及外部系统不是选择的依据。

在订阅处理器中再提交后台任务或任务队列时，提交操作与 Inbox 事务不是原子的：在事务内提交，重试时可能重复提交；事务提交后再提交，进程崩溃时可能丢失。提交任务队列时可以使用由消息派生的固定任务 ID 去重；后台任务的 `addJob()` 不接受 ID，需要在任务写入的结果上去重，例如为写入的数据加唯一约束。

## 发布和订阅消息

下面以订单为例：创建订单时发布“订单已创建”事件，发货订阅收到后创建发货单。

### 获取服务并注册订阅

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

### 在业务事务中发布消息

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

### 消息内容与编解码

| 字段 | 说明 |
| --- | --- |
| `body` | 消息体，经编解码器转换为字节 |
| `messageId` | 标识一个业务事件，重新投递时保持不变；默认生成随机 UUID |
| `key` | 分区或排序键，见[消息顺序](#消息顺序) |
| `type` | 消息类型，例如 `order.placed` |
| `headers` | 消息头，值必须是字符串 |
| `contentType` | 覆盖编解码器给出的内容类型 |
| `correlationId`、`replyTo` | 原样传递，需要请求—应答时由业务自行实现 |
| `timestamp` | 默认为发布时间 |

默认使用 `jsonCodec`。传入 `Buffer` 并原样发送时使用 `rawCodec`；也可以提供带有 `contentType`、`encode()` 和 `decode()` 的对象。编解码器通过 `publisher(name, { codec })` 或 `subscription(name, { codec })` 指定。

订阅的 `schema` 接受任意符合 [Standard Schema](https://standardschema.dev) 的校验器，例如 zod。解码或校验失败的消息不会进入处理器，也不会重试，直接按最终失败处理。

### 处理结果与重试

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

## 投递语义

### 至少投递一次与去重

发送和接收两个方向都是“至少一次”：

- Outbox 只在中间件确认收到后才把记录标记为已发送。中间件确认后、标记前进程崩溃，这条消息会再发一次。
- 确认信息在途中丢失时，中间件会重新投递消息。

因此每条消息都需要一个固定的 `messageId`，标识这个业务事件，并在每次重发时保持不变。可以由事件派生，例如 `order-placed:<订单 ID>`；也可以为事件生成一次 UUID，与事件一起保存后重复使用。通过 Outbox 发布时，默认生成的 UUID 会随记录保存，重发时不变；不带事务的 `publish()` 重复调用而不指定 `messageId` 时，每次都会得到新的 ID。同一条记录的后续变更是新的事件，应使用新的 `messageId`。

处理器要能承受重复消息。可以自己检查结果是否已经生效，也可以在订阅上设置 `inbox: true`：

- 服务在一个事务中记录（订阅，`messageId`）并执行处理器，处理器通过 `context.transaction` 写入数据库。已经记录过的消息会被确认并跳过，不再执行处理器。
- 处理器抛出异常、返回 `retry()` 或 `reject()` 时，业务写入和 Inbox 记录一起回滚。
- Inbox 只在 `inboxRetention`（默认 7 天）内记得一条消息，也只保护经 `context.transaction` 写入的数据。调用外部接口、发送邮件等操作需要业务自行防止重复执行。

### 消息顺序

只有同时满足以下条件时，相同 `key` 的消息才按发布顺序处理：

- 后端声明了 `orderedByKey` 能力；
- 订阅配置了 `ordered: true`。

Outbox 在同一轮发送中，会让失败消息之后、相同 `key` 的消息等待，不越过它；跨轮次的重试仍可能打乱顺序。发送状态快照时，在消息中携带版本号，由接收方丢弃过期的版本；必须按顺序应用的增量事件，需要自行设计排序方案，例如为每个 `key` 维护序号。

## 配置后端

### 逻辑名称与后端绑定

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
      connection: # 账号、端口和 TLS 等参数见多实例部署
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

更换中间件只需修改这一节，业务代码不变。每种后端的连接参数和物理名称由其实现定义，RabbitMQ 的完整配置见[多实例部署](../../deployment/multi-instance-deployment.md#message-broker通过-rabbitmq-在实例之间和外部系统传递消息)。

### 订阅的通用选项

除后端定义的物理名称外，每个订阅绑定都接受以下选项：

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `maxAttempts` | 后端的默认值，没有则为 `3` | 每条消息的最多处理次数，包含第一次 |
| `retryDelay` | `0` | 失败后等待多少毫秒再重新投递 |
| `concurrency` | `1` | 每个实例同时处理的消息数 |
| `ordered` | `false` | 是否按 `key` 保持顺序 |

### 开发环境使用的 inMemory 后端

`inMemory` 只在当前进程内传递消息，不在实例之间共享。进程退出时，所有消息都会丢失，包括 Outbox 已经交给它、标记为已发送的消息。它适合开发和测试，不适合生产或多实例部署。

`inMemory` 使用 topic 组织消息：

- `publishers.<名称>.topic` 和 `subscriptions.<名称>.topic` 指定绑定的 topic，未指定时等于逻辑名称。
- 同一 topic 的每个订阅都会收到发布到该 topic 的每条消息。
- 设置 `topics` 列表后，所有绑定的 topic 都必须在列表中。

例如，让两个订阅都接收 `orderEvents` 发布的消息：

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

### 后端能力与资源检查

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

## Outbox 与 Inbox

`@nocobase/app-plugin-message-broker` 在默认数据库连接上创建 `messageBrokerOutbox` 和 `messageBrokerInbox` 两张表，并运行 Outbox 的发送进程。它不提供后端，可以与任意后端配合；注册中间件后端时，不要移除这个插件。

### Outbox 如何发送消息

- 带事务的发布在业务事务中增加一次写入。事务提交后，当前实例立即发送；此外每个实例每隔 `pollInterval` 检查一次，发送崩溃或繁忙的实例遗留的消息。
- 每轮最多读取 100 条到期记录并发布，中间件确认的记录标记为已发送。未确认的记录按 2 秒起、逐次加倍、最长 5 分钟的间隔重试，不限次数：业务数据已经提交，消息不会被丢弃。记录的 `attempts` 和 `lastError` 显示重试次数和最近一次失败原因。
- 空闲时每轮只执行一次索引查询，不加锁。有到期记录时，实例取得并发锁 `message-broker:outbox` 后再读取并发送，因此同一时间只有一个实例在发送某条记录。多实例部署时需要共享的并发控制后端，例如 Redis；使用进程内锁时，各实例会各自发送，接收方只能依靠 `messageId` 去重。
- 存入 Outbox 的消息体在所有数据库上都限制为 64 KB。数据较大时，在消息中发布它的引用，例如记录 ID 或文件地址。

### 保留时间配置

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

## 接入 RabbitMQ 等消息中间件

生产环境和多实例部署需要把 `inMemory` 换成在实例之间共享的中间件。目前提供的生产后端是商业插件 `@nocobase/app-plugin-message-broker-rabbitmq`：

- 在应用中注册 RabbitMQ 插件，保留 `@nocobase/app-plugin-message-broker`，由后者继续提供事务内发布和 Inbox 去重。
- 在 `messageBroker` 中新增 `rabbitmq` 后端：发布者对应交换机和路由键，订阅对应队列，失败重试和死信分别对应重试队列和死信队列。
- 由 RabbitMQ 管理员预先创建交换机、队列、绑定和死信设置，并为应用账号授予相应权限。
- 多实例部署时，并发控制同时改用 Redis 后端，避免多个实例重复发送 Outbox 中的消息。

接收外部系统的消息时，把订阅映射到外部系统发布消息的队列；外部系统也可以通过同一中间件读取应用发布的消息。消息体不是 JSON 时，为订阅指定 `rawCodec` 或自定义编解码器。

插件注册、RabbitMQ 配置、资源清单和账号权限见[多实例部署](../../deployment/multi-instance-deployment.md#message-broker通过-rabbitmq-在实例之间和外部系统传递消息)。其他中间件需要实现新的后端，实现方式见下方的接口说明。

## 接口与实现

- [Message broker API, semantics and backend contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/libs/message-broker/README.md)
- [Outbox, inbox and relay](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/plugins/app-plugin-message-broker/README.md)
- [Host service contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/app/app-server/src/message-broker/token.ts)
- [Example plugin: orders, shipments and payments](https://github.com/nocobase/nocobase/tree/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/examples/app-plugin-message-broker-example)
