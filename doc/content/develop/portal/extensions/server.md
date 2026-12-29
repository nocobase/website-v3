---
title: Server extensions
metaDescription: Build NocoBase 3 portal server packages around defineServerPlugin, register portals and authorization resources in PortalProvider, expose business APIs under /api/portals/<key> with definePortalApiRoutes, and collaborate across portals with ServiceTokens and lifecycle dependencies.
---

A portal's server layer reuses NocoBase 3's standard server plugin container, routing, and async runtime while adding portal-specific contracts for portal center registration, the `/api/portals/<key>` dispatch namespace, authorization surfaces, and cross-portal collaboration. For general server plugin capabilities, see [Server extensions](../../plugins/extensions/server.md), [Routes and APIs](../../app/server/routes.md), and [HTTP API reference](../../reference/http-api.md); for permissions, database tasks, and browser calls, see [Permissions](../permissions-and-isolation.md), [Database extensions](database.md), and [Client extensions](client.md).

## Portal server entry and registration

### `server/plugin.ts` entry definition

Declare the portal's server contributions statically in `server/plugin.ts` with `defineServerPlugin`, and re-export the definition as the default export from `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` must match `name` in `package.json` and identifies both the portal and the owner of its runtime resources.
- `baseDir` always uses `path.resolve(import.meta.dirname, '..')`, resolving to the package root in source mode and `dist/` in compiled `dist/server/plugin.js`.
- Beyond portal registration and portal routes, a portal can reuse every standard server plugin feature—including the DI container, background jobs and queue consumers registered through `serviceProviders`, server `locales`, and configuration section declarations (see [Server extensions](../../plugins/extensions/server.md), [Database extensions](database.md), [Configuration extensions](configuration.md), and [Internationalization extensions](i18n.md)).
- In the host application's `server/plugins.ts`, always register portal packages **after** `@nocobase/app-plugin-multi-portal/server`; otherwise resolving `portalCenterServiceToken` fails at startup.

### Registering the portal and business resources in `PortalProvider`

In `server/providers/portal-provider.ts`, `PortalProvider` registers the portal definition synchronously during `register()` and declares its business authorization resources during `boot()`:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // Optional: dependencies: ['@nocobase/app-portal-shared'],
      // Optional: async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **Register the portal and surface synchronously in `register()`**: Calling `portalCenterServiceToken.register(...)` validates `package.json` metadata and automatically registers the portal's authorization surface `portalSurface(PORTAL_ID)` (`portal:<portalId>`). Keep `register()` free of network I/O, database writes, timers, or subscriptions.
- **Declare business resources in `boot()`**: Define every business resource via `authz.resources.define(...)` on `portalSurface(PORTAL_ID)`. Any check against those actions—from portal routes, API keys, or in-app Agents—then automatically enforces installation, enabled state, host policy entitlement, and the portal master switch (see [Permissions](../permissions-and-isolation.md)).
- **`dependencies` and `start(onStop)`**: Pass optional `dependencies` for prerequisite portals and `start(onStop)` for long-lived runtime resources in the `register(...)` call; see [Lifecycle and host](../lifecycle-and-host.md) for lifecycle locks and cleanup order.

## Business APIs under `/api/portals/<key>`

### The `/api/portals/<key>` dispatch namespace

Multi-portal owns the `/api/portals/*` dispatch namespace (`portalApiPrefix = '/api/portals'`), while its own administrative endpoints (portal catalogue, installation, enable/disable, and My portals) live under `/api/portalCenter/*`:

- **Reserved against other plugins**: During startup, Multi-portal inspects all route contributions and fails startup—naming the offending plugin—if any other plugin registers a route at `/api/portals` or below `/api/portals/*` outside `definePortalApiRoutes`.
- **Bare prefixes serve nothing**: Requests to bare `/api/portals` or `/api/portals/<key>` return `404`. Portal endpoints must live on subpaths below `/api/portals/<key>/...`.
- **Keep `nocobase.portal.key` stable**: `nocobase.portal.key` in `package.json` controls `/portals/<key>`, `/api/portals/<key>/*`, and the camelCase `operationId` prefix. Changing it after publishing moves every API endpoint as well as saved page bookmarks.

### Defining portal routes with `definePortalApiRoutes`

Declare portal endpoints in `server/routes.ts` using `definePortalApiRoutes` from `@nocobase/app-plugin-multi-portal/server/http`, and register them in `server/plugin.ts` as `routes: [routes]`. Write paths relative to `/api/portals/<key>`, and use `Hono<PortalApiEnv>()` so handlers have typed access to `c.var.portal` (`PortalDefinition`) and `c.var.authz`:

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // Mounted at GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'List materials',
          description: 'Requires the inventory.materials view action.',
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // Resolve row and field policies for this caller (role, API key, or Agent)
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### Startup route validation and OpenAPI contract

Inside `/api/portals/<key>`, follow the application's [HTTP API reference](../../reference/http-api.md) as though the prefix were the portal's own `/api`:

- **No redundant namespace**: Use `/materials`, not `/inventory/materials`.
- **Naming and ordering**: Use camelCase path segments and plural resource names; declare fixed paths before `:id` paths; express record actions as `POST /materials/:id/approve` and non-resource computations as `/calculateStock`.
- **Envelopes and validation**: Return `{ data }` for single items and `{ data, meta }` for lists, validate inputs with `apiValidator`, and throw `ApiError` on failures.
- **OpenAPI and `operationId` prefix**: Annotate every route with `describeRoute`, using the portal name in `tags` and naming the required permission in `description`. Every `operationId` must start with the portal key in camelCase followed by a capitalized verb (`^<camelCaseKey>[A-Z][a-zA-Z0-9]*$`—for example, `inventory` -> `inventoryListMaterials`, `sales-crm` -> `salesCrmGetOrder`) and be unique across the entire application.
- **Automatic OpenAPI registration**: `definePortalApiRoutes` registers the router via `apiDocsToken.addApiRouter(...)`, making routes visible in OpenAPI and Swagger docs and verifiable with `pnpm nocobase openapi check --all` and `findUndeclaredApiRoutes(app)`.

Startup fails immediately—naming the offending portal package—if any of these checks fail:

1. The host application has not registered the Multi-portal server plugin (`portalCenterServiceToken`).
2. Two portals use the same portal API key, or two distinct keys collapse to the same camelCase `operationId` prefix (such as `sales-1` and `sales1`).
3. A route is registered directly on the bare prefix `/api/portals/<key>`.
4. A declared, non-hidden route has a missing or invalid `operationId` prefix, or collides with an `operationId` elsewhere in the application.
5. The same HTTP method and path signature is registered twice within the portal (even with different parameter names).

## Dispatcher pre-check pipeline and error domains

### Four-step pre-check pipeline

Before forwarding a request to the portal's Hono router, the `/api/portals/:key/*` dispatcher runs four checks in order while preserving URL-encoded path segments and the `X-Request-Id` header:

| Step | Check | Failure response (status, `domain`, `reason`) |
| --- | --- | --- |
| 1 | Authentication via `authenticationToken.required({ scopedKeys: true })` (sessions, scoped API keys, and Agent tokens) | `401`, `portalCenter`, `PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | Portal router registration, definition match, and completed installation (`requireInstalled`) | `404`, `portalCenter`, `PORTAL_NOT_AVAILABLE` |
| 3 | Portal master switch `c.var.authz.can(portalAccess(portal.id))` (including restricted API key scopes) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |
| 4 | Portal enabled state (`installation.enabled !== false`) and host policy entitlement (`getPolicy(portal.id).entitled`) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |

Once forwarded to the portal's router:

1. **Enforce business authorization before validation**: Place `authz.guard(...)` before `apiValidator(...)` so unpermitted callers cannot probe input schemas.
2. **Apply row and field data policies**: Call `await c.var.authz.policy(...)` and pass the policy to `db.repository(...).withPolicy(policy)`. Never check page permissions (`pageAccess`) in server endpoints—only human browser sessions hold them.

### Error domains and business error conventions

- **Reserved dispatcher reasons**: Within domain `portalCenter`, the reasons `PORTAL_AUTHENTICATION_REQUIRED` (`401`), `PORTAL_ACCESS_DENIED` (`403`), and `PORTAL_NOT_AVAILABLE` (`404`) are reserved for the dispatcher's portal-wide refusal signals.
- **Portal-defined business errors**: Custom `ApiError` failures thrown by a portal's own routes use `domain: 'portalCenter'` with a portal-unique `reason` prefix (such as `INVENTORY_MATERIAL_NOT_FOUND` or `INVENTORY_STOCK_INSUFFICIENT`) that does not collide with the dispatcher or other portals.
- **Pass-through errors from other plugins**: Errors bubbled up from other plugins or external integrations keep their original `domain` and `reason`—including pass-through `401` errors—so the client does not misclassify them as an expired portal session.

## Generic collection APIs and root route boundaries

- **Generic collection APIs (`defineRepositoryApiRoutes`)**: Standard collection CRUD stays on the framework's `defineRepositoryApiRoutes` at `/api/<collection>/...` (see [Repositories](../../app/database/repositories.md)). Note that generic collection routes are governed by collection permissions rather than the portal master switch; endpoints that must obey the portal master switch and portal business operations should be exposed via `definePortalApiRoutes` under `/api/portals/<key>`.
- **Never claim `/portals/<key>` in root routes**: Non-API routes registered with `defineRootRoutes` must never mount under `/portals/<key>` or its subpaths, which are reserved exclusively for the portal's client pages.

## Portal services and cross-portal collaboration

### Organizing domain services with `ServiceToken` and `ServiceProvider`

When a portal implements non-trivial domain logic or persistence, separate business logic from HTTP route handlers using standard server providers (see [Services and container](../../app/server/services-and-container.md)):

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # Exports server plugin definition and public ServiceTokens
    ├── plugin.ts                   # defineServerPlugin entry
    ├── access.ts                   # PORTAL_ID and business action checks
    ├── routes.ts                   # Portal API routes (definePortalApiRoutes)
    ├── services/
    │   └── materials.ts            # Domain service and repository access (HTTP-agnostic)
    └── providers/
        ├── index.ts                # Exports all ServiceProvider constructors
        ├── portal-provider.ts      # Registers the portal and business resources
        └── materials.ts            # Registers the domain service and ServiceToken
```

- Keep domain services in `server/services/` decoupled from Hono contexts; acquire repositories through `databaseManagerToken` and accept caller policies and transactions as method arguments.
- For reusable services, define the original `ServiceToken` in `server/providers/` or `server/tokens.ts` and export it from `server/index.ts`; export the full `ServiceProvider` constructor array from `server/providers/index.ts`.
- Manage long-lived background resources (timers, subscriptions, or persistent connections) in `start(onStop)` during portal registration rather than triggering runtime side effects in `register()` (see [Lifecycle and host](../lifecycle-and-host.md)).

### Cross-portal service collaboration and lifecycle dependencies

Multiple portals inside one host often share master data—for instance, an Orders portal reading materials maintained by an Inventory portal. Collaboration across portals must respect both schema ownership and authorization boundaries:

- **Single-owner rule for shared tables**: One provider portal owns each shared table and all of its migrations (see [Database extensions](database.md)). Consuming portals must not duplicate migrations or import private internal files from the provider.
- **Consume through public contracts**: Consuming portals resolve the provider's publicly exported original `ServiceToken` or call its authenticated HTTP API.
- **Declare npm package dependencies**: When a consumer imports a provider's `ServiceToken` or shared types at runtime, declare that package in `peerDependencies` or `dependencies` in `package.json`.
- **Same process does not imply authorization**: Sharing a process or database never bypasses access checks. Shared services and endpoints must still enforce the caller's identity, portal availability, and data scope.

In the consuming portal's `PortalProvider.register()`, pass the prerequisite portal IDs (full package names) in `dependencies`:

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

Declaring `dependencies` enforces the following lifecycle rules:

| Guarantee | Behavior |
| --- | --- |
| Install ordering | Every prerequisite portal must already be `installed` before the dependent portal can be installed |
| Uninstall protection | A prerequisite portal cannot be uninstalled while any installed dependent portal requires it; uninstall dependents first |
| No cycles | Circular portal dependencies are rejected during lifecycle validation |

Keep in mind what `dependencies` does **not** do:

- It does not grant callers access to the prerequisite portal or its business data.
- It does not configure database connections or share migrations for the consumer.
- It does not replace npm `dependencies` or `peerDependencies` declarations in `package.json`.

For server integration tests covering anonymous, uninstalled, missing master switch, missing business action, permitted calls, and `findUndeclaredApiRoutes(app)`, see [Testing](../delivery/testing.md).

## Related documentation

- Build portal pages, navigation, and `usePortalApi()` calls: [Client extensions](client.md)
- Shared-table single ownership, migrations, and lifecycle database execution: [Database extensions](database.md)
- Portal access switches, record policies, and cross-portal lifecycle hooks: [Permissions and boundaries](../permissions-and-isolation.md), [Lifecycle and host](../lifecycle-and-host.md)
- Test portal authorization tiers and undeclared route checks: [Testing](../delivery/testing.md)
