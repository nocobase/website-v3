---
title: Connecting external databases
metaDescription: "Configure multiple database connections and connect existing external databases in NocoBase 3: compare managed and external modes, add named connections with config.yml and connectionEnvironment(), author metadata and naming mappings for external databases, and select connections explicitly in services and HTTP routes."
---

A single NocoBase 3 application can connect to multiple databases simultaneously: you can attach additional managed databases whose schemas are owned by the application (`managed`), or connect to existing databases whose schemas are maintained by external systems such as a CRM or ERP (`external`). Connection names map to `database/<connection>/` directories solely for organizing database tasks and Collections; they are not business module names or tenant isolation rules.

## Two connection modes: `managed` and `external`

Every connection declares schema ownership through `schemaManagement`:

| Mode | Schema ownership | Runtime and CLI behavior |
| --- | --- | --- |
| `managed` (default) | Owned by this application | Maintains migrations and seeds under `database/<connection>/migrations/` and `seeds/`. Only one managed connection may target a given physical database or schema; duplicate targets are rejected |
| `external` | Owned by an external system | The framework reads existing physical table structures and overlays handwritten metadata from `database/<connection>/metadata/`. Startup and `db apply --all` skip the connection automatically; explicitly running migrations, seeds, or Builder DDL throws an error |

> [!IMPORTANT] `external` is not a read-only permission switch
> `schemaManagement: 'external'` only prevents the application from altering physical table structures (DDL); it does not block data writes. To enforce read-only access to an external database, restrict both the database account's privileges (grant `SELECT` only) and the application's authorization policies and exposed API operations.

## Adding named connections

Connection names may contain only letters, digits, underscores, or hyphens (such as `analytics` or `externalCrm`).

### 1. Declare connections in `config.yml`

Declare additional connections directly under `database.connections` in `config.yml` (the corresponding database driver must already be installed in the application's production `dependencies`; see [Database connections and dialects](connections-and-dialects.md)):

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # Scenario A: Additional database managed by this application (e.g., analytics)
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # Password injected via environment variable DB_ANALYTICS_PASSWORD
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # Scenario B: Existing database whose schema is maintained by an external system
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # Password injected via environment variable DB_EXTERNAL_CRM_PASSWORD
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. Bind dedicated environment variables in `server/config/database.ts` (as needed)

The default `connectionEnvironment('main')` binds `DB_*` environment variables only to `main`. If you need dedicated environment variable prefixes for additional connections (such as `DB_ANALYTICS_*` or `DB_EXTERNAL_CRM_*`) or code-level connection defaults, edit `server/config/database.ts`:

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

Keep three ground rules in mind when configuring multiple connections:

- **Do not change `database.default` just to query another database**: Plugin migrations, built-in tables, and default reads or writes without an explicit connection name all follow `database.default`.
- **Two `managed` connections must never point to the same physical database or schema**: Hostname aliases, symlinks, or changing migration history table names do not isolate Collection ownership. `external` connections are not subject to this check.
- **Validate configuration after edits**: Run `pnpm nocobase config check` to verify driver dependencies and connectivity for all newly added connections.

## Scenario 1: Connecting an existing external database (`external`)

Suppose the external CRM database already contains two physical tables:

- `crm_customers`: `id`, `display_name`, `email`
- `crm_orders`: `id`, `order_no`, `customer_id` (referencing `crm_customers.id`)

Complete the integration in three steps:

### Step 1: Configure naming mapping (`naming`)

Configuring `naming: { underscored: true, tablePrefix: 'crm_' }` on `externalCrm` automatically maps physical table `crm_orders` to logical Collection `orders` and physical column `customer_id` to logical field `customerId`. Subsequent metadata files and Repository queries use these logical names consistently.

### Step 2: Author handwritten metadata (`metadata/`)

At runtime, the application defaults to reading `database/<connection>/metadata/<logical-collection>.json` to supplement titles, descriptions, and logical relations absent from the physical database (you can customize the path with a connection-level `metadataStore`, as long as it does not point to the generated `collections/` directory). Metadata files **only describe existing structure and never create tables, columns, or foreign keys**; commit them to Git.

Create `database/externalCrm/metadata/customers.json`:

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM Customers",
  "fields": {
    "displayName": { "title": "Customer Name" },
    "email": { "title": "Email Address" }
  }
}
```

Create `database/externalCrm/metadata/orders.json` (`foreignKey` and `targetKey` use the mapped logical field names):

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM Orders",
  "fields": {
    "orderNo": { "title": "Order Number" }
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

### Step 3: Generate Collection views and refresh after external schema changes

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

This command merges the external database's physical structure with your handwritten metadata and writes the result to `database/externalCrm/collections/` (do not edit generated files under `collections/` manually).

> [!TIP] How to sync after the external system alters tables
> When the external system adds or drops tables or columns, update `database/externalCrm/metadata/*.json` as needed, rerun `pnpm nocobase collections generate --connection externalCrm`, and restart the running application to refresh in-memory caches. Missing columns must be handled by the external system's maintainer; do not add application migrations to an `external` connection.

## Scenario 2: Managing an additional application database (`managed`)

For additional databases managed by this application (such as `analytics`), create a dedicated directory matching the connection name:

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

Directory names must match the configured connection names; connections without tasks need no empty directory. Migrations and seeds use the exact same authoring syntax as the main database (see [Database migrations](migrations.md) and [Seeds and sample data](seeds.md)); specify the target connection with `--connection` when running CLI commands:

```bash
# Preview and apply migrations and seeds for analytics only (without affecting main)
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# Verify the generated Collection view for this connection
pnpm nocobase collections generate --connection analytics --check

# Apply all managed connections in order (default connection first, then ascending by name; skips external connections automatically and stops on first failure)
pnpm nocobase db apply --all
```

At application startup, the default connection (`main`) runs migrations and seeds automatically by default, while other connections default to `autoRun: false`. Running `db apply` manually ignores `autoRun`.

## Selecting connections explicitly in business code and APIs

### Querying in server-side code

Resolve `databaseManagerToken` from the application container, select the connection explicitly via `db.connection('<connection>')` (or shorthand `db.repository('orders', 'externalCrm')`), and bind the request's authorization policy `RepositoryPolicy`:

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **Always pass the connection name explicitly**: Omitting it falls back to `database.default`, which easily queries the wrong database when two databases share table names. Never instantiate a temporary `DatabaseManager` or connection pool inside a request handler.
- **Relation authorization checks**: `include('customer', ...)` does not automatically grant read access to the related Collection; the supplied `policy` must authorize both the order fields and the included customer fields (see [Reading and writing with Repository](repositories.md)).

### Exposing an external connection explicitly in HTTP APIs

Adding a connection or metadata file never exposes HTTP endpoints automatically. To expose standard query endpoints, use `defineRepositoryApiRoutes()` to explicitly declare `connection`, allowed actions, and a read-only policy (note that this helper does not bundle authentication middleware; combine it with authentication and authorization before exposing in production; see [Routes](../server/routes.md) for complete usage):

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## Cross-connection boundaries

- **Transactions do not span connections**: A transaction covers only its single connection (for example `db.connection('analytics').transaction(...)`). Writing to `analytics` inside a `main` transaction is not atomic across databases; use explicit compensation or asynchronous synchronization instead (see [Transactions](transactions.md)).
- **No cross-connection relational queries**: Do not configure Collections belonging to different connections as relations for direct `include()`. Query each connection separately in your service layer and compose the results.
- **Bind business authorization consistently**: Whether a connection is `managed` or `external`, always enforce the application's authentication and authorization policies when exposing it to clients or external callers.

## Related documentation

- Main database drivers, connection parameters, and version limits: [Database connections and dialects](connections-and-dialects.md)
- Schema definitions, migrations, and initial data: [Collections and fields](collections.md), [Database migrations](migrations.md), [Seeds and sample data](seeds.md)
- Repository reads/writes, authorization policies, and transactions: [Reading and writing with Repository](repositories.md), [Transactions](transactions.md)
- Exposing data APIs and server configuration: [Routes](../server/routes.md), [Server › Configuration](../server/configuration.md)
