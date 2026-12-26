---
title: Server extensions
metaDescription: Build NocoBase 3 server plugins around defineServerPlugin, covering ServiceTokens, ServiceProvider lifecycle ownership, self-contained routes and permissions, background jobs/queues/transactional messages, and testing.
---

A plugin exposes its server capabilities through `./server` using **`defineServerPlugin()`**, which the host application registers explicitly in `server/plugins.ts`. General server APIs for containers, routes, authorization, and async runtimes are covered under Developing apps › Server; this guide focuses on the **`defineServerPlugin()` contract and plugin-specific cross-package boundaries**.

## `defineServerPlugin` overview and contribution slots

Declare all server contributions statically in `server/plugin.ts` and re-export the definition alongside deliberate public contracts from `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| Field | Required | Responsibility and further reading |
| --- | --- | --- |
| `packageName` | Yes | Scoped package name matching `package.json#name`; guards duplicate registration and default namespaces |
| `baseDir` | Yes | Absolute base directory (`path.resolve(import.meta.dirname, '..')`); points to package root in source and `dist/` when built |
| `serviceProviders` | No | Array of `ServiceProvider` constructors for services, permission catalogs, jobs, queue consumers, and cleanup |
| `routes` | No | `defineApiRoutes()`, `defineRootRoutes()`, and `defineRepositoryApiRoutes()` contributions |
| `database` | No | Migration and seed directories (default connection and named `connections`); see [Database extensions](database.md) |
| `locales` | No | Lazy 12-locale server manifest; see [Internationalization extensions](i18n.md) |
| `requiredConfigSections` / `configVariants` | No | Required configuration sections and dynamic entry variants; see [Configuration extensions](configuration.md) |

> [!NOTE]
> The legacy `queue: { jobs }` field is deprecated and ignored at startup. Register background jobs, queue consumers, and message-broker handlers inside `serviceProviders`.

## Service contracts, ServiceTokens, and lifecycle

### Export original Tokens and HTTP-free services

When a plugin capability is shared with host routes, CLI commands, or peer plugins, declare the interface and original `ServiceToken` in `server/tokens.ts` and export them from `server/index.ts` (keep `@nocobase/service-provider` and `@nocobase/app-server` in `peerDependencies`):

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

Consumers must import the original Token object from the provider's `./server` export—calling `createServiceToken()` again with the same string creates a distinct identity that will not resolve the binding. Place domain implementations in `server/services/` free of Hono contexts or HTTP status codes, passing per-call identity, policies, and transactions as method arguments rather than storing them on singleton fields.

### Register, initialize, and shut down safely in ServiceProviders

Implement `ServiceProvider<AppPluginApplication>` classes under `server/providers/` and default-export constructor arrays from `server/providers/index.ts` (never instantiate providers in the array):

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // Release only resources created and owned by this Provider
    }
  }
}
```

Follow strict host lifecycle ownership boundaries (see [Services and container](../../app/server/services-and-container.md) for the full boot timeline):

- **Keep `register()` synchronous and side-effect-free**: bind singletons/instances or register extension factories only; do not perform network I/O or read `writable` config sections (which emits `CONFIG_READ_BEFORE_STORE`).
- **Use `boot()` for initialization and declarations**: read writable config, subscribe to live config changes, define authorization resources, and register queue or message-broker consumers.
- **Use `start()` / `ready()` for active workers**: start plugin-owned executors, listeners, or timers without assuming the external HTTP port is already listening during `ready()`.
- **Never overreach in `shutdown()`**: guard cleanup with `resolveIfCreated()` so shutdown never constructs lazy singletons, and **never shut down** host-shared `DatabaseManager`, logging, caching, queue, or job services.

## HTTP routes and security boundaries

### Contribute routes with `defineApiRoutes` and `defineRootRoutes`

Contribute `/api` endpoints via `defineApiRoutes()` and root-level endpoints (such as webhooks or downloads) via `defineRootRoutes()`, passing them in `defineServerPlugin({ routes })`. Enforce four cross-package constraints (see [Routes](../../app/server/routes.md)):

- **Own every route's security boundary**: never rely on another plugin's middleware or registration order. Explicitly attach authentication (`authenticationToken`) and authorization (`authorizationToken`) on protected routes, or declare `security: []` and test anonymous access for public protocol boundaries.
- **Namespace custom paths in camelCase**: place custom endpoints under `/<namespace>/...`, returning `{ data }`, raising `ApiError` with stable `reason` codes, validating input with `apiValidator()`, and documenting every route with `describeRoute()`. Use `defineRepositoryApiRoutes()` for collection CRUD (see [Database extensions](database.md)).
- **Resolve host services inside the route factory**: obtain Tokens from `app.container.resolve()` inside `defineApiRoutes((app) => ...)` rather than constructing clients at module top level.
- **Follow ejectable rules when opening source takeover**: register ejectable routes in `package.json#nocobase.ejectable.server` keyed by `operationId` (see [Source customization](../delivery/source-customization.md)).

### Register permission catalogs and apply data policies

Integrate directly with the host authorization service instead of creating custom permission tables (see [Authorization](../../app/server/authorization.md)):

1. Export shared `pageAccess(...)` and `actionAccess(...)` constants from `shared/access.ts` using `@nocobase/authorization/core`.
2. In `ServiceProvider.boot()`, resolve `authorizationToken` and call `authz.resources.define(...)` (omitting `collection` for toggle resources, declaring `collection` for single-table resources, or `collections` plus `objectSlot` for multi-table resources) with `{ ns: '<packageName>', key }` descriptors for `title`, `description`, and `humanOnly`.
3. Guard routes in order `authentication` → `authz.guard(check)` → `apiValidator()`, then enforce data policies inside handlers with `ctx.require(check)`, `ctx.policy(check)`, or `ctx.policies(check)`. Enable `authentication.required({ scopedKeys: true })` only on non-`humanOnly` routes.
4. Annotate state-changing endpoints with `describeAudit()` from `@nocobase/audit`, keeping secrets out of audit metadata.

## Background jobs, queues, and transactional messages

Plugins always reuse host-managed asynchronous runtimes configured by the App (`memory` / `inMemory` locally, `redis` / `rabbitmq` in production) and never override global backend settings. See [Background jobs](../../app/server/jobs.md), [Scheduler](../../app/server/scheduler.md), [Queues](../../app/server/queues.md), and [Message broker](../../app/server/message-broker.md) for full runtime semantics.

### `JobExecutor` and `ScheduleExecutor` lifecycle

Follow these ownership rules when registering one-off jobs (`JobExecutor`) or recurring schedules (`ScheduleExecutor`):

- **Namespace job names and scopes with your package name**: e.g., `static readonly jobName = '@acme/app-plugin-announcements/summary'`, keeping `jobName` stable across refactors so queued work survives deploys.
- **Keep payloads strictly JSON and inject services via closures**: pass IDs rather than live instances or credentials, check `context.signal.throwIfAborted()`, and make writes idempotent under at-least-once delivery.
- **Register jobs before `setup()`, accept after `setup()`, stop first in `shutdown()`**: resolve `jobExecutorServiceToken` in `ServiceProvider.start()`, register every job class before `executor.setup()`, and reject new enqueues before awaiting `executor.shutdown()`. Never remove persistent schedules during `shutdown()`, and never shut down the host `jobExecutorServiceToken`.

```ts
// server/jobs/provider.ts (core lifecycle skeleton)
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* inject services */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // Register every job class before setup() so resumed jobs find their handler
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### Queue consumers and transactional outbox / inbox

- **Queues (`@nocobase/queue`)**: resolve `queueServiceToken` (`@nocobase/app-server/queue`) in `boot()`, register handlers via `queue.consumer('<packageName>/...').consume(withChannel(...))`, and await the returned unsubscribe function in `shutdown()`.
- **Message broker (`@nocobase/message-broker`)**: resolve `messageBrokerServiceToken` (`@nocobase/app-server/message-broker`) in `boot()`, subscribe with `inbox: true` for idempotent consumption and unsubscribe in `shutdown()`. Publish inside business transactions via `publish(message, { transaction })` with a stable `messageId`.

## Verification and testing

Test production server exports using `@nocobase/app-testing/server`, real containers, and real route contributions (see [Plugin testing](../delivery/testing.md)):

- **Container and Token tests**: verify lazy singleton creation, shared Token identity, and `resolveIfCreated()` cleanup.
- **Production route tests**: invoke `apiRoutes.createRouter(app)` to cover unauthenticated requests, unauthorized roles, guessed IDs, `humanOnly` rejections, scoped API keys, and OpenAPI validation (`findUndeclaredApiRoutes()` and `findApiDocumentSchemaProblems()`).
- **Static and workspace checks**:

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## Related documentation

- Core server APIs: [Services and container](../../app/server/services-and-container.md), [Routes](../../app/server/routes.md), [Authorization](../../app/server/authorization.md), [Background jobs](../../app/server/jobs.md)
- Focused plugin extension guides: [Database extensions](database.md), [Configuration extensions](configuration.md), [Internationalization extensions](i18n.md)
- Structure and ejectable APIs: [Plugin structure](../start/plugin-structure.md), [Source customization](../delivery/source-customization.md)
