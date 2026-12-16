---
title: Build apps with a local Agent
metaDescription: Understand how a local Coding Agent works with the NocoBase 3 interface, and learn how to request features and verify tables, pages, permissions, and built-in capabilities in the UI.
---

Use a local Coding Agent (such as Codex, Claude Code, Antigravity, DeepSeek Harness, or OpenCode) inside your application repository to build tables, pages, APIs, and plugin integrations. For how local Agents compare with online Agents and the business CLI, see [Overview](overview.md).

## Raise requests, confirm plans, and iterate

After creating and starting your app (see [Create and start an app](../start/create-and-start.md)), open a new Coding Agent session in the project root directory. It automatically reads `AGENTS.md` and the synced `.agents/skills/` to follow the application's architecture.

Follow a simple four-step loop:

1. **Describe business goals and rules in plain language**: state who uses the feature, what data it stores, what actions it supports, and who can see what. For example:

   ```prompt
   Add a purchase order feature with order number, item, applicant, amount, and status.
   Applicants can create and view only their own orders; reviewers can view all pending orders and approve or reject them.
   After a decision, notify the applicant in the inbox with a link to the order.
   Give me a design plan first and change code only after I confirm.
   ```

2. **Confirm the plan before edits**: review the proposed pages, fields, and permission boundaries before letting the Agent implement them.
3. **Verify in the running app**: in addition to the Agent's automated tests, sign in with accounts assigned to different roles and test key actions yourself. If something is wrong, send back the exact account, steps, observed result, and expected behavior.
4. **Save recurring conventions**: ask the Agent to record ongoing project rules (such as timezone or numbering rules) under `.agents/rules/` and index them in `AGENTS.md` so future sessions follow them automatically.

For reusable templates covering design, review, handoff, upgrades, and deployment, see [Common prompts](prompts.md).

## Verify and govern results in the app interface

Changes built by a local Agent connect directly to the built-in administration pages, so you can inspect and manage them in the UI:

### Tables and Database Explorer checks

When a local Agent creates or updates tables, it writes migrations under `database/main/migrations/` and applies them on startup. Open **System settings › System › Database** (`/settings/database-explorer`) to check:

- Your new business table (such as `purchaseOrders`) appears in the table list alongside the built-in system tables, confirming the migration ran cleanly.
- Switching between **Logical definition** and **Physical structure** shows the expected table name, column types, defaults, nullability, and unique indexes.

![Inspecting the new purchaseOrders table schema, primary key, unique index, and default status in System settings › Database](/assets/manual/agent/database-explorer.png)

### Pages, main menu, and page permissions

Business pages registered in `client/routes.ts` appear in the left **main menu**, while administration screens join the matching category under **System settings** (`/settings`).

![The Purchase orders page mounted in the left main menu with search, status filter, creation button, and order list](/assets/manual/agent/purchase-orders-page.png)

Open **System settings › Accounts & permissions › Roles & permissions** and check each role's **Page access** tab to control who can see and open each page. Pages without permission are hidden from navigation automatically.

![Checking Purchase orders under Page access for the Purchase applicant role in Roles & permissions](/assets/manual/agent/page-permissions.png)

### APIs, action permissions, and row-level data rules

Once the local Agent declares business objects, routes, and authorization policies on the server, the **Business operations** tab in **Roles & permissions** lists each business action (such as View, Create, Approve, or Reject) together with its data scope:

- **Action permissions**: control which API operations a role may call, highlighting sensitive actions automatically.
- **Row-level data rules**: narrow which records a role can see or act on (such as own purchase orders, pending purchase orders, or custom conditions).

![Checking View, Approve, and Reject permissions with the Pending purchase orders row-level scope on the Purchase reviewer role](/assets/manual/agent/action-permissions.png)

After updating rules, sign in as an ordinary user with that role to verify both UI controls and actual list visibility (see [Roles & permissions](../foundation/roles-and-permissions.md)). For example, signing in as applicant `Alice Chen` hides **System settings**, shows only her own three orders (none of `Bob Lin`'s), keeps **New purchase order** available, and omits approval actions:

![Live check signed in as applicant Alice Chen, showing only her own orders with no System settings or approval actions](/assets/manual/agent/applicant-view.png)

### Reusing built-in capabilities

When a feature needs common building blocks such as notifications, the local Agent follows the synced Skills to connect NocoBase's built-in capabilities instead of rebuilding tables and UI from scratch. Once wired in, they appear in **System settings** for centralized administration and reuse member-facing surfaces such as the inbox.

Using the purchase order approval notification as an example, verify it in two steps:

1. **Admin registration check**: open **System settings › Communications › Notifications › Notification kinds** and confirm `Purchase order reviewed` is registered with its delivery policy (`In-app messages: Always`) and recent count:

   ![Verifying the registered Purchase order reviewed notification kind, channel policy, and delivery count under System settings › Notifications](/assets/manual/agent/notification-kinds.png)

2. **End-user delivery check**: have reviewer `Carol Wu` approve an order, then sign in as applicant `Alice Chen` and open **Inbox** (`/inbox`) to confirm the unread notification arrives and links straight to the order:

   ![Applicant Alice Chen receiving the in-app approval notification in Inbox with a direct link to the reviewed purchase order](/assets/manual/agent/inbox-notification.png)

File storage, scheduled jobs, and optional plugins follow the same integration pattern—see [Connect built-in capabilities with an Agent](built-in-capabilities.md) for how to request and verify each capability.

## Next steps

- Wire notifications, files, schedules, and plugins into business features: [Connect built-in capabilities with an Agent](built-in-capabilities.md)
- Bookmark ready-to-use prompt templates: [Common prompts](prompts.md)
- Configure and use in-app online Agents: [Online Agent](online-agent.md)
