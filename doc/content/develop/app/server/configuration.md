---
title: Configuration
metaDescription: "Master NocoBase 3 server configuration step by step: separate AppConfig from business database tables, declare field-grouped static config under server/config/, safely expose keys to the browser via public, and enable writable live updates with sectionSettings() endpoints."
---

When developing an application server, you always end up with parameters that shouldn't be hardcoded in source files yet don't warrant business database tables: external service timeouts and signing secrets, module feature flags, default page sizes, third-party callback URLs, and so on. Reading `process.env` directly across the codebase makes it hard to audit missing variables before launch and makes it easy to leak secrets into logs or error responses.

NocoBase 3's configuration system (`AppConfig`) consolidates these parameters into a single declaration: **declare a configuration section once** under `server/config/` and you automatically get defaults, explicit `config.yml` and environment variable mappings, pre-startup validation (`config check`), and automatic secret redaction. Whenever needed, you can add a single property to expose safe fields to the browser or allow administrators to edit values online with live multi-instance synchronization.

> [!TIP]
> If you only need to edit `config.yml` and `.env` at deployment time, see [Manual › Configuration](../../../manual/operations/configuration.md). If you are authoring a reusable plugin, see [Developing plugins › Configuration extensions](../../plugins/extensions/configuration.md). To dive deeper into the five-layer merge, reconciliation engine, and encrypted storage internals, see [Configuration loading](../../framework/configuration-loading.md).

## Choose the right home first: what belongs in AppConfig

Not every adjustable setting belongs in `AppConfig`. Before declaring a section, choose the right storage boundary based on the data's characteristics:

| Data characteristics | Recommended home | Typical examples |
| --- | --- | --- |
| Varies by environment, needed before connecting to the DB, or managed by operators in `config.yml` / env vars | **Static config (read-only `AppConfig`)** | External service timeouts, read-only feature switches, deployment connection parameters |
| App-wide global parameters with an operator baseline and occasional admin online edits synced across instances | **Writable config (`writable` `AppConfig`)** | Module toggles, default page sizes, external integration credentials, named service collections (`dynamicEntries`) |
| Frequently created/deleted records, scoped per department/user/project, or needing pagination and foreign keys | **Business database tables (`@nocobase/db`)** | Lookup dictionaries, approval flow templates, billing plans, export templates |
| Personal preferences for individual end users | **User preferences (`userPreferences`)** | Personal language, color scheme, theme preset, table column widths |

The runtime configuration store is designed for low-frequency application-level settings (capped at `2000` total entries and `64 KiB` per value). Whenever data requires paginated search, relations with business tables, or may grow to hundreds of rows, create a business database table directly.

## Step 1: Declare and read read-only static configuration

Using a neutral application section named **`feature`** as an example, let's start with the most common read-only static configuration (supporting `config.yml`, explicit environment variable mapping, pre-startup validation, and automatic redaction, with zero runtime drift).

### 1. Create a section file under `server/config/`

Create `server/config/feature.ts` and declare each field's type, default value, environment variable, and redaction policy together inside `fields`:

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Enable or disable the application feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Default number of items returned per page (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // Redacted automatically as [redacted]; type-level checks forbid public: true
        env: 'FEATURE_API_SECRET',
        description: 'Server-only shared secret sealed in the config store.',
      },
    },
    // Pure pre-startup validation (no network calls, no DB access, never include secret values in errors)
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'must be an integer between 100 and 30000 milliseconds.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'must be an integer from 1 through 100.');
      }
    },
  },
);

export default feature;
```

- Inline `env` automatically infers the environment variable parser from `type`, inherits `secret: true`, and marks fields with defaults as optional. For numeric fields that must be strict integers, pass `{ name: '...', integer: true }` so fractional numbers are rejected at parse time.
- Never write `${VAR}` in `config.yml` or `config.example.yml`: YAML does not expand environment variables; declare explicit mappings through `env` instead.

### 2. Register in `server/config/index.ts`

Keep all built-in template sections, mount the new section inside `defaultAppConfigs({ ... })` (the property name matches the top-level key in `config.yml`), and add commented examples to `config.example.yml` without real secrets:

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... keep existing template imports

export default defaultAppConfigs({
  // ... keep existing template sections
  feature,
});
```

Set deployment baselines in `config.yml` as needed:

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. Read on the server

Read values consistently via `app.config.get()` inside `ServiceProvider` classes, domain services, and route handlers instead of reading `process.env` directly:

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

Static read-only sections can be read during `register()` or `boot()`. Built-in settings (such as `app.publicOrigin` and `i18n.defaultLocale`) use the exact same API; see [Configuration reference](../../reference/configuration.md). For reading configuration at different bootstrap depths in CLI commands, see [Writing app commands](../cli/app-commands.md).

## Step 2: Safely publish fields to the browser

When the browser needs to read a server configuration field (such as the `enabled` switch and default `pageSize`), simply add `public: true` to those fields:

```ts
// server/config/feature.ts (showing incremental field additions only)
fields: {
  timeoutMs: { /* Server-only; do not add public */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // Injected into the browser's app.config.public via initial HTML
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* Marked secret: true; both TypeScript and startup validation forbid public: true */ },
}
```

For reading server-published values in the browser and declaring browser-only code hooks, see [Client › Configuration](../client/configuration.md).

## Step 3: Enable online editing and live updates on demand

Enable writable mode only when administrators need to save changes directly in the admin UI and synchronize them across cluster instances automatically. When enabled, configuration resolves across five layers from lowest to highest precedence: **code defaults < `config.yml` < database online store < environment variables < in-process memory overrides** (for full layering and reconciliation details, see [Configuration loading](../../framework/configuration-loading.md)).

### Declare `writable`, `apply`, and subscribe to live updates

In `server/config/feature.ts`, incrementally add `writable: true` and `apply: 'live'` to fields that can be edited online (when `apply` is omitted or set to `'restart'`, changes take effect after a restart):

```ts
// server/config/feature.ts (incrementally enabling online editing)
defineAppConfig<FeatureConfig>({
  // Default liveMode is 'read-on-use'; only declare 'subscribe' when caching long-lived connections/clients:
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* Keep as a static deployment parameter without writable */
      apply: 'restart',
    },
    enabled: { /* ...original field declaration */, writable: true, apply: 'live' },
    pageSize: { /* ...original field declaration */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...original field declaration (including secret: true) */,
      writable: true, // Encrypted at rest automatically with secrets.keys
      apply: 'live',
    },
  },
  validate(value, context) { /* Keep existing validation */ },
});
```

Follow two rules when consuming writable configuration:

1. **Never read writable sections in `ServiceProvider.register()`**: the database config store is not attached yet, which triggers a `CONFIG_READ_BEFORE_STORE` warning and returns pre-store values. Always read in `boot()` or during request handling.
2. **`liveMode` defaults to `'read-on-use'`**: as long as your code calls `app.config.get()` on demand, live updates take effect automatically without subscription boilerplate. Declare `liveMode: 'subscribe'` on the section only when a service holds an in-memory connection, client instance, or timer, then subscribe in `boot()` and unsubscribe in `shutdown()` (never call `update()` or `reload()` inside the callback):

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // Refresh in-memory client or cache policy
  }
}
```

> [!NOTE]
> Never declare `bootstrap: true` and `writable` on the same section: bootstrap sections are read before connecting to the database and are always read-only.

### Build protected settings endpoints with `sectionSettings()`

NocoBase 3 intentionally does not provide a generic `/api/config` write endpoint that mixes every setting in the application. Editable settings belong in each domain's own routes (for example `/api/feature/settings`) and System settings pages, protected with authentication and administrator authorization guards (see [Routes](routes.md) and [Authorization](authorization.md)).

The `sectionSettings()` helper from `@nocobase/app-server/config` handles redacted reads, read-only fallback under `config.store.type: none`, field allowlisting, skipping `[redacted]` secret placeholders, converting `null` or baseline values to `unset`, optimistic locking via `expectedRevision`, and standard `ApiError` mapping (calling `app.config.toApiError()` internally so you don't need manual `onError` translation):

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE are permission actions declared in your authorization module
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

Append `featureSettingsRoutes` to the exported array in `server/routes/index.ts` to serve `/api/feature/settings`. Once wired into a **System settings › Feature configuration** page and saved, the UI automatically displays each field's active source (`deployment`, `defaults`, `store`), restart badges, `[redacted]` secret placeholders, and live-effect feedback:

![System settings › Feature configuration: the left panel shows static restart-only parameters (source: deployment), live-editable switches and page size (source: store), and a redacted API secret ([redacted]); the right panel reads both app.config.public and the client/config/feature.ts hook](/assets/develop/configuration/app-server-feature-settings-zh.png)

- When a write modifies an `apply: 'restart'` field, the frontend can inspect `takesEffect` (`'restart'` / `'restartAll'`) to prompt operators for a restart, or invoke `app.config.requestRestart({ scope: 'auto', reason, actor })` when restart permissions and an orchestrator are available.
- For finer-grained write orchestration, use the lower-level `planLeafPatch()`, `commitNamedEntryChanges()`, and `app.config.toApiError()` primitives directly.

### Manage dynamic named entries (such as `providers.*`)

If a section manages dynamically added and removed named entries (such as multiple external service connections), combine `dynamicEntries`, `variants`, and `references` in `defineAppConfig()`, and use `namedEntryConfig()` and `findConfigReferences()` in your routes. For a complete declaration and live example, see [Developing plugins › Configuration extensions](../../plugins/extensions/configuration.md).

## Development validation and CLI diagnostics

After adding or updating `server/config/*.ts`, use the built-in CLI to validate declarations, check published keys, inspect environment variables, and trace layer overrides.

### 1. Validate declarations and inspect published keys

```bash
pnpm nocobase config check --strict
```

Example output (showing `feature.enabled` and `feature.pageSize` safely published to `config.public`, while `feature.timeoutMs` and `feature.apiSecret` stay on the server):

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. Trace layer-by-layer overrides for a single path (`--explain`)

For example, with code default `20`, `config.yml` set to `30`, and an admin online save of `25`, pass `FEATURE_PAGE_SIZE=15` temporarily to verify precedence:

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

The output displays all four source layers, the final effective value, and why the field is read-only due to the environment variable (`lockedByEnv`):

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. Inspect declared environment variables and config manifest

```bash
# List all environment variables declared by the app ([secret] entries are automatically redacted)
pnpm nocobase config env

# Export complete configuration metadata for a single section (writable, public, secret, apply, liveMode, etc.)
pnpm nocobase config manifest --section feature
```

Excerpt of `config env` output for `feature`:

```text
○ FEATURE_API_SECRET   feature.apiSecret — Server-only shared secret sealed in the config store.  [secret]
○ FEATURE_ENABLED      feature.enabled — Enable or disable the application feature.
○ FEATURE_PAGE_SIZE    feature.pageSize — Default number of items returned per page (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

Running `pnpm build` automatically writes `dist/config-manifest.json` and `dist/variables.json` for deployment tooling without ever bundling local `.env` or `config.yml` files into build artifacts.

### Pitfall checklist

- **Pass `null` instead of an empty string `""` to reset to default**: writing `""` leaves an override in `store` that keeps shadowing `config.yml`. Passing `null` or the deployment baseline lets `sectionSettings()` / `planLeafPatch()` convert the change to `unset` automatically.
- **Never commit `config.yml` or `.env` to Git**: commit only `config.example.yml`, and never put real passwords or secrets into the example file.
- **Declare every environment variable via `defineAppConfig()`**: bypassing `app.config.get()` to read `process.env` directly skips `config env`, `dist/variables.json`, redaction, and type validation.

## Related documentation

- Browser dual-channel reads and code-level client config: [Client › Configuration](../client/configuration.md)
- Operator guide to `config.yml` and master key rotation: [Manual › Configuration](../../../manual/operations/configuration.md)
- Dual-side zero-template plugin config, dynamic variants, and upgrade migrations: [Developing plugins › Configuration extensions](../../plugins/extensions/configuration.md)
- Portal configuration boundaries and uninstall retention: [Developing portals › Configuration extensions](../../portal/extensions/configuration.md)
- Five-layer loading, reconciliation engine, encrypted storage, and multi-instance sync: [Configuration loading](../../framework/configuration-loading.md)
- Built-in sections, environment variables, and error codes: [Configuration reference](../../reference/configuration.md)
- Full CLI options: [CLI reference](../../reference/cli.md)
