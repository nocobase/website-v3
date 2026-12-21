---
title: "HTTP routes, middleware, repository routes, and API Client"
metaDescription: Declare HTTP routes, middleware, Standard Schema validation, ApiError responses, Repository data APIs, and browser API Client calls in NocoBase 3.
---

HTTP endpoints enter a NocoBase 3 application as route contributions through `@nocobase/app-server/router`. Route factories resolve services during startup, middleware handles cross-cutting request concerns, validators and `ApiError` standardize boundaries, `defineRepositoryApiRoutes()` exposes policy-guarded Collection operations, and API Client centralizes browser and standalone HTTP calls.

## Routes and request context

### API and root scopes

```ts
import { Hono } from 'hono';
import { defineApiRoutes } from '@nocobase/app-server/router';

export default defineApiRoutes(() => {
  const router = new Hono();
  router.get('/example/ping', (context) => context.json({ data: { ok: true } }));
  return router;
});
```

Add this declaration to the application's `server/routes/index.ts` array or a plugin's `routes`. Without an extra base path, it answers at `/api/example/ping`. This public example reads no business data.

`defineApiRoutes()` mounts under the API prefix. `defineRootRoutes()` mounts at the application root for other protocol boundaries. Subpath deployments add their application base path; do not hard-code hosts and deployment prefixes in plugins.

### Per-request context

Hono Context provides `req.param()`, `req.query()`, body access, and response methods. Path and query values begin as strings; declared types do not validate external input.

Resolve services from the factory's `app` container. Authentication integrations populate request identity according to their own contracts; do not assume every Hono request has a `user` field.

### Authorization and exposure

Integrate authentication and data policies explicitly. Hidden frontend menus do not protect endpoints. `defineRepositoryApiRoutes()` can expose named Collections with explicit actions and complete policies; it neither exposes every table nor creates schema.

Duplicate API methods and paths fail startup checks. Register OpenAPI descriptions through helpers such as `describeRoute` from `@nocobase/app-server/router` to avoid mixing metadata registries from separate dependency copies. For plugin-side route authoring, see [Plugin routes and APIs](../plugins/server/routes-and-apis.md).

## Middleware

Middleware handles cross-cutting request behavior such as identity parsing, limits, and response headers. Register it with explicit paths and ordering while keeping business workflows in services.

### Declaration and integration

```ts
import { defineHttpMiddleware } from '@nocobase/app-server/router';

export const responseHeaders = defineHttpMiddleware({
  name: 'example.response-headers',
  register(router) {
    router.use('/api/*', async (context, next) => {
      await next();
      context.header('X-Content-Type-Options', 'nosniff');
    });
  },
});
```

Call `app.addHttpMiddleware(responseHeaders)` during application composition, before startup and route registration. Plugins can contribute middleware during stages where contributions remain mutable.

The registration callback receives the application's root Router, so `/api/*` is application-relative. The host adapts external base paths. Logic local to a route module can use `use()` on that module's Hono Router.

### Execution order

Code before `await next()` runs on the way in; code after it runs after downstream handling. To refuse a request, return a response or throw an API error without calling the next handler.

Identity must be established before identity-dependent authorization. Avoid consuming request bodies twice, especially streaming uploads; share parsed values through an explicit context contract.

### Limits and failures

Use `api` configuration for common body limits, timeouts, and rate limiting. Per-process limits are not deployment-wide counters, and client addresses behind a proxy depend on actual hosting.

Do not wrap unknown failures as successful responses. Log request identifiers, duration, and outcomes without cookies, authorization headers, or sensitive bodies.

Test path matching, short-circuit refusal, errors, and middleware ordering. See [Configuration reference](../reference/configuration.md).

## Request validation and responses

Validate external input before business logic and report outcomes through stable responses. TypeScript constrains development code, not runtime input.

### Input validation

```ts
import { Hono } from 'hono';
import { z } from 'zod';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';

const input = z.object({ title: z.string().trim().min(1).max(120) });
export default defineApiRoutes(() => {
  const router = new Hono();
  router.post('/example/normalize', apiValidator('json', input), (context) => {
    const value = context.req.valid('json');
    return context.json({ data: { title: value.title } });
  });
  return router;
});
```

This example normalizes text without storing it. `apiValidator()` accepts Standard Schema-compatible validators; `context.req.valid()` returns validated input. Use the appropriate targets for route parameters, query strings, and forms.

Define ranges, lengths, permitted fields, and business-state constraints. Valid syntax does not establish identity, permissions, or consistency; a caller-supplied `ownerId` is not the current user.

### Success responses and ApiError

Custom APIs can consistently return `{ data, meta }` with documented pagination semantics. `ApiClient.request()` preserves the entire body rather than unwrapping `data`.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: 'The requested order was not found.',
});
```

The framework converts `ApiError` into a standard response with `error`. `status` determines the HTTP category, while `domain` and `reason` provide stable machine identifiers. Do not branch on developer-facing `message`. Supply translated user text and report field problems through `fieldViolations` where needed.

### Streams and interruption

Once streaming starts, the response cannot become a normal JSON error. Define stream completion and error semantics and release resources on cancellation. A timeout response also does not undo committed database work or external requests.

Test valid input, empty values, length boundaries, wrong types, unauthorized access, and missing records. See [Validation and errors](../app/server/validation-and-errors.md) for a complete business example.

## Repository data APIs

`defineRepositoryApiRoutes()` declares HTTP endpoints for selected Collection Repository operations. Clients call `api.repository(name)`; the server parses query input, applies policies, calls the Repository, and returns a standard result. Applications and plugins use the same declaration.

The public entry is `@nocobase/app-server/router`, and the current export is named `defineRepositoryApiRoutes`. See [Database engine and query syntax](database-engine.md) for database-side Repository and query semantics.

### When to use Repository routes

| Requirement | Choice |
| --- | --- |
| A list, detail, or field edit completed by one Repository operation | Repository endpoints with an explicit access policy |
| An operation checks persisted business state, spans permission scopes, or has side effects | A custom route and business service |
| Server-internal data access | Call the database Repository directly |

Editing a personal note title fits this adapter. Submitting an order with state checks, inventory updates, and follow-up jobs needs a business endpoint. One resource can use both approaches, chosen per operation. See [Routes and APIs](../app/server/routes-and-apis.md).

### Declaring and registering endpoints

This example deliberately exposes a public category catalog to anonymous readers, returning only `id` and `title`. It assumes an existing `categories` Collection with an auto-incrementing numeric `id` and string `title`; prepare it through the schema and migrations mechanisms in [Database engine and query syntax](database-engine.md).

Save the declaration as `server/routes/public-categories.ts` in an application, or an equivalent route module in a plugin:

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export default defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'publicCategories',
      collection: 'categories',
      actions: {
        findMany: { maxLimit: 50 },
        findOne: {},
        count: {},
      },
      policy: {
        read: { scope: true, fields: ['id', 'title'] },
        create: false,
        update: false,
        delete: false,
      },
    },
  ],
});
```

In an application, add its default export to the existing route array in `server/routes/index.ts`. In a plugin, add it to the `routes` array of `defineServerPlugin()`, then register the plugin in the target application. Preserve other routes. Declaration does not execute queries; at runtime, the contribution resolves `databaseManagerToken` from the host container.

This example intentionally publishes category data. Endpoints for users, orders, and other business data need authentication and business authorization. The helper does not install authentication middleware, create tables, or expose undeclared Collections.

| Option | Meaning |
| --- | --- |
| `name` | HTTP exposure name, also passed to `api.repository(name)` |
| `collection` | Logical database Collection; defaults to `name` |
| `connection` | Configured connection name; defaults to the default connection |
| `actions` | Explicit operations, each with an options object; `{}` uses that operation's defaults |
| `policy` | Required complete Repository policy, or a function deriving one from the request principal |

Use camelCase names starting with a lowercase letter, such as `salesOrders`. Avoid duplicate names, plugin namespace collisions, and reserved names including `auth`, `healthz`, and `swagger`. `collection` names a logical Collection, not a physical table.

### Enabling operations and limits

| Operations | Purpose |
| --- | --- |
| `findMany`, `findOne` | Lists and individual records |
| `count`, `exists` | Count and existence |
| `createOne`, `updateOne`, `deleteOne` | Single-record mutations |
| `aggregate`, `groupBy` | Aggregation and grouping |

Only operations listed in `actions` have routes. The example has no create, update, or delete routes. `createMany`, `updateMany`, `deleteMany`, and `upsertOne` are currently outside this HTTP adapter even though the database Repository supports them.

`findMany.maxLimit` sets both the default and maximum count, defaulting to `100`. Exceeding the cap returns `400` rather than silently clamping the limit. A request with `limit: 0` returns an empty array, not an unlimited result. This limit applies only to `findMany`; bound aggregation input and computational scope separately.

### Client and HTTP protocol

A React page obtains the configured client through `useApiClient()` and passes it to an ordinary function or service:

```ts
import type { ApiClient } from '@nocobase/app-client';

type Category = { id: number; title: string };

export async function loadCategories(api: ApiClient) {
  return await api.repository<Category>('publicCategories').findMany({
    select: (selection) => selection.fields('id', 'title'),
    limit: 20,
  });
}
```

`publicCategories` is the exposure name; the database Collection remains `categories`. This call sends the following request, with any application base path added when deployed under one:

```http
POST /api/publicCategories/findMany
Content-Type: application/json

{
  "select": {
    "kind": "select",
    "version": 1,
    "root": { "kind": "selection", "fields": ["id", "title"], "includes": [] }
  },
  "limit": 20
}
```

Every operation uses `POST /api/{name}/{action}`, including reads. Successful responses use `{ data: result }`:

- `await findMany()` returns the record array because the remote Repository unwraps `data`; ordinary `api.request()` returns the whole response body.
- A missing `findOne()` result is `{ data: null }` over HTTP and becomes `undefined` in the remote client.
- `createOne()` and `updateOne()` return mutation results; use `.record` for the record.
- `deleteOne()` returns a JSON deletion result rather than an empty `204` response.

Remote queries also support query input builders, serialized by the client before transport. HTTP JSON cannot contain functions. Asynchronous iteration of `findMany()` reads an NDJSON stream; consume each query once and do not mix awaiting with iteration. See query inputs and builders in [Database engine and query syntax](database-engine.md).

### Policies, identity, and business authorization

`policy` must declare all four entries: `read`, `create`, `update`, and `delete`. `false` denies that operation category, `true` permits its full capabilities, and rule objects constrain scope, fields, and relations. `actions` determines whether a route exists; `policy` determines what an existing route may do.

A rule's `fields` is an allowlist; omission does not mean all fields. Relations require explicit rules too. Read policies also govern records returned after mutations. Caller-provided `filter` cannot expand the server's `scope`, and request bodies cannot supply `policy` or `scope`.

Personal notes can use a principal-derived policy. This example assumes an existing `notes` Collection with `id`, `title`, and a string `ownerId` user identifier:

```ts
import {
  defineRepositoryApiRoutes,
  type DefineRepositoryApiRoutesOptions,
} from '@nocobase/app-server/router';

type Principal = { userId: string };
type ResolvePrincipal = NonNullable<
  DefineRepositoryApiRoutesOptions<Principal>['principal']
>;

export function createNoteRoutes(resolvePrincipal: ResolvePrincipal) {
  return defineRepositoryApiRoutes<Principal>({
    principal: resolvePrincipal,
    repositories: [
      {
        name: 'myNotes',
        collection: 'notes',
        actions: { findMany: {}, createOne: {}, updateOne: {} },
        policy: ({ userId }) => ({
          read: { scope: { ownerId: userId }, fields: ['id', 'title'] },
          create: {
            scope: { ownerId: userId },
            fields: ['title'],
            defaults: { ownerId: userId },
          },
          update: { scope: { ownerId: userId }, fields: ['title'] },
          delete: false,
        }),
      },
    ],
  });
}
```

Call `createNoteRoutes(resolvePrincipal)` and register the returned contribution. The application's authentication integration supplies `resolvePrincipal`, obtaining `userId` from a verified session or identity context, never the body or an unverified header. This function does not perform login verification itself.

A dynamic policy requires a `principal` resolver. Returning `null` or `undefined` refuses the request with `403`. This example limits reads and writes to the current user's notes, supplies `ownerId` on creation from the server, and accepts only `title` from callers.

For administrator-configured roles, business actions, and data scopes, integrate the authorization plugin's `authz.database.authorizeRepository()`. It maps exposure operations to business actions and adds request policies that intersect the route policy; it cannot expand existing field or scope access. Run authentication first and cover every protected operation. See the authorization plugin integration link below.

### Validation, errors, and OpenAPI

The adapter requires JSON, caps request bodies at 1 MiB, and validates the allowed options for each operation. Repository validates fields, query ASTs, and mutation structures. Implement business-specific text limits, state checks, and cross-record constraints explicitly; complex operations need custom handlers.

Errors use the standard `{ error: ... }` envelope: invalid input normally returns `400`, policy denial `403`, missing records `404`, and version or single-record cardinality conflicts `409`. Non-JSON content returns `415` and oversized bodies `413`. Inspect `status` and `reason` for handling.

Enabled Repository endpoints generate OpenAPI descriptions from their Collection and operation. Optional `computedFields` only documents additional read-only response fields; it neither computes fields nor changes responses. API documentation does not replace per-request authorization.

## API Client

API Client centralizes application HTTP addresses, credentials, and request formatting. Components should use the configured runtime client instead of assembling server URLs individually.

### Obtaining and calling the client

Use `useApiClient()` in React components or hooks. Inject it into ordinary services or resolve `apiClientToken`. This assumes a server `/orders` endpoint returning `{ data: [...] }`:

```ts
import type { ApiClient } from '@nocobase/app-client';

type Order = { id: string; title: string };
export async function loadOrders(api: ApiClient, signal?: AbortSignal) {
  const response = await api.request<{ data: Order[] }>({
    method: 'GET',
    path: '/orders',
    query: { limit: 20 },
    signal,
  });
  return response.data;
}
```

`path` is relative to the configured API address. Defaults are GET and `credentials: include`; cross-origin cookies and CORS still follow browser policy.

### Request and response contracts

| Need | Interface |
| --- | --- |
| Query parameters | `query`, using supported scalar or array values |
| JSON body | `json` |
| FormData and other bodies | `body`, mutually exclusive with `json` |
| Cancellation | `signal` |
| Complete parsed response | `request<T>()` |
| Byte stream | `stream()` |
| Repository protocol | `repository(name)` |

Generics describe expected responses without validating runtime data. Handle `ApiClientError` and distinguish refusal, permission failures, cancellation, and retryable errors.

### Remote Repositories, state, and retries

Remote Repositories offer query builders via `api.repository(name)` but require explicitly exposed server resources and actions declared with `defineRepositoryApiRoutes()`. They run separately from database Repositories, and authorization stays on the server. Never import database services, credentials, or private connection modules into browser code.

API Client does not manage page request state. Prevent older results from replacing newer searches with cancellation, request identities, or a request-state library. Retry mutations only with known idempotency semantics; timeout does not prove nonexecution.

Independent scripts can directly depend on `@nocobase/api-client` and call `createApiClient({ baseURL })`. Application types and entries are also re-exported by `@nocobase/app-client`. See [API and HTTP conventions](../reference/api-and-http-conventions.md).

## Interfaces and implementation

- [Route and middleware declarations](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/routes.ts)
- [Server router overview](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/README.md)
- [Routing lifecycle](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/application/index.ts)
- [API limits](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/api-limits.ts)
- [API error contract](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/api-error.ts)
- [Validation and OpenAPI](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/openapi/index.ts)
- [Repository route declarations and implementation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/repository-routes.ts)
- [Repository route contract tests](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/tests/repository-routes.test.ts)
- [API Client and remote Repository client](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/api-client/README.md)
- [Client hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/src/hooks.ts)
- [Authorization plugin integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/plugins/app-plugin-authorization/skills/nocobase-app-plugin-authorization/references/repository-routes.md)
