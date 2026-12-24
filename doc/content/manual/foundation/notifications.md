---
title: Notifications
metaDescription: Learn which 5 notification channels NocoBase supports (in-app, email, Feishu/DingTalk bots, SMS, web push), plus templates, delivery logs, personal preferences, and the Inbox workspace.
---

**Notifications** sends one-way alerts to members via in-app inbox, email, chat bots, SMS, and browser push when system or business events occur, paired with personal preferences and an Inbox workspace. It is separate from member mailboxes and customer email threads, which are handled by [Mail](mail.md).

- **Admin entry**: **System settings › Notifications** (`/main/settings/notifications`)
- **Personal preferences**: **Personal settings › Notifications** (`/main/me/notifications`)
- **Inbox**: Top-bar Inbox icon and `/main/inbox`

## Supported notification channels

| Channel | Key configuration | Notes |
| --- | --- | --- |
| **In-app** | Built in by default | Pushed live via **WebSocket** to the top-bar Inbox and `/main/inbox` (unread counts update instantly without polling), supporting inline business actions |
| **Email** | **SMTP** or **Resend** credentials and sender | Shared with password reset and user invitations; configure `app.publicOrigin` for deep links |
| **Feishu / DingTalk bot** | Webhook URL and optional signing secret | Posts text and link messages to a group chat |
| **SMS** | Alibaba Cloud or Tencent Cloud signature, template ID, and keys | Requires a pre-approved provider template with `title` and `body` variables |
| **Web push** | VAPID private key and contact under **Runtime configuration** | Delivers alerts even when the tab is closed; rotating the key invalidates existing subscriptions |

Under **System settings › Notifications › Channels**, add, edit, disable, and test channels online (test messages are recorded in **Delivery logs**). Channels declared in `config.yml` can be overridden in the UI and restored anytime; environment-variable fields are read-only.

![System settings › Notifications › Channels showing built-in inbox and web push health and delivery counts](https://static-docs.nocobase.com/v3/manual/foundation/notifications-channels-v2.webp)

## Templates, delivery logs, and runtime configuration

- **Notification templates**: Lists business-registered templates, channel policies (required, on by default, off by default, or sender-chosen), and 7-day volume. Customizable templates let admins edit titles and bodies per language with variable insertion and live preview.

![System settings › Notifications › Notification templates grouped by category with channel policies](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

- **Delivery logs**: Filter per-delivery attempts by status (failed, retrying, unknown, pending, accepted), channel, and time range. Failed deliveries can be retried with a reason; for **unknown** outcomes, check the destination channel first before resending.
- **Runtime configuration**: Adjust retry attempts (default `1`), retry interval (default `5` s), per-user rate limits, and Web Push VAPID keys, and inspect the active job queue backend.

## Personal preferences and Inbox

- **Personal settings (`/main/me/notifications`)**: Members toggle optional channels per notification category (required items stay locked) and subscribe browser push devices over HTTPS (on iOS/iPadOS, add the app to the Home Screen in Safari first).
- **Inbox (`/main/inbox`)**: Filter by **Pending**, **Unread**, or **All**, mark read, jump to linked records, or trigger inline actions registered by plugins (such as approving or rejecting a request).

![Inbox workspace with Pending and Unread filters on the left and message details on the right](https://static-docs.nocobase.com/v3/manual/foundation/notifications-inbox-v2.webp)

## Admin permissions

Under [Roles & permissions](roles-and-permissions.md), notification administration separates page access from **View**, **Manage** (test, retry, edit template copy—sensitive), and **Configure** (edit channels and runtime settings—sensitive).

## Ask your Coding Agent to wire up notifications

```prompt
Add two notifications for purchase approvals:
1. When submitted, notify approvers (in-app required, email on by default, web push off by default) linking to the approval page with inline approve/reject actions in Inbox.
2. When approved or rejected, notify the requester via in-app and email by default.
Prevent duplicate alerts on repeated events, and allow admins to customize template copy per language in System settings.
```

## Related docs

- Personal and team mailboxes: [Mail](mail.md)
- Assign notification permissions: [Roles & permissions](roles-and-permissions.md)
- Developer references: [Develop › Notifications](../../core/using-plugins/notifications/notification.md) · [Providers](../../core/using-plugins/notifications/providers.md) · [In-app](../../core/using-plugins/notifications/in-app.md) · [Web push](../../core/using-plugins/notifications/web-push.md)
