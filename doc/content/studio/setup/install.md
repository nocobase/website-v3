---
title: Production deployment
metaDescription: Deploy NocoBase Studio on your team's server using a local coding agent or Docker Compose, configure an HTTPS reverse proxy, and verify your first sign-in.
---

For team use, deploy the Studio server and Runner hosts on separate machines behind an HTTPS reverse proxy. You can delegate the installation and verification to a local coding agent over SSH, or deploy manually with Docker Compose.

If you just want to try Studio on your own laptop first, see [Quick local trial](quick-try.md). Team members who have already received an invitation can skip deployment and go straight to [Members and roles](../admin/members-and-roles.md).

## Prerequisites

- **Server sizing**: Start with at least 4 vCPU, 16 GB RAM, and 100 GB+ disk for the Studio server, and 16 vCPU, 32 GB RAM, and 200 GB+ disk for each Runner host. See [Hardware and capacity planning](hardware.md).
- **Base software**: Docker and Docker Compose installed on the target server. Images support Linux `amd64` and `arm64`, and a single instance does not require Redis. You can reuse existing PostgreSQL, reverse proxy, object storage, or email services.
- **Domain and HTTPS**: A domain name for your team and a reverse proxy that supports WebSocket pass-through.
- **Default image**: Community Edition uses `nocobase/studio-ce:latest` (in offline environments, load the image archive first with `docker load -i <archive>`).

<span id="start-the-services"></span>

## Install and start

Choose either automated deployment via a local coding agent or manual Docker Compose setup.

### Deploy with a local coding agent (recommended)

If your local coding agent can reach the target server over SSH, hand it the deployment task directly:

```prompt
Read https://docs.nocobase.com/studio/setup/install/ and deploy NocoBase Studio on server <SSH alias or host> using Docker Compose:
1. Verify Docker and Compose, create the deployment directory, and extract the config.yml template.
2. Generate a random encryption key and database password, disable PostgreSQL JIT as documented, and set file permissions for UID 1000.
3. Configure an HTTPS reverse proxy with WebSocket support for https://<your-domain>.
4. Start the services and verify the health check and sign-in page. Show me the planned configuration summary for confirmation before making changes.
```

### Deploy manually with Docker Compose

The example below deploys Studio Community Edition alongside a new PostgreSQL container.

**1. Prepare directories and configuration**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

Edit `config.yml` and merge the following sections into the matching blocks of the extracted template (do not duplicate top-level keys, and keep the remaining defaults):

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: en-US

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- Set `app.publicOrigin` to the scheme, host, and port browsers use to access Studio (without a trailing `/main`).
- `users.initialAdmin` takes effect only when starting against an empty database.
- To connect an existing PostgreSQL instance, update `database.connections.main` and remove the `postgres` service, `depends_on`, and volume from the Compose file below.

> [!NOTE] Back up your encryption key
> `secrets.keys` encrypts credentials stored in Studio. Keep it across upgrades and migrations, and back it up alongside your database.

Local file storage works out of the box with a default 20 MiB per-file upload limit. To switch to Amazon S3 or S3-compatible object storage, see [File and artifact storage](../reference/storage.md). For invitation and password-reset email, see [Notifications and push](../admin/notifications.md#invitation-email). For all options, see the [Configuration reference](../reference/config.md).

**2. Create the Compose file and start Studio**

Create `docker-compose.yml` inside `studio/` with database credentials matching `config.yml`:

```yaml
services:
  studio:
    image: nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] Disable PostgreSQL JIT
> Studio executes frequent short queries where PostgreSQL JIT compilation adds latency instead of saving time. The `command` above disables JIT for the bundled container. If you use an external PostgreSQL database, run `ALTER DATABASE "your_studio_database" SET jit = off;`, reconnect, and confirm `SHOW jit;` returns `off`.

The Studio container runs as **UID 1000**. Set ownership and permissions before starting and verify the health endpoint:

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

Wait until the container reports `healthy` and the health endpoint returns `"ok": true`.

## Reverse proxy and HTTPS

The port mapping above binds port `13000` to localhost only. For team access, put Studio behind an HTTPS reverse proxy with **WebSocket** pass-through (and raise the proxy's request body limit if you increase Studio's attachment size limit). With Caddy on the same host:

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

Once your domain is configured, update `app.publicOrigin` in `config.yml` to `https://studio.example.com` and recreate the container:

```bash
docker compose up -d --force-recreate studio
```

## Verify first sign-in

Open `https://<your-domain>/main/` and sign in with the `users.initialAdmin` credentials.

![Sign in to Studio with the initial administrator account](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

You should land on an empty project list, and the sign-in page should show no public registration link. When connecting runners and the `nb-studio` CLI later, always use the full URL including `/main`.

![Empty project list after first sign-in](https://static-docs.nocobase.com/studio-en-ce-empty-projects-20261119-7bcc68297d.webp)

Before inviting the rest of your team, run a quick sanity check:

- Upload an attachment to a task or comment, refresh the page, and download it.
- If email is configured, send a test invitation and open the link.
- If password reset is enabled, verify the **Forgot password** flow.

Next, set up [Operate Studio with a local agent](../admin/local-agent-ops.md), then continue to [Prepare your first project](new-project.md) to connect a Git provider, bring a shared runtime online, and initialize your first project (or connect GitHub, GitLab, Gitea, or Gitee directly under [Git platform integrations](../configure/git.md)). For ongoing operations, see [Upgrade and backup](../admin/upgrade-and-backup.md).

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Image pull times out or returns unauthorized | Verify Docker proxy settings, outbound network access, and registry credentials. |
| Container keeps restarting | Run `docker compose logs --tail=100 studio` to inspect database connectivity and YAML syntax. |
| Config unreadable or storage not writable | Confirm `./config.yml` is a file (not an auto-created directory) and run `sudo chown 1000:1000 config.yml storage`. |
| Page will not load or sign-in callback fails | Verify the URL includes `/main/`, `app.publicOrigin` matches the browser address, and your reverse proxy forwards WebSockets. |
