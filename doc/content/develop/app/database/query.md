---
title: Low-level queries with Query
metaDescription: "Build portable cross-dialect SQL queries and mutations with @nocobase/db QueryAdapter: selectFrom, ExpressionBuilder, joins, aggregates, unfiltered-write guardrails, upsertPhysicalRow, compile debugging, and BIGINT/DECIMAL precision."
---

**Query** (`QueryAdapter`) is `@nocobase/db`'s database-layer query builder with a Kysely-inspired API for portable SQL across all 8 supported dialects. Prefer [Repository](repositories.md) for Collection-aware CRUD and relations; reach for Query when building ad-hoc multi-table reports, paginated grouped summaries, subqueries, or set-based migration backfills.

## Entry points and layer boundaries

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // default connection; pass name for db.query('analytics')

await db.transaction(async (connection) => {
  // Inside transactions, use the connection.query property
  await connection.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Keep these boundaries in mind before reaching for Query:

- **Not metadata-aware**: ignores Collection relations, Collection-level naming overrides (`collection.naming(...)`), and optimistic locks.
- **No automatic authorization**: has no `withPolicy()`; callers must enforce tenant isolation, row visibility, and column allowlists explicitly in `where` and `select`.
- **No change events**: writes through `query` or `upsertPhysicalRow()` do not trigger `onRepositoryMutation`.
- **No raw SQL API**: when dialect-specific syntax is unavoidable, obtain the native driver client via `await connection.client()` (not portable across dialects).

## Querying data

### Field selection and terminal methods

`selectFrom(table)` accepts column arrays, aliased expressions, `selectAll()`, and `distinct()`:

```ts
const rows = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount', 'createdAt'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .execute();
```

Terminal execution methods:

| Method | Return value |
| --- | --- |
| `execute()` | All matching rows as an array |
| `executeTakeFirst()` | First matching row or `undefined` |
| `executeTakeFirstOrThrow()` | First matching row; throws when no row matches |
| `value(column)` | Single column value from the first row |
| `pluck(column)` | Array of values for one column across matching rows |
| `exists()` | `boolean` |

### Conditions and ExpressionBuilder

Simple predicates use three-argument `where(lhs, op, rhs)` with portable operators `=`, `!=`, `<>`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not`, `like`, `not like`. Query is **not** Knex—do not write two-argument `where(col, val)` or helpers like `orWhere`, `whereIn`, or `whereNull`.

Compose complex boolean logic, escaped `LIKE` patterns, and subqueries via `where((eb) => ...)`:

```ts
const matched = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where((eb) =>
    eb.and([
      eb('status', 'in', ['paid', 'shipped']),
      eb.or([
        eb('amount', '>=', '500.00'),
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip-%')),
      ]),
      eb.exists(
        eb
          .selectFrom('orderItems')
          .select('id')
          .whereRef('orderItems.orderId', '=', 'orders.id'),
      ),
    ]),
  )
  .execute();
```

`eb.between(col, start, end)`, `eb.not(...)`, `eb.parens(...)`, and `whereRef(lhs, op, rhs)` are equally portable.

### Joins

Use `innerJoin`, `leftJoin`, `rightJoin`, and `crossJoin` with column pairs or a join callback for compound conditions:

```ts
const report = await db
  .query()
  .selectFrom('orders')
  .innerJoin('customers', 'customers.id', 'orders.customerId')
  .select([
    'orders.id',
    'orders.orderNo',
    'orders.amount',
    'customers.name',
  ])
  .where('orders.paid', '=', true)
  .execute();
```

### Aggregates, grouping, and pagination

Combine `select((eb) => [...])` and `eb.fn` (`count`, `countAll`, `sum`, `avg`, `min`, `max`, each supporting `.as(alias)` and `.distinct()`) with `groupBy`, `having`, `orderBy`, `limit`, and `offset`:

```ts
const stats = await db
  .query()
  .selectFrom('orders')
  .select((eb) => [
    'status',
    eb.fn.countAll().as('orderCount'),
    eb.fn.sum('amount').as('totalAmount'),
  ])
  .groupBy('status')
  .having((eb) => eb(eb.fn.countAll(), '>=', 5))
  .orderBy('orderCount', 'desc')
  .limit(10)
  .offset(0)
  .execute();
```

## Writing data and safety guardrails

### Insert, update, and delete

```ts
await db
  .query()
  .insertInto('orders')
  .values({ orderNo: 'SO-1001', amount: '99.50', status: 'draft', paid: false })
  .execute();

await db
  .query()
  .updateTable('orders')
  .set({ status: 'paid', paid: true })
  .where('orderNo', '=', 'SO-1001')
  .execute();

await db
  .query()
  .deleteFrom('orders')
  .where('status', '=', 'cancelled')
  .execute();
```

**Unfiltered write protection**: `updateTable()` and `deleteFrom()` fail closed when called without a `where` clause. Only call `.allowAllRows()` explicitly when an operation intentionally targets every row in the table.

### Portable physical upsert

For internal physical tables that are not registered as Collections (such as heartbeats or sync cursors), use `upsertPhysicalRow(connection, options)` from `@nocobase/db` for concurrency-safe cross-dialect upserts:

```ts
import { upsertPhysicalRow } from '@nocobase/db';

await upsertPhysicalRow(connection, {
  table: 'sync_cursors',
  key: { source: 'erp' },
  create: { cursor: '0', updated_at: new Date() },
  update: { cursor: nextCursor, updated_at: new Date() },
});
```

`table`, `key`, `create`, and `update` take **exact physical names and pre-encoded raw values** without connection naming or Collection metadata. `key` must be non-null columns backed by a primary or unique key and must not appear in `create` or `update`.

## Reuse, compile inspection, and numeric precision

### Immutable builders and compile()

Query builders are immutable. Derive count and page queries from a shared base using `clearSelect()`, `clearWhere()`, `clearOrderBy()`, `clearLimit()`, and `clearOffset()`. Call `.compile()` to inspect `{ sql, parameters }` for debugging or tests.

### Naming normalization and BIGINT / DECIMAL precision

- **Connection-level naming**: pass connection-relative identifiers (`orders`, `orderNo`) without prepending connection `tablePrefix`. Query applies connection `underscored` and `tablePrefix`, but does not read Collection-level prefix overrides.
- **Exact `BIGINT` strings**: default drivers return physical `BIGINT` columns (including aliases and joined columns) as exact strings so large 64-bit integers never lose precision. On SQLite, auto-increment `INTEGER` columns cannot be distinguished as logical `bigInt` by Query—use Repository when logical type decoding matters.
- **Exact `DECIMAL` strings**: `DECIMAL` columns and aggregates return strings or `null` preserving database formatting (e.g. `'42.00'` vs `'42'`); avoid blindly converting currency with `Number()`.

## Bulk data backfills in migrations

Inside [Migrations](migrations.md), prefer `MigrationContext.query` for self-contained set-based data backfills so historical migrations stay independent of future Collection changes:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612080001_backfill_order_currency',
  async up({ query }) {
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();
  },
  irreversible: true,
});
```
