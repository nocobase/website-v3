---
title: Services and container
metaDescription: "Learn server-side business services and dependency injection in NocoBase 3 step by step: four core concepts, creating and calling your first service in four steps, frequently used built-in tokens, lifecycle hook pitfalls, plus policies, transactions, and multi-entrypoint reuse."
---

Putting business logic directly inside HTTP routes quickly blocks reuse across application CLI commands, background jobs, and integration tests. Hanging services off module-level globals fails to access database, logging, and plugin dependencies wired at runtime, causes cross-contamination across multiple applications or concurrent tests, and leaves no ordered resource cleanup on shutdown.

Pure utility functions or stateless calculations (such as formatting or pure validation) can simply be imported with plain TypeScript `export`, **without** placing them in the container. When a business capability depends on framework or plugin services, needs reuse across routes, CLI commands, and background jobs, or needs initialization and cleanup during startup and shutdown, encapsulate it as a business service managed by `@nocobase/service-provider`. The framework uses explicit `ServiceToken` objects and zero decorators; each `Application` maintains an independent lazy-singleton `ServiceContainer` with no implicit request scope.

> [!TIP]
> This page focuses on hands-on server application development. For deep dives into the container's four-state machine, cross-package token identity splitting, full phase barriers, and three-runtime startup order, see [Dependency injection container](../../framework/dependency-injection.md) and [Startup lifecycle](../../framework/startup-lifecycle.md).

## Four core concepts

Before writing code, clarify the role of each of the four concepts:

| Concept | Role | Typical pattern |
| --- | --- | --- |
| **Service** | Plain TypeScript class encapsulating concrete business logic | `class OrderService { ... }` |
| **ServiceToken** | Strongly typed lookup key for a service that preserves full types when registering or resolving | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer** | Application-scoped singleton registry managing instances and dependency resolution | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider** | Registers services into the container and hooks into application startup and shutdown lifecycles | `class OrdersProvider extends ServiceProvider<Application>` |

The end-to-end flow takes only four steps: **define the Service and Token -> register it in the Provider's `register()` -> add the Provider to `server/providers/index.ts` -> call `resolve(token)` in routes, commands, or jobs**.

## Quick start: create and call your first service

The minimal example below wires an end-to-end business service first, without layering authorization, transactions, or OpenAPI annotations yet.

### Step 1: Write the service class and token

Create `server/services/order-service.ts`, accept long-lived dependencies (such as `DatabaseManager`) in the constructor, and export the matching `ServiceToken` from the same module:

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### Step 2: Register the service in a ServiceProvider

Create `server/providers/orders.ts` and register `OrderService` as a lazy singleton inside the synchronous `register()` method (the factory parameter `resolver` is a read-only view for resolving other framework or business tokens):

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

Each provider's `name` must be unique within the application; duplicate names throw immediately during registration. When services depend on one another, simply call `resolver.resolve(otherServiceToken)` inside the factory. For pure unit tests, bypass the container directly with `new OrderService(fakeDb)` (see [Testing](../testing.md)).

### Step 3: Add the provider to the application provider list

Append `OrdersProvider` to `server/providers/index.ts` while keeping the default template's built-in providers:

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

During startup, plugin-registered providers always run before the application's own `serviceProviders`, so application providers can safely resolve tokens exported by official plugins.

### Step 4: Resolve and mount in an HTTP route

Create `server/routes/orders.ts` and resolve the service via `app.container.resolve(orderServiceToken)` (for authentication, authorization, validation, and OpenAPI declarations needed on production routes, see [Routes](routes.md) and [Authorization](authorization.md)):

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

Then append `orderRoutes` to the exported array in `server/routes/index.ts` to activate it (accessible at `/api/orders/:id/summary`):

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## Common built-in service tokens and lifecycle pitfalls

### Frequently injected server built-in tokens

Inside `ServiceProvider` factories or lifecycle hooks, import these commonly used built-in tokens from their dedicated subpaths (for the complete reference, see [Service tokens](../../reference/service-tokens.md)):

| Token | Recommended import subpath | Purpose |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | Database connections, Repositories, and transaction management |
| `loggingToken` | `@nocobase/app-server/logging` | Module-scoped structured loggers (`getLogger('orders')`) |
| `cachingToken` | `@nocobase/app-server/caching` | Application caching, counters, and Bloom filters |
| `driveManagerToken` | `@nocobase/app-server/drive` | Local, S3, OSS, and other file storage drivers |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | Registering and scheduling asynchronous background and recurring jobs |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | Authentication instance and route guard middlewares (`required()` / `optional()`) |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | Server authorization guard middlewares and data policy evaluation |

### Choosing lifecycle hooks and avoiding pitfalls

Beyond `register()`, `ServiceProvider` executes phase barriers in order: `boot()` -> *(mount HTTP routes)* -> `start()` -> `ready()`, and runs `shutdown()` in **reverse registration order** on shutdown or startup failure (for the complete sequence and container invariants, see [Startup lifecycle](../../framework/startup-lifecycle.md) and [Dependency injection container](../../framework/dependency-injection.md)). Avoid four common pitfalls in application development:

- **`register()` is strictly synchronous; forbid I/O and early reads of writable config**: Only register `singleton()` / `instance()` bindings here. Place initialization that depends on the database, full configuration, or event subscriptions in `boot()`, and active runtime components such as queue consumers or schedulers in `start()`.
- **Do not invoke `start()`-only components at the top level of route factories**: Because `defineApiRoutes` executes after `boot()` and before `start()`, route factories may resolve business services at top level, but capabilities started in `start()` must be called at request-handling time.
- **Lookup uses token object identity, and singletons must never store request state**: Always import the exact same token from a single module (never call `createServiceToken('same-name')` twice). Singletons are shared across all concurrent requests, so the current user, transaction `tx`, and `RepositoryPolicy` must be passed as method arguments.
- **`shutdown()` must be idempotent and use `resolveIfCreated()` to release owned resources**: If startup fails partway through, the system invokes `shutdown()` in reverse order for every reached provider. Never call `resolve()` in `shutdown()` (which would trigger lazy construction), and never close borrowed shared framework services:

```ts
override async boot(): Promise<void> {
  // Place initialization that depends on the database or mounted config store in boot()
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## Production patterns and multi-entrypoint reuse

### Responsibility boundaries between services and entrypoints

Keep **reusable domain rules** in the service layer and **transport and protocol details** in the entrypoint layer:

| Layer | Owns | Does not own |
| --- | --- | --- |
| **Entrypoint (route / CLI / background job)** | Authentication, parsing request parameters or command options, evaluating authorization policies, mapping HTTP status codes or CLI output | Cross-table business validation, transaction orchestration, direct database write assembly |
| **Business service** | Data reads and writes, domain state validation, managing transactions and `afterCommit`, throwing domain errors with business semantics | Depending on Hono `Context`, caching per-request state, constructing HTTP `Response` objects |

### Passing authorization policies, transactions, and domain errors

Pass **per-call context** (such as the acting user `actorId` and an optional `policy`) as method arguments, apply `withPolicy()` inside a transaction, and throw domain exceptions decoupled from HTTP:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError('ORDER_NOT_FOUND', 'Order not found.');
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Only draft orders can be confirmed.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

In HTTP routes, resolve `authenticationToken` (`auth`) and `authorizationToken` (`authz`), compute the current request's `policy` to pass into the service, and map domain errors consistently to `ApiError` exported from `@nocobase/app-server/router` (for transactions and post-commit hooks, see [Transactions](../database/transactions.md) and [Data change events](../database/events.md)):

```ts
// Resolve auth / authz from the container via authenticationToken / authorizationToken
// Import ApiError from @nocobase/app-server/router
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### Reusing services in CLI commands and background jobs

- **Application CLI commands** (see [Writing app commands](../cli/app-commands.md)): Create an application on demand with `this.withApp(async ({ app }) => ...)` so cleanup runs automatically when the callback finishes or throws. Call `app.registerProviders()` when you only need lightweight services or static config, or call `await app.start()` when you need database access and full runtime services:

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // System-level maintenance commands can omit policy; construct and pass a RepositoryPolicy explicitly when acting under a specific user's permissions
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **Background jobs** (see [Background jobs](jobs.md)): Background jobs have no HTTP request context. Typically you resolve `jobExecutorServiceToken` in a provider's `boot()` to register job handlers and start the executor in `start()`. When a job must enforce a specific user's permissions, call `authz.for(identity)` explicitly and pass `subjects` (see [Authorization](authorization.md)).

## Related documentation

- Low-level container state machine, token identity, and test doubles: [Dependency injection container](../../framework/dependency-injection.md)
- `ServiceProvider` phase barriers and three-runtime startup/shutdown order: [Startup lifecycle](../../framework/startup-lifecycle.md)
- Complete index of framework and official plugin tokens: [Service tokens](../../reference/service-tokens.md)
- Client-side service registration and state subscriptions: [Client › Services and container](../client/services-and-container.md)
- HTTP route definitions, validation, and authorization guards: [Routes](routes.md), [Authorization](authorization.md)
