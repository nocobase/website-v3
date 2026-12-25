---
title: Background jobs
metaDescription: "Run one-off background jobs and recurring schedules in NocoBase 3 with @nocobase/jobs and jobExecutorServiceToken: strict backends config, JobExecutor, ScheduleExecutor, ScheduleJob.meta, triggerNow, worker threads, and Enterprise Redis."
---

`@nocobase/jobs` and `@nocobase/app-server/jobs` form NocoBase 3's default background execution engine for one-off asynchronous tasks (`JobExecutor`) and code-defined recurring jobs (`ScheduleExecutor`). The default template wires `JobExecutorServiceProvider` in `server/app.ts` and single-process `memory` persistence in `server/config/jobs.ts`.

## Choosing the right execution model

| Need | Recommended tool | Why |
| --- | --- | --- |
| Report exports, batch generation, slow external sync | `JobExecutor` (this page) | Typed job classes, progress (`0..100`), graceful shutdown interruption recovery |
| Daily rollups, periodic checks, cleanup jobs | `ScheduleExecutor` (this page) + [Scheduler](scheduler.md) | Persistent cron/interval rules; setting `meta.visibility` wires admin UI, cross-instance overlap leases, and run history |
| Per-message delay, priority, custom `jobId` dedup, global rate limit, or active cancellation | [Queues](queues.md) (`@nocobase/queue`) | Provides `delay`, `priority`, `jobIdProducer`, `rateLimit`, `cancelJob`, and multi-handler channels |
| Async events committed atomically with a DB transaction or independent idempotent consumers | [Message broker](message-broker.md) (`@nocobase/message-broker`) | Transactional Outbox + idempotent Inbox |

## Configuring execution backends

### Default template config and strict root validation

The `jobs` config section enforces a **strict root schema**: only `default` and `backends` are allowed at the top level. Any legacy flat entry (such as `jobs.memory` or `jobs.redis`)—even if unselected—fails validation at startup.

`server/config/jobs.ts` uses `validateAppJobsConfig` to configure single-process `memory` (marking `backends.*.connection.password` and `url` as secrets; there are no built-in `JOBS_*` env vars):

```yaml
jobs:
  default: memory
  backends:
    memory:
      adapter: memory
      namespace: my-app
      concurrency: 2
      attempts: 3
      persistence:
        path: storage/jobs
```

| Field | Default | Description |
| --- | --- | --- |
| `adapter` | Required | `'memory'` (built-in) or `'redis'` (Enterprise plugin) |
| `namespace` | `appName` | Physical isolation namespace (BullMQ prefix on Redis) |
| `concurrency` | `1` | Local per-executor concurrency (positive integer, not cluster-wide) |
| `attempts` | `1` | Maximum ordinary execution attempts including the first run |
| `persistence.path` | `storage/jobs` | State directory used by `memory` only |

### Backend selection precedence and single-process memory

`jobsService.getJobExecutor(scope, name?)` and `getScheduleExecutor(scope, name?)` resolve backends in order:

1. Explicit `name` if non-`'default'` and declared in `jobs.backends`;
2. `jobs.default` (**throws** if set to a name missing from `jobs.backends`);
3. Built-in `memory` fallback (logs a warning outside `develop`/`development`).

Single-process `memory` keeps state in memory and flushes to `storage/jobs/` on clean shutdown (file identity derives from `namespace` and `scope`, independent of the config key). Hard kills can lose or replay jobs, and **multiple processes must never share a memory state directory**. Two memory configs targeting the same ordinary job state file share one executor and throw if their `concurrency` or `attempts` differ.

### Enterprise Redis backend and multi-instance deployments

> [!NOTE]
> The Redis backend is provided by the **Enterprise** plugin `@nocobase/app-plugin-jobs-redis` (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`). Community and Professional templates do not include it; Enterprise templates preinstall it in `devDependencies` only, so you must register it explicitly in `server/plugins.ts`.

Register `@nocobase/app-plugin-jobs-redis/server` in `server/plugins.ts` on every producer and consumer instance, and configure `adapter: redis` in `config.yml`:

```yaml
jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      attempts: 3
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
      removeOnComplete:
        count: 1000
      removeOnFail:
        age: 604800
```

- **No silent fallback**: Selecting `adapter: redis` without registering the plugin throws `JobsBackendNotRegisteredError` rather than falling back to `memory`.
- **Redis requirements**: Enable persistence and set `maxmemory-policy noeviction`. Avoid Redis Cluster (if unavoidable, include a `{hash-tag}` in `namespace`). `removeOnComplete` defaults to `{ count: 1000 }` and `removeOnFail` to `{ age: 604800 }` (7 days, in seconds).

## One-off background jobs

### Defining a Job class and payload rules

Extend `Job<TPayload>` from `@nocobase/jobs` and declare its **own** `static jobName` (inherited `jobName` is rejected; no whitespace or `:`; constructor arity at most 1):

```ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(context: JobExecutionContext): Promise<void> {
    context.signal.throwIfAborted();
    await context.reportProgress(30);
    // Run idempotent export logic
    await context.reportProgress(100);
  }
}
```

`addJob()` strictly validates and deep-copies payloads as JSON, rejecting `undefined`, `NaN`/`Infinity`, `BigInt`, `Symbol`, functions, `Date`/class instances, circular references, sparse arrays, and accessor properties.

### Registering, starting, and enqueuing in a Provider

Resolve `jobExecutorServiceToken` from `@nocobase/app-server/jobs`: register job classes in `boot()`, start consumption in `start()`, and shut down in `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { ExportOrdersJob } from '../jobs/export-orders.js';

export default class ReportJobsProvider extends ServiceProvider<Application> {
  readonly name = 'app/report-jobs';
  private executor?: JobExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.executor = jobs.getJobExecutor('app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // Pass { consume: false } on producer-only instances
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- `scope` names cannot contain `:`, `\`, whitespace, `.`, or `..` (at most one `/` in `@scope/name` format).
- `const receipt = await executor.addJob(new ExportOrdersJob({ reportId, branch }))` returns `{ jobId, jobName, enqueuedAt }`.

### Progress reporting and lifecycle events

Call `await context.reportProgress(value)` (`0..100`) inside `execute()`, and subscribe locally via `executor.subscribe(listener)` for `JobStart`, `JobProgress`, `JobEnd`, and `JobError` (`reason: 'handler-not-registered' | 'execute-failed' | 'interrupted'`). Missing handlers fail immediately without retrying.

## Recurring schedules

### Declaring recurring rules with ScheduleExecutor

Use `jobs.getScheduleExecutor(scope, name?)`. Each schedule must specify exactly one of `cron` or `every` (milliseconds):

```ts
import { APP_NS } from '@nocobase/i18n';

const schedule = jobs.getScheduleExecutor('app/reports');

await schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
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
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count };
  },
});

await schedule.setup({ consume: true });
```

`ScheduleJobOption` fields:

| Field | Description |
| --- | --- |
| `cron` / `every` | Exactly one: cron expression or interval in milliseconds |
| `tz` | Timezone (defaults to `'UTC'`) |
| `limit` | Maximum scheduled runs (manual `triggerNow()` runs do not consume `limit`) |
| `startDate` / `endDate` | Active window; `startDate` cannot combine with `immediately: true`; `endDate <= Date.now()` removes any existing rule and stores nothing |
| `immediately` | Whether to trigger once immediately on setup |

Forbidden option keys: passing `enabled`, `retry`, `retries`, `attempts`, `timeout`, or `concurrency` on `job` or `job.options` throws immediately (use `meta.pausable`, backend `attempts`, `AbortSignal`, and `meta.overlap` instead).

### Integrating with Scheduler via meta

`ScheduleJobMeta` connects a recurring job to [Scheduler](scheduler.md) (`@nocobase/app-plugin-scheduler`) and rejects unknown keys:

- `visibility`: `'internal'` (default, hidden), `'system'`, or `'business'` (auto-discovered in **System settings -> Automation -> Schedules** with run history).
- `overlap`: `'skip'` (default, distributed DB lease fencing) or `'allow'`.
- `pausable` (default `false`) and `manualTrigger` (default `false`): control UI pause/resume and Run now permissions.
- `title` / `description`: plain strings or `{ key, ns }` localized labels. `execute` may return a `Record<string, unknown>` summary (automatically redacted).

### Manual triggering, inspecting, and removing rules

- `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })`: runs immediately with fixed `attempts: 1` (`memory` requires a consuming executor; on Redis, duplicate `jobId` values are silently deduplicated while retained).
- `getJob(name)`, `listJob(start, end)`, `countJob()` inspect rules; `removeJob(name)` deletes persistent rules (on shutdown call `shutdown()`, never `removeJob()`, and always re-register handlers on restart).
- Subscribe via `schedule.subscribe(...)` for `ScheduleStart`, `ScheduleEnd`, `ScheduleError`, and `ScheduleSkipped`.

## Retries, interruption recovery, and graceful shutdown

- **Keep handlers idempotent**: Retries, shutdown recovery, and duplicate submissions can invoke the same business logic more than once. Protect DB writes with unique constraints or idempotency keys, and write files atomically. Enqueuing a job is not part of a DB transaction—for zero-loss post-commit triggers, use the [Message broker](message-broker.md) outbox.
- **Ordinary failure vs. shutdown interruption**: `context.attempt` counts actual runs including recovery. When `executor.shutdown()` aborts `context.signal`:
  - Calling `context.signal.throwIfAborted()` or throwing `JobInterruptedError` (only while `signal.aborted === true`) records `'interrupted'` and requeues the job without consuming `attempts`;
  - Returning normally marks the job complete—never declare interruption after committing full business results.
- **Shutdown order**: Shut down `ScheduleExecutor` first, stop accepting new enqueues, then shut down `JobExecutor` (`JobExecutorServiceProvider.shutdown()` closes any remaining executors as a safety net).

## Offloading CPU-heavy work to worker threads

Use `jobs.createWorker()` with `@nocobase/jobs/worker` to isolate CPU-bound tasks off the main event loop:

```ts
// server/workers/build-report.ts (module mode)
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context) {
    await context.reportProgress(50);
    // Run CPU-intensive computation
    await context.reportProgress(100);
  }
}
```

```ts
// Register the worker job in your Provider
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- Supports module mode (`WorkerJob` / `WorkerScheduleJob` with optional `createWorkerRpc`) and native mode `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` (per-execution `workerOptions` must be a function if passing `transferList`).
- `abortTimeout` defaults to `5000` ms (`0` terminates immediately on abort). Worker entry modules reload inside the thread, so import host symbols with `import type`.

## Verification and testing

Use `createTestJobExecutorService()` from `@nocobase/jobs/testing` for fast isolated unit tests without booting the full app, and drive schedules deterministically with `triggerNow()`:

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('runs job retries and schedule triggerNow', async () => {
  const harness = await createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('test/reports');
  let runs = 0;
  await schedule.addJob({
    name: 'ping',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    payload: {},
    execute: async () => {
      runs += 1;
    },
  });
  await schedule.setup({ consume: true });
  await schedule.triggerNow('ping');
  expect(runs).toBe(1);
});
```

Validate multi-instance competition and failover against real Redis with `@nocobase/app-plugin-jobs-redis` (see [Testing](../testing.md)).
