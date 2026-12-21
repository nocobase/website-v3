---
title: Configuration reference
metaDescription: "Reference for NocoBase 3's 5-layer configuration override precedence, runtime database store and config.locked, secrets.keys, app.publicOrigin, appearance and navigation keys, environment variables, and custom defineAppConfig sections."
---

Applications and registered plugins declare configuration together. This page documents the 5-layer configuration model, core sections, appearance and navigation settings, environment variables and validation rules of the default template. Inspect an installed application's complete metadata with `pnpm nocobase config manifest --json` and `pnpm nocobase config variables --json`. For operational workflows, see [Configuration and secrets](../app/engineering/configuration-and-secrets.md).

## 5-layer override precedence

Configuration values merge in five layers, from lowest to highest precedence:

```text
1. defaults    (code defaults declared in server/config/*.ts)
2. deployment  (config.yml or APP_CONFIG_FILE, plus custom deployment providers)
3. store       (runtime configuration store, e.g. database store via @nocobase/app-plugin-config)
4. env         (explicitly mapped environment variables declared in each section's env)
5. runtime     (process-only overrides set via config.overrideRuntimeValues() before startup)
```

Plain objects merge recursively; arrays and scalars replace previous values. Environment variables only affect paths explicitly mapped in a section's `env` declaration (they are not inferred from arbitrary variable names). `${NAME}` inside YAML is read as a literal string and is never interpolated.

- **Bootstrap sections** (`bootstrap: true`, including `server`, `database`, `secrets`, `snowflake` and `config`) and paths omitted from a section's `writable` list cannot be stored in the runtime store; configure them in `config.yml` or environment variables.
- **Shadowing:** An explicitly mapped environment variable always overrides both `config.yml` and the runtime `store`, marking the setting `lockedByEnv` while set.
- **Process-only runtime overrides:** `config.overrideRuntimeValues()` applies above every layer for a single process (used by hosts or test harnesses) and must be called before the configuration store attaches at startup.

| Location | Purpose |
| --- | --- |
| `server/config/` | Section defaults, environment mappings, field metadata, write rules and validators |
| `config.example.yml` | Committable example used by `pnpm nocobase config init` |
| `config.yml` | Deployment-local configuration; may contain secrets and must stay out of Git |
| `APP_CONFIG_FILE` | Selects an alternate configuration file (relative paths resolve from the app root) |
| `dist/variables.json` | Generated deployment environment-variable manifest (never a secret backup) |
| `dist/config-manifest.json` | Generated section rules, path types, enums and write policies (`pnpm nocobase config manifest`) |

Run `pnpm nocobase config init --dialect sqlite` in a fresh checkout to create `config.yml` and generate initial keys. Preserve existing keys across upgrades; reinitializing is not an upgrade step.

## Runtime store and locking (`config.*`)

When `@nocobase/app-plugin-config` is registered and the application has a default database connection, the runtime configuration store defaults to `database`. Settings changed on plugin settings pages or via `pnpm nocobase config set --target store` persist there and propagate to running instances.

| Field | Default | Meaning |
| --- | --- | --- |
| `config.store.type` | `database` | Active runtime store: `database`, another registered store type, or `none` (`APP_CONFIG_STORE=none` disables the store) |
| `config.locked` | `[]` | Array of dotted paths or path patterns locked by the deployment operator (for example, `['audit.retentionDays', 'apiKeys.personalMaxDays']`); neither settings pages nor `--target store` may edit locked paths |
| `config.notifier.adapter` | `inProcess` | Cross-instance change notifier (`inProcess` notifies only the local process; register a shared cluster adapter for prompt multi-instance delivery) |
| `config.sync.pollIntervalMs` | `30000` | Fallback interval in milliseconds for instances to poll store revisions (`0` disables polling; `APP_CONFIG_SYNC_POLL_MS`) |
| `config.node.id` | auto-generated | Distinct instance identifier reported in `pnpm nocobase config status` (`APP_CONFIG_NODE_ID`) |

```yaml
config:
  store:
    type: database
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
  sync:
    pollIntervalMs: 30000
```

Switching `config.store.type` does not delete saved overrides in the previous store, so switching back can reactivate them. Never read or edit internal store tables (`configEntries`, `configMeta`, `configNodes`) directly; use plugin settings APIs or `pnpm nocobase config`.

## Core and module configuration sections

| Field / section | Meaning |
| --- | --- |
| `server.host` / `server.port` / `server.startLog` | Listen address, port and startup banner toggle; defaults to `127.0.0.1`, `13000` and `true` |
| `app.publicOrigin` | Browser-facing scheme, host and port without the application base path (such as `https://apps.example.com`). Used for callbacks, redirects and origin verification — mismatches cause `403 INVALID_ORIGIN` on sign-in. Explicit `APP_PUBLIC_ORIGIN` overrides `config.yml`, including values in `.env` and `.env.local` |
| `app.sampleData` | Run pending sample seeds and `sampleDataToken` registrations (`APP_SAMPLE_DATA`) |
| `database.default` | Default connection name (`main` in the default template) |
| `database.connections.<name>` | Dialect, credentials and `schemaManagement` (`managed` or `external`) |
| `secrets.keys` | Versioned master keys (`version:key`), current key first. Encrypts stored secrets in the database and runtime config store (AES-256-GCM) and derives module keys. Must stay identical across all instances and survive upgrades |
| `api.bodyLimit` / `api.timeout` / `api.rateLimit` | Global `/api` body size ceiling, request timeout and per-client rate limit (`max`, `window`); all off by default |
| `auth` / `session` / `apiKeys` | Authentication providers, password recovery, cookies/session stores (`memory`, `fs`, `redis`, `null`) and API key lifetime/idle rules |
| `authorization` | Permission sets (`rootSet`, `defaultSet`) and authorization rule plugins |
| `users.initialAdmin` | Initial administrator `username`, `email` and `password`, applied only when the user table is empty |
| `i18n.defaultLocale` | Default locale (`en-US` by default, live-writable) used when a user has no personal preference |
| `logging` | `level` (live-writable; overridden by `APP_LOG_LEVEL`), `console.enabled`, `console.pretty`, `file.enabled`, `file.retentionDays`, `file.maxFileSizeMB`, `file.maxTotalSizeMB` |
| `audit` | Audit transports and retention settings (such as `audit.retentionDays`) |
| `snowflake.workerId` / `snowflake.epoch` | Unique worker ID (`0` to `1023`) per concurrently running instance (`SNOWFLAKE_WORKER_ID`) |
| `spa.viteDevUrl` | Vite dev server URL proxied during `pnpm dev` (`false` or `0` serves built client) |
| `caching` / `concurrency` / `drive` / `jobs` / `queue` / `messageBroker` / `realtime` | Adapters and backends for caching, locks/mutexes, file storage, scheduled jobs, queues, message brokers and realtime messaging |
| `mailers` / `mail` / `notification` / `push` / `scheduler` / `agents` / `knowledge` | Mail sender services, mailbox providers, notification channels, web push VAPID keys, scheduler retention, agents and knowledge vector indexing |

## Appearance and navigation configuration (`client.*`)

Settings under `client.*` (declared in `server/config/client.ts`) are embedded into application pages for browsers and are live-writable at runtime. Along with `i18n.defaultLocale`, they are managed online under **System settings › Appearance** (`/settings/appearance`, backed by `/api/config/appearance`) and via `pnpm nocobase config set`. See [Appearance](../../manual/foundation/appearance.md).

| Key | Allowed values / format | Meaning |
| --- | --- | --- |
| `client.app.title` | Non-empty string | Application title shown in the browser |
| `client.app.logo` | Image URL/path or `{ light, dark, mark, markDark }` | Brand logo variants (`light`/`dark` for expanded sidebar; `mark`/`markDark` square mark for collapsed sidebar and sign-in pages). Accepts a root-relative path (`/assets/...`), HTTP(S) URL or inline image; uploaded assets are served from `/api/config/appearance/assets/<name>` |
| `client.app.favicon` | Root-relative path, HTTP(S) URL or inline image | Browser tab icon |
| `client.app.watermark` | Image URL/path, `''` (none), or legacy `true` / `false` | Background watermark; omitted renders the default NocoBase watermark |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | Default color scheme before a user saves a personal preference |
| `client.app.defaultTheme` | Theme preset ID from `client/theme/theme-presets.ts` (such as `default`, `compact`) | Default theme preset before a user saves a personal preference |
| `client.systemSettings.entry` | `sidebar` (default), `header`, `none` | Where the **System settings** entry appears in the shell |
| `client.personalSettings.openMode` | `page` (default), `dialog` | Whether **Personal settings** opens as a dedicated page or a dialog |
| `client.layout.sidebarVariant` | `sidebar` (default), `floating`, `inset` | Sidebar container presentation |
| `client.layout.sidebarFooter` | `default`, `compact`, `false`, or `{ title, subtitle?, href? }` | Sidebar footer display; custom footer text fields (`title`, `subtitle`, `href`) are declared writable in Professional and Enterprise editions |

```yaml
client:
  app:
    title: Acme Workspace
    defaultColorScheme: system
    defaultTheme: default
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
  systemSettings:
    entry: sidebar
  personalSettings:
    openMode: page
  layout:
    sidebarVariant: sidebar
```

Saved user preferences (color scheme, theme and language) always take precedence over application defaults. Code-level navigation structure (custom sidebar ordering, promoted settings items, or disabling `/settings` entirely via `systemSettings.enabled`) lives in `client/config/app-menu.ts`, `client/config/settings-menu.ts` and `client/config/shell.ts` rather than `config.yml`.

## Database configuration

Connections live under `database.connections.<name>` with `database.default` naming the default connection (`main`). SQLite uses `filename`; network dialects use `host`, `port`, `database`, `username`, `password` and dialect-specific TLS/pool options. See [Database configuration and compatibility](../app/database/database-configuration-and-compatibility.md).

- `schemaManagement: managed` allows NocoBase migrations to manage schema; `external` prevents framework schema modifications (business read/write permissions are still governed by authorization policies).
- For SQLite, if both `database` and `filename` are present, `database` takes precedence; keep one spelling consistent so a stale `database` field does not shadow `DB_FILENAME`.
- Default `DB_*` environment mappings target `main` only. For additional connections, add `connectionEnvironment('<name>', '<PREFIX>')` from `@nocobase/app-server/database` in `server/config/database.ts`.
- When switching a connection's `dialect`, run `pnpm nocobase config init` to generate a clean connection block rather than patching fields individually (which can leave stale fields such as SQLite's `filename`).

## Environment variables

Run `pnpm nocobase config env` to list every variable recognized by your installed plugins and template. Common default-template mappings include:

| Variable | Configuration path |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` | `app.publicOrigin` / `app.sampleData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` |
| `SECRETS_KEYS` | `secrets.keys` (comma-separated `version:key`, current key first) |
| `AUTH_SECRET` / `SESSION_SECRET` | `auth.secret` / `session.secret` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `MAIL_JOBS` / `MAIL_SYNC_BATCH_SIZE` / `MAIL_AUTOMATIC_SYNC_INTERVAL_MS` / `MAIL_OAUTH_*` / `MAIL_PUSH_WEBHOOK_*` | `mail.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

Three runtime variables are read directly before sections load:

| Variable | Purpose |
| --- | --- |
| `APP_BASE_PATH` | Mount base path for the application (for example, `/main` or `/crm`) |
| `APP_CONFIG_FILE` | Path to the configuration file instead of `config.yml` in the deployment root |
| `NOCOBASE_STRICT_STARTUP` | Exit immediately with non-zero status on startup failure for process managers |

Keep older entries in `SECRETS_KEYS` until `pnpm nocobase secrets rotate` finishes re-encrypting existing data. Changing signing or master keys can invalidate active sessions.

## Browser-visible configuration and custom sections

The entire `client` section is exposed to browsers. Every other server section exposes only leaf paths explicitly listed in `defineAppConfig()`'s `public` option. Never place database passwords, signing secrets or API credentials in `client` or `public`.

Declare a custom configuration section in `server/config/announcements.ts`:

```ts
import { defineAppConfig, envInteger } from '@nocobase/app-server/config';

export default defineAppConfig({
  defaults: { pageSize: 20 },
  fields: {
    pageSize: {
      type: 'number',
      description: 'Default number of announcements per page.',
      examples: [10, 20],
    },
  },
  writable: ['pageSize'],
  apply: 'live',
  env: {
    ANNOUNCEMENTS_PAGE_SIZE: envInteger('pageSize', {
      description: 'Default number of announcements per page.',
    }),
  },
  public: ['pageSize'],
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

Register `announcements` inside `defaultAppConfigs({ ... })` in `server/config/index.ts`. Plugins that require a section declare `requiredConfigSections: ['announcements']` on `defineServerPlugin()` (or `static readonly requiredConfigSections` on a `ServiceProvider`) so `pnpm nocobase config check` detects missing registrations before startup.

Validators run during startup, reload and `config check`; keep them pure (no network calls or writes) and never include secret values in issue messages.

## Inspecting, editing and validating

```bash
pnpm nocobase config get client.app.title --explain --json
pnpm nocobase config list --section client --editable true
pnpm nocobase config set --from-env database.connections.main.password=MAIN_DB_PASSWORD
pnpm nocobase config set --json-value 'config.locked=["audit.retentionDays"]' --target file
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

Use `config get <path> --explain` to inspect which layer wins and which target (`file`, `store` or `env`) is recommended before writing. Sensitive paths, embedded connection-string credentials and duplicate occurrences of secret values are automatically redacted as `[redacted]` in CLI output. See [CLI reference](cli.md) for all flags and store export/import commands.
