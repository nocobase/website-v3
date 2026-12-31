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

For Pro capabilities (designer, online Agent, custom form pages, external DB write-back), configure commercial registry access first (see [Upgrade and switch editions](../../../manual/operations/upgrade.md)), add the designer code-editor dependencies, and register both plugins together with Community first (switching config to `defineApprovalsProConfig()`):

```bash
pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
pnpm nocobase plugin register approvals approvals-pro
```

Restart the application after registration. For the full list of public approval service tokens, see [Service tokens](../../reference/service-tokens.md#agents-approvals-and-knowledge).

> [!NOTE]
> `@nocobase/app-plugin-approvals` shares no tables, routes, or global identifiers with the deprecated `@nocobase/app-plugin-approval` or `@nocobase/app-plugin-task-center` plugins and does not read or migrate their data.

## Application CLI operations boundary

Operations administrators or authorized local Agents signed in to the [Application CLI](../cli/app-cli.md) can query and manage approvals on a running application via `nocobase-app approvals` (run `nocobase-app approvals --help` to see commands available to your account):

- **Enforces role permissions**: every command runs as the signed-in user with the same permissions as the admin UI.
- **High-risk actions are human-only**: importing approvals, enabling versions, enabling or disabling approvals, deleting approvals or versions, viewing or handling other users' requests, retrying external sync, and executing task handovers reject Agent calls. Authorized Agents can only look up people (`people list`), inspect version status, or preview handovers (`preview-handover`).
- **Typical operational uses**: assigning handlers to candidate versions in Community target environments (see [Handlers in several environments](../../../manual/foundation/approvals/config.md#version-control)), inspecting `retryId` for failed external syncs, or checking versions and delivery history from a terminal.

## Local engineering commands and build verification

Run `pnpm nocobase approvals <command>` from the application repository root to operate on local approval directories and the local application database without signing in or checking approval permissions (add `--json` for structured output: `result` on success, `error.code` and `error.details` on failure; deployment bundles include only `check`). Pro commands require both approval plugins registered in `cli/plugins.ts`.

| Command | Edition | Where it runs | Purpose |
| --- | --- | --- | --- |
| `check [dir]` | Community | Source directory, deployment | Validate one or all approval directories without importing (`--offline` checks files only; `--version <no>` checks against saved version people). Exits 1 on errors |
| `test [dir]` | Community | Source directory | Run `tests/` cases against a temporary SQLite database (`--only <id>`, `--tag <tag>`). Exits 1 on failures |
| `build` | Community | Source directory | Validate all approvals, copy them to `dist/approvals/`, and generate `manifest.json` (runs automatically during `pnpm build`) |
| `verify <dir>` | Community | Source directory | Verify an unpacked deployment bundle matches the current checkout and `manifest.json` |
| `simulate <key> <no> --file <json>` | Pro | Source directory | Simulate path, assignees, and events without creating a request |
| `diff <key> <no>` | Pro | Source directory | Diff against parent, another version (`--against <no>`), or a local directory (`--dir <path>`) |
| `pull` / `status` / `push` | Pro | Source directory | Sync local files with versions in the local database |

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
| `pnpm nocobase approvals pull <key> --version <no>` | Pull a version into `approvals/<key>/` and bind it (`--current` selects the current version, `--dir <path>` sets the directory) |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | Bind without overwriting existing local files |
| `pnpm nocobase approvals status <key>` | Compare local changes against the bound version |
| `pnpm nocobase approvals push <key>` | Write local files back to the bound version while keeping environment people; add `--as version` to deliver a new candidate |

If both sides changed, back up local edits, pull the target version into a temporary directory to merge, and rebind with `pull --version <no> --bind`.

## Configuration and environment variables

Low-level runtime settings live under `approvals` in `config.yml` and take effect after restarting the application. Environment variables override `config.yml`; **an `APPROVALS_*` variable that is set but empty prevents the application from starting**. Options marked Pro below require `@nocobase/app-plugin-approvals-pro` to be registered; omit them when running without Pro.

| Setting | Edition | Values | Default | Environment variable | Description |
| --- | --- | --- | --- | --- | --- |
| `dir` | Community | Path | `approvals/` (`dist/approvals/` when deployed) | `APPROVALS_DIR` | Approval directory path, resolved relative to the application root |
| `agentMaxSteps` | Pro | Positive integer | — | `APPROVALS_AGENT_MAX_STEPS` | Maximum model steps per turn for the online Agent |
| `ui.packages` | Pro | List of npm package names | `[]` | `APPROVALS_UI_PACKAGES` (comma-separated) | Extra third-party packages allowed in custom form pages (must be installed in app `dependencies`) |

## Development and compilation error codes

The codes below occur during approval package authoring, hook type-checking, or custom form page compilation:

| Error code | Meaning and action |
| --- | --- |
| `LOCALE_KEY_MISSING` | Referenced locale key is missing in the default locale; add it before importing |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | Version has validation errors and cannot be simulated or activated, or `revision` is stale and must be reloaded |
| `HOOKS_SHAPE`, `HOOKS_METADATA_REQUIRED`, `HOOKS_DUPLICATE_ID`, `HOOKS_WHEN_INVALID` | Invalid hook path, export, metadata (`id`/`title`/`description`/`kind`), or `when` filter |
| `HOOKS_TYPE`, `HOOKS_UNKNOWN_FUNCTION`, `HOOKS_FUNCTION_NOT_READONLY`, `HOOKS_DATA_NOT_ALLOWED` | Hook type failure, function not registered in `register()`, write function called in an intercept hook, or disallowed approval-table access |
| `UI_COMPILE`, `UI_IMPORT` | Custom form page compilation error or disallowed npm import |
| `INVALID_PACKAGE` | Uploaded approval ZIP package has an invalid structure or format |
