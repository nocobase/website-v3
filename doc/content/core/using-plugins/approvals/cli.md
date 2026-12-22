---
title: Command line and configuration
description: Approval command line, config.yml settings and environment variables, permissions and error codes.
---

## CLI

### Local commands

Run `pnpm nocobase approvals <command>` in the application repository root. These commands read and write local files and the development database; they do not sign in or check approval permissions, and can only write to the development application. Add `--json` for structured output: on success read `result`, on failure read `error.code` and `error.details`. Pro commands need both approval plugins registered in `cli/plugins.ts`.

| Command | Edition | What it does |
| --- | --- | --- |
| `info` | Community | Shows information about the application and the approval directory |
| `options [--include-collections]` | Community | Lists roles with member counts and available custom actions (`actionExtensions`), optionally with the business collections whose fields can be imported |
| `data options` | Community | Lists the business collections, fields and operations hooks can read and write |
| `people --q <name>` | Community | Finds users by name, username or email to get user IDs |
| `check [dir]` | Community | Checks one approval directory, or every approval under the approval directory. `--offline` checks only the files, `--env prod` checks the people in `env.prod.json` (Pro), `--version <no>` checks against saved people without delivering. Exit code 1 on errors |
| `test [dir]` | Community | Runs the test cases under `tests/` in a temporary SQLite database. `--only <id>` and `--tag <tag>` choose test cases. Exit code 1 when a test case fails |
| `versions list <key>` | Community | Lists versions, the current version, status, frozen state and revision |
| `versions env set <key> <no> --file <json>` | Community | Sets the people of an unfrozen version; needs the latest revision |
| `build` | Community | The build hook: checks all approvals, copies them to `dist/approvals/` and generates `manifest.json`. Runs automatically with `pnpm build` once the CLI is registered |
| `verify <dir>` | Community | Confirms that the approvals in an unpacked deployment output match the current checkout and the build manifest |
| `simulate <key> <no> --file <json>` | Pro | Computes the path, handlers and events for a given applicant and field values, without creating a request |
| `diff <key> <no>` | Pro | Compares with the parent version; `--against <no>` compares with a given version, `--dir <path>` with a local directory |
| `pull <key>`, `status <key>`, `push <key>` | Pro | Syncs a local directory with a version; see [Sync local files with the application](../../../manual/foundation/approvals/versions.md#sync-local-files-with-the-application) |

### Application CLI commands

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Once the Pro plugin is registered, the running application provides `approvals …` commands through the [application CLI](../../../manual/agent/app-cli.md), which the online Agent also uses. They run as the caller and check approval permissions one by one; run `approvals --help` to see the commands available to you. With Community alone, these commands do not exist.

| Group | Commands |
| --- | --- |
| Approvals | `approvals list`, `get`, `create`, `settings get`, `export`, `import` |
| Versions | `approvals versions list`, `get`, `create`, `copy`, `editor`, `edit`, `file get / put / delete`, `env set`, `ui` |
| Checks and tests | `approvals check`, `simulate`, `diff`, `test run / get / cancel` |
| Queries | `approvals options`, `options fields`, `people`, `data options`, `functions list`, `fields`, `initiators` |
| Deliveries | `approvals deliveries list <key>` |
| Requests | `approvals documents list / get / events / retry-external-sync`, `tasks list / groups / counts`, `start-form`, `preview-path` |

The APIs for importing, using versions, enabling approvals, deleting and handling requests reject calls from Agents.

## Configuration and environment variables

Settings go in the `approvals` section of `config.yml`; restart the application after changing them. Environment variables take precedence over `config.yml`; an `APPROVALS_*` variable that is set but empty prevents the application from starting. In Community, Pro settings cause `FEATURE_UNAVAILABLE`, and the application does not start.

| Setting | Edition | Values | Default | Environment variable | Description |
| --- | --- | --- | --- | --- | --- |
| `import.enabled` | Community | `true` / `false` | `true` | `APPROVALS_IMPORT` | Whether to import from the approval directory at startup; every delivery only creates or reuses a candidate version |
| `import.only` | Community | `all` / `new` | — | `APPROVALS_IMPORT_ONLY` | Deprecated; no longer limits which approvals are imported |
| `dir` | Community | Path | `approvals/` beside `database/`, `dist/approvals/` when deployed | `APPROVALS_DIR` | The approval directory; relative paths resolve from the application root |
| `agent` | Pro | `true` / `false` | `true` | — | Whether the online Agent can create approvals and change candidate versions |
| `agentMaxSteps` | Pro | Positive integer | — | `APPROVALS_AGENT_MAX_STEPS` | The online Agent's maximum model steps per conversation turn |
| `env.file` | Pro | Name | Unset, reads `env.json` | `APPROVALS_ENV_FILE` | For example, `prod` reads `env.prod.json`; when the file does not exist, no people are provided, and it does not fall back to `env.json` |
| `ui.packages` | Pro | List of npm package names | `[]` | `APPROVALS_UI_PACKAGES` (comma-separated) | Extra packages custom pages can import; they must be in the application's `dependencies`. `lucide-react` is always available |

`draft`, `activateOnSave`, `editable` and `import.activate` have been removed: online changes and Git delivery coexist in every environment, permissions decide who can change things online, and a person chooses to use every delivery. When these are configured, the startup log says they no longer take effect.

`pnpm nocobase plugin register approvals` creates `server/config/approvals.ts` and registers the `approvals` section in `server/config/index.ts`. With the section registered, `pnpm nocobase config check` validates `approvals`, `config set approvals.<item>=<value>` validates before writing, and `config variables` lists these environment variables. For Community, the generated file is:

```ts
// server/config/approvals.ts
import {
  defineApprovalsConfig,
  type ApprovalsConfigInput,
} from '@nocobase/app-plugin-approvals/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

const approvals: AppConfigFactory<ApprovalsConfigInput> =
  defineApprovalsConfig();

export default approvals;
```

When you register Pro with `pnpm nocobase plugin register approvals approvals-pro`, the file switches to the Pro configuration, so the command line and server share the Pro settings:

```ts
// server/config/approvals.ts
import { defineApprovalsProConfig } from '@nocobase/app-plugin-approvals-pro/server';

const approvals: ReturnType<typeof defineApprovalsProConfig> =
  defineApprovalsProConfig();

export default approvals;
```

`plugin unregister approvals-pro` puts the Community file back. If you have changed the file, the commands keep it and name it, and you switch the factory yourself; with Pro registered and the Community factory still in place, startup lists the missing settings. If the plugin was registered before this file existed, run the registration command again to add it.

Without registration, the Approvals plugin still reads and uses this section, but `config check` only says `approvals` is not a known section, `config set` writes without approval-specific checks, and an empty `APPROVALS_*` variable is caught only at startup. Once registered, these two commands also catch empty variables. We recommend registering it in every application that uses the Approvals plugin.

Invalid values make the application fail to start; settings that do not take effect are reported at startup.

## Permissions

Approval permissions are granted in **System settings › Roles & permissions**: on the "System settings" tab, the "Approvals" row lists the actions of two resources, "Approval flows" and "Approvals". A role needs at least "View approval flows" or "View all approvals" to open approval management. The approval center needs no permission: everyone who is signed in can open it and sees only their own requests and to-dos.

| Resource | Interface name (action) | What it allows | Grant to the online Agent |
| --- | --- | --- | --- |
| Approval flows (`approvalFlows.flows`) | View approval flows (`view`) | Open the "Flows" tab of approval management and the designer (a read-only view in Community), and view approvals, versions and settings | Yes |
| | Manage approval flows (`manage`) | Create and design approvals, write hook and custom page code, run tests, import and use versions, enable and disable approvals. The role editor marks it as high risk; it is equivalent to system administrator | Can change candidate versions; only people can use versions and enable or disable approvals |
| | Configure approval participants (`configure`) | Assign this environment's people to unfrozen versions, including in environments where definitions can only be changed by import | Yes |
| | Delete approval flows (`delete`) | Delete unused non-current versions, and approvals with no requests | People only |
| Approvals (`approvalFlows.documents`) | View all approvals (`view`) | Open the "Items" tab of approval management and view all requests and their details | — |
| | Manage approvals (`manage`) | Terminate requests and run custom actions that allow administrators; with Pro, also transfer (as administrator), assign handlers and retry external sync | People only |

Pro adds its own actions to these two resources, such as task handover, and personal approval delegation settings. Holders of "Manage approval flows", or Agents acting for them, can write hooks that run inside the approval transaction with system-level database permissions, so grant it only to system administrators. When choosing people by role in the designer, the role list comes from the approvals API, so no extra "View users" or role settings permission is needed.

## Error codes

| Error code | Meaning and fix |
| --- | --- |
| `NOT_INITIATOR` | Not among the current version's applicants |
| `NOT_PARTICIPANT` | Not the applicant, a handler or a CC recipient of this request, and without permission to view all requests |
| `APPROVAL_DISABLED` | The approval is disabled, or the current version is not yet enabled |
| `ACTION_NOT_ALLOWED` | The node does not have this action turned on (reject, transfer, add signer) |
| `WITHDRAW_NOT_ALLOWED` | The withdraw rule does not allow withdrawing |
| `COMMENT_REQUIRED` | This action requires a comment |
| `FIELD_NOT_WRITABLE` | A field that is read-only or hidden in the current step was submitted |
| `URGE_TOO_FREQUENT` | Already reminded within the last hour (Pro) |
| `DOCUMENT_CHANGED` | The request has been handled or changed by someone else; refresh and try again |
| `NO_ASSIGNEE` | A step found no handler and the approval is set to `onEmpty: "fail"` (the only option in Community), so the action rolls back; add people to the step and retry |
| `FEATURE_UNAVAILABLE` | Uses a file, field or option the currently registered plugins do not provide. The offline check and the build also report it for [people chosen by department or superior](files.md#choose-people-by-department-or-superior). Check the spelling at the reported file, line and column, and JSON pointer, or register the Pro plugin |
| `HOOK_REJECTED` | An intercepting hook rejected the action; make changes according to the returned field hints |
| `HOOK_FAILED` | A hook failed to compile or run; read the diagnostics and logs |
| `DRAFT_CHANGED` | The version's revision is out of date; read it again and merge before saving |
| `VERSION_ACTIVE` | An Agent cannot change the current version of an enabled approval directly: copy it as a new version, switch versions or disable the approval |
| `VERSION_FROZEN` | The version is frozen, and its definition and people can no longer be changed; deliver a new version, or (Pro) copy it and change the copy |
| `ENV_MISSING` | A step is missing named people; fill them in before using this version |
| `ENV_UNUSED` | The people file has people or scopes the flow no longer references; remove them at the file and field it points to |
| `DRAFT_HAS_ERRORS` | The version has check errors and cannot be simulated or used |
| `LOCALE_KEY_MISSING` | A text key referenced by `flow.json` or another file does not exist in the default language, so the approval package is not imported; add the key |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | A hook file's location, export, `id`/`title`/`description`/`kind` or `when` does not meet the requirements; fix the reported file |
| `HOOKS_DATA_NOT_ALLOWED` | A hook accessed a connection, table or field that is not allowed; the approval's own tables cannot be read or written |
| `CODE_NOT_ALLOWED` | Pages or hooks were changed without the "Manage approval flows" permission |
| `AGENT_NOT_ALLOWED` | Only a person can do this, or the application has turned off Agent writes |
| `PERMISSION_DENIED` | Missing a required approval permission |
| `KEY_EXISTS` | The new approval's key is already in use |
| `APPROVAL_BUSY` | This approval is being imported or switching versions; try again later |
| `UI_COMPILE`, `UI_IMPORT` | A custom page failed to compile, or imported a package not listed in `ui.packages` |
| `INVALID_PACKAGE` | The uploaded approval package is not a readable ZIP, has an unsafe path or lacks an approval directory |
