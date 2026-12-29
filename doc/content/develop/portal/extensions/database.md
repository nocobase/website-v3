---
title: Database extensions
metaDescription: "Declare named database connections in a NocoBase 3 portal's server/plugin.ts, follow immutable migration, nocobase-db-manifests, and installation seed rules, and understand database execution across the portal lifecycle and single-owner table boundaries."
---

Portals reuse NocoBase 3's standard server plugin migration, seed, and multi-connection runtime while adding portal-specific conventions for named connection declarations, one-time installation seeds, lifecycle execution semantics, and shared table ownership. For general schema builders, queries, and connection configuration, see [Database extensions](../../plugins/extensions/database.md) and [Connections and dialects](../../app/database/connections-and-dialects.md); for server routing and services, see [Server extensions](server.md); for the full installation state machine, see [Lifecycle and host](../lifecycle-and-host.md).

## Declaring named database connections in `server/plugin.ts`

Declare a portal's database task sources under `database.connections` in `server/plugin.ts` using `defineServerPlugin`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` owns the database tasks and must match `name` in `package.json`.
- `baseDir` is the absolute root for relative directory resolution: it points to the package root in source mode and to `dist/` in compiled `dist/server/plugin.js`.
- Never execute schema changes or data writes as module import side effects; express all schema evolution and initialization through migrations and seeds.

### Why `main: {}` is intentional

`main: {}` under `database.connections` is **not** a connection string, **not** an empty credential placeholder, and **not** a request to provision a new database. It declares that this portal contributes database tasks to the host-owned named connection `main`, using the conventional folders relative to `baseDir`:

```text
database/main/migrations/
database/main/seeds/
```

More generally, an empty object for any named connection `<conn>` defaults to `database/<conn>/migrations/` and `database/<conn>/seeds/`. The host application owns the connection definition, database driver, credentials, and task settings (see [Database extensions](../../plugins/extensions/database.md) and [Connections and dialects](../../app/database/connections-and-dialects.md)). When preserving an existing flat directory or legacy layout, specify explicit relative paths on the connection entry:

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

Do not move or rename already-executed migrations or seeds merely to adopt the default folder structure, as doing so invalidates recorded task history and source checksums.

### Declaring additional named connections

When a portal stores data in a separate host-configured database (for example, a named connection called `warehouse`), add that key under `database.connections`:

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

Keep these rules in mind for additional named connections:

- **The host must configure the connection and driver first**: Declaring a connection key never provisions a database. The host App must define the connection in configuration and install its dialect driver.
- **Startup `autoRun` or a complete task plan**: Portal installation verifies and runs pending migrations and seeds across every declared connection. Enable migration and seed `autoRun` on the connection for startup execution, or execute a complete database task plan covering all required connections.
- **No cross-database transactions**: Transactions do not span multiple named connections. If a task fails on any connection, the portal remains unavailable while each connection retains its execution history so retries resume safely after fixing the cause (see [Lifecycle and host](../lifecycle-and-host.md)).

## Migrations, business seeds, and `nocobase-db-manifests`

### Immutability rules and manifest generation

Portal migrations and seeds follow the same immutability and global ordering guarantees as other plugins (see [Database migrations](../../app/database/migrations.md) and [Seeds and sample data](../../app/database/seeds.md)):

- **Never edit or delete already-executed migrations or seeds**: Keep their source files intact in the package even when a portal is disabled or uninstalled. Upgrades, reinstallation, and startup validation all verify task names and source SHA-256 checksums against those files.
- **Keep `nocobase-db-manifests` in the `build` script**: The scaffolded `package.json` runs `nocobase-db-manifests` immediately after TypeScript compilation so compiled `dist/` outputs preserve source task identities and checksums. Do not remove it:

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### Installation seed vs. business seeds

The portal generator creates `database/main/seeds/portal_<id>_installation.ts`, which calls `seedPortalInstallation` from `@nocobase/app-plugin-multi-portal/server`:

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **One-time idempotent initialization**: `seedPortalInstallation(context, manifest, false)` creates a `portalInstallations` row (`installed: false`) only when absent and never overwrites an existing installation or enabled state.
- **Do not modify it to force startup installation**: Never edit an executed installation seed to reset a portal or force installation on every restart. Standalone hosts that pre-install portals on a brand-new database should control that in a host-owned initialization seed (see [Lifecycle and host](../lifecycle-and-host.md)).
- **Separate required business seeds from demo data**: Business seeds should contain only stable baseline records required for the portal to operate and must be idempotent. Keep demonstration or sample records in an explicit demo initialization flow or test fixtures rather than unconditional production seeds.

## Database execution across the portal lifecycle and table ownership

### Install, upgrade, and uninstall semantics

Portal database tasks execute under the Multi-portal lifecycle lock and follow the portal's installation state (see [Lifecycle and host](../lifecycle-and-host.md) for the full six-state machine and retry details):

| Lifecycle phase | Database execution behavior |
| --- | --- |
| **Install** | Verifies that every prerequisite portal in `dependencies` is installed, then applies all pending migrations and seeds across every declared named connection before invoking `start(onStop)` |
| **Upgrade** | On application restart, applies newly added incremental migrations and seeds **only** for portals already in the `installed` state; uninstalled portals are never installed automatically by a code update |
| **Uninstall** | Stops runtime resources and sets `installed: false`, while **retaining all business data, configuration records, and migration and seed execution history** without dropping tables or rolling back schema |
| **Failure and retry** | Any failed connection task marks the portal `failed` (`errorStep: 'database'`) while preserving completed task history on every connection; fix the connection or script and retry through supported lifecycle flows |

> [!WARNING]
> Never edit internal `portal*` tables manually, delete task history rows, or rewrite checksums to bypass a failed state.

### Single-owner rule for shared tables

When multiple portals share a host database and reference common master data (for example, an Orders portal reading materials maintained by an Inventory portal), enforce strict schema ownership:

- **One owner per shared table**: A single provider portal owns each shared table and all of its migrations. Consuming portals must never duplicate schema migrations or import private internal files from the provider.
- **Collaborate through public contracts**: Consuming portals access shared data through the provider's publicly exported `ServiceToken` or authenticated HTTP API, and declare prerequisite portal IDs in `dependencies` inside `PortalProvider.register()` (alongside npm package dependencies in `package.json`); see [Server extensions](server.md) and [Lifecycle and host](../lifecycle-and-host.md).
- **Sharing a database never bypasses authorization**: Even when two portals share one named connection, every read and write must enforce caller permissions and data scopes through `c.var.authz.policy(...)` and `repository.withPolicy(policy)`. Declaring `dependencies` never grants data access.

After implementing migrations and persistence, verify up/down migrations, create-and-read flows, and unauthorized-access denials against a real test database (see [Testing](../delivery/testing.md)).

## Related documentation

- Consume shared tables across portals via `ServiceToken` and `dependencies`: [Server extensions](server.md)
- Six-state portal installation lifecycle, failure retries, and retention semantics: [Lifecycle and host](../lifecycle-and-host.md)
- Test portal migrations, seed replay, and persistence boundaries: [Testing](../delivery/testing.md)
- General schema migration patterns and `describeMigration()` testing: [Database migrations](../../app/database/migrations.md)
