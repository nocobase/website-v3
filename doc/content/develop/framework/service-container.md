---
title: "Service container, tokens, and DI"
metaDescription: Use @nocobase/service-provider containers, service tokens, ServiceProviders, and lifecycle hooks across client and server runtimes.
---

A service container separates consumers from construction. Consumers depend on interfaces and tokens, while application composition selects implementations. `@nocobase/service-provider` supplies the same containers, tokens, and `ServiceProvider` lifecycle mechanisms to applications and plugins on both client and server. Browsers and servers own separate containers and instances; sharing a contract does not share an in-memory object across the network.

Put business behavior in a Service and registration or resource lifecycle in a Provider. A pure function with one caller usually needs no container. Use a `ServiceProvider` when multiple entry points share behavior, implementations need replacement, or resources need startup and cleanup management.

## ServiceContainer API

### Registration and resolution

```ts
import { ServiceContainer, createServiceToken } from '@nocobase/service-provider';

interface Titles { normalize(value: string): string }
const titlesToken = createServiceToken<Titles>('example.titles');
const container = new ServiceContainer();
container.singleton(titlesToken, () => ({ normalize: (value) => value.trim() }));

const titles = container.resolve(titlesToken);
console.log(titles.normalize('  Order  ')); // Order
```

This standalone example creates its own container. Application code should use the existing `app.container` instead of creating global containers per page, request, or plugin.

| Method | Behavior |
| --- | --- |
| `instance(token, value)` | Bind an existing value |
| `singleton(token, factory)` | Create synchronously on first resolution and reuse the instance |
| `resolve(token)` | Resolve, throwing for missing or circular dependencies |
| `has(token)` | Check binding without creating it |
| `resolveIfCreated(token)` | Return an existing instance or `undefined` |

### Supplying dependencies

A singleton factory receives a resolver. Resolve dependencies there and pass them to business constructors, allowing tests to supply substitutes without an application object.

Factories are synchronous. Establish connections and other asynchronous resources through `ServiceProvider` lifecycle hooks rather than binding a Promise as a service.

### Scope and failure

Singleton means one container, not one deployment or all browser windows. There is no automatic request scope; pass identities, transactions, and cancellation signals explicitly.

Duplicate bindings and circular dependencies fail. Failed factories retain their failure state rather than retrying automatically. Recoverable connections need an explicit recovery strategy inside the service.

## Service contracts and tokens

A service contract defines what consumers can do; a token locates its implementation in the container. Exporting both from a public module lets apps, plugins, and tests share a contract without importing private classes.

### Defining a stable entry

```ts
import { createServiceToken } from '@nocobase/service-provider';

export interface TitleService {
  normalize(value: string): string;
}

export const titleServiceToken =
  createServiceToken<TitleService>('@example/orders/title-service');
```

Implementations can change while consumers depend on `TitleService`. Re-export the contract and token from the provider's public client or server entry, and declare that package as a consumer dependency.

### Object identity and packaging

Every `createServiceToken()` call creates a new object. Equal strings do not make equal tokens. Import the original exported token instead of recreating it.

Duplicate installations, private deep imports, and bundling can create multiple runtime copies. Align shared dependencies with peer ranges and inspect duplicates and package exports.

### Contract design, evolution, and substitutes

Return business data and specify asynchronous behavior, errors, and resource ownership. Requiring an entire Application, Hono Context, or component instance in every method couples the service to its host.

Client and server can share data types, but tokens do not resolve over the network. Browser services implement remote operations through API clients. Shared interfaces must not pull private server dependencies into browser bundles.

Required new methods and changed return semantics affect consumers and need coordinated versions and tests. Containers reject duplicate bindings; choose test substitutes during composition instead of overwriting live registrations.

## Client and server integration

| Location | Registration | Consumption |
| --- | --- | --- |
| Application client | Application client ServiceProvider, wired through its runtime | `useService()` in React; constructor arguments in ordinary services |
| Plugin client | `serviceProviders` in `client/plugin.ts` | Import the public Token and use the current client container |
| Application server | Application Provider collection, wired through its runtime | Resolve with `app.container.resolve()` and pass dependencies to business code |
| Plugin server | `serviceProviders` in `server/plugin.ts` | Use the host container and application-managed lifecycle |

Application Providers are commonly collected in `client/service-provider.ts` and `server/providers/index.ts`; follow the files referenced by the current runtime. A file's existence does not register it. See [Client services](../app/client/client-services.md), [Services and providers](../app/server/services-and-providers.md), and [Manifest and exports](../plugins/start/manifest-and-exports.md) for integration steps.

### Client services and subscribable state

Client services hold cross-page business behavior, request wrappers, or shared state. Components present it; services expose independently callable behavior. Temporary form input usually stays in components or React Context.

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { useService } from '@nocobase/app-client';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { useSyncExternalStore } from 'react';

export class CompactPreference {
  private value = false;
  private listeners = new Set<() => void>();
  getSnapshot = () => this.value;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  set(value: boolean) {
    if (value === this.value) return;
    this.value = value;
    for (const listener of this.listeners) listener();
  }
}
export const compactToken = createServiceToken<CompactPreference>('orders.compact');

export class CompactServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'orders.compact';
  register() {
    this.app.container.singleton(compactToken, () => new CompactPreference());
  }
}

export function useCompact() {
  const service = useService(compactToken);
  const value = useSyncExternalStore(service.subscribe, service.getSnapshot);
  return { value, set: (next: boolean) => service.set(next) };
}
```

Add `CompactServiceProvider` to the application's client `serviceProviders` or the plugin's contribution array. Components call `useCompact()` to read and update the preference.

`useService()` resolves a service without subscribing. `useSyncExternalStore` connects updates to React and removes listeners on unmount. Snapshots must remain stable while values are unchanged; allocating a new snapshot object on every read can cause unnecessary updates.

**Calling the server:** Use the configured HTTP client through `useApiClient()`, `apiClientToken`, or constructor injection. Forward cancellation signals to requests and let the UI handle loading, failures, and retries. Cached browser permissions and user objects are not server authorization. Clear identity-specific state and request caches when identities change.

**Ownership and tests:** This example stores only in-memory state. Providers own connections and global listeners; components own their local subscriptions. Test singleton sharing, rerendering after updates, and listener cleanup.

Related: [HTTP routes, middleware, repository routes, and API Client](http-and-repository-routes.md) and [Overview and runtime lifecycle](overview-and-runtime.md).

### Server services and request boundaries

Server services centralize business rules so HTTP, CLI, and background work can share behavior. Entry points validate input and establish identity; data policies and business constraints travel explicitly through the call chain.

The following example assumes an `orders` Collection with `id` and `title` fields:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrdersService {
  constructor(private readonly database: DatabaseManager) {}

  async list(policy: RepositoryPolicy) {
    return this.database.repository('orders').withPolicy(policy).findMany({
      select: (s) => s.fields('id', 'title'),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
  }
}
```

A `ServiceProvider` resolves `databaseManagerToken`, injects it into `OrdersService`, and registers a business token. Routes resolve the service and pass policies derived from authorization, never policies trusted directly from request input.

**Keep request state out of singletons:** Do not store current users, transactions, or request input in service fields, because concurrent calls could overwrite each other. Pass them as arguments. Convert HTTP Context into a small business context at the route boundary instead of coupling services to a Web framework.

**Transactions and external effects:** For atomic multi-step writes, create a transaction and obtain Repositories from its callback connection. Do not use that connection after the callback finishes. Mail, HTTP calls, and queue submissions do not normally roll back with the database. Arrange them after commit, with retries and idempotency identifiers appropriate to the business. Database commit and notification delivery are separate outcomes; durable delivery requirements need explicit persisted pending work and recovery.

**Multiple entry points and tests:** CLI and background tasks lack browser identity. Define their execution principal and allowed data scope rather than assuming administrative access. Unit-test rules and use real database tests for policies, transactions, and concurrency. See [Services and providers](../app/server/services-and-providers.md) and [Database engine and query syntax](database-engine.md).

## ServiceProvider plugin walkthrough and lifecycle

For plugin integration by runtime, see [Client services and i18n](../plugins/client/services-and-i18n.md) and [Services and permissions](../plugins/server/services-and-permissions.md); [Background jobs and i18n](../plugins/server/background-jobs-and-i18n.md) covers task resources. React component context is covered separately in [React Context and Providers](../plugins/client/context-and-providers.md).

### Scaffolding a plugin with ServiceProviders

If you are working with an agent, you can request the structure directly:

```text
Organize ServiceProviders for the notice feature: a reusable text preview service on the Server,
and shared layout preferences on the Client. Register each in its own container,
make Tokens and public entries clear, and test lazy creation and instance reuse.
```

This example plugin is named `notice-services`. Run commands from the App root; file paths below are relative to `packages/app-plugin-notice-services/`:

```bash
pnpm create @nocobase/plugin@beta notice-services --with server.service-providers --with client.service-providers
```

The scaffold connects Providers, aggregation files, and declarations on both sides. Keep those connections while implementing the services.

### Server contract, Token, implementation, and registration

Replace `server/tokens.ts`:

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreview {
  readonly text: string;
  readonly length: number;
}
export interface NoticeServicesService {
  preview(text: string): NoticePreview;
}
export const noticeServicesServiceToken: ServiceToken<NoticeServicesService> =
  createServiceToken<NoticeServicesService>(
    '@nocobase/app-plugin-notice-services/service',
  );
```

Replace `server/services/notice-services.ts`:

```ts
import type { NoticePreview, NoticeServicesService } from '../tokens.js';

export class DefaultNoticeServicesService implements NoticeServicesService {
  public preview(text: string): NoticePreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

Keep the generated registration pattern in `server/providers/notice-services.ts`:

```ts
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { DefaultNoticeServicesService } from '../services/notice-services.js';
import { noticeServicesServiceToken } from '../tokens.js';

export interface NoticeServicesProviderApplication {
  readonly container: ServiceContainer;
}

export class NoticeServicesProvider extends ServiceProvider<NoticeServicesProviderApplication> {
  public readonly name: string = '@nocobase/app-plugin-notice-services';

  public override register(): void {
    this.app.container.singleton(
      noticeServicesServiceToken,
      () => new DefaultNoticeServicesService(),
    );
  }
}
```

`singleton` creates the value on first resolution and returns that same instance within one App container. `instance(token, value)` registers an existing value. Factories are synchronous; asynchronous preparation belongs in lifecycle methods.

`server/providers/index.ts` exports Provider constructors, and `server/plugin.ts` contributes them as `serviceProviders`. Do not instantiate Providers in that array or start connections and timers while importing a module.

Routes and other Providers resolve `app.container.resolve(noticeServicesServiceToken)`. To expose the capability to another plugin, keep the default export in `server/index.ts` and add:

```ts
export { noticeServicesServiceToken } from './tokens.js';
export type { NoticeServicesService, NoticePreview } from './tokens.js';
```

Consumers import the original Token from `@nocobase/app-plugin-notice-services/server`. Recreating a Token with the same string creates another identity. Declare the shared `@nocobase/service-provider` runtime as a peer to avoid duplicate identities.

### Client service and container

Create `client/services/preferences.ts`:

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreferences {
  isCompact(): boolean;
  setCompact(value: boolean): void;
}
export const noticePreferencesToken: ServiceToken<NoticePreferences> =
  createServiceToken<NoticePreferences>(
    '@nocobase/app-plugin-notice-services/preferences',
  );

export class DefaultNoticePreferences implements NoticePreferences {
  private compact = false;
  public isCompact(): boolean {
    return this.compact;
  }
  public setCompact(value: boolean): void {
    this.compact = value;
  }
}
```

Replace `client/providers/notice-services.ts`:

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  DefaultNoticePreferences,
  noticePreferencesToken,
} from '../services/preferences.js';

export class NoticeServicesServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-notice-services';
  public override register(): void {
    this.app.container.singleton(
      noticePreferencesToken,
      () => new DefaultNoticePreferences(),
    );
  }
}
```

Keep registration in `client/providers/index.ts` and `client/plugin.ts`. In an existing React component, call `useService(noticePreferencesToken)` from `@nocobase/app-client`. Ordinary functions can receive the service as an argument; avoid a global container variable.

These preferences belong only to the current browser App instance and reset on refresh. `setCompact()` does not trigger a React render: use state, subscriptions, or a React Provider for reactive UI. A `ServiceProvider` manages services; a React Provider supplies component-tree context. For persistent preferences, use an API rather than assuming the Client and Server share state.

### Lifecycle responsibilities

| Phase | Appropriate work |
| --- | --- |
| `register()` | Synchronously bind instances and lazy factories; no network or database work |
| `boot()` | Check dependencies and perform asynchronous preparation |
| `start()` | Start owned subscriptions, connections, consumers, or timers |
| `ready()` | Complete internal readiness after every Provider has started |
| `shutdown()` | Stop and await cleanup of owned resources |

Every Provider completes one phase before the next begins; shutdown runs in reverse order. Server route factories run after `boot()` and before `start()`: they can resolve services but cannot assume background work has started. `ready()` does not imply the external HTTP listener is open.

Cleanup must tolerate partial startup and uncreated services. Use `resolveIfCreated()` to avoid creating a lazy value just to close it. Release only owned resources, not the App's shared database or logger. This example owns no external resources, so it needs no empty lifecycle methods.

### Testing service registration

Replace the generated `tests/server/service-provider.test.ts`:

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';
import { NoticeServicesProvider } from '../../server/providers/notice-services.js';
import { noticeServicesServiceToken } from '../../server/tokens.js';

describe('notice service', () => {
  it('registers a lazy singleton and normalizes text', () => {
    const container = new ServiceContainer();
    new NoticeServicesProvider({ container }).register();
    expect(container.resolveIfCreated(noticeServicesServiceToken)).toBeUndefined();
    const service = container.resolve(noticeServicesServiceToken);
    expect(service.preview('  欢迎 👋  ')).toEqual({
      text: '欢迎 👋',
      length: 4,
    });
    expect(container.resolve(noticeServicesServiceToken)).toBe(service);
  });
});
```

```bash
pnpm --filter @nocobase/app-plugin-notice-services format
pnpm --filter @nocobase/app-plugin-notice-services check
```

```bash
pnpm nocobase plugin register @nocobase/app-plugin-notice-services --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-services --no-install
```

Exercise a Server consumer and a Client page in the App, then run the App's `pnpm build`. Container tests do not replace integration checks. Client tests can register the real plugin with `renderWithApp()`; see [Testing and verification](../plugins/delivery/testing-and-verification.md).

## Interfaces and implementation

- [Container](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/container.ts)
- [Token identity](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/token.ts)
- [Client service integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/README.md)
- [React hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/src/hooks.ts)
- [Database service integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/database/index.ts)
- [Repository policies](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/permissions.md)
