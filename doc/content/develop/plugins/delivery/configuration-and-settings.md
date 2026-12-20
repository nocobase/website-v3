---
title: Configuration and system settings
metaDescription: Declare NocoBase 3 plugin configuration with defineAppConfig, publish safe browser fields via config.public, integrate with the runtime database store and backend variants, and register System and Personal settings pages.
---

In NocoBase 3, the application owns configuration files and composition while each plugin exports a typed, side-effect-free configuration factory, declares any required sections, and serves its own settings pages and APIs when administrators need runtime edits. For the application-side 5-layer precedence model and CLI operator workflows, see [Configuration and secrets](../../app/engineering/configuration-and-secrets.md).

## Declare plugin configuration with `defineAppConfig`

Export a configuration factory from a dedicated subpath such as `@example/app-plugin-reading-list/config` using `defineAppConfig()` from `@nocobase/app-server/config`. Importing this module must not start services or read `process.env` eagerly.

### Defaults, environment mappings, fields, and secrets

Keep every path inside `env`, `public`, `fields`, `writable`, `secret`, `apply`, and `validate` **relative to the section** (for example `pageSize`, not `readingList.pageSize`). The consuming application chooses the section key when registering the factory.

```ts
// server/config.ts
import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReadingListConfig {
  readonly pageSize: number;
  readonly integrationKey?: string;
}

export function defineReadingListConfig(): AppConfigFactory<ReadingListConfig> {
  return defineAppConfig<ReadingListConfig>({
    defaults: { pageSize: 20 },
    env: {
      READING_LIST_PAGE_SIZE: envInteger('pageSize', {
        description: 'Default items per page, from 1 to 100.',
      }),
      READING_LIST_INTEGRATION_KEY: envString('integrationKey', {
        secret: true,
        required: false,
      }),
    },
    fields: {
      pageSize: {
        type: 'number',
        description: 'Items per page.',
        examples: [10, 20, 50],
      },
    },
    writable: ['pageSize'],
    apply: { pageSize: 'live' },
    liveMode: 'read-on-use',
    public: ['pageSize'],
    validate(value, context) {
      if (
        !Number.isInteger(value.pageSize) ||
        value.pageSize < 1 ||
        value.pageSize > 100
      ) {
        context.error('pageSize', 'must be an integer from 1 to 100.');
      }
      if (
        value.integrationKey !== undefined &&
        typeof value.integrationKey !== 'string'
      ) {
        context.error('integrationKey', 'must be a string.');
      }
    },
  });
}
```

Key declaration options on `defineAppConfig()`:

| Option | Purpose |
| --- | --- |
| `defaults` | Plain default object or `(runtime) => T` factory using `runtime.paths` or routing metadata |
| `env` | Explicit environment variable mappings (`envString`, `envInteger`, `envBoolean`); set `required: false` on optional mappings with no code default so `dist/variables.json` does not require deployment to supply them |
| `fields` | Section-relative manifest metadata (`type`, `types`, `description`, `enum`, `examples`, `required`, `default`, `advanced`, `references`, `secret: false`). Keeps documentation and editor hints aligned; validation still belongs in `validate` |
| `secret` | Section-relative patterns treated as secrets (combined automatically with any `env` mapping carrying `secret: true`). Secret patterns also cover descendant leaves and trigger sealing in the database store |
| `public` | Allowlist of section-relative leaf paths serialized to browsers through `app.config.public` |
| `writable` / `readonly` | `true` or section-relative patterns allowed in the runtime store (`readonly` carves out exceptions; `bootstrap: true` disables store writes for the whole section) |
| `apply` / `liveMode` | Controls whether runtime changes apply immediately (`'live'`), require restarting this instance (`'restart'`, the default), or require restarting all instances (`'restart-all'`). `liveMode` is `'subscribe'` (default) or `'read-on-use'` |
| `validate` | Receives the merged final section value (untrusted user input). Report issues with `context.error()` or `context.warning()` without network calls, disk writes, or leaking secret values |

Two subtle rules prevent common bugs:

- **Exempting non-secret lookalike names**: if a scalar looks sensitive due to its key or parent name (such as `emailAndPassword.autoSignIn`), declare `secret: false` on that exact path in `fields` so administrators can inspect it. Explicit `secret` rules and credentials embedded in connection URLs still take precedence, and `secret: false` never publishes a path to browsers.
- **Type evolution across releases**: runtime store writes enforce the current value's scalar type (`CONFIG_TYPE_MISMATCH`). If a field changed type between versions (for example from a boolean switch to an image URL), list every accepted scalar type in `fields.<path>.types` (such as `{ type: 'string', types: ['string', 'boolean'] }`). To allow a first store write for an optional scalar with no default, list its exact path in `writable`, set its `type` in `fields`, and validate the merged value.

### Require and register the section in an application

Declare `requiredConfigSections` on `defineServerPlugin()` (or `static readonly requiredConfigSections = ['readingList']` on a `ServiceProvider`) whenever the plugin requires its configuration factory to be wired in the application:

```ts
// server/plugin.ts
import path from 'node:path';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export default defineServerPlugin({
  packageName: '@example/app-plugin-reading-list',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['readingList'],
  serviceProviders,
  routes,
});
```

In the consuming application, register the factory in `server/config/reading-list.ts` and merge it into `server/config/index.ts` via `defaultAppConfigs({ ..., readingList })`, even if `config.yml` already provides values for that section. Registering the Server plugin does not automatically install its configuration factory; missing factories are caught before startup by `pnpm nocobase config check --json` as `config-section-missing`.

## Expose safe public values to the client

Client plugins have no `config` contribution of their own. Keep browser-visible values separate across two surfaces:

- **`client.*` (`app.config.get()`)**: application-owned UI settings (such as `client.app.title`, `client.systemSettings.entry`, and `client.personalSettings.openMode`), edited through System settings → Appearance and read with `app.config.get('app.title')`. See [Configuration, appearance, and localization](../../app/capabilities/config-appearance-and-i18n.md).
- **Server-published plugin fields (`app.config.public.get()`)**: leaf paths explicitly listed in a Server section's `public` allowlist. Marking a variable `secret: true` is metadata and never replaces keeping it out of `public`. Never return an entire configuration section from an HTTP API.

Augment `PublicAppConfig` in a module imported by your plugin's Client entry so consuming applications receive typed lookups:

```ts
// client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    readingList: { pageSize?: number };
  }
}

export function readingListPageSize(
  app: Pick<ClientApplication, 'config'>,
): number {
  return app.config.public.get('readingList.pageSize', 20);
}
```

Keep properties on `PublicAppConfig` optional because a deployment may omit or restrict a section. Browser-visible configuration never establishes authorization; always enforce authentication and permissions independently on the Server.

## Integrate with the runtime configuration store

When `@nocobase/app-plugin-config` is registered and the application has a default database connection, the runtime store defaults to `database` (set `config.store.type: none` or `APP_CONFIG_STORE=none` to disable it). The plugin seals sensitive paths using `secrets.keys` and tracks online nodes in its internal store tables (`configEntries`, `configMeta`, `configNodes`); never read or write those tables directly.

### Read and subscribe after boot

Database startup migrations and store loading finish before business providers run `boot()`. Follow these lifecycle rules:

- Read writable settings in `boot()` or later, never in `register()`. Reading a writable section in `register()` captures the pre-store baseline and emits a startup warning.
- For `apply: 'live'` with `liveMode: 'subscribe'` (the default), call `app.config.subscribe('readingList', listener)` in `boot()` and invoke the returned unsubscribe function in `shutdown()`. Listeners run inside a serialized configuration queue, so never call `reload()`, `update()`, or `attachStore()` from inside a listener.
- For `liveMode: 'read-on-use'`, call `app.config.get()` when each operation executes and cover the post-`update()` behavior change with a test.

### Serve runtime settings from plugin routes

Only the shared `client` and `i18n` sections use the built-in **System settings → Appearance** page from `@nocobase/app-plugin-config`. Every other plugin that exposes editable runtime settings must own its settings routes, page, and permissions, mapping fixed request fields onto fixed server-chosen configuration paths through `app.config`:

| Method on `app.config` | Purpose |
| --- | --- |
| `items()`, `namedEntries()`, `status()`, `revisions()` | Read redacted leaves, sources, lock/writable state, pending restarts, and current store revision |
| `update(changes, { expectedRevision, dryRun, actor })` | Validate, persist, apply live values, notify other nodes, and emit a value-free audit event |
| `toApiError(error)` | Convert errors thrown by `update()` or `requestRestart()` into standard `/api` errors (or `undefined`) |
| `requestRestart({ scope, force, actor })` | Request a single-instance or cluster-wide restart through the registered `restartOrchestratorToken` |

```ts
// server/routes/settings/update.ts
import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const UpdateBody = z.strictObject({
  revision: z.string(),
  pageSize: z.number().int().min(1).max(100),
});

export default defineApiRoutes<AppPluginApplication>(({ config, container }) => {
  const authentication = container.resolve(authenticationToken);
  const authorization = container.resolve(authorizationToken);
  const path = 'readingList.pageSize';

  return new Hono<AuthorizationEnv>()
    .onError(async (error, context) =>
      apiErrorHandler((await config.toApiError!(error)) ?? error, context),
    )
    .patch(
      '/readingList/settings',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      authorization.guard(actionAccess('readingList.settings', 'manage')),
      describeAudit(false),
      describeRoute({
        tags: ['Reading list'],
        summary: 'Update reading list settings',
        operationId: 'readingListUpdateSettings',
        responses: {
          200: dataResponse(z.object({ takesEffect: z.string(), hint: z.string() })),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', UpdateBody),
      async (context) => {
        const { revision, pageSize } = context.req.valid('json');
        const { takesEffect, hint } = await config.update!(
          [{ op: 'set', path, value: pageSize }],
          {
            expectedRevision: revision,
            actor: context.get('authz').identity.principal.id,
          },
        );
        return context.json({ data: { takesEffect, hint } });
      },
    );
});
```

Follow these safeguards on settings routes:

- **Fixed paths and optimistic concurrency**: never accept arbitrary configuration paths from HTTP input. Return `config.status!().revision` on read and require it back as `expectedRevision` on write; on `409 CONFIG_REVISION_CONFLICT`, reload and let the administrator reconcile.
- **Writable, shadowed, and secret states**: enable form controls only when `item.storeWritable` is `true`, and show `item.readonlyReason` otherwise. Secrets read back as `[redacted]`; sending `[redacted]` back leaves the stored secret untouched. Use `{ op: 'unset', path }` to clear an override and fall back to deployment or default values.
- **Effect reporting and dry runs**: pass `dryRun: true` to validate without saving or auditing. Treat a change as active only when `takesEffect === 'now'`; handle `'restart'`, `'restartAll'`, and `'shadowed'` (higher environment or runtime override wins) using the returned `hint`.
- **Audit and session rules**: require `requireSignInSession()` on writes, attach `describeAudit(false)` so `app.config.update()` records its own value-free audit event without duplicate entries, and set `'x-agent-read-opt-out'` on configuration `GET` routes explaining the administrative data exposed.
- **Named entries**: when a settings page edits dynamic provider maps (such as `delivery.providers.*`), use `namedEntryConfig()`, `planLeafPatch()`, and `commitNamedEntryChanges()` from `@nocobase/app-server/config`. Replacing an entry's discriminator (such as `type`) requires a full object `{ op: 'set', path: entryPath, value: fullEntry }` so secret sealing is recalculated for the new variant.

### Multi-instance sync, notifications, and restarts

Each instance identifies itself with `config.node.id` (`APP_CONFIG_NODE_ID`, auto-generated when omitted) and sends periodic heartbeats. When one node saves a store revision:

- **Change notifications**: `@nocobase/app-server/config` resolves `configNotifierToken` from `configNotifierRegistryToken`. The built-in `inProcess` adapter reaches only the current process, so multiple online instances surface `CONFIG_NOTIFIER_LOCAL` in `pnpm nocobase config status`. A cluster plugin registers a cross-process adapter in `register()` via `registry.register(name, factory, { sharing: 'shared' })` (publishing notifications without values), selected by `config.notifier.adapter`.
- **Polling fallback**: instances also poll the store revision every `config.sync.pollIntervalMs` milliseconds (`APP_CONFIG_SYNC_POLL_MS`, default `30000`; `0` disables polling).
- **Coordinated restarts**: a Host or cluster plugin registers `restartOrchestratorToken` from `@nocobase/app-server/config` so `app.config.requestRestart({ scope: 'auto' })` can restart affected nodes. Without an orchestrator, `requestRestart()` fails with `CONFIG_RESTART_UNAVAILABLE` and the UI instructs the administrator to restart manually.
- **External store backends**: another plugin can register an alternative store in `register()` through `configStoreRegistryToken` (with `supportsSecrets: false` if it does not seal sensitive values) and select it with `config.store.type`.

### Migrate renamed or removed writable fields

Runtime overrides are stored by full application path (such as `readingList.pageSize`). Renaming or deleting a writable field without migrating stored entries leaves stale rows that `pnpm nocobase config check` flags as `CONFIG_STORE_ORPHAN`.

Include a database migration in the same pull request, declare `@nocobase/app-plugin-config` in `peerDependencies`, and import the migration helpers from `@nocobase/app-plugin-config/server/migration` (keeping the default migration transaction, never `transaction: false`):

```ts
// database/migrations/202701150001_rename_reading_list_page_size.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202701150001_rename_reading_list_page_size',

  async up(context) {
    if (
      (await renameConfigStoreEntry(
        context,
        'readingList.pageSize',
        'readingList.defaultPageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'readingList.pageSize');
    }
    await removeConfigStoreEntry(context, 'readingList.legacyMode');
  },

  async down(context) {
    await renameConfigStoreEntry(
      context,
      'readingList.defaultPageSize',
      'readingList.pageSize',
    );
  },
});

export default migration;
```

- `renameConfigStoreEntry()` returns `'renamed'`, `'skipped'` (destination already set unless `{ overwrite: true }`), or `'missing'` (no source row or no store tables). Sealed secrets are opened with the old path and resealed for the new path using `secrets.keys`; never move a plain value onto a secret path (startup ignores unencrypted values on secret paths as `CONFIG_STORE_UNSEALABLE`).
- `removeConfigStoreEntry()` deletes obsolete entries (including sealed entries without decrypting them).
- `seedConfigStoreEntries(context, entries, { overwrite })` migrates plain, non-`null` values from a legacy plugin table into the database store; never use it for secret paths.

See [Database resources, migrations, and seeds](../server/database-and-migrations.md) for migration testing and checksum preservation.

## Wire backend adapter plugins and config variants

### Strict `default` and `backends` sections

The application-owned `concurrency`, `jobs`, and `queue` configuration sections accept only `default` and `backends`. Built-in local adapters stay fixed (`mutex` for Concurrency, `memory` for Jobs, `inMemory` for Queue), and every named entry lives under `backends`:

```yaml
concurrency:
  default: local
  backends:
    local:
      adapter: mutex
jobs:
  default: distributed
  backends:
    local:
      adapter: memory
    distributed:
      adapter: redis
      connection:
        host: redis.internal
        port: 6379
queue:
  default: local
  backends:
    local:
      adapter: inMemory
```

When writing a backend adapter plugin (such as `@nocobase/app-plugin-concurrency-redis`, `@nocobase/app-plugin-jobs-redis`, or `@nocobase/app-plugin-queue-redis`):

1. Import the owning plugin's or framework's original `ServiceToken` (for example `concurrencyServiceToken` from `@nocobase/app-plugin-concurrency/server` or `jobExecutorServiceToken` from `@nocobase/app-server/jobs`) rather than creating a duplicate token, and keep the owner package in `peerDependencies`.
2. Register the adapter implementation inside `ServiceProvider.register()` via `registerImplementation('redis', ...)`.
3. Never fall back silently to a local adapter when a deployment selects an unregistered backend: selecting a backend without its registered plugin must fail validation or startup explicitly.
4. Keep distinct driver names for custom providers so variant rules never conflict with built-in shapes (such as the built-in `memory` driver under `caching.providers.*`).

### Extend a named variant group with `defineConfigVariant`

When a host section already declares `variants` and `dynamicEntries` (for example `delivery` declaring `variants: { 'providers.*': { by: 'type', fields: {} } }` and `dynamicEntries: { 'providers.*': { keyPattern: '^[a-z][a-z0-9-]*$' } }`), an adapter plugin attaches its variant statically via `defineConfigVariant()` and `configVariants` on `defineServerPlugin()`:

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

const relay = defineConfigVariant({
  section: 'delivery',
  group: 'providers.*',
  variant: 'relay',
  fields: {
    'server.host': { type: 'string', required: true, writable: true },
    'server.pin': { type: 'string', required: true, secret: true, writable: true },
    mode: { type: 'string', enum: ['test', 'live'], writable: true },
  },
  validate(entry, context) {
    if (entry.mode === 'live' && !entry.server) {
      context.error('server.host', 'A live relay needs a server.');
    }
  },
});

export default defineServerPlugin({
  packageName: '@example/app-plugin-relay',
  baseDir: import.meta.dirname,
  requiredConfigSections: ['delivery'],
  configVariants: [relay],
});
```

The runtime collects static `configVariants` before reading environment mappings or opening the store. Do not call `defineSections()` from `register()` or `boot()` in new variant plugins. Missing groups, discriminator redefinitions, and conflicting variant shapes fail configuration validation immediately.

## Register System settings and Personal settings pages

A plugin contributes browser routes through its Client `routes` field, using `defineSystemSettingsRoutes()` for administration under `/settings` and `definePersonalSettingsRoutes()` for per-user self-service under `/me`. See [Pages, routes, and menus](../client/pages-and-menus.md) for general route conventions.

### System settings with `defineSystemSettingsRoutes`

Paths passed to `defineSystemSettingsRoutes()` are relative to `/settings` (the category never appears in the URL), and top-level pages join a built-in category through `SYSTEM_SETTINGS_CATEGORIES` from `@nocobase/app-client/plugins`:

| Constant (`SYSTEM_SETTINGS_CATEGORIES`) | Order | Scope |
| --- | --- | --- |
| `account` | 100 | Users, roles and permissions, authentication, API keys |
| `ai` | 200 | Agents, models, runtimes, skills, MCP, usage, knowledge (default-collapsed submenu) |
| `messages` | 300 | Notifications, mailboxes |
| `automation` | 400 | Workflows, approvals, scheduled jobs |
| `data` | 500 | File storage, databases |
| `application` | 600 | Application name, logos, theme, layout, default language |
| `system` | 700 | Plugins, configuration, cluster, logs, deployment |
| `other` | 900 | Fallback category for unmatched pages; cannot be hidden |

```ts
// client/routes.ts
import {
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { BookOpen } from 'lucide-react';

export default defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.system,
    name: 'readingListSettings',
    path: '/reading-list', // Mounted at /settings/reading-list
    authz: pageAccess('settings.readingList'),
    navigation: {
      title: 'settings.title',
      description: 'settings.description',
      icon: BookOpen,
    },
    breadcrumb: { title: 'settings.title' },
    componentLoader: () => import('./pages/reading-list-settings.js'),
  },
]);
```

- Always declare `authz: pageAccess('settings.<key>')` on protected settings pages; omitting `authz` restricts the page to unrestricted administrators (`'unrestricted'`).
- Multi-view settings modules use a parent group with `kind: 'module'` and tab child routes. A plugin that needs its own top-level category declares a root group with `category: true` (and optionally `submenu: true`) and a `navigation.order` placed between built-in categories.
- Never include `/main` or another deployment base path in `path`.

### Personal settings with `definePersonalSettingsRoutes`

Use `definePersonalSettingsRoutes()` for pages where each signed-in user manages their own preferences, API keys, or connected accounts under `/me`:

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // Mounted at /me/mail-accounts
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

Built-in personal categories are `PERSONAL_SETTINGS_CATEGORIES.account` (100) and `PERSONAL_SETTINGS_CATEGORIES.integrations` (200). When `authz` is omitted, a personal settings page admits every signed-in user (`auth: 'required'`, `authz: 'skip'`) and stays out of the role permission matrix; its Server API must always scope reads and writes to the authenticated session user rather than a user ID from request parameters.

### Protect settings APIs and resources

Client `authz` controls menu visibility and route loading only. Register a dedicated settings resource in the Server provider's `boot()` method and guard every HTTP route independently:

```ts
import { label } from '@nocobase/i18n';

authz.resources.define({
  id: 'readingList.settings',
  surface: 'settings',
  title: label('readingList.title'),
  usedOn: ['settings.readingList'],
  actions: {
    read: { title: label('readingList.read'), defaultFor: ['settings.readingList'] },
    manage: {
      title: label('readingList.manage'),
      requires: ['read'],
      humanOnly: label('readingList.manageHumanOnly'),
    },
  },
});
```

Keep one saved baseline and one editable draft in the page UI, gate mutations with `useCan()`, protect unsaved edits against accidental navigation, and test anonymous (`401`), read-only (`403` on writes), granted, and invalid-payload requests against the real `createRouter()` output. For ejectable settings pages and endpoints, see [Declaring ejectable units](ejectable-units.md) and [Routes and HTTP APIs](../server/routes-and-apis.md).

## Verify with `config manifest` and `config check`

From the consuming application root, inspect the declared contract and validate merged configuration before starting or releasing:

```bash
# Inspect declared section rules, knownPaths, variants, and namedEntries
pnpm nocobase config manifest --section readingList

# Validate files, environment mappings, store overrides, and requiredConfigSections
pnpm nocobase config check --json
pnpm nocobase config check --no-connect --strict

# Trace precedence, lock status, and effective source for one key
pnpm nocobase config get readingList.pageSize --explain --json

# Preview a write and fail if an environment variable shadows it
pnpm nocobase config set readingList.pageSize=30 --target auto --dry-run --fail-on-shadowed

# Inspect online node revisions, notifier health, and pending restarts
pnpm nocobase config status --json
```

`pnpm build` writes the same metadata into `dist/config-manifest.json` and `dist/variables.json` without including secret values. Pair CLI checks with automated plugin tests that verify environment-over-file precedence, secret exclusion from `app.config.publicValues()`, validator rejection on invalid input, and live behavior updates after `app.config.update()`. See [Testing and verification](testing-and-verification.md).
