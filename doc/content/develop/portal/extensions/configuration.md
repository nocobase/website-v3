---
title: Configuration extensions
metaDescription: "Learn the portal-specific configuration conventions in NocoBase 3: separating static package.json#nocobase.portal metadata from runtime config, registering portals with full package names, reading per request in definePortalApiRoutes, and configuration retention on disable and uninstall."
---

As an independent business domain mounted inside a host application, an Enterprise portal also needs to manage runtime settings such as external credentials, timeout thresholds, and feature toggles. Portals share the exact same `AppConfig` infrastructure as standard plugins, including config factories, zero-template mounting, `sectionSettings()`, dynamic variants, and config store migrations (see [Developing plugins > Configuration extensions](../../plugins/extensions/configuration.md) and [Server configuration](../../app/server/configuration.md)).

However, portals differ slightly from regular plugins in identity metadata, package registration, and disable/uninstall lifecycles. This page focuses on those three portal-specific conventions so you can bridge the differences quickly after learning plugin configuration.

## 1. Separate static `nocobase.portal` metadata from runtime configuration

Portals include an additional layer of static identity metadata frozen at startup. Do not confuse it with runtime configuration:

| Configuration type | Owner and entry point | Best for |
| --- | --- | --- |
| **Portal static identity metadata** | `nocobase.title`, `nocobase.description`, and `nocobase.portal` in `package.json` | Portal name, summary, URL `key`, `icon`, and `tone` (see [Portal structure](../start/portal-structure.md)) |
| **Runtime server and client config** | `defineServerPlugin({ config })` (mark browser-readable fields `public: true`) and optional `defineClientPlugin({ config })` | Deployment parameters, external credentials, live-editable thresholds, and browser-only code hooks |
| **Portal business tables** | `database/main/migrations/` | Multi-record business rules, templates, and role-scoped data (see [Database extensions](database.md)) |

The portal name, description, icon, and tone displayed in **System settings › Portals** come from static identity metadata in `package.json`, not from runtime `AppConfig`:

![System settings › Portals list: name, description, icon, and tone come from static package.json#nocobase.portal metadata, decoupled from install state and runtime config](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

- **Never put mutable runtime parameters or secrets in `package.json`**: `nocobase.portal` is strictly validated by `@nocobase/portal-metadata`; unknown keys trigger `PortalManifestError`, and metadata is bundled with client route manifests.
- **Never read or write `config.yml` directly or read `process.env` ad hoc**: declare `env` mappings inside `defineAppConfig()` `fields` and read values through `app.config`.

## 2. Zero-template mounting and full package name registration

Mount your side-effect-free config factory directly via `config` in the portal's `server/plugin.ts`. You do not need a `templates/` directory or `nocobase.appConfig` in the portal package (`package.json` only keeps the portal identity under `nocobase.portal`):

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> Always pass the portal's **full scoped package name** (for example `@nocobase/app-portal-inventory`) when running `plugin register` or `plugin unregister`. Short names expand to `@nocobase/app-plugin-*` and will not match portal packages.

After registration, validate the configuration with the standard CLI commands (the host's `server/config/` and `client/config/` need no changes unless the host creates a same-named section file to override defaults):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. Safe portal route reads and disable/uninstall retention

### Read per request in `definePortalApiRoutes`

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` receives `AppPluginApplication`. Call `app.config.get()` inside each request handler instead of caching `writable` fields in the outer `createRouter` closure, so `apply: 'live'` changes take effect immediately (`liveMode: 'read-on-use'` is the default and requires no manual subscription):

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // Read per request so online updates take effect immediately
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

If a portal maintains a long-lived connection or scheduled client and caches config inside `start(onStop)`, declare `liveMode: 'subscribe'` on the section, subscribe via `app.config.subscribe()`, and unsubscribe in `onStop`.

### Retain saved configuration on disable and uninstall

When you disable or uninstall a portal in Portal management, the system stops its long-lived resources and blocks all page and API access, but **does not delete the portal's saved configuration values**:

![Uninstall portal confirmation dialog: business data and runtime configuration are retained on uninstall and restored automatically upon reinstall](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- Host override files, `config.yml` sections, and administrator-saved `writable` overrides in `configEntries` all remain intact and take effect again automatically when the portal is re-enabled or reinstalled.
- When a future release renames or removes a writable path, use the standard plugin migration helpers from `@nocobase/app-plugin-config/server/migration` to migrate stored values and sealed secrets (see [Developing plugins > Configuration extensions](../../plugins/extensions/configuration.md) and [Lifecycle and host](../lifecycle-and-host.md)).

## Related documentation

- Dual-side zero-template config factories, override rules, dynamic variants, and upgrade migrations: [Developing plugins › Configuration extensions](../../plugins/extensions/configuration.md)
- Application-level server and client configuration basics: [Server › Configuration](../../app/server/configuration.md), [Client › Configuration](../../app/client/configuration.md)
- Portal server entry points and database extensions: [Server extensions](server.md), [Database extensions](database.md)
