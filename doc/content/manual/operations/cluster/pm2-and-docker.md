---
title: PM2 cluster and Docker Compose
metaDescription: "Run multiple instances of an adapted NocoBase 3 Enterprise application using PM2 cluster mode or Docker Compose replicas, execute one-time migrations, scale up or down, and wire up reverse proxy load balancing."
---

After completing the shared database, Redis (and RabbitMQ if needed), object storage, Enterprise distributed plugin registration, and disabling `migrations.autoRun` and `seeds.autoRun` in production `config.yml` (see [Cluster deployment overview](overview.md)), you can run multiple application replicas with **PM2 cluster mode** or **Docker Compose**.

> [!NOTE]
> Running PM2 cluster workers or Docker Compose replicas on a single host utilizes multiple CPU cores and survives individual process restarts, but does not protect against a full host outage. For multi-host resilience, deploy across separate servers behind a highly available load balancer or use [Kubernetes and Helm deployment](kubernetes.md).

## Shared vs. per-instance items

Both tools manage processes differently while sharing the exact same runtime boundaries (examples below use two instances served at `https://apps.example.com/main/`):

| Item | Relationship across instances |
| --- | --- |
| **Application build / image** | Run the exact same build version, plugins, and business code |
| **Database, Redis, and RabbitMQ** | Connect to the same shared services with identical namespaces, `keyPrefix`, and vhost |
| **Business files** | Stored in shared object storage (S3, OSS) or a shared filesystem; per-instance `storage/` is not a shared upload folder |
| **Production config and secrets** | Share one `config.yml` (`secrets.keys`, `app.publicOrigin`, `APP_BASE_PATH`) |
| **Instance-local settings** | Separate local working directory (`APP_STORAGE_DIR`) and node identifier; automatic Snowflake (`mode: auto`) or unique per-instance `SNOWFLAKE_WORKER_ID` |

## Deploying with PM2 cluster mode

Install Node.js 24+ and global PM2 (`npm install -g pm2`) on the Linux server and run all commands under the same service account. PM2 `cluster` mode shares one local port (`127.0.0.1:13000`) across all workers so your reverse proxy target stays unchanged when you scale workers up or down.

### Directory, entrypoint, and ecosystem config

Build and upload the target-matched archive from your development machine (see [Deploy with PM2](../deployment/pm2.md)), then extract it on the server:

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

Place your production `config.yml` (with shared backends configured and auto-migrations disabled) in `/srv/my-app/config.yml` and restrict permissions (`chmod 600 config.yml`).

Create `pm2-entry.cjs` to isolate each worker's local `APP_STORAGE_DIR` and `APP_CONFIG_NODE_ID` using PM2's `NODE_APP_INSTANCE`:

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

Create `ecosystem.config.cjs` with your actual domain and mount path:

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> PM2's `NODE_APP_INSTANCE` separates local temp directories and node labels—it does **not** set Snowflake `workerId`. Enable `@nocobase/app-plugin-snowflake-worker` (`mode: auto`) so every worker automatically claims a unique ID.

### Checking config, migrating once, and starting

In the deployment directory, export matching runtime variables, validate connectivity, and run the database migration once:

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

Start the PM2 cluster and verify status and health:

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Confirm both `my-app` workers are `online` and `/api/healthz` returns `ok: true`, then wire up your reverse proxy.

### Scaling and boot persistence

Scale worker count online with `pm2 scale`:

```bash
pm2 scale my-app 4
pm2 status
```

Update `instances` in `ecosystem.config.cjs` to match and run `pm2 save`. For boot recovery, run `pm2 startup` once, execute the system command it outputs, and run `pm2 save`. Scaling down drops WebSocket connections on stopped workers; clients should reconnect and refetch state automatically.

## Running replicas with Docker Compose

Ensure Docker and Docker Compose (with `--wait` support) are installed on the server. All replicas launch from one image and mount the same `config.yml` read-only.

### Image, production config, and shared storage

After registering Enterprise distributed plugins, build and transfer the production image (see [Deploy with Docker](../deployment/docker.md)):

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

Prepare `/srv/my-app` on the server and grant ownership of `config.yml` to the container user (UID `1000`):

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

`/app/storage` inside each container is ephemeral local scratch space. Uploads, audit exports, and job attachments must use shared object storage (or an explicitly mounted multi-node shared volume).

### Scalable Compose definition

Create `compose.yml` in `/srv/my-app`:

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

Omitting a fixed host port lets Docker assign each replica its own loopback port on `127.0.0.1` for local reverse-proxy load balancing. Validate the file:

```bash
docker compose -p my-app config --quiet
```

### One-time migration, starting replicas, and scaling

Run configuration checks and database migrations once in a temporary container:

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

Start two replicas and wait until both pass health checks:

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

Check the `PORTS` column of `docker compose ps` for each replica's assigned loopback port. Scale to four replicas or back down to two by re-running `up -d` with `--scale app=<count>`.

## Connecting a reverse proxy and verifying

- **Load-balancer upstream**: Point Nginx or your reverse proxy to `127.0.0.1:13000` for PM2 cluster mode, or list every replica's loopback port in an `upstream` block for Docker Compose (or place the proxy on the same Docker network). After scaling or recreating Compose containers, sync the upstream port list and reload the proxy. Preserve the `/main` path prefix and enable WebSocket upgrades (see [Reverse proxy and HTTPS](../deployment/reverse-proxy.md)).
- **Two-instance verification**: Open `https://apps.example.com/main/settings/distributed` to confirm no **Must fix** items remain, then complete every step in the [two-instance acceptance checklist](overview.md#two-instance-acceptance-checklist).

## Related documentation

- Cluster readiness checks, distributed backend selection, and two-instance verification: [Cluster deployment overview](overview.md)
- Multi-node container orchestration and Helm charts: [Kubernetes and Helm deployment](kubernetes.md)
- Single-instance baselines and reverse proxy setup: [Deploy with PM2 (app-installer)](../deployment/pm2.md), [Deploy with Docker](../deployment/docker.md), [Configure reverse proxy and HTTPS](../deployment/reverse-proxy.md)
