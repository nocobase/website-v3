---
title: Overview and runtime lifecycle
metaDescription: Understand the NocoBase 3 core packages, client, server, and CLI runtimes, startup lifecycle, plugin loading, and React Provider mounting.
---

This section explains mechanisms shared by applications and plugins, along with the responsibilities, usage, and runtime boundaries of core `@nocobase/*` packages. Start with [Developing apps](../index.md) or [Developing plugins](../plugins/start/when-to-write.md) for implementation workflows, and return here for the underlying mechanisms.

## Architecture and core packages

An application assembles the client, server, and CLI runtimes. Plugins contribute through public entries. Both use the same service contracts, with different registration locations.

| Question | Reading |
| --- | --- |
| How do applications start, plugins load, and React contexts join the page tree? | This page (client, server, CLI, lifecycle, plugins, and React Providers) |
| How are business services registered, shared, and released? | [Service container, tokens, and DI](service-container.md) |
| How are HTTP APIs declared and called? | [HTTP routes, middleware, repository routes, and API Client](http-and-repository-routes.md) |
| How do database connections, models, queries, and migrations work? | [Database engine and query syntax](database-engine.md) |

Containers and dependency injection apply on both sides. The browser and server have separate containers, instances, and lifecycles. Sharing a Token definition does not share an in-memory object across them; cross-runtime calls still use APIs.

### Core packages

Each topic in this section explains a package mechanism and its host integration:

| Package | Responsibility | Reading |
| --- | --- | --- |
| `@nocobase/service-provider` | Containers, Tokens, dependency injection, and Provider lifecycle | [Service container, tokens, and DI](service-container.md) |
| `@nocobase/db` | Connections, models, queries, transactions, and schema evolution | [Database engine and query syntax](database-engine.md) |
| `@nocobase/caching` | Namespaced caches, counters, and Bloom filters | [Caching, storage drives, logging, and IDs](support-utilities.md) |
| `@nocobase/drive` | File operations and storage drivers | [Caching, storage drives, logging, and IDs](support-utilities.md) |
| `@nocobase/jobs` | Background execution and recurring schedules | [Background jobs, message queues, and workers](background-queues-and-workers.md) |
| `@nocobase/queue` | Job queuing, delays, priorities, and rate limits | [Background jobs, message queues, and workers](background-queues-and-workers.md) |
| `@nocobase/message-broker` | Events published after commit, independent subscriptions, and messages with external systems | [Background jobs, message queues, and workers](background-queues-and-workers.md) |
| `@nocobase/realtime` | Realtime topics, publication, and subscriptions | [Realtime messaging and WebSocket](realtime-and-websocket.md) |
| `@nocobase/logging` | Structured logs, outputs, and rotation | [Caching, storage drives, logging, and IDs](support-utilities.md) |
| `@nocobase/snowflake` | IDs based on time, workers, and sequences | [Caching, storage drives, logging, and IDs](support-utilities.md) |

Database coverage covers connections and dialects, modeling, reads and writes, relations, transactions, migrations, and seeds. For application files, see [Migrations and seeds](../app/database/migrations-and-seeds.md); for plugin resource declarations, see [Database resources and migrations](../plugins/server/database-and-migrations.md).

### Using packages in applications and plugins

The base package defines the capability; the application runtime integrates configuration and instances into the host. Most server services are resolved from `app.container` through public Tokens. The database Token comes from `@nocobase/db`; host Tokens for caching, storage, jobs, and other services come from the corresponding `@nocobase/app-server/*` entries.

Applications and plugins should reuse host instances. Business services can accept constructor dependencies, with Providers resolving and assembling them. Plugins manage the executors, subscriptions, and topics they register; the host closes shared instances such as database connections and queue services. Each guide describes resource ownership. See [Service container, tokens, and DI](service-container.md) for registration locations.

Standalone scripts and tests may create their own instances and then own configuration, startup, and cleanup. Examples labeled standalone demonstrate that lifecycle; do not create them per request.

### Relationship to plugin features

The storage package provides disks and file operations; the file plugin adds records, uploads, and authorized access. Jobs provides execution and scheduling; the scheduler plugin adds management pages and execution records. Realtime delivers changes; notification plugins can provide persistent notifications and personal inboxes.

For integrating existing features, read [Plugin management](../app/capabilities/plugin-management.md). For implementing lower-level behavior, use this section. Public entries and parameter indexes are in [API and HTTP conventions](../reference/api-and-http-conventions.md).

## Client runtime

The client runtime composes configuration, services, plugins, routes, and React extensions into a browser application. Apps and plugins contribute to the same runtime; the application decides the final layout and components.

### Assembly and rendering

```text
client/runtime.ts
  → resolveAppRuntime()
  → ClientApplication
  → app.start()
  → AppClientRoot
  → React Providers + routes
```

`client/runtime.ts` collects application contributions and plugins from `client/plugins.ts`. `resolveAppRuntime()` resolves declarations and public HTML configuration. `ClientApplication` owns configuration, its service container, and lifecycle. The host renders `AppClientRoot` after `app.start()` succeeds.

Statically import declarations required at startup. Lazily load page components, large SDKs, and locale messages. Declaration modules should not open connections or access the DOM at import time.

### Application resources

| Resource | Responsibility |
| --- | --- |
| `app.config` | Merged public browser configuration |
| `app.services` / `app.container` | Application service resolution and registration |
| `apiClientToken` | HTTP client |
| `realtimeClientToken` | Realtime connection and topic subscriptions |
| Route declarations | Paths, loaders, authentication, and access constraints |
| `reactProviders` | Context wrappers around the page tree |

These resources belong to one browser application instance. Other windows, servers, and applications have independent containers.

### Extension points

Add pages through `client/routes.ts`, services through client ServiceProviders, and tree context through React Provider declarations. When the template already wires these aggregation files into the runtime, update the relevant file rather than rebuilding startup.

`AppClientRoot` supplies a browser router. Tests needing their own router can wrap `AppClientProviders` or use the rendering tools in `@nocobase/app-testing/client`; avoid nested BrowserRouters.

### State and disposal

Changing a service value does not automatically rerender React. Use state, Context, or a subscription. On disposal the host unmounts its React root and calls `app.shutdown()` to release Provider-owned resources.

For client service registration and page routing, see [Service container, tokens, and DI](service-container.md) and [Pages, routes, and navigation](../app/client/pages-routes-and-navigation.md).

## Server runtime

The server runtime owns configuration, resource paths, service lifecycle, and HTTP/WebSocket integration. Separating the business application from the listening host allows the same application to run in standalone servers, commands, and tests.

### Runtime and application

```text
server/runtime.ts + server/config/
  → resolved runtime
  → createApp(runtime)
  → Application + ServiceProviders
  → app.start()
  → HTTP / WebSocket host
```

`server/runtime.ts` declares configuration loading, plugins, ServiceProviders, routes, and locales. `createApp(runtime)` in `server/app.ts` assembles the application and framework services. `Application` owns `config`, `paths`, `container`, and request handling.

`app.start()` completes internal startup. The host opens the network listener, so a Provider's `ready()` does not mean the port is reachable. Tests can send requests through the application's `fetch` boundary without a listener.

### Registering business capabilities

| Contribution | Entry |
| --- | --- |
| Configuration sections | `server/config/` and its aggregation entry |
| Business services | `server/providers/` or plugin `serviceProviders` |
| HTTP endpoints | Application route arrays or plugin `routes` |
| Database resources | `database/<connection>/` or plugin declarations |
| Plugins | `server/plugins.ts` |

Resolve existing database, logging, and job services from the host container. A plugin should not create another application container or duplicate host services, which would split connections, state, and disposal ownership.

### Requests and shared state

The container normally lives for the process; identity and input belong to each request. Never store a current user in a singleton field. Validate identity at the route boundary, pass necessary inputs to services, and pass transaction connections explicitly.

Use `app.paths` instead of assuming a working directory. Uploaded files and SQLite databases need persistent locations outside replaceable build output.

### Failure and shutdown

Create, check, and release resources in asynchronous lifecycle hooks. Cleanup must tolerate partial initialization and close only owned resources. Host startup policy, health checks, and process supervision should account for internal readiness as well.

For server services and deployment options, see [Service container, tokens, and DI](service-container.md) and [Deployment](../../manual/operations/deployment/overview.md).

## Command-line runtime

`@nocobase/app-cli` combines framework commands, application business commands, and plugin commands into one tree. Application metadata determines whether it loads source or deployment entries.

### Locating the application

The source entry searches upward from the working directory for application `package.json`. `nocobase.templateKind` identifies source; `nocobase.buildTarget` identifies deployment output. `NOCOBASE_APP_ROOT` selects an application without changing the working directory.

A deployment's `dist/cli/index.js` supplies its own location and needs neither a global CLI nor pnpm. Use the entry from the actual release to avoid resolving another project's command version.

```bash
pnpm nocobase commands --json
node dist/cli/index.js commands --json
```

### Business command namespaces

| Source | Declaration | Example |
| --- | --- | --- |
| Application | `cli/commands/orders/sync.ts` | `nocobase app orders sync` |
| Plugin | CLI contributions in `cli/plugins.ts` | `nocobase orders info` |
| Development tooling | Plugin `devCommands` and hooks | Retained only in source environments |

A plugin topic normally strips the scope and `app-plugin-` prefix. Packages producing the same topic conflict; registration order is not an override mechanism.

### Starting only needed services

Commands extending `AppCommand` can use `withApp()` to create, use, and dispose an application. Configuration reads and migrations usually do not need all background consumers. Call `app.start()` only when business behavior requires the complete lifecycle.

Importing a module should only declare commands. Top-level database connections would make help and discovery commands perform work. Development hooks are collected through the registered CLI; do not invoke internal build scripts around it.

### Output and delivery

Returned command data becomes the JSON envelope's `result`; progress belongs on stderr. Callers check exit codes, `ok`, `status`, and warnings. Rebuild after adding commands to include them in deployment output.

For application-side command authoring and plugin command integration, see [Commands](../app/ai-and-cli/commands.md). Plugin declarations are covered in [CLI extensions](../plugins/delivery/cli-extensions.md), and built-in options in [CLI reference](../reference/cli.md). For a standalone HTTP client, see [App CLI client](../app/ai-and-cli/app-cli.md).

## Application startup and lifecycle

Lifecycle stages separate service declarations, asynchronous initialization, consumer startup, and cleanup. Apps and plugins share this order, making dependency readiness explicit.

### Stage order

```text
Server: validate → register → locales → boot → routes → start → ready
Client: register → boot → render configuration → validation → start → ready
Shutdown: reverse Provider order
```

Each stage visits all Providers before the next stage starts. The server also handles template sample-data behavior after readiness; this is separate from a business request's transaction.

| Hook | Appropriate work |
| --- | --- |
| `register()` | Bind instances or lazy synchronous factories |
| `boot()` | Resolve dependencies, prepare asynchronously, register handlers |
| `start()` | Begin listeners, subscriptions, or consumers |
| `ready()` | Finish internal preparation after all Providers start |
| `shutdown()` | Stop and await owned resources |

Server route factories run after `boot()` and before `start()`. They can resolve services but cannot assume consumers are running. The browser host renders React only after successful application startup.

### Dependencies and ownership

Register factories first and resolve dependencies at the appropriate stage. Express required startup ordering in the aggregation entry rather than relying on incidental filenames.

Use `resolveIfCreated()` during cleanup so shutdown does not create a service for the first time. Owners close shared resources such as databases; consumers release only their own subscriptions, handlers, and handles.

### Failure and verification

Cleanup must tolerate partial initialization and repeated calls. Report cleanup failures instead of swallowing them, so the host can determine whether shutdown completed. Verify normal startup, missing dependencies, initialization failure, and shutdown while work is active.

`ready()` describes internal readiness. Listener, proxy, and database availability still need their respective health checks. See the complete ServiceProvider example in [Service container, tokens, and DI](service-container.md).

## Plugin loading and extensions

Plugins declare contributions through public entries and are explicitly assembled by the target application. Dependency installation, runtime registration, and business integration are separate steps.

### Independent runtime registration

| Runtime | Plugin entry | App entry |
| --- | --- | --- |
| Client | `package/client` | `client/plugins.ts` |
| Server | `package/server` | `server/plugins.ts` |
| CLI | `package/cli` | `cli/plugins.ts` |

Entries are optional. A Skills-only package may have none. Client registration does not enable a server entry, and server registration does not install page components.

### Resolving declarations

`defineClientPlugin()`, `defineServerPlugin()`, and `defineCliPlugin()` describe contributions. The application imports factories and adds their results to each runtime's declarations. Runtime resolution then registers services, constructs routes, loads resources, or mounts React Providers at the appropriate stage.

Imports should not query business data, start tasks, or open connections. Plugin options describe stable assembly settings. Deployment credentials belong in server configuration, never client plugin options.

### Dependencies and extension boundaries

Export service interfaces and tokens for other plugins to consume through public entries. Missing dependencies should fail clearly during composition or startup rather than require relative imports into another package's private files.

Client route component overrides replace page loaders while retaining plugin-owned paths and identity/access metadata. Independently distributed Registry assets provide editable UI source; they do not register runtime plugins.

### Verifying integration

Check actual runtime registration, database resource execution, route access, and the built application's behavior. `plugin inspect` reads static declarations and does not establish business functionality. Registration snapshots identify declared plugins, not every capability actually used.

See [Plugin management](../app/capabilities/plugin-management.md) and [Components and tokens](../plugins/client/components-and-tokens.md).

## React Providers

A React Provider supplies page-tree context such as forms, themes, or shared interaction state. It is a React component receiving `children`, with a different role from a ServiceProvider that registers application services.

### Declaring a Provider

Place this module in the application's aggregation entry or contribute it through a plugin's `reactProviders`:

```tsx
import { createContext, useState, type PropsWithChildren } from 'react';
import { defineClientReactProviders } from '@nocobase/app-client/plugins';

export const CompactContext = createContext({
  compact: false,
  setCompact: (_value: boolean) => {},
});

function CompactProvider({ children }: PropsWithChildren) {
  const [compact, setCompact] = useState(false);
  return <CompactContext.Provider value={{ compact, setCompact }}>
    {children}
  </CompactContext.Provider>;
}

export default defineClientReactProviders([
  { name: 'orders.compact', layer: 'extension', component: CompactProvider },
]);
```

The example preference lives only in this React tree and resets on reload. Add browser storage or an API separately when persistence is needed.

### Ordering and mounting

The runtime orders Providers outer-to-inner by `layer` and explicit `before` / `after` constraints. Declare ordering when another context is actually required, using stable, non-conflicting names.

Resolving declarations does not execute components. Providers mount when the host renders `AppClientRoot` after startup. Effects must clean up subscriptions and tolerate React development remount checks.

### Working with services

ServiceProviders own application service registration and lifecycle. React Providers can resolve those services and adapt their subscribed state for components. Do not create shared connections during render or assume `useService()` subscribes to object changes.

Test context availability, rerendering after updates, and unmount cleanup. Extend the existing aggregation entry rather than creating a disconnected page tree.

Continue with [Service container, tokens, and DI](service-container.md) and [Components and tokens](../plugins/client/components-and-tokens.md).

## Interfaces and implementation

- [Client runtime, plugin composition, and React Provider contract](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/README.md)
- [Default client runtime declaration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/templates/app-template-default/client/runtime.ts)
- [Server Application and lifecycle](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/application/index.ts)
- [Default server runtime declaration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/templates/app-template-default/server/runtime.ts)
- [Server plugin contracts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/plugins/index.ts)
- [CLI runtime and contributions](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-cli/README.md)
- [Provider registry](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/registry.ts)
