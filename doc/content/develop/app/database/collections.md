---
title: Collections and fields
metaDescription: "NocoBase 3 CollectionBuilder reference: two-layer model and automatic naming rules, creating and altering tables, 19 field types with cross-database physical mappings, modifiers, constraints and indexes, four relation types, views and materialized views, cross-database capability matrix, and local cache commands."
---

In NocoBase 3, a **Collection** is the logical model of a business data table, and `CollectionBuilder` is the unified builder for declaring and evolving tables, fields, constraints, indexes, relations, and views. Persistent schema changes should live in [Database migrations](migrations.md) and execute through the `builder` provided by the migration context.

If you are familiar with Knex.js's Schema Builder, keep three key differences in mind before using `CollectionBuilder`:

1. **Logical names everywhere**: Pass logical names (such as `orderItems` and `customerId`) for all table names, field names, constraint targets, relation keys, and structured views; naming rules deterministically derive the physical table and column names.
2. **Two-layer model (physical schema + supplemental metadata)**: Physical tables, columns, primary keys, unique constraints, foreign keys, and indexes take the database as the source of truth; information that the database cannot fully express, such as logical field types (`enum`, `datetimeTz`, `json`), relation definitions, optimistic locking, `title`, and `description`, is stored in supplemental metadata and synchronized automatically by the Builder.
3. **Cross-database capability awareness and previews**: Every mutating method returns a `BuilderResult` with built-in support for `dryRun`, `previewSql`, `warnings` (capability downgrade or skip notices), `impact` (impact severity levels), and `strict` mode.

## Core model and naming conventions

### Two-layer model and naming rules

When resolving a Collection at runtime, NocoBase merges the underlying physical table structure, supplemental metadata, and connection or Collection naming rules into a complete logical definition:

- **The physical table is the sole source of truth for existence**: When the physical table does not exist, `collections.get(name)` still returns `undefined`, even if leftover records exist in metadata.
- **Automatic naming mapping** (defaults: `underscored: true`, `tablePrefix: ''`):
  - Logical table and field names are converted automatically to `snake_case`, and table names automatically prepend the connection-level or Collection-level `tablePrefix`.
  - Auto-generated index names (`idx_...`) and foreign key names (`fk_...`) longer than 63 characters are truncated automatically with a stable hash suffix. For important indexes and constraints in production migrations, explicitly specifying `name` is still recommended.
- **No physical name overrides**: Passing `tableName`, `columnName`, or a custom `namingStrategy` in a definition is unsupported and throws immediately. Foreign keys, relations, and structured views resolve physical names using **the target table's effective naming** (note that [Low-level queries with Query](query.md) applies only connection-level naming and does not read Collection-level `naming` overrides).

### Obtaining `builder` and three authoring styles

In migrations, destructure `up({ builder })` directly; in utility scripts or integration tests, use `db.connection('main').builder` (or `db.builder('main')`). `CollectionBuilder` supports three declaration styles:

| Style | Entry point | Best suited for |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | Hand-written TypeScript migrations and tests (default style in this guide) |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | Configuration objects, API payloads, or dynamically generated table definitions |
| **Operation DSL** | `builder.apply(operations, options)` | Change plans requiring serialization, batch `dryRun` previews, and auditing |

## Creating, altering, and dropping tables

All mutating methods on `CollectionBuilder` are asynchronous, return `Promise<BuilderResult>`, and accept optional execution options as their final parameter:

| Method | Description |
| --- | --- |
| `createCollection(name, input, options?)` | Creates a single table and syncs metadata; pass `{ ifNotExists: true }` to skip if the table already exists (does not reconcile an existing table to the new definition) |
| `createCollections(items, options?)` | Creates multiple tables in one call in array order; **does not perform automatic topological sorting**, so parent tables referenced by foreign keys must appear first |
| `alterCollection(name, input, options?)` | Applies multiple changes to an existing table in one call: adding, altering, or dropping columns, adding or dropping indexes and constraints, or updating optimistic locking |
| `dropCollection(name, options?)` | Drops the physical table and removes its metadata (`impact` is marked `destructive`); accepts `{ ifExists: true }` |
| `renameCollection(oldName, newName, options?)` | Renames a regular table; does not support views, and refuses to run if external references exist or if supplemental metadata cannot be migrated atomically |
| `hasCollection(name)` / `getCollection(name)` | Checks whether a Collection exists or reads a snapshot of its current complete definition (use sparingly, such as when bridging historical auto-generated index names) |
| Single-change shortcut methods | Call `addField`, `alterField`, `dropField`, `addIndex`, `dropIndex`, `addConstraint`, or `dropConstraint` directly without wrapping in `alterCollection()` |
| `apply(operations, options?)` | Executes or previews a batch of structured `CollectionOperation[]`; all top-level methods delegate internally to `apply()` |

### Table creation and Collection attribute example

The callback builder supports `naming({ underscored?, tablePrefix? })`, `dbSchema(schema)`, `title(text)`, `description(text)`, and `optimisticLock(field)` (supported only on regular tables, where the specified field must be a **non-null `integer` or `bigInt`**):

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('Orders');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  collection
    .enum('status', { values: ['draft', 'paid', 'cancelled'] })
    .notNull()
    .defaultTo('draft');
  collection.boolean('isUrgent').notNull().defaultTo(false);
  collection.json('metadata').nullable();
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
  collection.datetimeTz('createdAt').notNull();

  collection.index(['status', 'createdAt'], {
    name: 'idx_orders_status_created_at',
  });
});
```

### Alter-specific methods

Inside an `alterCollection()` callback, calling field methods, relation methods, or `index()`, `unique()`, `foreignKey()`, and `primary()` always **adds** new items. Use the following methods to modify or remove existing items:

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // For a single field, dropField('legacyCode') also works
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // Disable optimistic locking if needed
});
```

- When dropping a relation that does not own a physical column (`hasOne`, `hasMany`, `belongsToMany`, or a `belongsTo` reusing an existing scalar column), `dropField` removes only metadata and does not emit `DROP COLUMN`.
- `CollectionBuilder` **has no standalone `renameField` method**. For the three-step migration pattern used to rename a field or add a non-null column to a populated table, see [Database migrations](migrations.md).

### Execution options, previews, and boundaries

```ts
// Preview SQL, cross-database warnings, and destructive impact with dryRun without modifying the database
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// Execute for real once confirmed; strict: true throws immediately on any cross-database capability downgrade
await builder.apply(operations, { strict: true });
```

- **Common options**: `dryRun` (compiles and plans without modifying the database; does not throw even when `strict: true` is set), `previewSql` (returns an array of generated DDL statements), `strict` (throws `UnsupportedCapabilityError` on any capability downgrade or skip during real execution; it is not a delete confirmation switch, so inspect `result.impact` for destructive changes), and `ifNotExists` / `ifExists`.
- **Transaction boundaries**: `builder` itself does not start a transaction. When wrapping DDL in a transaction outside a migration, use `db.transaction(async (tx) => { await tx.builder.createCollection(...); })`.
- **External connection restriction**: Running real DDL on a connection with `schemaManagement: 'external'` throws `SchemaManagementNotAllowedError`. For integrating existing external databases, see [Connecting external databases](external-databases.md).

## Field types and modifiers

Choose portable field types based on business semantics rather than guessing nonexistent shortcut methods from other ORMs.

### Unsupported shortcuts (do not guess)

| Unsupported syntax | Correct NocoBase 3 syntax |
| --- | --- |
| `collection.timestamp()` | Use `datetimeTz()` for exact instants, or `datetime()` for local calendar date-time |
| `collection.timestamps()` | Declare `createdAt` and `updatedAt` fields explicitly |
| `collection.bigIncrements()` | Use `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | Use `collection.blob()` |
| `collection.jsonb()` | Use `collection.json()`, or `collection.native('col', 'jsonb')` when tied exclusively to PostgreSQL |

### Quick reference for all 19 scalar field types

In addition to the shortcut methods below, you can use `collection.field({ name, type, ... })` and continue chaining modifiers:

| Group | Method and signature | Purpose and notes |
| --- | --- | --- |
| **Auto-increment and integers** | `increments(name)` | Auto-incrementing integer primary key; **`name` is required** (does not default to `id`), and always sets primary key and auto-increment |
| | `integer(name)` | 32-bit signed integer, suitable for counts, sort orders, or standard foreign keys |
| | `bigInt(name)` | 64-bit large integer, suitable for Snowflake IDs; pair with `.primary().autoIncrement()` for a 64-bit auto-increment primary key |
| **Decimals** | `decimal(name, { precision?, scale? })` | Exact fixed-point decimal; **always use this for currency and tax rates**, and pass `precision` and `scale` explicitly |
| | `float(name)` / `double(name)` | Single-precision or double-precision approximate floating-point numbers, only for coordinates, weights, or values where rounding error is acceptable |
| **Text and enum** | `string(name, { length? })` | Variable-length short string; defaults to length `255` |
| | `char(name, { length })` | Fixed-length string; **`length` is a required positive integer**. Trailing-space handling differs across databases, so prefer `string()` for general text |
| | `text(name)` | Long-form text body; OceanBase does not support defaults on `TEXT` columns, so avoid `defaultTo()` on `text()` for cross-database portability |
| | `enum(name, { values, length? })` | Logical enum over a fixed set of strings, stored physically as a string column and strictly validated in the Repository layer |
| **Boolean** | `boolean(name)` | Boolean value; `.notNull().defaultTo(false)` is recommended. Repository strictly accepts `true` or `false` without implicit `1`/`0` coercion |
| **Date and time** | `date(name)` | Calendar date only (no time, no time zone), returns `YYYY-MM-DD` |
| | `time(name)` | Time of day only (no date, no time zone), returns `HH:mm:ss.SSS` |
| | `datetime(name)` | Local calendar date and time (no time zone), returns `YYYY-MM-DDTHH:mm:ss.SSS` |
| | `datetimeTz(name)` | Exact instant (normalized to UTC), returns `YYYY-MM-DDTHH:mm:ss.SSSZ`, suitable for `createdAt` and similar timestamps |
| **Structured and other** | `json(name)` | Structured JSON document; accepts objects or arrays in `defaultTo()` (OceanBase does not support JSON defaults, so defaults are skipped with a warning) |
| | `blob(name, { length? })` | Small binary data; use [File storage](../server/file-storage.md) for large files such as images and attachments |
| | `uuid(name)` | UUID identifier, suitable for distributed primary keys or idempotency keys |
| | `native(name, nativeType, options?)` | Declares a database-native SQL type (such as PostgreSQL `inet` or `jsonb`); unsupported dialects (such as SQLite) emit a warning and downgrade to a portable type (default `text`) |

Pay close attention to three rules when using high-risk field types:

- **`enum` rules**: `values` must contain 1 to 256 distinct non-empty strings, and `defaultTo()` must be a valid member. The current version **forbids using `enum` as a primary key, unique constraint column, auto-increment column, or relation join key**, and does not support direct sorting or `min`/`max` in Repository. When evolving an enum via `alterField`, only adding new members or reordering existing members is allowed; existing members cannot be deleted or renamed directly.
- **Date and time rules**: Temporal columns uniformly use 3-digit millisecond precision and accept years `1000–9999`. The current version **does not allow any of the four temporal field types as relation join keys**, and Oracle does not allow `datetimeTz` as a primary key or unique constraint column.
- **Cross-database foreign key matching**: On MySQL and OceanBase, `increments()` generates `int unsigned`. Always chain `.unsigned()` on integer foreign key columns referencing it, or creating the foreign key fails with a type incompatibility error.

### Common chainable modifiers

Every scalar field entry method supports the following chainable modifiers:

| Group | Modifiers | Description |
| --- | --- | --- |
| **Primary key and numeric** | `primary(options?)`, `autoIncrement()`, `unsigned()` | Declares a single-column primary key, auto-increment column, or unsigned numeric column (use table-level `collection.primary([...])` for composite primary keys) |
| **Nullability and defaults** | `notNull()`, `nullable()`, `defaultTo(value)` | Configures nullability and physical defaults; use the three-step migration pattern when adding a non-null column to a populated table |
| **Uniqueness and indexes** | `unique(options?)`, `index(options?)` | Creates a single-column unique constraint or query index, supporting options such as `name` and `predicate` |
| **Physical-only foreign key** | `references({ collection, field \| fields })` | **Creates only a physical database foreign key without registering a Repository relation**; calling it on a relation field throws an error |
| **Metadata and dialect options** | `title(text)`, `description(text)`, `dbComment(text)`, `db(options)` | The first two write application-level metadata; the last two write physical column comments or dialect-specific extension options |

### Cross-database physical type mapping

The table below lists the physical column types compiled by Builder across all open-source and commercial databases (KingbaseES aligns with PostgreSQL, and OceanBase aligns with MySQL):

| Logical type | SQLite | PostgreSQL / KingbaseES<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- |
| `increments` | `integer primary key autoincrement` | `serial primary key` | `int unsigned auto_increment primary key` | `int identity(1,1) primary key` | `integer generated by default as identity` | `integer identity(1,1) primary key` |
| `bigInt` + `autoIncrement` | `integer primary key autoincrement` | `bigserial` | `bigint unsigned auto_increment` | `bigint identity(1,1)` | `number(20, 0) generated by default as identity` | `bigint identity(1,1)` |
| `integer` | `integer` | `integer` | `int` | `int` | `number(10, 0)` | `integer` |
| `bigInt` | `bigint` | `bigint` | `bigint` | `bigint` | `number(18, 0)` | `bigint` |
| `decimal(p, s)` | `float` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` |
| `float` | `float` | `real` | `float(8, 2)` | `float` | `binary_float` | `binary_float` |
| `double` | `float` | `double precision` | `double` | `float` | `binary_double` | `binary_double` |
| `string(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n)` | `varchar(n)` |
| `char(n)` | `char(n)` | `char(n)` | `char(n)` | `nchar(n)` | `char(n char)` | `char(n)` |
| `text` | `text` | `text` | `text` | `nvarchar(max)` | `clob` | `clob` |
| `enum(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n char)` | `varchar(n)` |
| `boolean` | `boolean` | `boolean` | `boolean` (`tinyint(1)`) | `bit` | `number(1, 0)` (with `0`/`1` check) | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)` (with `is json` check) | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

## Table-level constraints and indexes

Use **constraints** (`primary`, `unique`, `foreignKey`) for data integrity and **indexes** (`index`) for query performance. Specify an explicit `name` for key constraints and indexes in production migrations to make rollbacks and drops predictable:

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // Composite primary key
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // Physical foreign key
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // Partial unique index: enforces unique sku per order only for non-deleted rows
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // Composite query index
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

Key cross-database boundaries:

- **Partial unique indexes vs. regular partial indexes**: `predicate` supports equality as well as `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$notNull`, and `$is`. On databases that do not support partial indexes (such as MySQL, Oracle, Dameng, and OceanBase), **`predicate` on a regular `index` downgrades to a full-table regular index** (`warning`), whereas **a partial `unique` constraint is skipped outright** (`unsafe` warning). Account for this carefully in cross-database projects.
- **Physical foreign key differences**: `references.fields` is required and must match the length of the local `fields` list. Oracle does not support `ON UPDATE`, and emits only `'cascade'` and `'set null'` for `ON DELETE`; SQL Server and Dameng automatically map `'restrict'` to `'NO ACTION'`.
- **Deferrable constraints (`deferrable`)**: Supported only on PostgreSQL, KingbaseES, and Oracle; other databases downgrade them to regular constraints.
- **Check constraints (`CHECK`)**: Not compiled to physical SQL in the current version (skipped with an `unsafe` warning on execution). Place business value-range validation in service-layer Zod schemas or `enum()`; when a physical `CHECK` constraint is truly required, add it with raw SQL in a migration scoped to the target database.

## Relation fields

Relation fields register business associations between Collections in supplemental metadata so [Reading and writing with Repository](repositories.md) can support `include`, relational filtering, and nested relation writes. **No relation keys have defaults or are inferred from field names; every required key must be declared explicitly.**

### Required keys and behavior for all four relation types

| Relation type | Required keys (all logical names) | Creates local column | Creates index by default | Creates physical FK by default |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey` (current table), `targetKey` (target table) | Yes, if no scalar column with the same name was declared first | Yes (disable with `.index(false)`) | No (enable with `.constraints(true)`) |
| `hasOne` | `sourceKey` (current table), `foreignKey` (target table) | No | No | No |
| `hasMany` | `sourceKey` (current table), `foreignKey` (target table) | No | No | No |
| `belongsToMany` | `sourceKey` (current table), `targetKey` (target table), `through` (join table), `foreignKey` (join table → current table), `otherKey` (join table → target table) | No | No | No |

### Declaration examples

- **`belongsTo`**: Declare the scalar foreign key column explicitly first, then bind the relation so you retain full control over column type, nullability, and `unsigned`. If you let `belongsTo` auto-create the column, you must call `.foreignKeyType(...)` explicitly:

```ts
await builder.createCollection('orders', (collection) => {
  collection.increments('id');
  collection.integer('customerId').unsigned().notNull();

  collection
    .belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

- **`hasOne` and `hasMany`**: Write relation metadata only without creating columns on the current table; `foreignKey` refers to the field on the target table:

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`**: Does not auto-create the join table. Create the join table explicitly first (a unique constraint on the key pair is recommended), then declare the many-to-many relation:

```ts
await builder.createCollection('orderTags', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('tagId').unsigned().notNull();
  collection.string('note', { length: 120 }).nullable();
  collection.unique(['orderId', 'tagId'], { name: 'uk_order_tags_pair' });
});

await builder.alterCollection('orders', (collection) => {
  collection
    .belongsToMany('tags', 'tags')
    .sourceKey('id')
    .targetKey('id')
    .through('orderTags')
    .foreignKey('orderId')
    .otherKey('tagId');
});
```

Both sides of a relation join must belong to the same type family (both numeric or both string, excluding `enum` and temporal fields), and you must never call `references()` on a relation field. Use `db.connection('main').collections.validateRelations()` to verify relation integrity across the database.

## Views and materialized views

`CollectionBuilder` supports mapping regular views (`createViewCollection` / `replaceViewCollection`) and materialized views (`createMaterializedViewCollection` / `refreshMaterializedViewCollection`) into resolvable Collections:

```ts
// 1. Regular view: prefer structured as() so physical names compile from the source table's naming rules
await builder.createViewCollection('paidOrders', (view) => {
  view.title('Paid Orders');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. Materialized view (use asRaw when the target dialect is fixed and the structured DSL cannot express joins or aggregations)
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// Supports concurrent refresh on PostgreSQL / KingbaseES when a unique index exists
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

View usage boundaries:

- **Materialized view support**: Only PostgreSQL, KingbaseES, and Oracle support materialized views and refresh operations; other databases skip them and emit an `unsafe` warning.
- **No renaming or `dropViewCollection`**: `renameCollection()` rejects views, and `dropCollection()` compiles to `DROP TABLE`. To drop a view in a migration, execute `DROP VIEW` or `DROP MATERIALIZED VIEW` through the underlying client and clean up its metadata.
- **Raw view limitation**: Whenever any `asRaw` view exists in the database, `renameCollection()` conservatively refuses to rename other tables because SQL dependencies cannot be analyzed statically.

## Cross-database capabilities and local cache commands

### Database capability matrix

At runtime, read `db.connection('main').capabilities` to inspect the 10 schema capability flags on the current connection:

| Capability flag | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | KingbaseES<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | OceanBase<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | No | Yes | No | Yes | Yes | No | Yes | No |
| `views` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `replaceView` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `materializedViews` | No | Yes | No | No | Yes | No | Yes | No |
| `refreshMaterializedViews` | No | Yes | No | No | Yes | No | Yes | No |
| `foreignKeys` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `deferrableConstraints` | No | Yes | No | No | Yes | No | Yes | No |
| `partialIndexes` | Yes | Yes | No | Yes | No | No | Yes | No |
| `nativeTypes` | No | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `comments` | No | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

Builder defaults to a **warning-first** strategy: when encountering a feature unsupported by the target database, it records the downgrade or skip details in `BuilderResult.warnings` (for example, comments, deferrable constraints, regular partial indexes, and `native` types safely downgrade with severity `warning`, whereas items that cannot downgrade safely, such as partial unique constraints, check constraints, and materialized views, are skipped with severity `unsafe`). Pass `{ strict: true }` in critical migrations or CI to throw `UnsupportedCapabilityError` and block execution on any warning.

### Local cache commands and runtime handles

After running `pnpm nocobase db apply` on a managed connection, NocoBase automatically refreshes the local cache files under `database/<connection>/collections/` (generated artifacts; do not edit them manually). Common inspection and troubleshooting commands:

```bash
# Verify that the local collections cache matches the current database
pnpm nocobase collections generate --connection main --check

# Regenerate the local collections cache
pnpm nocobase collections generate --connection main

# Diagnose Collection resolution, naming conflicts, orphaned metadata, and relation issues
pnpm nocobase collections doctor --connection main
```

When server-side code needs to read or maintain metadata programmatically (without running DDL), a connection provides three layered handles (the restricted connection in migrations and seeds omits the first two):

- **`connection.collections`**: Reads merged complete definitions (physical structure + metadata) by logical name (`get()`, `list()`, `validateRelations()`, `diagnose()`). Call `refresh()` after external tools modify the database directly.
- **`connection.collectionMetadata`**: Reads and writes supplemental metadata (such as titles, descriptions, relations, and logical type supplements, with `expectedRevision` optimistic concurrency checks) without altering physical table structure.
- **`connection.schemaInspector`**: Directly introspects the underlying physical database structure read-only by physical table name and physical schema.

## Next steps

- [Database migrations](migrations.md): organize Collection creation, alterations, and data backfills into tracked migration tasks
- [Reading and writing with Repository](repositories.md): perform business CRUD and authorization filtering using defined Collections, enums, temporal fields, and relations
- [Database connections and dialects](connections-and-dialects.md): configure database drivers, connection parameters, and version requirements
- [Connecting external databases](external-databases.md): configure additional managed databases or author naming mappings and metadata for existing external databases
