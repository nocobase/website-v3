---
title: Dependency injection container
metaDescription: Deep dive into @nocobase/service-provider's container state machine, ServiceToken identity and peerDependencies packaging boundaries, ServiceProviderRegistry phase barriers, and client/server integration and testing patterns.
---

`@nocobase/service-provider` supplies a single service container, token contract, and `ServiceProvider` lifecycle model shared by both the Server (`Application.container`) and Client (`ClientApplication.container` / `services`) runtimes. It separates how callers consume a service from how the application constructs and tears it down.

Browser and Server runtimes each own an independent container, instances, and lifecycle; sharing TypeScript types or token modules never shares in-memory objects across the network. Pure helpers with a single caller do not need the container; use `ServiceContainer` and `ServiceProvider` when capabilities are shared across entrypoints, swappable in tests, or backed by startup and teardown resources. See [Startup lifecycle](startup-lifecycle.md) for the full boot timeline and [Service tokens reference](../reference/service-tokens.md) for built-in framework tokens.

## ServiceContainer state machine and API

`ServiceContainer` implements the read-only `ServiceResolver` interface (`has`, `resolve`, `resolveIfCreated`) alongside `instance` and `singleton` registration methods.

### Core API and standalone example

| Method | Behavior and guarantees |
| --- | --- |
| `instance(token, value)` | Binds an already-created value directly in the `created` state; throws if `token` is already bound |
| `singleton(token, factory)` | Registers a synchronous lazy factory in the `pending` state; creates and caches one instance on first `resolve()` |
| `has(token)` | Checks whether `token` is registered without triggering factory execution |
| `resolve(token)` | Resolves the service instance; throws on missing registration, circular dependency, or cached factory error |
| `resolveIfCreated(token)` | Returns the instance only when the binding is in the `created` state, otherwise `undefined` (never instantiates or rethrows) |

The standalone snippet below demonstrates lazy singletons, dependency resolution via `resolver`, and `resolveIfCreated()`:

```ts
import {
  ServiceContainer,
  createServiceToken,
} from '@nocobase/service-provider';

interface Clock {
  now(): number;
}
interface AuditFormatter {
  format(message: string): string;
}

const clockToken = createServiceToken<Clock>('example.clock');
const formatterToken = createServiceToken<AuditFormatter>('example.formatter');

const container = new ServiceContainer();
container.instance(clockToken, { now: () => Date.now() });
container.singleton(formatterToken, (resolver) => {
  const clock = resolver.resolve(clockToken);
  return { format: (message) => `[${clock.now()}] ${message.trim()}` };
});

container.resolveIfCreated(formatterToken); // undefined (not created yet)
const formatter = container.resolve(formatterToken);
formatter.format('  ready  ');
```

Inside applications and plugins, always use the host-provided `app.container` rather than creating ad-hoc global containers per page, request, or plugin.

### Four binding states and error guarantees

Every binding inside `ServiceContainer` tracks one of four states (`pending`, `creating`, `created`, or `failed`):

```text
instance(token, value) ─────────────────────────▶ created
singleton(token, fn) ─▶ pending ─▶ creating ────▶ created
                                      │
                                      └─────────▶ failed (error cached permanently)
```

These transitions enforce four strict guarantees:

- **Duplicate registration rejected**: calling `instance()` or `singleton()` twice for the same `token` throws `Service "<name>" is already registered.`, preventing silent overwrites.
- **Circular dependency detection**: while a factory executes, its token stays in `creating` on the `resolving` stack; re-entering any active token immediately throws `Circular service dependency detected: A -> B -> A.`.
- **Permanent failure caching**: if a factory throws, the binding transitions to `failed` and caches `error`; every subsequent `resolve()` rethrows that cached error without re-running the factory. Never treat `resolve()` as an implicit retry loop; implement explicit recovery inside the service.
- **Synchronous factories only**: `ServiceFactory<T>` is synchronous by design. Do not return a `Promise` as the service value or perform database or network I/O inside a factory; place asynchronous initialization in `ServiceProvider.boot()` or `start()`.

## ServiceToken identity and packaging boundary

`ServiceToken<T>` provides both compile-time type safety and the runtime lookup key inside `ServiceContainer`. Understanding its identity semantics is critical for cross-plugin interoperability.

### Reference equality and public re-export rules

`createServiceToken<T>(name)` rejects empty or whitespace-only names and returns `Object.freeze({ name })`. Internally, `ServiceContainer` stores bindings in a `Map<ServiceToken<unknown>, ServiceBinding>`, matching keys by **object reference equality** rather than the `name` string:

- Calling `createServiceToken('orders.service')` twice creates two distinct frozen objects that never match in the container.
- The `name` string is used exclusively for diagnostics (missing-service errors and cycle traces).

When sharing a service across modules or plugins, define the interface and token in a dedicated contract module (such as `server/tokens.ts` or `client/tokens.ts`) and re-export both from the package's public subpath entrypoint (`server/index.ts` or `client/index.ts`):

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticeFormatter {
  format(text: string): string;
}

export const noticeFormatterToken: ServiceToken<NoticeFormatter> =
  createServiceToken<NoticeFormatter>('@example/notice/formatter');

// server/index.ts
export { noticeFormatterToken } from './tokens.js';
export type { NoticeFormatter } from './tokens.js';
```

Consumers must import the original token from the owning package's public subpath rather than recreating it with the same string or deep-importing private source files.

### Preventing dual-copy token splits with peerDependencies

Even with identical source code, installing or bundling two physical copies of a module splits token identity at runtime:

1. The provider loads copy A, runs `createServiceToken()` to obtain `tokenA`, and registers it in `app.container`.
2. The consumer loads copy B, runs `createServiceToken()` to obtain `tokenB`.
3. Although `tokenA.name === tokenB.name`, `tokenA !== tokenB`, so `app.container.resolve(tokenB)` throws `Service "..." is not registered.`.

To prevent dual-copy splits, plugins must declare `@nocobase/service-provider` and any owning plugin whose tokens they consume under `peerDependencies` so they resolve to the host application's single shared instance, and keep runtime subpaths external during plugin builds. See [Project conventions](../reference/project-conventions.md) and [Server extensions](../plugins/extensions/server.md) for package boundary rules.

## ServiceProvider and ServiceProviderRegistry lifecycle model

`ServiceProvider<TApplication>` groups service registration with resource lifecycle hooks, orchestrated by `ServiceProviderRegistry` through phase-by-phase barriers.

### Registration constraints and phase barriers

A `ServiceProvider` subclass declares a unique `readonly name: string` and overrides any needed lifecycle hooks: synchronous `register()`, plus asynchronous `boot()`, `start()`, `ready()`, and `shutdown()` (all default to no-ops).

`ServiceProviderRegistry` enforces the following invariants:

- **Pre-registration only**: `add(provider)` is allowed only while the registry phase is `new` (before `registerAll()`). Providers cannot be added dynamically after startup begins.
- **Unique provider names**: adding a second provider with the same `name` immediately throws `Service provider "<name>" is already registered.`.
- **Phase-by-phase barrier**: execution advances globally as `registerAll()` → `bootAll(options?)` → `startAll()` → `readyAll()` → reverse `shutdown()`. Every provider completes phase N before any provider starts phase N+1.
- **Optional ordered boot**: `bootAll({ first, afterFirst })` boots a named provider first and runs `afterFirst` before booting all remaining `registered` providers. The server `Application` uses this to boot `@nocobase/app-server/database`, run `attachConfigStore()` and `registerLocales()`, and then boot business providers; see [Startup lifecycle](startup-lifecycle.md).

### Hook responsibilities and safe teardown with resolveIfCreated()

| Hook | Sync or async | Recommended work |
| --- | --- | --- |
| `register()` | Sync | Bind services via `instance()` or `singleton()`; avoid network I/O, database access, or early reads of writable config |
| `boot()` | Async | Resolve dependencies, read effective config, verify connections, or register event and queue handlers |
| `start()` | Async | Start owned subscriptions, timers, consumers, or background loops |
| `ready()` | Async | Perform internal readiness work once all providers have started |
| `shutdown()` | Async | Stop and await cleanup of resources owned by this provider in reverse order |

Always inspect lazy singletons with `resolveIfCreated()` inside `shutdown()` so an early startup failure never instantiates a service solely to tear it down:

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';

interface MetricsFlusher {
  start(): Promise<void>;
  close(): Promise<void>;
}

export const metricsFlusherToken =
  createServiceToken<MetricsFlusher>('app.metrics-flusher');

export class MetricsProvider extends ServiceProvider<Application> {
  public readonly name = 'app.metrics';

  public override register(): void {
    this.app.container.singleton(metricsFlusherToken, () => createFlusher());
  }

  public override async start(): Promise<void> {
    await this.app.container.resolve(metricsFlusherToken).start();
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolveIfCreated(metricsFlusherToken)?.close();
  }
}
```

Omit empty `boot()`, `start()`, or `shutdown()` methods when a provider manages no external resources, and never close shared host services (such as `DatabaseManager` or logging) obtained from the container.

## Client and server container integration patterns

While both runtimes share the same container implementation, React rendering on the browser and concurrent request handling on Node.js impose distinct integration rules.

### Client container, useService(), and React Provider boundary

On the client, `@nocobase/app-client` exposes `useService(token)` as a thin synchronous lookup against `ClientApplication.services`:

```ts
export function useService<T>(token: ServiceToken<T>): T {
  return useClientApplication().services.resolve(token);
}
```

`useService()` returns the service reference directly and does **not** subscribe React to mutations inside the service. When a client service holds reactive state that components render, bridge it with `useSyncExternalStore`:

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { useService } from '@nocobase/app-client';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';
import { useSyncExternalStore } from 'react';

export class CompactPreferenceService {
  private compact = false;
  private readonly listeners = new Set<() => void>();

  public getSnapshot = (): boolean => this.compact;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public setCompact(value: boolean): void {
    if (value === this.compact) return;
    this.compact = value;
    for (const listener of this.listeners) listener();
  }
}

export const compactPreferenceToken =
  createServiceToken<CompactPreferenceService>('orders.compact-preference');

export class CompactPreferenceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'orders.compact-preference';

  public override register(): void {
    this.app.container.singleton(
      compactPreferenceToken,
      () => new CompactPreferenceService(),
    );
  }
}

export function useCompactPreference() {
  const service = useService(compactPreferenceToken);
  const compact = useSyncExternalStore(service.subscribe, service.getSnapshot);
  return { compact, setCompact: (next: boolean) => service.setCompact(next) };
}
```

Ensure `getSnapshot()` returns a referentially stable value when state has not changed so `useSyncExternalStore` avoids redundant re-renders.

Keep the distinction between the two client provider concepts clear:

- **ServiceProvider**: registers long-lived application services into `ClientApplication.container` and manages lifecycle hooks outside the React tree.
- **React Provider**: a React component taking `children` mounted inside `AppClientProviders` to supply component-tree context (such as theme, form state, or scoped UI state). See [Plugin assembly](plugin-assembly.md) and [Client extensions](../plugins/extensions/client.md) for React Provider ordering, and [Client services and container](../app/client/services-and-container.md) for application wiring.

### Server container, request-state isolation, and multi-entrypoint reuse

Server domain classes should accept their dependencies (such as `DatabaseManager`) via constructor injection while their `ServiceProvider` resolves framework tokens inside `register()`, keeping business logic decoupled from `Application` and HTTP frameworks:

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  databaseManagerToken,
  type DatabaseManager,
  type RepositoryPolicy,
} from '@nocobase/db';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';

export class OrdersService {
  public constructor(private readonly database: DatabaseManager) {}

  public async list(policy: RepositoryPolicy) {
    return this.database.repository('orders').withPolicy(policy).findMany({
      select: (s) => s.fields('id', 'title'),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
  }
}

export const ordersServiceToken =
  createServiceToken<OrdersService>('app.orders-service');

export class OrdersServiceProvider extends ServiceProvider<Application> {
  public readonly name = 'app.orders';

  public override register(): void {
    this.app.container.singleton(
      ordersServiceToken,
      (resolver) => new OrdersService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

Follow two strict isolation rules for server singletons:

- **Never store request state on singleton fields**: container singletons live across the process lifetime and serve concurrent requests simultaneously. Never store the current user, an active transaction connection, a `RepositoryPolicy`, or a per-request `AbortSignal` on instance properties; pass them explicitly as method arguments. See [Repositories and data access](../app/database/repositories.md) for transaction and policy patterns.
- **Pass explicit actors across entrypoints**: the same container service serves HTTP routes, CLI commands, and background jobs. Because CLI commands and jobs have no browser session, each caller must construct an explicit system actor and `RepositoryPolicy` rather than assuming implicit administrator privileges. See [Server services and container](../app/server/services-and-container.md) for application-side registration.

## Testing with containers and test doubles

Because `ServiceContainer` rejects duplicate registration on an existing token, swap implementations during container or test assembly rather than mutating bindings on a running application. Match the test level to what you are verifying:

1. **Direct class unit tests** (no container): instantiate the service class directly with fake constructor dependencies (`new OrdersService(fakeDatabase)`) for fast, isolated domain rule tests.
2. **Isolated container and provider tests**: create a fresh `new ServiceContainer()`, bind test doubles via `container.instance(depToken, fakeDep)`, run `provider.register()`, and assert lazy instantiation (`resolveIfCreated()` returns `undefined` first), singleton identity, and `shutdown()` cleanup:

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { databaseManagerToken, type DatabaseManager } from '@nocobase/db';
import { describe, expect, it, vi } from 'vitest';
import { OrdersServiceProvider, ordersServiceToken } from './orders-provider.js';

describe('OrdersServiceProvider', () => {
  it('binds a lazy singleton backed by the injected database', () => {
    const container = new ServiceContainer();
    const fakeDatabase = { repository: vi.fn() } as unknown as DatabaseManager;
    container.instance(databaseManagerToken, fakeDatabase);

    new OrdersServiceProvider({ container } as never).register();

    expect(container.resolveIfCreated(ordersServiceToken)).toBeUndefined();
    const first = container.resolve(ordersServiceToken);
    const second = container.resolve(ordersServiceToken);
    expect(second).toBe(first);
  });
});
```

3. **Full assembly and integration tests**: use the application test harnesses (server integration assembly, or client `renderWithApp()` with in-process `fetch` injection) to verify real plugin wiring, public token exports, and peer-dependency deduplication end to end.

See [Testing and verification](../plugins/delivery/testing.md) for test utilities, [Service tokens reference](../reference/service-tokens.md) for built-in tokens, and [Server services and container](../app/server/services-and-container.md) plus [Client services and container](../app/client/services-and-container.md) for application guides.

## Related documentation

- Three-runtime boot order, rollback, and graceful shutdown: [Startup lifecycle](startup-lifecycle.md)
- Plugin declarations and React Provider ordering: [Plugin assembly](plugin-assembly.md)
- Built-in framework service tokens: [Service tokens reference](../reference/service-tokens.md)
- Application-level server service wiring: [Server services and container](../app/server/services-and-container.md)
- Application-level client service wiring: [Client services and container](../app/client/services-and-container.md)
- Plugin server services and token exports: [Server extensions](../plugins/extensions/server.md)
- Plugin client services and React Providers: [Client extensions](../plugins/extensions/client.md)
- Server and client integration testing: [Testing and verification](../plugins/delivery/testing.md)
