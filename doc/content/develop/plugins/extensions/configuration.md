---
title: Configuration extensions
metaDescription: "Master the full NocoBase 3 plugin configuration lifecycle: choose the right entry point with three physical boundaries, ship zero-template server and client configs via defineServerPlugin({ config }) and defineClientPlugin({ config }), support host overrides, replaces takeover, dynamic variants, and config store migrations."
---

When building a reusable plugin, you face a practical dilemma: plugin code cannot know each host application's external credentials, timeout thresholds, or UI customization needs in advance; at the same time, a plugin must never read or write the host's `config.yml` directly, nor force hosts to maintain boilerplate config files for every plugin they install.

To solve this, NocoBase 3 designs plugin configuration around a symmetric, dual-side **zero-template** model—**plugins ship built-in defaults, and hosts override only when needed**:

- A plugin declares its server configuration section directly inside `defineServerPlugin({ config })` (and symmetrically in `defineClientPlugin({ config })` when browser-only code hooks are needed), **without copying any template files into the host repository**.
- The host only needs to register the plugin in `server/plugins.ts` and `client/plugins.ts` to make it work out of the box—`config check`, `config env`, and `config manifest` recognize it automatically.
- Only when the host genuinely needs to customize defaults, adjust rules, or swap frontend callbacks does it override the same-named section under its own `server/config/` or `client/config/`.

For application-side `defineAppConfig()`, `writable`, `sectionSettings()`, and browser dual-channel basics, see [Server configuration](../../app/server/configuration.md) and [Client configuration](../../app/client/configuration.md). Below, we use the official neutral reference plugin **`@nocobase/app-plugin-config-example` (section `example`)** to walk step by step through runnable dual-side config extensions, zero-template integration, dynamic variants, commercial takeover, and upgrade migrations.

## Choose the right entry point with three boundaries

Before adding parameters or customization hooks to a plugin, pick the right home using three non-overlapping boundaries:

| Requirement | Single owner | How hosts change it / read it at runtime |
| --- | --- | --- |
| **Settings changed by operators or admins** (needing `config.yml`, env vars, `secret`, validation, or online saving—whether used on server or client) | `defineServerPlugin({ config })` (mark browser-readable fields `public: true`) | Hosts configure via `config.yml` / `.env` / Settings UI, or override `server/config/<name>.ts` on demand; server reads `app.config.get()`, client reads `app.config.public.get()` |
| **Browser-only runtime defaults or non-serializable hooks** (callbacks, class instances, client plugin arrays) | `defineClientPlugin({ config })` (optional; omit if unused) | Hosts override `client/config/<name>.ts` on demand; client reads `app.config.get()` |
| **Composition-time structural switches** (controlling which routes or providers a plugin registers) | `options` parameter of `defineClientPlugin<TOptions>()` | Hosts pass options in `client/plugins.ts`, e.g., `configExample({ ... })` |

*(If you need to store multiple business records, paginate/filter queries, or isolate data per department/role, create business tables in `database/migrations/`—that does not belong in `AppConfig`.)*

Follow three hard rules:

- **Never read or write `config.yml` directly or read `process.env` ad hoc**: declare `env` inside `defineAppConfig()` `fields` on the server, and read resolved values exclusively via `app.config`.
- **Never put secrets in `public`**: sensitive values stay on the server; both TypeScript types and startup validation reject declaring `public: true` and `secret: true` on the same field.
- **Never assume the runtime database config store is enabled**: a host may run with `config.store.type: none`.

## Step 1: Ship built-in server config (zero templates)

### Write a side-effect-free config factory

Place your configuration factory in a standalone module `server/config.ts` and export it from `./config` and `./server`. Importing this file must never open connections, access the database, or read `process.env` directly:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // Static deployment parameter; requires restart and is not editable in UI
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Automatically redacted and encrypted at rest; env inherits secret: true and optionality
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### Attach to `defineServerPlugin({ config })`

Declare the plugin's built-in section (along with its built-in dynamic variants in `configVariants`) directly in `server/plugin.ts`. You do not need a `templates/` folder, `tsconfig.templates.json`, or any extra config manifest in `package.json`:

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // Active automatically once registered by a host; recognized by config check, config env, and config manifest
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- Server `ServiceProvider` classes must never read writable sections inside `register()` (doing so emits `CONFIG_READ_BEFORE_STORE`); read via `this.app.config.get<ExampleConfig>('example')` in `boot()` or at use time. `liveMode` defaults to `'read-on-use'` and needs no subscription code; declare `liveMode: 'subscribe'` and subscribe in `boot()` / unsubscribe in `shutdown()` only when in-memory connections or caches must be rebuilt proactively.
- Use `requiredConfigSections` when **depending on an existing section owned by another plugin or the framework** (for example an extension plugin depending on `example` or `notification`); sections declared via the plugin's own `config` are registered automatically.

## Step 2: Client reads and browser-only code config

### Read server-published config (`app.config.public`)

Augment `PublicAppConfig` in a client module (and import it from `client/plugin.ts`) so hosts and downstream plugins get full type hints:

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### Declare browser-only code hooks on demand (`defineClientPlugin({ config })`)

If your plugin has no browser-only callback hooks or client plugin arrays, skip this step entirely. When you need browser-only defaults and callbacks that hosts can override on demand, attach them symmetrically to `defineClientPlugin({ config })`:

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

Register the default client config via `config` in `client/plugin.ts` and mount the settings page under the **System settings › Application** category:

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // Zero-template default config, lower precedence than host client/config/index.ts and server client.*
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## Step 3: Verify zero-template wiring, host overrides, and commercial takeover

### Zero-template host integration and live result

In the host application, registering the plugin entry point is all you need (**no `example.ts` template files need to be added** under `server/config/` or `client/config/`):

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

Start the app and open **System settings › Config example** to immediately use read-only static parameters, online live updates, `[redacted]` secret rotation, default provider binding, and the live preview panel on the right:

![System settings › Config example (Basic settings): runs completely without any host config template files; the left panel displays read-only and live-editable server settings while the right panel previews both server public config and client config hooks](/assets/develop/configuration/plugin-example-basic-zh.png)

Running `pnpm nocobase config manifest --section example` confirms that the config system automatically recognizes every field, public channel entry, secret, and dynamic variant declared by the plugin:

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

`pnpm nocobase config env` also lists all environment variables declared by the plugin automatically:

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### On-demand host overrides and merge precedence

Only when a host genuinely needs to customize defaults, rules, or frontend hooks does it create a same-named section file manually and register it in `index.ts`:

- **Override client code hooks (host `client/config/example.ts`)**: export `defineExampleClientConfig(() => ({ formatTitle: (item) => \`[\${item.id}] \${item.title}\` }))`; any un-overridden fields retain the plugin's defaults automatically.
- **Override a server section (host `server/config/example.ts`)**:
  - Exporting a lightweight factory without `.rules`, such as `defineAppConfig(() => ({ pageSize: 50 }))`, deep-merges default overrides while preserving all of the plugin's `fields`, `env`, `public`, `secret`, `writable`, and `validate` rules;
  - Exporting a full factory with `.rules`, such as `defineExampleConfig({ ... })`, hands full ownership of the section's rules and validators to the host (without running duplicate validations).

Merge precedence (lowest to highest):
- **Server**: `plugin config < host server/config/ < config.yml < database online store < environment variables < in-process memory overrides`
- **Client**: `plugin config < host client/config/ < server client.* (declared shell keys)`

### Conflict protection and commercial takeover (`replaces`)

Two ordinary plugins declaring the same section name fail fast at startup. When a derivative or commercial plugin needs to take over a base plugin's section (for example to add commercial fields and validators), declare `replaces` explicitly in `defineServerPlugin({ config })` (or symmetrically in `defineClientPlugin({ config })`) without touching any host files:

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

Regardless of registration order between the base and extension plugin, the replacing plugin wins deterministically. Uninstalling the extension automatically falls back to the base plugin's section, while host-owned overrides always keep the highest priority.

## Plugin settings pages and API constraints

When a plugin exposes online editing to administrators, reuse `sectionSettings()` from [Server configuration](../../app/server/configuration.md) (which handles redaction, `config.store.type: none` read-only fallback, field allowlisting, `[redacted]` skipping, optimistic locking, and `ApiError` mapping) and follow three plugin boundaries:

- **System settings vs. Personal settings**: mount application-wide writable settings under System settings with `defineSystemSettingsRoutes()` (see [Client extensions](client.md)) and register permissions via `authz.resources.define()` in server `boot()`; store personal preferences via `definePersonalSettingsRoutes()` in user preferences rather than `AppConfig`.
- **Feedback and auditing**: report frontend action results through `useToaster()` (paired with `errorToastOptions(error)` on failure); annotate write routes with `describeAudit(false)` (`@nocobase/audit`) to avoid duplicating the config service's own redacted audit log, and optionally mark read routes with `'x-agent-read-opt-out'` in `describeRoute()`.
- **Never leak plaintext secrets**: response payloads must always come from redacted `settings.read()` / `config.items()`; never send `layers({ redacted: false })` to the client.

## Dynamic named entries and cross-plugin variant extensions

### Dynamic entry groups and cross-field reference protection

When a plugin manages multiple homogeneous or heterogeneous named entries (such as `example.providers.*` in `@nocobase/app-plugin-config-example`, supporting `local` and `http` variants), combine `dynamicEntries`, `variants`, `defineConfigVariant()`, and `references`, and pair them with `namedEntryConfig()` and `findConfigReferences()` in your routes:

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'must be an http:// or https:// URL.');
      }
    },
  },
);
```

After enabling `dynamicEntries`, `variants`, and `defaultProvider.references: 'example.providers'` inside `defineExampleConfig()`, administrators can create entries online, switch between variant forms, and delete entries safely with reference protection on the **Named providers** tab:

![System settings › Config example (Named providers): create heterogeneous local (primary) and http (remote, secret configured) named providers online, with findConfigReferences() preventing accidental deletion of the active default provider](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> In built-in production plugins, multi-provider management such as **System settings › Mail** is built on the exact same `dynamicEntries` and `variants` mechanism:
>
> ![Built-in multi-variant example: System settings › Mail manages multiple mail providers using the same dynamic group and variant validation mechanism](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

### Extend host dynamic groups across plugins (`configVariants`)

To add a new variant to an existing dynamic group owned by the framework or another plugin (such as `example.providers.*`, `auth.authenticators.*`, or `notification.channels.*`), never duplicate the host section—export the variant and attach it via `defineServerPlugin({ configVariants })`:

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` automatically merges all plugins' `configVariants` before loading environment variables and opening the configuration store. To add authentication methods, reuse `defineAuthenticatorVariant()` from `@nocobase/app-plugin-authentication/server`.

## Upgrade migrations for writable config and secrets

Writable values saved online by administrators are persisted by full path (such as `example.pageSize`) in the `configEntries` table. When a later release renames or removes a writable path, or migrates existing settings from legacy business tables into the runtime store, use the migration helpers from `@nocobase/app-plugin-config/server/migration` (and declare `@nocobase/app-plugin-config` in `peerDependencies`).

**Always keep the default migration transaction (do not set `transaction: false`)** so data updates and `configMeta.revision` commit atomically; on fresh databases where the table does not exist yet, helpers return `'missing'` safely:

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. Rename a legacy path (sealed values are unsealed under the old path and re-sealed under the new path; returns 'skipped' if target exists)
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. Remove a deprecated path
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. When seeding existing values from legacy tables, always mark sensitive paths with secret: true
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- Never rename a plaintext path directly into a secret path (startup will fail with `CONFIG_STORE_UNSEALABLE`). `seedConfigStoreEntries()` ignores `null` / `undefined` values, is idempotent by default (skipping existing keys unless `{ overwrite: true }` is passed), and aborts with `CONFIG_SECRET_REQUIRES_SEALED_STORE` if `secret: true` is used when `secrets.keys` is not ready.

## Verification checklist

Before publishing a plugin, cover three categories of tests:

1. **Server zero-template and store tests**: verify `config check` / `manifest` / `env` work automatically without host templates, precedence (`env > runtime store > config file > defaults`), no secrets in `publicValues()`, `sectionSettings()` read-only fallback under `config.store.type: none`, multi-variant handling and `findConfigReferences()` delete guards, and config store migrations.
2. **Client merging and type-safety tests**: verify `plugin config < host client/config/ < server client.*` precedence, `formatTitle` hook overrides, `ClientAppConfig` path autocompletion, and `app.config.public` isolation.
3. **Conflict and takeover tests**: verify startup fails when two plugins claim the same section without `replaces`, deterministic takeover with `replaces` regardless of registration order, and host `server/config/` always retaining top override precedence.

## Related documentation

- Application configuration guides on the server and client: [Server › Configuration](../../app/server/configuration.md), [Client › Configuration](../../app/client/configuration.md)
- Plugin server and client entry points: [Server extensions](server.md), [Client extensions](client.md)
- Five-layer model, reconciliation engine, and built-in section reference: [Configuration loading](../../framework/configuration-loading.md), [Configuration reference](../../reference/configuration.md)
- Portal-specific configuration boundaries and uninstall retention semantics: [Developing portals › Configuration extensions](../../portal/extensions/configuration.md)
