---
title: Configuration
metaDescription: Learn how to initialize and edit config.yml in NocoBase 3, configure common deployment sections, combine environment overrides and runtime store locks, run config check, and safeguard or rotate secrets.keys.
---

Deployment settings for a NocoBase 3 application live in `config.yml` at the application root. This page covers initializing and editing `config.yml`, combining environment overrides with runtime store locks, validating changes before restarting, and protecting master keys.

## Initialize config.yml

When an application is created and initialized, a `config.yml` file is generated alongside the commented template `config.example.yml`. If a deployment directory does not have `config.yml` yet, generate one from the template:

```bash
pnpm nocobase config init
```

You can also prefill a database dialect and fresh keys directly (for example `pnpm nocobase config init --dialect sqlite` or `--dialect postgres`).

Keep three rules in mind when editing `config.yml`:

- **Never commit `config.yml` to Git**: it typically holds database passwords and master encryption keys; keep it local to each deployment environment and commit only `config.example.yml`.
- **YAML does not expand `${VAR}`**: writing `${DB_PASSWORD}` in `config.yml` is read as a literal string. To inject values from the environment, set the mapped environment variable directly.
- **Alternative file path**: set `APP_CONFIG_FILE` to load a different file (relative paths resolve against the deployment root). When unset, NocoBase probes `config.yml`, `config.yaml`, `config.toml`, and `config.json` in order.

## Common sections

Most deployments only need to adjust these top-level sections:

| Section | Purpose |
| --- | --- |
| `server` | Bind address (`host`, default `127.0.0.1`) and port (`port`, default `13000`) |
| `app.publicOrigin` | Browser-facing scheme, host, and port (without mount path such as `/main`) used for callbacks and origin checks; mismatches return `403 INVALID_ORIGIN` on sign-in |
| `database` | Default database connection and dialect (SQLite, PostgreSQL, MySQL, etc.), required before first start |
| `secrets.keys` | Versioned master keys (`version:key`, active key first) used to derive session secrets and seal stored credentials |
| `users.initialAdmin` | Initial administrator account created when the user table is empty on first boot (changing it later never resets existing users) |
| `drive` | Storage disks, defaulting to local `storage/`, or S3 / Alibaba Cloud OSS in production (see [File storage](../foundation/file-storage.md)) |
| `logging` / `api` | Log level and rotation, global API body limits, request timeouts, and rate limiting |
| `config` | Runtime store toggle (`config.store.type`), operator path locks (`config.locked`), and multi-instance sync settings |

## Environment overrides and runtime store toggle

Configuration merges from lowest to highest precedence: `code defaults` < `config.yml` < `runtime store (online settings)` < `environment variables`. In day-to-day operations, remember three rules:

- **Environment variables override `config.yml` and online settings**: container or CI variables declared by the app (such as `DB_PASSWORD`, `SECRETS_KEYS`, and `APP_PUBLIC_ORIGIN`) always take precedence. Run `pnpm nocobase config env` to list every recognized variable.
- **Runtime store toggle and locks**: official templates enable the database store (`config.store.type: database`) by default so administrators can edit writable settings (appearance, authentication, notifications, API keys, etc.) in each module's settings page with cross-instance sync. For pure static GitOps deployments, set `config.store.type: none` (or `APP_CONFIG_STORE=none`). To freeze only specific writable paths, add them to `config.locked`:

```yaml
config:
  store:
    type: database # Set to none to disable online edits
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

- **Keep static files identical across cluster nodes**: share the same `config.yml` (or static env set) across all instances and inject only per-node identifiers (`APP_CONFIG_NODE_ID` and `SNOWFLAKE_WORKER_ID`) individually.

## Validate config and protect master keys

Restart the application after editing `config.yml` (in a built `dist/` package, replace `pnpm nocobase` with `node dist/cli/index.js`). Run these commands before restarting or when troubleshooting why a change did not take effect:

```bash
# 1. Validate syntax, required keys, secrets, and database connectivity
pnpm nocobase config check

# 2. Trace every layer and effective source for a path (when a config.yml edit appears ignored)
pnpm nocobase config get logging.level --explain

# 3. Check for missing required environment variables
pnpm nocobase config env --missing-required
```

> [!IMPORTANT]
> **Back up and rotate `secrets.keys` safely**: always preserve existing master keys across upgrades and migrations—never re-run `config init` over them. To rotate, prepend a newly generated key with a higher version (e.g., `openssl rand -hex 32`) while **keeping the old key** (`SECRETS_KEYS=2:<new-key>,1:<old-key>`), run `pnpm nocobase secrets rotate --dry-run` followed by `pnpm nocobase secrets rotate`, and confirm with `pnpm nocobase secrets status` before removing the old key. Rotating master keys invalidates active login sessions.

If restoring a database into another environment logs `CONFIG_STORE_UNSEALABLE`, the target `secrets.keys` cannot decrypt sealed store rows—restore the original key and rotate as above, or re-save the affected settings in their settings pages.

## Related documentation

- Online appearance and default locale settings: [Appearance](../foundation/appearance.md)
- Local disks and object storage: [File storage](../foundation/file-storage.md)
- Production and multi-instance rollout: [Production deployment](deployment/overview.md), [Cluster deployment](cluster/overview.md)
- Full section dictionary, environment variables, and error codes: [Configuration reference](../../develop/reference/configuration.md), [CLI reference](../../develop/reference/cli.md)
- Five-layer engine architecture and custom app configuration: [Configuration loading](../../develop/framework/configuration-loading.md), [Custom configuration](../../develop/app/configuration.md)
