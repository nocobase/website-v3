---
title: 实时通信
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/realtime 与 realtimeServiceToken：两步跑通主题声明与事务提交后推送、动态资源二次鉴权与会话断开、Nginx 代理保活，以及 config.yml 限额与企业版 Redis 跨实例广播。"
---

当后台数据发生变化、需要让已打开相关页面的浏览器及时刷新时，通过 `@nocobase/realtime` 向已订阅连接推送一条轻量失效信号（或可替换快照），由前端经由已鉴权 HTTP 接口重新拉取最新数据。

默认模板在未自定义 `options.websocket` 时会自动装配 `RealtimeProvider`（内置单进程 `inMemory` Broker）与 `/ws` 升级端点——**开发阶段无需任何配置，直接解析 `realtimeServiceToken` 即可使用**。

> [!TIP]
> 实时通信的核心边界是**服务端单向推送、尽力而为、非持久化**，切勿在推送载荷里塞入敏感字段或完整业务聚合体。需要与数据库事务原子一致的持久化领域事件，见 [消息代理](message-broker.md)；需要异步执行或周期调度，见 [后台任务](jobs.md) 与 [队列](queues.md)；浏览器端订阅与防抖重拉写法，见 [实时订阅](../client/realtime.md)。

## 快速上手：两步跑通推送闭环

在 NocoBase 3 中，客户端无法订阅未声明的主题，也禁止主动发送 `publish`（协议直接拒绝 `PUBLISH_FORBIDDEN`）。服务端只需两步即可跑通闭环。

### 第一步：在 `ServiceProvider.boot()` 声明主题

从 `@nocobase/app-server/realtime` 解析 `realtimeServiceToken`，在应用启动的 `boot()` 阶段声明主题，并在 `shutdown()` 中关闭句柄：

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // 广播主题：返回 publish(payload)，投递给该主题下所有通过鉴权的订阅者
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // 定向用户主题：强制要求已登录主体，返回 publishFor(userId, payload)
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **命名与冲突规则**：主题名必须以小写字母开头、总长不超过 128 字符，且仅含小写字母、数字、冒号 `:` 与连字符 `-`（`/^[a-z][a-z0-9:-]{0,127}$/`，含大写或下划线会抛 `INVALID_TOPIC`）；与已有主题或主题族存在模式交集时抛 `TOPIC_ALREADY_REGISTERED`。
- **关闭句柄**：调用 `close()` 会注销定义、向现有订阅连接发送 `unsubscribed` 帧，此后继续通过该句柄发布将抛出 `TOPIC_CLOSED`。

### 第二步：在数据库事务提交后发布信号

实时刷新通知必须在数据库事务**提交之后**发送，否则浏览器立刻回查接口时可能读到未提交的旧数据，或在事务回滚后触发无效刷新。

在事务连接的 `tx.afterCommit(...)` 回调中发布，并在内部捕获 Broker 异常，避免辅助通知失败影响已提交的主业务：

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

发布时需牢记三条边界：

1. **仅在事务连接上使用 `afterCommit`**：在根连接上注册会立即触发且不会被等待；真正需要等待外层事务提交后执行时，务必通过事务参数 `tx.afterCommit(...)` 注册（详见 [事务](../database/transactions.md)）。
2. **同步严格 JSON 校验与 64 KiB 上限**：`publish()` 与 `publishFor()` 在首个异步边界前就会同步校验载荷（即便零订阅者也会立即拒绝），禁止 `undefined`、`NaN`、`Infinity`、`Date` 实例、循环引用与稀疏数组（违规抛 `INVALID_PAYLOAD`），单帧编码上限为 `65,536` 字节（`REALTIME_MAX_MESSAGE_BYTES`）。可按需传入 `parsePayload` 做域类型转换或校验。
3. **不要用本地订阅数跳过发布**：`realtime.subscriptionCount(topic)` 仅统计**当前进程**连接数，多实例部署下绝不能用它决定是否跳过发布。

## 按需进阶：动态资源鉴权、投递合并与会话断开

### 按资源 ID 划分动态主题与二次鉴权（`defineTopicFamily`）

当需要为每条业务单据提供独立频道（例如 `orders:detail:ord-1001`）时，使用 `defineTopicFamily(pattern, options)`：

```ts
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

// 按参数格式化具体主题名：'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// 在事务提交后向该单据频道发布失效信号
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **模式与受众约束**：`defineTopicFamily` 仅支持 `audience: 'public'`；占位符 `{paramName}` 必须占据完整的冒号分段且不能位于第 0 段（如 `{domain}:list` 或 `orders:detail-{orderId}` 均非法）；运行时参数值必须匹配 `/^[a-z0-9-]+$/`。
- **订阅与投递双阶段鉴权**：`authorize` 不仅在客户端订阅时执行，而且在**每次向该订阅投递事件前**再次执行（应与对应 HTTP 详情接口复用同一套权限策略）；一旦返回 `false`、抛错或超时，服务端拒绝本次投递并自动移除该订阅。
- **务必透传 `signal`**：`authorize` 超时（默认 5 秒）会立即拒绝当前请求，但底层尚未结束的 Promise 仍会占用全局并发鉴权槽位（`maxConcurrentAuthorizations`）直到实际结束，因此下游查询必须响应入参 `signal`。

### 选择 `delivery: 'all'` 还是 `'latest'`

- **`delivery: 'all'`（默认）**：按序投递每条事件。当客户端依赖载荷中的单条记录 ID 精准刷新、或消息本身是日志与增量变更时，必须保持默认 `'all'`。
- **`delivery: 'latest'`**：单条订阅的前一条消息尚未送达时，排队中的旧载荷会被新载荷覆盖合并，有效缓解慢连接背压。仅适用于整表失效信号（如 `{ changed: true }`）或单个资源的完整可替换快照。

### 主动断开用户或会话连接

当业务需要即时吊销在线连接时，调用 `RealtimeService` 的会话控制接口：

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// 断开该用户在当前进程的所有连接，并在企业版 Redis 模式下广播到其他实例
const localUserSockets = await realtime.disconnectUser(userId);

// 仅断开指定 sessionId 对应的在线连接
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- 认证与用户插件在禁用账号、删除用户与重置密码路径上已自动调用 `disconnectUser`；按单个登录会话踢出需由业务主动调用 `disconnectSession(sessionId)`（或等待周期性会话复核兜底）。
- 命中连接以 WebSocket 状态码 `1001` 关闭；返回值始终为**当前进程**实际关闭的连接数。多实例模式下若控制广播失败，会在本地断开完成后 reject，未送达的节点仍会通过持久化会话复核兜底切断。

## 生产部署、配置限额与企业版 Redis 扩展

### 反向代理、同源校验与连接保活

默认升级端点为 `/ws`（常量 `REALTIME_WEBSOCKET_PATH`）。Nginx、Caddy 或云负载均衡代理 `/ws` 时，必须启用 HTTP/1.1 并透传升级头与原始来源头，否则会出现 `403` 拒绝或连接提前断开：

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

- **握手与同源保护**：普通 HTTP 请求访问 `GET /ws` 返回 `426 Upgrade Required`；浏览器携带的 `Origin` 必须与由 `Host` 与 `X-Forwarded-Proto` 解析出的来源一致，否则直接返回 `403`。
- **原生心跳与错峰会话复核**：传输层每 30 秒自动发送原生 WebSocket `ping` 检测失活连接，无需应用层自建心跳；已认证连接会在 `sessionCheckIntervalMs`（默认 30 秒）窗口内随机错峰复核服务端持久化会话，会话过期、被吊销或校验失败时以状态码 `1008` 关闭。
- **凭证边界**：默认主体解析器不刷新会话且绕过 Cookie 缓存，并显式排除 API 密钥与 Agent `runToken` 等签发凭证，这类凭证不具备浏览器实时会话主体。

### 配置与核心限额（`config.yml`）

默认模板已通过 `server/config/realtime.ts` 注册 `defineRealtimeConfig()`（不内置专属环境变量，统一通过应用根目录的 `config.yml` 配置；旧版键 `realtime.adapter`、`realtime.redis` 与 `realtime.broker.namespace` 会直接触发校验失败）。常用调优项如下：

| 配置路径 | 默认值 | 说明 |
| --- | --- | --- |
| `realtime.namespace` | 应用名（缺省 `default`） | 逻辑命名空间，用于区分同集群多应用广播频道 |
| `realtime.broker.adapter` | 省略 `broker` 时为 `'inMemory'` | Broker 适配器名；显式声明 `broker` 对象时必填 |
| `realtime.broker.setupTimeoutMs` | `5000` | Broker 初始化连接超时（毫秒） |
| `realtime.authorizationTimeoutMs` | `5000` | 单次 `authorize` 回调超时（毫秒） |
| `realtime.sessionCheckIntervalMs` | `30000` | 已认证连接错峰复核会话的时间窗口（毫秒） |
| `realtime.limits.maxConnections` | `10000` | 单实例最大并发 WebSocket 连接数 |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | 单连接最大并发订阅数（含待鉴权订阅） |

其余连接保护限额开箱已设为安全默认值（单帧上限 `65,536` 字节且不可超过协议上限、单连接待投递队列 `64` 条、单连接发送缓冲 `1 MiB`、全局并发鉴权 `256`、鉴权等待队列 `2,048`、近期事件去重窗口 `10,000`），可按需在 `realtime.limits` 下收紧。

### 多实例部署：切换企业版 Redis 跨实例广播

> [!NOTE]
> 跨实例 Redis Pub/Sub 广播由企业版插件 `@nocobase/app-plugin-realtime-redis` 提供。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，使用前须在每个实例的 `server/plugins.ts` 中显式注册。

第一步，在 `server/plugins.ts` 中注册插件：

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...其他插件
]);

export default serverPlugins;
```

第二步，在应用根目录的 `config.yml` 中启用 `adapter: redis`（YAML 字符串为字面量，不会自动展开 `${...}`；请通过受限文件权限、配置存储或应用自定义环境变量映射注入密码，切勿将真实密码提交到代码仓库）：

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

生产环境使用 Redis Broker 的四条关键约束：

- **仅支持单机 Redis**：传入 `connection.sentinels` 或 `connection.cluster` 会直接抛出 `TypeError`。
- **禁止覆盖安全参数且不静默回退**：插件强制要求 `lazyConnect: true`、`enableOfflineQueue: false`、`maxRetriesPerRequest: 0`、`autoResubscribe: false` 与 `autoResendUnfulfilledCommands: false`，冲突或连接失败会直接报错，绝不静默降级为 `inMemory`。
- **频道隔离与载荷上限**：同应用各实例共享单个 Pub/Sub 频道 `nocobase:realtime:${namespace}`，单信封上限 `128 KiB`。Redis `db` 编号不隔离 Pub/Sub，共用同一 Redis 的不同环境必须配置不同的 `realtime.namespace`（并配合 Redis ACL 与网络隔离）。
- **断线重连与 `resync` 恢复**：Redis 断线重连并重新订阅成功后，服务端会向全部在线客户端发送 `{ type: 'resync' }` 帧；客户端收到后会主动断开并带抖动重连、重新鉴权订阅，并在 `onReady` 回调中通过 HTTP 接口重新拉取权威数据，弥补断线窗口内漏掉的信号。

### 排障、单元测试与自定义 WebSocket 路径

- **运行诊断与队列排空**：调用 `realtime.diagnostics()` 可获取不含用户与载荷内容的连接数、订阅数、并发鉴权占用、合并与投递计数及 `brokerState`；调用 `realtime.flush()` 可等待当前进程本地投递队列排空（不等待浏览器确认）。
- **纯单元测试**：无需启动真实 Socket 服务器，直接从 `@nocobase/realtime/server` 导入 `createRealtimeService({ namespace: 'test' })`，调用 `setup()` 后配合内存 `ws` 桩执行 `connect()`、`subscribe()`、`publish()` 与 `flush()` 即可验证鉴权拒绝、合并投递与 `disconnectUser()` 关闭码。
- **自定义 WebSocket 路径**：需在 `/ws` 之外挂载独立协议时，可从 `@nocobase/app-server/application` 解析 `webSocketRegistryToken` 注册精确路径（无 `Origin` 的非浏览器客户端缺少 `Authorization` 请求头时会直接返回 `401`）。仅当应用显式传入 `Application` 的 `options.websocket` 接管底层升级时，默认 `RealtimeProvider`、`/ws` 路由与 `webSocketRegistryToken` 才会整体关闭。

## 相关文档

- [实时订阅](../client/realtime.md)：浏览器端 `useRealtimeRefresh`、`refreshRealtimeQueries` 与断线恢复
- [事务](../database/transactions.md)：`tx.afterCommit` 事务提交后回调与事务边界
- [消息代理](message-broker.md)：与数据库事务原子绑定的持久化领域事件与幂等消费
- [后台任务](jobs.md)：单次异步任务与定时任务执行
- [队列](queues.md)：高吞吐削峰与跨实例限速消费
- [配置](configuration.md)：`config.yml` 配置体系与密钥管理
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [集群部署概览](../../../manual/operations/cluster/overview.md)：企业版多实例就绪检查与共享基础设施
