---
title: Authorization
metaDescription: "Master NocoBase 3 unified authorization: page vs. action permissions, three-tier authz.resources.define registration, authz.guard and RepositoryPolicy enforcement, four-layer data rules, API keys and Agents with risk levels, and verification."
---

Authorization in NocoBase 3 is built on `@nocobase/authorization` and the preinstalled `@nocobase/app-plugin-authorization` plugin. Frontend routes use **page access** to control menus and URL entry; server handlers use **action permissions** to govern endpoints, controls, and row/field-level data access. For sign-in and account lifecycle, see [Authentication](authentication.md).

## Core model and identity boundaries

### Page access and action permissions

The entire platform converges on two concepts constructed via helpers exported from the isomorphic `@nocobase/authorization/core` package:

- **Page access (`pageAccess(pageId)`)**: Produces `{ resource: { type: 'page', id }, action: 'access' }`, governing whether a **person in a browser** can see a navigation item or open a route URL. Page access is inherently `humanOnly`—API keys and in-app Agents never hold or check page permissions.
- **Action permissions (`actionAccess(resourceId, action)`)**: Produces `{ resource: { type: 'resource', id }, action }`, covering business operations, system settings administration, and extension-surface operations uniformly without separate legacy `settings` or `composite` types.

Every backend resource is declared once with `authz.resources.define(...)`, differentiated by three orthogonal properties:

1. **Surface (`surface`)**: Defaults to `'app'` (application business operations), uses `'settings'` for system administration, or uses a custom surface registered via `authz.surfaces.register(...)` (such as `portalSurface(portalId)` for multi-portal).
2. **Data binding (`collection` / `collections`)**: Omitted for pure boolean switches; single collection for automatic row-level scoping; named multi-table slots for cross-table policies and field/relation allowlists.
3. **Risk level (`risk`)**: `'sensitive'` and `'high'` flag actions that can cause harm and govern editor defaults, confirmations, and Agent eligibility.

### Effective intersection across caller identities

All caller types share one underlying action catalog, narrowed by intersection:

| Identity | Page access (`page`) | `risk: 'sensitive'` | `risk: 'high'` | Other actions | Row-level scope |
| --- | --- | --- | --- | --- | --- |
| **Person (roles)** | Configurable | Configurable (excluded from select-all/templates) | Configurable (requires confirmation) | Configurable | Four-layer data rules |
| **Personal API key** | Never held | Inherited for Same as me; opt-in by name for custom | Inherited for Same as me; opt-in with confirmation for custom | Intersected with holder's roles | Holder's scope, optionally narrowed to picked records |
| **System API key** | Never held | Opt-in by name (no person-relative scopes) | Opt-in by name with confirmation | Explicitly granted set | Service identity scope, optionally narrowed to picked records |
| **In-app Agent** | Never held | Available when granted by name | Excluded when following person; available when granted by name | Caller ∩ Agent allowlist (∩ invoking key) | Dynamically inherits the invoking person's row scope |

> [!NOTE]
> A CLI signed in via browser device flow (`/device`) holds the person's session and is evaluated as a person. External tools presenting an API key are evaluated under API key rules.

## Declaring resources and actions

### Shared permission constants

Declare stable page and action checks in a side-effect-free `shared/access.ts` module imported by `client/`, `server/`, and `database/seeds/`:

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Keep IDs independent of URLs, translated labels, and component names. Renaming a persisted ID requires a database migration for existing grants.

### Three-tier resource registration

Resolve `authorizationToken` in `ServiceProvider.boot()` and choose one of three tiers in `authz.resources.define(...)` (do not combine `collection` with `collections` or explicit `scopes`):

**1. Pure boolean switch (no table)**: For configuration, index rebuilds, or operations without row scopes.

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';

const authz = this.app.container.resolve(authorizationToken);
const label = (key: string) => ({ key, ns: 'my-app' });

authz.resources.define({
  id: 'search.index',
  surface: 'settings',
  title: label('search.title'),
  usedOn: ['settings.search'],
  actions: {
    read: { title: label('search.read'), defaultFor: ['settings.search'] },
    rebuild: { title: label('search.rebuild'), requires: ['read'], risk: 'sensitive' },
  },
});
```

**2. Single-collection binding (80% of features)**: Setting `collection` automatically registers the table and enables row scopes. Action verbs map by default as `view`/`read` → `read`, `create` → `create`, `delete` → `delete`, and `edit` or custom domain verbs → `update` (override with `on`).

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  usedOn: ['sales.orders'],
  collection: 'orders',
  recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'], agentDefault: true },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      requires: ['view'],
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

**3. Named multi-table slots (cross-table or field/relation control)**: Use `collections` to declare slots, declare per-action `scopes` with `slot`, `on`, `fields`, and `relations`, and set `objectSlot` for API key picked-record limits.

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('quotes.title'),
  usedOn: ['sales.quotes'],
  collections: { quote: 'quotes', project: 'projects' },
  objectSlot: 'quote',
  actions: {
    submit: {
      title: label('quotes.submit'),
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        { slot: 'project', on: 'read', fields: ['id', 'region'] },
      ],
    },
  },
});
```

### Surface, page associations, and risk levels

- **`surface`**: Defaults to `'app'`. Use `'settings'` for administration and a registered extension surface (such as `portalSurface(id)`) for containers.
- **`usedOn`**: Associates cards with page IDs in editors and powers missing-read warnings (never grants access automatically). Use `{ page: 'settings.apiKeys', linkPage: false }` for display-only grouping without page warnings.
- **`requires` and `defaultFor`**: `requires` declares acyclic prerequisites on the same resource; `defaultFor` suggests companion read actions when enabling a page in the role editor.
- **`risk` vs. `humanOnly`**: Reserve `humanOnly` strictly for page access (`page:*`). Mark harmful operations `risk: 'sensitive'` or `risk: 'high'` so editors never enable them automatically while still allowing explicit grants by name to keys and Agents.
- **`agentDefault`**: Set `true` only for safe routine business actions that Agents may inherit by default.

### Standard action naming

- **Pages (`page`)**: Always `access`.
- **List / table-backed resources** (business modules, portals, and list-based settings such as `users` or `authorization.roles`): `view`, `create`, `edit`, `delete`, plus camelCase domain verbs (`approve`, `assignRole`, `resetPassword`).
- **Singleton configuration / switch settings**: `read`, `manage`, plus distinct operational verbs where needed (`export`, `rebuild`, `install`).

## Route enforcement and data policies

### Guards and context methods

On Hono routes, run authentication first, then mount `authz.guard(check)` **before `describeRoute()` and `apiValidator()`** so unauthorized requests fail with `403` before input validation.

- Single check: `authz.guard(ORDERS_VIEW)`.
- Array means **OR**: `authz.guard([ORDERS_VIEW, ORDERS_APPROVE])`. Chain separate guards for **AND**.
- For handlers without `authz.guard()`, install `authz.middleware()` after authentication before reading `c.var.authz`.

Inside a handler, use `const ctx = c.var.authz` (or `authz.for(identity)` in background jobs):

| Method | Purpose |
| --- | --- |
| `ctx.can(check)` | Feature availability boolean; never sufficient to check row access |
| `ctx.require(check)` | Enforces a tableless switch; throws `AuthorizationDeniedError` (`403`) on denial |
| `ctx.policy(check)` | Builds a single-collection `RepositoryPolicy` (aligns `read` scope for writes and folds in key object limits) |
| `ctx.policies(check)` | Returns `{ [slot]: RepositoryPolicy }` keyed by slot name for multi-table operations |
| `ctx.snapshot()` | Browser permission snapshot; never execute as a server row policy |

### Binding single-table and multi-table policies

Authorization only produces `RepositoryPolicy` instances; pass them to `db.repository()` or `tx.repository()`. Never cache policies across requests, and never fall back to an unbound repository on denial.

Single-table write example (list handlers must bind the same policy to both `findMany()` and `count()`):

```ts
router.use('/orders', auth.required({ scopedKeys: true }));
router.use('/orders/*', auth.required({ scopedKeys: true }));

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({ /* ... */ }),
  apiValidator('json', ApproveBody),
  async (c) => {
    const policy = await c.var.authz.policy(ORDERS_APPROVE);
    const orderId = c.req.param('id');

    const record = await db.transaction(async (tx) => {
      const orders = tx.repository<OrderRow>('orders').withPolicy(policy);
      const current = await orders.findOne({ filter: { id: orderId } });
      if (!current) {
        throw new ApiError({ status: 'NOT_FOUND', reason: 'ORDER_NOT_FOUND', message: 'Order not found.' });
      }
      const { record: updated } = await orders.updateOne({
        filter: { id: orderId, status: 'pending' },
        values: { status: 'approved' },
      });
      return updated;
    });

    return c.json({ data: record });
  },
);
```

Multi-table operations destructure `c.var.authz.policies(check)` by slot name and bind each collection inside the same transaction:

```ts
const { quote, project } = await c.var.authz.policies(QUOTES_SUBMIT);
await db.transaction(async (tx) => {
  const quotes = tx.repository<QuoteRow>('quotes').withPolicy(quote);
  const projects = tx.repository<ProjectRow>('projects').withPolicy(project);
  const draft = await quotes.findOne({ filter: { id: quoteId, status: 'draft' } });
  if (!draft) throw quoteNotFound();
  const parent = await projects.findOne({ filter: { id: draft.projectId } });
  if (!parent) throw projectNotFound();
  await quotes.updateOne({ filter: { id: draft.id, status: 'draft' }, values: { status: 'submitted' } });
});
```

Always rebind `.withPolicy(...)` on every repository obtained from a transaction connection, return a uniform `404` for both missing and out-of-scope IDs, and recheck authorization on idempotent replays.

### Protecting generated Repository routes

When exposing single-collection CRUD via `defineRepositoryApiRoutes`, mount `authz.database.authorizeRepository(...)` after authentication while keeping a restrictive static route policy:

```ts
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource,
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      createOne: 'create',
    },
  }),
);
routes.route('/', await orderRoutes.createRouter(app));
```

Never expose system or security tables through generated Repository CRUD routes.

### Isolation across seven backend entry types

Backend routes never check `type: 'page'`, and **administration endpoints (`surface: 'settings'`) must never share HTTP paths, schemas, or permission IDs with business endpoints (`surface: 'app'` or portals)** (reuse internal services only):

| Entry type | Authentication requirement | Authorization enforcement |
| --- | --- | --- |
| **Public / webhook** | No session | Verify signatures or one-time tokens; no ambient user state |
| **Self-service (`/api/me/*`)** | `auth.required()`; add `requireSignInSession()` for sensitive account changes | Scope strictly to authenticated user ID; add action checks for policy-controlled actions |
| **Settings administration** | `auth.required({ scopedKeys: true })` where automation is allowed | Dedicated `surface: 'settings'` resource + `authz.guard(...)` + `risk` levels |
| **Business API** | `auth.required({ scopedKeys: true })` | `authz.guard(...)` + `ctx.policy()` / `ctx.policies()` bound to Repository |
| **Generated CRUD** | `auth.required({ scopedKeys: true })` | `authz.database.authorizeRepository(...)` |
| **Multi-portal API** | Portal dispatcher authenticates and checks master switch | Portal enabled + `portalAccess` + `portalSurface(id)` action and policy; see [Permissions and isolation](../../portal/permissions-and-isolation.md) |
| **Background job / queue** | No HTTP session | Trusted system jobs run directly; delegated jobs resolve `authz.for(identity)` explicitly |

## Row-level scopes and data rules

### Four-layer rule formula

Once a role holds a table-bound action, effective rows are evaluated as:

```text
Effective rows = (Default access ∪ Role scope ∪ Sharing rules) ∩ Restriction rules ∩ Key object limits
```

- Default access, role scope, and sharing rules expand access by **union**—a broad default (such as `allRecords`) cannot be narrowed by choosing a smaller role scope.
- Restriction rules and API key object limits narrow access by **intersection**.
- An absent positive scope never falls back to all records (`NO_RECORD_ACCESS` or empty results), and data rules never grant an action the caller does not hold.

### Built-in and custom record access

Built-in scopes include `allRecords`, `recordsIOwn` (defaults to `ownerId`), `recordsICreated` (defaults to `createdById`), and `customFilter`.

Register custom resolvers in `Provider.boot()` with `defineRecordAccess`. Always mark user-dependent resolvers with `.personal()` so personless system API keys never gain positive rows from them:

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import { condition } from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myDepartment', (access) =>
    access
      .title({ key: 'scopes.myDepartment', ns: 'my-app' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return deptIds.length ? condition('departmentId', '$in', deptIds) : false;
      }),
  ),
);
```

To union personal ownership with department records, use `anyScope([condition('ownerId', '$eq', principal.id), condition('departmentId', '$in', deptIds)])` from `@nocobase/app-plugin-authorization/server`.

### Optional data rule plugins

Default access, sharing rules, and restriction rules are supplied by separate plugins—verify registration and migrations before relying on them:

- `@nocobase/app-plugin-authz-default-access`: Baseline row scope for holders of an action.
- `@nocobase/app-plugin-authz-sharing-rules`: Additional record sharing for selected users, teams, or departments.
- `@nocobase/app-plugin-authz-restriction-rules`: Mandatory intersection limits (such as excluding confidential records).

## API keys and in-app Agents

### Scoped keys and record picking

- **Route opt-in**: Add `auth.required({ scopedKeys: true })` on routes that accept scoped API keys or Agent run tokens. Use `requireSignInSession()` from `@nocobase/app-plugin-api-keys/server` on browser protocol steps and personal account security endpoints.
- **Picked-record limits**: Register `authz.credentials.objectSources.add(...)` so API key editors can pick specific records. Scope lookup, search, and count with `await authz.for(identity).policy(ORDERS_VIEW)` for the issuer identity and return minimal IDs and labels. Multi-table resources must declare `objectSlot` or picked-record limits fail closed.

### In-app Agent access and read opt-out

Business list and detail `GET` endpoints should opt in to Agent read access by adding `{ runToken: [] }` to `describeRoute().security` while keeping `{ cookieAuth: [] }` and `{ apiKeyAuth: [] }` (route-level `security` replaces global defaults):

```ts
router.get(
  '/orders',
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

- Any application-owned `GET` route (including `hide: true`) that intentionally opts out of Agent reads must set a non-empty `'x-agent-read-opt-out': '<reason>'` in `describeRoute()`, enforced by `pnpm nocobase openapi check`.
- Write endpoints omit `{ runToken: [] }` by default; when exposing risky actions to Agents, set `risk: 'high'` and grant them explicitly by name.

## Role initialization and extensions

### Defining roles and safe assignment

Build initial editable roles in `database/main/seeds/` with `definePermissionSet()` from `@nocobase/authorization/permission-sets`, inserting only when missing so restarts preserve administrator edits:

```ts
import { actionAccess, pageAccess, selection } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('North sales manager')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

Operational guardrails:

- **No silent global grants**: Never assign business roles to `authenticated:*` or broaden the built-in `member` role. Assign roles explicitly through User management or `authz.permissionSets.assign(...)`.
- **Revision-safe updates**: Pass `expectedRevision` to `authz.permissionSets.update(key, input, expectedRevision)` and `PATCH /api/authorization/permissionSets/:key`; on `409 PERMISSION_SET_CONFLICT`, reload and reconcile instead of blindly overwriting.
- **Protected sets and transactions**: Built-in roles such as `root` use `authz.permissionSets.protect(...)` to keep at least one active administrator. When disabling or deleting a user, bind `authz.permissionSets.withTransaction(tx)`, call `assertSubjectRemovable(subject)`, perform the mutation, and call `notifyAssignmentsChanged(subject)` in the same transaction.

### Custom subjects and extension surfaces

- **Custom subjects (teams / departments)**: Call `authz.subjects.add('org.team', { resolveFor, filterActive, administration })` in `Provider.boot()` and invoke the returned cleanup function on shutdown. After membership updates, call `authz.permissionSets.withTransaction(tx).notifyAssignmentsChanged({ type: 'user', id })` so affected browsers refresh snapshots.
- **Custom surfaces**: Register extension containers with `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` before defining resources on that surface. `beforeAuthorize` runs across `authorize`, `can`, `policy`, `policies`, and `snapshot`.

## Static checks and runtime verification

After modifying resources, route guards, or role seeds, run the built-in checks and safety guard:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts
```

- `pnpm nocobase authorization check` statically verifies page routes, resource declarations, localized labels, and route guards.
- `authorization-assignment-safety.test.ts` boots the real application against an isolated database to verify no business grants leaked onto `authenticated:*` or `member`.

Test runtime behavior with **ordinary business accounts** (never root): confirm `401` when signed out, `403` when holding page access without the action, uniform `404` for out-of-scope and missing records, denied ungranted or risky actions on keys and Agents, and immediate revocation. See [Authentication and authorization](../client/auth.md) for frontend controls and [Testing](../testing.md) for test helpers.
