---
title: Worker threads
deprecated: true
---

Handlers for [background jobs](jobs.md) and [task queues](task-queues.md) run on the main thread by default. A long synchronous computation in a handler blocks the event loop, and the application cannot answer other requests until it ends. `@nocobase/jobs` and `@nocobase/queue` both provide `createWorker`, which runs such work in a Node.js Worker thread while keeping the existing submission, retry and shutdown flow. Both are built on `@nocobase/worker-thread` and require Node.js 24 or later.

## When to use Worker threads

Use them for CPU-heavy work, such as compressing or generating files, aggregating many records or parsing large documents. Work that mostly waits on the database, HTTP or file I/O does not block the event loop and can stay on the main thread.

Every execution (each background job attempt, each schedule firing, each queue message delivery and retry) starts a new Worker thread, which exits when the execution ends; there is no thread pool. Starting a Worker thread has a fixed cost, so very short work is not worth moving into one.

Worker threads do not change how work is queued. Concurrency, retries, persistence and recovery stay with the executor or queue and its backend; there is no second queue and no extra retry. The number of Worker threads running at once equals the number of executions in progress:

- For background jobs, an executor's `concurrency` also limits how many Worker threads it runs.
- For task queues, each matching Worker handler on a message takes its own Worker thread. With `concurrency` set to 4 and two matching Worker handlers, up to 8 Worker threads run at once.

## Using them in background jobs

The examples below compress order export files with Brotli. `brotliCompressSync` is a synchronous, CPU-heavy operation: on the main thread it blocks requests, in a Worker thread it does not.

### Declare an ordinary job

Put each Worker job in its own module and import the declaration types from `@nocobase/jobs/worker`. An ordinary job extends `WorkerJob<TPayload>` instead of `Job`:

```ts
// server/order-exports/compress.worker.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export interface CompressExportInput {
  readonly filePath: string;
}

export default class CompressExportJob extends WorkerJob<CompressExportInput> {
  static readonly jobName = 'orders.compress-export';

  override async execute({
    signal,
    reportProgress,
  }: JobExecutionContext): Promise<void> {
    const contents = await readFile(this.payload.filePath, { signal });
    signal.throwIfAborted();
    // The synchronous compression runs in the Worker thread and does not block the main thread
    const compressed = brotliCompressSync(contents);
    await writeFile(`${this.payload.filePath}.br`, compressed, { signal });
    await reportProgress(100);
  }
}
```

The class must declare its own `static readonly jobName`, following the same rules as ordinary jobs. `execute` receives the usual `JobExecutionContext`, so it can read `signal`, `jobId` and `attempt` and report progress through `reportProgress`. A Worker thread can use Node.js modules such as `node:fs` and `node:zlib` directly, but it has no access to the application's service container or database connections; for business data, see [Calling main-thread services](#calling-main-thread-services).

A `WorkerJob` is not a `Job` and cannot be registered directly; convert it with `createWorker` first.

### Declare a schedule job

A schedule job is still an object with `name`, `options` and `payload`, typed with `WorkerScheduleJob<TPayload>`. The rule below compresses the CSV files in the export directory that have not been compressed yet, every night:

```ts
// server/order-exports/compress.schedule.worker.ts
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerScheduleJob } from '@nocobase/jobs/worker';

const schedule: WorkerScheduleJob<{ directory: string }> = {
  name: 'nightly-export-compression',
  options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
  payload: { directory: '/data/order-exports' },
  async execute({ signal }) {
    const names = await readdir(this.payload.directory);
    const pending = names.filter(
      (name) => name.endsWith('.csv') && !names.includes(`${name}.br`),
    );
    for (const name of pending) {
      signal.throwIfAborted();
      const filePath = join(this.payload.directory, name);
      const contents = await readFile(filePath, { signal });
      await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
    }
  },
};

export default schedule;
```

When the rule fires, `this` in `execute` is the declared object, so `this.payload` is available. The context is the usual `ScheduleExecutionContext`, without progress or attempts. The directory is only for illustration; use the storage directory your application configures. For timing options, see [Scheduled jobs](scheduling.md).

### Register and submit

Resolve the service from the host's `jobExecutorServiceToken`, and pass the Worker module's file URL and the type of its export to `createWorker`:

```ts
// server/order-exports/start.ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressSchedule from './compress.schedule.worker.js';
import type CompressExportWorker from './compress.worker.js';

export async function startExportCompression(container: ServiceResolver) {
  const jobs = container.resolve(jobExecutorServiceToken);

  const CompressExportJob = await jobs.createWorker<
    typeof CompressExportWorker
  >(new URL('./compress.worker.js', import.meta.url));
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(CompressExportJob);
  await executor.setup();

  const schedule = await jobs.createWorker<typeof compressSchedule>(
    new URL('./compress.schedule.worker.js', import.meta.url),
  );
  const scheduler = jobs.getScheduleExecutor('@example/orders');
  await scheduler.addJob(schedule);
  await scheduler.setup();

  return {
    executor,
    scheduler,
    compress: (filePath: string) =>
      executor.addJob(new CompressExportJob({ filePath })),
  };
}
```

`createWorker` imports the module on the main thread, checks the export and reads its `jobName`, or a schedule job's `name`, `options` and `payload`. It does not run `execute` or start a Worker thread. The payload type is inferred from the export, so nothing needs to be repeated when submitting.

- An ordinary job becomes a class that extends `Job`. Use that same class for both `registerJob` and `addJob`. Every `createWorker` call returns a new class, and an executor rejects a second class under a registered name, so create it once and keep it.
- A schedule job becomes a plain `ScheduleJob` object for `ScheduleExecutor.addJob`; rule comparison and updates work as for any other schedule job.
- The URL points at the file loaded at runtime. After a TypeScript build, point it at the emitted `.js` file.
- For a named export, select it with `exportName`; the default is `default`.

As with other background jobs, call the start function in the Provider's `start()` and keep the executor, submit through the saved class from business code, and shut the executor down in `shutdown()`. For receipts, payload limits and the executor lifecycle, see [Background jobs](jobs.md).

## Using them in task queues

### Write the consume function

Put the consume function in its own module as the default export. Its parameters are the same as an ordinary consume handler's:

```ts
// server/order-exports/compress.consumer.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerConsumeHandler } from '@nocobase/queue';

const consume: WorkerConsumeHandler<{ filePath: string }> = async (
  _channel,
  { filePath },
  signal,
) => {
  const contents = await readFile(filePath, { signal });
  signal.throwIfAborted();
  // The synchronous compression runs in the Worker thread and does not block the main thread
  await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
};

export default consume;
```

The queue ignores return values; await writes and other effects that must complete before returning.

### Register the consumer

`queue.createWorker` synchronously returns an ordinary consume handler, which you can filter by channel with `withChannel` like any other handler:

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressConsumer from './compress.consumer.js';

export function consumeExportCompression(container: ServiceResolver) {
  const queue = container.resolve(queueServiceToken);
  const handler = queue.createWorker<typeof compressConsumer>(
    new URL('./compress.consumer.js', import.meta.url),
  );
  return queue.consumer('orders').consume(withChannel('compress', handler));
}

export async function requestExportCompression(
  container: ServiceResolver,
  filePath: string,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('compress', { filePath });
}
```

Registration does not load the module; the default export is loaded in the Worker thread when a message is handled. As with other consumers, register in the Provider's `boot()` and keep the returned unregister function, then await it during shutdown; publish after the queue has started. Unregistering waits for handling already in progress to end, including the exit of its Worker threads.

## Calling main-thread services

A Worker thread has no access to the application's service container, database connections or request context. When it needs to read or write business data, the main thread defines a set of methods and passes them to `createWorker` through `createWorkerRpc`; the Worker thread calls them through `host`. The example below totals one sales channel's order amounts per customer: the Worker thread reads order lines from the main thread, computes in the Worker thread, and hands the result back to the main thread to save.

First, define the methods on the main-thread side. Your application provides `OrderSummaryServices`, such as a Repository or business service; `createOrderSummaryHost` exposes only the two methods the Worker thread needs:

```ts
// server/order-summary/host.ts
export interface OrderLine {
  readonly customerId: string;
  readonly amount: number;
}

export interface OrderSummaryServices {
  readonly orders: {
    listLines(salesChannel: string): Promise<OrderLine[]>;
  };
  readonly summaries: {
    save(salesChannel: string, totals: Record<string, number>): Promise<void>;
  };
}

export function createOrderSummaryHost(services: OrderSummaryServices) {
  return {
    loadOrderLines: (salesChannel: string) =>
      services.orders.listLines(salesChannel),
    saveSummary: (salesChannel: string, totals: Record<string, number>) =>
      services.summaries.save(salesChannel, totals),
  };
}

export type OrderSummaryHost = ReturnType<typeof createOrderSummaryHost>;
```

The Worker module declares the main-thread methods it needs as the second type parameter and gets `host` from the second parameter of `execute`. In the Worker thread, every main-thread method returns a promise:

```ts
// server/order-summary/summary.worker.ts
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob, type WorkerContext } from '@nocobase/jobs/worker';

import type { OrderSummaryHost } from './host.js';

export default class OrderSummaryJob extends WorkerJob<
  { salesChannel: string },
  OrderSummaryHost
> {
  static readonly jobName = 'orders.summary';

  override async execute(
    { signal }: JobExecutionContext,
    { host }: WorkerContext<OrderSummaryHost>,
  ): Promise<void> {
    const lines = await host.loadOrderLines(this.payload.salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const line of lines) {
      totals[line.customerId] = (totals[line.customerId] ?? 0) + line.amount;
    }
    await host.saveSummary(this.payload.salesChannel, totals);
  }
}
```

At registration, wrap the methods with `createWorkerRpc` and pass the result to `createWorker` as `rpc`:

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { createWorkerRpc } from '@nocobase/worker-thread';

import { createOrderSummaryHost, type OrderSummaryServices } from './host.js';
import type OrderSummaryWorker from './summary.worker.js';

export async function startOrderSummaries(
  container: ServiceResolver,
  services: OrderSummaryServices,
) {
  const jobs = container.resolve(jobExecutorServiceToken);
  const rpc = createWorkerRpc(createOrderSummaryHost(services));
  const OrderSummaryJob = await jobs.createWorker<typeof OrderSummaryWorker>(
    new URL('./summary.worker.js', import.meta.url),
    { rpc },
  );
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(OrderSummaryJob);
  await executor.setup();
  return { executor, OrderSummaryJob };
}
```

Schedule jobs work the same way: `execute` in a `WorkerScheduleJob<TPayload, THost>` also gets `host` from its second parameter. In task queues, `host` is in the fourth parameter of the consume function, and registration passes `rpc` the same way:

```ts
const consume: WorkerConsumeHandler<{ salesChannel: string }, OrderSummaryHost> =
  async (_channel, { salesChannel }, signal, { host }) => {
    const lines = await host.loadOrderLines(salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const { customerId, amount } of lines) {
      totals[customerId] = (totals[customerId] ?? 0) + amount;
    }
    await host.saveSummary(salesChannel, totals);
  };

const handler = queue.createWorker<typeof consume>(
  new URL('./summary.consumer.js', import.meta.url),
  { rpc: createWorkerRpc(createOrderSummaryHost(services)) },
);
```

The application or plugin that calls `createWorkerRpc` declares `@nocobase/worker-thread` as a dependency.

- `createWorkerRpc` takes a plain object of functions and nested namespaces. Only the object's own enumerable function properties can be called, and `then` cannot be used as a namespace name. Expose only the methods Worker threads need, and validate arguments and permissions inside them.
- The main-thread type a Worker module declares is checked at the `createWorker` call: a missing method or an incompatible signature fails to compile. A Worker module that calls no main-thread methods can omit `rpc`. The methods provided can be more than one Worker module needs, and one set can be shared by several Worker modules.
- Arguments and results are structured clones. Pass data such as IDs and records, not service objects, functions or connections.
- A main-thread call waits at most 30 seconds by default. A timeout, cancellation or the end of the Worker thread only stops the wait on the Worker side; an operation already started on the main thread can still complete and commit. Pass a cancellation signal to operations that support it, and make writes that may be retried idempotent.

## Writing Worker modules

- **Modules load more than once.** Every execution loads the module again in a new Worker thread, and the background jobs `createWorker` also imports it once on the main thread first. The main thread and Worker threads share no classes, singletons or static state, and module state is fresh at the start of every execution.
- **Keep the top level to declarations.** Do not open connections, start timers, call `defineWorker` or compute at the top level of the module.
- **Import main-thread services as types only.** A module's imports also load in the Worker thread, so import main-thread services and files such as `host.ts` with `import type` only.
- **Data is copied.** A background job's payload reaches the Worker thread as a structured clone; a queue message goes through the queue's JSON serialization first. Changing them in the Worker thread does not affect the main thread.
- **Use the runtime file extension.** In a TypeScript build, write the compiled `.js` in `new URL()` and import paths.

## Native Worker entries

Without background jobs or task queues, `runWorker` from `@nocobase/worker-thread` runs one computation directly in a Worker thread while the main thread waits for the result. For example, before importing an order CSV, parse and validate the whole file in a Worker thread and return the result to the API.

The entry file calls `defineWorker` once at the top level. Its handler receives the task data and the Worker context, and its return value is the result:

```ts
// server/order-imports/validate-worker.ts
import { readFile } from 'node:fs/promises';

import { defineWorker } from '@nocobase/worker-thread/worker';

export interface ValidateTask {
  readonly filePath: string;
}

export interface ValidateResult {
  readonly rows: number;
  readonly errors: string[];
}

defineWorker<ValidateTask, ValidateResult>(async ({ filePath }, { signal }) => {
  const text = await readFile(filePath, { encoding: 'utf8', signal });
  const lines = text.split('\n').filter((line) => line.length > 0);
  const errors: string[] = [];
  for (const [index, line] of lines.entries()) {
    const [orderNo, , amount] = line.split(',');
    if (!orderNo || Number.isNaN(Number(amount))) {
      errors.push(`Line ${index + 1}: invalid order row`);
    }
  }
  return { rows: lines.length, errors };
});
```

The main thread starts the Worker thread with `runWorker`. Each call starts a new Worker thread and returns only after that thread has exited:

```ts
// server/order-imports/validate.ts
import { runWorker } from '@nocobase/worker-thread';

import type { ValidateResult, ValidateTask } from './validate-worker.js';

export async function validateOrderImport(
  filePath: string,
  signal: AbortSignal,
): Promise<ValidateResult> {
  const outcome = await runWorker<ValidateTask, ValidateResult>({
    entry: new URL('./validate-worker.js', import.meta.url),
    task: { filePath },
    signal,
    taskTimeout: 60_000,
  });
  if (outcome.status === 'done') return outcome.value;
  if (outcome.status === 'failed') throw outcome.error;
  throw signal.reason;
}
```

`runWorker` returns one of three outcomes: `done` with the return value, `failed` with an error, or `interrupted` when `signal` aborted. It does not limit concurrency. When requests trigger it, limit how many Worker threads run at once yourself, so that a burst of requests does not start a burst of threads.

| Option | Meaning |
| --- | --- |
| `entry` | Any form `new Worker` accepts: an absolute path, a path relative to the working directory, a `file:` or `data:` URL, or source code with `workerOptions: { eval: true }`. Use only trusted, server-owned entries |
| `task` | Data passed to the handler, as a structured clone |
| `signal` | Notifies the Worker thread when aborted; an already-aborted signal starts no Worker thread |
| `abortTimeout` | Milliseconds to wait after an abort for the Worker thread to finish on its own before it is terminated. Defaults to 5000; `0` terminates at once |
| `startupTimeout` | Milliseconds to wait for the entry to finish its handshake. Defaults to 30000 |
| `taskTimeout` | Maximum milliseconds of execution after the handshake; the Worker thread is terminated when it expires. No limit by default |
| `onProgress` | Receives progress the handler reports through `reportProgress`; without it, progress is discarded |
| `rpc` | Main-thread methods created with `createWorkerRpc`; see [Calling main-thread services](#calling-main-thread-services) |
| `workerOptions` | Passed to `new Worker` unchanged. When transferring buffers or ports, pass a function that creates fresh `workerData` and `transferList` for each execution |

The `createWorker` of background jobs and task queues also accepts `mode: 'native'` to wrap such a `defineWorker` entry. Background jobs additionally need `type: 'job'` and `name`, or `type: 'schedule'` with `name`, `options` and `payload`; a task queue entry receives `{ channel, message }`. For the exact input formats, see the interface links below.

## Failures, cancellation and shutdown

An error thrown in a Worker thread returns to the main thread with its name, message, stack and any cloneable `code` and `cause`. Each of the following counts as one failure and is handled by the background job's `attempts` or the queue's retry settings:

- The handler throws an error
- The module's export is invalid, or the Worker thread fails to start
- The payload cannot be cloned, or an uncaught exception occurs in the Worker thread
- The Worker thread exits without a result
- A main-thread method call fails

For background jobs, such a failure is reported with the event reason `execute-failed`. In a queue, a failing Worker handler, like any failing handler, makes the whole message retry; see [Delivery behavior](task-queues.md#delivery-behavior).

Cancellation and shutdown differ between background jobs and task queues:

| Situation | Background jobs | Task queues |
| --- | --- | --- |
| Executor or queue shuts down | The Worker thread's `signal` aborts; a Worker thread that has not ended after `abortTimeout` (default 5000 ms, `0` means immediately) is terminated | The queue first waits for its configured shutdown period, then stops the Worker thread; interrupted messages return to waiting |
| Explicit cancellation | No separate cancellation API | The manager's `cancelJob()` terminates the Worker thread at once; the message fails without a retry |
| Result after an interruption | An ordinary job keeps its job ID and is recovered on the next start without spending an attempt; the schedule firing fails and the rule stays | A message whose result was accepted before shutdown stays complete |

Purely synchronous computation, such as a running `brotliCompressSync`, cannot see the abort signal and is terminated only after the grace period. For background jobs, an aborted ordinary job that still completes normally counts as complete; any other error after the abort, such as an `AbortError` from the handler's own timeout, remains an ordinary failure.

After a Worker thread is terminated, main-thread operations it started can continue, so keep writes idempotent, for example with the background job's `jobId` or a stable business key.

## Interfaces and implementation

- [Jobs worker threads](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/README.md#running-cpu-heavy-work-in-worker-threads)
- [Jobs worker examples](https://github.com/nocobase/nocobase/tree/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/examples)
- [Queue Worker handlers](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/README.md#running-cpu-intensive-handlers-in-worker-threads)
- [Queue Worker example](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/examples/with-rpc.ts)
- [Worker thread runner](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/worker-thread/README.md)
