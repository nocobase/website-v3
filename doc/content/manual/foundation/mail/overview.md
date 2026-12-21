---
title: Mailboxes overview
metaDescription: "Understand the NocoBase 3 Mailboxes foundation: how it differs from Notifications, its four UI surfaces, quickest setup path, permission split, and working with an Agent to embed mail into business pages."
---

The **Mailboxes** foundation lets members connect their own **Gmail**, **Microsoft 365**, or **IMAP / SMTP** work mailboxes directly inside the application to send and receive email, synchronize history, filter correspondence by customer address or domain, and review team-wide email when permitted. It is separate from one-way system emails (such as user invitations, password resets, and alerts), which belong to [Notifications](../notifications.md).

## What the foundation includes

New applications show **Mailboxes** (`/mailboxes`) in the left main menu by default, with an unread count badge whenever unread mail is non-zero. The top-bar shortcut button is off by default and can be enabled or repositioned in menu configuration (see [Pages and menus](../pages-and-menus.md)).

Opening **Mailboxes** switches the left navigation to a dedicated Mail workspace sidebar connecting four core surfaces:

| Section | Route | Audience and purpose |
| --- | --- | --- |
| **[Mail workspace](workspace.md)** | `/mailboxes` | Members send, receive, and organize multi-account mail, schedule or send separately, filter by customer address or `@domain`, and attach private notes, to-dos, and labels |
| **[Team mailboxes](team.md)** | `/mailboxes/team` | Authorized managers, support/sales leads, and compliance reviewers search synced correspondence across members read-only or run permitted batch actions |
| **[Mail settings](accounts.md)** | `/mailboxes/accounts` | Members connect personal mailboxes, pick initial sync dates and folders, maintain signatures, variable-driven templates, and labels, and inspect or retry personal send and sync activity (legacy `/me/mail` redirects here) |
| **[Providers and administration](admin.md)** | `/settings/mail` | Administrators configure Gmail, Microsoft 365, and IMAP / SMTP providers, tune global sync, log retention, and instant-push settings, and monitor all accounts, sync logs, and send logs |

Members who have **Team mailboxes** permission without personal mailbox access land directly on **Team mailboxes** when opening `/mailboxes`. Navigating across these Mail pages keeps the sidebar accounts, unread counts, and any active composer state intact. Even if an application turns off the dedicated workspace sidebar in menu configuration, Mail pages retain their built-in navigation. Links to the former `/mail`, `/mail/team`, and `/mail/accounts` addresses open the matching page.

## Quickest setup path

Follow three steps by role to bring Mailboxes online:

1. **Administrator configures mail providers**: Open [Providers and administration](admin.md) to add **Gmail**, **Microsoft 365**, or **IMAP / SMTP** (copy the OAuth redirect URL into Google Cloud or Microsoft Entra for OAuth providers), and adjust automatic sync intervals or instant push as needed.
2. **Members connect their mailboxes**: Members go to [Mail settings](accounts.md), click **Connect account**, complete OAuth sign-in or enter IMAP / SMTP credentials, pick an initial sync start date, and choose which folders to synchronize.
3. **Daily messaging and team review**: Once synced, members manage correspondence, private notes, to-dos, and `@domain` filters in [Mail workspace](workspace.md), while authorized roles review cross-member threads in [Team mailboxes](team.md).

## Permissions and security boundaries

Mailboxes exposes four independent resources in [Roles and permissions](../roles-and-permissions.md) so teams can grant access by job function:

| Resource | Actions | Scope and safeguards |
| --- | --- | --- |
| **Mailboxes** (`mail.workspace`) | **Use mailboxes**, **Send mail** | **Use mailboxes** covers reading, organizing, drafts, and personal Mail settings (selectable for online Agents by default); **Send mail** is sensitive and granted separately |
| **Team mailboxes** (`mail.team`) | **View**, **Handle** | **View** gives read-only search across all members' synced mail (selectable for online Agents by default); **Handle** allows batch mark read/unread, star/unstar, and archive |
| **Mailboxes** (System settings, `mail.admin`) | **View**, **Manage** | **View** inspects providers, account health, and logs; **Manage** retries or cancels other members' sync and send jobs and requires a signed-in browser session |
| **Mail settings** (`mail.settings`) | **Configure providers and runtime settings** | Creates or edits provider credentials and global runtime parameters; sensitive and restricted to browser sessions |

Keep three boundaries in mind when assigning roles:

- **Pair page access with action grants**: Granting access to a Mail page (such as Team mailboxes or Mail administration) also requires the corresponding view action; write actions do not implicitly grant read access.
- **Administration is isolated from message bodies**: Administrators with **Mail administration** access can inspect sync and send logs but never see email subjects or bodies; reading cross-member email requires **Team mailboxes** permission.
- **Personal mailboxes stay separate from system notifications**: Connected work mailboxes handle business correspondence, while system invitations, password resets, and operational alerts continue to be configured under [Notifications](../notifications.md).

## Working with an Agent

To embed mailbox views directly into your business pages (such as showing customer correspondence on a customer detail page with one-click template replies) or adjust Mail entry points in the navigation shell, describe your goal to your local development Agent in plain language:

```prompt
Add a "Customer Emails" tab to the customer detail page: show the signed-in member's own synced emails exchanged with the customer's email address or company domain, let them send a reply using their mail templates, and link each sent submission to the customer activity timeline. Make sure regular members cannot see emails from other colleagues' mailboxes.
```

The Agent follows the built-in Mail development guidance to wire it up cleanly:

- **Embed into business pages**: Filter synced messages by exact participant address or domain, pass record fields into mail template placeholders, and record returned submission IDs against business activities.
- **Adjust menu placement**: Hide **Mailboxes** from the main menu, turn off the dedicated workspace sidebar, or enable the header shortcut button in the application's menu configuration without modifying plugin source code.
- **Customize built-in pages**: When **Mail settings** or **Mail administration** needs custom tabs or layout changes, the Agent can take over specific page units via `nocobase plugin eject`.

## Related documentation

- Personal inbox workflows, composing, and `@domain` filtering: [Mail workspace](workspace.md)
- Cross-member search and permitted batch handling: [Team mailboxes](team.md)
- Connecting accounts, signatures, templates, labels, and personal activity: [Mail settings](accounts.md)
- Configuring providers, runtime parameters, and global logs: [Providers and administration](admin.md)
- One-way system invitations, password resets, and multi-channel alerts: [Notifications](../notifications.md)
- Developer guide for Mail extension points, custom providers, and APIs: [Develop › Mail](../../../core/using-plugins/notifications/mail.md), [Develop › Mail and mailbox sync](../../../develop/app/capabilities/mail.md)
