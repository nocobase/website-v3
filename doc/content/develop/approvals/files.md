---
title: Approval directory files
description: "The format of each file in the approval directory approvals/<key>/: approval.json, model.json, flow.json, permissions.json, locales, people files and test cases."
---

Each approval is a set of text files under `approvals/<key>/` in the application repository, and the directory name is the approval's key. `pnpm nocobase approvals check` checks each file against its format and reports the file, line number and JSON path; the check result is authoritative. This page uses an expense claim approval as the example: the manager approves, finance also approves when the amount is over $1,000, and finally accounts payable gets a copy.

```text
approvals/
  expense-claim/
    approval.json        name, icon, category, request title and summary fields
    model.json           request fields
    flow.json            nodes, condition branches, handlers and available actions
    permissions.json     field permissions for each step
    locales/<lang>.json  texts for each language
    env.json             named people (for development and testing)
    hooks/<moment>.ts    optional: hooks
    lib/*.ts             optional: code shared by hooks and pages
    tests/               optional: test cases and test people
    notifications.json   optional, Pro: approval-level notification settings
    env.<name>.json      optional, Pro: people for one environment
    steps/<node>.tsx     optional, Pro: custom form pages
```

`notifications.json`, `env.<name>.json`, `steps/`, and settings such as `mode: "vote"`, `settings.dedupe`, `onEmpty: "admin"`, `actions.transfer`, `actions.addSigner` and `notifications` on nodes are available only when the Pro plugin is registered. With Community alone, the check reports `FEATURE_UNAVAILABLE` at the corresponding file and JSON pointer, and the whole approval package is not imported. When removing such settings, remove the keys too, even if the value is `false`.

## approval.json

```json
{
  "name": "approval.name",
  "icon": "receipt",
  "category": "Finance",
  "title": "{{title}}",
  "summary": ["expenseType", "amount"],
  "startFormOrder": ["title", "expenseType", "amount", "expenseDate", "description"]
}
```

| Key | Description |
| --- | --- |
| `name` | Required. A text key or literal text |
| `icon` | A lucide icon name |
| `category` | The category, a text key or text |
| `title` | The request title template. Fields referenced with `{{field}}` must be visible when starting, when resubmitting after a return, and in every approval, handling and CC step; `{{applicant.nickname}}` is the only supported applicant placeholder |
| `summary` | Summary fields shown on cards; we recommend no more than three |
| `refKey` | Optional. Links a business record, for example `"purchases:{{orderNo}}"` |
| `startFormOrder` | Optional. The order of fields in the default start form and resubmit form |

## model.json

Request fields are an ordered array `fields`. Each field has a `name` and a storage type `type`, with `interface` for the field type, `ui` for how it is displayed and `validation` for validation. Field titles, descriptions and option texts go in `locales/`.

```json
{
  "fields": [
    { "name": "title", "type": "string", "validation": { "maxLength": 120 } },
    { "name": "expenseType", "type": "enum", "values": ["travel", "meals", "office"] },
    { "name": "amount", "type": "decimal", "interface": "money", "scale": 2, "ui": { "currency": "USD" }, "validation": { "minimum": 0 } },
    { "name": "expenseDate", "type": "date", "defaultValue": "{{today}}" },
    { "name": "description", "type": "text" }
  ]
}
```

- **Default values**: `{{today}}` (date), `{{now}}` (time), `{{actor.id}}` (the current person, for a `belongsTo` to `users`).
- **Validation**: `minimum` and `maximum` for numbers; `minLength`, `maxLength` and `pattern` for text; `minItems` and `maxItems` for multiple choices and to-many relations. `nullable: false` means a value is required even when saving a draft.
- **Options**: use `type: "enum"` for single choice, and `type: "json"` with `interface: "multiSelect"` for multiple choice; both list stable option values in `values`.
- **Relations and line items**: `belongsTo` with `target` picks an existing business record and saves a snapshot, `hasOne` with `fields` creates a new record, and subtables can be filled in row by row.
- **Attachments**: `"type": "belongsTo", "target": "files"` is a single attachment, and `hasMany` is multiple. The application needs the file plugin registered and a default storage configured.

## flow.json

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

- **Nodes** run in order. A `key` is unique across the whole tree and starts with a lowercase letter; it is also the column name in `permissions.json`, so do not change it once set. The types are `approve` (approval), `handle` (handling), `branch` (condition branch) and `cc` (copy).
- **Review mode**: the `mode` of `approve` and `handle` is `any` (any-one, the default) or `all` (unanimous); `all` with `sequential: true` is sequential review. Pro adds `vote` (voting by `passCount` or `passPercentage`).
- **Handlers and applicants**: `{ "type": "role", "params": { "roles": ["finance"] } }` is by role; `{ "type": "users", "params": { "userIds": ["12"] } }` is fixed local user IDs; `{ "type": "env" }` means the actual people are written in the people file. A CC node's `to` can also be `{ "type": "applicant" }`. For departments and superiors, see [the next section](#choose-people-by-department-or-superior). Pro adds `envScope` and choosing people from a user field in the form.
- **Who can start**: `start.allUsers: true` means every active user can start; when set to `false`, `start.initiators` applies. `start.draft` allows drafts by default.
- **Condition branches**: each branch has a `key`, a `name`, and either a `when` expression or `else: true`; there is exactly one `else`, placed last. Expressions can use fields (`values.amount`), applicant fields (`applicant.<field>`), earlier results (`steps.<node key>.outcome`), comparisons, `and`/`or`/`not`, `in [...]` and arithmetic, but cannot call functions. An expression that errors (for example, comparing an empty field) counts as false.
- **Rules**: `settings.withdraw` is `beforeFirstAction` (default), `beforeEnd` or `never`; `settings.onApplicant` is `normal` (default) or `autoApprove`; when no handler is found, Community supports only `onEmpty: "fail"`.
- **Available actions** go in the node's `actions`, and custom actions in `actions.extensions`; see [Approval actions](actions.md).

### Choose people by department or superior

When the application has the departments plugin enabled (the default application template enables it), handlers can also be chosen by department or superior:

| `type` | `params` | Who handles it |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | Heads of the applicant's primary department |
| `department.leaders` | `{ "departmentIds": ["<department ID>"] }` | Heads of specific departments |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | Members of the applicant's primary department |
| `department.members` | `{ "departmentIds": ["<department ID>"], "includeDescendants": true }` | Members of specific departments |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | The applicant's Nth-level superiors, that level only |

- `up` counts departments upward from the applicant's primary department: `0` is the primary department itself, `1` the one above it.
- `onVacant` decides what happens when that department has no head: `ascend` (default) keeps looking in the department above, and `stop` treats it as no handler found. When the applicant heads that department, the head of the one above always handles it.
- `includeDescendants: true` includes sub-departments.
- With `type` set to `department`, superiors follow the department structure. With `direct`, direct superiors come first; this needs the Enterprise departments plugin, and without it the department structure is used.
- `department.subjectLeaders` (with `{}` as `params`) exists only for configurations that already use it. Use `department.leaders` in new approvals.

For example, have the head of the applicant's primary department approve, looking further up when there is none:

```json
{
  "key": "mgr",
  "type": "approve",
  "name": "node.mgr",
  "assignee": {
    "type": "department.leaders",
    "params": { "from": "subject", "up": 0, "onVacant": "ascend" }
  }
}
```

If the applicant has no primary department, the level goes beyond the top department, or no department up to the top has a head, the rule for no handler found applies. For how superiors are worked out, see [How department superiors are resolved](../../manual/foundation/organization.md#department-data-scopes-and-approval-routing).

`approvals check` without `--offline` and the running application accept all of these types. `check --offline`, `approvals test`, `approvals build` and `pnpm build` do not load the departments plugin, so they report `FEATURE_UNAVAILABLE` on the handler's `type` and the build stops, with Pro registered too. For approvals delivered from `approvals/` in the application repository, use roles or `env` for handlers; to choose by department or superior, set it in the Pro designer of the target environment. Department IDs differ between environments, so do not copy them from one to another.

## permissions.json

Each top-level field has a permission in each column: `hide`, `read`, `edit` or `req` (required); anything not written is `hide`. The columns are `start` (starting), `resubmit` (resubmitting after a return or withdrawal) and the key of each approval, handling and CC node; CC columns can only be `hide` or `read`. When you add or rename a node, add its column too.

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "read" },
    "amount": { "start": "req", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "read" },
    "description": { "start": "edit", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "hide" }
  }
}
```

## locales/&lt;lang&gt;.json

Each language has one flat text file; start with the application's default language (`en-US` by default). Name keys used in `flow.json` must exist in the default language; when one is missing, the check reports `LOCALE_KEY_MISSING` and the approval package is not imported.

```json
{
  "approval.name": "Expense claim",
  "field.title": "Title",
  "field.amount": "Amount",
  "option.expenseType.travel": "Travel",
  "help.description": "What the expense was for",
  "node.mgr": "Manager review",
  "node.big": "Amount check",
  "br.big.over1k": "Over $1,000",
  "br.big.other": "$1,000 or less",
  "node.fin": "Finance review",
  "node.cc": "Copy to accounts payable"
}
```

## People files

`env.json` says who handles the steps written as `{ "type": "env" }`, by username: applicants go in `start.users`, and nodes in `nodes.<node key>.users`. On import, usernames are converted to user IDs in the target environment, and usernames that are not found are recorded in `unknownUsers` in the import log. People files do not count toward the definition's hash.

```json
{
  "nodes": {
    "mgr": { "users": ["mike"] },
    "fin": { "users": ["fiona"] },
    "cc": { "users": ["carol"] }
  }
}
```

`env.<name>.json` holds the people for one environment in Pro.

### People in several environments

- Community reads only `env.json`, which suits people for development and testing; for production handlers, we recommend assigning by role, so when people change you only adjust role members instead of delivering a new version. In both editions you can assign people to a version that has not had a request by signing in to the target environment with the [application CLI](cli.md#application-cli-commands) and running `approvals versions env set <key> <version> --revision <revision> --file <json>`.
- Pro can use a different people file per environment: `APPROVALS_ENV_FILE=prod` (or `approvals.env.file: prod` in `config.yml`) selects `env.prod.json`; without a selection, `env.json` is read; when the selected file does not exist, no people are provided, and it does not fall back to `env.json`.
- The build output includes every environment file. With Pro, set `APPROVALS_ENV_FILE` in every non-development environment, even if there is no matching file; otherwise `env.json` is read, and a real account with the same name as a test user may be assigned tasks.
- Real people do not go into Git: `env.json` holds only synthetic test accounts. Production people are chosen in that environment by someone with the "Configure approval participants" permission.
- On import, usernames in the people file are converted to user IDs in the target environment. The import log's `unknownUsers` lists usernames that were not found, and `missing` lists steps without people; a version missing people cannot be used until they are filled in.

After deploying and before using the version, check people in each environment:

1. Sign in to that environment with the application CLI, and use `approvals people list --q <name>` and `approvals versions get <key> <version> --json` to match usernames with user IDs. A matching name is not proof.
2. Read the import log and look into each skipped username in `unknownUsers`: even when `missing` is empty, only some people may have matched.
3. Fill in people for the steps listed in `missing`. While a step is still set to named people, clearing its list makes the version unusable.
4. When `check` reports `ENV_UNUSED`, remove the people or scopes the flow no longer references, at the file and field it points to, such as a list left over after a step switched to role-based handling.

People are merged by "existing choices win, deliveries only fill gaps": people already chosen online are not overwritten by the people files in Git; a delivery only fills steps that are still empty. If the current definition differs from Git, changing only a people file also delivers the definition in Git again.

## Test cases

Each `*.test.json` under `tests/` is a test case, whose id is its relative path (for example `route/large`). `tests/fixtures/people.json` defines the test people, their roles, and the people that replace `env.json`; `tests/fixtures/documents.json` can define reusable form values. Each test case runs in a temporary SQLite database without touching application data.

```json
{
  "actors": {
    "alice": { "roles": ["member"] },
    "mike": { "roles": ["member"] },
    "fiona": { "roles": ["member"] },
    "carol": { "roles": ["member"] }
  },
  "defaultApplicant": "alice",
  "env": {
    "nodes": {
      "mgr": { "users": ["mike"] },
      "fin": { "users": ["fiona"] },
      "cc": { "users": ["carol"] }
    }
  }
}
```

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

**Actions** (`action`, with `as` for who acts; the applicant when omitted): `submit`, `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, and on to-dos `approve`, `reject`, `complete`, `return` (`target` is `applicant` or a node key), `markRead` and `executeAction` ([custom actions](actions.md#test-a-custom-action)). Pro adds `transfer`, `assign`, `addSigners` and `opine`. Add `expectError` to an action to expect it to fail, for example `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`. After `withdraw`, the request's `status` is `returned`, and `resubmit` or `cancel` can follow; after `cancel` it is `withdrawn`.

**Assertions** (`expect`):

| `expect` | What it checks |
| --- | --- |
| `path` | Without starting a request, computes from the given values whether it can be started (`startable`), the nodes it passes (`nodes`) and the handlers (`assignees`) |
| `pendingExactly` | All current to-dos, with handlers listed by node; `{}` means none |
| `document` | The request's `status`, `title`, `refKey`, `data`, `revision` and so on |
| `visible` | The fields a column or a participant can see, read or edit |
| `copies` | The number of copies a person received and their read status |
| `notices` | Recorded notifications, matched by event, recipient, channel and text |
| `calls`, `writes` | Server functions the hooks called, and writes to business collections |
| `precheck` | What hooks returned when saving a draft or prechecking |

Run all test cases with `pnpm nocobase approvals test approvals/expense-claim`, and choose test cases with `--only <id>` or `--tag <tag>`; the exit code is 1 when a test case fails. On failure, the report gives the failing step, the expected value and the actual value.
