---
title: Scheduler
metaDescription: "Connect @nocobase/jobs recurring schedules to the admin UI in NocoBase 3 with @nocobase/app-plugin-scheduler: automatic discovery via meta, handing heavy work off to JobExecutor, online retention settings, distributed overlap leases, summary redaction, HTTP management APIs, and cluster readiness probes."
---

`ScheduleExecutor` in [Background jobs](jobs.md) makes code-defined recurring jobs run on schedule, while `@nocobase/app-plugin-scheduler` (pre-installed and enabled by default) brings selected schedules under management: it syncs them automatically to the admin UI, records every execution in history, prevents multi-instance overlap through distributed leases, and provides enable/disable and manual trigger controls, rather than acting as a separate scheduling engine.

> [!TIP]
> For administrator instructions on viewing, enabling/disabling, or manually running jobs in the UI, see [Scheduled jobs](../../../manual/foundation/schedules.md). For basic schedule rule options (`cron`, `every`, `tz`, `triggerNow`) and writing one-off background jobs, see [Background jobs](jobs.md).

## Connecting recurring schedules to the admin UI

### Automatic discovery of visible schedules via meta

An application or any plugin simply registers its recurring job as usual through `jobExecutorServiceToken` from `@nocobase/app-server/jobs` and sets `meta.visibility` to `'business'` or `'system'`. `@nocobase/app-plugin-scheduler` then automatically syncs it to **System settings › Automation › Schedules** (`/settings/automation/schedules`) and records its run history:

```ts
// server/providers/daily-summary.ts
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
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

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

Keep three default behaviors in mind when declaring `meta`:

- **Visibility and frequency boundary**: `meta.visibility` defaults to `'internal'` (excluded from the admin page and run history); set `'business'` or `'system'` to place the job under management. High-frequency polling jobs with intervals under 60 seconds should not be exposed as visible schedules, to avoid bloating the history table (registration logs a warning).
- **Operation controls default to off**: Both `meta.pausable` and `meta.manualTrigger` default to `false`. Unless explicitly enabled, enable/disable and manual run endpoints return `403 SCHEDULE_OPERATION_DISABLED`. If code later changes `pausable` from `true` back to `false`, the next startup sync automatically forces the schedule back to enabled.
- **Execution summary return value**: `execute` may optionally return a plain object (such as `{ processedOrders: processed }`), which the plugin automatically redacts, records in the occurrence log, and displays in the UI.

### Recommended pattern: Handing heavy work off to JobExecutor

Schedule handlers run inside a database lease heartbeat window and are not meant for long exclusive execution or heavy sharded computation. The recommended pattern is to have the scheduled job check preconditions, enqueue a one-off background job, and return the receipt summary, handing the long-running work off to [One-off background jobs](jobs.md#one-off-background-jobs):

```ts
// Resolve the business job executor in the same Provider's boot()
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## Configuration, page permissions, and customization

### server/config/scheduler.ts and environment variables

The default template already calls `defineSchedulerConfig()` (from `@nocobase/app-plugin-scheduler/server`) in `server/config/scheduler.ts`. Two retention settings take effect live without a restart, while the other two deployment settings require a restart:

| Config key | Environment variable | Default and range | Apply mode and notes |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90` (integer `1..3650`) | Live (`read-on-use`), applied on the next cleanup |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (integer `100..50000`) | Live (`read-on-use`), applied on the next cleanup |
| `scheduler.jobs` | `SCHEDULER_JOBS` | Unset (follows `jobs.default`) | Restart required, read-only in UI; controls only the backend used by the plugin's own maintenance job (`prune-occurrences`), and passing a name absent from `jobs.backends` blocks startup |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | Restart required, read-only in UI; controls whether legacy jobs from unregistered scopes are archived during startup |

When updating `retentionDays` or `maxOccurrencesPerSchedule` (or passing `restore: true` to restore defaults) through the **Configuration** tab or `PATCH /api/scheduler/config`, you must include the revision number read from `settings.revision` in `GET /api/scheduler/schedules`. Concurrent conflicts return `409 CONFIG_REVISION_CONFLICT`.

### Admin page, permission boundaries, and source customization

The client plugin automatically registers **System settings › Automation › Schedules** (`/settings/automation/schedules`, route ID `@nocobase/app-plugin-scheduler:schedules`) with three tabs: **Tasks**, **Runs**, and **Configuration**:

- **Page permission**: `page:settings.schedules/access` (`pageAccess('settings.schedules')`).
- **API action permissions (independent of each other, enforced before parameter validation)**:
  - `scheduler.schedules/read`: query schedule lists and run history (returns `403 SCHEDULE_ACCESS_REQUIRED` when missing);
  - `scheduler.schedules/manage` (`risk: 'high'`): enable/disable, trigger manually, retry runs, and update retention settings (returns `403 SCHEDULE_MANAGE_REQUIRED` when missing).
- **Customizing pages and routes**: Replace `@nocobase/app-plugin-scheduler:schedules` through `routeComponentOverrides`, or run `pnpm nocobase plugin eject scheduler --list` to eject the `schedules` client page and all 9 server route units (see [Source customization](../../plugins/delivery/source-customization.md)).

## Advanced: Distributed governance and operational safeguards

### Cross-instance overlap leases and run limits

- **60-second lease + 20-second heartbeat**: For `overlap: 'skip'` (default) schedules, each trigger first atomically claims `schedule_definitions.activeLeaseToken` via a conditional update (while verifying `enabled = true`) and renews the lease every 20 seconds while running. If another instance is already running the schedule or the schedule is paused, the run skips cleanly and emits `ScheduleSkipped`. If the lease holder crashes and misses renewals past 60 seconds, the next instance takes over and marks the previous run as `interrupted` (`reason: 'lease-expired'`); any late status writes from the expired instance are fenced off by the conditional lease token check.
- **Concurrency and retry semantics**: `overlap: 'allow'` uses per-occurrence leases to permit concurrent executions. When the backend retries (`attempts > 1`), it reuses the same `jobId` and updates the occurrence record with incrementing `attempt` values. Distributed leases do not replace business idempotency; continue protecting writes using `context.jobId`.
- **`limit` accounting**: Only scheduled triggers (`trigger: 'scheduled'`) consume `options.limit`; manual triggers by administrators do not count against the remaining limit.

### Automatic sync, archiving, and rolling upgrade precautions

During startup, `SchedulerProvider` attaches the governor to the framework's internal scheduling service and automatically maintains the `schedule_definitions` and `schedule_occurrences` tables:

- **Fail-closed safety**: Before reading or writing `schedule_definitions`, the governor retries up to 3 times. If the database is unreachable, it throws `SchedulerUnavailableError`, neither writing nor executing visible jobs, so schedules paused by administrators are never accidentally re-enabled.
- **Automatic archiving states**: If a previously visible job in a `scope` has `meta.visibility` removed from code, it is archived as `definition_hidden` (while the underlying rule continues running). If the job is completely removed from code, it is archived as `definition_removed` and its persistent backend rule is removed automatically.
- **Disable `autoPrune` during rolling upgrades**: `scheduler.autoPrune` defaults to `true`. Once startup is ready, it archives scopes left behind by unloaded plugins (`plugin_removed`) and opens a `{ consume: false }` executor to clean up orphan rules. **During multi-version canary rollouts or heterogeneous node deployments, always set `SCHEDULER_AUTO_PRUNE=false`** so older or subset nodes do not mistakenly archive schedules belonging to other nodes; re-enable it once the entire cluster is aligned.

### Summary redaction and daily automatic cleanup

- **Automatic redaction and size truncation**: Failure `reason` values are collapsed to a single line, stripped of `Bearer` / `Basic` / `password=` / `token:` and URL credentials, and truncated to **255 characters**. The `resultSummary` returned by `execute` recursively masks fields whose names contain semantic terms such as `password`, `passwd`, `secret`, `token`, `key`, `authorization`, or `cookie` as `'[redacted]'` (maximum depth 8, maximum 100 array items, maximum **16,384 UTF-8 bytes** of JSON, replaced with `{ truncated: true, bytes, limit }` when exceeded).
- **Daily automatic cleanup**: The built-in system job `prune-occurrences` (running daily at UTC `04:00`) closes stale `running` occurrences with expired leases and `pending` manual triggers that have not started for more than 24 hours (`never-started`), deletes completed records older than `retentionDays`, and trims excess history per schedule beyond `maxOccurrencesPerSchedule` (`failed` and `interrupted` records within the retention window are preserved with priority).

## Reference: HTTP management APIs and cluster readiness probe

All management endpoints return `Cache-Control: private, no-store`, and all write endpoints record audit logs:

| Action | Endpoint (`operationId`) | Required permission |
| --- | --- | --- |
| List schedules and overview | `GET /api/scheduler/schedules` (`schedulerListSchedules`) | `read` |
| Schedule details and next 3 scheduled runs | `GET /api/scheduler/schedules/:scheduleId` (`schedulerGetSchedule`) | `read` |
| Per-schedule run history (cursor pagination) | `GET /api/scheduler/schedules/:scheduleId/occurrences` (`schedulerListOccurrences`) | `read` |
| Application-wide run history | `GET /api/scheduler/occurrences` (`schedulerListAllOccurrences`) | `read` |
| Enable / disable schedule | `POST /api/scheduler/schedules/:scheduleId/enable`, `.../disable` (`schedulerEnableSchedule` / `schedulerDisableSchedule`) | `manage` |
| Trigger immediately | `POST /api/scheduler/schedules/:scheduleId/run` (`schedulerRunSchedule`) | `manage` |
| Retry failed or interrupted occurrence | `POST /api/scheduler/occurrences/:occurrenceId/retry` (`schedulerRetryOccurrence`) | `manage` |
| Update retention configuration | `PATCH /api/scheduler/config` (`schedulerUpdateConfig`) | `manage` |

- **Common domain error codes**: `400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`, `403 SCHEDULE_OPERATION_DISABLED`, `404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`, `409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`, `503 SCHEDULER_UNAVAILABLE`.
- **Cluster readiness probe**: To check scheduling backend connectivity, resolve `schedulerReadinessToken` from `@nocobase/app-plugin-scheduler/server` and call `await readiness.probe()` (3-second timeout), which returns `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`.

> [!NOTE]
> **Legacy API migration note**: `schedulerServiceToken`, `registerTarget()`, and `defineSchedule()` from `@nocobase/app-plugin-scheduler/server/tokens`, as well as `pnpm nocobase scheduler sync`, are deprecated. Register all new recurring jobs through `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`.

## Related documentation

- [Background jobs](jobs.md): One-off jobs (`JobExecutor`), `ScheduleExecutor` rule options, worker threads, Redis backend, and unit testing
- [Scheduled jobs](../../../manual/foundation/schedules.md): Administrator guide for viewing, enabling/disabling, and manually running scheduled jobs in the UI
- [Source customization](../../plugins/delivery/source-customization.md): Ejecting the schedule admin page and server routes for source customization
- [Service tokens](../../reference/service-tokens.md): Quick reference for core and plugin service token import paths
- [Testing](../testing.md): Isolated test environments and application integration test organization
