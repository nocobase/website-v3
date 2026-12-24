---
title: "Auth, permissions, and data scopes"
metaDescription: Authenticate NocoBase 3 endpoints, declare business operations and row-level Repository policies, control scopedKeys, humanOnly flags, and Agent runToken access, and verify with authorization check.
---

In the Customer Access example, sales representatives maintain their own customers and change the customer associated with their orders, while read-only sales users can only view records. The app uses real authentication, authorization, and database storage, with the default template's shadcn components and user/role administration. See [Example source and setup](#example-source-and-setup) for the complete app.

## Responsibilities of authentication, operation permissions, and data scopes

Authentication identifies the caller. Operation permissions decide whether they may perform a business action. Data policies determine which records and fields that action can access.

| Check | Integration in this example | Denied result |
| --- | --- | --- |
| Authentication | `auth.required()` from `authenticationToken` | Unauthenticated requests receive `401` |
| Operation permission | `authz.guard(check)` or `c.get('authz').authorize(...)` | Missing action permission returns `403` |
| Record and field access | Bind the decision's `RepositoryPolicy` to the Repository | Out-of-scope records are inaccessible; undeclared fields cannot be read or written |

Page permissions and button visibility help users find available features. Endpoints must independently enforce these checks; hiding a button does not prevent a direct request.

## Authenticate endpoints

### Require sign-in and read the current user

The default template already registers authentication. Resolve `authenticationToken` in an application route, mount `auth.required()` on its business paths, and read the verified session through `c.get('auth')`. When creating a customer, set `ownerId` from the session instead of accepting an owner supplied by the client.

```ts
import { authenticationToken } from '@nocobase/app-plugin-authentication';

const auth = app.container.resolve(authenticationToken);
// Inside a request handler after required():
const ownerId = c.get('auth')!.user.id;
```

An anonymous `GET /api/customers` receives `401`. A signed-in caller still needs permission to view customers. Sign-in methods and session configuration belong in `server/config/auth.ts`, separate from business endpoints.

Source: [Business routes][routes], [authentication configuration][auth-config].

### Mount authentication and authorization middleware

The route factory receives the application instance. After authentication, `authz.middleware()` creates an authorization context for this request. `AuthEnv & AuthorizationEnv` types Hono's context variables.

```ts
import { Hono } from 'hono';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';

const router = new Hono<AuthEnv & AuthorizationEnv>();
const authz = app.container.resolve(authorizationToken);
for (const path of ['/customers', '/customers/*', '/orders', '/orders/*']) {
  router.use(path, auth.required(), authz.middleware());
}
```

Middleware covers only this module's paths, leaving other endpoints such as sign-in unaffected. Create a context per request; do not retain a user or decision in module state. The `security` property in `describeRoute()` documents an endpoint's credentials but does not perform authentication.

Source: [Routes and registration][routes]. See [HTTP routes and APIs](routes-and-apis.md) for route types and registration.

## Declare business operations

### Register resource catalogs and database capabilities

Modern applications declare business and settings resources in `Provider.boot()` with `authz.resources.define()` and share stable `pageAccess(pageId)` and `actionAccess(resourceId, action)` constants from `@nocobase/authorization/core` in `shared/access.ts`:

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  collection: 'orders',
  usedOn: ['sales.orders'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'] },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

Default `surface` is `'app'`; use `'settings'` for administrative resources and `portalSurface(id)` for portal-owned resources. For Repository CRUD exposures, `authz.database.authorizeRepository({ repository, resource, actions })` binds generated Repository methods directly to typed business actions.

In the Customer Access example, `defineDatabasePermission()` declares field-level database capabilities and `defineCompositeResource()` combines them into assignable business operations:

```ts
import { defineDatabasePermission } from '@nocobase/app-plugin-authorization/server';
import { defineCompositeResource } from '@nocobase/authorization/core';

const customers = defineDatabasePermission((p) =>
  p.collection('accessCustomers')
    .read(['id', 'name', 'email', 'notes', 'ownerId']),
);

// Excerpt from accessResource, omitting titles and other actions.
const resource = defineCompositeResource('customerAccess', (r) =>
  r.action('editCustomer', (a) =>
    a.grant('customers', customers.update(['name', 'email', 'notes'])),
  ),
);
```

`read()` limits output fields; `create()` and `update()` limit input fields. The read declaration excludes `internalNote`, and the update declaration excludes `ownerId`. A sales user cannot read the internal note or change ownership by modifying a request.

Source: [Complete permission declarations][permissions]. Sign in as a read-only sales user: Customers shows the list without create or edit controls.

![A read-only sales user sees their own customers without create or edit controls](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customers-readonly.png)

### Combine permissions across collections

Changing an order's customer requires access to both the editable order and the selectable customer. `assignCustomer` declares both capabilities in one operation:

```ts
const orders = defineDatabasePermission((p) =>
  p.collection('accessOrders').read(['id', 'number', 'customerId', 'ownerId']),
);

// Within the same customerAccess resource:
.action('assignCustomer', (a) =>
  a.grant('orders', orders.update(['customerId']))
    .grant('customers', customers),
)
```

`orders` and `customers` are the scope keys used in role configuration (and policy slots when using `collections` + `scopes` in `authz.resources.define()`). The resulting `conditions.database` policies are keyed by collection name: `accessOrders` and `accessCustomers`. Do not confuse these names or substitute a `viewCustomers` decision for the customer scope of `assignCustomer`.

Choose **Change customer** from an order's row menu. Its paginated options come from `/api/orders/customerOptions`, protected by `assignCustomer`, rather than from the ordinary customer list.

Source: [Permission declarations][permissions], [customer selection page][assignment].

### Register operations and the permission editor entry

Register collections, the resource, and its workspace section in the provider's `boot()`, then add the provider to `server/providers/index.ts`. `CustomerAccessProvider` also registers the business service and the owned-records strategy.

```ts
const authz = this.app.container.resolve(authorizationToken);
authz.database.collections.add({ name: 'accessCustomers', title: title('customers') });
authz.database.collections.add({ name: 'accessOrders', title: title('orders') });
const resource = authz.compositeResources.define(accessResource);
authz.ui.sections.add({
  name: 'customer-access', title: title('title'), parent: 'business',
});
authz.ui.place(resource, { section: 'customer-access' });
```

Collections must be registered explicitly: having a database table does not enroll it in authorization. For composite workspaces, select these operations in `client/pages/settings/permission-workspace.ts`:

```ts
{
  type: 'composite',
  id: 'customerAccess',
  actions: ['viewCustomers', 'createCustomer', 'editCustomer', 'viewOrders', 'assignCustomer'],
  scopeTitles: {
    accessCustomers: { key: 'access.customers' },
    accessOrders: { key: 'access.orders' },
  },
  hiddenActionScopes: { createCustomer: ['customers'] },
}
```

`hiddenActionScopes` changes editor presentation only, not stored grants. Register the template's prepared `settingsRoutes` in `client/routes.ts` so administrators can manage users and roles in the three-tab role editor (**Page access**, **Business operations**, and **System settings**).

Source: [Provider][provider], [permission editor configuration][workspace], [page registration][client-routes].

## Check operation permissions in endpoints

### Obtain an authorization decision and guard routes

On routes declared with `authz.resources.define()`, place `authz.guard(check)` immediately after authentication and ahead of `describeRoute()` and `apiValidator()`, then extract policies inside the handler with `await c.var.authz.policy(check)` (single collection), `await c.var.authz.policies(check)` (multiple slots), or `await c.var.authz.require(check)` (for boolean switches without a table).

With `defineCompositeResource`, call `c.get('authz').authorize(...)` to inspect the full decision:

```ts
const decision = await c.get('authz').authorize({
  resource: { type: 'composite', id: 'customerAccess' },
  action: 'assignCustomer',
});
const database = decision.conditions?.database;
```

`authorize()` returns `permit`, `deny`, or `conditional` with conditions. A conditional decision must be enforced through its database policies. `can()` checks UI feature availability and never supplies database policies.

### Reject denied decisions and missing policies

```ts
if (
  decision.effect === 'deny' ||
  !database?.accessOrders?.read ||
  !database?.accessCustomers?.read
) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'CUSTOMER_ACCESS_DENIED',
    domain: 'customer-access',
    message: 'This operation is not allowed.',
  });
}
```

Pass the order and customer policies separately to the service; Repository continues to enforce read/write capabilities and scopes. Never fall back to an unscoped query when a policy is missing. Always check operation permission before input validation, and recheck current authorization on every request including idempotent replays. Background jobs acting on a user's behalf must resolve `authz.for(identity)` and apply the same policies.

Source: [authorizeAccess()][authorize], [complete routes][routes]. See [Request validation and error handling](validation-and-errors.md).

## Apply policies to database access

### Row-level calculation and custom record-access strategies

Once an action is granted, effective row visibility is evaluated as:

`(default access ∪ role selections ∪ sharing rules) ∩ restriction rules ∩ key limits`

A wide default access rule cannot be narrowed by a smaller role selection alone. Built-in scopes include `allRecords`, `recordsIOwn`, `recordsICreated`, and `customFilter` where supported. Define reusable custom scopes with `defineRecordAccess()`, marking principal-based scopes with `.personal()` so personless API keys gain no rows from them:

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import { buildFilter } from '@nocobase/repository-input';

const ownedRecords = defineRecordAccess('customerAccess.owned', (r) =>
  r.title(title('owned'))
    .collections('accessCustomers', 'accessOrders')
    .personal()
    .resolver(({ principal }) =>
      principal.type === 'user'
        ? buildFilter((f) => f.string('ownerId').eq(principal.id))
        : false,
    ),
);
// Register in Provider.boot():
authz.recordAccess.define(ownedRecords);
```

Bind the resolved `RepositoryPolicy` to both list and count queries with the same search filter:

```ts
const repository = connection.repository('accessCustomers').withPolicy(policy);
const filter = (f) => f.string('name').includes(q, { mode: 'insensitive' });
const data = await repository.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize });
const total = await repository.count({ filter });
```

With separate records for Alice and Bob, each sees only their own customers, and totals exclude the other user's records. Never fetch all records and filter them in the browser.

![A sales user views their own customers with search and pagination](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customers.png)

Source: [list service][service], [record-access declaration][permissions].

### Restrict fields on create and update

The create endpoint accepts only `name`, `email`, and `notes`. The service generates an ID and sets `ownerId` from the authenticated user:

```ts
const result = await transaction.repository('accessCustomers')
  .withPolicy(policy)
  .createOne({ values: { ...values, id: randomUUID(), ownerId } });
```

![Creating a customer without client-supplied ownership or internal notes](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customer-create.png)

Updates apply the policy to both lookup and write:

```ts
await this.get(policy, id, transaction);
const result = await transaction.repository('accessCustomers')
  .withPolicy(policy)
  .updateOne({ filter: { id }, values: { ...values } });
```

The strict input schema rejects extra fields such as `ownerId` and `internalNote`, and Repository independently restricts writable fields. Source: [Create and update service][service], [customer form][customer-form].

![The customer form allows changes to name, email and notes only](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customer-edit.png)

### Check access to associated records

The assignment service checks both the order and target customer in the same transaction before writing `customerId`:

```ts
const orders = transaction.repository('accessOrders').withPolicy(policies.orders);
await this.getOrder(policies.orders, id, transaction);
const customer = await transaction.repository('accessCustomers')
  .withPolicy(policies.customers)
  .findOne({ filter: { id: customerId } });
if (!customer) {
  throw new ApiError({
    status: 'INVALID_ARGUMENT', reason: 'CUSTOMER_UNAVAILABLE',
    domain: 'customer-access', message: 'The selected customer is unavailable.',
  });
}
await orders.updateOne({ filter: { id }, values: { customerId } });
```

Bind the policy again whenever obtaining a Repository from a transaction: a transaction does not inherit an external Repository's policy. A missing or inaccessible order returns the same `404`; a missing or unselectable customer returns the same `400 CUSTOMER_UNAVAILABLE`, preserving the previous association.

Source: [Assignment service][service], [transaction integration][routes]. See [Server-side services and providers](services-and-providers.md).

![Changing an order's customer checks access to both records](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/order-customer.png)

## Scoped API keys, `humanOnly`, and built-in Agent access

Automation credentials (scoped API keys and built-in Agent run tokens) obey explicit opt-in boundaries so sensitive routes cannot be called unintentionally.

### Scoped keys and `humanOnly` actions

- **Opt into scoped keys explicitly**: Pass `auth.required({ scopedKeys: true })` only on endpoints eligible for scoped API keys or Agent run credentials. Keep session-only or sensitive management endpoints at `auth.required({ scopedKeys: false })` or the default non-scoped boundary.
- **Mark interactive-only actions with `humanOnly`**: Set a localized `humanOnly` reason on sensitive actions (such as user creation, role assignment, or credential changes). `humanOnly` excludes all API keys — including "Same as me" keys — as well as built-in Agents, requiring a live human sign-in session.
- **Object-scoped keys**: When a resource supports per-object limits on scoped keys, scope `objectSources` pickers and counts as the issuing user, and set `objectSlot` for multi-table actions.

### Grant built-in Agent read access with `runToken` or opt out explicitly

When building a business feature, give the built-in Agent read-only access to list and detail `GET` endpoints by default so the Agent can inspect business data via the application CLI:

```ts
router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.middleware(),
  authz.guard(actionAccess('orders', 'view')),
  describeRoute({
    tags: ['Orders'],
    summary: 'List orders',
    operationId: 'listOrders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({ command: 'orders list', action: 'orders/view' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

Keep these rules in mind for Agent credentials:

- **Keep existing schemes in `security`**: Operation-level `security` replaces the document default, so always include `{ cookieAuth: [] }` and `{ apiKeyAuth: [] }` alongside `{ runToken: [] }`.
- **Same permissions and user rows**: An Agent runs with the invoking user's row scopes and the intersection of caller permissions, optional key limits, and Agent-enabled actions. Settings resources stay off by default; reserve `agentDefault` for suitable business actions.
- **Keep writes closed by default**: Leave `{ runToken: [] }` out of create, update, delete, and workflow transition routes unless explicitly required. Calling a non-Agent route with a run token stops at credential admission with `403 CREDENTIAL_NOT_ACCEPTED`.
- **Explicit `'x-agent-read-opt-out'`**: If an application-owned `GET` route must stay closed to Agents (including hidden `GET` routes with `hide: true`), add a non-empty `'x-agent-read-opt-out': '<reason>'` directly in that route's `describeRoute()`. `pnpm nocobase openapi check` verifies that every application-owned `GET` either declares `runToken` or provides an explicit opt-out reason.

## Configure roles, page access, and safe assignments

### Assign operations, parameterized filters, and record scopes

First-time initialization creates editable roles (**Sales representative** and **Read-only sales**) without assigning them to ordinary users. Administrators configure actions and scopes in **System settings → Permission management → Roles and permissions**, then assign roles explicitly in **Users** (`PUT /api/users/:userId/roleScopes/app` or `UsersClient.replaceRoleScope()`). Never seed a business permission set onto `authenticated:*` or add business grants to the platform `member` role. Keep demo accounts inside opt-in `sampleDataToken` registrations rather than production seeds.

Seed permission sets with `definePermissionSet()`. For a parameterized `customFilter`, pass the filter node from `.root`:

```ts
import { actionAccess, selection } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const north = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('region').eq('north')).root,
});

const regionalReader = definePermissionSet('north-reader')
  .title('Northern region reader')
  .grant(actionAccess('orders', 'view'), { scope: north })
  .build();
```

In the Customer Access seed, `definePermissionSet()` binds the composite resource scope:

```ts
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { selection } from '@nocobase/authorization/core';

const role = definePermissionSet('customer-reader')
  .title(title('reader'))
  .grant(accessResource.reference().grant({
    viewCustomers: { customers: selection.recordAccess('customerAccess.owned') },
  }))
  .build();
```

Seeds initialize roles once; restarting does not overwrite administrator changes. Source: [role seed][roles].

![The role editor configures business operations and their record scopes separately](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/permissions.png)

### Separate page access from endpoint access

Declare one page check per module in `client/routes.ts` (using `pageAccess(...)` or `{ resource: { type: 'page', id }, action: 'access' }`); child routes inherit it. Use `'skip'` for all-member or public routes, and reserve `'unrestricted'` for privileged diagnostics.

```ts
{
  name: 'accessCustomers',
  path: '/customers',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'customerAccess.customers' }, action: 'access' },
  componentLoader: () => import('./pages/access/list.js'),
}
```

Hide unavailable buttons with `useCan()` while checks are pending or failed:

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';

const { can } = useCan({
  resource: { type: 'composite', id: 'customerAccess' },
  action: 'createCustomer',
});
```

Page access alone leaves the API returning `403`, and an action grant alone does not open the page. Source: [Page registration][client-routes], [list controls][list]. See [Pages, routes, and navigation](../client/pages-routes-and-navigation.md).

## Verify with static checks and ordinary users

### Run `authorization check` and assignment-safety tests

Run the built-in static authorization check and the assignment-safety test after changing resources, routes, or role seeds:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts
```

`pnpm nocobase authorization check` validates resource registrations, guards, labels, and policy bindings. `authorization-assignment-safety.test.ts` starts the real application on an isolated database and verifies that no business grants leaked onto global `authenticated:*` or `member` defaults.

### Test ordinary accounts, scopes, fields, keys, and revocation

Static checks cannot prove effective runtime grants. Test with ordinary accounts (Alice as Sales representative, Bob as Read-only sales):

| Operation | Expected result |
| --- | --- |
| Anonymous customer API request | `401` |
| No business role, or page permission only | Customer API returns `403` |
| Read-only user lists records | Only their own records and matching totals |
| Read-only user requests create, edit, or reassignment | `403` |
| Sales user reads or edits another user's customer | Same `404` as a nonexistent record |
| Agent calls a non-`runToken` write endpoint | `403 CREDENTIAL_NOT_ACCEPTED` |
| API key or Agent calls a `humanOnly` endpoint | Rejected (`403`) |

Also verify that `internalNote` never appears in responses, supplying `ownerId` or `internalNote` fails without mutating stored rows, clearing either scope on `assignCustomer` blocks reassignment, and revoking a grant takes effect immediately even on idempotent retries. See [Testing and quality checks](../engineering/testing-and-checks.md).

## Example source and setup

The [complete Customer Access app][source] includes full permission declarations, routes, UI workspace config, role seeds, and [endpoint][tests] and [browser][browser-tests] tests (see its [README][readme]).

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 5c9b1dcae021f4e4ae94416e783e3e84a71a1781
cd apps/customer-access
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

After creating an ordinary user and assigning a role in Users, add fictional sample records for that user:

```bash
pnpm nocobase app sample-customers --email alice@example.test --dry-run
pnpm nocobase app sample-customers --email alice@example.test
```

[source]: https://github.com/nocobase/docs-examples-v3/tree/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access
[routes]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/routes/customer-access.ts
[auth-config]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/config/auth.ts
[permissions]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/access/permissions.ts
[authorize]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/access/authorize.ts
[provider]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/providers/customer-access.ts
[service]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/providers/customer-access-service.ts
[workspace]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/settings/permission-workspace.ts
[client-routes]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/routes.ts
[assignment]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/assignment.tsx
[customer-form]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/customer-form.tsx
[roles]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/database/main/seeds/202610310001_customer_access_roles.ts
[list]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/list.tsx
[tests]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/tests/server/customer-access.test.ts
[browser-tests]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/tests/playwright/customer-access.test.ts
[readme]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/README.md
