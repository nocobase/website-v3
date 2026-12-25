---
title: Collections and fields
metaDescription: "Complete NocoBase 3 Collection Schema Builder reference: top-level CollectionBuilder operations, collection and alter configuration, 19 field types with cross-database physical mappings, fluent field modifiers, constraints and partial indexes, four relation types, views and materialized views, an 8-dialect capability matrix, and runtime inspection and metadata management."
---

In NocoBase 3, a **Collection** is the logical model of a business data table, and `CollectionBuilder` is the unified Schema Builder for declaring and evolving tables, fields, constraints, indexes, relations, and views. Persistent schema changes should live in [Tables and migrations](migrations.md) and run through the `builder` provided by the migration context.

If you are familiar with Knex.js's Schema Builder, you can treat this page as the complete API reference for `CollectionBuilder`, while keeping three key differences in mind:

1. **Logical names everywhere**: All table names, field names, constraint targets, relation keys, and structured views take logical names (such as `orderItems` and `customerId`), and the naming strategy deterministically derives the physical table and column names.
2. **Two-layer model (physical schema + supplemental metadata)**: Physical tables, columns, primary keys, unique constraints, foreign keys, and indexes take the database as the source of truth; information that the database cannot fully express—such as logical field types (`enum`, `datetimeTz`, `json`), relation definitions, optimistic locking, `title`, and `description`—is stored in supplemental metadata and synchronized automatically by the Builder.
3. **Cross-database capabilities and safe previews**: Every execution method returns a `BuilderResult` with built-in support for `dryRun`, `previewSql`, `warnings` (dialect downgrade or skip notices), `impact` (destructive impact levels), and `strict` mode.

---

## Core model and conventions

### Physical schema, supplemental metadata, and resolution pipeline

At runtime, a Collection is resolved according to the following formula:

```text
Physical Schema (introspected by SchemaInspector)
  + Supplemental Metadata (CollectionMetadataStore)
  + Connection and Collection naming rules (underscored, tablePrefix)
  = Resolved CollectionDefinition
```

- **The physical table is the sole source of truth for existence**: When the physical table does not exist, `connection.collections.get(name)` returns `undefined`, even if a document with the same name remains in the metadata store.
- **Clear separation of responsibilities**: Use `builder` to change tables, columns, constraints, indexes, or view structures; use `connection.collectionMetadata` when only updating application-level `title`, `description`, optimistic locking, logical field type supplements, or relation metadata without modifying physical structure.

### Logical names, physical names, and automatic naming rules

Name conversion is performed deterministically by `DefaultNamingStrategy` (defaults: `underscored: true`, `tablePrefix: ''`):

```text
normalized(name)     = underscored ? snake_case(name) : name
physicalTableName    = tablePrefix + normalized(collectionName)
physicalColumnName   = normalized(fieldName)
autoIndexName        = truncate63("idx_" + physicalTableName + "_" + physicalColumnNames.join("_"))
autoForeignKeyName   = truncate63("fk_" + physicalTableName + "_" + physicalColumnNames.join("_") + "_" + targetPhysicalTableName)
```

- **63-character truncation**: When an auto-generated index, primary/unique constraint, or foreign key name exceeds 63 characters, it is truncated and suffixed with a stable FNV-1a Base36 hash to satisfy identifier length limits such as PostgreSQL's. For important indexes and constraints in production migrations, explicitly specifying `name` is still recommended.
- **No physical name overrides**: Collection definitions do not support `tableName`, field definitions do not support `columnName`, and Builder does not support custom `namingStrategy`; passing any of these throws immediately.
- **Cross-Collection references and the Query boundary**: Foreign keys, relations, and structured views resolve physical names using **the target Collection's own effective naming**, whereas [Low-level queries with Query](query.md) applies only connection-level naming conversion and does not read Collection-level `naming` overrides.

### Obtaining the builder and choosing among the three authoring styles

In database migrations, destructure `builder` directly from `MigrationContext`; in scripts or integration tests, obtain `connection.builder` (or `database.builder(connectionName?)`) from the connection:

```ts
// 1. Inside a migration (recommended for persistent schema changes)
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.increments('id');
      collection.string('orderNo', { length: 64 }).notNull().unique();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});

// 2. At runtime or in tests (via DatabaseConnection)
const builder = connection.builder;
```

`CollectionBuilder` supports three authoring styles:

| Style | Entry point | Best suited for |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | Hand-written TypeScript migrations and tests (default style in this guide, closest to the Knex experience) |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | HTTP/CLI payloads, configuration files, and dynamically generated definition objects |
| **Operation DSL** | `builder.apply(operations, options)` | Change plans that need serialization, cross-process transport, batch dry-run previews, and auditing |

---

## Top-level CollectionBuilder operations

All mutating methods on `CollectionBuilder` are asynchronous and uniformly return `Promise<BuilderResult>`. Unless noted otherwise, the last parameter accepts optional `BuilderExecOptions`.

### createCollection

```ts
builder.createCollection(
  name: string,
  input: CollectionDefinition | ((collection: CollectionDefinitionBuilder) => void),
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

Creates a data table and synchronizes the supplemental metadata in its definition. Accepts either a callback function (Fluent DSL) or a plain object (Object DSL):

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('Orders');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection
    .decimal('amount', { precision: 12, scale: 2 })
    .notNull()
    .defaultTo(0);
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

Passing `{ ifNotExists: true }` skips table creation when the target physical table already exists. Note that `ifNotExists` **only skips creation and does not automatically reconcile an existing table's schema with the new definition**.

### createCollections

```ts
builder.createCollections(
  inputs: readonly Array<{ name: string; definition: CollectionDefinitionInput }>,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

Compiles and creates multiple Collections in one call in array order, useful for initializing a group of related tables:

```ts
await builder.createCollections([
  {
    name: 'customers',
    definition: (collection) => {
      collection.increments('id');
      collection.string('name', { length: 120 }).notNull();
    },
  },
  {
    name: 'orders',
    definition: (collection) => {
      collection.increments('id');
      collection.integer('customerId').unsigned().notNull();
      collection.foreignKey('customerId', {
        references: { collection: 'customers', fields: ['id'] },
        name: 'fk_orders_customer',
        onDelete: 'restrict',
      });
    },
  },
]);
```

`createCollections` executes strictly in input order and does not perform automatic topological sorting; parent tables referenced by foreign keys must appear earlier in the array.

### alterCollection

```ts
builder.alterCollection(
  name: string,
  input: CollectionAlterDefinition | ((collection: CollectionAlterBuilder) => void),
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

Applies multiple changes to an existing Collection in one call (adding, altering, or dropping columns; adding or dropping indexes and constraints; setting or clearing optimistic locking):

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode');
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
});
```

The callback parameter is a `CollectionAlterBuilder`; see [Alter-specific methods](#alter-specific-methods) for details.

### dropCollection

```ts
builder.dropCollection(
  name: string,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

Drops the physical table and removes its corresponding supplemental metadata document. Because this is a destructive operation, `BuilderResult.impact` marks it as `destructive`:

```ts
await builder.dropCollection('obsoleteOrders', { ifExists: true });
```

Passing `{ ifExists: true }` compiles to `DROP TABLE IF EXISTS`, safely skipping when the target table does not exist.

### renameCollection

```ts
builder.renameCollection(
  oldName: string,
  newName: string,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

Renames a physical table:

```ts
await builder.renameCollection('legacyOrders', 'archivedOrders');
```

Before running DDL, `renameCollection()` performs four strict checks and refuses execution with the corresponding error if any precondition fails:

| Precondition | Behavior and error code when unmet |
| --- | --- |
| Source object must exist and be a regular table | Views or materialized views throw `COLLECTION_RENAME_UNSUPPORTED_KIND` |
| Target Collection must not already exist | Throws a target-already-exists error |
| No external dependencies reference the source table | If any other Collection references it via relation `target`/`through`, foreign key target, structured view `from`, or if any `asRaw` view exists in the database (dependencies cannot be analyzed statically), throws `COLLECTION_RENAME_HAS_DEPENDENCIES` listing the dependency paths |
| Source table must not hold supplemental metadata that cannot be migrated atomically | In the current implementation, if `collectionMetadata` holds a document for `oldName` (such as relations, `title`, `enum`, or `optimisticLock`), throws `COLLECTION_RENAME_ATOMICITY_REQUIRED` because the configured Metadata Store cannot rename atomically with physical DDL |

### hasCollection and getCollection

```ts
builder.hasCollection(name: string): Promise<boolean>
builder.getCollection(name: string): Promise<CollectionDefinition | undefined>
```

- `hasCollection(name)`: Checks by logical name whether the Collection currently exists.
- `getCollection(name)`: Returns a **deep-cloned snapshot** of the current resolved definition (mutating the returned object does not affect the database or cache), or `undefined` if it does not exist.

```ts
const current = await builder.getCollection('orders');
const legacyIndex = current?.indexes?.find(
  (idx) => idx.fields?.length === 1 && idx.fields[0] === 'status',
);
if (legacyIndex?.name) {
  await builder.dropIndex('orders', legacyIndex.name);
}
```

Use conditional branches sparingly in migrations: published migrations should remain deterministic and self-contained. Only reach for `getCollection()` when bridging older and newer installation histories (for example, looking up an auto-generated index name from an earlier version to drop it accurately).

### Single-change shortcut methods

When making a single change to an existing Collection, you can call any of these 7 shortcut methods directly without wrapping in `alterCollection()`:

```ts
// Fields
builder.addField(collection: string, field: AnyFieldDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.alterField(collection: string, field: string, changes: FieldAlterInput, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropField(collection: string, field: string, options?: BuilderExecOptions): Promise<BuilderResult>

// Indexes
builder.addIndex(collection: string, index: IndexDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropIndex(collection: string, index: string, options?: BuilderExecOptions): Promise<BuilderResult>

// Constraints
builder.addConstraint(collection: string, constraint: ConstraintDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropConstraint(collection: string, constraint: string, options?: BuilderExecOptions): Promise<BuilderResult>
```

Example:

```ts
await builder.addField('orders', {
  name: 'remark',
  type: 'text',
  nullable: true,
  title: 'Remark',
});

await builder.alterField('orders', 'status', {
  values: ['draft', 'paid', 'shipped', 'cancelled'],
});

await builder.addIndex('orders', {
  fields: ['customerId', 'createdAt'],
  name: 'idx_orders_customer_created',
});

await builder.dropConstraint('orders', 'uk_orders_order_no');
```

### apply, execution options, and return value

```ts
builder.apply(
  operations: CollectionOperation[],
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

`apply()` accepts an array of structured `CollectionOperation` objects supporting 15 operation types: `createCollection`, `alterCollection`, `dropCollection`, `renameCollection`, `createViewCollection`, `replaceViewCollection`, `createMaterializedViewCollection`, `refreshMaterializedViewCollection`, `addField`, `alterField`, `dropField`, `addIndex`, `dropIndex`, `addConstraint`, and `dropConstraint`. Every top-level method delegates internally to `apply()`.

A typical pattern is a two-phase preview followed by strict execution:

```ts
import type { CollectionOperation } from '@nocobase/db';

const operations = [
  {
    type: 'createCollection',
    name: 'invoices',
    definition: {
      fields: [
        { name: 'id', type: 'increments', primaryKey: true },
        { name: 'amount', type: 'decimal', precision: 12, scale: 2, nullable: false },
      ],
    },
  },
] satisfies CollectionOperation[];

// 1. Compile and preview SQL, warnings, and impact levels without changing the database or syncing metadata
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// 2. Execute for real once confirmed; throw UnsupportedCapabilityError on any dialect downgrade
await builder.apply(operations, { strict: true });
```

#### BuilderExecOptions

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `dryRun` | `boolean` | `false` | Compiles and plans capabilities only, without executing DDL or syncing metadata; does not throw even when `strict: true` is set so you can inspect `warnings` first |
| `previewSql` | `boolean` | `false` | Populates `result.sql` with the generated DDL statements when the underlying Schema Adapter supports compilation; typically combined with `dryRun` |
| `ifNotExists` | `boolean` | `undefined` | Applies only to `createCollection`: skips creation if the target physical table already exists |
| `ifExists` | `boolean` | `undefined` | Applies only to `dropCollection`: skips dropping if the target physical table does not exist |
| `strict` | `boolean` | `false` | Throws `UnsupportedCapabilityError` on any capability warning during real execution (`!dryRun`). This is **not** a destructive-operation confirmation flag; still inspect `impact` for drop operations |
| `transaction` | `boolean` | Reserved | Currently has no execution semantics; see the transaction boundary notes below |

#### BuilderResult

| Field | Type | Description |
| --- | --- | --- |
| `operations` | `CollectionOperation[]` | Original logical operations after execution options are applied; suitable for audit logging |
| `schemaOperations` | `SchemaOperation[]` | Actual physical operations executed after naming conversion and dialect capability planning |
| `sql` | `string[] \| undefined` | Populated only when `previewSql: true` and the Adapter supports compilation; intended for diagnostics, not as a cross-database source of truth |
| `warnings` | `BuilderWarning[]` | Notices for dialect capability downgrades, skips, or ignored options, including `code`, `message`, `path`, `capability`, `dialect`, `fallback` (`'downgrade' \| 'skip' \| 'ignore'`), and `severity` (`'warning' \| 'unsafe'`) |
| `impact` | `BuilderImpact[]` | Impact classifications whose `level` is `'safe' \| 'warning' \| 'destructive'` (`dropCollection` and `dropField` are `'destructive'`) |
| `metadata` | `MetadataChangeSet \| undefined` | Reserved field not populated in the current implementation; do not rely on it to determine whether metadata was updated |

### Transaction boundaries, removed options, and external connection limits

Keep these four constraints in mind when using Builder:

- **`builder.transaction(fn)` does not start a transaction**: It is currently a pass-through wrapper (`return fn(this)`), and `BuilderExecOptions.transaction` is likewise unimplemented. Outside migrations, wrap DDL and metadata writes in a database transaction with `connection.transaction(async (tx) => { await tx.builder.createCollection(...); })`.
- **The `syncMetadata` option has been removed**: Metadata synchronization is always enabled so logical field types, relations, and optimistic locks stay aligned with physical schema. Passing `syncMetadata` (whether `true` or `false`) throws before DDL runs; use `dryRun: true` for read-only previews.
- **Read-only Metadata Store protection**: If an operation needs to write supplemental metadata while the connection is configured with a read-only Metadata Store, `CollectionMetadataStoreReadOnlyError` is thrown before DDL runs.
- **DDL is blocked on external connections**: Running real Builder DDL on a connection with `schemaManagement: 'external'` throws `SchemaManagementNotAllowedError` (error code `SCHEMA_MANAGEMENT_NOT_ALLOWED`). See [Connecting external databases](external-databases.md) for working with external databases.

---

## Collection-level configuration and alter methods

Inside callbacks to `createCollection`, `alterCollection`, and `createViewCollection`, the builder object exposes Collection-level attribute configuration and alter-specific operations.

### Collection attribute configuration

`CollectionDefinitionBuilder` provides 5 chainable Collection-level configuration methods:

| Method | Signature | Layer | Description |
| --- | --- | --- | --- |
| `naming` | `naming(options: { underscored?: boolean; tablePrefix?: string })` | Naming and metadata | Overrides connection-level default naming rules; pass `{ tablePrefix: '' }` to clear a connection-level prefix |
| `dbSchema` | `dbSchema(schema: string)` | Physical DDL | Sets the target database schema (such as PostgreSQL, SQL Server, or Oracle); dialects without schema support ignore it and emit a warning (`unsafe` for non-`public` schemas) |
| `title` | `title(title: string)` | Supplemental metadata | Sets the display title for the application and UI without modifying database comments |
| `description` | `description(description: string)` | Supplemental metadata | Sets application-level descriptive text |
| `optimisticLock` | `optimisticLock(field: string)` | Supplemental metadata | Enables incrementing-version optimistic locking (strategy is fixed to `'increment'`); supported only on regular `table` Collections, and the named field must already be declared as a **non-null `integer` or `bigInt`**, otherwise throws `CollectionResolutionError` (`COLLECTION_OPTIMISTIC_LOCK_INVALID`) |

```ts
await builder.createCollection('auditSnapshots', (collection) => {
  collection
    .naming({ tablePrefix: 'archive_' })
    .dbSchema('public')
    .title('Audit Snapshots')
    .description('Daily archived business snapshots');

  collection.increments('id');
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
});
```

### Alter-specific methods

The callback argument of `alterCollection()` is a `CollectionAlterBuilder` (extending `CollectionDefinitionBuilder`). Inside the callback, calling field methods (such as `collection.string(...)`), relation methods, or table-level `index()`, `unique()`, `foreignKey()`, or `primary()` **adds** new items. Use the dedicated methods below to modify or remove existing items:

| Method | Signature | Behavior and caveats |
| --- | --- | --- |
| `alterField` | `alterField(name: string, changes: FieldAlterInput)` | Modifies field type, length, precision, nullability, default value, enum values, or `title`/`description`. Physical `ALTER COLUMN` is automatically skipped when only updating `title`/`description` on `char`, or when validly adding/reordering `values` and updating `title`/`description` on `enum` without exceeding the current column length |
| `dropField` | `dropField(name: string)` | Drops a single field or relation. When dropping a relation that owns no physical column (`hasOne`, `hasMany`, `belongsToMany`, or a `belongsTo` reusing an existing scalar column), it **only removes metadata and emits no `DROP COLUMN`** |
| `dropFields` | `dropFields(...names: string[])` | Drops multiple fields or relations in batch |
| `dropIndex` | `dropIndex(name: string)` | Drops a physical index by name |
| `dropConstraint` | `dropConstraint(name: string)` | Drops a primary key, unique, foreign key, or check constraint by name. For `unique` definitions materialized as partial unique indexes or indexes, the compiler automatically routes to `DROP INDEX` |
| `clearOptimisticLock` | `clearOptimisticLock()` | Disables optimistic locking on the Collection (sets `optimisticLock` to `null`) |

#### Field renaming and non-null column upgrades

`CollectionBuilder` **does not provide a standalone `renameField` method**. To rename a field while preserving existing data, follow a three-step pattern in a migration:

1. Use `alterCollection` to add the new target field as nullable.
2. Use `query` from the migration context to copy data from the old column to the new column.
3. If the new column should be non-null, call `alterField` to switch it to `nullable: false`, then call `dropField` to drop the old field.

---

## Field types

`CollectionDefinitionBuilder` provides **19 scalar field shortcut methods** plus a unified `field()` object entry point. Choose portable types based on business semantics instead of working backward from a single database's physical types.

### Generic entry point and unsupported shortcuts

#### `collection.field(definition)`

Accepts a complete `FieldDefinition` or `RelationFieldDefinition` object and returns a `FieldDefinitionBuilder` so you can continue chaining modifiers:

```ts
collection
  .field({ name: 'score', type: 'decimal', precision: 8, scale: 2 })
  .notNull()
  .defaultTo(0);
```

#### Unsupported shortcuts (do not guess from other ORMs)

| Unsupported method | Correct NocoBase 3 alternative |
| --- | --- |
| `collection.timestamp()` | Use `datetimeTz()` for instants, or `datetime()` for local calendar date-time |
| `collection.timestamps()` | Declare `createdAt` and `updatedAt` fields explicitly |
| `collection.bigIncrements()` | Use `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | Use `collection.blob()` |
| `collection.jsonb()` | Use `collection.json()`, or `collection.native('col', 'jsonb')` when tied to PostgreSQL |

### Numeric types

#### `increments(name)`

```ts
collection.increments(name: string): FieldDefinitionBuilder
```

Creates an auto-incrementing integer primary key. `name` is **required** (it does not default to `id`), and there is no `options` parameter. Internally it sets `primaryKey: true` and `autoIncrement: true` and compiles to an integer auto-increment primary key.

```ts
collection.increments('id');
```

#### `integer(name, options?)` and `bigInt(name, options?)`

```ts
collection.integer(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.bigInt(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

- `integer`: 32-bit signed integer suitable for counts, sort orders, or regular foreign keys; Repository writes require a safe integer `number`.
- `bigInt`: 64-bit large integer suitable for snowflake IDs or large-range primary/foreign keys; Repository writes accept integer strings, safe `number`, or native `bigint`.
- **Big-integer auto-increment primary key**: Calling `collection.bigInt('id').primary().autoIncrement()` compiles to each database's 64-bit auto-increment primary key (such as PostgreSQL `bigserial`, MySQL `bigint unsigned auto_increment`, or Oracle `number(20, 0) generated by default as identity`). On SQLite, the physical column remains `integer autoincrement`, while the Resolver preserves the logical `bigInt` type via metadata.

```ts
collection.bigInt('id').primary().autoIncrement();
collection.integer('sortOrder').notNull().defaultTo(0);
collection.bigInt('externalOrderId').nullable();
```

#### `decimal(name, options?)`

```ts
collection.decimal(
  name: string,
  options?: Partial<FieldDefinition> & { precision?: number; scale?: number },
): FieldDefinitionBuilder
```

Exact fixed-point decimal number. **Always use `decimal` for currency, tax rates, and financial quantities** to avoid floating-point rounding errors. Always pass `precision` and `scale` explicitly (when omitted, defaults vary by underlying driver: Knex defaults to `(8, 2)`, while Dameng defaults to `(38, 10)`):

```ts
collection
  .decimal('amount', { precision: 12, scale: 2 })
  .notNull()
  .defaultTo(0);
```

#### `float(name, options?)` and `double(name, options?)`

```ts
collection.float(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.double(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

Single-precision and double-precision approximate floating-point numbers. Use only for scientific measurements, coordinates, or weights where approximation is acceptable; never use them for currency or exact-equality primary keys.

### Text and enum types

#### `string(name, options?)`

```ts
collection.string(
  name: string,
  options?: Partial<FieldDefinition> & { length?: number },
): FieldDefinitionBuilder
```

Variable-length short string; defaults to `length: 255` when omitted. Explicitly specify a business `length` limit for codes, numbers, emails, and names:

```ts
collection.string('email', { length: 255 }).notNull().unique();
collection.string('currency', { length: 16 }).notNull().defaultTo('CNY');
```

#### `char(name, options)`

```ts
collection.char(
  name: string,
  options: Partial<FieldDefinition> & { length: number },
): FieldDefinitionBuilder
```

Fixed-length string; **`length` is a required positive integer**.

```ts
collection.char('countryCode', { length: 2 }).notNull().defaultTo('CN');
```

Key constraints and cross-database considerations:

- Default values must be valid strings containing no NUL characters or lone UTF-16 surrogates, with length not exceeding `length`.
- PostgreSQL, Oracle, and SQL Server may preserve trailing space padding on read, whereas MySQL typically strips trailing spaces; SQLite performs no native fixed-length padding or truncation, so Repository enforces the maximum length on reads and writes.
- In Oracle, an empty string may be stored as SQL `NULL`; prefer `string()` when trailing spaces must be distinguished across databases.

#### `text(name, options?)`

```ts
collection.text(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

Long-form text body (such as descriptions, rich text, or Markdown content).

- When a scalar default is set on a `TEXT` column in MySQL / MariaDB, the driver automatically compiles it to an expression default `DEFAULT ('...')` supported by MySQL 8.0.13+ and MariaDB 10.2.1+.
- OceanBase does not support default values on `TEXT` columns; avoid calling `defaultTo()` on `text()` when targeting OceanBase.

#### `enum(name, options)`

```ts
collection.enum(
  name: string,
  options: Partial<FieldDefinition> & { values: readonly string[]; length?: number },
): FieldDefinitionBuilder
```

Declares a logical enum field with a fixed set of string members. Physically it is stored as a portable string column while metadata persists `type: 'enum'` and `values`, and Repository validates writes and filters by exact string literal (sensitive to case and trailing spaces):

```ts
collection
  .enum('status', {
    values: ['draft', 'published', 'archived'],
    length: 32,
  })
  .notNull()
  .defaultTo('draft');
```

V1 `enum` mandatory rules:

- **Member limits**: `values` must contain `1` to `256` distinct non-empty strings, each at most `255` UTF-16 code units long, with no NUL characters or lone surrogates.
- **Length and default value**: Optional `length` ranges from `1..255` (default `255` when omitted) and must fit every member; `defaultTo()` must be a valid member of `values` (nullable columns also allow `null`). `db.nativeType` overrides are not supported.
- **Disallowed V1 usages**: Cannot be used as a primary key (`primary`), unique constraint column (`unique`), auto-increment column (`autoIncrement`), or relation join key (`sourceKey`, `targetKey`, or `foreignKey`). Repository also does not support direct sorting, fuzzy matching, or `min`/`max` on enum columns (exact equality, `groupBy`, and `count` are supported).
- **Member evolution rules**: When updating `values` via `alterField`, **only adding members or reordering existing members is allowed**—deleting or renaming existing members directly is forbidden. If a newly added member exceeds the current column `length`, you must widen `length` explicitly in the same call. Plain `alterField` cannot convert directly between `enum` and other types; write an explicit data migration instead.

### Boolean and date/time types

#### `boolean(name, options?)`

```ts
collection.boolean(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

Boolean field, best paired with `.notNull().defaultTo(false)`. Repository strictly expects JavaScript `true` or `false` (and `null` for nullable columns) and does not implicitly coerce `1`, `0`, or `'true'`.

#### `date`, `time`, `datetime`, and `datetimeTz`

```ts
collection.date(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.time(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.datetime(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.datetimeTz(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

The four temporal types have strictly distinct semantics, and temporal columns created by Builder uniformly use **millisecond precision (`fractionalSecondsPrecision = 3`)**:

| Type | Business semantics | Canonical output format | Typical uses |
| --- | --- | --- | --- |
| `date` | Calendar date only (no time, no time zone) | `YYYY-MM-DD` | Birthdays, billing dates, shipment dates |
| `time` | Time of day only (no date, no time zone) | `HH:mm:ss.SSS` | Business hours, shift start times |
| `datetime` | Local calendar date and time (no time zone) | `YYYY-MM-DDTHH:mm:ss.SSS` | Appointments, local event start times |
| `datetimeTz` | Exact instant (normalized to UTC) | `YYYY-MM-DDTHH:mm:ss.SSSZ` | `createdAt`, `paidAt`, log event timestamps |

Cross-database boundaries:

- **Oracle restriction**: Oracle does not allow `TIMESTAMP WITH TIME ZONE` columns in primary keys or unique constraints; declaring a primary key or unique constraint on a `datetimeTz` column in `createCollection` throws before DDL runs.
- **Relation join key restriction**: V1 Repository does not allow any of the four temporal types as a relation's `sourceKey`, `targetKey`, or associated `foreignKey`.
- **Year range**: V1 accepts years `1000–9999` and rejects leap seconds or more than 3 fractional second digits.

### JSON, binary, UUID, and native types

#### `json(name, options?)`

```ts
collection.json(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

Structured JSON document field, suited for non-relational extension attributes and configuration snapshots; do not use JSON to simulate multi-table relations.

- Cross-database defaults: Supports passing objects or arrays to `defaultTo({ theme: 'light' })`, which are decoded back to JSON values during resolution (the raw SQL default expression stays in `field.db.defaultExpression`). **OceanBase does not support default values on JSON columns**; the default is skipped at compile time with a warning.
- Oracle alter note: Creating a `json` column generates `VARCHAR2(4000) CHECK (col IS JSON)`; when altering the column, the driver automatically omits the duplicate `IS JSON` check to avoid `ORA-40664`, while preserving the existing check constraint.

#### `blob(name, options?)`

```ts
collection.blob(
  name: string,
  options?: Partial<FieldDefinition> & { length?: number },
): FieldDefinitionBuilder
```

Small binary data (mapped to underlying `binary` columns). For large files such as images, attachments, and export bundles, use [File storage](../server/file-storage.md) instead of storing them directly in the database.

#### `uuid(name, options?)`

```ts
collection.uuid(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

UUID identifier field, commonly used for distributed primary keys or external idempotency keys:

```ts
collection.uuid('id').primary().notNull();
```

#### `native(name, nativeType, options?)`

```ts
collection.native(
  name: string,
  nativeType: string,
  options?: Partial<FieldDefinition>,
): FieldDefinitionBuilder
```

Directly declares a target database's native SQL column type. Use only when the target dialect is fixed and no portable type can express the column:

```ts
// PostgreSQL only
collection.native('clientIp', 'inet').nullable();
collection.native('payload', 'jsonb').notNull();
```

On dialects without `nativeTypes` capability (such as SQLite), `native()` emits an `UNSUPPORTED_NATIVE_TYPE` warning and automatically downgrades to `options.type` (or `text` if unspecified); enabling `strict: true` blocks execution.

### Cross-database physical type mapping

The table below shows the actual physical column types compiled by Builder across all 5 open-source dialects and 3 commercial dialects (KingbaseES aligns with PostgreSQL; OceanBase aligns with MySQL):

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

---

## Fluent field modifiers

Every scalar field entry method returns a `FieldDefinitionBuilder`, supporting the following 13 fluent modifiers:

### Primary key, auto-increment, and unsigned

| Method | Signature | Description |
| --- | --- | --- |
| `primary` | `primary(options?: { name?: string; deferrable?: Deferrable; db?: DialectOptions })` | Declares a single-column primary key and registers a table-level primary key constraint; for composite primary keys, use table-level `collection.primary([...])` |
| `autoIncrement` | `autoIncrement()` | Marks the column as auto-incrementing; pair with `bigInt('id').primary().autoIncrement()` for a 64-bit auto-increment primary key |
| `unsigned` | `unsigned()` | Marks an unsigned numeric column. When targeting MySQL / OceanBase, always add `.unsigned()` to integer foreign key columns referencing an `increments()` primary key (which defaults to `int unsigned`), or foreign key creation fails with an incompatible type error |

### Nullability and defaults

| Method | Signature | Description |
| --- | --- | --- |
| `notNull` | `notNull()` | Marks the column `NOT NULL` (`nullable: false`). When adding a non-null column to a table with existing rows, add it as nullable first, backfill existing rows, then alter it to non-null |
| `nullable` | `nullable()` | Explicitly allows `NULL` (`nullable: true`) |
| `defaultTo` | `defaultTo(value: unknown)` | Sets the physical database default value (accepts scalar values; `json()` accepts objects/arrays; Dameng automatically normalizes boolean defaults to `1`/`0`) |

### Uniqueness, indexes, and physical-only foreign keys

| Method | Signature | Description |
| --- | --- | --- |
| `unique` | `unique(options?: Omit<UniqueConstraintDefinition, 'type' \| 'fields'>)` | Marks the column unique and registers a matching constraint, supporting full options including `name`, `mode`, `deferrable`, `indexType`, and `predicate` |
| `index` | `index(options?: Omit<IndexDefinition, 'fields'>)` | Creates a single-column query index supporting `name`, `type`, `predicate`, `order`, and `db` |
| `references` | `references(ref: { collection: string; field?: string; fields?: string[] })` | **Creates only a physical database foreign key constraint without generating Collection relation metadata**. Must explicitly pass `field` or `fields`; calling it on a relation field (`RelationFieldBuilder`) throws immediately |

```ts
// Use references() when you need only a physical foreign key without Repository include relations
collection
  .integer('tenantId')
  .unsigned()
  .notNull()
  .references({ collection: 'tenants', field: 'id' });
```

### Metadata and database options

| Method | Signature | Layer | Description |
| --- | --- | --- | --- |
| `title` | `title(title: string)` | Supplemental metadata | Application-level field display title; does not write a database comment |
| `description` | `description(description: string)` | Supplemental metadata | Application-level field description |
| `dbComment` | `dbComment(comment: string)` | Physical DDL | Writes a physical database column comment (equivalent to `db({ comment })`); dialects without comment support (such as SQLite) skip it and emit `UNSUPPORTED_COMMENT` |
| `db` | `db(options: DbOptions)` | Physical DDL | Merges dialect extension options `{ schema?, comment?, nativeType?, [dialect]: unknown }` |

```ts
collection
  .string('orderNo', { length: 64 })
  .notNull()
  .unique({ name: 'uk_orders_order_no' })
  .title('Order Number')
  .description('Globally unique business order number')
  .dbComment('Unique order number');
```

---

## Table-level constraints and indexes

Use **constraints** (`primary`, `unique`, `foreignKey`) for data integrity and **indexes** (`index`) for query performance. Always pass an explicit `name` for key constraints and indexes in production migrations to make rollbacks, drops, and audits predictable.

### Primary key constraints

```ts
collection.primary(
  fields: string | string[],
  options?: {
    name?: string;
    deferrable?: boolean | 'immediate' | 'deferred';
    db?: DialectOptions;
  },
): this
```

Defines a single-column or composite primary key:

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('productId').unsigned().notNull();
  collection.integer('quantity').notNull().defaultTo(1);

  collection.primary(['orderId', 'productId'], {
    name: 'pk_order_items_order_product',
  });
});
```

`deferrable` mapping rules: `true` maps to `'deferred'`, `false` maps to `'not deferrable'`, or pass `'immediate'` / `'deferred'` directly. Dialects that do not support deferrable constraints downgrade to a standard constraint and emit `UNSUPPORTED_DEFERRABLE_CONSTRAINT`.

### Unique constraints and partial unique indexes

```ts
collection.unique(
  fields: string | string[],
  options?: {
    name?: string;
    mode?: 'auto' | 'constraint' | 'index';
    deferrable?: boolean | 'immediate' | 'deferred';
    indexType?: string;
    predicate?: FilterExpression;
    db?: DialectOptions;
  },
): this
```

| Option | Description |
| --- | --- |
| `name` | Constraint or unique index name; derived automatically by the naming strategy when omitted |
| `mode` | `'constraint'` forces a table-level unique constraint; `'auto'` and `'index'` let the underlying adapter decide |
| `deferrable` | Whether enforcement is deferred (supported only on PostgreSQL, KingbaseES, and Oracle) |
| `indexType` | Storage-engine index type (forwarded to underlying `storageEngineIndexType`) |
| `predicate` | Filter condition for a partial unique index (logical field names and operator expressions). Effective only on dialects with `partialIndexes: true` (SQLite, PostgreSQL, KingbaseES, SQL Server); unsupported dialects (such as MySQL and Oracle) skip the entire constraint and emit `UNSUPPORTED_PARTIAL_UNIQUE_CONSTRAINT` (`severity: 'unsafe'`) |

Example (standard composite unique constraint and partial unique index):

```ts
// Composite unique constraint
collection.unique(['orderId', 'lineNo'], {
  name: 'uk_order_items_order_line',
});

// Partial unique index: enforce unique email only for non-deleted records (requires partialIndexes capability)
collection.unique(['email'], {
  name: 'uk_users_active_email',
  predicate: { deletedAt: { $is: null } },
});
```

`predicate` supports the same filter operators as structured views: direct equality `{ status: 'active' }`, plus `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$notNull`, and `$is` (passing `null` compiles to `IS NULL`).

### Physical foreign key constraints

```ts
collection.foreignKey(
  fields: string | string[],
  options: {
    references: {
      collection: string;
      fields: string[];
    };
    name?: string;
    onDelete?: 'cascade' | 'restrict' | 'set null' | 'set default' | 'no action';
    onUpdate?: 'cascade' | 'restrict' | 'set null' | 'set default' | 'no action';
    deferrable?: boolean | 'immediate' | 'deferred';
    db?: DialectOptions;
  },
): this
```

```ts
collection.foreignKey('orderId', {
  references: { collection: 'orders', fields: ['id'] },
  name: 'fk_order_items_order',
  onDelete: 'cascade',
  onUpdate: 'no action',
});
```

Important notes:

- `references.fields` is **required**, and its field count must strictly match the local `fields` count, otherwise compilation throws immediately.
- Write logical names for all Collection and field names; the compiler resolves physical table and column names using the target Collection's effective naming.
- **Cross-dialect referential action differences**:
  - **Oracle**: Does not support `ON UPDATE` on foreign keys (the setting is silently ignored); `ON DELETE` emits only `'cascade'` and `'set null'`.
  - **SQL Server and Dameng**: Do not support the `RESTRICT` keyword; the driver automatically maps `'restrict'` to `'NO ACTION'`.
  - **MySQL / OceanBase**: The integer width and `unsigned` attribute of the foreign key column must match those of the referenced primary key column.

### Check constraints and current boundaries

`CheckConstraintDefinition` (`{ type: 'check', name?, expression, db? }`) can be declared via Object DSL or `builder.addConstraint()`, but **`KnexSchemaAdapter` does not currently compile it to SQL**:

- During execution, it emits `UNSUPPORTED_CHECK_CONSTRAINT` (`fallback: 'skip'`, `severity: 'unsafe'`) and skips the constraint.
- Enabling `strict: true` blocks execution.

Prefer placing business domain checks in application services, Zod schemas, or `enum()` fields. If a database-level `CHECK` constraint is genuinely required, add it carefully using raw SQL in a migration targeting a known dialect.

### Query indexes and partial indexes

```ts
collection.index(
  fields: string | string[],
  options?: {
    name?: string;
    type?: string;
    predicate?: FilterExpression;
    order?: Record<string, 'asc' | 'desc'>;
    db?: DialectOptions;
  },
): this
```

```ts
// Composite index
collection.index(['status', 'createdAt'], {
  name: 'idx_orders_status_created_at',
});

// Partial index (index only open orders)
collection.index(['createdAt'], {
  name: 'idx_orders_open_created_at',
  predicate: { status: { $ne: 'closed' } },
});
```

Index compilation and deduplication rules:

- **Partial index downgrade**: Unlike partial unique constraints, a `predicate` on a regular `index` **downgrades to a full-table index** on dialects without `partialIndexes` (such as MySQL and Oracle) and emits `UNSUPPORTED_PARTIAL_INDEX` (`severity: 'warning'`).
- **Automatic deduplication and conflict detection**: The compiler first reserves names used by the table's primary key and unique constraints. If an index shares the same name and has an identical definition, it is deduplicated automatically (preventing conflicts with indexes PostgreSQL auto-creates for constraints); if it shares a name with different columns, expressions, or predicates, a name-conflict error is thrown immediately.

---

## Relation fields

Relation fields register business associations between Collections in supplemental metadata for use by [Reading and writing with Repository](repositories.md) relation reads (`include`), relation filtering, and nested relation writes. **No relation key has a default or is inferred from field names or primary keys**—all required keys must be declared explicitly.

### Behavior and required-key matrix for the four relation types

| Relation type | Required keys (all logical names) | Creates local column | Default index | Default physical FK | Writes metadata |
| --- | --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey`, `targetKey` | Yes, unless a scalar field with the same name was already declared | Yes (disable with `.index(false)` or `{ index: false }`) | No (requires explicit `.constraints(true)`) | Yes |
| `hasOne` | `sourceKey`, `foreignKey` | No | No | No | Yes |
| `hasMany` | `sourceKey`, `foreignKey` | No | No | No | Yes |
| `belongsToMany` | `sourceKey`, `targetKey`, `through`, `foreignKey`, `otherKey` | No | No | No | Yes |

Logical scope of each key:

| Parameter | Owning Collection |
| --- | --- |
| `target` | Logical name of the target Collection |
| `through` | Logical name of the many-to-many join Collection |
| `belongsTo.foreignKey` | Local foreign key field on the **current** Collection |
| `hasOne.foreignKey` / `hasMany.foreignKey` | Field on the **target** Collection pointing back to the current Collection |
| `belongsToMany.foreignKey` | Field on the **join** Collection pointing to the source Collection |
| `belongsToMany.otherKey` | Field on the **join** Collection pointing to the target Collection |
| `sourceKey` | Matching field on the current (source) Collection |
| `targetKey` | Matching field on the target Collection |

### belongsTo

**Recommended approach: declare the scalar foreign key column explicitly first, then bind it with `belongsTo`**, giving you full control over column type, length, nullability, default value, and `unsigned`:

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

If you prefer not to declare the scalar column up front and want `belongsTo` to create the local foreign key column automatically, you **must explicitly call `.foreignKeyType(...)`** (it no longer defaults to `bigInt`); the generated column defaults to nullable:

```ts
collection
  .belongsTo('customer', 'customers')
  .foreignKey('customerId')
  .targetKey('id')
  .foreignKeyType('integer')
  .unsigned()
  .notNull()
  .constraints(true);
```

### hasOne and hasMany

`hasOne` and `hasMany` are inverse relations that write relation metadata only and create no columns or constraints on the current table. `foreignKey` refers to the logical field name on the **target table**:

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection
    .hasOne('profile', 'customerProfiles')
    .sourceKey('id')
    .foreignKey('customerId');

  collection
    .hasMany('orders', 'orders')
    .sourceKey('id')
    .foreignKey('customerId');
});
```

### belongsToMany

`belongsToMany` does not automatically create a join table. Explicitly create the join table Collection first (preferably with a unique constraint on the key pair), then declare the many-to-many relation:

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

### Relation fluent methods and validation rules

Dedicated fluent methods on `RelationFieldBuilder`:

| Method | Signature | Applicable relations | Description |
| --- | --- | --- | --- |
| `target` | `target(target: string)` | All | Sets or overrides the logical name of the target Collection |
| `sourceKey` | `sourceKey(key: string)` | `hasOne`, `hasMany`, `belongsToMany` | Logical key on the source Collection |
| `targetKey` | `targetKey(key: string)` | `belongsTo`, `belongsToMany` | Logical key on the target Collection |
| `foreignKey` | `foreignKey(key: string)` | All | See the key scope table above |
| `foreignKeyType` | `foreignKeyType(type: FieldType)` | `belongsTo` | Required scalar type when auto-creating the local foreign key column |
| `otherKey` | `otherKey(key: string)` | `belongsToMany` | Field on the join table pointing to the target Collection |
| `through` | `through(collection: string)` | `belongsToMany` | Logical name of the join Collection |
| `constraints` | `constraints(value = true)` | `belongsTo` | Generates a physical foreign key constraint when set to `true` |
| `onDelete` / `onUpdate` | `onDelete(action)` / `onUpdate(action)` | `belongsTo` (with `constraints(true)`) | Physical foreign key referential actions |

It also inherits `notNull()`, `nullable()`, `defaultTo()`, `unsigned()`, `index()`, `unique()`, `title()`, `description()`, `dbComment()`, and `db()` (for `belongsTo` auto-created columns or supplemental metadata). Note that calling `references()` on a relation field throws immediately.

**Relation key type validation (`connection.collections.validateRelations()`)**:

- Keys on both sides of a join must belong to the same type family: numeric family (`increments`, `integer`, `bigInt`, `float`, `double`, `decimal`) or string family (`string`, `char`, `text`, `uuid`); `native` types bypass family checks.
- V1 forbids using `enum` or temporal fields (`date`, `time`, `datetime`, `datetimeTz`) as relation join keys.

---

## Views and materialized views

`CollectionBuilder` can map database views and materialized views into resolvable Collections (with `kind` set to `'view'` and `'materializedView'` respectively).

### Creating and replacing views

```ts
builder.createViewCollection(name: string, input: ViewCollectionInput, options?: BuilderExecOptions): Promise<BuilderResult>
builder.replaceViewCollection(name: string, input: ViewCollectionInput, options?: BuilderExecOptions): Promise<BuilderResult>
```

Example:

```ts
await builder.createViewCollection('paidOrders', (view) => {
  view.title('Paid Orders');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query
      .from('orders')
      .select('id', 'orderNo', 'amount')
      .where('status', '=', 'paid'),
  );
});

// Update the view definition
await builder.replaceViewCollection('paidOrders', (view) => {
  view.integer('id');
  view.string('orderNo');
  view.as((query) =>
    query
      .from('orders')
      .select('id', 'orderNo')
      .where('amount', '>=', 100),
  );
});
```

### Structured queries and raw SQL

`ViewCollectionDefinitionBuilder` extends `CollectionDefinitionBuilder` with 3 view-specific methods:

| Method | Signature | Description |
| --- | --- | --- |
| `as` | `as(query: QueryViewDefinition \| ((q: ViewQueryBuilder) => ViewQueryBuilder))` | **Recommended**. Compiles logical table and field names into physical names using the source Collection's effective naming |
| `asRaw` | `asRaw(sql: string, bindings?: unknown[])` | Passes dialect-native SQL and bound parameters. Use only when the structured DSL cannot express the query (such as multi-table joins or window functions) and the target dialect is fixed |
| `refresh` | `refresh(options: { strategy?: 'manual' \| 'scheduled' })` | Declares materialized view refresh-strategy metadata |

`ViewQueryBuilder` is intentionally kept concise, supporting three methods for single-source queries:

- `from(collection)`: Logical name of the source Collection.
- `select(...fields)`: Logical field names to project from the source.
- `where(field, operator, value)`: Supports `'='`, `'!='`, `'<>'`, `'>'`, `'>='`, `'<'`, and `'<='` (passing an object `filter` via `QueryViewDefinition` also supports `$notNull` and `{ $is: null }`).

Example using a raw SQL view:

```ts
await builder.createViewCollection('customerOrderTotals', (view) => {
  view.integer('customerId');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.asRaw(
    'select customer_id, sum(amount) as total_amount from orders where status = ? group by customer_id',
    ['paid'],
  );
});
```

### Creating and refreshing materialized views

```ts
builder.createMaterializedViewCollection(
  name: string,
  input: MaterializedViewCollectionInput,
  options?: BuilderExecOptions,
): Promise<BuilderResult>

builder.refreshMaterializedViewCollection(
  name: string,
  options?: BuilderExecOptions & { concurrently?: boolean },
): Promise<BuilderResult>
```

```ts
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw(
    'select sale_date, sum(amount) as total_amount from orders group by sale_date',
  );
});

// Refresh materialized view (concurrently: true is supported on PostgreSQL / KingbaseES when a unique index exists)
await builder.refreshMaterializedViewCollection('dailySales', {
  concurrently: true,
});
```

### View operation limitations

- **Materialized view dialect support**: Only PostgreSQL, KingbaseES, and Oracle declare support for `materializedViews` and `refreshMaterializedViews`. SQLite, MySQL, SQL Server, Dameng, and OceanBase skip the operation and emit `UNSUPPORTED_MATERIALIZED_VIEW` or `UNSUPPORTED_REFRESH_MATERIALIZED_VIEW` (`severity: 'unsafe'`).
- **Renaming not supported**: Calling `renameCollection()` on a view or materialized view throws `COLLECTION_RENAME_UNSUPPORTED_KIND`.
- **Raw views block renaming other tables**: Whenever any `asRaw` view exists in the database, `renameCollection()` conservatively refuses to rename other tables because SQL dependencies cannot be analyzed reliably.
- **Dropping views**: `CollectionBuilder` does not currently provide a standalone `dropViewCollection()`, and `dropCollection()` compiles to `DROP TABLE`. To drop a view or materialized view in a migration, use the migration context's underlying client for the target dialect to run `DROP VIEW` or `DROP MATERIALIZED VIEW`, and clean up the corresponding metadata.
- **Writability**: Whether a view is read-only or writable is controlled by the database engine and upper-layer authorization policies, not stored in Collection metadata.

---

## Cross-database capability matrix and fallback control

At runtime, inspect `connection.dialect` and `connection.capabilities` to check the current connection's 10 schema capability flags:

```ts
const connection = database.connection('main');
console.log(connection.dialect, connection.capabilities);
```

### 8-dialect capability matrix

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

### Capability warnings and strict mode

Builder follows a **warning-first** strategy by default: during planning, unsupported features are handled according to dialect capabilities and detailed in `BuilderResult.warnings`.

| Warning code | Capability | Default fallback (`fallback`) | Severity (`severity`) | Actual behavior |
| --- | --- | --- | --- | --- |
| `UNSUPPORTED_COMMENT` | `comments` | `skip` | `warning` | Omits physical table/column comments and continues execution |
| `UNSUPPORTED_DEFERRABLE_CONSTRAINT` | `deferrableConstraints` | `downgrade` | `warning` | Drops the deferrable attribute and creates a standard constraint |
| `UNSUPPORTED_PARTIAL_INDEX` | `partialIndexes` | `downgrade` | `warning` | Drops `predicate` and creates a full-table regular index |
| `UNSUPPORTED_NATIVE_TYPE` | `nativeTypes` | `downgrade` | `warning` | Drops `nativeType` and downgrades to the portable type (defaults to `text`) |
| `UNSUPPORTED_REPLACE_VIEW` | `replaceView` | `downgrade` | `warning` | Downgrades to a plain `CREATE VIEW` |
| `UNSUPPORTED_SCHEMA` | `schemas` | `ignore` | `warning` for `public`, `unsafe` otherwise | Ignores the `db.schema` setting |
| `UNSUPPORTED_PARTIAL_UNIQUE_CONSTRAINT` | `partialIndexes` | `skip` | `unsafe` | No safe downgrade; skips the unique constraint |
| `UNSUPPORTED_FOREIGN_KEY` | `foreignKeys` | `skip` | `unsafe` | Skips the foreign key constraint |
| `UNSUPPORTED_CHECK_CONSTRAINT` | `checkConstraints` | `skip` | `unsafe` | Not compiled by the current Adapter; skips the check constraint |
| `UNSUPPORTED_VIEW` | `views` | `skip` | `unsafe` | Skips view creation |
| `UNSUPPORTED_MATERIALIZED_VIEW` | `materializedViews` | `skip` | `unsafe` | Skips materialized view creation |
| `UNSUPPORTED_REFRESH_MATERIALIZED_VIEW` | `refreshMaterializedViews` | `skip` | `unsafe` | Skips materialized view refresh |

In migrations, CI, and production changes, pass `{ strict: true }` to throw `UnsupportedCapabilityError` immediately on any warning during real execution and prevent silent downgrades. To review all warnings before deciding whether to proceed, preview first with `{ dryRun: true, previewSql: true, strict: true }`.

---

## Runtime inspection, metadata maintenance, and cache commands

In server business logic or tooling, choose among three read-only / metadata handles on the connection according to the layer you need (none of them executes DDL):

| Handle | Name space | Modifies physical schema | Core purpose |
| --- | --- | --- | --- |
| `connection.collections` | Logical name | No | Reads merged `CollectionDefinition` (physical schema + metadata), manages cache, and runs health diagnostics |
| `connection.collectionMetadata` | Logical name | No | Reads and writes supplemental metadata (`title`, `description`, logical type supplements, optimistic locking, relations) with optimistic concurrency version checks |
| `connection.schemaInspector` | Physical name | No | Read-only direct introspection of physical database schemas, tables, columns, constraints, indexes, and inspection completeness |

The restricted `connection` inside Migration and Seed contexts intentionally omits `collections` and `collectionMetadata` so historical tasks remain self-contained.

### connection.collections

Resolve `databaseManagerToken` from the container to access it (`database.collections(name?)` is equivalent to `database.connection(name?).collections`):

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const collections = db.connection('main').collections;

const orders = await collections.get('orders');
const diagnosis = await collections.diagnose();
```

Complete method reference:

| Method | Return type | Description |
| --- | --- | --- |
| `get(name)` | `Promise<CollectionDefinition \| undefined>` | Resolves a complete Collection by logical name (deep clone); returns `undefined` if the physical table does not exist |
| `getResolution(name)` | `Promise<CollectionResolutionResult \| undefined>` | Returns `{ collection, inspection, warnings }` to inspect physical introspection completeness or JSON default parsing warnings |
| `getPhysical(name)` | `Promise<PhysicalCollectionSchema \| undefined>` | Resolves the `PhysicalCollectionSchema` of the corresponding physical table by logical name |
| `list(options?)` | `Promise<CollectionSummaryPage>` | Paginates lightweight summaries (`name`, `tableName`, `schema`, `kind`, `title`, `description`) without resolving full column structures |
| `scan(options?)` | `AsyncIterable<CollectionDefinition>` | Streams all complete `CollectionDefinition` entries page by page using `pageSize` |
| `invalidate(name?)` | `void` | Clears resolution cache for one or all Collections without querying the database immediately |
| `refresh(name)` | `Promise<CollectionDefinition \| undefined>` | Immediately invalidates and re-resolves a Collection; equivalent to `invalidate(name)` followed by `get(name)` |
| `validateRelations(name?)` | `Promise<void>` | Validates a single reachable relation graph or all relations in the database (existence of target/join tables, key existence, type-family compatibility, exclusion of `enum`), throwing `CollectionRelationValidationError` on failure |
| `diagnose()` | `Promise<CollectionDiagnosis>` | Read-only comparison of all stored metadata records against physical tables, detecting orphaned metadata (`COLLECTION_TABLE_MISSING`, `orphaned: true`) and column/type drift issues |

Builder, Migration, and Metadata Service automatically invalidate connection-level caches after successful updates; call `refresh()` or `invalidate()` manually only after external tools modify database structure directly.

### connection.collectionMetadata

Maintains supplemental metadata without altering physical table structure. Every write method supports Compare-And-Swap concurrency control via `{ expectedRevision }` (throwing `CollectionMetadataConflictError` on revision mismatch) and automatically invalidates the affected Collection's resolution cache:

| Method / Property | Description |
| --- | --- |
| `capabilities` | Reads the underlying store's `writable` and concurrency capabilities |
| `get(name)` | Reads the stored `{ document, revision }` |
| `updateCollection(name, patch, options?)` | Partially updates Collection-level `naming`, `title`, `description`, and `optimisticLock` (pass `null` on a field to clear it) |
| `updateField(collection, field, patch, options?)` | Partially updates field supplemental metadata `type`, `values`, `title`, and `description` (pass `type: null` to restore the physically introspected type; validates compatibility with the physical column before writing) |
| `removeField(collection, field, options?)` | Removes supplemental metadata for the specified field or relation |
| `setRelation(collection, name, relation, options?)` | Adds or replaces a relation metadata entry |
| `removeRelation(collection, name, options?)` | Removes a relation metadata entry |
| `replaceDocument(document, options?)` | Validates and replaces the entire normalized `CollectionMetadataDocument` (automatically deletes the record when the document is empty) |
| `removeDocument(name, options?)` | Deletes the entire supplemental metadata document for a Collection |

```ts
const metadata = db.connection('main').collectionMetadata;
const current = await metadata.get('orders');

await metadata.updateCollection(
  'orders',
  { title: 'Sales Orders' },
  { expectedRevision: current?.revision ?? null },
);

// Supplement boolean semantics on an external or legacy integer column (no DDL executed)
await metadata.updateField('legacyFlags', 'enabled', { type: 'boolean' });
```

### connection.schemaInspector

Performs read-only introspection directly on the underlying database by **physical table name and physical schema**, without reading supplemental metadata or applying naming conversion:

| Method | Description |
| --- | --- |
| `listSchemas()` | Lists physical schemas visible to the current connection along with the default schema flag |
| `getPhysicalCollection({ tableName, schema? })` | Reads columns, primary key, unique constraints, indexes, foreign keys, check constraints, and the `inspection` completeness report for a single physical table or view |
| `listPhysicalCollections(options?)` | Paginates physical object summaries filtered by `schemas`, `tableNamePrefixes`, `kinds`, `limit`, and `cursor` |
| `scanPhysicalCollections(options?)` | Streams full structures of all physical objects page by page |

```ts
const inspector = db.connection('main').schemaInspector;
const physical = await inspector.getPhysicalCollection({
  schema: 'public',
  tableName: 'orders',
});

console.log(physical?.columns, physical?.inspection.aspects);
```

Because dialects expose different structural metadata during introspection, `physical.inspection.aspects` explicitly reports whether `columns`, `primaryKey`, `uniqueConstraints`, `indexes`, `foreignKeys`, `checkConstraints`, `comments`, and `viewDefinition` are `'complete'`, `'partial'`, or `'unsupported'`. Do not mistake `'unsupported'` for "the constraint does not exist in the database."

### The collections cache directory and CLI commands

After `pnpm nocobase db apply` changes schema on a managed connection, NocoBase automatically refreshes the cache files under `database/<connection>/collections/` (`collection.json`, `metadata.json`, `schema.json`, and the connection manifest). These files are generated artifacts and should not be edited manually.

Common inspection and diagnostic commands:

```bash
# Verify that the local collections cache matches the current database
pnpm nocobase collections generate --connection main --check

# Regenerate the local collections cache
pnpm nocobase collections generate --connection main

# Diagnose Collection resolution, naming conflicts, orphaned metadata, and relation definitions
pnpm nocobase collections doctor --connection main
```

## Next steps

- [Tables and migrations](migrations.md): organize Collection creation, alterations, and data backfills into tracked migrations
- [Reading and writing with Repository](repositories.md): perform business CRUD and authorization filtering using defined Collections, enums, temporal fields, and relations
- [Database connections and dialects](connections-and-dialects.md): configure all 8 database drivers, connection parameters, and version compatibility requirements
- [Connecting external databases](external-databases.md): configure naming mappings and handwritten metadata for existing external databases
