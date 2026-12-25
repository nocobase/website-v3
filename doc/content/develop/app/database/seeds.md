---
title: Seeds and sample data
metaDescription: "Complete guide and reference for NocoBase 3 seeds and sample data: required baseline seeds, database sample seeds, and sampleDataToken application-level sample data, defineSeed and SeedContext contracts, idempotent write patterns, app configuration and the two-phase db sample pipeline, history table and concurrency locks, programmatic Seeder API, and testing."
---

Initial data populates newly installed applications with default dictionaries, built-in roles, and configuration, or loads sample records on demand in development and demo environments. Unlike schema evolution, initial data is not responsible for creating or altering tables or running upgrade-time historical data backfills; those tasks belong in [Database migrations](migrations.md).

---

## Three initialization mechanisms and selection boundaries

### Comparison of required baseline seeds, database sample seeds, and application-level sample data

NocoBase 3 provides three initialization mechanisms across the database layer and the application layer. Choose based on data purpose and service dependency level:

| Mechanism | Declaration entry | Execution timing | Suitable use cases |
| --- | --- | --- | --- |
| **Required baseline seed** | `database/<conn>/seeds/`, `defineSeed({ name, run })` | Runs automatically during `db apply` and at application startup (when `seeds.autoRun` is enabled on the connection), in both production and development | Stable default records required for normal system operation, such as status dictionaries, built-in permission sets, and system-level default settings |
| **Database sample seed** | `database/<conn>/seeds/`, `defineSeed({ name, sample: true, run })` | Skipped by default without writing history; runs only when `app.sampleData` (`APP_SAMPLE_DATA=true`) is enabled or when running `pnpm nocobase db sample` | Pure database-layer demo samples (fictional customers, orders, line items) with no business service dependencies |
| **Application-level sample data** | Registered on `sampleDataToken` inside a Provider's `register()` or `boot()` | Runs after all Providers finish `ready()`; likewise triggered by `app.sampleData` or `pnpm nocobase db sample` | Demo data that needs business services such as user management, authentication, approvals, or files |

### Why business-service demo data must not live in defineSeed

`defineSeed()` runs during the early database boot stage (`DatabaseProvider.boot()`), when higher-level business Providers are not yet ready. Furthermore, the `SeedContext.container` injected by the application allows only two infrastructure tokens (`idGeneratorToken` and `secretsServiceToken`); resolving `userManagementServiceToken`, `databaseManagerToken`, or any business service throws immediately.

Therefore:

- Always register application-level sample tasks via `sampleDataToken` when creating demo accounts with password hashes, assigning role scopes, or running business orchestration logic;
- Never assemble internal authentication tables manually inside `defineSeed()` to bypass user services, and never mix fictional accounts into required baseline seeds.

---

## Directory conventions, defineSeed(), and SeedContext

### Directory layout, load validation, and global ordering

Place database seeds under `database/<connection>/seeds/` for the corresponding managed connection, with `main` as the default connection:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612010003_sample_orders.ts
    └── collections/
```

When `loadSeeds()` loads seed directories, it enforces the following strict checks and fails immediately before acquiring the lock if any check is violated:

| Validation item | Source rule | Notes |
| --- | --- | --- |
| Default scanned extensions | `.js`, `.mjs`, `.cjs`, `.ts`; dotfiles and `.d.ts` files are ignored automatically | Do not place helper functions directly at the top level of `seeds/` |
| Default export marker | Must `export default defineSeed({...})`; verifies the internal Symbol marker | Exporting a plain object is rejected |
| Filename matches `name` | `name` must be a non-empty string identical to the filename without its extension | Update `name` whenever renaming a file |
| Global uniqueness | Across the same connection, merged `name` values from the application and all plugins must not duplicate | Duplicate names across sources throw immediately |
| Field types | `run` must be a function; `sample` may only be `boolean` or omitted; `transaction` may only be `true`, `false`, `'auto'`, or omitted | Any other value throws an error |

**Global execution order and immutability**:

- Application seeds and plugin-contributed seeds on the same connection are merged and executed in `a.name.localeCompare(b.name)` order regardless of plugin registration order; `packageName` is used only for history-table attribution and warning output.
- Within the same connection, **all pending Migrations always run first, followed by pending Seeds**.
- Published seeds must not be edited in place or inserted out of order, and **no rollback, refresh, truncate, or repeatable mode is provided**. To append or correct default data, add a new seed file with a later timestamp.
- **Legacy directory compatibility**: If the default connection does not explicitly configure `directory` or `sources` and only the legacy `database/seeds/` path exists, it is loaded automatically for compatibility. If both `database/seeds/` and `database/<default>/seeds/` exist, planning fails immediately.

### defineSeed() options

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  sample: false,
  transaction: 'auto',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Draft' },
      { code: 'paid', title: 'Paid' },
      { code: 'cancelled', title: 'Cancelled' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

All options supported by `SeedDefinition`:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | `string` | Yes | Unique seed identifier; must match the filename without its extension |
| `run` | `(ctx: SeedContext) => Promise<void>` | Yes | Data initialization logic |
| `sample` | `boolean` | No (default `false`) | When `true`, marks the file as an optional sample seed that runs only when sample data is enabled |
| `transaction` | `true \| false \| 'auto'` | No (default `'auto'`) | Controls whether this seed runs inside its own transaction |

### SeedContext properties, container two-token allowlist, and transaction semantics

`SeedContext`, passed to `run(context)`, provides the following restricted capabilities:

| Property | Type | Purpose and boundaries |
| --- | --- | --- |
| `repository(name)` | `(collection: string) => Repository` | **Recommended default tool**, bound to the current seed connection (or transaction connection); automatically handles logical names, relation writes, dialect field encoding/decoding, and timestamps. Writes **do not emit** `onRepositoryMutation` events |
| `query` | `QueryAdapter` | Low-level row-level queries and writes for cases `repository` cannot express (such as physical tables without a Collection) |
| `connection` | `SeedConnection` | Restricted connection with the same shape as `MigrationConnection` (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`), omitting `collections` |
| `config` | `DatabaseTaskConfig` | Read-only application configuration snapshot (exposes `config.get(key)`) |
| `container` | `ServiceResolver` | In application mode, **allows only `idGeneratorToken` and `secretsServiceToken`**; resolving `databaseManagerToken` or any business service throws `Service "..." is not allowed in migrations or seeds.` |

**No `builder`**: `SeedContext` intentionally omits `CollectionBuilder`. If target tables, columns, or unique constraints do not exist yet, write [Database migrations](migrations.md) first.

**Per-seed transactions and failure semantics**:

- Both `transaction: 'auto'` (default) and `transaction: true` open an isolated transaction (`connection.transaction(..., { collectionCache: 'isolated' })`) for **each individual** seed so data writes and the `__nocobase_seeds` history update commit or roll back together.
- When a seed throws an error, its writes and history record roll back together and **subsequent seeds abort immediately**; after fixing the issue, the next run resumes from the failed seed.
- Setting `transaction: false` runs without a transaction wrapper; on failure, partially written rows do not roll back automatically and no history row is written, so the code itself must be safe to retry idempotently.

---

## Writing idempotent baseline seeds

### Insert-if-missing vs. upsertOne overwrite updates

Never treat "the Seeder skips already-executed files using `__nocobase_seeds`" as a substitute for idempotent write logic. Even if the history table is cleared, migrations are squashed, or scripts are replayed, seed code must remain safe to run repeatedly. Always create a unique constraint on the table's natural business key, then choose the write strategy based on whether administrators are allowed to customize records in the UI:

- **Records administrators may edit later (such as status display names or default groups)**: Check by business key before inserting and skip if already present, avoiding overwriting live customizations (see the `orderStatuses` example above).
- **System-enforced built-in metadata or rate dictionaries**: Sync by unique business key using `repository.upsertOne()`:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612020001_default_currencies',
  async run({ repository }) {
    const currencies = repository('currencies');
    for (const item of [
      { code: 'USD', symbol: '$', precision: 2 },
      { code: 'CNY', symbol: '¥', precision: 2 },
      { code: 'JPY', symbol: '¥', precision: 0 },
    ]) {
      await currencies.upsertOne({
        filter: { code: item.code },
        create: item,
        update: { symbol: item.symbol, precision: item.precision },
      });
    }
  },
});
```

### Writing relations and nested data with repository()

When installation data follows Collection semantics, use relational writes through `context.repository()` to create parent-child records or connect many-to-many relations directly without manually maintaining join tables or dialect encoding:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Member',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Member' },
    });
  },
});
```

Just like migrations, records written through `context.repository()` inside a seed do not trigger [Data change events](events.md) (silently wrapped internally via `unobservedRepository`), preventing installation outcomes from suffering side effects from unbooted or optional business listeners.

### When to fall back to query and non-transactional mode

- **Using `query`**: Use only when reading or writing internal physical tables without a registered Collection (for instance, reading a system helper table to determine initial defaults); prefer `repository()` for standard business tables.
- **Using `idGeneratorToken`**: Resolve from `context.container.resolve(idGeneratorToken)` whenever you need to generate Snowflake primary keys explicitly.
- **Using `transaction: false`**: Use only when a single seed writes large chunked batches or performs long-running operations restricted inside transactions by the target database, while ensuring idempotency on unique keys.

---

## Sample data and sampleDataToken

### Database-layer sample seeds (`sample: true`)

Place fictional records that do not need business services (sample orders, customers, tickets, and so on) in the same `database/<connection>/seeds/` directory and set `sample: true`:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### Application-level sample data (`sampleDataToken`)

When sample data needs to create demo accounts, assign role scopes, or call business services from other plugins, resolve `sampleDataToken` from `@nocobase/app-server/sample-data` and register tasks during a `ServiceProvider`'s `register()` or `boot()` phase:

```ts
import type { Application } from '@nocobase/app-server';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          // Required baseline seeds have already completed, so permission set IDs are ready
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> When a plugin registers on `sampleDataToken`, prefix `name` with the package or module name (such as `sales/demo-users`). `sampleData.register()` forbids duplicate names across the entire application and throws immediately on duplicate registration.

### Startup timing, ledger prefix, failure isolation, and the autoRun prerequisite

Understanding these 5 runtime rules of `sampleDataToken` helps diagnose why sample data did not run:

1. **Execution timing**: At the end of `Application.start()`, `buildSampleData()` runs only after every Provider has finished `register()`, `boot()`, route mounting, `start()`, and `ready()`. Callbacks can therefore safely invoke business services from any enabled plugin, and all required baseline seeds (including roles and permission sets) are already committed.
2. **Unified ledger in the default connection**: Once an application-level sample task succeeds, it is recorded in the default connection's `__nocobase_seeds` table under **`sample-data:<name>`** via `sampleDataRecordName(name)` (`status = 'executed'`, `checksum` set to `entry:<name>`, truncated to at most 128 characters), and subsequent startups skip it automatically.
3. **No history written when sample data is disabled**: When `app.sampleData` is off (default), both `sample: true` database seeds and `sampleDataToken` entries are skipped while **leaving `__nocobase_seeds` untouched** (no new `skipped` rows are written). Once `APP_SAMPLE_DATA=true` is enabled or `pnpm nocobase db sample` is run later, all unexecuted items—along with any legacy `status = 'skipped'` rows—run and are recorded as `'executed'`.
4. **Per-entry failure isolation**: `SampleDataService.run()` wraps each application-level sample task in its own `try/catch`. A failing entry **never aborts application startup or blocks other registered entries**; instead, it logs the error, stays in the `failed` list without writing a history row, and can be retried with `pnpm nocobase db sample` after fixing.
5. **Hidden prerequisite (default connection `seeds.autoRun`)**: `DatabaseProvider.boot()` calls `sampleData.prepare(...)` to bind the ledger only when **the default connection's `seeds.autoRun` permits automatic execution** and startup seed execution completes cleanly (including when skipped because no `seeds/` directory exists). If `database.connections.main.seeds.autoRun: false` is configured on the default connection, `sampleDataToken` is not prepared, and neither startup nor `db sample` will run application-level sample tasks.

---

## Application configuration and CLI command reference

### Complete `connections.<name>.seeds` options and `app.sampleData`

Seed configuration is declared per connection under `database.connections.<name>.seeds` in `server/config/database.ts` or `config.yml`. Top-level `database.seeds` is marked `@deprecated` (retained only for default-connection compatibility; do not use it in new projects and do not configure it in conflict with connection-level `directory` or `sources`).

```yaml
# config.yml
app:
  # Enable only in development or demo environments; keep disabled in production
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

All options supported by `AppDatabaseSeedConfig`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `directory` | `string` | `database/<connection>/seeds` | Seed directory path (relative paths resolve from the application root); mutually exclusive with `sources` |
| `sources` | `readonly SeedSource[]` | Unset | Explicitly declares multiple application seed sources; mutually exclusive with `directory` |
| `packageName` | `string` | `name` from the application's `package.json` | Package name recorded in `__nocobase_seeds.package_name` |
| `autoRun` | `boolean` | `true` for the default connection, `false` for all others | Controls whether `DatabaseProvider.boot()` runs seeds automatically for this connection at startup |
| `tableName` | `string` | `'__nocobase_seeds'` | Custom seed history table name |
| `lockTableName` | `string` | `'__nocobase_seed_lock'` | Custom seed concurrency lock table name |
| `extensions` | `readonly string[]` | `['.js', '.mjs', '.cjs', '.ts']` | Allowed file extensions to load |
| `onChecksumMismatch` | `'warn' \| 'error'` | `'warn'` | Policy when the source checksum of an already-executed seed changes |

> Unlike migrations, **seeds have no `onMissingSource` policy**: history records belonging to non-participating packages are permitted by default (allowing plugins to be enabled or disabled on demand). However, if `directory` or `sources` is explicitly configured and the target directory does not exist, planning fails immediately instead of deferring the check to execution time.

Enable the sample-data toggle either with `app.sampleData: true` in `config.yml` or via the `APP_SAMPLE_DATA=true` environment variable (the default template's `server/config/app.ts` already declares this environment variable mapping). Always keep it disabled in production.

### Seed behavior across CLI commands

| Command | Behavior for required seeds | Behavior for sample data (`sample: true` and `sampleDataToken`) |
| --- | --- | --- |
| `pnpm nocobase db apply` | Runs pending required seeds in order after each selected connection's migrations; supports `--dry-run` preview | Skips `sample: true` database seeds when `app.sampleData` is off (default, reported in `skippedSamples`); **when `APP_SAMPLE_DATA=true` is enabled, also runs pending `sample: true` database seeds**; does not boot the app and does not run `sampleDataToken` |
| `pnpm nocobase db sample` | Does not run regular required seeds | Development only; runs pending `sample: true` database seeds on selected connections, then boots the application without listening on a port and runs all pending `sampleDataToken` entries |
| `pnpm nocobase db rollback` | Neither rolls back nor re-runs seeds (seeds have no `down()`) | Does not touch sample data |
| `pnpm nocobase db redo` | Rolls back the latest migration batch, then re-runs migrations and pending seeds (already-recorded seeds do not re-run) | Decides whether to run pending `sample: true` database seeds based on `app.sampleData` |
| `pnpm nocobase db repair` | Aligns checksums of drifted `status = 'executed'` seeds to current source files without executing code | Aligns checksums only for executed `sample: true` files; ignores `skipped` records and `entry:*` ledger rows written by `sampleDataToken` |
| `pnpm nocobase db reset` | Drops managed schemas (including `__nocobase_seeds`), then re-runs all migrations and required seeds | Decides whether to run `sample: true` database seeds based on `app.sampleData`; to load application-level sample data after reset, start with `APP_SAMPLE_DATA=true` or run `pnpm nocobase db sample` |
| `pnpm nocobase db unlock` | Inspects and releases both migration locks and seed locks on selected connections (`--force` required for active locks) | Covers `__nocobase_seed_lock` |

Common command examples:

```bash
# Run migrations and required seeds only (ensure APP_SAMPLE_DATA is not enabled)
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# Start development server and load all pending sample data together (both sample: true and sampleDataToken)
APP_SAMPLE_DATA=true pnpm dev

# Retroactively run all pending sample seeds and application-level sample data on an existing dev database
pnpm nocobase db sample
pnpm nocobase db sample --all --json

# Align seed checksum drift caused only by formatting or comment edits
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

### Two-phase `db sample` pipeline, development guardrails, and status values

`pnpm nocobase db sample` supports `--connection <name>`, `--all` (mutually exclusive), and `--json`, strictly following these guardrails and two-phase pipeline:

1. **Development-only guardrail**: Allowed only inside a source development directory. Running it inside a built deployment directory (`dist/`) rejects execution immediately with error code `DEVELOPMENT_ONLY`.
2. **Phase 1 (database sample seeds)**: Calls `runAppDatabaseTasks({ kind: 'seeds', operation: 'sample' })` to run all unexecuted (including legacy `skipped`) `sample: true` files on the selected managed connections via `Seeder.runSamples()`, regardless of the current `app.sampleData` setting. If this phase fails, the command aborts and returns an error.
3. **Phase 2 (application-level sample data)**: Calls `app.start()` without binding an HTTP listening port to initialize all Providers and business services, then runs `service.rerunSkipped()` and `service.run()` on `sampleDataToken` to execute all pending entries, and shuts the application down afterward.
4. **CLI status values**: If some `sampleDataToken` entries fail in Phase 2, the command still prints the succeeded list and failure warnings and marks status as `partial-success`; if neither phase executes any new items, status is `success-noop`.

---

## History table, checksums, and concurrency locking

### `__nocobase_seeds` table schema and legacy `skipped` compatibility

Seeds use a history table separate from migrations, `__nocobase_seeds` (because seeds do not support batches or rollbacks, it has no `batch` column and adds a `status` column instead):

| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | Auto-increment integer | Primary key | Monotonic sequence number |
| `package_name` | `varchar(191)` | Not null | Source package name (application name or plugin package name) |
| `name` | `varchar(191)` | Not null, unique | Filename stem for file seeds; `sample-data:<name>` for application-level sample tasks |
| `checksum` | `varchar(128)` | Not null | 64-character SHA-256 for file seeds; `entry:<name>` for non-file entries recorded via `record()` |
| `executed_at` | `datetime` | Not null | Execution timestamp |
| `duration_ms` | Integer | Nullable | Execution duration in milliseconds |
| `status` | `varchar(16)` | Nullable (default `'executed'`) | `'executed'` means completed successfully; `'skipped'` exists only for compatibility with skipped records left by earlier versions, and legacy `null` values are read as `'executed'` |

When an older database contains a sample seed row with `status = 'skipped'`, enabling `app.sampleData` or running `db sample` later executes that seed and updates the existing row in place to `status = 'executed'` with the latest checksum in the same transaction, without inserting a duplicate history row.

### `.manifest.json` fingerprints, `onChecksumMismatch`, and `db repair`

Seeds share the exact same `.manifest.json` (`version: 1`) build-artifact verification mechanism as migrations:

- Source mode (`.ts`) computes SHA-256 directly from file contents; built and published plugin packages verify the trailing `// @nocobase/task-manifest v1` marker and `artifactChecksum` on every `.js`/`.mjs`/`.cjs` file while storing and comparing `sourceChecksum` in the history table.
- Legacy artifact hashes (`legacyChecksum`) recorded by older unpackaged builds upgrade transparently in place to `sourceChecksum` on match.
- Checksum comparisons apply only to history records with `status = 'executed'`. When source drift is detected, `onChecksumMismatch: 'warn'` (default) logs a warning and continues, while `'error'` throws and aborts. After confirming semantics have not changed, run `pnpm nocobase db repair` to rewrite history checksums via CAS conditional updates (without re-running the seed).

### `__nocobase_seed_lock` concurrency lock and programmatic Seeder API

During execution, seeds prevent concurrent re-entry using the default lock table `__nocobase_seed_lock` (identical in structure to the migration lock): default wait timeout is `30s` (`50ms..500ms` backoff), heartbeats refresh every `5s` while held, crashed holders are taken over automatically after `30s`, and timeout throws `TaskLockBusyError` (`code: 'TASK_LOCK_BUSY'`, mapped to `DATABASE_LOCKED` in the CLI).

In utility scripts or custom integrations, drive the Seeder directly through `database.createSeeder(options)` or `createSeeder({ database, ...options })`:

```ts
import { createSeeder } from '@nocobase/db';

const seeder = createSeeder({
  database,
  connection: 'main',
  sources: [
    { packageName: 'my-app', directory: 'database/main/seeds' },
    { packageName: '@acme/plugin-billing', directory: billingSeedsDir },
  ],
  sample: { enabled: false },
  onChecksumMismatch: 'error',
});

const result = await seeder.run();
console.log(result.executed, result.skipped, result.skippedSamples, result.warnings);
```

A `Seeder` instance exposes 7 methods:

| Method | Return type | Behavior |
| --- | --- | --- |
| `run()` | `Promise<SeedRunResult>` | Runs all pending required seeds under the lock; runs pending `sample: true` seeds as well only when `sample.enabled === true`, returning `{ executed, skipped, skippedSamples, warnings }` |
| `runSamples()` | `Promise<SeedSampleRunResult>` | Runs all `sample: true` seeds not yet succeeded (including legacy `skipped`) under the lock, ignoring `sample.enabled`, returning `{ executed }` |
| `record(entry)` | `Promise<void>` | Inserts or updates a history record for a non-file task (such as `sampleDataToken`) without executing code; automatically records `checksum` as `entry:<name>` |
| `repair(options?)` | `Promise<SeedRepairResult>` | Aligns checksums for `status = 'executed'` records; `options` supports `{ dryRun?: boolean }`, returning `{ repaired, dryRun }` |
| `history()` | `Promise<SeedHistoryRecord[]>` | Returns all history records in execution order; read-only, returning `[]` without creating a table if the history table does not exist |
| `lock()` | `Promise<TaskLockState \| undefined>` | Reads the current seed lock state; read-only, returning `undefined` without creating a table if the lock table does not exist |
| `unlock(options?)` | `Promise<TaskLockReleaseResult>` | Releases the seed lock; active locks require `{ force: true }`, returning `{ released, lock, reason }` |

Companion static helpers: `loadSeeds(options)` and `validateSeeds(directoryOrOptions)` validate exports, naming, uniqueness, and `.manifest.json` integrity for all seed files without connecting to a database. `CreateSeederOptions.taskFilter` filters the pending subset to execute while keeping full sources available for checksum checks.

---

## Testing seeds and sample data

### Verifying first writes, reruns, transaction rollback, and true idempotency with `createDatabaseTest()`

In application and plugin tests, import `createDatabaseTest()` uniformly from `@nocobase/app-testing/server` (standalone database packages may import it from `@nocobase/db-testing/vitest`). Focus on verifying four properties: static file validity, initial writes plus reruns preserving custom fields, true business idempotency against a separate history table, and the `sample: true` toggle behavior.

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('order seeds', () => {
  test('validates seed files statically', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('writes required defaults once and stays idempotent without history', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. First run: executes required seeds only and skips sample: true
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // Simulate an administrator renaming the status title in the UI
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: 'In draft' } });

    // 2. Second run: skipped via history
    const second = await seeder.run();
    expect(second.executed).toEqual([]);

    // 3. Replay with a fresh history table: proves write logic itself is idempotent and preserves custom title
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('In draft');

    // 4. Run sample seeds on demand
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

To verify failure rollback, place a seed in a temporary test directory that writes a row and then throws `new Error('boom')`, and assert that after `seeder.run()` rejects, both the target table row count and `seeder.history()` remain empty.

### Verifying `sampleDataToken` application-level sample data with `createAppTest()`

Application-level sample data depends on the full application startup lifecycle and business services, so use `createAppTest()` from `@nocobase/app-testing/server` with `app.sampleData: true` on an isolated test database to verify end-to-end results and ledger entries:

```ts
import { createAppTest } from '@nocobase/app-testing/server';
import { sampleDataRecordName } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { describe, expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { sampleData: true },
  },
});

describe('sales sample data', () => {
  test('provisions demo user through Users service and records ledger entry', async ({
    app,
    database,
  }) => {
    const users = app.container.resolve(userManagementServiceToken);
    const page = await users.list({ search: 'alice@example.com' });
    expect(page.items.some((u) => u.email === 'alice@example.com')).toBe(true);

    const history = await database
      .createSeeder({ directory: 'database/main/seeds' })
      .history();
    const record = history.find(
      (item) => item.name === sampleDataRecordName('sales/demo-users'),
    );
    expect(record?.status).toBe('executed');
  });
});
```

Run `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...` to execute the exact same seed and sample-data test suite against PostgreSQL, MySQL, or other target dialects seamlessly. For more isolated testing configuration, see [Testing](../testing.md).
