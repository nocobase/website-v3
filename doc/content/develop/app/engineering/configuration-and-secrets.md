---
title: Configuration and secrets
metaDescription: Master NocoBase 3's 5-layer configuration precedence, runtime store and config.locked, versioned secrets.keys, safe config set --from-env and config get --explain workflows, and custom defineAppConfig sections in server/config/index.ts.
---

NocoBase 3 combines typed code defaults (`client/config/` and `server/config/`), deployment YAML (`config.yml`), an optional runtime database store (`@nocobase/app-plugin-config`), mapped environment variables, and process-only runtime overrides. This guide explains the 5-layer precedence model, managing secrets and locked paths safely, inspecting effective values with the CLI, and adding a custom configuration section (`reports.pageSize`) across server and client.

## Where configuration lives and the 5-layer precedence

| Location | Responsibility |
| --- | --- |
| `config.example.yml` | Committed example helping new environments identify required keys and placeholders |
| `config.yml` | Deployment-local overrides (selected by default or `APP_CONFIG_FILE`); may hold credentials and must stay out of Git |
| `client/config/` | Client defaults (`app.ts`, `api.ts`, `auth.ts`) and code-constructed client plugins |
| `server/config/` | Server section defaults, environment mappings, write policies, validators, and `public` fields |
| `client/config/index.ts` and `server/config/index.ts` | Combine section factories with `defaultAppConfigs()` for each runtime |
| `server/config.ts` | Creates `AppConfig` and loads `config.yml` (or `APP_CONFIG_FILE`) |

`server/config.ts` is the file loader; `server/config/` contains the section definitions. The default template's `server/runtime.ts` and `client/runtime.ts` already wire both entries, so you normally maintain sections and `index.ts` rather than editing the runtime.

### 5-layer override precedence

Server configuration resolves across five layers, from lowest to highest precedence:

```text
1. defaults    (code defaults declared in server/config/*.ts)
2. deployment  (config.yml or APP_CONFIG_FILE, plus custom deployment providers)
3. store       (runtime configuration store, e.g. database store via @nocobase/app-plugin-config)
4. env         (explicitly mapped environment variables declared in each section's env)
5. runtime     (process-only overrides set via config.overrideRuntimeValues() before startup)
```

Plain objects merge recursively; arrays and scalars replace earlier values. Follow these rules when reasoning about effective values:

- **Explicit environment mappings only**: Environment variables affect only paths explicitly mapped in a section's `env` declaration (for example `APP_SERVER_PORT` → `server.port`, `APP_LOG_LEVEL` → `logging.level`). Arbitrary variable names never create config paths.
- **No YAML variable interpolation**: `${NAME}` inside `config.yml` is treated as literal text, never expanded, and `pnpm nocobase config check` warns when it finds one.
- **Bootstrap sections**: Sections marked `bootstrap: true` (`server`, `database`, `secrets`, `snowflake`, `config`) and paths omitted from a section's `writable` list cannot be stored in the runtime store; configure them in `config.yml` or environment variables.
- **Shadowing (`lockedByEnv`)**: When an explicitly mapped environment variable is set, it always overrides both `config.yml` and the runtime `store`, marking the setting read-only (`lockedByEnv`) while the variable is present.

## Secrets (`secrets.keys`) and safe CLI writes

### Master keys in `secrets.keys`

In `server/config/secrets.ts`, `defineSecretsConfig()` declares the `secrets` section without code defaults:

```ts
// server/config/secrets.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineSecretsConfig,
  type SecretsConfig,
} from '@nocobase/app-server/secrets';

// The master keys, current first, come from config.yml or SECRETS_KEYS; nothing is defaulted here.
const secrets: AppConfigFactory<SecretsConfig> = defineSecretsConfig();

export default secrets;
```

`secrets.keys` (or the `SECRETS_KEYS` environment variable) holds versioned master keys (`version:key`), with the active key listed first. NocoBase uses these keys to encrypt secrets stored in the database and runtime configuration store (AES-256-GCM) and to derive module keys.

- Run `pnpm nocobase config init --dialect sqlite` in a fresh checkout to create `config.yml` and generate an initial key under `secrets.keys`.
- `pnpm dev` refuses to start without a configuration source (`config.yml` or `SECRETS_KEYS`), and `pnpm start` exits immediately without `secrets.keys`. (`pnpm build` requires no secrets.)
- Preserve `secrets.keys` across upgrades and keep the exact same key list on every instance of a multi-instance deployment. When rotating keys, prepend a new `version:key` entry while keeping older keys in the list so existing ciphertext can still be decrypted.

### Pass secrets with `config set --from-env`

Never put passwords or API secrets directly in shell commands or Git. Use `--from-env` to copy a secret from an environment variable into `config.yml` or the runtime store:

```bash
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD --json
```

If you pass an existing environment variable name to a sensitive setting without `--from-env`, the CLI refuses and asks you to correct the command (add `--literal` only if the string itself is truly intended). For multi-field batches containing secrets, pipe a JSON map or array through standard input with `pnpm nocobase config set --stdin < patch.json` after configuring `secrets.keys`.

When reading settings back, `pnpm nocobase config get` masks sensitive values as `[redacted]`, masks connection URLs carrying embedded passwords in full, and masks duplicate copies of the same secret value.

## Runtime configuration store and `config.locked`

When `@nocobase/app-plugin-config` is registered and the application has a default database connection, the runtime configuration store defaults to `database` (disable it with `config.store.type: none` or `APP_CONFIG_STORE=none`). Live-writable settings changed in System settings pages or via `--target store` persist there and propagate to running instances (immediately with a shared notifier, or within `config.sync.pollIntervalMs`, 30 seconds by default).

### Lock settings with `config.locked`

Operators can freeze specific writable paths in `config.yml` using `config.locked` so neither UI settings pages nor `--target store` can modify them:

```yaml
config:
  store:
    type: database
  locked:
    - logging.level
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

Or update `config.locked` via the CLI with `--json-value`:

```bash
pnpm nocobase config set --json-value 'config.locked=["logging.level","audit.retentionDays"]' --target file
```

If a lock routes an otherwise writable path back to `config.yml`, remove the lock before updating or resetting an existing stored override that still shadows it. Never read or modify internal store tables (`configEntries`, `configMeta`, `configNodes`) directly.

### Target layers explicitly and inspect with `config get --explain`

Before editing any value, run `config get <path> --explain --json` to see which layer currently wins, whether the setting is store-writable, and which target the CLI recommends:

```bash
pnpm nocobase config get logging.level --explain --json
```

`--explain --json` reports the active `source` (`defaults`, `deployment`, `store`, `env`, or `runtime`), `baseValue` and `baseSource`, `storeValue` and `shadowedBy` (when a higher layer hides a stored override), `status` (`default`, `customized`, `pendingRestart`, `lockedByEnv`, or `readonly`), `recommendedTarget`, `storeWritable`, and current `revisions.file` and `revisions.store`.

Choose the explicit target that matches your operational intent:

| Goal | Command | Layer |
| --- | --- | --- |
| Change the deployment baseline in `config.yml` | `pnpm nocobase config set key=value --target file` | `deployment` |
| Change a writable setting live without redeploying | `pnpm nocobase config set key=value --target store` | `store` |
| Reset a live override back to deployment baseline | `pnpm nocobase config unset key --target store` | `store` |
| Remove a key or whole map from `config.yml` | `pnpm nocobase config unset path --target file` (add `--entry` for a map) | `deployment` |
| Inspect customized settings and running instances | `pnpm nocobase config list --status customized` and `pnpm nocobase config status --json` | Effective / cluster |
| Move runtime overrides between environments | `pnpm nocobase config store export --file overrides.json` and `config store import overrides.json` | `store` |

By default, `--target auto` sends writable unlocked paths to the store and bootstrap paths to `config.yml` (a mixed batch fails with `CONFIG_MIXED_TARGET` so you can split it or force `--target file`). Both `set` and `unset` support `--dry-run`, `--if-revision <rev>` (protecting against `REVISION_CONFLICT`), and `--fail-on-shadowed` (exiting `2` with `CONFIG_SHADOWED` when an environment variable hides your edit). Check `takesEffect` (`now`, `restart`, `restartAll`, `shadowed`, or `unchanged`) before assuming a live write is active.

## Client and server configuration architecture

### Changing existing settings in `config.yml`

Merge overrides into `config.yml` while preserving database connections and `secrets.keys`:

```yaml
client:
  app:
    title: My Reports

i18n:
  defaultLocale: zh-CN

logging:
  level: info
```

`client.app.title` overrides the default in `client/config/app.ts` (`NocoBase`). `i18n.defaultLocale` sets the fallback locale before a user saves a personal preference (see [Localization](../client/localization.md)). `logging.level` controls the server logger level (see [Support utilities](../../framework/support-utilities.md)).

### Client configuration (`client/config/`)

The default template defines three client sections under `client/config/` (`app.ts`, `api.ts`, and `auth.ts`), combined in `client/config/index.ts` via `defaultAppConfigs()`:

```ts
// client/config/app.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

const app: AppConfigFactory<{ title: string }> = defineAppConfig(() => ({
  title: 'NocoBase',
}));

export default app;
```

Keep code-constructed plugin instances and callbacks in TypeScript, and override serializable values under `client:` in `config.yml`. Read client config inside a client ServiceProvider with `this.app.config.get<string>('app.title', 'NocoBase')` (or `useClientApplication().config` in React components), omitting the `client.` prefix. Do not repurpose `client.api.baseURL` for external APIs.

### Server configuration (`server/config/index.ts`)

`server/config/` organizes runtime and plugin configuration sections (`app.ts`, `api.ts`, `database.ts`, `secrets.ts`, `server.ts`, `session.ts`, `auth.ts`, `authorization.ts`, `api-keys.ts`, `users.ts`, `client.ts`, `i18n.ts`, `logging.ts`, `concurrency.ts`, `message-broker.ts`, `realtime.ts`, `jobs.ts`, `queue.ts`, `scheduler.ts`, `caching.ts`, `drive.ts`, `mailers.ts`, `mail.ts`, `notification.ts`, `push.ts`, `agents.ts`, `snowflake.ts`, `spa.ts`, plus `defineAuditConfig()`), assembled in `server/config/index.ts` via `defaultAppConfigs({ ... })`.

Prefer dedicated module factories (`defineApiConfig()`, `defineAppDatabaseConfig()`, `defineAuthConfig()`, `defineSecretsConfig()`) whenever available so you keep built-in defaults, environment mappings, and validators. Use `defineAppConfig()` from `@nocobase/app-server/config` for application-owned sections:

| Field | Purpose |
| --- | --- |
| `defaults` | Static default object or factory function receiving runtime paths/context |
| `env` | Explicit environment variable mappings to section-relative fields with types and descriptions |
| `validate` | Validates final merged values and reports field errors via `context.error()` |
| `public` | Leaf paths allowed to be published to the browser via `config.public.get()` |

Browser code reads two distinct surfaces: `config.get('app.title')` for client config, and `config.public.get('i18n.defaultLocale')` for server fields published via `public`. Both reach the browser, so never publish database passwords, session keys, or mail credentials.

## Add a custom configuration section

This walkthrough adds a validated `reports.pageSize` setting (integer `1` to `100`, default `20`), mapped to `REPORTS_PAGE_SIZE` and published to the client.

### Define and register in `server/config/index.ts`

Create `server/config/reports.ts`:

```ts
// server/config/reports.ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReportsConfig {
  pageSize: number;
}

const reports: AppConfigFactory<ReportsConfig> = defineAppConfig({
  defaults: { pageSize: 20 },
  env: {
    REPORTS_PAGE_SIZE: envInteger('pageSize', {
      description: 'Default report page size, from 1 to 100.',
    }),
  },
  public: ['pageSize'],
  validate(value, context) {
    const size = value.pageSize;
    if (
      typeof size !== 'number' ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 100
    ) {
      context.error('pageSize', 'Must be an integer from 1 to 100.');
    }
  },
});

export default reports;
```

Wire it into `server/config/index.ts` while preserving all existing sections:

1. Add `import reports from './reports.js';`.
2. Add `reports: ReturnType<typeof reports>;` to the explicit `AppConfigFactory<{ ... }>` type.
3. Add `reports` to the object passed to `defaultAppConfigs({ ... })`.

Document the default in `config.example.yml`; environments can override it in `config.yml`:

```yaml
reports:
  pageSize: 30
```

### Consume on the server and client

On the server, read `config.get<number>('reports.pageSize')` in a service helper (while still validating explicit HTTP request parameters at the route boundary; see [Request validation and error handling](../server/validation-and-errors.md)):

```ts
// server/services/report-options.ts
import type { AppConfigAccessor } from '@nocobase/app-server/config';

export function resolveReportPageSize(
  config: AppConfigAccessor,
  requested?: number,
): number {
  const size = requested ?? config.get<number>('reports.pageSize');
  if (
    typeof size !== 'number' ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 100
  ) {
    throw new Error('Report page size must be an integer from 1 to 100.');
  }
  return size;
}
```

On the client, augment `PublicAppConfig` and read via `config.public.get()`:

```ts
// client/types/public-config.d.ts
import '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    reports: { pageSize?: number };
  }
}
```

```ts
// client/hooks/use-report-page-size.ts
import { useClientApplication } from '@nocobase/app-client';

export function useReportPageSize(): number | undefined {
  return useClientApplication().config.public.get('reports.pageSize');
}
```

## Validate configuration and understand reload semantics

Inspect schemas, environment mappings, and validation offline before starting:

```bash
pnpm nocobase config env
pnpm nocobase config manifest --section reports --json
pnpm nocobase config variables --json
pnpm nocobase config check --no-connect
```

Verify file writes, environment shadowing, and validator rejections in development:

```bash
pnpm nocobase config set reports.pageSize=30 --target file
pnpm nocobase config get reports.pageSize --explain --json
REPORTS_PAGE_SIZE=40 pnpm nocobase config check --no-connect --json
REPORTS_PAGE_SIZE=0 pnpm nocobase config check --no-connect --json
```

How changes take effect depends on their layer and consumer:

- **Live-writable store edits (`--target store`)**: Take effect immediately (`takesEffect: "now"`) or report `restart` / `restartAll` when a restart is required.
- **`config.yml` or startup environment edits**: Validate with `pnpm nocobase config check`, restart the application, and refresh browser pages.
- **TypeScript changes under `client/config/` or `server/config/`**: Reload via `pnpm dev` in development, or rebuild and release in production.
- **Initialization-only values and user preferences**: Settings like `users.initialAdmin` apply only when the user table is empty, and saved user locale/theme preferences override application defaults.

See [Configuration reference](../../reference/configuration.md), [CLI reference](../../reference/cli.md), and [Multi-instance and cluster adaptation](cluster-adaptation.md). Template references: [config.example.yml](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/config.example.yml), [client/config/index.ts](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/client/config/index.ts), and [server/config/index.ts](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/server/config/index.ts).
