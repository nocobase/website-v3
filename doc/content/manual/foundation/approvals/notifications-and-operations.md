---
title: Notifications, hooks & operations
metaDescription: "Operate NocoBase 3 Approvals at scale: 8 notification events with 3-tier overrides, pre-submit validation and reliable external database writeback, personal delegation, bulk task handover, approver replacement, and permissions/audit."
---

Once approvals are live, day-to-day reliability comes down to three things: delivering accurate notifications without leaking private fields, syncing results cleanly with internal tables and external systems, and keeping tasks moving when people go on leave or change roles.

## Approval notifications and 3-tier overrides

Approvals builds directly on your app's [Notifications](../notifications.md) channels (in-app inbox, email, browser push, and connected external providers). Open the **Notifications** tab on any flow to manage all 8 built-in events in one place:

![Flow Notifications tab listing all 8 built-in approval events, recipients, delivery channel toggles, and template source](https://static-docs.nocobase.com/v3/manual/foundation/approvals-notifications-v2.webp)

### Eight built-in notification events

| Event | Trigger | Recipients |
| --- | --- | --- |
| **New task** | A task arrives at a step waiting for action | Step assignees |
| **Needs a handler** | Dynamic routing finds no active user and falls back to the admin queue | Approval administrators |
| **Copied to you** | Flow passes a CC step and creates a copy record | CC recipients |
| **Approved** | The request finishes as approved | Applicant |
| **Rejected** | The request finishes as rejected | Applicant |
| **Returned for revision** | A step returns the request for edits | Applicant |
| **Terminated by admin** | An administrator force-closes the request | Applicant |
| **Reminder** | Applicant or administrator sends a reminder | Current pending assignees |

*(Self-initiated withdrawals and cancellations do not send notifications by default to avoid noise.)*

### Three-tier overrides, channel defaults, and field privacy

- **Three-tier cascade**: **App-wide default templates** (Settings › Notifications › Notification types—customizable per language in both Community and Pro) → **Flow-level override** (Pro) → **Step-level override** (Pro, allowing per-step channel toggles, muting, or custom copy).
- **CC disables email by default**: In-app, email, and browser push are enabled by default, except **CC turns email off** to avoid inbox fatigue (you can opt in per flow or step if needed).
- **Per-recipient locale and field visibility**: Every message renders in each recipient's preferred language and can reference request title, link, applicant, comment, and form values. The server checks that recipient's field permissions at that step so **hidden fields never leak into notifications**.

## Business hooks and external writeback

Real approvals rarely stop at "form approved"—they check budgets or inventory before submission and update orders or external ERPs afterward. Built-in **event hooks** cover submission, step transitions, and final completion (Pro adds the online **Events** view inside the designer; Community runs hooks shipped from Git):

![Flow designer Events view listing hooks by lifecycle stage, trigger conditions, affected external tables, and hook logic](https://static-docs.nocobase.com/v3/manual/foundation/approvals-events.webp)

- **Pre-submit validation (including resubmission)**: Validate business prerequisites the moment someone submits or resubmits—for example confirming an ERP order exists, leave balance is sufficient, or budget is within limit—and block submission with field-level error messages when checks fail.
- **Quota reservation and release**: Ideal for leave balances, budgets, or stock holds—reserve the amount after submission, keep the reservation intact if the applicant **withdraws** to edit or is **returned**, update the difference on resubmission, and release it only when the request finally ends as **canceled, rejected, or terminated**.
- **Step and completion sync**: Automatically update local business tables when entering/leaving a step or when the whole request finishes.
- **Reliable external database writeback (Pro)**: When updating external ERP or finance databases, writeback instructions are recorded atomically alongside the approval outcome and delivered asynchronously with deduplication. If the external database is temporarily unreachable, the approval still succeeds—administrators can inspect the error on the request timeline and click **Retry external sync**.
- **Pre-activation data impact review**: Before activating a candidate version, the console lists every internal and external table read or written by its hooks so administrators can review the blast radius.

## Delegation, handover, and replacement (Pro)

### Personal approval delegation

Before heading out on leave or travel, any member can open **Approval delegation** in the approval center sidebar to set up automatic coverage without involving an admin:

![Approval delegation page under the approval center sidebar with My delegations, Covering for others, and Delegated approvals tabs](https://static-docs.nocobase.com/v3/manual/foundation/approvals-delegations-v2.webp)

- **My delegations**: Set start/end times (in your timezone), delegate, and applicable flows; edit, end early, or cancel upcoming rules anytime. **Only tasks arriving during the active window are delegated**—tasks already in your inbox stay yours, and steps that forbid delegation remain personal.
- **Covering for others**: See which colleagues delegated approvals to you and for what dates.
- **Delegated approvals**: Track every request routed to your delegate. You always keep read access; once a delegation ends, you can **recall** any untouched task with one click; if a delegate leaves or is deactivated mid-flight, the sidebar and top-bar badges alert you to assign a replacement immediately.

### Bulk task handover on offboarding

When someone leaves or switches roles, administrators use **Task handover** under Approval management to move all open tasks smoothly to a successor:

![Task handover screen selecting outgoing user, successor, and optional flow scope, warning about active delegations and previewing main tasks to transfer](https://static-docs.nocobase.com/v3/manual/foundation/approvals-delegate.webp)

- **Preview before transferring**: Lists all main tasks and added-signer tasks that will move, alongside any **skipped tasks and exact reasons** (such as step candidate restrictions or the successor already holding a seat). If the outgoing user still has active or upcoming delegations, the screen flags them first.
- **Batched transfer and CC boundary**: Transfers up to the **200 oldest** open tasks per run and can be repeated until clear. **CC records stay with the original user** and are never transferred.

### Bulk approver replacement and unassigned queue

- **Replace approver in bulk**: When roles change, admins can replace a named approver across flow configurations in one place instead of hunting version by version.
- **Needs a handler queue**: Tasks whose dynamic routing resolves to zero active users (under Pro's default admin-queue policy) collect in one administrator queue for manual assignment.

## Permissions and audit trail

Under [Roles & permissions](../roles-and-permissions.md), approval admin access splits cleanly into two independent resource groups:

| Permission group | Scope | Recommended audience |
| --- | --- | --- |
| **Approval flow management** | View flows, configure candidate people only, design forms/flows/hooks and activate versions, delete unused versions or empty flows | **Flow design and activation are high-risk** (hooks read/write business tables inside the approval transaction)—grant only to system administrators; routine assignee updates can be delegated via people-configuration permission alone |
| **Approval document management** | View all requests, force-terminate, assign unassigned tasks, admin reassignment, bulk task handover | Approval operations owners or business administrators |

With Enterprise [Audit logs](../audit-logs.md) enabled, admin terminations (with reasons), admin reassignments, bulk handovers, external sync retries, version creation/edits/activation/rollback/deletion, people updates, and package imports are all recorded automatically.

## Ask your Coding Agent to customize approvals

When you want approvals deeply integrated with your business tables or external systems, describe your goal in plain business language to your Coding Agent:

```prompt
Build a "Large Order Approval" workflow:
- Let the applicant pick an existing order, automatically pulling in and locking a snapshot of the customer name, order amount, and discount rate, plus optional attachments and notes.
- Route first to the applicant's department head. If the discount exceeds 15%, send to Finance for price review (60% approval threshold, Finance can edit the discount rate and must leave a note), then to the general manager. Discounts of 8%–15% go to the finance manager; 8% or below finish directly.
- Verify every branch works as expected and leave the result as a candidate version for me to review and activate in the console.
```

```prompt
Add business sync and notifications to "Large Order Approval":
- Before submission, verify the order exists in our ERP database and is still awaiting approval. Once approved, update the ERP order status to "In production"—if the external database is temporarily down, do not block approval and let me retry the sync from the request timeline.
- Send an email reminder whenever a new task arrives at the Finance review step, including the order amount and discount rate in the message.
```

## Related docs

- [Organization](../organization.md): Maintain departments, managers, and reporting lines for dynamic approval routing.
- [Business lifecycles](../lifecycles.md): Understand when to use lightweight status transitions vs. formal versioned approvals.
- [Template printing](../template-print.md): Bind custom Word / PDF templates for printing approval records.
- [Approvals extension development](../../../core/using-plugins/approvals/index.md): Repository structure, custom step pages, hook APIs, and CLI reference.
