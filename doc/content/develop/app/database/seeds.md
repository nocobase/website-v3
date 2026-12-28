---
title: Seeds and sample data
metaDescription: "Write required baseline seeds, database sample seeds, and sampleDataToken application-level sample data in NocoBase 3, configure automatic execution, run db apply and db sample, and write idempotency tests."
---

Initial data populates newly installed applications with default dictionaries, built-in roles, and system configuration, or loads sample records on demand in development and demo environments. It is not responsible for creating tables, altering tables, or evolving schema during upgrades; those tasks belong in [Database migrations](migrations.md).

## Choosing between baseline seeds and sample data

NocoBase 3 provides three initialization mechanisms chosen based on data purpose and whether business services are required:

| Mechanism | Where to author | Execution timing | Suitable use cases |
| --- | --- | --- | --- |
| **Required baseline seed** | `database/<conn>/seeds/`, `defineSeed({ name, run })` | Runs automatically with `db apply` or at application startup in both production and development | Default records essential for normal system operation, such as status dictionaries, built-in permission sets, and system-level default settings |
| **Database sample seed** | `database/<conn>/seeds/`, `defineSeed({ name, sample: true, run })` | Skipped by default; runs only when `app.sampleData` is enabled or when running `pnpm nocobase db sample` | Pure data-layer demo records (fictional customers, orders, line items) with no business service dependencies |
| **Application-level sample data** | Registered on `sampleDataToken` in a Provider's `register()` or `boot()` | Runs after all Providers are ready; likewise triggered by `app.sampleData` or `pnpm nocobase db sample` | Demo data that requires calling business services such as user management, authentication, approvals, or files |

> **Do not write demo data that depends on business services inside `defineSeed()`**
>
> `defineSeed()` executes during the early database boot stage when upper-layer business Providers are not ready yet, and `SeedContext.container` exposes only two infrastructure tokens (`idGeneratorToken` and `secretsServiceToken`); resolving any business service throws immediately. Always register demo accounts with password hashes, role scope assignments, or data requiring business orchestration via `sampleDataToken`, and never assemble internal authentication tables manually inside `defineSeed()` to bypass services.

## Writing baseline initial data (`defineSeed`)

### Directory layout and core conventions

Place database seeds in the `database/<connection>/seeds/` directory for the corresponding managed connection, with `main` as the default connection:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

Keep four core conventions in mind before authoring seeds:

- **Default export and exact name matching**: Every file must use `export default defineSeed({ ... })`, `name` must exactly match the filename without its extension, and `name` values across the application and all plugins on the same connection must be globally unique. Do not place helper utilities directly in the top level of `seeds/`.
- **Migrations first, then ordered by name**: Within the same connection, all pending migrations always execute first; seeds contributed by the application and plugins are then merged and executed in lexicographical order by `name`, regardless of plugin registration order.
- **Append-only, no rollback**: Published seeds should not be edited in place or inserted out of order, and no rollback or `down()` mechanism is provided. To append or correct default data, add a new seed file with a later timestamp.
- **Per-seed isolated transaction**: `transaction` defaults to `'auto'`, running each seed in its own transaction so data writes and the history record commit or roll back together. A failing seed immediately aborts subsequent seeds, and rerunning after fixing resumes from the failure point. Set `transaction: false` explicitly only for special cases such as large chunked batch inserts (in which case you must guarantee retry safety yourself).

### Writing repeatable idempotent data

Do not mistake "the system skips already-executed files using `__nocobase_seeds`" for idempotent write logic. Even if the history table is reset or scripts are replayed, seed code must remain safe to execute repeatedly.

Create a unique constraint on each table's natural business key in a migration first, then choose a write strategy based on whether administrators may modify the records in the UI later:

- **Default records administrators may edit later** (such as status titles or default categories): Check by business key before inserting and skip existing records to avoid overwriting live customizations.
- **System-enforced built-in metadata or associated permissions**: Synchronize by unique business key using `repository.upsertOne()`.

Insert-if-missing example (skips existing records):

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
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

Synchronizing built-in records and writing relations directly with `upsertOne()` without maintaining join tables manually:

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

Data written through `context.repository()` does not emit [Data change events](events.md), preventing initialization outcomes from being affected by side effects of unbooted or optional business listeners.

### `SeedContext` capabilities and limits

The only optional properties on `defineSeed()` are `sample` (default `false`) and `transaction` (default `'auto'`, accepts `true`, `false`, or `'auto'`). `SeedContext`, passed to `run(context)`, provides the following capabilities:

| Property | Description |
| --- | --- |
| `repository(name)` | Recommended default. Bound to the current connection or transaction; automatically handles field encoding/decoding, timestamps, and relation writes without emitting data change events |
| `query` | Low-level row-level queries and writes; use only when operating on physical tables without a registered Collection |
| `connection` | Restricted connection info (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); does not expose `collections` |
| `config` | Read-only application configuration snapshot accessible via `config.get(key)` |
| `container` | Allows only `idGeneratorToken` (for explicitly generating Snowflake primary keys) and `secretsServiceToken`; resolving `databaseManagerToken` or any business service throws immediately |

`SeedContext` intentionally omits `builder`. If target tables, columns, or unique constraints do not exist yet, write [Database migrations](migrations.md) first.

## Writing optional sample data

### Database sample seeds (`sample: true`)

Place fictional records that do not need business services (orders, customers, tickets, and so on) in the same `database/<connection>/seeds/` directory and add `sample: true`:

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

When you need to create demo accounts, assign role scopes, or call business services from other plugins, resolve `sampleDataToken` from `@nocobase/app-server/sample-data` and register tasks during a `ServiceProvider`'s `register()` or `boot()` phase:

```ts
import type { Application } from '@nocobase/app-server/application';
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
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` forbids duplicate names within the application; include a module or package prefix in `name` (such as `sales/demo-users`).

### Key behaviors and caveats for sample data

- **Disabled by default without writing history**: `app.sampleData` is off by default, causing both `sample: true` and `sampleDataToken` tasks to skip without writing records to `__nocobase_seeds`. Enabling the toggle later or running `pnpm nocobase db sample` runs them automatically.
- **Execution timing and deduplication**: Application-level sample tasks run after all Providers finish `ready()`, when all required baseline seeds (including roles and permission sets) and business services are ready. Once successful, each entry is recorded in the default connection's `__nocobase_seeds` table as `sample-data:<name>` and skipped automatically on subsequent startups.
- **Isolated per-entry failures**: Application-level sample tasks run in isolation one by one; if an entry throws, it only logs an error and omits writing a history row without aborting application startup or blocking other tasks. Retry with `pnpm nocobase db sample` after fixing.
- **Watch the default connection's `seeds.autoRun` prerequisite**: The system binds the history ledger for `sampleDataToken` only when the default connection allows automatic seed execution (`seeds.autoRun: true`, the default). Setting `database.connections.main.seeds.autoRun` to `false` prevents application-level sample tasks from running both at startup and during `db sample`.

## CLI commands and configuration

### Common CLI commands

```bash
# Preview and execute migrations and required seeds (sample data does not run by default)
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# Start development server and load all pending sample data together (both sample: true and sampleDataToken)
APP_SAMPLE_DATA=true pnpm dev

# Retroactively run all pending sample data on an existing development database (source development environment only)
pnpm nocobase db sample
pnpm nocobase db sample --all

# Align history checksums when drift is caused only by formatting or comments (without rerunning code)
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

How each database command handles seeds and sample data:

| Command | Behavior for required seeds and sample data |
| --- | --- |
| `pnpm nocobase db apply` | Runs pending required seeds after migrations on each selected connection (supports `--dry-run`). Skips `sample: true` by default; with `APP_SAMPLE_DATA=true`, also runs `sample: true` database seeds, but does not start the application or run `sampleDataToken` |
| `pnpm nocobase db sample` | **Source development environment only** (running inside a built `dist/` deployment directory fails with `DEVELOPMENT_ONLY`). Ignores `app.sampleData`, skips regular required seeds, runs pending `sample: true` database seeds on selected connections, and then initializes the application in the background (without listening on an HTTP port) to run `sampleDataToken` tasks; supports `--connection <name>` and `--all` |
| `pnpm nocobase db rollback` / `redo` | `rollback` neither rolls back nor reruns seeds; `redo` re-runs migrations and then executes any unrecorded pending seeds |
| `pnpm nocobase db repair` | Aligns history checksums of executed file seeds to current source files without re-executing code; does not affect history rows written by `sampleDataToken` |
| `pnpm nocobase db reset` | Drops managed table structures (including `__nocobase_seeds`) and reruns all migrations and required seeds; also runs `sample: true` seeds if `app.sampleData` is enabled |
| `pnpm nocobase db unlock` | Inspects and releases both migration locks and seed locks on selected connections (requires `--force` for active locks) |

### Application configuration

Configure seeds per connection under `database.connections.<name>.seeds` in `config.yml` (or `server/config/database.ts`), and control the sample data toggle with `app.sampleData` or the `APP_SAMPLE_DATA=true` environment variable (always keep disabled in production):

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

Common configuration options:

| Option | Default | Description |
| --- | --- | --- |
| `autoRun` | `true` for the default connection, `false` for others | Whether to run seeds automatically for this connection at startup |
| `directory` | `database/<connection>/seeds` | Custom seed directory path (resolved relative to the application root); mutually exclusive with `sources` |
| `sources` | Unset | Explicitly declares multiple seed sources; mutually exclusive with `directory` |
| `onChecksumMismatch` | `'warn'` | Policy when the source checksum of an executed seed changes (`'warn'` or `'error'`) |
| `tableName` | `'__nocobase_seeds'` | Custom seed history table name |
| `lockTableName` | `'__nocobase_seed_lock'` | Custom seed concurrency lock table name |
| `packageName` | `name` in the application's `package.json` | Source package name recorded in the history table |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Allowed file extensions to load |

> Unlike migrations, seeds allow history records from currently disabled plugins to remain in the history table (making it easy to toggle plugins on and off), so there is no `onMissingSource` option. However, if `directory` or `sources` is explicitly configured and the target directory does not exist, startup planning fails immediately.

## Execution internals and testing

### History table, checksums, and concurrency locks

- **Dedicated history table**: Seeds default to recording source package name, name, checksum, and execution timestamp in `__nocobase_seeds`; file seeds record their filename stem, while application-level sample tasks record `sample-data:<name>`. Because seeds do not support batch rollbacks, there is no `batch` concept like migrations have.
- **Checksums and concurrency locks**: `.manifest.json` artifact verification for file seeds, `onChecksumMismatch` handling, `db repair`, and concurrent re-entry protection via `__nocobase_seed_lock` all work identically to [Database migrations](migrations.md).
- **Programmatic API**: In custom scripts or tests, use `database.createSeeder(options)` (or `createSeeder()`) to call `run()`, `runSamples()`, `history()`, `repair()`, `lock()`, and `unlock()`, or call `validateSeeds()` to statically validate seed exports and naming without connecting to a database.

### Writing tests

Use `createDatabaseTest()` from `@nocobase/app-testing/server` to verify four core properties: static file validity, skipping `sample: true` by default, true write idempotency without overwriting user edits when replayed against a fresh history table, and on-demand `runSamples()` execution:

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

  test('writes defaults once and stays idempotent without history', async ({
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

    // Simulate an administrator editing the status title in the UI
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: 'In draft' } });

    // 2. Replay with a fresh history table: confirms write logic is idempotent and preserves custom edits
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

    // 3. Run sample seeds on demand
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

To test `sampleDataToken` tasks that depend on business services end-to-end, use `createAppTest({ createServer, config: { app: { sampleData: true } } })` from `@nocobase/app-testing/server` to boot an isolated test application, then assert both business records via the service and the `sample-data:<name>` history row via `seeder.history()`.

Run the same test suite against different databases by switching `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...`. For more testing utilities, see [Testing](../testing.md).

## Related documentation

- Manage schema changes, checksums, and migration locks: [Database migrations](migrations.md)
- Define logical collections, fields, and relations used by seed scripts: [Collections and fields](collections.md)
- Perform idempotent reads and upserts through Repository APIs: [Reading and writing with Repository](repositories.md)
- Isolated database test fixtures and application test suites: [Testing](../testing.md)
