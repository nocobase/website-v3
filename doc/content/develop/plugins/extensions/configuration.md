---
title: Configuration extensions
metaDescription: Learn how NocoBase 3 plugins separate server config factories, client plugin options, and DB tables, configure nocobase.appConfig auto-wiring and replaces, extend host dynamic variants, and migrate writable entries with @nocobase/app-plugin-config/server/migration.
---

In NocoBase 3, the host application owns deployment files and composition roots, while each plugin participates through side-effect-free config factories, package manifest metadata, and plugin-owned settings APIs. Core concepts such as `defineAppConfig()`, `writable`, `apply`, and `planLeafPatch` are covered in [Custom configuration](../../app/configuration.md). This page focuses on **plugin-specific packaging, auto-wiring, host variant extensions, and upgrade migrations**.

## Three configuration boundaries in plugins

Before adding options to a plugin, classify where each setting belongs:

| Boundary | Owned by | Best for |
| --- | --- | --- |
| **Server runtime config (`AppConfig` section)** | Plugin exports a `defineAppConfig()` factory; host wires `server/config/<name>.ts` | Environment settings, credentials, switches, live-editable policies, backend selection |
| **Client plugin factory options** | Code arguments passed to `create<Name>ClientPlugin(options)` | Build/composition-time UI customization (hiding an entry, default redirect), not in `config.yml` |
| **Plugin database tables** | Tables created in `database/migrations/` | Multi-record business entities (rule sets, templates, account mappings, per-team records) |

Plugins must never read or write `config.yml` directly, read `process.env` ad hoc, or assume that the host application has enabled the runtime database config store.

## Export a config factory and auto-wiring metadata

When a plugin needs its own configuration section, combine a **pure config factory + `templates/server/config/*.ts` + `nocobase.appConfig`** so `pnpm nocobase plugin register` and `unregister` wire and clean up `server/config/index.ts` automatically.

### Write a side-effect-free factory and template

Define a dedicated pure config module (such as `server/config.ts`) and re-export it from the plugin's `./server` or `./config` entry. Importing this module must never open connections, touch the database, or read `process.env`:

```ts
// server/config.ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReportsConfig {
  readonly defaultPageSize: number;
  readonly exportTimeoutMs: number;
}

export function defineReportsConfig(
  overrides: Partial<ReportsConfig> = {},
): AppConfigFactory<ReportsConfig> {
  return defineAppConfig<ReportsConfig>({
    defaults: {
      defaultPageSize: overrides.defaultPageSize ?? 50,
      exportTimeoutMs: overrides.exportTimeoutMs ?? 30_000,
    },
    fields: {
      defaultPageSize: {
        type: 'number',
        description: 'Default row count per report page.',
        examples: [20, 50, 100],
      },
      exportTimeoutMs: {
        type: 'number',
        description: 'Maximum export execution time in milliseconds.',
      },
    },
    writable: ['defaultPageSize'],
    apply: {
      defaultPageSize: 'live',
      exportTimeoutMs: 'restart',
    },
    public: ['defaultPageSize'],
    env: {
      REPORTS_DEFAULT_PAGE_SIZE: envInteger('defaultPageSize'),
      REPORTS_EXPORT_TIMEOUT_MS: envInteger('exportTimeoutMs'),
    },
    validate(value, context) {
      if (!Number.isInteger(value.defaultPageSize) || value.defaultPageSize < 1) {
        context.error('defaultPageSize', 'Expected a positive integer.');
      }
      if (!Number.isInteger(value.exportTimeoutMs) || value.exportTimeoutMs < 1_000) {
        context.error('exportTimeoutMs', 'Expected at least 1000 ms.');
      }
    },
  });
}

export const reportsConfig: AppConfigFactory<ReportsConfig> = defineReportsConfig();
```

Add a thin template file at `templates/server/config/reports.ts`:

```ts
// templates/server/config/reports.ts
import { reportsConfig } from '@acme/app-plugin-reports/server';

export default reportsConfig;
```

Add `tsconfig.templates.json` and include it in the plugin's `typecheck` script so the template never drifts out of sync with exports:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "noEmit": true },
  "include": ["templates/**/*.ts"]
}
```

### Configure nocobase.appConfig, templates, and replaces

Publish `templates` in `package.json#files` and declare `nocobase.appConfig`:

```json
{
  "name": "@acme/app-plugin-reports",
  "files": ["client", "server", "shared", "dist", "templates", "README.md"],
  "nocobase": {
    "appConfig": {
      "namespace": "reports",
      "configFile": "server/config/reports.ts"
    }
  }
}
```

Key manifest rules:

- `namespace` must be a camelCase section name (`/^[a-z][A-Za-z0-9]*$/u`), matching both the top-level `config.yml` key and the entry in `server/config/index.ts`.
- `configFile` must be a kebab-case `.ts` file directly under `server/config/` (never `server/config/index.ts`), copied from `templates/<configFile>`.
- **Taking over another plugin's section (`replaces`)**: when a commercial or extension plugin replaces a base plugin's configuration section, set `"replaces": "@acme/app-plugin-reports"` so `pnpm nocobase plugin register` transitions ownership cleanly without conflict.
- **Automatic wiring and cleanup**: `pnpm nocobase plugin register` copies the template into `server/config/<name>.ts` and adds the import and entry to `defaultAppConfigs({ ... })` in `server/config/index.ts`. `pnpm nocobase plugin unregister` removes it automatically only if the file still matches the unmodified template.

### Declare requiredConfigSections as a safety net

Always declare `requiredConfigSections` on `defineServerPlugin()` (or as a static property on a `ServiceProvider`) even when `nocobase.appConfig` is present:

```ts
import path from 'node:path';
import { defineServerPlugin } from '@nocobase/app-server/plugins';
import { ReportsProvider } from './provider.js';

export const reportsServerPlugin = defineServerPlugin({
  packageName: '@acme/app-plugin-reports',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['reports'],
  serviceProviders: [ReportsProvider],
});
```

If an application removes the section manually from `server/config/index.ts`, `pnpm nocobase config check` catches the omission before startup. Every plugin declaring non-default `requiredConfigSections` should also ship matching `nocobase.appConfig` metadata and `templates/server/config/*.ts` files so `plugin register` wires the section automatically.

## Server reads and the client PublicAppConfig contract

Read your plugin's section inside `ServiceProvider.boot()` or services via `this.app.config.get<ReportsConfig>('reports')`—never read a `writable` section during `register()` (which emits `CONFIG_READ_BEFORE_STORE`).

When your server section exposes browser keys via `defineAppConfig({ public: ['defaultPageSize'] })`, ship a `PublicAppConfig` module augmentation from your plugin's client entrypoint (`client/index.ts`) so hosts get typed access automatically:

```ts
// client/index.ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    reports?: {
      readonly defaultPageSize?: number;
    };
  }
}
```

Inside client components and services, read server-published values exclusively via `app.config.public.get('reports.defaultPageSize')` rather than copying server values into `client.*` or fetching unauthenticated config endpoints.

## Plugin settings pages and defensive routes

Plugins that expose runtime-editable settings ship their own settings pages and protected APIs rather than relying on any central table.

### Separate system settings from personal settings

Mount plugin settings routes in the right area (see [Client extensions](client.md)):

- **App-wide writable config**: register via `defineSystemSettingsRoutes()`, protected by admin permissions.
- **Per-user preferences**: register via `definePersonalSettingsRoutes()`, backed by user preferences instead of `AppConfig`.

### Read and write writable config defensively in routes

A host application may run with `config.store.type: none` or without `@nocobase/app-plugin-config` registered. Design plugin settings routes to degrade gracefully:

1. **Guard optional methods on read**: access `app.config.revisions?.().store`, `app.config.status?.()`, and `app.config.items?.()`. When `status?.store.name === 'none'` or `app.config.update` is absent, still return effective values alongside `storeEnabled: false` and `editable: false` so the UI renders read-only cleanly instead of failing with HTTP 500.
2. **Use `planLeafPatch`, `namedEntryConfig`, and `toApiError` on write**:
   - Use `planLeafPatch(app.config, 'reports', patch)` with `commitNamedEntryChanges(app.config, plan, { expectedRevision, actor, dryRun })` so `[redacted]` placeholders are skipped, `null`/baseline values become `unset`, and revision conflicts are checked atomically.
   - Call `findConfigReferences(app.config, group, name)` before deleting any named entry referenced by other sections.
   - Map errors with `(await app.config.toApiError?.(error)) ?? error` so routes work even in minimal test setups without `ConfigCapabilityProvider`.
3. **Never return raw secrets**: build read payloads from redacted `app.config.items()` output; never send `layers({ redacted: false })` to the client.

## Multi-backend adapters and host dynamic variants

### Backend selection pattern (default and backends)

For plugins supporting pluggable drivers (storage, queues, external platforms), follow the built-in `default` + `backends` pattern and register a registry token in `ServiceProvider.register()` so peer plugins can register adapters:

```yaml
reports:
  default: local
  backends:
    local:
      driver: fs
      dir: storage/reports
    s3:
      driver: s3
      bucket: acme-reports
```

The base plugin validates its own drivers; extension plugins attach rules for additional drivers via `defineConfigVariant()`.

### Extend host dynamic groups with defineConfigVariant

To add a new variant to another plugin's or framework section's dynamic named group (for example, adding a Feishu authenticator to `auth.authenticators.*` or a Feishu channel to `notification.channels.*`), never fork the host section—declare a variant with `defineConfigVariant()` and expose it on `defineServerPlugin({ configVariants: [...] })`:

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const feishuChannelVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'feishu',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    authenticator: {
      type: 'string',
      required: true,
      writable: true,
      // Cross-section reference: findConfigReferences flags this dependency before deleting the authenticator
      references: 'auth.authenticators',
      description: 'The Feishu authenticator whose app sends messages.',
    },
    appSecret: {
      type: 'string',
      secret: true,
      writable: true,
    },
  },
  validate(entry, context) {
    if (!entry.authenticator) {
      context.error('authenticator', 'Select an existing Feishu authenticator.');
    }
  },
});

export const feishuServerPlugin = defineServerPlugin({
  name: '@acme/app-plugin-feishu',
  configVariants: [feishuChannelVariant],
  serviceProviders: [/* ... */],
});
```

`resolveAppRuntime()` automatically runs `registerPluginConfigVariants()` after merging section rules. A variant's `writable`, `secret`, `aliases`, `references`, and `validate` rules stay strictly scoped to entries matching that discriminator value.

## Upgrade migrations for writable settings and secrets

Once fields are `writable`, administrator overrides persist in `configEntries` across upgrades. When renaming or removing writable paths—or moving legacy settings out of plugin tables into the runtime store—use the migration helpers exported from `@nocobase/app-plugin-config/server/migration` (note the `/server/migration` subpath, not `/server`).

These helpers operate directly on the store tables while row-locking `configMeta.revision` inside the migration transaction. They do not depend on loaded config declarations and safely return `'missing'` if store tables do not exist yet.

### Rename and remove writable paths

```ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '20260401000000-migrate-reports-config',
  async up(context) {
    // 1. Rename a writable path: sealed values are opened under the old path and re-sealed under the new path
    //    Skips by default if the target path already exists ('skipped'); pass { overwrite: true } to replace
    await renameConfigStoreEntry(
      context,
      'reports.pageSize',
      'reports.defaultPageSize',
    );

    // 2. Remove a deprecated writable path (sealed values are deleted without unsealing)
    await removeConfigStoreEntry(context, 'reports.legacyMode');
  },
});
```

### Seed values from plugin tables (including secrets)

When migrating settings out of a legacy plugin table into the runtime config store, call `seedConfigStoreEntries()`:

```ts
import { seedConfigStoreEntries } from '@nocobase/app-plugin-config/server/migration';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '20260402000000-seed-reports-config-store',
  async up(context) {
    const legacy = await loadLegacySettings(context);
    if (!legacy) return;

    await seedConfigStoreEntries(context, [
      {
        path: 'reports.defaultPageSize',
        value: legacy.pageSize,
        updatedBy: legacy.updatedBy,
      },
      {
        path: 'reports.webhookSecret',
        value: legacy.webhookSecret,
        // Migrations run without config declarations, so mark every secret entry explicitly
        secret: true,
        updatedBy: legacy.updatedBy,
      },
    ]);
  },
});
```

Keep three constraints in mind when calling `seedConfigStoreEntries()`:

- Mark every sensitive entry with `secret: true` so it is sealed via `secretsServiceToken` with `aad: [path]` into `sealedValue`; if `secrets.keys` is not ready, the migration fails safely with `CONFIG_SECRET_REQUIRES_SEALED_STORE`.
- `value` cannot be `null` or `undefined`—omit an entry instead of seeding empty overrides.
- Seeding is idempotent by default (existing paths return `'skipped'` unless `{ overwrite: true }` is passed), and duplicate paths within one call throw `CONFIG_PATH_INVALID`.

## Verification and testing

Before publishing a plugin, verify configuration packaging and behavior:

1. **Plugin check and template type-check**: run `pnpm --filter <pkg> check`, and ensure `typecheck` covers `tsconfig.templates.json`.
2. **Host integration check**: register the plugin in a test app with `pnpm nocobase plugin register <pkg>`, then run:

```bash
pnpm nocobase config check --strict
pnpm nocobase config manifest --json
pnpm nocobase config env
```

3. **Degradation and migration unit tests**: verify with Vitest that (1) settings routes degrade cleanly to read-only under `config.store.type: none`, (2) live `writable` updates trigger `subscribe` listeners, and (3) rename/seed migrations handle both plaintext and sealed entries while bumping store revision.

## Related documentation

- Custom application configuration, reading, and protected settings routes: [Custom configuration](../../app/configuration.md)
- Five-layer engine, sealing, reconciliation, and custom store adapters: [Configuration loading](../../framework/configuration-loading.md)
- Built-in sections, environment variables, and error codes: [Configuration reference](../../reference/configuration.md)
- Server and database plugin extensions: [Server extensions](server.md), [Database extensions](database.md)
