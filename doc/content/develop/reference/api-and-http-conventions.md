---
title: API reference and HTTP conventions
metaDescription: "Look up NocoBase 3 public import entries, HTTP API URL and envelope conventions, error status mappings, Zod validation, OpenAPI describeRoute declarations, credential scoping, Idempotency-Key receipts, and core runtime APIs."
---

This page combines NocoBase 3's HTTP API design conventions with a quick reference for common public runtime APIs across services, HTTP, configuration and databases. Consult your installed type declarations for full signatures and overloads. For conceptual guides, see [Framework overview and runtime](../framework/overview-and-runtime.md) and [Database engine](../framework/database-engine.md); for app workflows, see [Routes and APIs](../app/server/routes-and-apis.md) and [Request validation and errors](../app/server/validation-and-errors.md).

## Public import entries

| Entry | Common exports | Purpose |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`, `defineClientPlugin`, `defineAppRoutes`, `useService`, `useApiClient`, `useSubmission` | Client assembly, routes, services, requests and duplicate-submission protection |
| `@nocobase/app-server` | `defineServerPlugin`, `defineServerPlugins` | Server plugin declarations |
| `@nocobase/app-server/router` | `defineApiRoutes`, `defineRepositoryApiRoutes`, `defineRootRoutes`, `defineHttpMiddleware`, `describeRoute`, `cliRoute`, `apiValidator`, `ApiError`, `apiErrorHandler`, `dataResponse`, `listResponse`, `emptyResponse`, `apiErrorResponse`, `apiErrorResponses`, `executeIdempotentMutation`, `apiDocsToken`, `cliToken` | HTTP endpoints, validation, errors, OpenAPI metadata, CLI hints and idempotent mutations |
| `@nocobase/app-server/config` | `defineAppConfig`, `defaultAppConfigs`, `envString`, `envInteger`, `envBoolean`, `envStrings` | Server configuration sections and environment variable mappings |
| `@nocobase/service-provider` | `ServiceProvider`, `ServiceContainer`, `createServiceToken` | Client/server service containers and provider lifecycle |
| `@nocobase/api-client` | `createApiClient`, `ApiClientError` | Standalone fetch-based HTTP and remote Repository client |
| `@nocobase/db` | `createDatabaseManager`, `databaseManagerToken`, `isUniqueConstraintViolation`, `repositoryErrorStatuses` | Database management, Repositories and error classification |

Source directories and npm package exports can differ. Always import from public entries declared in `package.json`, never from a dependency's private `src/` or build files. See [Core packages and official plugins](packages-and-plugins.md) for package purposes.

## HTTP API design and URL conventions

Every route under `/api` follows Google's API design guidelines ([aip.dev](https://google.aip.dev)) with one adaptation: custom methods use a slash separator (`/orders/{orderId}/cancel`) rather than a colon (`/orders/{orderId}:cancel`). Root routes declared with `defineRootRoutes()` follow whatever external protocol they serve (such as webhooks) and are exempt.

### URL structure and namespaces

- **Segments are `camelCase`.** Use `/apiKeys` and `/permissionSets`, never `/api-keys` or `/api_keys`. Collection segments are plural nouns.
- **Plugin namespaces:** A plugin's routes start with its namespace — its package name without `app-plugin-`, in `camelCase`, using the singular or plural form that reads naturally as its main resource (for example, `/scheduler/schedules` or `/notificationInApp/...`). When the main resource shares the plugin's own name, do not repeat it (`/users` and `/users/{userId}/disable`, never `/users/users`). Application-owned routes have no plugin namespace (`/orders`).
- **Dispatched and hosted routes:** Plugins mounted behind another plugin's dispatcher keep the host's namespace and error domain (for example, `/authorization/defaultAccess`, `/authorization/sharingRules`, `/authorization/restrictionRules`). A dispatching plugin may own at most one extra dispatch namespace of the form `/{dispatchNamespace}/{hostedKey}/...` (such as Multi-portal's `/portals/{portalKey}/...`), registered through `apiDocsToken.addApiRouter()`.
- **Reserved prefixes:** `/swagger`, `/auth` and `/healthz` are reserved for generated API documentation, Better Auth and the health check.
- **Route precedence and conflicts:** Register fixed segments before path parameters (`/orders/archived` before `/orders/:orderId`), and reject user-chosen IDs that collide with fixed sibling segments (`400 INVALID_ARGUMENT`). Duplicate method + path registrations fail application startup (parameter names do not distinguish routes). Clients URL-encode IDs containing `/` or `:`.

### Standard and custom methods

| Operation | Method | Path | Success response |
| --- | --- | --- | --- |
| List | `GET` | `/orders` | `200 { data: [], meta }` |
| Get one | `GET` | `/orders/{orderId}` | `200 { data }` |
| Create | `POST` | `/orders` | `201 { data }` |
| Update selected fields | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| Replace singleton config | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| Delete | `DELETE` | `/orders/{orderId}` | `204` (no body) |
| Custom method on one resource | `POST` | `/orders/{orderId}/cancel` | `200 { data }`, `202` or `204` |
| Custom method on a collection | `POST` | `/orders/archiveCompleted` | `200 { data }`, `202` or `204` |

- `GET` must never mutate state, delete expired rows or rewrite session cookies. Cleanup belongs to writers or scheduled jobs.
- `DELETE` carries no request body; pass confirmations as query parameters (for example, `DELETE /users/5?confirm=true`). Asynchronous deletes may return `202`.
- Use custom methods only when standard CRUD does not express the operation (such as `deploy`, `enable`, `disable`, `send`, `cancel`). Name them with a `camelCase` verb or verb + noun (`/markRead`, `/batchDelete`), never a standard CRUD verb (`/getDetails`, `/listAll`), preposition (`/sendToUser`), or `Async` suffix (`/deployAsync`). Pair opposite operations with paired verbs (`enable` / `disable`). Each operation has one canonical URL across the system.

### Response envelopes, pagination, sorting and filtering

Every successful JSON response uses `{ data }`; every list uses `{ data: [...], meta }`. Never return a bare array or object, and never place payload fields alongside `data`.

- **Pagination:** Choose one of two styles per list endpoint:
  - **Cursor pagination** (feeds and external callers): query parameters `pageSize` and `pageToken`; `meta` returns `nextPageToken` (omitted on the final page).
  - **Page-number pagination** (administrative tables): query parameters `page` and `pageSize`; `meta` returns `page`, `pageSize` and `total`.
  - `pageSize` defaults to `20` and is capped at `100` (document any intentional larger cap in source).
  - Bounded configuration lists (roles, providers, templates, catalogs) may omit pagination, while still returning `{ data, meta }` with at least `meta.total`.
- **Search, sorting and filtering:** Use `q` for search and `orderBy` for ordering. Accept multi-value filters on the same field in a single request (for example, `GET /orders?status=open,closed`) with OR semantics, validating allowed values and bounding list length via `apiValidator()`.
- **Data formats:** IDs are always strings (Snowflake IDs exceed `Number.MAX_SAFE_INTEGER`), timestamps are RFC 3339 strings (`2026-10-04T08:00:00.000Z`), booleans are JSON `true` / `false`, and JSON field names are `camelCase`.

### Error envelope and status mapping

Throw `ApiError` from `@nocobase/app-server/router` instead of hand-writing error JSON. Custom route `onError` handlers should only translate domain-specific errors into `ApiError` and delegate everything else to `apiErrorHandler(error, context)`.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

Every failed `/api` response returns this envelope, matching the `x-request-id` response header:

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | Use for |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | Malformed request or invalid field (`fieldViolations: [{ field, description }]`) |
| `FAILED_PRECONDITION` | `400` | Request is valid, but resource state forbids the action |
| `UNAUTHENTICATED` | `401` | Missing or invalid session or API key |
| `PERMISSION_DENIED` | `403` | Caller is authenticated but not permitted |
| `NOT_FOUND` | `404` | Caller is permitted, and the URL-named resource does not exist |
| `ALREADY_EXISTS` | `409` | Creating a resource that already exists (for example, unique constraint violation) |
| `ABORTED` | `409` | Concurrent modification conflict (such as stale version) |
| `RESOURCE_EXHAUSTED` | `429` | Rate limit or quota exceeded |
| `INTERNAL` | `500` | Unexpected server failure (never thrown intentionally) |
| `UNAVAILABLE` | `503` | Upstream dependency unavailable or request timeout; safe to retry later |

- **Status exceptions:** Only `413` (request body exceeds route or `api.bodyLimit` cap) and `415` (unsupported request `Content-Type`) override the HTTP status via `INVALID_ARGUMENT` with `httpStatus`. NocoBase APIs do not return `422` (use `400 INVALID_ARGUMENT` or `400 FAILED_PRECONDITION`) or `502` (use `503 UNAVAILABLE`).
- **Envelope fields:** `reason` is a stable `UPPER_SNAKE_CASE` identifier unique within `domain` (clients branch on `reason`, never `message`). `domain` is the defining plugin namespace, application name, or `app` for framework errors; errors rethrown from another plugin preserve the originating plugin's `domain`. Optional fields include `localizedMessage` (`{ locale, message }`), `fieldViolations` (`[{ field, description }]`), and machine-readable `metadata`.
- **Check order:** Always enforce authentication and authorization middleware **before** checking resource existence and **before** `apiValidator()`, so unauthorized callers receive `403` without learning whether IDs exist or what schema is expected. A missing URL target returns `404 NOT_FOUND`; a missing reference inside the body or query returns `400 INVALID_ARGUMENT` with a `fieldViolations` entry.
- **Framework-handled errors:** Unexpected exceptions become opaque `500 INTERNAL` (`INTERNAL_ERROR`). Unknown `/api` paths return `404 ROUTE_NOT_FOUND`. Repository errors from `@nocobase/db` carry their own status mapping in `repositoryErrorStatuses` (`400`, `403`, `404`, `409`, or opaque `500` for internal policy faults) and should be allowed to propagate.

### API limits and documented exceptions

Optional application-wide `/api` limits can be configured under `api` in `config.yml` (`api.bodyLimit` → `413 BODY_TOO_LARGE`, `api.timeout` → `503 REQUEST_TIMEOUT`, `api.rateLimit` → `429 RATE_LIMITED` with `Retry-After`). Per-route limits can use Hono's `bodyLimit` with `apiErrorHandler`.

The following `/api` routes intentionally keep their own protocol shapes:

- **Repository data endpoints** (`defineRepositoryApiRoutes`): `POST /api/{name}/{action}` (such as `findMany`, `createOne`), always `POST` to carry filter trees, using the standard error envelope.
- **File upload endpoints**: `POST /api/{name}/uploadOne` and `POST /api/{name}/uploadMany` accept `multipart/form-data` and use the standard error envelope.
- **Better Auth routes**: `/api/auth/*` retain Better Auth's contract.
- **Health probe**: `GET /api/healthz` keeps the load-balancer probe format.
- **Streaming responses**: `text/event-stream` and `application/x-ndjson` keep their frame formats after opening, while pre-stream failures still return the standard error envelope.

## Input validation, OpenAPI and CLI hints

Validate every path parameter, query string and JSON body with Zod through `apiValidator(target, schema)` from `@nocobase/app-server/router`. Read validated data exclusively via `context.req.valid(...)` (never raw `context.req.json()` or `context.req.query()`):

- JSON body: `z.strictObject(...)` — rejects unknown fields with `400 INVALID_INPUT` and `fieldViolations`.
- Query string and path parameters: `z.object(...)`.
- Avoid `z.any()`; use `z.unknown()` only for genuinely free-form payloads with a comment explaining why.

Every hand-written `/api` route must declare itself with `describeRoute()` imported from `@nocobase/app-server/router` (never directly from `hono-openapi`, which creates a separate metadata registry):

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Cancel the order?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'The order is already cancelled (`ORDER_NOT_OPEN`).'),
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

- **`tags` / `summary` / `operationId`:** `tags` uses the PascalCase plugin or resource name. `operationId` is globally unique `camelCase`: `<pluginNamespace><Verb><Resource>` for plugins (`schedulerListOccurrences`), `<verb><Resource>` for application routes (`cancelOrder`), or `<hostedKey><Verb><Resource>` for hosted dispatch routes (`salesListOrders`).
- **Response helpers:** Use `dataResponse(schema)`, `listResponse(itemSchema, metaSchema?)`, `emptyResponse()`, `apiErrorResponse(status, description?)`, and `apiErrorResponses` (`401`, `403`, `500`). Routes using `apiValidator()` automatically document `400` for validation errors.
- **Hidden routes (`describeRoute({ hide: true })`):** Permitted only for app shell/bootstrap endpoints, browser-only OAuth/session handshakes, documentation routes themselves, non-HTTP transports (WebSocket upgrades), or unconfigured `503` fallback routers.
- **OpenAPI endpoints and checks:**
  - `GET <APP_BASE_PATH>/api/swagger` serves the OpenAPI 3.1 JSON document.
  - `GET <APP_BASE_PATH>/api/swagger/docs` serves Swagger UI (bundled with `@nocobase/app-server`, with no external CDN).
  - Access is gated by `apiDocsToken` checks (signed-in session cookie or `x-api-key` header); unauthenticated callers receive `401 API_DOCS_UNAUTHENTICATED`, and apps without an access check return `404 ROUTE_NOT_FOUND`.
  - Run `pnpm nocobase openapi check` to verify route declarations, schemas and agent-access rules, and `pnpm nocobase openapi export --output openapi.json` to export the document offline.
- **CLI hints (`cliRoute()`):** Refines how an operation is published through `GET <APP_BASE_PATH>/api/cli/manifest` (`command`, `args`, `flags`, `bodyFile`, `columns`, `confirm`, `action`, `requiresAll`, `requiresAny`, or `cliRoute(false)` to exclude). See [Application CLI client](../app/ai-and-cli/app-cli.md).

## Credential scoping (`scopedKeys`, `humanOnly`) and `Idempotency-Key`

### Scoped keys, Agent `runToken` and `humanOnly`

- **`auth.required({ scopedKeys: true })`:** Explicitly opts an eligible route into scoped API keys and in-app Agent `runToken` credentials.
- **Agent read access:** Application-owned read endpoints (`GET` list and detail) intended for the built-in Agent declare `auth.required({ scopedKeys: true })` and list `{ runToken: [] }` alongside existing alternatives in `describeRoute.security` (because operation-level `security` overrides the document default):

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  Keep write endpoints (`POST`, `PATCH`, `PUT`, `DELETE`) closed to agent credentials by default (returning `403 CREDENTIAL_NOT_ACCEPTED`). For any application-owned `GET` route that intentionally stays closed to Agents (including hidden `GET` routes), declare a non-empty `'x-agent-read-opt-out'` reason in `describeRoute()`. `pnpm nocobase openapi check` verifies every application-owned `GET` route has either `runToken` or `'x-agent-read-opt-out'`.
- **`humanOnly`:** On authorization action definitions (`@nocobase/authorization`), declaring a localized `humanOnly` reason excludes **all** API keys (including "Same as me" keys) and in-app Agents, requiring an interactive human sign-in session. Reserve this for sensitive operations such as creating accounts, assigning roles, or changing credentials. See [Authentication, permissions and data scopes](../app/server/auth-permissions-and-data-scopes.md).

### `Idempotency-Key` and duplicate-submission protection

Default applications register `SubmissionProvider`, which requires an `Idempotency-Key` header on standard Repository `createOne`, `updateOne` and `deleteOne` endpoints as well as native administrative writes (users, roles, default access):

- **Header format:** `<13-digit Unix milliseconds>.<UUID v4>`, valid within a 24-hour retry window and up to 1 minute ahead of server time.
- **Client side:** Use `useSubmission({ scope })` from `@nocobase/app-client` so button clicks, Enter submission and retries share one operation key and SHA-256 request digest. Use `deriveSubmissionKey(groupKey, stepLabel)` for multi-step writes.
- **Server side:** Receipts are stored atomically in the internal `mutationReceipts` table on the same managed database connection. Replays return the original wire response with `Idempotency-Replayed: true` after re-checking current authentication, authorization and result visibility. For custom effectful HTTP endpoints, use `executeIdempotentMutation()` from `@nocobase/app-server/router`.
- **Standard idempotency error reasons:** `OPERATION_EXPIRED` (past retry window), `OPERATION_CONFLICT` (different payload under the same key), `REPLAY_FORBIDDEN` (caller's policy or row visibility changed before replay), and `IDEMPOTENCY_UNAVAILABLE` (receipt store not integrated).

## Service containers and dependency injection

Clients and servers use the same service-container concepts, with separate container instances in their own runtimes.

| API | Purpose and return value |
| --- | --- |
| `createServiceToken<T>(name)` | Create a typed service identity |
| `container.instance(token, value)` | Register an existing instance; returns `void` |
| `container.singleton(token, factory)` | Register a synchronous factory, created and cached on first resolution |
| `container.resolve(token)` | Return the service; throw for missing registration or circular dependencies |
| `container.has(token)` | Check whether a token is registered |
| `container.resolveIfCreated(token)` | Read an existing instance without creating it; may return `undefined` |
| `ServiceProvider.register()` | Register services synchronously |
| `boot()`, `start()`, `ready()`, `shutdown()` | Asynchronous provider lifecycle hooks |

```ts
import { createServiceToken, ServiceContainer } from '@nocobase/service-provider';

interface GreetingService {
  greet(name: string): string;
}

const greetingToken = createServiceToken<GreetingService>('example.greeting');
const services = new ServiceContainer();
services.singleton(greetingToken, () => ({
  greet: (name) => `Hello, ${name}`,
}));

const message = services.resolve(greetingToken).greet('NocoBase');
```

A container cannot bind the same token twice. Creating a new token with the same string name does not recreate its identity — consumers must import the provider's exported token. Singleton factories are synchronous; perform asynchronous setup inside lifecycle hooks.

In an application, React components resolve services with `useService(token)`, while server code uses `app.container.resolve(token)`. React Providers supply component-tree context and are distinct from `ServiceProvider`. See [Service container](../framework/service-container.md).

## Client requests

Call `useApiClient()` inside an application React component to obtain the configured client. Independent callers can use `createApiClient({ baseURL })` from `@nocobase/api-client`, declaring that package as a direct dependency.

| API | Return value / constraint |
| --- | --- |
| `api.request<T>(options)` | `Promise<T>` containing the parsed response body |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | Remote client for matching server Repository endpoints |
| `ApiClientError` | Structured HTTP failure carrying status, `reason`, `domain`, `fieldViolations` and `requestId` |

Request options include `path`, `method`, `query`, `headers`, `signal` and `credentials`. Use `json` for JSON bodies or `body` for other bodies; do not set both. Default method is `GET`; default credentials are `include`.

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` preserves the `{ data, meta }` envelope; TypeScript generics do not validate runtime payloads. Remote `repository()` calls require matching server endpoints registered with `defineRepositoryApiRoutes()`; creating a database table does not expose it over HTTP.

## Server HTTP and configuration APIs

| API | Purpose |
| --- | --- |
| `defineApiRoutes(createRouter)` | Declare Hono routes under `/api` |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../framework/http-and-repository-routes.md) | Declare Repository data endpoints with explicit Collections, actions and policies |
| `defineRootRoutes(createRouter)` | Declare routes under the application root (outside `/api`) |
| `defineHttpMiddleware({ name, register })` | Register named HTTP middleware |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | Define a server configuration section, metadata and rules |
| `defaultAppConfigs({ section: factory })` | Compose server configuration sections |
| `config.get<T>(key)` | Read an effective configuration value; may return `undefined` |
| `config.update(changes, options)` | Persist writable runtime configuration changes to the active store |
| `config.reload()` | Reload configuration sources |

See [HTTP and Repository routes](../framework/http-and-repository-routes.md), [Plugin server APIs](../plugins/server/routes-and-apis.md) and [Configuration reference](configuration.md).

## Database management and Repository contracts

Inside an application, resolve `databaseManagerToken` from the server container. Create and destroy your own `DatabaseManager` only in standalone tools or tests.

| API | Return value / purpose |
| --- | --- |
| `createDatabaseManager(config)` | Create a database manager |
| `db.connection(name?)` | Get a connection (defaults to `database.default`) |
| `db.connect(name?)` | Connect asynchronously and return the connection |
| `db.builder(name?)` | Get a `CollectionBuilder` (`db.builder()` is a method; `connection.builder` is a property) |
| `db.query(name?)` | Get a `QueryAdapter` |
| `db.collections(name?)` | Get Collection discovery and diagnostics |
| `db.repository(collection, connection?)` | Get a `Repository` for a logical Collection |
| `db.transaction(callback, name?)` | Execute a callback on a transaction connection and return its result |
| `db.destroy()` | Release all database resources |

### Repository return values

| Method | Return value / important behavior |
| --- | --- |
| `findMany(options?)` | Lazy `RepositoryQuery`; await an array or iterate asynchronously (do not mix or re-consume) |
| `findOne(options)` | One record or `undefined`; does not prove filter uniqueness |
| `count(options?)`, `exists(options?)` | Count or existence check |
| `createOne({ values, ... })` | Single mutation result; read `.record` |
| `updateOne({ filter, values, ... })` | Single mutation result; rejects missing or ambiguous targets |
| `upsertOne({ filter, create, update, ... })` | Single mutation result; requires a uniquely identifying filter |
| `deleteOne({ filter, ... })` | Deletion result; specify `select` when a returned record is needed |
| `createMany`, `updateMany`, `deleteMany` | Bulk results with counts and optional records; bulk update/delete require a filter or explicit `all: true` |

Obtain transaction-bound Repositories from the callback's transaction connection (`connection.repository(...)`); an outer connection's Repository does not automatically join the transaction. Repositories do not infer the current HTTP user: always derive a policy from authorization and apply `.withPolicy(policy)` for row and field enforcement. See [Querying and Repositories](../app/database/querying-and-repositories.md).

## Full `@nocobase/db` reference chapters

- [Database API contents](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/README.md)
- [Public export inventory](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/exports.md)
- [DatabaseManager](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/database-manager.md)
- [Connections and dialect contracts](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/connection.md)
- [Migrations and seeds](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/migration-and-seed.md)
- [Collections, fields, relations and metadata](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/collection-and-schema.md)
- [Query](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/query.md)
- [Repository](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/repository.md)
- [Permission policies](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/permissions.md)
- [Transactions](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/transactions.md)
- [Errors and values](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/errors-and-values.md)
- [Database events](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/events.md)
- [Testing tools](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/testing.md)
