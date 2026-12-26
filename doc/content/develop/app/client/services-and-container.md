---
title: Services and container
metaDescription: "Register and resolve client service tokens in NocoBase 3, implement ServiceProvider classes, subscribe to shared state, distinguish app.config.get from app.config.public.get, and understand the five-stage startup lifecycle and three-layer React Providers."
---

Client services share business operations, cross-view state, or application-scoped resources across pages and components without coupling them to the React tree. `ServiceProvider` classes register services into the `ClientApplication` dependency-injection container, and React components resolve them through hooks.

For framework-level container and lifecycle concepts, see [Dependency injection and service container](../../framework/dependency-injection.md) and [Startup and lifecycle](../../framework/startup-lifecycle.md).

## When to use services and built-in tokens

Extract logic into a client service rather than local component state or ad-hoc React contexts when:

- Multiple pages share state, caches, or subscriptions (for example, realtime connection state, authorization snapshots, or the global toast controller).
- Logic needs `apiClientToken`, `realtimeClientToken`, or plugin services at startup and deterministic cleanup on rollback or test teardown.
- Both React components and other plugins' `ServiceProvider` hooks need to consume the same module.

Core and default-template client tokens registered automatically at startup:

| Service token | Source package | Registered by | Responsibility |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | HTTP and Repository client singleton; attaches `Accept-Language` automatically |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | Lazy WebSocket realtime client singleton; closed automatically on `shutdown()` |
| `toasterToken` | `@nocobase/app-client` | Template `DefaultClientServiceProvider` | Global toast controller (`show` / `close`) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Authentication client plugin | Better Auth browser client singleton |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Authorization client plugin | Frontend permission snapshot and realtime invalidation client |

## Writing and registering client services

### Defining tokens and implementing ServiceProvider

Create a frozen object identity token with `createServiceToken<T>(name)` from `@nocobase/service-provider` (calling it twice with the same name produces distinct tokens—always export and reuse one token).

In `ClientApplication`, provider constructors also receive an optional second `context` argument (`{ packageName, source, options }`) for reading plugin options:

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

Register the service in `client/service-provider.ts` (or register an additional provider in `client/runtime.ts`):

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // Always use resolveIfCreated so shutdown never lazily instantiates an unused singleton
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton, instance, and container constraints

The client container enforces strict invariants:

- **`singleton(token, factory)`**: instantiates lazily on first `resolve(token)`, caches both the resolved instance and any factory failure (`state: 'failed'`), and detects circular dependencies (`A -> B -> A`).
- **`instance(token, value)`**: binds an existing object eagerly (used by the default template for `toasterToken`).
- **No duplicate tokens or provider names**: registering the same `ServiceToken` twice or registering two providers with the same `name` throws at startup.
- **Read-only `app.services`**: prefer passing `ServiceResolver` (`has`, `resolve`, `resolveIfCreated`) when consumers only read services.

## Consuming services in components and tests

### Using useService, useClientApplication, and state subscriptions

`@nocobase/app-client` exports four container hooks:

- `useService(token)`: resolves a token from the active `ClientApplication`; throws outside `AppClientRoot` / `AppClientProviders`.
- `useClientApplication()`: returns the active `ClientApplication` (`app.config`, `app.runtime`, `app.services`).
- `useApiClient()`: shortcut resolving `apiClientToken`.
- `useToaster()`: resolves `toasterToken`, falling back to a safe console-logging implementation outside an app or before registration instead of throwing.

Subscribe components to mutable service state with React's `useSyncExternalStore`:

```tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

### Request cancellation and AppClientProviders unit testing

- **Abort on unmount**: accept an optional `AbortSignal` on async service methods and abort it from component cleanup. For user-submitted write forms, combine service calls with `useSubmission` in [API requests](api-requests.md) to enforce idempotency keys and prevent duplicate submissions.
- **Unit test mounting**: browser entrypoints render `<AppClientRoot app={app} />` (which owns `<BrowserRouter basename>`). In Vitest / Testing Library tests, wrap your own `<MemoryRouter>` around `<AppClientProviders app={app}>` and call `await app.shutdown()` in `afterEach`.

## Client config and server-published public config

### Boundaries between app.config.get and app.config.public.get

At startup, the browser reads `<script id="nocobase-runtime-config">`, which separates configuration into two strict namespaces:

| API | Source | Typical keys |
| --- | --- | --- |
| `app.config.get(path, defaultValue?)` | Client defaults (`client/config/index.ts` via `defineAppConfig` and `defaultAppConfigs`) merged under server `client` section overrides | `api.baseURL`, `api.realtimeURL`, `app.title`, `app.logo`, `layout.sidebarVariant` |
| `app.config.public.get(path, defaultValue?)` | Read-only values explicitly published by server `defineAppConfig({ public: [...] })` | `i18n.defaultLocale`, `app.displayName`, `app.version`, `auth.emailAndPassword.enabled` |

**Critical traps**:

1. **Never read server-published keys with `config.get()`**: calling `app.config.get(path)` on a server-published key **throws an Error in development** (instructing you to use `config.public.get(...)`) and returns `undefined` or the default value in production.
2. **Guard optional public keys with `has()`**: calling `config.public.get(path)` for an unpublished key logs a development warning; check `app.config.public.has(path)` first when a server section is optional.

### Extending PublicAppConfig module types

Augment `PublicAppConfig` when your server publishes custom public config keys:

```ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    'orders.maxBatchSize'?: number;
  }
}

const maxBatch = app.config.public.has('orders.maxBatchSize')
  ? app.config.public.get('orders.maxBatchSize', 50)
  : 50;
```

## Startup lifecycle and React Provider layers

### Five-stage startup order and shutdown timing

The browser entry (`client/index.tsx`) executes `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)`, rendering `<AppStartupError>` and cleaning up on failure.

Providers register in fixed order: `CoreClientServiceProvider` (first) -> application `client/service-provider.ts` -> plugin `serviceProviders` in `client/plugins.ts` order. `app.start()` runs in exact sequence:

1. `register()` (synchronous token registration)
2. `await boot()` (async initialization and cross-plugin wiring)
3. Freeze `renderConfig` (`createRenderConfig(this)`) and run `await runtime.validate?.(this)`
4. `await start()` (start runtime listeners, such as `CoreClientServiceProvider` syncing document locale)
5. `await ready()` (final readiness work; transitions state to `'started'`—reading `app.renderConfig` before this throws)

Any failure transitions to `'failed'` and runs `shutdown()` in reverse order across initialized providers (skipping `'new'` and `'shutdown'`, aggregating multiple errors into `AggregateError`). Note that **closing a browser tab does not invoke `app.shutdown()`**—`shutdown()` runs on startup rollback, test teardown, and embedded unmount.

### Three-layer React Providers and QueryClient placement

`<AppClientProviders>` mounts providers in fixed outside-in order:

1. `<ClientApplicationContext.Provider>` and `<NavigationGuardProvider>`
2. Fixed template outer providers (`AppI18nProvider`, `AppSidebarPreferenceProvider`)
3. Layer-sorted `reactProviders`:
   - **`'root'` layer**: application `client/react-providers.ts` only (e.g., `theme`)
   - **`'application'` layer**: application `client/react-providers.ts` only (default layer, e.g., `toaster`)
   - **`'extension'` layer**: client plugins only (e.g., `authentication` -> `authorization`)
4. **`<RoutesQueryClientProvider>` (innermost)** wrapping `<AppRouter>`

Three hard rules govern `reactProviders`:

- **Strict layer ownership**: declaring `layer: 'extension'` in application code or `layer: 'root' | 'application'` in a plugin throws at startup.
- **Same-layer topological ordering**: `before` and `after` require package-qualified IDs (`<packageName>:<name>`), cannot reference providers in another layer, and reject cycles.
- **Innermost QueryClient**: because `<RoutesQueryClientProvider>` wraps routes inside all `reactProviders`, **React Providers cannot read the routes' TanStack Query cache**. Share cross-route state through client services or components mounted inside routes.
