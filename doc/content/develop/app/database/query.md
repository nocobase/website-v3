---
title: Low-level queries with Query
metaDescription: "Write portable cross-database SQL queries and writes with @nocobase/db QueryAdapter: selectFrom, where expressions, joins, aggregates and grouping, full-table write guardrails, immutable reuse and compile inspection, and BIGINT/DECIMAL precision rules."
---

**Query** (`QueryAdapter`) is the database-layer query builder in `@nocobase/db`, featuring a Kysely-inspired API for writing SQL queries and mutations that stay portable across multiple databases. Prefer [Repository](repositories.md) for regular Collection records and relations; turn to Query when you need complex multi-table reports without declared relations, paginated grouped results, subqueries, or bulk data backfills in migrations.

## Entry points and layer boundaries

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // Default connection; use db.query('analytics') for a named connection

await db.transaction(async (tx) => {
  // Note: db.query() is a method outside transactions, whereas tx.query is a property inside transactions
  await tx.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Before using Query, keep its boundaries with Repository clearly in mind:

- **Does not read Collection metadata**: ignores declared relations, Collection-level naming overrides (`collection.naming(...)`), and optimistic-lock fields.
- **Does not apply authorization policies automatically**: has no `withPolicy()`; the caller must explicitly write all tenant isolation, visibility filters, and field projections in `where` and `select`.
- **Does not emit data change events**: writes through `query` do not trigger [Data change events](events.md).
- **No raw SQL entry point**: only when dialect-specific syntax is unavoidable (such as PostgreSQL concurrent index creation) should you retrieve the underlying driver client via `await connection.client()`, with no guarantee of cross-database portability.

## Querying data

### Field selection and terminal methods

`selectFrom(table)` supports column name arrays, expression callbacks, and `selectAll()`, with `distinct()` for deduplication:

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

Common terminal methods:

| Terminal method | Return value |
| --- | --- |
| `execute()` | Array of all matching rows |
| `executeTakeFirst()` | First matching row or `undefined` |
| `executeTakeFirstOrThrow()` | First matching row; throws when nothing matches |
| `value(column)` | Single value of the specified column from the first row |
| `pluck(column)` | Array of values for the specified column across all matching rows |
| `exists()` | `boolean` |

### Conditions and expression building

Simple conditions use **three-argument** `where(lhs, op, rhs)` with the portable operators `=`, `!=`, `<>`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not`, `like`, and `not like`. Query is not Knex; do **not** use two-argument `where(col, val)` or helpers such as `orWhere`, `whereIn`, or `whereNull`.

Build complex boolean logic, escaped `LIKE` patterns, and subqueries with the callback form `where((eb) => ...)`:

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
        // escapedLike uses ! as the escape character, matching a literal vip_ prefix instead of a single-character wildcard
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip!_%')),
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

`eb.between(col, start, end)`, `eb.not(...)`, `eb.parens(...)`, and `whereRef(lhs, op, rhs)` are also portable across databases.

### Multi-table joins

Query supports `innerJoin`, `leftJoin`, `rightJoin`, and `crossJoin`, accepting either a pair of join columns or a callback for compound join conditions:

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

### Aggregation, grouping, sorting, and pagination

Combine `select((eb) => [...])` and `eb.fn` (`count`, `countAll`, `sum`, `avg`, `min`, `max`, each supporting `.as(alias)` and `.distinct()`) with `groupBy`, `having`, `orderBy`, `limit`, and `offset` for complex analytical reports:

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

```ts
// insertInto().values() accepts either a single object or an array of objects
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

- **Return values and upsert**: `insertInto`, `updateTable`, and `deleteFrom` return result objects containing the affected row count (`insertedCount`, `updatedCount`, `deletedCount`). Query does not provide a cross-database upsert; use `upsertOne()` on [Repository](repositories.md) when you need upsert behavior.
- **Full-table write guardrail**: `updateTable()` and `deleteFrom()` reject execution when called with no `where` clause to prevent accidental full-table updates or deletes; chain `.allowAllRows()` explicitly only when you intentionally mean to affect every row.
- **Bulk backfills in migrations**: when writing [Database migrations](migrations.md), run set-based historical backfills directly through `up({ query })` to avoid coupling migrations to Collection definitions that may evolve later; unfiltered full-table updates still require `.allowAllRows()`.

## Query reuse, compile debugging, and numeric precision

### Immutable reuse and compile inspection

Query builders are immutable, so you can safely derive detail and count queries from a shared base (supporting `clearSelect()`, `clearWhere()`, `clearJoins()`, `clearOrderBy()`, `clearLimit()`, and `clearOffset()`). Call `.compile()` to inspect the generated `{ sql, parameters }` for debugging or test assertions:

```ts
const base = db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc');

const rows = await base.limit(20).offset(0).execute();

const countQuery = base
  .clearSelect()
  .clearOrderBy()
  .select((eb) => [eb.fn.countAll().as('total')]);

const { sql, parameters } = countQuery.compile();
const totalRow = await countQuery.executeTakeFirst();
```

### Naming normalization and BIGINT / DECIMAL precision

- **Connection-level naming normalization**: Query accepts logical identifiers relative to the connection (such as `orders` and `orderNo`) and automatically applies the connection's `underscored` and `tablePrefix` settings. Do not prepend the connection prefix manually, and note that Query does not read Collection-level local `tablePrefix` overrides.
- **`BIGINT` returns strings**: under the default drivers, physical `BIGINT` columns (including aliases and joined columns) are consistently returned as exact strings so values beyond `Number.MAX_SAFE_INTEGER` never lose precision. On SQLite, auto-increment `INTEGER` columns cannot be distinguished as logical `bigInt` at the Query layer; use Repository when decoding by logical Collection types is required.
- **`DECIMAL` returns strings**: `DECIMAL` columns and aggregate results are consistently returned as strings or `null` (without forcing uniform trailing-zero formatting, so `'42.00'` and `'42'` are numerically equal). Avoid blindly coercing monetary values with `Number()`.

## Related documentation

- Standard business CRUD with relation loading and policy enforcement: [Reading and writing with Repository](repositories.md)
- Run multi-statement queries inside database transactions: [Transactions](transactions.md)
- Dialect differences, connection drivers, and external database queries: [Database connections and dialects](connections-and-dialects.md), [Connecting external databases](external-databases.md)
