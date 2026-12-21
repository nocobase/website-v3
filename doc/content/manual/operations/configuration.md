---
title: Application configuration
metaDescription: Start from the config.yml generated on installation, understand the runtime configuration store (config.store.type=database), see which settings can be edited online, and learn the four-layer precedence model, operational locks, CLI commands, and secrets.keys rotation.
---

Application configuration controls how NocoBase 3 runs—database connections, master encryption keys, file storage, appearance, sign-in methods, and notification channels. This guide walks through it in the order you encounter it after installing an application.

## Installation and config.yml

When you create and initialize an application, NocoBase generates a `config.yml` file in the project root (alongside the commented reference template `config.example.yml`). If it is missing, run `pnpm nocobase config init` to generate one.

The sections you touch most often in `config.yml` are:

| Section | Purpose |
| --- | --- |
| `app.publicOrigin` | Public scheme, host, and port browsers use (without mount paths such as `/main`), used for callbacks and links |
| `database` | Default database dialect and connection (SQLite, PostgreSQL, MySQL, etc.); required before first start |
| `secrets.keys` | Master keys used to derive session secrets and encrypt sensitive stored settings |
| `users.initialAdmin` | Initial administrator account created only when seeding an empty user table (editing later does not reset existing users) |
| `drive` | File storage disks—local `storage/` by default, or S3 / Alibaba Cloud OSS in production (see [File storage](../foundation/file-storage.md)) |
| `logging` / `api` | Log levels and rotation, request body limits, timeouts, and rate limits |
| `config` | Runtime configuration store, `config.locked` read-only locks, and multi-instance sync settings |

Keep three rules in mind when editing `config.yml`:

- **Never commit it to Git**: `config.yml` usually holds database passwords and master keys; keep it only in the target environment.
- **YAML does not expand `${VAR}`**: Writing `${DB_PASSWORD}` in `config.yml` stores literal text. To inject values from the environment, set the declared environment variable directly (run `pnpm nocobase config env` to list supported names).
- **Validate before restarting**: Startup-level changes require a restart; run `pnpm nocobase config check` first to verify syntax, rules, and database connectivity.

## Enabling the runtime configuration store

With `config.yml` alone, changing the app title, sign-in options, or email channels requires editing files on the server and restarting. To let administrators **edit settings online**—persisting across restarts and syncing across instances—NocoBase uses a runtime configuration store.

Official templates register `@nocobase/app-plugin-config` with a default database connection, so **`database` is enabled by default**. In custom setups or when configuring explicitly, set it in `config.yml`:

```yaml
config:
  store:
    type: database # Enabled by default; set to none to disable online editing
```

You can also toggle it via `APP_CONFIG_STORE=database` or `APP_CONFIG_STORE=none`. Key points:

- **Secrets are encrypted automatically**: Sensitive values saved online (SMTP passwords, OAuth secrets, web-push private keys) are sealed with `secrets.keys` before writing to the database and masked in UI and CLI output, so keep `secrets.keys` configured and backed up.
- **Multi-instance sync**: After one instance saves a change, other instances pick up the new revision via polling every 30 seconds by default (`config.sync.pollIntervalMs`), or immediately when a shared notifier adapter (`config.notifier.adapter`) is configured.
- **External config centers**: Beyond the built-in `database` store, plugins can register external backends such as Nacos or Consul.
- **Disabling keeps stored rows**: Switching `config.store.type` to `none` pauses online overrides and falls back to `config.yml`, without deleting saved rows in the database—re-enabling reactivates them. Run `pnpm nocobase config store clear` to remove them permanently.

## Settings editable online

With the store enabled, each feature manages its own writable settings inside its dedicated System settings page under its own access permissions:

| System settings page | Editable online | How changes apply |
| --- | --- | --- |
| [Appearance](../foundation/appearance.md) (`/settings/appearance`) | App title, default language, logos / favicon / watermark, default color scheme & theme, sidebar layout & footer | Live |
| [Authentication](../foundation/authentication.md) (`/settings/authentication`) | Email/password sign-up and sign-in toggles, password reset, OAuth / SSO / LDAP authenticators | Common options live; lower-level options on restart |
| [API keys](../foundation/api-keys.md) (`/settings/api-keys`) | Personal key max/default expiry, "same permissions as me" toggle, idle auto-disable days | Live |
| [Notifications](../foundation/notifications.md) (`/settings/notifications`) | In-app inbox, email channels & mailers, webhooks, SMS, and web-push channels | Live |
| [Mailboxes](../foundation/mail/overview.md) (`/settings/mail`) | Mail providers (OAuth / IMAP / SMTP), sync interval, and batch settings | Live |
| [Schedules](../foundation/schedules.md) (`/settings/schedules`) | Run history retention days and max occurrences per schedule | Live (backend change requires restart) |
| [AI › MCP](../foundation/agents/cli-and-mcp.md) (`/settings/mcp`) | Exposing the app as an MCP server, request limits, and allowed tools | Live |
| [Audit logs](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Audit log retention days | Live |

A few writable settings without a dedicated page (such as `logging.level` or `concurrency.default`) can also be updated online with `pnpm nocobase config set`. Any online override can be reverted at any time via **Reset to default** in the UI or `pnpm nocobase config unset <path>`—**do not try to clear an override by saving an empty string**.

## Configuration layers and override order

When code defaults, `config.yml`, the runtime Store, and environment variables coexist, the diagram below shows how they layer and which one wins:

::figure config-layers | NocoBase 3 configuration layers and ownership

### Four layers and three permission tiers

Layers merge from **left to right (lowest to highest priority)**, with later layers overriding earlier ones:

1. **Code defaults (`server/config/*.ts`)**: Defines built-in defaults and classifies every setting into one of three tiers (operators can tighten permissions, never loosen them):
   - **Bootstrap**: Required before connecting to the database (`database`, `secrets`, `server`, `config`, `snowflake`)—**never editable online**;
   - **Read-only (default)**: Static deployment settings (`app.publicOrigin`, `drive`, `api`)—configured only in `config.yml` or environment variables;
   - **Writable**: Explicitly allowed to change at runtime through the UI or CLI when a Store is enabled.
2. **`config.yml`**: The deployment baseline managed by operators. Holds bootstrap and read-only keys, and optionally baseline values for writable keys.
3. **Store (`database` by default, or an external plugin backend)**: The runtime overlay storing **only writable keys that were actually changed online**. Resetting or unsetting falls back to `config.yml` or code defaults.
4. **Environment variables (`ENV`)**: Highest priority—overrides both `config.yml` and the Store (ideal for injecting container secrets or emergency overrides). Only explicitly declared variable names are read, and overridden fields appear read-only in the UI.

*(Note: offline CLI invocations can also apply a transient, single-process `runtime` override that is never saved to disk.)*

### Two deployment modes: split vs. static

- **Split mode (default, recommended)**: Keep `config.store.type: database`. Operations manages databases, master keys, storage, and startup settings in `config.yml` (or container env vars), while admins adjust appearance, sign-in, notifications, and mail online with automatic encryption and multi-instance sync.
- **Static-only mode (optional)**: Set `config.store.type: none` (or `APP_CONFIG_STORE=none`). Ideal for strict GitOps workflows where runtime changes are disallowed—every custom setting lives in `config.yml` and environment variables, taking effect on restart with zero drift.

In minimal container or PaaS environments, you can also omit `config.yml` altogether and bootstrap purely through environment variables alongside the Store.

### Operational locks, env overrides, and troubleshooting

- **Locking writable keys (`config.locked`)**: To prevent admins from changing specific writable settings online, list their paths in `config.yml`:

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

Locked fields become read-only in both the UI and Store writes.

- **Why didn't my `config.yml` change take effect?** Most often, either the database Store holds an online override or an environment variable overrides it. Run a single explain check to see every layer's value and which layer won:

```bash
pnpm nocobase config get logging.level --explain
```

If the Store is overriding your baseline, run `pnpm nocobase config unset logging.level --target store` to fall back to `config.yml`.

- **Multi-instance tip**: Do not maintain separate `config.yml` files per server—share one identical `config.yml` (or shared env set) across the cluster, inject only per-instance variables (`APP_CONFIG_NODE_ID`, `SNOWFLAKE_WORKER_ID`), and let the shared Store sync runtime changes.

## Common CLI commands and key rotation

Run `pnpm nocobase ...` in a source project (or `node dist/cli/index.js ...` in a built production bundle):

```bash
# 1. Pre-start validation (config rules, required fields, and DB connectivity)
pnpm nocobase config check

# 2. Inspect effective values/sources and check required environment variables
pnpm nocobase config get <path> --explain
pnpm nocobase config env --missing-required

# 3. Safely edit or reset (--target auto routes writable keys to Store, others to config.yml)
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. Inspect multi-instance sync, pending restarts, and config drift
pnpm nocobase config status

# 5. Export, import, or clear the runtime Store (clear after cloning a DB to another env)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **Rotating `secrets.keys`**: Place the new higher-version key (generated with `openssl rand -hex 32`) first in `secrets.keys` while **keeping the old key** (env form: `SECRETS_KEYS=2:<new>,1:<old>`). Run `pnpm nocobase secrets rotate --dry-run`, then `pnpm nocobase secrets rotate` to re-encrypt stored secrets, and verify with `pnpm nocobase secrets status` before removing the old key. Changing the current key invalidates active sessions, so users will need to sign in again.

If restoring a database into another environment logs `CONFIG_STORE_UNSEALABLE`, the target environment's `secrets.keys` cannot decrypt values sealed elsewhere—restore the original key and rotate, or replace/clear them with `config set --target store --from-env` or `config store clear`.

## Related documentation

- Edit branding and default language online: [Appearance](../foundation/appearance.md)
- Configure local disks and object storage: [File storage](../foundation/file-storage.md)
- Production rollout and multi-instance setup: [Production deployment](deployment/overview.md) and [Cluster deployment](cluster/overview.md)
- Complete configuration fields, environment variables, and CLI reference: [Configuration reference](../../core/reference/configuration.md) and [CLI reference](../../core/reference/cli.md)
- Define custom config sections or external Store backends in code: [Application configuration development](../../core/developing-apps/configuration-and-settings.md)
