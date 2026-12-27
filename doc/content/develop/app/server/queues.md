---
title: Queues
metaDescription: "Step-by-step guide to @nocobase/queue and queueServiceToken in NocoBase 3: channel consumption and publishing in two steps, delay, priority, and jobIdProducer deduplication, multi-handler fan-out, runtime rate limiting and cancellation, worker-thread consumption, and the Enterprise Redis backend."
---

When your workload needs more than basic background execution—such as **delayed delivery, message priorities, custom deduplication keys, cross-instance global rate limiting, or active cancellation of running tasks**—use NocoBase 3's built-in queue service (`@nocobase/queue` and `@nocobase/app-server/queue`).

The default template already registers `QueueServiceProvider` (providing `queueServiceToken`) in `server/app.ts` and preconfigures a ready-to-use single-process `inMemory` backend in `server/config/queue.ts`. **No extra configuration is needed during development: write your consumers and publishers and run them immediately.**

> [!TIP]
> Prefer [Background jobs](jobs.md) for ordinary one-off background jobs and recurring schedules. For asynchronous events that must commit atomically with business database transactions (Outbox / Inbox), see [Message broker](message-broker.md).

## When to use queues

| Capability | [Background jobs](jobs.md) (`@nocobase/jobs`) | Queues (`@nocobase/queue`, this page) |
| --- | --- | --- |
| Delayed delivery (`delay`) and message priority (`priority`) | Not supported | Supported |
| Custom `jobIdProducer` deduplication and batch publishing (`publishMany`) | Not supported | Supported |
| Cross-instance global rate limiting (`rateLimit`) and runtime `configure` / `drain` | Not supported | Supported |
| Active cancellation of running jobs (`cancelJob` / `cancelAllJobs`) | Not supported | Supported |
| Parallel multi-handler fan-out by channel (`withChannel`) within a consuming instance | Not supported | Supported |
| Transactional event publishing and idempotent consumption deduplication | See [Message broker](message-broker.md) | See [Message broker](message-broker.md) |

## Quick start: Consuming and publishing

In NocoBase 3, queues are organized around a **logical queue name (`queue`) and message channel (`channel`)**. Consumers must be registered before application startup completes (`ServiceProvider.boot()`), and business code publishes messages after the application is ready.

### Step 1: Register a consumer in a Provider

In `ServiceProvider.boot()` (before `QueueServiceProvider.start()` runs `setup()`), resolve `queueServiceToken`, filter by channel with `withChannel()` to register a consume handler, and await the unregister function in `shutdown()`:

```ts
// server/providers/order-queue.ts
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
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **Never `await unregister()` inside a consume handler**: `unregister()` waits for all in-flight handlers to settle, so calling it from within itself causes a permanent deadlock. When the last handler on a queue is unregistered, local consumption pauses automatically.

### Step 2: Publish messages in routes or services

Once `QueueServiceProvider.start()` finishes initialization, call `producer.publish()` or `publishMany()` from route handlers or business services:

```ts
// Inside a route handler or business service
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// Single publish (supports delay, priority, and custom deduplication key producer)
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// Batch publish (validates serialization and options for all items before writing together)
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **Custom job IDs are set only through `jobIdProducer`**: `PublishOptions` enforces strict allowlist validation and does not have a `jobId` field; passing an undeclared field throws a `TypeError` at runtime.
- **Permanent backend key binding**: The first call to `producer`, `consumer`, or `manager(queue, configKey?)` permanently binds that logical queue name to the resolved backend configuration key. Subsequent calls for the same queue with a `configKey` resolving to a different backend throw immediately.

## Core semantics and runtime control

### Consumption semantics, priority, and deduplication boundaries

- **Competing across instances, parallel fan-out locally**: In a cluster, each message is claimed by only **one** instance. That instance invokes all handlers registered on the queue in parallel (each receiving its own deserialized copy of the message). If any handler throws, the entire job fails and **all handlers run again on retry**. If every handler skips the channel via `withChannel`, the job is treated as completed.
- **Priority ordering trap**: Matching BullMQ, **jobs without priority (`priority: 0` or omitted) run first**, followed by prioritized jobs in ascending order `1..2097151` (lower numbers have higher priority).
- **Custom `jobId` rules**: `jobIdProducer` must return a non-empty string, **cannot be a pure numeric string** (such as `'123'`), and **cannot contain `:` unless composed of exactly 3 colon-separated segments**. Deduplication applies only while the job remains waiting, delayed, active, or retained in completed/failed history (`inMemory` does not preserve history across restarts).
- **Serialization and 10-second publish budget**: A top-level `undefined` message becomes `{}`, `Date` converts to an ISO string, and `BigInt` or circular references throw. Each publish has a hard **10-second** budget (including lazy queue opening); a timeout error does not guarantee the message was not persisted. On Redis, `publishMany` uses a pipeline that may partially write on network errors, so pair batch retries with a stable `jobIdProducer`.

### Dynamic configuration, draining, cancellation, and graceful shutdown

Manage a queue at runtime via `const manager = queue.manager('order-sync')`:

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`**: Dynamically adjusts runtime parameters. Note that only **`rateLimit` takes effect globally across instances** (pass `null` to clear a stored rate limit); all other options modify only the current instance.
- **`await manager.drain({ delayed?: boolean })`**: Clears waiting (and optionally delayed) jobs in the physical queue, affecting all instances sharing that physical queue.
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`** (**synchronous methods, do not `await`**): Sends cancellation signals only to jobs **currently running on this instance**; `cancelJob` returns a `boolean` indicating whether a running job was matched. Cancelled jobs fail with `UnrecoverableError` and do not retry, even if the handler ignores `signal` and returns normally.
- **Graceful shutdown and interruption requeuing**: After stopping new job claims, `queueService.shutdown()` waits for running jobs to finish (up to `shutdownTimeoutMs`, default 30 seconds; running jobs may still call `publish` during this window). After timeout, it sends a shutdown interrupt and waits `cancellationGraceMs` (default 5 seconds). Jobs aborted due to shutdown interruption are returned to the waiting queue **without consuming `attempts`**; if a handler ignores the signal beyond the grace period, `shutdown()` rejects.

## Advanced: Worker-thread consumption

When consumption logic involves CPU-intensive work, use `queue.createWorker(entry, options?)` to synchronously create a `ConsumeHandler` running inside a Node.js Worker Thread:

```ts
// server/workers/export-order.ts (module mode, default export WorkerConsumeHandler)
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// Register in Provider.boot() (use import type only to avoid side effects on the main thread)
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- Besides module mode, native mode `{ mode: 'native', workerOptions }` is also supported (paired with `defineWorker`; when passing `transferList`, `workerOptions` must be a function returning options per execution), with bidirectional RPC via `createWorkerRpc` from `@nocobase/worker-thread`.
- Once the shutdown or cancellation grace period expires, `createWorker` terminates the worker thread directly. Keep in mind that high `concurrency` multiplies the number of worker threads by the concurrency slots.

## Production configuration: Tuning and the Enterprise Redis backend

### Tuning local concurrency and retries (config.yml)

Like `jobs`, the `queue` configuration root allows only `default` and `backends` (legacy flat top-level keys are rejected by `validateAppQueueConfig`, and there are no built-in `QUEUE_*` environment variables). **Pay special attention: the built-in memory adapter for queues is named camelCase `inMemory`** (not `memory`).

The default template's `server/config/queue.ts` preconfigures only the single-process `inMemory` backend (default `persistence.path: storage/queue`, default `concurrency` and `attempts` both `1`). Override concurrency, retries, or backoff in `config.yml` as needed:

```yaml
# Example tuning in config.yml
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

Full backend options and precedence order (per-publish options > `manager.configure()` > backend config > defaults):

| Option | Default | Description |
| --- | --- | --- |
| `adapter` | Required | `'inMemory'` (built-in) or `'redis'` (Enterprise plugin) |
| `namespace` | `appName` | Physical namespace (non-empty, no control characters, max 256 UTF-8 bytes) |
| `concurrency` | `1` | Per-instance, per-queue concurrency (positive integer) |
| `rateLimit` | None | `{ max, duration }` (milliseconds, cross-instance global rate limit); pass `null` to clear a stored limit |
| `attempts` | `1` | Maximum attempts on failure (including the initial run) |
| `backoff` | None | Milliseconds or `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }` (BullMQ built-in strategies only) |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | Retention policy for completed and failed history (`age` in seconds) |
| `jobIdProducer` | None | Code-only configuration: `(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | `inMemory` only (passing it on other adapters throws an error) |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | Startup, shutdown wait, and forced-interruption grace budgets (milliseconds) |

Built-in `inMemory` forbids `connection` and `queueBackend`. Its state file is written to `<persistence.path>/queue.<base64url>.state.json` only on clean shutdown; crashes lose unflushed changes, so use it strictly for single-process development and testing.

### Multi-instance deployment: Switching to the Enterprise Redis backend

> [!NOTE]
> The Redis queue backend is provided by the Enterprise plugin `@nocobase/app-plugin-queue-redis` (powered by BullMQ). Community and Professional templates do not include this plugin; Enterprise templates preinstall it without enabling it, so before using it you must explicitly register `@nocobase/app-plugin-queue-redis/server` in `server/plugins.ts` on every instance.

After registering the plugin, switch the default backend to `redis` in `config.yml`:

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

- **No silent fallback**: Selecting an unregistered adapter throws directly at startup and never silently falls back to `inMemory`. `setup()` validates all backend configurations whose adapters are registered.
- **Redis operational requirements**: Enable persistence and `maxmemory-policy noeviction`. **Redis Cluster and ioredis `keyPrefix` are not supported.** To provide a custom BullMQ `BackendFactory`, register `new RedisQueueImplementation({ custom: factory })` in an application-owned Provider and select it via `queueBackend`.

> [!NOTE]
> **Legacy plugin declaration migration note**: The legacy `defineServerPlugin({ queue: { jobs } })` declaration is deprecated and ignored at runtime (startup logs a warning, and `pnpm nocobase plugin inspect` reports `SERVER_QUEUE_JOBS_DEPRECATED`). Register queue consumers via `queueServiceToken` in `ServiceProvider.boot()`, or move standard work to [Background jobs](jobs.md).

## Related documentation

- [Background jobs](jobs.md): Ordinary one-off background jobs, recurring schedule executors, and worker threads
- [Message broker](message-broker.md): Cross-module asynchronous events backed by transactional Outbox and idempotent Inbox
- [Service tokens](../../reference/service-tokens.md): Quick reference for core and plugin service token import paths
- [Testing](../testing.md): Isolated test environments, single-node queue tests, and multi-instance Redis integration tests
