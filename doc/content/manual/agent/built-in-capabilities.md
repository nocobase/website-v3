---
title: Reuse built-in capabilities with Agents
metaDescription: Dissect the Customer Support Tickets module to see how NocoBase 3 separates responsibilities—Agents write only business logic while everything else reuses the application foundation—with a three-layer inventory, System settings verification signals, and customization boundaries.
---

Across the previous three guides, a few short, business-focused prompts produced a complete **Customer Support Tickets** module with list and detail screens, row-level permissions, inbox alerts, [Online Agents](online-agent.md), and an [Application CLI](app-cli.md).

At first glance, it can look as if the AI wrote login flows, a permission engine, an inbox, an AI chat panel, and a CLI distribution pipeline from scratch. **The exact opposite is true.** When an Agent tries to vibe-code an entire enterprise app from zero, over 70% of its effort goes into non-business plumbing—bloating the codebase, drifting in style across sessions, and leaving subtle security gaps.

In NocoBase 3, the speed and reliability come from one clear division of labor: **Agents write only your business logic; every shared enterprise capability reuses the application foundation**.

## The division of labor: Agents write business logic, the foundation handles the rest

Dissecting the Support Tickets module built across the previous three guides (plus attachments and scheduled SLA checks below) shows what the Agent actually authored versus what came directly from the foundation:

| What works in Support Tickets | What an Agent would have to build from scratch | What the Agent actually wrote in NocoBase 3 | Built-in foundation reused |
| --- | --- | --- | --- |
| Ticket list with search, filters, forms, and i18n | Admin shell, navigation routing, table/form primitives, duplicate-submit guards, localization framework | Ticket table migration + business fields, pages, and route entries | App shell, UI Library, and database foundation |
| `Maya Lin` sees only her 3 tickets and cannot close them | Sign-in UI, sessions, user/role admin pages, RBAC + SQL row-filtering engine | Declared ticket actions (with `Close ticket` marked `humanOnly`) and the `Own assigned tickets` scope | Users, authentication, and authorization foundation |
| Assignee gets an inbox alert when a lead closes a ticket | Notification tables, unread polling, inbox UI, email/IM channels, and retry workers | Registered the ticket-closed template + one `notify()` call on close | Notifications & inbox foundation |
| `Ask Agent` on detail pages, AI form drafting, team Skills | Chat panel, model SDK wrappers, tool permission enforcement, prompt versioning, token metering | Attached current-ticket context on the detail page and a draft proposal card on the new page | Online AI foundation |
| External Agents query tickets via `nocobase-app` | Standalone CLI project, OAuth device login, token storage, binary distribution, self-updates | Added `cliRoute` metadata to ticket endpoints and a brief business Skill section | Application CLI & API keys foundation |
| Diagnostic attachments + hourly SLA watchdog | File upload, S3 adapters, preview modal, cron scheduler, lock/retry logic, job admin page | `supportTicketFiles` table, permission-checked file route wrapper, overdue high-priority ticket query | File storage foundation + schedules foundation |

The result: **your business code stays lean, readable, and easy to evolve**, while the foundation is maintained and upgraded by NocoBase—and every module shares one System settings surface and one security boundary.

## What built-in foundations you reuse

Following the lifecycle of a real application, the foundation capabilities an Agent reuses fall into three layers—from what works automatically on day one, to what you wire as business needs grow, to optional plugins and platform capabilities.

### Layer 1: Reused automatically as you build

Whenever a local Agent creates tables, pages, and endpoints following project conventions, these foundations are already working underneath without asking the Agent to build them:

- **Application shell, UI Library, and interaction guards**: main navigation, System settings, Personal settings (`/me`), automatic menu registration, light/dark themes and localization (`i18n`), standard business components (tables, forms, badges, previews), plus duplicate-submission and idempotency protection.
- **Database and migrations ([Database](../foundation/database.md))**: multi-database support (SQLite, PostgreSQL, MySQL, and more), schema migration tracking, standardized repository filtering, and **System settings › Database** exploration.
- **Users, authentication, and API keys ([Users](../foundation/users.md) · [Authentication](../foundation/authentication.md) · [API keys](../foundation/api-keys.md))**: user directory, password/SSO/device login, session management, `/me` self-service settings, and action-scoped API keys.
- **Roles and row-level authorization ([Roles & permissions](../foundation/roles-and-permissions.md))**: page access, business operations, row-level scopes (such as `Own assigned tickets`), `humanOnly` guardrails, and the administration UI—shared identically across the web UI, Online Agents, and the Application CLI.
- **Audit logs ([Audit logs](../foundation/audit-logs.md), Enterprise)**: centralized audit trail of sensitive actions and changes so business modules do not invent ad-hoc log tables.

### Layer 2: Wired on demand as business requirements expand

When a module needs alerts, file attachments, recurring checks, structured lifecycles, or AI collaboration, the Agent writes only business rules and declarative wiring—immediately unlocking both user-facing UX and System settings governance:

- **Notifications and inbox ([Notifications](../foundation/notifications.md))**: notification kind catalog, top-bar unread indicator and `/inbox`, multi-channel delivery (email, SMS, Feishu, DingTalk, Web Push) with retries; business code only registers templates and triggers sends (as with ticket-closed alerts in [Build apps with a local Agent](local-agent.md#reusing-built-in-notifications)).
- **File storage and in-app previews ([File storage](../foundation/file-storage.md))**: local disk and S3/OSS storage abstraction, authenticated streaming upload/download, built-in previews for images, text logs, PDFs, and Office files, plus per-feature usage reporting in System settings.
- **Schedules ([Schedules](../foundation/schedules.md))**: cron execution, run history and status visibility, multi-instance coordination, and administrator pause/resume controls.
- **Record lifecycles**: for records with fixed developer-defined stages (tickets, orders, contracts), reuse the built-in lifecycle state machine for allowed transitions, process diagrams, and controlled admin recovery.
- **Online AI foundation ([Agents](../foundation/agents/overview.md))**: model providers, shared runtimes, right-side chat panel and `/chat`, permission-filtered tools and confirmation cards, versioned business Skills, and token usage metering (see [Online Agents](online-agent.md)).
- **Application CLI foundation ([Application CLI](app-cli.md))**: account-menu onboarding wizard, short-lived download tokens, bundled CLI packaging and self-update, live command discovery (`GET /api/cli/manifest`), and offline Skill sync.

### Layer 3: Enabled as your system scales (optional plugins and platform capabilities)

As requirements grow further, you still avoid asking Agents to build shared systems from scratch—enable optional plugins or platform foundations instead:

- **Optional capability plugins ([Plugins](../foundation/plugins.md))**: once enabled and synced via Skills, Agents can wire them straight into existing modules:
  - **[Knowledge](../foundation/knowledge.md)**: index runbooks and product FAQs with permission boundaries so Online Agents cite verified docs before drafting replies;
  - **[Mailboxes](../foundation/mail/overview.md)**: connect a `support@` team mailbox so customer emails automatically open tickets, save attachments into file storage, and trigger AI triage;
  - **Common business extensions**: approval workflows (commercial), personal table views (`table-views`), DOCX/PDF template printing (`template-print`), verification codes and step-up checks (`verification`), and realtime updates.
- **Operations and platform foundations**: [Configuration](../operations/configuration.md), [Deployment](../operations/deployment/overview.md), [Cluster](../operations/cluster/overview.md) (Redis caching, queues, and concurrency), plus [Multi-portal](../platform/multi-portal.md), [Multi-app](../platform/multi-app.md), and [Multi-tenant](../platform/multi-tenant.md) architectures—cleanly decoupled from your business code so scaling out never forces a business rewrite.

## Two concrete slices: seeing the split in action

Two real extensions on Customer Support Tickets show what "Agent writes business logic, foundation delivers the rest" looks like in practice—and how to verify it directly in the UI.

### Slice 1: Diagnostic attachments and previews (file storage + permissions + UI + CLI)

Support agents need to attach screenshots and logs to a ticket, restricted strictly to people allowed to view that ticket. The prompt describes only business intent:

```prompt
Add file attachments to Customer Support Tickets: create a supportTicketFiles table and register it under File storage as "Support ticket attachments";
let users with update permission upload, remove, and preview files on the ticket detail page;
enforce the ticket's row-level permissions on all attachment routes, and expose attachment listing as the Application CLI command `support-tickets attachments <id>`.
```

- **What the Agent wrote**: the `supportTicketFiles` migration, thin upload/download route handlers enforcing `supportTickets/view`, mounting the built-in `FileList` component on the detail page, and adding `cliRoute` metadata to the list endpoint.
- **What the foundation delivered**: local/S3 disk abstraction (switching to S3/OSS later requires only a configuration change and restart, zero business code edits), authenticated streaming, thumbnail cards with in-place previews for images/logs/PDFs/Office docs, centralized storage metrics, and live CLI discovery for `nocobase-app support-tickets attachments TK-2026-0001` (unauthorized colleague `Liam Park` still receives `404` across both UI and CLI).

Signed in as `Maya Lin`, ticket `TK-2026-0001` renders thumbnails, file entries, and in-place preview right alongside **Ask Agent**:

![Support agent Maya Lin viewing the Attachments card on TK-2026-0001 with an uploaded error trace thumbnail, log file chip, and Upload file button](/assets/manual/agent/capability-ticket-attachments.png)

Switching to an administrator under **System settings › System › File storage › Features**, `Support ticket attachments` is automatically listed alongside `Chat attachments` with its disk, download protection policy, and live storage count:

![Verifying Support ticket attachments in System settings › File storage › Features with its file table, disk, authenticated download policy, and live storage count](/assets/manual/agent/capability-file-storage.png)

### Slice 2: Hourly SLA watchdog (schedules + notifications)

Support leads want an hourly check for open urgent or high-priority tickets that sends an inbox summary and can be monitored or paused from admin settings:

```prompt
Add an hourly UTC SLA check schedule (`support-tickets.sla-watch`) for Customer Support Tickets:
scan tickets in `open` or `in_progress` status with `urgent` or `high` priority;
register a `Support ticket SLA alert` notification kind (in-app required) and send an inbox summary with the count and ticket numbers to support lead Nora Chen linking to Support tickets.
```

- **What the Agent wrote**: the query filtering open urgent/high tickets, registration of the `support-tickets.sla-watch` target and schedule, and the `Support ticket SLA alert` notification template.
- **What the foundation delivered**: cron scheduling and multi-instance coordination, persisted run outcomes, an admin pause/resume toggle, unified listing alongside ticket-closed notifications in the notification directory, and clickable inbox delivery straight into Online Agent triage or CLI follow-up.

Under **System settings › Workflows & automation › Schedules**, the schedule appears with its cron expression, latest run result (`Succeeded`), cumulative totals, and enable toggle:

![Verifying Support ticket SLA check under System settings › Schedules with its hourly rule, latest succeeded run, run totals, and enable toggle](/assets/manual/agent/capability-schedules.png)

## How to ensure Agents reuse the foundation instead of reinventing it

### 1. Why Agents get it right by default

1. **Package-synced Plugin Skills**: every foundation package ships a Skill that `pnpm install` (or `pnpm nocobase skills sync` after enabling a plugin) syncs into `.agents/skills/`. Skills document both the integration contracts and hard guardrails—forbidding hand-rolled auth systems, custom notification tables, raw disk uploads, or sending verification codes through ordinary notifications.
2. **Declarative registration into System settings**: wiring through standard registries automatically populates System settings, Online Agents, and the Application CLI without hand-coding companion admin pages.
3. **Automated safety checks**: built-in checks (`pnpm nocobase authorization check`, UI lint, and config validation) catch code that bypasses foundation contracts before delivery.

### 2. Quick verification signals in System settings

You do not need to read every line of code to tell whether an Agent **truly reused the foundation** or **quietly built a lookalike workaround**. Check **System settings**:

| Capability in your feature | Sign of real foundation reuse (visible & manageable in System settings) | Warning sign of a hand-rolled workaround |
| --- | --- | --- |
| **Permissions & scopes** | Page and business actions appear in **Roles & permissions**, and non-admin test accounts are enforced on both UI and API | Only hides UI buttons; no matching business operations exist under role settings |
| **Notifications** | Kind and delivery metrics appear in **Notifications › Notification kinds**, and messages land in the top-bar **Inbox** | Created a custom messages table and standalone popup absent from Notifications |
| **File attachments** | Feature row, storage disk, download policy, and live size appear in **File storage › Features** | Writes files straight to `public/` or raw disk paths invisible to File storage |
| **Scheduled checks** | Schedule rule, run history, and enable switch appear in **Schedules** | Runs an invisible `setInterval` or background script that admins cannot inspect or pause |

If a feature appears to work on screen but cannot be seen or governed in System settings, send it back to the local Agent and ask it to replace the custom implementation with the built-in foundation. In day-to-day prompts, stick to business rules; when using a newly enabled optional plugin (such as Knowledge, Mailboxes, or Approval), naming that capability in your prompt helps the Agent load the right Skill immediately.

## Reuse boundaries: foundation, business code, or `eject`

1. **Cross-module, admin-visible, configurable, or auditable → always reuse the foundation**: never let an Agent reinvent authentication, roles and scopes, notifications, file storage, admin-visible schedules, Online AI, or the Application CLI.
2. **Domain-specific logic or purely internal background jobs → write in application business code**: business tables, validation rules, and tailored UI belong in your app source; internal technical cleanup jobs that admins should never manage belong on the app's internal job executor rather than cluttering **Schedules**.
3. **Deep customization of a plugin's built-in page or API route → use `plugin eject`**: never edit files under `node_modules`. Have the local Agent run `pnpm nocobase plugin eject <plugin> --list` to inspect ejectable units and copy the target page or route into your Git-tracked source tree.

## Next steps

- Keep prompt templates handy for requirements, send-backs, and cross-model reviews: [Common prompts](prompts.md)
- Explore administration and configuration for each foundation module: [Users](../foundation/users.md), [Roles & permissions](../foundation/roles-and-permissions.md), [Notifications](../foundation/notifications.md), [File storage](../foundation/file-storage.md), [Schedules](../foundation/schedules.md), [Agents](../foundation/agents/overview.md)
