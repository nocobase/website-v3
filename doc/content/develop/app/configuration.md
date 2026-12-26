---
title: Custom configuration
metaDescription: Learn how to choose between AppConfig and database tables in NocoBase 3 applications, declare custom config sections, read config on server/client/CLI, enable runtime writable live updates, and build protected settings routes.
---

Applications often need configuration-like data: third-party credentials, rate limits, feature switches, approval rules, numbering templates, or lookup dictionaries. This guide shows how to pick the right storage boundary in a NocoBase 3 application, declare and read custom configuration sections across Server, Client, and CLI, and safely expose runtime-editable settings to administrators.

If you only need to configure `config.yml` for deployment, see [Configuration](../../manual/operations/configuration.md). For the underlying 5-layer engine and reconciliation mechanics, see [Configuration loading](../framework/configuration-loading.md). For built-in template sections and error codes, see [Configuration reference](../reference/configuration.md).

## Choose the right home: AppConfig vs database tables

Not every setting belongs in `AppConfig`. The runtime configuration store is designed for low-volume application settings (capped at `2000` entries and `64 KiB` per value). Decide using these boundaries first:

| Data characteristics | Recommended home | Examples |
| --- | --- | --- |
| Environment-specific, needed before DB boot, or managed by ops in `config.yml` / env | **Static read-only `AppConfig`** | Upstream service URLs and timeouts, read-only feature flags, static webhook secrets |
| App-wide singleton settings with ops baselines that admins edit occasionally and sync across nodes | **Writable `AppConfig` (`writable`)** | Announcement page size, external integration credentials, notification thresholds, named connections (`dynamicEntries`) |
| Frequently mutated records, scoped per team/project/user, needing joins, queries, or audit trails | **Business DB tables (`@nocobase/db`)** | Dictionaries, approval workflow definitions, billing plans, export templates, per-team rules |
| Per-user interface preferences | **User preferences (`userPreferences`)** | Personal locale, color scheme, theme preset, table column preferences |

Whenever data requires pagination, relational joins, or may grow past a few hundred entries over time, model it as normal database collections instead of placing it in `AppConfig`.

## Static and deployment configuration

Settings that administrators should not edit in the browser belong in a read-only `AppConfig` section: they gain `config.yml` support, explicit environment variable mappings, startup validation, and automatic secret redaction with zero runtime drift.

### Declare a custom section and wire it into the app

Create a section file under `server/config/` using `defineAppConfig()` to define defaults, field metadata, environment mappings, redaction/public allowlists, and pure validators. Example `server/config/announcements.ts`:

```ts
import {
  defineAppConfig,
  envBoolean,
  envInteger,
  envString,
} from '@nocobase/app-server/config';

export interface AnnouncementsConfig {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly webhookSecret?: string;
}

export default defineAppConfig<AnnouncementsConfig>({
  defaults: {
    enabled: true,
    pageSize: 20,
  },
  fields: {
    enabled: {
      type: 'boolean',
      description: 'Whether the announcements banner is enabled.',
    },
    pageSize: {
      type: 'number',
      description: 'Default announcements per page (1 to 100).',
      examples: [10, 20, 50],
    },
    webhookSecret: {
      type: 'string',
      description: 'Shared secret for verifying outbound announcement webhooks.',
    },
  },
  secret: ['webhookSecret'],
  public: ['enabled', 'pageSize'],
  env: {
    ANNOUNCEMENTS_ENABLED: envBoolean('enabled'),
    ANNOUNCEMENTS_PAGE_SIZE: envInteger('pageSize'),
    ANNOUNCEMENTS_WEBHOOK_SECRET: envString('webhookSecret', {
      secret: true,
      required: false,
    }),
  },
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

Register the section in `server/config/index.ts` inside `defaultAppConfigs({ ... })` and document sample keys in `config.example.yml` (never put real secrets in `config.example.yml`):

```ts
// server/config/index.ts (keep all pre-populated template sections)
import { defaultAppConfigs } from '@nocobase/app-server/config';
import announcements from './announcements.js';
// ... existing built-in imports

export default defaultAppConfigs({
  // ... existing built-in sections
  announcements,
});
```

Keep three rules in mind when declaring a section:

- Never list the same path in both `public` and `secret` (startup validation fails).
- Keep `validate()` pure: no network I/O, no database writes, and never interpolate sensitive values into error messages.
- Do not write `${VAR}` inside YAML files—YAML never interpolates variables; declare explicit mappings under `env` instead.

### Read configuration on the server

Read merged configuration through `app.config.get<T>(path)` inside `ServiceProvider` classes, services, and route handlers instead of reading `process.env` directly:

```ts
import type { AnnouncementsConfig } from '../config/announcements.js';

const pageSize = this.app.config.get<number>('announcements.pageSize') ?? 20;
const announcements = this.app.config.get<AnnouncementsConfig>('announcements');
```

Static read-only sections can be read during `register()` or `boot()`; writable sections covered below must be read during `boot()` or at request time.

### Read configuration on the client through dual channels

Browser code only receives explicitly exposed configuration through two separate channels:

- **`app.config.get(path)` (application UI config)**: reads defaults under `client/config/` (the default template registers five sections: `auth`, `app`, `api`, `systemSettings`, and `layout`; `app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, and `menu-icons.ts` are code-level navigation files not controlled by `config.yml`) merged with server `server/config/client.ts`.
- **`app.config.public.get(path)` (server-published config)**: reads paths allowlisted via `public` on server sections (such as `announcements.enabled` and `announcements.pageSize`), plus runtime-provided `i18n.defaultLocale`, `app.displayName`, and `app.version`.

Add TypeScript module augmentation for `PublicAppConfig` (for example in `client/config/public.ts`):

```ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    announcements?: {
      readonly enabled?: boolean;
      readonly pageSize?: number;
    };
  }
}

export {};
```

Read each channel from components or client services:

```ts
import { useClientApplication } from '@nocobase/app-client';

export function useAnnouncementConfig() {
  const app = useClientApplication();
  const appTitle = app.config.get<string>('app.title');
  const enabled = app.config.public.get('announcements.enabled') ?? true;
  const pageSize = app.config.public.get('announcements.pageSize') ?? 20;
  return { appTitle, enabled, pageSize };
}
```

Never mix the two channels: in development, calling `app.config.get()` for a server `public` key throws immediately, and calling `app.config.public.get()` for an undeclared key logs a warning. See [Client services and container](client/services-and-container.md).

### Read configuration in custom CLI commands

Custom commands under `cli/commands/` extend `AppCommand` and access the application via `this.withApp()` (see [Writing app commands](cli/app-commands.md)). `withApp()` passes a **created but unstarted** `app` and always cleans up on return or error. Pick the lightest startup depth the command needs:

| Startup depth | Call | What is available |
| --- | --- | --- |
| **1. Static config only (fastest)** | Read `app.config.get(...)` directly | `defaults` + `deployment` (`config.yml`) + `env`; no DB connection and **no** `store` overrides |
| **2. Registered services without boot** | Call `app.registerProviders()` first | Container services registered, still without DB or `store` |
| **3. Full config including runtime store** | Call `await app.start()` first | Migrations applied, runtime `store` attached, full provider lifecycle |

```ts
import { AppCommand } from '@nocobase/app-cli';

export default class ShowAnnouncementsConfigCommand extends AppCommand {
  static override description = 'Inspect effective announcements configuration';

  override async run(): Promise<unknown> {
    return this.withApp(async ({ app }) => {
      // Call start() when the command needs effective values including database store overrides
      await app.start();
      const pageSize = app.config.get<number>('announcements.pageSize');
      this.log(`announcements.pageSize = ${pageSize}`);
      return { pageSize };
    });
  }
}
```

## Runtime-editable configuration

When administrators should edit a setting online without redeploying and have changes propagate across every instance, mark leaf paths as `writable` in `defineAppConfig()` and expose an application-owned settings route and page.

### Declare writable leaves, apply policies, and dynamic entries

Use `writable`, `apply`, and `liveMode` to declare which leaves can be persisted to the store and how updates take effect:

```ts
export default defineAppConfig<AnnouncementsConfig>({
  defaults: { enabled: true, pageSize: 20 },
  fields: {
    enabled: { type: 'boolean' },
    pageSize: { type: 'number' },
    webhookSecret: { type: 'string' },
  },
  secret: ['webhookSecret'],
  public: ['enabled', 'pageSize'],
  writable: ['enabled', 'pageSize', 'webhookSecret'],
  // Either a single mode ('live' | 'restart' | 'restart-all') or per-path map:
  // apply: { enabled: 'live', pageSize: 'live', webhookSecret: 'live' }
  apply: 'live',
  // Default 'read-on-use' (callers read app.config.get on demand);
  // use 'subscribe' if a long-lived service caches state and registers a listener.
  liveMode: 'read-on-use',
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

- **Target leaf paths in `writable`**: declaring an object container as an ordinary writable path triggers a validation warning.
- **Dynamic named collections (e.g., multiple webhooks or integrations)**: combine `variants` and `dynamicEntries`, optionally setting `isolated: true` so one pre-existing broken entry never blocks startup or edits to sibling entries.
- **Never combine `bootstrap: true` with `writable`**: bootstrap sections load before the database exists and are always read-only.

### Read in boot and react to live updates with subscribe

Because the runtime store attaches only after the database provider finishes migrations:

1. **Never read a writable section in `ServiceProvider.register()`**: the store is not attached yet and the runtime records a `CONFIG_READ_BEFORE_STORE` warning.
2. Services that call `app.config.get()` per request can stay on the default `liveMode: 'read-on-use'`.
3. Services holding an in-memory client, pool, or cached policy should set `liveMode: 'subscribe'`, read initial values and subscribe in `boot()`, and unsubscribe in `shutdown()`:

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AnnouncementsConfig } from '../config/announcements.js';

export class AnnouncementsProvider extends ServiceProvider {
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    const initial = this.app.config.get<AnnouncementsConfig>('announcements');
    this.applyRuntimeConfig(initial);

    this.unsubscribe = this.app.config.subscribe<AnnouncementsConfig>(
      'announcements',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: AnnouncementsConfig | undefined): void {
    // Refresh in-memory client or cache; never call app.config.reload() or update() here
  }
}
```

### Build protected application settings routes and pages

NocoBase 3 has no single catch-all configuration page or generic `/api/config` endpoint. Each application feature serves its own settings API (for example `/api/announcements/settings`) and settings page (`defineSystemSettingsRoutes`), following four conventions:

- **Authorization and OpenAPI metadata**: guard read and write routes with `requirePermission` and `describeRoute` (see [Routes](server/routes.md) and [Authorization](server/authorization.md)).
- **Return `revision` and item metadata on read**: use `app.config.items()` and `app.config.revisions().store` to expose redacted `value`, `source`, `editable`, `readonlyReason`, `stored`, and `baseValue`.
- **Commit writes with `planLeafPatch` and `commitNamedEntryChanges`**: unchanged values and `[redacted]` secret placeholders are skipped automatically, `null` or values matching the deployment baseline become `unset` (avoiding `CONFIG_STORE_EQUALS_BASE`), and `expectedRevision` enforces optimistic locking.
- **Translate errors with `app.config.toApiError()`**: forward `(await app.config.toApiError(error)) ?? error` to `apiErrorHandler` so conflicts, locks, and validation failures produce standard `ApiError` responses.

```ts
import {
  commitNamedEntryChanges,
  planLeafPatch,
} from '@nocobase/app-server/config';
import { apiErrorHandler, ApiError } from '@nocobase/app-server/router';

// Inside a permission-protected PATCH /api/announcements/settings handler:
try {
  const plan = planLeafPatch(app.config, 'announcements', {
    enabled: body.enabled,
    pageSize: body.pageSize,
    webhookSecret: body.webhookSecret, // '[redacted]' from the UI is automatically skipped
  });

  const result = await commitNamedEntryChanges(app.config, plan, {
    expectedRevision: body.revision,
    actor: currentUser.id,
    dryRun: body.dryRun,
  });

  return c.json({
    revision: result.revision,
    takesEffect: result.takesEffect,
    hint: result.hint,
    shadowed: result.shadowed,
  });
} catch (error) {
  const mapped = (await app.config.toApiError?.(error)) ?? error;
  return apiErrorHandler(c, mapped instanceof Error ? mapped : new ApiError({ status: 'INTERNAL', reason: 'INTERNAL_ERROR', message: 'Failed to update settings.' }));
}
```

When a write touches `apply: 'restart'` fields, inspect `result.takesEffect` (`'restart'` or `'restartAll'`) to prompt operators or trigger `app.config.requestRestart({ scope: 'auto', reason, actor })` when an orchestrator is registered.

### Manage dynamic named entries and cross-section references

For dynamic named entry groups (such as `integrations.webhooks.<name>`), use `namedEntryConfig()` and `findConfigReferences()` from `@nocobase/app-server/config` instead of building raw `ConfigChange` lists by hand:

```ts
import {
  findConfigReferences,
  namedEntryConfig,
} from '@nocobase/app-server/config';

const webhooks = namedEntryConfig(app.config, 'integrations.webhooks');

// 1. Inspect entries with edit, delete, and pending-restart flags
const entries = webhooks.inspect();

// 2. Create an entry (whole entry write) or patch changed leaves (use planCreate when switching discriminator type)
const createPlan = webhooks.planCreate('crm', { type: 'http', url: 'https://crm.example.com/hook', secret: '...' });
await webhooks.commit(createPlan, { expectedRevision, actor: currentUser.id });

// 3. Guard deletion against cross-section references (declared via fields.<path>.references)
const refs = findConfigReferences(app.config, 'integrations.webhooks', 'crm');
if (refs.length > 0) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'ENTRY_IN_USE',
    message: `Referenced by: ${refs.map((ref) => ref.path).join(', ')}`,
  });
}

const deletePlan = webhooks.planDelete('crm');
if (!deletePlan.ok) {
  // reason is 'notFound' | 'protected' | 'inDeployment' | 'readonly'
  // Entries defined in config.yml or defaults cannot be deleted from store, only reset
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: `CANNOT_DELETE_${deletePlan.reason.toUpperCase()}`,
    message: `Cannot delete entry (${deletePlan.reason}).`,
  });
}
await webhooks.commit(deletePlan, { expectedRevision, actor: currentUser.id });
```

## Development checks and common pitfalls

### Validation, preview, and variable manifest commands

Run these commands after adding or modifying `server/config/*.ts`:

```bash
# Validate all section rules, config.yml, env mappings, and DB connectivity
pnpm nocobase config check --strict

# Inspect complete metadata (sections, fields, types, writability, apply modes)
pnpm nocobase config manifest --json

# List all declared environment variables and missing required ones
pnpm nocobase config env --missing-required
pnpm nocobase config variables --json

# Trace every layer and effective source for a single path
pnpm nocobase config get announcements.pageSize --explain
```

`pnpm build` writes `dist/config-manifest.json` and `dist/variables.json` for deployment tooling and never copies local `.env` or `config.yml` into `dist/`.

### Pitfall checklist

- **Reading writable sections in `register()`**: emits `CONFIG_READ_BEFORE_STORE` and sees pre-store values; read in `boot()` or at use time.
- **Declaring `apply: 'live'` + `liveMode: 'subscribe'` without subscribing**: triggers a missing-subscription warning after startup; keep the default `liveMode: 'read-on-use'` when no listener is needed.
- **Writing `""` instead of `unset` to clear an override**: an empty string persists in `store` and keeps hiding `config.yml`; use `{ op: 'unset', path }` (or let `planLeafPatch` convert `null` / baseline values automatically).
- **Committing `config.yml` or `.env` to Git**: commit only `config.example.yml`, with placeholder values instead of real secrets.
- **Reading `process.env` directly in business code**: bypasses `config env`, `dist/variables.json`, redaction, and type validation; map variables via `defineAppConfig({ env })` and read through `app.config.get()`.

## Related documentation

- Operator guide to `config.yml` and secret rotation: [Configuration](../../manual/operations/configuration.md)
- Packaging plugin config factories, auto-wiring, and store migrations: [Configuration extensions](../plugins/extensions/configuration.md)
- Five-layer loading, reconciliation engine, sealing, and custom config centers: [Configuration loading](../framework/configuration-loading.md)
- Built-in sections, environment variables, and error codes: [Configuration reference](../reference/configuration.md)
- Full CLI options: [CLI reference](../reference/cli.md)
