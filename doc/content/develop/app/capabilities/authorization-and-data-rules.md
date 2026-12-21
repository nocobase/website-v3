---
title: Authorization and data access rules
metaDescription: Register authorization resources, enforce server-side Repository policies, and compose default access, sharing rules, and restriction rules in NocoBase 3.
---

NocoBase 3 handles application authorization through `@nocobase/app-plugin-authorization` and three optional record-rule plugins (`@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-sharing-rules`, and `@nocobase/app-plugin-authz-restriction-rules`). Together they separate page access, business operations, field and relation limits, and row-level data scopes.

For administrator UI workflows in **System settings › Accounts & permissions › Roles & permissions**, see [Roles and permissions](../../../manual/foundation/roles-and-permissions.md). For deeper server route patterns, see [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md).

## Core authorization model

### Separate pages, actions, and data policies

| Primitive | Helper / Registration | Purpose |
| --- | --- | --- |
| Page access | `pageAccess(pageId)` from `@nocobase/authorization/core` | Governs human browser entry on `defineAppRoutes` and `defineSystemSettingsRoutes` |
| Business action | `actionAccess(resourceId, action)` | Governs operations for users, API keys, and Agents |
| Resource catalog | `authz.resources.define(...)` via `authorizationToken` | Declares actions, collection bindings, field/relation rules, `surface`, and `humanOnly` |
| Data policy | `c.var.authz.policy(check)` / `policies(check)` | Applies effective row, field, and relation constraints on Repository queries |
| Record-access scope | `authz.recordAccess.define(defineRecordAccess(...))` | Registers reusable named scopes (mark principal-based scopes `.personal()`) |

A database table's existence does not register its Collection with the permission model. Every resource and action must be declared in code, and every protected API must enforce both the action check and its returned data policy.

### Register resources and enforce server policies

Define shared access constants in `shared/access.ts`, register the resource once in a server ServiceProvider's `boot()` through `authorizationToken` (`@nocobase/app-plugin-authorization/server`), and bind policies on every Repository read, count, detail, and write:

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';

const authz = container.resolve(authorizationToken);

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

On HTTP routes, authenticate first, call `authz.guard(check)` before `describeRoute` and request validation, and apply `withPolicy(policy)` to the Repository (or `ctx.policies(check)` by slot for multi-table operations, or `authz.database.authorizeRepository` for generated CRUD):

```ts
router.get('/api/orders', auth.required(), authz.guard(ORDER_ACTIONS.view), async (c) => {
  const policy = await c.var.authz.policy(ORDER_ACTIONS.view);
  const rows = await db.repository('orders').withPolicy(policy).findMany();
  return c.json({ data: rows });
});
```

Never guard an API endpoint with `pageAccess(...)`, and never run an unrestricted query after checking a boolean permission. Background jobs acting on a user's behalf should resolve `authz.for(identity)` and enforce the same policies. On the client, declare route-level `authz` checks and use `useCan` for action visibility while keeping the server authoritative.

### Seed permission sets safely

For fresh installations, build permission sets with `definePermissionSet` from `@nocobase/authorization/permission-sets`. When seeding a parameterized `customFilter` scope, pass the filter node from `.root`:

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

Keep `root` distinct from business roles, and assign business permission sets to named users through [Authentication and users](authentication-and-users.md) rather than seeding business grants onto `authenticated:*` or reapplying assignments on startup.

## Record-level data access rules

Once an identity holds a granted action, effective accessible rows follow:

`(default access ∪ role selections ∪ sharing) ∩ restrictions ∩ key limits`

None of the three rule plugins grants an action, a page, or extra fields, and unrestricted identities bypass all three.

### Install and compose rule factories

Each rule plugin requires both runtime registration (`client/plugins.ts` and `server/plugins.ts` beside `@nocobase/app-plugin-authorization`, plus `pnpm nocobase db apply`) **and** factory composition in `server/config/authorization.ts`. Installing the package alone contributes migrations and locales without activating rule evaluation or `/api/authorization/*` endpoints:

```ts
import type { AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(() => ({
  plugins: [defaultAccess(), sharingRules(), restrictionRules()],
}));

export default authorization;
```

### Compare the three rule extensions

| Extension plugin | Purpose and semantics | Allowed selections | HTTP API and ejectable page |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Adds a shared record baseline for everyone already holding an action (at most one rule per resource; combines with role scopes) | `selection.all()`, `selection.records(ids)`, `selection.recordAccess(key, params?)` | `/api/authorization/defaultAccess`, `/settings/default-access` (`settingsDefaultAccess`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Adds selected records for named subjects (users, departments, teams) already holding the action | `selection.records(ids)`, `selection.recordAccess(key, params?)` (`all` is rejected) | `/api/authorization/sharingRules`, `/settings/sharing-rules` (`settingsSharingRules`) |
| `@nocobase/app-plugin-authz-restriction-rules` | Intersects allowed records for named subjects; selection defines records **still allowed**, and every matching restriction applies | `selection.all()`, `selection.records(ids)`, `selection.recordAccess(key, params?)` | `/api/authorization/restrictionRules`, `/settings/restriction-rules` (`settingsRestrictionRules`) |

All three rule management resources (`authorization.defaultAccess`, `authorization.sharingRules`, `authorization.restrictionRules`) live on the `settings` surface with human-only `view`, `create`, `edit`, and `delete` actions (API keys cannot manage rules).

### Provision rules through server APIs

Trusted server code can narrow the resolved `authz` instance and manage rules transactionally via `authz.defaultAccess`, `authz.sharingRules`, or `authz.restrictionRules`:

```ts
import { selection } from '@nocobase/authorization/core';
import {
  defineRestrictionRule,
  type RestrictionRulesAuthorizationApi,
} from '@nocobase/authorization/restriction-rules';
import type { DatabaseConnection } from '@nocobase/db';

if (!('restrictionRules' in authz)) {
  throw new Error('Restriction rules is not configured');
}

const rules = (
  authz as typeof authz & RestrictionRulesAuthorizationApi<DatabaseConnection>
).restrictionRules;

await rules.create(
  defineRestrictionRule('public-orders', { type: 'resource', id: 'orders' })
    .title('Exclude confidential orders')
    .subjects({ type: 'department', id: 'intern-team' })
    .scope('view', 'orders', selection.recordAccess('orders.nonConfidential'))
    .build(),
);
```

When a rule targets a unified resource (`{ type: 'resource', id }`), pass `scopeKey` for the affected action branch. A rule on `database.collection` omits `scopeKey` and applies across every branch reaching that collection. On custom HTTP wrappers around rule services, always apply `requireRuleAccess(...)` from `@nocobase/app-plugin-authorization/server/route-kit` and validate with `validateDataScopeRule` and `validateRuleFields`.

For organizational subjects and department-scoped rules, see [Departments and organization](departments.md).

## Scenarios and Coding Agent prompt

### Example: orders with role scopes, public baseline, handover sharing, and confidentiality restriction

```text
Integrate @nocobase/app-plugin-authorization with default access, sharing rules,
and restriction rules for the orders module.
Declare shared pageAccess and actionAccess constants in shared/access.ts, register
the orders resource with view, create, edit, and approve actions, and enforce
authz.guard() + withPolicy() across list, detail, count, relation, and write routes.
Preserve existing plugins in server/config/authorization.ts, do not grant business
actions to root or authenticated:*, and add an opt-in confidentiality restriction
that sharing cannot bypass.
Run pnpm nocobase authorization check and verify no-grant, page-only, read-only,
shared, restricted, and guessed-ID direct API requests with ordinary user accounts.
```

**Done when**: Support staff see owned plus default-public orders, delegated users see shared orders without gaining edit rights, and restricted accounts never see confidential orders even if shared.

## Constraints and verification

- **Run static and runtime checks together**: run `pnpm nocobase authorization check` and retain `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` to detect unintended global grants.
- **Test with ordinary non-root identities**: verify no-grant, page-only, action-only, out-of-scope guessed IDs, forbidden fields, relation writes, and rule removal independently.
- **Inspect server decisions directly**: verify effective row and action decisions via `POST /api/authorization/inspector/decide` rather than relying solely on client UI state.
- **Customize safely**: use `authz.subjects.add`, `authz.surfaces.register`, `authz.permissionSets.protect`, `authorizationSettingsToken`, or `pnpm nocobase plugin eject` (see [Plugin eject and overrides](plugin-eject.md)) while preserving original authorization guards.

Related guides: [Authentication and users](authentication-and-users.md), [API keys](api-keys.md), [Managing plugins](plugin-management.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
