---
title: Configuration extensions
metaDescription: Separate static package.json portal metadata, AppConfig runtime sections, database tables, and client options in NocoBase 3 portals, auto-wire server/config factories with full package names, and follow live-update and uninstall retention semantics.
---

Portals share the host application's `AppConfig` runtime configuration architecture and reuse the exact same pure config factory, template file, and `nocobase.appConfig` manifest contract as standard plugins. For `replaces`, `defineConfigVariant`, defensive settings routes, and writable configuration migrations, see [Configuration extensions](../../plugins/extensions/configuration.md). For core `defineAppConfig()`, `writable`, `apply`, and `planLeafPatch` concepts, see [Custom configuration](../../app/configuration.md). This page focuses on portal-specific boundaries, auto-wiring, safe runtime reads, and lifecycle retention.

## Configuration boundaries in a portal

Before adding parameters to a portal, place each setting in the right boundary:

| Boundary | Location and owner | Best for |
| --- | --- | --- |
| **Portal static identity metadata** | `nocobase.title`, `nocobase.description`, and `nocobase.portal` in `package.json` | Display title, summary, URL `key`, built-in `icon`, and `tone`, validated strictly at startup by `@nocobase/portal-metadata` (see [Portal structure](../start/portal-structure.md)) |
| **Server runtime config** | `defineAppConfig()` factory in `server/config.ts`, mounted by the host at `server/config/<name>.ts` | Deployment parameters, integration secrets, global switches, live-editable thresholds and policies |
| **Portal business tables** | Tables created in `database/main/migrations/` | Multi-record domain rules, warehouse profiles, templates, per-role or per-entity records (see [Database extensions](database.md)) |
| **Client plugin options** | Arguments passed to the client plugin factory | Build or composition-time frontend wiring switches not stored in `config.yml` |

Follow two strict rules:

- **Never put mutable runtime secrets or thresholds in `package.json`**: `nocobase.portal` is a strict static identity object frozen at startup. Undeclared fields fail immediately with `PortalManifestError`, and `package.json` metadata is bundled into client route manifests.
- **Never read `config.yml` or `process.env` directly inside portal services or routes**: declare environment mappings through `defineAppConfig({ env })` and read merged values exclusively through `AppConfig`.

## Export a side-effect-free config factory and auto-wiring manifest

### Write `server/config.ts` and the thin template

Create a pure configuration module at `server/config.ts`. Importing it must never open network connections, access the database, or read `process.env` directly:

```ts
// packages/app-portal-inventory/server/config.ts
import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface InventoryConfig {
  readonly defaultPageSize: number;
  readonly lowStockThreshold: number;
  readonly syncTimeoutMs: number;
  readonly webhookSecret?: string;
}

export function defineInventoryConfig(
  overrides: Partial<InventoryConfig> = {},
): AppConfigFactory<InventoryConfig> {
  return defineAppConfig<InventoryConfig>({
    defaults: {
      defaultPageSize: overrides.defaultPageSize ?? 20,
      lowStockThreshold: overrides.lowStockThreshold ?? 10,
      syncTimeoutMs: overrides.syncTimeoutMs ?? 15_000,
    },
    fields: {
      defaultPageSize: {
        type: 'number',
        description: 'Default item count per inventory page.',
        examples: [20, 50, 100],
      },
      lowStockThreshold: {
        type: 'number',
        description: 'Minimum quantity before raising a low-stock alert.',
        examples: [5, 10, 25],
      },
      syncTimeoutMs: {
        type: 'number',
        description: 'Maximum timeout in milliseconds for stock sync jobs.',
      },
      webhookSecret: {
        type: 'string',
        description: 'Shared secret for verifying warehouse webhook callbacks.',
      },
    },
    secret: ['webhookSecret'],
    writable: ['defaultPageSize', 'lowStockThreshold', 'webhookSecret'],
    apply: {
      defaultPageSize: 'live',
      lowStockThreshold: 'live',
      webhookSecret: 'live',
      syncTimeoutMs: 'restart',
    },
    public: ['defaultPageSize'],
    env: {
      INVENTORY_DEFAULT_PAGE_SIZE: envInteger('defaultPageSize'),
      INVENTORY_LOW_STOCK_THRESHOLD: envInteger('lowStockThreshold'),
      INVENTORY_SYNC_TIMEOUT_MS: envInteger('syncTimeoutMs'),
      INVENTORY_WEBHOOK_SECRET: envString('webhookSecret', {
        secret: true,
        required: false,
      }),
    },
    validate(value, context) {
      if (!Number.isInteger(value.defaultPageSize) || value.defaultPageSize < 1 || value.defaultPageSize > 100) {
        context.error('defaultPageSize', 'Expected an integer between 1 and 100.');
      }
      if (!Number.isInteger(value.lowStockThreshold) || value.lowStockThreshold < 0) {
        context.error('lowStockThreshold', 'Expected a non-negative integer.');
      }
      if (!Number.isInteger(value.syncTimeoutMs) || value.syncTimeoutMs < 1_000) {
        context.error('syncTimeoutMs', 'Expected at least 1000 ms.');
      }
    },
  });
}

export const inventoryConfig: AppConfigFactory<InventoryConfig> = defineInventoryConfig();
```

Re-export `defineInventoryConfig`, `inventoryConfig`, and `type InventoryConfig` from `server/index.ts`, then add a thin template file at `templates/server/config/inventory.ts`:

```ts
// packages/app-portal-inventory/templates/server/config/inventory.ts
import { inventoryConfig } from '@nocobase/app-portal-inventory/server';

export default inventoryConfig;
```

Add `tsconfig.templates.json` (`include: ["templates/**/*.ts"]`) and include it in `pnpm typecheck` so template imports never drift out of sync with exports.

### Declare manifest entries in `package.json` and `server/plugin.ts`

Include `"templates"` in `package.json#files` and declare `nocobase.appConfig` alongside `nocobase.portal`:

```json
{
  "name": "@nocobase/app-portal-inventory",
  "files": ["client", "server", "database", "dist", "templates", "README.md"],
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    },
    "appConfig": {
      "namespace": "inventory",
      "configFile": "server/config/inventory.ts"
    }
  }
}
```

Declare `requiredConfigSections` in `server/plugin.ts` as a safety net so missing host config sections fail clearly before startup:

```ts
// packages/app-portal-inventory/server/plugin.ts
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
  requiredConfigSections: ['inventory'],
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

- `nocobase.appConfig.namespace` must be a camelCase section name (such as `inventory`), matching the top-level key in `config.yml` and the entry in `server/config/index.ts`.
- `nocobase.appConfig.configFile` must be a kebab-case `.ts` file directly under `server/config/` (never `server/config/index.ts`), copied from `templates/<configFile>`.

## Auto-wire into the host application with the full package name

Because `plugin-registration.ts` checks `isPluginPackageName`, `app-portal-*` packages run through the exact same automatic configuration wiring pipeline as `app-plugin-*` packages.

> [!IMPORTANT]
> Always pass the portal's **full scoped package name** (for example `@nocobase/app-portal-inventory`) to `plugin register` or `plugin unregister`. Short names expand to `@nocobase/app-plugin-*` and do not match portal packages.

Run registration and configuration checks from the host App root:

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --json
pnpm nocobase config env
```

- `plugin register` copies `templates/server/config/inventory.ts` to the host App's `server/config/inventory.ts` and appends the import and section entry to `defaultAppConfigs({ ... })` in `server/config/index.ts`.
- `pnpm nocobase plugin unregister @nocobase/app-portal-inventory` removes `server/config/inventory.ts` and its entry automatically only when the file still matches the unmodified template, preserving host customizations.

## Reading configuration safely in portal server and client

### Server routes, services, and apply modes

In NocoBase 3, the configuration accessor is exposed on `AppPluginApplication` via `app.config`:

- **Read per request in `definePortalApiRoutes`**: `createRouter: (app) => ...` receives `AppPluginApplication`. Read `app.config.get<InventoryConfig>('inventory')` inside the route handler rather than caching `writable` fields when building the router, so `apply: 'live'` updates take effect immediately:

```ts
// packages/app-portal-inventory/server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';
import type { InventoryConfig } from './config.js';

const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);

    return new Hono<PortalApiEnv>().get(
      '/materials',
      authz.guard(MATERIALS.view),
      async (c) => {
        // Read per request so apply: 'live' updates take effect immediately
        const config = app.config.get<InventoryConfig>('inventory');
        const pageSize = config?.defaultPageSize ?? 20;
        const lowStockThreshold = config?.lowStockThreshold ?? 10;
        return c.json({
          data: [],
          meta: { pageSize, lowStockThreshold },
        });
      },
    );
  },
});

export default routes;
```

- **Respect startup phases and apply modes in `ServiceProvider` and domain services**:
  - Never read a `writable` section during `ServiceProvider.register()` (which emits `CONFIG_READ_BEFORE_STORE`); read it in `boot()`, inside the portal's `start(onStop)`, or at operation time. Pass `this.app.config` into domain services that need runtime configuration.
  - For resources that react to `apply: 'live'` changes (such as reconfiguring a client or updating thresholds), subscribe via `this.app.config.subscribe<InventoryConfig>('inventory', ...)` inside `start(onStop)` or `ServiceProvider.boot()`, and clean up the unsubscribe callback in `onStop` or `stop()`.
  - For `apply: 'restart'` fields (such as `syncTimeoutMs`), read them during startup and require an application restart for updates to take effect.
- **Browser-visible public keys**: for keys listed in `public` (such as `defaultPageSize`), ship a `PublicAppConfig` module augmentation in `client/index.ts` (`declare module '@nocobase/app-client' { interface PublicAppConfig { inventory?: { readonly defaultPageSize?: number } } }`) and read them in portal components through `useClientApplication().config.public.get('inventory.defaultPageSize')`. Never place sensitive credentials in `public`.

### Configuration retention on portal disable and uninstall

Disabling or uninstalling a portal in Portal management stops its active runtime resources and blocks page and API access, but **retains its configuration section and stored values**:

- The host's `server/config/inventory.ts`, any `config.yml` values, and administrator-saved `writable` overrides in `configEntries` remain intact until explicitly removed or migrated.
- Re-enabling or reinstalling the portal restores those settings immediately without re-entering environment parameters or secrets.
- When a future portal version renames or retires a `writable` path, migrate stored overrides and sealed secrets with `@nocobase/app-plugin-config/server/migration` (see [Configuration extensions](../../plugins/extensions/configuration.md) and [Lifecycle and host integration](../lifecycle-and-host.md)).

## Related documentation

- Plugin config factories, `replaces`, `defineConfigVariant`, defensive settings routes, and writable config migrations: [Configuration extensions](../../plugins/extensions/configuration.md)
- Application-level custom configuration, reading, live updates, and CLI checks: [Custom configuration](../../app/configuration.md)
- Portal server entrypoint, `ServiceProvider`, and `definePortalApiRoutes`: [Server extensions](server.md)
- Persisting multi-record domain rules in portal tables: [Database extensions](database.md)
