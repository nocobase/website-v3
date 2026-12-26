---
title: 消息代理
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/message-broker 与 @nocobase/app-plugin-message-broker 实现事务发件箱（Outbox）、幂等收件箱（Inbox）、Standard Schema 校验、多实例并发锁中继及企业版 RabbitMQ 集成。"
---

`@nocobase/message-broker` 用于发布和消费与数据库事务原子绑定的领域事件与异步命令。当业务要求「数据库事务提交后事件绝不丢失」或「多个独立子系统各自带重试与幂等去重响应同一事件」时，使用消息代理；如果只需刷新在线浏览器页面，使用 [实时通信](realtime.md)；单次后台作业或周期任务使用 [后台任务](jobs.md)。

## 核心能力与组件分工

| 包名 | 版本与策略 | 职责 |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | 社区版（默认 `server/app.ts` 注册 `MessageBrokerServiceProvider`） | 核心服务（`messageBrokerServiceToken`）、内置 `inMemory` 后端、编解码器、能力检查与契约套件 |
| `@nocobase/app-plugin-message-broker` | 社区版（默认预装启用） | `messageBrokerOutbox` 与 `messageBrokerInbox` 迁移、发件箱中继 `OutboxRelay`（`messageBrokerOutboxRelayToken`）与定时清理 |
| `@nocobase/app-plugin-message-broker-rabbitmq` | **企业版**（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`） | 基于 `amqplib` 的 RabbitMQ 适配器（`adapter: 'rabbitmq'`）、预建拓扑校验、延迟重试与死信路由 |

业务代码只引用**逻辑发布者名**和**逻辑订阅名**（匹配 `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`），由配置文件映射到具体后端与物理资源。

## 配置与逻辑绑定

### messageBroker 后端与绑定规则

默认模板的 `server/config/message-broker.ts` 使用 `validateAppMessageBrokerConfig` 校验严格根结构（只允许 `default` 与 `backends`；两个后端不可声明同名发布者或订阅）：

```yaml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **绑定解析**：显式声明该名称的后端优先；未显式声明时，仅当默认后端支持隐式绑定（只有 `inMemory` 的 `implicitBindings === true`）才会自动绑定，RabbitMQ 等生产后端一律要求显式声明全部发布者与订阅。
- **启动后动态请求（`lateBinding`）**：在 `setup()` 之后首次访问的新名称会触发实时能力与拓扑检查；失败检查不缓存，运维补建中间件资源后无需重启即可生效。

### Outbox 与 Inbox 轮询与保留配置

`@nocobase/app-plugin-message-broker` 通过 `messageBrokerOutbox` 段控制中继轮询与数据保留（均为毫秒整数，无内置环境变量）：

```yaml
messageBrokerOutbox:
  pollInterval: 5000       # 轮询间隔，默认 5000 ms（1..2147483647）
  outboxRetention: 86400000 # 已发送发件箱记录保留时长，默认 1 天（0 表示下次清理即删）
  inboxRetention: 604800000 # 收件箱去重记录保留时长，默认 7 天
```

> [!NOTE]
> 默认模板的 `server/config/index.ts` 未通过 `defineAppConfig` 显式声明 `messageBrokerOutbox` 段，因此在 `config.yml` 中配置该段会正常生效并由中继器校验，但不会出现在 `pnpm nocobase config manifest` 清单中。

## 事务发件箱与幂等收件箱

### 在业务事务内发布事件

传入默认数据库连接的事务 `{ transaction }`，使业务写入与发件箱行在同一事务内原子提交：

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

const broker = container.resolve(messageBrokerServiceToken);

await database.transaction(async (transaction) => {
  await transaction.repository('orders').createOne({ values: order });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customerId: order.customerId, total: order.total },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

事务发布的严格约束：

- **必须使用默认连接的事务**：传入非事务连接（或非默认数据库连接）会被直接拒绝；未启用 `@nocobase/app-plugin-message-broker` 时事务发布与 `inbox: true` 会报错。
- **消息体上限**：持久化发件箱载荷严格上限为 **`65,535` 字节**（跨所有方言统一的 MySQL `BLOB` 上限，超限同步抛 `RangeError`）；大对象只传引用 ID。
- **返回值与直接发布**：事务提交后 `publish` 返回 `{ messageId, deferred: true }` 并在 `afterCommit` 中异步唤醒中继，不阻塞业务事务。不传 `{ transaction }` 的直接 `publish()` 须在应用启动就绪后调用（超时 `10,000` 毫秒），仅适用于无数据库一致性的场景。

### 使用 inbox 幂等消费消息

在 `ServiceProvider.boot()` 中注册订阅，保存注销函数并在 `shutdown()` 中等待其结束：

```ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await shipments.createFromOrder(message.body, tx);
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

- **事务内去重**：开启 `inbox: true` 后，框架在默认连接上开启事务并先向 `messageBrokerInbox` 插入 `(subscription, messageId, processedAt)`。只有该插入触发唯一冲突时才会直接确认并跳过处理器（处理器内部的业务唯一冲突仍视为可重试失败）。
- **必须使用 `context.transaction`**：消费处理器内的全部数据库写入必须走 `context.transaction`，否则破坏原子性并在 SQLite 下引发死锁。在 `inbox` 处理器中返回 `retry()` 或 `reject()` 会回滚事务，确保业务写入与收件箱记录一并撤销。
- **外部副作用仍需幂等键**：收件箱只保护当前数据库事务；调用外部 HTTP 接口或发邮件时仍须把 `message.messageId` 作为外部幂等键。

### 发件箱中继、并发锁与退避重试

- **多实例并发锁**：每个实例的中继器先用 1 条带索引查询探测是否存在到期行，有数据时再通过 [并发锁](concurrency.md) 以非阻塞 `tryRun(..., 0)` 抢占 `message-broker:outbox` 锁，按 `id ASC` 每批处理最多 `100` 条。配置共享 Redis 并发锁可避免多实例重复中继；未配置时靠稳定 `messageId` 与 `inbox` 吸收重复投递。
- **退避与排序边界**：中继失败按 `2s, 4s, 8s...` 指数退避至最高 **5 分钟**，**无限重试**绝不丢弃已提交记录（`lastError` 截断至 `1024` 字符）。同一轮扫描内，某个 `key` 失败会暂缓该轮中同 `(publisher, key)` 的后续记录，但**不保证跨轮次全局严格顺序**。
- **定时清理与 `inMemory` 警示**：中继器每小时在锁内清理一次过期 `messageBrokerOutbox` 与 `messageBrokerInbox` 记录。注意 `inMemory` 后端在内存中确认后即无持久化，进程退出仍会丢失未被消费完的消息，生产环境须使用持久化中间件。

## 消息编解码、校验与结算语义

### 编解码器与 Standard Schema 校验

- 默认使用 `jsonCodec`；传输原始二进制时传入 `rawCodec`（`Buffer`）或自定义 `Codec`。每条订阅只能绑定一种 `{ codec, schema, inbox }` 组合且仅限一个处理器，重复以不同选项请求同一订阅会抛错。
- 载荷支持 Zod 等 Standard Schema 校验；**编解码失败与 Schema 校验失败均不调用处理器、不重试，直接进入 `deadLetter`**。消息头 `headers` 仅允许字符串值。

### 确认、延迟重试、拒绝与能力检查

处理器正常返回即确认（`ack()`），抛出异常则按 `maxAttempts` 重试，也可显式返回 `@nocobase/message-broker` 导出的控制结果：

- `ack()`：确认完成。
- `retry({ delay })`：要求重试（`delay > 0` 需要后端具备 `delayedRetry` 能力，否则在运行时直接进 `deadLetter`）。
- `reject(reason)`：不再重试，直接送入死信。

`setup()` 时会校验订阅需求与后端能力矩阵（`deadLetter` 必选、`concurrency > 1` 需 `perMessageAck`、`retryDelay > 0` 需 `delayedRetry`、`ordered: true` 需 `orderedByKey`，不满足抛 `UnsupportedCapabilityError`）。应用关闭触发 `context.signal` 中止后，处理器抛错或返回 `retry()` 会立即以 `delay: 0` 重试（即使已达 `maxAttempts`），避免停机误杀进入死信。

## 企业版 RabbitMQ 集成

### 连接配置与预建拓扑校验

> [!NOTE]
> RabbitMQ 适配器由**企业版**插件 `@nocobase/app-plugin-message-broker-rabbitmq`（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`）提供。在 `server/plugins.ts` 注册 `@nocobase/app-plugin-message-broker-rabbitmq/server`，并通过 `rabbitmqPasswordEnvironment`（来自 `@nocobase/app-plugin-message-broker-rabbitmq/config`）在 `server/config/message-broker.ts` 映射密码环境变量。

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

- `connection` 支持二选一：独立字段（`host`/`port`/`vhost`/`username`/`password`/`tls`，配合 `rabbitmqPasswordEnvironment`）或连接 URL（`amqp://` / `amqps://`，TLS 选项仅限 `amqps:`）。
- **预建拓扑校验**：所有交换机与队列须由运维提前创建，启动时通过被动 `checkExchange` / `checkQueue` 核对，缺失直接抛出 `MissingTopologyError` 阻断启动。

### 重试路由、死信策略与运行边界

- **能力与 `maxAttempts` 陷阱**：RabbitMQ 能力为 `perMessageAck: true`、`delayedRetry: true`、`deadLetter: true`、**`orderedByKey: false`**。**未配置 `retry` 路由时，`maxAttempts` 默认为 `1`（配了 `retry` 才默认 `3`），且未配 `retry` 时将 `maxAttempts` 设为大于 `1` 会直接抛出 `TypeError`**；未配 `retry` 时 `retryDelay` 会打警告并被忽略。
- **独立队列要求**：输入 `queue`、`retry.queue` 与 `deadLetter.queue` 三者必须互不相同。延迟重试通过每消息 AMQP `expiration` 配合死信回流到输入队列实现（注意同队列中不同延迟可能产生队头 TTL 阻塞）。
- **发布确认与保留头**：发布端使用 `ConfirmChannel`（`mandatory: true`、`persistent: true`，确认超时 `9,000` 毫秒），不可路由消息会触发 `basic.return` 并使 `publish()` 失败。框架保留 `x-nocobase-*` 协议头。未配置 `deadLetter` 路由时启动会告警，最终失败仅记录脱敏类别并 `nack(delivery, false, false)`。

## 与队列、后台任务配合及验证测试

- **转交耗时工作**：消费处理器将重任务转给 [队列](queues.md) 时，从 `message.messageId` 派生合法 `jobId`（如 `` `ship-${Buffer.from(message.messageId).toString('base64url')}` ``）防止重复入队；转给 [后台任务](jobs.md) 时，在目标表用唯一键基于 `messageId` 去重。
- **测试验证**（见 [测试](../testing.md)）：使用 `@nocobase/app-testing/server` 的 `createDatabaseTest`（含 `@nocobase/app-plugin-message-broker` 迁移）配合 `inMemory` 后端，通过 `messageBrokerOutboxRelayToken` 的 `relay.round()` / `relay.idle()` 与 `inMemory.deadLetters(subscription)` 覆盖：事务回滚不发消息、处理器失败无脏数据且重试成功、重复 `messageId` 仅生效一次，以及 `broker.describe()` 返回预期能力与 `outbox: true`/`inbox: true`。自定义适配器可使用 `@nocobase/message-broker/contract` 的 `defineMessageBrokerContract` 跑一致性测试。
