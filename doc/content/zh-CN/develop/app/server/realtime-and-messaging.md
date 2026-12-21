---
title: 实时通信与消息订阅
metaDescription: 在 NocoBase 3 应用中使用 @nocobase/realtime 和 useRealtimeRefresh 推送页面实时刷新信号，并使用 @nocobase/message-broker 实现事务发件箱事件发布与收件箱幂等消费。
---

NocoBase 3 在应用开发中将两类消息需求清晰区分：

- **前端页面实时刷新（`@nocobase/realtime`）**：通过 WebSocket 向已订阅的浏览器页面推送轻量级、临时性的失效通知，驱动页面经由授权接口刷新最新数据。
- **事务性业务事件与消息代理（`@nocobase/message-broker`）**：与数据库业务事务原子绑定的可靠领域事件与异步命令（事务发件箱 Outbox），并支持多个独立订阅方幂等消费（事务收件箱 Inbox）。

WebSocket 升级握手、反向代理配置与底层传输协议适配，见[实时通信与 WebSocket](../../framework/realtime-and-websocket.md)。

## 选择 realtime、message-broker、jobs 还是 queue

| 业务需求 | 推荐方案 | 核心语义 |
| --- | --- | --- |
| 数据变更后刷新打开的浏览器页面 | `@nocobase/realtime` | 基于 WebSocket 的临时失效通知；断线不补发；前端重新调用带权限校验的 HTTP 接口 |
| 仅在业务事务提交后才对外发布事件 | `@nocobase/message-broker` | `publish(message, { transaction })` 在业务事务内写入发件箱表，中继器至少投递一次 |
| 多个模块各自独立、幂等地响应同一事件 | `@nocobase/message-broker` | 每个订阅独立确认结算；`inbox: true` 在处理事务中记录 `(subscription, messageId)` |
| 执行单一后台任务或定时作业 | `@nocobase/jobs` | 每次 `JobExecutor.addJob()` 运行一个 Job 类，不含事务发件箱与任务 ID 去重 |
| 需要延迟、优先级、限速或取消运行中任务 | `@nocobase/queue` | 队列任务统一驱动其全部处理器，支持延迟、优先级、限流与取消 |

后台作业与任务队列的详细用法见[后台任务与队列](background-tasks-and-queues.md)和[后台队列与工作线程](../../framework/background-queues-and-workers.md)。

## 使用 `@nocobase/realtime` 推送实时页面更新

服务端应用通过 `@nocobase/app-server/realtime` 的 `realtimeServiceToken` 共享实时服务，前端组件复用客户端运行时维护的统一连接。

### 声明主题与权限边界

在服务端 Provider 的 `boot()` 中声明本模块负责的主题，保存返回的主题句柄，并在 `shutdown()` 中调用 `handle.close()` 释放。应用与插件共享命名空间时需避免主题名冲突；未声明的未知主题会被直接拒绝。

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import type { ServiceResolver } from '@nocobase/service-provider';

export function registerOrderInbox(container: ServiceResolver) {
  const realtime = container.resolve(realtimeServiceToken);
  return realtime.defineTopic<{ ids: string[]; changed: string[] }, 'user'>(
    'orders:inbox',
    { audience: 'user' },
  );
}
```

按数据权限边界选择最窄的主题受众：

- **`audience: 'user'`**：仅投递给 `topic.publishFor(userId, payload)` 指定的用户。订阅身份严格来自 WebSocket 连接认证，客户端无法指定其他用户；`userId` 必须来自服务端确认的合法接收人，不可直接信任请求体字段。
- **`audience: 'public'`**：共享主题，可通过 `authenticated: true` 要求已登录。仅登录本身不授予任意业务记录的访问权。
- **`defineTopicFamily()` 与 `authorize()`**：面向资源粒度的主题族（如按项目或订单订阅），复用 HTTP 访问策略。鉴权在订阅和投递两个时机都会执行，权限被撤销后旧订阅不会继续收到数据。

### 在路由或服务提交后发布信号

在业务事务提交之后发布实时通知（例如放在 `connection.afterCommit()` 或 `await database.transaction(...)` 完成之后）。发布失败不会回滚已提交的数据，发布回执也不代表浏览器已经收到。

每次领域变更只发布一条包含受影响 ID 与变更字段（在主题授权范围内）的信号，不要将同一变更重复广播到多个主题：

```ts
// 正确：在领域主题上发布单条信号
await inbox.publishFor(ownerId, {
  ids: [order.id],
  changed: ['status'],
});
```

如果把同一订单变更同时发往 `orders`、`orderDetails` 和 `orderStats`，同时订阅它们的页面会产生倍增的 API 读取。消息体必须是有限且无循环引用的 JSON 数据（不能包含函数、连接对象或原始 `Date` 实例）。

### 在客户端订阅并刷新页面

在 React 页面或组件中使用 `@nocobase/app-client` 的 `useRealtimeRefresh`，在收到通知后通过带权限校验的 API 重新拉取权威状态：

```tsx
import { useRealtimeRefresh } from '@nocobase/app-client';

export function OrderUpdates({
  refresh,
}: {
  refresh: (signal: AbortSignal) => Promise<void>;
}) {
  useRealtimeRefresh('orders:inbox', refresh, { delayMs: 100 });
  return null;
}
```

`useRealtimeRefresh` 会在订阅就绪和收到变更时触发 `refresh`，通过 `delayMs` 合并密集事件，传入 `AbortSignal`，并在卸载时自动退订。非激活页面可通过 `enabled: false` 或传入 `null` 主题暂停订阅。

如需直接消费原始消息或跟踪订阅状态，使用 `useRealtimeTopic()`。底层 `watch()` 仅在收到服务端确认后进入 `subscribed`，重连确认后会再次触发 `onReady`。登录、退出或切换账号后应重连并清理旧账号缓存。

### 实时投递边界与多实例扩展

- **临时失效通知**：实时事件断线不补发，权威状态始终保存在数据库和 HTTP API 中。
- **单实例与多实例**：默认 `inMemory` 仅在单个 Node.js 进程内传播（相同命名空间不会打通不同进程）。多实例部署需接入 `@nocobase/app-plugin-realtime-redis` 并配置共享 Redis 命名空间，详见[多实例与集群适配](../engineering/cluster-adaptation.md)。切勿根据本进程订阅人数跳过发布，订阅者可能位于其他实例。

关于 `/ws` 升级路径、反向代理头配置与底层协议适配器，见[实时通信与 WebSocket](../../framework/realtime-and-websocket.md)。

## 使用 `@nocobase/message-broker` 发布与消费业务事件

当异步后续动作必须与数据库事务保持一致，或需要多个子系统各自带重试与去重地响应同一业务事件时，使用 `@nocobase/message-broker`。

### 应用前置配置与逻辑绑定

默认模板已预置以下基础能力：

1. `server/app.ts` 注册了 `MessageBrokerServiceProvider`，提供 `@nocobase/app-server/message-broker` 的 `messageBrokerServiceToken`。
2. `server/plugins.ts` 注册了 `@nocobase/app-plugin-message-broker/server`，通过迁移创建发件箱（`messageBrokerOutbox`）和收件箱表并运行发件箱中继。缺少该插件时，事务发布与 `inbox: true` 会报错；启用后执行 `pnpm nocobase db apply`。
3. `server/config/message-broker.ts`（在 `server/config/index.ts` 中装配）定义 `{ default, backends }`，开发与测试默认使用进程内 `inMemory` 后端。

业务代码只引用逻辑发布者与逻辑订阅名，由配置文件映射到具体后端与物理资源：

```ts
// server/config/message-broker.ts，位于 defineAppConfig({ defaults: () => (...) }) 内
{
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents', maxAttempts: 5 },
      },
    },
  },
}
```

每条订阅绑定均支持 `maxAttempts`（含首次尝试，默认 3）、`retryDelay`（毫秒，默认 0）、`concurrency`（默认 1）与 `ordered`（默认 `false`）。生产消息中间件（如商业版 RabbitMQ 插件 `@nocobase/app-plugin-message-broker-rabbitmq`）要求运维提前创建交换机、主题与队列，应用启动时会校验所有已绑定资源是否存在，缺失则直接阻断启动。

### 在业务事务内发布事件（发件箱 Outbox）

在默认数据库连接的事务中传入 `{ transaction }`，使业务写入与发件箱记录原子提交：

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

const broker = app.container.resolve(messageBrokerServiceToken);

await database.transaction(async (transaction) => {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer, total: order.total },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
});
```

事务回滚时订单和发件箱记录都不会提交；提交后 `publish` 返回 `{ deferred: true }`，发件箱中继会按退避策略持续投递。单条持久化消息体上限为 64 KB（大负载只传引用 ID）。不带 `{ transaction }` 的直接 `publish(message)` 会立即发送，仅适用于无数据库一致性要求的场景。

### 使用事务收件箱（Inbox）幂等消费

在服务端 Provider 的 `boot()` 中注册消费者，保存注销函数并在 `shutdown()` 中等待其完成：

```ts
import type { DatabaseConnection } from '@nocobase/db';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

public override boot(): Promise<void> {
  const broker = this.app.container.resolve(messageBrokerServiceToken);
  this.unregister = broker
    .subscription<OrderPlaced>('orderShipments', {
      schema: orderPlacedSchema,
      inbox: true,
    })
    .consume((message, context) =>
      shipments.create(message.body, context.transaction as DatabaseConnection),
    );
  return Promise.resolve();
}
```

开启 `inbox: true` 后，处理器运行在同时写入 `(subscription, messageId)` 去重记录的事务中（默认保留 7 天）；重复投递的消息会直接确认而不再执行处理器。使用时遵守以下规则：

- 所有数据库写入必须使用 `context.transaction`，确保业务数据与收件箱记录同成同败。
- 正常返回即确认消息，抛错会按 `maxAttempts` 重试，也可从 `@nocobase/message-broker` 返回 `retry({ delay })` 或 `reject(reason)`。Schema 校验失败（支持 Zod 等 Standard Schema）与重试耗尽的消息按后端死信策略处理。
- 发往外部系统的副作用（HTTP 请求、邮件等）仍需携带独立幂等键（如 `message.messageId`），因为收件箱仅保护当前数据库事务。
- 为每个业务事件生成稳定且可复现的 `messageId`（例如 `order-status:<orderId>:<version>`），保证重试复用同一 ID、新版本事件不被误判重复；状态快照应携带版本号，`ordered: true` 仅在声明 `orderedByKey` 能力的后端生效。

### 结合队列或作业以及多实例中继

若消息消费者需要把耗时任务转交给 `@nocobase/queue`，应从 `message.messageId` 派生合法任务 ID（如 `` `ship-${Buffer.from(message.messageId).toString('base64url')}` ``）避免重复入队；转交给 `@nocobase/jobs` 时，需在目标表通过唯一键或状态检查基于 `messageId` 去重。

在多实例部署中，每个实例都会在 `message-broker:outbox` 并发锁保护下运行发件箱中继。配置共享并发后端（如 Redis）可确保同一批消息只由一个实例中继；未配置共享锁时则由稳定的 `messageId` 与收件箱吸收重复消息。详见[事务与并发控制](../database/transactions-and-concurrency.md)。

## 验证与排障

- **集成测试**：使用真实数据库（`@nocobase/app-testing/server` 的 `createDatabaseTest`，包含 `@nocobase/app-plugin-message-broker` 迁移）与测试用 `inMemory` 后端，覆盖回滚不发消息、处理器中途失败无脏数据且重试成功、重复 `messageId` 只生效一次，并断言 `broker.describe()` 返回预期的后端能力（`perMessageAck`、`delayedRetry`、`orderedByKey`、`deadLetter`）以及 `outbox: true`、`inbox: true`。使用 `vi.waitFor` 轮询数据库状态，不要依赖固定 `sleep`。
- **常见问题排查**：

| 现象 | 排查项 |
| --- | --- |
| 事务 `publish` 或 `inbox: true` 报错提示 `@nocobase/app-plugin-message-broker` | 确认 `server/plugins.ts` 已注册 `@nocobase/app-plugin-message-broker/server` 且已运行 `pnpm nocobase db apply` |
| 已提交的发件箱消息未送达 | 检查 `messageBrokerOutbox` 中 `sentAt` 为空的记录，查看 `attempts`、`lastError` 和 `nextAttemptAt` |
| 消息停止重试 | 已达到 `maxAttempts` 或被显式 `reject()`，检查后端死信（测试中可查看 `inMemory.deadLetters(subscription)`） |
| 处理器写入执行了两次 | 检查是否开启 `inbox: true`、写入是否全部走 `context.transaction`，以及同一事件是否保持了稳定的 `messageId` |
| 其他实例的客户端收不到实时通知 | 配置共享命名空间的 `@nocobase/app-plugin-realtime-redis`；默认 `inMemory` 仅限单进程 |

## 参考资料

- [实时通信与 WebSocket](../../framework/realtime-and-websocket.md)
- [Realtime contracts and hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/realtime/README.md)
- [Host WebSocket integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/realtime/websocket.ts)
- [Host realtime service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/realtime/types.ts)
