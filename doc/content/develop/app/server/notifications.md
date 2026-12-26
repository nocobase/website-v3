---
title: Notifications
metaDescription: "Build reliable multi-channel notifications in NocoBase 3 using shared mailers, @nocobase/app-plugin-notification, built-in channels (email, SMS, WeCom/Feishu/DingTalk webhooks, in-app inbox, Web Push), and Pro Feishu direct messaging."
---

Messaging in NocoBase 3 is split into three focused layers: shared transactional mailers (`@nocobase/app-server/mailers`), the durable multi-channel notification platform (`@nocobase/app-plugin-notification*` plus Pro `@nocobase/app-plugin-feishu`), and personal/team mailbox synchronization (`@nocobase/app-plugin-mail`).

## Architecture and mail boundaries

| Capability / package | Edition and policy | Responsibility and use case |
| --- | --- | --- |
| `@nocobase/app-server/mailers` | Community core | Shared transactional mail config (`mailSenderFactoryToken`), used by `type: 'email'` notification channels as well as password resets, email verification, and invitations |
| `@nocobase/app-plugin-notification` | Community (`preinstall-and-enable`) | Validation, persistence, async enqueueing via [Background jobs](jobs.md), bounded retries, delivery logs, user preferences, ejectable UI pages, and 18 ejectable API routes |
| `@nocobase/app-plugin-notification-providers` | Community (`preinstall-and-enable`) | Server channels: `email` (recommended), `sms`, `wecom-webhook`, `feishu-webhook`, `dingtalk-webhook`, plus legacy inline `smtp` / `resend` |
| `@nocobase/app-plugin-notification-in-app` | Community (`preinstall-and-enable`) | `in-app` channel, user-isolated `/inbox` workspace, unread header badge, and realtime invalidations |
| `@nocobase/app-plugin-notification-web-push` | Community (`preinstall-and-enable`) | `web-push` channel, VAPID and encrypted device subscriptions, and Service Worker push |
| `@nocobase/app-plugin-feishu` | **Pro** (`edition: "pro"`, `pluginPolicy: "preinstall-only"`) | Registers both the Feishu/Lark authenticator and the `type: 'feishu'` direct-message notification channel |
| `@nocobase/app-plugin-mail` | Community (`preinstall-only`) | Personal and team mailbox sync and sending (Gmail, Microsoft Graph, IMAP/SMTP via `mailServiceToken`), separate from notifications; see [Mail](../../../manual/foundation/mail.md) |

For the administrator guide to **System settings › Communication › Notifications**, see [Notifications](../../../manual/foundation/notifications.md).

## Shared mailers and notification core

Register `@nocobase/app-plugin-notification/server` **before** any channel plugin in `server/plugins.ts`, run migrations and seeds, and ensure host [Background jobs](jobs.md) executors are active.

### Configuring shared mailers and type: email channels

The default template configures shared mailers in `server/config/mailers.ts` using `@nocobase/app-server/mailers/config` (`apply: 'live'`, `liveMode: 'read-on-use'`):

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

Configure mailers via `MAILERS_DEFAULT` and `MAILERS_SYSTEM_{PROVIDER,HOST,PORT,SECURE,USER,PASSWORD,API_KEY,FROM,REPLY_TO,ENABLED}` or `config/config.yaml`, then reference them from `type: 'email'` channels:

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
      mailer: system # defaults to mailers.default when omitted
```

> Legacy inline `type: 'smtp'` and `type: 'resend'` channels remain supported for compatibility, but both are marked `legacy = true` and emit a deprecation warning at startup. Always prefer shared `mailers` with `type: 'email'`.

### Registering notification kinds with notificationTemplateRegistryToken

For user-facing business alerts, resolve `notificationTemplateRegistryToken` during startup to register a **notification kind**:

```ts
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

const templates = container.resolve(notificationTemplateRegistryToken);

templates.register({
  kind: 'orders.approved',
  title: { ns: 'orders', key: 'notifications.approved.title' },
  description: { ns: 'orders', key: 'notifications.approved.description' },
  channelSelection: 'recipient', // 'recipient' follows user prefs; 'sender' requires channelTypes in notify()
  defaultChannels: ['in-app', 'email'],
  render: ({ payload, t }) => ({
    title: t('notifications.approved.subject', { orderNo: payload.orderNo }),
    body: t('notifications.approved.body', { orderNo: payload.orderNo }),
    url: `/orders/${payload.orderId}`, // in-app routes omit deployment mount prefixes
  }),
});
```

- Kinds with `channelSelection: 'sender'` require passing `channelTypes` explicitly in `notify()`.
- `in-app` is always non-unsubscribeable (`ALWAYS_REQUIRED_CHANNEL_TYPES`).

### Choosing between notify, send, and sendTransient

Resolve `notificationServiceToken` from `@nocobase/app-plugin-notification/server` and pick the method matching your delivery guarantees:

| Method | Persistence and retry | When to use |
| --- | --- | --- |
| `notify()` | Durable, routed by kind and recipient preferences, async via Jobs, supports idempotency keys | Standard user-facing business notifications (order approved, shipment dispatched) |
| `send()` | Durable, targets explicit named channel and recipients, writes delivery logs | Direct messages to ops webhooks or explicit external destinations |
| `sendTransient()` | Does not persist message bodies; sends immediately without exposing secrets in logs/audits | One-time verification codes or temporary sign-in links (never pass one-time credentials through `notify()` or `send()`) |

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

### Delivery logs, idempotency, and channel test permissions

- **Inspection and retries**: `NotificationService` provides `getByIdempotencyKey`, `getNotification`, `retryDelivery`, and `onStatusChanged`. Reuse the same `idempotencyKey` across retries, and never treat successful enqueueing as confirmed delivery or read receipt.
- **Permissions and ejectable units**: the plugin registers resource `notification` (`surface: 'settings'`) with three actions—`read`, `manage` (`risk: 'sensitive'`), and `configure` (`risk: 'sensitive'`). All 18 server routes and 2 client pages (`notificationSettings`, `notificationPreferences`) can be ejected via `pnpm nocobase plugin eject notification`.

| Operational endpoint | Required permission | Description |
| --- | --- | --- |
| `GET /api/notifications/logs` | `resource:notification` `read` | Paginated query of notifications and delivery logs |
| `POST /api/notifications/channels/:name/test` | `resource:notification` `manage` | Sends a test message through a named channel (plural `notifications`) |

## Built-in channels and Pro extensions

### SMS, WeCom, Feishu, and DingTalk webhook channels

`@nocobase/app-plugin-notification-providers` ships four non-email channel types:

- **SMS (`type: 'sms'`)**: supports `service: 'aliyun'` and `'tencent'` (extensible via `smsProviderRegistryToken`), reading `SMS_ALIYUN_*`, `SMS_TENCENT_*`, and `SMS_SIGN_NAME`. Calling `notify()` or testing an SMS channel requires `userPhoneDirectoryToken` for verified user phone numbers and a configured template named **`'notification'`**.
- **Group webhooks**: includes **`wecom-webhook`** (WeCom), **`feishu-webhook`** (Feishu/Lark), and **`dingtalk-webhook`** (DingTalk). Webhook channels target a fixed group URL and **reject any `to` recipient field**.

### In-app inbox and realtime badge

`@nocobase/app-plugin-notification-in-app` implements the `in-app` channel, user-isolated `/inbox` page, and top-bar unread badge:

- All 6 ejectable routes live under `/api/notificationInApp/messages` (param `:messageId`, query params `pageToken`, `pageSize`, `unreadOnly`, `category`).
- `@nocobase/app-plugin-notification-in-app/realtime` exports `IN_APP_NOTIFICATION_REALTIME_TOPIC = 'notifications:in-app'` (`kind: 'inbox.changed'`) for live badge and inbox invalidation.
- Client extensions can register custom card renderers and extra sources via `inboxRenderersToken` and `inboxSourcesToken`.

### Web Push notifications and device management

`@nocobase/app-plugin-notification-web-push` provides the `web-push` channel and encrypted device subscriptions (preconfigured in `server/config/notification.ts` as `channels.webPush: { type: 'web-push', provider: 'web-push' }`, idle until VAPID keys are configured):

- **Environment variables and live config**: `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_CONTACT`, `WEB_PUSH_PROXY_URL`, and `WEB_PUSH_MAX_DEVICES`; `push.privateKey` and `push.contact` are `writable` and `apply: 'live'`.
- **Querying subscriptions via the resolved service**: always resolve `webPushServiceToken` from the container before calling subscription store methods:

```ts
import { webPushServiceToken } from '@nocobase/app-plugin-notification-web-push/server';

const webPush = container.resolve(webPushServiceToken);
const devices = await webPush.subscriptions.forUser(userId);
// Batch lookup: await webPush.subscriptions.forUsers(userIds);
```

- **6 ejectable routes and security**: `GET /api/webPush/key`, `GET / POST /api/webPush/subscriptions`, `PATCH / DELETE /api/webPush/subscriptions/:id`, and `POST /api/webPush/subscriptions/:id/test`. All require a **browser cookie session** (API keys are rejected), and test sends enforce a 30-second per-user cooldown.
- **Payload limits, allowlists, and URLs**: payloads are capped at `MAX_WEB_PUSH_PAYLOAD_BYTES = 3993` bytes; subscription endpoints are validated against vendor allowlists (`fcm.googleapis.com`, `updates.push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`). Supports `badge` / `badgeVersion` / `badgeScope`, plus `beforeSend` (fails closed if unregistered) and `afterSubscribe` hooks. Direct Web Push `url` values must include the deployment mount prefix, and `dedupeKey` only replaces same-tag browser notifications—never business idempotency.

### Pro Feishu direct-message channel (@nocobase/app-plugin-feishu)

To deliver direct Feishu/Lark notifications to individual employees (rather than group webhooks), enable the Pro plugin **`@nocobase/app-plugin-feishu`** (`edition: "pro"`, `pluginPolicy: "preinstall-only"`).

It registers both the Feishu authenticator and the **`type: 'feishu'`** notification channel:

- References an existing `authenticator` entry in `auth.authenticators` so credentials are configured once.
- Resolves recipients in priority order (**linked Feishu account -> verified phone -> verified email**) and deduplicates deliveries for 1 hour via `uuid: deliveryId`.

## Live configuration, rate limits, and testing

The default template uses `defineMailChannelsConfig` from `@nocobase/app-plugin-notification-providers/config`, applying runtime settings live (`apply: 'live'`, `read-on-use`):

- `notification.channels.**` (`channels.inbox` is protected and cannot be deleted)
- `notification.retry.{maxAttempts, intervalMs}`
- `notification.rateLimits.{channelTest, deliveryRetry, kindPreview, preferencesUpdate}`
- `notification.jobs` (executor selector for notification background jobs)

Cover three essential cases in tests:

1. Duplicate `notify()` calls with the same `idempotencyKey` create one notification and never double-send.
2. Unauthorized callers receive `403` on `GET /api/notifications/logs` and `POST /api/notifications/channels/:name/test`.
3. In-app inboxes remain strictly isolated across users, unread counts stay synchronized, and signing out revokes Web Push subscriptions cleanly.
