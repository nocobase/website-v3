---
title: Configuration
metaDescription: "Learn which NocoBase 3 deployment parameters must be set in config.yml or environment variables, which daily settings can be edited directly in System settings, and how to use operator locks, common CLI commands, and secrets.keys master key rotation."
---

NocoBase 3 enables the database configuration store by default (`config.store.type: database`). When deploying or adjusting underlying infrastructure, you only need to set essential startup and infrastructure parameters in `config.yml` (or environment variables) in the deployment directory. Day-to-day operational settings (appearance, sign-in methods, notifications, mail, and more) can be **edited directly in System settings in the UI** without touching configuration files.

## What must be configured in `config.yml` (or environment variables)

The settings below must be ready before startup or belong to underlying infrastructure. They cannot be changed from the admin UI; write them into `config.yml` (or inject them via environment variables) and **restart the application** for changes to take effect.

### 1. Required for first production launch

| Setting | Purpose | Environment variable |
| --- | --- | --- |
| `server` | HTTP bind address (`host`, default `127.0.0.1`) and port (`port`, default `13000`) | `APP_SERVER_HOST`, `APP_SERVER_PORT` |
| `app.publicOrigin` | Browser-facing scheme, host, and port (**without mount paths such as `/main`**), used for auth callbacks and origin checks; mismatches return `403 INVALID_ORIGIN` on sign-in | `APP_PUBLIC_ORIGIN` (use `APP_BASE_PATH` for the mount path) |
| `database` | Default database connection and dialect (SQLite, PostgreSQL, MySQL, SQL Server, Oracle) | `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` |
| `secrets.keys` | Versioned master encryption key list (active key first), used to derive login session keys and seal stored credentials | `SECRETS_KEYS` |
| `users.initialAdmin` | Initial administrator account created on first startup when the user table is empty (editing it later does not reset existing accounts) | `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` |

A typical minimal production `config.yml` core snippet looks like this (inject passwords via environment variables instead of storing them in plaintext):

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # Inject the password via the DB_PASSWORD environment variable

secrets:
  keys:
    - version: 1
      key: "<64-character hex key generated with openssl rand -hex 32>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # Inject the initial password via the INITIAL_ADMIN_PASSWORD environment variable
```

> [!CAUTION] Distinguish `secrets.keys` syntax between YAML and environment variables
> In `config.yml`, `secrets.keys` must be written as an array of objects (`- version` / `key`) as shown above, not as `version:key` strings. Only the `SECRETS_KEYS` environment variable uses comma-separated `version:key` pairs (for example `SECRETS_KEYS=2:<new-key>,1:<old-key>`).

### 2. Optional infrastructure configuration

Single-node deployments work out of the box with defaults. Add the sections below in `config.yml` as needed for production:

| Section | When to configure | Notes |
| --- | --- | --- |
| `drive` | Storing attachments on S3 or Alibaba Cloud OSS | Uses the local `storage/` disk by default; the [File storage](../foundation/file-storage.md) admin page provides read-only inspection and connectivity testing, while disk definitions are edited in `config.yml` |
| `logging` | Adjusting log file retention days, max file size, or console formatting | `logging.level` can be changed live via CLI; file rotation and output formats require editing `config.yml` and restarting |
| `api` | Enforcing global request body limits, timeouts, or API rate limits | Controls `bodyLimit`, `timeout`, and `rateLimit` (env vars `API_BODY_LIMIT`, `API_TIMEOUT`) |
| `audit.transports` | Enabling audit event collection | Disabled by default; configure local `.jsonl` files (`driver: file`) or the Enterprise database audit store (`driver: database`, see [Audit logs](../foundation/audit-logs.md)) |
| **Shared cluster backends** | Running multi-instance high-availability deployments | Includes per-node `snowflake.workerId` assignment plus Enterprise shared Redis / RabbitMQ backends (`caching`, `concurrency`, `jobs`, `queue`, `realtime`, `messageBroker`); see [Cluster deployment](cluster/overview.md) |

## Initialize and edit `config.yml`

Creating and initializing an application generates `config.yml` alongside the commented reference template `config.example.yml` in the root directory. If a deployment directory does not have a config file yet, run the initialization wizard:

```bash
# Interactively pick a database dialect, test connectivity, and generate the first secrets.keys master key
pnpm nocobase config init

# Non-interactive environments (containers or scripts): specify the dialect directly
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

Keep four rules in mind when maintaining configuration files:

- **Never commit `config.yml` or `.env` to Git**: they typically contain database passwords and master keys. Keep them only in each environment's deployment directory and commit only `config.example.yml`.
- **YAML does not expand `${VAR}`**: writing `${DB_PASSWORD}` in `config.yml` is read as a literal string (`config check` emits a warning). To inject values from the environment, put them in `.env` / `.env.local` in the deployment directory or pass process environment variables directly (loaded in order `.env < .env.local < process environment`; `.env` supports `$VAR` / `${VAR}` expansion).
- **Custom file paths are supported**: set `APP_CONFIG_FILE` to load a config file from another path (relative paths resolve against the deployment root). When unset, NocoBase probes `config.yml`, `config.yaml`, `config.toml`, and `config.json` in order. In minimal container or PaaS setups, you can omit `config.yml` entirely and configure everything through environment variables.
- **File changes require a restart**: restart the application after editing `config.yml`, `.env`, or environment variables.

## Settings you can edit directly in the UI (without touching `config.yml`)

Once the application is running, day-to-day settings for the modules below are saved to the database configuration store by default. Administrators can edit them directly under **System settings**. Credentials are encrypted automatically, individual fields support **Reset to default**, and changes sync automatically across multi-instance clusters (polling every 30 seconds by default, with no per-server file edits):

| System settings page | Online-editable settings | How changes apply |
| --- | --- | --- |
| [Appearance](../foundation/appearance.md) (`/settings/appearance`) | App title, default language, logo / favicon / watermark, default color scheme and theme, sidebar variant and footer | Live |
| [Authentication](../foundation/authentication.md) (`/settings/authentication`) | Self-registration, password policy and email reset, session policy, OAuth / SSO / LDAP sign-in methods | Common options apply live; low-level options require restart |
| [API keys](../foundation/api-keys.md) (`/settings/api-keys`) | Personal key max and default lifetime, allow "Same as my permissions", idle auto-disable days | Live |
| [Notifications](../foundation/notifications.md) (`/settings/notifications`) | In-app notifications, email channels and shared mailers, webhooks, SMS, web push channels | Live |
| [Mail](../foundation/mail.md) (`/settings/mail`) | Gmail / Microsoft 365 / IMAP / SMTP providers, sync policies, and account settings | Live |
| [Scheduled jobs](../foundation/schedules.md) (`/settings/automation/schedules`) | Run history retention days, max retained runs per job, and related policies | Live (switching scheduler backend requires restart) |
| [CLI and MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Global MCP Server toggle, global read-only mode, and exposed module scope | Live |
| [Audit logs](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Database audit log retention days | Live |

## Advanced controls, common commands, and master key protection

### Precedence and operator locks

When the same setting is defined in multiple places, precedence always runs from lowest to highest:

```text
Code defaults  <  config.yml  <  Online admin edits (database)  <  Environment variables
```

Remember three rules for daily operations:

- **Environment variables lock UI controls**: when a container or `.env` injects a declared environment variable, it overrides both `config.yml` and online edits, and the corresponding input in System settings automatically becomes read-only.
- **Lock specific items or disable all UI edits**: add paths to `config.locked` in `config.yml` to prevent administrators from editing compliance baselines in the UI. For strict GitOps deployments that disallow all online edits, set `config.store.type` to `none` (or `APP_CONFIG_STORE=none`):

```yaml
config:
  store:
    type: database # Set to none to disable all online UI edits (keeps existing store rows)
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(Disabling `store` does not delete saved overrides in the database; switching back to `database` reactivates them. To erase them completely, run `pnpm nocobase config store clear`.)*

- **Keep static files consistent across instances**: all nodes in a cluster should share the same `config.yml` (or static environment variables) and the exact same `secrets.keys`, injecting only `APP_CONFIG_NODE_ID` (and `SNOWFLAKE_WORKER_ID` in manual mode) per node.

### Common operational commands

Run `pnpm nocobase ...` in a source directory; in a production build directory (`dist/`), replace the prefix with `node dist/cli/index.js ...`.

```bash
# 1. Pre-restart health check (validates syntax, required keys, secrets, and non-SQLite DB connectivity)
pnpm nocobase config check
pnpm nocobase config check --connect      # Also verify SQLite connectivity
pnpm nocobase config check --no-connect   # Offline static check without DB connection
pnpm nocobase config check --strict       # Exit non-zero if any warnings exist

# 2. Troubleshoot "config.yml edit did not take effect" and verify env vars
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # List all items modified online
pnpm nocobase config env --missing-required       # Check for missing required env vars

# 3. Safely set values or clear an online override back to the config.yml baseline
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. Multi-instance config sync and drift inspection
pnpm nocobase config status

# 5. Export, import, or clear the database config store (clear recommended after cloning a DB to another env)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### Protect and rotate `secrets.keys`

> [!IMPORTANT] Always preserve existing master keys during upgrades and migrations
> When upgrading versions or migrating servers, always keep your existing `secrets.keys` and never overwrite them with `config init --force`. Follow these four steps strictly when rotating master keys:
>
> 1. Generate a new 32-byte hex key (`openssl rand -hex 32`), place it **first** in `secrets.keys` with a higher version number, and **keep the old key after it**;
> 2. Run `pnpm nocobase secrets rotate --dry-run` to preview entries that need re-encryption;
> 3. Run `pnpm nocobase secrets rotate` to re-encrypt stored secrets under the new key (safe to run while the app is live; resumable if interrupted);
> 4. Run `pnpm nocobase secrets status` to verify no entries still use the old key, then remove the old key.
>
> Changing the active master key invalidates existing login sessions, so users will need to sign in again.

If restoring a database backup into a new environment logs `CONFIG_STORE_UNSEALABLE` at startup, the new environment's `secrets.keys` cannot decrypt sealed online settings from the original environment:

- **To keep the original encrypted settings**: append the original environment's old key to `secrets.keys` and rotate using the four steps above;
- **To discard the original online overrides**: run `pnpm nocobase config store clear` to remove old overrides, or re-save the affected settings in System settings.

## Use a Coding Agent for config checks and changes

Inside your app source or deployment directory, you can ask a local Coding Agent to perform read-only audits or draft configuration changes (always inject passwords and secrets via environment variables; never paste them into prompts):

```prompt
Please run a read-only check of the current app configuration: run config check, config list --status customized, and config env --missing-required, and summarize any warnings, missing variables, or pending restart items without modifying config.yml or the database.
```

```prompt
I want to switch the production database to PostgreSQL and lock audit.retentionDays and apiKeys.personalMaxDays against online UI edits. Give me the minimal config.yml diff and verification steps, injecting the password via environment variables instead of writing plaintext passwords to any file.
```

## Related documentation

- Manage branding, appearance, and default language in the UI: [Appearance](../foundation/appearance.md)
- Configure object storage and run UI connectivity checks: [File storage](../foundation/file-storage.md)
- Production rollout and shared cluster backends: [Production deployment overview](deployment/overview.md), [Cluster deployment overview](cluster/overview.md)
- Full 29 built-in sections, environment variables, and error code dictionary: [Develop › Configuration reference](../../develop/reference/configuration.md), [CLI reference](../../develop/reference/cli.md)
- Deep dive into the 5-layer loading model and custom configuration development: [Develop › Configuration loading](../../develop/framework/configuration-loading.md), [Configuration](../../develop/app/server/configuration.md)
