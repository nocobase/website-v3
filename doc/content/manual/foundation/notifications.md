---
title: Notifications
metaDescription: Learn about the Notifications foundation in NocoBase 3. Configure email, Feishu and DingTalk group bot, SMS, and browser push channels online in System settings, manage notification templates, the delivery log, and runtime settings, and control how members receive messages in Personal settings and the Inbox.
---

The **Notifications** foundation alerts the right members through in-app messages, email, group bots, SMS, and browser push when system or business events occur, and gives each member notification preferences and an inbox. It is provided by the default-enabled `@nocobase/app-plugin-notification` plugin together with its in-app, channel provider, and browser push plugins.

- **Administration surface**: **System settings › Communications › Notifications** (`/settings/notifications`)
- **Member self-service**: **Personal settings › Account › Notifications** (`/me/notifications`)
- **Inbox**: the **Inbox** button in the top bar and the **Inbox** page (`/inbox`)

## System settings

Under **System settings › Communications › Notifications**, administrators manage notification channels, review notification templates and the delivery log, and adjust runtime settings. When deliveries have failed in the last 24 hours, a banner at the top of the page shows a reminder; click **Show failed deliveries** to look into them, or click the close button. Either way the banner goes away until a new delivery fails.

### Channels

The **Channels** tab shows the status of every notification channel (**Normal**, **Needs attention**, or **Disabled**) and its **Deliveries, last 24 hours**, with search and filters by type and status. Administrators can add channels with **Add channel**, and **Edit**, disable, or **Delete** them.

![Managing the in-app, email, group bot, and browser push channels and viewing their status and deliveries in the last 24 hours on the Channels tab under System settings › Communications › Notifications](https://static-docs.nocobase.com/notifications-channels.webp)

Click a channel name or **Edit** in its action menu to change its settings and see any issues. Leave a secret field blank to keep its current value.

The built-in and available channel types:

| Channel type | Setup and key fields | Notes |
| --- | --- | --- |
| **In-app messages** | Built in (marked **Built-in**) | Delivered to the member's **Inbox** button in the top bar and the **Inbox** page |
| **Email** | Choose a **Sending service** (**SMTP** or **Resend**), then enter the server or API key, the sender, and an optional **Reply-to address** | Shared with the system's email sending; set the app's public origin `app.publicOrigin` so emails can include links to the app |
| **Feishu group bot** | Enter the **Webhook** and an optional **Signing secret** | Sends text and link messages to a Feishu group |
| **DingTalk group bot** | Enter the **Webhook** and an optional **Signing secret** | Enter the **Signing secret** when the bot has signing turned on |
| **SMS** | Choose a **Service** (**Alibaba Cloud SMS** or **Tencent Cloud SMS**), then enter the **Signature**, the **Notification template ID**, and the cloud provider credentials | A template containing the `title` and `body` variables must be approved by the provider in advance; sending notifications or tests to users requires the Verification plugin, which provides verified phone numbers |
| **Browser push** | Declared by default; turn it on or off in the channel | Set the **VAPID private key** and **Contact** under **Runtime settings › Browser push** |

![Configuring an SMTP sending service while editing an email channel, with a note at the top of the dialog that this sender is also used for password resets and user invitations](https://static-docs.nocobase.com/notifications-email-channel.webp)

- **Email channels**: adding an email channel also creates a sender, which **Password reset**, **Email verification**, and **User invitations** use as well. The first sender becomes the default automatically; to switch, turn on **Default sender** when editing another email channel. An email channel still used by **Password reset**, **Email verification**, **User invitations**, or other channels cannot be deleted.
- **`config.yml` and environment variables**: channels and senders defined in `config.yml` can be overridden on the page and reverted with **Restore config.yml values** in the action menu. Fields set by environment variables are read-only.

Click **Test** in the action menu to send a test notification, which is recorded in the **Delivery log**: **In-app messages**, **Email**, **SMS**, and **Browser push** go to the current administrator's inbox, account email, verified phone number, or subscribed devices; **Feishu group bot** and **DingTalk group bot** go to their groups.

### Notification templates

The **Notification templates** tab lists the notification templates registered by business plugins, grouped by category, with each channel's policy (**Always**, **On by default**, **Off by default**, or **Selected by sender**) and the number sent in the last 7 days.

![Viewing each template's channel policies and sends in the last 7 days by category on the Notification templates tab under System settings › Communications › Notifications, with the Add notification template button in the top right](https://static-docs.nocobase.com/notifications-templates.webp)

Click a template row to open the **Template details** drawer, which shows when the template is triggered, its recipients, the available **Variables**, and a sample **Preview**. For templates that support custom text, administrators can edit the **Title** and **Body** per language, insert placeholders with **Insert variable** and preview the result live, or click **Restore built-in text** to revert.

Notification templates can only be registered by plugins in code. Click **Add notification template** in the top right to get a prompt you can copy and give to a development Agent.

### Delivery log

The **Delivery log** tab lists each delivery individually. Filter by result (**All**, **Failed**, **Retrying**, **Result unknown**, **Pending**, **Accepted**), **Channel**, **Notification template**, and **Time**, or search by recipient, notification ID, or source ID.

Click a row to open the **Delivery details** drawer and see the result of each attempt under **Attempts** and the **Retry audit**. For a **Failed** delivery, enter a **Reason** and click **Retry**. **Result unknown** means the provider did not confirm the response and the message may already have been sent; check the target channel before deciding whether to send it again.

### Runtime settings

Items set by environment variables or locked by the deployment are read-only; everything else can be changed and saved online.

![Adjusting delivery retries, rate limits, and browser push settings, and viewing the job queue backend in use, on the Runtime settings tab under System settings › Communications › Notifications](https://static-docs.nocobase.com/notifications-runtime.webp)

Runtime settings has three groups:

- **Delivery**: set **Attempts per delivery** (default `1`, including the first attempt) and **Time between attempts** (default `5` seconds). **Job queue** is read-only and shows the queue backend that deliveries currently use.
- **Rate limits**: limit how often each member can run **Channel tests**, **Delivery retries**, **Template previews**, and **Preference changes**.
- **Browser push**: set the **VAPID private key** and **Contact** (a `mailto:` address or an `https://` URL). Click **Generate** to create a new private key; once a new key is saved, existing browser subscriptions stop working, and members are resubscribed automatically the next time they open the app.

## Personal settings

Members can open **Personal settings › Account › Notifications** (`/me/notifications`) to see how they receive notifications, turn channels on or off for each kind of notification, and manage browser push devices:

![Viewing available delivery methods, switching channels per notification category, and managing devices with browser push turned on under Personal settings › Account › Notifications](https://static-docs.nocobase.com/notifications-preferences.webp)

- **How you receive notifications**: the channels available to the current account, including **In-app messages**, the account email, and the number of devices with **Browser push** turned on.
- **Notification preferences**: notifications whose channels members can choose, grouped by category; flip a switch to change one. Locked **Always sent** items cannot be turned off.
- **Push devices**: in an HTTPS environment that supports browser push, click **Turn on push on this device** to subscribe the current device and get alerts even after the page is closed. On iPhone or iPad, first use **Add to Home Screen** in Safari, then open the app from the Home Screen and turn push on there. Subscribed devices support **Pause**, **Resume**, **Send test**, and **Remove**.

## Inbox

The **Inbox** gives members a shortcut in the top bar and a dedicated `/inbox` workspace for reading notifications and handling pending requests in one place.

- **Top bar button**: the **Inbox** button shows a badge for pending or unread items; click it to see recent messages, with **Mark all as read** and **Open inbox**.
- **Inbox workspace**: `/inbox` uses a two-pane layout. On the left, switch between the **Pending**, **Unread**, and **All** views and filter by type and notification category; on the right, read the message and follow its link, use **Mark as read**, **Mark as unread**, or **Delete**, and run quick actions provided by business plugins (such as **Approve** and **Reject**).

![Filtering messages by the Pending, Unread, or All view in the Inbox workspace, and reading the message, opening the business page, or marking it as read in the details pane on the right](https://static-docs.nocobase.com/notifications-inbox.webp)

## Permissions and security boundaries

In [Roles & permissions](roles-and-permissions.md), notification administration maps to the **Notifications** (`notification`) resource on the **System settings** tab, and access to the page is controlled separately:

| Permission | Action | Description |
| --- | --- | --- |
| **Notifications** (page access) | Open the page | Lets members open the **System settings › Communications › Notifications** page |
| **Notifications** (`notification`) | **View** | View channel configuration summaries, notification templates, the delivery log, and runtime settings |
| **Notifications** (`notification`) | **Manage** | Send channel test notifications, retry failed deliveries, and edit customizable template text (sensitive action) |
| **Notifications** (`notification`) | **Configure** | Add, edit, disable, delete, or restore channels, and change runtime settings (sensitive action) |

**Notifications** and [Mailboxes](mail/overview.md) have separate jobs: **Notifications** handles one-way alerts such as member invitations, password resets, and business events, while the [Mailboxes](mail/overview.md) foundation lets members connect their personal work mailboxes to send and receive mail, and supports reviewing mail across members.

## Working with Agents

When you need multi-channel alerts for a new business event, or want approval decisions to reach the Inbox, describe when it triggers, who receives it, and the channel rules to your local Agent:

```prompt
Add two notifications for purchase approvals:
1. When an employee submits a purchase request, notify the approver. Always send it to the inbox, with email on by default and browser push off by default. Clicking it should open the request's detail page, and the approver should be able to approve or reject it right from the inbox.
2. When the request is approved or rejected, notify the requester of the result, with inbox and email on by default.
Don't send duplicate notifications if the same approval event fires more than once, and let administrators fine-tune the approval wording per language in System settings.
```

The Agent follows the built-in `nocobase-app-plugin-notification` and `nocobase-app-plugin-notification-in-app` Skills to wire it up:

- **Register notification templates and send**: register the notification templates on the business plugin's server and trigger deliveries from business events; the templates then appear under **System settings › Communications › Notifications › Notification templates** and **Personal settings › Account › Notifications**.
- **Extend inbox display and pending items**: customize how a notification template is displayed in the inbox and where its pending items come from, and attach quick action buttons to the details pane.
- **Customize built-in pages**: when you need to adjust the notification settings page, the personal preferences page, or the inbox, have the Agent eject and take over the page unit with `pnpm nocobase plugin eject notification --list` or `pnpm nocobase plugin eject notification-in-app --list`.

## Related guides

- Connect members' personal work mailboxes and review team mail: [Mailboxes](mail/overview.md)
- Configure member invitations and system email: [Users](users.md)
- Configure the app's public origin (`app.publicOrigin`) and password recovery by email: [Authentication](authentication.md)
- Assign permissions to view, manage, and configure notifications: [Roles & permissions](roles-and-permissions.md)
- Plugin contracts, channel extensions, and API reference for source developers: [Develop › Notifications](../../core/using-plugins/notifications/notification.md) · [Notification providers](../../core/using-plugins/notifications/providers.md) · [In-app notifications](../../core/using-plugins/notifications/in-app.md) · [Web push](../../core/using-plugins/notifications/web-push.md)
