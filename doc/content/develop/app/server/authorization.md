---
title: Authorization
metaDescription: "Configure unified page, action, and four-layer data authorization in NocoBase 3: server/config/authorization.ts, resource and relation declarations, single- and multi-table policies, Repository authz, API keys, Agents, and role governance."
---

NocoBase 3 separates "can open a page" from "can call an endpoint and read or mutate specific rows and fields" inside one unified authorization model backed by `@nocobase/authorization`, `@nocobase/app-plugin-authorization`, and three pre-installed data-rule plugins. For admin UI guidance, see [Authorization](../../../manual/foundation/roles-and-permissions.md).

## Core model and configuration wiring

### Page access, action access, and three-identity intersection

Authorization uses two reference types from `@nocobase/authorization/core`:

- **Page access (`pageAccess('<key>')`)**: Controls navigation visibility and browser route entry (`page:<key>/access`). It **never** grants backend API access.
- **Action access (`actionAccess('<resource>', '<action>')`)**: Controls server operations, target Collections, field allowlists, and row-level scopes.

Every action carries three orthogonal dimensions: `surface` (`app`, `settings`, or `portalSurface(id)`), Collection binding (`collection` or `collections`), and risk level (`risk`: `'normal' | 'sensitive' | 'high'`). Effective access per caller type:

| Identity | Effective access | Key boundary |
| --- | --- | --- |
| **Human sign-in session** | Union of assigned permission sets plus four-layer data rules | Holding the protected `root` set bypasses the four data-rule layers (still subject to `surface.beforeAuthorize`) |
| **Scoped personal API key** | User's current permissions ∩ key's selected actions and objects | Can call only endpoints opting into `auth.required({ scopedKeys: true })` |
| **System API key (service account)** | Permission sets bound to the system key | Supports only `allRecords` or explicit `records` object lists (no personal scopes) |
| **In-App Agent (`runToken`)** | Default follow-caller (`caller_business`) or `custom` scope | In follow-caller mode, non-`settings` `normal` and **`sensitive`** actions are included automatically; only `surface === 'settings'`, `risk === 'high'`, and `humanOnly` are excluded. `custom` mode uses explicit selections and `agentDefault` |

### Enabling data-rule plugins in server/config/authorization.ts

The default template pre-installs and registers `@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-sharing-rules`, and `@nocobase/app-plugin-authz-restriction-rules` in `server/plugins.ts`, but **registering the plugins alone does not activate them**—they must also be wired into `plugins` in `server/config/authorization.ts`:

```ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  () => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` designates the protected super-admin set (cannot be set to `'member'`).
- When `defaultSet` is `'member'`, it is not used as a global fallback; instead `auth.addUserInitializer` assigns `member` to each newly created human user (skipping `user.kind === 'service'` accounts).

## Declaring resources, actions, and relation rules

### Shared access constants and legacy migration

Centralize page and action constants in `shared/access.ts` so routes, guards, menus, and Seeds stay aligned:

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

When renaming legacy actions, declare `legacyAliases` on the resource definition and use `defineAuthorizationMigrationV1` so existing role grants migrate cleanly.

### Three resource tiers and nested relation writes

Resolve `authorizationToken` (`@nocobase/app-plugin-authorization/server`) inside a provider's `boot()` and pick the matching registration tier:

1. **Tableless capability switch**: Omit `collection`/`collections` and declare `actions` only (for commands or feature toggles).
2. **Single-collection resource (`collection`)**: Bind all actions to one Collection, declaring `on` (`'read' | 'create' | 'update' | 'delete'`), field allowlists (`fields`), and nested relation write rules (`relations`):

```ts
authz.resources.define({
  id: 'orders',
  title: { key: 'authz.orders.title', ns: APP_NS },
  collection: 'orders',
  surface: 'app',
  usedOn: ['sales.orders'],
  actions: {
    view: {
      title: { key: 'authz.orders.view', ns: APP_NS },
      on: 'read',
      fields: ['id', 'orderNo', 'status', 'amount', 'customerId', 'ownerId'],
    },
    create: {
      title: { key: 'authz.orders.create', ns: APP_NS },
      on: 'create',
      fields: ['orderNo', 'amount', 'customerId'],
      relations: {
        items: { create: { fields: ['sku', 'quantity'] } },
      },
    },
    update: {
      title: { key: 'authz.orders.update', ns: APP_NS },
      on: 'update',
      fields: ['amount', 'customerId'],
    },
    approve: {
      title: { key: 'authz.orders.approve', ns: APP_NS },
      on: 'update',
      fields: ['status'],
      risk: 'sensitive',
      requires: [ORDERS_VIEW],
    },
  },
});
```

3. **Multi-collection resource (`collections`)**: When one business action touches multiple tables (for example updating `quotes` and creating `orders`), declare named slots:

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: { key: 'authz.quotes.title', ns: APP_NS },
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  surface: 'app',
  actions: {
    submit: {
      title: { key: 'authz.quotes.submit', ns: APP_NS },
      objectSlot: 'quote',
      risk: 'sensitive',
      slots: {
        quote: { on: 'update', fields: ['status'] },
        order: { on: 'create', fields: ['quoteId', 'customerId', 'amount'] },
      },
    },
  },
});
```

### Surfaces, risk levels, prerequisites, and naming conventions

- **`requires` is enforced at runtime**: Both grant evaluation and runtime checks enforce prerequisite actions (such as `approve` requiring `ORDERS_VIEW`), whereas `usedOn` and `defaultFor` are UI-only hints.
- **`risk` and `humanOnly`**: Mark high-impact administrative actions with `risk: 'high'` (excluded from follow-caller Agents, still grantable to explicitly scoped API keys). Reserve `humanOnly` (with a localized reason) for interactive human-only actions that must reject every non-human credential.
- **`agentDefault`**: Controls default selections for `custom`-scope Agent roles.
- **Standard verbs**: Prefer clear action names such as `view`, `create`, `update`, `delete`, `approve`, `export`, and `manage`.

## Route guards and Repository data policies

### Route guards and context method boundaries

Mount `authz.guard(action)` right after authentication so unauthorized callers receive `403` before validation runs, and use `c.var.authz` inside handlers:

| Context method | Use case and return value | Critical boundary |
| --- | --- | --- |
| `c.var.authz.can(check)` | Returns `boolean` indicating whether the action is allowed | Useful for conditional branching or capability flags |
| `c.var.authz.require(check)` | **Tableless switches only**; throws `403` when denied | **Always throws `403`** on collection-bound actions (whose effect is `conditional`, not unconditional `permit`) |
| `c.var.authz.policy(check)` | Single-collection action (`collection`); returns `RepositoryPolicy` | Throws `403 SINGLE_COLLECTION_REQUIRED` on `collections`; `on: 'update'`/`'delete'` align `read` to the same row scope and **exact same `fields`**; **`on: 'create'` leaves `read: false`** |
| `c.var.authz.policies(check)` | Multi-collection action (`collections`); returns a slot-keyed policy map | Each slot follows the same `read` alignment rules as `policy()` |
| `authz.for(identity)` | Background jobs, CLI, or non-HTTP contexts | Does **not** auto-populate `authenticated:*` or call `subjects.resolveFor(principal)`; pass `subjects` explicitly |

### Single-table and multi-table policy binding

For single-table reads or updates whose `fields` cover everything the query touches, pass `c.var.authz.policy(...)` directly to `repository.withPolicy(policy)`:

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**Critical trap on field-restricted updates and multi-table transitions**: When an action restricts writable columns (such as `quote: { on: 'update', fields: ['status'] }`), the aligned `policies.quote.read.fields` contains ONLY `['status']` (and `relations: false`). Filtering by `id` or reading `customerId` through `policies.quote` immediately throws **`FIELD_READ_FORBIDDEN`**.

Follow the official pattern: build an **internal read-only policy bounded by `write.scope`** strictly for server-side state validation (never return that projection to the caller), keep the actual mutation bound to the original `policies.quote` / `policies.order`, and remember that `on: 'create'` has `read: false` when calling `createOne()`:

```ts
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
  // 1. Read transition-check columns inside write.scope only (never expose raw projection)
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

  // 2. Bind the original action policy for the actual write
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. Create policy sets read: false; attach an authorized read projection when createOne() returns data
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

For routes built with `defineRepositoryApiRoutes()`, mount `authz.database.authorizeRepository(...)` after authentication to bind endpoints to single-collection resource actions:

```ts
router.use(
  '/orders/*',
  auth.required({ scopedKeys: true }),
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: { type: 'resource', id: 'orders' },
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
```

- `authorizeRepository()` requires a single-collection resource whose actions include the matching database operation; unmapped actions return `403 AUTHORIZATION_DENIED`.
- **Caveat for `createOne`**: `authorizeRepository()` calls `c.var.authz.policy(...)` directly. Because `on: 'create'` produces `read: false`, while `DefaultRepository.createOne()` checks `read` when returning fields, binding `createOne` to a plain `create` action throws **`403 READ_FORBIDDEN`** (and idempotency replays fail with `403 REPLAY_FORBIDDEN`). Use a dedicated custom `POST /orders` route for record creation (see [Routes](routes.md#idempotent-writes-with-executeidempotentmutation)).

### Isolation boundaries across seven backend entrypoints

| Backend entrypoint | Authorization requirement |
| --- | --- |
| Custom business APIs | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()`/`policies()` |
| Repository data APIs | Authentication + `authz.database.authorizeRepository(...)` (or `principal`-driven policy) |
| Realtime topics (`@nocobase/realtime`) | Evaluate access in topic / topic-family `authorize()`, see [Realtime](realtime.md) |
| File uploads and private downloads | Protect both metadata and `<accessPath>/*` download routes, see [File storage](file-storage.md) |
| Application CLI commands | Local operator commands are trusted by default; use `authz.for(identity)` when acting for a user |
| Background and scheduled jobs | No HTTP session; call `authz.for(identity)` with explicit `subjects` when acting on behalf of a user |
| Migrations and Seeds | Run in restricted database task contexts outside user authorization |

## Row-level scopes and four-layer data rules

### Four-layer evaluation formula and empty-scope semantics

For collection-bound actions, the effective row scope is:

```text
Effective scope = (Role scope ∪ Default access ∪ Sharing rules) ∩ Restriction rules
```

- The protected `root` set bypasses all four layers (while still passing through `surface.beforeAuthorize`).
- **`NO_RECORD_ACCESS` (`403`) vs. `EMPTY_RECORD_ACCESS` (empty list / `404`)**: If none of the positive layers defines any scope, authorization throws `403 NO_RECORD_ACCESS`. If a scope is configured but evaluates to `false` for the caller (for example a user with no departments), authorization succeeds with `noRowsScope`: lists return `[]`, `count` returns `0`, and by-ID reads return `404` without leaking record existence.

### Built-in and custom record scopes

Built-in scopes include `allRecords`, `ownRecords`, and `customFilter`. Register custom domain scopes with `defineRecordAccess` from `@nocobase/app-plugin-authorization/server`:

```ts
import {
  anyScope,
  condition,
  defineRecordAccess,
} from '@nocobase/app-plugin-authorization/server';

authz.database.recordAccess.add(
  defineRecordAccess('sales.myTeamOrders')
    .title({ key: 'authz.scopes.myTeamOrders', ns: APP_NS })
    .personal()
    .collections(['orders'])
    .resolve(async ({ principal }) => {
      if (principal.type !== 'user') return false;
      const deptIds = await departmentsFor(principal.id);
      return anyScope([
        condition('ownerId', '$eq', principal.id),
        ...(deptIds.length
          ? [condition('departmentId', '$in', deptIds)]
          : []),
      ]);
    }),
);
```

- Compose filters with `condition(field, op, value)`, `anyScope([...])`, and `idsScope(ids)`.
- **Direct scalar-column rule (`assertDatabaseScope`)**: Both custom record scopes and `customFilter` only allow direct scalar columns on the target Collection (`path.length === 1`)—no relation traversal and no JSON operators. HTTP `customFilter` inputs are further capped at 100 nodes and depth 8.
- Scopes marked `.personal()` depend on a human user and cannot be selected for system API keys.

### Default access, sharing rules, and restriction rules

Each of the three data-rule plugins wired in `server/config/authorization.ts` targets either `{ type: 'resource', id }` (with `scopeKey` for one action branch) or `{ type: 'database.collection', id }` (without `scopeKey`, covering all action branches on that table):

| Plugin | Composition | Core invariants |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Union (`expand`) | Not per-subject (`bySubject: false`), allows `allRecords`; **at most one rule per target** (`409 DEFAULT_ACCESS_CONFLICT`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Union (`expand`) | Per-subject (`bySubject: true`), **disallows `allRecords`** (`allowAll: false`); HTTP requires at least one subject validated by `SubjectType.filterShareable` |
| `@nocobase/app-plugin-authz-restriction-rules` | Intersection (`restrict`) | Per-subject (`bySubject: true`), allows `allRecords`; expresses the **positive allowlist** of records that remain accessible |

## API keys and In-App Agents

### Scoped keys, object sources, and templates

- **Route opt-in**: Routes callable by scoped keys or Agents must use `auth.required({ scopedKeys: true })`; personal security and preference routes continue using `requireSignInSession()`.
- **Object-level scoping (`objectSources.add`)**: Register a `CredentialObjectSource` whose `list({ identity, search?, ids? })` filters candidates via `await authz.for(identity).policy(ORDERS_VIEW)` and returns a plain array of minimal `{ id, label }` items (**no pagination and no `total`**). Multi-collection resources must declare `objectSlot` or object scoping fails closed.
- **Permission templates (`templates.add`)**: Register curated presets (such as read-only or domain-scoped templates) for the API key editor.

### In-App Agent access and OpenAPI declarations

Read-only business `GET` endpoints should pair `auth.required({ scopedKeys: true })`, `credentialRouteSecurity`, and `...cliRoute({ action })` so they pass `pnpm nocobase openapi check` and enforce Agent action scopes at runtime:

```ts
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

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
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

- Any application-owned `GET` route (including `hide: true`) that intentionally excludes Agents must declare a non-empty `'x-agent-read-opt-out': '<reason>'`.
- Write routes exclude `runToken` by default; high-risk write actions exposed to Agents must declare `risk: 'high'` and be selected explicitly in Agent permissions.

## Role seeding and advanced extensions

### Role definitions, optimistic revisions, and protected roles

Build default editable roles with `definePermissionSet()` (`@nocobase/authorization/permission-sets`) and insert them in a Seed only when absent so restarts never overwrite administrator edits:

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

Operational rules:

- **Never broaden global defaults**: Do not grant business actions to `authenticated:*` or the built-in `member` role; assign explicitly through the UI or `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)`.
- **Optimistic revision checks**: `permissionSets.update(key, fullInput, expectedRevision)` takes the full definition while HTTP `PATCH /api/authorization/permissionSets/:key` accepts partial updates; both require `expectedRevision` and return `409 PERMISSION_SET_CONFLICT` on mismatch.
- **Protected roles and transactional updates**: Built-in `root` is protected via `authz.permissionSets.protect(...)` (guaranteeing at least one active administrator). When disabling or removing a user, call `assertSubjectRemovable(subject)` and `notifyAssignmentsChanged(subject)` through `authz.permissionSets.withTransaction(tx)` inside the same transaction.

### Custom authorization subjects and surfaces

- **Custom subjects (teams / departments)**: Register in `Provider.boot()` via `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })` and dispose on `shutdown()`. `filterActive(ids, tx?)` accepts an optional transaction handle; call `notifyAssignmentsChanged` inside the transaction when memberships change.
- **Custom surfaces**: Register via `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` before declaring resources on that surface. `beforeAuthorize` intercepts **every** check—including `root`—across `authorize`, `can`, `policy`, `policies`, and `snapshot`, and throws `Circular surface check` on re-entry.

## Static checks, permission inspection, and verification

After changing permissions, route guards, or role Seeds, run:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **Static checks**: `authorization check` validates route/page/resource bindings and labels; `openapi check` verifies `runToken` and `cliRoute` alignment.
- **Strict development startup checks**: When `NODE_ENV !== 'production'`, `AuthorizationProvider.start()` aborts startup on invalid stored grants or workspace placement mismatches (logging warnings in production).
- **Permission Inspector**: Administrators can inspect effective decisions and matching rules per subject/record through `/api/authorization/inspector/*`.
- **Runtime tests**: Test with **non-root accounts** covering `401` when anonymous, `403` with page-only access, consistent `404` for out-of-scope and missing records, field-restricted updates without `FIELD_READ_FORBIDDEN`, API key / Agent bounds, and immediate revocation. See [Client auth](../client/auth.md) for UI guards and [Testing](../testing.md) for test setup.
