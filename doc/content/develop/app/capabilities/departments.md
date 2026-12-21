---
title: Departments and organization
metaDescription: Integrate @nocobase/app-plugin-department (Community) and @nocobase/app-plugin-department-pro (Enterprise) in NocoBase 3 for department trees, member assignments, department-based record scopes, server query services, client pickers, and safe migration away from deprecated Organization plugins.
---

NocoBase 3 models organizational structure through **`@nocobase/app-plugin-department`** (Community, preinstalled and enabled in the Default template) and extends it in Enterprise editions with **`@nocobase/app-plugin-department-pro`**.

> [!WARNING] Do not install or mix deprecated Organization plugins
> Legacy `@nocobase/app-plugin-organization` and `@nocobase/app-plugin-organization-pro` are deprecated (`nocobase.pluginPolicy: "deprecated"`). Do not install them in new applications, and **never register them alongside `@nocobase/app-plugin-department`**: startup fails explicitly during registration (`Disable Organization and Organization Pro before enabling Departments.`). Existing applications on legacy Organization should keep their current directory until a planned cutover (back up, stop writes, remove both legacy client and server registrations, enable Department, and migrate identifiers explicitly—conversion is not automatic).

## Community vs. Enterprise editions

| Capability | Community (`@nocobase/app-plugin-department`) | Enterprise (`@nocobase/app-plugin-department-pro`) |
| --- | --- | --- |
| Directory model | Department tree (`departments`), job titles (`departmentPositions`), primary and secondary member assignments with leader flags (`departmentAssignments`), scope closure table (`departmentScopeEntries`) | Keeps all Community tables, IDs, fields, grants, and routes unchanged; plugs into `departmentExtensionsToken` |
| Reporting lines | Department leader queries (`leadersOf`, `superiorsOf(..., { type: 'department' })`) | Up to 10 direct superiors per person (`departmentDirectSuperiors`), cycle detection, `superiorsOf(..., { type: 'direct' })` with fallback to department superiors |
| Bulk import | Manual member and department management | Excel (`.xlsx`) validation and transactional import (up to `5 MB`, `2,000` departments, `20,000` member rows) |
| Management views | **Members** (`/settings/department` `members`) and **Positions** (`positions`), optional business menu placement | Adds **Org chart** (`chart`, PNG/SVG export), **Reporting** (`reporting`), and **Change log** (`changes`, transactional audit + private CSV export) |
| Record and user scopes | `department.myDepartment`, `department.myDepartmentAndBelow`, `department.members`, `department.leaders`, `department.subjectLeaders`, `department.subjectSuperiors` | Inherits Community scopes and adds direct superior resolution to `department.subjectSuperiors` |

Community works completely standalone. Returning from Enterprise to Community removes only the Enterprise registrations on client and server while keeping database tables intact; direct superior edges become inactive and queries fall back to department superiors (`directSourceUnavailable`).

## Enable and register the plugins

New Default applications already register `@nocobase/app-plugin-department`. In a custom application—or when adding Enterprise capabilities—preserve the required registration order on both sides:

```ts
// server/plugins.ts
import authentication from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import users from '@nocobase/app-plugin-users/server';
import department from '@nocobase/app-plugin-department/server';
// Enterprise only: register after Community department
// import departmentPro from '@nocobase/app-plugin-department-pro/server';

export default defineServerPlugins([
  // ...
  authentication,
  authorization,
  users,
  department,
  // departmentPro,
]);
```

```ts
// client/plugins.ts
import users from '@nocobase/app-plugin-users/client';
import department from '@nocobase/app-plugin-department/client';
// Enterprise only: register after Community department
// import departmentPro from '@nocobase/app-plugin-department-pro/client';

export default defineClientPlugins([
  // ...
  users(),
  department({
    routes: {
      settings: true,
      menu: { path: 'directory', order: 20, pages: ['members', 'positions'] },
    },
  }),
  // departmentPro({
  //   routes: {
  //     settings: true,
  //     menu: { path: 'directory', pages: ['chart', 'reporting'] },
  //   },
  // }),
]);
```

After updating registrations, apply migrations and synchronize plugin Skills:

```bash
pnpm nocobase db apply
pnpm nocobase skills sync
```

## Data model, business fields, and primary department sync

### Directory collections

- **`departments`**: Hierarchical nodes with `id`, `name`, `parentId`, `sort`, soft-delete fields (`deletedAt`, `deletedById`), and historical record disposition (`recordsDisposition`, `recordsTransferredToId`).
- **`departmentPositions`**: Reusable job titles (`id`, `name`, `enabled`).
- **`departmentAssignments`**: Active (`endedAt IS NULL`) and historical member assignments (`userId`, `departmentId`, `positionId`, `isPrimary`, `isLeader`, `startedAt`, `endedAt`). A person may belong to multiple departments, with at most one active primary assignment.
- **`departmentScopeEntries`**: Maintained ancestor-descendant closure index used for fast department scope lookups.
- **`departmentDirectSuperiors`** (Enterprise): Direct reporting edges (`userId`, `superiorId`, `sort`, `suspendedAt`, `suspendedReason`).

### Attach departments to business collections

To participate in department record scopes, add a static nullable scalar named exactly `departmentId` to your main-database collection:

```ts
await builder.alterCollection('contracts', (table) => {
  table.string('departmentId', { length: 64 }).nullable();
  table.index('departmentId', { name: 'contracts_department_idx' });
});
```

Store the department ID (never a path string, array, or computed relation) and keep historical IDs when members transfer or a department is removed.

### Reconcile `user.departmentId`

The Department plugin owns `user.departmentId`; never write it from custom account or profile forms. After initial activation or external directory sync, preview and apply reconciliation with `department.manage` via `POST /api/departments/users/syncPrimaryDepartments` (`{"dryRun": true}`, then `{"dryRun": false}`) or the application CLI command `department users sync-primary`.

## Server services and HTTP APIs

### Query, validate, and filter on the server

Resolve tokens from `@nocobase/app-plugin-department/server/tokens` inside permission-checked server code, batching IDs and forwarding the active `connection` inside transactions:

```ts
import {
  departmentQueryServiceToken,
  departmentScopeServiceToken,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/tokens';

// 1. Validate and default departmentId when creating a business record
const queries = container.resolve(departmentQueryServiceToken);
const sources = container.resolve(departmentSourcesToken);

const own = await queries.departmentsOf([userId], { connection });
const departmentId =
  choice ?? own[userId]?.find((item) => item.isPrimary)?.departmentId ?? null;

if (departmentId !== null) {
  await sources.assertSelectable('any', userId, [departmentId], connection);
}

// 2. Intersect a user-selected department filter without widening role access
const scope = container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  scope: 'departments',
  userId,
  departmentIds,
  connection,
  includeDescendants,
});

// 3. Resolve members, leaders, or multi-level superiors in workflows
const members = await queries.membersOf(['sales'], { includeDescendants: true, connection });
const superiors = await queries.superiorsOf([subjectId], {
  levels: 2,
  type: 'department', // Use 'direct' when Enterprise direct superiors are active
  connection,
});
```

Never expose raw `departmentQueryServiceToken` outputs directly to browsers; always apply the caller's real authorization and Users visibility policy.

### HTTP API groups

Inspect the live authenticated `/api/swagger` document for full schemas and operation IDs. Key endpoint groups:

- **Self-service lookups (signed-in users)**: `GET /api/departments/me` (caller's own assignments, primary first), `GET /api/departments/options`, `GET /api/departments/names`, and `GET /api/departments/candidates` (requires `users.view`).
- **Management reads (`department.read`)**: `GET /api/departments/tree`, `/search`, `/members`, `/users/{userId}`, `/people`, `/{departmentId}`, and `/positions`.
- **Management writes (`department.manage`)**: `POST /api/departments`, `PATCH /api/departments/{departmentId}`, `POST /api/departments/{departmentId}/remove`, `POST /api/departments/{departmentId}/addMembers`, `POST /api/departments/users/{userId}/replaceAssignments`, positions CRUD, and `POST /api/departments/users/syncPrimaryDepartments`.
- **Enterprise endpoints (`/api/departmentPro/*`)**: `GET /users/{userId}/superiorCandidates`, `GET /users/{userId}/reportingChain`, `POST /imports/validate` and `POST /imports` (`department.manage`), `GET /directSuperiors/conflicts` and `POST /directSuperiors/revalidate`, plus `GET /changeLogs` and `POST /changeLogExports` (`department.manage`).

## Authorization and department-based data scopes

### Management permissions and record scopes

- **Directory permissions**: Grant `settings.department` for settings page access, `department.read` for management directory reads, and `department.manage` (high-risk) for mutations, imports, and change logs.
- **Role record scopes**: For any registered main-database resource containing a static `departmentId` scalar, the role editor offers **My department** (`department.myDepartment`, covering all current assignments) and **My department and below** (`department.myDepartmentAndBelow`, including descendants). Combine with own-record rules when owners must keep access across transfers.
- **Historical disposition and fail-closed safety**: Redirected historical department IDs follow `recordsTransferredToId`, sealed IDs grant no department access, and scope calculation errors deny access. Never treat browser filter tree parameters as an authorization boundary.

### Dynamic user scopes (`userScopeServiceToken`)

Department contributes four user scope conditions to `@nocobase/app-plugin-users/server` (`userScopeServiceToken` and `POST /api/users/scopes/resolve`):

| Condition type | Example params | Resolved users |
| --- | --- | --- |
| `department.members` | `{ departmentIds: ['sales'], includeDescendants: true }` | Enabled members in those departments (optionally with descendants) |
| `department.leaders` | `{ departmentIds: ['sales'] }` | Leaders of the specified departments only |
| `department.subjectLeaders` | `{}` | Leaders of the reference person's primary department |
| `department.subjectSuperiors` | `{ level: 2, type: 'department' }` | Superiors at the requested level (`type: 'direct'` uses Enterprise direct superiors with department fallback) |

Relative conditions (`subjectLeaders`, `subjectSuperiors`) require an explicit `subjectId` in-process (raising `USER_SCOPE_SUBJECT_REQUIRED` if missing). When previewing resolved users for a viewer in-process, always pass the viewer's Users view `policy` to `scopes.resolve(conditions, { subjectId, policy: view, connection })` so hidden or disabled accounts are never leaked.

See [Authorization and data access rules](authorization-and-data-rules.md) and [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md).

## Client components and embedded pages

Import reusable UI components and hooks from `@nocobase/app-plugin-department/client`:

- **`DepartmentSelect`** (`source="any"`, `defaultToPrimary`): Pick a department inside forms.
- **`DepartmentName`** (`mode="path"`): Render a department's name or full hierarchy path.
- **`DepartmentFilterTree`** (`variant="bar"`): Let users filter lists by `{ departmentIds, includeDescendants }` (enforce intersection on the server with `departmentScopeServiceToken`).
- **`DepartmentPeoplePicker`**: Interactive member picker backed by `GET /api/departments/candidates` (uses `users.view` without requiring `department.read`; pass `data="management"` for management views with `department.read`).
- **`useMyDepartments()`**: Returns the signed-in user's assignments, primary first.

```tsx
import {
  DepartmentFilterTree,
  DepartmentName,
  DepartmentSelect,
  type DepartmentFilterValue,
} from '@nocobase/app-plugin-department/client';
import { useState } from 'react';

export function ContractDepartmentControls() {
  const [filter, setFilter] = useState<DepartmentFilterValue>({
    departmentIds: [],
    includeDescendants: true,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <DepartmentFilterTree variant="bar" value={filter} onChange={setFilter} />
      <DepartmentSelect
        source="any"
        defaultToPrimary
        value={selectedId}
        onChange={setSelectedId}
      />
      {selectedId ? <DepartmentName id={selectedId} mode="path" /> : null}
    </div>
  );
}
```

To embed management pages inside a custom business route, render `<DepartmentMembersPage />` or `<DepartmentPositionsPage />` and declare `departmentPageChildren('members')` or `departmentPageChildren('positions')` in the route's `children` so add and edit drawers open under that route. Enterprise also exports `<OrgChartPage />` and `<ReportingPage />` from `@nocobase/app-plugin-department-pro/client`.

To customize a plugin page or handler beyond options and embedding, run `pnpm nocobase plugin eject @nocobase/app-plugin-department --list` (or `@nocobase/app-plugin-department-pro --list`) and follow [Overriding plugin source](plugin-eject.md).
