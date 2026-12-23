---
title: Scheduled jobs
metaDescription: Learn what NocoBase Scheduled jobs provide—recurring business tasks, overlap protection, sanitized run history, manual reruns, and multi-instance Redis scheduling—plus how to monitor them in System settings.
---

**Scheduled jobs** reliably runs recurring business and maintenance jobs—such as daily order reconciliation, overdue checks, periodic ERP/finance syncs, and built-in cleanup tasks. Jobs are declared in code by plugins or your coding agent with built-in overlap protection, sanitized run history, manual reruns, and multi-instance scheduling, backed by a central admin console.

- **Admin entry**: **System settings › Schedules** (`/main/settings/automation/schedules`)

## Core capabilities and safety defaults

- **Automatic sync without noise**: Admin-visible business and system maintenance jobs sync automatically on startup, while sub-minute internal polling jobs stay hidden.
- **Read-only by default**: Built-in cleanup and maintenance jobs cannot be paused or triggered accidentally. Only when a business job explicitly opts in and the admin holds **Manage** permission are controls shown:
  - **Enable / disable**: Pausing persists across restarts and deployments without aborting an active run;
  - **Run now**: Triggers an immediate manual run logged in [Audit logs](audit-logs.md) without shifting the schedule or consuming run limits.
- **Overlap protection & multi-instance clusters**: Defaults to **skip if the previous run is still active**. Local dev uses the `memory` backend; multi-node clusters switch to a shared Redis backend (`@nocobase/app-plugin-jobs-redis`) so each cycle runs on only one instance (keep external writes and billing idempotent in business code).

## Monitor tasks and troubleshoot runs in System settings

Inspect business and system maintenance jobs, triggers, next run times, and latest outcomes under **Tasks** (failures highlight at the top):

![System settings › Schedules showing business and maintenance tasks, triggers, next run times, and status](/assets/manual/foundation/schedules-tasks.webp)

Switch to **Run history** to filter executions across tasks by status (**Succeeded / Failed / Skipped / Interrupted / Queued / Running**), trigger source, and time window, inspect sanitized JSON summaries (auto-redacting keys like `password`, `token`, `secret`, `key`), and trigger **Rerun** on permitted failed or interrupted runs while keeping the original failed entry for audit:

![Schedules Run history tab listing scheduled time, task, source, status, duration, and details](/assets/manual/foundation/schedules-runs.webp)

Under **Runtime configuration**, inspect the scheduler backend, active business queue health (waiting, active, delayed, failed counts across approvals, notifications, mail, and audit), and adjust history retention online (default **90 days** and **1,000 runs per task**, prioritizing failed and interrupted records).

## Beyond schedules: queues, message broker, and concurrency locks

Alongside recurring scheduled jobs, NocoBase provides three complementary background execution primitives on the same foundation (wired into code by your coding agent as needed):

- **Persistent job queues (`Queue`)**: Run on-demand async workloads (bulk imports, exports, report generation) with delays, priorities, automatic retries, and restart durability; clusters switch to shared Redis (`@nocobase/app-plugin-queue-redis`).
- **Transactional message broker (`Message Broker` / RabbitMQ)**: Deliver reliable cross-module events and external integrations with built-in Outbox / Inbox guarantees (published only after database commit, deduplicated on delivery). Enterprise includes RabbitMQ integration (`@nocobase/app-plugin-message-broker-rabbitmq`) with publisher confirms, auto-reconnect, and dead-letter queues.
- **Concurrency locks & rate limiting (`Concurrency`)**: Named distributed locks with automatic renewal (preventing duplicate charges or race conditions) and cluster-wide rate limits via `@nocobase/app-plugin-concurrency-redis`.

## Permissions and coding agent collaboration

Under [Roles & permissions](roles-and-permissions.md), Schedules splits page access from `scheduler.schedules` **View** and **Manage** (pause, run now, rerun, retention—sensitive), with all management actions recorded in [Audit logs](audit-logs.md).

```prompt
Add a daily order reconciliation scheduled job running at 2:00 AM Asia/Shanghai:
Compare yesterday's paid orders against payment receipts, flag discrepancies, and return a summary count.
Show it as a business task under Schedules, allow admins to pause and run it manually, skip overlapping runs, ensure re-running the same day never duplicates discrepancy records, and send an in-app notification to finance admins on failure.
```

## Related docs

- Assign schedule permissions: [Roles & permissions](roles-and-permissions.md)
- Audit schedule actions: [Audit logs](audit-logs.md)
- Multi-instance Redis and cluster setup: [Cluster deployment](../operations/cluster/overview.md) · [Configuration](../operations/configuration.md)
- Developer references: [Develop › Scheduler](../../core/using-plugins/automation/scheduler.md) · [Background tasks](../../core/developing-apps/background-tasks.md)
