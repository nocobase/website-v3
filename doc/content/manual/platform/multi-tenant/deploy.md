---
title: Deployment & initial setup
metaDescription: "Deploy the NocoBase Multi-tenant Platform: plan server capacity and HTTPS domain, initialize config and start with Docker Compose, configure License Key, branding, and timezone, connect health probes, and upgrade the platform."
minimumEdition: enterprise
---

Before operating the Multi-tenant Platform, administrators and operators complete three steps: **plan server resources and the public HTTPS domain**, **deploy and start the platform**, and **configure the License Key, branding, and platform timezone**.

The platform container image and License Key are delivered with NocoBase Enterprise; [contact the NocoBase team](https://www.nocobase.com/contact/) to obtain them. Replace `<platform-image>` below with your delivered image name and tag.

## Pre-deployment planning

### Public domain and reverse proxy

Choose a stable HTTPS public origin (such as `https://tenants.example.com`) before provisioning your first tenant, and configure a [reverse proxy with HTTPS](../../operations/deployment/reverse-proxy.md) that preserves full paths, cookies, and WebSocket connections.

- Tenant SSO, routing, and license synchronization all rely on the platform public origin; finalize the production domain before onboarding customers.
- For initial evaluation only, you can use `http://<server-ip>:13000`, then switch to HTTPS before production use.

### Server memory and disk sizing

Platform-hosted tenants run on the local `Local Host` node by default until you attach [remote nodes](nodes.md#attach-a-remote-node). Memory requirements depend primarily on the number of hosted tenants rather than end users per tenant:

- **Memory**: Each hosted tenant runs as a separate application process. The platform reserves roughly **320 MB per tenant** when deciding whether a node can start another instance. Idle tenants sleep when unused, but wake on traffic and still count toward capacity—plan for all hosted tenants plus headroom for the platform, OS, and co-located databases.

  | Hosted tenants | Estimated tenant memory reserve |
  | --- | --- |
  | 10 | ~3.2 GB |
  | 50 | ~16 GB |
  | 100 | ~32 GB |

- **Disk**: `storage/` stores the platform database, uploaded release archives, SQLite tenant databases, uploaded files, and daily backups retained for 30 days by default. Size disk capacity accordingly.

## Deploy the platform

### Prepare directories and initialize config

Prepare a Linux host with Docker and Docker Compose (for offline installs, load the image first with `docker load -i <image-archive>`). The container runs as UID `1000` and needs write access to the deployment directory and `storage/`:

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

Generate `config.yml` and set the initial administrator password (default username `nocobase`, created only on first start when the user table is empty):

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform-image> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD

docker run --rm \
  -e ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform-image> \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=ADMIN_PASSWORD

unset ADMIN_PASSWORD
```

> [!NOTE] Protect and back up `config.yml`
> `config.yml` holds the application's master keys. Back it up alongside the database and restrict file permissions. Keep reusing the same file across restarts and upgrades rather than regenerating it. For an external database such as PostgreSQL, pass the matching `--dialect` and fill in the connection settings in `config.yml`.

### Start with Docker Compose

Create `docker-compose.yml` in the deployment directory with your image and public origin:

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

- Set `APP_PUBLIC_ORIGIN` to the browser-facing scheme, host, and port without `/main`. If not using a reverse proxy on the same host, change the port mapping to `'13000:13000'`.
- Verify the configuration and database connection, then start the platform and wait for it to report healthy:

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

If startup times out or fails, inspect logs with `docker compose -p multi-tenant logs --tail=100 platform`. Once running, open `<public-origin>/main/` and sign in as `nocobase` with the password you set.

### Verify the default node is ready

The platform starts its built-in `Local Host` node automatically inside the same container. Browsers reach hosted tenants through the platform's public domain without exposing extra ports.

Open **Operations monitor › Deployment nodes** and confirm `Local Host` shows **Running**. To add more servers later, see [Deployment nodes](nodes.md).

## Initial setup

Open **System settings**, organized into eight tabs: **Basic info, Login & security, Notifications, Backups, AI & models, API keys, License, and More settings**:

![Multi-tenant Platform System settings › Basic info showing platform URL sync, white-label brand name/logo/color, support contact, and platform timezone](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Confirm these three settings before creating your first tenant:

### Enter the License Key

Open **System settings › License**, enter your License Key, and verify it is active. You can also check available platform updates on this tab.

### Brand white-labeling and support email

Open **System settings › Basic info** to set the platform full name, short name, logo (image or short text), and primary color. These appear on the platform sign-in page, browser titles, and the "Sign in with platform account" button on tenant login pages.

Also fill in the **Support email** so the platform can send upcoming tenant expiry reminders there.

### Platform timezone and URL change sync

- **Platform timezone**: License expiry dates, test tenant lifetimes, renewal reminders, daily digests, and all scheduled backups use the **platform timezone**. If the server defaults to UTC, switch it to your operating timezone (such as `Asia/Shanghai` or `America/New_York`) before onboarding tenants so overnight backups do not run during peak hours.
- **Public URL sync**: If the platform's public URL ever changes later, Basic info automatically detects tenants still referencing the old URL and offers **Update all** so SSO continues working.

## Health probes and platform upgrades

### Liveness vs. platform health probes

The platform exposes two unauthenticated probe endpoints (`200` when healthy, `503` when unhealthy) under the platform path (for example `https://tenants.example.com/main/api/platformHealth`). Keep their roles separate:

| Endpoint | What it checks | Recommended consumer | Action on failure |
| --- | --- | --- | --- |
| `/main/api/healthz` | Process is alive (no external dependency checks) | Docker, process supervisor | Restart the process |
| `/main/api/platformHealth` | Database reachable, platform storage writable, alert checker ran within 5 minutes | Cloud monitoring, uptime checks, load balancers | Alert operators; **do not** use as a container liveness probe |

> [!NOTE] Do not wire `/main/api/platformHealth` to container restarts
> Transient database blips also return `503`; restarting the platform container cannot fix a database outage and may trigger restart loops.

### Upgrade the platform

1. Run an immediate platform backup under **System settings › Backups**, and back up `storage/` and `config.yml` from the deployment directory.
2. Update the image tag in `docker-compose.yml` to the new version and run:

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. Database migrations run automatically on startup. Sign in to confirm the updated version in the bottom-left corner, `Local Host` status, and running tenants.
4. If you have remote nodes, put each node into maintenance mode and upgrade `nocobase-daemon` (see [Deployment nodes](nodes.md#maintain-remote-nodes)).

> Upgrading the platform **never** upgrades customer tenant apps automatically; schedule tenant upgrades under [Releases & upgrades](releases.md).

## Related docs

- Build and package a tenant application: [Develop tenant apps](tenant-app.md)
- Configure console login security and team roles: [Security & permissions](security-and-permissions.md)
- Configure HTTPS and reverse proxies: [Reverse proxy & HTTPS](../../operations/deployment/reverse-proxy.md)
