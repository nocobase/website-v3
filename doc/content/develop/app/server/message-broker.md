---
title: Message broker
metaDescription: "Step-by-step guide to @nocobase/message-broker and @nocobase/app-plugin-message-broker in NocoBase 3: transactional Outbox and idempotent Inbox, Schema validation and settlement control, multi-instance concurrency-locked relay, configuration bindings, and Enterprise RabbitMQ integration."
---

Use NocoBase 3's message broker (`@nocobase/message-broker`) when your application faces either of these two scenarios:

- **Transaction-consistent domain events**: Business data writes and event publishing must commit atomically—nothing is emitted if the transaction rolls back, and no event is lost once the transaction commits.
- **Independent multi-downstream consumption**: Multiple modules react to the same event with independent retries, dead-letter handling, and idempotent deduplication without blocking one another.

The default template already registers `MessageBrokerServiceProvider` in `server/app.ts`, pre-installs and enables `@nocobase/app-plugin-message-broker` (providing the Outbox and Inbox tables and the relay), and configures a ready-to-use in-process `inMemory` backend in `server/config/message-broker.ts`.

> [!TIP]
> If you only need to refresh active browser pages, see [Realtime](realtime.md). For one-off background jobs or recurring schedules, see [Background jobs](jobs.md). For job queues with delayed delivery, priorities, or global rate limiting, see [Queues](queues.md).

## Core components and responsibilities

| Component | Edition and default status | Responsibilities |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community (registered in default template) | Core service (`messageBrokerServiceToken`), built-in `inMemory` backend, codecs, capability checks, and contract test suite |
| `@nocobase/app-plugin-message-broker` | Community (pre-installed and enabled by default) | `messageBrokerOutbox` and `messageBrokerInbox` migrations, `OutboxRelay` (`messageBrokerOutboxRelayToken`), and scheduled cleanup |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Enterprise (pre-installed in Enterprise template; must be explicitly registered before enabling) | `amqplib`-based RabbitMQ adapter (`adapter: 'rabbitmq'`), pre-provisioned topology checks, delayed retries, and dead-letter routing |

Business code references only **logical publisher names** and **logical subscription names** (matching `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`), while configuration maps them to concrete backends and physical queues or exchanges.

## Quick start: Transactional Outbox and idempotent Inbox

Using an order placement (`orderEvents`) to shipment creation (`orderShipments`) flow as an example, here is how to complete the full Outbox + Inbox loop in two steps.

### Step 1: Publish events inside a business transaction (Outbox)

Pass `{ transaction }` from the default database connection to `publish()` so business table writes and the outbox row commit atomically in the same database transaction:

```ts
// Inside a business service or route handler
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

Three key constraints of transactional publishing:

- **Must use a transaction on the default connection**: Passing a non-transaction connection or a non-default database connection is rejected immediately. Both transactional publishing and `inbox: true` fail if `@nocobase/app-plugin-message-broker` is not enabled.
- **`65,535`-byte message body limit**: Persisted outbox payloads are strictly capped (matching MySQL's `BLOB` limit uniformly across all dialects; exceeding it synchronously throws `RangeError`). Pass only business IDs for large objects.
- **Asynchronous post-commit relay**: Transactional publishing returns `{ messageId, deferred: true }` and wakes the relay asynchronously on `afterCommit` without blocking the business transaction. Direct `publish()` without `{ transaction }` can be called only after the application is ready (`10,000` ms timeout) and is suitable only when database atomicity is not required.

### Step 2: Consume idempotently with Inbox in a Provider

Register subscriptions in `ServiceProvider.boot()`, enable `inbox: true`, validate payloads with a Standard Schema validator such as Zod, and await the unregister function in `shutdown()`:

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> On the default `inMemory` backend, if a publisher and subscription share the same name (for example, both named `'orderEvents'`), the framework binds them implicitly. When one or more subscriptions (`'orderShipments'`, `'customerOrderStats'`) subscribe to a shared topic `'orderEvents'` as shown above, declare `topic: orderEvents` in `config.yml` (see the configuration section below).

Three essential rules when using `inbox: true`:

- **Automatic in-transaction deduplication**: The framework starts a transaction on the default connection and inserts `(subscription, messageId, processedAt)` into `messageBrokerInbox` first. Only a unique-constraint conflict on that insert acknowledges immediately and skips the handler (a unique conflict on business tables inside the handler is still treated as a retryable error).
- **All database access must use `context.transaction`**: Every database read and write inside the consume handler must go through `context.transaction`; otherwise atomicity is broken and SQLite will deadlock. Returning `retry()` or `reject()` from an `inbox` handler rolls back the transaction, reverting both business writes and the inbox record together.
- **External side effects still need idempotency keys**: The inbox protects only the current application's database transaction. When calling external HTTP APIs or sending emails, still pass `message.messageId` as the external idempotency key.

## Consumption semantics, relay mechanics, and async collaboration

### Codecs, schema validation, and settlement control

- **Codecs and validation**: Uses `jsonCodec` by default; pass `rawCodec` (`Buffer`) or a custom `Codec` for raw binary payloads. Each subscription can bind only one `{ codec, schema, inbox }` combination and only one handler; requesting the same subscription again with different options throws an error. **Both codec decode failures and schema validation failures go straight to `deadLetter` without invoking the handler or retrying.** Message `headers` allow string values only.
- **Explicit settlement outcomes**: Returning normally acknowledges (`ack()`), throwing retries up to `maxAttempts`, or you may return explicit settlement helpers exported by `@nocobase/message-broker`:
  - `ack()`: acknowledge completion;
  - `retry({ delay })`: request a retry (`delay > 0` requires backend `delayedRetry` capability, otherwise it routes directly to `deadLetter` at runtime);
  - `reject(reason)`: route straight to dead letter without retrying.
- **Startup capability checks and shutdown protection**: During `setup()`, the broker validates subscription requirements against the backend capability matrix (`deadLetter` is mandatory, `concurrency > 1` requires `perMessageAck`, `retryDelay > 0` requires `delayedRetry`, and `ordered: true` requires `orderedByKey`; unmet requirements throw `UnsupportedCapabilityError`). Once shutdown aborts `context.signal`, throwing or returning `retry()` immediately retries with `delay: 0` (even if `maxAttempts` has been reached) so messages interrupted by shutdown are not wrongly dead-lettered.

### Outbox relay and multi-instance concurrency locks

- **Multi-instance concurrency lock**: Each instance's relay first checks for due rows with a single indexed query. When work exists, it attempts a non-blocking `tryRun(..., 0)` lock on `message-broker:outbox` via [Concurrency locks](concurrency.md) and processes up to `100` rows per batch in `id ASC` order. Configuring a shared Redis concurrency lock prevents duplicate relay sweeps across instances; without it, stable `messageId` values and `inbox` absorb duplicate deliveries.
- **Unlimited exponential backoff and per-round same-key deferral**: Failed relays retry with exponential backoff (`2s, 4s, 8s...` capped at **5 minutes**) and **unlimited retries**, never discarding committed records (`lastError` is truncated to `1024` characters). Within a single sweep round, a failure on a `key` defers subsequent rows sharing the same `(publisher, key)` in that round, but **strict global ordering across rounds is not guaranteed**.
- **Scheduled cleanup and `inMemory` boundaries**: The relay cleans up expired `messageBrokerOutbox` and `messageBrokerInbox` rows once per hour under the lock. Note that the `inMemory` backend has no persistence after in-memory acknowledgment, so process exit still loses unconsumed messages; switch to a persistent message broker in production.

### Handing time-consuming work off to Queues or Background jobs

Message consumers should not block for long durations. Hand heavy work off to [Queues](queues.md) or [Background jobs](jobs.md) and deduplicate using `message.messageId`:

- **Handing off to [Queues](queues.md)**: Derive a valid job ID from `message.messageId` via `jobIdProducer` (for example, `` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``) to prevent duplicate enqueues on redelivery;
- **Handing off to [Background jobs](jobs.md)**: Deduplicate idempotently via a unique key derived from `message.messageId` on the target business table.

## Production configuration and Enterprise RabbitMQ integration

### Logical bindings and Outbox settings

The default template's `server/config/message-broker.ts` uses `validateAppMessageBrokerConfig` to enforce a strict root schema (only `default` and `backends` are permitted, and two backends cannot declare the same publisher or subscription name), defaulting to `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }`. Declare explicit topic mappings, concurrency, and retry settings in `config.yml`:

```yaml
# Example explicit subscription bindings in config.yml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **Binding resolution**: A backend that explicitly declares the name wins. Otherwise, the default backend is used only if it supports implicit bindings (only `inMemory` sets `implicitBindings === true`). Production backends such as RabbitMQ always require every publisher and subscription to be explicitly declared.
- **Dynamic requests after startup (`lateBinding`)**: A new name accessed for the first time after `setup()` triggers live capability and topology checks. Failed checks are not cached, so once operations provision the missing broker resources, it starts working without a restart.

`@nocobase/app-plugin-message-broker` also reads the `messageBrokerOutbox` section to configure relay polling and retention periods (all integer milliseconds, with no built-in environment variables):

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # Polling interval, default 5000 ms (1..2147483647)
  outboxRetention: 86400000 # Retention for sent outbox rows, default 1 day (0 deletes at next cleanup)
  inboxRetention: 604800000 # Retention for inbox dedup rows, default 7 days
```

> [!NOTE]
> The default template's `server/config/index.ts` does not explicitly declare `messageBrokerOutbox` via `defineAppConfig`. Placing that section in `config.yml` still takes effect and is validated by the relay, but it will not appear in `pnpm nocobase config manifest`.

### Enterprise RabbitMQ integration

> [!NOTE]
> The RabbitMQ adapter is provided by the Enterprise plugin `@nocobase/app-plugin-message-broker-rabbitmq`. Community and Professional templates do not include this plugin; Enterprise templates preinstall it without enabling it, so before using it you must explicitly register `@nocobase/app-plugin-message-broker-rabbitmq/server` in `server/plugins.ts` and map the password environment variable in `server/config/message-broker.ts` using `rabbitmqPasswordEnvironment` (from `@nocobase/app-plugin-message-broker-rabbitmq/config`).

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

Four key boundaries for RabbitMQ production deployments:

- **Connections and pre-provisioned topology checks**: `connection` supports separate fields (`host` / `port` / `vhost` / `username` / `password` / `tls`, paired with `rabbitmqPasswordEnvironment`) or a connection URL (`amqp://` / `amqps://`; TLS options are allowed only with `amqps:`). All exchanges and queues must be pre-created by operations; startup runs passive `checkExchange` / `checkQueue` checks and blocks startup with `MissingTopologyError` if anything is missing.
- **Capabilities and the `maxAttempts` trap**: RabbitMQ provides `perMessageAck: true`, `delayedRetry: true`, `deadLetter: true`, and **`orderedByKey: false`**. **Without a `retry` route, `maxAttempts` defaults to `1` (it defaults to `3` only when `retry` is configured), and setting `maxAttempts` greater than `1` without `retry` throws a `TypeError`**; configuring `retryDelay` without `retry` logs a warning and is ignored.
- **Distinct queues and delayed retries**: The input `queue`, `retry.queue`, and `deadLetter.queue` must all be distinct. Delayed retries are implemented via per-message AMQP `expiration` with dead-lettering back to the input queue (mixed delays in the same queue can cause head-of-line TTL blocking).
- **Publisher confirms and dead-letter fallback**: Publishers use `ConfirmChannel` (`mandatory: true`, `persistent: true`, `9,000` ms confirm timeout); unroutable messages trigger `basic.return` and fail `publish()`. The framework reserves `x-nocobase-*` protocol headers. Omitting a `deadLetter` route logs a warning at startup, and final failures record only a redacted category before calling `nack(delivery, false, false)`.

## Testing helpers and contract test suite

- **Driving the relay in integration tests**: In isolated database tests (see [Testing](../testing.md)) with the `inMemory` backend, resolve `messageBrokerOutboxRelayToken` from `@nocobase/app-plugin-message-broker/server` and call `await relay.round()` and `await relay.idle()` explicitly to advance outbox delivery deterministically without waiting for the 5-second poll interval. Inspect dead letters with `inMemory.deadLetters(subscription)` and check `outbox` / `inbox` status with `broker.describe()`.
- **Conformance testing for custom adapters**: When implementing a third-party message broker adapter, run `defineMessageBrokerContract` exported from `@nocobase/message-broker/contract` to verify full contract compliance.

## Related documentation

- [Concurrency locks](concurrency.md): Configuring shared locks for multi-instance outbox relays
- [Queues](queues.md): Queues with delayed delivery, priorities, rate limiting, and `jobIdProducer` deduplication
- [Background jobs](jobs.md): Ordinary one-off background jobs and recurring schedules
- [Realtime](realtime.md): Lightweight realtime push notifications for active browsers
- [Service tokens](../../reference/service-tokens.md): Quick reference for core and plugin service token import paths
- [Testing](../testing.md): Isolated database test environments and application integration test organization
