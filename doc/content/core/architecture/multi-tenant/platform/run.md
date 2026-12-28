---
title: Deploy the platform
metaDescription: Deploy the platform from the delivered image with Docker Compose, enter the License Key, confirm the platform time zone and deployment node, connect external monitoring, and upgrade the platform.
deprecated: true
---

## Prepare for deployment

The multi-tenant platform is an Enterprise edition capability. [Contact us](https://www.nocobase.com/contact/) for the platform image and License Key.

Prepare:

- **A server with Docker and Docker Compose** that can reach the delivered image registry. For an offline installation, load the image first with `docker load -i <image archive>`. Platform-hosted tenant instances run on the same server; see [Plan server resources](#plan-server-resources) to estimate memory and disk.
- **The platform address**. Production use needs an HTTPS address such as `https://tenants.example.com`: when tenant administrators sign in to a tenant application with their platform account, they go through single sign-on (SSO, one sign-in shared by several applications), which requires HTTPS. To look around first, you can use `http://<server IP>:13000` for now.

Below, `<platform image>` stands for the delivered image name and tag; replace it with the actual value.

> [!NOTE]
> Settle the platform address before provisioning the first tenant and keep it unchanged after deployment. Tenant addresses, single sign-on and license synchronization are all configured from it; changing it later means adjusting the existing tenant instances, application entries and single sign-on configuration as well.

## Plan server resources

Platform-hosted tenants run on the same server as the platform until you connect [remote nodes](remote-nodes.md). Memory depends mainly on the number of hosted tenants rather than the number of users, because each tenant is a separate running tenant application.

- **Memory**: estimate about 320 MB per tenant. This is the amount the platform reserves when deciding whether another tenant can start; a tenant's actual use varies with its users, data and activity. Dormant tenants use no memory until someone visits them, but the platform still reserves memory for them, so estimate with the total number of hosted tenants. On top of that, leave room for the platform, the operating system and any database on the same server.

  | Hosted tenants | Memory reserved for tenants |
  | --- | --- |
  | 10 | About 3.2 GB |
  | 50 | About 16 GB |
  | 100 | About 32 GB |

- **Disk**: `storage/` holds the platform database, version packages, the data of tenants on SQLite, uploaded files and backups. Tenant backups are taken daily and kept for 30 days by default, so they take far more space than the tenant data itself; leave plenty of room.
- **After going live**: check free memory, days of disk left and capacity notes under **Deployment nodes** in the **Operations monitor**; see [Manage deployment nodes and instances](nodes.md). When resources run short, the platform refuses to create or start tenants; add memory or disk to the server, or connect remote nodes to share the load.

## Create the deployment directory

Create a deployment directory on the server. The image runs as the user with UID `1000`, which needs write access to the deployment directory and `storage/`:

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

## Initialize the configuration and set the administrator password

Generate `config.yml` with the command in the image:

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform image> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml
```

Set the password of the first administrator:

```bash
read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD

docker run --rm \
  -e ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform image> \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=ADMIN_PASSWORD

unset ADMIN_PASSWORD
```

The default administrator username is `nocobase`. The initial administrator is created only on the first start, while the user table is empty; changing the configuration later does not reset existing accounts.

Back up the secrets in `config.yml` together with the database and restrict access to the file. Keep using this configuration for restarts and upgrades; do not generate it again.

The example uses SQLite and keeps its data in `storage/`. For an external database such as PostgreSQL, pass the matching `--dialect` when generating the configuration, then fill in the connection details in `config.yml`.

## Create the Docker Compose file

Create `docker-compose.yml` in the deployment directory, replacing the image name and address with the actual values:

```yaml
services:
  platform:
    image: <platform image>
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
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

- `APP_PUBLIC_ORIGIN` is the protocol, domain and port users use to reach the platform, without `/main`.
- `storage/` holds the platform database, uploaded version packages and platform-hosted tenant instances; tenants that use SQLite keep their data here too. It must be persistent and backed up regularly.
- With HTTPS, have the reverse proxy forward requests to port `13000` on the server, keep the full path, and support WebSocket and cookies. When the proxy runs on the same server, you can change the port mapping to `127.0.0.1:13000:13000`.

## Check the configuration and start

In the deployment directory, run:

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

The first command checks the configuration and the database connection; the second starts the platform and waits for the health check to pass. The first start creates the tables and the administrator. If it times out or fails, read the log with `docker compose -p multi-tenant logs --tail=100 platform`.

Open `<address>/main/` and sign in with `nocobase` and the password you set. On the first sign-in the tenant list is empty; the system does not create sample tenants or accounts. The screenshot below shows the **Tenants** page after one tenant has been provisioned.

![The platform's Tenants page, with the Operations and Administration menu groups on the left.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenants.png)

The left menu has two groups, **Operations** and **Administration**:

| Menu | Used for |
| --- | --- |
| Platform overview | Today's briefing and to-dos, such as offline instances, failed provisioning and tenants about to expire |
| Tenants | Provisioning, viewing and managing tenants |
| Apps & versions | Uploading version packages, publishing versions and upgrading tenants |
| Portal catalog | Viewing the portals registered from version packages, editing their display names and descriptions, and maintaining common portal combinations |
| Operations monitor | Deployment nodes, instances and alerts |
| Accounts | Accounts of platform staff and tenant administrators |
| Roles & permissions | What platform staff can do and which tenants they can operate on |
| Logs | Sign-in and operation logs |
| System settings | Basic information (including the platform time zone), login and security, notifications, backup, AI and models, API keys and license |

## Enter the License Key

The platform is licensed with the delivered License Key. Administrators enter it in **System settings → License**, where they can also see the license status and available new versions.

## Confirm the platform time zone

Open **System settings → Basic information** and confirm the platform time zone under **Time zone**, for example `Asia/Shanghai`. Daily platform and tenant backups run in this time zone. The platform time zone is first taken from the server; when the server uses UTC, the page asks you to confirm it, and you should change it to the local zone if the platform is mainly used elsewhere. See [Backup and recovery](backups.md#confirm-the-platform-time-zone).

## Confirm the deployment node is ready

Platform-hosted tenant instances run on **deployment nodes**. When the platform starts, it starts the default `Local Host` node, which runs in the same container as the platform and needs no extra port: browsers reach each tenant through the platform address.

Open the **Deployment nodes** tab of the **Operations monitor** and check that `Local Host` is **Running**. Click it to see its resources, capacity and application service state; see [Manage deployment nodes and instances](nodes.md). When you need more servers, [connect remote nodes](remote-nodes.md).

**Done when**: the administrator can sign in, the License Key is valid, the platform time zone is confirmed and the `Local Host` node is running. Next, [publish a version](publish-versions.md).

## Connect external monitoring

The platform provides two health check addresses for different purposes:

| Address | What it checks | Who uses it | On failure |
| --- | --- | --- | --- |
| `/api/healthz` | Whether the process is still serving; dependencies are not checked | Docker, process managers | Restart the process |
| `/api/platformHealth` | Whether the platform can do its work: the database is available, platform storage is writable and the alert check has run within 5 minutes | Load balancers, cloud monitoring, uptime checks | Notify operations; do not restart the process |

The address includes the platform path, for example `https://tenants.example.com/main/api/platformHealth`. No sign-in is needed: it answers 200 when healthy and 503 otherwise, and monitoring only needs the status code. Probe every 30 to 60 seconds and alert after 2 or 3 consecutive 503 responses. Do not use `/api/platformHealth` as Docker's liveness check: it also answers 503 when the database is briefly unavailable, and restarting the platform does not fix that.

For the platform's own operations alerts, see [Configure alerts and notifications](alerts.md).

## Upgrade the platform

When a new platform version is released, the provider supplies a new image tag. To upgrade:

1. Back up `storage/` and `config.yml` in the deployment directory. `storage/` contains the platform database, version packages and every platform-hosted tenant instance, so back it up completely.
2. Change the image in `docker-compose.yml` to the new tag, then run in the deployment directory:

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. Sign in to the platform and check that the version number at the bottom left has changed, the `Local Host` node is running and the tenants in the list are running.
4. If you have remote nodes, [upgrade nocobase-daemon](remote-nodes.md#upgrade-nocobase-daemon) on each of them.

Keep the existing `config.yml` and `storage/`; do not generate the configuration again. The new version upgrades the database automatically when it starts. Upgrading the platform does not upgrade tenant applications; see [Upgrade tenants](upgrade.md) for that.
