---
title: Database migrations
metaDescription: "Complete guide and reference for NocoBase 3 database migrations: directory layout, defineMigration and MigrationContext, safe schema changes and historical data backfills, app configuration and multi-connection auto-run, full db CLI commands, checksums and concurrency locks, programmatic Migrator API, and isolated testing."
---

In NocoBase 3, **Migrations** maintain persistent schema evolution and upgrade-time historical data backfills. Each schema change corresponds to an immutable migration file that runs in name order and is recorded in a history table.

Before getting started, check the related guides by responsibility:

- For complete declaration syntax for fields, indexes, constraints, relations, and views, see [Collections and fields](collections.md).
- For installation-time default records and development demo data, see [Seeds and sample data](seeds.md).
- For the cross-dialect query builder used for batch backfills inside migrations, see [Low-level queries with Query](query.md).
- For multi-connection setup and external read-only databases, see [Connecting external databases](external-databases.md).

---

## Directory conventions, naming, and loading rules

### Directory structure and multi-connection layout

Application migrations are organized into per-connection directories for managed database connections, with `main` as the default connection:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # Collection cache generated automatically after running migrations (already in .gitignore)
```

- **Connection name constraints**: Directory names correspond to managed connection names configured in `server/config/database.ts` and may only contain letters, digits, underscores, or hyphens (`/^[a-zA-Z0-9_-]+$/`). Creating a new directory does not automatically register a connection.
- **No migrations on external connections**: Connections with `schemaManagement: 'external'` are maintained by external systems and do not support migrations or seeds. Running migrations directly on an external connection throws `SchemaManagementNotAllowedError`; when using `--all`, external connections are marked as skipped.
- **Typecheck configuration**: Keep `database/tsconfig.json` from the template so migration files stay included in server-side typechecking.

### File validation, mutual exclusion constraints, and global ordering

When `loadMigrations()` loads migration directories, it enforces the following strict checks. Failing any check aborts immediately before opening a transaction:

| Validation item | Source rule | Common mistake |
| --- | --- | --- |
| Default scanned extensions | `.js`, `.mjs`, `.cjs`, `.ts`; dotfiles (such as `.manifest.json`) and `.d.ts` files are ignored automatically | Placing helper utility files directly at the top level of `migrations/` |
| Default export marker | Must `export default defineMigration({...})`; the loader verifies the internal Symbol marker | Exporting a plain object instead of the return value of `defineMigration()` |
| Filename matches `name` | `name` must be a non-empty string identical to the filename without its extension | Renaming a file and forgetting to update `name` to match |
| Global uniqueness | Across the same connection, merged `name` values from the application and all plugins must not duplicate | Two sources declaring a migration file with the same name |
| Mutual exclusion of `down` and `irreversible` | Must provide `down(context)` **or** set `irreversible: true`; **both cannot be omitted and both cannot be present at the same time** | Implementing `down()` while also setting `irreversible: true` |
| `transaction` value | Only `true`, `false`, `'auto'`, or omitted are allowed | Passing another string or object |

**Global execution order**: Migrations on the same connection from the application itself, named-connection contributions, and all enabled plugins are merged during loading and then sorted globally by `a.name.localeCompare(b.name)`. **Plugin registration order does not determine migration execution order**; `packageName` is used only for history-table attribution, warning messages, and missing-source downgrade checks. Use fixed-length timestamp prefixes (such as `202612010001_<slug>`) to keep ordering deterministic across sources.

### Immutability principle and legacy directory compatibility

- **Treat executed files as immutable**: Once a migration is merged into the main branch or executed in a shared environment, do not edit its logic in place and do not insert an earlier timestamp into existing history. Always express follow-up changes as a new migration file with a later timestamp.
- **Legacy directory layout compatibility**: For the default connection, if neither `directory` nor `sources` is explicitly configured and only the legacy `database/migrations/` path exists on disk, the application remains compatible with that path automatically. However, if **both legacy `database/migrations/` and new `database/<default>/migrations/` exist**, the planning phase fails immediately and requires configuring the directory explicitly or migrating out of the legacy directory.

---

## defineMigration() and MigrationContext

### Migration definition options

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  transaction: 'auto',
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

All fields supported by `MigrationDefinition`:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Unique migration identifier; must match the filename without its extension |
| `up` | `(ctx: MigrationContext) => Promise<void>` | Yes | Forward upgrade logic |
| `down` | `(ctx: MigrationContext) => Promise<void>` | Either `down` or `irreversible` | Rollback logic; when `down` is declared, `irreversible: true` must not be set |
| `irreversible` | `boolean` | Either `down` or `irreversible` | Set to `true` and omit `down` for irreversible data deletion or restructuring; rolling back to a batch containing this migration fails and blocks execution |
| `transaction` | `true \| false \| 'auto'` | No (default `'auto'`) | Controls whether this migration is wrapped in a per-migration transaction; set to `false` explicitly when running DDL statements that the database forbids inside transactions |
| `shouldRun` | `(ctx: MigrationContext) => boolean \| Promise<boolean>` | No | Evaluated only for pending migrations that have not been executed yet; returning `false` skips the migration without writing to the history table |

### MigrationContext properties and boundaries

`MigrationContext`, passed to `up(context)`, `down(context)`, and `shouldRun(context)`, provides the following restricted capabilities:

| Property | Type | Purpose and boundaries |
| --- | --- | --- |
| `builder` | `CollectionBuilder` | Sole entry point for creating or altering tables, dropping columns, and changing indexes, constraints, relations, and views |
| `query` | `QueryAdapter` | Default entry point for historical data backfills and batch transformations; follows connection naming rules without coupling to future Collection metadata |
| `repository(name)` | `(collection: string) => Repository` | Repository bound to the current migration connection; writes **do not emit** `onRepositoryMutation` events. Use sparingly in `up()` only when `query` cannot express the write, and do not rely on it in `down()` |
| `connection` | `MigrationConnection` | Restricted connection object exposing `name`, `driver`, `dialect`, `capabilities`, `client()`, and `notifySchemaChange()`; does not expose `collections` or `collectionMetadata` |
| `config` | `DatabaseTaskConfig` | Read-only application configuration snapshot (exposes only `config.get(key)` with dot-separated path semantics) |
| `container` | `ServiceResolver` | Restricted service resolver. In application mode, **only two allowlisted tokens may be resolved**; all other services are rejected |
| `parameters` | `Readonly<Record<string, string>> \| undefined` | Immutable target parameters declared on the migration source (included in the history identity hash) |
| `configuration` | `readonly Readonly<Record<string, unknown>>[] \| undefined` | Runtime applicability configuration declared on the migration source (excluded from history identity) |

**Application-level `container` two-token allowlist**: When the application runs migrations and seeds, it wraps the service container with `createTaskServiceResolver`, **allowing only two infrastructure tokens**:

- `idGeneratorToken` (from `@nocobase/app-server/id-generator`): Generates distributed primary keys during data backfills.
- `secretsServiceToken` (from `@nocobase/app-server/secrets`): Re-wraps ciphertext that carries associated data tied to a previous location when migrating fields or moving tables.

Calling `container.resolve(databaseManagerToken)` or resolving any business service inside a migration throws `Service "..." is not allowed in migrations or seeds.`, preventing migrations from bypassing the active transaction connection or depending on business services that have not finished booting.

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612020001_backfill_external_ids',
  async up({ container, query }) {
    const ids = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('externalId', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ externalId: String(ids.next()) })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### Transaction isolation, schema cache invalidation, and shouldRun() semantics

**Per-migration transactions and cache isolation**:

- **Each migration runs in its own transaction**: Whether `transaction` is `'auto'` (default) or `true`, the engine opens a separate `connection.transaction(..., { collectionCache: 'isolated' })` for **each individual** migration and executes `up()` together with the `__nocobase_migrations` insert (or `down()` together with the history deletion) inside that same transaction. When a batch contains multiple migrations and the second fails, the committed history and schema changes from the first remain intact, and the next run resumes from the second.
- **Cache invalidation after failure**: After a transaction rolls back and releases its pooled connection, the engine triggers an extra `connection.notifySchemaChange()` call so subsequent reads of Collection metadata and physical schema do not observe partial state.
- **Risks of `transaction: false`**: Skips `connection.transaction()` and wraps execution only with `connection.notifySchemaChange()`. If an error occurs midway, earlier committed DDL/DML statements do not roll back automatically and no history row is written, so a subsequent run will execute the file again. Every step must therefore be idempotent.

**Exact behavior of `shouldRun(context)`**:

- **Evaluation timing**: Evaluated only for pending migrations not yet recorded in the history table, **after acquiring the migration lock and before starting the `up` transaction**.
- **Return-value validation**: Must return a strict `boolean`; returning any non-boolean value throws an error and aborts.
- **Read-only constraint**: `shouldRun()` should perform read-only checks only (checking configuration, table existence, environment conditions, and so on) and must not write business data or alter schema.
- **Skip semantics**: When it returns `false`, the migration is recorded in `result.skipped`, **is not written to `__nocobase_migrations`, and does not increment `batch`**. It will be re-evaluated on the next migration run.
- **Two cases where it is not evaluated**: `--dry-run` only compares sources against the history table and **does not execute `shouldRun()`** (so a migration whose `shouldRun()` returns `false` still appears as pending in `--dry-run` output); `rollback()` also **ignores `shouldRun()`** and executes `down()` directly from history records.

---

## Common schema evolution and data backfill patterns

### Creating tables and adding, altering, or dropping columns

After creating a table, add nullable fields or indexes in follow-up iterations via a new migration calling `builder.alterCollection()` or single-operation shortcuts (such as `builder.dropField()` and `builder.addIndex()`):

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

### Adding non-null columns and backfilling historical data

When adding a required (`notNull()`) column to a table that already contains rows, never add a non-null column without a default directly while existing rows are present, and **do not** call `collection.string(...)` again after backfilling (that emits another `ADD COLUMN` statement and triggers a duplicate-column error).

The standard three-step pattern is: **first add a nullable column, then backfill existing rows with `query`, and finally call `alterField` to tighten it to non-null with a default value**:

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

**Field rename migrations**: `CollectionBuilder` does not have a standalone `renameField` method. To rename a column while preserving historical data, follow the same pattern: add the target nullable column, copy values from the old column to the new column in batches, tighten to non-null with `alterField` if needed, and finally remove the old column with `dropField` (if updating the entire table without a `where` clause, explicitly chain `.allowAllRows()` on `query.updateTable()`). When a change involves irreversible data merging or column removal, set `irreversible: true` directly and omit `down()`.

### Choosing between query and repository()

| Dimension | `query` (recommended default) | `repository(name)` (use when needed) |
| --- | --- | --- |
| Coupling risk | Depends only on connection-level naming rules (`underscored`, `tablePrefix`), not on future Collection metadata, keeping migrations self-contained long term | Resolves fields and relations from runtime Collection definitions; future schema evolution may diverge from what an old migration expected |
| Best suited for | Most historical data backfills, status value conversions, batch cleanups, and cross-table set-based updates | Cross-dialect value encoding/decoding (such as `json`, `boolean`, and datetime), Collection-level local naming overrides, and relation writes |
| Use in `down()` | Allowed | **Not recommended**: during rollback, current Collection definitions have often drifted from the historical state |
| Repository events | Does not emit `onRepositoryMutation` | **Also does not emit** `onRepositoryMutation` (silently wrapped internally via `unobservedRepository`) |

Migrations run during application installation or upgrade when services required by business listeners may not be started yet, so neither `query` nor `repository()` dispatches [Data change events](events.md) inside a migration. When `repository()` is necessary, add a comment explaining why `query` cannot express that write.

### Non-transactional DDL and idempotent authoring

Some database engines place strict limits on transactional DDL:

- **Statements PostgreSQL forbids inside transactions**: For example, `CREATE INDEX CONCURRENTLY` and `ALTER TYPE ... ADD VALUE` must declare `transaction: false`.
- **Implicit commits in MySQL and Oracle**: These dialects implicitly commit the active transaction on most DDL statements; even when `transaction` is `'auto'` or `true`, preceding DDL statements cannot be rolled back if a later DDL fails.

When writing a migration with `transaction: false` or multiple DDL steps, inspect the current state with `builder.getCollection()` before acting so that rerunning after an interruption remains safe:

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

---

## Application configuration and automatic startup execution

### Complete `connections.<name>.migrations` configuration options

Migration configuration is declared per connection under `database.connections.<name>.migrations` in `server/config/database.ts` or `config.yml`. Top-level `database.migrations` is marked `@deprecated` (it applies only to the default connection and is retained during transition; do not use it in new projects and do not configure it in conflict with connection-level `directory` or `sources`).

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        autoRun: false # Disable startup auto-run when production releases run db apply in a separate pipeline step
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        autoRun: true # Non-default managed connections default to false; enable startup auto-run as needed
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

All configuration options supported by `AppDatabaseMigrationConfig`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `directory` | `string` | `database/<connection>/migrations` | Migration directory path (relative paths resolve from the application root); mutually exclusive with `sources` |
| `sources` | `readonly MigrationSource[]` | Unset | Explicitly declares multiple application migration sources; mutually exclusive with `directory` |
| `packageName` | `string` | `name` from the application's `package.json` | Application identifier recorded in the `package_name` column of the history table |
| `autoRun` | `boolean` | `true` for the default connection, `false` for all others | Controls whether `DatabaseProvider.boot()` runs migrations automatically for this connection at startup |
| `tableName` | `string` | `'__nocobase_migrations'` | Custom migration history table name |
| `lockTableName` | `string` | `'__nocobase_migration_lock'` | Custom migration concurrency lock table name |
| `extensions` | `readonly string[]` | `['.js', '.mjs', '.cjs', '.ts']` | Allowed file extensions to load |
| `onChecksumMismatch` | `'warn' \| 'error'` | `'warn'` | Policy when the source checksum of an already-executed migration changes |
| `onMissingSource` | `'warn' \| 'error'` | `'warn'` | Policy when an already-executed migration for a participating package has no source file (excludes downgrade blocks; see below) |

> When `directory` or `sources` is configured explicitly and the target directory does not exist on disk: if the history table has no execution records for that package yet, the system treats it as a configuration error and fails before touching the database; if the history table already has execution records for that package, handling is delegated to the `onMissingSource` policy.

### Startup execution order, multi-connection handling, and plugin source merging

At application startup, `DatabaseProvider.boot()` plans and executes managed database tasks in a deterministic order:

1. **Connection order**: The default connection (`database.default`, or the first key of `connections` if unset) runs first, followed by remaining managed connections in alphabetical order by connection name.
2. **Intra-connection order**: Within each connection, all pending migrations strictly run before any pending seeds.
3. **Source merging**: The planner automatically merges the application's own migration sources with migration sources contributed by plugins through the standard mechanism into a single task plan (plugins target the default connection by default, and may also bind explicitly to a named managed connection configured by the application), so overriding `config.yml` never silently drops plugin migrations.
4. **Warning output**: Automatic startup has no interactive terminal, so all checksum-drift and missing-source warnings permitted under `'warn'` are written to the `database` child logger (`loggingToken`).

For single-instance development or small deployments, leaving `autoRun: true` on the default connection works out of the box. For multi-replica production releases or changes requiring staged approval, set `autoRun` to `false` in `config.yml` and run `pnpm nocobase db apply --dry-run` followed by `pnpm nocobase db apply` explicitly in a pre-release deployment pipeline step.

### Development collections cache refresh and production dist behavior

After migrations change the schema, NocoBase decides whether to refresh the gitignored `database/<connection>/collections/` cache directory based on runtime mode:

- **Development mode (`pnpm dev` and source-directory CLI)**: `nocobase dev` injects `NOCOBASE_COLLECTIONS_REFRESH=<app root>` into the application process so automatic startup migrations refresh the corresponding connection's `collections/` cache after schema changes. Running `db apply`, `db rollback`, `db redo`, or `db reset` from a source directory enables `--collections` by default; pass `--no-collections` to skip, or rebuild afterward with `pnpm nocobase collections generate --connection main`.
- **Production deployment mode (built `dist/` artifacts)**: Regardless of whether `--collections` is passed, **`collections/` cache files are never written** inside a built deployment directory, avoiding pollution of read-only or versioned release directories.

---

## CLI operations reference

### Command overview and flag matrix

Run the following commands from the application root. All of them support machine-readable `--json` output; when a command produces no actual changes, the CLI reports status `success-noop`.

| Command | Purpose | Supported flags |
| --- | --- | --- |
| `pnpm nocobase db apply` | Runs pending migrations and required seeds in the same order as startup; validates production driver dependencies for all configured connections first | `--connection <name>`, `--all`, `--collections` / `--no-collections`, `--dry-run`, `--json` |
| `pnpm nocobase db rollback` | Rolls back all migrations in the **latest batch**, executing `down()` in reverse order and deleting the corresponding history records | `--connection <name>`, `--all`, `--collections` / `--no-collections`, `--dry-run`, `--force`, `--json` |
| `pnpm nocobase db redo` | Rolls back the latest migration batch, then re-runs pending migrations and seeds | `--connection <name>`, `--all`, `--collections` / `--no-collections`, `--dry-run`, `--force`, `--json` |
| `pnpm nocobase db repair` | Rewrites drifted migration and seed history checksums to match current source files **without executing any migration code or altering schema** | `--connection <name>`, `--all`, `--dry-run`, `--force`, `--json` |
| `pnpm nocobase db reset` | Drops all managed schema objects (including history tables) on the selected managed connections, then re-runs all migrations and seeds from an empty database | `--connection <name>`, `--all`, `--collections` / `--no-collections`, `--dry-run`, `--force`, `--json` |
| `pnpm nocobase db unlock` | Inspects and releases migration locks and seed locks; by default releases expired locks only, while `--force` forcibly releases active locks still sending heartbeats | `--connection <name>`, `--all`, `--force`, `--json` |

> Note: `db rollback` has **no `--steps` flag**; its smallest rollback unit is always the latest `batch`, and `--connection` and `--all` are mutually exclusive. If you only need to verify that current schema and metadata match, combine `pnpm nocobase config check` with `pnpm nocobase collections doctor --connection main`.

Common operational command sequences:

```bash
# 1. Validate configuration, connectivity, and execution plan before release (no lock, no table creation, no writes)
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main --dry-run --json

# 2. Apply pending changes on the default connection or all managed connections
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. Verify generated Collection cache consistency
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

### `--dry-run`, `--json`, and CI confirmation protection

- **`--dry-run` is strictly read-only**: `--dry-run` for `db apply`, `rollback`, `redo`, `repair`, and `reset` does not acquire concurrency locks and does not create `__nocobase_migrations` or `__nocobase_migration_lock` on an empty database. Under `--json`, it returns `dryRun: true` and a per-connection, per-task `plan` array (`action` is `'apply' | 'reset' | 'rollback' | 'repair' | 'skip'`).
- **Interactive confirmation and `--force`**: The four mutating or destructive commands (`rollback`, `redo`, `repair`, `reset`) list affected connections, migration names, and package names in an interactive terminal and ask for confirmation (declining returns error code `CANCELLED`). In CI or non-interactive terminals, omitting `--force` rejects execution immediately with error code `FORCE_REQUIRED` and includes the full plan in `error.details.plan` so automation can inspect it before approving.
- **Common CLI error codes**: Lock acquisition timeout returns `DATABASE_LOCKED`; migration execution failure returns `DATABASE_TASK_FAILED` (along with the lists of completed and failed items).

### Handling checksum drift: choosing between `db repair` and `db redo`

When an already-executed migration's source file changes, the next migration run reports checksum drift. Choose the appropriate action for the situation:

| Scenario | Recommended command | Actual behavior |
| --- | --- | --- |
| Only code formatting, comments, or type imports changed, and **the resulting schema and data semantics are completely unchanged** | `pnpm nocobase db repair` | Inspect the drifted items with `--dry-run` first, then align history `checksum` values to current source hashes via compare-and-swap (CAS) conditional updates; **does not execute `up()` or `down()` and modifies no business tables**. History records with missing sources are not deleted |
| Schema or backfill logic in the latest batch of migrations was revised on an **unmerged development branch** and needs to run again with the new logic | `pnpm nocobase db redo` | Rolls back the latest batch first, then re-runs migrations and pending seeds (already-recorded seeds do not re-run) |
| The migration **has already been merged into the main branch or executed in a shared or production environment**, and further schema adjustments are needed | Add a new migration file + `pnpm nocobase db apply` | Keeps historical migrations immutable and evolves forward through a new migration |

### Risk boundaries of rollback and reset

- **`db rollback` rolls back an entire batch atomically**: The history table groups all migrations executed in a single `apply` run under one `batch`. If the latest batch contains both application migrations and plugin migrations, `rollback` rolls **all of them back together** in reverse `id` order and lists every migration with its `packageName` in the confirmation prompt. If any migration in that batch has a missing source, sets `irreversible: true`, or omits `down()`, the entire rollback aborts with an error before executing any `down()`. Rollback does not re-run seeds.
- **`db reset` does not call `down()` and has no cross-connection rollback**: `db reset` first drops managed schema objects on all selected managed connections and then runs migrations and seeds in connection order. When using `--all`, if resetting or migrating a later connection fails, previously reset connections are not rolled back. Use only in development and testing environments.

---

## History table, checksums, and concurrency locking

### `__nocobase_migrations` table schema and `.manifest.json` fingerprints

Each time a migration succeeds, the engine inserts a record into the default history table `__nocobase_migrations` within the same transaction:

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | Auto-increment integer | Primary key | Monotonic sequence number; rolling back a batch executes `down()` in descending `id` order |
| `package_name` | `varchar(191)` | Not null | Source package name (application name or plugin package name) |
| `name` | `varchar(191)` | Not null, unique | Full migration identifier (includes `_<sha256>` suffix when `parameters` are set) |
| `batch` | Integer | Not null | Execution batch number; incremented by `1` whenever at least one new migration runs |
| `checksum` | `varchar(128)` | Not null | 64-character SHA-256 hexadecimal hash |
| `executed_at` | `datetime` | Not null | Completion timestamp |
| `duration_ms` | Integer | Nullable | Execution time of `up()` in milliseconds |

**Source-mode vs. built published package fingerprints (`.manifest.json`)**:

- **Source mode (`.ts` / unpackaged JS)**: Computes SHA-256 directly over the migration file contents as `checksum`.
- **Built and published plugin packages**: The build output directory includes `.manifest.json` (`version: 1`) and appends a `// @nocobase/task-manifest v1` marker to the end of each compiled `.js`/`.mjs`/`.cjs` file. Before importing each module, the loader verifies `artifactChecksum` file by file (preventing tampered or stale build artifacts), while writing and comparing `sourceChecksum` (the original source hash) against the history table so the same migration keeps an identical checksum across development and production builds. If an older database stores the pre-manifest artifact hash (`legacyChecksum`), it is automatically upgraded in place to `sourceChecksum` under the lock after validation without reporting false drift.

### `onChecksumMismatch` and `onMissingSource`

| Scenario | `'warn'` (default) | `'error'` | Exceptions and hard blocks |
| --- | --- | --- | --- |
| Source checksum of an executed migration changed (`onChecksumMismatch`) | Records in `result.warnings` and the `database` logger, then continues | Throws an error and aborts, prompting confirmation and `nocobase db repair` | `rollback` enforces `'error'` blocking only for checksum drift inside the **target rollback batch**; drift in earlier batches logs warnings only |
| Executed migration for a participating package is missing its source file (`onMissingSource`) | Keeps the history record, writes to `result.warnings`, and continues | Throws an error and aborts | **Two hard blocks regardless of policy**: 1) If a history record's timestamp prefix (`name.split('_', 1)[0]`) is **newer than the package's latest current source**, it always throws `The database is newer than the code` to block downgrades; 2) Any missing source inside the target `rollback` batch always throws an error |

### `__nocobase_migration_lock` concurrency lock, heartbeat takeover, and troubleshooting

When multiple instances start simultaneously or manual commands overlap with automated deployments, the engine uses the default lock table `__nocobase_migration_lock` (a fixed single row `id = 1`) to guarantee that only one migration runs at a time on a given connection:

- **Lock structure and in-process isolation**: The lock table stores `locked_by` (`<pid>:<timestamp>:<random>`), `locked_at`, and `heartbeat_at`. In-process ownership is additionally isolated per `DatabaseConnection` instance through a `WeakMap`, so two independent applications embedded in the same process or concurrent tests each using `main` do not falsely collide, while two connections pointing at the same physical database still serialize through the lock table.
- **Waiting, heartbeats, and automatic takeover**:
  - Lock acquisition waits **`30s`** by default (`DEFAULT_TASK_LOCK_ACQUIRE_TIMEOUT_MS`, with exponential backoff from `50ms` to `500ms`).
  - While holding the lock, the runner refreshes the heartbeat every **`5s`** (`TASK_LOCK_HEARTBEAT_INTERVAL_MS`).
  - If a process is terminated abruptly by `SIGKILL`, container eviction, or host failure and heartbeats stop for more than **`30s`** (`TASK_LOCK_EXPIRY_MS`), the next run automatically takes over the stale lock (up to 3 takeovers per acquisition attempt, reported through the `onStaleLock` callback).
- **Lock contention errors and manual troubleshooting**: Waiting timeout or in-process re-entry throws `TaskLockBusyError` (`code: 'TASK_LOCK_BUSY'`; check across package boundaries with `isTaskLockBusyError(error)`). To inspect the lock holder or release a lock without waiting for expiry, run:

```bash
# Inspect current lock state; releases automatically if expired, or reports the holder if heartbeats are active
pnpm nocobase db unlock --connection main --json

# Use --force only after confirming the original process has exited completely and heartbeats have not yet timed out
pnpm nocobase db unlock --connection main --force
```

> Never run `db unlock --force` while another migration process is still executing, or two migrations may modify the same database concurrently.

---

## Programmatic Migrator API and parameterized migration sources

### `createMigrator()` options and seven core methods

In low-level library code, scripts, or custom tests, drive the migration engine directly via `database.createMigrator(options)` or `createMigrator({ database, ...options })`:

```ts
import { createMigrator, isTaskLockBusyError } from '@nocobase/db';

const migrator = createMigrator({
  database,
  connection: 'main',
  sources: [
    { packageName: 'my-app', directory: 'database/main/migrations' },
    { packageName: '@acme/plugin-billing', directory: billingMigrationsDir },
  ],
  tableName: '__nocobase_migrations',
  lockTableName: '__nocobase_migration_lock',
  lockAcquireTimeoutMs: 30_000,
  onChecksumMismatch: 'error',
  onMissingSource: 'warn',
  onStaleLock: (takeover) => {
    console.warn('Took over stale migration lock:', takeover);
  },
});

try {
  const result = await migrator.latest();
  console.log(result.batch, result.executed, result.skipped, result.warnings);
} catch (error) {
  if (isTaskLockBusyError(error)) {
    console.error('Locked by:', error.lockedBy, 'expired:', error.expired);
  }
  throw error;
}
```

A `Migrator` instance exposes 7 methods:

| Method | Return type | Behavior |
| --- | --- | --- |
| `latest()` | `Promise<MigrationRunResult>` | Runs all pending migrations in sorted order; returns `{ batch, executed, skipped, warnings }` |
| `upTo(name)` | `Promise<MigrationRunResult>` | Runs all pending migrations up to and including the specified migration; throws if the target name is not found |
| `rollback(options?)` | `Promise<MigrationRollbackResult>` | Rolls back the latest batch; `options` supports only `{ dryRun?: boolean }`, returning `{ batch, rolledBack, records, warnings, dryRun }` |
| `repair(options?)` | `Promise<MigrationRepairResult>` | Aligns drifted history checksums to current source files via CAS; `options` supports `{ dryRun?: boolean }`, returning `{ repaired, dryRun }` |
| `history()` | `Promise<MigrationHistoryRecord[]>` | Returns history records in execution order; **read-only**, returning `[]` without creating a table if the history table does not exist |
| `lock()` | `Promise<TaskLockState \| undefined>` | Reads the current lock state (including `expired`); **read-only**, returning `undefined` without creating a table if the lock table does not exist |
| `unlock(options?)` | `Promise<TaskLockReleaseResult>` | Releases the lock row; active (unexpired) locks require `{ force: true }`, returning `{ released, lock, reason }` |

To reuse the same database task lease in custom bootstrap code, call `withDatabaseTaskLock(connection, options, execute)` exported from `@nocobase/db`.

### `loadMigrations()`, `validateMigrations()`, and `taskFilter`

- `loadMigrations(options)`: Scans, validates, and sorts migration files, returning `LoadedMigration[]` **without connecting to the database or executing any migrations**.
- `validateMigrations(directoryOrOptions)`: Convenience alias for `loadMigrations()`, useful in CI static checks or unit tests to catch missing exports, filename mismatches, duplicate names, `down`/`irreversible` conflicts, or corrupted `.manifest.json` files with zero database dependency.
- `taskFilter`: `CreateMigratorOptions.taskFilter` filters the subset of pending migrations to execute in a given run **while keeping all sources intact for history validation** (suitable for framework-level orchestrators applying migrations in stages without triggering missing-source warnings).

### `parameters` identity isolation and `configuration` applicability settings

When an infrastructure plugin needs to reuse the same migration directory across multiple target table prefixes or instances on the same connection, it can declare two additional fields on `MigrationSource`:

- **`parameters: Readonly<Record<string, string>>`** (immutable target parameters): Every value must be a string. The loader serializes keys in sorted order as JSON, computes SHA-256, appends `_<sha256>` to form `<migration.name>_<sha256>` as the final `name` stored in the history table, and forwards the parameters verbatim via `MigrationContext.parameters`. Distinct parameter sets maintain non-overlapping history records.
- **`configuration: readonly Readonly<Record<string, unknown>>[]`** (runtime applicability configuration): Forwarded to `MigrationContext.configuration` and commonly paired with `shouldRun(context)` to decide whether a piece of infrastructure schema should be installed; **excluded** from history-table identity hashing.

---

## Testing migrations

### Full up/down lifecycle testing with `describeMigration()` and `verifyMigration()`

`@nocobase/app-testing/server` (and the underlying `@nocobase/db-testing/vitest`) provide dedicated closed-loop migration verification helpers: `describeMigration(name, options)` and `verifyMigration(name, options)`.

For each target migration, they **automatically execute a 5-stage verification loop** on an isolated test database:

1. Apply all migrations ordered before `name` (`upTo(previous)`).
2. Capture a logical schema snapshot of all current physical tables (field types, nullability, lengths, primary keys, indexes, and foreign keys), then run `before(ctx)` to insert pre-existing rows.
3. Run `upTo(name)`, verify that Collection metadata matches physical tables, and run `up(ctx)` assertions.
4. If `reversible !== false`, call `rollback()` and assert that only `[name]` was rolled back, verify metadata consistency, assert that the **physical schema snapshot matches step 2 exactly**, and run `down(ctx)` assertions.
5. Run `upTo(name)` again, verify metadata consistency, and re-run `up(ctx)` to ensure replay stability.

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

For migrations declaring `irreversible: true`, pass `reversible: false` in the options so the harness skips rollback and replay, verifying only prerequisite migrations, upgrade execution, and metadata consistency. To trigger the same verification loop inside a custom test block, call `await verifyMigration(name, options)` directly.

### Testing complex scenarios with `createDatabaseTest()`, `upTo()`, and `expectCollection()`

When verifying multi-batch rollbacks, checksum-drift repair, lock contention, or static rule validation, combine `createDatabaseTest()`, `validateMigrations()`, and `database.createMigrator()`:

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateMigrations } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const test = createDatabaseTest();

describe('order migrations', () => {
  test('validates migration files statically', async () => {
    const loaded = await validateMigrations({
      directory: migrationsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('rolls back only the latest batch while preserving earlier rows', async ({
    database,
    connection,
    expectCollection,
  }) => {
    const migrator = database.createMigrator({
      directory: migrationsDir,
      packageName: 'my-app',
    });

    // Batch 1: create table and insert existing row
    await migrator.upTo('202612010001_create_order_statuses');
    await connection
      .repository('orderStatuses')
      .createOne({ values: { code: 'draft', title: 'Draft' } });

    // Batch 2: upgrade separately to subsequent migrations
    await migrator.latest();
    await expectCollection('orderStatuses').toHaveField('description', {
      type: 'text',
      nullable: true,
    });

    // Roll back batch 2 (no steps argument; rolls back the latest batch automatically)
    const rolled = await migrator.rollback();
    expect(rolled.rolledBack).toEqual([
      '202612050001_add_order_status_description',
    ]);
    await expectCollection('orderStatuses').not.toHaveField('description');

    const kept = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(kept?.title).toBe('Draft');
  });
});
```

`expectCollection(name)` asserts physical table structure through the logical model, abstracting away identifier truncation, case folding, and automatic index naming differences across databases. It provides `toExist()`, `toHaveField(name, expected?)`, `toHaveIndex(fields, { unique? })`, `toHaveForeignKey(fields, collection, expected?)`, and their `.not` negations. `createDatabaseTest({ isolation })` defaults to `'schema'` (each test resets and re-runs migrations independently, and `test.concurrent` automatically allocates isolated databases); read-only suites can set `'none'` to share a file-scoped database for faster runs.

### Import entry points and multi-dialect verification

- **Application and plugin repositories**: The default template preinstalls `@nocobase/app-testing`; import `describeMigration`, `verifyMigration`, `createDatabaseTest`, and `expectCollection` uniformly from `@nocobase/app-testing/server` (which re-exports all of `@nocobase/db-testing/vitest`).
- **Standalone database packages**: When depending only on `@nocobase/db`, import the same helpers from `@nocobase/db-testing/vitest`.
- **Cross-dialect regression testing**: Migration tests run on SQLite by default with no external services required; switch the environment variable to verify the exact same test suite against your target production dialect:

```bash
# Run on SQLite by default
pnpm test tests/database/migrations.test.ts

# Run against PostgreSQL, MySQL, or another target dialect
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

For full application test directory conventions, fixtures, and CI matrices, see [Testing](../testing.md).
