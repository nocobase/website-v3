---
title: "Notifications"
description: "Send notifications through named channels and notification templates, manage channels and runtime settings, and inspect delivery outcomes and retries."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-notification` validates, persists and queues messages, handles idempotency, notification templates, personal preferences and bounded retries, and records delivery outcomes. [Notification providers](providers.md), [In-app notifications](in-app.md) and [Web push](web-push.md) supply delivery implementations.

The Client plugin registers **System settings › Communications › Notifications** (`/settings/notifications`, with **Channels**, **Notification templates**, **Delivery log** and **Runtime settings** tabs) and **Personal settings › Account › Notifications** (`/me/notifications`); business plugins register notification templates in code and trigger sending.

## Scenarios and examples

### Example: notify members of order approval results

In the business plugin's server, register a notification template that declares per-channel policies, available variables and a content renderer, then call `notify()` with recipient user IDs after an order is approved. The runtime resolves inbox, email and push devices from each member's personal preferences and deduplicates by a stable business-event identifier (`idempotencyKey`).

Recipients have independent deliveries. One failure does not imply all failed; investigate and retry by recipient or status in the **Delivery log** tab. To send directly to targets that are not application users, such as an operations group bot, an external email address or a one-time verification code, use `send()` or `sendTransient()`.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Add notifications to order approval: when approval succeeds, notify the person who placed the order. The in-app message is always sent, email is on by default, and clicking the in-app message opens the order detail page. A repeated approval event for the same order must not send duplicate notifications.
```

**Done when**: The notification template appears under **System settings › Communications › Notifications › Notification templates** and on the personal preferences page; approvals deliver notifications according to preferences, each result is traceable in the **Delivery log**, and repeated triggers do not produce duplicate notifications.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| Server notification template registration | Resolve `notificationTemplateRegistryToken` in the plugin's `boot()` and register templates | Templates appear in the **Notification templates** tab and in **Personal settings › Account › Notifications** |
| Order business service | Resolve `notificationServiceToken` and call `notify()` with a stable `idempotencyKey` | Messages are rendered per user preference and language and delivered to each enabled channel |
| Channels and runtime settings | Configure channels and retry parameters in **System settings › Communications › Notifications**, or declare them in `config.yml` | Deliveries run through the queue, and failures can be investigated and retried in the **Delivery log** |

### Integration

Register the Server and Client plugins and the required channel plugins, apply migrations and seeds, and ensure the host Jobs executor runs. Turn off a built-in page with `notification({ settingsPage: false })` or `notification({ preferencesPage: false })`.

New email channels use `type: email` and reference `mailers.<name>` through `mailer` (following `mailers.default` when omitted); the legacy inline `smtp` and `resend` types remain for compatibility only and are no longer offered for new channels.

Administrators can add, edit and remove channels and runtime settings online in **System settings › Communications › Notifications** (`/settings/notifications?add=<type>` opens the add dialog for a given channel type directly). The corresponding APIs:

- **Channel management**: `POST /api/notifications/channels`, and `PATCH` and `DELETE /api/notifications/channels/{name}` (edits carry the configuration `revision`). Channels and mailers defined in `config.yml` can be overridden on the page, or restored by sending `{ restore: true }` with `PATCH`; fields set by environment variables are read-only. An email channel still used by **Password reset**, **Email verification**, **User invitations** or other channels cannot be deleted.
- **Runtime settings**: `GET` and `PATCH /api/notifications/runtimeSettings` adjust `notification.retry.*`, `notification.rateLimits.*`, `push.privateKey` and `push.contact` online; `notification.jobs` (the job queue) is read-only.
- **Notification templates and preferences**: templates can only be registered in business plugin code (the **Add notification template** button gives a prompt for a development agent). Template APIs remain at `/api/notifications/kinds` (the field name `kind` is unchanged), and personal preference APIs are at `/api/notifications/preferences`.

### Send a message

For application users, register a template in the business plugin's `boot()` and call `notify()`:

```ts
const notification = app.container.resolve(notificationServiceToken);
await notification.notify('order.approved', {
  to: [buyerUserId],
  data: { orderNo: order.no },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: { type: 'order', referenceId: order.id },
  idempotencyKey: `order:${order.id}:approved`,
});
```

To send to targets that are not application users (such as group bots or external email addresses), call `send()` and build a complete message for each configured channel name:

```ts
await notification.send({
  idempotencyKey: 'order:123:ops-alert',
  source: { type: 'order', referenceId: '123' },
  messages: {
    'ops-feishu': {
      text: 'Order 123 approved',
      target: { type: 'url', url: 'https://app.example.com/main/orders/123' },
    },
  },
});
```

## AI development constraints and verification

### Plugin-specific development constraints

- Handle business success and delivery separately. Keep event identifiers stable across retries instead of generating new idempotency keys.
- For business reminders to application users, prefer registering a notification template and calling `notify()`. When calling `send()` directly, build each channel's message in its own format; user IDs are not email addresses.
- Test partial failures, retry auditing and settings permissions. Use `sendTransient()` for one-time credentials; it has no durable retry or idempotency guarantee.

### Logs and sensitive messages

The settings page requires `page:settings.notifications/access`. The `notification` resource has three actions: `read` (view channels, templates, the delivery log and runtime settings), `manage` (test channels, retry deliveries and edit custom template text) and `configure` (add, edit and remove channels and runtime settings). Delivery records are built into the **Delivery log** tab (API at `/api/notifications/deliveries`).

Use `sendTransient({ channel, message })` for one-time credentials and other sensitive content. It attempts delivery once without notification snapshots, queues or retry state; a timeout returns an unknown outcome, and the business flow decides how to recover.

Verify recipient outcomes, duplicate events, channel failures and permission control. Related: [Notification providers](providers.md), [In-app notifications](in-app.md), [Web push](web-push.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification).
