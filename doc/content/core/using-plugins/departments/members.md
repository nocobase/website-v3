---
title: Departments and members
description: Integrate the Community edition Departments plugin, place its pages, add departmentId to business collections for department-based permissions, backfill existing data, write the department on new records, filter lists by department, query members, heads and superiors on the server, and embed components or take over pages and APIs.
deprecated: true
---

## Capabilities

### Editions and prerequisites

- **Edition and package**: NocoBase 3 Community edition and above, package `@nocobase/app-plugin-department`. The default template `@nocobase/app-template-default` declares it as a dependency and registers it in both the client and server plugin lists, so new apps created from this template have it installed and enabled, with no extra registration needed for normal use; the Professional and Enterprise templates build on the default template and include it too. Only an existing or custom app that is missing the plugin needs to register it and run the migrations, as described in [Manage plugins](../../developing-apps/manage-plugins.md).
- **Dependencies**: the users, authentication, permissions and concurrency plugins. The default app templates already include them, so no extra changes are needed.
- **Database**: any database the app template supports. SQL Server must be 2016 or later with a compatibility level of at least 130; otherwise queries with a department scope fail.
- **Users and system users**: in this article, a "user" is an account that represents a specific person, including requests that person makes with their own personal API key. Identities that do not represent a specific person, such as service accounts and system API keys, are called system users: they cannot join departments, have no memberships and never get records through department scopes.
- **Enterprise edition**: data import, the org chart, reporting line management (direct superiors and the reporting chart) and the change log are provided by `@nocobase/app-plugin-department-pro`. For the import API, see [Import departments and members through the API](#import-departments-and-members-through-the-api-enterprise) in this article; for the rest, see [Org chart and reporting](org-chart-and-reporting.md).

For what administrators and users do in the interface, see the [Organization user guide](../../../manual/foundation/organization.md).

### What the plugin provides and what your app does

| Capability | What the plugin provides | How your app uses it |
| --- | --- | --- |
| Management pages | Two pages, **Departments & members** and **Job titles**, under **System settings › Departments** by default | Usable as is; you can also put them in an app menu, embed them in a custom page or take them over |
| Data scopes | **My departments** and **My departments and subdepartments** in roles | Add a `departmentId` field to business collections that need department-based permissions, then choose the scope in a role |
| Server-side queries | Four service tokens: query, data scope filter, business department sources and extension points | Call them in business APIs or server-side logic such as approvals |
| Picking people by department | Four people scopes: department members, department heads, the head of someone's primary department, and someone's Nth-level superiors | Resolved through the users plugin's existing people scope service |
| Frontend components | `DepartmentSelect`, `DepartmentFilterTree`, `DepartmentPeoplePicker`, `DepartmentName`, `useMyDepartments`; embeddable pages `DepartmentMembersPage` and `DepartmentJobTitlesPage`; client extension token `departmentClientExtensionsToken` | Use them in business forms and lists |
| CLI | `department …` commands derived from the management APIs, such as `department users sync-primary` | Operational checks and scripts |
| Development guide | The bundled Skill `nocobase-app-plugin-department` | Read by the development Agent during integration |

Your app only has four things to do: add `departmentId` to business collections that need department-based permissions; backfill existing data when needed; validate the submitted department in write APIs; and choose the data scope in roles. You do not maintain a list of business collections, and you do not change the permissions, users or approval plugins.

### Pages, routes and permissions

| Page | Route name (id prefix `@nocobase/app-plugin-department:`) | Default path |
| --- | --- | --- |
| Departments (settings group) | `department` | `/settings/department` |
| Departments & members | `members`, menu copy `menuMembers` | `/settings/department/members` |
| Job titles | `jobTitles`, menu copy `menuJobTitles` | `/settings/department/job-titles` |

Permissions:

- **Page permission**: `settings.department`.
- **Resource `department`**: `read` to view departments, members and job titles; `manage` to create, update and delete, marked as high risk. The plugin ships no preset permission sets; administrator roles have every resource under the platform rules.
- **Three APIs that only require sign-in**: business forms need to show department names and let users pick a department, so these APIs do not require `department.read`:

| API | Returns | Does not return |
| --- | --- | --- |
| `GET /api/departments/me` | The current user's own active memberships: `id`, `name`, `path`, `isPrimary`, `isLeader`, `jobTitleName`, primary department first; an empty array for system users; no `userId` parameter accepted | Other people's memberships, member lists, heads |
| `GET /api/departments/options` | The selectable departments computed from a business department source, plus their ancestors: `id`, `name`, `parentId`, `path`, `selectable` | Members, heads |
| `GET /api/departments/names` | Names and paths by id, with a `deleted` flag, up to 200 ids per call | Members, heads |

Business forms pick people with `GET /api/departments/candidates`. It does not require department permissions either, but it does need `users.view` from the users plugin. It lists only the active users the current user can see under `users.view`, returning names and usernames, without counts, unassigned people, department paths or job titles; disabled people and people the user cannot see are neither listed nor found by search.

All other read APIs, such as members, heads, department details and the department tree, still require `department.read` and return 403 `PERMISSION_DENIED` without it.

## Scenarios and examples

The examples below use a contracts collection, `contracts`, as the business collection. The code follows the plugin's public contracts; follow your app's own structure for collection names, file locations and how handlers are written.

### Enable the plugin and place the pages

**Goal and prerequisites**: the HR administrator wants to open the Departments & members page from the app's HR menu, while Job titles stays in System settings. The plugin is registered.

```prompt
We've enabled the Departments plugin. Put Departments & members under the app's HR menu and keep Job titles in System settings.
```

The client plugin option `routes` places each page:

```ts
// client/plugins.ts (excerpt)
import department from '@nocobase/app-plugin-department/client';

export default [
  // ...
  department({
    routes: {
      settings: { pages: ['jobTitles'] },
      menu: { path: '/hr', pages: ['members'] },
    },
  }),
];
```

- `settings` defaults to `true`, which puts both pages in System settings; you can also write `{ pages: [...] }` to place only some of them.
- `menu` is `{ path, parent?, order?, pages }`. The path cannot be `/`, `/settings`, `/me`, `/api` or `/assets`.
- Pages in the menu use separate route names (such as `menuMembers`) and share the same permissions as the pages in System settings; route ids and permissions do not change with the location.

**Done when**: the HR menu has the Departments & members page, **Departments** in System settings only has Job titles, and accounts without the page permission `settings.department` do not see the menu item.

### Enable department-based permissions on business collections

**Goal and prerequisites**: sales managers should only see their own department's contracts. The contracts collection is in the app's main data source and is registered as an authorization resource.

```prompt
Contracts should be managed by department: each contract records the department it belongs to, and roles can be limited to "my department only" or "my department and below".
```

The field name is always `departmentId`, with the same type as department ids (string, length 64), and it is indexed:

```ts
// database/main/migrations/202612200001_add_contract_department.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612200001_add_contract_department',
  async up({ builder }) {
    await builder.alterCollection('contracts', (c) => {
      c.string('departmentId', { length: 64 }).nullable();
      c.index('departmentId');
    });
  },
  async down({ builder }) {
    await builder.dropField('contracts', 'departmentId');
  },
});
```

After the migration runs, an administrator chooses **My departments** or **My departments and subdepartments** for contract operations in [Roles & permissions](../../../manual/foundation/roles-and-permissions.md).

- These two options appear only for collections that are in the main data source, are registered as authorization resources and have a scalar `departmentId` field. Collections without this field do not show them and do not need it.
- Other field names are not supported and there is no field mapping; you do not register business collections with the Departments plugin.
- The resource owner can limit which data scopes are available for its resource, and the Departments plugin follows that rule.
- Before you delete this field or change it into a relation field, update the roles that use department scopes; otherwise requests with a department scope are rejected (403).

**Done when**: the two department scopes appear when you configure the data scope for contracts in a role, and a user limited to **My departments** reading the contract list gets only records whose `departmentId` is one of their departments.

### Backfill existing data

**Goal and prerequisites**: the contracts collection already has records, and the new `departmentId` is empty. Create the departments and add their members in the Departments plugin first, then backfill.

```prompt
We just added a department field to contracts. Fill it in for existing contracts: use the contract owner's primary department, or the creator's primary department when there's no owner. When you're done, tell me how many are still empty.
```

Rules:

1. Contracts with an owner are filled with the owner's primary department; if the owner has no primary department, the field stays empty and the creator is not used instead.
2. Contracts without an owner are filled with the creator's primary department.
3. Contracts that already have a department are left unchanged.
4. Records that are still empty are visible only to the record's owner (through "records I own") and to people who can see all records.

A user's primary department is the `departmentId` field of the users table. The SQL below assumes the contract's owner and creator fields are `ownerId` and `createdById`; adjust table and column names to match your database.

```sql
-- PostgreSQL / SQLite
UPDATE contracts
SET "departmentId" = (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."ownerId")
WHERE "departmentId" IS NULL AND "ownerId" IS NOT NULL;

UPDATE contracts
SET "departmentId" = (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."createdById")
WHERE "departmentId" IS NULL AND "ownerId" IS NULL AND "createdById" IS NOT NULL;
```

```sql
-- MySQL
UPDATE contracts c
JOIN `user` u ON u.id = c.ownerId
SET c.departmentId = u.departmentId
WHERE c.departmentId IS NULL;

UPDATE contracts c
JOIN `user` u ON u.id = c.createdById
SET c.departmentId = u.departmentId
WHERE c.departmentId IS NULL AND c.ownerId IS NULL;
```

```sql
-- SQL Server
UPDATE c SET c.[departmentId] = u.[departmentId]
FROM [contracts] c JOIN [user] u ON u.[id] = c.[ownerId]
WHERE c.[departmentId] IS NULL;

UPDATE c SET c.[departmentId] = u.[departmentId]
FROM [contracts] c JOIN [user] u ON u.[id] = c.[createdById]
WHERE c.[departmentId] IS NULL AND c.[ownerId] IS NULL;
```

Count the records that are still empty before and after the backfill, split into those with and without an owner:

```sql
-- PostgreSQL / SQLite
SELECT ("ownerId" IS NOT NULL) AS has_owner, COUNT(*) FROM contracts
WHERE "departmentId" IS NULL GROUP BY ("ownerId" IS NOT NULL);

-- MySQL
SELECT (ownerId IS NOT NULL) AS has_owner, COUNT(*) FROM contracts
WHERE departmentId IS NULL GROUP BY (ownerId IS NOT NULL);

-- SQL Server
SELECT CASE WHEN [ownerId] IS NULL THEN 0 ELSE 1 END AS has_owner, COUNT(*) FROM [contracts]
WHERE [departmentId] IS NULL GROUP BY CASE WHEN [ownerId] IS NULL THEN 0 ELSE 1 END;
```

To run the backfill automatically when the app is upgraded, write it as a new irreversible migration placed after the migration that adds the field; see [Backfill and transform historical data](../../framework/database/migrations.md#backfill-and-transform-historical-data). The bundled Skill's `backfill.md` gives the migration for all four databases.

**Done when**: spot checks against the table below all match the rules, and the only records still empty after the backfill are those whose owner has no primary department and those with no owner whose creator has no primary department.

| Contract | Department after the backfill |
| --- | --- |
| The owner has a primary department | The owner's primary department |
| No owner | The creator's primary department (empty if the creator has none either) |
| Has an owner, but the owner has no primary department | Still empty; the creator is not used |
| Already had a department | Unchanged |

### Write the department when creating records

**Goal and prerequisites**: when salespeople create a contract, they can pick one of their own departments, the primary department is used when they pick none, and they cannot submit any other department.

```prompt
When someone creates a contract, let them choose its department from the departments they belong to, with their primary department selected by default. They shouldn't be able to choose any other department.
```

**Server**: when no department is submitted, use the creator's primary department; when one is submitted, validate it against a business department source instead of trusting the value from the browser. The built-in sources are `any` (all active departments), `mine` (my departments with active memberships) and `mineAndBelow` (my departments and their subdepartments).

```ts
// Contract creation handler (excerpt)
import {
  departmentQueryServiceToken,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);
const sources = app.container.resolve(departmentSourcesToken);

// actorId: the signed-in user; connection: the transaction connection for this write
let departmentId: string | null = input.departmentId ?? null;
if (departmentId) {
  // A department was submitted: throws DEPARTMENT_NOT_SELECTABLE if it is not one of "my departments", and the code below does not run
  await sources.assertSelectable('mine', actorId, [departmentId], connection);
} else {
  // No department submitted: use the creator's primary department (departmentsOf lists the primary department first); null when they have no membership
  const mine = (await departments.departmentsOf([actorId], { connection }))[actorId] ?? [];
  departmentId = mine[0]?.id ?? null;
}
// Write the contract with departmentId, in the same transaction as the validation
```

`assertSelectable` throws `DEPARTMENT_NOT_SELECTABLE` (400) when the department is outside the selectable range, and the record is not written. When your business needs its own rule, register a new source with `register({ key, resolve(userId, ctx) })`; `resolve` returns an array of selectable department ids or `'all'`, and `register` returns a function that removes the source.

**Frontend**:

```tsx
import { DepartmentSelect } from '@nocobase/app-plugin-department/client';

<DepartmentSelect source="mine" defaultToPrimary value={value} onChange={onChange} />
```

- `defaultToPrimary` fills in the current user's primary department by default; it stays empty when the primary department is outside the source.
- Departments that cannot be selected still appear in the tree to keep the hierarchy, greyed out and marked as outside the selectable range.

**Done when**:

- No department submitted: the contract's department is the creator's primary department, or empty when the creator has no membership.
- A user who only belongs to QA can select only QA in the dropdown; submitting the Sales department's id while bypassing the interface returns 400 `DEPARTMENT_NOT_SELECTABLE` and the contract is not written.

### Filter lists by department

**Goal and prerequisites**: the contract list has a department tree on the left; users pick departments and decide whether to include subdepartments, and the results stay consistent with data scopes.

```prompt
Add a department tree to the left of the contract list. Clicking a department shows only that department's contracts, with an option to include its subdepartments.
```

**Frontend**: the value of `DepartmentFilterTree` is `{ departmentIds, includeDescendants }`, passed as query parameters to the contract list API.

```tsx
import { DepartmentFilterTree } from '@nocobase/app-plugin-department/client';

<DepartmentFilterTree
  variant="sidebar"
  value={filter}
  onChange={setFilter} // { departmentIds: string[]; includeDescendants: boolean }
/>
```

**Server**: generate the filter condition with `departmentFilter`; it applies together with the role's record scope.

```ts
import { departmentScopeServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const scope = app.container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  userId: actorId,
  scope: 'departments',
  departmentIds: query.departmentIds,
  includeDescendants: query.includeDescendants,
});
if (filter === false) {
  // System user: no records can match, so return an empty list without querying
  return { data: [], meta: { total: 0, page: query.page, pageSize: query.pageSize } };
}
// Merge filter with the business filters, then query contracts through ctx.policy() / withPolicy() as usual
```

- `scope` can be `'mine'`, `'mineAndBelow'` or `'departments'`. `'mine'` and `'mineAndBelow'` give the same results as **My departments** and **My departments and subdepartments** in roles.
- The generated condition always applies to the `departmentId` field and is meant for your own collections in the main database.
- It returns `false` for system users; if reading department data fails, it throws instead of falling back to all records.

![DepartmentFilterTree to the left of the contract list, with Quality Assurance selected and Include sub-departments turned off; the list shows only that department's one contract](https://static-docs.nocobase.com/v3/manual/foundation/departments/19-contract-filter-tree.png)

**Done when**: selecting QA with **Include sub-departments** turned off lists only QA's contracts; for the same user, the contracts returned with `scope: 'mineAndBelow'` match what the role returns with **My departments and subdepartments**; and a user with no membership gets an empty list.

### Query people and superiors by department

**Goal and prerequisites**: server-side logic (such as approvals or notifications) needs to find a department's members or heads, or someone's superiors.

```prompt
When a contract is submitted, notify the head of its department. If that department has no head, notify the submitter's immediate superior.
```

The query service is for in-process server calls only and is not exposed to the browser:

```ts
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);

const leaders = await departments.leadersOf([contract.departmentId], { connection });
// { [departmentId]: DepartmentPerson[] }; an empty array when the department has no head, without looking further up

const superiors = await departments.superiorsOf([submitterId], { levels: 1, connection });
// { [userId]: { levels: DepartmentPerson[][], fallback } }
```

| Method | Returns | Purpose |
| --- | --- | --- |
| `membersOf(departmentIds, { includeDescendants?, connection? })` | `DepartmentPerson[]` | Department members, each person once |
| `leadersOf(departmentIds, { connection? })` | `Record<departmentId, DepartmentPerson[]>` | All heads of each department, that department only |
| `departmentsOf(userIds, { connection? })` | `Record<userId, UserDepartment[]>` | Each person's departments, primary first, with `isLeader`, `jobTitle` and `ancestorIds` |
| `superiorsOf(userIds, { levels, type?, fromAssignmentId?, connection? })` | `Record<userId, { levels: DepartmentPerson[][]; fallback }>` | Each person's superiors from level 1 to level N; a level can have several people |
| `departmentsById(ids, { connection? })` | Departments by id; see the bundled Skill for the fields | Get departments by id |

- Every method is read-only and batched. When you pass the caller's transaction `connection`, reads happen in the same transaction and see memberships written earlier in it.
- `DepartmentPerson` is `{ id, name, username, disabled }`. Disabled accounts are still returned, marked `disabled: true`; deleted accounts are not returned.
- Cycles in the data stop the traversal safely, and people already returned are not repeated.

**Picking people by department**: the plugin registers four conditions in the users plugin's people scope service, with stable keys:

| key | Parameters | Result |
| --- | --- | --- |
| `department.members` | `{ departmentIds, includeDescendants? }` | Department members |
| `department.leaders` | `{ departmentIds }` | All heads of the given departments; empty when a department has no head, without looking further up |
| `department.subjectLeaders` | `{}`, needs a subject | The heads of the subject's (such as the initiator's) primary department; empty when the subject has no primary department |
| `department.subjectSuperiors` | `{ level, type? }`, needs a subject | All of the subject's superiors at level `level` (not the levels before it); `type` defaults to `'department'`; empty past the top |

There are two ways to call them, with different permission handling:

- **Over HTTP with `POST /api/users/scopes/resolve`**: the users plugin requires the `view` permission on `users`. Without a subject, it resolves against the signed-in user; a subject that is hidden from the signed-in user or does not exist returns 404, and a visible subject without edit permission returns 403. Results are filtered by the signed-in user's people visibility. No department permission is needed. For the same department and signed-in user, the people resolved by the department members condition match the people listed by the business picker API `/api/departments/candidates`.
- **In process with `userScopeServiceToken.resolve`**: the service does not check the subject. When calling on behalf of a user, the caller must check the subject itself and pass in that user's view policy; results resolved without a policy must not be used directly as a restricted people preview.

A relative condition without a subject throws `USER_SCOPE_SUBJECT_REQUIRED`; a reference to a deleted department throws `USER_SCOPE_REFERENCE_NOT_FOUND`; a `level` that is not a positive integer throws `INVALID_USER_SCOPE_PARAMS`. People scope results exclude disabled accounts; use the query service when you need them.

**Done when**: with no head in QA, `leadersOf` returns an empty array for QA; with two heads in the R&D Center, `superiorsOf(..., { levels: 1 })` for an ordinary R&D Center member returns both of them.

### Embed components and take over pages

**Goal and prerequisites**: put the Departments & members page directly in a custom HR workspace, or make deeper changes to a page or API.

```prompt
Put department and member management right in the HR workspace so people don't have to go to System settings.
```

**Components** (`@nocobase/app-plugin-department/client`):

| Name | Main props | Purpose |
| --- | --- | --- |
| `DepartmentSelect` | `value`, `onChange`, `multiple?`, `source?` (default `'any'`), `defaultToPrimary?`, `disabled?`, `placeholder?` | Pick departments in business forms |
| `DepartmentFilterTree` | `value: { departmentIds, includeDescendants }`, `onChange`, `source?`, `variant?: 'sidebar' \| 'bar'` | Filter lists by department |
| `DepartmentPeoplePicker` | `value: string[]`, `onChange`, `disabledUserIds?` (id → reason), `multiple?`, `data?: 'business' \| 'management'` (default `'business'`) | Pick people by department. By default it reads `/api/departments/candidates` and only needs `users.view`; with `'management'` it reads department management data, needs `department.read`, and shows counts, unassigned people and disabled people |
| `DepartmentName` | `id`, `mode?: 'name' \| 'path'` | Show a department's name or path by id; deleted departments are marked as deleted; requests in the same render cycle are batched |
| `useMyDepartments()` | Returns `{ data, loading }` | The current user's departments, primary first |

![The people picker on the department management page (`data='management'`): browse by Everyone, Unassigned and the department tree; people passed in disabledUserIds are greyed out with the reason (here, Already in this department); the selected people are summarized at the bottom](https://static-docs.nocobase.com/v3/manual/foundation/departments/10-choose-people.png)

![The default business people picker (`data='business'`) in the contract form, "Choose reviewers": on the left, Everyone without counts and the department tree, with no Unassigned; at the top right, Select all 20; Alex Chen and Daniel Kim are checked](https://static-docs.nocobase.com/v3/manual/foundation/departments/20-business-people-picker.png)

**Embedded pages**: `DepartmentMembersPage` and `DepartmentJobTitlesPage` take no props. They check `department.read` / `manage` internally and show a no-access state when the user lacks permission.

```tsx
import { DepartmentMembersPage, DepartmentJobTitlesPage } from '@nocobase/app-plugin-department/client';

export function HrMembersTab() {
  return <DepartmentMembersPage />;
}

export function HrJobTitlesTab() {
  return <DepartmentJobTitlesPage />;
}
```

**Client extensions**: `departmentClientExtensionsToken` provides two extension points, each returning a removal function:

- `memberListActions.add({ key, order, render })`: adds buttons and panels at the top right of the member list;
- `memberEditorSections.add({ key, order, Section })`: adds a section to the member editor panel; `Section` receives the draft memberships and `onChange(extensionValue)`.

**Take over**: when you need deep changes to a page or API, use eject to copy the unit into your app:

```bash
pnpm nocobase plugin eject department --list
```

The list shows every page and API unit. After a takeover, the copy in your app responds at the original URL; the copy is not upgraded with the plugin, so you merge upstream changes yourself. The plugin provides no UI Library Registry entries.

**Done when**: the workspace's two tabs show the full department and member management and the job title management respectively, and accounts with only `department.read` see them read-only.

### Import departments and members through the API (Enterprise)

Data import is provided by the Enterprise plugin `@nocobase/app-plugin-department-pro`, with APIs under `/api/departmentPro`; see [Org chart and reporting](org-chart-and-reporting.md#editions-and-prerequisites) to enable it. For importing in the interface, see [Organization](../../../manual/foundation/organization.md); the import APIs' operationIds and error codes are listed under [API and error handling in Org chart and reporting](org-chart-and-reporting.md#api-and-error-handling).

**Goal and prerequisites**: the HR system syncs newly formed departments and people every month. The accounts already exist in user management; the caller holds `department.manage` and can use a restricted API key granted only that action.

```prompt
Our HR system exports new departments and people every month. Set up a sync for it: check the data first and list any problems, and only import when everything passes.
```

Validate first, then run. Both APIs take the same request body:

```http
POST /api/departmentPro/imports/validate
Content-Type: application/json
x-api-key: <restricted API key>

{
  "departments": [
    { "row": 3, "path": "R&D Center/Data Platform" },
    { "row": 4, "path": "R&D Center/Data Platform/Data Governance" }
  ],
  "members": [
    { "row": 3, "username": "member0318", "path": "R&D Center/Data Platform", "kind": "secondary", "head": "yes" },
    { "row": 4, "username": "member1207", "name": "Member 1207", "path": "R&D Center/Data Platform/Data Governance", "jobTitle": "Backend Engineer", "kind": "primary", "startedOn": "2026-12-01" }
  ]
}
```

- `row` is the row number in the source file, used to report problems. In a file filled from the template, row 1 holds the column names, row 2 the instructions, and data starts at row 3.
- `path` starts from the top-level department, separated by `/`.
- `kind` is `primary` (primary department) or `secondary` (concurrent post); `head` is `yes`, `no` or omitted (unchanged); `startedOn` is a date. The caller must map human-readable column values in Excel (such as "Primary" or "yes") to these enums first.
- At most 2,000 departments and 20,000 member rows per call; more returns 400 `IMPORT_LIMIT_EXCEEDED`. The request body is limited to 10 MB; larger returns 413 `BODY_TOO_LARGE`.

The validate API writes nothing and returns:

```json
{
  "data": {
    "valid": true,
    "issues": [],
    "warnings": [],
    "issueCountBySheet": { "departments": 0, "members": 0 },
    "skippedCount": 0,
    "summary": {
      "newDepartments": 2, "newJobTitles": [], "joins": 2,
      "primaryChanges": 1, "leaderChanges": 0, "jobTitleChanges": 0, "startChanges": 0, "unchanged": 0
    }
  }
}
```

How each count in `summary` is defined follows the actual response; the numbers in the example are only illustrative. Each item in `warnings` is `{ sheet, row, code, params }` and lists reminders that do not block the import, such as automatically added job titles or a name that does not match the username; see the bundled Skill for the exact `code` values.

When `valid` is `true`, call `POST /api/departmentPro/imports` with the same request body. On success it returns `{ data: { summary } }`, and the import takes effect immediately.

Where to read import problems depends on the stage:

| Stage | Where the problems are | What to do |
| --- | --- | --- |
| Validate API | `data.valid` is `false` in a 200 response, and the problems are in `data.issues`; a reporting loop that the import would create is also one of them, with `code` `REPORTING_CYCLE` and the chain in `params` | Fix the source data by `sheet`, `row` and `column`, then validate again |
| Run API | When revalidation inside the write lock fails, it returns 400 `IMPORT_INVALID` with the problems in `metadata.issues` (the first 1,000, plus the total), in the same structure as `data.issues`; no data is written | Usually someone changed the data after validation; fix the problems and start again from the validate API |

The import never returns the `REPORTING_CYCLE` error of ordinary saves (`metadata.chain`); that error belongs to save APIs such as editing a member or a department's information; see [API and error handling](#api-and-error-handling).

Each item in `issues` is `{ sheet, row, column, value, code, params }`, and `code` includes `REQUIRED`, `USER_NOT_FOUND`, `USER_NOT_ELIGIBLE`, `PATH_INVALID`, `PATH_DUPLICATED`, `PARENT_NOT_FOUND`, `DEPARTMENT_NOT_FOUND`, `DUPLICATE_ROW`, `KIND_INVALID`, `MULTIPLE_PRIMARY`, `JOB_TITLE_NAME_INVALID`, `JOB_TITLE_DISABLED`, `HEAD_INVALID`, `DATE_INVALID`, `PARENT_ROW_INVALID` and `REPORTING_CYCLE`. The error table in the interface maps one-to-one to these fields:

![The error table in the import panel: the Sheet, Row, Column, Content and Problem columns correspond to the issues fields returned by the validate API](https://static-docs.nocobase.com/v3/manual/foundation/departments-pro/03-import-errors.png)

**Done when**: with problems, the validate API returns `valid: false` and the problem list, and the data is unchanged; after the fixes, running the import adds the new departments to the department tree, and `summary` matches the validation.

## Key principles and implementation

### Data model and primary departments

| Table | Key points |
| --- | --- |
| `departments` | The department tree. An empty `parentId` means a top-level department. Deletion only marks the row (`deletedAt`) and records where existing records went, `recordsDisposition` (`transfer` / `archive`), and the receiving department `recordsTransferredToId` |
| `departmentJobTitles` | The global job title library; names are unique, and `enabled` means enabled |
| `departmentAssignments` | Memberships: `userId`, `departmentId`, `jobTitleId`, `isPrimary`, `isLeader`, `startedAt`, `endedAt`. An empty `endedAt` means active; when someone leaves a department, the membership is kept as ended |

Rules:

- A person has at most one active membership in the same department, and anyone with active memberships has exactly one primary department.
- The users table's `departmentId` is the id of the person's primary department, empty when they have no membership. The Departments plugin updates it in the same transaction as every write; the users plugin's account and profile APIs do not accept this field (submitting it returns 400 `INVALID_INPUT`).
- When an account is deleted, the plugin ends all of that person's memberships (including head roles) and clears the primary department inside the deletion transaction.
- Every write is validated and committed under the same write lock and transaction, so concurrent changes to the same person run one after another.

After an external system bulk-syncs users, you can recompute every user's primary department from their active primary memberships:

```bash
pnpm nocobase department users sync-primary
```

The command returns the number of people changed. It maps to the API `POST /api/departments/users/syncPrimaryDepartments` and requires `department.manage`.

### How data scopes are computed and invalidated

Modeled on the permissions plugin's built-in "records I own", the plugin registers two record scopes: `department.myDepartment` (My departments) and `department.myDepartmentAndBelow` (My departments and subdepartments). They apply to all collections (`collections: ['*']`) and require the field `departmentId` (`requiredFields: ['departmentId']`). The permissions plugin lists the two options based on each collection's actual fields.

On every permission check:

1. **Recheck the field**: if the collection has a data source prefix, is not in the main database, does not exist, has no `departmentId`, or `departmentId` is a relation field, the scope throws and the permissions plugin rejects the request (403); other scopes on the same action do not widen the result either.
2. **Compute by credential**: scopes apply only to users. A person's own session and a personal API key linked to that person are computed as that person, and the key's own action, record and data limits narrow the result further; users with no membership get an empty result. System keys never get records from department scopes: when the role has only department scopes, the request is rejected (403) and no data is written; when records are also granted separately, only what both the role and the key allow is accessible. Under the framework rules, service accounts cannot sign in and never form a session.
3. **Find visible departments**: the set of visible departments comes from the active memberships at that moment. Multiple departments are combined; "and subdepartments" adds every active subdepartment; departments reassigned on deletion count toward the receiving department, and archived departments never count.
4. **Return the result**: an empty set means no match (with only department scopes, reads return an empty list and writes match nothing; this is not an error). A read failure throws instead of falling back to all records. More than 20,000 visible departments rejects the request (403) rather than truncating.

| Credential | Result of reading contracts with only department scopes |
| --- | --- |
| The person's own session | Computed from that person's memberships |
| The person's personal API key | Same as the person, intersected with the key's own limits |
| A user with no membership (session or personal API key) | 200 with an empty list; other separately granted records are returned as usual |
| System key | 403; no data is written |

The server does not cache scope results across requests, so after you change departments, members or heads, the next request uses the new scope, on every app instance alike. After a write commits, the plugin publishes `permissions-changed` and open pages refresh their client permission cache; nothing is published when a write rolls back.

### How department superiors are resolved

`superiorsOf` and the people scope `department.subjectSuperiors` resolve department superiors with these rules:

1. Start from the person's primary membership by default; `fromAssignmentId` can start from a concurrent membership instead.
2. If the person is not a head of that department, the candidate department is that department; if they are a head, the candidate is the parent department.
3. If the candidate department has heads (other than the person), they are the superiors at this level; if not, move up to the next parent department; when there is no department above, the top is reached and the result is empty.
4. Level N+1 repeats these rules for each level-N superior, starting from that superior's primary department; people already returned are not repeated.

In the return value `{ levels, fallback }`, `levels[i]` holds the people at level i+1 (possibly several). `type` can be `'department'` or `'direct'`: with only the Community edition installed there are no direct superiors, so `type: 'direct'` resolves department superiors and returns `fallback: 'directSourceUnavailable'`. For direct superior rules, see [Org chart and reporting](org-chart-and-reporting.md#how-direct-and-department-superiors-are-resolved).

Any write that changes department superiors (setting a head, changing a primary department, changing a parent department, adding members, or moving members when deleting a department) is rejected if it would create a cycle in the superior relationships, returning `REPORTING_CYCLE` with the cycle chain.

### Import validation and transactions (Enterprise)

- **Where parsing happens**: both the template and the file with errors marked are generated in the browser; the browser parses the `.xlsx` and submits only JSON, and the server does not store the uploaded file.
- **Departments sheet**: paths are matched segment by segment against active departments from the top level down; existing paths are reused as they are, and a missing last segment is created. A parent that neither exists nor appears in the departments sheet reports `PARENT_NOT_FOUND`.
- **Member rows**: the department must already exist or be created by the departments sheet; member rows never create departments implicitly.
- **Only creates and adds**: it never renames, moves or deletes departments and never ends a membership. When the person already has a membership in the same department, the job title and start date are updated only when filled in; head `yes` sets, `no` clears, and omitted leaves it unchanged; the primary department moves to the department given in the file, and the former primary becomes a concurrent post.
- **Job titles**: missing ones are created and enabled automatically and listed as warnings; disabled ones report `JOB_TITLE_DISABLED`.
- **Overall check**: once every row passes, the changes are applied to a draft and compared with the data before the import; only problems introduced by this import (reporting loops, primary department rules) block it, and problems already in the data do not.
- **Writing**: a single transaction writes in batches, and any failed step rolls back the whole import. The primary department field is updated with it, and the permission refresh is published after the commit.

### API and error handling

The Community edition APIs are all under `/api/departments`. `R` = `department.read`, `M` = `department.manage`, `Sign-in` = only requires a signed-in user:

| Method | Path | operationId | Permission | Purpose |
| --- | --- | --- | --- | --- |
| GET | `/api/departments/tree` | `departmentGetTree` | R | Department tree, deduplicated counts including subdepartments, heads, three-part counts |
| GET | `/api/departments/search` | `departmentSearchDirectory` | R | Search departments and people |
| GET | `/api/departments/members` | `departmentListMembers` | R | Member list (paginated by person, with membership rows) |
| GET | `/api/departments/users/{userId}` | `departmentGetMember` | R | A person's active memberships |
| GET | `/api/departments/people` | `departmentListPeople` | R | People candidates for the department management page, including disabled people |
| GET | `/api/departments/{departmentId}` | `departmentGetDepartment` | R | Department information |
| GET | `/api/departments/job-titles` | `departmentListJobTitles` | R | Job title list |
| GET | `/api/departments/me` | `departmentGetMyDepartments` | Sign-in | The current user's departments |
| GET | `/api/departments/options` | `departmentListDepartmentOptions` | Sign-in | Selectable departments under a business department source |
| GET | `/api/departments/names` | `departmentListDepartmentNames` | Sign-in | Names and paths by id |
| GET | `/api/departments/candidates` | `departmentListPeopleCandidates` | Sign-in + `users.view` | People candidates for business forms |
| POST | `/api/departments` | `departmentCreateDepartment` | M | Add a department |
| PATCH | `/api/departments/{departmentId}` | `departmentUpdateDepartment` | M | Change the name, parent or heads |
| POST | `/api/departments/{departmentId}/remove` | `departmentRemoveDepartment` | M | Delete a department |
| POST | `/api/departments/{departmentId}/addMembers` | `departmentAddMembers` | M | Add members in bulk |
| POST | `/api/departments/users/{userId}/replaceAssignments` | `departmentReplaceAssignments` | M | Replace all of a person's memberships |
| POST | `/api/departments/job-titles` | `departmentCreateJobTitle` | M | Add a job title |
| PATCH | `/api/departments/job-titles/{jobTitleId}` | `departmentUpdateJobTitle` | M | Rename, enable or disable |
| DELETE | `/api/departments/job-titles/{jobTitleId}` | `departmentDeleteJobTitle` | M | Delete an unused job title |
| POST | `/api/departments/users/syncPrimaryDepartments` | `departmentSyncPrimaryDepartments` | M | Recompute every user from primary memberships |

General conventions:

- Lists return `{ data, meta: { total, page, pageSize } }`; creation returns 201 and deletion 204; IDs are strings and times are RFC 3339.
- The APIs accept sessions and `x-api-key`. Authentication comes first, then the permission check, then input validation: an unauthorized request with invalid input returns 403, not 400.
- APIs that declare a CLI command can be called with `department …` commands.
- Run credentials can call only read APIs, and the result is the intersection of the actions granted to the Agent and the initiator's own actual permissions; if either side lacks `department.read`, the call is rejected (403). Calling a write API or a sign-in API with a Run credential returns 403 `CREDENTIAL_NOT_ACCEPTED` and writes no data.
- System keys issued over HTTP cannot select the My departments or My departments and subdepartments data scopes; such issue requests are rejected. For what system key requests return, see [How data scopes are computed and invalidated](#how-data-scopes-are-computed-and-invalidated).

**Sign-in API example**: a business form gets the current user's departments, with only that person's own membership attributes.

```http
GET /api/departments/me
```

```json
{
  "data": [
    { "id": "d_platform", "name": "Platform Engineering", "path": "R&D Center/Platform Engineering", "isPrimary": true, "isLeader": false, "jobTitleName": "Backend Engineer" },
    { "id": "d_qa", "name": "Quality Assurance", "path": "R&D Center/Quality Assurance", "isPrimary": false, "isLeader": false, "jobTitleName": "QA Engineer" }
  ]
}
```

**Management read API example**: get a person's memberships; requires `department.read`.

```http
GET /api/departments/users/u_1024
```

```json
{
  "data": {
    "user": { "id": "u_1024", "name": "Member 1024", "username": "member1024", "disabled": false },
    "assignments": [
      { "departmentId": "d_platform", "jobTitleId": "jt_backend", "isPrimary": true, "isLeader": false },
      { "departmentId": "d_qa", "jobTitleId": "jt_tester", "isPrimary": false, "isLeader": false }
    ],
    "extensions": {}
  }
}
```

**Write API example**: delete the HR department; members move to the Administrative Center by default, one person leaves the organization, and existing records are transferred to the Administrative Center.

```http
POST /api/departments/d_hr/remove
Content-Type: application/json

{
  "members": {
    "default": { "departmentId": "d_admin_center" },
    "groups": [{ "to": "leave", "assignmentIds": ["a_hr_0007"] }],
    "expected": { "count": 3, "version": "<membersVersion returned by the department information when the panel was opened>" }
  },
  "records": { "mode": "transfer", "departmentId": "d_admin_center" }
}
```

Success returns 204. `expected` comes from `memberCount` and `membersVersion` in `GET /api/departments/{departmentId}`; if the members changed by the time you submit, it returns 409 `MEMBERS_CHANGED` and leaves the data unchanged, so read again and resubmit.

Common errors:

| Status | reason | When | What to do |
| --- | --- | --- | --- |
| 400 | `INVALID_INPUT` | Input validation failed or an unknown field | Fix the request according to `message` |
| 401 | — | Not signed in, or the credential is invalid or expired | Sign in again or use a valid credential |
| 403 | `CREDENTIAL_NOT_ACCEPTED` | A Run credential called a write API or a sign-in API | Use your own session or personal API key |
| 403 | `AUTHORIZATION_DENIED` | Missing `department.read` / `manage`; `error.status` is `PERMISSION_DENIED` | Grant the permission to the role |
| 404 | `NOT_FOUND` | The department, job title or person in the URL does not exist or was deleted | Refresh the data |
| 400 | `REFERENCED_RESOURCE_NOT_FOUND` | A department, job title or person referenced in the body does not exist | Check the ids |
| 409 | `DEPARTMENT_NAME_TAKEN` / `JOB_TITLE_NAME_TAKEN` | Duplicate department name under the same parent / duplicate job title name | Use another name |
| 400 | `DEPARTMENT_NAME_INVALID` | The department name contains `/` | Remove the `/` |
| 400 | `DEPARTMENT_HAS_CHILDREN` | Deleting a department that has subdepartments | Move or delete the subdepartments first |
| 400 | `DEPARTMENT_PARENT_INVALID` | The parent is set to the department itself or one of its subdepartments | Choose another parent |
| 400 | `ASSIGNMENT_DUPLICATED` | Two memberships for the same person in the same department | Remove the duplicate |
| 400 | `PRIMARY_DEPARTMENT_REQUIRED` | The person has memberships but not exactly one primary department | Choose one primary department |
| 400 | `JOB_TITLE_DISABLED` / `JOB_TITLE_IN_USE` | A new membership uses a disabled job title / deleting a job title that has been used | Choose another job title / disable it instead |
| 400 | `USER_NOT_ELIGIBLE` | A system user or a deleted account | Choose users only |
| 400 | `MEMBER_DISPOSITION_REQUIRED` | Some members have no destination when deleting a department; `metadata.count` is the number of people | Set a default destination or complete the groups |
| 400 | `REPORTING_CYCLE` | The write would create a reporting loop; `code` is `FAILED_PRECONDITION` and `metadata.chain` is the cycle chain | Adjust along the chain |
| 400 | `DEPARTMENT_NOT_SELECTABLE` | The submitted department is outside the business source | Submit only selectable departments |
| 409 | `MEMBERS_CHANGED` | The members changed while deleting a department | Read again and resubmit |
| 409 | `LOCK_TIMEOUT` | Someone else is changing departments and waiting for the write lock timed out | Try again later |
| 413 | `BODY_TOO_LARGE` | The request body is too large | Make the request smaller |

## AI development constraints and verification

### Skills and contracts to read

Before an Agent integrates the Departments plugin, have it read the bundled Skill `nocobase-app-plugin-department`, and the files in its `references/` that match the task:

| File | Contents |
| --- | --- |
| `business-department-field.md` | The business collection's `departmentId` field and index migration |
| `backfill.md` | Backfill SQL, migrations and check queries for four databases |
| `create-records.md` | Defaulting new records to the primary department, and `assertSelectable` |
| `authorize-by-department.md` | Department scopes in roles and field invalidation |
| `filter-lists.md` | `DepartmentFilterTree` and `departmentFilter` |
| `primary-department.md` | The users' primary department field and `sync-primary` |
| `pages-and-menu.md` | Routes, menus, embedding and takeover |
| `approval-queries.md` | Calling contracts for the query tokens and people scopes |

People scope keys, service token names, route ids and operationIds are stable contracts. After upgrading the plugin, have the Agent read the Skill again and check whether the contracts you use have changed.

### Boundaries to preserve

- Call the query service only on the server; do not wrap it in an API that returns members, heads or superior chains directly to the browser.
- Write APIs must validate the submitted department with `assertSelectable`; restricting the frontend dropdown is not enough.
- The business collection field is always named `departmentId`; do not use another name or a mapping.
- List filters apply together with data scopes; department filter results must not bypass a role's record scope or people visibility.
- Do not modify the permissions, users or approval plugins; get what you need through the public contracts above.

### Verification

```prompt
Check the department permissions on contracts: can people who are only in QA see and choose only QA's contracts, and do people without a department see nothing at all?
```

Check the following results in proportion to the change; for how to organize the tests, see [Testing](../../developing-apps/testing-and-acceptance.md):

- For the same user, the contracts filtered by `departmentFilter({ userId, scope: 'mineAndBelow' })` match the role's results with **My departments and subdepartments**.
- Submitting a department outside the source while bypassing the interface returns 400 `DEPARTMENT_NOT_SELECTABLE` and writes nothing.
- A user with no membership reads an empty list when there are only department scopes, not an error.
- After the contracts collection's `departmentId` is deleted or broken, reads and writes with a department scope both return 403.
- People scopes resolve correctly against the subject. Without a subject, `POST /api/users/scopes/resolve` resolves against the signed-in user, and relative conditions called in process through `userScopeServiceToken.resolve` throw `USER_SCOPE_SUBJECT_REQUIRED`.
- A business user without `department.read` can choose departments in forms and see department names, and `/api/departments/me` returns only their own memberships; calling the department tree, members or department details APIs directly returns 403.
- A business user with `users.view` but no `department.read` can pick people in forms with `DepartmentPeoplePicker`; the list contains only active users they can see, disabled people and people they cannot see are not found by search, and they still cannot open the department management page.

These are the acceptance requirements after integration. Have the Agent report the actual changes, the checks it ran and what remains unverified; for the general process, see [Refine and continue developing](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing).
