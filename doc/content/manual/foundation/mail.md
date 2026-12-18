---
title: Mailboxes
metaDescription: Learn about the Mailboxes foundation in NocoBase 3. Configure Gmail, Microsoft 365, and IMAP/SMTP mail providers and runtime settings in System settings, connect member mailboxes and manage signatures, templates, and labels in Personal settings, and send, receive, and review mail in the Mail workspace and Team mailboxes.
---

The **Mailboxes** foundation is provided by the default-enabled `@nocobase/app-plugin-mail` plugin. It lets members connect their own Gmail, Microsoft 365, or IMAP / SMTP mailboxes inside the app to send and receive mail, sync message history, and search by participant, and it supports reviewing team mail across members.

- **Administration surface**: **System settings › Communications › Mailboxes** (`/settings/mail`)
- **Member self-service**: **Personal settings › Integrations › My mailboxes** (`/me/mail`)
- **Business pages**: **Mailboxes** (`/mail`) and **Team mailboxes** (`/mail/team`), which are not in the left main menu by default; turn on their navigation entries when needed or open the paths directly

## System settings

Under **System settings › Communications › Mailboxes**, administrators configure mail providers, review every account and log across the app, and adjust sync and push settings. When an account's authorization has lapsed, or syncs or sends have failed in the last 24 hours, a banner at the top shows a reminder with links to the filtered results. A sync or send failure reminder goes away when you follow its link or click the close button, and comes back when a new failure occurs; a lapsed-authorization reminder stays until the account is reconnected.

![Managing configured mail providers, their account counts, and enabled status, and adding a new provider on the Providers tab under System settings › Communications › Mailboxes](https://static-docs.nocobase.com/mail-settings-providers.webp)

The page has five tabs:

| Tab | Purpose | Common actions and notes |
| --- | --- | --- |
| **Providers** | Manage **Gmail**, **Microsoft 365**, and **IMAP / SMTP** providers | Click **Add Provider** to configure one online; it takes effect as soon as it is saved, and its secrets are encrypted with `secrets.keys`. A provider that still has connected accounts or is declared in `config.yml` can only be turned off with **Disable**, which pauses syncing and sending for its accounts |
| **Accounts** | See the member, provider, status, and last sync time of every connected mailbox in the app | Members authorize, reconnect, and remove their own accounts under **Personal settings › My mailboxes** |
| **Sync logs** | Troubleshoot initial and incremental sync runs by member, account, result, and time range | Administrators with the **Manage** permission can **Retry** or **Cancel** failed jobs |
| **Send logs** | Review send status across the app by member, account, result, and time range | Depending on permissions, **Retry** failed jobs or **Cancel** jobs that have not been sent yet |
| **Runtime configuration** | Adjust the sync interval, batch size, log retention, push switch, and OAuth URLs online | Changes apply immediately; values locked by environment variables (`MAIL_*`) or `config.locked` follow the deployment configuration |

When configuring providers and runtime settings, pay attention to three groups of settings:

- **OAuth redirect URL**: when adding a Gmail or Microsoft 365 provider, copy the redirect URL shown on the page (by default `<public origin>/mail/oauth/callback`) and register it in Google Cloud Console or the Microsoft Entra admin center. After authorizing, members return to **Personal settings › My mailboxes** (`/me/mail`) by default.
- **Sync and log retention**: mailboxes sync incrementally every `5` minutes by default (minimum `1` minute) and fetch `100` messages per batch (range `1–200`; lower it if you hit rate limits). Finished sync and send logs are kept for `90` days by default; enter `0` to keep them forever.
- **Receive new mail instantly**: when turned on, Gmail (Pub/Sub) and Microsoft 365 (Graph subscriptions) push new mail to the app as it arrives. This requires a public HTTPS address. Turning it on generates a push secret and shows, once, the full callback address to enter in Google Cloud. IMAP / SMTP supports scheduled sync only.

## Personal settings

Members with permission to use mail can open **Personal settings › Integrations › My mailboxes** to manage their mailbox accounts and the material they reuse when sending:

![Viewing connected mailboxes and their sync status, along with the Signatures, Templates, Labels, and Activity tabs, on the Accounts tab under Personal settings › Integrations › My mailboxes](https://static-docs.nocobase.com/mail-personal-accounts.webp)

Connecting a mailbox takes two steps:

1. **Connect the account**: on the **Accounts** tab, click **Connect account**, choose a provider, and set **Import messages received after** (required, one month ago by default). Gmail and Microsoft 365 use OAuth authorization; for IMAP / SMTP, enter the email address, the login name (optional; the email address is used when left blank), the password (or an app-specific password or authorization code), and the sender name (optional).
2. **Confirm the sync scope**: once connected, the app fetches the folder list and asks you to choose **Entire mailbox** (including folders created later) or **Selected folders**. Click **Confirm and sync** to start the initial import.

Account actions and personal material you will use day to day:

- **Sync, deactivate, and remove**: click **Sync** on an account row to run an incremental sync manually or change the folder scope. Narrowing the folders deletes local messages outside the new scope (you can preview the count before confirming); the original messages stay on the server. **Deactivate** pauses syncing and sending and hides the account in the workspace; you can **Activate** it again at any time. **Remove account** deletes the account's local messages and authorization from the app, while the original messages stay on the server. When authorization lapses, click **Reconnect**.
- **Signatures**: maintained per mailbox account. Each account can have one **Default** signature that is added automatically to new messages. Signatures support rich text and images of 512 KB or less.
- **Templates**: owned by the current member. The body supports field placeholders such as `{{record.customer.name}}`, which are replaced with the record's values when the template is applied on a business page.
- **Labels**: local colored labels in the app for organizing mail by business category.
- **Activity**: review your own **Sends** (including scheduled sends and bulk sends grouped by batch) and **Synchronizations**, and retry or cancel eligible jobs.

## Mail workspace and Team mailboxes

The default template hides the left main menu entries for both workspaces with `mail({ routes: { mail: false, mailTeam: false } })` in `client/plugins.ts`. The page routes and permissions are built in; turn on the main menu navigation when you need it, or open `/mail` and `/mail/team` directly.

### Mail workspace

**Mailboxes** (`/mail`) uses a three-pane layout (accounts and folders on the left, the conversation list in the middle, and the conversation on the right). Once its main menu entry is turned on, the entry shows an unread count badge:

![Browsing conversations by account and folder, filtering mail by participant, reading a message, and replying or composing directly in the three-pane Mail workspace](https://static-docs.nocobase.com/mail-workspace.webp)

- **Filter and organize**: besides keyword search, **Unread**, and **Starred**, you can enter a full email address (such as `alice@example.com`) or an `@domain` (such as `@example.com`) in **Participant** to find exactly the locally synced mail exchanged with that address or domain. While reading, you can add a private local **Note**, mark the conversation as **To do**, or apply **Labels**.
- **Compose, schedule, and send separately**: click **Compose**, **Reply**, or **Forward** to open the editor, where you can switch the sending account, pick a signature and template, and add attachments; drafts are saved locally as you type. With **Schedule send** on, the message stays in **Drafts**, and you must **Cancel scheduled send** before editing it. **Send separately** sends an individual message to each of up to `100` deduplicated recipients (Cc and Bcc are not supported).
- **Delivery status and large messages**: **Accepted by provider** in the send result means the provider has accepted the delivery request, not that the message has reached the recipient. When the result is **Unknown**, check the original mailbox to see whether it was sent before deciding to send it again. IMAP message bodies sync in the background up to `2 MiB`; larger messages sync their headers and attachments first, and you click **Load message body** to load the body on demand (up to `16 MiB`).
- **IMAP / SMTP limitations**: remote draft sync, provider-native labels, and moving messages between folders are not supported. If the mail server does not save sent messages automatically, change **Sent copies** to **Saved by the application** in the provider's advanced settings.

### Team mailboxes

**Team mailboxes** (`/mail/team`) is for handovers and compliance reviews, bringing together the synced mail of every member:

![Filtering mail exchanged between all members and customers by the @example.org domain in Team mailboxes, with the list showing the member and account each message comes from](https://static-docs.nocobase.com/mail-team.webp)

- **Filter across members**: combine **Member**, **Account**, **Address or @domain**, **Subject keyword**, **Read status**, **Folder**, and **Starred only**.
- **Read-only viewing**: opening a message does not change the member's read status, and you cannot reply from here.
- **Bulk actions**: roles with the **Process** permission can select messages and run **Mark read**, **Mark unread**, **Star**, **Unstar**, or **Archive**; after confirmation, the changes sync to the member's mailbox.

## Permissions and security boundaries

The Mailboxes foundation adds four resource groups to [Roles & permissions](roles-and-permissions.md):

| Permission resource | Actions | Description |
| --- | --- | --- |
| **Mailboxes** (`mail.workspace`) | **Use mailbox** / **Send mail** | Use the personal Mail workspace (available to Online Agents by default); **Send mail** is a sensitive action |
| **Team mailboxes** (`mail.team`) | **View** / **Process** | View all members' synced mail read-only (available to Online Agents by default); **Process** allows bulk marking as read, starring, and archiving |
| **Mailboxes** (System settings, `mail.admin`) | **View** / **Manage** | View providers, account status, and logs; **Manage** allows retrying or canceling members' sync and send jobs (browser sessions only) |
| **Mailbox configuration** (`mail.settings`) | **Change Providers and runtime settings** | Add and edit providers, credentials, and runtime configuration (sensitive action, browser sessions only) |

Two boundaries to keep in mind:

- **System settings and Team mailboxes are independent**: the former configures providers and troubleshoots logs; the latter views and processes members' mail.
- **Separate from system email**: one-way notification emails such as member invitations, password recovery, and business alerts are handled by the [Notifications](notifications.md) foundation, independent of members' personal mailboxes.

## Working with Agents

When you want the Mail workspace in the main menu, or want to embed related mail on customer or ticket detail pages, describe the business need directly to your local Agent:

```prompt
Add the Mail workspace to the left main menu, and add an "Emails" tab to the customer detail page:
show the current member's synced mail exchanged with the customer's email address or company domain, and let them send the customer an email from a template right on the customer detail page and record the send result.
Only show mail the current member is allowed to see; don't open up other colleagues' mailbox data.
```

The Agent follows the built-in `nocobase-app-plugin-mail` Skill to wire it up:

- **Turn on main menu navigation**: change the `routes` option of `mail()` in `client/plugins.ts` to show **Mailboxes** or **Team mailboxes** in the left main menu.
- **Embed in business pages**: load the synced mail for the customer or domain by participant, pass business record fields to mail templates, or use the submission ID returned by a send to link it to business activity records.
- **Customize built-in pages**: when you need to adjust the workspace or settings pages (for example, to add a custom tab), have the Agent eject and take over the page unit with `pnpm nocobase plugin eject @nocobase/app-plugin-mail --list`.

## Related guides

- Configure system invitations, password recovery, and multi-channel notification delivery: [Notifications](notifications.md)
- Configure permissions for the Mail workspace, Team mailboxes, and administration: [Roles & permissions](roles-and-permissions.md)
- Configure the app's public origin (`app.publicOrigin`) and sign-in: [Authentication](authentication.md)
- Plugin configuration, extension points, and API reference for source developers: [Develop › Mailboxes](../../core/using-plugins/notifications/mail.md)
