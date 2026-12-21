---
title: Schedules
metaDescription: "Learn how NocoBase 3's Schedules control plane lets administrators inspect business and system maintenance tasks, pause or run jobs safely, diagnose and retry failed runs, and configure multi-instance backends and history retention."
---

**Schedules** is provided by the default-enabled `@nocobase/app-plugin-scheduler` plugin as the unified control plane for recurring background tasks in your application. Whenever a plugin or agent registers a scheduled job in code and marks it visible to administrators, the application synchronizes it onto this page automatically on startup—no manual sync command is needed. High-frequency internal jobs firing every few seconds stay hidden so daily monitoring remains focused.

- **Entry**: **System settings › Schedules** (`/settings/automation/schedules`)

## Task overview and management

### Task list and filtering

Under **System settings › Schedules**, the **Tasks** tab lists all **Business** and **System maintenance** tasks visible to administrators:

![Schedules Tasks overview showing the failed-run attention banner, four summary cards, and a table contrasting controllable business tasks with read-only system maintenance tasks](/assets/manual/foundation/schedules-tasks.webp)

- **Attention banner**: Whenever any task failed on its latest run, a banner at the top highlights the failure with a redacted reason and a **View details and retry** link.
- **Four quick summary cards**: Show **All tasks** (split by Business and System), **Enabled** (with paused count), **Needs attention** (latest run failed), and **Next to run** (countdown and task name). Clicking a card filters the table or opens the upcoming task.
- **Filters and search**: Filter by task type (**All**, **Business**, **System maintenance**) and status (**Enabled**, **Paused**, **Needs attention**, **Removed from code**), or search by name, scope, or job identifier.

In the current release, scheduled tasks are declared by plugins or an agent in code and synchronized automatically on startup; the disabled **New task (phase 2)** button in the header indicates that creating schedules directly in the UI will arrive in a later release.

### Task details and allowed actions

Click any task name to open its **detail view**, where you can inspect the rule and time zone, backend, allowed UI actions, overlap behavior, cumulative run and success counts, the **Next 3 planned runs**, and this task's own run history:

![Task detail page showing rule and time zone, allowed operations, overlap policy, next 3 planned runs, and runs of this task](/assets/manual/foundation/schedules-detail.webp)

For safety, **every task is read-only by default** (for example, built-in cleanup and maintenance tasks stay read-only so they cannot be paused or triggered accidentally). Controls appear only when the task's code explicitly enables them and the current administrator holds the **Manage** permission:

- **Pause and resume**: Pausing requires confirmation and persists across restarts and redeployments until someone resumes the task. A run already in progress is not cancelled.
- **Run now**: Triggers a manual run immediately, records it as **Manual** with the operator's identity and an audit entry, leaves the planned schedule unchanged, and does not count against any scheduled run limit.
- **Overlap protection**: Defaults to **Skip this run** when the previous run is still in progress, preventing long-running jobs from piling up across cycles or instances (unless code explicitly allows concurrent runs).
- **Automatic archiving when removed from code**: When code stops registering a task, the next startup archives it as **Removed from code** and removes its underlying schedule rule; it stops firing while its past run history remains viewable.

## Run history and troubleshooting

Switch to the **Runs** tab to inspect execution history across all tasks (the last 30 days by default, with filters for **Task**, **Status**, **Trigger**, and **Time range**, and incremental loading).

Key run statuses include:

| Status | Meaning |
| --- | --- |
| **Succeeded** | Triggered on schedule or manually and finished without error |
| **Failed** | Threw an error during execution; inspect the redacted reason and server logs |
| **Skipped** | Automatically skipped because a previous run of the same overlap-free task was still active |
| **Interrupted** | Stopped when the application shut down, or taken over by another instance after the worker stopped renewing its lease |
| **Pending / Running** | Queued for execution or currently in progress |

Click any row to open the right-hand **run details** drawer:

![Runs tab with the failed run details drawer open, showing the timeline, redacted failure reason, and the Run again button at the bottom](/assets/manual/foundation/schedules-runs.webp)

- **Timeline and duration**: Shows **Planned**, **Started**, and completion timestamps, total duration, and delivery count.
- **Automatically redacted reason and summary**: Error reasons and returned JSON summaries automatically mask sensitive fields such as `password`, `token`, `secret`, and `key`, with a one-click **Copy JSON** button.
- **One-click retry**: For **Failed** or **Interrupted** runs of tasks that allow manual runs, click **Retry** on the row or **Run again** at the bottom of the drawer. Retrying starts a new manual run while preserving the original failed record for audit review.

## Runtime configuration and multi-instance deployment

Switch to the **Configuration** tab to verify the scheduling backend, inspect queue health, and adjust run history retention online:

![Configuration tab showing the scheduling backend status and Redis snippet, active queue health counts, and editable run history retention settings](/assets/manual/foundation/schedules-config.webp)

### Scheduling backend and queue health

- **Scheduling backend**: Displays the active jobs configuration, adapter, multi-instance readiness, concurrency, and retry attempts. The built-in `memory` mode fits local development and single-instance deployments; for multi-instance clusters, install `@nocobase/app-plugin-jobs-redis` and configure a shared Redis backend in `config.yml` (the page includes a configuration snippet and reports whether the shared backend is reachable so each firing runs on only one instance).
- **Queue health**: Lists active queues on the current instance (such as approvals, notification, mail, and audit) with **Waiting**, **Active**, **Delayed**, and **Failed** counts so backlogs or errors stand out immediately.
- **Idempotency boundary**: Although overlap protection and lease coordination prevent duplicate concurrent runs across instances, a frozen process can still resume after another instance takes over. Any task with external side effects—such as sending notifications, calling external APIs, or billing—should be idempotent by run ID or business period.

### Run history retention

In the **Run history retention** card, administrators can tune two limits online (enforced daily by the built-in **Clean up schedule run history** system task):

- **Keep runs for**: Pick a preset (30, 90, 180, or 365 days) or enter any whole number from 1 to 3,650 days (default **90 days**).
- **Most runs kept per task**: Between 100 and 50,000 runs (default **1,000**); **Failed** and **Interrupted** runs within the retention window are preserved first so they are not pushed out by successful runs.

Each setting displays its source (Default, `config.yml`, Environment variable, or Saved on this page) and supports **Restore defaults**. Values controlled by environment variables or locked by deployment settings appear read-only with an explanation.

## Permissions and safety boundaries

In [Roles & permissions](roles-and-permissions.md), Schedules separates page access from two System settings actions (**Read** and **Manage** do not imply each other):

| Permission | Action | What it allows |
| --- | --- | --- |
| **Schedules** (page access) | Access page | Open **System settings › Schedules** |
| **Schedules** (`scheduler.schedules`) | **Read** | View tasks, task details, run history, and runtime configuration |
| **Schedules** (`scheduler.schedules`) | **Manage** | Pause or resume permitted tasks, run tasks now, retry failed runs, and update history retention (high-risk action) |

All pause/resume actions, manual runs, retries, and retention edits are recorded in [Audit logs](audit-logs.md), and sensitive keys in failure reasons and returned summaries are redacted automatically.

## Adding scheduled tasks with natural language

When you need a recurring business task, tell your local agent in plain language when it should run (including time zone), what it should do, whether administrators may pause or run it manually from the UI, and any overlap or idempotency requirements:

```prompt
Add a daily order reconciliation scheduled task that runs every day at 02:00 Asia/Shanghai:
compare yesterday's paid orders against payment receipts, flag discrepancies, and return summary counts.
Show it as a Business task on the Schedules page and allow administrators to pause it and run it manually.
Skip the next run if the previous one is still running, and make sure repeating reconciliation for the same day never creates duplicate discrepancy records.
```

```prompt
Add a "Sync accounting vouchers" scheduled task running every 30 minutes (UTC) to push approved purchase orders to our external accounting system.
Show it as a Business task on the Schedules page and allow administrators to retry failed runs manually.
Never expose gateway credentials in returned summaries or error messages, and notify finance administrators in the inbox whenever a sync fails.
```

The agent uses the built-in scheduler Skill to register the task. Afterward, open **System settings › Schedules** to verify the task appears automatically with the right rule and time zone, then click **Run now** and inspect its timeline and summary under **Runs**.

## Related docs

- Grant read and manage permissions for Schedules: [Roles & permissions](roles-and-permissions.md)
- Track pause, manual run, and retry actions: [Audit logs](audit-logs.md)
- Send inbox or email alerts when a task fails: [Notifications](notifications.md)
- Multi-instance clusters and shared Redis setup: [Cluster deployment](../operations/cluster/overview.md) and [Configuration](../operations/configuration.md)
- Developer guide for registering and configuring scheduled jobs: [Development › Scheduler](../../core/using-plugins/automation/scheduler.md)
