---
title: Data change events
metaDescription: "Subscribe to row-level Repository mutation events in NocoBase 3 with connection.onRepositoryMutation: provider lifecycle, inTransaction and afterCommit semantics, bulk-write strategy diagnostics, meta, values, and multi-node boundaries."
---

A single Repository write can touch a root record, nested relation targets, foreign keys, and many-to-many join rows. `connection.onRepositoryMutation()` lets modules subscribe centrally to row-level changes on target Collections without manually emitting hooks at every write site. When you only need post-commit cleanup at one known write site, prefer the lighter [`connection.afterCommit()`](transactions.md).

## Subscribing and event structure

### Registration, options, and lifecycle management

In an application or plugin, register subscriptions inside a [ServiceProvider](../server/services-and-container.md) (`boot()` or `ready()`) by resolving `databaseManagerToken`, and call the returned disposer in `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const database = this.app.container.resolve(databaseManagerToken);

    this.off = database.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

Subscription options:

| Option | Default | Description |
| --- | --- | --- |
| `collections` | Required | Non-empty logical Collection names; matches whenever any listed Collection is touched by the call |
| `id` | None | Diagnostic identifier shown in `explainRepositoryEvents()` output and error callback contexts |
| `keys` | `true` | Whether bulk writes must collect per-row keys; set `false` when you only need invalidation signals to avoid row locking |
| `values` | `false` | Whether `created`/`updated` changes include normalized logical written values (enable selectively to avoid exposing sensitive fields) |

Scope and validation rules:

- **Shared per root connection**: The subscription registry lives on the root connection and is shared by all transactions and `withPolicies()` scopes derived from it (even a subscription registered through a transaction connection observes the entire root connection). Separate named connections are independent. `restrict()` does not expose `onRepositoryMutation()`.
- **Input validation**: Calling `onRepositoryMutation()` with an empty `collections` array, an empty Collection name, or neither `inTransaction` nor `afterCommit` throws a synchronous `TypeError`.
- **Zero overhead when unobserved**: When no subscription matches a write, Repository executes untouched without recording rows or changing SQL strategy.

### Event payload and row changes

Running a single-row update on `orders`:

```ts
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'paid' },
});
```

Delivers a single-element event array to `afterCommit`:

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

Payload fields and recording behavior:

- **Common fields**: `operationId` uniquely identifies the call; `parentOperationId` appears only when a listener triggers a follow-up write; `collection` is the root Collection targeted by the call; `operation` is one of the seven write methods (`createOne`, `createMany`, `updateOne`, `upsertOne`, `updateMany`, `deleteOne`, `deleteMany`); `scope` indicates whether the call ran inside a caller transaction (`'transaction'`) or an implicit transaction / single statement (`'connection'`).
- **Two granularities**: `granularity === 'rows'` carries `changes: RowChange[]`; `granularity === 'count'` carries only `count`. Always narrow on `event.granularity === 'rows'` before reading `changes`.
- **`key` and `fields`**: `key` uses the Collection's primary key or first non-partial unique constraint whose fields are all `nullable: false`. `fields` lists every logical field written (even when the new value equals the old value; when optimistic locking is enabled, the version field is also listed). `deleted` changes omit `fields` and `values`.
- **Coalescing and race handling**: Multiple touches to the same `(collection, key)` within one call coalesce into one `RowChange` (created then updated reports `created` with merged `fields`/`values`; created then deleted is omitted; updated then deleted reports `deleted`). If an `upsertOne` speculative insert loses a concurrent unique-key race and rolls back its internal savepoint before updating, only the final `updated` is reported.

### Event mapping for nested relation writes

A single nested write collects every affected row across root, target, and join tables into one event's `changes` array:

```ts
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: {
    customer: { connect: { id: 'cust-2' } },
    items: {
      create: { id: 'item-9', sku: 'BOOK-01', quantity: 1 },
      disconnect: { id: 'item-2' },
      update: {
        filter: { id: 'item-1' },
        values: { quantity: { increment: 1 } },
      },
    },
    tags: { connect: [{ id: 'tag-vip' }] },
  },
});
```

Resulting `changes` (with root `collection: "orders"`):

```json
[
  {
    "collection": "orders",
    "kind": "updated",
    "key": { "id": "order-1" },
    "fields": ["customerId"]
  },
  {
    "collection": "orderItems",
    "kind": "created",
    "key": { "id": "item-9" },
    "fields": ["id", "sku", "quantity", "orderId"]
  },
  {
    "collection": "orderItems",
    "kind": "updated",
    "key": { "id": "item-2" },
    "fields": ["orderId"]
  },
  {
    "collection": "orderItems",
    "kind": "updated",
    "key": { "id": "item-1" },
    "fields": ["quantity"]
  },
  {
    "collection": "orderTags",
    "kind": "created",
    "key": { "orderId": "order-1", "tagId": "tag-vip" },
    "fields": ["orderId", "tagId"]
  }
]
```

Relation operation mapping:

| Relation type | Operation | Resulting `RowChange` |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | `updated` on the source foreign-key field (target table is not written) |
| `belongsTo` | `create` / `delete` | `created` / `deleted` on the target table, plus `updated` on the source foreign-key field |
| `hasOne` / `hasMany` | `create` / `delete` | `created` / `deleted` on the target table |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | `updated` on the target foreign-key field |
| `belongsToMany` | `connect` / `create` | `created` on the through table (`updated` when updating existing through payload); `create` also emits target `created` |
| `belongsToMany` | `disconnect` / `set` removals | `deleted` on the through table |
| `belongsToMany` | `delete` | `deleted` on the target table and all referencing through rows |

> [!NOTE]
> - **Through-table key**: Join rows in `belongsToMany` relations are always keyed by both foreign keys (such as `{ orderId, tagId }`), whether or not the join table defines its own primary key.
> - **Matching rule**: Delivery matches subscriptions against the root Collection plus every Collection present in `changes`. Writing only nested rows (such as connecting tags on an order) still notifies subscribers watching `orders`, whereas `customer: { connect }` writes only `orders.customerId` and does not trigger a subscription on `customers`. Likewise, subscribe to `orderTags` to observe tag link changes, and filter `event.changes` by `change.collection` inside listeners that care about a single table.

## Execution phases and transaction semantics

### inTransaction and afterCommit

Provide at least one of `inTransaction` or `afterCommit`. Listeners within the same phase are awaited sequentially in registration order:

| Phase | Timing and arguments | Error behavior | Use cases |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | After the write completes, before the transaction ends; receives one event and the **current transaction connection** | Stops remaining listeners, cancels this call's `afterCommit`, and rejects the write | Same-transaction audit rows, derived tables, outbox writes, or post-write invariant guards |
| `afterCommit(events, rootConn)` | After the outermost transaction commits; receives all matching events from that transaction and the **root connection** | Does not roll back committed data or block other subscriptions; routes errors to `onRepositoryEventError` | Shared cache invalidation, job dispatch, realtime notifications |

Use `inTransaction` to write atomically alongside the business mutation or to reject a write by inspecting post-write state and throwing:

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // Post-write invariant guard: refuse deleting an order with pending items
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(
              `Order ${String(change.key.id)} still has pending items.`,
            );
          }
        }
      }

      // Write audit rows in the same transaction
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` intentionally does not provide `before` hooks or value-mutating callbacks: defaults, codecs, and field allowlists belong to Collection definitions and [policies](repositories.md#binding-policies-and-write-allowlists). Validating post-write state in `inTransaction` guarantees that single-row deletes, bulk `deleteMany`, and nested deletes through parent relations all enforce the same invariant and roll back cleanly on failure.

Use `afterCommit` for post-commit notifications and async handoffs. Multiple writes in one outer transaction are delivered together in one `events` array in occurrence order:

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') {
            ids.add(String(change.key.id));
          }
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### Rollbacks, savepoints, and error handling

- **Full rollback**: If the outer transaction rolls back, `afterCommit` receives nothing. Outside a caller transaction, Repository opens an implicit transaction for single-row writes, keyed bulk writes, and any write with an `inTransaction` listener, so throwing in `inTransaction` rolls back cleanly.
- **Savepoint discard**: When a nested `connection.transaction()` savepoint rolls back, only events produced inside that savepoint are discarded; outer events still deliver once the outermost transaction commits.
- **Do not swallow `inTransaction` errors inside a caller transaction**: When the caller already owns a transaction, Repository reuses it without wrapping each call in an automatic savepoint. Catching an `inTransaction` error and continuing to commit leaves the call's SQL committed while its `afterCommit` delivery was already cancelled. When an optional step may fail independently, wrap it in an explicit nested `connection.transaction()` savepoint:

```ts
await database.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'confirmed' },
  });

  // Isolate the optional step in a savepoint so failure rolls it back and drops its event
  await tx
    .transaction((savepoint) =>
      savepoint.repository('orderItems').createOne({
        values: { orderId, sku: 'GIFT-01', quantity: 1 },
      }),
    )
    .catch((error) => logger.warn({ error }, 'Optional gift item skipped.'));
});
```

- **`afterCommit` duration and error reporting**: `database.transaction()` waits for all `afterCommit` listeners to settle before resolving, so offload slow work to [Background jobs](../server/jobs.md). Errors thrown in `afterCommit` do not affect committed rows or other subscriptions; they are forwarded to `onRepositoryEventError(error, { subscriptionId, operationIds })`, or emitted as a `REPOSITORY_EVENT_LISTENER_FAILED` process warning (with the original error in `cause`) when unconfigured. Even if `onRepositoryEventError` throws, both errors merge into an `AggregateError` warning so a committed write never turns into a rejected call.

Configure the error reporter and recursion limit in `server/config/database.ts`:

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        repositoryEventMaxDepth: 8,
        onRepositoryEventError(error, { subscriptionId, operationIds }) {
          console.error(
            'Repository event listener failed:',
            subscriptionId,
            operationIds,
            error,
          );
        },
      },
    },
  }),
  { env: connectionEnvironment('main') },
);
```

### Policy scopes and recursion depth protection

- **Observed writes and unrestricted listener connections**: Writes executed through `connection.withPolicies()` or `connection.restrict()` emit events just like unrestricted writes. The connection passed into listeners (`tx` in `inTransaction` and `rootConn` in `afterCommit`) is **unbound by caller policies**; call `tx.restrict(policies, principal)` or `tx.withPolicies(policies, principal)` when listener writes should enforce policies.
- **Lineage and recursion cap**: Both `tx` and `rootConn` wrap the underlying connection so follow-up writes—including through derived `restrict()`, `withPolicies()`, or nested `transaction()` calls—automatically record `parentOperationId` and track recursion depth (for `afterCommit`, `parentOperationId` is the last event's `operationId` in the batch and depth increments from the batch's maximum depth).
- **Loop prevention**: When chained listener writes exceed `repositoryEventMaxDepth` (default `8`), the next write is rejected before execution with `RepositoryError` (`code: 'REPOSITORY_EVENT_RECURSION'`). In `inTransaction` this rolls back the transaction; in `afterCommit` the caller has already succeeded, and only the over-depth write fails and is reported via `onRepositoryEventError`.

> [!TIP]
> Always use the `tx` or `rootConn` argument passed to the listener for follow-up writes rather than reaching around it to an outer `database.repository(...)`, so `parentOperationId` and recursion limits remain intact. Remember that the original transaction connection is already closed when `afterCommit` runs.

## Bulk-write strategies and diagnostics

### Execution paths and granularity rules

Single-row writes (`createOne`, `updateOne`, `upsertOne`, `deleteOne`) already know their keys and always run with `strategy: 'unchanged'` and `granularity: 'rows'`. Bulk writes (`updateMany`, `deleteMany`, `createMany`) choose their path from three inputs: matching subscribers' `keys` flags, whether the Collection has a reliable row identity (a primary key, or a non-partial unique constraint whose fields are all `nullable: false`), and whether the call already needs keys because of `select` or a policy scope check:

| Operation and condition | Strategy (`strategy`) | Granularity | Implicit transaction |
| --- | --- | --- | --- |
| No matching subscriptions | `unchanged` | `none` | Single-row only; plain bulk stays autocommitted |
| Single-row write (observed) | `unchanged` | `rows` | Yes |
| Bulk write where all matching subscriptions have `keys: false` (or Collection has no row identity) and no `select` | `single-statement` | `count` | Only if an `inTransaction` listener exists; `afterCommit`-only runs one autocommitted statement |
| `updateMany` / `deleteMany` with any `keys: true` subscriber and row identity | `lock-then-write-by-key` | `rows` | Yes (locks matching keys with `SELECT ... FOR UPDATE`, writes in batches of up to 200 keys) |
| `createMany` with any `keys: true` subscriber, row identity, and caller supplies every identity field on every row | Keeps single multi-row `INSERT` | `rows` | Yes |
| `createMany` with any `keys: true` subscriber, row identity, and database-generated keys | `insert-returning` or `insert-per-row` | `rows` | Yes (`insert-returning` where the dialect declares multi-row `RETURNING`, currently SQLite; otherwise `insert-per-row`) |

Two practical consequences:

- If **any** matching subscription on the Collection leaves `keys: true`, or if the call specifies `select`, bulk writes take the keyed path and every matching subscription (including `keys: false` ones) receives `granularity: 'rows'`.
- When a subscriber only needs table-level invalidation, explicitly set `keys: false` to avoid locking and batched rewrites on large bulk mutations:

```ts
database.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

### Diagnosing with explainRepositoryEvents

Use `await connection.explainRepositoryEvents()` to inspect the active strategy and transaction behavior for a Collection and write method ahead of time (throws `COLLECTION_NOT_FOUND` for an unknown Collection):

```ts
const plan = await database.connection('main').explainRepositoryEvents({
  collection: 'orderItems',
  operation: 'updateMany',
});
```

Example output:

```json
{
  "subscriptions": [
    {
      "id": "order-search-sync",
      "keys": true,
      "values": false,
      "phases": ["afterCommit"]
    },
    {
      "id": "order-items-cache",
      "keys": false,
      "values": false,
      "phases": ["afterCommit"]
    }
  ],
  "strategy": "lock-then-write-by-key",
  "granularity": "rows",
  "implicitTransaction": true
}
```

## Passing context and written values

### Passing business context with meta

Events do not automatically know who triggered a write. To attach an actor, request source, or business reason, declare a typed handle with `defineRepositoryEventMeta<T>(namespace)`, pass it via `meta` on the write call, and read it with `.read(event)` inside listeners:

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// Define once in a shared module; distinct namespaces never collide across plugins
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// Pass at the write site
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Customer request' })],
});

// Read in listeners (typed as { actorId: string; reason?: string } | undefined)
database.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

Rules for `meta`:

- **Covers nested writes, not listener writes**: `meta` travels with all changes of the call (including nested relation writes), but writes initiated by a listener do **not** inherit it automatically; pass `meta: [auditMeta(audit)]` explicitly if you want propagation.
- **Distinct from `context`**: Repository `context` supplies variable values for filters and write expressions and never enters events; `meta` is read only by event listeners and never alters what is written or authorized.
- **Strict validation**: Passing plain objects not produced by a handle or repeating a namespace in the same call fails before writing with `RepositoryError` (`code: 'INVALID_MUTATION'`).

### Opting into values and its boundaries

By default `RowChange` lists only written field names (`fields`). Opt in with `values: true` when a listener needs the written values:

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

That subscription receives `values` (for example `{ "status": "paid" }`). Keep these boundaries in mind:

- **Per-subscription isolation**: Even when one subscription sets `values: true`, coexisting subscriptions with `values: false` still receive events with `values` stripped.
- **Normalized written inputs only**: `values` is not a before/after diff—it excludes pre-write snapshots, database defaults, trigger mutations, and incremented optimistic-lock version numbers (version appears in `fields` only).
- **Atomic numeric operations**: For operations like `{ increment: 2 }`, single-row writes (including nested single-row updates) refresh and include the computed value in `values`; bulk `updateMany` does not re-read rows, so the field appears in `fields` but is omitted from `values`.
- **Sensitive fields**: Enabling `values: true` includes sensitive written fields such as password hashes or tokens as-is. Enable it sparingly; if you need a controlled full post-write record, re-read selected fields by `change.key` inside `inTransaction`.

## Boundaries and multi-node deployment

### Writes that do not emit events

| Write path | Why no event is emitted | Recommended approach |
| --- | --- | --- |
| `connection.query`, `connection.client()`, `upsertPhysicalRow()` | Bypasses the Repository layer | Use Repository write methods when listeners must observe changes |
| Database-side `ON DELETE CASCADE` / `SET NULL` child changes | Executed internally by the database engine | Delete child rows explicitly through Repository when observation is required (rows directly locked and deleted by a keyed `deleteMany` are still reported) |
| All writes in [Migrations](migrations.md) and [Seeds](seeds.md), including `context.repository()` | Silenced intentionally (for both `transaction: true` and `false`) because runtime services may not be booted; task contexts also omit `afterCommit` | Write derived records explicitly in the Seed or run a post-startup rebuild job |
| Detaching relation targets that lack a row identity (e.g. `set: []` on a keyless Collection) | SQL succeeds, but rows cannot be identified by key and are omitted from `changes` | Give observed Collections a primary key or non-null unique constraint |
| Zero-row or failed calls (`updateMany` matching 0 rows, `RECORD_NOT_FOUND`, `VERSION_CONFLICT`) | No row changed | Expected behavior |
| Writes performed by other Node.js processes or external tools | Events deliver strictly in-process | See multi-node guidance below |

### Multi-node deployment and reliability choices

Repository mutation events deliver **only inside the Node.js process that ran the write**—they are neither broadcast across nodes nor persisted. Evaluate each listener action in a multi-node cluster accordingly:

| Listener action | Multi-node safe | Notes |
| --- | --- | --- |
| `inTransaction` writing audit, summary, or outbox tables | Yes | Stored atomically in the shared database |
| `afterCommit` enqueuing [Background jobs](../server/jobs.md) | Yes (best-effort) | Consumed once from the shared queue; if zero-loss delivery across crashes is required, write an outbox row inside `inTransaction` and dispatch via a background job |
| `afterCommit` invalidating shared [Cache](../server/cache.md) (e.g. Redis) | Yes | Shared across all nodes; pair with `keys: false` to avoid bulk-write locking |
| `afterCommit` publishing [Realtime](../server/realtime.md) messages | Deployment-dependent | Reaches clients on all nodes when realtime uses cross-node distribution |
| `afterCommit` clearing in-process memory cache | No | Only clears the node that handled the write; replace with a shared cache |

## Verification and testing

Test event behavior against an isolated real database (see [Testing](../testing.md)) covering:

- **Transaction and rollback guarantees**: throwing in `inTransaction` rolls back root and nested writes without invoking `afterCommit`; nested `transaction()` savepoint rollback drops only inner events; multiple writes in one transaction arrive as one ordered `afterCommit` batch.
- **Nested relation mapping**: verify `changes` entries and join-table keys for `belongsTo`, `hasMany`, and `belongsToMany`.
- **Bulk strategies**: call `explainRepositoryEvents()` to confirm invalidation-only subscribers stay on `single-statement` / `count` without unexpected row locks.
- **Recursion limits and error reporting**: verify `afterCommit` errors route to `onRepositoryEventError` without failing the caller, and listener feedback loops stop at `repositoryEventMaxDepth` with `REPOSITORY_EVENT_RECURSION`.

```ts
import { afterEach, describe, expect, it } from 'vitest';

describe('order mutation events', () => {
  const disposers: Array<() => void> = [];

  afterEach(() => {
    for (const off of disposers.splice(0)) off();
  });

  it('batches committed events and explains bulk-write strategy', async () => {
    const batches: number[] = [];
    disposers.push(
      connection.onRepositoryMutation(
        { id: 'order-batch-test', collections: ['orders'] },
        {
          afterCommit: (events) => {
            batches.push(events.length);
          },
        },
      ),
    );

    await database.transaction(async (tx) => {
      await tx.repository('orders').createOne({ values: { id: 'o-1', status: 'draft' } });
      await tx.repository('orders').updateOne({
        filter: { id: 'o-1' },
        values: { status: 'paid' },
      });
    });

    expect(batches).toEqual([2]);

    const plan = await connection.explainRepositoryEvents({
      collection: 'orders',
      operation: 'updateMany',
    });
    expect(plan.strategy).toBe('lock-then-write-by-key');
  });
});
```
