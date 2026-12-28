---
title: Deploy with Docker
metaDescription: Build a NocoBase 3 Docker image, transfer it via a registry or tarball, and use Docker Compose for initial deployment, persistence checks, release updates, and rollbacks.
---

With Docker deployment, your development machine (or CI) builds a production image from source, and the server runs it via Docker Compose with mounted `config.yml` and persistent storage. This guide assumes you already have a tested application directory (if not, see [Create and start an app](../../start/create-and-start.md)).

## Before you start

> [!WARNING]
> Direct server IP and HTTP examples below are for trusted internal verification only. Before exposing your application to the public internet, set up a domain, HTTPS, and reverse proxy per [Configure reverse proxy and HTTPS](reverse-proxy.md).

- **Build machine**: Node.js 24+, pnpm 11, Docker, and the template's `Dockerfile`, `Dockerfile.dockerignore`, `config.example.yml`, and `pnpm-lock.yaml` intact.
- **Target server**: Docker and a Docker Compose plugin supporting `--wait`.

Verify Docker on both machines:

```bash
docker version
docker compose version
```

Examples below use **Linux x64, single-instance SQLite**, project name `my-app`, and port `13000`. For PostgreSQL, MySQL, or other external databases, add the corresponding driver package (such as `pnpm add @nocobase/db-postgres`) before building the image. Give each app on the same server its own project name, deployment directory, and port.

## Deploy with an Agent

When using a local Coding Agent, ensure it has SSH access and Docker permissions on the server (and registry login if pushing to a registry). Provide passwords through secure channels or environment variables—never paste secrets into prompts. Your project's `AGENTS.md` and deployment Skill guide the Agent through version-matched checks automatically.

### First deployment

```prompt
Deploy the current application to my server using Docker for a first-time deployment.

Server: <SSH user and host>
Deploy directory: <absolute path on server, e.g. /srv/nocobase/my-app>
Access URL: <full URL including base path, e.g. https://apps.example.com/main/>
Database: New SQLite database without importing development or sample data
Image transfer: Export image tarball and transfer over SSH

Initialize production config.yml, securely set the initial admin password, mount config and persistent storage on the host so recreating the container preserves all data.
After startup, verify sign-in, a core business read/write, and a container recreate to confirm persistence, then report the URL and results.
```

If using a container registry, replace the transfer line with "Push to `<registry>` and pull on the server."

### Deploying a new release

```prompt
Deploy a new release of the current application to the existing server with Docker, replacing the running version.

Server: <SSH user and host>
Existing deploy directory: <absolute path on server>
Compose project name: <existing project name>
New image tag: <e.g. my-app:2>
Allowed downtime: <maintenance window>

Reuse the existing transfer method, access URL, config.yml, secrets.keys, and business data—do not re-initialize.
Check pending database migrations and take a stopped backup first, then switch images and verify existing data, permissions, and new features. If anything fails, report rollback safety and data impact.
```

## Manual initial deployment

### Build and transfer the image

Run from the application root on your build machine (the `Dockerfile` installs dependencies and compiles inside the build—no prior `pnpm build` needed):

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

Use `linux/arm64` for ARM64 servers. To package a locally compiled `dist/` instead, run `pnpm build --target linux-x64` first, then pass `--build-arg DIST=prebuilt`.

> The image contains production code and dependencies only; `Dockerfile.dockerignore` keeps local configs, dev databases, and uploads out of the image—do not remove it.

Skip transfer if building directly on the server; otherwise pick one method:

**Option A: Container registry (recommended)**

```bash
# Build machine
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# Server
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**Option B: Image tarball over SSH**

```bash
# Build machine
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# Server
docker load -i /tmp/my-app-1.tar
```

### Prepare the directory and initialize configuration

Run on the **server**. Create a fresh directory owned by the container's default `node` user (UID `1000`):

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

Generate `config.yml` and set the initial admin password without leaving it in shell history:

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

The default admin username is `nocobase` (created only on an empty user table). Restrict access to `config.yml` and back up its `secrets.keys` alongside your database; never re-run `config init` during updates.

### Configure Docker Compose and start

Create `docker-compose.yml` in the deploy directory (replace `YOUR_SERVER_IP`):

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` mounts read-only while `storage/` persists SQLite data and uploads; `create_host_path: false` fails fast if paths are missing instead of creating empty directories.
- `APP_PUBLIC_ORIGIN` takes scheme, host, and port without `/main`. Behind a local reverse proxy, bind `127.0.0.1:13000:13000` and follow [Configure reverse proxy and HTTPS](reverse-proxy.md).

Validate configuration and connectivity, then start and wait for health checks:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### Verify access and persistence

Confirm `/main/api/healthz` returns `ok: true`:

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

Sign in at `http://YOUR_SERVER_IP:13000/main/` as `nocobase`, create a record and upload a file, then force-recreate the container to confirm nothing is lost:

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

Sign in again and confirm your record, file, and permissions remain intact.

## Manual release update

### Build the new image and back up data

Build the new image tag (such as `my-app:2`) and transfer it to the server. Stop the running container and back up configuration and local storage (back up external databases and object storage at the same point in time):

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### Check migrations and switch versions

Update `image: my-app:1` to `image: my-app:2` in `docker-compose.yml` (keeping existing mounts and `config.yml`), dry-run checks and migrations, then start:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

Once the migration plan looks right (review release notes before ever running repair without `--dry-run`), bring up the new release and inspect logs:

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### Rollback and data recovery

Reverting `image` back to `my-app:1` replaces code only—it does not undo database migrations. If the new release changed the schema or wrote incompatible data, stop the container and restore the pre-release database, files, config, and old image together (writes made after the backup will be lost).

## Daily operations and troubleshooting

```bash
# Stop and remove containers while keeping host config.yml and storage/
docker compose -p my-app down

# Start again
docker compose -p my-app up -d --wait --wait-timeout 180

# Apply config.yml or Compose env changes by recreating the container
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> Plain `docker restart` does not apply updated Compose environment variables and may keep an old bind-mounted file inode after replacement—always use `up -d --force-recreate` after config edits.

| Symptom | What to check |
| --- | --- |
| `permission denied` / `EACCES` | Ensure host deploy directory and `storage/` are readable/writable by UID `1000` |
| Missing config file or storage path | Confirm `config.yml` was initialized and `storage/` exists in the deploy directory |
| Container unhealthy or timeout | Check `docker compose -p my-app logs --tail=100 app` for DB connection, driver, or migration errors |
| Wrong redirect or origin error on sign-in | Match `APP_PUBLIC_ORIGIN` and `APP_BASE_PATH` to the browser URL and recreate the container |
| Host port already in use | Change the left side of `ports` and update `APP_PUBLIC_ORIGIN` if accessed directly |

## Related documentation

- Deployment overview and comparison: [Production deployment overview](overview.md)
- Domain, HTTPS, and WebSocket proxy: [Configure reverse proxy and HTTPS](reverse-proxy.md)
- Config layers, runtime store, and master keys: [Application configuration](../configuration.md)
- Multi-instance scaling and Kubernetes: [Cluster deployment overview](../cluster/overview.md)
