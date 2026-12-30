---
title: Mail
metaDescription: Connect Gmail, Microsoft 365, or any IMAP/SMTP mailbox in NocoBase with scheduled sends, separate sends, to-do flags, private notes and labels, signatures and record templates, Team mailboxes, and agent-drafted replies.
---

**Mail** lets members connect **Gmail / Google Workspace**, **Microsoft 365**, or any **IMAP / SMTP** work mailbox inside the app, manage multiple accounts in one workspace, and display customer threads directly beside orders and accounts. Authorized leads can also inspect team-wide customer history read-only in **Team mailboxes**. One-way system alerts (invitations, password resets, business alerts) are handled separately by [Notifications](notifications.md).

- **Personal workspace**: **Mailboxes** (`/main/mailboxes`)
- **Team mailboxes**: **Team mailboxes** (`/main/mailboxes/team`)
- **Account settings**: **Mail settings** (`/main/mailboxes/accounts`)
- **Admin management**: **System settings › Mailboxes** (`/main/settings/mail`)

## Core capabilities

| Capability | What it does |
| --- | --- |
| **Multiple providers & accounts** | Connect **Gmail / Google Workspace**, **Microsoft 365**, or any **IMAP / SMTP** server; bind multiple mailboxes per user and switch sender accounts or aliases in one inbox |
| **Resumable sync & real-time push** | Sync checkpoints commit per page so restarts resume cleanly without duplicates or gaps; Gmail and Microsoft 365 support webhook push for instant delivery |
| **Scheduled, separate & idempotent sends** | Schedule server-side delivery (cancellable before dispatch), **Send separately** to up to `100` recipients who cannot see one another, and guard every send with an idempotency key so retries never send twice |
| **Signatures & record templates** | Save reusable signatures and templates with field placeholders (such as `{{record.customer.name}}`) ready to launch from customer or order pages |
| **To-do flags, private notes & labels** | Flag follow-ups as **to-dos**, attach **private notes**, and organize with color labels stored strictly locally—never synced back to mail servers or shown in Team mailboxes |
| **Linked records & `@domain` filtering** | Filter exact addresses or `@domain` to pull every customer thread straight into customer and order detail pages |
| **Team mailboxes & agent drafting** | Let leads review team customer threads read-only (surviving offboarding) and let [business agents](business-agents.md) draft replies from order and stock context for the owner to review and send |

## Personal workspace

Once an administrator configures a mail provider and a member connects an account under **Mail settings**, they manage everyday email in one unified workspace:

![Mail workspace: 1 compose and account switcher, 2 team mail and settings entries, 3 search and @domain filter, 4 thread detail and quick reply](https://static-docs.nocobase.com/v3/manual/foundation/mail-workspace-v2.webp)

1. **Compose & account switcher**: Aggregate inboxes and folders across connected accounts; switch accounts or aliases, auto-save local drafts, apply signatures and templates, and trigger **Scheduled send** or **Send separately**.
2. **Team mail & settings entries**: Jump to **Team mailboxes**, **Mail settings** (accounts, signatures, templates, labels, activity), and **Mail management** according to permissions without losing an open compose draft.
3. **Search & `@domain` filter**: Filter by exact email address or `@domain` (such as `@acme-corp.example`) to list every synced thread with a customer without false matches from body mentions.
4. **Thread view & private triage**: Read multi-message threads, reply or forward, and mark follow-ups as **to-dos**, add **private notes**, or tag with color labels. (IMAP background sync fetches bodies up to `2 MiB` and loads larger messages on demand up to `16 MiB`; IMAP does not support remote draft sync or cross-folder moves.)

## Team mailboxes and privacy boundaries

**Team mailboxes** (`/main/mailboxes/team`) aggregates synced messages across members—including disabled (not yet removed) accounts for smooth handovers:

- **Read-only by default**: Opening a thread never marks it read for the owner and offers no reply/forward actions; filter by member, account, address, or `@domain` and download attachments.
- **Private items stay private**: Personal notes, to-dos, local labels, and unsynced folders never appear in Team mailboxes.
- **Permissioned bulk triage**: Read-only access (`mail.team` View) can also be granted to business agents to summarize customer history. Bulk mark read, star, and archive appear only when `mail.team` **Process** is granted.

## Connecting accounts and personal settings

Under **Mail settings** (`/main/mailboxes/accounts`), members manage their own accounts, signatures, templates, labels, and delivery/sync activity:

- **Connect an account**: Pick an enabled provider, set the required initial sync start date, complete OAuth or enter IMAP / SMTP credentials, and choose **All folders** or **Selected folders**.
- **Disable vs. remove**: **Disable** pauses sync and hides the mailbox from the personal workspace while keeping synced history in Team mailboxes. **Remove** deletes local copies and credentials from the app without touching messages on the mail server.
- **Activity troubleshooting**: Inspect individual, scheduled, and separate-send batches under **Activity**, retry failed sends, or cancel queued items. For **unknown** outcomes, check the source mailbox's Sent folder before retrying.

## Providers and admin settings

Administrators configure providers, global sync parameters, and site-wide account/sync/send logs under **System settings › Mailboxes** (`/main/settings/mail`). **Admin screens show connection health and metadata only—never email subjects, bodies, or raw secrets.**

![System settings › Mailboxes showing configured providers, status, and connected account counts](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

- **Mail providers**: Add **Gmail / Google Workspace** (OAuth + optional Pub/Sub push), **Microsoft 365** (Entra OAuth + tenant), or **IMAP / SMTP** (TLS verification and sent-copy handling). Credentials are encrypted with `secrets.keys`, or declared in `config.yml`.
- **Runtime configuration**: Tune automatic sync interval (default `5` min), batch size (default `100`), log retention (default `90` days), and **Real-time mail push** (requires public HTTPS webhook and secret for Gmail / Microsoft 365). Multi-instance [cluster deployments](../operations/cluster/overview.md) should use a shared Redis queue (`MAIL_JOBS`).
- **Permission isolation**: [Roles & permissions](roles-and-permissions.md) separates `mail.workspace` (use / send), `mail.team` (view / process), `mail.admin` (view / manage jobs), and `mail.settings` (edit providers and runtime config—sensitive). Operational admin access is isolated from reading cross-member email content.

## Ask your Coding Agent to embed mail in business pages

```prompt
Add a "Customer emails" section to Customer and Order detail pages showing the current member's synced threads matching the customer's company domain, with a button to compose using a template prefilled with order and customer fields. Keep other colleagues' mailboxes private.
```

## Related docs

- System invitations, password resets, and event alerts: [Notifications](notifications.md)
- Assign personal, team, and admin mail permissions: [Roles & permissions](roles-and-permissions.md)
- Multi-instance queues and locked config: [Configuration](../operations/configuration.md) · [Cluster deployment](../operations/cluster/overview.md)
- Developer reference: [Develop › Service tokens](../../develop/reference/service-tokens.md)
