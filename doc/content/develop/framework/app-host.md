---
title: App Host architecture
metaDescription: "Deep dive into NocoBase 3's host decoupling contract (AppInstance and AppScope), four hosting models and isolation spectrum, host-safe coding guardrails, App Host storage layering and on-demand memory governance, the Docker container backend, and Enterprise remote node architecture."
---

NocoBase 3 completely decouples the business `Application` instance from network port listening and process supervision. Without changing a single line of code, the same `dist/` output produced by `pnpm build` can run as a standalone single process, embed inside the open-source multi-app host `@nocobase/app-host` for on-demand hosting, switch to the Docker container backend, or be orchestrated across Enterprise remote nodes from a central control plane.

> [!TIP]
> This page is for system architects and developers who want to understand multi-app hosting mechanics and host-safe coding constraints. For internal application startup order and scope disposal, see [Startup lifecycle](startup-lifecycle.md). For single-node production runtime and cluster deployment guides, see [Deployment](../app/deployment.md). For Enterprise multi-app and multi-tenant platform operations, see [Multi-app](../../manual/platform/multi-app.md) and [Multi-tenant overview](../../manual/platform/multi-tenant/overview.md).

## Host decoupling contract and four hosting models

Abstracting request entrypoints and host lifecycle hooks into two contracts — `AppInstance` and `AppScope` — lets application code focus purely on business runtime logic without coupling to port binding or hosting topology:

::figure app-host-architecture | NocoBase 3 host decoupling contract, four hosting models, and storage layering

### Four hosting models and the isolation spectrum

All four models run the exact same compiled artifact, forming a clear progression across isolation strength, cold-start latency, and per-machine density:

| Hosting model | Core package / entrypoint | Edition | Isolation level | Cold start and density | Best fit |
| --- | --- | --- | --- | --- | --- |
| **Standalone single process** | `server/standalone.ts` | Community | Dedicated OS process | Always resident (no cold start), one app per process | Standard single-app production, horizontal Docker / K8s replicas |
| **In-process multi-app Host** | `@nocobase/app-host` | Community | Cooperative in-process isolation (separate containers and data volumes, shared process and module cache) | Second-level cold start; high density with dozens to hundreds of low-traffic apps per machine | Internal multi-system hosting, trusted low-frequency or intermittently accessed apps |
| **Docker container backend** | `@nocobase/app-host-docker` | Community | Strong container-level isolation (separate processes and privilege boundaries) | Container-level cold start, moderate density | Untrusted apps, multi-tenant workloads, or strict resource and credential isolation |
| **Remote node daemon** | `@nocobase/app-daemon` | Enterprise extension | Cross-server physical / process isolation | Multi-node elastic scaling | Enterprise multi-app platforms and multi-tenant cross-host orchestration |

### Bidirectional `AppInstance` / `AppScope` contract and narrow routing

The default application template ships two server entrypoints sharing the same `server/runtime.ts` and `server/app.ts`:

- **Standalone process entrypoint (`server/standalone.ts`)**: builds its own `AppScope`, mounts the public base path (with optional listener-level `proxy`), starts the Node HTTP / WebSocket server, and listens for OS termination signals.
- **Embedded host entrypoint (`server/embedded.ts`)**: exports the standard factory `createServer(scope)`, executing `resolveAppRuntime()` → `createApp()` → `startApplicationInScope()` (binding `app.shutdown()` to the host scope disposer before starting the app).

Both core contracts are defined in `@nocobase/app-server/runtime` (App Host imports only their type declarations and never couples to business runtime implementations):

| Contract | Owner | Core members and responsibilities |
| --- | --- | --- |
| `AppInstance` | Application (implemented by `Application`) | Web Fetch handler `fetch`, config accessor `config`, optional realtime handler `websocket` (shared between host and app via `@nocobase/app-websocket`) |
| `AppScope` | Supplied by Host | `id`, `basePath`, `mode` (`'embedded' \| 'standalone'`); lifecycle hooks `signal`, `onBeforeDestroy()`, and `registerDisposer()`; `paths`, `env`, `configPath`, `managedConfig`, `logging`, and optional `restartOrchestrator` (injected only by single-node in-process Hosts) |

See [Startup lifecycle](startup-lifecycle.md) for the reverse-order teardown steps during scope destruction. App Host narrows hosted route ownership to exactly two rules:

- `/<app>/assets/*` serves `dist/client/assets/*` (optionally offloaded directly to Nginx, a CDN, or object storage);
- `/<app>/*` strips the `/<app>` prefix and dispatches to `dist/server/embedded.js` (an external `/demo/api/info` reaches the app as `/api/info`, and WebSocket paths strip the prefix identically; when a dedicated `hostname` is configured, requests under that domain arrive rooted at `/`).

Keep in mind: `dist/client/index.html` is **not** a static host fallback file. The SPA entry HTML requires dynamic runtime config injection and `publicBasePath` rewriting, and auth callbacks and redirects are also handled by `dist/server/embedded.js`.

### Host-safe coding guardrails for app and plugin developers

To write code that runs standalone and also embeds safely inside App Host (supporting cold starts, idle stops, live config updates, and graceful rotation), follow five guardrails:

1. **Never store business state or shared connections at module top level**: a single process runs multiple app instances (and even multiple revisions of the same app); isolate every service instance and connection pool inside `Application.container` instead of relying on module-level globals.
2. **Never assume the process stays resident forever**: hosted instances may be shut down at any time when idle and cold-started on the next request; persist any state that must survive across requests in the database or `paths.storageDir`.
3. **Never serve `dist/client/index.html` from static hosting**: only hashed `assets/` belong on a CDN; HTML entrypoints must always be served by the application server.
4. **Never rely on implicit `.env` reads in embedded mode**: the host does not load `.env` files from the working directory; environment variables are injected explicitly through `scope.env`.
5. **Wire every external resource into teardown hooks**: always release timers, queue consumers, subscriptions, and private connections inside `ServiceProvider.shutdown()` or `scope.registerDisposer()` so idle stops and host rotations never leak handles.

## Storage layering and two operating modes

`@nocobase/app-host` separates immutable code, mutable data volumes, and control-plane state into four directories with independent lifecycles (shown in the lower half of the architecture diagram above) and enforces strict archive safety checks:

- **Archive verification and safe extraction (`apps/artifacts/`)**: supports local filesystem or S3 object storage. Archives are scanned before extraction to reject symlinks, special files, absolute paths, `..` traversal, and reserved metadata paths; hashing and extraction run serially in a worker with idle and total timeouts plus automatic read retry.
- **Content-addressed revisions and instant rollback (`apps/revisions/`)**: archives are verified by SHA-256 and unpacked into `<appId>/<sha256>/`, switching the active version via an atomic `.active-revision` pointer. Running instances stay pinned to their launch revision directory unaffected by replacements; the 3 most recent revisions are retained for instant rollback while older revisions are pruned in the background.
- **Data volume and backup isolation (`apps/volumes/`)**: isolates configuration files, application `storage/`, and runtime logs per `<appId>/`. In-process `backups/` live outside `storage/` so backups never nest inside themselves, and remain intact even when an app goes dormant and drops its unpacked code.

The Host locks its operating mode at startup via `APP_HOST_MODE` (or `host.mode`) for the entire process lifetime; **a managed Host never silently falls back to local directory discovery if its control plane disconnects**:

- **Standalone mode (default)**: scans the local revisions directory to discover `<appId>` entries and lazily starts each app on its first request.
- **Managed mode**: built for platform control planes. Its HTTP port keeps only minimal liveness and readiness probes with no management APIs; all orchestration commands flow over an authenticated Node IPC channel established by `AppHostSupervisor`, which automatically restarts crashed child processes with exponential backoff and replays the latest deployment set.

Managed mode provides five core control-plane capabilities:

| Control-plane capability | Core mechanism |
| --- | --- |
| **`HostScope` isolation** | Deployment sets and specs bind to an isolated scope; cross-scope operations are rejected outright, and pull credentials are never written to app definitions or disk |
| **Idempotent `operationId` and journal** | Deployments, backups, and restores within a scope run at most once per `operationId`, persisting results under `control/` so status stays queryable across restarts |
| **Incremental and partial recovery** | Rebuilds the registry from locally installed revisions on startup without re-downloading or re-extracting archives; supports partial recovery to isolate single bad entries without breaking healthy apps |
| **Online config preflight publish** | Runs `config.preview()` in a per-app queue (supporting live-only or full publish), automatically backs up prior configs before writing, and rolls back automatically if reload fails (see [Configuration loading](configuration-loading.md) for underlying reconciliation) |
| **Host-orchestrated backup and restore** | Invokes the app's own CLI `backup` commands, verifies archive integrity and config consistency online before restoring, and supports `--files-only` for apps with external standalone databases |

## On-demand activation, memory budgeting, and graceful rotation

To host dozens to hundreds of low-frequency apps reliably within finite memory, App Host unifies lifecycle transitions, cold-start storm protection, and memory governance:

::figure app-host-lifecycle-budget | App Host on-demand four-state lifecycle and memory budget governance

### Four-state lifecycle and cold-start storm protection

A background eviction loop (every 60 seconds by default) drives apps across four states: `dormant` (Managed only: deletes unpacked code while keeping data volumes; static asset requests re-expand files on demand without starting the runtime), `stopped` (stops the instance while keeping unpacked code), `starting`, and `running`. In-flight HTTP requests, open WebSockets, `activation: 'eager'`, or `idleTtlMs: 0` exempt an app from idle stop.

Three protections guard the cold-start window:

- **Differentiated browser vs. API waits**: browser page navigations wait `activationHoldMs` (default 1.5 seconds) before receiving an auto-refreshing 503 waiting page; API requests and WebSockets wait up to `activationWaitMs` (default 60 seconds) before returning 503 with `Retry-After`.
- **Failure short-circuit**: after an activation fails, error responses are returned directly for 10 seconds to prevent burst retries from causing a stampede.
- **Rejected-wake guard**: requests returning `401` or `403` do not refresh the last-active timestamp. Once an app stops for idleness, background polling carrying `Authorization` or `X-API-Key` credentials that match a prior rejection receives 503 with `Retry-After` directly instead of repeatedly waking the app. The Host stores only a bounded in-memory set of SHA-256 fingerprints and never uses it as an authentication cache.

### Serial memory-budget admission and two-layer capacity governance

In-process cold starts execute **serially**, sampling live memory before loading modules and **never forcing GC**, controlled by `host.memoryBudget`:

| Parameter | Default | Role |
| --- | --- | --- |
| `targetRatio` | `0.7` | V8 heap budget ratio, requiring `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | Memory headroom reserved per cold start (MiB) |
| `reserveMb` | `0` | Extra reserve for OS and main process (combining cgroup-aware available memory and Linux `MemAvailable`) |
| `rssBudgetMb` | `0` | Optional process RSS ceiling (checked independently when non-zero) |
| `startupTimeoutMs` | `120000` | Timeout for a single cold start (ms) |
| `maxPendingStarts` | `32` | Maximum combined count of running and queued cold starts |
| `maxActiveApps` | unset | Optional cap on concurrent active apps |

When capacity is exhausted, two governance layers kick in sequentially:

1. **Safe idle eviction (`host.evictIdleOnCapacity`, enabled by default)**: evicts the least-recently-accessed safe idle app first (excluding recently accessed apps, apps with in-flight requests or open WebSockets, starting apps, and resident apps); if capacity is still insufficient, returns 503 `APP_CAPACITY_EXCEEDED` with `Retry-After`.
2. **Graceful Host rotation (`prepareRotation`)**: Node.js cannot unload imported ESM / CJS module caches, so stopping apps alone cannot reclaim all memory. Once the control plane consistently observes memory refusals alongside accumulated inactive loaded revisions, it pauses new revision loads, calls `prepareRotation` to synchronously lock the ingress lease and drain in-flight responses (returning 503 with `Retry-After` to new requests), and recovers incrementally by scope after restart, guarded by rate limits to prevent oscillation.

## Docker container activation backend

`@nocobase/app-host-docker` swaps the activation backend to isolated Docker containers while reusing App Host's full state machine, on-demand start/stop, dormancy, and backup orchestration:

- **Least-privilege and credential isolation**: because the Docker backend holds local Docker Engine credentials, **sharing the same Host process with untrusted in-process apps is forbidden by default** — run it as a dedicated `app-host-docker` process in production. App containers never mount the Docker socket, drop all Linux Capabilities, run with `no-new-privileges`, and receive only required environment variables; registry pull credentials are never written to disk or app definitions.
- **Dual-topology reachability and `start-first` zero-gap deployment**: when the Host runs on the host OS, containers bind only to `127.0.0.1` on ephemeral ports; when the Host runs inside a container on the same Engine, it automatically joins the shared `nb-apps` network to reach container port `13000` directly. Deployments pull CI-prebuilt images strictly by platform digest (never building on the host), launch the new container beside the old one, verify `<basePath>/api/healthz` and reachability, switch traffic atomically, and then drain and remove the old container (retaining up to 3 historical images per app).
- **Unified ingress, restart adoption, and one-off backups**: the Host itself acts as the streaming HTTP and WebSocket reverse proxy for both path-based and subdomain routing. On exit, the Host performs `detach` so containers keep serving continuously, and the next Host adopts healthy containers directly by deterministic naming. Backups, restores, and deletions run in one-off containers using the matching release image and are removed on exit (backup deletion runs with networking disabled and only the dedicated backup volume mounted).

## Enterprise remote node daemon (App Daemon)

> [!NOTE] Enterprise extension
> `@nocobase/app-daemon` is the cross-node hosting component for Enterprise multi-app and multi-tenant platforms. It runs on remote Linux or macOS servers (requiring Node.js 24+), supervises a managed in-process App Host on each server, and lets the Main application orchestrate child apps and tenant instances across machines.

Its core architectural guarantees cover four areas:

- **One-time token enrollment and three-address separation**: the installer verifies the archive and enrolls the node using a one-time token (never written to disk). Configuration cleanly separates the local Host listen address, the internal control address reachable by Main, and the public user-facing address, with management traffic traveling over an authenticated HTTPS / WSS channel.
- **Exclusive volume lock preventing split-brain on restart**: the managed Host child holds an exclusive lock on the storage volume for its entire lifetime. After a Daemon crash and restart, it waits for the lock and operation journal to clear — refusing to start on timeout so two processes can never corrupt the same data directory concurrently.
- **Resource, storage, and backup coordination**: periodically reports host CPU, cgroup-aware memory, disk, and per-instance storage usage to Main, automatically detects local database client tools (PostgreSQL, MySQL, MariaDB), and supports remote backup archive transfers as well as live updates to node capacity eviction policies.
- **Controlled rotation and safe automatic updates**: supports control-plane orchestrated Host rotation when no write operations are in flight, and **brief disconnects of the management channel alone never interrupt existing tenant traffic**; supports scheduled automatic version updates with random jitter while retaining the previous version, automatically rolling back to the prior release and skipping the faulty version if the new Host fails to start.

## Related documentation

- Internal application startup stages and scope disposal order: [Startup lifecycle](startup-lifecycle.md)
- Five-layer configuration merging, `config.preview()`, and live reload: [Configuration loading](configuration-loading.md)
- Single-node production contract, environment variables, and cluster deployment: [Deployment](../app/deployment.md)
- Core packages and commercial plugin inventory: [Core packages and plugins](../reference/packages-and-plugins.md)
- Enterprise multi-app platform guide: [Manual › Multi-app](../../manual/platform/multi-app.md)
- Enterprise multi-tenant isolation and remote node operations: [Manual › Multi-tenant](../../manual/platform/multi-tenant/overview.md)
