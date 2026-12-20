---
title: "Background jobs, message queues, and workers"
metaDescription: Reference for @nocobase/jobs, @nocobase/queue, @nocobase/message-broker, and @nocobase/worker-thread covering background jobs, schedules, task queues, transactional outbox/inbox messaging, and Worker threads.
---

NocoBase 3 provides four cooperating packages for work that runs outside an HTTP request: `@nocobase/jobs` for background jobs and recurring schedules, `@nocobase/queue` for channel-based task queues with delays, priorities, and rate limits, `@nocobase/message-broker` for transactional outbox/inbox messaging across independent subscriptions and external systems, and `@nocobase/worker-thread` for offloading CPU-heavy computation to Node.js Worker threads.

## Choosing background jobs, task queues, or message queues

Background jobs, task queues, and message queues all run code outside the request and retry after failures. They differ in who consumes the work and what they guarantee:

| Need | Background jobs (`@nocobase/jobs`) | Task queues (`@nocobase/queue`) | Message queues (`@nocobase/message-broker`) |
| --- | --- | --- | --- |
| Main purpose | Run background work | Queue this application's work and control how it runs | Deliver messages to independent subscriptions, consistently with the business transaction |
| Send only after the business transaction commits | No | No | `publish(message, { transaction })` writes the outbox in the same transaction |
| Several consumers of one message | No; one submission runs one Job class | Every handler on the queue processes the same job; the job completes only when all succeed, and a retry runs all of them again | Each subscription acknowledges, retries, and dead-letters on its own |
| Deduplication | None; each submission is a new job | A job ID that still exists adds nothing; once removed from history it can be added again | The inbox records `(subscription, messageId)` in the handler's transaction |
| Delay, priority, rate limit, cancellation | No | Yes | Delayed retries only |
| Physical names and message format | Derived | Derived; JSON in a private envelope | Configured per logical name to match resources in the middleware; byte bodies with headers |

Use message queues when an event must leave only after the business data commits, when a handler's database writes must take effect once per message, when several subscriptions must each receive every message, or when other systems produce or consume the messages. Use background jobs to run a piece of work outside the request, and task queues when you need delays, priorities, rate limits, or cancellation. Whether an external system is involved does not decide the choice.

When a subscription handler submits a background job or a task queue job, the submission and the inbox transaction are not atomic: submitting inside the transaction may submit again on a retry, and submitting after the commit may lose the hand-over in a crash. A task queue job can be deduplicated with a fixed job ID derived from the message. `addJob()` takes no ID, so a background job deduplicates on the result it writes, for example with a unique constraint on that data.

## Background jobs

Use `@nocobase/jobs` for work that should outlive an HTTP request. Resolve `jobExecutorServiceToken` from `@nocobase/app-server/jobs` to obtain executors scoped to a plugin or business area.

### Defining and submitting jobs

Place a task in a server directory, for example `server/jobs/count-orders-job.ts`:

```ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export class CountOrdersJob extends Job<{ orderIds: string[] }> {
  static readonly jobName: string = 'orders.count';

  async execute(context: JobExecutionContext): Promise<void> {
    context.signal.throwIfAborted();
    for (let index = 0; index < this.payload.orderIds.length; index += 1) {
      context.signal.throwIfAborted();
      await context.reportProgress(
        ((index + 1) / this.payload.orderIds.length) * 100,
      );
    }
  }
}
```

Payloads are persistent JSON values, and each attempt creates a fresh instance. Pass record IDs and required parameters, not connections, containers, functions, `Date`, `bigint`, or `undefined`. Represent dates as ISO strings.

Pass the application or plugin host's `app.container` to startup code and resolve the shared service through its public Token:

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { CountOrdersJob } from './count-orders-job.js';

export async function startOrderJobs(container: ServiceResolver) {
  const service = container.resolve(jobExecutorServiceToken);
  const executor = service.getJobExecutor('@example/orders');
  executor.registerJob(CountOrdersJob);
  await executor.setup();
  const receipt = await executor.addJob(
    new CountOrdersJob({ orderIds: ['order-1', 'order-2'] }),
  );
  return { executor, receipt };
}
```

Every consumer process registers task classes before `setup()`. Registration in the producer does not register a remote worker. Producer-only processes can call `setup({ consume: false })`. In an application, initialize the executor in a Provider's startup, submit from routes or business services, and await `shutdown()` during cleanup.

A receipt confirms acceptance, not completion. The application namespace, executor scope, and stable `jobName` identify persistent work. Avoid renaming them while pending tasks still depend on them.

### Responsibilities, storage, failure, and shutdown

The application supplies jobs configuration and adapters. Plugins use a stable package scope and register their own jobs. The example combines initialization and one submission to show the flow; real integration retains the executor and submits when business events occur. A plugin closes its executors, not the shared host Jobs service.

Job submission is not automatically atomic with a business database transaction. Work that must not be lost needs a durable pending record or outbox and idempotent consumption. See [Background tasks and queues](../app/server/background-tasks-and-queues.md) and the complete plugin Provider example in [Background jobs and i18n](../plugins/server/background-jobs-and-i18n.md).

Memory suits development; use Redis for distributed consumers. Memory cannot guarantee recovery after a process crash. Redis durability still depends on persistence and eviction settings.

Retries can repeat business operations, so make external calls and database writes idempotent. `reportProgress()` reports progress rather than authoritative business completion; local events are not durable task history. Observe the abort `signal` and finish cleanup before dependent resources close. CPU-heavy computation blocks the main thread; run it in Worker threads instead (see the Worker threads section below).

## Scheduled jobs

`ScheduleExecutor` triggers work using Cron or fixed intervals. Use it for code-defined cleanup, summaries, and synchronization. Use the scheduler plugin when operators need task lists, enable and disable controls, and execution records.

### Declaring schedules and timing options

Resolve `jobExecutorServiceToken` and call this startup function from a Provider:

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

export async function startOrderSchedule(
  container: ServiceResolver,
  runDigest: (signal: AbortSignal) => Promise<void>,
) {
  const service = container.resolve(jobExecutorServiceToken);
  const executor = service.getScheduleExecutor('@example/orders');
  await executor.addJob({
    name: 'daily-digest',
    payload: {},
    options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
    execute: async ({ signal }) => runDigest(signal),
  });
  await executor.setup();
  return executor;
}
```

`runDigest` is a business function supplied by the caller. Register rules before `setup()` so handlers exist when consumption begins. A stable name updates an existing rule; changing it does not remove the old rule.

| Setting | Meaning |
| --- | --- |
| `cron` | Five- or six-field Cron expression |
| `every` | Interval in milliseconds; mutually exclusive with `cron` |
| `tz` | Cron timezone; UTC by default |
| `startDate` / `endDate` | Scheduling boundaries |
| `limit` | Maximum number of occurrences |
| `immediately` | Immediate first execution for Cron, subject to start-time settings |

Declare the business timezone explicitly. Scheduling is not a real-time guarantee: load, downtime, and retries affect actual execution. Prefer repeatable jobs with explicit business time windows.

### Updates and shutdown

`addJob()` uses a stable name to create or update a rule. An unchanged definition preserves its schedule. Changed rules can reschedule future occurrences and restart their occurrence limit, so plan rule migrations explicitly.

Call `shutdown()` when the application stops; persistent rules remain. `removeJob()` deletes a rule as a business operation and should not run on every process shutdown. Configure concurrency, retries, and retention through host jobs configuration.

Handlers should observe cancellation and remain idempotent. Local events do not provide global history. Use a plugin for history, permissions, and management pages.

## Task queues

`@nocobase/queue` provides message production and consumption. Start with `@nocobase/jobs` for most background work; use task queues directly when you need channels, delays, priorities, batching, or rate limits.

### Host service and channels

Resolve `queueServiceToken` from `@nocobase/app-server/queue` to share connections and lifecycle. `producer(name)` and `consumer(name)` address the same queue, while channels distinguish message purposes:

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

export function consumeOrderRefresh(
  container: ServiceResolver,
  refresh: (message: unknown, signal: AbortSignal) => Promise<void>,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.consumer('orders').consume(
    withChannel('refresh', async (_channel, message, signal) => {
      await refresh(message, signal);
    }),
  );
}

export async function requestOrderRefresh(container: ServiceResolver, orderId: string) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('refresh', { orderId });
}
```

The business layer supplies `refresh`, including payload validation. Register consumers in Provider `boot()`; the host Queue Provider starts consumption in `start()`. Publish after startup completes. Retain the unregister function from `consume()` and await it before releasing business dependencies.

Applications and plugins can pass `app.container` to both helpers. Use queue names owned by a business module or plugin, with the same convention on producers and consumers. The application configures connections, adapters, and namespaces. Plugins unregister their consumers without stopping the shared host Queue service.

Use Jobs for job classes, progress, and recurring rules. Use [Realtime messaging and WebSocket](realtime-and-websocket.md) for page subscriptions. A queue assigns messages to workers; it does not broadcast to every connected page.

### Delivery behavior, configuration, and durability

Handlers registered in one process run concurrently for a message claimed by that process. Any failure can retry the entire message, repeating handlers that already succeeded. Different processes compete for messages; delivery is not broadcast.

`withChannel()` filters channels without validating payloads. A `publish()` receipt confirms acceptance rather than completion. Custom Job IDs deduplicate while the job remains in the queue, not forever; retain business idempotency keys where required.

Queue adapters are named `inMemory` and `redis`, unlike the jobs adapter named `memory`. Configuration covers defaults, connections, namespaces, concurrency, retries, backoff, and rate limits. A queue binds its configuration on first resolution; later callers cannot reinterpret the same queue with another configuration.

Memory suits local development. Saving state during clean shutdown does not guarantee recovery after abrupt exit. Redis needs appropriate persistence and resource limits. Batch inputs are checked before submission, but network or server failures can still leave a partially submitted batch.

Observe cancellation signals. Do not await self-unregistration from a handler, which can wait on its own completion. CPU-heavy handlers can run in Worker threads. Persist authoritative business outcomes so repeated delivery and recovery are safe.

## Message queues

`@nocobase/message-broker` publishes and receives messages within an application, between applications, and between an application and external systems. Business code uses only the logical names of publishers and subscriptions; the application's configuration decides which middleware carries the messages and which exchanges and queues they map to. The Default template already registers the host message broker service and `@nocobase/app-plugin-message-broker`, which provides the outbox and the inbox.

### Publishing and subscribing

The examples below use orders: creating an order publishes an "order placed" event, and a shipments subscription creates a shipment when it receives the event.

Resolve the application's shared service from `messageBrokerServiceToken` in `@nocobase/app-server/message-broker`. Do not create a token of your own with the same name: it is a different key and does not resolve the host service.

Register subscriptions in a provider's `boot()`. The host's `MessageBrokerServiceProvider` sets up the service in its `start()`, after every provider has completed `boot()`, and checks each subscription's options against its backend's capabilities then:

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { DatabaseConnection } from '@nocobase/db';
import type { StandardSchema, UnregisterHandler } from '@nocobase/message-broker';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

export interface OrderPlaced {
  readonly orderId: string;
  readonly customer: string;
}

export const orderPlacedSchema: StandardSchema<OrderPlaced> = z.object({
  orderId: z.string().min(1),
  customer: z.string().min(1),
});

export class OrderShipmentsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@example/order-shipments';
  private unregister?: UnregisterHandler;

  public override boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const transaction = context.transaction as DatabaseConnection;
        await transaction.repository('shipments').createOne({
          values: { orderId: message.body.orderId, customer: message.body.customer },
        });
      });
    return Promise.resolve();
  }

  public override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

Each subscription takes one handler. A subscription registered after the service is set up starts consuming at once. `consume()` returns an unregister function; once it resolves, every call already started has finished. Call and await it in `shutdown()` before releasing the resources the handler depends on.

Pass the business transaction to `publish()`. The message is written to the outbox in the same transaction as the business data and sent after the commit; when the transaction rolls back, the message is never sent:

```ts
import type { DatabaseConnection } from '@nocobase/db';
import type { MessageBrokerService } from '@nocobase/message-broker';
import type { OrderPlaced } from './order-shipments-provider.js';

export async function placeOrder(
  broker: MessageBrokerService,
  transaction: DatabaseConnection,
  order: { id: string; customer: string },
) {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
}
```

A `publish()` with a transaction resolves once the outbox row is written, with `deferred: true` in the receipt. It needs `@nocobase/app-plugin-message-broker` and may be called before the service is set up. The outbox table lives on the default database connection, so the business transaction must use that connection too.

A `publish()` without a transaction goes straight to the backend and resolves once the backend confirms the message; it fails if no confirmation arrives within 10 seconds. It needs the service to be set up, so do not publish this way directly in `boot()`.

| Field | Description |
| --- | --- |
| `body` | The message body, turned into bytes by the codec |
| `messageId` | Identifies one business event and stays the same on every redelivery; defaults to a random UUID |
| `key` | The partition or ordering key |
| `type` | The message type, such as `order.placed` |
| `headers` | Message headers; values must be strings |
| `contentType` | Overrides the content type the codec sets |
| `correlationId`, `replyTo` | Carried as is; build request-reply in your own code when you need it |
| `timestamp` | Defaults to the publishing time |

`jsonCodec` is the default. Use `rawCodec` to send a `Buffer` as is, or provide any object with `contentType`, `encode()`, and `decode()`. Pass a codec as `publisher(name, { codec })` or `subscription(name, { codec })`.

A subscription's `schema` accepts any [Standard Schema](https://standardschema.dev) validator, such as zod. A message that fails decoding or validation never reaches the handler and is not retried: it goes directly to final failure handling.

A handler that returns normally acknowledges the message, and a throw requests a retry. A handler can also return the result of one of these functions from `@nocobase/message-broker`:

| Return value | Result |
| --- | --- |
| `ack()` | Acknowledges the message |
| `retry({ delay })` | Retries after `delay` milliseconds; a backend without delayed retries treats it as a final failure |
| `reject(reason)` | Stops retrying and goes to final failure handling |

```ts
import { reject, retry } from '@nocobase/message-broker';

broker.subscription<ErpOrder>('erpOrders', { schema: erpOrderSchema, inbox: true })
  .consume(async (message, { transaction }) => {
    if (message.type !== 'order.updated') return reject('unknown type');
    if (!(await erpIsReady())) return retry({ delay: 30_000 });
    await saveErpOrder(message.body, transaction);
  });
```

`ErpOrder`, `erpOrderSchema`, `erpIsReady()`, and `saveErpOrder()` in the example come from your business code.

When a message reaches the subscription's `maxAttempts`, or the handler returns `reject()`, the backend applies its final failure handling, such as moving the message to a dead-letter queue. The failure reason may travel with the message to the dead letter, so keep sensitive data out of error messages and rejection reasons.

`context.attempt` starts at 1. `context.signal` aborts when the service shuts down; a throw or `retry()` after that redelivers the message immediately, even at the attempt limit, instead of sending it to the dead letter.

### Delivery semantics and message ordering

Delivery is at least once in both directions:

- The outbox marks a row sent only after the middleware confirms the message. If the process crashes after the confirmation and before the row is marked, the message is sent again.
- When an acknowledgement is lost on the way, the middleware redelivers the message.

Every message therefore needs a fixed `messageId` that identifies the business event and stays the same on every resend. Derive it from the event, such as `order-placed:<order ID>`, or generate a UUID once for the event, store it with the event, and reuse it. When you publish through the outbox, the default UUID is stored with the row, so resends keep it; a `publish()` without a transaction that is repeated without a `messageId` gets a new ID each time. A later change to the same record is a new event and needs a new `messageId`.

Handlers must tolerate repeated messages. Either check whether the effect already happened, or set `inbox: true` on the subscription:

- The service records `(subscription, messageId)` and runs the handler in one transaction, and the handler writes to the database through `context.transaction`. A message already recorded is acknowledged and skipped without running the handler.
- When the handler throws or returns `retry()` or `reject()`, its business writes roll back together with the inbox record.
- The inbox remembers a message only for `inboxRetention` (7 days by default), and protects only data written through `context.transaction`. Calls to external APIs, emails, and other external effects need their own protection against running twice.

Messages with the same `key` are processed in publishing order only when both of these hold:

- The backend declares the `orderedByKey` capability.
- The subscription is configured with `ordered: true`.

Within one sending round, the outbox holds back later messages with the same `key` as a failed message so they do not overtake it; retries across rounds can still change the order. For state snapshots, carry a version in the message and let the receiver drop stale versions. Incremental events that must apply in sequence need an ordering scheme of their own, such as a per-key sequence number.

### Backend configuration, capabilities, and resource checks

The `messageBroker` section of the application configuration defines backends and maps logical names to physical resources. The Default template uses the in-process `inMemory` backend in `server/config/message-broker.ts`:

```ts
defaults: () => ({
  default: 'memory',
  backends: { memory: { adapter: 'inMemory' } },
}),
```

Production usually replaces it with real middleware in the runtime configuration, for example:

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection: # credentials, port and TLS: see Cluster adaptation
        host: rabbitmq.internal
        vhost: my-app-production
      publishers:
        orderEvents:
          exchange: orders.events
          routingKey: order.placed
      subscriptions:
        orderShipments:
          queue: orders.shipments
          maxAttempts: 5
          retryDelay: 10000
          concurrency: 4
```

Names are bound as follows:

- A logical name binds to the backend that declares it under `publishers` or `subscriptions`; an undeclared name uses the backend named by `default`.
- Only a backend that allows implicit bindings accepts undeclared names. `inMemory` does; production backends do not.
- Declaring the same name on two backends is an error.

Switching middleware changes only this section; business code stays the same. Each backend's implementation defines its connection options and physical names. For the complete RabbitMQ configuration, see [Cluster adaptation](../app/engineering/cluster-adaptation.md).

Besides the physical names its backend defines, every subscription binding accepts these options:

| Option | Default | Description |
| --- | --- | --- |
| `maxAttempts` | The backend's default, otherwise `3` | Maximum attempts per message, including the first |
| `retryDelay` | `0` | Milliseconds to wait before redelivering a failed message |
| `concurrency` | `1` | Messages each instance handles at the same time |
| `ordered` | `false` | Whether to keep order per `key` |

`inMemory` delivers messages only within the current process and shares nothing between instances. When the process exits, every message is lost, including messages the outbox has already handed to it and marked sent. It suits development and tests, not production or multi-instance deployments. `inMemory` organizes messages by topic: `publishers.<name>.topic` and `subscriptions.<name>.topic` set the topic (defaulting to the logical name), every subscription of a topic receives every message published to it, and when a `topics` list is given, every binding's topic must be in it:

```ts
defaults: () => ({
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents' },
      },
    },
  },
}),
```

Each backend declares the capabilities it supports. When a configuration or call needs one its backend lacks, the service refuses it instead of quietly doing less:

| Capability | Needed by | Checked |
| --- | --- | --- |
| `perMessageAck` | `concurrency` above 1 | At setup |
| `delayedRetry` | `retryDelay` above 0 | At setup |
| `delayedRetry` | A handler returning `retry({ delay })` | At the call; a final failure if unsupported |
| `orderedByKey` | `ordered: true` | At setup |
| `deadLetter` | Final failure handling | At setup |

`inMemory` supports all four capabilities. A subscription with `inbox: true` needs a registered inbox, and a `publish()` with a transaction needs a registered outbox; both are checked as well.

The application never creates exchanges, queues, topics, or consumer groups. Operators create them, and other systems depend on their names and settings. At setup, every backend checks that the resources its configuration references exist. A missing resource fails startup with one error that lists each missing resource and the logical name using it, for example:

```text
Message broker backend "rabbit" is missing exchange "shop.orders" (publisher "orderEvents")
```

A name first used after setup is bound and checked on its first call, including a publish with a transaction, so a message the middleware cannot route fails the caller at once instead of waiting in the outbox. A failed check runs again on the next call, so a resource an operator creates later takes effect without a restart.

`describe()` returns the default backend, each backend's adapter and capabilities and whether it is shared between instances, the logical names in use with their backends, and whether an outbox and an inbox are registered. A status page can use it to point out configuration problems.

### Outbox, inbox, and RabbitMQ integration

`@nocobase/app-plugin-message-broker` creates the `messageBrokerOutbox` and `messageBrokerInbox` tables on the default database connection and runs the outbox relay. It provides no backend of its own and works with any backend; keep this plugin when you register a middleware backend.

How the outbox sends messages:

- A publish with a transaction adds one write to the business transaction. After the commit, the current instance sends the message at once; in addition, every instance checks every `pollInterval` for messages that a crashed or busy instance left behind.
- Each round reads up to 100 due rows and publishes them, then marks the rows the middleware confirmed as sent. Unconfirmed rows are retried after 2 seconds, doubling up to 5 minutes, with no limit on attempts: the business data has been committed, so the message is never dropped. A row's `attempts` and `lastError` show how many times it was tried and why the last attempt failed.
- An idle round runs one indexed query and takes no lock. When rows are due, the instance takes the concurrency lock `message-broker:outbox` before reading and sending them, so only one instance at a time sends a given row. Multi-instance deployments need a shared concurrency backend, such as Redis; with process-local locks, each instance sends on its own and receivers can rely only on `messageId` deduplication.
- A message body stored in the outbox is limited to 64 KB on every database. For larger data, publish a reference to it, such as a record ID or a file URL.

Sent outbox rows and inbox rows are deleted periodically, at most once an hour per instance, under the same concurrency lock. Set the retention in the `messageBrokerOutbox` section, in milliseconds; every field is optional:

```yaml
messageBrokerOutbox:
  pollInterval: 5000
  outboxRetention: 86400000
  inboxRetention: 604800000
```

| Field | Default | Description |
| --- | --- | --- |
| `pollInterval` | `5000` (5 seconds) | How often each instance checks for messages to send |
| `outboxRetention` | `86400000` (1 day) | How long sent rows are kept for inspection; `0` deletes them at the next cleanup |
| `inboxRetention` | `604800000` (7 days) | How long processed messages are remembered, the window in which a redelivery is recognized |

Set `inboxRetention` longer than the time in which the middleware may redeliver a message; a duplicate that arrives after the retention period runs the handler again.

Production and multi-instance deployments need to replace `inMemory` with middleware shared between instances. The production backend currently available is the commercial plugin `@nocobase/app-plugin-message-broker-rabbitmq`:

- Register the RabbitMQ plugin in the application and keep `@nocobase/app-plugin-message-broker`, which continues to provide transactional publishing and inbox deduplication.
- Add a `rabbitmq` backend to `messageBroker`: publishers map to exchanges and routing keys, subscriptions to queues, and retries and dead letters to retry and dead-letter queues.
- Have a RabbitMQ administrator create the exchanges, queues, bindings, and dead-letter settings in advance and grant the application's account the required permissions.
- In multi-instance deployments, also switch concurrency control to the Redis backend so that instances do not send the same outbox messages more than once.

To receive messages from an external system, map a subscription to the queue the external system publishes to; external systems can also read the messages the application publishes through the same middleware. When a message body is not JSON, give the subscription `rawCodec` or a custom codec. For plugin registration, the RabbitMQ configuration, the resource list, and account permissions, see [Cluster adaptation](../app/engineering/cluster-adaptation.md).

## Worker threads

Handlers for background jobs and task queues run on the main thread by default. A long synchronous computation in a handler blocks the event loop, and the application cannot answer other requests until it ends. `@nocobase/jobs` and `@nocobase/queue` both provide `createWorker`, which runs such work in a Node.js Worker thread while keeping the existing submission, retry, and shutdown flow. Both are built on `@nocobase/worker-thread` and require Node.js 24 or later.

### When to use Worker threads

Use Worker threads for CPU-heavy work, such as compressing or generating files, aggregating many records, or parsing large documents. Work that mostly waits on the database, HTTP, or file I/O does not block the event loop and can stay on the main thread.

Every execution (each background job attempt, each schedule firing, each queue message delivery and retry) starts a new Worker thread, which exits when the execution ends; there is no thread pool. Starting a Worker thread has a fixed cost, so very short work is not worth moving into one.

Worker threads do not change how work is queued. Concurrency, retries, persistence, and recovery stay with the executor or queue and its backend; there is no second queue and no extra retry. The number of Worker threads running at once equals the number of executions in progress:

- For background jobs, an executor's `concurrency` also limits how many Worker threads it runs.
- For task queues, each matching Worker handler on a message takes its own Worker thread. With `concurrency` set to 4 and two matching Worker handlers, up to 8 Worker threads run at once.

### Worker threads in background jobs and schedules

The examples below compress order export files with Brotli. `brotliCompressSync` is a synchronous, CPU-heavy operation: on the main thread it blocks requests, in a Worker thread it does not.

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

The class must declare its own `static readonly jobName`, following the same rules as ordinary jobs. `execute` receives the usual `JobExecutionContext`, so it can read `signal`, `jobId`, and `attempt` and report progress through `reportProgress`. A Worker thread can use Node.js modules such as `node:fs` and `node:zlib` directly, but it has no access to the application's service container or database connections; for business data, use Worker RPC described below. A `WorkerJob` is not a `Job` and cannot be registered directly; convert it with `createWorker` first.

A schedule job is still an object with `name`, `options`, and `payload`, typed with `WorkerScheduleJob<TPayload>`:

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

When the rule fires, `this` in `execute` is the declared object, so `this.payload` is available. The context is the usual `ScheduleExecutionContext`, without progress or attempts. The directory is only for illustration; use the storage directory your application configures.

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

`createWorker` imports the module on the main thread, checks the export, and reads its `jobName`, or a schedule job's `name`, `options`, and `payload`. It does not run `execute` or start a Worker thread. The payload type is inferred from the export, so nothing needs to be repeated when submitting.

- An ordinary job becomes a class that extends `Job`. Use that same class for both `registerJob` and `addJob`. Every `createWorker` call returns a new class, and an executor rejects a second class under a registered name, so create it once and keep it.
- A schedule job becomes a plain `ScheduleJob` object for `ScheduleExecutor.addJob`; rule comparison and updates work as for any other schedule job.
- The URL points at the file loaded at runtime. After a TypeScript build, point it at the emitted `.js` file.
- For a named export, select it with `exportName`; the default is `default`.

As with other background jobs, call the start function in the Provider's `start()` and keep the executor, submit through the saved class from business code, and shut the executor down in `shutdown()`.

### Worker threads in task queues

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

### Calling main-thread services via RPC

A Worker thread has no access to the application's service container, database connections, or request context. When it needs to read or write business data, the main thread defines a set of methods and passes them to `createWorker` through `createWorkerRpc`; the Worker thread calls them through `host`. The example below totals one sales channel's order amounts per customer: the Worker thread reads order lines from the main thread, computes in the Worker thread, and hands the result back to the main thread to save.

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
- Arguments and results are structured clones. Pass data such as IDs and records, not service objects, functions, or connections.
- A main-thread call waits at most 30 seconds by default. A timeout, cancellation, or the end of the Worker thread only stops the wait on the Worker side; an operation already started on the main thread can still complete and commit. Pass a cancellation signal to operations that support it, and make writes that may be retried idempotent.

### Writing Worker modules and native Worker entries

Keep these rules in mind when writing Worker modules:

- **Modules load more than once.** Every execution loads the module again in a new Worker thread, and the background jobs `createWorker` also imports it once on the main thread first. The main thread and Worker threads share no classes, singletons, or static state, and module state is fresh at the start of every execution.
- **Keep the top level to declarations.** Do not open connections, start timers, call `defineWorker`, or compute at the top level of the module.
- **Import main-thread services as types only.** A module's imports also load in the Worker thread, so import main-thread services and files such as `host.ts` with `import type` only.
- **Data is copied.** A background job's payload reaches the Worker thread as a structured clone; a queue message goes through the queue's JSON serialization first. Changing them in the Worker thread does not affect the main thread.
- **Use the runtime file extension.** In a TypeScript build, write the compiled `.js` in `new URL()` and import paths.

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
| `rpc` | Main-thread methods created with `createWorkerRpc` |
| `workerOptions` | Passed to `new Worker` unchanged. When transferring buffers or ports, pass a function that creates fresh `workerData` and `transferList` for each execution |

The `createWorker` of background jobs and task queues also accepts `mode: 'native'` to wrap such a `defineWorker` entry. Background jobs additionally need `type: 'job'` and `name`, or `type: 'schedule'` with `name`, `options`, and `payload`; a task queue entry receives `{ channel, message }`.

### Failures, cancellation, and shutdown

An error thrown in a Worker thread returns to the main thread with its name, message, stack, and any cloneable `code` and `cause`. Each of the following counts as one failure and is handled by the background job's `attempts` or the queue's retry settings:

- The handler throws an error
- The module's export is invalid, or the Worker thread fails to start
- The payload cannot be cloned, or an uncaught exception occurs in the Worker thread
- The Worker thread exits without a result
- A main-thread method call fails

For background jobs, such a failure is reported with the event reason `execute-failed`. In a queue, a failing Worker handler, like any failing handler, makes the whole message retry.

Cancellation and shutdown differ between background jobs and task queues:

| Situation | Background jobs | Task queues |
| --- | --- | --- |
| Executor or queue shuts down | The Worker thread's `signal` aborts; a Worker thread that has not ended after `abortTimeout` (default 5000 ms, `0` means immediately) is terminated | The queue first waits for its configured shutdown period, then stops the Worker thread; interrupted messages return to waiting |
| Explicit cancellation | No separate cancellation API | The manager's `cancelJob()` terminates the Worker thread at once; the message fails without a retry |
| Result after an interruption | An ordinary job keeps its job ID and is recovered on the next start without spending an attempt; the schedule firing fails and the rule stays | A message whose result was accepted before shutdown stays complete |

Purely synchronous computation, such as a running `brotliCompressSync`, cannot see the abort signal and is terminated only after the grace period. For background jobs, an aborted ordinary job that still completes normally counts as complete; any other error after the abort, such as an `AbortError` from the handler's own timeout, remains an ordinary failure.

After a Worker thread is terminated, main-thread operations it started can continue, so keep writes idempotent, for example with the background job's `jobId` or a stable business key.

## Interfaces and implementation

- [Job contracts, execution, and schedule executor](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/jobs/README.md)
- [Jobs worker threads](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/README.md#running-cpu-heavy-work-in-worker-threads)
- [Jobs worker examples](https://github.com/nocobase/nocobase/tree/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/examples)
- [Host jobs service](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/jobs/index.ts)
- [Host jobs service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/jobs/token.ts)
- [Queue API and guarantees](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/queue/README.md)
- [Queue Worker handlers](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/README.md#running-cpu-intensive-handlers-in-worker-threads)
- [Queue Worker RPC example](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/examples/with-rpc.ts)
- [Host queue service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/queue/token.ts)
- [Worker thread runner](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/worker-thread/README.md)
- [Message broker API, semantics, and backend contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/libs/message-broker/README.md)
- [Outbox, inbox, and relay](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/plugins/app-plugin-message-broker/README.md)
- [Host message broker service contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/app/app-server/src/message-broker/token.ts)
- [Example plugin: orders, shipments, and payments](https://github.com/nocobase/nocobase/tree/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/examples/app-plugin-message-broker-example)
