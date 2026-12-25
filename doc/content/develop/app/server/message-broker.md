---
title: Message broker
metaDescription: "Publish and consume transactional domain events in NocoBase 3 with @nocobase/message-broker and @nocobase/app-plugin-message-broker: Outbox, idempotent Inbox, Standard Schema validation, concurrency-locked relay, and Enterprise RabbitMQ."
---

`@nocobase/message-broker` handles reliable domain events and asynchronous commands coupled atomically to database transactions. Use it whenever an event must publish if and only if a DB transaction commits, or when multiple independent modules need per-subscription retries and idempotent deduplication. For temporary browser invalidation, use [Realtime](realtime.md); for single-worker tasks or recurring jobs, use [Background jobs](jobs.md).

## Core capabilities and package split

| Package | Edition and policy | Responsibility |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community (`MessageBrokerServiceProvider` wired in `server/app.ts`) | Core service (`messageBrokerServiceToken`), built-in `inMemory` backend, codecs, capability checks, contract test kit |
| `@nocobase/app-plugin-message-broker` | Community (pre-installed and enabled) | `messageBrokerOutbox` & `messageBrokerInbox` migrations, `OutboxRelay` (`messageBrokerOutboxRelayToken`), hourly cleanup |
| `@nocobase/app-plugin-message-broker-rabbitmq` | **Enterprise** (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`) | `amqplib`-based RabbitMQ adapter (`adapter: 'rabbitmq'`), passive topology verification, retry & dead-letter routing |

Application code references **logical publisher and subscription names** (`/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`); configuration maps them onto backends and physical resources.

## Configuration and logical bindings

### messageBroker backends and binding rules

`server/config/message-broker.ts` enforces strict root validation (`default` and `backends` only; duplicate publisher or subscription names across two backends fail validation):

```yaml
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

- **Binding resolution**: An explicitly bound backend wins; otherwise the `default` backend is used only if `implementation.implicitBindings === true` (only `inMemory`). Production backends such as RabbitMQ require explicit declarations for every publisher and subscription.
- **Late bindings (`lateBinding`)**: Names requested after `setup()` run live capability and topology checks on first use; failed checks are not cached so newly provisioned broker resources work without restarting.

### Outbox and Inbox polling and retention settings

`@nocobase/app-plugin-message-broker` reads `messageBrokerOutbox` (integer milliseconds, no built-in env vars):

```yaml
messageBrokerOutbox:
  pollInterval: 5000       # Poll interval, default 5000 ms (1..2147483647)
  outboxRetention: 86400000 # Sent outbox retention, default 1 day (0 deletes at next cleanup)
  inboxRetention: 604800000 # Inbox dedup retention, default 7 days
```

> [!NOTE]
> The default template does not declare `messageBrokerOutbox` through `defineAppConfig` in `server/config/index.ts`. Values placed in `config.yml` are still read and validated by the relay, though `pnpm nocobase config manifest` will not list the section unless the app declares it.

## Transactional Outbox and idempotent Inbox

### Publishing inside a business transaction

Pass `{ transaction }` from the default database connection so business mutations and the outbox record commit atomically:

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

const broker = container.resolve(messageBrokerServiceToken);

await database.transaction(async (transaction) => {
  await transaction.repository('orders').createOne({ values: order });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customerId: order.customerId, total: order.total },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

Strict transactional rules:

- **Default DB transaction required**: Passing a non-transaction connection or a non-default connection is rejected; transactional publish and `inbox: true` fail if `@nocobase/app-plugin-message-broker` is not registered.
- **Payload size limit**: Persisted outbox bodies are capped at **`65,535` bytes** (MySQL `BLOB` limit enforced uniformly across all dialects; throws `RangeError`). Pass reference IDs for large payloads.
- **Return value and direct publish**: Returns `{ messageId, deferred: true }` and kicks the relay in `transaction.afterCommit` without blocking the commit. Direct `publish()` without `{ transaction }` requires `ready` state (`10,000` ms timeout) and is suitable only when DB atomicity is unnecessary.

### Consuming idempotently with Inbox

Register subscriptions in `ServiceProvider.boot()` and await the disposer in `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await shipments.createFromOrder(message.body, tx);
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

- **Transactional deduplication**: With `inbox: true`, the broker opens a transaction on the default connection and inserts `(subscription, messageId, processedAt)` into `messageBrokerInbox` first. Only a unique-constraint violation on that insert skips the handler and acks; unique violations inside handler business logic are treated as retryable failures.
- **Always use `context.transaction`**: Every DB write in an inbox handler must use `context.transaction` to preserve atomicity and avoid SQLite deadlocks. Returning `retry()` or `reject()` rolls back the transaction (undoing both business writes and the inbox row).
- **External side effects**: Inbox protects only the local DB transaction; still pass `message.messageId` as an idempotency key to external HTTP APIs or mailers.

### Outbox relay, concurrency lock, and backoff

- **Multi-instance lock**: Each instance probes due rows with one indexed query first, then acquires the non-blocking `message-broker:outbox` lock (`tryRun(..., 0)`) via [Concurrency](concurrency.md) and relays up to `100` rows per batch (`id ASC`). A shared Redis concurrency lock prevents duplicate relay sweeps; without one, stable `messageId` + `inbox` absorb duplicates.
- **Backoff and ordering**: Failed deliveries retry with exponential backoff (`2s, 4s, 8s...` capped at **5 minutes**) with **unlimited attempts** (`lastError` truncated to `1024` chars). Within one sweep round, a failed `key` defers later rows sharing `(publisher, key)`, but strict ordering is **not** guaranteed across rounds.
- **Hourly cleanup and `inMemory` caveat**: Sent outbox rows and expired inbox rows are pruned at most once per hour under the relay lock. Note that `inMemory` is non-durable after ack—process exit still drops unconsumed in-memory deliveries; use a persistent broker in production.

## Codecs, validation, and settlement semantics

### Codecs and Standard Schema validation

- Defaults to `jsonCodec`; use `rawCodec` (`Buffer`) or a custom `Codec` for binary payloads. Each subscription supports one handler and cannot be requested again with conflicting `{ codec, schema, inbox }`.
- Supports Zod and other Standard Schema validators. **Codec decode failures and schema validation failures go straight to `deadLetter`** without calling the handler or retrying. Message `headers` allow string values only.

### Ack, delayed retry, reject, and capability checks

Returning normally acknowledges (`ack()`), throwing retries up to `maxAttempts`, or return explicit helpers from `@nocobase/message-broker`:

- `ack()`: acknowledge delivery.
- `retry({ delay })`: request retry (`delay > 0` requires backend `delayedRetry`; otherwise routed directly to `deadLetter` at runtime).
- `reject(reason)`: route directly to dead letter without retry.

`setup()` verifies required capabilities (`deadLetter` always required, `concurrency > 1` requires `perMessageAck`, `retryDelay > 0` requires `delayedRetry`, `ordered: true` requires `orderedByKey`; throws `UnsupportedCapabilityError`). During shutdown, once `context.signal` aborts, throws or `retry()` resolve to immediate `retry({ delay: 0 })` even at `maxAttempts` so interrupted messages redeliver instead of dead-lettering.

## Enterprise RabbitMQ integration

### Connection settings and passive topology checks

> [!NOTE]
> The RabbitMQ adapter is provided by the **Enterprise** plugin `@nocobase/app-plugin-message-broker-rabbitmq` (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`). Register `@nocobase/app-plugin-message-broker-rabbitmq/server` in `server/plugins.ts` and map passwords via `rabbitmqPasswordEnvironment` (`@nocobase/app-plugin-message-broker-rabbitmq/config`) in `server/config/message-broker.ts`.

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

- `connection` accepts either separate fields (`host`/`port`/`vhost`/`username`/`password`/`tls`, paired with `rabbitmqPasswordEnvironment`) or `{ url: 'amqp://...' | 'amqps://...', tls? }` (`tls` requires `amqps:`).
- **Pre-provisioned topology**: Operations must create exchanges and queues beforehand; `setup()` runs passive `checkExchange`/`checkQueue` and aborts startup with `MissingTopologyError` if anything is missing.

### Retry routes, dead-letter policy, and operational limits

- **Capabilities and `maxAttempts` trap**: RabbitMQ supports `perMessageAck: true`, `delayedRetry: true`, `deadLetter: true`, and **`orderedByKey: false`**. **Without a `retry` route, `maxAttempts` defaults to `1` (vs. `3` with `retry`), and setting `maxAttempts > 1` without `retry` throws `TypeError`**; `retryDelay` without `retry` logs a warning and is ignored.
- **Distinct queues**: Input `queue`, `retry.queue`, and `deadLetter.queue` must all be distinct. Delayed retries use per-message AMQP `expiration` on the retry queue dead-lettering back to the input queue (mind TTL head-of-line blocking for mixed delays).
- **Publisher confirms and reserved headers**: Publishes over `ConfirmChannel` with `mandatory: true`, `persistent: true`, and a `9,000` ms confirm timeout; unroutable messages trigger `basic.return` and reject `publish()`. Headers prefixed with `x-nocobase-` are reserved. Omitting `deadLetter` warns at startup and `nack(delivery, false, false)` drops final failures after logging a redacted category.

## Handing off to Queues/Jobs and testing

- **Heavy downstream work**: When handing off to [Queues](queues.md), derive a valid `jobId` from `message.messageId` (such as `` `ship-${Buffer.from(message.messageId).toString('base64url')}` ``) to prevent duplicate enqueues; when handing off to [Background jobs](jobs.md), deduplicate via a unique key on the target table.
- **Testing** (see [Testing](../testing.md)): Use `createDatabaseTest` from `@nocobase/app-testing/server` (including `@nocobase/app-plugin-message-broker` migrations) with `inMemory`, driving `relay.round()` / `relay.idle()` via `messageBrokerOutboxRelayToken` and inspecting `inMemory.deadLetters(subscription)` to verify rollback suppression, handler failure rollback + retry, duplicate `messageId` absorption, and `broker.describe()`. Custom backends can run the conformance suite from `@nocobase/message-broker/contract` (`defineMessageBrokerContract`).
