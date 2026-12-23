---
title: Command line and configuration
description: Approval command line, config.yml settings and environment variables, permissions and error codes.
---

## CLI

### Local commands

Run `pnpm nocobase approvals <command>` in the application repository root. These commands work on local files and the database the local application connects to; they do not sign in or check approval permissions. A deployment contains only `check`; the other commands are available only in the application's source directory. Add `--json` for structured output: on success read `result`, on failure read `error.code` and `error.details`. Pro commands need both approval plugins registered in `cli/plugins.ts`.

| Command | Edition | Where it runs | What it does |
| --- | --- | --- | --- |
| `check [dir]` | Community | Source directory, deployment | Checks one approval directory, or every approval under the approval directory, without importing anything. `--offline` checks only the files, without loading the application; `--env prod` checks the people in `env.prod.json` (Pro); `--version <no>` checks one approval directory against the people saved in that version. Exit code 1 on errors |
| `test [dir]` | Community | Source directory | Runs the test cases under `tests/` in a temporary SQLite database. `--only <id>` and `--tag <tag>` choose test cases. Exit code 1 when a test case fails |
| `build` | Community | Source directory | Checks all approvals, copies them to `dist/approvals/` and generates `manifest.json`. Runs automatically with `pnpm build` once the CLI is registered |
| `verify <dir>` | Community | Source directory | Confirms that the approvals in an unpacked deployment output match the current checkout and the build manifest |
| `simulate <key> <no> --file <json>` | Pro | Source directory | Computes the path, handlers and events for a given applicant and field values, without creating a request |
| `diff <key> <no>` | Pro | Source directory | Compares with the parent version; `--against <no>` compares with a given version, `--dir <path>` with a local directory |
| `pull <key>`, `status <key>`, `push <key>` | Pro | Source directory | Syncs a local directory with a version; see [Sync local files with a version](#sync-local-files-with-a-version) |

To view versions, find and set people, or enable a version, work on the running application with the application CLI commands below.

### Application CLI commands

The running application provides `approvals …` commands through the [application CLI](../../../manual/agent/app-cli.md), such as `nocobase-app approvals list`. Sign in to the target environment first; the commands run as the person signed in and check approval permissions one by one. `approvals --help` lists the commands available to you, and `<command> --help` shows the arguments.

In both Community and Pro:

| Group | Commands |
| --- | --- |
| Approvals | `approvals list`, `get`, `settings update`, `delete` |
| Versions | `approvals versions list`, `get`, `enable`, `env set`, `delete` |
| People | `approvals people list` |
| Deliveries | `approvals deliveries list` |
| Requests | `approvals documents list`, `get`, `events list`, `terminate` |

Pro adds these commands. The online Agent also works with them, except `import`, `retry-external-sync`, `tasks list` and `handover`, which only people can run:

| Group | Commands |
| --- | --- |
| Approvals | `approvals create`, `export`, `import` |
| Versions | `approvals versions create`, `copy`, `editor`, `edit`, `file get / put / delete` |
| Checks and tests | `approvals check`, `simulate`, `diff`, `test run / get / cancel` |
| Queries | `approvals options`, `data options`, `functions list` |
| Requests and to-dos | `approvals documents retry-external-sync`, `tasks list`, `preview-handover`, `handover` |

For example, find a user by name in the target environment, then set the people of a version's steps:

```bash
nocobase-app approvals people list --q mike
nocobase-app approvals versions get expense-claim 2 --json
nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<user ID>"]}}'
```

`people list` needs either "Configure approval participants" or "Manage approvals"; in Pro, "Hand over tasks" also works. `versions env set` needs "Configure approval participants", and also "Manage approval flows" for the current version. For `--revision`, use the `revision` returned by `versions get`. `--nodes` takes user IDs by node key; `--file` reads them from a JSON file instead.

With Pro, high-risk approval actions must be carried out by a person: the APIs for importing, using versions, enabling or disabling approvals, deleting, and viewing or handling requests reject calls from Agents. Task handover is also carried out by a person; an Agent that was given the permission can only look up people with `people list` and preview it with `preview-handover`. In Community, an Agent that was given these permissions, acting for someone who also has them, can use versions, enable approvals, delete and terminate, but cannot start or handle requests.

## Build and import with the application

### Check, test and build

From the application root, run in order:

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

- `check --offline` checks only the files. It does not recognize [people chosen by department or superior](files.md#choose-people-by-department-or-superior), and it cannot see the return types of [server functions](hooks.md#call-server-functions). Without `--offline` it loads the application and also checks roles and people against the development database. With errors the command exits with a non-zero status; with only warnings it does not.
- `test` runs the test cases under `tests/` in a temporary database with test people, without touching application data.
- `pnpm build` checks all approvals again and fails on errors. When they pass, it copies `approvals/` to `dist/approvals/` and generates `manifest.json`, which records each approval's content hash and the commit at build time.

In a Community check, files and settings only Pro has (such as `env.prod.json`, `notifications.json`, `steps/` and voting) are reported as `FEATURE_UNAVAILABLE`, and the whole approval package is not imported. Register the Pro plugin or remove them; Pro settings whose value is `false` must also be removed entirely.

Before releasing, you can run `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` in a clean checkout: it builds the application, unpacks the output, and confirms that the approval definitions in the output match the source. Deploy only output from a successful build.

### Import at startup

With import at startup on (`approvals.import.enabled`, on by default), the application checks every approval in the deployment directory each time it starts:

- **A new approval** is imported as V1 and becomes the current version, with the approval left disabled.
- **A changed delivery** creates a candidate, or reuses an existing candidate with the same content; the current version does not change.
- **An unchanged delivery** is skipped. The same delivery is processed only once across repeated restarts; a change in only the commit or the test cases does not count as a change.
- **An approval that cannot be read or fails to import** is logged by key in the startup log; its current version stays the same, and the other approvals are imported as usual.

Deleting a candidate created by a delivery discards that delivery: restarting with the same package does not create it again. To get it back, deliver a definition with different content or people; with Pro you can also import the approval package explicitly.

In Pro, read the import results under Git deliveries in the version history. In Community, read the startup log, and view a version's origin with the application CLI command `approvals versions list <key> --json` (`origin.commit` and `hash`), which you can compare with `dist/approvals/manifest.json`.

## Sync local files with a version

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The sync commands need the commands of both approval plugins registered in `cli/plugins.ts`. They run in the application repository and read and write local files and the database your local application is connected to; they never connect to production. "Online version" here means a version in that database, such as one you changed in the designer of your local application:

| Command | What it does |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | Pulls the given version into `approvals/<key>/` and binds to it; `--current` picks the current version, `--dir <path>` sets the directory |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | Only binds, keeping the local files, when Git source already exists |
| `pnpm nocobase approvals status <key>` | Shows changes on each side: the local files and the bound version |
| `pnpm nocobase approvals push <key>` | Writes the local files back to the bound version, keeping the target environment's people settings |
| `pnpm nocobase approvals push <key> --as version` | Delivers the directory as a new candidate version, waiting for a person to choose to use it |

When both sides have changed, `push` and `pull` report a conflict: back up your local changes, pull the online version into another directory to compare and merge, then bind again with `pull --version <no> --bind`, and check and test. `push` and `pull` do not write people files.

For an approval changed in production, export its package from the designer and merge it into the repository; see [Bring online changes back to the repository](../../../manual/foundation/approvals/versions.md#bring-online-changes-back-to-the-repository).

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

Approval permissions are granted in **System settings › Roles & permissions**: on the "System settings" tab, the "Approvals" row lists the page and the actions of two resources, "Approval flows" and "Approvals". A role needs access to the Approvals page (`page:settings.approvals/access`) and at least one of "View approval flows" and "View all approvals"; with only one of the two, it cannot get into approval management. The approval center needs no permission: everyone who is signed in can open it and sees only their own requests and to-dos.

| Resource | Interface name (action) | What it allows | Grant to the online Agent (Pro) |
| --- | --- | --- | --- |
| Approval flows (`approvalFlows.flows`) | View approval flows (`view`) | Open the "Flows" tab of approval management and the designer (a read-only view in Community), and view approvals, versions and settings | When selected explicitly |
| | Manage approval flows (`manage`) | Create and design approvals, write hook and custom page code, run tests, import and use versions, enable and disable approvals. The role editor marks it as high risk; it is equivalent to system administrator | Must be selected for the Agent explicitly. It can then change versions; only people can use versions and enable or disable approvals |
| | Configure approval participants (`configure`) | Assign this environment's people to versions that have not had a request, including in environments where definitions can only be changed by import; changing the people of the current version also needs "Manage approval flows" | When selected explicitly |
| | Delete approval flows (`delete`) | Delete unused non-current versions, and approvals with no requests | People only |
| Approvals (`approvalFlows.documents`) | View all approvals (`view`) | Open the "Items" tab of approval management and view all requests and their details | Can be selected, but only for previewing task handovers; only people can view requests |
| | Manage approvals (`manage`) | Terminate requests and run custom actions that allow administrators; with Pro, also transfer (as administrator), assign handlers and retry external sync | People only |

With "Follow current user (business operations only)", the online Agent has no approval management permission at all, so it cannot view approvals or configure people either. Select every permission it needs in the Agent's "Custom scope"; it still never exceeds what the current user can do. See [Online Agent permissions and limits](../../../manual/foundation/approvals/design-with-agent.md#online-agent-permissions-and-limits).

Pro adds its own actions to these two resources, such as task handover, and personal approval delegation settings. An Agent given both "Hand over tasks" and "View all approvals" can only look up people and preview a handover; a person must carry it out. Holders of "Manage approval flows", or Agents acting for them, can write hooks that run inside the approval transaction with system-level database permissions, so grant it only to system administrators. When choosing people by role in the designer, the role list comes from the approvals API, so no extra "View users" or role settings permission is needed.

## Error codes

| Error code | Meaning and fix |
| --- | --- |
| `NOT_INITIATOR` | Not among the current version's applicants |
| `NOT_PARTICIPANT` | Not the applicant, a handler or a CC recipient of this request, and without permission to view all requests |
| `APPROVAL_DISABLED` | The approval is not enabled |
| `ACTION_NOT_ALLOWED` | The node does not have this action turned on (reject, transfer, add signer), or the external sync to retry has not failed or may be lost |
| `WITHDRAW_NOT_ALLOWED` | The request is not in progress, or the withdraw rule does not allow withdrawing |
| `COMMENT_REQUIRED` | This action requires a comment |
| `FIELD_NOT_WRITABLE` | A field that is read-only or hidden in the current step was submitted |
| `URGE_TOO_FREQUENT` | Already reminded within the last hour (Pro) |
| `DOCUMENT_CHANGED` | The request has been handled or changed by someone else; refresh and try again |
| `NO_ASSIGNEE` | A step found no handler and the approval is set to `onEmpty: "fail"` (the only option in Community), so the action rolls back; add people to the step and retry |
| `FEATURE_UNAVAILABLE` | Uses a file, field or option the currently registered plugins do not provide. The offline check and the build also report it for [people chosen by department or superior](files.md#choose-people-by-department-or-superior). Check the spelling at the reported file, line and column, and JSON pointer, or register the Pro plugin. `ctx.enqueue` in a hook also needs Pro; see [Call external services](hooks.md#call-external-services) |
| `HOOK_REJECTED` | An intercepting hook rejected the action; make changes according to the returned field hints |
| `HOOK_FAILED` | A hook failed to compile or run, or a function called with `ctx.fn` failed or timed out, and the action rolled back; read the diagnostics and logs, and act again once the service is back |
| `DRAFT_CHANGED` | The version's revision is out of date; read it again and merge before saving |
| `VERSION_ACTIVE` | An Agent cannot change the current version of an enabled approval directly: copy it as a new version, switch versions or disable the approval |
| `VERSION_FROZEN` | The version has had a request, and its definition and people can no longer be changed; deliver a new version, or (Pro) copy it and change the copy |
| `ENV_MISSING` | A step is missing named people; fill them in before using this version |
| `ENV_UNUSED` | The people file has people or scopes the flow no longer references; remove them at the file and field it points to |
| `DRAFT_HAS_ERRORS` | The version has check errors and cannot be simulated or used |
| `LOCALE_KEY_MISSING` | A text key referenced by `flow.json` or another file does not exist in the default language, so the approval package is not imported; add the key |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | A hook file's location, export, `id`/`title`/`description`/`kind` or `when` does not meet the requirements; fix the reported file |
| `HOOKS_TYPE` | A hook failed the type check. With `Invalid delivery mode`, the function's `delivery` does not match how it is called; with `Only post hooks can enqueue functions`, move `ctx.enqueue` to a post hook |
| `HOOKS_UNKNOWN_FUNCTION` | The function a hook calls is not registered, or not registered in `register()` |
| `HOOKS_FUNCTION_NOT_READONLY` | An intercepting hook called a function that writes data |
| `HOOKS_DATA_NOT_ALLOWED` | A hook accessed a connection, table or field that is not allowed; the approval's own tables cannot be read or written |
| `CODE_NOT_ALLOWED` | Pages or hooks were changed without the "Manage approval flows" permission |
| `AGENT_NOT_ALLOWED` | Only a person can do this, or the application has turned off Agent writes |
| `PERMISSION_DENIED` | Missing a required approval permission |
| `KEY_EXISTS` | The new approval's key is already in use |
| `APPROVAL_BUSY` | This approval is being imported or switching versions, or the same external sync is being retried; try again later |
| `UI_COMPILE`, `UI_IMPORT` | A custom page failed to compile, or imported a package not listed in `ui.packages` |
| `INVALID_PACKAGE` | The uploaded approval package is not a readable ZIP, has an unsafe path or lacks an approval directory |

## Common errors

### The check reports `FEATURE_UNAVAILABLE`

The approval package uses a file, field or option that the currently registered plugins do not provide, such as `env.prod.json`, `notifications.json`, `steps/`, voting or transfer settings in Community. Check the spelling at the reported file, line and column, and JSON pointer; if you really need it, register the Pro plugin, otherwise remove these settings together with their keys, even if the value is `false`. In Community, an approval package with such errors is not imported.

### `config check` says `approvals` is not a known section, and `config set approvals.…` reports `UNKNOWN_KEY`

The application has not registered the approvals configuration section. Without registration, the Approvals plugin still reads this section, but the configuration commands do not recognize it. Run `pnpm nocobase plugin register approvals` again (`approvals approvals-pro` for Pro) to add `server/config/approvals.ts` and its registration; both commands then validate the approvals configuration. See [Configuration and environment variables](#configuration-and-environment-variables).

### The startup log says `editable` or `import.activate` no longer takes effect

These settings have been removed, as have `draft` and `activateOnSave`. Online changes and Git delivery coexist in every environment, and permissions decide who can change things online; every delivery creates a candidate that a person chooses to use. Just remove these settings. `import.only` is deprecated and no longer limits imports.

### Changing `approvals.ui.packages` in `config.yml` has no effect

When the deployment sets the environment variable `APPROVALS_UI_PACKAGES`, it replaces the whole list in `config.yml`, so change the environment variable. The same goes for other `APPROVALS_*` variables: environment variables take precedence.

### Startup reports `APPROVALS_… is set but empty`

The deployment defines this environment variable without a value. An empty variable neither keeps the `config.yml` value nor falls back to the default. Remove the variable to use the `config.yml` setting, or give it a value.
