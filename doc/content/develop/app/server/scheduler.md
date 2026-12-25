---
title: Scheduler
metaDescription: "Govern and monitor @nocobase/jobs recurring schedules in NocoBase 3 with @nocobase/app-plugin-scheduler: automatic discovery via meta, distributed overlap leases, redaction, retention pruning, HTTP APIs, and admin UI."
---

`@nocobase/app-plugin-scheduler` (Community, pre-installed and enabled in the default template) is the **governance control plane and administration UI** over [Background jobs](jobs.md) (`@nocobase/jobs` `ScheduleExecutor`), not a separate scheduling engine. For administrator UI workflows, see [Schedules](../../../manual/foundation/schedules.md).

## Role and automatic discovery

During `register()`, `SchedulerProvider` attaches `SchedulerGovernor` to the internal `managedJobExecutorServiceToken`. Any recurring job registered through `jobExecutorServiceToken.getScheduleExecutor(scope).addJob(...)` with `meta.visibility` set to `'business'` or `'system'` is automatically:

- Synced into `schedule_definitions` with its rule, labels, and governance policies;
- Tracked per execution in `schedule_occurrences` (timing, trigger source, redacted summary, or failure reason);
- Protected across instances by a distributed DB lease when `overlap: 'skip'`;
- Surfaced in **System settings -> Automation -> Schedules** (`/settings/automation/schedules`).

> [!IMPORTANT]
> **Never import `@nocobase/app-plugin-scheduler/server/tokens`**: `schedulerServiceToken`, `registerTarget()`, and `defineSchedule()` are deprecated (in NocoBase source workspaces, `pnpm plugins:check` rejects any plugin importing `/server/tokens`).

## Writing visible recurring jobs

### Registering through ScheduleExecutor and meta

Register recurring jobs inside a `ServiceProvider` using `jobExecutorServiceToken` from `@nocobase/app-server/jobs`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('app.daily-summary');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
      meta: {
        visibility: 'business',
        title: { key: 'schedules.dailySummary.title', ns: APP_NS },
        description: { key: 'schedules.dailySummary.description', ns: APP_NS },
        overlap: 'skip',
        pausable: true,
        manualTrigger: true,
      },
      execute: async (context) => {
        context.signal.throwIfAborted();
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

- `meta.visibility` defaults to `'internal'` (hidden); set `'business'` or `'system'` to surface the job. Avoid marking high-frequency (< 60s) polling loops visible to prevent history bloat.
- `meta.pausable` and `meta.manualTrigger` default to `false` (calling enable/disable/run returns `403 SCHEDULE_OPERATION_DISABLED`). Changing `pausable` from `true` back to `false` forces the job enabled on the next startup sync.

### Handing heavy work off to JobExecutor

Schedule handlers hold a lease heartbeat and should stay concise. For heavy batch work, use the schedule handler to check preconditions, enqueue a `JobExecutor` job (see [One-off background jobs](jobs.md#one-off-background-jobs)), and return the receipt summary:

```ts
execute: async (context) => {
  const receipt = await reportJobs.addJob(
    new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
  );
  return { queuedJobId: receipt.jobId };
}
```

## Distributed governance and runtime guarantees

### Automatic sync, archiving, and autoPrune

- **Fail-closed safety**: Before reading or writing `schedule_definitions`, the governor retries DB access 3 times; if unreachable, it throws `SchedulerUnavailableError` so paused jobs are never accidentally re-enabled.
- **Auto-archiving**: Removing `meta.visibility` archives the record as `definition_hidden` (the underlying schedule keeps firing); removing the job from code archives it as `definition_removed` and deletes the persistent backend rule.
- **`autoPrune` during rolling upgrades**: With `scheduler.autoPrune: true` (default), `SchedulerProvider.ready()` archives scopes no loaded plugin opens (`plugin_removed`) and opens a `{ consume: false }` executor to purge orphan rules. Set `scheduler.autoPrune: false` (`SCHEDULER_AUTO_PRUNE=false`) during heterogeneous or rolling multi-version deployments.

### Cross-instance overlap leases and run limits

- **60s lease + 20s heartbeat**: For `overlap: 'skip'` (default), each run atomically acquires `schedule_definitions.activeLeaseToken` (also verifying `enabled = true`) and renews every 20 seconds. Busy or paused schedules skip cleanly (`ScheduleSkipped`). If a holder crashes past 60s, the next node takes over, marks the stale run `interrupted` (`reason: 'lease-expired'`), and fences late writes with conditional token checks.
- **Concurrency and retries**: `overlap: 'allow'` uses per-occurrence leases for concurrent runs; backend retries (`attempts > 1`) reuse `jobId` and update the occurrence by `attempt`. Distributed leases do not replace business idempotency—still key writes on `context.jobId`.
- **`limit` accounting**: Only scheduled runs (`trigger: 'scheduled'`) consume `options.limit`; manual triggers do not.

### Summary redaction and daily history pruning

- **Redaction and size caps**: Failure `reason` is collapsed to one line, scrubbed of `Bearer`/`Basic`/`password=`/`token:`/URL userinfo, and capped at **255 characters**. Returned `resultSummary` objects recursively replace sensitive keys (`password`, `passwd`, `secret`, `token`, `key`, `authorization`, `cookie`) with `'[redacted]'` (max depth 8, max 100 array items, max **16,384 UTF-8 bytes**, replaced with `{ truncated: true, bytes, limit }` when exceeded).
- **Daily pruning**: Built-in system job `prune-occurrences` (UTC `04:00` daily) closes abandoned expired `running` occurrences and `pending` manual triggers older than 24 hours (`never-started`), deletes closed runs older than `retentionDays`, and trims excess runs beyond `maxOccurrencesPerSchedule` while preserving `failed` and `interrupted` runs inside the retention window.

## Configuration and runtime settings

### server/config/scheduler.ts and environment variables

`server/config/scheduler.ts` exports `defineSchedulerConfig()` from `@nocobase/app-plugin-scheduler/server`:

| Config key | Env var | Default and range | Apply mode and notes |
| --- | --- | --- | --- |
| `scheduler.jobs` | `SCHEDULER_JOBS` | Unset (follows `jobs.default`) | Restart-only, read-only in UI; selects the backend for Scheduler's own `prune-occurrences` maintenance job (an unknown name in `jobs.backends` fails startup) |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90` (int `1..3650`) | Live (`read-on-use`), applied on next cleanup |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (int `100..50000`) | Live (`read-on-use`), applied on next cleanup |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | Restart-only, read-only in UI; controls startup archiving of unregistered scopes |

### Updating retention settings with optimistic revisions

Editing `retentionDays` or `maxOccurrencesPerSchedule` (or passing `restore: true`) through the Configuration tab or `PATCH /api/scheduler/config` requires the `revision` returned by `GET /api/scheduler/schedules`; concurrent writes fail with `409 CONFIG_REVISION_CONFLICT`.

## Admin UI, permissions, and HTTP API

### UI permissions and ejection

The client plugin automatically registers **System settings -> Automation -> Schedules** (`/settings/automation/schedules`, route ID `@nocobase/app-plugin-scheduler:schedules`) with **Tasks**, **Runs**, and **Configuration** tabs:

- **Page permission**: `page:settings.schedules/access` (`pageAccess('settings.schedules')`).
- **API action permissions (independent, enforced before validation)**:
  - `scheduler.schedules/read`: read schedules and history (`403 SCHEDULE_ACCESS_REQUIRED` when missing);
  - `scheduler.schedules/manage` (`risk: 'high'`): enable/disable, run now, retry, and edit config (`403 SCHEDULE_MANAGE_REQUIRED` when missing).
- **Customization**: Override `@nocobase/app-plugin-scheduler:schedules` via `routeComponentOverrides`, or run `pnpm nocobase plugin eject scheduler --list` to eject the `schedules` page and any of the 9 server route units (see [Plugin ejection and source customization](../../plugins/delivery/source-customization.md)).

### HTTP management endpoints and error codes

Every response sets `Cache-Control: private, no-store`, and all write routes emit audit logs:

| Action | Endpoint (`operationId`) | Permission |
| --- | --- | --- |
| List schedules and overview | `GET /api/scheduler/schedules` (`schedulerListSchedules`) | `read` |
| Schedule detail and next 3 runs | `GET /api/scheduler/schedules/:scheduleId` (`schedulerGetSchedule`) | `read` |
| Schedule occurrence history (cursor) | `GET /api/scheduler/schedules/:scheduleId/occurrences` (`schedulerListOccurrences`) | `read` |
| App-wide occurrence history | `GET /api/scheduler/occurrences` (`schedulerListAllOccurrences`) | `read` |
| Enable / disable schedule | `POST /api/scheduler/schedules/:scheduleId/enable`, `.../disable` (`schedulerEnableSchedule` / `schedulerDisableSchedule`) | `manage` |
| Run immediately | `POST /api/scheduler/schedules/:scheduleId/run` (`schedulerRunSchedule`) | `manage` |
| Retry failed/interrupted run | `POST /api/scheduler/occurrences/:occurrenceId/retry` (`schedulerRetryOccurrence`) | `manage` |
| Update retention config | `PATCH /api/scheduler/config` (`schedulerUpdateConfig`) | `manage` |

Key error codes: `400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`, `403 SCHEDULE_OPERATION_DISABLED`, `404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`, `409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`, `503 SCHEDULER_UNAVAILABLE`.

### Cluster readiness probe

Resolve `schedulerReadinessToken` from `@nocobase/app-plugin-scheduler/server` and call `await readiness.probe()` (3s timeout) to inspect backend reachability: `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`.

## Verification, testing, and legacy migration notes

- **Verification**: Unit-test handlers with `createTestJobExecutorService()` + `triggerNow()`, then verify in app integration tests that (1) jobs with `meta.visibility: 'business'` appear in `GET /api/scheduler/schedules`, (2) disabled jobs skip scheduled runs and `pausable: false` returns `403 SCHEDULE_OPERATION_DISABLED`, (3) concurrent runs under `overlap: 'skip'` skip or return `409 SCHEDULE_ALREADY_RUNNING`, and (4) sensitive summary keys are redacted to `'[redacted]'`.
- **Deprecated legacy surface**: `schedulerServiceToken`, `registerTarget()`, `defineSchedule()` in `@nocobase/app-plugin-scheduler/server/tokens`, and the no-op CLI command `pnpm nocobase scheduler sync` (`deprecatedEntries: ["cli"]`) are deprecated. Register all new recurring jobs via `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`.
