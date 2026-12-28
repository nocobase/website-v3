---
title: Data change events
metaDescription: "Subscribe to NocoBase 3 Repository row-level change events (including nested relation writes) with connection.onRepositoryMutation: lifecycle registration, inTransaction and afterCommit semantics, keys: false bulk-write optimization, meta and values propagation, and multi-node boundaries."
---

A single Repository write can simultaneously modify a root record, related target records, and many-to-many join tables. `connection.onRepositoryMutation()` lets modules interested in specific Collections subscribe centrally to these row-level changes without manually emitting notifications at every write site. If you only need post-commit cleanup for one known write site, prefer the lighter [transaction `afterCommit`](transactions.md).

## Subscribing and event structure

### Registration, options, and lifecycle management

In an application or plugin, typically resolve `databaseManagerToken` inside a [ServiceProvider](../server/services-and-container.md)'s `boot()` or `ready()` hook to register subscriptions, and call the returned unsubscribe function in `shutdown()` to release listeners:

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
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
| `collections` | Required | Non-empty array of logical Collection names; triggers whenever any listed Collection is touched |
| `id` | None | Diagnostic identifier shown in error callback contexts and `explainRepositoryEvents()` output |
| `keys` | `true` | Whether bulk writes must collect row-level keys; set to `false` when you only need to know a table changed, avoiding row-locking overhead |
| `values` | `false` | Whether `created` / `updated` changes include the normalized logical written values (mind sensitive-field exposure; enable only when needed) |

Subscriptions attach to the root connection and are shared across all transaction connections and `withPolicies()` connections derived from it, while different named connections remain independent (restricted handles from `restrict()` do not expose `onRepositoryMutation()`). When no matching subscription exists on a Collection, Repository writes incur zero extra overhead.

### Event payload and row-level changes

Executing a single-row update on `orders` (`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`) delivers the following event array to `afterCommit`:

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

- **Common fields**: `operationId` uniquely identifies the call (chained writes triggered inside a listener also include `parentOperationId`); `collection` is the entry root Collection; `operation` is the Repository write method name; `scope` indicates whether the write ran inside an explicit transaction (`'transaction'`) or a single implicit call (`'connection'`).
- **Two granularities**: `granularity === 'rows'` carries `changes: RowChange[]`; `granularity === 'count'` carries only the affected row count `count`. Always check `event.granularity === 'rows'` before accessing `event.changes`.
- **`key` and `fields`**: `key` comes from the table's primary key or first all-non-null unique constraint; `fields` lists the logical field names written in the call (including the version field when optimistic locking is enabled); `deleted` changes omit `fields` and `values`.

### Event mapping for nested relation writes

When a single-row write mutates multiple relations together, all affected root, child, and join-table rows are aggregated into the same event's `changes` array:

| Relation type | Relation action | `RowChange` in event |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | Source foreign-key field recorded as `updated` (target table untouched) |
| `belongsTo` | `create` / `delete` | Target table recorded as `created` / `deleted`; source foreign-key field recorded as `updated` |
| `hasOne` / `hasMany` | `create` / `delete` | Target table recorded as `created` / `deleted` |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | Target foreign-key field recorded as `updated` |
| `belongsToMany` | `connect` / `create` | Join-table row recorded as `created` (updating payload fields on an existing link is `updated`); `create` also records target `created` |
| `belongsToMany` | `disconnect` / `set` removals | Join-table row recorded as `deleted` |
| `belongsToMany` | `delete` | Target row and referencing join-table rows are all recorded as `deleted` |

> [!NOTE]
> - **Many-to-many join-table `key` rule**: join-table `key` is always composed of both foreign keys (such as `{ orderId, tagId }`), regardless of whether the join table defines its own primary key.
> - **Subscription matching and filtering**: matching evaluates the root Collection plus every Collection actually written in `changes`. For example, `customer: { connect }` modifies only `orders.customerId` without writing to `customers`, so it does not trigger a listener subscribed only to `customers`. To observe order-tag link changes, subscribe to the join table `orderTags`, and filter `event.changes` by `change.collection` inside your listener.

## `inTransaction` and `afterCommit`

Provide at least one of `inTransaction` or `afterCommit` when registering a subscription. Multiple subscriptions in the same phase are awaited sequentially in registration order:

| Phase | Timing and arguments | Error consequence | Typical use cases |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | After the call's write completes, before the transaction ends; receives a single event and the **current transaction connection** | Aborts subsequent listeners, cancels this call's `afterCommit`, and rolls back the transaction | Same-transaction audit rows, derived tables, outbox records, or post-write invariant validation |
| `afterCommit(events, rootConn)` | After the outermost transaction commits; receives an array of all matching events from that transaction and the **root connection** | Does not roll back committed data or affect other subscriptions; forwarded to `onRepositoryEventError` | Shared cache invalidation, background job dispatch, realtime push notifications |

### Post-write validation, same-transaction auditing, and post-commit dispatch

Use `inTransaction` to validate post-write state and throw to roll back, or write audit logs atomically alongside the business mutation:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // Post-write validation: refuse deleting an order while pending items remain
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`Order ${String(change.key.id)} still has pending items.`);
          }
        }
      }

      // Record audit rows in the same transaction as the business write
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

`@nocobase/db` intentionally does not provide a `before` phase or event hooks that mutate `values`: defaults, codecs, and write allowlists belong to Collection definitions and [policies](repositories.md#binding-policies-and-write-allowlists). When you need to reject a write, inspect post-write state in `inTransaction` and throw; neither single-row deletes, bulk `deleteMany`, nor nested deletes from a parent table can bypass it.

Use `afterCommit` for asynchronous post-commit notifications or job enqueueing; multiple writes within one outer transaction are coalesced into a single ordered `events` array:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### Transactions, policies, and recursion rules

- **Rollbacks and savepoints**: when an outer transaction rolls back, `afterCommit` does not run; when a nested `tx.transaction()` savepoint rolls back, only events inside that savepoint are discarded. Inside an explicit transaction, never swallow an `inTransaction` exception with `try / catch` and continue committing (executed SQL would still commit while `afterCommit` has already been cancelled); wrap optional steps in a nested `tx.transaction()` savepoint instead.
- **Does not inherit caller policies**: writes made through `withPolicies()` or `restrict()` still emit events, but the `tx` and `rootConn` passed to listeners do **not** carry the caller's policy restrictions; explicitly call `tx.withPolicies(...)` or `tx.restrict(...)` when listener writes need policy enforcement.
- **Preventing feedback loops**: when listeners on two Collections recursively write to each other past the depth limit (default `8`), the next write is rejected before execution with `REPOSITORY_EVENT_RECURSION`.
- **Error callback and depth limit**: `db.transaction()` waits for all `afterCommit` listeners to finish before resolving, so offload slow work to [Background jobs](../server/jobs.md). Configure the recursion limit and `afterCommit` error callback under the target connection in `server/config/database.ts`:

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Repository event listener failed:', subscriptionId, operationIds, error);
},
```

> [!TIP]
> When writing to the database again inside a listener, always use the `tx` or `rootConn` argument passed to the callback instead of bypassing it with an outer `db.repository(...)`, or you will lose `parentOperationId` tracking and recursion depth protection. Also remember that the original transaction has ended by the time `afterCommit` runs, so never reuse the original transaction connection.

## Bulk-write optimization (`keys: false`) and diagnostics

Single-row writes naturally know their row keys, so their granularity is always `rows`. For bulk writes (`updateMany`, `deleteMany`, `createMany`), keeping the default `keys: true` requires obtaining every affected primary key: `updateMany` and `deleteMany` lock rows first to collect keys before writing in batches, and `createMany` with database-generated primary keys also incurs extra key-retrieval overhead.

- **Disable `keys` for table-level notifications**: when a listener only needs to know that a table changed so it can invalidate a whole cache entry, explicitly set `keys: false` to stay on a single-statement path (receiving `granularity: 'count'`) and avoid row-locking overhead:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **Shared-table rule**: if **any** matching subscription on the same Collection keeps the default `keys: true` (or the call passes `select` to return records), the bulk write takes the keyed path and every matching subscription receives `granularity: 'rows'`.
- **Inspecting execution paths**: when diagnosing bulk-write performance, call `await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })` to inspect active subscriptions, execution `strategy`, granularity, and whether an implicit transaction is opened.

## Passing context (`meta`) and written values (`values`)

### Passing business context with `meta`

Events do not include who triggered a write or why by default. To propagate audit actors, request sources, or other business context, declare a typed namespace handle with `defineRepositoryEventMeta<T>(namespace)`, pass it in the write call's `meta` array, and read it with `.read(event)` inside listeners:

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// Define in a shared module; distinct namespaces avoid collisions across plugins
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// Pass at the write site
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Customer request' })],
});

// Read inside listeners
db.connection('main').onRepositoryMutation(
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

- **Covers nested writes, not inherited across listeners**: `meta` passed to a single call travels with all nested changes touched by that call, but new writes initiated inside a listener do not inherit `meta` automatically; pass it explicitly again if propagation is needed.
- **Difference from `context`**: Repository's `context` option is used only to evaluate filter and write variables and never enters events; `meta` is strictly for event listeners and does not affect authorization decisions.

### Opting into `values` on demand

By default, `RowChange` includes only the written field names (`fields`), without concrete values. When a listener genuinely needs the written values, enable `values: true` in the subscription options:

```ts
db.connection('main').onRepositoryMutation(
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

Keep three boundaries in mind before enabling it:

- **Isolated per subscription**: other subscriptions on the same table that do not set `values: true` will not receive `values`.
- **Contains only normalized written values from this call**: `values` is not a pre-write snapshot (so you cannot diff old vs. new directly), nor does it include database defaults, trigger-modified values, or incremented optimistic-lock version numbers.
- **Sensitive-field risk**: `values: true` places written password hashes, tokens, and other sensitive fields verbatim into events. Enable `values: true` sparingly; when you need a complete, controlled post-write view, prefer re-reading targeted fields by `change.key` inside `inTransaction`.

## Boundaries and multi-node deployment

### Writes that do not emit events

| Write path | Cause and guidance |
| --- | --- |
| `query` or low-level `connection.client()` | Bypasses the Repository write layer; use Repository write methods when events must fire |
| Child rows modified by database foreign-key `ON DELETE CASCADE` / `SET NULL` | Executed internally by the database engine and invisible to the application layer; delete child records explicitly through Repository when observation is required |
| All writes in [Database migrations](migrations.md) and [Seeds and sample data](seeds.md) | Business services may not yet be ready during execution, so events are forcibly silenced; write derived data explicitly in migrations or seeds |
| Calls matching 0 rows or failing (such as `RECORD_NOT_FOUND`, `VERSION_CONFLICT`) | No actual row change occurred |
| Writes from other Node.js processes or external tools against the same database | Events deliver only within the process that performed the write; see multi-node guidance below |

### Multi-node deployment and reliability choices

Repository change events deliver only **inside the current process that executed the write**: they are neither broadcast across processes nor persisted. Choose the right approach for multi-node deployments based on what your listener does:

| What the listener does | Multi-node status | Notes |
| --- | --- | --- |
| `inTransaction` writes audit, summary, or outbox tables | Valid | Written atomically alongside business data in the same shared database |
| `afterCommit` dispatches [Background jobs](../server/jobs.md) | Valid (best-effort) | Consumed once from the shared queue; if crash-proof delivery is required, write an outbox row in `inTransaction` and reconcile via background jobs |
| `afterCommit` invalidates shared [Cache](../server/cache.md) (such as Redis) | Valid | Cache is shared across nodes, and pairing with `keys: false` avoids row-locking overhead |
| `afterCommit` pushes [Realtime](../server/realtime.md) messages | Deployment-dependent | Reaches all connected clients when the realtime service is configured with cross-node distribution |
| `afterCommit` clears an in-process memory cache | Invalid | Takes effect only on the node that handled the write while other nodes keep stale entries; switch to a shared cache |

## Related documentation

- Database transaction boundaries and `afterCommit` / `afterRollback` callbacks: [Transactions](transactions.md)
- Repository write methods that emit change events: [Reading and writing with Repository](repositories.md)
- Hand off post-commit work reliably with background jobs or transactional outbox: [Background jobs](../server/jobs.md), [Message broker](../server/message-broker.md)
- Invalidate shared cache entries and push realtime UI updates after commit: [Cache](../server/cache.md), [Realtime](../server/realtime.md)
