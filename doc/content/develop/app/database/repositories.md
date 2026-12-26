---
title: Reading and writing with Repository
metaDescription: "Read and write Collection records with @nocobase/db Repository: policy binding, filtering, cursor pagination, async iteration, aggregates, nested relation mutations, optimistic locking, and validation."
---

**Repository** is the primary data-access API for application server code. It operates on resolved Collection metadata—handling logical field names, naming maps, all four relation kinds, optimistic locking, and row/field authorization policies automatically. Examples below use the `customers`, `orders`, `orderItems`, `tags`, and `orderTags` Collections defined in [Collections and fields](collections.md).

## Getting a Repository and choosing the right layer

Resolve `databaseManagerToken` from the container in a route factory or business service and request a Repository by logical Collection name:

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

Inside a transaction callback, always obtain Repositories from the callback's `connection.repository(...)` rather than the outer `db.repository(...)`.

| Task | Recommended entry point |
| --- | --- |
| Business record CRUD, relation reads, nested relation writes | **Repository** |
| Row/field authorization (`withPolicy`), optimistic locking, mutation events | **Repository** |
| Ad-hoc reporting joins, subqueries, or set-based migration backfills | [Query](query.md) |
| Creating or altering tables, indexes, and foreign keys | `CollectionBuilder` in [Migrations](migrations.md) |

## Binding policies and write allowlists

### Single-collection policy and writePolicy

Repositories **never infer the current caller or permissions automatically**. For external requests, obtain a `RepositoryPolicy` from the authorization layer and bind it with `withPolicy(policy)`:

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

Key policy rules:

- **All four operations are explicit**: `read`, `create`, `update`, and `delete` must all be declared (`true`, `false`, or a rule object with `scope`). `fields` and `relations` are allowlists; omitting them means an empty allowlist.
- **No existence oracle**: rows outside `scope` behave identically to missing rows (`findOne` returns `null`, `updateOne`/`deleteOne` throw `RECORD_NOT_FOUND` / HTTP `404`).
- **Post-write scope verification**: created or updated rows must still satisfy the operation's `scope`, or the transaction rolls back with `SCOPE_VIOLATION`. Explicitly requesting disallowed fields or relations throws `FIELD_READ_FORBIDDEN`, `FIELD_WRITE_FORBIDDEN`, or `RELATION_READ_FORBIDDEN` (HTTP `403`).
- **Narrow-only derivation**: a `ScopedRepository` removes `withPolicy()` and exposes only `narrow(patch)` (intersection-only) and `explainPolicy()`.
- **`writePolicy`**: for an extra one-off narrowing of writable fields, relation actions, or through payloads on internal writes, pass `writePolicy` on the write method options.

See [Authorization](../server/authorization.md) for wiring policies with the authorization plugin.

### Connection-level policies and restricted connections

When a request touches multiple Collections or opens transactions, bind policies once on the connection:

- **`connection.withPolicies(policies, principal)`**: returns a `ScopedDatabaseConnection` that propagates policies into its transactions while keeping raw connection access.
- **`connection.restrict(policies, principal)`**: returns a `RestrictedDatabase` that denies access to every unlisted Collection—ideal when handing a database handle to isolated modules.

## Querying records

### Single-record and list reads

| Method | Behavior and caveats |
| --- | --- |
| `findOne(options)` | Returns the first matching record or `null`; requires `filter` or a non-empty `sort` |
| `findMany(options)` | Returns a lazy `RepositoryQuery<T>` supporting both `await` (array) and `for await` (streaming) |
| `count(options?)` | Counts matching rows; always pair with the exact same `withPolicy` and `filter` used by `findMany` |
| `exists(options?)` | Returns `boolean` indicating whether at least one matching row exists |

### Filtering, field selection, and relation reads

```ts
const data = await scopedOrders.findMany({
  filter: (f) =>
    f.and([
      f.string('status').eq('paid'),
      q ? f.string('orderNo').includes(q) : undefined,
    ].filter(Boolean)),
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `filter` accepts both plain equality objects (`{ status: 'paid' }`) and the typed callback DSL, with variable substitution via `context` (`f.variable('$minAmount')`).
- Use `select` to project only the fields needed; `include()` remains bound by policy allowlists.
- `distinct` selects a representative row per distinct key and composes cleanly with pagination.

### Sorting, pagination, and async iteration

- **Offset pagination (`limit` + `offset`)**: suited for standard admin pages; always append the primary key as a tie-breaker in `sort`.
- **Cursor pagination (`cursor` + `direction`)**: exclusive sort-value boundary for deep pages and concurrent writes (mutually exclusive with `offset`):

```ts
const nextPage = await scopedOrders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // 'backward' fetches the previous page while preserving sort order
  limit: 20,
});
```

Cursor queries require an explicit non-empty `sort` over non-nullable direct scalar fields ending with a complete primary or unique key, and `cursor` keys must match the final sort axes exactly.

- **Async iteration**: there is no separate `stream()` method—iterate directly with `for await (const row of orders.findMany(...))`. A `RepositoryQuery` instance can be consumed only once (`QUERY_ALREADY_CONSUMED`), and queries created inside a transaction must be consumed before the transaction completes.

## Aggregates and grouping

Repositories provide built-in `aggregate()` and `groupBy()` without dropping down to SQL:

```ts
const summary = await scopedOrders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await scopedOrders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` returns a safe JS `number`; `sum()`/`avg()` preserve exact strings for integer and `decimal` columns and return `number` for `float`/`double`. On empty ranges, `count` is `0` and other aggregates are `null`.
- `groupBy()` scopes `having` and `sort` to `by` fields and aggregate aliases, and does not provide `limit`/`offset`/`cursor` (use [Query](query.md) when grouped results must be paginated).

## Writing records and nested relations

### Single and bulk write operations

| Method | Key options | Return shape and guardrails |
| --- | --- | --- |
| `createOne` | `{ values, select?, meta? }` | Returns `{ record, createdTargets, version? }` |
| `createMany` | `{ values: [...], select?, meta? }` | Returns `{ createdCount, records? }`; does not support nested relation writes |
| `updateOne` | `{ filter, values, ifVersion?, select?, meta? }` | Requires matching exactly one row in scope; returns `{ record, version? }` |
| `updateMany` | `{ filter, values, all?, select?, meta? }` | Returns `{ updatedCount, records? }`; rejects empty filter unless `all: true` is explicitly passed |
| `upsertOne` | `{ filter, create, update, ifVersion?, select?, meta? }` | `filter` must match a complete PK/unique key, `create` must include those key values, `ifVersion` guards the update branch only; there is no `upsertMany` |
| `deleteOne` | `{ filter, select?, meta? }` | Requires matching exactly one row; returns `{ deleted: true, record? }` (`record` included only when `select` is set) |
| `deleteMany` | `{ filter, all?, select?, meta? }` | Returns `{ deletedCount, records? }`; rejects unfiltered deletes by default |

### Nested relation writes

Inside `createOne`, `updateOne`, and `upsertOne`, `values` can mutate declared relations (using JSON objects or callback builders) atomically within one transaction:

```ts
await db.repository('orders').updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

Supported actions include `connect`, `disconnect`, `create`, `update`, `upsert`, `delete`, and `set`. Always restrict writable relation actions and nested fields via `RepositoryPolicy.relations` for external requests.

### Optimistic locking, event metadata, and mutation validation

- **Optimistic locking (`ifVersion`)**: on Collections declaring `optimisticLock('version')`, pass `ifVersion: currentVersion` to fail concurrent edits with `VERSION_CONFLICT` (HTTP `409`).
- **Event metadata (`meta`)**: all 7 write methods accept `meta` created with `defineRepositoryEventMeta()` to pass caller context into [Data change events](events.md) listeners.
- **Capability inspection and pre-validation**:
  - `describeMutation({ operation: 'createOne' | 'updateOne' })` inspects relation cardinalities, allowed actions, and nesting limits.
  - `validateMutation({ operation, filter?, values, ifVersion?, context? })` validates input shape and variable bindings without writing to the database (`{ valid, errors }`), complementing—not replacing—authorization and database constraints.

## Verification

Verify services against a real isolated test database rather than mocking Repositories:

- Cover filtering, tie-breaker sorting, offset and cursor boundaries, empty sets, and `aggregate`/`groupBy` precision.
- Bind a non-admin `RepositoryPolicy` and assert out-of-scope rows stay hidden, disallowed fields return `403`, and out-of-scope updates roll back with `SCOPE_VIOLATION`.
- Verify rollback and version conflicts under multi-step and concurrent writes (see [Transactions](transactions.md) and [Testing](../testing.md)).
