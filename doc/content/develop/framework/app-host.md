---
title: App Host architecture
metaDescription: Deep dive into NocoBase 3's standalone vs embedded host contract (AppScope and AppInstance), App Host storage layout and standalone/managed modes, on-demand activation and memory budgeting, the Docker backend, and the Enterprise remote node daemon.
---

NocoBase 3 decouples the business `Application` from network listeners and process management. The same compiled release runs without code changes as a standalone single-app process, embedded inside a multi-app `@nocobase/app-host` process, isolated in per-app Docker containers, or orchestrated across remote servers via App Daemon.

This page covers the standalone and embedded host contract, App Host storage separation and operating modes, on-demand activation and memory budgeting, the Docker activation backend, and the Enterprise remote node daemon. For internal application startup stages, see [Startup lifecycle](startup-lifecycle.md). For practical single-app and multi-app deployment guides, see [Deployment](../app/deployment.md).

## Standalone vs embedded host contract

Separating HTTP/WebSocket dispatch and lifecycle hooks into `AppInstance` and `AppScope` keeps application code independent of port binding and hosting topology.

### The AppInstance and AppScope boundary

The default application template ships two server entrypoints sharing the same `server/runtime.ts` and `server/app.ts`:

- **Standalone entrypoint (`server/standalone.ts`)**: calls `defineStandaloneServer({ rootDir, appRuntime, createServer })` from `@nocobase/app-server/node`. It constructs a standalone `AppScope`, wraps the application with `createPublicBasePathAdapter()` (plus an optional listener-level `proxy`), starts the Node HTTP/WebSocket listener, and wires shutdown signals.
- **Embedded entrypoint (`server/embedded.ts`)**: exports `createServer(scope)`, which runs `resolveAppRuntime(appRuntime, scope)` → `createApp(runtime)` → `startApplicationInScope(scope, app)`. `startApplicationInScope()` binds `app.shutdown()` to `scope.registerDisposer('application', onceAsync(() => app.shutdown()))` before calling `app.start()`.

Both contracts live in `@nocobase/app-server/runtime` (App Host imports only these types and never loads `@nocobase/app-server` runtime code):

| Contract | Owner | Key members and responsibilities |
| --- | --- | --- |
| `AppInstance` | Application (`Application` implements it directly) | `fetch` (`ApplicationFetchHandler`), `config` (`AppConfigAccessor`), optional `websocket` (`AppWebSocketHandler`, shared via `@nocobase/app-websocket`) |
| `AppScope` | Supplied by Host | `id`, `basePath`, `mode` (`'embedded' \| 'standalone'`); lifecycle hooks `signal` (`AbortSignal`), `onBeforeDestroy()`, and `registerDisposer(name, dispose)`; `paths`, `env`, `configPath`, `managedConfig`, `logging`, and `restartOrchestrator` |

When a scope is destroyed, `AppScopeLifecycle` aborts `signal`, runs `onBeforeDestroy` handlers, and executes registered disposers in **reverse registration order**. Embedded apps receive an explicit `env` map (empty by default) and never read working-directory `.env` files. Single-node in-process Hosts populate `restartOrchestrator` so an app can request its own restart after answering the triggering request.

### Narrow route ownership and prefix stripping

App Host requires `dist/server/embedded.js` for discovery and keeps route ownership intentionally narrow:

```text
/<app>/assets/*  →  dist/client/assets/*   (optional static fallback; offloadable to Nginx, CDN, or object storage)
/<app>/*         →  dist/server/embedded.js (prefix /<app> stripped before dispatching to the embedded runtime)
```

After prefix stripping, `/demo/api/info` reaches the embedded app as `/api/info`, and `ws://<host>/demo/ws` reaches it as `/ws`. Notably, `dist/client/index.html` is **not** a Host fallback artifact: the embedded runtime owns SPA HTML, SSR, redirects, and authentication callbacks. Under managed hosting, a deployment spec may also declare `HostDeploymentSpec.hostname` to route a dedicated subdomain directly to `/` inside the app.

## App Host storage layout and operating modes

`@nocobase/app-host` separates immutable release code, persistent application data, and control-plane journals across distinct directories and supports both standalone and managed execution modes.

### Four-directory storage isolation and artifact verification

App Host divides disk state into four directories with independent lifecycles:

```text
storage/
  apps/artifacts/              Immutable .tar.gz release archives (local FS or S3 Drive)
  apps/revisions/<appId>/<sha256>/  Content-addressed immutable expanded code (retains newest 3 revisions)
  apps/volumes/<appId>/        Persistent configs (configs/), writable storage/, app logs, and backups/
control/                       Managed operation journal (operations/<scopeId>/) and persisted capacity policy
```

Storage and archive handling enforce strict isolation and failure bounds:

- **Immutable revisions and fast rollback**: managed deployments verify each archive's SHA-256 checksum, expand it into `apps/revisions/<appId>/<sha256>`, write an installed marker, and atomically record `<appId>/.active-revision`. Each running instance stays pinned to its launch revision while draining; after a replacement succeeds, the Host keeps the three most recently used revisions for fast rollback and prunes older revisions in the background.
- **Volume and log separation**: hosted app runtime logs write to `storage/apps/volumes/<appId>/storage/logs/app.<UTC-date>.<part>.log`. In-process backups live under `<appVolumesDir>/<appId>/backups/`, outside `storage/` so backups never nest earlier archives.
- **Archive verification and timeouts**: every archive is listed before extraction and rejected if it contains symlinks, special files, absolute paths, `..` traversal, or entries under `.nocobase-artifact.json`. Hashing and extraction run serially in a single worker with a 120-second deadline (`host.artifactWorker.timeoutMs`). Remote artifact reads enforce a 60-second idle timeout (`host.artifactRead.idleTimeoutMs`) and a 10-minute total timeout (`host.artifactRead.timeoutMs`), retrying once on read timeout.

### Standalone mode vs managed mode

Host mode is set once at startup via `APP_HOST_MODE` (or `host.mode`) and never changes during the process lifetime. A managed Host never falls back to standalone directory scanning if its controller disconnects:

- **Standalone mode (`APP_HOST_MODE=standalone`, default)**: discovers local apps under `appRevisionsDir` (via `<appId>/.active-revision` or a direct `<appId>/` package) and starts each app lazily on its first request.
- **Managed mode (`APP_HOST_MODE=managed`)**: driven by a control plane (such as Release Management or Hub) over an authenticated Node IPC channel (`HostManagementService` via `AppHostSupervisor`). Its HTTP listener exposes only minimal liveness and readiness probes with no management endpoints. If a managed child exits unexpectedly, the supervisor restarts it with bounded exponential backoff and replays its last accepted deployment set.

Core managed control-plane capabilities include:

| Capability | Mechanism |
| --- | --- |
| **`HostScope` isolation** | Deployment sets and specs bind to a `scope` (`id`, `backend?`, `backendConfig?`, `secret?`), each maintaining its own revision; cross-scope edits fail with `APP_OWNED_BY_OTHER_SCOPE` and credentials never enter app definitions |
| **Idempotent `operationId` and journal** | Deployments, backups, and restores run at most once per `operationId` within a scope, recording `running`, `succeeded`, `failed`, or `interrupted` under `control/operations/<scopeId>/` (30-day retention, up to 500 per scope) |
| **Fast `restoreDeploymentSet`** | Re-registers locally installed revisions without re-downloading or extracting archives; passing `partial: true` (when `capabilities.partialRestore` is advertised) returns per-entry `rejected` details without disturbing healthy apps |
| **Live `publishAppConfig`** | Enabled when `capabilities.configPublish` is `2`. Serialized per app, preflight-checked in `preflight/` via `config.preview()` (returning redacted `CONFIG_INVALID` issues), supporting `mode: 'live-only'` (rejects restart-requiring edits with `CONFIG_REQUIRES_RESTART`) and `mode: 'any'` (default). Keeps the newest 3 `.bak.<revision>` backups, updates `config-published.json`, and rolls back automatically on reload failure (`CONFIG_PUBLISH_FAILED` / `CONFIG_ROLLBACK_FAILED`); see [Configuration loading](configuration-loading.md) |
| **Host-orchestrated backups** | `createBackup`, `restoreBackup`, `deleteBackup`, and `removeDeploymentKeepingBackups` execute the app's own `@nocobase/app-cli` `backup` commands (`create`, `verify`, `inspect`, `restore`). Restore verifies completeness, artifact digest, and `configSha256` before stopping the app and records `checkpoint: 'restored'` for crash-safe retries. Supports `filesOnly: true` (`--files-only`) for apps whose external databases remain in place |

## On-demand activation, lifecycle states, and memory budgeting

To pack dozens of intermittently accessed apps safely onto bounded host memory, App Host governs activation, idle teardown, dormancy, and memory admission through one state machine.

### Four lifecycle states and cold-start behavior

Every registered app moves across four lifecycle states driven by requests and the periodic eviction loop (`evictionIntervalMs`, default 60 seconds):

```text
  [dormant] ── first request (re-expand archive) ──▶ [starting] ── ready ──▶ [running]
      ▲                                                  ▲                       │
      │ after dormantAfterMs (managed only)              │ first request         │ after idleStopMs
      └───────────────── [stopped] ◀─────────────────────┴───────────────────────┘
```

- **`running` / `starting`**: active runtime or activating. In-flight HTTP requests, open WebSocket connections, `activation: 'eager'`, and explicit `idleTtlMs: 0` exempt an app from idle stop.
- **`stopped`**: no runtime in memory, while expanded revision files stay on disk. Controlled by `idleStopMs` (`resourcePolicy.idleTtlMs`, defaulting to the Host-wide 5 minutes) measured from last valid access.
- **`dormant` (managed Host only)**: stops the runtime and deletes expanded revisions under `apps/revisions/<appId>/` while keeping the definition, configuration, and data volume. Driven by `dormantAfterMs` and persisted in `.lifecycle.json` across Host restarts. Static asset requests to a dormant app materialize files without starting the runtime.

Cold-start UX and storm prevention behave as follows:

- **Differentiated cold-start waits**: while an app activates, browser page navigations (`GET`/`HEAD`, `Accept: text/html`, `Sec-Fetch-Mode: navigate`) wait `activationHoldMs` (default 1.5 s) before receiving a lightweight 503 starting page that refreshes every 2 seconds. API calls and WebSocket upgrades wait `activationWaitMs` (default 60 s) before receiving `503` with `code: 'APP_STARTING'` and `Retry-After`. Failed activations answer with an error page or `APP_START_FAILED` for 10 seconds before retrying.
- **Rejected-wake guard**: HTTP and WebSocket responses returning `401` or `403` never refresh recent access. Once an app stops for idleness, repeated background calls carrying `Authorization` or `X-API-Key` that match a prior rejection receive `503` with `Retry-After` rather than repeatedly waking the app. The Host stores at most 1024 SHA-256 fingerprints in memory (no raw credentials, cookie-only and credential-free forms excluded, cleared on restart, never acting as an auth cache).

### Memory-budget admission, capacity eviction, and graceful rotation

In-process cold starts execute **serially** and sample live memory before loading code, governed by `host.memoryBudget`:

| Option | Default | Purpose |
| --- | --- | --- |
| `targetRatio` | `0.7` | V8 heap ceiling: requires `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | Startup headroom budgeted per cold start (MiB) |
| `reserveMb` | `0` | Extra OS/process reserve: requires `availableMemory >= appMemoryMb + reserveMb` (cgroup-aware `process.availableMemory()` plus Linux `MemAvailable`) |
| `rssBudgetMb` | `0` | Optional separate process RSS ceiling (`rss + appMemoryMb <= rssBudgetMb` when non-zero) |
| `startupTimeoutMs` | `120000` | Timeout per cold start (ms) |
| `maxPendingStarts` | `32` | Limit on running plus queued cold starts |
| `maxActiveApps` | unset | Optional manual cap on concurrent running/starting apps |

These checks are independent, and admission never forces GC. Managed status exposes `counters.startCapacity` (`availableMemoryBytes` and `reason`: `'maxActiveApps'`, `'memory'`, or `null`) for one additional cold start.

When capacity is reached, the Host applies two layers of recovery:

1. **Safe idle eviction (`host.evictIdleOnCapacity`, default `true`)**: attempts to stop the least-recently-accessed safe idle app (excluding apps accessed within the last minute, apps with active requests or open WebSockets, starting apps, and resident apps). If none is safe or capacity remains insufficient, activation fails with `503 APP_CAPACITY_EXCEEDED` and `Retry-After`. Managed Hosts support live updates via `setCapacityPolicy({ evictIdleOnCapacity })`, persisted in `controlDir`.
2. **Graceful Host rotation (`prepareRotation`)**: because Node.js cannot unload imported ESM/CJS modules when an in-process app stops, module memory accumulates across churn. Status counters (`activations`, `idleStops`, `dormancies`, `materializations`, `startupTimeouts`, and inactive loaded revision count) let a controller detect sustained pressure (3 samples at least 10 seconds apart showing both a memory refusal and an inactive loaded revision), pause new revision loads, and call `prepareRotation`. The listener leases ingress synchronously before any `await`, drains active responses up to `drainTimeoutMs` (such as 30 s) while rejecting new ingress with `503` and `Retry-After`, and after restart recovers apps via scoped partial restore with `rotationRecovery: true` (rate-limited to at most 2 rotations per hour, at least 15 minutes apart).

## Docker activation backend

`@nocobase/app-host-docker` provides an `external-service` activation backend (`docker`) that runs each app in its own container while preserving App Host's unified deployment, on-demand start, idle stop, dormancy, and backup lifecycle.

### Credential isolation, container networking, and start-first switching

Because this backend holds Docker Engine credentials, it **never shares a Host process with untrusted in-process app code** (`createAppHost` rejects that combination unless `trustedApps` explicitly trusts every in-process app). Production deployments run it in its own process via `app-host-docker` (`@nocobase/app-host-docker/cli`).

The backend enforces strict container defaults and isolation:

- **Built-in conventions**: `nb-` container name prefix, shared `nb-apps` network, container port `13000`, persistent storage mounted at `/app/storage`, deployment config copied to `/app/config.yml`, 3 unused release images retained per app, and a 30-second stop/drain timeout.
- **Security hardening**: app containers never mount the Docker socket, drop all Linux capabilities, run with `no-new-privileges`, and receive only `NODE_ENV` and required `APP_*` variables. Scope pull credentials (`HostScope.secret.registryAuth`) are bound per scope and never enter definitions or files on disk.
- **Container reachability**: when the Host runs directly on the Docker host, containers publish only on `127.0.0.1` with ephemeral ports; when the Host itself runs in a container on the same Engine, it joins `nb-apps` and dials container addresses directly.
- **Start-first zero-gap switching (`replacement: 'start-first'`)**:
  1. Pull the prebuilt platform image by digest (`HostDeploymentSpec.images`, tagged `nb-<app>:d-<12-hex>`); the backend never builds images on the Host.
  2. Create a new container beside the running one and copy the configuration file in before every start.
  3. Wait for the Docker health check on `<basePath>/api/healthz` (up to 180 s, polled at `pollIntervalMs: 1000`) and verify Host reachability (`reachTimeoutMs: 15000`).
  4. Switch registry traffic atomically to the new container, then drain and remove the previous container.

### Host as unified ingress, container adoption, and one-off backups

No separate router container is required: the Docker Host itself acts as the streaming HTTP and WebSocket ingress proxy:

- **Unified on-demand lifecycle**: path addresses (`/<appId>/...`) and subdomain addresses (`hostname`) both proxy through the Host, preserving lazy start, idle stop (container stopped and retained for fast restart), and dormancy (container removed while storage volume and images remain).
- **Adoption across Host restarts**: on Host shutdown, containers remain running (`detach` with `unless-stopped`), and the next Host adopts healthy running containers (`inspect`) by deterministic naming without restarting them.
- **One-off container backups**: `createBackup`, `restoreBackup`, and `deleteBackup` run `node dist/cli/index.js backup ...` inside a one-off container of the app's release image mounting `/app/storage` and a dedicated `nb-<app>-backups` volume at `/app/backups`, removing the container on exit. Backup deletion runs with only the backups volume mounted and no network access.

## Enterprise remote node daemon

For multi-node Enterprise deployments, `@nocobase/app-daemon` manages one managed in-process App Host per remote Linux or macOS server (Node.js 24+), letting Main orchestrate child apps and tenant instances across machines.

### Node management, exclusive volume locking, and metrics reporting

App Daemon keeps its state under `~/.nocobase-daemon` (overridable via `NOCOBASE_DAEMON_HOME`):

- **One-time enrollment and address separation**: the installer generated by Main verifies the archive SHA-256, writes `config.yml`, and enrolls using a one-time token (never persisted to disk) to obtain a 12-character Nano ID. Local listener settings (`node.appHost.listen` / `port`) stay separate from `node.addresses.internal` and `node.addresses.public`, and management traffic flows over authenticated HTTPS/WSS via `@nocobase/app-daemon-protocol`.
- **Exclusive volume lock**: the Host child holds an exclusive lock on its volume until exit. After a crash, the next child waits up to 30 seconds for the lock (and up to 45 seconds for the operation log) before failing with `HOST_START_FAILED`, preventing concurrent processes from corrupting storage.
- **Live telemetry, storage, and backups**:
  - **Machine resource reporting**: reports `cpuPercent`, cgroup-aware `memory.totalBytes` / `availableBytes`, `loadAverage`, and `disk` usage for `node.appHost.directory` every minute over the management WebSocket.
  - **Instance storage reporting**: scans logical regular-file byte sizes under `volumes/<instanceId>/storage` (skipping symlinks) on connect and every 5 minutes, covering local databases, uploads, and logs.
  - **Instance backups and capacity policy**: probes database client tools (`pg_dump`/`pg_restore`/`psql`, `mysqldump`/`mysql`, `mariadb-dump`/`mariadb`) on PATH at connect time and transfers archives using Main's origin plus short-lived grants. Authorized callers can also update `evictIdleOnCapacity` live via `PUT /api/deployment/nodes/{id}/capacityPolicy`.

### Controlled automatic Host recycling and scheduled updates

To keep long-lived remote nodes healthy without operator toil, App Daemon adds two controlled maintenance workflows:

- **Controlled automatic Host recycling**: opt-in per node (off by default) and negotiated via the `x-nocobase-daemon-recycle: 1` header on the authenticated WebSocket upgrade. Private commands (`setRecyclePolicy`, `recycleHost`, `recoverHost`, `confirmRecovery`) bind tightly to node ID, Host generation, policy revision, and a monotonic sequence. The Daemon refuses rotation while writes or unconfirmed deployment results are outstanding; once accepted on disk, it completes draining and replacement even during a management outage, while management-only disconnects never interrupt serving tenants.
- **Scheduled automatic updates (`nocobase-daemon update`)**: checks Main on each connection. By default (`update.auto: cron`), updates run from 02:00 in the node's time zone with a stable 0–59 minute per-node jitter (also supporting `auto: off` and `auto: immediate`). The previous release is kept on disk; if the updated Host fails to start, the Daemon rolls back automatically and skips that faulty release until a newer release or manual `nocobase-daemon update` runs.

## Related documentation

- Startup sequence and lifecycle hooks across runtimes: [Startup lifecycle](startup-lifecycle.md)
- Five-layer configuration model, `config.preview()`, and live reload: [Configuration loading](configuration-loading.md)
- Release builds, environment variables, and standalone/container deployment: [Deployment](../app/deployment.md)
- Core packages and commercial plugin inventory: [Packages and plugins](../reference/packages-and-plugins.md)
- Multi-app platform architecture and runtime modes: [Multi-app architecture](../../manual/platform/multi-app.md)
- Enterprise multi-tenant isolation and remote node scheduling: [Multi-tenant overview](../../manual/platform/multi-tenant/overview.md)
