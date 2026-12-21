---
title: Notifications and delivery channels
metaDescription: Integrate durable notifications, SMTP, Resend, SMS, Feishu, DingTalk, the in-app inbox, and Web Push delivery channels in NocoBase 3 applications.
---

NocoBase 3 implements multi-channel notifications through a core runtime plus pluggable channel packages:

| Package | Role |
| --- | --- |
| `@nocobase/app-plugin-notification` | Validates, persists, queues (via host Jobs), retries, and audits deliveries; ships ejectable `notificationSettings` and `notificationPreferences` pages |
| `@nocobase/app-plugin-notification-providers` | Server-only built-in channel types: `smtp`, `resend`, `sms` (Alibaba Cloud, Tencent Cloud), `feishu-webhook`, and `dingtalk-webhook` |
| `@nocobase/app-plugin-notification-in-app` | `in-app` channel, user-isolated inbox storage, `/inbox` workspace route, header unread button, and realtime invalidation |
| `@nocobase/app-plugin-notification-web-push` | `web-push` channel, VAPID/encrypted device subscriptions, Service Worker, and Personal settings device controls |

For administrator UI configuration in **System settings › Communications › Notifications** and member preference controls, see [Notifications](../../../manual/foundation/notifications.md). Use [Mail and mailbox sync](mail.md) instead when users need to connect personal or team mailboxes.

## Core notification runtime (`@nocobase/app-plugin-notification`)

Register `@nocobase/app-plugin-notification/server` before channel plugins, apply migrations and seeds, and ensure the host Jobs executor is running (see [Background queues and workers](../../framework/background-queues-and-workers.md)).

### Choose `notify()`, `send()`, or `sendTransient()`

Resolve `notificationServiceToken` from `@nocobase/app-plugin-notification/server`:

- **User-targeted business notices (`notify()`)**: Register a **notification kind** with channel policies, content builder, and synthetic sample, then call `notification.notify(kind, { to: userIds, ... })`. This respects user notification preferences and formats routes automatically.
- **Direct channel sends (`send()`)**: Use when targeting raw external addresses (such as non-user email recipients or ops webhooks). Each key in `messages` names a configured channel with its complete payload, and `idempotencyKey` stabilizes business retries:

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

- **One-time credentials (`sendTransient()`)**: Never place OTP codes, passwords, or step-up tokens in `notify()` or `send()`, which persist snapshots and queue state. `sendTransient({ channel, message })` attempts delivery once without database snapshots, Jobs, or retries (for verification codes, prefer `@nocobase/app-plugin-verification`; see [Authentication and users](authentication-and-users.md)).

### Inspect delivery logs and register custom channels

- **Logs**: `GET /api/notifications/logs` requires `page:notification.logs/access`. Recipients have independent delivery outcomes; provider acceptance does not guarantee end-user receipt.
- **Custom transports**: Resolve `notificationExtensionRegistryToken` and register a `ChannelInstance` class via `registerChannelType(...)` to inherit queue, lease, and retry semantics.
- **Ejectable units**: Run `pnpm nocobase plugin eject notification --list` to inspect ejectable pages (`notificationSettings`, `notificationPreferences`) and API routes (see [Plugin eject and overrides](plugin-eject.md)).

## Built-in channel providers (`@nocobase/app-plugin-notification-providers`)

Register `@nocobase/app-plugin-notification-providers/server` after the core notification plugin, and declare the `notification` config section with `defineMailChannelsConfig` from `@nocobase/app-plugin-notification-providers/config`:

| Channel `type` | Message contract | Credential notes |
| --- | --- | --- |
| `smtp` / `resend` | Email address or address array, subject, text/HTML | Maps `SMTP_PASSWORD` / `RESEND_API_KEY` to conventional `system-email` |
| `sms` (`service: aliyun` or `tencent`) | `signName`, service config, purpose `templates` | Maps `SMS_ALIYUN_*` / `SMS_TENCENT_*` to `system-sms`; `notify()` requires `userPhoneDirectoryToken` |
| `feishu-webhook` / `dingtalk-webhook` | Text and optional HTTPS link (rejects `to`) | Enforces official HTTPS webhook hosts and follows no redirects |

```yaml
notification:
  channels:
    system-email:
      type: smtp
      host: smtp.example.com
      port: 587
      from: notifications@example.com
```

YAML does not interpolate `${...}` placeholders: map secrets explicitly through private server configuration or environment mappings. Verify a configured channel via `POST /api/notification/channels/<name>/test` (requires notification manage permission).

## In-app inbox (`@nocobase/app-plugin-notification-in-app`)

Register `@nocobase/app-plugin-notification-in-app/server` after core Notifications, configure an `in-app` channel (`inbox: { type: 'in-app' }`), and register the Client entry:

- **Built-in workspace and header badge**: The Client plugin automatically registers the two-column `/inbox` route (`inbox`, with Pending, Unread, and All tabs) and the `inbox` header action. Do not duplicate them in application code; customize via `inboxRenderersToken`, `inboxSourcesToken`, `routeComponentOverrides`, `headerActionOverrides`, or `pnpm nocobase plugin eject notification-in-app` (or disable the route with `inboxRoute: false`).
- **Authenticated HTTP endpoints**: `GET /api/notificationInApp/messages` (opaque `pageToken`, optional `unreadOnly=true`), `GET .../unreadCount`, `POST .../markAllRead`, `POST .../:id/markRead`, `POST .../:id/markUnread`, and `DELETE .../:id`. All routes scope strictly to the signed-in user.
- **Realtime invalidation**: Import topic and event types from `@nocobase/app-plugin-notification-in-app/realtime`. A validated `inbox.changed` event updates the unread count and invalidates lists; HTTP remains authoritative, and reconnection triggers a bounded refetch.
- **Route targets**: Internal targets (`{ type: 'route', path: '/orders/123' }`) omit the deployment prefix because the Router applies it; external links use `{ type: 'url', url: 'https://...' }`.

## Web Push (`@nocobase/app-plugin-notification-web-push`)

The default template preinstalls and registers `@nocobase/app-plugin-notification-web-push`, adds the devices section to **Personal settings › Notifications**, and wires `unsubscribeDevice` on sign-out. Push remains inactive until VAPID credentials are set.

### Configure and send Web Push

1. Compose `pushConfig` from `@nocobase/app-plugin-notification-web-push/server` under `push` and configure `notification.channels.webPush: { type: 'web-push' }`.
2. Set persistent `WEB_PUSH_PRIVATE_KEY` (never regenerate on startup), `WEB_PUSH_CONTACT` (`mailto:` or `https://`), and `SECRETS_KEYS` for encrypted subscription storage. Optionally configure `push.proxyUrl` (`WEB_PUSH_PROXY_URL`) and `push.maxDevices` (default `20`).
3. Serve over HTTPS in production (`<publicBasePath>/push-worker.js`) and provide an app install manifest (`pushManifest`) for mobile/iOS home-screen installations.
4. Prefer `notify()` so routes are prefixed automatically. For direct `send()`, resolve devices via `webPushServiceToken.subscriptions.forUser(userId)`, pass mount-prefixed root-relative `url`, and keep serialized `title/body/url/dedupeKey` under 3,993 UTF-8 bytes:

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

Use named `beforeSend` and `afterSubscribe` hooks on the server service for business gating or post-subscribe setup. On browser sign-out, call `unsubscribeDevice(...)` without letting a cleanup error block sign-out. `GET/PATCH/DELETE /api/webPush/subscriptions` and `/test` return owned device summaries without exposing subscription endpoints or encryption keys; HTTP `404`/`410` from the push gateway automatically removes expired subscriptions.

## Scenarios and Coding Agent prompt

### Example: multi-channel order approval alerts

```text
Integrate @nocobase/app-plugin-notification with notification-providers,
notification-in-app, and notification-web-push for order approvals.
Register an order-approved notification kind (or named inbox, system-email, and
webPush channels) with a stable business-event idempotencyKey.
Keep provider credentials in private environment mappings via defineMailChannelsConfig
and preserve existing VAPID/SECRETS_KEYS settings. Use app-relative targets for inbox
and mount-prefixed URLs for direct Web Push sends.
Verify duplicate-event idempotency, partial channel failure visibility in logs,
two-user inbox isolation, unread count updates, and sign-out device cleanup.
```

**Done when**: Approved orders deliver traceably per channel and recipient, duplicate events do not resend, inbox items stay isolated per user, and paused or expired push devices stop receiving alerts.

## Constraints and verification

- **Separate business success from delivery**: stabilize `idempotencyKey` across retries and never treat queue acceptance as guaranteed user receipt.
- **Never put secrets in `notify()` or `send()`**: use `verification` or `sendTransient()` for one-time codes and never log message bodies, secrets, or webhook URLs.
- **Check channel-specific rules**: webhook channels forbid `to`; SMS requires verified numbers via `userPhoneDirectoryToken`; in-app targets omit mount prefixes while direct Web Push `url` includes them; `dedupeKey` replaces visible browser tags rather than acting as event idempotency.

Related guides: [Mail and mailbox sync](mail.md), [Authentication and users](authentication-and-users.md), [Background queues and workers](../../framework/background-queues-and-workers.md), [Managing plugins](plugin-management.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
