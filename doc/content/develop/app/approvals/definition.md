---
title: Definition
metaDescription: "Approval definition structure: directory layout, core JSON files, data and permission guarantees, flow nodes, branch expressions, department assignees, and automated test format."
---

Each approval is a set of text files under `approvals/<key>/` in the application repository, where the directory name is its key. After editing files, run `pnpm nocobase approvals check` to validate every file with line numbers and JSON pointers; treat the check output as authoritative.

## Package layout and core files

In the application repository, each approval lives under `approvals/<key>/`, where the directory name is its unique key. When reviewing pull requests or inspecting the read-only Code view in the Pro designer, use this map to see what a change affects:

| File or directory | Corresponding feature or designer tab | What to check during review |
| --- | --- | --- |
| `approval.json` | Basic information (name, icon, category, title template, summary fields, default form order) | Fields used in the title template must be visible at every step |
| `model.json` | Form fields (field types, options, validation, relations, attachments) | New fields default to read-only in later steps; verify confidential fields |
| `flow.json` | Flow canvas (nodes, branches, handler rules, approval methods, allowed actions) | Check branch boundaries, handler rules, and whether any node `key` changed |
| `permissions.json` | Node Fields tab (hidden, read-only, editable, required per step) | Confirm confidential fields are hidden on restricted steps and copy nodes |
| `locales/<lang>.json` | Localized labels (names, field titles, options, step names) | Ensure default-locale keys are complete; keep existing keys when renaming nodes |
| `env.json` | Named users (development and test accounts only) | Confirm no production users were committed to the repository |
| `hooks/` | Events (`hooks/<moment>.ts`) | Review which business tables are read or written, trigger moments, and external sync behavior |
| `tests/` | Automated test cases and fixtures | Confirm key business rules and permission boundaries are covered |
| `notifications.json` | Pro Notifications tab (approval-level overrides) | Pro only; verify recipients, channels, and field visibility |
| `steps/` | Pro node Interface tab (custom form pages) | Pro only; verify no required fields were omitted |

Community covers the core approval definition files and basic events (primary database reads/writes and synchronous server calls). Registering Pro (`@nocobase/app-plugin-approvals-pro`) adds approval-level notification overrides (`notifications.json`), custom step form pages (`steps/`), external database write-back and async events, and advanced flow options such as voting, transfer, add signer, deduplication, and vacant-handler assignment to admin. Packages using these Pro extensions require the Pro plugin to pass validation and import.

```text
approvals/
  expense-claim/
    approval.json        Name, icon, category, request title, and summary fields
    model.json           Request form fields
    flow.json            Nodes, branches, assignees, and allowed actions
    permissions.json     Per-step field permissions
    locales/<lang>.json  Localized text
    env.json             Specific users (development and test accounts only)
    hooks/<moment>.ts    Optional: events
    lib/*.ts             Optional: shared pure helpers for hooks and pages
    tests/               Optional: automated test cases and fixtures
    notifications.json   Optional, Pro: approval-level notification overrides
    steps/<node>.tsx     Optional, Pro: custom form pages
```

With `@nocobase/app-plugin-approvals-pro` registered, approval packages can additionally use `notifications.json`, `steps/`, and settings such as `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner`, and node-level `notifications`. If the target application does not enable Pro, remove these files and keys entirely (including keys set to `false`) so validation and import succeed.

- **`approval.json`**: declares `name` (required), `icon` (Lucide icon name), `category`, `title` (fields referenced with `{{field}}` must be visible in start, resubmit, and every approve, handle, and cc step; `{{applicant.nickname}}` is the only supported applicant placeholder), `summary` (at most three recommended), optional `refKey` (e.g., `"purchases:{{orderNo}}"`), and `startFormOrder`.
- **`model.json`**: declares an ordered `fields` array (`name`, `type`, plus optional `interface`, `ui`, and `validation`):
  - Defaults support `{{today}}`, `{{now}}`, and `{{actor.id}}` (for `belongsTo` targeting `users`).
  - Validation supports `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems`, and `nullable: false` (required even when saving drafts).
  - Single select uses `type: "enum"`, multi-select uses `type: "json"` with `interface: "multiSelect"`; relations support `belongsTo` (snapshot), `hasOne`, and child tables; attachments use `belongsTo` / `hasMany` targeting `files`.
- **`permissions.json`**: sets each top-level field per column (`start`, `resubmit`, and each `approve`, `handle`, and `cc` node key) to `hide` (default), `read`, `edit`, or `req` (`cc` accepts only `hide` / `read`). Update columns when adding or renaming nodes.
- **`locales/<lang>.json`**: holds flat key-value translations per language, starting from the application's default locale (default `en-US`); missing default-locale keys referenced by `flow.json` fail with `LOCALE_KEY_MISSING`.
- **`env.json`**: stores development/test usernames for `{ "type": "env" }` entries (`start.users` and `nodes.<key>.users`) and does not affect the definition hash; unmatched usernames on import are logged under `unknownUsers`.

### Package-level notification file overrides

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Inside an approval package, override application defaults at the approval level via `notifications.json` (`events`) or per node via `notifications` in `flow.json` (node overrides take precedence over approval overrides). Keep existing locale keys when renaming or moving nodes so overrides remain attached; requires `@nocobase/app-plugin-approvals-pro`.

## Data, permissions, and environment rules

### Separate storage and business snapshots

Approval requests store their own data separately, so you do not need to create a business table first. When a field references a business record (such as an existing customer or purchase order), submitting the request saves a snapshot of that record at submission time; later edits to the business record do not alter submitted or finished requests.

File attachment fields require [file storage](../server/file-storage.md) to be enabled with a default storage disk.

### Server-enforced field permissions

Which fields each step can view or edit is enforced on the server, not merely hidden in the browser:

- **Consistent across forms and APIs**: hidden fields are never sent to the client for that step, and read-only fields cannot be modified via requests.
- **Consistent in titles and summaries**: fields referenced in the request title template must be visible in start, resubmit, and every approval, handling, and copy step. Fields hidden from a step never appear on that step's summary card.
- **Consistent in notifications**: when notification templates reference form fields, fields hidden from the recipient are omitted from the message.

### Environment isolation for flows and handlers

Approval flow definitions travel across development, staging, and production through code or exported packages, while actual handlers are managed per environment:

- **Prefer roles**: when team members join or move, update role memberships without changing or releasing the flow.
- **Keep real people out of Git**: `env.json` in the repository should contain only development and test accounts. Deliveries never overwrite handlers already chosen online; they only fill steps that are still empty.
- **Department and superior assignment limit**: offline checks and repository builds do not load the departments plugin, and department IDs differ across environments. Maintain approvals that assign by department or superior in the target environment's Pro designer rather than building them with the repository.

## Flow nodes, branch expressions, and department assignment

`flow.json` declares `start` (`allUsers`, `initiators`, `draft`), global `settings` (`withdraw`, `onApplicant`, `onEmpty`, and Pro `dedupe`), and an ordered `nodes` tree:

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **Nodes and modes**: `key` must be unique across the tree, start with a lowercase letter, and remain stable. Built-in node types are `approve`, `handle`, `branch`, and `cc`; `approve` and `handle` support `mode: "any"` (default), `"all"` (add `sequential: true` for sequential sign-off), and Pro `"vote"` (`passCount` / `passPercentage`).
- **Action settings**: node `actions` accepts `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / visited nodes), Pro `transfer` and `addSigner` (`next` / `back`), and custom actions under `extensions`.
- **Condition branches**: each branch has a `when` expression or `else: true` (exactly one `else`, placed last). Expressions support `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, comparisons, `and`/`or`/`not`, `in [...]`, and arithmetic with no function calls; evaluation errors resolve to `false`.
- **Assignee formats**: `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }`, or `{ "type": "users", "params": { "userIds": ["12"] } }` (`cc` also accepts `{ "type": "applicant" }`; Pro adds `envScope` and form user fields).

When the department plugin is enabled, running apps and `approvals check` without `--offline` support organization-based assignees (`check --offline`, `approvals test`, `approvals build`, and `pnpm build` do not load the department plugin, so packages using department assignees do not pass offline/build checks; documented below for reviewing exported definitions):

| `type` | `params` | Resolves to |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | Head of applicant's primary department (or `up` levels above); `onVacant`: `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<dept ID>"] }` | Head of specific departments |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | Members of applicant's primary department (optionally including sub-departments) |
| `department.members` | `{ "departmentIds": ["<dept ID>"], "includeDescendants": true }` | Members of specific departments (optionally including sub-departments) |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | Applicant's Nth-level superior; `type: "direct"` prefers direct superiors (Enterprise department plugin) |

`department.subjectLeaders` is retained only for legacy definitions; use `department.leaders` in new flows.

## Automated test format

Whenever a local or online Agent creates or updates an approval, it turns the business rules into automated test cases and runs them:

- **Isolated execution**: tests run against a temporary SQLite database without touching live application data, and external service calls use mock fixtures instead of contacting real systems.
- **What to review**: you do not need to read test files directly. Confirm that every core rule has a passing case covering branch thresholds (below, equal to, above), step assignees, hidden and editable field permissions, copies and notifications, and business data writes for both matching and non-matching outcomes.

Each `tests/*.test.json` file runs in an isolated temporary SQLite database. `tests/fixtures/people.json` defines test actors, roles, and `env` overrides; `tests/fixtures/documents.json` holds reusable form payloads:

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **Actions (`action`, defaulting `as` to the applicant)**: `submit`, `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, `approve`, `reject`, `complete`, `return` (`target`: `applicant` or node key), `markRead`, `executeAction` (custom actions), and `resumeNode` (custom nodes); Pro adds `transfer`, `assign`, `addSigners`, and `opine`. Attach `expectError` (e.g., `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`) to assert expected failures.
- **Assertions (`expect`)**: `path` (`startable`/`nodes`/`assignees`), `pendingExactly`, `document` (`status`/`title`/`refKey`/`data`/`revision`), `visible`, `copies`, `notices`, `calls`, `writes`, and `precheck`.
