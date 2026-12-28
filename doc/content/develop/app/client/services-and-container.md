---
title: Services and container
metaDescription: "Learn client-side business services and dependency injection in NocoBase 3 step by step: four core concepts, creating and subscribing to your first client service in four steps, frequently used built-in tokens and hooks, client registration order and lifecycle pitfalls, plus non-React reuse and component testing."
---

Putting cross-page shared state, polling, or realtime subscriptions directly inside React components quickly becomes difficult to keep in sync across views. Hanging objects off module-level globals fails to access the `ApiClient`, configuration, and plugin services wired at runtime, causes cross-contamination between tests, and leaves no ordered cleanup on startup rollback or teardown.

Not every piece of frontend logic belongs in the service container:

- **Pure utility functions** (such as formatting or pure validation) can simply be imported with plain TypeScript `export`.
- **Server data fetching and caching** should use TanStack Query first (see [API requests](api-requests.md)).
- **UI contexts and global wrapper components** inside the React tree (such as themes and the toast host) belong in `client/react-providers.ts` (see [Frontend components › Global React Providers](components.md#global-react-providers)).

When a capability depends on `apiClientToken`, `realtimeClientToken`, or other plugin services, shares mutable state and operations across multiple pages, or manages long-lived resources across application startup and shutdown, encapsulate it as a client service managed by `@nocobase/service-provider`. Each `ClientApplication` maintains an independent lazy-singleton `ServiceContainer` outside the React component tree, and components resolve services on demand through React Hooks.

> [!TIP]
> This page focuses on hands-on client application development. For deep dives into the container's four-state machine, cross-package token identity splitting, and three-runtime startup order, see [Dependency injection container](../../framework/dependency-injection.md) and [Startup lifecycle](../../framework/startup-lifecycle.md).

## Four core concepts

Before writing code, clarify how the four concepts divide responsibilities on the client:

| Concept | Role | Typical pattern |
| --- | --- | --- |
| **Service** | Plain TypeScript class encapsulating cross-view operations, external state, or long-lived resources | `class OrderDraftService { ... }` |
| **ServiceToken** | Strongly typed lookup key matched by object reference that preserves full types | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer** | Application-scoped singleton registry managing instances and dependency resolution (read-only view: `app.services`) | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider** | Registers services into the container outside the React tree and hooks into startup and shutdown lifecycles | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

The end-to-end flow takes only four steps: **define the Service and Token -> register it in the Provider's `register()` -> append the Provider to `client/service-provider.ts` -> resolve and subscribe with `useService(token)` in components**.

## Quick start: create and call your first client service

The minimal example below wires an end-to-end client service that shares the draft order count across pages, fetches on mount, and aborts in-flight requests on unmount.

### Step 1: Write the service class and token

Create `client/services/order-draft-service.ts`, accept dependencies (such as `ApiClient`) through the constructor, and export the matching `ServiceToken` from the same module:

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

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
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

### Step 2: Register the service in a ServiceProvider

Create `client/providers/orders.ts`, register `OrderDraftService` as a lazy singleton in the synchronous `register()` method (the factory parameter `resolver` is a read-only view for resolving other built-in or business tokens), and release owned resources in `shutdown()`:

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // Use resolveIfCreated so shutdown never constructs an unused lazy singleton
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

Every Provider `name` must be unique across the application or registration throws immediately. When services depend on one another, call `resolver.resolve(otherToken)` inside the factory. When writing a client Provider inside a standalone plugin, you can also read plugin options from the second constructor parameter `context` (see [Client extensions](../../plugins/extensions/client.md)).

### Step 3: Add the Provider to the application list

Append `OrdersClientProvider` to the default export array in `client/service-provider.ts` (`client/runtime.ts` imports this default export automatically, so `runtime.ts` needs no change):

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... keep the template's original register / boot / shutdown implementation
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> Always keep the template's built-in `DefaultClientServiceProvider` when adding custom Providers: it registers `toasterToken` (backing `useToaster()` across the app) and synchronizes `document.title` on startup. Removing it disables global toast notifications.

### Step 4: Resolve and subscribe in a component

Call `useService(orderDraftServiceToken)` in a page or shared component to get the service singleton, and subscribe to state updates with React's `useSyncExternalStore`:

```tsx
// client/components/draft-orders-badge.tsx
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

`useService()` synchronously returns the service reference from the container; it does not watch internal properties or trigger re-renders on its own. Any mutable state that drives UI updates must be bridged through `useSyncExternalStore`.

## Built-in service tokens and lifecycle pitfalls

### Frequently used client tokens and access hooks

Use these built-in tokens in client `ServiceProvider` factories, business services, or components (see [Service tokens](../../reference/service-tokens.md) for the full index):

| Token | Import path | Purpose and shortcut hook |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | HTTP, streaming, and remote Repository client; attaches `Accept-Language` automatically (`useApiClient()` in components) |
| `realtimeClientToken` | `@nocobase/app-client` | Lazy WebSocket realtime client that closes automatically on shutdown (prefer the hooks in [Realtime subscriptions](realtime.md) for page refresh) |
| `toasterToken` | `@nocobase/app-client` | Global toast notification service (`useToaster()` in components, `resolveToaster(app.services)` outside React) |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Better Auth browser client singleton (prefer `useAuthentication()` in components) |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | Frontend permission snapshot and access-check client (prefer `useCan()` in components) |

`@nocobase/app-client` exports the following container access helpers:

- **`useService(token)`**: resolves a token from the current `ClientApplication`; throws if called outside `<AppClientRoot>` / `<AppClientProviders>`.
- **`useClientApplication()`**: returns the current `ClientApplication` instance to access read-only `app.services`, `app.runtime`, or the dual-channel `app.config` (see [Client › Configuration](configuration.md) for the boundary between `app.config.get()` and `app.config.public.get()`).
- **`useApiClient()`**: shorthand for `useService(apiClientToken)`.
- **`useToaster()` and `resolveToaster(app.services)`**: for React components and non-React service code respectively; both safely fall back to console logging instead of throwing when `toasterToken` is not registered or called outside the app tree.

### Client lifecycle and registration-order pitfalls

During `ClientApplication.start()`, providers advance through global phase barriers in order: `register()` -> `boot()` -> *(freeze `renderConfig` and run `runtime.validate`)* -> `start()` -> `ready()`, handing off to `<AppClientRoot app={app} />` only after entering `'started'` (see [Startup lifecycle](../../framework/startup-lifecycle.md) and [Dependency injection container](../../framework/dependency-injection.md) for the full state machine and failure rollback). Watch out for four client-specific pitfalls:

- **Application Providers register before plugins (opposite of the server)**: the client registration order is core framework -> application `client/service-provider.ts` -> plugins `client/plugins.ts` (which lets the template's `toasterToken` be ready before plugins boot). Because all `register()` calls finish before any `boot()` runs, a lazy `singleton()` factory in an application service can still resolve plugin tokens. However, **application `boot()` runs before plugin `boot()`**, so any initialization that depends on subscriptions or state set up in a plugin's `boot()` belongs in `start()`, `ready()`, or lazy first use.
- **`register()` must stay synchronous and tokens match by object reference**: only call `singleton()` or `instance()` inside `register()` with no network or async work. Always export and reuse the same token object from a single module (calling `createServiceToken('same-name')` twice produces unequal tokens). Duplicate token bindings and circular dependencies throw immediately, and a factory exception is cached as a failed binding.
- **Closing a browser tab does not invoke `shutdown()`**: `shutdown()` only runs in reverse registration order during startup failure rollback, unit test teardown, and embedded unmounting. Keep `shutdown()` idempotent, use `resolveIfCreated()` to avoid constructing lazy singletons during cleanup, and release only owned resources—never close shared framework services such as `realtimeClientToken`.
- **Container singletons do not reset automatically on account switch**: unlike route-level TanStack Query caches—which remount and clear whenever authentication sessions change—container services stay alive for the lifetime of the page. If a service caches user-specific data or subscriptions, reset it explicitly on sign-out or session change to prevent cross-account data leaks.

## Production practices and testing

### Responsibility boundaries between services and components

Keep **cross-view state and reusable operations** in client services, and keep **rendering and interaction lifecycles** in components:

| Layer | Responsible for | Not responsible for |
| --- | --- | --- |
| **Components (pages and UI components)** | Rendering UI, handling user events, creating and aborting `AbortController`, managing form submission and feedback with `useSubmission` and `useToaster` | Duplicating cross-view state sync logic across pages, caching shared singletons or connections at module scope |
| **Client services** | Cross-page shared state and operation orchestration, wrapping `ApiClient` / `RealtimeClient` calls, managing subscriptions and disposal | Holding local form drafts for one component, direct DOM manipulation, or coupling to a specific page layout |

### State subscriptions, request cancellation, and non-React reuse

- **Keep `useSyncExternalStore` snapshots referentially stable**: `getSnapshot()` must return the exact same object reference when state has not changed, swapping to a new object only on updates (such as `this.snapshot = next`). Returning a fresh object literal (`() => ({ count: this.count })`) triggers an infinite React re-render loop.
- **Accept an optional `AbortSignal` on async reads**: let the calling component cancel stale requests in `useEffect` cleanup or on re-trigger. For user-initiated form mutations, pair with `useSubmission` in [API requests](api-requests.md) to manage idempotency keys and timeouts.
- **Reuse container services and toasts outside React**: inside another client service or `ServiceProvider` hook, resolve dependencies through read-only `app.services` or constructor injection, and use `resolveToaster(app.services)` with `errorToastOptions(error)` to preserve the server `requestId`:

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: 'Failed to refresh draft order count',
    ...errorToastOptions(error),
  });
}
```

### Injecting services in unit and component tests

Because the container rejects duplicate bindings for the same token, inject test doubles during assembly across three tiers (see [Testing](../testing.md) for the full test guide):

- **Pure service unit tests**: bypass the container and pass minimal fakes directly to `new OrderDraftService(fakeApi)` to test state transitions, abort signals, and error handling.
- **Component and container integration tests (recommended)**: use `renderWithApp()` and `answerApi()` from `@nocobase/app-testing/client`. It boots a test `ClientApplication` with `<MemoryRouter>`, `<AppClientProviders>`, `TestToaster` (inspectable via `view.toasts()`), and automatic `app.shutdown()` on test completion. Use the `services` callback to bind your service or test doubles at startup:

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **Custom runtime assembly tests**: only when testing the full `client/runtime.ts` or a custom `createRenderConfig`, run `resolveAppRuntime()` -> `createApp()` -> `await app.start()`, wrap `<AppClientProviders app={app}>` inside `<MemoryRouter>` (since `<AppClientRoot>` bundles `<BrowserRouter>`), and call `await app.shutdown()` during teardown.

## Related docs

- Container state machine, token identity, and test doubles: [Dependency injection container](../../framework/dependency-injection.md)
- `ServiceProvider` phase barriers and three-runtime startup order: [Startup lifecycle](../../framework/startup-lifecycle.md)
- Full catalog of framework and official plugin tokens: [Service tokens](../../reference/service-tokens.md)
- Server-side service registration and multi-entrypoint reuse: [Server › Services and container](../server/services-and-container.md)
- Global React Context wrappers and layer constraints: [Frontend components › Global React Providers](components.md#global-react-providers), [Plugin assembly](../../framework/plugin-assembly.md)
- Dual-channel browser config, API requests, and frontend testing: [Client › Configuration](configuration.md), [API requests](api-requests.md), [Testing](../testing.md)
