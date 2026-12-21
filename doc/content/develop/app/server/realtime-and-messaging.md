---
title: Realtime and messaging
metaDescription: Push live browser invalidations with @nocobase/realtime topics and useRealtimeRefresh, and publish transactional outbox events and idempotent inbox consumers with @nocobase/message-broker in NocoBase 3.
---

NocoBase 3 separates two distinct messaging needs in application code:

- **Live browser updates (`@nocobase/realtime`)**: Lightweight, transient invalidation signals pushed over WebSocket so open client pages refresh authorized views promptly.
- **Transactional business events (`@nocobase/message-broker`)**: Durable, at-least-once domain events and asynchronous commands published atomically with database writes (transactional outbox) and consumed idempotently by independent subscribers (transactional inbox).

For low-level WebSocket upgrades, reverse proxy rules, and protocol adapters, see [Realtime messaging and WebSocket](../../framework/realtime-and-websocket.md).

## Choose between realtime, message-broker, jobs, and queue

| Need | Recommended tool | Key semantics |
| --- | --- | --- |
| Refresh open browser pages when data changes | `@nocobase/realtime` | Transient WebSocket invalidation signals; no replay on disconnect; client refetches through authorized HTTP APIs |
| Publish an event only if a database transaction commits | `@nocobase/message-broker` | `publish(message, { transaction })` writes to the outbox table inside the business transaction; relay delivers at least once |
| Process each event once per independent subscriber | `@nocobase/message-broker` | Independent subscriptions settle messages separately; `inbox: true` records `(subscription, messageId)` inside the handler's transaction |
| Run a single background task or recurring schedule | `@nocobase/jobs` | One `JobExecutor.addJob()` runs one Job class; no transactional outbox or job-ID deduplication |
| Delayed, prioritized, rate-limited, or cancellable work | `@nocobase/queue` | Single queue job runs all registered handlers together; supports delay, priority, rate limit, and cancellation |

See [Background tasks and queues](background-tasks-and-queues.md) and [Background queues and workers](../../framework/background-queues-and-workers.md) when choosing jobs or queues.

## Push live browser updates with `@nocobase/realtime`

Applications share `realtimeServiceToken` from `@nocobase/app-server/realtime` on the server and reuse the client runtime's managed connection in React components.

### Declare topics and authorization boundaries

Declare each module's topic in a server Provider's `boot()` hook, keep the returned handle in the service or Provider, and call `handle.close()` during `shutdown()`. Avoid topic-name collisions across application modules and plugins, and never rely on undeclared topics (unknown topics are rejected).

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import type { ServiceResolver } from '@nocobase/service-provider';

export function registerOrderInbox(container: ServiceResolver) {
  const realtime = container.resolve(realtimeServiceToken);
  return realtime.defineTopic<{ ids: string[]; changed: string[] }, 'user'>(
    'orders:inbox',
    { audience: 'user' },
  );
}
```

Choose the narrowest topic audience for the data boundary:

- **`audience: 'user'`**: Delivers only to the named user via `topic.publishFor(userId, payload)`. Subscription identity comes strictly from the authenticated WebSocket session; clients cannot choose another user's inbox. Select `userId` from server-authorized recipients rather than trusting request fields.
- **`audience: 'public'`**: Shared topic; pass `authenticated: true` when sign-in is required. Sign-in alone never authorizes arbitrary business records.
- **`defineTopicFamily()` with `authorize()`**: Resource-scoped topics (for example per project or order) sharing the same HTTP access policy. Authorization runs on both subscription and delivery, so revoked permissions stop updates on already-open sockets immediately.

### Publish signals after commit from routes or services

Publish invalidations after the business transaction commits (for example inside `connection.afterCommit()` or right after `await database.transaction(...)`). Publication failure cannot undo committed database writes, and a publication receipt does not confirm browser delivery.

Publish one signal per domain change carrying the affected IDs and changed fields (within the topic's authorization scope) instead of fanning the same change across multiple topics:

```ts
// Right: one signal on the domain topic
await inbox.publishFor(ownerId, {
  ids: [order.id],
  changed: ['status'],
});
```

Publishing the same change on `orders`, `orderDetails`, and `orderStats` simultaneously causes pages subscribed to several topics to multiply API reads. Keep payloads finite, acyclic JSON (no functions, connections, or raw `Date` instances).

### Subscribe and refresh pages on the client

In React pages and components, subscribe with `useRealtimeRefresh` from `@nocobase/app-client` so the page re-reads authoritative state through an authorized API:

```tsx
import { useRealtimeRefresh } from '@nocobase/app-client';

export function OrderUpdates({
  refresh,
}: {
  refresh: (signal: AbortSignal) => Promise<void>;
}) {
  useRealtimeRefresh('orders:inbox', refresh, { delayMs: 100 });
  return null;
}
```

`useRealtimeRefresh` triggers `refresh` after subscription readiness and on incoming events, coalesces bursts (`delayMs`), passes an `AbortSignal`, and unsubscribes on unmount. Disable inactive views with `enabled: false` or a `null` topic.

Use `useRealtimeTopic()` when you need raw event payloads or explicit subscription state. A low-level `watch()` transitions to `subscribed` only after server acknowledgement, and `onReady` fires again after reconnect acknowledgement. Clear previous-account caches and reconnect on sign-in, sign-out, or identity changes.

### Realtime delivery boundaries and multi-instance scaling

- **Transient invalidations**: Realtime messages are not replayed across disconnects. Keep authoritative state in the database and HTTP APIs.
- **Single-instance vs multi-instance**: The default `inMemory` broker delivers only inside one Node.js process (matching namespaces do not link separate processes). Multi-instance deployments require Redis Pub/Sub via `@nocobase/app-plugin-realtime-redis` with a shared namespace; see [Multi-instance and cluster adaptation](../engineering/cluster-adaptation.md). Never skip publishing based on local subscriber count because subscribers may live on another instance.

For WebSocket upgrade handling, `/ws` routing, reverse proxy headers, and custom adapters, see [Realtime messaging and WebSocket](../../framework/realtime-and-websocket.md).

## Publish and consume business events with `@nocobase/message-broker`

When downstream work must stay consistent with a database transaction — or multiple subsystems need to react independently with retries and deduplication — use `@nocobase/message-broker`.

### Application prerequisites and logical bindings

Default templates already include:

1. `MessageBrokerServiceProvider` in `server/app.ts`, exposing `messageBrokerServiceToken` from `@nocobase/app-server/message-broker`.
2. `@nocobase/app-plugin-message-broker/server` in `server/plugins.ts`, which installs the outbox (`messageBrokerOutbox`) and inbox tables via migration and runs the outbox relay. Without it, transactional publish and `inbox: true` fail; run `pnpm nocobase db apply` after enabling it.
3. `server/config/message-broker.ts` (wired in `server/config/index.ts`), defining `{ default, backends }` with an in-process `inMemory` backend for development and testing.

Application code addresses only logical publisher and subscription names; configuration maps them to backends and physical resources:

```ts
// server/config/message-broker.ts, inside defineAppConfig({ defaults: () => (...) })
{
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents', maxAttempts: 5 },
      },
    },
  },
}
```

Each subscription binding supports `maxAttempts` (default 3 including the first attempt), `retryDelay` (ms, default 0), `concurrency` (default 1), and `ordered` (default `false`). Production brokers (such as the commercial RabbitMQ plugin `@nocobase/app-plugin-message-broker-rabbitmq`) require operators to pre-create physical exchanges, topics, and queues; startup verifies every bound resource and fails if any is missing.

### Publish inside the business transaction (outbox)

Pass `{ transaction }` on the default database connection to write the event to the outbox atomically with your business change:

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

const broker = app.container.resolve(messageBrokerServiceToken);

await database.transaction(async (transaction) => {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer, total: order.total },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
});
```

If the transaction rolls back, neither the order nor the outbox row is committed. Once committed, `publish` resolves with `{ deferred: true }`, and the outbox relay delivers the message with backoff retries. Keep stored bodies within 64 KB (publish a reference ID for larger payloads). Direct `publish(message)` without `{ transaction }` sends immediately and should be used only when no database change needs consistency.

### Consume idempotently with the transactional inbox

Register consumers in a server Provider's `boot()`, store the returned unregister function, and await it during `shutdown()`:

```ts
import type { DatabaseConnection } from '@nocobase/db';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

public override boot(): Promise<void> {
  const broker = this.app.container.resolve(messageBrokerServiceToken);
  this.unregister = broker
    .subscription<OrderPlaced>('orderShipments', {
      schema: orderPlacedSchema,
      inbox: true,
    })
    .consume((message, context) =>
      shipments.create(message.body, context.transaction as DatabaseConnection),
    );
  return Promise.resolve();
}
```

With `inbox: true`, the handler runs inside a database transaction that records `(subscription, messageId)` (retained for 7 days by default). Already-recorded messages are acknowledged without rerunning the handler. Follow these rules:

- Perform all handler database writes through `context.transaction` so business rows and inbox deduplication commit or roll back together.
- Return normally to acknowledge, throw to retry up to `maxAttempts`, or return `retry({ delay })` or `reject(reason)` from `@nocobase/message-broker`. Schema validation failures (any Standard Schema such as Zod) and exhausted retries route to the backend's dead-letter handling.
- Give external side effects (HTTP calls, email) their own idempotency key (such as `message.messageId`), because the inbox protects only database writes inside `context.transaction`.
- Derive a deterministic `messageId` per business event (such as `order-status:<orderId>:<version>`) so retries keep the same ID while distinct versions are never dropped as duplicates. Carry a version field for state snapshots, and rely on `ordered: true` only with backends declaring `orderedByKey`.

### Combining message-broker with queues or jobs and multi-instance relays

When a broker consumer hands long-running work to `@nocobase/queue`, derive a valid job ID from `message.messageId` (for example `` `ship-${Buffer.from(message.messageId).toString('base64url')}` ``) to avoid duplicate enqueue while the job remains in queue history; for `@nocobase/jobs`, deduplicate at the target table or state check using `messageId`.

In multi-instance deployments, every instance runs the outbox relay under the `message-broker:outbox` concurrency lock. Configure a shared concurrency backend such as Redis so only one instance relays a given batch at a time; otherwise stable `messageId` values and the inbox absorb duplicates. See [Transactions and concurrency](../database/transactions-and-concurrency.md).

## Verify and troubleshoot

- **Integration testing**: Test with a real database (`createDatabaseTest` from `@nocobase/app-testing/server` including `@nocobase/app-plugin-message-broker` migrations) and an `inMemory` backend. Assert rollback leaves no delivery, failed handlers leave no partial writes and succeed on retry, repeated `messageId` values execute once, and `broker.describe()` reports expected backends, capabilities (`perMessageAck`, `delayedRetry`, `orderedByKey`, `deadLetter`), `outbox: true`, and `inbox: true`. Wait on database state with `vi.waitFor` rather than fixed sleeps.
- **Common symptoms**:

| Symptom | What to check |
| --- | --- |
| Transactional `publish` or `inbox: true` fails naming `@nocobase/app-plugin-message-broker` | Register `@nocobase/app-plugin-message-broker/server` in `server/plugins.ts` and run `pnpm nocobase db apply` |
| Committed outbox message never arrives | Inspect `messageBrokerOutbox` rows where `sentAt` is null (`attempts`, `lastError`, `nextAttemptAt`) |
| Message stops retrying | Check `maxAttempts`, explicit `reject()`, or dead letters (`inMemory.deadLetters(subscription)` in tests) |
| Handler writes happen twice | Ensure `inbox: true`, all writes use `context.transaction`, and `messageId` is stable per event |
| Realtime events not received on another instance | Configure `@nocobase/app-plugin-realtime-redis` with a shared namespace; `inMemory` is single-process only |

## Reference links

- [Realtime messaging and WebSocket](../../framework/realtime-and-websocket.md)
- [Realtime contracts and hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/realtime/README.md)
- [Host WebSocket integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/realtime/websocket.ts)
- [Host realtime service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/realtime/types.ts)
