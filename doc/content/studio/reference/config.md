---
title: Configuration reference
metaDescription: Reference for Studio's config.yml schema and environment variable overrides covering app settings, databases, auth, mail, Web Push, storage, hosted previews, HTML sandboxing, and maintenance jobs.
---

Studio controls its public URL, database connection, encryption keys, notifications, file storage, sandboxed HTML attachment previews, and background maintenance policies through `config.yml` in the deployment directory and optional environment variables. Use this page as the authoritative reference for production deployment and troubleshooting.

## Configuration file and environment variables

Docker deployments mount `config.yml` from your host deployment directory to `/app/config.yml` inside the container. See [Deploy Studio](../setup/install.md) to extract the latest configuration template from the Studio image.

- **Merge into existing sections**: Add new keys under their matching top-level blocks rather than declaring duplicate keys in the same file.
- **No variable interpolation**: Values inside `config.yml` are literal strings—`${NAME}` syntax is not expanded. Inject sensitive credentials through protected environment variables or restrict read permissions on `config.yml`.
- **Applying changes**: Recreate the Studio container after modifying configuration (for example, with Docker Compose):

```bash
docker compose up -d --force-recreate studio
```

### Environment variable overrides

Supported environment variables injected by your deployment platform override their matching fields in `config.yml`. Fields without an environment variable mapping remain configured in `config.yml`. Note that Docker Compose's `.env` file only interpolates values inside the Compose file itself—pass variables into the container explicitly via `services.studio.environment` or `env_file`.

| Environment variable | Corresponding `config.yml` field or purpose |
| --- | --- |
| `APP_CONFIG_FILE` | Path to the config file (image default: `/app/config.yml`) |
| `APP_BASE_PATH` | Application mount path (image default: `/main`) |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Bind host and port (image default: `0.0.0.0` / `13000`) |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`, formatted as `2:<new-key>,1:<old-key>` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | `database.connections.main.*` primary database settings |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## Application and database

### Application URL, UI, and request protection

| Field | Description |
| --- | --- |
| `app.publicOrigin` | External browser origin without `/main` (such as `https://studio.example.com`); used for callbacks, email links, Web Push, and HTML preview framing policies |
| `app.sampleData` | Seed sample data during initial setup; set to `false` for clean production deployments |
| `client.app.title` | Application title shown in the UI; everything under `client` is sent to the browser, so never store secrets here |
| `client.app.defaultColorScheme` / `defaultTheme` | Default color scheme (`light` / `dark` / `system`) and theme preset when no browser preference is saved |
| `i18n.defaultLocale` | Default interface language (such as `zh-CN`); defaults to English when omitted |
| `api.bodyLimit` | Global API request body limit (such as `60mb`); disabled by default, though individual routes may enforce lower limits |
| `api.timeout` | API handler timeout (such as `30s`); disabled by default, and never interrupts an active streaming response |
| `api.rateLimit` | Rate limiting (`max` and `window`, e.g., `600` requests per `1m`; `/api/healthz` is exempt). Counted per process and client IP—account for shared proxy IPs behind a reverse proxy |
| `snowflake.workerId` | Unique integer worker ID per instance when running multiple Studio instances concurrently (defaults to `0`) |

### Database connection

**PostgreSQL** is recommended for production (disabling server-side JIT is recommended; see [Deploy Studio](../setup/install.md)). Quick local trials can use the template's default **SQLite**. Studio also supports **KingbaseES** (must run in PostgreSQL compatibility mode `DB_MODE=pg`, not Oracle mode, with `dialect: kingbase`), **Oracle** (`dialect: oracle` with `serviceName`), and **SQL Server** (`dialect: mssql`).

| Field | Description |
| --- | --- |
| `database.default` | Default connection name, typically `main` |
| `database.connections.main.dialect` | Database dialect: `postgres`, `sqlite`, `kingbase`, `oracle`, or `mssql` |
| `database.connections.main` | Connection parameters per dialect: `host`, `port`, `database`, `schema`, `username`, `password`, and `ssl` |
| `database.connections.main.schemaManagement` | Must remain `managed` for Studio's primary database |
| `database.connections.main.migrations.autoRun` | Set to `true` to run database migrations automatically on startup |
| `database.connections.main.seeds.autoRun` | Set to `true` to run initial database seeds automatically on startup |

### Master encryption keys and rotation

| Field | Description |
| --- | --- |
| `secrets.keys` | List of `{ version, key }` entries ordered by version descending; the first entry is the active primary key used for new encryption and session derivation, while older entries decrypt existing records |

Generate a 64-character hex key with `openssl rand -hex 32`. Always back up the full `secrets.keys` list—losing keys makes encrypted Git credentials, runtime variables, and push subscriptions unrecoverable.

**To rotate keys**: prepend a new key with a higher version number to `secrets.keys` while keeping older keys below it, run `pnpm nocobase secrets rotate` to re-encrypt historical ciphertext, and remove old keys only after rotation completes. Note that changing the active primary key invalidates all active sign-in sessions, requiring members to sign in again.

## Authentication, email, and push

| Field | Description |
| --- | --- |
| `users.initialAdmin` | Initial administrator `username`, `email`, and `password`; applied only when the users table is empty—later edits do not reset existing accounts |
| `users.invitations.mailer` | Mailer name for invitation emails; falls back to `mailers.default` when omitted |
| `auth.emailAndPassword` | Set `enabled: true` for email/password sign-in; for team deployments, set `disableSignUp: true` and `autoSignIn: false` |
| `auth.passwordReset` | Set `enabled: true` for password recovery, with optional `mailer`; requires `app.publicOrigin` and a working `mailers` entry |
| `auth.session.storeSessionInDatabase` | Set to `true` to persist sign-in sessions in the database |
| `mailers.default` / `mailers.<name>` | Configure SMTP (`provider: smtp`, `host`, `port`, `secure`, `auth.user`, `auth.pass`, `from`) or Resend (`provider: resend`, `apiKey`, `from`) |
| `notification.channels` | Declare notification channels: built-in `type: in-app`, plus optional `type: email`, `feishu-webhook`, and `dingtalk-webhook`. Configuring `mailers` alone does not create an email notification channel |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | 32-byte P-256 VAPID private key, operations contact (`mailto:` or `https://`), and optional HTTP/HTTPS/SOCKS5 proxy for Web Push |

For complete runnable SMTP, Resend, and Web Push examples and verification steps, see [Notifications](../admin/notifications.md).

<span id="previews-and-release-artifacts"></span>

## File storage and hosted environments

### File and artifact storage

| Field | Description |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | Default upload disk (defaults to `local`) and disk drivers (`fs`, `s3`, `oss`) |
| `drive.disks.<name>.maxFileSizeMb` | Per-disk single-file upload limit in MiB (positive integer; defaults to `20`), applied to task, comment, and conversation attachments |
| `agents.skills.disk` | Disk storing skill files (defaults to `drive.default`); copy `skills/blobs/` manually before switching disks |
| `releases.artifact` | Storage for release build artifacts (defaults to `/app/storage/releases/artifacts`, independent of `drive.default`); supports referencing private `fs` or `s3` disks |
| `releases.maxArtifactSizeMB` | Maximum size of a single release build artifact in MiB (defaults to `256`) |

See [Storage configuration](storage.md) for driver examples and object storage migration steps.

### Previews and hosted environments

| Field | Description |
| --- | --- |
| `releases.host.enabled` | Enable the local hosted preview service |
| `releases.host.memoryBudget` | Admission and cold-start memory budget: `targetRatio` (default `0.85`), `appMemoryMb` (default `320`), `reserveMb` (default `0`); `restartHeapRatio` controls proactive recycling (default `0.7`) |
| `releases.host.artifactRead` | Artifact download timeouts: `idleTimeoutMs` (default `60000` ms) and `timeoutMs` (default `600000` ms) |
| `releases.host.artifactWorker.timeoutMs` | Timeout for archive verification and extraction workers (default `120000` ms) |
| `releases.host.maxActiveApps` | Optional cap on concurrently running apps (still bounded by memory budget) |
| `releases.host.launchPrefix` | Command prefix for preview processes, e.g., switching to an isolated OS user that cannot read Studio's config files |
| `releases.docker` | Set `enabled: true` for Docker-hosted environments when you need fixed ingress ports and container isolation |
| `studio.releases.previewPublicUrl` | Dedicated domain template for preview apps, such as `https://studio-preview.example.com/{appId}/` |
| `studio.releases.previewEnvironment` | Set to `false` to skip auto-creating the default preview environment on initialization |

For operational practices covering hosted previews and Docker environments, see [Hosted environments](../admin/environments.md).

<span id="html-file-previews"></span>

## Sandboxed HTML attachment previews

`.html` and `.htm` files uploaded to tasks, comments, conversations, or the knowledge base can be viewed online in both **Page** and **Source** views (files over 10 MB are download-only).

- **Default static fallback**: When `studio.htmlPreview.origin` is unset, Studio renders HTML in **static mode**—all scripts are disabled, only inline styles and `data:`/`blob:` media are allowed, and link navigation is blocked.
- **Dedicated sandbox origin for scripts**: To let interactive prototypes or HTML reports execute inline scripts safely while completely isolating Studio's sign-in cookies, local storage, and API access, assign a dedicated preview origin with a different hostname from `app.publicOrigin` (a separate root domain such as `https://preview.studio-usercontent.com` is recommended; a separate subdomain under the same root domain works only if no wildcard cookies are scoped to the parent domain):

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # Override via STUDIO_HTML_PREVIEW_ORIGIN
    ticketTtlSeconds: 300                            # Preview ticket lifetime in seconds (default: 300)
    allowExternalResources: false                    # Override via STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL
```

| Field | Default | Description |
| --- | --- | --- |
| `studio.htmlPreview.origin` | Empty (static fallback) | Dedicated sandbox preview origin (scheme, hostname, optional port); hostname must differ from `app.publicOrigin` |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | Lifetime in seconds for single-use signed preview tickets. **Open in new tab** and **Copy link** share Studio's file URL, re-issuing a ticket based on the viewer's permissions each time it is opened |
| `studio.htmlPreview.allowExternalResources` | `false` | When `true`, allows sandboxed pages to load external CDN scripts, stylesheets, images, fonts, and media over `https:`. Plain `http:` assets, network requests (`fetch`/XHR/WebSocket), and form submissions remain blocked |

### Reverse proxy requirements

Route the dedicated preview domain to the same Studio server process while following two rules:

1. **Preserve the original `Host` header** so Studio distinguishes preview requests from main-site traffic at the edge.
2. **Proxy the root path and all subpaths**—preview URLs are always served at root `GET /preview/<ticket>` without the `/main` prefix. On the preview hostname, Studio responds **only to `GET /preview/<ticket>`**; all other paths and WebSocket upgrade requests return `404` and never set cookies.

Nginx example (assuming Studio listens on `127.0.0.1:13000`):

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## Scheduled maintenance and background services

### Agent runs, dispatch, and Git overrides

| Field | Description |
| --- | --- |
| `studio.agents.queuedExpiryHours` | Expiration window for queued tasks (default `24` hours; `0` waits indefinitely) |
| `studio.agents.managerIdleMinutes` | Idle recovery threshold for the Lead Agent (default `15` minutes; `0` disables auto-recovery) |
| `studio.agents.managerIdleSweepMinutes` | Interval for checking idle Lead Agents (default `5` minutes; must be positive) |
| `agents.runs.retentionDays` | Retention period for completed run events and prompt snapshots (default `14` days; `0` retains indefinitely) |
| `agents.conversations.archivedRetentionDays` | Retention period for archived conversations (default `30` days; `0` retains indefinitely) |
| `studio.git.apiBaseUrls` | Override REST API base URLs per hostname for self-hosted Git platforms; omit when default paths work |

### Background jobs, realtime events, and logging

- **Internal background jobs (`jobs`)**: Defaults to a single-process in-memory backend (`memory`) synced with `storage/jobs` on startup and shutdown. Multi-instance deployments must switch to Redis (`jobs.default: redis`, configuring `adapter: redis`, connection details, and `namespace` under `jobs.backends.redis`, with Redis AOF/RDB persistence enabled and `maxmemory-policy` set to `noeviction`).
- **Realtime event broadcast (`realtime`)**: Defaults to in-process broadcasting for single instances. Multi-instance deployments must configure `realtime.broker` (`adapter: redis`) sharing the same `namespace` across all instances.
- **Server logging (`logging`)**: Controls log persistence and diagnostic export scope via `logging.level` (default `info`), `logging.file` (`enabled: true`, `retentionDays: 7`, `maxFileSizeMB: 10`, `maxTotalSizeMB: 500`), `logging.loggers.request.file.name` (default `request`), and `logging.console` (`enabled`, `pretty`). See [Diagnostic logs](../admin/logs.md) for log export and redaction details.
