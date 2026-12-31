---
title: Configuration reference
metaDescription: Lookup reference for all NocoBase 3 default-template server config sections, config.* store and lock keys, client.* appearance keys, environment variables, runtime capability matrix, and CONFIG_* error and warning codes.
---

This page is the lookup reference for the default NocoBase 3 template (`@nocobase/app-template-default`): built-in sections, `config.*` store settings, `client.*` appearance keys, environment variables, runtime capabilities, and error/warning codes. Inspect an installed application's live metadata with `pnpm nocobase config manifest --json` and `pnpm nocobase config variables --json`.

| Your goal | Read |
| --- | --- |
| Edit `config.yml`, environment variables, and rotate keys for deployment | [Manual > Configuration](../../manual/operations/configuration.md) |
| Declare, read, and expose runtime-editable config on the server | [Server > Configuration](../app/server/configuration.md) |
| Declare `client/config/` defaults and read dual-channel browser config | [Client > Configuration](../app/client/configuration.md) |
| Ship dual-side zero-template config, dynamic variants, and upgrade migrations in a plugin | [Developing plugins > Configuration extensions](../plugins/extensions/configuration.md) |
| Define config boundaries and uninstall retention in an Enterprise portal | [Developing portals > Configuration extensions](../portal/extensions/configuration.md) |
| Understand the 5-layer merge, reconciliation engine, and cluster sync | [Framework > Configuration loading](../framework/configuration-loading.md) |
| Look up all 29 built-in template sections, env vars, and error codes | **Configuration reference (this page)** |

## Runtime store and locks (`config.*`)

The `config` section is auto-registered by the runtime via `defineConfigStoreSettings` (`bootstrap: true`, always read-only); do not re-declare it in `server/config/index.ts`. It defaults to `database` when `@nocobase/app-plugin-config` is registered and a default DB connection exists, falling back to `none` otherwise.

| Path | Default | Environment variable | Purpose |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | Active store backend: `database`, another registered store name, or `none` (switching preserves old store rows) |
| `config.locked` | `[]` | — | Dotted paths or glob patterns frozen by operators; locked paths are read-only in settings UIs and `store` writes |
| `config.notifier.adapter` | `inProcess` | — | Cross-instance change notifier name (`inProcess` is local only; register a shared adapter for clusters) |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | Fallback revision poll interval in milliseconds (`0` disables polling) |
| `config.node.id` | Generated | `APP_CONFIG_NODE_ID` | Unique instance identifier shown in `configNodes` and `config status` (1–100 chars matching `[\w.:-]`) |

## Built-in server config sections

The default template registers 28 sections in `server/config/index.ts` (29 total including auto-registered `config`):

| Section | Bootstrap | Runtime writable scope | Purpose |
| --- | --- | --- | --- |
| `config` | Yes | None | Runtime store backend, path locks, change notifier, and multi-instance sync |
| `server` | Yes | None | HTTP bind `host` (`127.0.0.1`), `port` (`13000`), and `startLog` (`true`) |
| `database` | Yes | None | `default` (`main`) and `connections.<name>` dialect, credentials, pool, and `schemaManagement` (`managed` / `external`) |
| `secrets` | Yes | None | `keys` (versioned `version:key`, active key first) for AES-256-GCM sealing and derived module keys |
| `snowflake` | Yes | None | 53-bit safe-integer Snowflake `workerId` (`0` to `31`) and `epoch` |
| `app` | No | None | `publicOrigin` (browser-facing origin without mount path), `sampleData`, and `testData` |
| `api` | No | Writable (`restart`) | Global `/api` `bodyLimit`, `timeout`, and `rateLimit` (`max`, `window`), off by default |
| `apiKeys` | No | Writable (`live`) | `allowSameAsMe`, `personalMaxDays`, `personalDefaultDays`, `idleDisableDays` |
| `auth` | No | Partially writable | Auth secret, `emailAndPassword.disableSignUp`, `passwordReset.*`, dynamic `authenticators.*` |
| `authorization` | No | None | Role permission sets (`rootSet`, `defaultSet`) and data-rule plugin options |
| `session` | No | None | Session secret, cookie flags, and session backend (`memory`, `fs`, `redis`, `null`) |
| `users` | No | None | `initialAdmin` (`username`, `email`, `password`), applied only when the user table is empty |
| `client` | No | All writable (`live`) | Browser-injected appearance, settings entry, and layout options (see next section) |
| `i18n` | No | `defaultLocale` (`live`) | Default application locale (`en-US`) and supported locales |
| `spa` | No | None | `viteDevUrl` (Vite dev proxy URL; `false` or `0` serves built assets directly) |
| `logging` | No | `level` (`live`); console & file options (`restart`) | Log level, console formatting, and file rotation (`retentionDays`, `maxFileSizeMB`, `maxTotalSizeMB`) |
| `audit` | No | `retentionDays` (`live`) | Audit transports, redaction, and Enterprise database audit retention days |
| `drive` | No | `default` (`live`); `disks.*` (dynamic, `live`; `local` protected, only `maxFileSizeMb` can change) | File storage disks (`fs`, `s3`, `oss`, and types from plugins) and default disk |
| `caching` | No | None | Cache namespace default provider (in-memory or Enterprise Redis) |
| `concurrency` | No | `default` (`live`) | Concurrency lock backend (local `mutex` or Enterprise Redis) |
| `queue` | No | None | Queue backend (`inMemory` or Enterprise Redis) and channel options |
| `jobs` | No | None | Background job executor backend (`memory` or Enterprise Redis) and worker options |
| `scheduler` | No | Retention (`live`); `jobs` / `autoPrune` (`restart`) | Scheduled run history retention, auto-pruning, and executor toggle |
| `messageBroker` | No | None | Broker backends, logical bindings, Outbox / Inbox polling, and Enterprise RabbitMQ |
| `realtime` | No | None | WebSocket backend, connection limits, heartbeat, and Enterprise Redis fan-out |
| `mailers` | No | Dynamic entries (`live`) | Shared mail delivery (`default` and named mailers used by notifications and password reset) |
| `notification` | No | `channels.*` (dynamic, `live`) | Notification channels (email, SMS, webhooks, WeCom, Feishu/DingTalk, and Pro channels) |
| `push` | No | None | Web Push VAPID keys and subject |
| `agents` | No | Partially writable | In-app Agent run limits, conversation policies, MCP server, and CLI exposure |

> [!NOTE]
> Optional preinstalled plugins (such as `mail` from `@nocobase/app-plugin-mail`) register their built-in `config` declaration automatically when enabled via `pnpm nocobase plugin register`; the host only needs to create `server/config/<name>.ts` when customizing defaults or rules. For multi-connection database details, see [Database connections and dialects](../app/database/connections-and-dialects.md).

## Appearance and navigation (`client.*`)

Defined in `server/config/client.ts`, injected into entry HTML, and fully `live`-writable alongside `i18n.defaultLocale` on **System settings › Appearance** (`/settings/appearance`, `/api/config/appearance`). See [Appearance](../../manual/foundation/appearance.md).

| Key | Allowed values / format | Description |
| --- | --- | --- |
| `client.app.title` | Non-empty string | Application title rendered in browser tabs and chrome |
| `client.app.logo` | Image path / URL or `{ light, dark, mark, markDark }` | Brand logo variants; root-relative (`/assets/...`), HTTP(S) URL, or uploaded assets (`/api/config/appearance/assets/<name>`) |
| `client.app.favicon` | Root-relative path, HTTP(S) URL, or inline image | Browser tab icon |
| `client.app.watermark` | Image path / URL or `''` (off); legacy `true` / `false` accepted | Background watermark; defaults to NocoBase watermark when unset |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | Default color scheme when user preference is unset |
| `client.app.defaultTheme` | Theme preset ID from `client/theme/theme-presets.ts` (e.g., `default`, `compact`) | Default theme preset when user preference is unset |
| `client.systemSettings.entry` | `sidebar` (default), `header`, `none` | Where the System settings entry appears in the shell |
| `client.personalSettings.openMode` | `page` (default), `dialog` | Opens Personal settings as a standalone page or dialog |
| `client.layout.sidebarVariant` | `sidebar` (default), `floating`, `inset` | Sidebar container variant |
| `client.layout.sidebarFooter` | `default`, `compact`, `false`, or `{ title, subtitle?, href? }` | Sidebar footer style; custom text fields are writable in Pro and Enterprise |

Code-level navigation files (`client/config/app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts`, and `systemSettings.enabled` in `client/config/shell.ts`) are not controlled by `config.yml`.

## Environment variables

Run `pnpm nocobase config env` to list every variable recognized by the current application and enabled plugins.

### Mapped section variables

| Variable | Config path |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` (additional connections use `connectionEnvironment()`) |
| `SECRETS_KEYS` | `secrets.keys` (comma-separated `version:key`, active key first) |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / `auth` CLI client list |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` (valid range `0` to `31`) |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### Runtime and build-time variables

These variables are read directly by the runtime or build toolchain rather than a business section's `env` map:

| Variable | Read at | Description |
| --- | --- | --- |
| `APP_BASE_PATH` | Server runtime | Mount base path (e.g., `/main` or `/crm`); one `dist/` build runs under any mount path |
| `APP_CONFIG_FILE` | Server runtime | Override path for `config.yml` relative to the deployment root |
| `NOCOBASE_STRICT_STARTUP` | Server runtime | When `true`, disables dev file watching and exits non-zero immediately on startup failure |
| `APP_STORAGE_DIR` | Standalone runtime | Overrides the default `storage/` directory for standalone data |
| `NOCOBASE_DEV_ISOLATED` | Dev / test runtime | When `true`, skips local `.env` and `.env.local` files and uses only the explicit environment |
| `CDN_BASE_URL` | Build time (`pnpm build`) | Absolute HTTPS asset prefix ending in `/` baked into Vite `base`; changing it requires rebuilding |

## Runtime capability matrix

| Capability | Server (`app.config`) | Client (`app.config` / `app.config.public`) | CLI (`pnpm nocobase config`) |
| --- | --- | --- | --- |
| Read values | `app.config.get(path)` (unredacted credentials available) | `app.config.get()` (plugin and host client `config` plus shell `client.*`, typed via `ClientAppConfig`) and `app.config.public.get()` (server `public` allowlist) | `config get <path> [--explain]`, `config list` (redacted) |
| Inspect layers and metadata | `items()`, `layers()`, `provenance()`, `revisions()`, `status()`, `manifest()` | No access to server layers or rules | `config manifest`, `config env`, `config variables`, `config status` |
| Edit deployment file (`config.yml`) | Does not write files | Not writable | `config init`, `config set --target file`, `config unset --target file` |
| Edit runtime store (`store`) | Module routes call `sectionSettings()`, `namedEntryConfig()`, or low-level `update()` / `planLeafPatch()` | Indirectly via module-owned protected routes (e.g., `/api/config/appearance`) | `config set --target store`, `config unset --target store`, `config store export/import/clear` |
| React to live updates | `subscribe(namespace, listener)` or `read-on-use` | Reload page HTML injection or module API refresh | Per-command execution (via `AppCommand.withApp()`) |
| Trigger restart orchestration | `app.config.requestRestart()` (needs `restartOrchestratorToken`) | Via module settings endpoint | Manual or external process manager |

## Error and warning codes

### Write, validation, and API error codes

Mapped by `app.config.toApiError()` to standard `ApiError` responses or thrown via `ConfigStoreError`, `AppConfigInvalidError`, and `ConfigRestartError`:

| Code | HTTP status | Cause and remediation |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | Value failed field rules, transition double-check, or `validate()`; fix paths listed in `metadata.paths` |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | Path fails `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u`, exceeds `300` chars, or uses invalid entry name |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | Path is not `writable`, belongs to a `bootstrap` section, is frozen in `config.locked`, or is a protected discriminator |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | Value type does not match target path or field schema |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | Object mapping written to a path outside `dynamicEntries` |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | Serialized JSON value exceeds `64 KiB` (65,536 bytes) |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | Store reached the `2000` entry limit (`maxConfigStoreEntries`) |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | Sealing required without ready `secrets.keys`, or store declares `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` is `none` or no store plugin is registered; edit `config.yml` or enable a store |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | `expectedRevision` is stale after a concurrent write or migration; re-read and retry |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | Underlying database or external config center is unreachable |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | No `restartOrchestratorToken` registered; restart instances via process manager |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | No pending restart changes and `force: true` was not set |

### Startup, reconciliation, and operator warning codes

Reported by `app.config.status().warnings`, `pnpm nocobase config check`, or `pnpm nocobase config status`:

| Warning code | Meaning and action |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | A `ServiceProvider.register()` read a section with `writable` rules before store attach; move read to `boot()` or runtime |
| `CONFIG_STORE_ORPHAN` | Stored entry has no eligible writable declaration, targets a bootstrap section, or hits a non-leaf; skipped automatically—clean with `config unset --target store` |
| `CONFIG_STORE_UNSEALABLE` | Sealed row failed decryption (`keyMismatch`, `corrupted`, or unexpected `plaintext`); fell back to lower layer—restore matching `secrets.keys` or overwrite |
| `CONFIG_NOTIFIER_LOCAL` | Multiple online nodes detected while using local `inProcess` notifier; configure a shared notifier for instant sync |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` found the runtime store disabled or unreachable |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | CLI `config set` detected a higher-precedence env override or mixed `file` and `store` paths in one command |

## Related documentation

- Day-to-day `config.yml` setup and key rotation: [Manual › Configuration](../../manual/operations/configuration.md)
- Custom app config and protected settings routes: [Server › Configuration](../app/server/configuration.md), [Client › Configuration](../app/client/configuration.md)
- Dual-side zero-template plugin config, dynamic variants, and upgrade migrations: [Developing plugins › Configuration extensions](../plugins/extensions/configuration.md)
- Five-layer model, reconciliation engine, and extension tokens: [Configuration loading](../framework/configuration-loading.md)
- Full CLI options: [CLI reference](cli.md)
