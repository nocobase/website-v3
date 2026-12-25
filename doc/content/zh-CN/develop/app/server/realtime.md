---
title: 实时通信
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/realtime、realtimeServiceToken 与 WebSocket 升级推送轻量实时失效信号，并在企业版中通过 Redis Pub/Sub 实现跨实例广播与 resync 恢复。"
---

`@nocobase/realtime` 通过 WebSocket 向已订阅的浏览器页面推送轻量、临时性的失效通知或可替换快照，驱动前端经由已鉴权 API 重新拉取最新数据。

如果业务需要与数据库事务原子绑定的持久化领域事件和幂等消费，使用 [消息代理](message-broker.md)；单次异步任务或周期调度使用 [后台任务](jobs.md) 或 [队列](queues.md)。

## 服务端架构与消息边界

当 `Application` 构造参数省略 `options.websocket` 时，框架自动完成三项装配：

1. 注册 `RealtimeProvider`（提供 `realtimeServiceToken` 与 `realtimeBrokerRegistryToken`，默认内置 `inMemory` Broker）。
2. 注册默认 WebSocket 升级路由 `/ws`（将连接交给 `RealtimeService` 处理）。
3. 注册 `webSocketRegistryToken`（`@nocobase/app-server/application`），允许其他服务或插件在自定义路径上挂载独立 WebSocket 处理器。

一旦在 `Application` 中显式传入自定义 `options.websocket`，上述三项自动装配会整体关闭，由应用自行接管升级与实时服务。

`@nocobase/realtime` 的核心边界是**服务端单向推送、尽力而为、非持久化**：

- 客户端只能发送订阅与退订控制帧，直接发送 `publish` 会被协议层拒绝（`PUBLISH_FORBIDDEN`）。
- 服务端只推送轻量变更信号（例如记录 ID 或版本号），避免在实时载荷里携带敏感字段或完整业务聚合体；客户端收到信号后通过标准授权接口拉取最新数据。
- `subscriptionCount(topic)` 仅反映**当前进程**的本地订阅数，绝不能用来在多实例部署中决定是否跳过发布。

## 声明主题与权限校验

从 `@nocobase/app-server/realtime` 解析 `realtimeServiceToken`，在服务启动时声明静态主题或参数化主题族。未预先声明的主题无法被客户端订阅。

### defineTopic 与主题命名规则

所有主题名必须严格匹配正则 `/^[a-z][a-z0-9:-]{0,127}$/`，即以小写字母开头、总长度不超过 128 字符，且只包含小写 ASCII 字母、数字、冒号 `:` 与连字符 `-`。大写字母（如驼峰命名 `orderDetails`）和下划线都会在声明或订阅时直接抛出 `INVALID_TOPIC`。

`defineTopic(topic, options)` 支持两种受众模式：

- `audience: 'public'`：广播主题，返回句柄暴露 `publish(payload)`，向该主题下所有通过鉴权的订阅者投递。
- `audience: 'user'`：按用户定向主题，强制要求连接具备已认证主体，返回句柄暴露 `publishFor(userId, payload)`，仅投递给目标 `userId` 的订阅连接。

```ts
import type { ServiceProvider } from '@nocobase/service-provider';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';

interface OrderListInvalidation {
  readonly orderId: string;
  readonly action: 'created' | 'updated' | 'paid';
}

interface InboxBadgePayload {
  readonly unreadCount: number;
}

export class OrdersRealtimeProvider implements ServiceProvider {
  public orderListTopic!: RealtimePublicTopic<OrderListInvalidation>;
  public inboxBadgeTopic!: RealtimeUserTopic<InboxBadgePayload>;

  public boot(container: { resolve: <T>(token: symbol) => T }): void {
    const realtime = container.resolve(realtimeServiceToken);

    this.orderListTopic = realtime.defineTopic<OrderListInvalidation, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    this.inboxBadgeTopic = realtime.defineTopic<InboxBadgePayload, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public shutdown(): void {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

### defineTopicFamily 与资源级鉴权

对于按记录 ID 或业务维度划分的动态主题，使用 `defineTopicFamily(pattern, options)`。

- `defineTopicFamily` **仅允许 `audience: 'public'`**，不可与 `audience: 'user'` 组合。
- 占位符 `{paramName}` 必须占据完整的冒号分段，且不能位于第 0 段（例如 `'orders:detail:{orderId}'` 合法，`'{domain}:list'` 或 `'orders:detail-{orderId}'` 非法）。
- 运行时参数值必须匹配 `/^[a-z0-9-]+$/`。
- 两个主题或主题族的模式如果存在交集，后注册的一方会抛出 `TOPIC_ALREADY_REGISTERED`。

权限校验通过 `authorize({ principal, topic, params, signal })` 实现。该方法不仅在客户端**订阅时**执行，而且在**每次向该订阅投递事件前**再次执行：一旦返回 `false`、抛出异常或超时，当前投递会被拒绝并自动移除该订阅。

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';

const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// 生成具体主题名：'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// 向对应单据频道发布失效信号
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

### 投递合并、载荷约束与关闭句柄

声明主题时需关注三项运行时保障：

- **`delivery: 'all' | 'latest'`**：默认 `'all'` 按序投递每一条事件；对失效刷新信号或完整快照建议开启 `delivery: 'latest'`，当单条订阅前一条消息尚未送达时，排队中的旧载荷会被新载荷覆盖合并，降低慢连接背压。切勿对有序日志或增量补丁开启 `'latest'`。
- **同步严格 JSON 校验**：`publish()` 与 `publishFor()` 在第一个 `await` 之前就会同步校验载荷是否为合法 JSON，即便当前没有任何订阅者也会立即拒绝 `INVALID_PAYLOAD`。包含 `undefined`、`NaN`、`Infinity`、`Date` 等类实例、循环引用或稀疏数组都会报错。若声明了 `parsePayload`，则先执行解析与转换。单帧消息上限为协议常量 `REALTIME_MAX_MESSAGE_BYTES`（`65,536` 字节，即 64 KiB）。
- **关闭句柄**：调用 `topic.close()` 或 `family.close()` 会注销主题定义、向现有订阅连接发送 `unsubscribed` 通知，并永久禁止继续通过该句柄发布（再次调用抛出 `TOPIC_CLOSED`）。

## 提交后发布与会话控制

### 在事务提交后发布失效信号

实时刷新通知必须在数据库事务**成功提交之后**再发布，否则浏览器收到信号立即回查接口时，可能读到尚未提交的旧数据，或在事务回滚后收到幽灵刷新。

使用事务连接的 `tx.afterCommit(...)` 挂载发布动作，并务必在回调内部捕获 Broker 异常或超时——`publish()` 与 `publishFor()` 在 Broker 写入失败或超时时会 reject，不能让辅助通知影响主链路，也不要在根数据库连接上依赖 `afterCommit`（仅事务连接会延迟到提交后执行）。

```ts
import { databaseToken } from '@nocobase/app-server/database';

await database.transaction(async (tx) => {
  const updated = await tx.getRepository('orders').updateOne({
    filterByTk: orderId,
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderDetailFamily.publish(
        { orderId: String(updated.id) },
        { version: updated.version },
      );
      await orderListTopic.publish({
        orderId: String(updated.id),
        action: 'paid',
      });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

### 主动断开用户或会话连接

当用户被禁用、删除、重置密码或主动吊销某个登录会话时，调用 `RealtimeService` 的会话控制接口立即切断在线 WebSocket：

```ts
const realtime = container.resolve(realtimeServiceToken);

// 断开该用户在当前进程的所有连接，并通过分布式 Broker 广播到其他实例
const localUserSockets = await realtime.disconnectUser(userId);

// 仅断开指定 sessionId 对应的连接
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- 认证与用户插件在禁用账号、删除用户与重置密码路径上已自动调用这两个方法。
- 本地命中的连接会以 WebSocket 状态码 `1001` 关闭；返回值始终表示**当前进程**实际关闭的连接数。在企业版 Redis Broker 下，控制指令会同步广播到集群其他实例。
- 运维与测试还可调用 `realtime.diagnostics()` 查看连接数、订阅数、并发鉴权排队、合并与投递计数以及 `brokerState`，或调用 `realtime.flush()` 等待当前进程本地投递队列排空（不等待远端浏览器确认）。

## WebSocket 升级、代理与心跳

### 升级路径、Origin 校验与反向代理配置

默认实时端点位于 `/ws`（常量 `REALTIME_WEBSOCKET_PATH`）：

- **普通 HTTP 请求返回 426**：直接发起不带升级头的 `GET /ws`，服务端返回 `426 Upgrade Required` 与 `Upgrade: websocket` 响应头。
- **浏览器同源校验**：当握手请求携带 `Origin` 头时，服务端会将其与基于 `Host` 和 `X-Forwarded-Proto` 解析出的请求来源比对，不一致直接返回 `403`。
- **反向代理必须透传请求头**：Nginx、Caddy 或云负载均衡代理 `/ws` 时，必须开启 HTTP/1.1 升级并透传 `Host`、`Upgrade`、`Connection` 与 `X-Forwarded-Proto`，否则会出现 `403` 拒绝或连接秒断。

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

### 原生心跳、会话复核与自定义 WebSocket 路径

- **原生 WebSocket 心跳**：`@nocobase/app-websocket` 每 `30,000` 毫秒（`heartbeatIntervalMs`）发送原生 WebSocket `ping()` 帧检测失活连接，应用无需自行实现应用层心跳帧。
- **主体解析与凭证边界**：默认的 `realtimePrincipalResolverToken` 通过 `auth.getSession(..., { disableRefresh: true, disableCookieCache: true })` 解析当前浏览器会话，并显式排除签发凭证（`!session.credential`，例如 Agent `runToken` 或 API 密钥不具备浏览器实时会话主体）。
- **周期性会话复核**：连接建立后，服务端按 `sessionCheckIntervalMs`（默认 `30,000` 毫秒）周期性调用 `validatePrincipal` 复核原始 `userId` 与 `sessionId`；会话失效或被撤销时，连接会以 WebSocket 状态码 `1008` 关闭。
- **自定义 WebSocket 路径**：若业务或插件需在 `/ws` 之外提供独立协议，从 `@nocobase/app-server/application` 解析 `webSocketRegistryToken` 注册处理器。需注意：对不带 `Origin` 头的非浏览器客户端，自定义路径在缺少 `Authorization` 请求头时会直接返回 `401`。

## 配置、限额与企业版 Redis 扩展

### server/config/realtime.ts 与连接限额

默认模板通过 `server/config/realtime.ts` 的 `defineRealtimeConfig()` 声明实时配置（实时模块不读取专属环境变量，统一走应用配置体系）：

```ts
import { defineRealtimeConfig } from '@nocobase/app-server/realtime';

export default defineRealtimeConfig();
```

常见配置项与默认值如下：

| 配置路径 | 默认值 | 说明 |
| --- | --- | --- |
| `realtime.namespace` | 应用名（`default`） | 逻辑命名空间，用于区分同集群多应用广播频道 |
| `realtime.broker.adapter` | 省略时使用 `'inMemory'` | Broker 适配器名；显式声明 `broker` 对象时必填 |
| `realtime.broker.setupTimeoutMs` | `5000` | Broker 初始化连接超时（毫秒） |
| `realtime.authorizationTimeoutMs` | `5000` | 单次 `authorize` 回调超时（毫秒） |
| `realtime.sessionCheckIntervalMs` | `30000` | 已认证连接周期复核会话的间隔（毫秒） |
| `realtime.limits.maxConnections` | `10000` | 单实例最大并发 WebSocket 连接数 |
| `realtime.limits.maxMessageBytes` | `65536` | 单帧最大字节数（不可超过协议上限 64 KiB） |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | 单连接最大并发订阅数 |
| `realtime.limits.maxBufferedBytesPerConnection` | `1048576` | 单连接底层发送缓冲上限（1 MiB） |
| `realtime.limits.maxPendingMessagesPerConnection` | `64` | 单连接待投递消息队列上限 |
| `realtime.limits.maxConcurrentAuthorizations` | `256` | 全局最大并发 `authorize` 执行数 |
| `realtime.limits.maxPendingAuthorizations` | `2048` | 等待进入鉴权闸门的队列上限 |
| `realtime.limits.maxRecentEventIds` | `10000` | 近期事件去重窗口大小 |

配置与运行时注意两项约束：

1. **旧版配置键已拒绝**：顶层 `realtime.adapter`、`realtime.redis` 以及 `realtime.broker.namespace` 都会直接触发配置校验失败，必须统一迁移到 `realtime.broker.*` 与 `realtime.namespace`。
2. **鉴权槽位占位行为**：当 `authorize` 回调超过 `authorizationTimeoutMs` 时，当前订阅或投递会立即按超时拒绝，但底层仍在运行中的异步回调仍会占用 `maxConcurrentAuthorizations` 并发槽位，直到该 Promise 真正结束。因此 `authorize` 实现务必传递并使用入参的 `signal` 及时取消慢查询。

### 企业版 Redis 跨实例广播与 resync 恢复

单机开发与单实例部署使用内置 `inMemory` Broker 即可；多实例水平扩展需要企业版插件 `@nocobase/app-plugin-realtime-redis`（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`）。

在 `server/plugins.ts` 中注册插件，并在 `config/config.yaml` 中切换适配器：

```ts
// server/plugins.ts
import realtimeRedisPlugin from '@nocobase/app-plugin-realtime-redis/server';

export default [
  // ...其他插件
  realtimeRedisPlugin,
];
```

```yaml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: ${REDIS_PASSWORD}
      connectTimeout: 5000
      commandTimeout: 5000
```

使用 Redis Broker 时需严格满足以下约束：

- **仅支持单机 Redis**：传入 `connection.sentinels` 或 `connection.cluster` 会直接抛出 `TypeError`。
- **禁止覆盖安全连接参数**：插件强制要求 `lazyConnect: true`、`enableOfflineQueue: false`、`maxRetriesPerRequest: 0`、`autoResubscribe: false` 与 `autoResendUnfulfilledCommands: false`，若在 `connection` 中传入冲突值会启动失败，且**不会**静默回退到 `inMemory`。
- **频道隔离与载荷上限**：所有实例共享单个 Pub/Sub 频道 `nocobase:realtime:${namespace}`；Redis 的 `db` 编号不能隔离 Pub/Sub 频道，共用同一 Redis 实例的不同环境必须配置不同的 `realtime.namespace`。跨实例信封最大 `128 KiB`。
- **断线重连与 `resync` 恢复**：Redis 连接中断后重连并重新订阅成功时，Broker 会触发 `onRecovery()`，服务端向全部在线客户端发送 `{ type: 'resync' }` 控制帧。客户端收到后重新同步视图并触发 `onReady`，以此弥补断线窗口内可能错过的失效通知。

## 客户端订阅入口与验证测试

前端页面通过 `@nocobase/app-client` 提供的 `useRealtimeRefresh` 等 Hook 订阅服务端声明的主题，在收到事件或 `resync` 信号时自动触发接口重拉。完整的前端订阅写法、防抖合并与断线恢复行为，见 [实时更新](../client/realtime.md)。

服务端单元测试无需启动真实 Socket 服务器，直接调用 `createRealtimeService()`（来自 `@nocobase/realtime/server`）配合内存传输桩即可验证主题命名、鉴权拒绝、`delivery: 'latest'` 合并、`INVALID_PAYLOAD` 拦截与 `disconnectUser` 关闭码：

```ts
import { describe, expect, it, vi } from 'vitest';
import { createRealtimeService } from '@nocobase/realtime/server';

describe('orders realtime topic', () => {
  it('enforces authorization and delivers latest payload', async () => {
    const realtime = createRealtimeService({ namespace: 'test' });
    await realtime.setup();

    const sent: string[] = [];
    const ws = {
      readyState: 1,
      send: (data: string) => sent.push(data),
      close: vi.fn(),
    };

    const topic = realtime.defineTopic<{ version: number }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
        authorize: ({ principal }) => principal?.userId === 'u-1',
      },
    );

    const conn = realtime.connect(ws, {
      principal: { userId: 'u-1', sessionId: 's-1' },
    });
    await realtime.subscribe(conn, 'orders:list');

    await topic.publish({ version: 1 });
    await realtime.flush();

    expect(sent.some((frame) => frame.includes('"version":1'))).toBe(true);
    expect(await realtime.disconnectUser('u-1')).toBe(1);
    expect(ws.close).toHaveBeenCalledWith(1001, expect.any(String));

    await realtime.close();
  });
});
```
