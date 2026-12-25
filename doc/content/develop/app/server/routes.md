---
title: Routes
metaDescription: "Build Web routes, custom APIs, and Repository data routes in NocoBase 3 with apiValidator, executeIdempotentMutation, ApiError, global API limits, safe plugin route overrides, and OpenAPI 3.1 / CLI checks."
---

NocoBase 3 builds server HTTP routing on Hono, funneling browser-facing Web routes, custom JSON APIs, and declarative Repository data routes through one mounting pipeline with request IDs, unified error mapping, request limits, duplicate detection, and OpenAPI 3.1 verification. For full AIP-193 error codes and wire formats, see [HTTP API reference](../../reference/http-api.md).

## Route types and mounting pipeline

### Web routes, custom APIs, and Repository endpoints

| Route helper (`@nocobase/app-server/router`) | Mount point | Best suited for |
| --- | --- | --- |
| `defineRootRoutes(factory)` | Root router `/` (after `/api`, before SPA fallback) | HTML pages, redirects, app manifests (e.g. `/manifest.webmanifest`), downloads |
| `defineApiRoutes(factory)` | Unified `/api` sub-router | Custom JSON APIs, streaming responses, multi-table orchestration, idempotent mutations |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}` (`POST`) | Standard Collection queries, aggregates, NDJSON streaming, and single-row mutations |

Browser pages and sidebar navigation are client routes; see [Pages and menus](../client/pages-and-menus.md).

### Default template assembly, base path, and reserved prefixes

In the default template, `server/routes/index.ts` exports the application's route array and already includes `/manifest.webmanifest` (for mobile home-screen installation and Web Push). Keep it when adding custom routes:

```ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderRoutes } from './orders.js';
import { manifest } from './manifest.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

Inside the `/api` sub-router, built-in stages run in a fixed order:

1. `requestIdMiddleware()` (reads/generates `x-request-id` and sets `c.get('requestId')`) and `noSniffMiddleware()` (`X-Content-Type-Options: nosniff`);
2. Custom API middlewares registered via `app.addApiMiddleware(...)`;
3. Global API limits in order: **`rateLimit` → `timeout` → `bodyLimit`**;
4. All `defineApiRoutes()` / `defineRepositoryApiRoutes()` routes plus `/api/swagger*`, `/api/cli/manifest`, and `/api/cli/llms.txt`;
5. Startup duplicate-route validation (`assertNoDuplicateApiRoutes`) and plugin route overrides (`planApiRouteOverrides`);
6. `/api` fallback `404 ROUTE_NOT_FOUND` and unified error conversion (`toApiError`).

- **Base path (`APP_BASE_PATH`)**: Always declare route paths without the deployment prefix (such as `/orders` or `/manifest.webmanifest`). When served through the mounted runtime adapter, incoming prefixes are stripped and relative `Location` headers on `301`/`302`/`303`/`307`/`308` redirects are prefixed automatically. Note that calling `app.fetch()` directly in unit tests bypasses the base-path adapter.
- **Reserved `/api` prefixes**: `/api/auth`, `/api/healthz`, `/api/swagger`, and `/api/cli` are reserved by the framework; do not claim them in custom routes or Repository exposure names.

## Writing Web routes

### Returning HTML and redirects

Use `defineRootRoutes` with `hono/html` so interpolated values are escaped automatically:

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

### Protected file streams and downloads

Authenticate and authorize private downloads on the server before streaming bytes, and return `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, and a safe `Content-Disposition`. Never build server filesystem paths from request parameters; for application attachments, prefer [File storage](file-storage.md).

## Writing custom APIs

### Request validation and standard responses

Mount middleware in a consistent order on protected routes: **authentication → authorization guard → `describeRoute()` → `apiValidator()` → handler**.

`apiValidator(target, schema, options?)` supports six targets (`param`, `query`, `json`, `header`, `form`, `cookie`, with optional `{ media }`), returns `400 INVALID_ARGUMENT` with structured `fieldViolations` on invalid input, and adds `400` responses to OpenAPI automatically (omitting `accept`, `authorization`, and `content-type` from documented header parameters).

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
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const database = app.container.resolve(databaseManagerToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List orders',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = database.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Get an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: dataResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await database
        .repository('orders')
        .withPolicy(policy)
        .findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Order not found.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- Plain `z.object(...)` schemas emit open objects in OpenAPI; use `z.strictObject(...)` when you want `additionalProperties: false`, and attach `.meta({ ref: 'Order' })` to hoist shared schemas into `components.schemas`.
- Use `dataResponse()`, `listResponse()`, `emptyResponse()`, and `apiErrorResponses` / `apiErrorResponse(status, description)` for consistent envelopes.

### Idempotent writes with executeIdempotentMutation

For write endpoints that must not execute twice on network retry, wrap the mutation in `executeIdempotentMutation()`, storing receipts in `mutationReceipts` within the same database transaction:

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: 'Idempotency-Key header is required.',
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await database
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'You can no longer view the created order.',
      });
    }
  },
  execute: async (tx) => {
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    return tx
      .repository('orders')
      .withPolicy(createPolicy)
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

Key runtime behavior:

- **Validation order and key rules**: `authorize()` runs before key validation. Keys follow `<13-digit ms timestamp>.<UUID v4>`: malformed keys fail with `400 INVALID_OPERATION_KEY`, keys older than 24 hours with `400 OPERATION_EXPIRED`, keys > 60 seconds ahead of server clock with `400 OPERATION_CLOCK_SKEW`, and matching keys with a different input digest with `409 OPERATION_CONFLICT`.
- **JSON roundtrip on first run**: The return value of `execute()` passes through `JSON.parse(JSON.stringify(data))` even on the first call (converting `Date` instances to ISO strings) so initial and replayed responses match.
- **Receipt pruning**: The default template's `SubmissionProvider` binds `repositoryIdempotencyToken` and schedules hourly `pruneMutationReceipts()` cleanup.

## Exposing Repository data endpoints

### Collection configuration, policy binding, and all nine actions

For standard single-Collection operations, `defineRepositoryApiRoutes()` mounts `POST /api/{name}/{action}` for any subset of nine actions: `findMany`, `findOne`, `count`, `exists`, `aggregate`, `groupBy`, `createOne`, `updateOne`, and `deleteOne`.

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes<Application>({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **Dynamic policies and authorization**: Besides a static `policy`, you can pass `principal(context)` + `policy: (principal) => RepositoryPolicy` (an unresolved principal returns `403 PRINCIPAL_REQUIRED`), or mount authentication plus `authz.database.authorizeRepository()` (see [Authorization](authorization.md#authorizing-repository-endpoints)). Policies must not use `ref()`.
- **Built-in guards**: Repository routes require `Content-Type: application/json` (`415 UNSUPPORTED_MEDIA_TYPE`), enforce a built-in **1 MiB** body limit (`413 BODY_TOO_LARGE`), reject `idempotencyKey` inside the JSON body (use the `Idempotency-Key` header), and validate `computedFields` against Collection columns.

### Streaming reads, response differences, and idempotency receipts

- **Default page limit**: `findMany` defaults `maxLimit` to **`100`**, and omitting `limit` in the request defaults to `maxLimit`.
- **NDJSON streaming**: Sending `Accept: application/x-ndjson` to `POST /api/{name}/findMany` streams records line by line as `{"type":"record","data":...}`, ending with `{"type":"end"}` or `{"type":"error","error":...}`.
- **`findOne` HTTP vs. client return value**: When no record matches, the HTTP response is `200` with `{ "data": null }`; `@nocobase/api-client`'s `api.repository('products').findOne(...)` unwraps `null` to `undefined`.
- **Mutation receipts**: With `repositoryIdempotencyToken` active, write endpoints always return `Idempotency-Replayed: true | false` and re-check policy digest and read visibility on replay (`403 REPLAY_FORBIDDEN`). Under a scoped `read` policy, `deleteOne` returns `{ "data": { "deleted": true } }`.

## Error handling, global limits, and route overrides

### ApiError and unified error conversion

Throw `ApiError` with `status`, `reason`, `domain`, and `message` (plus optional `httpStatus`, `localizedMessage`, `fieldViolations`, and `metadata`). The `/api` error handler formats responses with `requestId`:

- `recognizeApiError()` automatically handles `ApiError`, Hono `HTTPException`, non-internal `@nocobase/db` `RepositoryError` (preserving `fieldViolations` and `metadata`), and 4xx errors carrying a numeric `status` (such as `AuthorizationDeniedError`).
- Unrecognized errors become opaque `500 INTERNAL_ERROR` responses without leaking internal stack traces.

### Body size, timeout, and rate-limit configuration

`server/config/api.ts` calls `defineApiConfig()` to expose global `/api` limits (all disabled by default; changes require a restart):

```yaml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- `API_BODY_LIMIT` and `API_TIMEOUT` override `api.bodyLimit` and `api.timeout` (`api.rateLimit` has no built-in env var).
- **`bodyLimit`**: Returns `413` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`).
- **`timeout`**: Returns **`503 UNAVAILABLE` (`reason: 'REQUEST_TIMEOUT'`)**, not `504`. It does not abort streaming responses once started and **cannot cancel an already-running async handler** (offload heavy work to [Background jobs](jobs.md)). Exempts `/api/healthz`.
- **`rateLimit`**: Enforces an **in-process fixed window per client IP** (tracks up to 100,000 IPs, skipped when IP is unknown, exempts `/api/healthz`), returning `429 RESOURCE_EXHAUSTED` (`reason: 'RATE_LIMITED'` with `Retry-After`). In multi-instance deployments, each node counts independently—use your reverse proxy or API gateway for global limits.

### Duplicate path detection and safely overriding plugin routes

At startup, `/api` checks all mounted and forwarded routes for method + normalized-path collisions (parameter names are normalized, so `/orders/:id` and `/orders/:orderId` collide, and `ALL` collides with any method) and aborts startup on conflict.

To customize an official plugin route, prefer ejecting the unit:

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

If you add or remove files manually under `server/overrides/_app/`, run `pnpm nocobase plugin eject --sync` to regenerate `server/overrides/index.ts`. Overrides must attach middleware inline on each route—never use `router.use()` or `router.all()`, never target the app's own routes or forwarded dispatcher routes, and never override the same route twice. See [Plugin ejection and source customization](../../plugins/delivery/source-customization.md).

## OpenAPI documentation and CLI verification

### describeRoute, security declarations, and Agent access

Always import `describeRoute()` from `@nocobase/app-server/router`. Its `security` field is enforced at **runtime** as well as documented in OpenAPI 3.1:

- `auth.required()` and `auth.optional()` read `describeRoute({ security })` from the **matched endpoint itself** (not from `router.use(...)`) to decide whether an issued credential such as an Agent `runToken` is accepted.
- Route-level `security` replaces global defaults. For business APIs, pass `credentialRouteSecurity` from `@nocobase/app-plugin-authentication/server` (covering `cookieAuth`, `bearerAuth`, `apiKeyAuth`, and `runToken`) together with `auth.required({ scopedKeys: true })`.
- **Two mandatory `openapi check` rules**:
  1. Every route accepting `{ runToken: [] }` must also declare `...cliRoute({ action: '<resource>/<action>' })` (or `requiresAny`), or `openapi check` fails;
  2. Every application-owned `GET` route (even with `hide: true`) must either accept `{ runToken: [] }` + `cliRoute` or set a non-empty `'x-agent-read-opt-out': '<reason>'`.

### Swagger UI, export, and automated checks

Inspect generated specs at `/api/swagger` and `/api/swagger/docs`, or resolve `apiDocsToken` (`addAccess`, `addFragment`, `addApiRouter`, `invalidate`) to customize docs access and fragments.

After changing routes or schemas, run:

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

In automated tests, use the unified `findApiDocumentProblems(app, { applicationOnly: true })` to verify undeclared routes, Agent read access, `runToken` action bindings, missing/duplicate `operationId`/`tags`/`summary`, CLI groups, and schema `$ref` validity in one call:

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('passes OpenAPI and CLI contract checks', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## Verification and testing

Validate routes against an isolated test environment (see [Testing](../testing.md)):

- **Static checks**: `pnpm nocobase openapi check` and `pnpm nocobase authorization check` pass with zero errors.
- **Access boundaries**: anonymous requests return `401`, missing action grants return `403`, and scoped API keys / Agent `runToken` can only reach routes explicitly permitting them.
- **Validation and idempotency**: invalid input returns `400` with expected `fieldViolations`; replaying the same `Idempotency-Key` with matching input sets `Idempotency-Replayed: true`, while altered input returns `409 OPERATION_CONFLICT`.
- **Repository and limits**: verify `{ data: null }` for missing HTTP `findOne`, NDJSON streaming, and `413`/`503`/`429` responses under `bodyLimit`, `timeout`, and `rateLimit`.
