---
title: Definition
metaDescription: "Approval definition structure: directory layout, core JSON files, data and permission guarantees, flow nodes, branch expressions, department assignees, and automated test format."
---

Each approval is a set of text files under `approvals/<key>/` in the application repository, where the directory name is its key. After editing files, run `pnpm nocobase approvals check` to validate every file with line numbers and JSON pointers; treat the check output as authoritative.

## Package layout and core files

In the application repository, each approval lives under `approvals/<key>/`, where the directory name is its unique key. When reviewing pull requests or inspecting **View changes › All files** in the Pro designer, use this map to see what a change affects:

| File or directory | Corresponding feature or designer tab | What to check during review |
| --- | --- | --- |
| `approval.json` | Basic information (name, icon, category, title template, document number format, summary fields, default form order) | Fields used in the title template must be visible at every step; check the number format and reset period |
| `model.json` | Form fields (field types, options, validation, relations, attachments) | New fields default to read-only in later steps; verify confidential fields |
| `flow.json` | Flow canvas (nodes, branches, handler rules, approval methods, allowed actions) | Check branch boundaries, handler rules, and whether any node `key` changed |
| `permissions.json` | Node Fields tab (hidden, read-only, editable, required per step) | Confirm confidential fields are hidden on restricted steps and copy nodes |
| `locales/<lang>.json` | Localized labels (names, field titles, options, step names) | Ensure default-locale keys are complete; keep existing keys when renaming nodes |
| `env.json` | Named users (development and test accounts only) | Confirm no production users were committed to the repository |
| `hooks/` | Events (`hooks/<moment>.ts`) | Review which business tables are read or written, trigger moments, and external sync behavior |
| `tests/` | Automated test cases and fixtures | Confirm key business rules and permission boundaries are covered |
| `notifications.json` | Pro Notifications tab (approval-level overrides) | Pro only; verify recipients, channels, and field visibility |
| `steps/` | Pro node Interface tab (custom form pages) | Pro only; verify no required fields were omitted |
| `prints.json`, `prints/` | Pro Print settings (print templates and Word files) | Pro only; check who can print in which states, and the variables in Word templates |
| `connections/` | No designer tab (notes and type files for external connections) | Pro only; confirm it contains no credentials |

Community covers the core approval definition files and basic events (primary database reads/writes and synchronous server calls). Registering Pro (`@nocobase/app-plugin-approvals-pro`) adds approval-level notification overrides (`notifications.json`), custom step form pages (`steps/`), print templates (`prints.json`), companion files for external connections (`connections/`), external database write-back and async events, and advanced flow options such as voting, transfer, add signer, deduplication, and vacant-handler assignment to admin. Packages using these Pro extensions require the Pro plugin to pass validation and import.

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
    prints.json          Optional, Pro: print template settings
    prints/*.docx        Optional, Pro: Word template files
    connections/<name>/  Optional, Pro: companion files for external connections
```

With `@nocobase/app-plugin-approvals-pro` registered, approval packages can additionally use `notifications.json`, `steps/`, `prints.json`, `prints/`, `connections/`, and settings such as `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner`, and node-level `notifications`. If the target application does not enable Pro, remove these files and keys entirely (including keys set to `false`) so validation and import succeed.

- **`approval.json`**: declares `name` (required), `icon` (Lucide icon name), `category`, `title` (fields referenced with `{{field}}` must be visible in start, resubmit, and every approve, handle, and cc step; also supports `{{applicant.nickname}}` and `{{documentNo}}`), optional `numbering` (document number format, up to 64 characters, requiring exactly one sequence placeholder such as `{{0000}}` plus any combination of `YYYY`/`YY`, `MM`, `DD` and separators such as `CG-{{YYYY-MM}}-{{0000}}` or `CG/{{YYYY}}/{{MM}}/{{0000}}`, resetting by the smallest date unit in `approvals.timeZone`), `summary` (at most three recommended; more than six fails schema validation), optional `refKey` (e.g., `"purchases:{{orderNo}}"`), and `startFormOrder`.
- **`model.json`**: declares an ordered `fields` array (`name`, `type`, plus optional `interface`, `ui`, and `validation`):
  - Defaults support `{{today}}`, `{{now}}`, and `{{actor.id}}` (for `belongsTo` targeting `users`).
  - Validation supports `minimum` / `maximum`, `minLength` / `maxLength` / `pattern`, `minItems` / `maxItems`, and `nullable: false` (required even when saving drafts).
  - Single select uses `type: "enum"`, multi-select uses `type: "json"` with `interface: "multiSelect"`; relations support `belongsTo` (snapshot), `hasOne`, and child tables; attachments use `belongsTo` / `hasMany` targeting `files`.
- **`permissions.json`**: sets each top-level field per column (`start`, `resubmit`, and each `approve`, `handle`, and `cc` node key; a `parallel` node has no column of its own, while each approval node inside its branches has a column) to `hide` (default), `read`, `edit`, or `req` (`cc` accepts only `hide` / `read`). Update columns when adding or renaming nodes.
- **`locales/<lang>.json`**: holds flat key-value translations per language, starting from the application's default locale (default `en-US`); missing default-locale keys referenced by `flow.json` fail with `LOCALE_KEY_MISSING`.
- **`env.json`**: holds environment-specific people and step overrides (excluded from the definition hash): `start.users` and `nodes.<key>.users` fill `{ "type": "env" }`; `start.initiators`, `nodes.<key>.assignee`, and `nodes.<key>.to` replace any step's default people in the current environment (`[]` or `null` restores defaults; pass `keep` when retaining overrides after flow defaults change). Unmatched usernames on import are logged under `unknownUsers`.

### Package-level notification file overrides

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Inside an approval package, `notifications.json` supports an approval-level switch `enabled` (`false` silences all notifications while preserving saved rules), approval-level default channels `channels` (omitting it inherits all enabled user-reachable application channels), and per-event `events` overrides; `flow.json` nodes can also specify node-level `notifications` (taking precedence over approval overrides). Inside each event, `"default": { "title"?, "body"? }` sets copy shared across channels, with per-channel overrides added only where text or switches differ (`false` or `"enabled": false` turns off all channels for that event). Keep existing locale keys when renaming or moving nodes; requires `@nocobase/app-plugin-approvals-pro`.

### Print templates

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

`prints.json` holds an approval's print templates, the same settings as **Print** in the designer. Word template files go in `prints/`. Without this file, only the built-in Standard document is available.

```json
{
  "default": "expense-form",
  "templates": [
    {
      "key": "standard",
      "type": "standard",
      "sections": ["form", "attachments", "approval"]
    },
    {
      "key": "expense-form",
      "type": "word",
      "name": "Expense form",
      "statuses": ["approved"],
      "printers": [
        { "type": "initiator" },
        { "type": "roles", "roles": ["finance"] }
      ],
      "file": { "sha256": "<sha256>", "filename": "expense-form.docx" }
    }
  ]
}
```

- **`templates`** (required, up to 50): `key` starts with a lowercase letter and can contain lowercase letters, digits, `_` and `-`; `type` is `standard` or `word`. `name` and `enabled` are optional.
- **`default`**: the `key` of the template the **Print** button uses; the Standard document when omitted.
- **`record`**: whether printing and downloading are recorded in the request's activity; `true` by default.
- **`statuses`**: the states that can be printed: `running`, `returned`, `approved`, `rejected`, `withdrawn`, `terminated`. When omitted, every submitted state can.
- **`printers`**: who can print; matching any entry is enough. `type` can be `viewers`, `initiator`, `handlers`, `cc`, `admins`, `roles`; `roles` also needs a list of role names. When omitted, anyone who can view the request can print it.
- **Standard document** (`standard`): `heading` sets the title; `sections` selects from `form`, `attachments`, `approval` and `comments` (the first three by default); `approvalDetail` is `result` (results of each step, default) or `full` (full process); `orientation` is `portrait` (default) or `landscape`.
- **Word template** (`word`): `file` gives the filename and SHA-256 of a `.docx` file in `prints/`, up to 10 MB. It requires the [Template print](../../../manual/foundation/template-print.md) plugin.

Update `sha256` whenever you replace a Word file; otherwise the import fails with `INVALID_PACKAGE`. In a template, use `{d.form.<field>}` for form values and variables such as `{d.nodes.<node key>.signer}` for step results. Checks report `FIELD_UNKNOWN` or `STEP_UNKNOWN` when a variable refers to a field or step that does not exist.

### External connection files

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When hooks use an external database, you can keep companion files such as notes and type definitions in `connections/<name>/`, so they are saved and delivered with the approval package:

```text
connections/
  erp/
    README.md
    types.ts
```

- The directory has no fixed structure; only `.json`, `.ts`, `.tsx`, `.css` and `.md` files are kept.
- These files are never compiled, checked or run, and do not create a connection. Hooks cannot import from them; put shared code in `lib/`.
- Do not store credentials here. Declare the actual connection in the application's `config.yml`, as described in [Adding named connections](../database/external-databases.md#adding-named-connections); hooks use it through `ctx.db.connection('<name>')`.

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
- **Environment isolation for department and superior rules**: offline `check`, `build`, and `verify` load people conditions declared by the application's registered server plugins (including the department plugin), so relative rules (`from: "subject"`, `department.subjectSuperiors`) validate and ship with the repository. Naming specific departments by ID (`departmentIds`) or users by ID (`type: "users"`) in `flow.json` warns with `PEOPLE_NOT_PORTABLE`; in the designer, both specific users and departments chosen by name are stored per environment and omitted from exports.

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

- **Nodes and modes**: `key` must be unique across the tree, start with a lowercase letter, and remain stable. Built-in node types are `approve`, `handle`, `branch`, and `cc`; Pro adds `parallel` (parallel approval) and `subflow`. `approve` and `handle` support `mode: "any"` (default), `"all"` (add `sequential: true` for sequential sign-off), and Pro `"vote"` (`passCount` / `passPercentage`).
- **Parallel approval (`parallel`, Pro+)**: declares at least two approval branches under `config.branches: [{ when?, node }]` (each `node` must be a standalone `approve` node; no nested handle/CC/branch/subflow/parallel nodes) and `config.join: { mode: "all" | "any", shortCircuit?: boolean, onReject?: "reject" | "return" | "continue" }`. An unevaluable branch `when` expression includes that branch by default; downstream conditions and subflows can read `steps.<key>.outcome`, `steps.<key>.values.approvedCount` / `rejectedCount` / `totalCount`, and `steps.<branchKey>.outcome`.
- **Subflow (`subflow`, Pro+)**: requires target approval key `config.flow`, with optional `initiator` (defaults to `[{"type":"applicant","params":{}}]`, must resolve to one active user; `type: "users"` is rejected—use `{"type":"env"}` for named people), `start` (`"auto"` / `"manual"`), `input` (`{ "<childField>": "<parentFieldOrResult>" }`), `output` (`{ "<childField>": "<parentFieldOrEmpty>" }`), `onRejected` (`"reject"` / `"return"` / `"continue"`), and `onCancelled` (`"cancel"` / `"return"`).
- **Action settings**: node `actions` accepts `approveNeedsComment`, `reject`, `rejectNeedsComment`, `doneNeedsComment`, `return` (`applicant` / `previous` / visited nodes), Pro `transfer`, `delegate`, and `addSigner` (`next` / `back`), and custom actions under `extensions`.
- **Condition branches**: each branch has a `when` expression or `else: true` (exactly one `else`, placed last). Expressions support `values.<field>`, `applicant.<field>`, `steps.<key>.outcome`, `steps.<key>.values.<field>`, comparisons, `and`/`or`/`not`, `in [...]`, multi-select set operators (`hasAny [...]`, `hasAll [...]`), and arithmetic with no function calls; evaluation errors resolve to `false`.
- **Assignee formats**: `{ "type": "role", "params": { "roles": ["finance"] } }`, `{ "type": "env" }`, or `{ "type": "users", "params": { "userIds": ["12"] } }` (warns with `PEOPLE_NOT_PORTABLE`; `cc` also accepts `{ "type": "applicant" }`; Pro adds form `userField` and `nodeAssignee`). Legacy `envScope` and top-level `scopes` in `env.json` are retired and read only for backward compatibility.

When the department plugin is enabled, both running apps and offline `approvals check` / `build` / `verify` support organization-based assignees (`departmentIds` still triggers the `PEOPLE_NOT_PORTABLE` warning; prefer relative rules or per-environment overrides):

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
