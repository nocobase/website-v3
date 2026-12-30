---
title: Deployment
metaDescription: "Master NocoBase 3's production runtime contract (standalone vs. embedded entries, health checks, graceful shutdown, HTML injection, PM2 pitfall), Enterprise stateless clusters, and multi-app hosting control planes."
---

This page explains NocoBase 3's production runtime contract from a developer and architect perspective: single-instance Community runtime behavior, Enterprise stateless multi-instance clustering, and open-source plus Enterprise multi-app hosting. For infrastructure setup, reverse proxies, Docker Compose, PM2, and Kubernetes runbooks, see [Deployment overview](../../manual/operations/deployment/overview.md) and [Cluster overview](../../manual/operations/cluster/overview.md).

## Production runtime and single-instance deployment contract

The `dist/` directory built by `pnpm build` supports both standalone process execution and embedded hosting under a consistent runtime lifecycle contract.

### standalone vs. embedded entries and health checks

`dist/package.json` exposes three entry points under `exports`: `.` and `./embedded` point to `dist/server/embedded.js`, while `./standalone` points to `dist/server/standalone.js`.

| Entry point | Export & trigger | Use case |
| --- | --- | --- |
| `dist/server/standalone.js` | Compiled from `server/standalone.ts` (`defineStandaloneServer()`), automatically calling `startServer()` only when `if (import.meta.main)` is true | Direct `node dist/server/standalone.js`, Docker containers, PM2 |
| `dist/server/embedded.js` | Exports `createServer(scope)` without binding its own port | Hosted and routed on demand by `@nocobase/app-host` |

The built-in health endpoint `GET <APP_BASE_PATH>/api/healthz` follows a fixed contract:

- Unauthenticated, exempt from rate limiting and standard `info` request logging.
- Returns a flat JSON payload (**not** wrapped inside `{ data: ... }`):

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### Graceful shutdown, startup signal guards, and restore locks

- **Drain and timeout budgets**: Production servers default to `30_000` ms HTTP drain, a `35_000` ms hard force-exit safety timer, and `600_000` ms request timeout, bounded by `APP_SHUTDOWN_TIMEOUT_MS`.
- **Startup signal guard (`watchStartupShutdownSignals`)**: Traps `SIGINT` and `SIGTERM` while boot is still underway (for example during migrations or seeds) so database locks and connections release cleanly before exit. Set `NOCOBASE_STRICT_STARTUP=true` when orchestrators or CI should fail fast on startup errors.
- **Backup restore lock**: Backup and restore commands acquire a shared lock on `storage/.nocobase-backup/application.sqlite`. Starting the server while a restore is active fails with `RESTORE_IN_PROGRESS` rather than serving partial data.

### Runtime HTML injection, environment variables, and the PM2 pitfall

When serving the SPA HTML, `runtime-html.ts` rewrites `./` relative asset paths to `publicBasePath` and injects live `client.app` branding (`title`, `favicon`, `og:image` resolved with `APP_PUBLIC_ORIGIN`), `<html lang>`, and `<script id="nocobase-runtime-config">`.

Common production environment variables (see [Server configuration](server/configuration.md) for the full layering model):

| Variable | Default & role |
| --- | --- |
| `APP_BASE_PATH` | Public mount path prefix (for example `/` or `/main`) |
| `APP_CONFIG_FILE` | Path to production config YAML (such as `/app/config.yml`) |
| `APP_STORAGE_DIR` | Local working/storage directory (ephemeral per replica in clusters) |
| `APP_PUBLIC_ORIGIN` | External public origin (`https://app.example.com`) for auth callbacks, origin checks, and absolute links |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Bind host and port (runtime default `127.0.0.1:13000`; Dockerfile defaults to `0.0.0.0:13000`) |
| `APP_SHUTDOWN_TIMEOUT_MS` | Graceful shutdown budget in milliseconds |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | Database connection, session secret, and manual worker ID overrides |

> **Critical PM2 startup pitfall**: `dist/server/standalone.js` relies on `if (import.meta.main)` to start listening. If `ecosystem.config.js` points `script` directly at `./dist/server/standalone.js` under PM2's JS wrapper, `import.meta.main` evaluates to `false` and the process silently exits in a restart loop. Always invoke `node` as `script` with `interpreter: 'none'`:

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Docker image execution and bundled backup tools

The template `Dockerfile` builds on `node:24.15.0-bookworm-slim`, runs as non-root `USER node`, prepares `/app/storage` and `/app/backups`, and defines a built-in `HEALTHCHECK` against `<APP_BASE_PATH>/api/healthz`. It also bundles PostgreSQL 17 client tools (`pg_dump`, `pg_restore`, `psql`), MySQL 8.4 (`mysql`, `mysqldump`), `mariadb-dump`, and `pigz` so `node dist/cli/index.js backup ...` works directly inside the container.

## Enterprise stateless multi-instance clusters

Running multiple replicas behind a load balancer requires removing in-process state and backing every cross-instance subsystem with shared infrastructure.

### Assessing local dependencies with Cluster readiness

The Enterprise template preinstalls and enables `@nocobase/app-plugin-cluster-readiness` (`preinstall-and-enable`). Administrators can inspect readiness in **System settings > System > Cluster readiness** (`/settings/distributed`, `pageAccess('settings.distributed')`, ejectable units `distributedStatus` and `distributedGetStatus`) or via `GET /api/distributed/status` (requires `actionAccess('cluster.readiness', 'read')`, `scopedKeys: true`, `Cache-Control: no-store`).

The readiness report classifies every registered service as `sharing: 'local' | 'shared' | 'unknown'`, flagging local-only backends as well as undeclared services (`sharing: 'unknown'` reports `service.undeclared`). There is no top-level `distributed:` block in `config.yml`; readiness inspects live service registrations directly.

### Enabling distributed backend plugins and shared storage

Before scaling beyond one replica, satisfy four shared-infrastructure prerequisites:

1. **Shared server database with auto-migrations off**: Point all replicas at one PostgreSQL, MySQL, or MariaDB database (see [Connections and dialects](database/connections-and-dialects.md)) and set `database.connections.main.migrations.autoRun: false` and `seeds.autoRun: false` in production config, running `node dist/cli/index.js db apply` once per release.
2. **Shared file storage**: Configure object storage or a shared filesystem for every file collection, checking tables that explicitly pin a disk name (see [File storage](server/file-storage.md)).
3. **Aligned secrets, config store, and session store**: Share identical `secrets.keys`, auth secrets, `APP_PUBLIC_ORIGIN`, and `APP_BASE_PATH` across replicas. Back the runtime config store with a shared server database (cross-replica config sync currently relies on ~30-second DB polling; no shared notifier adapter ships yet). If your app uses `@nocobase/session` directly, `session.stores.redis` is **built into open-source Community** (independent of the Caching plugin) and needs no commercial plugin.
4. **Register Enterprise distributed backend plugins**: The seven distributed backend plugins ship in the Enterprise template as `preinstall-only` (already in `devDependencies`). Enable what you need via `pnpm nocobase plugin register <package>`:

| Enterprise plugin | Replaces local backend | Reference |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | In-memory cache (auth state, app caching) | [Cache](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | In-process locks and mutual exclusion | [Concurrency](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | In-process background jobs & schedules (BullMQ) | [Jobs](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | General queue backend (BullMQ) | [Queues](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | Single-node WebSocket rooms and fan-out | [Realtime](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | In-process event bus and cross-node messaging | [Message broker](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | Manual `SNOWFLAKE_WORKER_ID` assignment | [ID generator](server/id-generator.md) |

### Topology and configuration rules for Redis and RabbitMQ adapters

Each distributed adapter validates its configuration strictly at startup:

- **`realtime-redis`**: **Standalone Redis only** — rejects `sentinels` and `cluster`, rejects legacy `realtime.adapter` / `realtime.redis` keys, forbids `realtime.broker.namespace`, and rejects overrides to five internal safety flags.
- **`caching-redis`**: Strict key whitelist allowing only `host`, `port`, `db`, `username`, and `password` (**no `url` or `tls`**); `keyPrefix` is required.
- **`concurrency-redis`**: Standalone Redis only (`host`, `port`, `db`, `username`, `password`, `tls`, `connectTimeout`, `commandTimeout` — no `url`, Cluster, or Sentinel); `namespace` is required.
- **`jobs-redis` and `queue-redis`**: BullMQ Redis connection; review explicit module overrides (`scheduler.jobs`, `notification.jobs`, `mail.jobs`, `knowledge.jobs`) so none stay pinned to a local executor.
- **`message-broker-rabbitmq`**: Strict discriminated union — configure either `{ url, tls? }` OR `{ host, port, username, password, vhost, ... }`, never both. When `maxAttempts > 1`, **`retry` routing is mandatory**. `queue`, `retry.queue`, and `deadLetter.queue` must have distinct names. Exchanges and queues are never auto-created by the adapter. Use `rabbitmqPasswordEnvironment()` for environment variable binding.

### Automatic Snowflake worker IDs, pre-creating tables, and release permissions

In autoscaling clusters, `@nocobase/app-plugin-snowflake-worker` leases unique Snowflake worker IDs from the shared database automatically instead of managing per-replica `SNOWFLAKE_WORKER_ID` values:

- **Pre-create the lease table before boot**: Because production clusters set `migrations.autoRun: false`, run the CLI prepare step before launching replicas so the worker lease table exists:

```bash
node dist/cli/index.js snowflake-worker prepare   # Create worker lease table before startup
node dist/cli/index.js snowflake-worker list      # List active leases
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **Subsets and release policies**: Restrict allocatable IDs via `workerIds`; `releasePolicy` supports `manual` (default) or `heartbeat-timeout` (requires a timeout of at least `86400` seconds to protect against clock drift and long pauses).
- **Release API permissions**: `POST /api/snowflakeWorker/workers/:workerId/release` is marked `risk: 'high'` (**not** `humanOnly`; it accepts `{ scopedKeys: true }` API keys and run tokens) and requires **both** `cluster.readiness/read` and `snowflakeWorker/release`. Passing `apply: false` previews the release; `Idempotency-Key` is required only when `apply: true`.

## Multi-app hosting and platform control plane overview

Beyond scaling a single application horizontally, NocoBase 3 provides both open-source hosting primitives and Enterprise platform plugins for operating multiple independent applications together.

### Open-source App Host and Docker hosting backend

- **`@nocobase/app-host`**: Open-source multi-app host supporting `APP_HOST_MODE=standalone` and `managed`. It loads applications through the `dist/server/embedded.js` contract, serves `/__health`, `/__live`, and `/__ready` probes, manages cold activation and idle eviction, and supports `trustedApps` calls. See [App Host](../framework/app-host.md).
- **`@nocobase/app-host-docker`**: Docker container hosting backend using the `nb-` container prefix, internal port `13000`, and standard mounts at `/app/storage`, `/app/config.yml`, and `/app/backups`.

### Enterprise deployment, multi-app plugins, and capability presets

Enterprise layers full control-plane plugins onto the host and enables them via `pnpm run app:enable <preset>` (`multi-app`, `sub-app`, `multi-portal`, `tenant`, and combinations):

- **`@nocobase/app-plugin-deployment`**: Application package catalog, immutable version builds, local/remote Daemon nodes, instance lifecycle controls, backups, and online moves.
- **`@nocobase/app-plugin-multi-app`**: User-facing **My apps** workspace (`/multiApp/myApps`) and native SSO across independently deployed main and child applications.

See [Multi-app management](../../manual/platform/multi-app.md) for platform architecture and operations.

## Related documentation

- Build relocatable `dist/` artifacts, retarget native addons, and package Docker images: [Build](build.md)
- Multi-app hosting engine, cold activation, and embedded runtime contract: [App Host architecture](../framework/app-host.md)
- Step-by-step operator guides for single-instance and cluster deployments: [Manual › Production deployment overview](../../manual/operations/deployment/overview.md), [Manual › Cluster deployment overview](../../manual/operations/cluster/overview.md)
- Enterprise Multi-app platform setup and unified SSO management: [Manual › Multi-app](../../manual/platform/multi-app.md)
