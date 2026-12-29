---
title: Reading and writing with Repository
metaDescription: "Read and write business records with @nocobase/db Repository: query filtering and cursor pagination, async streaming iteration, aggregation and grouping, CRUD and nested relation writes, optimistic locking, and policy binding."
---

**Repository** is the primary data-access layer for application server code. Built on Collection metadata, it automatically handles logical field names, naming mappings, all four relation kinds, optimistic locking, and authorization policies. The examples below use the `customers`, `orders`, `orderItems`, `tags`, and `orderTags` models defined in [Collections and fields](collections.md).

## Getting a Repository and choosing the right layer

Resolve `databaseManagerToken` from the container in a server route or business service, then request a Repository by its logical Collection name:

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

Inside a transaction callback, always obtain instances from the callback parameter `tx.repository(...)` rather than the outer `db.repository(...)` (see [Transactions](transactions.md)).

| Use case | Recommended entry point |
| --- | --- |
| Business record CRUD, relation reads, nested relation writes | **Repository** |
| Row/field-level authorization policies (`withPolicy`), optimistic locking, change events | **Repository** |
| Complex reporting joins without declared relations, subqueries, or bulk migration backfills | [Low-level queries with Query](query.md) |
| Creating or altering tables, adding indexes and foreign keys | [CollectionBuilder](collections.md) in migrations |

## Querying records

### Common query methods

| Method | Description and notes |
| --- | --- |
| `findOne(options)` | Returns the first matching record or `null`; requires `filter` or a non-empty `sort` |
| `findMany(options)` | Returns a `RepositoryQuery<T>` that can be awaited directly for an array or streamed with `for await` |
| `count(options?)` | Counts matching records; list queries and total counts should share the exact same `withPolicy` and `filter` |
| `exists(options?)` | Returns a `boolean` indicating whether any matching record exists |

### Filtering, field selection, and relation reads

For simple equality predicates, pass a plain object directly (such as `orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`). For complex conditions, field projection, and relation reads, use the type-safe callback form:

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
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

- `select` explicitly lists the fields to return; relation `include()` clauses are equally governed by authorization policies and never expose unauthorized fields on target Collections.
- When you need a representative row deduplicated by specific fields, pass `distinct` and combine it with pagination.

### Sorting, pagination, and streaming iteration

- **Offset pagination (`limit` + `offset`)**: suited for standard page-number navigation in admin views; always place the primary key last in `sort` to guarantee stable page ordering.
- **Cursor pagination (`cursor` + `direction`)**: suited for deep pagination and concurrent inserts or deletes, resuming from an exclusive boundary on the sort values (mutually exclusive with `offset`):

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // Pass 'backward' to page backwards while preserving the original sort order
  limit: 20,
});
```

Cursor pagination requires an explicit non-empty `sort` consisting only of non-nullable scalar fields on the current table and including a complete primary key or unique key. The keys in `cursor` must match the sort fields exactly.

- **Streaming iteration**: `findMany()` has no separate `stream()` method; iterate directly with `for await (const row of orders.findMany(...))` to consume records on demand without loading large result sets into memory at once. Note that a `RepositoryQuery` instance can only be consumed once (reusing it throws `QUERY_ALREADY_CONSUMED`), and queries created inside a transaction must be fully consumed before the transaction ends.

### Aggregation and grouping

For routine analytics, use `aggregate()` and `groupBy()` directly without dropping down to raw SQL:

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` returns a safe integer `number`; `sum()` and `avg()` return strings for integer and `decimal` columns to preserve precision, and return `number` for `float` and `double` columns. On an empty range, `count` is `0` and all other aggregates are `null`.
- In `groupBy()`, `having` and `sort` apply only to `by` fields and aggregate aliases, and `limit`, `offset`, and `cursor` are not supported (use [Low-level queries with Query](query.md) when you need to paginate grouped results).

## Writing records and nested relations

### Common write methods

| Method | Core options | Return value and guardrails |
| --- | --- | --- |
| `createOne` | `values`, `select?`, `meta?` | Returns `{ record, createdTargets, version? }` |
| `createMany` | `values: [...]`, `select?`, `meta?` | Returns `{ createdCount, records? }`; does not support nested relation writes |
| `updateOne` | `filter`, `values`, `ifVersion?`, `select?`, `meta?` | Must match exactly 1 row in scope; returns `{ record, createdTargets, version? }` |
| `updateMany` | `filter`, `values`, `all?`, `select?`, `meta?` | Returns `{ updatedCount, records? }`; rejects unfiltered full-table updates by default unless `all: true` is passed explicitly |
| `upsertOne` | `filter`, `create`, `update`, `ifVersion?` | `filter` must be an equality predicate on a complete primary or unique key, `create` must include those key values, and `ifVersion` constrains only the update branch; there is no `upsertMany` |
| `deleteOne` | `filter`, `select?`, `meta?` | Must match exactly 1 row; returns `{ deleted: true, record? }` |
| `deleteMany` | `filter`, `all?`, `select?`, `meta?` | Returns `{ deletedCount, records? }`; rejects unfiltered full-table deletes by default |

Common single-record creation, optimistic-lock update, and deletion examples:

```ts
// 1. Create a record and return only the required fields
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. Update with an optimistic-lock version (throws VERSION_CONFLICT / HTTP 409 on concurrent edits)
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. Delete a single record
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### Nested relation writes

Within `values` on `createOne`, `updateOne`, and `upsertOne`, you can mutate declared relations directly; the entire call completes atomically inside a transaction:

```ts
await orders.updateOne({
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

Supported relation actions include `connect`, `disconnect`, `create`, `update`, `upsert`, `delete`, and `set` (replaces the entire target set). When handling external requests, always restrict allowed actions and nested fields tightly through the `relations` allowlist in your authorization policy.

### Optimistic locking, event metadata, and pre-validation

- **Optimistic locking (`ifVersion`)**: on Collections that declare `optimisticLock('version')`, pass the current version as `ifVersion` when updating; if another write modified the record concurrently, Repository throws `VERSION_CONFLICT` (HTTP `409`).
- **Event metadata (`meta`)**: all write methods accept `meta`, which works with `defineRepositoryEventMeta()` to pass actor or request provenance to [Data change events](events.md) listeners.
- **Advanced capabilities (generic API wrappers)**: when building generic form or endpoint layers, use `describeMutation()` to inspect relation cardinalities and allowed actions, and `validateMutation()` to validate input shape before writing to the database (it does not replace database constraints or authorization checks).

## Binding policies and write allowlists

By default, Repository **does not infer the current user or permissions automatically**. When handling external requests, obtain a `RepositoryPolicy` first and bind row scopes and field allowlists with `withPolicy()`.

### Working with the authorization layer (recommended)

In server routes, pass the policy produced by the authorization guard directly to `withPolicy()` instead of assembling rule objects by hand (see [Authorization](../server/authorization.md)):

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### Manual construction and connection-level policies

In standalone jobs, tests, or scenarios that narrow access further by business conditions, you can also pass a policy object manually:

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

Follow four core security rules when binding policies:

- **Declare all four operations explicitly**: `read`, `create`, `update`, and `delete` must each be declared (`true`, `false`, or an object with `scope`); `fields` and `relations` are allowlists, so omitting them denies access.
- **No existence leakage**: rows outside `scope` behave identically to missing rows (`findOne` returns `null`, and `updateOne` / `deleteOne` throw `RECORD_NOT_FOUND`, HTTP `404`).
- **Post-write scope verification and field enforcement**: created or updated records must still satisfy `scope`, otherwise the write rolls back and throws `SCOPE_VIOLATION`; accessing disallowed fields or relations immediately throws a `403` forbidden error.
- **Narrow-only derivation**: once bound, a `ScopedRepository` no longer exposes `withPolicy()` and only allows further restriction via `narrow(patch)`; for one-off internal writes that need extra restrictions on fields or relation actions, pass `writePolicy` in the write method options.

When a single request touches multiple tables and operates on several Repositories within a transaction, bind a policy map directly at the connection level:

- **`connection.withPolicies(policies, principal)`**: propagates the bound per-table policies into transactions automatically while retaining low-level connection capabilities.
- **`connection.restrict(policies, principal)`**: returns a restricted database handle that permits access only to Collections listed in the policy map, suitable for isolated or untrusted modules.

## Related documentation

- Define logical collections, field types, and associations: [Collections and fields](collections.md)
- Write custom joins, CTEs, and reporting aggregations: [Low-level queries with Query](query.md)
- Atomic transactions, optimistic locking, and data change events: [Transactions](transactions.md), [Data change events](events.md)
- Derive row-scope and field-allowlist policies from route guards: [Authorization](../server/authorization.md)
