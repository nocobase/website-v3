---
title: 通知
metaDescription: "在 NocoBase 3 服务端通过共享 mailers、@nocobase/app-plugin-notification 及内置通道（邮件、短信、企业微信/飞书/钉钉 Webhook、站内信、Web Push）和专业版飞书私信通道实现可靠的多渠道通知。"
---

NocoBase 3 的消息发送体系按职责清晰拆分为三部分：底层共享事务性发信器（`@nocobase/app-server/mailers`）、持久化多渠道通知平台（`@nocobase/app-plugin-notification*` 与专业版 `@nocobase/app-plugin-feishu`），以及面向个人或团队收发往来邮件的邮箱同步插件（`@nocobase/app-plugin-mail`）。

## 架构分工与邮件体系边界

| 能力域 / 包名 | 版本与策略 | 职责与适用场景 |
| --- | --- | --- |
| `@nocobase/app-server/mailers` | 社区版核心服务 | 共享事务性发信配置（`mailSenderFactoryToken`），同时供 `type: 'email'` 通知通道与认证找回密码、邮箱验证、用户邀请使用 |
| `@nocobase/app-plugin-notification` | 社区版（`preinstall-and-enable`） | 通知校验、持久化、经 [后台任务](jobs.md) 异步入队、有界重试、投递日志与偏好设置；提供可弹出管理页与 18 个可弹出路由 |
| `@nocobase/app-plugin-notification-providers` | 社区版（`preinstall-and-enable`） | 服务端内置通道：`email`（推荐）、`sms`、`wecom-webhook`、`feishu-webhook`、`dingtalk-webhook`，以及标为废弃的旧内联 `smtp` / `resend` |
| `@nocobase/app-plugin-notification-in-app` | 社区版（`preinstall-and-enable`） | `in-app` 通道、用户隔离的 `/inbox` 站内收件箱、未读角标与实时失效主题 |
| `@nocobase/app-plugin-notification-web-push` | 社区版（`preinstall-and-enable`） | `web-push` 通道、VAPID 与加密设备订阅管理、Service Worker 推送 |
| `@nocobase/app-plugin-feishu` | **专业版**（`edition: "pro"`，`pluginPolicy: "preinstall-only"`） | 注册飞书认证器与 `type: 'feishu'` 飞书私信通知通道 |
| `@nocobase/app-plugin-mail` | 社区版（`preinstall-only`） | 个人或团队邮箱同步与收发（Gmail、Microsoft Graph、IMAP/SMTP，`mailServiceToken`），与通知插件相互独立，管理员与使用说明见 [邮箱](../../../manual/foundation/mail.md) |

管理员在 **系统设置 › 通信 › 通知** 中配置通道与偏好的操作指南，见 [通知管理](../../../manual/foundation/notifications.md)。

## 共享发信器与通知核心运行时

在 `server/plugins.ts` 中须将 `@nocobase/app-plugin-notification/server` 注册在所有通道插件之前，执行迁移与 Seed，并确保宿主 [后台任务](jobs.md) 执行器可用。

### 配置共享 mailers 与 type: email 通道

默认模板的 `server/config/mailers.ts` 通过 `@nocobase/app-server/mailers/config` 暴露共享发信配置（支持 `apply: 'live'`、`liveMode: 'read-on-use'`，无需重启）：

```ts
// server/config/mailers.ts
import {
  defineMailersConfig,
  mailerEnvironment,
} from '@nocobase/app-server/mailers/config';

export default defineMailersConfig({
  defaults: {},
  env: { ...mailerEnvironment('system', 'MAILERS_SYSTEM') },
});
```

通过 `MAILERS_DEFAULT` 与 `MAILERS_SYSTEM_{PROVIDER,HOST,PORT,SECURE,USER,PASSWORD,API_KEY,FROM,REPLY_TO,ENABLED}` 环境变量或在 `config/config.yaml` 中配置好发信服务后，在通知通道中声明 `type: 'email'` 引用它：

```yaml
mailers:
  default: system
  services:
    system:
      provider: smtp
      host: smtp.example.com
      port: 465
      secure: true
      user: no-reply@example.com
      password: ${MAILERS_SYSTEM_PASSWORD}
      from: "NocoBase <no-reply@example.com>"

notification:
  channels:
    systemEmail:
      type: email
      mailer: system # 省略时使用 mailers.default
```

> 仍兼容旧版内联 `type: 'smtp'` 与 `type: 'resend'` 通道，但两者已在源码中标记为 `legacy = true`，启动时会输出弃用告警。新项目应统一使用共享 `mailers` 配合 `type: 'email'`。

### 使用 notificationTemplateRegistryToken 注册通知类型

面向业务用户的通知应先在启动阶段解析 `notificationTemplateRegistryToken` 注册**通知类型（notification kind）**，再由业务代码按事件触发：

```ts
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

const templates = container.resolve(notificationTemplateRegistryToken);

templates.register({
  kind: 'orders.approved',
  title: { ns: 'orders', key: 'notifications.approved.title' },
  description: { ns: 'orders', key: 'notifications.approved.description' },
  channelSelection: 'recipient', // 'recipient' 由用户偏好决定；'sender' 需在 notify() 显式传入 channelTypes
  defaultChannels: ['in-app', 'email'],
  render: ({ payload, t }) => ({
    title: t('notifications.approved.subject', { orderNo: payload.orderNo }),
    body: t('notifications.approved.body', { orderNo: payload.orderNo }),
    url: `/orders/${payload.orderId}`, // 站内目标使用不带部署前缀的相对路径
  }),
});
```

- 当 `channelSelection: 'sender'` 时，调用 `notify()` 必须显式传入 `channelTypes`。
- `in-app` 属于系统常驻必达通道（`ALWAYS_REQUIRED_CHANNEL_TYPES`），用户无法在偏好设置中彻底退订。

### 区分 notify、send 与 sendTransient

从 `@nocobase/app-plugin-notification/server` 解析 `notificationServiceToken`，按投递语义选择对应方法：

| 方法 | 持久化与重试 | 适用场景 |
| --- | --- | --- |
| `notify()` | 持久化、按通知类型与用户偏好路由、通过 Jobs 异步投递并支持幂等键 | 常规面向用户的业务提醒（如订单审核通过、发货提醒） |
| `send()` | 持久化、直接指定目标命名通道与接收人、记录投递审计 | 面向运维群 Webhook 或特定外部地址的定向通知 |
| `sendTransient()` | 不落库正文、直接发送、避免敏感内容进入日志与审计表 | 一次性验证码、临时登录链接等敏感凭据（严禁使用 `notify()` / `send()` 传递一次性敏感凭据） |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = container.resolve(notificationServiceToken);

await notifications.notify({
  kind: 'orders.approved',
  recipientIds: [order.ownerId],
  idempotencyKey: `order-approved:${order.id}:${order.version}`,
  payload: { orderId: order.id, orderNo: order.orderNo },
});
```

### 投递日志、重放幂等与通道测试权限

- **查询与重放**：`NotificationService` 提供 `getByIdempotencyKey`、`getNotification`、`retryDelivery` 与 `onStatusChanged` 钩子。业务代码跨重试应保持同一 `idempotencyKey`，且不要把「入队成功」等同于「对方已送达或已读」。
- **权限与可弹出单元**：核心插件注册资源 `notification`（`surface: 'settings'`），包含三个动作——`read`、`manage`（`risk: 'sensitive'`）与 `configure`（`risk: 'sensitive'`）。全部 18 个服务端路由与 2 个前端页面（`notificationSettings`、`notificationPreferences`）均可通过 `pnpm nocobase plugin eject notification` 弹出定制。

| 常见运维接口 | 所需权限 | 说明 |
| --- | --- | --- |
| `GET /api/notifications/logs` | `resource:notification` `read` | 分页查询通知与投递日志 |
| `POST /api/notifications/channels/:name/test` | `resource:notification` `manage` | 触发指定命名通道的测试发送（注意路径为复数 `notifications`） |

## 内置通道与专业版扩展

### 短信、企业微信、飞书与钉钉 Webhook 通道

`@nocobase/app-plugin-notification-providers` 内置四类非邮件通道：

- **短信（`type: 'sms'`）**：支持 `service: 'aliyun'` 与 `'tencent'`（并可通过 `smsProviderRegistryToken` 扩展自定义短信商），环境变量支持 `SMS_ALIYUN_*`、`SMS_TENCENT_*` 与 `SMS_SIGN_NAME`。使用 `notify()` 或通道测试发送短信时，宿主需提供 `userPhoneDirectoryToken` 解析用户已验证手机号，并在通道配置中声明名为 **`'notification'`** 的短信模板。
- **Webhook 群机器人**：内置 **`wecom-webhook`**（企业微信）、**`feishu-webhook`**（飞书）与 **`dingtalk-webhook`**（钉钉）。所有 Webhook 通道面向固定群组，调用时**禁止传入 `to` 接收人字段**（传入会被拒绝）。

### 站内通知收件箱与实时角标

`@nocobase/app-plugin-notification-in-app` 提供 `in-app` 通道、用户隔离的 `/inbox` 页面与顶栏未读角标：

- 6 个可弹出服务端路由全部位于 `/api/notificationInApp/messages` 下（路径参数为 `:messageId`，支持查询参数 `pageToken`、`pageSize`、`unreadOnly`、`category`）。
- 子入口 `@nocobase/app-plugin-notification-in-app/realtime` 导出实时失效主题 `IN_APP_NOTIFICATION_REALTIME_TOPIC = 'notifications:in-app'`（事件 `kind: 'inbox.changed'`），用于实时刷新未读角标与列表。
- 前端支持通过 `inboxRenderersToken` 与 `inboxSourcesToken` 扩展自定义卡片渲染与多来源汇总。

### Web Push 浏览器推送与设备管理

`@nocobase/app-plugin-notification-web-push` 提供 `web-push` 通道与浏览器设备订阅管理（默认模板的 `server/config/notification.ts` 已预置 `channels.webPush: { type: 'web-push', provider: 'web-push' }`，在未配置 VAPID 密钥前不会外发）：

- **环境变量与在线配置**：支持 `WEB_PUSH_PRIVATE_KEY`、`WEB_PUSH_CONTACT`、`WEB_PUSH_PROXY_URL` 与 `WEB_PUSH_MAX_DEVICES`；其中 `push.privateKey` 与 `push.contact` 可在运行时设置中在线修改并实时生效（`writable` + `apply: 'live'`）。
- **解析服务查询订阅**：始终先从容器解析 `webPushServiceToken`，再调用设备订阅仓方法：

```ts
import { webPushServiceToken } from '@nocobase/app-plugin-notification-web-push/server';

const webPush = container.resolve(webPushServiceToken);
const devices = await webPush.subscriptions.forUser(userId);
// 批量查询多用户设备：await webPush.subscriptions.forUsers(userIds);
```

- **6 个可弹出路由与安全边界**：`GET /api/webPush/key`、`GET / POST /api/webPush/subscriptions`、`PATCH / DELETE /api/webPush/subscriptions/:id` 与 `POST /api/webPush/subscriptions/:id/test`。全部接口**仅限浏览器 Cookie 会话**（拒绝 API 密钥），测试推送有每用户 30 秒冷却期。
- **载荷、白名单与跳转路径**：单条载荷上限 `MAX_WEB_PUSH_PAYLOAD_BYTES = 3993` 字节；订阅端点受厂商域名白名单校验（`fcm.googleapis.com`、`updates.push.services.mozilla.com`、`*.push.apple.com`、`*.notify.windows.com`）。支持 `badge` / `badgeVersion` / `badgeScope` 以及 `beforeSend`（钩子未注册时默认 fail-closed 拒绝）与 `afterSubscribe` 钩子。注意：直发 Web Push 的 `url` 需包含部署挂载前缀，且 `dedupeKey` 仅用于浏览器同标签替换展示，不能代替业务 `idempotencyKey`。

### 专业版飞书私信通道（@nocobase/app-plugin-feishu）

需要按用户发送飞书工作通知私信（而非群 Webhook）时，启用专业版插件 **`@nocobase/app-plugin-feishu`**（`edition: "pro"`，`pluginPolicy: "preinstall-only"`）。

该插件同时注册飞书认证器与 **`type: 'feishu'`** 通知通道：

- 通道配置通过 `authenticator` 引用 `auth.authenticators` 中已配置的飞书应用凭据，避免重复填写 App Secret。
- 投递时按 **已绑定飞书账号 -> 已验证手机号 -> 已验证邮箱** 的优先级自动解析飞书接收人，并利用投递 ID（`uuid: deliveryId`）提供 1 小时去重保护。

## 热更新配置、限流重试与验证测试

默认模板通过 `@nocobase/app-plugin-notification-providers/config` 的 `defineMailChannelsConfig` 配置通知段，核心运行时参数支持在线热更新（`apply: 'live'`，`read-on-use`）：

- `notification.channels.**`（其中 `channels.inbox` 受保护不可删除）
- `notification.retry.{maxAttempts, intervalMs}`
- `notification.rateLimits.{channelTest, deliveryRetry, kindPreview, preferencesUpdate}`
- `notification.jobs`（指定通知后台任务执行器配置）

验证多渠道通知时，建议覆盖以下核心用例：

1. 相同 `idempotencyKey` 重复触发 `notify()` 只产生一条通知记录且不重复外发。
2. 校验无权账号访问 `GET /api/notifications/logs` 与 `POST /api/notifications/channels/:name/test` 返回 `403`。
3. 验证双用户站内收件箱数据隔离、`in-app` 实时未读角标更新，以及禁用或注销会话时 Web Push 订阅设备失效处理。
