---
title: Database engine and query syntax
metaDescription: Reference for @nocobase/db and @nocobase/repository-input covering connections, dialects, CollectionBuilder, relations, Repositories, filtering, pagination, aggregation, transactions, migrations, and seeds.
---

`@nocobase/db` provides logical data models, data access, schema evolution, and transactions. Dialect packages connect specific databases; the application runtime owns configuration, resource discovery, and lifecycle. `@nocobase/repository-input` provides portable query input builders shared by clients and servers.

## Architecture and entry points

### Choosing an entry

| Entry | Responsibility |
| --- | --- |
| DatabaseManager / Connection | Named and default connections, disposal, and transactions |
| CollectionBuilder | Tables, fields, relationship metadata, indexes, and schema changes |
| Repository | Logical-model access, relations, codecs, and policies |
| Query | Table-oriented queries, set-based backfills, and specialized reports |
| Collections / SchemaInspector | Logical resolution and physical inspection |
| Migrator / Seeder | Tracked schema history and initial data |

Business code normally begins with `Repository`. Migrations use `CollectionBuilder` for schema and `Query` for set-based backfills. Driver-specific capabilities are not automatically portable public APIs.

### Using the application database

```ts
import { databaseManagerToken } from '@nocobase/db';

// Inside a server route factory or ServiceProvider:
const database = app.container.resolve(databaseManagerToken);
const orders = database.repository('orders');
```

Reuse the configured host service. Independent scripts and tests may create managers that they must destroy afterwards.

### Application and plugin integration boundaries

The application configures connections and keeps its resources in `database/<connection>/migrations/` and `seeds/`. Plugins typically provide `database/migrations/` and `seeds/`, declaring resource paths through `server/plugin.ts` for the host to discover and execute. Both use `defineMigration()`, `defineSeed()`, and their contexts; the resource location does not change database semantics.

Business services reuse the host `DatabaseManager` and select named connections explicitly when needed. Plugins must not create connections per request or destroy the shared manager during their own shutdown. Design queries and transaction boundaries across connections explicitly; a transaction does not automatically span all databases. Database operations run on the server; clients use APIs.

For implementation steps, see [Migrations and seeds](../app/database/migrations-and-seeds.md), [Multiple and existing databases](../app/database/multiple-and-existing-databases.md), and [Plugin database resources and migrations](../plugins/server/database-and-migrations.md).

### Logical models, permissions, and conventions

Collections combine physical schema with supplemental metadata. Logical names may differ from physical names. `Repository` understands logical mappings. `Query` works with physical table and column names without reading Collection field mappings or table prefixes, so backfills must name their targets explicitly. Relationship metadata and titles do not replace physical constraints. Generated `database/<connection>/collections/` files are snapshots; schema changes remain migrations.

Database services do not infer HTTP identity. Bind authorization-derived policies to Repositories; user filters cannot replace access control.

Examples on this page use an `orders` Collection with `id`, `orderNo`, `title`, `status`, `amount`, and `customerId`, along with `customers`, `customerProfiles`, `tags`, `orderTags`, and `orderStatuses`. Query examples assume existing models and server-side code whose caller has completed authorization. See [API and HTTP conventions](../reference/api-and-http-conventions.md) for signatures and [Database configuration and compatibility](../app/database/database-configuration-and-compatibility.md) for dialect conditions.

## Connections and dialects

Connections bind logical database capabilities to a database and namespace. A manager can own multiple connections with independent dialects, transactions, and model resolution.

### Independent connection

```ts
import { createDatabaseManager } from '@nocobase/db';
import sqlite from '@nocobase/db-sqlite';

const db = createDatabaseManager({
  default: 'main',
  connections: { main: sqlite({ filename: ':memory:' }) },
});
try {
  await db.connect();
  const connection = db.connection('main');
  console.log(connection.dialect);
} finally {
  await db.destroy();
}
```

In-memory SQLite suits isolated tests and disappears on close. Production applications resolve their existing manager instead of creating pools per request.

The core manager does not scan dialect packages. Independent consumers supply factories or a `drivers` registry. The application runtime asynchronously loads configured installed official dialects before creating its manager.

### App configuration and multiple connections

Use `database.default` and `database.connections.<name>`, with resources under `database/<name>/`. `db.connection('analytics')` and `db.repository('events', 'analytics')` select named connections; omission uses the default.

A connection is not a distributed transaction coordinator. Its transaction does not atomically commit work on another connection.

### Managed and external databases

`schemaManagement: managed` permits framework schema management. `external` restricts framework DDL and migrations and requires supplemental metadata; applications can maintain `database/<connection>/metadata/`. It does not make data operations read-only: database credentials and business policies still govern access.

### Dialect differences and diagnosis

Configure SQLite filenames, network addresses, Oracle `serviceName`, TLS, and native dependencies for the chosen dialect. Check installed drivers, fields, and environment precedence before connectivity. Changing dialects does not repair or migrate existing data.

`config check --no-connect` checks configuration only; connection checks do not run migrations. See [Configuration reference](../reference/configuration.md), [Database configuration and compatibility](../app/database/database-configuration-and-compatibility.md), and [Multiple and existing databases](../app/database/multiple-and-existing-databases.md).

## Tables, fields, indexes, and constraints

`CollectionBuilder` translates logical Collection definitions into database schema and synchronizes the metadata the model needs. Applications and plugins use it inside Migration callbacks, `up({ builder })` and `down({ builder })`. Place the following snippets inside those callbacks.

### Creating a Collection

Declare an order table with a callback:

```ts
await builder.createCollection('orders', (c) => {
  c.increments('id');
  c.string('orderNo', { length: 64 }).notNull().unique();
  c.string('status', { length: 32 }).notNull().defaultTo('draft');
  c.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  c.integer('customerId').unsigned().nullable();
  c.datetimeTz('createdAt').notNull();
  c.index(['status', 'id']);
});
```

After applying the migration, `orders` has the six declared fields, a unique order number, and a status index. The framework adds no implicit `id`, `createdAt`, or `updatedAt` fields. `increments()` explicitly creates an auto-incrementing primary key; naming an ordinary field `id` does not make it a primary key. This example has no default for `createdAt`, so supply it when creating an order.

`createCollection()` also accepts a definition object. This creates a separate status dictionary rather than adding fields to the order table:

```ts
await builder.createCollection('orderStatuses', {
  fields: [
    { name: 'code', type: 'string', length: 32, primaryKey: true, nullable: false },
    { name: 'title', type: 'string', length: 100, nullable: false },
  ],
});
```

The object contains properties such as `fields`, `indexes`, and `constraints`; a bare field array is not a valid second argument. Write fixed definitions inside the migration in either form instead of importing evolving business models. To create several Collections together, `createCollections([{ name, definition }])` accepts the same definition forms.

### Declaring fields and defaults

Options and chained methods can express the same rule: `c.string('title', { nullable: false })` and `c.string('title').notNull()` are equivalent. Keep one main style within a file.

| Data | Declaration | Boundary |
| --- | --- | --- |
| Short text | `c.string('title', { length: 120 })` | Endpoints still validate blank content and length |
| Long text | `c.text('note')` | Do not use a short-string length to represent long-text limits |
| Boolean | `c.boolean('active').notNull().defaultTo(true)` | Decide whether null is allowed |
| Integer | `c.integer('quantity').notNull().defaultTo(1)` | Non-null does not mean positive |
| Exact amount | `c.decimal('amount', { precision: 12, scale: 2 })` | Preserve decimal precision when reading and writing |
| Large integer | `c.bigInt('externalId')` | Use decimal strings beyond JavaScript's safe integer range |
| Calendar values | `c.date('dueDate')`, `c.time('opensAt')`, `c.datetime('scheduledAt')` | Distinguish these from absolute instants |
| Instant | `c.datetimeTz('paidAt')` | Use UTC semantics |
| Structured data | `c.json('settings')` | Let Repository handle dialect encoding |
| Fixed enum | `c.enum('state', { values: ['draft', 'paid'] })` | Changing members requires a migration; constraint support depends on the dialect |

Other types include `char`, `float`, `double`, `blob`, `uuid`, and `native`. `char` requires a length; `native` requires a native type name and limits portability.

A default supplies an omitted field on insert. Changing it does not mean existing records are automatically updated. Define backfills explicitly in a migration. Database constraints such as non-null and uniqueness do not replace endpoint validation or access checks.

### Defining keys, indexes, and constraints

`primary()`, `unique()`, and `index()` accept one field name or an array. For example, `c.unique(['customerId', 'orderNo'])` makes the combination unique rather than making each field unique. A join table can use `c.primary(['orderId', 'tagId'])` for a composite primary key.

Use `addIndex()` and `addConstraint()` on existing Collections. This example requires an existing `customers.id` compatible with `orders.customerId`, and valid references for all existing non-null customer IDs:

```ts
await builder.addIndex('orders', {
  name: 'idx_orders_customer',
  fields: ['customerId'],
});
await builder.addConstraint('orders', {
  type: 'foreignKey',
  name: 'fk_orders_customer',
  fields: ['customerId'],
  references: { collection: 'customers', fields: ['id'] },
  onDelete: 'restrict',
});
```

The index supports queries; the foreign key enforces valid references. `onDelete: 'restrict'` rejects deletion of a customer that orders still reference. Reverse these operations with the same names: `dropConstraint('orders', 'fk_orders_customer')` and `dropIndex('orders', 'idx_orders_customer')`. Explicit index and constraint names are used as written, without case conversion. Avoid creating duplicate indexes or constraints for the same foreign key.

### Changing existing schema

Keep merged or released migrations unchanged. Add a later migration with explicit structural operations:

```ts
await builder.alterCollection('orders', (c) => {
  c.text('note').nullable();
});
```

Backfill `note` using an explicit business rule and verify that no nulls remain before tightening the constraint:

```ts
await builder.alterField('orders', 'note', { type: 'text', nullable: false });
```

When altering a field, explicitly preserve its type, length, or precision as applicable, and verify the result on the target database.

For one field, you can also use `addField(collection, field)`. Remove a field with `dropField()` or a Collection with `dropCollection()`. These operations lose the affected data. `renameCollection(oldName, newName)` supports table Collections but can reject relations, foreign keys, or view dependencies that must be handled first. Do not simulate a rename by dropping and recreating a table.

### Logical naming, metadata, and previews

Builder arguments are logical names such as `orderItems` and `customerId`. Naming configuration, including `underscored` and `tablePrefix`, determines physical names. Do not assemble prefixes yourself or pass `tableName` or `columnName` mappings to Builder.

Physical schema and supplemental metadata together resolve the model. Builder synchronizes them; disabling metadata synchronization or editing generated files under `database/<connection>/collections/` cannot replace a schema change. See [Migrations and seeds](../app/database/migrations-and-seeds.md) for cache checks. Schemas owned by another system use [external connections](../app/database/multiple-and-existing-databases.md), which reject Builder DDL.

A Builder preview reports individual operations and dialect warnings:

```ts
const result = await builder.addField(
  'orders',
  { name: 'note', type: 'text', nullable: true },
  { dryRun: true, previewSql: true },
);
console.log(result.sql, result.warnings, result.impact);
```

`dryRun: true` executes neither schema changes nor metadata synchronization. `previewSql: true` returns SQL when the adapter supports it, but does not itself prevent execution. `warnings` describes capability limits and `impact` describes potential data effects. A preview does not guarantee successful execution. This operation preview differs from `db apply --dry-run`, which only lists pending task files.

During execution, `strict: true` turns capability warnings into errors; it is not a deletion confirmation option. `ifNotExists` and `ifExists` skip supported create or drop operations without correcting an existing object's shape. Builder's `transaction` option does not yet manage transactions, and `builder.transaction()` does not open one. The migration runner manages task transactions.

## Relationships and associations

Relations let Repository read and write related records through a logical model. Run these examples in a migration's `up({ builder })` callback, using `orders` with its auto-incrementing `id` and nullable integer `customerId`.

### Relation fields and database constraints

An order's `customerId` is the physical field storing its customer ID. `customer` is a relation field telling Repository how to read that customer. A database foreign key ensures that a non-null ID references a real customer. These have different responsibilities, and declaring a relation grants no access to customers.

Every relation requires explicit keys; they are not inferred from `id` or the relation's name:

| Relation | Required options |
| --- | --- |
| `belongsTo` | `foreignKey`, `targetKey` |
| `hasOne`, `hasMany` | `sourceKey`, `foreignKey` |
| `belongsToMany` | `sourceKey`, `targetKey`, `through`, `foreignKey`, `otherKey` |

Use logical field names and compatible key types, including dialect-specific unsigned attributes. Check whether existing records satisfy the constraints before creating a relation.

### Many-to-one, one-to-one, and one-to-many relations

Create customers, then add the order relation. Existing orders should have null `customerId` values at this point. If they carry historical IDs, first import the matching customers and validate the references:

```ts
await builder.createCollection('customers', (c) => {
  c.increments('id');
  c.string('name', { length: 120 }).notNull();
});
await builder.alterCollection('orders', (c) => {
  c.belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

`foreignKey('customerId')` reuses the order field; `targetKey('id')` points to the customer primary key. Repository can then read customers through `include('customer', ...)`.

A `belongsTo` can also create a local foreign-key column, but requires an explicit `foreignKeyType`. For example, use `c.belongsTo('customer', 'customers', { foreignKeyType: 'integer', unsigned: true })` and specify both keys. An existing scalar field needs no such option. Prefer declaring the scalar field separately to make its nullability, default, and type explicit.

A customer's order list is an inverse relation; the foreign key stays on orders:

```ts
await builder.alterCollection('customers', (c) => {
  c.hasMany('orders', 'orders')
    .sourceKey('id')
    .foreignKey('customerId');
});
```

`hasMany` adds relation metadata without creating another foreign-key field. For at most one profile per customer, use `hasOne` and make the profile's customer ID unique:

```ts
await builder.createCollection('customerProfiles', (c) => {
  c.increments('id');
  c.integer('customerId').unsigned().notNull().unique();
  c.text('notes');
  c.belongsTo('customer', 'customers', { index: false })
    .foreignKey('customerId').targetKey('id')
    .constraints(true).onDelete('cascade');
});
await builder.alterCollection('customers', (c) => {
  c.hasOne('profile', 'customerProfiles')
    .sourceKey('id').foreignKey('customerId');
});
```

`hasOne` alone does not enforce one profile in the database; `unique()` rejects duplicate customer IDs. It already provides an index, so the relation sets `index: false` to avoid creating another default index. Deleting a customer also deletes its profile here, an explicit business choice for this example.

### Many-to-many relations and join tables

An order can have several tags, and each tag can appear on several orders. Create the tags and join table before declaring the relation:

```ts
await builder.createCollection('tags', (c) => {
  c.increments('id');
  c.string('name', { length: 64 }).notNull().unique();
});
await builder.createCollection('orderTags', (c) => {
  c.integer('orderId').unsigned().notNull();
  c.integer('tagId').unsigned().notNull();
  c.primary(['orderId', 'tagId']);
  c.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    onDelete: 'cascade',
  });
  c.foreignKey('tagId', {
    references: { collection: 'tags', fields: ['id'] },
    onDelete: 'cascade',
  });
});
await builder.alterCollection('orders', (c) => {
  c.belongsToMany('tags', 'tags')
    .sourceKey('id').targetKey('id')
    .through('orderTags').foreignKey('orderId').otherKey('tagId');
});
```

`foreignKey` is the join table field pointing to the order; `otherKey` points to the tag. The composite primary key prevents duplicate order and tag pairs. The relation does not create `orderTags` automatically. Declare any additional join-table fields, such as ordering, explicitly. Deleting an order or tag cascades to its join rows in this example, not to the business records on the other side.

### Indexes, deletion, and update rules

`belongsTo` adds a foreign-key index by default; `index: false` disables this. When a named index already exists, especially when adding a relation separately through `addField()`, set `index: false` to avoid a duplicate index.

Only `constraints: true` or `.constraints(true)` creates an automatic foreign key. If `foreignKey()` or `addConstraint()` already created it, use `constraints: false` on the relation. This does not remove an existing database constraint. `hasOne`, `hasMany`, and `belongsToMany` do not supply constraints on the other table for you.

`onDelete` and `onUpdate` accept `restrict`, `cascade`, `set null`, `set default`, and `no action`, subject to database capabilities. `set null` requires a nullable field; `set default` also needs a default satisfying the reference. Do not rely on different databases having the same deletion default.

For rollback, remove relations, constraints, indexes, and added fields in dependency order before dropping referenced Collections. Dropping a relation that reuses a scalar field does not remove that field or all explicitly created indexes and constraints. Tests should inspect real schema, invalid references, duplicate associations, and records after deletion, beyond checking that Repository can read a relation.

## Repositories and data operations

Repository reads and writes logical Collection fields and relations, applying codecs, query contracts, and bound policies. Obtaining one neither creates tables nor authenticates callers.

This section covers direct server-side database access. To call it from a client, declare Repository data APIs with `defineRepositoryApiRoutes()` and use `api.repository(name)`; see [HTTP routes, middleware, repository routes, and API Client](http-and-repository-routes.md). Database operations do not automatically become HTTP endpoints.

### Single-record writes

This requires `SO-001` to be absent. User-facing callers must first bind authorization-derived policies:

```ts
import type { DatabaseManager } from '@nocobase/db';

export async function createOrder(database: DatabaseManager) {
  const orders = database.repository('orders');
  const result = await orders.createOne({
    values: { orderNo: 'SO-001', title: 'First order', amount: '19.90' },
  });
  return result.record;
}
```

`createOne()`, `updateOne()`, and `upsertOne()` return mutation results; read `.record` rather than treating the result as a row. Exact decimal strings avoid floating-point money errors.

### Read and write contracts

| Method | Behavior |
| --- | --- |
| `findMany()` | Lazy query; await an array or iterate asynchronously |
| `findOne()` | A record or `undefined`, without asserting uniqueness |
| `count()` / `exists()` | Count or existence |
| `updateOne()` / `deleteOne()` | Require exactly one target |
| `upsertOne()` | Unique selector with separate create and update inputs |
| Bulk create, update, and delete | Counts and optionally selected records |

Do not mix awaiting and iteration, or repeatedly iterate one query. Bulk update and delete require a filter or explicit `all: true`. Bulk values do not support all single-record nested relation operations.

### Selection, authorization, and Query

Select only required fields. Omitting selection normally reads all scalars and must not expose sensitive fields. Apply server-derived row, field, and relation policies with `withPolicy()`; mutation return reads are also governed by policy. Caller-provided filters do not grant access. Validate fields, limits, and complexity for external query input.

Use `Query` for set-based backfills or table queries Repository cannot express. It does not carry every Repository mapping or policy semantic, so handle naming and authorization explicitly.

## Filtering, sorting, and pagination

Repository filters records, sorts them, and then paginates. Lists, counts, and exports should share authorization scope to avoid leaking totals or producing invalid pages.

### Bounded list queries

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function searchOrders(db: DatabaseManager, policy: RepositoryPolicy,
  input: { q: string; page: number; pageSize: number }) {
  const { q, page, pageSize } = input;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize)
    || pageSize < 1 || pageSize > 100) throw new Error('Invalid pagination');
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset)) throw new Error('Invalid offset');
  const orders = db.repository('orders').withPolicy(policy);
  const filter = q ? ((f: import('@nocobase/db').FilterBuilder) =>
    f.string('title').includes(q)) : undefined;
  const data = await orders.findMany({
    filter, select: (s) => s.fields('id', 'title', 'status'),
    sort: (s) => s.field('id').asc(), limit: pageSize, offset,
  });
  const total = await orders.count({ filter });
  return { data, total };
}
```

This reuses the authorized Repository and filter. Also bound search length and evaluate large-offset costs. List and count are separate queries, not automatically one snapshot.

### Input forms

Use `{ status: 'draft' }` for scalar equality and Filter Builder or JSON AST for complex conditions. Nested operator objects such as `{ amount: { gte: 100 } }` are not equality shorthand. Omit an unused filter instead of passing an empty object.

Combine nodes with `f.and([...])` and `f.or([...])`. Strings, numbers, dates, and JSON have distinct operators; string comparison does not model time-zone-aware date semantics.

### Cursor pagination and consistency

A cursor is an exclusive sorting-value boundary; its record need not still exist. Provide explicit scalar sorting with non-nullable metadata and a complete primary or unique key as a tie-breaker. Cursor keys must exactly match the final sort axes, and cannot be combined with `offset`.

`direction: 'backward'` selects the nearest page before the boundary while preserving original sort order. Omit `direction` on the initial page; explicit `direction` requires a cursor. Results have no automatic `pageInfo` or `nextCursor` envelope.

Pagination does not provide a snapshot across requests, and changing sort values can move records. Use appropriate isolation or business snapshots when required. Keep ordering stable and design indexes for filters and ordering.

## Association queries

Association queries read related records through declared metadata instead of manually assembling physical table names. Each relation needs metadata and permission to read the selected data.

### Root and relation selection

```ts
const customers = await db.repository('customers').findMany({
  select: (s) => s.fields('id', 'name').include('orders', (orders) =>
    orders.fields('id', 'title', 'amount')
      .filter({ status: 'draft' })
      .sort((s) => s.field('id').asc())
      .limit(10)),
  sort: (s) => s.field('id').asc(),
  limit: 20,
});
```

The root returns at most 20 customers, each with at most 10 draft orders. A local relation filter changes orders, not the root customer set. Filtering customers by relationships requires a root relation condition.

### Result shape and local options

| Relation | No match | Match |
| --- | --- | --- |
| `belongsTo` / `hasOne` | `null` | Object |
| `hasMany` / `belongsToMany` | `[]` | Array |

Without `select`, scalar fields are read but relations are not expanded. Empty `fields()` explicitly selects no root scalars; omitting `fields` retains default scalars. Duplicate includes of one relation fail.

To-many relations support local ordering, limits, and cursors; to-one does not support pagination or aggregation. Relation builders are immutable: return the chained result instead of discarding it. `combine()` returns independent record, count, and sum branches. A record branch's limit does not automatically limit a separate statistics branch.

### Cost and access

Relations load in batches by branch, but local limits do not guarantee the database reads only that many rows per parent. Evaluate query count, memory, and payload size for deep or large relations.

Select fields and bind policies explicitly. Relations do not bypass target access rules, and multiple branches do not automatically share a snapshot.

## Aggregation and statistics

Aggregation computes counts, sums, averages, and extrema in the database. Statistics can reveal information too, so apply the same access scope as detail records.

### Root and grouped aggregates

```ts
const totals = await db.repository('orders').aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({ count: a.count(), total: a.sum('amount') }),
});

const byStatus = await db.repository('orders').groupBy({
  by: ['status'],
  aggregate: (a) => ({ count: a.count(), total: a.sum('amount') }),
  having: (f) => f.number('count').gte(2),
  sort: (s) => s.field('status').asc(),
});
```

`aggregate()` returns an alias-to-value object without a record envelope. `groupBy()` returns grouped fields and aliases. Filter source records first, group them, then apply `having` to grouped results.

### Numbers, empty sets, and grouping constraints

| Operation | Semantics |
| --- | --- |
| `count()` | Row count; numeric zero for an empty set |
| `count(field)` | Ignores SQL NULL values |
| `sum()` / `avg()` | Precision-preserving strings for integer and DECIMAL fields; numbers for floats |
| `min()` / `max()` | Preserve the field's logical result type |
| Empty `sum` / `avg` / `min` / `max` | `null` |

Do not universally convert money or large integers with `Number()`. Separate display formatting from calculation and define where rounding belongs.

`by` must be nonempty and unique; aggregate aliases cannot shadow grouped fields. `having` and `sort` operate on group fields or aliases, not arbitrary ungrouped fields. Repository `groupBy` currently has no `select`, `limit`, `offset`, or `cursor`. For complex reporting, consider `Query` or dedicated summary tables while preserving authorization.

To-many Select branches support `count`, `sum`, and `combine`. Record pages and total branches can use different local options, so define the counted scope explicitly. Test empty sets, NULL, exact decimals, status groups, and inaccessible records.

## Query inputs and builders

`@nocobase/repository-input` provides portable query contracts for clients and servers. Builders turn code expressions into serializable data; execution and authorization remain server responsibilities.

### Constructing input

```ts
import { buildFilter, buildSelect, buildSort } from '@nocobase/repository-input';

export const orderQuery = {
  filter: buildFilter((f) => f.string('status').eq('paid')),
  select: buildSelect((s) => s.fields('id', 'orderNo', 'amount')),
  sort: buildSort((s) => s.field('id').asc()),
};
const json = JSON.stringify(orderQuery);
```

`buildFilter`, `buildSelect`, `buildSort`, and `buildAggregate` accept ASTs or synchronous callbacks and return detached JSON snapshots. Filter also accepts scalar equality shorthand. Building input neither connects a database nor grants field access.

| Form | Use |
| --- | --- |
| Equality shorthand | Simple scalar conditions |
| Builder callbacks | Readable programmatic composition |
| JSON AST | Persistence, transmission, and dynamic construction |

Materialize callbacks before JSON transport. Async callbacks, cycles, invalid numbers, and functions in unsupported positions fail. Dates become ISO strings and bigints decimal strings; native bigint remains invalid as a Filter JSON literal.

### Variables, mutations, and server validation

`context` supplies query variables, not transaction handles or permissions. The server determines which variables derive from trusted identity and which come from validated user input.

`buildCreateValues` and `buildUpdateValues` materialize mutation inputs. API Client's `build*Options` helpers produce complete remote requests. Avoid framework-private `internal/*` entries.

Validate saved queries against Collections, field types, relation depth, limits, and policies. Official builders do not authorize arbitrary access. Preserve exact numeric values with strings where BIGINT or DECIMAL fields require them. Compare Builder and AST execution in tests; JSON shape alone does not establish database semantics. See [HTTP routes, middleware, repository routes, and API Client](http-and-repository-routes.md).

## Transactions

A transaction commits or rolls back operations on one connection together. Business services define its scope; Repository, Query, and Builder work must use the callback connection.

### Propagating the connection

```ts
import type { DatabaseManager } from '@nocobase/db';

export async function markPaid(db: DatabaseManager, orderNo: string,
  notify: (orderNo: string) => Promise<void>) {
  return db.transaction(async (connection) => {
    const result = await connection.repository('orders').updateOne({
      filter: { orderNo }, values: { status: 'paid' },
    });
    connection.afterCommit(() => notify(orderNo));
    return result.record;
  });
}
```

This demonstrates post-commit notification, not complete order authorization or state checks. Add policies and concurrency constraints inside the real business boundary.

Do not use outer-manager Repositories or previously obtained handles inside the callback. They do not automatically join the transaction. The callback connection also cannot be passed to work continuing after completion.

### Commit and rollback callbacks

Use `afterCommit()` for invalidations or scheduling; rollback discards these callbacks. Successful nested transactions merge callbacks into the outer transaction, while nested rollback discards its own commit callbacks.

The transaction promise waits for post-commit callbacks, but their failures neither reverse the commit nor reject that transaction. Errors go to the connection's `onTransactionCallbackError`, or a warning when unconfigured. Reliable delivery needs separately persisted pending work; in-process callbacks alone are insufficient.

`afterRollback()` records or cleans up after rollback. Outside a transaction, `afterCommit` starts immediately without awaiting completion, so its waiting semantics differ.

### Concurrency and dialects

Transactions do not eliminate all business races. Use unique constraints, conditional updates, versions, or locks as appropriate. Verify savepoints, transactional DDL, and isolation on each dialect.

`builder.transaction()` currently does not start a database transaction; use the manager or connection. A connection transaction also excludes other connections and external mail or HTTP systems.

Test successful commits, failures after earlier writes, callback failures, and concurrent changes. An exception alone does not prove rollback. See [Transactions and concurrency](../app/database/transactions-and-concurrency.md) for application usage and verification.

## Database migrations

A Migration records a fixed schema or historical data change. Applications and plugins use the same `defineMigration()` API. For file locations and integration, see [Migrations and seeds](../app/database/migrations-and-seeds.md) and [Plugin database resources and migrations](../plugins/server/database-and-migrations.md).

### Defining a migration

Save this migration, which adds a note to an existing `orders` Collection, as `202611040010_add_order_note.ts`:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040010_add_order_note',
  async up({ builder }) {
    await builder.alterCollection('orders', (c) => {
      c.text('note').nullable();
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'note');
  },
});
```

`defineMigration()` marks and returns the definition without executing it. The loader requires that return value as the default export, with `name` matching the filename without its extension. Separate named `up` / `down` exports or a plain object are not accepted.

| Option | Purpose |
| --- | --- |
| `name` | Unique across migration sources on the connection; determines ordering |
| `up(context)` | Required implementation of the change |
| `down(context)` | Reverse operation; dropping a field or table also loses its data |
| `irreversible` | Set to `true` when no reliable reversal exists; cannot coexist with `down` |
| `transaction` | `true`, `false`, or the default `'auto'` |
| `shouldRun(context)` | Boolean applicability check before a pending migration runs |

Provide either `down()` or `irreversible: true`. Keep migrations self-contained with deterministic fields, indexes, and constraints, rather than importing evolving models, services, or shared schema definitions.

### Using Migration Context

`up()`, `down()`, and `shouldRun()` receive `MigrationContext`. Destructure the members the task needs:

| Member | Purpose and boundary |
| --- | --- |
| `builder` | Schema and model metadata changes |
| `query` | Row reads and set-based corrections; the normal migration data tool |
| `repository(name)` | Collection codecs, Collection naming overrides, and relation writes |
| `connection` | Connection `name`, `driver`, `dialect`, `capabilities`, and low-level `client()` |
| `config` | Read-only configuration through `get()` |
| `container` | A restricted service resolver supplied by the task owner |
| `configuration`, `parameters` | Optional applicability settings and fixed target parameters from the source |

`connection` is not a full runtime connection. It has no `repository()`, `builder`, `transaction()`, or transaction callbacks. Use the Context's top-level tools so the runner binds them to the task connection and transaction. Taking a Repository from an external DatabaseManager can write outside that transaction.

Migration `repository()` resolves the model as it exists at execution time. Use it only when `Query` cannot correctly express the operation, and explain why in a code comment. Do not depend on it in `down()`, or read and update an entire table row by row through Repository. Context Repository writes in migrations and Seeds do not emit runtime Repository mutation events; installation must not depend on business listeners completing records.

### Backfilling and transforming historical data

Correct legacy values in a new migration. This changes only the old spelling and preserves other states:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040011_normalize_order_status',
  irreversible: true,
  async up({ query }) {
    await query.updateTable('orders')
      .set({ status: 'draft' })
      .where('status', '=', 'DRAFT')
      .execute();
  },
});
```

After execution, `DRAFT` becomes `draft`; other records stay unchanged. Records already set to `draft` cannot be distinguished from converted ones, so the example is explicitly irreversible. If restoration is required, preserve enough original data when designing the change rather than pretending that an opposite bulk update restores it.

`Query` uses connection naming but not Collection-specific codecs or relation writes. Use it for ordinary conditional updates and Context Repository only where those semantics are required. `updateTable()` and `deleteFrom()` require a condition; use explicit `allowAllRows()` only for an intentional whole-table operation.

For a new required field, first add it as nullable, backfill existing records using an explicit rule, verify the result, then make it non-null. An empty database has no historical rows to transform but should reach the same schema. Do not depend on a Seed that has not yet run in the same execution.

### Reading configuration, permitted services, and conditional execution

`config.get<T>(key)` reads configuration supplied by the runner and returns `undefined` for a missing key. The generic does no runtime validation:

```ts
const username = config.get<string>('users.initialAdmin.username');
```

Application startup and database commands supply a configuration snapshot; standalone database runners default to an empty reader unless configured. Configuration is not part of migration identity, and rollback receives the configuration available at that later time. Do not derive schema or its inverse from mutable settings.

The application-level `container` currently permits only `idGeneratorToken`, for data operations that need a new identifier:

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

// Inside a callback that receives container:
const id = container.resolve(idGeneratorToken).generateString();
```

This is not the full application container: `DatabaseManager` and arbitrary business services cannot be resolved. Standalone callers must supply required services. A generated ID also does not replace the stable business key a Seed uses to recognize existing records.

Use `shouldRun()` when a migration applies only to an optional Collection:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040012_normalize_optional_order_status',
  irreversible: true,
  async shouldRun({ builder }) {
    return builder.hasCollection('orders');
  },
  async up({ query }) {
    await query.updateTable('orders')
      .set({ status: 'draft' })
      .where('status', '=', 'DRAFT')
      .execute();
  },
});
```

The condition runs under the migration lock before the task transaction starts, and should only inspect state. Returning `false` records no successful history, so a later run checks again. Returning `true` allows `up()` to run. Throwing or returning a non-boolean fails the run. Once successful, the migration is skipped by history without rechecking the condition.

Do not use a condition to hide missing required schema. `db apply --dry-run` does not call it, so a migration listed in a preview may not execute. Use source `parameters` only when applying the same migration source to different fixed targets; distinct parameter sets have distinct history identities, while `configuration` does not affect identity. Ordinary application and plugin migrations need neither.

### Execution order, rollback, checksums, and verification

Application and plugin migrations on one connection are merged, checked for duplicate names, and sorted by name. Plugin registration order is not migration order. Only migrations without successful history run; those applied in one run share a new batch number. Each task has its own transaction, not one transaction for the entire batch.

Currently, both `transaction: 'auto'` and `true` enter a connection transaction, with `up()` and its successful history write inside it. `false` creates no task transaction; failure can leave partial work without a success record. Even with transactions enabled, not every dialect can roll back DDL.

Execution stops on failure, retaining earlier completed migrations. A later run skips those and retries unfinished work. The migration lock serializes runners using the same lock protocol; it provides neither cross-connection atomicity nor business uniqueness. See [CLI reference](../reference/cli.md) for connection selection and flags.

`db rollback` handles the entire latest batch, calling `down()` in reverse execution order and removing its migration history. The batch can contain application and plugin migrations. The runner validates the whole batch before starting; any irreversible migration prevents rollback from beginning. Preview on an isolated database where rollback is acceptable:

```bash
pnpm nocobase db rollback --dry-run
```

After checking the scope, run without `--dry-run`. An interactive terminal asks for confirmation; non-interactive execution requires explicit `--force`. Rollback also uses per-task transactions rather than one atomic batch transaction.

Seeds have no `down()`, and migration rollback does not clear Seed history. `db redo` rolls back, then applies pending migrations and Seeds, so recreating a table does not mean successful Seeds reinstall its records. `db reset` instead removes managed schema and history and installs from empty without calling `down()`. Use it only for deliberately disposable data, never as an upgrade test or backup restore.

Once merged or released, preserve migration contents, names, and filenames. Even formatting or comment edits change checksums. Add a later-sorting migration for subsequent corrections. Changed executed files produce a warning by default; `onChecksumMismatch: 'error'` can refuse execution. `db repair` only aligns recorded checksums with the current files; it neither runs migrations nor fixes schema or makes tasks pending again. Consider it only after confirming the database already matches the current source semantics. Use `db redo` while developing an unmerged migration; released changes still require a new migration.

Standard builds generate `.manifest.json` after compiling migrations and Seeds, preserving source checksums while verifying emitted artifacts. Keep the existing build steps and manifests. Rebuild missing or mismatched artifacts instead of editing history or manifests manually. See [Plugin database resources and migrations](../plugins/server/database-and-migrations.md).

Applications and plugins verify migrations by importing `describeMigration()` from `@nocobase/app-testing/server` and supplying real migration sources. Prepare historical data in `before`, check changed schema and records in `up`, and check data after reversal in `down`. Set `reversible: false` for an irreversible migration. The helper checks physical schema and metadata consistency, plus rollback and reapplication for reversible migrations; write business assertions yourself. See [Testing and checks](../app/engineering/testing-and-checks.md).

## Seed data

Seeds install initial records an application or plugin needs, such as default states and categories. Schema changes and upgrade backfills belong in migrations; business services handle everyday records such as user-created orders.

### Defining a Seed and using Seed Context

Save this Seed as `202611040010_default_order_statuses.ts` in the application's or plugin's Seed directory:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202611040010_default_order_statuses',
  async run(context) {
    const statuses = context.repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Draft' },
      { code: 'paid', title: 'Paid' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

`defineSeed()` defines the task; the runner calls `run(context)` when executing it. Default-export the definition with a `name` matching the filename and unique across all Seed sources on the connection. Optional settings are `transaction` and `sample`; there is no `down()`, `shouldRun()`, or repeatable execution mode. Migrations must create the required schema first.

`run()` receives `SeedContext`:

| Member | Purpose |
| --- | --- |
| `repository(name)` | Install Collection records with field codecs and relation writes |
| `query` | Operations Repository cannot express well, such as reading a physical table without a Collection |
| `connection` | Connection name, dialect, capabilities, and low-level `client()` |
| `config` | Read initialization configuration through `get()` |
| `container` | Services the runner permits |

Seeds have no `builder`; add new tables or fields in a migration first. `repository()` and `query` are bound to the task connection and, when enabled, its transaction. Do not obtain a different Repository from an external manager for writes. `connection` is restricted (no `connection.repository()` or task transaction start), `config` and `container` have the same application-level boundaries as `MigrationContext`, and Context Repository writes emit no runtime mutation events.

### Idempotency and initialization configuration

Decide which fields initialization owns. The first example only fills missing records and preserves user edits. If the application explicitly requires restoring a system status's fixed title, use:

```ts
await context.repository('orderStatuses').upsertOne({
  filter: { code: 'draft' },
  create: { code: 'draft', title: 'Draft' },
  update: { title: 'Draft' },
});
```

`create` handles a missing record; `update` handles an existing one. Because this changes an existing title back to `Draft`, it is unsuitable for administrator-customizable names. Add a new Seed for a later version's data change instead of editing a successful file.

Successful history makes ordinary startup skip a Seed. Business idempotency prevents repeated input from producing duplicate records. Neither replaces the other. Back stable business keys with database uniqueness. Checking before inserting does not eliminate concurrent races; let conflicts fail the task, investigate, then retry rather than swallowing unrelated errors.

Read and validate configurable defaults inside `run(context)`:

```ts
const title = context.config.get<unknown>('orders.initialDraftTitle') ?? 'Draft';
if (typeof title !== 'string' || title.trim().length === 0 || title.length > 100) {
  throw new Error('orders.initialDraftTitle must be a non-empty string of up to 100 characters.');
}
const statuses = context.repository('orderStatuses');
if (!(await statuses.findOne({ filter: { code: 'draft' } }))) {
  await statuses.createOne({ values: { code: 'draft', title } });
}
```

`orders.initialDraftTitle` is an application-owned example key; declare it in [configuration and secrets](../app/engineering/configuration-and-secrets.md) when needed. The type parameter to `config.get<T>()` does not validate the value. Changing configuration after initialization neither reruns the Seed nor resets user edits.

### Required data and optional samples

Default business statuses are required data. Mark fictional orders used for exploration with `sample: true` (for example, `202611040011_sample_order.ts`):

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202611040011_sample_order',
  sample: true,
  async run(context) {
    const orders = context.repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SAMPLE-001' } })) return;
    await orders.createOne({
      values: {
        orderNo: 'SAMPLE-001',
        status: 'draft',
        amount: '12.50',
        customerId: null,
        createdAt: new Date('2026-10-01T00:00:00Z'),
      },
    });
  },
});
```

Ordinary Seeds are not skipped just because their records look like examples. The application automatically runs sample Seeds only during a fresh connection installation with `app.sampleData: true` (no prior migration or Seed history, or right after a managed-schema reset). Otherwise they are recorded as `skipped`; enabling configuration later does not run them automatically. Direct callers of the lower-level Seeder control this with `sample.enabled`.

To load skipped samples from a development application directory:

```bash
pnpm nocobase db sample
```

The command handles skipped sample Seeds and registered sample data services; deployment artifacts refuse it. Samples that need other plugins' business services should use `sampleDataToken` to generate them once the application is ready, rather than trying to expose those services through Seed Context. See [Plugin database resources and migrations](../plugins/server/database-and-migrations.md).

### History, transactions, retries, and verification

Seeds on one connection run in name order, after migrations in the application database plan. The default `transaction: 'auto'` and `true` start a transaction per Seed, committing writes with successful history. Throwing rolls back that transaction so a later run can retry; earlier completed Seeds are not undone with it.

`transaction: false` can leave partial failed writes; use it only when required and define recovery. A normal return from `run()`, including an early `return`, records success. Throw for missing required configuration or prerequisites rather than returning and expecting an automatic retry later.

Seeds have no rollback entry, and migration rollback does not clear Seed history. Editing a successful file causes checksum drift without making it execute again.

Use an isolated real database to check empty installation, existing business keys, preservation of user edits, and retries. Distinguish two tests: invoking the Seeder again should skip by history; deliberately executing the same `run()` logic again in a controlled test checks its business idempotency. For failure coverage, throw after writing, verify that neither records nor successful history remain, then remove the failure condition and check that execution succeeds. Test samples enabled, disabled, and loaded later. See [Testing and checks](../app/engineering/testing-and-checks.md).

## Interfaces and implementation

- [Database concepts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/overview.md)
- [Database API](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/README.md)
- [Manager creation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/database/create-database-manager.md)
- [Connection configuration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/database/types.ts)
- [Field types and options](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/types.ts)
- [CollectionBuilder implementation](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/builder/builder.ts)
- [Relation key contract](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/relation-contract.ts)
- [Schema compiler](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/compiler/compiler.ts)
- [Repository methods](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/repository.md)
- [Policy behavior](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/permissions.md)
- [Filtering](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/filter.md)
- [Pagination and relation pagination](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/pagination.md)
- [Selection and relations](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/select.md)
- [Aggregate](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/methods/aggregate.md)
- [GroupBy](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/methods/group-by.md)
- [Portable input builders](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/repository-input/README.md)
- [Repository input contracts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/signatures/inputs.md)
- [Transaction propagation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/database/transactions.md)
- [Transaction API](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/transactions.md)
- [MigrationSource interface](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/migration/types.ts)
- [Migration runner implementation](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/migration/migrator.ts)
- [Migration behavior tests](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db-testkit/tests/integration/migration/migrator.test.ts)
- [Seed interface](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/seed/types.ts)
- [Seed runner implementation](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/seed/seeder.ts)
- [Seed behavior tests](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db-testkit/tests/integration/seed/seeder.test.ts)
