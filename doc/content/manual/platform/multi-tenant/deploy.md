---
title: Deployment & initial setup
metaDescription: "Deploy the NocoBase Multi-tenant Platform: plan server capacity and HTTPS origin, initialize config and launch with Docker Compose, complete license, branding, and timezone setup, connect health probes, and upgrade the platform."
minimumEdition: enterprise
---

Before onboarding your first customer, system administrators complete three foundational steps: **plan server resources behind a stable HTTPS origin**, **deploy and start the platform**, and **initialize license, white-label branding, and platform timezone**. [Contact the NocoBase team](https://www.nocobase.com/contact/) to obtain the platform container image and License Key.

## Pre-deployment planning

Prepare a Linux server with Docker and Docker Compose (for offline installs, load the image with `docker load -i <image-archive>`), and settle two prerequisites first:

- **Lock in a stable HTTPS public origin**: Tenant SSO callbacks, routing, and license sync all depend on the platform's public address (such as `https://tenants.example.com`). Configure your [reverse proxy and HTTPS](../../operations/deployment/reverse-proxy.md) (preserving full paths, cookies, and WebSocket) before creating your first tenant.
- **Size memory by hosted tenant count**: Every hosted tenant runs as an isolated application instance. The platform reserves roughly **320 MB per tenant** when admitting new starts (sleeping tenants wake on traffic, so plan for total hosted tenants plus headroom for the platform, OS, and co-located databases). Size disk space for version packages, tenant files, and 30 days of default daily backups.

  | Hosted tenants | Estimated tenant memory reserve |
  | --- | --- |
  | 10 | ~3.2 GB |
  | 50 | ~16 GB |
  | 100 | ~32 GB |

## Deploy the platform

### Initialize config and start

The container runs as UID `1000`. Prepare the deployment directory, generate `config.yml`, and set the initial admin password (default username `nocobase`, created only on first start when the user table is empty; for PostgreSQL or other external databases, change `--dialect` and fill connection details in `config.yml`):

```bash
mkdir -p /srv/multi-tenant/storage && cd /srv/multi-tenant
sudo chown 1000:1000 . storage

docker run --rm --mount "type=bind,src=$PWD,dst=/config" <platform-image> \
  node dist/cli/index.js config init --dialect sqlite --config /config/config.yml

read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD && export ADMIN_PASSWORD
docker run --rm -e ADMIN_PASSWORD -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" <platform-image> \
  node dist/cli/index.js config set --from-env users.initialAdmin.password=ADMIN_PASSWORD
unset ADMIN_PASSWORD
```

> Always back up `config.yml` (which holds master keys) alongside the database, and reuse it across restarts and upgrades rather than regenerating it.

Create `docker-compose.yml` (`APP_PUBLIC_ORIGIN` omits `/main`; use `'13000:13000'` if not behind a local reverse proxy):

```yaml
services:
  platform:
    image: <platform-image>
    init: true
    restart: unless-stopped
    ports:
      - '127.0.0.1:13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: https://tenants.example.com
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
      - type: bind
        source: ./storage
        target: /app/storage
```

Verify configuration and start (inspect `docker compose -p multi-tenant logs --tail=100 platform` on errors):

```bash
docker compose -p multi-tenant run --rm --no-deps platform node dist/cli/index.js config check --connect
docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

Sign in at `<public-origin>/main/`, then open **Operations monitor › Deployment nodes** to confirm the built-in `Local Host` node shows **Running** (browsers reach hosted tenants through the platform domain without exposing extra ports).

## Initial setup

Open **System settings** to configure **Basic info, Login & security, Notifications, Backup, AI & models, API keys, License, and More settings**:

![Multi-tenant Platform System settings › Basic info showing platform URL sync, white-label brand name/logo/color, support contact, and platform timezone](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Complete these four checks before onboarding customers:

1. **Activate your License Key** (**License** tab): Enter the delivered License Key and confirm it shows active.
2. **Configure white-label branding & support email** (**Basic info** tab): Set the platform's full name, short name, logo (image upload or short mark), and accent color—these carry through to the console, browser titles, and each tenant's "Sign in with platform account" screen. Entering a **support email** enables automatic license-expiry alerts.
3. **Set the platform timezone** (**Basic info** tab): License expiry dates, test-tenant lifespans, renewal reminders, daily briefings, and all scheduled backups follow the platform timezone. Set it to your business timezone (for example `Asia/Shanghai` or `America/New_York`) so overnight backups never run at peak business hours.
4. **Platform URL sync**: If the platform's public address ever changes, Basic info automatically detects tenants still referencing the old address and provides **Update all** to repair SSO callbacks.

## External health probes and platform upgrades

### Two health endpoints (do not mix them)

Both endpoints require no login and return `200` when healthy or `503` when unhealthy:

- **Liveness probe** (`/main/api/healthz`): Checks only that the process is alive without querying dependencies—wire this to Docker or your process supervisor for automatic restarts.
- **Platform health check** (`/main/api/platformHealth`): Verifies database connectivity, writable storage, and that alert inspection ran within the last 5 minutes—wire this to cloud monitoring or uptime probes to **alert SREs** (never use it as a container restart probe).

### Upgrading the Multi-tenant Platform

1. Trigger a fresh platform backup and back up `storage/` and `config.yml` from the deployment directory.
2. Update the platform image tag in `docker-compose.yml` and run `docker compose -p multi-tenant up -d --wait --wait-timeout 180` (platform database migrations run automatically on startup).
3. For remote nodes, enter maintenance one by one, update `nocobase-daemon`, and exit maintenance (see [Deployment nodes](nodes.md#maintain-remote-nodes)).

> Upgrading the platform **never** upgrades customer tenant apps automatically; schedule tenant upgrades in batches under [Releases & upgrades](releases.md).
