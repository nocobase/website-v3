---
title: Queues
metaDescription: "Use @nocobase/queue and queueServiceToken in NocoBase 3 for delayed delivery, priorities, custom jobId deduplication, global rate limits, active cancellation, multi-handler channels, and Enterprise BullMQ Redis."
---

`@nocobase/queue` and `@nocobase/app-server/queue` provide a channel-based JSON message queue (`producer`, `consumer`, `manager`). The default template registers `QueueServiceProvider` (`queueServiceToken`) in `server/app.ts` and single-process persistence in `server/config/queue.ts`.

## Choosing between Queues and Background jobs

Default to [Background jobs](jobs.md) (`@nocobase/jobs`) for ordinary one-off and recurring tasks. Choose `@nocobase/queue` only when you need features Jobs intentionally omits:

| Capability | `@nocobase/jobs` | `@nocobase/queue` |
| --- | --- | --- |
| Per-message `delay` and `priority` | No | Yes |
| Custom `jobIdProducer` deduplication and `publishMany` batches | No | Yes |
| Cross-instance global `rateLimit` and runtime `configure` / `drain` | No | Yes |
| Active cancellation (`cancelJob` / `cancelAllJobs`) | No | Yes |
| Local multi-handler channel fan-out (`withChannel`) | No | Yes |
| Transactional Outbox and idempotent Inbox | See [Message broker](message-broker.md) | See [Message broker](message-broker.md) |

## Configuration and backend options

### server/config/queue.ts and strict root schema

Like `jobs`, `queue` allows only `default` and `backends` at the root (legacy top-level backend keys fail `validateAppQueueConfig`; there are no built-in `QUEUE_*` env vars). **Note the adapter name is camelCase `inMemory`** (not `memory`):

```yaml
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

Backend options and precedence (per-publish options > `manager.configure()` > backend config > defaults):

| Field | Default | Description |
| --- | --- | --- |
| `adapter` | Required | `'inMemory'` (built-in) or `'redis'` (Enterprise plugin) |
| `namespace` | `appName` | Physical namespace (non-blank, no control chars, max 256 UTF-8 bytes) |
| `concurrency` | `1` | Per-instance per-queue concurrency (positive integer) |
| `rateLimit` | None | `{ max, duration }` (ms, shared globally across instances); `null` removes stored limit |
| `attempts` | `1` | Maximum attempts including the first run |
| `backoff` | None | Milliseconds or `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }` (BullMQ built-in strategies only) |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | History retention (`age` in seconds) |
| `jobIdProducer` | None | Code-only `(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | `inMemory` only (rejected on other adapters) |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | Setup, shutdown drain, and interruption grace budgets (ms) |

### Built-in inMemory vs. Enterprise Redis backend

- **Built-in `inMemory`**: Forbids `connection` and `queueBackend`; writes `<persistence.path>/queue.<base64url>.state.json` only on clean shutdown (crashes lose in-memory changes). Single-process development/testing only.
- **Enterprise `@nocobase/app-plugin-queue-redis`** (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`): Backed by BullMQ 6.3.6. Preinstalled in Enterprise `devDependencies` only; register `@nocobase/app-plugin-queue-redis/server` explicitly in `server/plugins.ts`:

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- Selecting an unregistered adapter throws at startup (never silently falls back to `inMemory`); `setup()` validates every backend whose adapter is registered.
- Redis requires persistence and `maxmemory-policy noeviction`. **Redis Cluster and ioredis `keyPrefix` are not supported.** For a custom BullMQ `BackendFactory`, register `new RedisQueueImplementation({ custom: factory })` from a custom provider and select it via `queueBackend`.

## Publishing messages

### Single and batch publishing with producer

`QueueServiceProvider.start()` runs `queueService.setup()`, so publishing is only allowed after startup completes:

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// Single message with delay, priority, and custom deduplication ID
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  { delay: 5_000, priority: 10, jobId: 'export-order-1' },
);

// Batch publish
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

The first call to `producer`, `consumer`, or `manager(queue, configKey?)` permanently binds that logical queue name to the resolved backend key; passing a conflicting `configKey` later throws.

### Priority order, job ID rules, and serialization boundaries

- **Priority trap**: Matching BullMQ 6.3.6, **unprioritized jobs (`priority: 0` or omitted) run FIRST**, before prioritized jobs (`1..2097151`, where lower numbers have higher priority).
- **Custom `jobId` rules**: Must be a non-empty string, **cannot be a pure integer string** (such as `'123'`), and **cannot contain `:` unless it has exactly 3 colon-separated segments**. Deduplication applies only while the job exists in waiting/delayed/active queues or retained history (`inMemory` does not persist history across restarts).
- **Serialization and budget**: Top-level `undefined` becomes `{}`, `Date` becomes an ISO string, and `BigInt`/cycles throw. Publishing enforces a hard **10-second** budget (including lazy open); a timeout does not guarantee the job was not persisted. On Redis, `publishMany` uses a pipeline that can partially succeed on network errors—pair retries with a stable `jobIdProducer`.

## Consuming messages and channel dispatch

### Registering consumers in boot with withChannel

Register consumers in `ServiceProvider.boot()` (before `QueueServiceProvider.start()` calls `setup()`) and await unregistration in `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

### Competing instances and local multi-handler semantics

- **Across instances**: Competing consumers—only **one** instance claims each message.
- **Within the claiming instance**: Every handler registered on that queue runs **in parallel** on its own cloned message copy. If any handler throws, the entire job fails and **all handlers re-run on retry**. If every handler skips the channel via `withChannel`, the job completes.
- **Deadlock warning**: **Never `await unregister()` inside the handler itself**—`unregister()` waits for in-flight runs to settle and will deadlock. Unregistering the last handler pauses local consumption automatically.

### Worker-thread consumption

Call `queue.createWorker(entry, options?)` to build a worker-thread `ConsumeHandler` (default export `WorkerConsumeHandler<T, THost>` in module mode, or `mode: 'native'` with `defineWorker`; import `createWorkerRpc` from `@nocobase/worker-thread`). Worker threads terminate immediately once cancellation/shutdown grace triggers; account for thread count scaling with `concurrency`.

## Runtime management, cancellation, and shutdown

### Dynamic configuration, draining, and cancelling jobs

Use `const manager = queue.manager('order-sync')`:

- `await manager.configure({ concurrency, rateLimit, attempts, backoff })` updates runtime options.
- `await manager.drain({ delayed?: boolean })` clears waiting (and optionally delayed) jobs.
- `await manager.cancelJob(jobId, reason?)` / `cancelAllJobs(reason?)` abort **locally running jobs only** and fail them with `UnrecoverableError` (no retry), even if the handler ignores `signal` and resolves.

### Graceful shutdown and requeuing

`queueService.shutdown()` stops claiming new jobs, waits up to `shutdownTimeoutMs` (default 30s; running jobs may still publish during this window), then interrupts and waits `cancellationGraceMs` (default 5s). Jobs aborting on shutdown are requeued without spending `attempts`; handlers ignoring abort past the grace window cause `shutdown()` to reject.

## Deprecated plugin declaration and testing

> [!WARNING]
> **`defineServerPlugin({ queue: { jobs } })` is deprecated and ignored at runtime**: Startup logs a warning for plugins declaring `queue.jobs`, and `pnpm nocobase plugin inspect` reports `SERVER_QUEUE_JOBS_DEPRECATED`. Always register queue handlers via `queueServiceToken` in `ServiceProvider.boot()`, or move standard work to [Background jobs](jobs.md).

Testing (see [Testing](../testing.md)): use `inMemory` with an isolated `persistence.path` to test delays, priority ordering (`0` before `1`), `jobId` dedup, `withChannel`, `cancelJob` non-retry, and shutdown requeuing. Validate global `rateLimit` and BullMQ failover against real Redis.
