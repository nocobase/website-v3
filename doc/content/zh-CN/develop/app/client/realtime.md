---
title: 实时订阅
metaDescription: "在 NocoBase 3 客户端通过 useRealtimeRefresh、refreshRealtimeQueries、useRealtimeReadiness、useRealtimeTopic 与 realtimeClientToken 订阅服务端 WebSocket 失效信号，掌握防抖合并、首屏竞态防护、后台标签页挂起与 resync 恢复。"
---

NocoBase 3 客户端的实时订阅基于**服务端单向推送轻量失效信号、前端经由已鉴权 HTTP 接口重拉最新数据**的模型。客户端不提供 `publish()` 方法；所有业务写入仍走 [接口请求](api-requests.md)，服务端在事务提交后推送主题事件（见 [服务端实时通信](../server/realtime.md)）。

## 客户端架构与连接生命周期

### 自动装配、懒连接与身份切换重连

`CoreClientServiceProvider` 自动向容器注册全局单例 `realtimeClientToken`（`@nocobase/app-client`），无需页面手动创建 WebSocket：

- **默认地址推导**：优先读取 `config.get('api.realtimeURL')`，否则由 `api.baseURL`（或 `resolveAppUrl('/api')`）推导同源 `/ws` 路径（`http:` -> `ws:`，`https:` -> `wss:`）。
- **零预连接、按需开关**：在没有任何组件或服务订阅主题前（`topics.size === 0`），浏览器**不会**建立 WebSocket 连接；当最后一个订阅关闭后，客户端自动调用 `close()` 释放连接，并在 `app.shutdown()` 中通过 `resolveIfCreated(realtimeClientToken)?.close()` 清理。
- **身份切换同步重连**：`AuthenticationProvider` 监听 `[session?.user.id, session?.session.id]`，在登录、退出、切换账号或密码重置替换会话时，仅当 `realtimeClientToken` 已被创建且 `realtime.active` 为真时调用 `realtime.reconnect()`。页面渲染从不阻塞等待 WebSocket 握手，首屏仍直接经由 HTTP 加载。

### 权限实时失效与全局断网提示条

默认模板与核心插件已经内置两项全局实时能力：

- **权限实时刷新**：`AuthorizationServiceProvider` 在启动时通过 `watchReadiness()` 订阅 `authorization:permissions-changed` 与 `authorization:permissions-changed:global`，收到变更或断线恢复时立即调用 `authz.invalidate()`。
- **非阻塞断网提示条**：已登录外壳中的 `<NetworkStatusBar />`（由 `SessionPreparation` 激活 `<NetworkStatusRegion>`）同时监听 `navigator.onLine` 与 `useRealtimeConnectionState()`；当断网或持续 `'connecting' | 'reconnecting'` 超过 `3,000` ms（`NETWORK_STATUS_DELAY_MS`）后，在顶部展示非阻塞提示条并提供手动重试按钮（调用 `realtime.reconnect()`）。

## 使用 useRealtimeRefresh 刷新页面视图

### 配合 TanStack Query 使用 refreshRealtimeQueries

`useRealtimeRefresh(topic, refresh, options?)` 是业务页面最常用的实时刷新 Hook。搭配内置 TanStack Query 时，务必使用 `@nocobase/app-client` 提供的 **`refreshRealtimeQueries(queryClient, filters, signal)`**，而不是直接调用裸 `queryClient.invalidateQueries()`：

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
    queryFn: ({ signal }) =>
      api.repository<Order>('orders').findMany({ sort: ['-createdAt'], signal }),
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
          Retry live updates
        </button>
      )}
      {/* 渲染 ordersQuery.data */}
    </div>
  );
}
```

`refreshRealtimeQueries()` 解决了直接 `invalidateQueries()` 的两项隐患：

1. **消除在途查询竞态**：若失效事件恰好在一次旧 HTTP 请求飞行途中到达，`refreshRealtimeQueries()` 会先等待在途 `query.promise` 结束（不粗暴取消其他观察者，同时响应自身 `signal`），再触发一次精确重拉，避免旧响应覆盖新状态。
2. **401 / 403 立即清缓存**：一旦刷新返回 `ApiClientError` `401` 或 `403`，会立刻执行 `query.setState({ data: undefined, dataUpdatedAt: 0 })` 清空敏感缓存并向上抛错。

### 配合 useListData 与返回 Promise 约束

`refresh(signal)` 回调由 `callbacksRef` 持稳，内联匿名函数不会引起反复退订重连。但需注意两项行为：

- **必须返回请求 `Promise` 才能享有串行与重试**：直接传入不返回 Promise 的同步触发器（如模板 `useListData().reload`）虽然能触发一次拉取，但 `useRealtimeRefresh` 无法感知请求何时完成、无法防止重入覆盖，也无法在失败时执行自动重试。需要可靠重试与错误态追踪时，应让 `refresh(signal)` 返回实际异步请求的 `Promise`（例如 `refreshRealtimeQueries(...)` 或 `api.request({ ..., signal })`）。
- **首次 `onReady` 即触发校准刷新**：挂载 `useRealtimeRefresh` 后，主题首次收到服务端 `subscribed` 确认帧时就会调用一次 `scheduled.retry()`，即便尚无新事件到达，以此弥合「首次 HTTP 请求发出」与「订阅正式生效」之间的窗口。如果页面希望彻底避免首次双请求，配合下文的 `useRealtimeReadiness` 门控首屏读取即可。

### 事件合并、后台标签挂起与瞬态重试策略

`useRealtimeRefresh` 的参数与返回状态如下：

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 传 `false` 或 `topic` 为空（`null` / `undefined`）时暂停并退订 |
| `delayMs` | `100` | 合并短时间突发事件的防抖窗口（毫秒） |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | 刷新失败后的指数退避重试（含 `0.5..1.0x` 抖动） |
| `shouldRetry` | `isTransientRefreshError` | 默认对网络错误、非 `ApiClientError`、`<400`、`>=500`、`408`、`429` 重试；对 `401`、`403`、`404` 等其他 4xx 立即停止 |
| `refreshIntervalMs` | 关闭 | 可选的周期性校准轮询间隔 |
| `onError` / `onStateChange` / `onSubscriptionError` / `onSubscriptionStateChange` | — | 刷新与订阅状态回调 |

返回对象 `{ status, stale, failures, error, lastSuccessfulRefresh, retry }` 中，`status` 取值为 `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'`；调用 `retry()` 会同时重试底层订阅与刷新调度。页面切入后台标签页时，事件只置脏标志而不发 HTTP 请求，切回前台（`visibilitychange`）或恢复联网（`online`）时自动合并刷出一次。

## 使用 useRealtimeReadiness 消除首屏竞态

对时效性要求极高的页面（如权限管理、工单抢单池），可用 `useRealtimeReadiness(topics, onRecovery?)` 门控首屏 HTTP 快照，等全部主题就绪后再发起首次查询：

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
    void refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] });
  }, [queryClient]);

  // 等待订阅确认；超过 1 秒（FALLBACK_MS）或连接异常时立即放行 HTTP 读取，待后续订阅恢复再触发 refresh
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: ({ signal }) => api.repository<Order>('orders').findMany({ signal }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

`useRealtimeReadiness` 绝不会无限阻塞首屏：若 `1,000` ms（`FALLBACK_MS`）内未收到确认、连接处于 `'reconnecting' | 'closed'`，或任一主题报订阅错，它会立刻返回 `true` 让 HTTP 首屏先渲染，等后续订阅真正建立或恢复时再调用 `onRecovery()` 补偿漏掉的变更。传入空数组时直接返回 `true`。

## 低层订阅、连接状态与非 React 场景

### useRealtimeTopic 与 useRealtimeConnectionState

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**：直接接收服务端原始事件 `{ type: 'event', eventId?, topic, payload, publishedAt }`，适合根据载荷局部更新状态或触发动画；同样支持 `{ enabled?, onReady?, onError?, onStateChange? }` 且对内联回调稳定。
- **`useRealtimeConnectionState()`**：基于 `useSyncExternalStore` 返回当前全局连接态 `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'`。

### createRealtimeRefresh、watchReadiness 与 realtimeClientToken

在 React 组件树之外（例如客户端 `ServiceProvider`、站内收件箱服务或需要同时协调多个主题的模块）直接使用无框架原语：

- 从容器解析 `realtimeClientToken` 获得 `RealtimeClient`（暴露 `connected`、`active`、`state`、`ready`、`watch(topic, options)`、`subscribe(topic, listener)`、`onOpen`、`onReady`、`onStateChange`、`onError`、`reconnect()`、`close()`）。
- 使用 `createRealtimeRefresh(refresh, options?)` 复用合并、可见性感知与指数退避重试调度器。
- 使用 `watchReadiness(realtime, topics, options?)` 协调多个主题的就绪屏障与恢复回调。

多个观察者同时订阅同一主题时，客户端自动复用**单条服务端订阅**；后加入已就绪或已出错主题的观察者会通过 `queueMicrotask` 异步收到 `onReady` 或 `onStateChange('error')` / `onError`。

## 配置项、运行时陷阱与验证测试

1. **客户端配置项**：在 `client/config/` 或服务端 `client` 配置段中可覆盖 `api.realtimeURL`（自定义 WebSocket 端点）与 `api.realtimeHiddenDisconnectMs`（后台标签页静默断连时长，默认 `600,000` ms 即 10 分钟，设 `0` 关闭）。标签页前台运行时客户端每 `30` 秒发送 `ping`（`10` 秒 `pong` 超时）；切入后台后暂停 `ping`，超时后断开并置为 `'idle'`，返回前台或重新联网时自动重连。
2. **同步主题名校验**：`watch()` 与 `subscribe()` 会同步执行 `validateRealtimeTopic`（正则 `/^[a-z][a-z0-9:-]{0,127}$/`），传入大写字母或下划线会**同步抛出 `RealtimeProtocolError('INVALID_TOPIC')`**。
3. **瞬态与永久订阅错误区分**：仅 `SUBSCRIPTION_TIMEOUT`（默认 10 秒）、`AUTHORIZATION_TIMEOUT`、`AUTHORIZATION_BUSY`、`REALTIME_ERROR` 与 `SERVICE_CLOSED` 会自动指数退避重试（默认 5 次，1 秒至 30 秒抖动）；`FORBIDDEN`、`UNKNOWN_TOPIC`、`TOPIC_CLOSED` 与 `UNAUTHENTICATED` 属于永久错误，会停留在 `'error'` 直到显式调用 `subscription.retry()` 或会话重连。
4. **服务端 `resync` 恢复**：当服务端（例如企业版 Redis Broker 断线重连后）下发 `{ type: 'resync' }` 帧时，客户端自动销毁旧连接并重连，重新确认全部主题并触发 `onReady`，确保视图不会遗漏断线窗口内的失效通知。
5. **单元测试方法**：在 Vitest 中，可直接从测试应用容器解析 `realtimeClientToken` 对 `watch` 打桩，或直接用 `@nocobase/realtime/client` 的 `createRealtimeClient` 配合模拟 WebSocket 验证事件防抖合并、`onReady` 校准、401/403 清缓存与 `useRealtimeReadiness` 1 秒兜底逻辑。
