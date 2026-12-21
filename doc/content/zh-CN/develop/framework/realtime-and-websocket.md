---
title: 实时通信与 WebSocket
metaDescription: 了解 @nocobase/realtime 的主题声明、授权订阅与客户端刷新机制，以及 @nocobase/app-websocket 的 WebSocket 协议与适配层。
---

`@nocobase/realtime` 通过前后端共享服务将业务变更推送到订阅页面；`@nocobase/app-websocket` 定义宿主和应用共用的 WebSocket 接口，以及 Node HTTP Server 的升级适配。普通页面实时刷新优先使用实时主题，需要自定义宿主或其他协议时再接触 WebSocket 适配层。

## 实时消息与主题订阅

应用通常复用 `@nocobase/app-server/realtime` 的 `realtimeServiceToken`，组件复用客户端运行时中的连接。

### 在应用与插件中接入

在服务端 Provider 的 `boot()` 中传入 `app.container`，声明由当前模块负责的主题：

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import type { ServiceResolver } from '@nocobase/service-provider';

export function registerOrderInbox(container: ServiceResolver) {
  const realtime = container.resolve(realtimeServiceToken);
  return realtime.defineTopic<{ changed: true }, 'user'>(
    'orders:inbox',
    { audience: 'user' },
  );
}
```

保存返回的主题句柄，在业务变更提交后调用 `inbox.publishFor(userId, { changed: true })`。`userId` 来自服务端已经确认的通知目标，不能直接信任请求中的任意用户 ID。Provider 关闭时调用 `inbox.close()` 释放自己声明的主题；宿主负责共享服务与传输连接的启动和关闭。

应用与插件使用相同方式，主题名需避免冲突。前端从页面或组件订阅，无需再次创建服务端主题。

### 声明主题与授权

下面独立示例展示主题的声明、发送和释放；应用中将声明放在 Provider 的 `boot()`，通过宿主服务管理连接：

```ts
import { createRealtimeService } from '@nocobase/realtime/server';

const realtime = createRealtimeService({ namespace: 'orders-demo' });
const inbox = realtime.defineTopic<{ changed: true }, 'user'>(
  'orders:inbox',
  { audience: 'user' },
);
await realtime.setup();
try {
  await inbox.publishFor('user-1', { changed: true });
} finally {
  inbox.close();
  await realtime.close();
}
```

`audience: 'user'` 只投递给指定用户，订阅身份由连接上的认证结果决定，客户端不能自行选择用户。`public` 主题允许共享订阅，可用 `authenticated: true` 要求登录；登录并不代表有权查看所有业务记录。

资源级订阅用 `defineTopicFamily()` 和 `authorize()`，沿用 HTTP 接口的访问策略。授权在订阅和投递时检查，权限撤销后不能继续靠旧订阅读取数据。主题必须先声明，未知主题会被拒绝。

### 客户端页面刷新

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

`refresh` 应通过有权限检查的 API 读取当前数据并返回 Promise。Hook 在订阅成功后和变更到来时安排刷新，合并密集事件，并在组件卸载时清理。隐藏或未选中的页面可设置 `enabled: false`，也可使用空主题；不要为每个组件创建连接。

需要处理原始消息或订阅状态时使用 `useRealtimeTopic()`。底层 `watch()` 只有收到订阅确认后才进入 `subscribed`，每次重连确认都会触发 `onReady`。WebSocket 已连接不代表某个主题已经订阅成功。

### 投递边界

事件是临时失效通知，断线后不会补发。消息只包含刷新所需的最少信息；权威状态保留在数据库和 API 中。发布回执不代表浏览器收到消息，事务提交后的发布失败也不能撤销已经提交的业务数据。

默认 `inMemory` broker 仅在当前服务实例内传播，多进程用共享命名空间的 Redis Pub/Sub。仅使用相同 namespace 不会连通多个内存 broker。不要依据本进程订阅人数决定是否发布，其他实例可能有订阅者。

消息必须是有限、无循环的 JSON 数据；连接、函数和 `Date` 等不能直接传入。登录、退出或身份切换后应重连并清理旧账号的缓存。

## WebSocket 协议与适配

### 两层职责

| 层次 | 负责内容 |
| --- | --- |
| WebSocket 适配 | HTTP upgrade、连接打开和关闭、消息大小、原生 ping/pong |
| Realtime 协议 | 主题订阅、确认、身份和资源授权、事件投递、重连后的订阅恢复 |

Node 适配器使用 `ws` 的 `noServer` 模式，让已有 HTTP 服务先决定是否接受升级。`AppWebSocketHandler` 接收 `Request`，返回事件处理器、拒绝的 `Response`，或表示不处理的空值。

### 连接接口

`AppWebSocket` 暴露 `url`、`protocol`、`readyState`、可选的 `bufferedAmount`，以及 `send()`、`close()`。事件处理器提供 `onOpen`、`onMessage`、`onClose`、`onError`；消息为字符串或 `ArrayBuffer`。

宿主可通过 `isWebSocketUpgrade()` 识别升级请求，用 `createWebSocketUpgradeRequest()` 转换请求，最后调用 `acceptWebSocketUpgrade()` 或 `rejectWebSocketUpgrade()`。普通应用与插件无需自己再启动一台 WebSocket Server。

### 路径、代理、身份与资源释放

Realtime 的应用内部路径为 `/ws`，对外路径可能还包含应用挂载前缀。浏览器应使用宿主解析的地址，不要把部署环境中的前缀写死。普通 HTTP 请求访问这个路径会得到需要 WebSocket upgrade 的响应。

反向代理需要转发升级请求，保留正确的对外 Host 和协议，并允许足够的空闲时间。应用适配器拒绝不同来源的浏览器连接；代理错误地改写 origin 或协议会导致握手被拒绝。

应用适配器从握手解析身份，并在后续活动和闲置检查中重新确认会话；不能把 URL 中的用户 ID 直接当作身份。自定义适配器必须补齐自己的来源检查、认证、消息限制和心跳处理。

连接关闭或错误时释放订阅和监听器，应用关闭时终止连接。限制发送缓冲，避免慢客户端无限积压。传输连接成功只证明通道建立；主题权限和业务消息校验仍由协议层完成。

## 接口与实现

- [Realtime contracts and hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/realtime/README.md)
- [Host WebSocket integration 与 realtime transport](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/realtime/websocket.ts)
- [Host realtime service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/realtime/types.ts)
- [WebSocket interfaces and Node adapter](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-websocket/src/index.ts)
