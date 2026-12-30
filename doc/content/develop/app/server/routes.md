---
title: Routes
metaDescription: "Build custom business APIs, Repository data endpoints, and Web routes in NocoBase 3: request validation, idempotent writes with executeIdempotentMutation, ApiError, global request limits, safely overriding plugin routes, and OpenAPI 3.1 / CLI contract checks."
---

NocoBase 3 structures server HTTP routing on Hono, channeling custom business APIs, declarative Repository data endpoints, and browser-facing Web routes through one unified mounting pipeline that automatically provides request IDs, error conversion, rate limiting, timeouts, body-size protection, startup collision checks, and static OpenAPI 3.1 verification.

> [!TIP]
> For the complete HTTP protocol specification and error code dictionary, see [HTTP API specification](../../reference/http-api.md). For the underlying `/api` route deduplication and in-place override pipeline, see [Plugin assembly](../../framework/plugin-assembly.md). Frontend pages and navigation belong to client routes; see [Pages and menus](../client/pages-and-menus.md).

## Route types and mounting conventions

### Three route factories

| Route factory (`@nocobase/app-server/router`) | Mount point | Best suited for |
| --- | --- | --- |
| `defineApiRoutes(factory)` | Unified `/api` sub-router | Custom business JSON APIs, streaming responses, cross-table orchestration, and idempotent writes |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}` (`POST`) | Standard Collection queries, aggregations, streaming reads, and single-row mutations |
| `defineRootRoutes(factory)` | Root router `/` (after `/api`, before SPA fallback) | HTML pages, redirects, app manifests (such as `/manifest.webmanifest`), and download links |

### Mounting entry, base path, and reserved prefixes

In the default template, `server/routes/index.ts` already defines `manifest` (`/manifest.webmanifest`) inline for mobile home-screen installation and Web Push. After adding a new route module, append it to the same exported array:

```ts
// server/routes/index.ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderApiRoutes } from './orders.js';

// Keep the default template's inline manifest route definition
const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderApiRoutes,
];

export default routes;
```

The framework automatically attaches `requestIdMiddleware()`, `noSniffMiddleware()`, extension middlewares registered via `app.addApiMiddleware()`, global request protection (rate limit -> timeout -> body limit), plus a fallback `404 ROUTE_NOT_FOUND` and unified error handling (`toApiError`) to the `/api` router. Keep two boundaries in mind when writing paths:

- **Always write relative paths without `APP_BASE_PATH`**: Write `/orders` or `/manifest.webmanifest`. In production, the mounted runtime adapter automatically strips incoming prefixes and rewrites relative `Location` headers on `301`, `302`, `303`, `307`, and `308` redirects. Note that calling `app.fetch()` directly in unit tests does not pass through the base-path adapter.
- **Do not claim reserved `/api` prefixes**: `/api/auth`, `/api/healthz`, `/api/swagger`, and `/api/cli` are reserved by the framework; neither custom routes nor Repository exposure names (`name`) may use them.

## Writing custom APIs

### Request validation, authorization guards, and standard responses

For protected custom APIs, compose middleware in a fixed order: **authentication -> business authorization guard -> `describeRoute()` -> `apiValidator()` -> handler**.

`apiValidator(target, schema, options?)` supports six targets: `param`, `query`, `json`, `header`, `form`, and `cookie` (with optional `{ media }` to specify the media type). Validation failures automatically return `400 INVALID_ARGUMENT` with `fieldViolations`, and `400` responses are added to the OpenAPI document automatically (the documentation layer automatically omits the three standard headers `accept`, `authorization`, and `content-type`).

```ts
// server/routes/orders.ts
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

// ORDERS_VIEW is a resource action constant declared in your application's authorization module; see Authorization
export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const db = app.container.resolve(databaseManagerToken);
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
      const repo = db.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  // Detail endpoints use dataResponse(OrderSchema) and apiValidator('param', ...); throw ApiError when missing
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
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await db.repository('orders').withPolicy(policy).findOne({ filter: { id } });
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

- Plain `z.object(...)` schemas allow extra properties in OpenAPI by default; use `z.strictObject(...)` when you need `additionalProperties: false`. Hoist reusable schemas into `components.schemas` with `.meta({ ref: 'Order' })`.
- Use `dataResponse()`, `listResponse()`, and `emptyResponse()` for detail, list, and empty responses respectively, and reuse `apiErrorResponses` or `apiErrorResponse(status, description)` for error responses. Move complex business logic into business services; see [Services and container](services-and-container.md).

### Idempotent writes with executeIdempotentMutation

For write endpoints such as creation, approval, or billing that must not execute twice on network retry, use `executeIdempotentMutation()` backed by the `mutationReceipts` table on the same database connection to guarantee single-transaction idempotency:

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
  connection: db.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await db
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
    // An on: 'create' policy defaults to read: false; combine an authorized read policy so createOne() can read back the created row
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    return tx
      .repository('orders')
      .withPolicy({ ...createPolicy, read: viewPolicy.read })
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

Key runtime details:

- **Validation order and key format**: `authorize()` runs first, followed by validating the operation key format `<13-digit ms timestamp>.<UUID v4>`. Malformed keys return `400 INVALID_OPERATION_KEY`, keys older than 24 hours return `400 OPERATION_EXPIRED`, keys more than 60 seconds ahead of the server clock return `400 OPERATION_CLOCK_SKEW`, and reusing a key with a different input digest returns `409 OPERATION_CONFLICT`.
- **JSON roundtrip on first execution**: The return value of `execute()` goes through `JSON.parse(JSON.stringify(data))` on the initial run as well (converting `Date` values to ISO strings) so initial and replayed responses match.
- **Automatic cleanup**: The default template's `SubmissionProvider` registers `repositoryIdempotencyToken` and automatically calls `pruneMutationReceipts()` every hour to purge expired receipts.

## Exposing Repository data endpoints

### Collection configuration, policy binding, and nine actions

When an endpoint primarily exposes standard single-Collection data operations, use `defineRepositoryApiRoutes()` to quickly mount `POST /api/{name}/{action}`. Nine actions are supported: `findMany`, `findOne`, `count`, `exists`, `aggregate`, `groupBy`, `createOne`, `updateOne`, and `deleteOne`:

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes({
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

- **Dynamic policies and business authorization**: In addition to a static `policy`, you can supply `principal(context)` plus `policy: (principal) => RepositoryPolicy` (an empty `principal` returns `403 PRINCIPAL_REQUIRED`), or mount `authz.database.authorizeRepository()` after authentication middleware to inject role policies dynamically (see [Authorization](authorization.md#authorizing-repository-endpoints)). Policies must not use `ref()`.
- **Security and size constraints**: Every Repository endpoint requires `Content-Type: application/json` (otherwise `415 UNSUPPORTED_MEDIA_TYPE`), enforces a built-in **1 MiB** request body limit (`413 BODY_TOO_LARGE`), rejects `idempotencyKey` in the JSON body (use the `Idempotency-Key` header instead), and validates `computedFields` against Collection columns.

### Streaming reads, response differences, and idempotency receipts

- **Default page limit**: `findMany` defaults `maxLimit` to **`100`**; when a request omits `limit`, it defaults to `maxLimit`.
- **NDJSON streaming reads**: Sending `Accept: application/x-ndjson` to `POST /api/{name}/findMany` switches to a streaming NDJSON response, outputting `{"type":"record","data":...}` line by line and terminating with `{"type":"end"}` or `{"type":"error","error":...}`.
- **`findOne` HTTP vs. client return value**: When no record matches, the HTTP endpoint returns `200` with `{ "data": null }`; when called via `@nocobase/api-client` (`api.repository('products').findOne(...)`), the client automatically maps `null` to `undefined`.
- **Write operation receipts**: With `repositoryIdempotencyToken` enabled, write responses always include the `Idempotency-Replayed: true | false` header, and replays verify both the policy digest and current read permission (`403 REPLAY_FORBIDDEN` if no longer permitted). When `deleteOne` runs under a non-table-wide `read` policy, it returns `{ "data": { "deleted": true } }`.

## Writing Web routes

Register browser-facing HTML fragments, redirects, or protected file downloads on the root router `/` with `defineRootRoutes`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    // Use hono/html to escape interpolated values automatically and prevent XSS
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

When serving private file downloads, always authenticate and authorize on the server first and set `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, and a safe `Content-Disposition`. Never concatenate client-supplied paths onto server filesystem paths; for attachment workflows, reuse [File storage](file-storage.md).

## Error handling, global limits, and overriding plugin routes

### `ApiError` and unified error conversion

When a service or route throws `ApiError` (required: `status`, `reason`, `domain`, `message`; optional: `httpStatus`, `localizedMessage`, `fieldViolations`, `metadata`), the `/api` error handler automatically outputs the unified envelope with `requestId`:

- `recognizeApiError()` automatically recognizes `ApiError`, Hono `HTTPException`, non-internal `@nocobase/db` `RepositoryError` (preserving `fieldViolations` and `metadata`), and exceptions carrying a 4xx `status` (such as `AuthorizationDeniedError`).
- Unrecognized exceptions are normalized at the top of `/api` into an opaque `500 INTERNAL_ERROR` without leaking stack traces or internal details.

### Body size, timeout, and rate-limit configuration

The default template's `server/config/api.ts` declares global `/api` protection settings (all disabled by default; changes require a restart):

```yaml
# config.yml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- Environment variables `API_BODY_LIMIT` and `API_TIMEOUT` override `api.bodyLimit` and `api.timeout` respectively (`api.rateLimit` has no built-in environment variable).
- **`bodyLimit`**: Exceeding the limit returns `413` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`).
- **`timeout`**: Exceeding the timeout returns **`503 UNAVAILABLE`** (`reason: 'REQUEST_TIMEOUT'`), not `504`. It does not interrupt a streaming response that has already started sending, and it **cannot cancel an async handler still running in the background** (long-running work should check timeouts explicitly or be offloaded to [Background jobs](jobs.md)). `/api/healthz` is exempt from timeouts.
- **`rateLimit`**: Applies **in-process fixed-window rate limiting** per client IP (tracking up to 100,000 IPs, skipped when client IP is unavailable, exempting `/api/healthz`), returning `429 RESOURCE_EXHAUSTED` (`reason: 'RATE_LIMITED'` with `Retry-After`). In multi-instance deployments, each node counts independently; configure global limits at your API gateway or reverse proxy.

### Safely overriding plugin routes

At startup, the framework runs parameter-normalized collision detection across all mounted and forwarded routes under `/api` and blocks startup immediately if any conflict is found (for the underlying pipeline, see [Plugin assembly](../../framework/plugin-assembly.md)). When customizing an official plugin's API endpoint, prefer the eject CLI:

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

After manually adding or removing override files under `server/overrides/_app/`, run `pnpm nocobase plugin eject --sync` to regenerate `server/overrides/index.ts`. Override routers must attach middleware inline on individual routes, must not use `router.use()` or `router.all()`, and must not override application-owned routes, forwarded routes, or the same endpoint twice; see [Source customization](../../plugins/delivery/source-customization.md).

## OpenAPI documentation and CLI contract checks

### `describeRoute`, security declarations, and Agent access

Always import `describeRoute()` from `@nocobase/app-server/router`. Its `security` field participates in **runtime credential verification**:

- When `auth.required()` or `auth.optional()` runs, the framework reads `describeRoute({ security })` **only from the target endpoint itself** (descriptions mounted on `router.use(...)` have no effect) to decide whether the current credential (such as an Agent `runToken`) is permitted on that route.
- Route-level `security` overrides global defaults. Standard business APIs should use `credentialRouteSecurity` exported from `@nocobase/app-plugin-authentication/server` (covering `cookieAuth`, `bearerAuth`, `apiKeyAuth`, and `runToken`) together with `auth.required({ scopedKeys: true })`.
- **Two mandatory `openapi check` rules**:
  1. Every route accepting `{ runToken: [] }` must also declare `...cliRoute({ action: '<resource>/<action>' })` (or `requiresAny`), or the check fails.
  2. Every application-owned `GET` route (even when `hide: true` is set) must either open `{ runToken: [] }` + `cliRoute` or set a non-empty `'x-agent-read-opt-out': '<reason>'`.

### Swagger documentation and automated contract tests

At runtime, inspect generated docs at `/api/swagger` (interactive UI) and `/api/swagger/docs` (JSON spec); to control visibility by permission or mount custom fragments, resolve `apiDocsToken`. After changing routes or schemas, run static checks and export:

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

In application tests, call `findApiDocumentProblems(app, { applicationOnly: true })` to verify undeclared routes, Agent read-only opt-in, `runToken` action bindings, missing or duplicate `operationId`, `tags`, and `summary` fields, and `$ref` validity in one pass (for test environment setup, see [Testing](../testing.md)):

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

## Related documentation

- Complete HTTP protocol and error code reference: [HTTP API specification](../../reference/http-api.md)
- Server authentication middleware, role guards, and data scopes: [Authorization](authorization.md)
- Moving complex business logic into reusable services: [Services and container](services-and-container.md)
- Underlying `/api` route deduplication and in-place override pipeline: [Plugin assembly](../../framework/plugin-assembly.md)
- Ejecting and overriding plugin server routes: [Source customization](../../plugins/delivery/source-customization.md)
