---
title: Dependency injection container
metaDescription: "Deep dive into @nocobase/service-provider's architecture: the four-state ServiceContainer state machine, ServiceToken object identity and dual-copy splits, ServiceProvider collaboration boundaries, client/server runtime constraints, and test doubles."
---

`@nocobase/service-provider` provides a unified service container and token contract model for both the NocoBase 3 server (`Application.container`) and client (`ClientApplication.container` / `services`).

Unlike frameworks built on decorators (`@Injectable`), `reflect-metadata`, or implicit automatic scanning, NocoBase 3 deliberately chooses an **explicit, lightweight design with zero build magic**: strongly typed `ServiceToken` objects serve as lookup keys, each application instance owns an independent lazy-singleton `ServiceContainer`, and `ServiceProvider`s wire service registration into the application lifecycle. The server and browser each maintain completely isolated containers and lifecycles; in-memory objects are never shared across the network.

> [!TIP]
> This page is for developers who want to understand the underlying container mechanics or troubleshoot cross-package dependency issues. For step-by-step guides to writing application services, see [Server services and container](../app/server/services-and-container.md) and [Client services and container](../app/client/services-and-container.md). For full phase barriers and three-runtime startup order, see [Startup lifecycle](startup-lifecycle.md). For built-in tokens, see [Service tokens](../reference/service-tokens.md).

::figure di-container | NocoBase 3 dependency injection container and token identity model

## `ServiceContainer` state machine and core guarantees

At the type level, the container splits into a read-only lookup view `ServiceResolver` (for business factories and restricted contexts) and the full binding interface `ServiceContainer` (for registration inside `ServiceProvider.register()`):

| Method | Interface | Behavior and boundaries |
| --- | --- | --- |
| `instance(token, value)` | `ServiceContainer` | Binds an existing object and enters the `created` state directly; throws on duplicate binding |
| `singleton(token, factory)` | `ServiceContainer` | Registers a synchronous lazy factory in the `pending` state; constructs and caches the singleton on first `resolve()` |
| `has(token)` | `ServiceResolver` | Checks whether a token is registered without invoking its factory |
| `resolve(token)` | `ServiceResolver` | Returns the instance; throws immediately if unregistered, in a circular dependency, or previously failed |
| `resolveIfCreated(token)` | `ServiceResolver` | Returns the instance only when the binding is in the `created` state, otherwise returns `undefined` (never triggers construction or rethrows failures) |

Each binding moves through the four states shown in the diagram (`pending` → `creating` → `created` / `failed`), upholding four runtime guarantees:

- **Rejects duplicate bindings**: calling `instance()` or `singleton()` again for the same token throws `Service "<name>" is already registered.`, preventing later registrations from silently overwriting earlier ones.
- **Circular dependency detection**: while a factory runs, its token stays in `creating` on the resolution stack; if nested resolution hits any token already on the stack, it immediately throws with the full cycle chain (`A -> B -> A`).
- **Permanent failure caching**: if a factory throws, the binding moves to `failed` and caches the original error; subsequent `resolve()` calls rethrow that exact error without silently retrying construction. Reconnection or fallback recovery belongs inside the service itself.
- **Strictly synchronous factories**: a `singleton` factory must return its service instance synchronously and must not perform database or network I/O; put asynchronous initialization in `ServiceProvider.boot()` or `start()`.

Always use the host-supplied `app.container` in application and plugin code; never create separate global containers per request, page, or plugin.

## `ServiceToken` object identity and cross-package dual-copy splits

`createServiceToken<T>(name)` validates that `name` is non-blank and returns a frozen object `Object.freeze({ name })`. Internally, `ServiceContainer` stores bindings in a `Map<ServiceToken<unknown>, ServiceBinding>`, matching keys by **object reference equality (`===`)** rather than the string `name`:

- Calling `createServiceToken('orders.service')` twice produces two distinct objects that never match in the container;
- `name` is used exclusively for error messages and circular dependency diagnostics.

In multi-package or plugin scenarios, if dependency installation or bundling produces two physical copies of a module, the `tokenA` registered by the provider and the `tokenB` imported by the consumer fail reference equality and throw `Service "..." is not registered.` (compare the lower half of the diagram). The framework prevents this with three engineering rules (see [Project conventions](../reference/project-conventions.md) and [Server extensions](../plugins/extensions/server.md)):

1. **Single contract export**: the providing package defines the interface and token in a dedicated contract module and re-exports them from its public subpath; consumers import only from that public export and never recreate tokens or deep-import internal source files.
2. **Align instances with `peerDependencies`**: plugins must declare `@nocobase/service-provider` and any token-providing plugin in `peerDependencies` so they resolve to the host's single shared runtime module instance.
3. **Externalize runtime imports in builds**: plugin builds must mark runtime dependency subpaths as external so they are never bundled inline into a private copy.

## Collaboration boundaries between `ServiceProvider` and the container

`ServiceProvider` is the unified entrypoint for writing container bindings and hooking into application startup and shutdown. For full phase-barrier orchestration, priority boot, and three-runtime startup sequences, see [Startup lifecycle](startup-lifecycle.md). When working with the container, observe three rules:

- **Register all bindings synchronously in `register()`**: every `instance()` and `singleton()` binding must be registered before the sync phase completes; once startup begins, the registry freezes and no further providers can be added dynamically.
- **Always use `resolveIfCreated()` during shutdown**: if startup fails partway through, the runtime calls `shutdown()` in reverse order on every provider that was reached. Calling `resolveIfCreated()` ensures you tear down only singletons that were actually instantiated, avoiding accidentally triggering lazy construction just to close them.
- **Release only owned resources**: never close shared framework services borrowed from the container (such as `DatabaseManager` or logging services) inside `shutdown()`.

## Client/server boundaries and test doubles

### Client vs. server runtime constraints

Both runtimes share the exact same container implementation, but they are constrained respectively by React's browser rendering model and Node.js's concurrent request model:

| Dimension | Client (`ClientApplication`) | Server (`Application`) |
| --- | --- | --- |
| **Container role** | `ServiceProvider` runs outside the React render tree to manage cross-page app-level services and resource teardown; `React Provider` supplies UI context inside the component tree, keeping the two responsibilities separate | `ServiceProvider` assembles process-wide singleton services shared by HTTP routes, CLI commands, and background jobs |
| **State and concurrency boundary** | `useService(token)` only returns the service reference synchronously; it neither subscribes to field mutations nor triggers re-renders. Mutable state that drives UI must bridge through `useSyncExternalStore` with referentially stable snapshots | Singletons are shared across all concurrent requests; **never store request-scoped data on instance fields** (current user, active transaction `tx`, `RepositoryPolicy`, `AbortSignal`). Always pass them explicitly as method arguments |
| **Identity and authorization propagation** | Carried consistently by frontend services alongside the browser session | CLI commands and background jobs have no browser session; each entrypoint must construct an explicit actor and data policy when invoking business services (see [Reading and writing with Repository](../app/database/repositories.md)) |

### Test doubles under the non-overridable constraint

Because `ServiceContainer` rejects binding the same token twice, test doubles must be injected during **assembly** rather than mutating existing bindings after startup. In practice, tests fall into three tiers by granularity:

1. **Pure unit tests (bypassing the container)**: pass fake dependencies directly to the business class constructor with zero container or lifecycle overhead.
2. **Isolated container tests**: instantiate a standalone `new ServiceContainer()`, pre-bind dependency doubles with `instance()`, and invoke the target provider's `register()` / `shutdown()` to verify lazy instantiation, singleton reuse, and teardown.
3. **Assembly integration tests**: boot the real container and plugin registration pipeline via the application test harness so token dual-copy splits or missing registrations cannot slip past isolated unit tests (see [Testing](../plugins/delivery/testing.md)).

## Related documentation

- Three-runtime startup sequence, global phase barriers, and failure rollback: [Startup lifecycle](startup-lifecycle.md)
- Three-runtime plugin assembly and React Provider ordering: [Plugin assembly](plugin-assembly.md)
- Built-in framework service tokens: [Service tokens](../reference/service-tokens.md)
- Application hands-on guides: [Server › Services and container](../app/server/services-and-container.md), [Client › Services and container](../app/client/services-and-container.md)
- Plugin extension guides: [Developing plugins › Server extensions](../plugins/extensions/server.md), [Developing plugins › Client extensions](../plugins/extensions/client.md)
