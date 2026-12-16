---
title: Reference
description: Command-line interface, configuration and environment variables, permissions, approval directory file formats, notification events and error codes of the Approvals plugin.
---

## CLI

### Local commands

Run `pnpm nocobase approval-flows <command>` from the root of the application repository. These commands read and write local files and the development database. They need no sign-in, check no approval permissions and write only to a development application. Add `--json` for structured output: read `result` on success, and `error.code` and `error.details` on failure.

| Command | What it does |
| --- | --- |
| `info` | Shows information about the application and the approvals directory |
| `options [--include-collections]` | Lists roles and their member counts, optionally with the business collections fields can be imported from |
| `data options` | Lists the business collections, fields and operations hooks can use |
| `people --q <name>` | Finds people by name and returns their user IDs |
| `check [dir]` | Checks one approval directory, or each approval in the approvals directory. `--offline` checks files only, `--env-file prod` checks the people in `env.prod.json`, and `--version <no>` checks against the saved people without delivering. Exits with code 1 on errors |
| `test [dir]` | Runs the cases under `tests/` on a throwaway SQLite database. `--only <id>` and `--tag <tag>` select cases. Exits with code 1 when a case fails |
| `simulate <key> <no> --file <json>` | Computes the path, handlers and events for a given applicant and values without creating a request |
| `diff <key> <no>` | Compares with the parent version; `--against <no>` compares with another version and `--dir <path>` with a local directory |
| `versions list <key>` | Lists versions with the current version, state, frozen flag and revision |
| `versions env set <key> <no> --file <json>` | Sets a version's people; requires the latest revision |
| `pull <key>`, `status <key>`, `push <key>` | Sync a local directory with a version, see [Versions, publishing and delivery](versions.md#syncing-local-files-and-online-versions) |
| `build` | The build hook: checks every approval, copies them into `dist/approvals/` and writes `manifest.json`. Runs automatically with `pnpm build` once the CLI is registered |
| `verify <dir>` | Checks that the approvals in a build archive match the current checkout |

### Application CLI commands

A running application offers `approvals …` commands through its application CLI, which the online Agent also uses. They run as the caller and check approval permissions on every call; `approvals --help` lists the commands available to you.

| Group | Commands |
| --- | --- |
| Approvals | `approvals list`, `get`, `create`, `settings get`, `export`, `import` |
| Versions | `approvals versions list`, `get`, `create`, `copy`, `editor`, `edit`, `file get / put / delete`, `env set`, `ui` |
| Checks and tests | `approvals check`, `simulate`, `diff`, `test run / get / cancel` |
| Lookups | `approvals options`, `options fields`, `people`, `data options`, `functions list`, `fields`, `initiators` |
| Delivery history | `approvals deliveries list <key>` |
| Approval requests | `approvals documents list / get / events / retry-external-sync`, `tasks list / groups / counts`, `start-form`, `preview-path` |

The endpoints for importing, enabling, deleting and acting on approval requests refuse Agent calls.

## Configuration and environment variables

Settings live in the `approvals` section of `config.yml` and take effect after a restart. Environment variables take precedence over `config.yml`. An `APPROVALS_*` variable that is set but empty stops the application from starting.

| Setting | Values | Default | Environment variable | Description |
| --- | --- | --- | --- | --- |
| `editable` | `true` / `false` | `true` in development, otherwise `false` | `APPROVALS_EDITABLE` | Whether the designer and Agents may change definitions |
| `import.enabled` | `true` / `false` | `true` | `APPROVALS_IMPORT` | Whether to import from the approvals directory at startup |
| `import.activate` | `auto` / `manual` | `auto` | `APPROVALS_IMPORT_ACTIVATE` | In import-only mode, select a delivery that passes the checks automatically, or wait for review |
| `import.only` | `all` / `new` | `new` in development, otherwise `all` | `APPROVALS_IMPORT_ONLY` | Deprecated; no longer limits what is imported |
| `agent` | `true` / `false` | `true` | — | Whether Agents may create approvals and change candidate versions |
| `agentMaxSteps` | Positive integer | `48` | `APPROVALS_AGENT_MAX_STEPS` | Model steps per turn of the online Agent |
| `dir` | Path | `approvals/` in development, `dist/approvals/` when deployed | `APPROVALS_DIR` | The approvals directory; relative paths resolve from the application root |
| `env.file` | Name | Unset, which reads `env.json` | `APPROVALS_ENV_FILE` | For example `prod` reads `env.prod.json`; a missing file supplies no people |
| `ui.packages` | List of npm package names | `[]` | `APPROVALS_UI_PACKAGES` (comma-separated) | Extra packages custom pages may import, installed in the application's `dependencies`; `lucide-react` is always available |

Once you register the section in the application's `server/config/index.ts`, `pnpm nocobase config check` validates `approvals`, `config set approvals.<item>=<value>` validates before writing, and `config variables` lists these environment variables:

```ts
import { defineApprovalsConfig } from '@nocobase/app-plugin-approval-flows/server';

const approvals: ReturnType<typeof defineApprovalsConfig> =
  defineApprovalsConfig();
// Add `approvals: ReturnType<typeof approvals>` to the type of defaultAppConfigs and `approvals` to its sections.
```

Without the registration, the approval plugin still reads and uses the section, but `config check` only says `approvals` is not a known section, `config set` writes without approval checks, and an empty `APPROVALS_*` variable is caught only at startup. Once registered, both commands also reject empty variables. Register it in every application that uses the approval plugin.

An invalid value stops the application from starting; settings that have no effect (such as `import.activate` while imports are off) are reported at startup.

## Permissions

Approval permissions are granted under **System settings › Roles & permissions**: on the System settings tab, the Approval management row lists the actions of two businesses, Approval flows and Approvals. Check at least View approval flows or View all approvals for a role to open approval management. The Todo center needs no permission; everyone who is signed in can open it.

| Business | Name in the interface (action) | What it allows | For Agents |
| --- | --- | --- | --- |
| Approval flows (`approvalFlows.flows`) | View approval flows (`view`) | Open the Flows tab of approval management and the designer; view approvals, versions and settings | Granted by default |
| | Create approval flows (`create`) | Create approvals | Granted by default |
| | Design drafts (`design`) | Change the fields, flow, permissions and interface of unfrozen versions, excluding code | Granted by default |
| | Write interface code (`code`) | Write custom form pages and hook code; equivalent to system administrator access within the application | Granted by default |
| | Configure approval participants (`configure`) | Configure a version's named people in this environment, including where definitions are read-only | Granted by default |
| | Enable or disable approval flow versions (`publish`) | Enable versions, enable or disable approvals, roll back, import | People only |
| | Delete approval flows (`delete`) | Delete an approval that has no approval requests | People only |
| Approvals (`approvalFlows.documents`) | View all approvals (`view`) | Open the Approvals tab of approval management; view every approval request and its details | — |
| | Manage approvals (`manage`) | Transfer (administrator), assign, terminate, retry external sync | People only |
| | Hand over tasks (`handover`) | Hand over a person's tasks; also requires View all approvals | People only |

Design and enabling also require `view`, and `code` also requires `design`. When choosing people by role in the designer, the role list comes from the approval's own endpoint, so no extra View users permission is needed.

## File formats

Each approval is a set of text files under `approvals/<key>/`. `check` validates them and reports the file, line and location of each problem.

### approval.json

Basic information. `name` is required; `name` and `category` can be a locale key or literal text; `icon` is a lucide icon name; `title` is the request title template and can use `{{field}}` and `{{applicant.field}}`; `summary` lists the summary fields shown in lists; the optional `refKey` relates a request to a business record; `startFormOrder` orders the fields of the generated start form.

```json
{
  "name": "approval.name",
  "icon": "receipt",
  "category": "Finance",
  "title": "{{applicant.nickname}}: {{reason}}",
  "summary": ["amount", "reason"]
}
```

### flow.json

The flow. The top level has `start` (applicants and whether drafts are allowed), `settings` (withdrawal rule, duplicate merging, no-handler and applicant-as-handler rules) and `nodes`. Node types are `approve` (approval), `handle` (handling), `branch` (condition branch) and `cc` (CC), and each node has a stable `key`. Handlers go in `assignee`: `{ "type": "role", "role": "<role>" }` or `{ "type": "users" }`, with the actual people in the people file. A node's available actions go in `actions`, and its own notifications in `notifications`.

```json
{
  "start": { "draft": true, "initiators": [{ "type": "role", "role": "member" }] },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    { "key": "mgr", "type": "approve", "name": "node.mgr", "assignee": { "type": "role", "role": "manager" } },
    {
      "key": "amount",
      "type": "branch",
      "branches": [
        { "key": "large", "when": "values.amount > 50000", "nodes": [
          { "key": "cfo", "type": "approve", "assignee": { "type": "users" } }
        ] },
        { "key": "normal", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "to": [{ "type": "applicant" }] }
  ]
}
```

### permissions.json

The field permission matrix: each field takes `hide`, `read`, `edit` or `req` (required) per column, and a missing cell is `hide`. The columns are `start`, `resubmit` and the key of each approval, handling and CC node; a CC column takes only `hide` or `read`.

```json
{
  "fields": {
    "amount": { "start": "req", "resubmit": "edit", "mgr": "read", "cfo": "read", "cc": "read" }
  }
}
```

### notifications.json

Optional approval-wide notification defaults under `events`, one entry per event: `channels` is an array of channel types (`[]` sends nothing), and `title` and `body` are locale keys. Node overrides go on the node in `flow.json`.

```json
{
  "events": {
    "todo": { "title": "notice.todo.title" },
    "cc": { "channels": [] }
  }
}
```

### env.json

The named people of this environment, by username: applicants in `start.users`, nodes in `nodes.<node key>.users`, and scope conditions in `scopes`. `env.<name>.json` holds the people of one environment and is selected by `APPROVALS_ENV_FILE`. People files are not part of the definition hash, and `push` and `pull` never write them.

```json
{
  "start": { "users": ["alice"] },
  "nodes": { "cfo": { "users": ["grace"] } }
}
```

### model.json

The approval request fields. `fields` is an ordered array; each field has a `name` and a storage `type`, with `interface` for the field type, `ui` for display and `validation` for constraints. `nullable: false` means a value is required even in a saved draft. Use `belongsTo` with `target` to select an existing business record, `hasOne` or a subtable for new detail data, and `target: "files"` for attachments. Field labels and option texts go in `locales/` as `field.<name>` and `option.<name>.<value>`.

```json
{
  "fields": [
    { "name": "reason", "type": "text" },
    { "name": "amount", "type": "decimal", "interface": "money", "scale": 2, "validation": { "minimum": 0 } },
    { "name": "receipt", "type": "belongsTo", "target": "files" }
  ]
}
```

### tests

Each `*.test.json` under `tests/` is one case. `tests/fixtures/people.json` defines the test people and their roles, and `tests/fixtures/documents.json` defines reusable form values. A case runs steps (`submit`, `approve`, `reject`, `return`, `resubmit` and others, with `as` naming who acts) and asserts with `expect` on the path, open tasks, the request, visible fields, copies, notifications or business writes.

```json
{
  "title": "Exactly 5000 skips the CFO",
  "steps": [
    { "action": "submit", "values": { "amount": 5000 } },
    { "action": "approve", "as": "mike" },
    { "expect": "document", "status": "approved" }
  ]
}
```

## Notification events

| Event | When it is sent | Recipients | Node override |
| --- | --- | --- | --- |
| `todo` | A task becomes ready to handle, including the next person in a sequential approval and after a transfer or assignment | The task's handler | Approval, handling |
| `urge` | A reminder is recorded | The handlers reminded | Approval, handling |
| `unassigned` | No handler was found and the request goes to an administrator | Approval request administrators | Approval, handling |
| `cc` | A CC node sends its copies | The CC recipients | CC |
| `approved` | The request is approved | The applicant | — |
| `rejected` | The request is rejected | The applicant | — |
| `returned` | The request is returned to the applicant for changes | The applicant | — |
| `terminated` | An administrator terminates the request | The applicant | — |

Set the application defaults per language in the approval group under **System settings › Notifications › Notification kinds**; settings on the approval and its nodes override them. Texts can use variables such as `{{document.title}}`, `{{values.<field>}}`, `{{node.name}}` and `{{action.comment}}`, limited to fields the recipient can see. A withdrawal or cancellation by the applicant sends no outcome notification.

## Error codes

| Code | Meaning and what to do |
| --- | --- |
| `NOT_INITIATOR` | You are not among the current version's applicants |
| `NOT_PARTICIPANT` | You are not this request's applicant, handler or CC recipient, and cannot view all approval requests |
| `APPROVAL_DISABLED` | The approval is disabled, or its current version has not been enabled |
| `ACTION_NOT_ALLOWED` | The node does not allow this action (reject, transfer, add signer) |
| `WITHDRAW_NOT_ALLOWED` | The withdrawal rule does not allow withdrawing |
| `COMMENT_REQUIRED` | This action requires a comment |
| `FIELD_NOT_WRITABLE` | A field that is read-only or hidden at the current step was submitted |
| `MODEL_INVALID` | The submitted data does not match the field definitions of the locked version |
| `URGE_TOO_FREQUENT` | A reminder was already sent within the hour |
| `DOCUMENT_CHANGED` | Someone else handled or changed the request; refresh and try again |
| `HOOK_REJECTED` | An intercepting hook rejected the action; correct the fields it names |
| `HOOK_FAILED` | A hook failed to compile or run; check the diagnostics and logs |
| `DRAFT_CHANGED` | The version's revision is out of date; read it again, merge and save |
| `VERSION_ACTIVE` | An Agent cannot change the current version of an enabled approval directly: copy it as a new version, switch versions or disable the approval |
| `VERSION_FROZEN` | The version is frozen; copy it and change the copy |
| `DRAFT_NOT_EDITABLE` | The environment does not allow online changes to definitions; deliver the change with Git |
| `ENV_MISSING` | A step has no named people; fill them in before enabling |
| `ENV_UNUSED` | A people file has people or scopes the flow no longer refers to; remove them at the file and field named |
| `MANAGER_UNAVAILABLE` | A handler is the applicant's direct manager, but the application has no organization structure; use a role, or add an organization structure first |
| `DRAFT_HAS_ERRORS` | The version has check errors and cannot be simulated or enabled |
| `CODE_NOT_ALLOWED` | A page or hook was changed without the code permission |
| `AGENT_NOT_ALLOWED` | Only a person can do this, or the application turned off Agent writes |
| `PERMISSION_DENIED` | A required approval permission is missing |
| `KEY_EXISTS` | The key of the new approval is already in use |
| `APPROVAL_BUSY` | The approval is being published, imported or enabled; try again shortly |
| `UI_COMPILE`, `UI_IMPORT` | A custom page failed to compile, or imports a package not listed in `ui.packages` |
| `INVALID_PACKAGE` | The uploaded approval package is not a readable ZIP, has an unsafe path or lacks an approval directory |
