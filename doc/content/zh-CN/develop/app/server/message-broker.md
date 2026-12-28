---
title: 消息代理
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/message-broker 与 @nocobase/app-plugin-message-broker：事务发件箱（Outbox）与幂等收件箱（Inbox）、Schema 校验与结算控制、多实例并发锁中继、配置绑定与企业版 RabbitMQ 集成。"
---

当业务遇到以下两类场景时，应使用 NocoBase 3 的消息代理（`@nocobase/message-broker`）：

- **事务一致的领域事件**：业务数据落库与发出事件必须原子一致——事务回滚就不发，事务提交后绝不丢事件；
- **多下游独立消费**：多个模块各自带重试、死信和幂等去重地响应同一事件，彼此互不阻塞。

默认模板已在 `server/app.ts` 注册 `MessageBrokerServiceProvider`，预装启用了 `@nocobase/app-plugin-message-broker`（提供发件箱 / 收件箱表与中继器），并在 `server/config/message-broker.ts` 配好了开箱即用的进程内 `inMemory` 后端。

> [!TIP]
> 仅需刷新在线浏览器页面，见 [实时通信](realtime.md)；单次后台作业或定时任务，见 [后台任务](jobs.md)；需要延迟投递、优先级或全局限速的作业队列，见 [队列](queues.md)。

## 核心组件与分工

| 组件 | 版本与默认状态 | 职责 |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | 社区版（默认模板已注册） | 核心服务（`messageBrokerServiceToken`）、内置 `inMemory` 后端、编解码器、能力检查与契约套件 |
| `@nocobase/app-plugin-message-broker` | 社区版（默认预装启用） | `messageBrokerOutbox` 与 `messageBrokerInbox` 迁移、发件箱中继 `OutboxRelay`（`messageBrokerOutboxRelayToken`）与定时清理 |
| `@nocobase/app-plugin-message-broker-rabbitmq` | 企业版（企业版模板默认预装，启用前须显式注册） | 基于 `amqplib` 的 RabbitMQ 适配器（`adapter: 'rabbitmq'`）、预建拓扑校验、延迟重试与死信路由 |

业务代码只引用**逻辑发布者名**和**逻辑订阅名**（匹配 `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`），由配置文件映射到具体后端与物理队列 / 交换机。

## 快速上手：事务发件箱与幂等收件箱

下面以「下单（`orderEvents`）→ 创建发货单（`orderShipments`）」为例，两步跑通完整的 Outbox + Inbox 闭环。

### 第一步：在业务事务内发布事件（Outbox）

将默认数据库连接的事务 `{ transaction }` 传给 `publish()`，让业务表写入与发件箱记录在同一数据库事务内原子提交：

```ts
// 在业务服务或路由处理函数中
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

事务发布的 3 条关键约束：

- **必须使用默认连接的事务**：传入非事务连接或非默认数据库连接会被直接拒绝；未启用 `@nocobase/app-plugin-message-broker` 时事务发布与 `inbox: true` 会报错。
- **消息体上限 `65,535` 字节**：持久化发件箱载荷严格受限（跨所有方言统一的 MySQL `BLOB` 上限，超限同步抛 `RangeError`），大对象只传业务 ID。
- **提交后异步中继**：事务发布返回 `{ messageId, deferred: true }`，在事务 `afterCommit` 时异步唤醒中继，不阻塞业务事务。不传 `{ transaction }` 的直接 `publish()` 只能在应用启动就绪后调用（超时 `10,000` 毫秒），仅适用于无数据库一致性的场景。

### 第二步：在 Provider 中使用 inbox 幂等消费

在 `ServiceProvider.boot()` 中注册订阅，开启 `inbox: true` 并传入 Zod 等 Standard Schema 校验载荷，在 `shutdown()` 中等待注销函数完成：

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> 在默认 `inMemory` 后端中，若发布者与订阅者同名（例如都叫 `'orderEvents'`），框架会自动完成隐式绑定；若像上例这样让一个或多个订阅（`'orderShipments'`、`'customerOrderStats'`）订阅同一个主题 `'orderEvents'`，须在 `config.yml` 中声明 `topic: orderEvents`（见下文配置节）。

使用 `inbox: true` 时的 3 条必知规则：

- **事务内自动去重**：框架会在默认连接开启事务，先向 `messageBrokerInbox` 插入 `(subscription, messageId, processedAt)`。只有该插入触发唯一冲突时才会直接确认并跳过处理器（处理器内部业务表的唯一冲突仍按可重试错误处理）。
- **全部写库必须走 `context.transaction`**：消费处理器内的数据库读写必须使用 `context.transaction`，否则既破坏原子性，也会在 SQLite 下引发死锁。在 `inbox` 处理器中返回 `retry()` 或 `reject()` 会回滚事务，确保业务写入与收件箱记录一并撤销。
- **外部副作用仍需幂等键**：收件箱只保护当前应用数据库事务；调用外部 HTTP 接口或发邮件时，仍须把 `message.messageId` 作为外部幂等键。

## 消费语义、中继机制与异步协作

### 编解码、Schema 校验与结算控制

- **编解码与校验**：默认使用 `jsonCodec`；传输原始二进制时传入 `rawCodec`（`Buffer`）或自定义 `Codec`。每条订阅只能绑定一种 `{ codec, schema, inbox }` 组合且仅限一个处理器，重复以不同选项请求同一订阅会抛错。**编解码失败与 Schema 校验失败均不调用处理器、不重试，直接进入 `deadLetter`**。消息头 `headers` 仅允许字符串值。
- **显式结算结果**：处理器正常返回即确认（`ack()`），抛错则按 `maxAttempts` 重试，也可返回 `@nocobase/message-broker` 导出的控制结果：
  - `ack()`：确认完成；
  - `retry({ delay })`：要求重试（`delay > 0` 需要后端具备 `delayedRetry` 能力，否则运行时直接进入 `deadLetter`）；
  - `reject(reason)`：不再重试，直接送入死信。
- **启动能力检查与停机保护**：`setup()` 时会校验订阅需求与后端能力矩阵（`deadLetter` 必选、`concurrency > 1` 需 `perMessageAck`、`retryDelay > 0` 需 `delayedRetry`、`ordered: true` 需 `orderedByKey`，不满足抛 `UnsupportedCapabilityError`）。应用关闭触发 `context.signal` 中止后，处理器抛错或返回 `retry()` 会立即以 `delay: 0` 重试（即使已达 `maxAttempts`），避免停机误杀进入死信。

### 发件箱中继与多实例并发锁

- **多实例并发锁**：每个实例的中继器先用 1 条带索引查询探测是否存在到期行，有数据时再通过 [并发锁](concurrency.md) 以非阻塞 `tryRun(..., 0)` 抢占 `message-broker:outbox` 锁，按 `id ASC` 每批处理最多 `100` 条。配置共享 Redis 并发锁可避免多实例重复中继；未配置时靠稳定 `messageId` 与 `inbox` 吸收重复投递。
- **无限指数退避与单轮同键暂缓**：中继失败按 `2s, 4s, 8s...` 指数退避至最高 **5 分钟**，**无限重试**绝不丢弃已提交记录（`lastError` 截断至 `1024` 字符）。同一轮扫描内，某个 `key` 失败会暂缓该轮中同 `(publisher, key)` 的后续记录，但**不保证跨轮次全局严格顺序**。
- **定时清理与 `inMemory` 边界**：中继器每小时在锁内清理一次过期 `messageBrokerOutbox` 与 `messageBrokerInbox` 记录。注意 `inMemory` 后端在内存中确认后即无持久化，进程退出仍会丢失未消费完的消息，生产环境须切换到持久化消息中间件。

### 将耗时工作转交队列或后台任务

消息消费处理器不宜长时间阻塞，重型任务应转交给 [队列](queues.md) 或 [后台任务](jobs.md) 并以 `message.messageId` 防重：

- **转交 [队列](queues.md)**：发布时通过 `jobIdProducer` 从 `message.messageId` 派生合法任务 ID（例如 `` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``），防止消息重投导致重复入队；
- **转交 [后台任务](jobs.md)**：在目标业务表用唯一键基于 `message.messageId` 做幂等去重。

## 生产配置与企业版 RabbitMQ 集成

### 逻辑绑定与 Outbox 参数配置

默认模板的 `server/config/message-broker.ts` 使用 `validateAppMessageBrokerConfig` 校验严格根结构（只允许 `default` 与 `backends`，两个后端不可声明同名发布者或订阅），默认配置为 `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }`。在 `config.yml` 中可显式声明逻辑主题映射与并发 / 重试参数：

```yaml
# config.yml 中的显式订阅绑定示例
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

`@nocobase/app-plugin-message-broker` 同时读取 `messageBrokerOutbox` 段控制中继轮询与保留时长（均为毫秒整数，无内置环境变量）：

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # 轮询间隔，默认 5000 ms（1..2147483647）
  outboxRetention: 86400000 # 已发送发件箱记录保留时长，默认 1 天（0 表示下次清理即删）
  inboxRetention: 604800000 # 收件箱去重记录保留时长，默认 7 天
```

> [!NOTE]
> 默认模板的 `server/config/index.ts` 未通过 `defineAppConfig` 显式声明 `messageBrokerOutbox` 段，因此在 `config.yml` 中配置该段会正常生效并由中继器校验，但不会出现在 `pnpm nocobase config manifest` 清单中。

### 企业版 RabbitMQ 集成

> [!NOTE]
> RabbitMQ 适配器由企业版插件 `@nocobase/app-plugin-message-broker-rabbitmq` 提供。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，使用前须在 `server/plugins.ts` 显式注册 `@nocobase/app-plugin-message-broker-rabbitmq/server`，并通过 `rabbitmqPasswordEnvironment`（来自 `@nocobase/app-plugin-message-broker-rabbitmq/config`）在 `server/config/message-broker.ts` 中映射密码环境变量。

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

RabbitMQ 生产部署的四项关键边界：

- **连接与预建拓扑校验**：`connection` 支持独立字段（`host` / `port` / `vhost` / `username` / `password` / `tls`，配合 `rabbitmqPasswordEnvironment`）或连接 URL（`amqp://` / `amqps://`，TLS 选项仅限 `amqps:`）。所有交换机与队列须由运维提前创建，启动时通过被动 `checkExchange` / `checkQueue` 核对，缺失直接抛出 `MissingTopologyError` 阻断启动。
- **能力与 `maxAttempts` 陷阱**：RabbitMQ 能力为 `perMessageAck: true`、`delayedRetry: true`、`deadLetter: true`、**`orderedByKey: false`**。**未配置 `retry` 路由时，`maxAttempts` 默认为 `1`（配了 `retry` 才默认 `3`），且未配 `retry` 时将 `maxAttempts` 设为大于 `1` 会直接抛出 `TypeError`**；未配 `retry` 时 `retryDelay` 会打警告并被忽略。
- **独立队列与延迟重试**：输入 `queue`、`retry.queue` 与 `deadLetter.queue` 三者必须互不相同。延迟重试通过每消息 AMQP `expiration` 配合死信回流到输入队列实现（同队列中不同延迟可能产生队头 TTL 阻塞）。
- **发布确认与死信兜底**：发布端使用 `ConfirmChannel`（`mandatory: true`、`persistent: true`，确认超时 `9,000` 毫秒），不可路由消息触发 `basic.return` 并使 `publish()` 失败；框架保留 `x-nocobase-*` 协议头。未配置 `deadLetter` 路由时启动会告警，最终失败仅记录脱敏类别并 `nack(delivery, false, false)`。

## 测试辅助与契约套件

- **集成测试驱动中继**：在隔离数据库测试（见 [测试](../testing.md)）中配合 `inMemory` 后端，从 `@nocobase/app-plugin-message-broker/server` 解析 `messageBrokerOutboxRelayToken`，显式调用 `await relay.round()` 与 `await relay.idle()` 确定性地推进发件箱投递，无需等待 5 秒轮询间隔；通过 `inMemory.deadLetters(subscription)` 检查死信队列，通过 `broker.describe()` 检查 `outbox` 与 `inbox` 启用状态。
- **自定义适配器一致性测试**：编写第三方消息中间件适配器时，使用 `@nocobase/message-broker/contract` 导出的 `defineMessageBrokerContract` 校验完整契约行为。

## 相关文档

- [并发锁](concurrency.md)：多实例发件箱中继抢占共享锁的配置方式
- [队列](queues.md)：延迟投递、优先级、限速与 `jobIdProducer` 去重队列
- [后台任务](jobs.md)：常规一次性后台任务与周期性定时任务
- [实时通信](realtime.md)：面向在线浏览器的轻量实时推送
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [测试](../testing.md)：隔离数据库测试环境与应用集成测试组织方式
