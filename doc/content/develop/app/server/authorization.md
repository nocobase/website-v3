---
title: Authorization
metaDescription: "Declare unified resource and action permissions in NocoBase 3 with @nocobase/app-plugin-authorization, bind single- and multi-table Repository policies, configure four-layer data rules, control API key and Agent access, and extend roles, subjects, and static checks."
---

NocoBase 3 separates "can enter a page" from "can call an endpoint and operate on specific rows and fields" inside one unified authorization model. Permission evaluation is handled by `@nocobase/authorization` and `@nocobase/app-plugin-authorization`, while row-level data rules take effect collaboratively through three pre-installed data-rule plugins.

> [!TIP]
> For managing roles, permission sets, and data rules in the admin UI, see [Roles and permissions](../../../manual/foundation/roles-and-permissions.md). For server identity verification and four-tier sign-in guards, see [Authentication](authentication.md). For frontend route guards and `useCan()` button visibility, see [Authentication and authorization](../client/auth.md).

## Core model and configuration wiring

### Page access, action access, and four caller identities

Authorization revolves around two reference types (from `@nocobase/authorization/core`):

- **Page access (`pageAccess('<key>')`)**: Controls menu visibility and frontend route entry (`page:<key>/access`), and **never grants any backend data API permission**.
- **Action access (`actionAccess('<resource>', '<action>')`)**: Controls server business actions, readable and writable data tables, allowed field allowlists, and row-level data scopes.

Each action declaration is interpreted along three dimensions: owning area (`surface`: `app`, `settings`, or portal `portalSurface(id)`), data table binding (`collection` / `collections`), and risk level (`risk`: `normal`, `sensitive`, `high`). Effective permissions for the four caller identities are evaluated as follows:

| Identity type | Permission evaluation rule | Key boundary |
| --- | --- | --- |
| **Human sign-in session** | Union of all assigned role permission sets plus four-layer data rules | Holding the protected `root` role bypasses the four data-rule layers (still subject to `surface.beforeAuthorize`) |
| **Scoped personal API key** | Caller's current permissions ∩ actions and object scopes selected on the key | May call only endpoints explicitly opting into `auth.required({ scopedKeys: true })` |
| **System API key (service account)** | Permission sets bound to the system key | Supports only `allRecords` or explicit `records` object-list scopes; no personal scopes such as "records I own" |
| **In-App Agent (`runToken`)** | Default follow-caller (`caller_business`) or `custom` mode | In follow-caller mode, non-`settings` `normal` and **`sensitive`** actions are included by default; only `surface === 'settings'`, `risk === 'high'`, and `humanOnly` are excluded. `custom` mode follows explicit selections and `agentDefault` |

### Enabling data-rule plugins in server/config/authorization.ts

The three data-rule plugins (`app-plugin-authz-default-access`, `app-plugin-authz-sharing-rules`, `app-plugin-authz-restriction-rules`) are pre-installed in the default template and registered in `server/plugins.ts`, but **registering the plugins alone does not activate them**; you must also assemble them into the `plugins` array in `server/config/authorization.ts`:

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` designates the protected super-administrator permission set (cannot be set to `'member'`).
- When `defaultSet` is `'member'`, the system does not treat it as a global implicit fallback; instead, `auth.addUserInitializer` automatically assigns the `member` role to each newly created human user (skipping service accounts with `user.kind === 'service'`).

## Declaring resources, actions, and relation rules

### Shared access constants and legacy permission migration

Create a side-effect-free shared module in your application (such as `shared/access.ts`) to export page and action constants centrally for frontend and backend routes, guards, and Seeds:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

When renaming legacy actions or upgrading older permissions, declare `legacyAliases` on the resource definition and pair it with `defineAuthorizationMigrationV1` exported from `@nocobase/app-plugin-authorization/server` to migrate saved role grants without revoking existing roles.

### Three tiers of resource declaration

Resolve `authorizationToken` (`@nocobase/app-plugin-authorization/server`) inside a server provider's `boot()` and choose one of three declaration tiers in `authz.resources.define(...)` based on data-binding complexity:

| Declaration tier | Binding syntax | Best suited for and boundaries |
| --- | --- | --- |
| **Tableless capability switch** | Omit `collection` and `collections`; declare `actions` only | Pure commands, index rebuilds, or global configuration toggles |
| **Single-collection shorthand** | Top-level `collection: '<tableName>'`; actions map automatically by name or override with `on` | Simple single-table resources; defaults to all fields (`fields: '*'`) and disables nested relation writes (`relations: false`); **cannot** write `fields`, `relations`, or `scopes` directly on actions |
| **Named slots and fine-grained control** | Top-level `collections: { <slot>: '<tableName>' }`, with action-level `scopes: [...]` arrays | Multi-table collaborative actions, **or single-table actions requiring explicit `fields` allowlists and `relations` nested writes**; cannot be mixed with `collection` |

**Single-collection shorthand example** (`view` / `read` automatically map to `read`, `create` / `delete` map to the matching operation, and other domain verbs default to `update`, or can be specified explicitly via `on`):

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // Action name strings within the same resource; do not pass AccessCheck objects
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**Named slots and fine-grained field / relation write example** (when a single operation spans multiple tables or needs restricted writable fields and nested relations, use `collections` + top-level `objectSlot` + action-level `scopes` array):

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // Top-level declaration used to locate the primary record slot for API key record scoping
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

When enabling nested `relations` writes inside `scopes`, permit only the required operations (for example `create` or `connect: { through: { fields: ['note'] } }`) and avoid exposing raw foreign-key columns in `fields` that could bypass relation checks.

### Surfaces, risk levels, prerequisite actions, and naming conventions

- **`requires` is enforced at runtime**: `requires` accepts an array of action name strings within the same resource (such as `['view']`, with no cycles), and both grant checks and runtime authorization enforce prerequisite actions. `usedOn` and `defaultFor` are admin UI grouping and default-selection hints only and grant no permissions.
- **`risk` and `humanOnly`**: Mark sensitive or high-risk operations with `risk: 'sensitive'` or `risk: 'high'` (neither is selected by "Select all" or template defaults, and `risk: 'high'` also requires confirmation and is excluded in follow-caller Agent mode). `humanOnly` is used only for page access (`page:*`) and is never held by any API key or Agent.
- **`agentDefault` and action naming**: `agentDefault` sets the default recommended actions for `custom`-mode Agents. Prefer clear, consistent verbs across modules such as `view`, `create`, `update`, `delete`, `approve`, `export`, and `manage`.

## Endpoint authorization and Repository data policies

### Route guards and context method boundaries

Mount `authz.guard(action)` right after authentication middleware (passing an array evaluates OR; mount multiple guards sequentially for AND) to reject unauthorized callers before validation and expose the full authorization context on `c.var.authz` (routes without `guard` must mount `authz.middleware()` first):

| Context method | Use case and return value | Essential boundaries |
| --- | --- | --- |
| `c.var.authz.can(check)` | Checks whether an action is allowed and returns `boolean` | Useful for conditional branching or assembling response capability flags; cannot replace row-level data checks |
| `c.var.authz.require(check)` | For **tableless capability switches only**; throws `403` when denied | **Always throws `403`** on any action bound to `collection` / `collections` (because the decision is `conditional` rather than unconditional `permit`) |
| `c.var.authz.policy(check)` | Single-collection actions (`collection`); returns `RepositoryPolicy` | Throws `403 SINGLE_COLLECTION_REQUIRED` on multi-table `collections`; `on: 'update'` / `'delete'` automatically aligns `read` to the same row scope and **the exact same `fields` list**; **`on: 'create'` returns `read: false`** |
| `c.var.authz.policies(check)` | Multi-collection or named-slot actions (`collections`); returns a slot-indexed policy map | Each slot follows the same `read` alignment rules as `policy()` |
| `c.var.authz.snapshot()` | Returns the current caller's permission snapshot | Intended for frontend menu and button rendering; never treat it as backend row-level enforcement |
| `authz.for(identity)` | Background jobs, CLI, or non-HTTP contexts | Does **not** auto-populate `authenticated:*` or call `subjects.resolveFor(principal)`; callers must pass `subjects` explicitly |

### Single-table and multi-table policy binding

For **single-table reads or updates without narrowed fields**, pass `c.var.authz.policy(...)` directly into `repository.withPolicy(policy)`:

```ts
// Inside a Hono handler mounted with auth.required(...) and authz.guard(ORDERS_VIEW)
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**Critical pitfall on field-restricted updates and multi-table state transitions**: When a slot permits writing only a few columns (such as `{ slot: 'quote', on: 'update', fields: ['status'] }`), `policies.quote.read.fields` generated by `c.var.authz.policies()` also contains only `['status']` (with `relations: false`). Reading `draft.customerId` or `draft.amount` directly through `policies.quote` immediately throws **`FIELD_READ_FORBIDDEN`**.

The right pattern is to **construct a read-only policy bounded by `write.scope` strictly for internal server transition validation** (never returning that projection raw to the client), while keeping actual writes bound strictly to the original `policies.quote` and `policies.order`. For `on: 'create'` (whose `read` is `false`), if `createOne()` needs to read back the created record, explicitly compose an authorized field projection:

```ts
// Inside a handler mounted with auth.required({ scopedKeys: true }) and authz.guard(QUOTES_SUBMIT)
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: 'Quote submission is not allowed.',
  });
}

await database.transaction(async (tx) => {
  // 1. Read only the fields needed for internal transition validation within the update row scope (never return raw to the caller)
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: 'Quote is missing, out of scope, or not in draft state.',
    });
  }

  // 2. Bind the original action policy strictly for writes and re-verify the expected state in the filter
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. A create policy defaults to read: false; explicitly attach a controlled read projection when returning the new record
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### Authorizing Repository endpoints

When routes expose `POST /api/{name}/{action}` through `defineRepositoryApiRoutes()`, mount authentication middleware first on an isolated sub-router, then `authz.database.authorizeRepository(...)`, and finally the generated Repository router:

```ts
// Inside defineApiRoutes<Application>(async (app) => { ... })
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // Equivalent to { type: 'resource', id: 'orders' }
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` requires the target resource to be single-collection (`collection`) and each action to include the matching database operation; endpoints omitted from `actions` return `403 AUTHORIZATION_DENIED`.
- **Important caveat for `createOne`**: `authorizeRepository()` invokes `c.var.authz.policy(...)` directly for each action. Because `on: 'create'` produces a policy with `read: false`, while `DefaultRepository.createOne()` checks `read` permission when reading back returned fields, binding `createOne` directly to a plain `create` action throws **`403 READ_FORBIDDEN`** at runtime (and idempotent replays trigger `403 REPLAY_FORBIDDEN`). For creation endpoints involving complex validation or custom return payloads, prefer a dedicated custom `POST /orders` route (see [Routes](routes.md#idempotent-writes-with-executeidempotentmutation)).

### Isolation boundaries across seven backend entrypoints

| Backend entrypoint | Authorization and policy requirements |
| --- | --- |
| Custom business APIs | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| Repository data APIs | Authentication middleware + `authz.database.authorizeRepository(...)` (expose business tables only; never expose system tables) |
| Realtime topics (`@nocobase/realtime`) | Evaluate access per subscriber inside topic or topic-family `authorize()`; see [Realtime](realtime.md) |
| File uploads and private downloads | Independently authorize both metadata routes and `<accessPath>/*` content routes; see [File storage](file-storage.md) |
| Application CLI commands | Local server operations tools are trusted by default; use `authz.for(identity)` explicitly when acting on behalf of a user |
| Background and scheduled jobs | No HTTP session; call `authz.for(identity)` explicitly with `subjects` when acting on behalf of a user |
| Migrations and Seeds | Schema and baseline initialization run in a restricted database context outside the user authorization pipeline |

## Row-level scopes and four-layer data rules

### Four-layer rule composition and empty-scope semantics

For actions bound to a data table, the final row-level readable and writable scope for each scope branch is computed as:

**Effective scope = (Role scope ∪ Default access ∪ Sharing rules) ∩ Restriction rules ∩ Applicable key object scope**

- Holding the `root` permission set bypasses the four data-rule layers directly (while remaining constrained by `surface.beforeAuthorize`).
- **Difference between `NO_RECORD_ACCESS` (`403`) and an empty evaluated scope (empty list / `404`)**: If none of the three positive layers configures any record scope, authorization throws `403 NO_RECORD_ACCESS`. If a scope is configured but evaluates to empty for the current subject (for instance, a user belonging to no departments), authorization passes with `noRowsScope`: lists return `[]`, `count` returns `0`, and by-ID queries return `404` without leaking whether a record exists.

### Built-in and custom record scopes

Four record scopes are built in: **`allRecords`**, **`recordsIOwn`** (based on `ownerId`), **`recordsICreated`** (based on `createdById`), and **`customFilter`** (single-table scalar predicates). Business modules can register custom scopes inside a provider's `boot()` using `defineRecordAccess` from `@nocobase/authorization/core` together with condition builders from `@nocobase/app-plugin-authorization/server`:

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- After registration, if a resource declares an explicit `recordAccess` allowlist, you must also add `'sales.myTeamOrders'` to that resource's `recordAccess` array.
- Combine `condition(field, op, value)`, `anyScope([...])`, and `idsScope(ids)` to build filter trees.
- **Direct scalar-column restriction (`assertDatabaseScope`)**: Custom record scopes and `customFilter` may reference only **direct scalar columns** on the current Collection (`path.length === 1`), with no cross-relation traversal or JSON operators. HTTP-supplied `customFilter` payloads are additionally limited to at most 100 nodes and depth 8.
- Scopes marked `.personal()` depend on a human identity, so system API keys (service accounts) gain no row access from them.

### Default access, sharing rules, and restriction rules

The three data-rule plugins wired in `server/config/authorization.ts` each enforce strict invariants, and every rule can target either `{ type: 'resource', id }` (with `scopeKey` pinpointing a single action branch) or `{ type: 'database.collection', id }` (without `scopeKey`, covering all action branches on that table):

| Plugin | Composition | Key invariants |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Positive union (`expand`) | Not per-subject (`bySubject: false`), allows `allRecords`; **at most one rule per target** (duplicates return `409 DEFAULT_ACCESS_CONFLICT`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Positive union (`expand`) | Per-subject (`bySubject: true`), **forbids `allRecords`** (`allowAll: false`); HTTP creation requires at least one subject validated by `SubjectType.filterShareable` |
| `@nocobase/app-plugin-authz-restriction-rules` | Hard intersection (`restrict`) | Per-subject (`bySubject: true`), allows `allRecords`; the rule expression describes the **positive allowlist of records still allowed** (not an exclusion filter) |

## API keys and In-App Agents

### Scoped keys, object-level scoping, and templates

- **Route opt-in**: Endpoints open to scoped keys or Agents must use `auth.required({ scopedKeys: true })`; personal security and preference endpoints continue stacking `requireSignInSession()`.
- **Object-level scoping (`authz.credentials.objectSources.add`)**: To narrow scope to specific records inside the API key editor, register a `CredentialObjectSource` by resource ID. Its `list({ identity, search?, ids? })` filters candidates visible to the issuer using `await authz.for(identity).policy(ORDERS_VIEW)` and returns a minimal `{ id, title, description? }` array (**no pagination parameters and no `total`**). Multi-table resources must declare top-level `objectSlot`; otherwise object-level scoping fails closed.
- **Permission templates (`authz.credentials.templates.add`)**: Predefine read-only or action-limited templates for common integration scenarios to simplify administrator key creation.

### In-App Agent access and OpenAPI declarations

Business read-only `GET` endpoints should combine `auth.required({ scopedKeys: true })`, `authz.guard(...)`, `security: credentialRouteSecurity`, and `...cliRoute({ action })` (for complete route examples, see [Authentication](authentication.md) and [Routes](routes.md)) so they both pass `pnpm nocobase openapi check` and accurately accept Agent `runToken` credentials at runtime:

- Every application-owned `GET` endpoint not open to Agents (including `hide: true`) must declare a non-empty `'x-agent-read-opt-out': '<reason>'` in `describeRoute()`.
- Write endpoints do not accept `runToken` by default; if a high-risk write truly needs Agent access, mark the resource action `risk: 'high'` and select it explicitly in the Agent's permission configuration.
- An Agent's effective permissions equal "current caller permissions ∩ calling key scope (if any) ∩ Agent allowlist". Recompute row-level policies per session for the current identity; never cache them across users.

## Role initialization and advanced extensions

### Role definitions, revision concurrency, and protected roles

Use `definePermissionSet()` from `@nocobase/authorization/permission-sets` inside an initialization Seed to insert default roles only when they do not already exist (so restarts never overwrite admin UI edits):

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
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

For resources with multiple `scopes` slots (such as `submit` on `sales.quotes`), the single-slot shorthand `{ scope }` cannot express multiple independent scopes; pass the full grant object `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }` instead.

Runtime safety rules for maintaining roles and assignments:

- **Never broaden default permissions for everyone**: Do not grant business permissions to `authenticated:*` or pack them into the default `member` role; assign them explicitly via user management or `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)`.
- **Optimistic concurrency revisions**: Service-layer `permissionSets.update(key, fullInput, expectedRevision)` accepts a full definition, while HTTP `PATCH /api/authorization/permissionSets/:key` supports partial updates (replacing `grants` as a whole when `grants` is provided). Both require `expectedRevision` and return `409 PERMISSION_SET_CONFLICT` on mismatch.
- **Protected roles and transaction coordination**: Critical roles such as `root` are guarded by `authz.permissionSets.protect(...)` (ensuring at least one active administrator remains). When disabling or deleting an account, call `assertSubjectRemovable(subject)` and `notifyAssignmentsChanged(subject)` through `authz.permissionSets.withTransaction(tx)` inside the same transaction.

### Custom authorization subjects and surfaces

- **Custom authorization subjects (teams / departments)**: In a provider's `boot()`, call `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })`, and invoke the returned disposer in `shutdown()` (`filterActive(ids, tx?)` accepts an optional transaction connection; call `notifyAssignmentsChanged` inside the same transaction when memberships change).
- **Custom surfaces (`surface`)**: Before declaring resources for an independent subsystem or portal, call `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`. Note that `beforeAuthorize` intercepts the entire pipeline across `authorize`, `can`, `policy`, `policies`, and `snapshot` **including `root`**, and re-entering the same surface inside the callback throws `Circular surface check`.

## Static checks and permission diagnostics

After updating permission declarations, route guards, or role Seeds, run the built-in static checks and the default template's baseline security tests:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **Static checks**: `authorization check` scans page routes, resource declarations, localized labels, and guard bindings; `openapi check` verifies `runToken` and `cliRoute` alignment.
- **Strict development startup checks**: When `NODE_ENV !== 'production'`, `AuthorizationProvider.start()` throws immediately and aborts startup on invalid stored grants or workspace placement errors (logging warnings in production).
- **Permission diagnostics API**: Administrators can query `/api/authorization/inspector/*` to inspect the actual decision sources and effective rules for a given subject, action, and record.

## Related documentation

- [Authentication](authentication.md): Four-tier route authentication guards, declarative authenticators, API keys, and user management
- [Routes](routes.md): Custom APIs, Repository route mounting, and idempotent writes
- [Authentication and authorization](../client/auth.md): Frontend session hooks, `pageAccess` / `actionAccess` route guards, and `useCan()`
- [Roles and permissions](../../../manual/foundation/roles-and-permissions.md): Administrator guide for managing roles and data rules in the UI
- [Service tokens](../../reference/service-tokens.md): Quick reference of import paths for core and plugin service tokens
- [Testing](../testing.md): Organizing isolated test environments and application security tests
