---
title: 实时订阅
metaDescription: "由浅入深在 NocoBase 3 客户端使用 useRealtimeRefresh、refreshRealtimeQueries、useRealtimeReadiness、useRealtimeTopic 与 realtimeClientToken：快速接入页面实时刷新、消除首屏竞态、非 React 服务复用，以及客户端配置、后台休眠与 resync 恢复。"
---

NocoBase 3 客户端的实时订阅遵循**服务端单向推送轻量失效信号、前端经由已鉴权 HTTP 接口重拉权威数据**的模型。客户端不提供 `publish()` 方法；应用容器已默认注册零预连接的全局单例 `realtimeClientToken`，登录态切换重连、权限实时失效与断网提示条开箱内置，页面无需手动管理 WebSocket。

> [!TIP]
> 所有业务数据写入与快照读取仍通过 [接口请求](api-requests.md) 完成；服务端如何声明主题、做资源级二次鉴权并在事务提交后发布信号，见 [实时通信](../server/realtime.md)。

## 快速上手：用 `useRealtimeRefresh` 刷新页面视图

业务页面接入实时刷新，绝大多数场景只需组合 `@nocobase/app-client` 提供的 `useRealtimeRefresh` 与 `refreshRealtimeQueries`：

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          重试实时更新
        </button>
      )}
      {/* 渲染 ordersQuery.data */}
    </div>
  );
}
```

### 使用时的三条核心守则

1. **配合 TanStack Query 务必使用 `refreshRealtimeQueries` 而非裸 `invalidateQueries`**：若失效事件在旧 HTTP 请求飞行途中到达，`refreshRealtimeQueries()` 会先等待在途 `query.promise` 结束（不粗暴取消其他观察者，同时响应自身 `signal`），再发起一次精确重拉，避免旧响应覆盖新状态；若刷新返回 `ApiClientError` `401` 或 `403`，会立即清空敏感缓存并向上抛错。
2. **`refresh(signal)` 必须返回真实请求 `Promise` 且不要吞掉异常**：内联回调由内部 `callbacksRef` 持稳，不会引发反复退订重连；但如果传入不返回 `Promise` 的同步触发器（例如默认模板的 `useListData().reload`），或在回调内把异常 `catch` 成 `undefined`，调度器将无法串行防重入、无法追踪失败态，也无法自动重试。
3. **首次 `onReady` 自动校准**：挂载 `useRealtimeRefresh` 后，主题首次收到服务端 `subscribed` 确认帧时会触发一次校准刷新，用来弥合「首屏 HTTP 读取」与「订阅正式生效」之间的窗口。如需彻底避免首屏双请求，见下文的 `useRealtimeReadiness`。

### 防抖合并、后台挂起与重试参数

`useRealtimeRefresh(topic, refresh, options?)` 支持以下常用选项：

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 传 `false` 或 `topic` 为空（`null` / `undefined`）时暂停并退订 |
| `delayMs` | `100` | 合并短时间突发事件的防抖窗口（毫秒） |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | 瞬态刷新失败后的指数退避重试（含 `0.5..1.0x` 随机抖动） |
| `shouldRetry` | `isTransientRefreshError` | 默认对网络错误、非 `ApiClientError`、`<400`、`>=500`、`408`、`429` 重试；对 `401`、`403`、`404` 等其他 4xx 立即停止 |
| `refreshIntervalMs` | 关闭 | 可选的低频周期校准轮询间隔（按业务恢复需求开启） |
| `onError` / `onStateChange` | — | 刷新异常与调度状态回调 |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | 订阅鉴权失败与订阅状态回调（与刷新失败相互独立） |

返回对象 `{ status, stale, failures, error, lastSuccessfulRefresh, retry }` 中，`status` 取值为 `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'`；调用 `retry()` 会同时重试底层订阅与刷新调度。页面切入后台标签页时，到达的事件仅标记脏态而不发 HTTP 请求，切回前台（`visibilitychange`）仅在后台期间有待刷事件或可重试失败时才会合并刷出，恢复联网（`online`）则会主动校验一次。进入 `'failed'` 后，新到达的普通事件不会自动解除失败态，需调用 `retry()`、等待主题重新 `onReady`，或由瞬态错误在切回前台与恢复联网时触发重试。

## 按需进阶：首屏竞态、直收事件与非 React 场景

### 使用 `useRealtimeReadiness` 消除首屏竞态

对时效性要求极高的页面（如权限管理、工单抢单池），可用 `useRealtimeReadiness(topics, onRecovery?)` 门控首屏 HTTP 快照，等全部主题确认就绪后再发起首次查询：

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error('Failed to refresh orders.', error);
    });
  }, [queryClient]);

  // 等待订阅确认；超过 1 秒（FALLBACK_MS）或连接异常时立即放行 HTTP 读取，待恢复后再触发 refresh
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **绝不无限阻塞首屏**：若 `1,000` ms（`FALLBACK_MS`）内未收到确认、连接处于 `'reconnecting' | 'closed'`，或任一主题报订阅错，`useRealtimeReadiness` 会立刻返回 `true` 放行 HTTP 首屏，等后续订阅真正建立或恢复时再调用 `onRecovery()` 补偿漏掉的变更。传入空数组时直接返回 `true`。
- **异常与突发处理**：直接用 `useRealtimeTopic` 触发 `refreshRealtimeQueries()` 时务必捕获拒绝（如上 `.catch(...)`）；若页面存在高频突发事件且需要防抖合并与瞬态重试，可搭配下文的 `createRealtimeRefresh` 调度。

### 直收原始事件与连接状态

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**：直接接收服务端原始事件 `{ type: 'event', eventId?, topic, payload, publishedAt }`，适合根据载荷做局部状态更新或交互反馈；支持 `{ enabled?, onReady?, onError?, onStateChange? }` 且对内联回调稳定。
- **`useRealtimeConnectionState()`**：基于 `useSyncExternalStore` 订阅当前全局连接态 `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'`。

### 非 React 模块与多观察者复用

在 React 组件树之外（例如客户端 `ServiceProvider`、站内收件箱服务或需统一协调多个主题的模块），直接使用 `@nocobase/app-client` 导出的无框架原语：

- 从容器解析 `realtimeClientToken` 获得 `RealtimeClient`（提供 `watch(topic, options)`、`subscribe(topic, listener)`、`reconnect()`、`close()` 及状态监听方法）。
- 使用 `createRealtimeRefresh(refresh, options?)` 复用事件合并、可见性感知与指数退避重试，使用 `watchReadiness(realtime, topics, options?)` 协调多主题就绪屏障；宿主停止时务必关闭两者的清理句柄。
- **单订阅复用**：多个组件或服务同时订阅同一主题时，客户端自动复用**单条服务端订阅**；后加入已就绪或已出错主题的观察者会通过 `queueMicrotask` 异步收到 `onReady` 或 `onStateChange('error')` / `onError`。

## 内置连接管理、配置与排障参考

### 自动装配与内置全局能力

- **懒连接与自动释放**：`CoreClientServiceProvider` 注册的 `realtimeClientToken` 默认从 `api.realtimeURL` 或 `api.baseURL` 推导同源 `/ws` 地址（`http:` 转 `ws:`，`https:` 转 `wss:`）。没有任何订阅前不会建立 WebSocket 连接；最后一个订阅关闭后自动释放连接，并在 `app.shutdown()` 时清理。
- **身份切换自动重连**：`AuthenticationProvider` 监听 `[session?.user.id, session?.session.id]`，在登录、退出、切换账号或密码重置替换会话时，若实时客户端已创建且处于活跃订阅状态，会自动调用 `realtime.reconnect()`。页面渲染从不阻塞等待 WebSocket 握手。
- **内置权限失效与断网提示条**：`AuthorizationServiceProvider` 启动时通过 `watchReadiness()` 订阅权限变更主题，变更或断线恢复时立即刷新权限缓存；已登录布局中的 `<NetworkStatusBar />` 在离线或持续 `'connecting' | 'reconnecting'` 超过 `3,000` ms（`NETWORK_STATUS_DELAY_MS`）后展示非阻塞顶部提示条，并在连接不稳定状态提供手动重试按钮（调用 `realtime.reconnect()`）。

### 客户端配置、后台休眠与错误码边界

1. **客户端配置项**：在 `config.yml` 的 `client.api` 下可运行时配置 `realtimeURL`（自定义 WebSocket 端点）与 `realtimeHiddenDisconnectMs`（后台标签页连续隐藏后的休眠断连时长，默认 `600,000` ms 即 10 分钟，设 `0` 关闭），服务端下发页面时实时注入，无需重新构建前端；也可在 `client/config/api.ts` 修改前端代码默认值（修改源码后需重新构建前端资源）。
2. **前台保活与后台休眠**：页面位于前台时，客户端每 30 秒发送应用层 `ping`（10 秒 `pong` 超时触发重连）；切入后台后暂停浏览器主动 `ping`（由服务端原生心跳保活），直到连续隐藏满 `realtimeHiddenDisconnectMs` 才主动断开并置为 `'idle'`，返回前台或重新联网后自动重连并触发 `onReady`。
3. **同步主题名校验**：`watch()` 与 `subscribe()` 会同步校验主题名正则 `/^[a-z][a-z0-9:-]{0,127}$/`，传入大写字母或下划线会**同步抛出 `RealtimeProtocolError('INVALID_TOPIC')`**。
4. **瞬态与永久订阅错误**：仅 `SUBSCRIPTION_TIMEOUT`（默认 10 秒）、`AUTHORIZATION_TIMEOUT`、`AUTHORIZATION_BUSY`、`REALTIME_ERROR` 与 `SERVICE_CLOSED` 会自动指数退避重试（默认 5 次，1 秒至 30 秒抖动）；`FORBIDDEN`、`TOPIC_NOT_FOUND`、`TOPIC_CLOSED` 与 `AUTHENTICATION_REQUIRED` 属于永久错误，会停留在 `'error'` 直到显式调用 `retry()` 或会话切换重连。
5. **服务端 `resync` 恢复与单元测试**：当服务端下发 `{ type: 'resync' }` 帧（如企业版 Redis Broker 断线恢复）时，客户端会自动销毁旧连接并带抖动重连、重新确认全部主题并触发 `onReady` 校准拉取。Vitest 测试中，可直接从测试应用容器解析 `realtimeClientToken` 对 `watch` 打桩，或用 `@nocobase/realtime/client` 的 `createRealtimeClient` 配合模拟 WebSocket 验证防抖合并、401/403 清缓存与 1 秒兜底行为。

## 相关文档

- [实时通信](../server/realtime.md)：服务端主题声明、资源级二次鉴权、事务提交后发布与企业版 Redis 扩展
- [接口请求](api-requests.md)：`useApiClient`、Repository 请求、TanStack Query 与表单提交
- [服务与容器](services-and-container.md)：客户端 `ServiceProvider`、容器 Token 解析与启停生命周期
- [配置](configuration.md)：`client/config/` 默认值与 `config.yml` 中 `client` 配置段边界
- [认证与授权](auth.md)：前端会话状态监听与权限实时刷新机制
- [服务 Token 索引](../../reference/service-tokens.md)：客户端与服务端核心 Token 导入路径速查
