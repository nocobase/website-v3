---
title: Services and container
metaDescription: "Organize stateless server services in NocoBase 3 with ServiceToken, ServiceContainer, and ServiceProvider: exact startup and shutdown lifecycle, calling services from HTTP/CLI/jobs, policies, transactions, and domain errors."
---

Server services encapsulate validation, database access, transactions, and domain rules so HTTP routes, application CLI commands, and background jobs share the same implementation. NocoBase 3 wires framework capabilities, plugins, and application services through the lightweight container and lifecycle registry in `@nocobase/service-provider`.

## Service boundaries and container contract

### Designing stateless services with dependency injection

Keep **reusable domain rules** in services and **transport concerns** in entrypoints:

| Layer | Owns | Does not own |
| --- | --- | --- |
| **Entrypoint (HTTP route / CLI / job)** | Authentication, request/flag parsing, resolving authorization policies, formatting HTTP statuses or CLI output | Cross-table invariants, transaction orchestration, direct DB details |
| **Service** | Reading/writing data, domain state transitions, transactions and `afterCommit`, throwing typed domain errors | Hono `Context`, per-request mutable state on `this`, HTTP `Response` objects |

Inject long-lived dependencies (such as `DatabaseManager` or `Logging`) through the constructor, and pass per-call values (actor ID, `RepositoryPolicy`, or an enclosing transaction connection) as method arguments:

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
  constructor(private readonly database: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy: RepositoryPolicy,
  ) {
    return this.database.transaction(async (tx) => {
      const orders = tx.repository('orders').withPolicy(policy);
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

### ServiceToken and container methods

Declare typed tokens with `createServiceToken<T>(name)`:

```ts
import { createServiceToken } from '@nocobase/service-provider';
import type { OrderService } from './order-service.js';

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

`ServiceContainer` exposes five methods:

| Method | Behavior |
| --- | --- |
| `instance(token, value)` | Registers a pre-built value or instance with no lazy factory |
| `singleton(token, factory)` | Registers a lazy singleton factory (**must be synchronous**; created and cached on first `resolve`) |
| `has(token)` | Returns whether the token is registered |
| `resolve(token)` | Resolves the service; throws on missing token or circular dependency |
| `resolveIfCreated(token)` | Returns an already-created singleton (or `instance`), or `undefined` without triggering lazy creation |

Important container invariants:

- **Lookup by object identity**: The container keys its internal `Map` by the `token` reference, not by its `name` string. Always import the shared token constant instead of calling `createServiceToken()` twice with the same name.
- **No rebinding or request scope**: Registering the same token twice throws immediately. There is no transient or request scope; pass per-request values as method arguments.
- **Circular dependencies and cached failures**: Cycles throw with the full resolution chain. If a `singleton` factory throws, the binding stays failed and rethrows the cached error on later lookups rather than retrying construction.

## Provider registration and application wiring

### Writing a ServiceProvider

Extend `ServiceProvider<Application>`, bind services synchronously in `register()`, and run async initialization and cleanup in lifecycle hooks:

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService } from '../services/order-service.js';
import { orderServiceToken } from '../services/tokens.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (container) => new OrderService(container.resolve(databaseManagerToken)),
    );
  }

  override async boot(): Promise<void> {
    // Run DB- or config-store-dependent initialization here
  }

  override async shutdown(): Promise<void> {
    // Use resolveIfCreated so shutdown never lazily constructs an unused service
    const service = this.app.container.resolveIfCreated(orderServiceToken);
    if (!service) return;
  }
}
```

- Every provider's `name` must be unique within the application or `addServiceProvider()` throws.
- `app.addServiceProvider(ProviderClass, ...args)` forwards extra constructor arguments, and static `requiredConfigSections` can declare required configuration sections.
- To register a custom non-`/ws` WebSocket path under the default WebSocket runtime, resolve `webSocketRegistryToken` from `@nocobase/app-server/application`.

### Default template assembly and registration order

The default application template splits server wiring into three files:

1. **`server/app.ts`**: Builds `Application` via `createAppFromRuntime(runtime)`. The `Application` constructor auto-registers core config, router, mailer, and default realtime providers; `app.ts` then adds 12 framework providers (database, i18n, logging, caching, ID generator, secrets, session, drive, queue, jobs, message broker, and runtime modules), HTTP middlewares, `/api/healthz`, `app.addRuntimeContributions(runtime)`, SPA fallback routes, and `AuditProvider`.
2. **`server/runtime.ts`**: Combines config, plugins, providers, routes, route overrides, and server locales via `defineAppRuntime(...)`.
3. **`server/providers/index.ts`**: Exports application-owned providers. The default template includes `SubmissionProvider`, `ConversationSharingProvider`, and `TestDataProvider`; append your own providers while keeping the defaults:

```ts
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import TestDataProvider from './test-data.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

`addRuntimeContributions()` registers plugin providers before application `serviceProviders`, so application providers can safely resolve plugin tokens during `boot()` and `start()`.

## Application lifecycle and resource cleanup

### Startup phase order and route registration timing

When `await app.start()` runs (either explicitly or lazily on the first `app.fetch()` / WebSocket upgrade), phases execute in this exact order:

1. **Pre-validation and storage lock**: Validates store-independent configuration rules (`AppConfigInvalidError` on failure) and acquires the application storage lock when `drive` or `database` is configured.
2. **`register()`**: Runs every provider's synchronous `register()` and registers realtime `/ws` routes. Do not perform database or network I/O here.
3. **Database-first boot and config store attachment**: Runs `DatabaseProvider.boot()` first, immediately attaches the database config store (running full config validation) and calls `registerLocales()`, and only then runs `boot()` on all remaining providers.
4. **Route mounting (`registerRoutes()`)**: Runs **between `boot()` and `start()`**. Route factories can resolve services prepared in `register()` and `boot()`, but must **not** assume resources initialized in `start()` (such as queue `setup()` or concurrency managers) are ready during route mounting—resolve or invoke those inside request handlers instead.
5. **`start()`**: Starts background job/queue workers, schedulers, concurrency backends, and other active runtime components.
6. **`ready()`**: All providers are started; suitable for hooks that require started services (such as obtaining a concurrency lock manager).
7. **Sample data (`buildSampleData()`)**: Runs `sampleDataToken` builders after every provider is `ready()`.

See [Startup lifecycle](../../framework/startup-lifecycle.md) and [Dependency injection](../../framework/dependency-injection.md) for internal framework details.

### Graceful shutdown and failure rollback

- **Reverse order**: `app.shutdown()` invokes `shutdown()` in reverse registration order on every provider that reached `register()` or later (including providers that only completed `register()` or `boot()`).
- **Automatic rollback on startup failure**: If `boot()`, `start()`, or `ready()` throws, the registry automatically runs reverse `shutdown()` across all already-touched providers (wrapping double failures in `AggregateError`). A throw during `register()` does not trigger `shutdown()`.
- **Idempotent cleanup**: Always guard cleanup with `container.resolveIfCreated(token)` so shutdown never instantiates lazy singletons that were never used.

## Calling services from each entrypoint

### From HTTP routes

HTTP routes authenticate, authorize, validate input, call the service, and translate domain errors to `ApiError` (see [Routes](routes.md) and [Authorization](authorization.md)):

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_CONFIRM } from '../../shared/access.js';
import { OrderServiceError } from '../services/order-service.js';
import { orderServiceToken } from '../services/tokens.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.post(
    '/orders/:id/confirm',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_CONFIRM),
    describeRoute({
      tags: ['Orders'],
      operationId: 'confirmOrder',
      summary: 'Confirm an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/confirm' }),
      responses: {
        200: dataResponse(z.object({ id: z.string(), status: z.string() })),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      const policy = await c.var.authz.policy(ORDERS_CONFIRM);
      try {
        const result = await orders.confirmOrder(
          c.req.param('id'),
          user.id,
          policy,
        );
        return c.json({ data: result });
      } catch (error) {
        if (error instanceof OrderServiceError) {
          throw new ApiError({
            status:
              error.code === 'ORDER_NOT_FOUND'
                ? 'NOT_FOUND'
                : 'FAILED_PRECONDITION',
            reason: error.code,
            domain: 'orders',
            message: error.message,
          });
        }
        throw error;
      }
    },
  );

  return router;
});
```

### From application CLI commands

Application commands (see [Application commands](../cli/app-commands.md)) use `this.withApp()`, which creates an `Application` without starting it and guarantees `shutdown()` on return or throw. Choose the minimum startup level needed:

- Call `app.registerProviders()` when you only need registered config or in-memory services without booting the database or workers;
- Call `await app.start()` when the command needs database connections or started runtime services:

```ts
await this.withApp(async (app) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  await orders.confirmOrder(orderId, 'cli-operator', fullSystemPolicy);
});
```

### From background jobs

Background jobs run outside HTTP requests. Resolve your business service during `boot()`/`start()` and pass it into your job class or schedule handler via `jobExecutorServiceToken` (see [Background jobs](jobs.md)). When a background job must act under a user's permissions, evaluate access explicitly with `authz.for(identity)` and include `subjects` (see [Authorization](authorization.md)).

## Policies, transactions, and domain errors

- **Pass policies explicitly**: Accept a pre-computed `RepositoryPolicy` (or slot map) on user-facing service methods and bind it with `tx.repository(name).withPolicy(policy)` so row- and field-level rules are never bypassed.
- **Transactions and post-commit work**: Group multi-step writes inside `database.transaction(async (tx) => ...)` using `tx` exclusively. Register post-commit realtime pushes or cache invalidations with `tx.afterCommit(...)` (calling `afterCommit()` after the transaction finishes throws); see [Transactions](../database/transactions.md) and [Data change events](../database/events.md).
- **Keep domain errors transport-agnostic**: Throw typed domain errors (such as `OrderServiceError`) from services instead of building HTTP responses, letting routes map them to `ApiError`, CLI commands to exit codes, and jobs to retry decisions.

## Verification and testing

Test service wiring and lifecycle behavior against a real container or isolated test database (see [Testing](../testing.md)):

- **Container and lifecycle**: verify duplicate registration throws, a `boot()` failure triggers reverse `shutdown()` on earlier providers, and `shutdown()` with `resolveIfCreated()` never instantiates unused singletons.
- **Route registration timing**: exercise `app.fetch()` to confirm route factories do not assume `start()`-only resources are ready at registration time.
- **Domain boundaries**: test allowed policies, denied scopes, invalid state transitions, and transaction rollback on error.
