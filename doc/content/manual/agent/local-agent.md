---
title: Build apps with a local Agent
metaDescription: Walk through building a Customer Support Tickets module with a local Coding Agent, then verifying tables, menus, role and row-level permissions, and inbox notifications in the UI.
---

Use a local Coding Agent (such as Codex, Claude Code, Antigravity, DeepSeek Harness, or OpenCode) inside your application repository to build tables, pages, APIs, and plugin integrations. For how local Agents compare with online Agents and the business CLI, see [Overview](overview.md).

This guide series uses one continuous scenario—**Customer Support Tickets**—to show how to build the module with a local Agent, bring [Online Agents](online-agent.md) into daily triage, expose the same module through the [Application CLI](app-cli.md), and layer on more [built-in capabilities](built-in-capabilities.md).

## Raise requests, confirm plans, and iterate

After creating and starting your app (see [Create and start an app](../start/create-and-start.md)), open a new Coding Agent session in the project root directory. It automatically reads `AGENTS.md` and the synced `.agents/skills/` to follow the application's architecture.

Follow a simple four-step loop:

1. **Describe business goals and rules in plain language**: state who uses the feature, what data it stores, what actions it supports, and who can see what. For example:

   ```prompt
   Add a Customer Support Tickets feature with ticket number, subject, customer name, priority, status, assignee, issue description, and triage notes.
   Support agents can create tickets and view or update only tickets assigned to themselves; support leads can view all team tickets and close a ticket after customer confirmation.
   Mark closing a ticket as a sensitive action, and send an in-app inbox notification with a link to the ticket to the assignee when a lead closes it.
   Give me a design plan first and change code only after I confirm.
   ```

2. **Confirm the plan before edits**: review the proposed pages, fields, and permission boundaries before letting the Agent implement them.
3. **Verify in the running app**: in addition to the Agent's automated tests, sign in with accounts assigned to different roles and test key actions yourself. If something is wrong, send back the exact account, steps, observed result, and expected behavior.
4. **Save recurring conventions**: ask the Agent to record ongoing project rules (such as ticket numbering or triage SLA rules) under `.agents/rules/` and index them in `AGENTS.md` so future sessions follow them automatically.

For reusable templates covering design, review, handoff, upgrades, and deployment, see [Common prompts](prompts.md).

## Verify and govern results in the app interface

Changes built by a local Agent connect directly to the built-in administration pages, so you can inspect and manage the Support Tickets module right in the UI:

### Tables and Database Explorer checks

When a local Agent creates or updates tables, it writes migrations under `database/main/migrations/` and applies them on startup. Open **System settings › System › Database** (`/settings/database-explorer`) to check:

- Your new `supportTickets` table appears in the table list alongside the built-in system tables, confirming the migration ran cleanly.
- Switching between **Logical definition** and **Physical structure** shows the expected table name, column types, defaults (`priority = 'medium'`, `status = 'open'`), nullability, primary key `id`, and unique index on `ticketNo`.

![Inspecting the new supportTickets table schema, primary key, unique index, and default values in System settings › Database](/assets/manual/agent/database-explorer.png)

### Pages, main menu, and page permissions

Business pages registered in `client/routes.ts` appear automatically in the left **main menu**—here **Support tickets** includes search, status and priority filters, ticket creation, and detail navigation—while administration screens join the matching category under **System settings** (`/settings`).

![The Support tickets page mounted in the left main menu with search, status and priority filters, New ticket button, and ticket list](/assets/manual/agent/support-tickets-page.png)

Open **System settings › Accounts & permissions › Roles & permissions** and check each role's **Page access** tab to control who can see and open each page. Pages without permission are hidden from navigation automatically.

![Checking Support tickets under Page access for the Support agent role in Roles & permissions](/assets/manual/agent/page-permissions.png)

### APIs, action permissions, and row-level data rules

Once the local Agent declares business objects, routes, and authorization policies on the server, the **Business operations** tab in **Roles & permissions** lists each Support Tickets action (`View`, `Create`, `Update triage notes`, `Close ticket`) together with its data scope:

- **Action permissions**: control which API operations a role may call, highlighting high-risk actions such as `Close ticket` with a `Sensitive` badge automatically.
- **Row-level data rules**: narrow which records a role can see or act on (`All Records`, `Own assigned tickets`, `Active tickets`, or custom filter rules).

![Checking View, Create, Update triage notes, and sensitive Close ticket permissions with their data scopes on the Support lead role](/assets/manual/agent/action-permissions.png)

After updating rules, sign in as an ordinary user with that role to verify both UI controls and actual list visibility (see [Roles & permissions](../foundation/roles-and-permissions.md)). For example, signing in as support agent `Maya Lin` (`support-agent`) hides **System settings**, returns only her own three assigned tickets (`TK-2026-0001`, `TK-2026-0002`, `TK-2026-0005`) with none of colleague `Liam Park`'s tickets, keeps **New ticket** available, and omits ticket closure:

![Live check signed in as support agent Maya Lin, showing only her three assigned tickets with no System settings or close action](/assets/manual/agent/support-agent-view.png)

### Reusing built-in notifications

When a feature needs event alerts, the local Agent follows the synced `nocobase-app-plugin-notification` Skill to connect NocoBase's built-in notification foundation instead of rebuilding tables and an inbox UI from scratch. Once wired in, alerts appear in **System settings** for centralized administration and deliver straight to the header inbox.

Verify the ticket-closed notification in two steps:

1. **Admin registration check**: open **System settings › Communications › Notifications › Notification templates** and confirm `Support ticket closed` is listed under `Customer support` with its delivery policy (`In-app messages: Always`) and 7-day send count:

   ![Verifying the registered Support ticket closed notification kind, channel policy, and send count under System settings › Notifications](/assets/manual/agent/notification-kinds.png)

2. **End-user delivery check**: have support lead `Nora Chen` close ticket `TK-2026-0005`, then sign in as assignee `Maya Lin` and open **Inbox** (`/inbox`) to confirm the unread notification arrives and links straight to the ticket:

   ![Support agent Maya Lin receiving the in-app notification in Inbox after lead Nora Chen closed TK-2026-0005, with a direct link to the ticket](/assets/manual/agent/inbox-notification.png)

Beyond notifications, this Support Tickets module reuses the app shell, authorization, file storage, schedules, and optional plugins—see [Reuse built-in capabilities with Agents](built-in-capabilities.md).

## Next steps

- Bring in-app AI triage and form drafting into Support Tickets: [Online Agent](online-agent.md)
- Expose Support Tickets commands to terminals and external Coding Agents: [Application CLI](app-cli.md)
- See how Agents write only business logic while everything else reuses the foundation: [Reuse built-in capabilities with Agents](built-in-capabilities.md)
- Bookmark ready-to-use prompt templates: [Common prompts](prompts.md)
