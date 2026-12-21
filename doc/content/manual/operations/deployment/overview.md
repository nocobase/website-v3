---
title: Production deployment overview
metaDescription: "Deploy NocoBase 3 applications independently on your own servers: compare Docker and PM2 (app-installer), prepare production config and storage, understand first-time vs. release updates, and apply verification and rollback principles."
---

Once your application is built and tested locally, you can deploy it independently onto your own servers. A built NocoBase 3 application is self-contained—it does not depend on your development machine or Studio, and serves all everyday traffic directly from your infrastructure.

## Choosing a deployment method

NocoBase 3 offers two official single-server deployment methods—**Docker** and **PM2 (`app-installer`)**. Both can be executed **automatically by a local Coding Agent** or **manually via commands**:

| Method | How it runs | Best suited for | Guide |
| --- | --- | --- | --- |
| **Docker** | Build a production image and run it with Docker Compose mounting config and persistent storage | Teams already using containers, image registries, and strict environment isolation | [Deploy with Docker](docker.md) |
| **PM2 (`app-installer`)** | Package a deployment archive (or install a published npm app) on Linux; `app-installer` manages releases, backups, and PM2 | Teams running Node.js processes directly on Linux servers without containers | [Deploy with PM2 (app-installer)](pm2.md) |

Whichever option you pick, put a domain, HTTPS, and reverse proxy in front of any public deployment (see [Configure reverse proxy and HTTPS](reverse-proxy.md)). For horizontal scaling across multiple servers or Kubernetes, continue to [Cluster deployment](../cluster/overview.md).

## Before you deploy

Confirm four essentials before going live:

- **Buildable, tested source**: Tests pass, `pnpm-lock.yaml` is committed, and the build target (such as `linux-x64` or `linux-arm64`) matches your server. For PostgreSQL, MySQL, or other non-SQLite databases, install the driver in production `dependencies` before building.
- **Server and entry-point plan**: Decide on the deployment directory, listening port, mount path (default `/main`), and public origin (`app.publicOrigin`). Prepare your domain, TLS certificate, and reverse proxy before public access.
- **Dedicated production configuration and keys**: Initialize a separate `config.yml` on the server, protect the generated `secrets.keys`, and never commit files containing secrets to Git (see [Application configuration](../configuration.md)).
- **Persistent storage and backups**: Confirm where the database and uploaded files (or object storage) live and how you will back them up and restore them.

> [!IMPORTANT]
> **Build artifacts do not carry development data or secrets**: Neither a Docker image nor a `dist.tar.gz` archive includes your local dev database, uploaded files, or dev keys. On a fresh database, migrations and required seeds run automatically, while sample business records, test accounts, or custom roles created manually in development are not copied over.

## First deployment vs. publishing a new release

When shipping subsequent feature updates, rebuild and update using the same deployment method without re-initializing configuration or databases:

| Aspect | First deployment | Publishing a new release |
| --- | --- | --- |
| **Directory & config** | Prepare a clean directory; initialize `config.yml` and initial admin | Reuse the existing directory, `config.yml`, and `secrets.keys`; never re-run `config init` |
| **Database & files** | Run migrations and required seeds against a new database; verify writable storage | Back up database, config, and uploaded files first; preview and apply new migrations |
| **Docker workflow** | Build & transfer image → mount `config.yml` and `storage/` → start Compose | Build new tag → back up → update image tag in Compose and recreate container |
| **PM2 workflow** | Build `--tar` archive (or use `--app`) → `app-installer install` → `pm2 startup` | Build & upload new archive → `app-installer upgrade` to preview, back up, and switch release |

When upgrading the NocoBase framework or official plugin dependencies, finish the dependency upgrade and compatibility tests in source first (see [Upgrade and maintenance](../upgrade.md)), then deploy using the release flow above.

## Verification and rollback principles

- **Never rely on health checks alone**: `/main/api/healthz` returning `ok: true` only confirms the process is up. After every initial deployment or release, verify via the real public URL: **sign-in and session reload, core business reads/writes, regular user permissions, file upload/download, and data persistence across restarts or container recreates**.
- **Rolling back code does not roll back data**: Switching back to an older image or release restores application code only—it **does not undo applied database migrations or preserve writes made after your backup**. Keep the previous image/archive, matching configuration, and point-in-time database and file backups before every release.

## Related documentation

- Container-based deployment: [Deploy with Docker](docker.md)
- Linux Node.js process deployment: [Deploy with PM2 (app-installer)](pm2.md)
- Domain, HTTPS, and WebSocket proxy setup: [Configure reverse proxy and HTTPS](reverse-proxy.md)
- Configuration layers, runtime store, and master keys: [Application configuration](../configuration.md)
- Framework upgrades and scaling out: [Upgrade and maintenance](../upgrade.md) and [Cluster deployment](../cluster/overview.md)
