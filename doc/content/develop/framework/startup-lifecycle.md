---
title: Startup lifecycle
metaDescription: Deep dive into NocoBase 3's server, client, and CLI startup sequences, phase barriers, route assembly, failure rollback, and graceful shutdown.
---

NocoBase 3 separates an application into three runtimes: Server, Client, and CLI. All three coordinate service registration, asynchronous initialization, background consumers, and reverse-order teardown through explicit phase barriers. This page describes the exact startup sequences, failure rollback paths, scope disposal, and host boundaries verified against runtime source code.

## Three runtimes at a glance

Each runtime enforces clear process or browser boundaries while sharing a common service container and provider lifecycle model:

| Runtime | Core package and entrypoint | Host environment | Startup mode and responsibilities |
| --- | --- | --- | --- |
| Server | `@nocobase/app-server` (`Application`) | Node.js process | Validates configuration, acquires the storage lock, boots the database first, attaches the config store, registers routes, and starts background services |
| Client | `@nocobase/app-client` (`ClientApplication`) | Browser page | Parses injected HTML config and client extensions, starts browser services, freezes render configuration, and mounts the React root |
| CLI | `@nocobase/app-cli` (`AppCommand`) | Terminal process | Detects the app root, assembles the command tree, and lazily constructs a server `Application` only when a command calls `withApp()` |

Both Server and Client build on `ServiceContainer` and `ServiceProviderRegistry` from `@nocobase/service-provider`, while maintaining strict process and browser isolation: each runtime owns its own container, instances, and lifecycle. Sharing types or token definitions never shares in-memory objects across processes or over the network.

For adjacent framework mechanisms, see [Dependency injection container](dependency-injection.md), [Plugin assembly](plugin-assembly.md), [Configuration loading](configuration-loading.md), and [App Host architecture](app-host.md).

## Server startup and phase order

The server runtime separates runtime assembly, internal application startup, and network listening so the same `Application` instance runs in standalone processes, embedded hosts, CLI commands, and portless tests.

### Runtime assembly and built-in providers

Server applications move from declarative runtime files to startup along this pipeline:

```text
server/runtime.ts (defineAppRuntime)
  → resolveAppRuntime(appRuntime, scope)
  → createAppFromRuntime(runtime) / createApp(runtime)
  → startApplicationInScope(scope, app)
  → app.start()
```

1. `server/runtime.ts` calls `defineAppRuntime()` to declare configuration factories, default sections, server plugins, application `ServiceProvider` classes, routes, `apiRouteOverrides`, and server locales.
2. `resolveAppRuntime()` resolves paths, environment variables, deployment files, server plugins, and section rules into an `AppRuntimeContext`.
3. `createAppFromRuntime()` instantiates `Application` (forwarding `config`, `mode`, `nodeEnv`, `strictStartup`, `paths`, `configurationFile`, `runtimeLogging`, `managedConfig`, and `consoleLogStream`, and binding `restartOrchestratorToken` when provided on `scope`). The application's `createApp(runtime)` then registers framework providers, HTTP middleware, built-in routes, and `app.addRuntimeContributions(runtime)`.
4. `startApplicationInScope(scope, app)` registers `app.shutdown()` (deduplicated via `onceAsync`) on the host `scope` before awaiting `app.start()`.

Before application code adds any framework or domain providers, the `Application` constructor automatically adds these built-in providers to `ServiceProviderRegistry`:

| Built-in provider | Registration condition | Responsibility |
| --- | --- | --- |
| `MailSenderFactoryProvider` | Always registered | Registers the mail sender factory service |
| `ConfigStoreProvider` | Always registered | Manages the runtime configuration store registry and active store resolution |
| `ConfigNotifierProvider` | Always registered | Manages cross-instance configuration change notifier adapters |
| `ConfigCapabilityProvider` | Always registered | Attaches error mapping and restart orchestration capabilities to `app.config` |
| `RouterProvider` | Always registered | Binds the root Hono router (`routerToken`) into the container |
| `RealtimeProvider` | Default WebSocket only | Registered when no custom `options.websocket` factory is passed, providing the default realtime service |

### Seven-step execution sequence of startServiceProviders()

The first call to `app.start()` memoizes `startPromise` and runs `startServiceProviders()` in strict seven-step order:

```text
1. validateConfig({ storeIndependent })
     ↓
2. enterRunningApplication(paths)        [acquire shared storage lock if drive or database exists]
     ↓
3. registerProviders()                   [registerAll() + default WebSocket realtime routes]
     ↓
4. bootAll({ first: '@nocobase/app-server/database', afterFirst })
     ├─ first boot: database connects and runs migrations
     ├─ afterFirst: attachConfigStore() → registerLocales()
     └─ boot() all remaining registered providers in order
     ↓
5. reportConfigWarnings() + reportQueueJobPlugins()
     ↓
6. registerRoutes()
     ├─ mount httpMiddleware on root router
     ├─ build /api router (requestId → noSniff → apiMiddleware → installApiLimits → apiErrorHandler)
     ├─ build API routers, apiRouteOverrides, /swagger, and /cli routers; collect forwardedApiRoutes
     ├─ assertNoDuplicateApiRoutes() → planApiRouteOverrides() → apiNotFoundHandler
     └─ mount /api before root routes (e.g., SPA /*), then apiDocs.attach()
     ↓
7. startAll() → readyAll() → subscriptionIssues() → buildSampleData()
```

Each step enforces specific invariants and failure rules:

| Step | Action | Key invariants and boundaries |
| --- | --- | --- |
| 1. Bootstrap config validation | `validateConfig({ storeIndependent })` | When `attachStore` is present, validates only store-independent rules before storage or providers touch disk; any `error`-level issue throws `AppConfigInvalidError` and blocks startup, while warnings are deferred to step 5 |
| 2. Storage lock acquisition | `enterRunningApplication(paths)` | Checks `config.raw()` for the presence of `drive` or `database` sections without reading writable values early; when either exists, acquires a shared lock on `.nocobase-backup/application.sqlite` so an active restore rejects startup with `RESTORE_IN_PROGRESS` |
| 3. Synchronous service registration | `registerProviders()` | Calls `providerRegistry.registerAll()` to bind services synchronously; when using the default WebSocket handler and `routerToken` is registered, calls `registerRealtimeWebSocketRoutes(this.router)`. If `config.attachStore` is absent, runs `registerLocales()` immediately before `bootAll()` |
| 4. Two-stage provider boot | `bootAll({ first, afterFirst })` | Boots `@nocobase/app-server/database` first to establish connections and apply migrations; then runs `afterFirst` to execute `attachConfigStore()` (attaching the runtime store and running full config validation) followed by `registerLocales()` (registering app and plugin locale loaders and capturing the default language); then boots all remaining providers in registration order |
| 5. Startup warning reporting | `reportConfigWarnings()` and `reportQueueJobPlugins()` | Logs deferred config warnings from step 1 and emits one deprecation warning per plugin still declaring the removed `queue.jobs` contribution |
| 6. Route assembly and verification | `registerRoutes()` | Runs after `boot()` and before `start()`. Applies `httpMiddleware` to the root router, builds the unified `/api` router (`requestIdMiddleware`, `noSniffMiddleware`, `apiMiddleware`, `installApiLimits`, fallback `apiErrorHandler`), evaluates route factories and `apiRouteOverrides`, appends OpenAPI (`/swagger`) and CLI (`/cli`) routers when `apiDocsToken` and `cliToken` are present, and gathers `forwardedApiRoutes`. Runs `assertNoDuplicateApiRoutes()` and `planApiRouteOverrides()` before mounting anything, appends `apiNotFoundHandler`, mounts `/api` ahead of root routes (preventing SPA `/*` catch-alls from shadowing unknown API paths), and calls `apiDocs.attach()` |
| 7. Start, ready, and sample data | `startAll()`, `readyAll()`, `subscriptionIssues()`, `buildSampleData()` | Runs `start()` then `ready()` across all providers, reports live-config sections missing a `subscribe()` listener, and executes registered sample data builders via `sampleDataToken`. Sample data failures are logged and never abort startup; failed builders remain eligible for retry via `nocobase db sample` |

### Request entrypoints and host listening boundary

`Application` exposes `app.fetch` and `app.websocket` as host-neutral entrypoints. Both automatically `await this.start()` before dispatching to `this.router.fetch()` or the WebSocket handler (either a custom `options.websocket` factory or `createDefaultWebSocketHandler()`). Because `start()` memoizes `startPromise`, concurrent early requests await the same startup pass.

`Application` never opens network sockets or binds OS signals. Port listening, TLS termination, WebSocket upgrades, and process lifecycle belong to the host (`server/standalone.ts` via `defineStandaloneServer`, or `@nocobase/app-host`). Consequently, provider `ready()` indicates internal application readiness, not that external network ports are listening. See [HTTP API reference](../reference/http-api.md) for routing details, [App Host architecture](app-host.md) for hosting internals, and [Deployment overview](../../manual/operations/deployment/overview.md) for production health checks.

## Client startup and render boundary

The client runtime parses browser-injected configuration, boots browser services, and freezes render configuration before handing control to React.

### Runtime resolution and ClientApplication phases

Client startup follows this exact sequence:

```text
client/runtime.ts (defineAppRuntime)
  → resolveAppRuntime(appRuntime)
  → createApp(runtime, createRenderConfig)
  → app.start()
      1. providerRegistry.registerAll()
      2. providerRegistry.bootAll()
      3. resolvedRenderConfig = Object.freeze(createRenderConfig(this))
      4. runtime.validate?.(this)
      5. providerRegistry.startAll()
      6. providerRegistry.readyAll()
  → root.render(<AppClientRoot app={app} />)
```

1. **Runtime resolution** (`resolveAppRuntime()`): reads the version-1 JSON payload from `<script id="nocobase-runtime-config" type="application/json">` (containing `config` and optional `public`, cached per DOM element), creates `AppClientConfig` and `I18nRuntime`, merges application and plugin `serviceProviders`, `reactProviders`, `routes`, `headerActions`, and `userMenuItems`, and applies `excludedRouteIds` and `routeComponentOverrides`.
2. **Application creation** (`createApp()` / `ClientApplication`): the `ClientApplication` constructor registers `CoreClientServiceProvider` (`@nocobase/app-client/core`) first, followed by `runtime.serviceProviders`:
   - `register()`: binds `apiClientToken` (resolving `Accept-Language: i18n.getLocale()` dynamically per request, with optional custom `fetch` injection for in-process tests) and `realtimeClientToken` (resolving `api.realtimeURL` or `${baseURL}/../ws`).
   - `start()`: calls `applyDocumentLocale()` immediately and subscribes to `languageChanged` on `i18n` to keep document locale synchronized.
   - `shutdown()`: unsubscribes `languageChanged` and closes the realtime client via `container.resolveIfCreated(realtimeClientToken)?.close()`.
3. **Startup state machine** (`app.start()`): `ClientApplication` transitions through `created`, `starting`, `started`, `failed`, `shutting-down`, and `shutdown`. Startup runs `registerAll()`, `bootAll()`, freezes `resolvedRenderConfig`, runs optional `runtime.validate?.(this)`, then `startAll()` and `readyAll()`, before entering `started`. Reading `app.renderConfig` before `started` throws immediately. Any error sets state to `failed` and invokes `shutdownAfterFailure()` to roll back.

### React mount boundary and test routers

The browser entrypoint (`client/index.tsx`) awaits `app.start()` before rendering `<AppClientRoot app={app} />`. If startup fails, or if mounting throws after startup, the entrypoint shuts down the started app and renders the startup error boundary.

`AppClientRoot` and `AppClientProviders` compose the React tree as follows:

```text
AppClientRoot
  └─ BrowserRouter (basename)
       └─ AppClientProviders
            └─ ClientApplicationContext.Provider (value={app})
                 └─ NavigationGuardProvider
                      └─ reactProviders (wrapped outer to inner in resolved order)
                           └─ RoutesQueryClientProvider (fresh QueryClient per mount)
                                └─ routes / children
```

Because `AppClientRoot` mounts its own `BrowserRouter`, tests that supply a custom router (such as `MemoryRouter`) should render `<AppClientProviders>` under that router to avoid nested `BrowserRouter` instances. See [Pages and menus](../app/client/pages-and-menus.md) for route composition and [Testing and verification](../plugins/delivery/testing.md) for client test utilities.

## CLI runtime and lazy startup

`@nocobase/app-cli` assembles built-in, application, and plugin commands into a single tree, tailoring available topics to the execution location and deferring server initialization until a command explicitly requests it.

### Application root detection and environment split

`runAppCli()` locates the target application in priority order:

1. Explicit `options.root`: a built `dist/cli/index.js` entrypoint passes its own directory, enabling self-located execution without a global CLI or `pnpm`.
2. `NOCOBASE_APP_ROOT`: explicitly names the application root without changing `process.cwd()`, so relative paths passed as flags still resolve against the caller's working directory.
3. Upward directory walk from `process.cwd()` to the nearest `package.json`.

Based on the `nocobase` field in that `package.json`, the CLI classifies the location into three kinds:

| Manifest marker | Location kind (`AppLocationKind`) | Available command tree |
| --- | --- | --- |
| `nocobase.buildTarget` present | `deployment` (built `dist/` artifact) | Registers runtime topics (`backup`, `collections`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, `app`, and plugin runtime `commands`); omits all development topics and plugin `devCommands` / `devRootCommand` |
| `nocobase.templateKind` present | `source` (source workspace) | Registers both runtime topics and source-only development topics (`authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start`) plus plugin development commands |
| Neither present | `none` (outside an application) | Omits application-scoped topics, keeping only standalone commands or commands that accept an explicit target directory (such as `commands`) |

### Lazy initialization via AppCommand.withApp()

Command discovery, `--help`, and `commands` never construct a server `Application`, open database pools, or initiate network calls. Command modules must declare metadata without top-level I/O side effects at import time.

Subclasses of `AppCommand` access the application through two explicit boundaries:

- `this.rootDir`: synchronously returns the detected application root with zero initialization cost.
- `this.withApp(async ({ app, env }) => ...)`: lazily loads the standalone runtime, invokes `createApp(runtime)`, runs the callback, and always runs cleanup afterwards: shutting down `app` (including any partially built `runtime.app` if `createApp` threw) and calling `runtime.scope.destroy()`.

`withApp()` delivers a **created, not started** `Application`:

- Commands that only inspect configuration or resolve lightweight services call `app.registerProviders()`, and call `app.attachConfigStore()` when reading from an already migrated database.
- Call `await app.start()` only when the command genuinely requires the full server lifecycle and background services.
- Cleanup failures inside `AppCommand.withApp()` are surfaced as warnings through `onCleanupFailure` so they never turn a succeeded operation into a failure or obscure an earlier command error.

See [App commands](../app/cli/app-commands.md), [CLI extensions](../plugins/extensions/cli.md), and [CLI reference](../reference/cli.md) for authoring and flag details.

## Failure rollback, scope disposal, and graceful shutdown

When startup fails partway through or a host initiates shutdown, NocoBase 3 coordinates cleanup across the provider registry, the host lifecycle scope, and the `Application` instance so allocated resources unwind in reverse order.

### Automatic rollback via ServiceProviderRegistry.shutdownAfterFailure

Whenever a provider fails inside `bootAll()` (including the `first` provider, `afterFirst`, or remaining providers), `startAll()`, or `readyAll()`:

1. The registry marks the failing provider and its own phase as `failed`.
2. It immediately calls `shutdownAfterFailure(startupError)`, which invokes `shutdown()`.
3. `shutdown()` iterates providers in **reverse registration order**, skipping entries still in `new` (never initialized) or already in `shutdown`, so only providers that entered initialization are torn down.
4. If rollback succeeds, the original `startupError` is rethrown. If rollback also throws, `shutdownAfterFailure` throws an `AggregateError` containing `[startupError, shutdownError]`.

On the client side, `ClientApplication.startApplication()` wraps the entire startup path (including `registerAll()` and `createRenderConfig()`) in the same `shutdownAfterFailure()` rollback behavior, producing an `AggregateError` if both startup and shutdown fail.

### AppScopeLifecycle and host scope destruction

Host-level cancellation and disposal are owned by `AppScopeLifecycle`. Its `destroy()` method is deduplicated via `onceAsync` and executes in strict order:

```text
scope.destroy()
  1. abortController.abort(abortReason)      signals cancellation via scope.signal
  2. onBeforeDestroy handlers (forward order) collects errors without short-circuiting
  3. registerDisposer entries (reverse order) each wrapped in onceAsync, errors tagged by resource name
  4. error reporting: rethrows single error or AggregateError for multiple failures
```

Once `destroy()` begins, further calls to `onBeforeDestroy()` or `registerDisposer()` throw immediately. Because `startApplicationInScope(scope, app)` registers `app.shutdown()` under the `'application'` disposer before awaiting `app.start()`, even an interrupted or failing startup is cleanly torn down when the host destroys the scope.

### Application.shutdown() and resource ownership rules

Server `Application.shutdown()` is idempotent via `shutdownPromise` and executes three steps:

1. `await this.startPromise?.catch(() => undefined)`: waits for any in-flight startup to settle so shutdown never races startup.
2. `await this.providerRegistry.shutdown()`: shuts down initialized providers in reverse registration order, collecting multiple failures into an `AggregateError`.
3. Releases `this.releaseStorage` (the shared storage lock) inside a `finally` block so the lock is never leaked even when provider teardown fails.

When implementing `ServiceProvider.shutdown()`, follow three ownership rules:

- **Use `resolveIfCreated()` to avoid instantiating during shutdown**: a lazy `singleton` may never have been resolved before an early failure. Inspect it with `this.app.container.resolveIfCreated(token)` instead of calling `resolve()` during cleanup.
- **Close only resources you own**: stop subscriptions, timers, worker loops, or private connections created by your provider. Never close shared host services such as `DatabaseManager` or logging obtained from the container; their owning providers release them in reverse order.
- **Tolerate partial initialization without swallowing errors**: guard against fields that were never initialized, but let real teardown errors propagate so the registry and host can report shutdown health accurately.

## Related documentation

- Container state machine, token identity, and provider contracts: [Dependency injection container](dependency-injection.md)
- Three-runtime plugin declarations and composition: [Plugin assembly](plugin-assembly.md)
- Five-layer configuration merge, store attachment, and live reload: [Configuration loading](configuration-loading.md)
- Multi-app isolation, host scopes, and process management: [App Host architecture](app-host.md)
- Core package boundaries and default template plugins: [Packages and plugins reference](../reference/packages-and-plugins.md)
- Built-in framework service tokens: [Service tokens reference](../reference/service-tokens.md)
- Default server configuration sections and environment variables: [Configuration reference](../reference/configuration.md)
