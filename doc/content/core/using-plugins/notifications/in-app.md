---
title: "In-app notifications"
description: "Deliver in-app messages with a built-in inbox page, header entry, unread counts and realtime refresh."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-notification-in-app` provides the `in-app` channel and a user-owned inbox with unread counts, category filters, read/unread actions, mark all as read and deletion.

The Client plugin registers the **Inbox** page (`/inbox`) and a header **Inbox** button, plus two extension points: message renderers (`inboxRenderersToken`) and pending sources (`inboxSourcesToken`). To build your own inbox UI, use the hooks exported from `/client/inbox`.

## Scenarios and examples

### Example: inbox reminders and quick actions for order approvals

Once the in-app plugin is registered, the header button and the `/inbox` page are available. A business plugin registers a notification template and sends `in-app` notifications. It can also register item renderers and pending sources to show an order summary and quick actions in the inbox's right-hand detail pane.

Message targets use `{ type: 'route', path: '/orders/123' }` (without a deployment prefix such as `/main`; the Router adds it), and external links use `{ type: 'url', url: 'https://example.com/...' }`. To build your own inbox UI, compose `useInboxUnreadCount()`, `useInboxItems()`, `useInboxActions()` and `useInboxRefresh()` inside the application's existing `QueryClientProvider`.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Connect order approval notifications to the inbox: pending approvals should appear in the header inbox and in the inbox's pending list, clicking one should go straight to the order detail page, and the detail should let me mark it as read or approve it directly.
```

**Done when**: Only the recipient sees the message; reading updates the unread count, clicking the link opens the matching order page, and the APIs deny access after sign-out.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| client/plugins.ts and server/plugins.ts | Register the in-app plugin (the default template already declares the protected `inbox` channel) | The header shows an **Inbox** button and the `/inbox` page is available |
| Client extension points (optional) | Register `inboxRenderersToken` and `inboxSourcesToken` | Specific notifications show custom cards and pending actions in the inbox |
| Business notification sending | Register a template and call `notify()` with an application `route` target | Messages land in the inbox, and clicking one opens the business page |

### Integration

For notification delivery, register the in-app Server plugin after the Notifications Server plugin and apply migrations. The default template's `config.yml` already declares `inbox: { type: 'in-app' }`; this channel is protected in settings and cannot be deleted.

The Client plugin registers the `/inbox` route and header button through `notificationInApp()`, with these options:

- `inboxRoute: false`: do not register the built-in `/inbox` route;
- `headerButton: false`: do not register the header button (also turns off `appBadge`);
- `inboxPath`: change the inbox path (default `/inbox`);
- `appBadge: (count) => ...`: sync the unread count to the installed app's icon badge.

To replace the whole page or the header button, use `routeComponentOverrides` (`INBOX_ROUTE_ID`), `headerActionOverrides` (`inbox`) or `pnpm nocobase plugin eject notification-in-app --list`; for a fully custom inbox UI, use the `/client/inbox` hooks.

### Send and read

To send in-app messages to application users, prefer registering a notification template through [Notifications](notification.md) and calling `notify()`; the runtime fills in the message's `kind`, `category`, `sourceType` and `sourceId`. To send directly, call `notification.send()` with `messages.inbox`, supplying `to` (a real user ID or a nonempty array), `title` and `body`.

| Operation | Endpoint |
| --- | --- |
| List | `GET /api/notificationInApp/messages` (supports `pageToken`, `unreadOnly=true` and `category`) |
| Unread count | `GET /api/notificationInApp/messages/unreadCount` (pass `byCategory=true` for per-category unread counts) |
| Mark all read | `POST /api/notificationInApp/messages/markAllRead` |
| Mark one | `POST /api/notificationInApp/messages/:id/markRead` or `/markUnread` |
| Delete one | `DELETE /api/notificationInApp/messages/:id` |

Every request uses the signed-in user's identity; reading another user's message returns 404. When the inbox changes, the server publishes the user-scoped realtime event `inbox.changed` with the latest `unreadCount`; the client updates the badge and refreshes the list, and the HTTP APIs remain authoritative.

## AI development constraints and verification

### Plugin-specific development constraints

- Use authenticated identity for inbox APIs; do not add an unprotected query for an arbitrary `userId`.
- Use realtime events to sync the badge and trigger refresh, with HTTP as authoritative; restore the previous read state after a failure.
- Test pagination, category filters, cross-user access and sign-out. Do not double-prefix internal routes with `/main`.

### Boundaries

Inbox storage and APIs can run without the notification Server plugin, but no delivery channel is registered in that case. Inbox messages only appear inside the application; for system notifications after the user leaves the page, see [Web push](web-push.md).

Verify user isolation, unread counts, pagination and access after sign-out. Recipients have separate delivery/retry outcomes; nonexistent users fail recipient validation.

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-in-app).
