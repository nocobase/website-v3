---
title: 通知与多渠道投递
metaDescription: 在 NocoBase 3 应用中集成持久化通知运行时、SMTP/Resend/短信/飞书/钉钉通道、站内信收件箱与 Web Push 浏览器推送。
---

NocoBase 3 的多渠道通知由核心运行时和可插拔通道包共同构成：

| 包名 | 职责 |
| --- | --- |
| `@nocobase/app-plugin-notification` | 校验、持久化、通过宿主 Jobs 入队、有界重试并记录投递审计；提供可弹出的 `notificationSettings` 与 `notificationPreferences` 页面 |
| `@nocobase/app-plugin-notification-providers` | 纯服务端内置通道：`smtp`、`resend`、`sms`（阿里云、腾讯云）、`feishu-webhook` 与 `dingtalk-webhook` |
| `@nocobase/app-plugin-notification-in-app` | `in-app` 通道、用户隔离的站内收件箱、`/inbox` 工作区页面、顶栏未读角标与实时失效通知 |
| `@nocobase/app-plugin-notification-web-push` | `web-push` 通道、VAPID 与加密设备订阅、Service Worker 以及个人设置中的设备管理区块 |

关于管理员在 **系统设置 › 通信 › 通知** 中配置通道和用户偏好设置的操作，请参阅[通知管理](../../../manual/foundation/notifications.md)。如需连接个人或团队邮箱进行同步与往来邮件收发，请使用[邮件服务与邮箱同步](mail.md)。

## 通知核心运行时（`@nocobase/app-plugin-notification`）

在通道插件之前注册 `@nocobase/app-plugin-notification/server`，运行迁移与 Seed，并确保宿主 Jobs 执行器已启用（见[后台任务、队列与工作进程](../../framework/background-queues-and-workers.md)）。

### 区分 `notify()`、`send()` 与 `sendTransient()`

从 `@nocobase/app-plugin-notification/server` 解析 `notificationServiceToken`：

- **面向用户的业务通知（`notify()`）**：注册业务 **通知类型（notification kind）**（含通道策略、内容构造与样例），再调用 `notification.notify(kind, { to: userIds, ... })`，自动遵循用户通知偏好并处理应用路径前缀。
- **按命名通道直接发送（`send()`）**：适用于非应用用户的原始外部地址（如外部邮箱或运维群 Webhook）。`messages` 的每个键名对应一个已配置通道并携带完整消息体，使用稳定的业务事件 `idempotencyKey` 防止重复投递：

```ts
await notification.send({
  idempotencyKey: 'order:123:approved',
  source: { type: 'order', referenceId: '123' },
  messages: {
    inbox: {
      to: 'user-123',
      title: 'Order approved',
      body: 'The order is ready for processing.',
      target: { type: 'route', path: '/orders/123' },
    },
  },
});
```

- **一次性凭据消息（`sendTransient()`）**：严禁将验证码、密码或二次验证凭据写入会持久化的 `notify()` 或 `send()`。`sendTransient({ channel, message })` 仅执行单次投递，不落库、不入队也不重试（验证码场景优先使用 `@nocobase/app-plugin-verification`，见[身份认证与用户](authentication-and-users.md)）。

### 投递日志与自定义通道扩展

- **日志查询**：`GET /api/notifications/logs` 需要 `page:notification.logs/access`。每个接收人的投递结果独立记录，通道服务商受理并不代表最终送达或已读。
- **自定义传输通道**：解析 `notificationExtensionRegistryToken`，通过 `registerChannelType(...)` 注册实现 `ChannelInstance` 的类，即可复用统一的队列、租约与重试机制。
- **弹出定制**：运行 `pnpm nocobase plugin eject notification --list` 查看可弹出页面（`notificationSettings`、`notificationPreferences`）与日志路由（见[插件弹出与源码覆盖](plugin-eject.md)）。

## 内置通道提供方（`@nocobase/app-plugin-notification-providers`）

在核心通知插件之后注册 `@nocobase/app-plugin-notification-providers/server`，并使用 `@nocobase/app-plugin-notification-providers/config` 的 `defineMailChannelsConfig` 声明 `notification` 配置段：

| 通道 `type` | 消息结构 | 凭据与运行要点 |
| --- | --- | --- |
| `smtp` / `resend` | 邮箱地址或数组、主题、纯文本或 HTML | 将 `SMTP_PASSWORD` / `RESEND_API_KEY` 映射到约定的 `system-email` |
| `sms`（`service: aliyun` 或 `tencent`） | `signName`、服务商参数与按用途划分的 `templates` | 将 `SMS_ALIYUN_*` / `SMS_TENCENT_*` 映射到 `system-sms`；配合 `notify()` 需提供 `userPhoneDirectoryToken` |
| `feishu-webhook` / `dingtalk-webhook` | 文本与可选 HTTPS 链接（拒绝 `to`） | 仅允许官方 HTTPS Webhook 域名且不跟随重定向 |

```yaml
notification:
  channels:
    system-email:
      type: smtp
      host: smtp.example.com
      port: 587
      from: notifications@example.com
```

YAML 不会展开 `${...}` 占位符，密钥必须通过私有服务端配置或显式环境变量映射提供。可通过 `POST /api/notification/channels/<name>/test`（需通知管理权限）发送测试消息验证配置。

## 站内通知收件箱（`@nocobase/app-plugin-notification-in-app`）

在核心通知之后注册 `@nocobase/app-plugin-notification-in-app/server`，配置 `in-app` 通道（`inbox: { type: 'in-app' }`）并注册客户端插件：

- **内置工作区与顶栏角标**：客户端插件会自动注册双栏 `/inbox` 页面（`inbox`，包含待办、未读、全部标签）和顶栏 `inbox` 操作按钮。不要在应用中重复复制页面，优先通过 `inboxRenderersToken`、`inboxSourcesToken`、`routeComponentOverrides`、`headerActionOverrides` 或 `pnpm nocobase plugin eject notification-in-app` 定制（也可用 `inboxRoute: false` 关闭内置路由）。
- **用户隔离的 HTTP 接口**：`GET /api/notificationInApp/messages`（不透明游标 `pageToken`、可选 `unreadOnly=true`）、`GET .../unreadCount`、`POST .../markAllRead`、`POST .../:id/markRead`、`POST .../:id/markUnread` 与 `DELETE .../:id`。所有接口严格按当前登录用户隔离。
- **实时失效刷新**：从 `@nocobase/app-plugin-notification-in-app/realtime` 导入主题与事件类型。经校验的 `inbox.changed` 事件仅用于更新未读数并触发列表失效刷新；HTTP 始终是权威数据源，实时重连后会执行有界全量刷新。
- **跳转目标**：内部路由 `{ type: 'route', path: '/orders/123' }` 不包含部署前缀（由 Router 自动补齐）；外部链接使用 `{ type: 'url', url: 'https://...' }`。

## 浏览器推送（`@nocobase/app-plugin-notification-web-push`）

默认模板已预装并注册 `@nocobase/app-plugin-notification-web-push`，自动在 **个人设置 › 通知** 中挂载设备管理区块，并在登出时调用 `unsubscribeDevice`。在配置 `WEB_PUSH_PRIVATE_KEY` 之前不会发送推送。

### 配置与发送 Web Push

1. 在应用配置的 `push` 段组合 `@nocobase/app-plugin-notification-web-push/server` 的 `pushConfig`，并声明 `notification.channels.webPush: { type: 'web-push' }`。
2. 配置持久化 `WEB_PUSH_PRIVATE_KEY`（切勿在启动时重新生成）、`WEB_PUSH_CONTACT`（`mailto:` 或 `https://`）以及用于加密订阅的 `SECRETS_KEYS`。按需设置 `push.proxyUrl`（`WEB_PUSH_PROXY_URL`）与单人设备上限 `push.maxDevices`（默认 `20`）。
3. 生产环境使用 HTTPS，确保 `<publicBasePath>/push-worker.js` 可访问，并在需要移动端主屏安装（含 iOS/iPadOS）时提供 `pushManifest`。
4. 优先通过 `notify()` 自动补全挂载前缀；若直接调用 `send()`，需先通过 `webPushServiceToken.subscriptions.forUser(userId)` 解析设备、传入含挂载前缀的站内相对 `url`，且序列化后的 `title/body/url/dedupeKey` 不得超过 3,993 UTF-8 字节：

```ts
messages: {
  webPush: {
    to: [{ id: deviceId, userId }],
    title: 'Order needs attention',
    body: 'Open the order for details.',
    url: '/main/orders/123',
    dedupeKey: 'order:123:pending',
  },
}
```

服务端可通过命名的 `beforeSend` 与 `afterSubscribe` 钩子处理业务拦截或订阅后初始化；登出时调用 `unsubscribeDevice(...)` 且不要让取消订阅失败阻塞登出。`/api/webPush/subscriptions` 与 `/test` 仅返回当前用户的设备摘要而不暴露推送端点与加密密钥；网关返回 `404`/`410` 时会自动移除失效订阅。

## 使用场景与 Coding Agent 提示词

### 示例：订单审批后的多渠道提醒

```text
请集成 @nocobase/app-plugin-notification 及 notification-providers、
notification-in-app、notification-web-push，在订单审批通过后发送多渠道通知。
注册 order-approved 通知类型（或配置 inbox、system-email、webPush 命名通道），
使用稳定的业务事件 idempotencyKey。
通过 defineMailChannelsConfig 在私有环境变量中映射通道凭据，保留现有 VAPID 与
SECRETS_KEYS 配置。站内路由使用不带挂载前缀的相对路径，直接发送 Web Push 时使用带
挂载前缀的站内 URL。
请验证重复事件幂等、单通道失败在日志中可追踪、双用户站内收件箱隔离、未读数同步
以及退出登录时的设备清理。
```

**完成标志**：审批通过后各通道与接收人投递可追踪，重复事件不重复发送，站内信严格按用户隔离，已暂停或失效的推送设备不再收到提醒。

## 开发约束与验证

- **业务成功与通知投递解耦**：跨重试保持同一 `idempotencyKey`，不得把入队成功等同于对方已收到或已读。
- **严禁在 `notify()`/`send()` 中携带一次性敏感凭据**：验证码应走 `verification` 或 `sendTransient()`，且日志与报告中不得出现消息正文、密钥或 Webhook URL。
- **遵守各通道边界**：Webhook 拒绝 `to`；短信需通过 `userPhoneDirectoryToken` 提供已验证手机号；站内目标不含部署前缀而直发 Web Push `url` 包含部署前缀；`dedupeKey` 仅替换浏览器同标签展示，不代替业务幂等键。

相关文档：[邮件服务与邮箱同步](mail.md)、[身份认证与用户](authentication-and-users.md)、[后台任务、队列与工作进程](../../framework/background-queues-and-workers.md)、[管理插件](plugin-management.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
