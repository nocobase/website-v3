---
title: Startup lifecycle
metaDescription: "Deep dive into NocoBase 3's five-phase ServiceProvider lifecycle and global phase barriers, startup sequences across server, client, and CLI runtimes, host slots, failure rollback, and graceful shutdown."
---

NocoBase 3 separates an application into three runtimes by execution environment — server, client, and CLI — and decouples service assembly, application startup, and host listening into clear boundaries. Both the server and client share the same `@nocobase/service-provider` phase-barrier model, allowing the exact same `Application` instance to run in a standalone process, inside a managed host, from CLI commands, or in portless test environments.

> [!TIP]
> This page is for developers who want to understand the underlying startup and shutdown mechanics, troubleshoot startup ordering, or write custom `ServiceProvider`s. For step-by-step guides to writing application services, see [Server services and container](../app/server/services-and-container.md) and [Client services and container](../app/client/services-and-container.md). For the container state machine and token identity rules, see [Dependency injection container](dependency-injection.md). For multi-app process hosting, see [App Host architecture](app-host.md).

## `ServiceProvider` lifecycle and phase barriers

A `ServiceProvider` hooks service registration and resource lifecycle management into the application through five standard methods (`register`, `boot`, `start`, `ready`, `shutdown`). `ServiceProviderRegistry` enforces a **global phase barrier** across all registered providers:

- **Advance only after all providers clear the phase**: the registry executes the current phase across **every** provider in registration order before moving on to the next phase, rather than running all four startup methods on a single provider before starting the next;
- **Registry freezes once startup begins**: after entering `registerAll()`, providers can no longer be added dynamically, and duplicate provider names are rejected;
- **Reverse-order shutdown and rollback**: later-registered business services always shut down before the infrastructure they depend on (such as the database or configuration store), skipping entries still in `new` or already in `shutdown`.

::figure service-provider-lifecycle | NocoBase 3 ServiceProvider lifecycle and global phase barriers

The responsibilities and boundaries of the five lifecycle hooks are:

| Hook | Execution mode | Timing | Core responsibilities | Strict boundaries |
| --- | --- | --- | --- | --- |
| `register()` | Sync | First phase of startup | Bind services via `instance()` / `singleton()`, and register extension points such as config stores or notifiers | No async I/O; never read writable config sections early on the server |
| `boot()` | Async | After all `register()` calls finish | Resolve dependencies, open external connections, read full effective config, register queue handlers, or subscribe to config and domain events | On the server, `database` and config store attachment complete first before business providers run |
| `start()` | Async | After host slots (route assembly or render config freeze) finish | Start queue consumers, schedulers, long-lived listeners, and client document locale synchronization | All services have finished `boot()` and routes or render config are finalized |
| `ready()` | Async | After all `start()` calls finish | Run post-start hooks and startup finalization that require all services to be up | Signals internal application readiness only, not that external network ports are listening |
| `shutdown()` | Reverse async | Graceful shutdown or automatic startup failure rollback | Stop timers, unsubscribe listeners, and close private connections created by this provider | Use `resolveIfCreated()` to avoid instantiating on teardown, close only owned resources, tolerate partial initialization, and never swallow errors |

Between `bootAll()` and `startAll()`, each runtime inserts its own **host slot**: the server assembles HTTP middleware and the route tree, while the client freezes its render configuration and runs runtime validation, locking down application contracts before background workers or initial rendering begin.

## Three runtimes and startup sequence

Each runtime has a distinct process model and startup strategy while keeping strict isolation across the server process and browser boundary (each runtime owns an independent container; in-memory objects are never shared across the network):

| Runtime | Core package and entry class | Host environment | Startup mode and responsibilities |
| --- | --- | --- | --- |
| Server | `@nocobase/app-server` (`Application`) | Node.js process | Runs startup guards, two-stage `bootAll` (database and config store first), route assembly, background service startup, and fault-tolerant sample data building |
| Client | `@nocobase/app-client` (`ClientApplication`) | Browser page | Parses injected initial config, starts services through a state machine, freezes render configuration, and hands off to React to mount the root |
| CLI | `@nocobase/app-cli` (`AppCommand`) | Terminal process | Locates the app root, trims the command tree by execution environment, and lazily creates a server `Application` only when a command explicitly calls `withApp()` |

::figure startup-lifecycle | NocoBase 3 server startup timeline and three-runtime boundaries

### Server: layered assembly, five-step startup, and host boundaries

The server splits its execution pipeline into three layers: **runtime assembly** → **internal application startup** → **host port listening**.

1. **Runtime assembly**: `server/runtime.ts` calls `defineAppRuntime()` to declare configuration, plugins, application providers, routes, and overrides; `resolveAppRuntime()` resolves paths, environment variables, and deployment sources into a runtime context; `createApp()` instantiates `Application` (whose constructor pre-registers built-in framework providers for the mail sender factory, config store and notifier, root router, and default realtime transport) and collects plugin and application contributions; finally, `startApplicationInScope(scope, app)` registers a deduplicated `app.shutdown()` disposer on the host scope before calling `await app.start()`.
2. **Internal application startup (five core steps)**: the first call to `app.start()` memoizes `startPromise` and advances strictly through these five steps:

| Stage | Core actions | Rationale and constraints |
| --- | --- | --- |
| 1. Startup guards | `validateConfig({ storeIndependent })` and `enterRunningApplication(paths)` | When a config store is supported, validates only `bootstrap` rules first (`error` blocks startup immediately; warnings are deferred). Checks `config.raw()` for `drive` or `database` sections without triggering early reads; if present, acquires a shared storage lock and throws `RESTORE_IN_PROGRESS` immediately when a backup restore is running |
| 2. Sync registration | `registerProviders()` | Calls `providerRegistry.registerAll()` to freeze the registry; when using the default WebSocket handler with a bound root router, synchronously registers realtime routes. When no config store is configured, runs `registerLocales()` immediately afterward |
| 3. Two-stage `bootAll` | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | Because the default config store lives in the application database, the database provider must `boot` first to establish connections and apply migrations. Next, `afterFirst` runs `attachConfigStore()` (attaching the store and running full config validation) followed by `registerLocales()` (locking the default language). Finally, all remaining providers execute `boot()` in order and deferred startup config warnings are logged (see [Configuration loading](configuration-loading.md) for two-phase config details) |
| 4. Route assembly slot | `registerRoutes()` | Scheduled after `boot()` and before `start()` so route factories can safely read booted services and full configuration while locking the routing table before background tasks or traffic arrive. Enforces duplicate route checks and override planning before mounting, and mounts `/api` (including `/swagger` and `/cli`) before root routes so SPA catch-alls never swallow unknown API paths. See [Plugin assembly](plugin-assembly.md) and [HTTP API specification](../reference/http-api.md) for middleware and override details |
| 5. Start, ready, and sample data | `startAll()` → `readyAll()` → subscription check → `buildSampleData()` | Starts queues, schedulers, and event listeners, checks for config warnings where live-update subscription is declared without a listener, and builds sample data via `sampleDataToken`. Sample data failures only log an error and never block startup; they can be re-run later with `nocobase db sample` |

3. **Request entrypoints and host listening boundary**: `Application` exposes host-neutral `app.fetch` and `app.websocket`, both of which automatically `await this.start()` before dispatching requests. Because both share the same memoized `startPromise`, concurrent early requests wait on the same startup pass to settle. `Application` itself opens no TCP ports and registers no OS signal listeners — port binding, HTTP servers, WebSocket upgrades, and process management belong entirely to the host (such as the standalone process `server/standalone.ts` or managed hosting `@nocobase/app-host`; see [App Host architecture](app-host.md) and [Production deployment overview](../../manual/operations/deployment/overview.md)).

### Client: state machine, config freeze, and React rendering boundary

In the browser, the client parses controlled injected configuration, starts frontend services, and freezes render configuration, handing control over to React only after every stage reaches `started`:

1. **Parse initial injected config**: `resolveAppRuntime()` reads the shell (`config`) and public allowlist (`public`) payloads from `<script id="nocobase-runtime-config" type="application/json">` in the DOM (cached per DOM element to avoid repeated parsing), constructs `AppClientConfig` and `I18nRuntime`, and merges application and plugin providers, routes, and UI extensions.
2. **Six-state machine and config freeze**: `ClientApplication` pre-registers its built-in core provider (supplying `apiClientToken`, `realtimeClientToken`, document locale synchronization, and shutdown connection teardown) and tracks six states: `created`, `starting`, `started`, `failed`, `shutting-down`, and `shutdown`. Calling `app.start()` executes `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()`, then enters `started`. Accessing `app.renderConfig` before `started` throws immediately.
3. **React mount boundary and test routers**: the frontend entrypoint waits for `await app.start()` to succeed before mounting `<AppClientRoot app={app} />`; if startup or mounting throws, it shuts down the application and renders the error page. Inside `AppClientRoot`, the tree nests `BrowserRouter` → `AppClientProviders` (containing `ClientApplicationContext`, `NavigationGuardProvider`, ordered `reactProviders`, and an isolated `QueryClient`) → the route tree. Because `AppClientRoot` already includes `BrowserRouter`, tests that supply their own router (such as `MemoryRouter`) should mount `AppClientProviders` directly. See [Pages and menus](../app/client/pages-and-menus.md) and [Testing](../plugins/delivery/testing.md) for page declarations and client test helpers.

### CLI: root detection, command trimming, and lazy startup

`@nocobase/app-cli` aggregates built-in, application, and plugin commands into a single command tree with one core design goal: **never pay full server startup cost when a command does not need it**.

- **Root detection and command trimming**: `runAppCli()` locates the target directory in priority order — `options.root` (built artifacts self-locate without a global CLI or `pnpm`) > `NOCOBASE_APP_ROOT` (names the app directory explicitly while preserving the caller's `cwd` so relative flag paths still resolve accurately) > walking upward from `process.cwd()` to the nearest `package.json` — and classifies it by its `nocobase` field:

| Detection condition | Location kind (`AppLocationKind`) | Loaded command scope |
| --- | --- | --- |
| `nocobase.buildTarget` present | `deployment` (built `dist/` artifact) | Loads runtime commands and plugin runtime `commands` only; automatically excludes development topics and plugin dev commands |
| `nocobase.templateKind` present | `source` (source workspace) | Loads both runtime and development commands as well as plugin dev commands |
| Neither present | `none` (outside an application) | Excludes topics that require an app context, keeping only standalone commands or commands that accept an explicit target |

- **Three-tier lazy initialization via `AppCommand.withApp()`**: command discovery, listing commands, `--help`, and reading `this.rootDir` have zero initialization overhead and never instantiate `Application` or open database connections (command modules must therefore avoid top-level database or network side effects). Commands that need the application call `this.withApp(async ({ app, env }) => ...)` to lazily create an **unstarted** `Application`:
  - Reading config or resolving lightweight services only: call `app.registerProviders()`, adding `app.attachConfigStore()` when reading from an already migrated database;
  - Requiring the full lifecycle or background services: call `await app.start()`.
- **Automatic cleanup and error protection**: whether the callback succeeds or throws, `withApp()` always runs `app.shutdown()` (including partially constructed instances left by mid-creation failures) followed by `runtime.scope.destroy()`. Errors raised during cleanup are logged as warnings via `onCleanupFailure`, so they never turn a succeeded command into a failure or mask the original business error. See [Writing app commands](../app/cli/app-commands.md), [CLI extensions](../plugins/extensions/cli.md), and [CLI reference](../reference/cli.md) for authoring and command listings.

## Failure rollback, scope disposal, and graceful shutdown

When startup fails midway or the host receives a shutdown signal, the registry, host scope, and application instance coordinate to unwind allocated resources in reverse order.

### Automatic rollback in `ServiceProviderRegistry.shutdownAfterFailure`

- **Server async-phase rollback**: inside `ServiceProviderRegistry`, whenever `bootAll()` (including the `first` provider, the `afterFirst` callback, or any remaining provider), `startAll()`, or `readyAll()` throws, the registry marks both the failing entry and itself as `failed`, then invokes `shutdownAfterFailure(startupError)` to run `shutdown()` in reverse order, skipping entries still in `new` or already in `shutdown`. If rollback itself throws, an `AggregateError` containing `[startupError, shutdownError]` is thrown; if rollback succeeds cleanly, the original `startupError` is rethrown.
- **Client full-phase rollback**: `ClientApplication.startApplication()` wraps the entire startup path — including `registerAll()` and `createRenderConfig()` — in an outer handler that transitions to `failed` and runs the exact same reverse rollback and `AggregateError` aggregation rules.

### `AppScopeLifecycle` and host scope disposal

Host-level cancellation signals and external resource cleanup on the server are managed by `AppScopeLifecycle`. `scope.destroy()` is deduplicated via `onceAsync` so repeated calls share the same teardown pass, converging in four steps (registering new hooks is disallowed once destruction begins):

1. Calls `abortController.abort(abortReason)` to notify all async tasks observing `scope.signal` to cancel;
2. Runs `onBeforeDestroy` handlers in **forward** registration order, collecting all errors without short-circuiting on a single failure;
3. Runs `registerDisposer` entries in **reverse** registration order (each deduplicated via `onceAsync` and tagged with its resource name on error);
4. Aggregates errors: rethrows a single error directly, or merges multiple errors into an `AggregateError`.

Because `startApplicationInScope(scope, app)` registers `app.shutdown()` as a scope disposer before calling `app.start()`, even if the server fails during synchronous `registerAll()` or `registerRoutes()`, destroying the host scope still runs the full cleanup chain.

### Idempotent convergence and cleanup rules for `Application.shutdown()`

Server `Application.shutdown()` uses `shutdownPromise` to guarantee idempotency and settles safely in three steps:

1. `await this.startPromise?.catch(() => undefined)`: waits for any in-flight startup to settle so shutdown never races startup;
2. `await this.providerRegistry.shutdown()`: shuts down all initialized providers in reverse registration order, combining multiple errors into an `AggregateError`;
3. Unconditionally releases `this.releaseStorage` (the shared storage lock) in a `finally` block so the lock handle is never leaked even if provider teardown fails.

When implementing `ServiceProvider.shutdown()`, in addition to following the rules in [Dependency injection container](dependency-injection.md) — using `resolveIfCreated()` to avoid instantiating during shutdown and releasing only resources owned by this provider — you must also **tolerate partially initialized state and never silently swallow errors**, allowing genuine teardown failures to propagate so the registry and host can determine the right exit status.

## Related documentation

- Container state machine, token identity, and test doubles: [Dependency injection container](dependency-injection.md)
- Three-runtime plugin assembly, route conflicts, and overrides: [Plugin assembly](plugin-assembly.md)
- Five-layer config merge, two-phase loading, and live reload: [Configuration loading](configuration-loading.md)
- Multi-app isolation, managed scopes, and process management: [App Host architecture](app-host.md)
- Core package responsibilities and default template plugin inventory: [Core packages and plugins](../reference/packages-and-plugins.md)
- Built-in framework service tokens: [Service tokens](../reference/service-tokens.md)
- Default server configuration options and environment variables: [Configuration reference](../reference/configuration.md)
