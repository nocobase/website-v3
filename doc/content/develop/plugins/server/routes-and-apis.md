---
title: Routes and HTTP APIs
metaDescription: Contribute NocoBase 3 plugin HTTP routes with defineApiRoutes, camelCase paths, apiValidator, describeRoute, operationId conventions, scopedKeys, humanOnly boundaries, and router tests.
---

A plugin's HTTP routes accept requests, enforce authentication and authorization, validate input, and delegate business work to domain services. For standard Collection CRUD endpoints, use [`defineRepositoryApiRoutes()`](../../framework/http-and-repository-routes.md) and include its contribution in the plugin's `routes`. This guide focuses on custom plugin API routes, using a notice text preview endpoint as the worked example, followed by the full HTTP API, OpenAPI, and access-boundary rules.

## Use an agent

```text
Create a notice-api plugin in this App with a notice text preview endpoint.
It processes only text supplied in this request, reads no business data, and saves nothing, so it can be public.
Validate length, use standard responses and errors, document and test the API, then register it.
```

## Build a custom plugin endpoint

### 1. Prepare the plugin and preview service

Run commands from the App root. File paths below are relative to `packages/app-plugin-notice-api/`.

```bash
pnpm create @nocobase/plugin@beta notice-api --with server.routes --with server.service-providers
```

Add `zod` to the plugin's `dependencies` using a compatible version installed in the App, then run `pnpm install` from the App root. The scaffold configures `hono` and runtime peers; keep its Provider aggregation, Server declaration, and public entry.

Define the contract and Token in `server/tokens.ts` and the implementation in `server/services/notice-api.ts`:

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreview {
  readonly text: string;
  readonly length: number;
}

export interface NoticeApiService {
  preview(text: string): NoticePreview;
}

export const noticeApiServiceToken: ServiceToken<NoticeApiService> =
  createServiceToken<NoticeApiService>(
    '@nocobase/app-plugin-notice-api/service',
  );
```

```ts
// server/services/notice-api.ts
import type { NoticeApiService, NoticePreview } from '../tokens.js';

export class DefaultNoticeApiService implements NoticeApiService {
  public preview(text: string): NoticePreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

The generated Provider binds `noticeApiServiceToken` to `DefaultNoticeApiService`. Keep business logic independent of Hono context; see [Services, ServiceProvider, and permissions](services-and-permissions.md) and [Service container](../../framework/service-container.md).

### 2. Define Zod schemas and route contribution

Create `server/routes/schemas.ts` with explicit type annotations so `isolatedDeclarations` builds cleanly while preserving typed `apiValidator()` inference:

```ts
import { z } from 'zod';
import type { NoticePreview } from '../tokens.js';

export const PreviewQuery: z.ZodObject<{ text: z.ZodString }> = z.object({
  text: z.string().trim().min(1).max(200),
});

export const PreviewSchema: z.ZodType<NoticePreview> = z.object({
  text: z.string(),
  length: z.number().int().nonnegative(),
});
```

Replace `server/routes/index.ts`:

```ts
import {
  apiErrorHandler,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';

import { noticeApiServiceToken } from '../tokens.js';
import { PreviewQuery, PreviewSchema } from './schemas.js';

export interface NoticeRoutesApplication {
  readonly container: ServiceContainer;
}

export const apiRoutes: AppApiRouteContribution<NoticeRoutesApplication> =
  defineApiRoutes((app) => {
    const service = app.container.resolve(noticeApiServiceToken);
    const router = new Hono();
    router.onError(apiErrorHandler);

    router.get(
      '/noticeApi/preview',
      describeRoute({
        tags: ['NoticeApi'],
        summary: 'Preview notice text',
        operationId: 'noticeApiPreviewText',
        security: [],
        responses: {
          200: dataResponse(PreviewSchema),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('query', PreviewQuery),
      (context) => {
        const { text } = context.req.valid('query');
        return context.json({ data: service.preview(text) });
      },
    );

    return router;
  });

const routes: readonly AppApiRouteContribution<NoticeRoutesApplication>[] = [
  apiRoutes,
];
export default routes;
```

| Helper | Purpose |
| --- | --- |
| `defineApiRoutes()` | Contributes routes mounted under the App's `/api` prefix |
| `defineRootRoutes()` | Contributes top-level routes outside `/api` (such as third-party webhooks) |
| `describeRoute()` | Declares OpenAPI 3.1 metadata and `operationId` for `/api/swagger/docs` |
| `apiValidator()` | Validates path, query, header, or JSON input, declares input and `400` in OpenAPI, and exposes typed `context.req.valid(...)` |
| `dataResponse()` | Describes `{ data }` in the API document (paired with `listResponse()` and `emptyResponse()`) |
| `apiErrorHandler` | Renders standard error JSON even when testing an isolated Hono router |

Never declare `/api` or the deployment base path (`/main`) in source paths; the runtime restores both. With the default `/main` prefix, `/noticeApi/preview` is served at `/main/api/noticeApi/preview`, and browser code using `useApiClient()` requests `path: 'noticeApi/preview'`.

### 3. Test the production contribution and register

Call `apiRoutes.createRouter(...)` directly in `tests/server/routes.test.ts` rather than inventing a test-only wiring helper:

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import { NoticeApiProvider } from '../../server/providers/notice-api.js';
import { apiRoutes } from '../../server/routes/index.js';

async function createRouter() {
  const container = new ServiceContainer();
  new NoticeApiProvider({ container }).register();
  return apiRoutes.createRouter({ container });
}

describe('notice preview API', () => {
  it('previews public text without persisting it', async () => {
    const router = await createRouter();
    const response = await router.request(
      '/noticeApi/preview?text=%20Hello%20',
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { text: 'Hello', length: 5 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Notice Tools', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(document.paths?.['/api/noticeApi/preview']?.get).toBeDefined();
  });

  it.each(['', '?text=', `?text=${'a'.repeat(201)}`])(
    'rejects invalid input %s',
    async (query) => {
      const router = await createRouter();
      const response = await router.request(`/noticeApi/preview${query}`);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { reason: 'INVALID_INPUT' },
      });
    },
  );
});
```

Format, check, register, and verify both the endpoint and `/main/api/swagger/docs` in the running App:

```bash
pnpm --filter @nocobase/app-plugin-notice-api format
pnpm --filter @nocobase/app-plugin-notice-api check
pnpm nocobase plugin register @nocobase/app-plugin-notice-api --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-api --no-install
pnpm build
```

## HTTP API design rules

Every route contributed with `defineApiRoutes()` follows NocoBase's HTTP API contract (root routes from `defineRootRoutes()` follow whatever external protocol they serve):

### Paths, methods, responses, and errors

- **Paths**: every segment is camelCase (`/apiKeys`, never `/api-keys` or `/api_keys`). Start every path with the plugin namespace (the package name without `app-plugin-`, in camelCase, such as `/scheduler/schedules` or `/users/{userId}/disable` without repeating `/users/users`). `/auth`, `/healthz`, and `/swagger` are reserved. Always register fixed segments before path parameters (for example, `/orders/archived` before `/orders/:orderId`), and reject user-chosen IDs matching fixed sibling segments with `400 INVALID_ARGUMENT`.
- **Methods**: use `GET` for list (`200 { data, meta }`) and get (`200 { data }`), `POST` for create (`201 { data }`), `PATCH` for partial update (`200 { data }`), `PUT` for replacing singleton configuration (`200 { data }`), `DELETE` with no body (`204`, or `202` when async), and `POST /{resource}/{id}/{verb}` for custom methods (`200 { data }`, `202`, or `204`). `GET` must never mutate state, delete expired rows, or modify sessions.
- **Responses**: return `{ data }` for single items and `{ data: [...], meta }` for lists (paged with `page`/`pageSize` or `pageSize`/`pageToken`, `pageSize` defaulting to `20` and capped at `100`; bounded configuration lists still return `{ data, meta: { total } }`). IDs are strings, timestamps are RFC 3339 (`z.iso.datetime()`), and field names are camelCase.
- **Errors**: throw `ApiError` from `@nocobase/app-server/router` with standard `status` (`INVALID_ARGUMENT`, `FAILED_PRECONDITION`, `UNAUTHENTICATED`, `PERMISSION_DENIED`, `NOT_FOUND`, `ALREADY_EXISTS`, `ABORTED`, `RESOURCE_EXHAUSTED`, `UNAVAILABLE`), an UPPER_SNAKE_CASE `reason` unique within the plugin `domain`, and optional `localizedMessage`, `fieldViolations`, or `metadata`. Use `httpStatus: 413` / `415` on `INVALID_ARGUMENT` for oversized bodies or unsupported media types. Never construct error JSON manually or swallow Repository errors; pass unknown errors to `apiErrorHandler`. See [Validation and errors](../../app/server/validation-and-errors.md).

### Input validation with `apiValidator()`

Validate every `param`, `query`, `header`, and `json` input through `apiValidator(target, schema)` from `@nocobase/app-server/router`, and read validated values exclusively through `context.req.valid(...)`.

- Use `z.strictObject(...)` for JSON request bodies so unknown fields are rejected with `400 INVALID_ARGUMENT` (`reason: 'INVALID_INPUT'`, plus `fieldViolations`), and `z.object(...)` for `query` and `param`.
- Never use `z.any()`; use `z.unknown()` only for genuinely free-form payloads with a comment explaining why.
- `apiValidator()` automatically documents request inputs and the `400` validation response in OpenAPI, replacing the older `parseApiInput()` helper.
- For upload or size-sensitive endpoints, add `bodyLimit` from `hono/body-limit` and respond with `ApiError` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`, `httpStatus: 413`).

### OpenAPI documentation with `describeRoute()` and `operationId`

The application compiles an OpenAPI 3.1 document from all `/api` routes and serves it at `<APP_BASE_PATH>/api/swagger` (JSON) and `<APP_BASE_PATH>/api/swagger/docs` (Swagger UI). Always import `describeRoute`, `apiValidator`, and response helpers from `@nocobase/app-server/router` — never depend on `hono-openapi` directly (`pnpm peers:check` rejects plugins declaring `hono-openapi`).

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  authentication.required({ scopedKeys: true }),
  authz.guard(actionAccess('orders', 'cancel')),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'ordersCancelOrder',
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses, // 401, 403, 500; apiValidator adds 400 automatically
      '400': apiErrorResponse(400, 'Order is already cancelled (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

Follow these rules on every route:

- **`operationId` naming convention**: combine `<namespace><Verb><Resource>` in camelCase so it is unique across the entire application (for example, `ordersCancelOrder`, `schedulerListOccurrences`, `usersListUsers`). `operationId` is required both for OpenAPI/CLI/MCP generation and as the exact key under `nocobase.ejectable.server` in `package.json` when the endpoint is ejectable.
- **Middleware order**: place authentication and permission middleware first, then `describeRoute()`, then `apiValidator()`, then the handler.
- **Responses and schemas**: use `dataResponse()`, `listResponse()`, `emptyResponse()` (`204`), `apiErrorResponses` (`401`, `403`, `500`), and `apiErrorResponse()`. Annotate shared schemas with `.meta({ ref: '<PluginName><Thing>' })` and type response schemas with `z.ZodType<ViewType>`.
- **Public or hidden routes**: declare `security: []` only on intentionally public routes. Use `describeRoute({ hide: true })` (with a one-line comment) only for framework/asset routes, browser-only OAuth redirects/callbacks, documentation routes, non-HTTP transports such as WebSocket upgrades, or unconfigured `503` fallbacks — administrative and settings routes must remain documented.
- **CLI and MCP grouping**: align derived commands under one prefix using `...cliRoute({ command: 'order cancel' })`, or opt out with `...cliRoute(false)`.
- **Runtime dispatchers**: if a plugin uses a catch-all dispatcher forwarding to sub-routers at request time, register each router via `container.resolve(apiDocsToken).addApiRouter({ owner, prefix, scope, router })` so those routes stay documented.

## Security boundaries, `scopedKeys`, and `humanOnly`

Mount scope is never security: `/api` does not authenticate requests, and a client page's `auth` or `authz` never protects a Server route. Each contribution must install and test its own security middleware on explicit plugin paths or an isolated child router — never call `router.use('*', ...)` on a contribution-wide router where middleware could leak into later contributions.

### Authentication, authorization, and order of checks

1. Authenticate callers via `authenticationToken` (`@nocobase/app-plugin-authentication`), declared in `peerDependencies`.
2. Enforce permission checks with `authz.guard(actionAccess(...))` before `apiValidator()` so unauthorized callers always receive `403` before input validation or resource existence checks, and before any write or file upload occurs.
3. Enforce data policies (`ctx.policy(...)` / `ctx.policies(...)`) inside the handler or service, as described in [Services, ServiceProvider, and permissions](services-and-permissions.md) and [Auth, permissions, and data scopes](../../app/server/auth-permissions-and-data-scopes.md).
4. For public webhooks or callbacks, verify signatures, timestamps, replay protection, body limits, and idempotency explicitly, and test missing, invalid, valid, and duplicate deliveries.

### Scoped API keys (`scopedKeys`) and `humanOnly` operations

- **Opting into scoped API keys (`scopedKeys: true`)**: API keys carrying fine-grained object or action scopes are accepted only on endpoints that explicitly opt in via `authentication.required({ scopedKeys: true })`. Keep eligible data and business endpoints opted in so automation and Agents work safely within key restrictions.
- **Protecting `humanOnly` endpoints**: sensitive operations such as assigning roles, resetting passwords, managing authentication providers, or altering critical security settings must declare `humanOnly` (with a localized reason) in their authorization resource definition and MUST NEVER enable `scopedKeys: true`. For operations that strictly require an interactive browser session, enforce `requireSignInSession()`.

### Ejectable server routes

If an application may take over and customize an endpoint via `nocobase plugin eject`:

- Put **one endpoint in one file** under `server/routes/`, default-exporting `defineApiRoutes(({ container }) => ...)` with its full path below `/api` and all middleware inline (authentication and authorization first, no `router.use()`, no wildcards; router-level `router.onError(apiErrorHandler)` is allowed).
- Have `server/routes/index.ts` only list those files in mounting order (fixed paths before `/:id` siblings).
- Import plugin helpers and schemas by package name (such as `@my/plugin/server/route-kit`) with no relative imports, export Zod schemas as `z.ZodObject` so Apps can `.extend()` them, and register the file under `nocobase.ejectable.server` in `package.json` keyed by its `operationId`.

See [Ejectable pages and API routes](../delivery/ejectable-units.md), [Background jobs and server localization](background-jobs-and-i18n.md), and [Testing and verification](../delivery/testing-and-verification.md).
