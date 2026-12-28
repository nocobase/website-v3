---
title: Background jobs
metaDescription: "Step-by-step guide to NocoBase 3 server background jobs: run one-off async jobs in three steps, build recurring schedules from minimal rules to admin UI integration, follow three reliability rules, offload heavy compute to worker threads, configure Enterprise Redis for multi-instance deployments, and write unit tests."
---

When an API endpoint needs to perform time-consuming work (such as exporting large reports, batch-generating documents, or syncing with slow external APIs) or run tasks on a recurring schedule, you should not block HTTP requests; hand the work off for asynchronous background execution instead.

NocoBase 3 includes a built-in background job engine powered by `@nocobase/jobs` and `@nocobase/app-server/jobs`. The default template already registers `JobExecutorServiceProvider` in `server/app.ts` and configures a ready-to-use single-process `memory` backend in `server/config/jobs.ts`. **You can write business code and run jobs right away without any upfront configuration.**

> [!TIP]
> To connect recurring schedules to the admin UI, run history, and cross-instance overlap protection, see [Scheduler](scheduler.md). For delayed delivery, message priorities, custom deduplication, or global rate limiting, see [Queues](queues.md). For asynchronous events that must commit atomically with business database transactions, see [Message broker](message-broker.md).

## When to use background jobs

| Common scenario | Recommended approach | Core difference |
| --- | --- | --- |
| Report exports, batch generation, slow external sync | One-off background jobs (`JobExecutor`, this page) | Dedicated job classes, progress reporting (`0..100`), graceful shutdown interruption recovery |
| Daily rollups, periodic health checks, expiration cleanup | Recurring schedule executor (`ScheduleExecutor`, this page) + [Scheduler](scheduler.md) | Persistent cron/interval rules; declaring `meta` automatically wires the admin UI and run history |
| Delayed execution, priority ordering, deduplication, global rate limits, or active cancellation | [Queues](queues.md) | Finer-grained queue scheduling control and multi-handler channels |
| Database writes and async events must commit atomically, or multiple modules consume independently | [Message broker](message-broker.md) | Transactional Outbox and idempotent Inbox ensure no events are lost after commit |

## One-off background jobs

Running a one-off background job takes three steps: **define a job class, register and start the executor in a Provider, and enqueue the job from your business code**.

### Step 1: Define a job class

Extend `Job<TPayload>` from `@nocobase/jobs`, declare a static `jobName`, and read job parameters from `this.payload` inside `execute()`:

```ts
// server/jobs/export-orders.ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(_context: JobExecutionContext): Promise<void> {
    const { reportId, branch } = this.payload;
    await buildOrderReport(reportId, branch);
  }
}
```

- `static readonly jobName` must be declared on the subclass **itself** (an inherited `jobName` from a parent class is rejected) and cannot contain whitespace or `:`. The constructor accepts only a single `payload` argument.

### Step 2: Register and start the executor in a Provider

Resolve `jobExecutorServiceToken` from `@nocobase/app-server/jobs` in an application `ServiceProvider`, managing the executor in lifecycle order: register job classes in `boot()`, start consumption in `start()`, and stop gracefully in `shutdown()`:

```ts
// server/providers/report-jobs.ts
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
    this.executor = jobs.getJobExecutor('@my-app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // Pass { consume: false } on producer-only instances that do not consume jobs
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **`scope` naming recommendations**: Use `@app-name/module-name` (such as `'@my-app/reports'`) or a name without `/` (such as `'app.reports'`). The framework requires `scope` to omit `:`, `\`, and whitespace, and disallows `.` or `..` as path segments. A single `/` is allowed only in `@scope/name` format (writing `'app/reports'` directly throws a validation error).

### Step 3: Enqueue jobs in routes or services

Call `jobs.getJobExecutor('@my-app/reports')` with the **same `scope`**, and the framework returns the exact executor instance already registered and started by `ReportJobsProvider`. Call `executor.addJob(...)` to enqueue asynchronously and immediately receive a job receipt:

```ts
// Inside a route handler or business service
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt: { jobId, jobName: 'export-orders', enqueuedAt }
```

### Common enhancements: progress reporting and event listeners

For long-running jobs that need to report progress to logs or the frontend, call `await context.reportProgress(value)` (`0..100`) inside `execute(context)`:

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

Externally, call `const off = executor.subscribe(listener)` to subscribe to local lifecycle events on this instance: `JobStart`, `JobProgress` (including `progress`), `JobEnd`, and `JobError` (`reason`: `'handler-not-registered' | 'execute-failed' | 'interrupted'`). If an instance has not registered the matching job class, the job fails immediately without retrying.

## Recurring schedule executor

To run code on a cron expression or fixed interval, use `jobs.getScheduleExecutor(scope)`. Start with a minimal recurring schedule, then opt into the admin UI when needed.

### Step 1: Register a minimal recurring job

Declare the recurring schedule in a `ServiceProvider` following the `boot()` registration, `start()` consumption, and `shutdown()` graceful stop lifecycle:

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'daily-order-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: { branch: 'all' },
      execute: async (context) => {
        context.signal.throwIfAborted();
        await generateDailySummary(context.signal);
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

Each rule must specify exactly one of `cron` or `every` (in milliseconds). The full set of `ScheduleJobOption` fields is listed below:

| Field | Description |
| --- | --- |
| `cron` / `every` | Exactly one required: a cron expression or an interval in milliseconds |
| `tz` | IANA timezone (defaults to `'UTC'`) |
| `limit` | Maximum number of scheduled triggers (manual `triggerNow` runs do not count toward this limit) |
| `startDate` / `endDate` | Active time window; `startDate` cannot be combined with `immediately: true`; `endDate <= Date.now()` removes any existing rule and writes no new rule |
| `immediately` | Whether to run once immediately when the rule is first created (ignored when updating an existing rule) |

Note: the framework **forbids** passing `enabled`, `retry`, `retries`, `attempts`, `timeout`, or `concurrency` on `job` or `job.options` and throws immediately if any are present (use `meta.pausable`, backend `attempts`, `AbortSignal`, and `meta.overlap` instead).

### Step 2: Add meta for admin UI and overlap protection

By default, registered recurring jobs are internal (`visibility: 'internal'`) and do not appear in the admin UI. Adding `meta` to `addJob(...)` and returning a plain-object summary from `execute` automatically connects the job to [Scheduler](scheduler.md) (`@nocobase/app-plugin-scheduler`), surfacing it under **System settings › Automation › Schedules** with run history and cross-instance overlap protection:

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal' (default) | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // Default: distributed DB lease prevents overlap; set 'allow' for concurrent runs
    pausable: true, // Allow administrators to pause/resume in the UI (default false)
    manualTrigger: true, // Allow administrators to trigger manually in the UI (default false)
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // Automatically redacted and stored as the run summary
  },
});
```

### Manual triggering, inspecting, and removing rules

- **Trigger immediately**: `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` enqueues an immediate run and returns a `ScheduleTriggerReceipt`. Note that this is an **asynchronous enqueue** and does not wait for `execute` to finish; subscribe via `schedule.subscribe(...)` and listen for `ScheduleEnd` to detect completion (fixed `attempts: 1`; the `memory` backend requires the executor to be consuming; on Redis, a duplicate `jobId` within the retention window is silently deduplicated).
- **Inspect and remove rules**: Use `getJob(name)`, `listJob(start, end)`, and `countJob()` to inspect registered rules, and `removeJob(name)` to delete a persistent rule (on application shutdown, call only `shutdown()` and never remove rules; you must still re-register handlers on restart).
- **Event subscription**: `schedule.subscribe(...)` lets you listen for `ScheduleStart`, `ScheduleEnd`, `ScheduleError`, and `ScheduleSkipped`.

## Three rules for writing reliable jobs

When moving from local development to reliable production execution, always follow these three rules in `Job` and `ScheduleJob` implementations:

1. **Pass only plain JSON data in payloads**: When enqueuing, the framework runs strict JSON deep-copy validation on `payload`, rejecting `undefined`, `NaN` / `Infinity`, `BigInt`, `Symbol`, functions, `Date` or class instances, circular references, sparse arrays, and accessor properties. Pass plain data such as primary key IDs and timestamp strings rather than ORM entities or `Date` objects.
2. **Keep job logic idempotent**: Failure retries, shutdown recovery, and duplicate submissions can run your business code more than once. Protect database writes with unique constraints or idempotency keys, and generate files by writing to a temporary file first and replacing atomically. `addJob()` does not participate in your business database transaction; if you need guaranteed zero-loss event emission after a transaction commits, use the transactional outbox in [Message broker](message-broker.md).
3. **Respond to `context.signal` for graceful interruption and recovery**: `context.attempt` tracks the actual execution count. Calling `executor.shutdown()` during application stop aborts `context.signal`:
   - If the job detects cancellation and calls `context.signal.throwIfAborted()` or throws `JobInterruptedError` (only when `signal.aborted === true`), the run is recorded as `'interrupted'` and requeued to resume on the next startup **without consuming `attempts`**;
   - If the job has already committed its business results, return normally instead of throwing an interruption afterward;
   - Follow this shutdown order: close `ScheduleExecutor` first, stop accepting new job submissions, and close `JobExecutor` last (`JobExecutorServiceProvider.shutdown()` acts as a safety net to close any remaining executors).

## Advanced: Offloading CPU-intensive jobs to worker threads

When a background job involves CPU-intensive work such as parsing large files, processing images, or compression, running it on the main thread blocks HTTP requests. Use `jobs.createWorker()` (paired with `@nocobase/jobs/worker`) to offload computation to a Node.js Worker Thread:

```ts
// server/workers/build-report.ts (module mode)
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // Run CPU-intensive computation
    await context.reportProgress(100);
  }
}
```

```ts
// Create and register the worker-thread job in Provider.boot()
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- In addition to module mode (`WorkerJob` / `WorkerScheduleJob` plus bidirectional RPC via `createWorkerRpc`), native mode is also supported: `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` (if using `transferList`, `workerOptions` must be a function returning options per execution).
- `abortTimeout` defaults to `5000` ms (`0` terminates the worker thread immediately upon cancellation). Worker modules are reloaded inside the child thread, so always use `import type` when importing types from host modules to avoid triggering side effects.

## Production configuration: Tuning and the Enterprise Redis backend

The default configuration works out of the box for single-node development. When you need to adjust concurrency and retry counts, or prepare for multi-instance production deployment, configure the `jobs` section in `config.yml`.

### Tuning local concurrency and retries (config.yml)

The `jobs` configuration section enforces **strict top-level validation**: only `default` and `backends` are allowed at the root. Any legacy top-level key (such as `jobs.memory` or `jobs.redis`), even if unselected, throws directly during startup validation.

The default template's `server/config/jobs.ts` uses `validateAppJobsConfig` to preconfigure the single-process `memory` backend (default persistence path `storage/jobs`, default `concurrency` and `attempts` both `1`, `backends.*.connection.password` and `url` automatically marked as secrets, and no built-in `JOBS_*` environment variables). Tune it in `config.yml` as needed:

```yaml
# Example tuning in config.yml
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

| Option | Default | Description |
| --- | --- | --- |
| `adapter` | Required | `'memory'` (built-in) or `'redis'` (Enterprise plugin) |
| `namespace` | `appName` | Physical isolation namespace; used as the BullMQ prefix on Redis |
| `concurrency` | `1` | Local concurrency within a single executor instance (positive integer, not a cluster-wide cap) |
| `attempts` | `1` | Maximum execution attempts for ordinary failures (including the initial run, positive integer) |
| `persistence.path` | `storage/jobs` | State file directory used by `memory` only |

**Backend resolution order and single-process `memory` boundaries**:

1. The explicit `name` passed to `getJobExecutor(scope, name?)` (when not `'default'` and declared in `jobs.backends`);
2. `jobs.default` (**throws directly** if configured to a name missing from `jobs.backends`);
3. Fallback to built-in `memory` (logs a warning outside `develop` / `development` environments).

Single-process `memory` flushes state to `storage/jobs/` only on graceful shutdown. Force-killing the process can lose jobs or replay old ones, and **multiple processes must never share the same state directory**. Within one process, two `memory` configurations pointing to the same one-off job state file share one executor and throw if their `concurrency` or `attempts` differ.

### Multi-instance deployment: Switching to the Enterprise Redis backend

> [!NOTE]
> The Redis execution backend is provided by the Enterprise plugin `@nocobase/app-plugin-jobs-redis`. Community and Professional templates do not include this plugin; Enterprise templates preinstall it without enabling it, so before using it you must explicitly register `@nocobase/app-plugin-jobs-redis/server` in `server/plugins.ts` on every producer and consumer instance.

After registering the plugin, switch the default backend to `redis` in `config.yml`:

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

- **No silent fallback**: Selecting `adapter: redis` without registering the Redis plugin throws `JobsBackendNotRegisteredError` and never silently falls back to `memory`.
- **Redis operational requirements**: Enable persistence and set `maxmemory-policy noeviction`. Connecting to Redis Cluster is not recommended (if required, include a `{hash-tag}` in `namespace`). `removeOnComplete` defaults to `{ count: 1000 }` and `removeOnFail` defaults to `{ age: 604800 }` (7 days, in seconds).

## Unit testing

In unit tests, call the synchronous `createTestJobExecutorService()` helper exported from `@nocobase/jobs/testing` to create a test service backed by an isolated temporary directory without booting the full application. When testing recurring jobs, call `schedule.triggerNow()` and wait for the `ScheduleEnd` event via `schedule.subscribe(...)` before asserting:

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('runs a scheduled job via triggerNow', async () => {
  const harness = createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('@my-app/reports');
  let runs = 0;

  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  schedule.subscribe(async (event) => {
    if (event.name === 'ScheduleEnd' && event.jobName === 'ping') {
      resolveDone();
    }
  });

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
  await done;

  expect(runs).toBe(1);
});
```

Multi-instance competing consumption and failover recovery must be verified against a real Redis environment with `@nocobase/app-plugin-jobs-redis` (see [Testing](../testing.md)).

## Related documentation

- [Scheduler](scheduler.md): Schedule admin UI, distributed overlap leases, run history, and online configuration
- [Queues](queues.md): Task queues supporting delays, priorities, deduplication, and global rate limiting
- [Message broker](message-broker.md): Cross-module asynchronous events backed by transactional Outbox and idempotent Inbox
- [Service tokens](../../reference/service-tokens.md): Quick reference for core and plugin service token import paths
- [Testing](../testing.md): Isolated test environments and integration test organization
