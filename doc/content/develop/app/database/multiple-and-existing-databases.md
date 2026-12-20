---
title: Multiple and existing databases
metaDescription: Configure multiple managed and external database connections in NocoBase 3, organize per-connection migrations and handwritten metadata, select connections explicitly at runtime, and respect cross-connection boundaries.
---

An application can connect to several databases at once, mixing application-owned (`managed`) schemas with externally owned (`external`) schemas such as an existing CRM or ERP database. Connection names map to `database/<connection>/`, not to automatic module or tenant isolation.

## Managed vs external connections

Every connection declares its schema ownership through `schemaManagement`:

| Mode | Schema ownership and runtime behavior |
| --- | --- |
| `managed` | The application owns the schema. Migrations and seeds live under `database/<connection>/migrations/` and `seeds/`. Use one managed connection per physical database or schema; identical managed targets are rejected before task execution. |
| `external` | Another system owns the schema. The framework inspects the existing structure and overlays handwritten metadata under `database/<connection>/metadata/`. Startup and `--all` skip migrations and seeds; explicitly targeting an external connection for migrations, seeds, or Builder DDL fails. |

`external` defines schema ownership, not read-only permissions. Record read and write permissions still depend on database credentials and application authorization.

## Configure multiple connections

Preserve existing settings in `server/config/database.ts` and add named connections such as `analytics` (managed) and `externalCrm` (external). Connection names used by database tasks may contain only letters, digits, underscores, and hyphens.

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
      analytics: {
        dialect: 'sqlite',
        filename: paths.storage('analytics.sqlite'),
        schemaManagement: 'managed',
        migrations: { autoRun: false },
        seeds: { autoRun: false },
      },
      externalCrm: {
        dialect: 'sqlite',
        filename: paths.storage('external-crm.sqlite'),
        schemaManagement: 'external',
        naming: { underscored: true, tablePrefix: 'crm_' },
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

Keep these configuration details in mind:

- **Distinct targets**: Use different files or servers so two managed connections never point to the same physical database or schema. Hostname aliases, symlinks, and distinct history table names do not isolate collection metadata or schema ownership. External connections are excluded from the duplicate-ownership check.
- **Environment variable prefixes**: `connectionEnvironment('main')` binds `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL`, and `DB_FILENAME` only to `main`. Additional connections declare their own prefix (for example `connectionEnvironment('analytics', 'DB_ANALYTICS')`), merged into the same `env` map. Deployment YAML (`config.yml`) and environment variables override these defaults; check resolved targets before running commands. See [Configuration and secrets](../engineering/configuration-and-secrets.md).
- **Automatic driver loading**: Official dialect packages (`@nocobase/db-*`) are loaded automatically during `resolveDatabaseConfig()` once installed in `dependencies` and referenced by a configured dialect, so no explicit `drivers` registration is required. Custom dialects still require explicit registration in `drivers`. See [Database configuration and compatibility](database-configuration-and-compatibility.md).
- **System default connection**: Do not change `database.default` merely to query `analytics` or `externalCrm`. Plugin migrations, plugin seeds, and calls without an explicit connection name all follow `database.default`.

## Organize migrations and seeds for managed connections

Place migrations and seeds under each managed connection's directory:

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

A directory does not register a connection; its name must match `server/config/database.ts`. Connections without application-owned tasks need no empty directory. Each managed connection keeps its own schema, records, and migration/seed history.

Create `database/analytics/migrations/202611040003_create_analytics_events.ts`:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040003_create_analytics_events',
  async up({ builder }) {
    await builder.createCollection('events', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('name', { length: 120 }).notNull();
      collection.datetime('createdAt').notNull();
      collection.index('createdAt');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('events');
  },
});
```

If `events` needs initial records, place seeds under `database/analytics/seeds/`; see [Migrations and seeds](migrations-and-seeds.md).

### Apply changes to explicit connections

```bash
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics
pnpm nocobase collections generate --connection analytics --check
```

At startup, the default connection runs migrations and seeds automatically unless disabled, whereas non-default connections default to `autoRun: false`. When `autoRun` is enabled on multiple connections, startup runs `database.default` first and then other connections in ascending name order, running migrations before seeds within each connection.

Manual commands ignore `autoRun`. `--all` and `--connection` are mutually exclusive; `pnpm nocobase db apply --all --json` runs all managed connections in startup order, skips external connections, and stops at the first failure without rolling back earlier connections. See [CLI reference](../../reference/cli.md).

## Connect an existing database

When another system owns the physical schema, confirm tables, columns, primary keys, and business meaning with the database owner first. Suppose the external CRM database already contains:

- `crm_customers`: `id`, `display_name`, `email`
- `crm_orders`: `id`, `order_no`, `customer_id` (referencing `crm_customers.id`)

Metadata files describe these objects; they never create physical tables.

### Configure naming mappings and metadata

With `naming: { underscored: true, tablePrefix: 'crm_' }` on `externalCrm`, physical table `crm_orders` maps to logical Collection `orders` and column `customer_id` maps to field `customerId`. Metadata documents and Repositories always use these logical names.

At runtime, an external connection defaults to reading handwritten metadata from `database/<connection>/metadata/<name>.json`. You can override that path with a connection-level `metadataStore` or shared `database.metadataStore`, as long as it does not point to a generated `collections/` directory. Standalone `@nocobase/db` scripts must configure a metadata store explicitly; see [Database engine](../../framework/database-engine.md).

Create `database/externalCrm/metadata/customers.json`:

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM customers",
  "fields": {
    "displayName": {
      "title": "Display name"
    },
    "email": {
      "title": "Email address"
    }
  }
}
```

Create `database/externalCrm/metadata/orders.json`:

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM orders",
  "fields": {
    "orderNo": {
      "title": "Order number"
    }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Customer"
    }
  }
}
```

Titles and descriptions add context absent from the physical schema. The `customer` relation describes existing columns; it creates no columns or foreign keys and repairs no historical rows. Match `foreignKey` and `targetKey` to logical field names. Commit these handwritten JSON files to source control, and never edit generated files under `collections/` to preserve metadata.

### Refresh Collection information

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

Generated artifacts under `database/externalCrm/collections/` combine the inspected physical schema with handwritten metadata. Regenerate after metadata edits or external schema changes, inspect the resolved logical names, fields, and relations, and reload running applications so caches stay current. Resolve missing columns with the external schema owner rather than adding application migrations to the external connection.

## Select connections explicitly in business services

Pass the container-resolved `DatabaseManager` and an authorization-derived `RepositoryPolicy` into service functions, and always select non-default connections explicitly:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function listAnalyticsEvents(
  database: DatabaseManager,
  policy: RepositoryPolicy,
) {
  return database.connection('analytics').repository('events')
    .withPolicy(policy)
    .findMany({
      select: (s) => s.fields('id', 'name', 'createdAt'),
      sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
      limit: 20,
    });
}
```

Querying an external connection with a declared relation follows the same pattern, with a policy authorizing both the selected order fields and the included customer relation fields:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function listCrmOrders(
  database: DatabaseManager,
  policy: RepositoryPolicy,
) {
  return database.connection('externalCrm').repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) => s.fields('id', 'orderNo')
        .include('customer', (customer) => customer.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

`database.repository('events', 'analytics')` also selects a connection explicitly. Omitting the connection name falls back to `database.default`, which is easy to overlook when two connections share table names. Never construct a new `DatabaseManager` or connection pool per request.

For read-only external access, restrict both the database credentials and the exposed application operations. `include()` does not grant relation access; if orders and customers need separate business scopes, query them with separate policies; see [Querying and repositories](querying-and-repositories.md). Adding a connection or metadata file never exposes HTTP endpoints automatically; explicitly configure `connection: 'externalCrm'`, allowed operations, and policies when registering routes as shown in [HTTP routes and APIs](../server/routes-and-apis.md).

## Cross-connection boundaries

- **Transaction scope**: A transaction covers only its own connection. Updating both `main` and `analytics` is not atomic even inside a `main` transaction; design explicit compensation or asynchronous synchronization instead. See [Transactions and concurrency](transactions-and-concurrency.md).
- **No cross-connection relations**: Do not model joins across two connections as an ordinary Collection relation. Query each connection separately and compose the results in service code.
- **Consistent authorization**: Secondary and external connections still require business authorization policies.

## Verify

- Confirm that applying `analytics` migrations leaves `main` unchanged and that explicit queries hit the intended database even when table names overlap.
- For external connections, verify physical-to-logical naming, fields, relations, missing-relation handling, externally deleted records, and expected write restrictions using real credentials.
- Verify that Builder DDL, migrations, and seeds are refused on external connections, and do not bypass schema ownership through a low-level client.
- Validate connectivity with `pnpm nocobase config check` and test dialects, types, primary keys, and migrations against your deployment database before production rollout.
