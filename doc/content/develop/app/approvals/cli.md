---
title: CLI
metaDescription: "Manual approval plugin registration, application CLI operation boundaries, local pnpm nocobase approvals engineering commands, version sync, config.yml settings, and development error codes."
---

Reference for manually registering the approval plugins, application CLI operation boundaries, local `pnpm nocobase approvals` engineering commands, low-level `config.yml` configuration, and development error codes.

## Install and register manually

Usually you can ask your Coding Agent to enable the plugin. To register Community manually from the application root:

```bash
pnpm nocobase plugin register approvals
```

This registers the plugin in `server/plugins.ts`, `client/plugins.ts`, and `cli/plugins.ts` (the CLI registration hooks `pnpm build` so build artifacts include approval definitions), creates and registers `server/config/approvals.ts` (using `defineApprovalsConfig()`), and syncs the approval skill.

For Pro capabilities (designer, online Agent, custom form pages, external DB write-back), configure commercial registry access first (see [Upgrade and switch editions](../../../manual/operations/upgrade.md)), then register both plugins together with Community first (switching config to `defineApprovalsProConfig()`; the designer no longer requires `@codemirror/*` or `@lezer/highlight`, so apps that installed them only for the designer can remove them):

```bash
pnpm nocobase plugin register approvals approvals-pro
```

Restart the application after registration. `@nocobase/app-plugin-agents` and `@nocobase/app-plugin-template-print` are optional peer dependencies of Pro: omitting either leaves the rest of Pro (designer, parallel approvals, subflows, delegation, added signers, and standard document printing) working normally while hiding Agent entries or disabling Word print templates. For the full list of public approval service tokens, see [Service tokens](../../reference/service-tokens.md#agents-approvals-and-knowledge).

> [!NOTE]
> `@nocobase/app-plugin-approvals` shares no tables, routes, or global identifiers with the deprecated `@nocobase/app-plugin-approval` or `@nocobase/app-plugin-task-center` plugins and does not read or migrate their data.

## Application CLI operations boundary

Operations administrators or authorized local Agents signed in to the [Application CLI](../cli/app-cli.md) can query and manage approvals on a running application via `nocobase-app approvals` (run `nocobase-app approvals --help` to see commands available to your account):

- **Checked against your permissions**: every command runs as the signed-in user, with the same permissions as the admin UI. Agents are checked the same way: with `documents/view`, for example, an Agent can read requests submitted by others.
- **Commands that need confirmation**: commands marked ✓ under "Confirm" below ask first on your machine, and need `--yes` when run non-interactively. The online Agent cannot run them: it receives `CONFIRMATION_REQUIRED`, even with `--yes`, and a person has to complete the action.
- **Typical operational uses**: copying a used version and assigning handlers in Community target environments (`versions copy` + `versions env set`), checking personal pending tasks (`tasks list --box pending`), inspecting `retryId` for failed external syncs, and managing Pro subflows with `approvals subflows options / issues / source / sources / retry / reassign / continue`.

### Remote commands

CLI access is off by default; an administrator [turns it on](../../../manual/foundation/cli-and-mcp.md) first. Every command below starts with `nocobase-app approvals`, and only required options are shown. Run `nocobase-app approvals <command> --help` for the full list.

The permission column omits the `approvalFlows.` prefix; where permissions are separated by `/`, any one is enough. `versions copy` and commands that need a manage, configure, publish, delete or handover permission also need the view permission of the same group (`flows/view` or `documents/view`).

| Command | Edition | Permission | Confirm | Purpose |
| --- | --- | --- | --- | --- |
| `list` | Community | `flows/view` | | List approvals |
| `get <key>` | Community | `flows/view` | | Show an approval's overview, including `settingsRevision` and the current version |
| `functions list` | Community | `flows/view` | | List registered functions hooks can call |
| `roles list` | Community | `flows/view` | | List roles available as initiators or handlers |
| `people list` | Community | `flows/configure` / `documents/manage` / `documents/handover` | | Look up people and their user IDs |
| `deliveries list <key>` | Community | `flows/view` | | Show an approval's import and delivery records |
| `settings update <key> --revision --enabled` | Community | `flows/publish` | ✓ | Open or close submissions |
| `delete <key>` | Community | `flows/delete` | ✓ | Delete an approval that has no requests |
| `versions list <key>` | Community | `flows/view` | | List versions |
| `versions get <key> <no>` | Community | `flows/view` | | Show a version's people, missing items and files |
| `versions copy <key> <no>` | Community | `flows/configure` / `flows/manage` | | Copy a version, including its people, as a new candidate |
| `versions env set <key> <no>` | Community | `flows/configure` | | Set this environment's handlers |
| `versions enable <key> <no> --revision` | Community | `flows/publish` | ✓ | Use a version |
| `versions delete <key> <no>` | Community | `flows/delete` | ✓ | Delete an unused version |
| `tasks list` | Community | — | | List your own pending, handled and copied tasks |
| `documents list` | Community | `documents/view` | | List all requests |
| `documents get <id>` | Community | `documents/view` | | Show a request's details |
| `documents events list <id>` | Community | `documents/view` | | Show a request's activity |
| `documents terminate <id> --request-id --reason` | Community | `documents/manage` | ✓ | Terminate a request |
| `options` | Pro | `flows/view` | | List the nodes, actions, roles and collections available when designing |
| `data options` | Pro | `flows/view` | | List the connections, tables and fields hooks can access |
| `create` | Pro | `flows/manage` | | Create an approval |
| `import` | Pro | `flows/manage` | ✓ | Import approval packages as candidates |
| `export <key> --version` | Pro | `flows/view` | | Export a version as a ZIP file |
| `versions create <key>` | Pro | `flows/manage` | | Create an editable candidate version |
| `versions editor <key> <no>` | Pro | `flows/view` | | Show a version's files, diagnostics and who changed them |
| `versions edit <key> <no>` | Pro | `flows/manage` | | Change several files of a version |
| `versions file get <key> <no> <path>` | Pro | `flows/view` | | Read one file |
| `versions file put <key> <no> <path>` | Pro | `flows/manage` | | Write one file |
| `versions file delete <key> <no> <path> --revision` | Pro | `flows/manage` | | Delete one file |
| `check <key> <no>` | Pro | `flows/view` | | Check a version |
| `diff <key> <no>` | Pro | `flows/view` | | Compare two versions |
| `simulate <key> <no>` | Pro | `flows/view` | | Simulate the path for a set of values |
| `test run <key>` | Pro | `flows/manage` | | Run test cases |
| `test get <runId>` | Pro | `flows/view` | | Show a test run's results |
| `test cancel <runId>` | Pro | `flows/manage` | | Cancel a test run |
| `preview-handover` | Pro | `documents/handover` | | Preview the tasks a handover would move |
| `handover` | Pro | `documents/handover` | ✓ | Hand over tasks |
| `documents retry-external-sync <id> <effectId>` | Pro | `documents/manage` | ✓ | Retry a failed external sync |
| `subflows options` | Pro | `flows/view` | | List approvals usable as subflows, with their fields |
| `subflows issues` | Pro | `documents/view` | | List subflow issues waiting for an administrator |
| `subflows source <id>` | Pro | `documents/view` | | Show where a subflow request came from |
| `subflows sources --document-ids` | Pro | `documents/view` | | Show the sources of several subflow requests waiting for you to submit |
| `subflows retry <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Retry a failed subflow step |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | Pro | `documents/manage` | ✓ | Change a subflow's initiator |
| `subflows continue <nodeRunId> --attempt` | Pro | `documents/manage` | ✓ | Skip saving the results and continue |

Usage notes:

- **`settings update`**: open or close submissions with `--enabled=true` or `--enabled=false`. Pass the `settingsRevision` returned by `approvals get <key>` as `--revision`. If someone changed the settings in the meantime, you get `SETTINGS_CHANGED`; read them again and retry.
- **`versions enable`**: also opens submissions by default; pass `--enable-flow=false` to keep the current state.
- **`test run`**: returns at once by default while the tests continue in the background. Pass `--wait-ms <milliseconds>` (up to 6000) to wait for the results; if they are not ready by then, use `test get <runId>`.
- **`diff`**: with `--summary-only`, each file shows only its path and kind of change, without contents.
- **`versions get`**: `--names-only` lists file paths only; `--paths` selects the files to read.
- **`check`**: returns `valid`, `errors` (number of errors), `warnings` (number of warnings) and `problems` (details). The command succeeds even when it finds errors, so check `valid` in scripts.
- **Code files**: importing or changing code such as hooks and custom form pages also needs `flows/code`; changing the version in use also needs `flows/publish`.
- **Where they work**: `tasks list` needs a personal sign-in or personal API key; `export` downloads a file, so the online Agent cannot use it.

## Local engineering commands and build verification

Run `pnpm nocobase approvals <command>` from the application repository root to operate on local approval directories and the local application database without signing in or checking approval permissions (add `--json` for structured output: `result` on success, `error.code` and `error.details` on failure; deployment bundles include only `check`). Pro commands require both approval plugins registered in `cli/plugins.ts`.

| Command | Edition | Where it runs | Purpose |
| --- | --- | --- | --- |
| `check [dir]` | Community | Source directory, deployment | Validate one or all approval directories without importing (`--offline` loads registered extensions and department conditions; `--version <no>` checks against saved version people). Exits 1 on errors |
| `list` / `versions list <key>` | Community | Source directory | List approvals and versions in the local development database without restarting |
| `import <dir>` / `enable <key>` / `disable <key>` | Community | Source directory | Import a candidate (including Word templates) or toggle an approval in local development; supports `--dry-run` (development only, bypasses app permissions) |
| `test [dir]` | Community | Source directory | Run `tests/` cases against a temporary SQLite database (`--only <id>`, `--tag <tag>`). Exits 1 on failures |
| `build` | Community | Source directory | Validate all approvals, copy them to `dist/approvals/`, and generate `manifest.json` (runs automatically during `pnpm build`) |
| `verify <dir>` | Community | Source directory | Verify an unpacked deployment bundle matches the current checkout and `manifest.json` |
| `simulate <key> <no>` | Pro | Source directory | Simulate path, assignees, and events via `--file <json>` or inline `--applicant` / `--values` / `--action-steps` (`--path-only` skips hook transactions), without creating a request |
| `diff <key> <no>` | Pro | Source directory | Diff against parent, another version (`--against <no>`), or a local directory (`--dir <path>`); `--summary-only` omits file contents |
| `sync pull` / `sync status` / `sync push` | Pro | Source directory | Sync local files with bound versions in the local database |

In CI or before releasing manually, run from the application root:

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

You can run `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` in a clean checkout to confirm the unpacked bundle matches source.

## Sync local files with a version

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

These commands operate only on local repository files and the local development database (never production) and never write people files:

| Command | Purpose |
| --- | --- |
| `pnpm nocobase approvals sync pull <key> --version <no>` | Pull a version into `approvals/<key>/` and bind it (`--current` selects the current version, `--dir <path>` sets the directory) |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | Bind without overwriting existing local files |
| `pnpm nocobase approvals sync status <key>` | Compare local changes against the bound version |
| `pnpm nocobase approvals sync push <key>` | Write local files back to an unused bound candidate while keeping environment people |

If both sides changed, back up local edits, pull the target version into a temporary directory to merge, and rebind with `sync pull --version <no> --bind`. To deliver an independent new candidate version, run `pnpm nocobase approvals import <dir>`.

## Configuration and environment variables

Low-level runtime settings live under `approvals` in `config.yml` and take effect after restarting the application. Environment variables override `config.yml`; **an `APPROVALS_*` variable that is set but empty prevents the application from starting**. Options marked Pro below require `@nocobase/app-plugin-approvals-pro` to be registered; omit them when running without Pro.

| Setting | Edition | Values | Default | Environment variable | Description |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Path | `approvals/` (`dist/approvals/` when deployed) | `APPROVALS_DIR` | Approval directory path, resolved relative to the application root |
| `timeZone` | Community | IANA time zone | Server time zone | `APPROVALS_TIME_ZONE` | Time zone used to compute date segments in document numbers across all approvals (e.g., `Asia/Shanghai`) |
| `agentMaxSteps` | Pro | Positive integer | `200` | `APPROVALS_AGENT_MAX_STEPS` | Maximum model steps per turn for new online approval sessions |
| `env.file` | Pro | Name | Unset (reads `env.json`) | `APPROVALS_ENV_FILE` | E.g. `prod` reads `env.prod.json` and does not fall back to `env.json` when missing |
| `ui.packages` | Pro | List of npm package names | `[]` | `APPROVALS_UI_PACKAGES` (comma-separated) | Extra third-party packages allowed in custom form pages (must be installed in app `dependencies`) |

`approvals.agent` is deprecated and ignored; online Agent editing access is governed entirely by approval flow permissions.

## Development and compilation error codes

The codes below occur during approval package authoring, hook type-checking, or custom form page compilation:

| Error code | Meaning and action |
| --- | --- |
| `LOCALE_KEY_MISSING` | Referenced locale key is missing in the default locale; add it before importing |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | Version has validation errors and cannot be simulated or activated, or `revision` is stale and must be reloaded |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Invalid hook path, export, metadata (`id`/`title`/`description`/`kind`), or `when` filter |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Hook type failure, function not registered in `register()`, write function called in an intercept hook, or disallowed approval-table access |
| `UI_COMPILE`, `UI_IMPORT` | Custom form page compilation error or disallowed npm import |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Fewer than two parallel branches, invalid subflow target/initiator/mapping, or invalid document number format |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | Warning when `flow.json` names user/department IDs directly (prefer `env` or roles); or missing department/role in the target environment blocking activation |
| `INVALID_PACKAGE` | Uploaded approval ZIP package has an invalid structure or format |
