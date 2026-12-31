---
title: Deploy with PM2 (app-installer)
metaDescription: Build a NocoBase 3 deployment archive and install it on a Linux server with @nocobase/app-installer for PM2 process management, startup persistence, safe upgrades, and rollbacks.
---

With PM2 deployment, `@nocobase/app-installer` unpacks your deployment archive into a dedicated directory, initializes configuration and migrations, manages atomic release switches, backups, and rollbacks, and runs the app under PM2. Source code stays on your build machine while configuration and data live outside individual release directories.

## Before you start

> [!WARNING]
> Direct server IP and HTTP examples below are for trusted internal verification only. Configure a domain, HTTPS, and reverse proxy per [Configure reverse proxy and HTTPS](reverse-proxy.md) before opening public access.

- **Build machine**: Node.js 24+, pnpm 11, with tests passing (see [Create and start an app](../../start/create-and-start.md) if starting fresh).
- **Target server**: Linux (or macOS; use WSL on Windows), Node.js 24+, and globally installed PM2 4.3+ (`npm install -g pm2`; do not use `npx pm2`, because `pm2 startup` needs a persistent global binary).

Examples below use **Linux x64/glibc, single-instance SQLite**, SSH target `deploy@server`, install directory `/srv/nocobase/my-app`, PM2 name `nocobase-my-app`, port `13000`, and base path `/main`. Install non-SQLite database drivers (such as `pnpm add @nocobase/db-postgres`) before building the archive.

> **Installing published npm apps (`--app`)**: In addition to local `--archive` tarballs, `app-installer` can install and upgrade an application published to a public or private npm registry directly on the server via `npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com` (requires pnpm 11+ and build memory/disk on the server).

## Deploy with an Agent

Give your local Coding Agent SSH access under the service account and provide secrets outside prompts.

### First deployment

```prompt
Build, package, and upload the current application from this machine, then run @nocobase/app-installer on the server for a first-time PM2 installation.

Server: <SSH user and host>
Install directory: <absolute path on server, e.g. /srv/nocobase/my-app>
Access URL: <full URL including base path, e.g. https://apps.example.com/main/>
Database: New SQLite database without importing development or sample data

Set the initial admin password securely and keep configuration and data separate from release directories.
After installation, verify sign-in, a core business read/write, and a PM2 restart to confirm persistence; report the URL, status output, and whether boot startup is configured.
```

### Deploying a new release

```prompt
Build, package, and upload a new release of the current project, then run @nocobase/app-installer upgrade on the existing server.

Server: <SSH user and host>
Existing install directory: <absolute path on server>
Allowed downtime: <maintenance window>

Preserve the existing URL, config.yml, secrets.keys, database, and uploaded files—do not re-initialize.
Preview the upgrade plan and backup scope first, then apply the upgrade and verify existing data, permissions, and new features. If it fails, report the rollback state and data impact.
```

## Manual initial installation

Use two terminals: your **build machine** handles packaging and upload, while the **server terminal** (always under the same service account) runs all `@nocobase/app-installer` and `pm2` commands.

### Build the archive and prepare the server

Build for the server's architecture and Node major version on your **build machine**:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

This creates `storage/exports/dist.tar.gz` containing compiled code, production dependencies, and config templates (no dev database, keys, or uploads)—the server does not need `pnpm install`. Use `linux-arm64` for ARM64 servers or the matching musl target for Alpine.

Upload the archive:

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

On the **server**, verify Node and PM2 and create a fresh empty target directory:

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### Run app-installer and configure the access address

In the same **server** terminal, export the initial admin password, run `install`, and clear the variable immediately (replace `YOUR_SERVER_IP`):

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(To install a specific version, append it to `@nocobase/app-installer`, as in `@nocobase/app-installer@<version>`. Always pass secrets with `--set-from-env`, never inline in `--set`.)*

- **External databases (e.g., PostgreSQL)**: Change `--dialect` to `postgres` and pass `--set database.connections.main.host=...`, `--set database.connections.main.username=...`, and `--set-from-env database.connections.main.password=...`.
- **Behind a local HTTPS reverse proxy**: Pass `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` and follow [Configure reverse proxy and HTTPS](reverse-proxy.md).

### Check status, enable boot startup, and verify persistence

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Confirm `result.health.ok` is `true`, `result.process.status` is `online`, and `result.pending` is `null`. Then configure boot startup (run the system command printed by `pm2 startup`, followed by `pm2 save`):

```bash
pm2 startup
pm2 save
```

The installation keeps configuration and data cleanly outside `releases/`:

```text
/srv/nocobase/my-app/
├── installer.json    # Install metadata and source info
├── app.env           # Port, public origin, and base path
├── config.yml        # Application config and secrets.keys
├── storage/          # SQLite database and uploaded files
├── logs/             # Process logs
├── backups/          # Automatic pre-upgrade backups
├── current -> releases/<release>/app
└── releases/
```

Sign in via browser, create a record and upload a file, run `pm2 restart nocobase-my-app`, and sign in again to verify persistence.

## Manual release update

### Build, upload, and preview the upgrade plan

Rebuild and upload from the **build machine** (copy away the old `storage/exports/dist.tar.gz` first if you want to archive it):

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

On the **server**, check status and preview the upgrade without the trailing `--yes` (do not repeat first-install flags like `--origin`, `--port`, or `--set`):

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

When updates are needed, the preview returns `CONFIRMATION_REQUIRED` detailing downtime, backup scope, and pending migrations while the current version keeps serving.

### Confirm backup scope and run the upgrade

- **Backed up automatically**: Configured SQLite database files, `config.yml`, and `app.env` are backed up after stopping the app.
- **Back up separately**: Uploaded files (`storage/`), external databases (PostgreSQL / MySQL), and object storage must be backed up beforehand; pass `--backup-done` after completing an external database backup.
- **Migration checksum changes**: If the preview returns `CHECKSUM_REPAIR_REQUIRED`, review the release notes before passing the plan's `--repair-checksums <token>`—a plain `--yes` will not bypass it.

Once verified, run the upgrade with the trailing `--yes` (`npx --yes` only confirms fetching the CLI; the trailing `--yes` confirms applying the upgrade):

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

Re-run `status` and verify existing data, permissions, and new features in the browser. The installer keeps the latest 3 releases by default (adjustable with `--keep`).

### Failed upgrades and rollback

If an upgrade fails, run `status` first and never re-initialize: exit code `3` means the installer automatically rolled back to the previous release; exit code `4` means rollback also failed and the app is stopped—follow `error.suggestions` in the JSON output.

To roll back manually to the previous release, preview first and then confirm:

```bash
# 1. Inspect rollback plan and data impact
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. Execute rollback after confirming
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> Rolling back a release that applied migrations restores the pre-upgrade SQLite backup, discarding writes made after the backup. External databases and uploaded files require their own recovery steps. Use `--no-restore` only when certain the older code works with the current database schema.

## Daily management and troubleshooting

Run under the same service account on the **server**:

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

To change the port, base path, or `APP_PUBLIC_ORIGIN`, edit `app.env` in the install directory (never edit files inside `releases/` or overwrite the `current` symlink manually), restart PM2, and update your reverse proxy.

| Symptom | Next step |
| --- | --- |
| `PORT_IN_USE` | Pick a free port and update `--origin` and proxy config |
| `DRIVER_MISSING` | Add the required database driver to production `dependencies` and rebuild the archive |
| `START_FAILED` | Check the log path returned in JSON or `logs/` under the install directory |
| `status` is healthy, but browser cannot load | Check host binding, firewall, DNS, reverse proxy, and mount path (such as `/main/`) |

## Related documentation

- Deployment overview and comparison: [Production deployment](overview.md)
- Domain, HTTPS, and WebSocket proxy: [Configure reverse proxy and HTTPS](reverse-proxy.md)
- Config layers, runtime store, and master keys: [Application configuration](../configuration.md)
- Framework upgrades and scaling out: [Upgrade and maintenance](../upgrade.md) and [Cluster deployment](../cluster/overview.md)
