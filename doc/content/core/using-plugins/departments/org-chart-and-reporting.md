---
title: Org chart and reporting
description: "Integrate the Enterprise departments plugin: how it plugs into the Community edition's extension points, placing the org chart and reporting pages, querying direct superiors and reporting chains with fallback, handling paused direct superiors, reading and exporting the change log, and planning upgrades, downgrades and re-enabling."
minimumEdition: enterprise
---

## Capabilities

### Editions and prerequisites

- **Edition and package**: NocoBase 3 Enterprise edition, which requires an Enterprise license, package `@nocobase/app-plugin-department-pro`. The plugin is not preinstalled, and the Enterprise template does not register it automatically: register it in your app's client and server plugin lists and run the migrations, as described in [Manage plugins](../../developing-apps/manage-plugins.md).
- **Depends on the Community edition**: the Community edition `@nocobase/app-plugin-department` must be registered and enabled. The Enterprise template builds on the default template, so apps created from it already include the Community edition; an existing or custom app that is missing it must add it first. Its pages, data scopes, query service, components and APIs are covered in [Departments and members](members.md); this article only covers what the Enterprise edition adds.
- **Permissions unchanged**: the Enterprise edition adds no permission resources, actions, data scopes or people-scope types. The org chart, reporting relationships and the conflict list fall under `department.read`; import, direct superiors, revalidation and the change log (list and export) fall under `department.manage`.
- **Users and system users**: as in the Community edition, a "user" is an account that represents a specific person; service accounts, system API keys and similar are called system users. See the definition in [Departments and members](members.md#editions-and-prerequisites).
- **UI operations**: for the administrator's steps, see the [Org chart and reporting user guide](../../../manual/foundation/departments/org-chart-and-reporting.md).

### How the Enterprise edition extends the Community edition

The Enterprise edition plugs in only through extension points exported by the Community edition. It does not change the Community edition's tables, data scope keys, route ids or APIs:

| Capability | What the Enterprise edition provides | How it plugs in |
| --- | --- | --- |
| Direct superiors | A new table `departmentDirectSuperiors` (person to person, ordered, can be paused) | On the server, `departmentExtensionsToken.superiorEdges` registers `direct` as a superior-edge source |
| Reporting line section when editing a member | Department superior (read-only) and direct superiors | On the client, `memberEditorSections`; on the server, a `memberEditor` extension section, written in the same transaction as the Community edition's save API |
| Data import | An import button on the member list that opens the **Import from Excel** panel; import validation and execution APIs, see [Import departments and members through the API](members.md#import-departments-and-members-through-the-api-enterprise) | On the client, `memberListActions`; the panel is mounted under the generic child route of the Community edition's member page |
| Account deletion | Removes direct-superior entries that point to the deleted account | On the server, `onUserRemoved` |
| Org chart, reporting | Two pages appended to the Community edition's **Departments** settings group | Client routes that disappear when the plugin is unregistered on downgrade |
| Change log | A new table `departmentChangeLogs` that records changes to departments, members, heads, job titles, direct superiors and imports; the **Change log** page and CSV export | The server receives the Community edition's directory change notifications and writes the entries in the same transaction; the page is the third client route, the settings page reuses the **Departments & members** page permission, and the page itself also requires `department.manage` |
| Write consistency | Direct-superior writes and cycle checks | On the server, `mutate`, sharing the write lock and transaction with the Community edition |

Because all of this is registered on extension points, disabling the Enterprise edition removes these buttons, sections, pages and the superior-edge source together, and the Community edition keeps working as usual.

## Scenarios and examples

### Enable the Enterprise edition and place the pages

**Goal and prerequisites**: the Community edition is enabled and the HR menu already has the departments and members page; now add the org chart.

```prompt
We've upgraded to the Enterprise edition. Add an org chart under the HR menu, and keep the reporting page in System settings.
```

```ts
// client/plugins.ts (excerpt)
import department from '@nocobase/app-plugin-department/client';
import departmentPro from '@nocobase/app-plugin-department-pro/client';

export default [
  // ...
  department({ routes: { settings: { pages: ['positions'] }, menu: { path: '/hr', pages: ['members'] } } }),
  departmentPro({
    routes: {
      settings: { pages: ['reporting'] },
      menu: { path: '/hr', pages: ['chart'] },
    },
  }),
];
```

| Page | Route name (id prefix `@nocobase/app-plugin-department-pro:`) | Default path |
| --- | --- | --- |
| Org chart | `chart`, menu copy `menuChart` | `/settings/department/chart` |
| Reporting | `reporting`, menu copy `menuReporting` | `/settings/department/reporting` |

The root node of the org chart uses the app's display name (`displayName` in the app's `package.json`, exposed through the public config `app.displayName`); when it is not set, a generic org chart label is shown.

Both pages use the page permission `settings.department`, the same as the Community edition, so roles that are already configured need no change after the upgrade. You can also embed them in custom pages:

```tsx
import { OrgChartPage, ReportingPage } from '@nocobase/app-plugin-department-pro/client';

export function OrgChartTab() {
  return <OrgChartPage />;
}

export function MemberReportingTab({ userId }: { userId: string }) {
  return <ReportingPage userId={userId} />;
}
```

The Enterprise edition's pages and APIs can likewise be listed and taken over with `pnpm nocobase plugin eject department-pro --list`.

**Done when**: the org chart appears under the HR menu; after you remove the Enterprise edition from the client and server plugin lists, this menu item and the tab disappear and leave no broken links.

### Query direct superiors

**Goal and prerequisites**: server-side logic such as approvals or notifications needs "the direct superior, or the department superior if there is none".

```prompt
Expense claims should go to the employee's direct superior for approval first. If someone has no direct superior, send it to their department superior.
```

Use the Community edition's query service with `type: 'direct'`:

```ts
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);
const result = await departments.superiorsOf([applicantId], { levels: 1, type: 'direct', connection });
const { levels, fallback } = result[applicantId];
```

| `fallback` | Meaning |
| --- | --- |
| `null` | Resolved by direct superiors |
| `'noDirectSuperior'` | The Enterprise edition is enabled, but this person has no direct superior, so the department superior is used; this is normal |
| `'directSourceUnavailable'` | The Enterprise edition is not enabled, so everyone is resolved by department superiors |

The people scope `department.subjectSuperiors` with `{ level, type: 'direct' }` falls back level by level with the same rule, so your code does not need to know whether the Enterprise edition is enabled.

**Done when**: A, whose direct superior is B, gets B at level 1 with `fallback: null`; C, who has no direct superior, gets the department superior with `fallback: 'noDirectSuperior'`; after the Enterprise edition is disabled, both get their department superiors with `fallback: 'directSourceUnavailable'`.

### Read someone's reporting chain

**Goal and prerequisites**: you need to show someone's full upward reporting relationships in another system, or have an Agent check them read-only. The caller has `department.read`.

```prompt
Show me the reporting chain above the quality inspector member1042: how many levels there are and who is in it.
```

```http
GET /api/departmentPro/users/u_1042/reportingChain
```

```json
{
  "data": {
    "subjectId": "u_1042",
    "nodes": [
      { "id": "u_1042", "name": "Member 1042", "username": "member1042", "disabled": false, "positionName": "Quality Inspector", "departmentName": "Plant Operations", "isLeader": false, "level": 0, "isDirectSuperior": false },
      { "id": "u_0311", "name": "Member 0311", "username": "member0311", "disabled": false, "positionName": "Plant Manager", "departmentName": "Plant Operations", "isLeader": true, "level": 1, "isDirectSuperior": false },
      { "id": "u_0207", "name": "Member 0207", "username": "member0207", "disabled": false, "positionName": "Quality Manager", "departmentName": "Quality Assurance", "isLeader": true, "level": 1, "isDirectSuperior": true }
    ],
    "edges": [
      { "from": "u_1042", "to": "u_0311", "kind": "department" },
      { "from": "u_1042", "to": "u_0207", "kind": "direct" }
    ],
    "stats": { "levels": 3, "people": 5, "dashed": 3 },
    "brokenEdges": 0
  }
}
```

(`nodes` and `edges` show only the first few items.)

- For each person, both the department superior and the direct superiors form the level above, and the direct superiors' own superiors are traced all the way to the top.
- `edges` point from the subordinate (`from`) to the superior (`to`); `kind` is `department` (solid line) or `direct` (dashed line).
- `level` is the length of the longest path from the person, so a superior is always above their subordinates; `stats.people` excludes the person themselves, and `stats.dashed` is the number of direct-superior edges.
- The result is not paginated or truncated, and `stats` is computed over the full graph. If the data contains a cycle, the edges that would close it are dropped and counted in `brokenEdges`; the person always stays at the bottom.
- No data scope filtering is applied; a nonexistent account returns 404.
- You can also call it from the command line or with Run credentials. With Run credentials, the result is the intersection of the actions granted to the Agent and the initiating person's own permissions; if either lacks `department.read`, the call is refused (403).

![Alice Wood's reporting chart: the toolbar "3 levels up · 3 people · 2 dashed lines" corresponds to the stats returned by the API](/assets/manual/foundation/departments-pro/13-reporting-chart.png)

**Done when**: the returned `stats` match the numbers on the page's toolbar, and `nodes` contains every card in the chart.

### Handle paused direct superiors

**Goal and prerequisites**: while the Enterprise edition was disabled, someone changed heads or primary departments; after re-enabling, some direct superiors are paused and need to be found and handled.

```prompt
After we re-enabled the Enterprise edition, the departments page says some direct superiors were paused. List who is affected and why, and I'll decide how to fix them.
```

```http
GET /api/departmentPro/directSuperiors/conflicts?page=1&pageSize=20
```

Each item in the returned list has a `kind`:

- `suspendedDirect`: a paused direct superior, with `userId`, `userName`, `superiorId`, `superiorName`, `suspendedAt` and the cycle chain `chain`;
- `departmentCycle`: a cycle formed by the department head relationships themselves, with only `chain`.

`chain` is computed from the current data in real time. To resolve:

1. If the relationship is no longer needed: remove it when editing the paused person and save.
2. If the relationship should stay: first follow `chain` to change someone's primary department or head status on the cycle and save; then edit the paused person, keep this direct superior and save (it is still included in `extensions.direct` of the Community edition's save API). Saving revalidates against the new data: if it no longer forms a cycle it takes effect again; if it still does, the API returns 400 `REPORTING_CYCLE` with `metadata.chain`. If you only change other people and do not come back to save, the relationship is not restored.
3. For a cycle among department heads (`departmentCycle`): change the primary department or head status of someone on the cycle.
4. After fixing, you can call `POST /api/departmentPro/directSuperiors/revalidate` (request body `{}`, requires `manage`) to reconcile once more. It only adds pauses and never restores a paused direct superior. It returns:

```json
{ "data": { "removed": 0, "suspended": 0, "departmentCycles": 0 } }
```

**Done when**: the conflict list is empty, `data.departmentCycles` returned by `revalidate` is 0, and the banner at the top of the departments and members page is gone.

### Read and export the change log

**Goal and prerequisites**: you need to look up changes to the department directory by operator, date or type, or have an Agent verify a particular change read-only. The caller has `department.manage`. For the UI, see [View the change log](../../../manual/foundation/departments/org-chart-and-reporting.md#view-the-change-log).

```prompt
What job title changes were made between December 17 and 18, and who made them?
```

```http
GET /api/departmentPro/changeLogs?dateFrom=2026-12-17&dateTo=2026-12-18&opType=job&page=1&pageSize=20
```

```json
{
  "data": [
    {
      "id": "…",
      "version": "1287",
      "seq": 1,
      "occurredAt": "2026-12-18T20:30:00.000Z",
      "type": "job",
      "action": "job.rename",
      "actor": { "id": "u_morgan", "name": "Morgan Hayes", "username": "morgan.hayes" },
      "subjectId": "pos_marketing",
      "details": {
        "v": 1,
        "position": { "id": "pos_marketing", "name": "Marketing Specialist" },
        "from": "Growth Marketing Specialist",
        "to": "Marketing Specialist"
      }
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 2, "asOf": "1290", "timeZone": "America/New_York", "today": "2026-12-20" }
}
```

(IDs and version numbers are illustrative; `data` shows only one item, and `meta` omits `typeCounts` and `hasAny`.)

- Newest entries come first. Entries produced by the same write share a `version`, and `seq` counts down from the number of entries to 1, so a single entry has 1. `type` is one of `dept`, `member`, `head`, `job`, `reporting`, `import`, and `action` is the specific action prefixed with its type, such as `job.rename`. `job` and `job.*` are the values in the API and storage and do not change with the UI text; in the UI and the export file this type is shown as Job Title in English and 职位 in Chinese. `details` records the change according to `action`; names, department paths and job title names are the values at the time of the change.
- `operator` matches the operator's name or username in the entry, case-insensitively; `operatorId` returns only one account's entries and takes precedence over `operator`; entries from automatic system corrections use `system`. Get account candidates from `GET /api/departmentPro/changeLogOperators?q=…`; deleted accounts carry `current: false`.
- `dateFrom` and `dateTo` are `YYYY-MM-DD`, inclusive at both ends, and are evaluated in the server time zone `meta.timeZone`; `opType` can be repeated or comma-separated.
- The `meta.asOf` returned with the first page pins the snapshot for this read; pass it back unchanged for later pages, so entries committed in the meantime do not shift the pagination. The **Change log** page shows 20 entries per page by default; the API's `pageSize` is at most 500.
- For read-only verification, paginate this list API. The export API is for downloading a file in the browser; see [Change log export](#change-log-export).

**Done when**: the returned `meta.total` matches the number of matching entries the page shows for the same filters, and each entry's change matches the page.

## Key principles and implementation

### How direct and department superiors are resolved

- Direct superiors are an ordered person-to-person relationship, at most 10 per person; they can only be non-deleted users, not system users or the person themselves.
- They coexist with department superiors. With `type: 'direct'`, superiors are taken level by level: if the person has an active direct superior, that is used; otherwise the department superior is used. The same rule is repeated for each person on the next level.
- A paused direct superior keeps its data but takes no part in superior queries, cycle checks, the reporting chart or graying out candidates.
- Direct superiors are saved together with the Community edition's `POST /api/departments/users/{userId}/replaceAssignments`, in `extensions.direct = { superiorIds: string[] }`; `extensions.direct` in `GET /api/departments/users/{userId}` returns `{ superiorIds, suspended }`.

### Detecting mixed reporting loops

- Department-superior edges and active direct-superior edges are combined into one directed graph.
- On write, the request is rejected only when an edge added by this write lies on a cycle; cycles already in the data do not block unrelated writes, and a write that breaks a cycle can always be saved.
- A rejection returns 400 with `code: FAILED_PRECONDITION`, `reason: REPORTING_CYCLE`, and the full cycle in `metadata.chain`.
- When choosing direct superiors, the candidates API computes against the draft: a candidate who can reach this person along superior edges is grayed out, with `blockedReason: 'cycle'` and `chain`.
- Queries and charts stop safely when they meet a cycle.

### Upgrade, downgrade and re-enable

| Scenario | Behavior |
| --- | --- |
| Community → Enterprise | The migration creates an empty direct-superior table; resources, actions, data scopes, people scopes and menus are unchanged; with no direct superiors, every superior calculation gives the same result as the Community edition |
| Enterprise → Community | The tabs, menu copies, import button, reporting line section and the `direct` superior-edge source disappear; direct-superior data is kept but not used, and `type: 'direct'` falls back to department superiors with `directSourceUnavailable` |
| While disabled | Community edition writes know nothing about direct superiors: deleting an account does not clean up direct superiors, and changing heads or primary departments does not run the mixed cycle check |
| Re-enabled | At startup, a reconciliation runs once inside the Community edition's write lock, and only then is the `direct` superior-edge source registered: direct superiors pointing to deleted accounts are removed; direct superiors on a cycle are paused; cycles made only of department superiors are just listed as conflicts and do not block enabling |

Each reconciliation round pauses at least one direct superior, so it always ends within a finite number of rounds and does not hold the write lock for long. If nothing changed while disabled, the reconciliation result is empty and the data is exactly as before; a second restart's reconciliation is empty as well.

### Change log export

An export produces a temporary file in the app's private storage rather than returning CSV directly in the request:

1. `POST /api/departmentPro/changeLogExports` submits the filters and `locale` and returns 201 with `id`, `expected` (the number of rows to be written), `asOf` and `downloadUrl`. The filters, language and snapshot are fixed at this point; later entries do not go into the file.
2. Poll `GET /api/departmentPro/changeLogExports/{exportId}`. `state` goes through `preparing` and `generating` (`written` is the number of rows written so far); only `ready` means the whole file has been written and verified, and then it carries `expiresAt`. `failed`, `canceled` and `expired` carry an `errorCode`.
3. After `ready`, request `downloadUrl` (`…/{exportId}/file`) with the same session or the same key to get `department-changelog-YYYY-MM-DD.csv`: UTF-8 with BOM, CRLF line endings, five columns (time, operation type, operator, username, change) all quoted, and content starting with `=`, `+`, `-`, `@` and similar prefixed with `'` so spreadsheet software does not treat it as a formula.
4. `POST …/{exportId}/cancel` cancels an export that is generating or ready and deletes the file. Only the creator can cancel their own export, using the session or key it was created with; this API does not check `manage`, so you can still cancel your own export after losing `manage`.

Lifecycle rules:

- A file belongs only to the account that started the export and to the session or key used at that time; it expires 15 minutes after `ready`.
- Each account can have only one export generating at a time; starting another returns 409 `EXPORT_IN_PROGRESS`. Each account keeps only one current file, and a new export invalidates the previous file.
- During a download, the export state and the caller's credentials and `manage` permission are checked again before each chunk is sent. After signing out, key revocation, losing `manage`, cancellation, replacement or expiry, the file is no longer served; data already sent cannot be recalled. Losing `manage` or ending the session ends the export outright, and restoring the permission does not bring the file back.
- If the app has no private disk configured (`visibility: 'private'` without `url`, see [File storage](../../framework/file-storage.md#configure-disks)), creating an export returns 503 `EXPORT_STORAGE_UNAVAILABLE`.
- The page's **Export** follows this flow: once polling reaches `ready`, the download starts automatically, a message reports how many change log entries were generated and that the download has started, and the file can be downloaded again within 15 minutes. That message only means the file has been generated and the download has started; whether the browser actually saves it to disk depends on the browser.

### API and error handling

All Enterprise edition APIs are under `/api/departmentPro`:

| Method | Path | operationId | Permission | Purpose |
| --- | --- | --- | --- | --- |
| GET | `/api/departmentPro/users/{userId}/superiorCandidates` | `departmentProListSuperiorCandidates` | read | Direct-superior candidates, with `blockedReason` |
| GET | `/api/departmentPro/users/{userId}/reportingChain` | `departmentProGetReportingChain` | read | Upward reporting graph |
| POST | `/api/departmentPro/imports/validate` | `departmentProValidateImport` | manage | Check import content without writing |
| POST | `/api/departmentPro/imports` | `departmentProCreateImport` | manage | Run an import |
| GET | `/api/departmentPro/directSuperiors/conflicts` | `departmentProListDirectSuperiorConflicts` | read | Paused direct superiors and department head cycles |
| POST | `/api/departmentPro/directSuperiors/revalidate` | `departmentProRevalidateDirectSuperiors` | manage | Reconcile again (pauses only, never restores) |
| GET | `/api/departmentPro/changeLogs` | `departmentProListChangeLogs` | manage | Change log list |
| GET | `/api/departmentPro/changeLogOperators` | `departmentProListChangeLogOperators` | manage | Operator candidates |
| GET | `/api/departmentPro/changeLogDays` | `departmentProListChangeLogDays` | manage | Dates with entries in a month (`month=YYYY-MM`), for the calendar dots |
| POST | `/api/departmentPro/changeLogExports` | `departmentProCreateChangeLogExport` | manage | Create an export |
| GET | `/api/departmentPro/changeLogExports/{exportId}` | `departmentProGetChangeLogExport` | manage | Export state |
| GET | `/api/departmentPro/changeLogExports/{exportId}/file` | `departmentProDownloadChangeLogExport` | manage | Download the export file |
| POST | `/api/departmentPro/changeLogExports/{exportId}/cancel` | `departmentProCancelChangeLogExport` | The creator (original session or original key); `manage` not required | Cancel an export |

The candidates API's `draft` parameter carries the unsaved primary departments and head flags from the current edit panel (JSON: `{ assignments: [{ departmentId, isPrimary, isLeader }] }`, at most 2 KB), so graying out reflects unsaved changes. The optional `departmentId` limits candidates to existing members of that department and its sub-departments, and `unassigned=true` lists only unassigned people; with a search term, all departments are searched. The direct-superior picker in the member edit panel uses these two parameters to browse by department, starting from the person's primary department.

| Status | reason | When | What to do |
| --- | --- | --- | --- |
| 400 | `REPORTING_CYCLE` | A normal save (saving direct superiors when editing a member, changing a primary department or head status, changing heads or the parent in department details, and so on) would form a reporting loop; `code` is `FAILED_PRECONDITION` | Adjust according to `metadata.chain` |
| 400 | `IMPORT_INVALID` | Revalidation during import execution found problems, including reporting loops the import would create | Read `metadata.issues`, fix them and start again from the validation API |
| 400 | `IMPORT_LIMIT_EXCEEDED` | More than 2,000 departments or 20,000 member rows | Import in batches |
| 413 | `BODY_TOO_LARGE` | The request body exceeds the limit | Make the request smaller |
| 409 | `LOCK_TIMEOUT` | Someone else is changing departments | Retry later |
| 400 | `INVALID_INPUT` | More than 10 direct superiors, `draft` too long, and so on | Fix according to `message` |
| 409 | `EXPORT_IN_PROGRESS` | This account already has an export generating | Wait for it to finish or cancel it, then export |
| 503 | `EXPORT_STORAGE_UNAVAILABLE` | The app has no private disk configured | Configure a private disk, then export |
| 410 | `EXPORT_NOT_READY` | On download, the file is not ready, has expired, was replaced or canceled, or the export has ended | Export again |
| 403 | `AUTHORIZATION_DENIED` | Missing `department.read` / `manage`; `error.status` is `PERMISSION_DENIED` | Grant the required permission |

## AI development constraints and verification

### Skills and contracts to read

Have the Agent read the Community edition Skill `nocobase-app-plugin-department` first, then the Enterprise edition Skill `nocobase-app-plugin-department-pro`. The latter covers the import template format and limits, direct superiors and `type: 'direct'`, page options and downgrade behavior. After upgrading the plugins, read them again and check whether route ids, operationIds or `fallback` values have changed.

### Boundaries to preserve

- Do not read or write the direct-superior table directly in app code; always go through `extensions.direct` of the Community edition's save API, the Enterprise edition APIs or the extension points.
- Handle `fallback` when consuming superiors; do not assume the Enterprise edition is always enabled, and do not treat `noDirectSuperior` as an error.
- Call the validation API before importing; if the execution API fails, rely on the issues in `IMPORT_INVALID`, and do not split the import into several requests to get around whole-file validation.
- Do not override the Community edition's routes, tables or data scope keys; place Enterprise edition pages in the Community edition's settings group or in the app menu.
- Read the change log by paginating the list API and passing back `asOf`; do not call the export API just to read data. Export files are only for download by the initiator's browser.

### Verification

```prompt
Check the Enterprise edition for me: after disabling and re-enabling it, are everyone's superiors and the contracts they can see unchanged? And when I import a file with errors, is nothing written at all?
```

Check in proportion to the change:

- Before and after enabling and disabling the Enterprise edition, `superiorsOf(..., { type: 'direct' })` for the same users follows the fallback rules with the correct `fallback` values, and the contracts they can see are exactly the same.
- An import request with errors writes no departments or memberships; the same request succeeds after it is fixed.
- Setting a direct superior that would form a reporting loop returns `REPORTING_CYCLE` and the cycle chain.
- After creating a conflict while disabled and then re-enabling, the paused direct superior appears in the conflict list and takes no part in `superiorsOf`.

For how to organize tests, see [Testing and acceptance](../../developing-apps/testing-and-acceptance.md). These are acceptance requirements after integration; have the Agent report the actual changes, the checks it ran and what remains unverified.
