---
title: Database migrations
metaDescription: "Write and run database migrations in NocoBase 3: directory layout and defineMigration, safe schema alterations and historical data backfills, CLI operations and configuration, checksums and concurrency locks, and closed-loop up/down testing."
---

In NocoBase 3, **Migrations** handle persistent schema evolution and upgrade-time historical data backfills. Each schema change corresponds to an immutable migration file executed in name order and recorded in a history table.

Before getting started, review the related guides by responsibility:

- Complete declaration syntax for fields, indexes, constraints, relations, and views: [Collections and fields](collections.md).
- Installation-time default records and development demo data: [Seeds and sample data](seeds.md).
- Low-level query builder used for batch backfills inside migrations: [Low-level queries with Query](query.md).
- Multi-connection setups and external read-only databases: [Connecting external databases](external-databases.md).

## Writing your first migration

### Directory layout and core conventions

Application migrations are organized in per-connection directories for managed database connections, with `main` as the default connection:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # Collection cache generated automatically after migrations (already in .gitignore)
```

> Directory names must match managed connection names configured in `server/config/database.ts`; creating a directory does not automatically register a connection. External connections marked `schemaManagement: 'external'` do not allow running migrations (`--all` skips them automatically). Keep `database/tsconfig.json` from the template so migration files stay included in typechecking.

Keep four core conventions in mind when authoring migrations:

- **Default export and exact name matching**: Every file must use `export default defineMigration({ ... })`. `name` must exactly match the filename without its extension, and `name` values across the application and all plugins on the same connection must be globally unique. Do not place helper utilities directly in the top level of `migrations/`.
- **Global ordering by name**: Migrations from the application and all enabled plugins on the same connection are merged and executed in lexicographical order by `name`, **regardless of plugin registration order**. Use a fixed-length timestamp prefix (such as `202612010001_<slug>`) to guarantee deterministic ordering.
- **Exactly one of `down` or `irreversible: true`**: Every migration must either provide a rollback function `down(context)` or explicitly declare `irreversible: true`; you cannot omit both or set both at the same time.
- **Executed files are immutable**: Once a migration is merged into the main branch or executed in a shared environment, do not edit its logic in place and do not insert an earlier timestamp out of order; always add a new migration with a later timestamp for subsequent changes.

### `defineMigration()` and options

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

All options supported by `defineMigration()`:

| Option | Required | Description |
| --- | --- | --- |
| `name` | Yes | Unique migration identifier; must exactly match the filename without its extension |
| `up` | Yes | Forward upgrade logic with signature `(ctx: MigrationContext) => Promise<void>` |
| `down` | Either `down` or `irreversible` | Rollback logic; when `down` is declared, `irreversible: true` must not be set |
| `irreversible` | Either `down` or `irreversible` | Set to `true` and omit `down` for irreversible data deletion or restructuring; rolling back a batch containing this migration fails and blocks execution |
| `transaction` | No (default `'auto'`) | Accepts `true`, `false`, or `'auto'`; explicitly set to `false` when running DDL statements that the database forbids inside transactions |
| `shouldRun` | No | Read-only precondition check for pending migrations; returning `false` skips execution without writing to the history table |

### `MigrationContext` capabilities and limits

`MigrationContext`, passed to `up()`, `down()`, and `shouldRun()`, provides the following restricted capabilities:

| Property | Description |
| --- | --- |
| `builder` | Sole entry point for all table creation, alteration, column drops, indexes, constraints, relations, and views |
| `query` | Default entry point for historical data backfills and batch transformations; follows connection naming rules without coupling to future Collection changes |
| `repository(name)` | Repository bound to the current migration connection; does not emit data change events. Use sparingly in `up()` only when `query` cannot express the write, and do not rely on it in `down()` |
| `connection` | Restricted connection object (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); does not expose `collections` |
| `config` | Read-only application configuration snapshot accessible via `config.get(key)` |
| `container` | Restricted service resolver **allowing only two infrastructure tokens**: `idGeneratorToken` (distributed primary key generation) and `secretsServiceToken` (re-wrapping ciphertext); resolving `databaseManagerToken` or any business service throws immediately |

## Common schema alteration and backfill patterns

### Adding, altering, and dropping columns and indexes

To add fields or indexes in subsequent iterations, create a new migration and call `builder.alterCollection()`:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### Adding non-null columns, backfilling data, and renaming fields

When adding a required (`notNull()`) column to a table that already contains rows, never add a non-null column without a default directly, and **do not** call `collection.string(...)` again after backfilling (that emits another `ADD COLUMN` and fails with a duplicate column error).

Follow the standard three-step pattern: **add the column as nullable first, backfill existing rows with `query`, then call `builder.alterField()` to tighten it to non-null with a default value**:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. Add the field as a nullable column first
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. Backfill the default value for existing rows
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. Switch to non-null and set a default with alterField (do not call collection.string again)
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

- **Field renaming**: `CollectionBuilder` has no standalone `renameField` method. To rename a column while preserving historical data, follow the same pattern: add the target nullable column, copy values from the old column to the new column, tighten to non-null with `alterField()` if needed, and drop the old column with `dropField()` (full-table updates without a `where` clause must explicitly chain `.allowAllRows()` on `query.updateTable()`). For irreversible data merges or column drops, set `irreversible: true` and omit `down()`.
- **Generating distributed primary keys**: When a backfill needs Snowflake IDs, obtain the generator from `container.resolve(idGeneratorToken)` (imported from `@nocobase/app-server/id-generator`).

### Choosing between `query` and `repository()`

| Dimension | `query` (recommended default) | `repository(name)` (use as needed) |
| --- | --- | --- |
| Long-term stability | Depends only on connection naming rules, not on future Collection definitions, keeping upgrade paths robust | Resolves fields and relations from runtime Collection definitions; future schema changes may diverge from old migration assumptions |
| Best suited for | Historical data backfills, status value conversions, batch cleanups, and cross-table updates | Cross-database value encoding/decoding (such as `json`, `boolean`, and date/time) or relation writes |
| Use in `down()` | Allowed | **Not recommended** (during rollback, current Collection definitions often no longer match historical state) |
| Data change events | Does not emit | **Also does not emit** (business listeners may not be started during migrations; see [Data change events](events.md)) |

### Non-transactional DDL and conditional skipping (`shouldRun`)

Some databases impose specific restrictions on DDL inside transactions:

- **Statements PostgreSQL forbids inside transactions**: For example, `CREATE INDEX CONCURRENTLY` and `ALTER TYPE ... ADD VALUE` must declare `transaction: false`.
- **Implicit commits in MySQL and Oracle**: Both databases implicitly commit the active transaction on most DDL statements; even when transactions are enabled, preceding DDL cannot roll back if a later step fails.

When writing a `transaction: false` or multi-step DDL migration, combine `IF NOT EXISTS` or `builder.getCollection()` state inspection so rerunning after an interruption stays safe:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

If a migration should run only when a specific condition holds, declare `shouldRun(context)`:

- Evaluated only for pending migrations before starting the `up` transaction; it must return a strict `boolean` and perform read-only checks only (do not write tables or alter schema).
- Returning `false` skips the migration **without writing to the history table or incrementing the batch number**, so it will be re-evaluated on the next run.
- `--dry-run` does not execute `shouldRun()` (so the migration still appears in the pending list), and `rollback` also ignores `shouldRun()`.

## CLI commands and configuration

### Common CLI commands

```bash
# 1. Validate configuration and preview pending tasks before release (--dry-run is strictly read-only: no lock, no table creation)
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. Apply pending migrations and required seeds on the default connection or all managed connections
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. Verify that the locally generated Collection cache matches the database
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

All database operational commands (`--connection <name>` and `--all` are mutually exclusive):

| Command | Purpose | Common flags |
| --- | --- | --- |
| `pnpm nocobase db apply` | Runs pending migrations and required seeds in order; validates driver dependencies for configured connections first | `--connection <name>`, `--all`, `--dry-run`, `--no-collections` |
| `pnpm nocobase db rollback` | Rolls back all migrations in the **latest batch**, executing `down()` in reverse order (there is no `--steps` flag) | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db redo` | Rolls back the latest migration batch, then re-runs pending migrations and seeds | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db repair` | Aligns drifted migration and seed history checksums to current source files **without executing migration code or altering schema** | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db reset` | Drops all managed schema objects (including history tables) on selected managed connections, then re-runs all migrations and seeds from an empty database | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db unlock` | Inspects and releases migration locks and seed locks; releases expired locks by default, and `--force` forcibly releases active locks | `--connection <name>`, `--all`, `--force` |

> In interactive terminals, `rollback`, `redo`, `repair`, and `reset` display affected connections and migration lists and prompt for confirmation; in non-interactive environments such as CI, omitting `--force` rejects execution immediately to prevent accidental changes.

### Checksum drift handling and rollback boundaries

When the source file of an already-executed migration changes, the next migration run reports checksum drift. Choose the right command for the scenario:

| Scenario | Recommended action | Actual effect |
| --- | --- | --- |
| Only code formatting, comments, or type imports changed, with **zero changes to schema or data semantics** | `pnpm nocobase db repair` | Inspect the list with `--dry-run` first, then align history checksums to current source hashes without running `up()` or `down()` |
| Revised the latest batch of migration logic on an **unmerged development branch** and need to rerun it | `pnpm nocobase db redo` | Rolls back the latest batch first, then re-runs migrations and pending seeds (already-recorded seeds do not rerun) |
| Migration **has already been merged into the main branch or run in a shared or production environment**, and further changes are needed | Add a new migration file + `pnpm nocobase db apply` | Keeps historical migrations immutable and evolves forward through a new migration |

Keep two boundaries in mind when using rollback and reset commands:

- **`db rollback` rolls back an entire batch together**: All migrations executed in a single `apply` run (including both application and plugin migrations in that batch) share one `batch` number and run `down()` together in reverse order. If any migration in the batch is missing its source, sets `irreversible: true`, or omits `down()`, the entire rollback aborts before executing any `down()`. Rollback does not rerun seeds.
- **`db reset` is for development and testing only**: It drops managed schema objects directly without calling `down()`. With `--all`, if a later connection fails, previously reset connections are not rolled back.

### Application configuration and dev/prod release practices

Configure migrations per connection under `database.connections.<name>.migrations` in `config.yml` (or `server/config/database.ts`):

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # Disable startup auto-run when multi-replica production releases run db apply explicitly in a pipeline
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # Non-default managed connections default to false; enable as needed
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

Common configuration options:

| Option | Default | Description |
| --- | --- | --- |
| `autoRun` | `true` for the default connection, `false` for others | Whether to run migrations automatically for this connection at startup |
| `directory` | `database/<connection>/migrations` | Custom migration directory path (resolved relative to the application root); mutually exclusive with `sources` |
| `sources` | Unset | Explicitly declares multiple migration sources; mutually exclusive with `directory` |
| `onChecksumMismatch` | `'warn'` | Policy when the source checksum of an executed migration changes (`'warn'` or `'error'`) |
| `onMissingSource` | `'warn'` | Policy when an executed migration for a participating package is missing its source file (`'warn'` or `'error'`) |
| `tableName` | `'__nocobase_migrations'` | Custom migration history table name |
| `lockTableName` | `'__nocobase_migration_lock'` | Custom migration concurrency lock table name |
| `packageName` | `name` in the application's `package.json` | Source package name recorded in the history table |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Allowed file extensions to load |

Startup behavior and release practices:

- **Execution order and plugin merging**: At startup, the default connection runs first, followed by remaining managed connections alphabetically by connection name. Within each connection, all pending migrations run before pending seeds, and migrations contributed by the application and plugins merge automatically.
- **Development mode and `collections/` cache**: Keeping `autoRun: true` on the default connection works out of the box locally. After `pnpm dev` or source-directory runs of `db apply`, `rollback`, `redo`, or `reset` alter schema, NocoBase automatically refreshes `database/<connection>/collections/` (pass `--no-collections` to skip).
- **Production releases**: For multi-replica deployments or change-controlled production environments, set `autoRun` to `false` and run `pnpm nocobase db apply --dry-run` and `pnpm nocobase db apply` explicitly in a pre-release pipeline stage. Built deployment directories (`dist/`) never write `collections/` cache files.

## Execution internals and concurrency safety

### History table and per-migration transactions

- **History table**: After each migration succeeds, the engine inserts a row into the default history table `__nocobase_migrations` in the same transaction, recording source package name, migration name, `batch` number, 64-character SHA-256 checksum, and execution duration. `batch` increments by 1 whenever at least one new migration executes.
- **Per-migration isolated transactions**: When `transaction` is `'auto'` (default) or `true`, each migration runs in its own isolated transaction so DDL and its history row commit or roll back together. If the second migration in a batch fails, the first migration's committed changes and history remain intact, the engine invalidates the schema cache automatically, and rerunning after a fix resumes from the second migration. With `transaction: false`, statements executed before a failure do not roll back automatically.

### Checksums, build artifacts, and downgrade protection

In source mode (`.ts`), SHA-256 is computed directly from the migration file contents. Built and published plugin packages emit `.manifest.json` in their build output directory to verify compiled artifact integrity before loading while comparing the original source hash against the history table, keeping checksums identical between development and production builds.

| Exception scenario | `'warn'` (default) | `'error'` | Non-bypassable hard blocks |
| --- | --- | --- | --- |
| Source checksum drift (`onChecksumMismatch`) | Logs a warning and continues | Throws and aborts, prompting confirmation and `db repair` | Under `'error'`, `rollback` blocks only drift within the target rollback batch |
| Missing source for an executed migration (`onMissingSource`) | Keeps history, logs a warning, and continues | Throws and aborts | 1. If a history record's timestamp prefix is **newer than the package's latest current source**, it always throws `The database is newer than the code` to block downgrades. 2. `rollback` always throws if any source file in the target batch is missing |

### Concurrency locks and troubleshooting

When multiple instances start simultaneously or release pipelines overlap, the engine uses the default lock table `__nocobase_migration_lock` to ensure only one migration runs at a time per connection: lock acquisition waits up to 30 seconds by default and refreshes heartbeats periodically while held; if the previous process is forcefully killed and heartbeats expire (about 30 seconds), the next run takes over the stale lock automatically.

To inspect lock status or clear a leftover lock manually:

```bash
# Inspect current lock status; releases expired locks automatically or reports active holders
pnpm nocobase db unlock --connection main

# Use --force only after confirming the original migration process has completely exited
pnpm nocobase db unlock --connection main --force
```

> Never run `db unlock --force` while another migration process is still running, or two processes may modify the same database concurrently.

To drive migrations programmatically in custom scripts or tests, use `database.createMigrator(options)` (or `createMigrator()`) to call `latest()`, `upTo()`, `rollback()`, `repair()`, `history()`, `lock()`, and `unlock()`, or call `validateMigrations()` to statically validate migration files without connecting to a database.

## Testing migrations

### Closed-loop up/down testing with `describeMigration()`

`describeMigration(name, options)` from `@nocobase/app-testing/server` automatically runs a 5-step closed-loop verification on an isolated test database:

1. Executes all prerequisite migrations ordered before `name`.
2. Captures a logical schema snapshot of all current physical tables and runs `before()` to insert pre-existing test data.
3. Executes target migration `name`, verifies metadata matches physical tables, and runs `up()` assertions.
4. Automatically rolls back the migration, asserts the physical schema snapshot matches step 2 exactly, and runs `down()` assertions.
5. Re-executes the target migration and reruns `up()` assertions to confirm replay stability.

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

For migrations declaring `irreversible: true`, pass `reversible: false` to skip rollback and replay. To trigger the same closed-loop verification manually inside a custom test case, call `await verifyMigration(name, options)`.

### Complex scenarios and multi-database verification

- To test multi-batch rollbacks, checksum repair, or lock contention, combine `createDatabaseTest()` and `expectCollection()` from `@nocobase/app-testing/server` with `validateMigrations()` and `database.createMigrator()` from `@nocobase/db`.
- `expectCollection(name)` asserts physical table structures through the logical model, abstracting away casing and naming differences across databases, and supports `toExist()`, `toHaveField()`, `toHaveIndex()`, `toHaveForeignKey()`, and `.not` negated assertions.
- Migration tests run on SQLite by default with no external service required; switch environment variables to run the exact same tests against PostgreSQL, MySQL, or other target databases:

```bash
# Run with default SQLite
pnpm test tests/database/migrations.test.ts

# Switch to a target database
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

For more test fixtures and isolation modes, see [Testing](../testing.md).

## Related documentation

- Define logical collections, field types, indexes, and relations: [Collections and fields](collections.md)
- Initialize required reference data and optional sample data idempotently: [Seeds and sample data](seeds.md)
- Transaction boundaries, unique constraints, and concurrency locks: [Transactions](transactions.md)
- Isolated database test fixtures and multi-dialect CI testing: [Testing](../testing.md)
