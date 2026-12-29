---
title: CLI reference
metaDescription: "Reference for the NocoBase 3 application CLI (pnpm nocobase), package quality scripts, configuration and store editing, database and backup operations, OpenAPI/authorization/locale checks, plugin registration and eject, skills sync, and JSON automation."
---

This page covers the application's `nocobase` command (`@nocobase/app-cli`), default template `package.json` scripts, and the `@nocobase/create-plugin` and `@nocobase/create-portal` scaffolders. For app creation and production deployment, see [Create and start an app](../../manual/start/create-and-start.md) and [Deployment](../../manual/operations/deployment/overview.md); for hands-on development, see [Write your first plugin](../plugins/start/first-plugin.md) and [Write your first portal](../portal/start/first-portal.md).

## Entry points

NocoBase 3 applications require Node.js 24+ and pnpm (check `packageManager` in your project's `package.json`). Always run `pnpm nocobase` rather than a bare `nocobase`, so pnpm resolves the application's own `@nocobase/app-cli` binary instead of any unrelated global installation.

From the application source root:

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

Only `pnpm dev`, `pnpm build`, `pnpm start` and the quality scripts (`pnpm check`, `pnpm check:packages`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, etc.) are package scripts. Every other operation runs through `pnpm nocobase <topic> <command>` (older aliases such as `pnpm db:apply` or `nocobase app db apply` do not exist). CLI commands operate on files and databases directly and do not require `pnpm dev` to be running.

Built deployments write `dist/cli/index.js`. From a deployed application root (or any directory pointing to `dist/`):

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

Deployments include only runtime topics (`backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, application commands and plugin runtime commands). Development topics (`authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start`) exist only in a source checkout.

## Package scripts

Default template `package.json` scripts provide standard development and verification entry points:

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server and Vite client |
| `pnpm build` | Build workspace dependencies, server, client, `dist/cli/index.js` and `dist/variables.json` |
| `pnpm start` | Start the built application |
| `pnpm check` | Run the full verification pipeline: `pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | Verify every internal workspace package under `packages/**` declares a non-empty `check` script and execute all of them |
| `pnpm lint` / `pnpm lint:fix` | Run Oxlint (type-aware, warnings denied) and UI lint checks |
| `pnpm format` / `pnpm format:check` | Format or verify formatting with Prettier |
| `pnpm fix` | Run `pnpm lint:fix && pnpm format` |
| `pnpm typecheck` | Type-check client, node tooling and server tsconfigs (`tsc -b ... --noEmit`) |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Run Vitest suites |
| `pnpm test:e2e` | Run Playwright end-to-end tests |

Build a target-specific deployment archive with:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` selects the server OS, architecture and libc (such as `linux-x64` or `linux-arm64-musl`); `--node-version` selects the target Node major; `--tar` writes `storage/exports/dist.tar.gz`.

## Built-in command index

"Source" means development checkouts only; "Both" means both source checkouts and built `dist/` deployments. Plugins can contribute additional topics; run `pnpm nocobase commands --json` to inspect the full live command tree, arguments, flags and capabilities.

| Command | Environment | Purpose and key options |
| --- | --- | --- |
| `commands` / `info` | Both | Inspect command tree (`commands --json` lists source, args, flags and capabilities) / inspect app info |
| `dev` / `build` / `start` | Source | Develop, build and start built output |
| `dist check` / `dist retarget` | Source | Validate an existing `dist/` or retarget its native dependencies for another platform |
| `screenshot` | Source | Capture browser screenshots against the application for verification |
| `config init` | Both | Create `config.yml` from `config.example.yml` (`--dialect`, `--config`, `--force`); does not install drivers |
| `config get [path...]` | Both | Read effective values and provenance (`--explain`, `--json`) |
| `config list` | Both | List configuration paths (`--section`, `--path`, `--editable`, `--status customized`) |
| `config set <key=value...>` | Both | Edit configuration (`--from-env`, `--literal`, `--json-value`, `--from-file`, `--stdin`, `--target auto\|file\|store`, `--dry-run`, `--if-revision`, `--fail-on-shadowed`) |
| `config unset <path...>` | Both | Remove keys from YAML or reset runtime store overrides (`--target auto\|file\|store`, `--entry`, `--dry-run`, `--if-revision`) |
| `config status` | Both | Show every instance's config revision, online status, pending restarts and errors |
| `config store export` / `import` / `clear` | Both | Export (with secrets sealed), import or clear runtime store entries |
| `config check` | Both | Validate configuration and check missing plugin sections (`--no-connect`, `--connect`, `--strict`) |
| `config env` | Both | List declared environment variables (`--section`, `--missing-required`) |
| `config variables` / `config manifest` | Both | Emit deployment variable metadata (`dist/variables.json`) / section rules and path types (`dist/config-manifest.json`); supports `--out` |
| `db apply` | Both | Apply pending migrations and seeds (`--connection`, `--all`, `--dry-run`) |
| `db rollback` / `db redo` | Both | Roll back or roll back and reapply the latest migration batch (requires `--force` non-interactively) |
| `db reset` | Both | Drop and recreate managed tables (destructive; requires `--force` non-interactively) |
| `db repair` | Both | Repair migration checksums after deliberate schema-neutral edits (`--dry-run`, `--force`) |
| `db unlock` | Both | Release a stale migration lock (`--force` only when confirmed no live run holds it) |
| `db sample` | Development only | Load outstanding sample seeds and service registrations (refused in deployments) |
| `collections generate` / `collections doctor` | Both | Regenerate `database/<connection>/collections/` (`--check`) / diagnose schema drift (`--fix`) |
| `openapi check` | Both | Validate route `describeRoute()` declarations, schemas and Agent read rules (`--all`, `--json`, `--verbose`) |
| `openapi export` | Both | Export OpenAPI 3.1 JSON locally without a running server (`--output`, `--verbose`) |
| `authorization check` | Source | Statically check page, action and record permission declarations without starting the app (`--dir`, `--json`) |
| `locales check` | Both | Verify client and server declare consistent locale resources |
| `secrets status` / `secrets rotate` | Both | Inspect keyring status / rotate encrypted values (`--dry-run`, `--batch-size`) |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | Both | Inspect backup support, create verified `tar.gz` backups, verify integrity, inspect manifest or restore while stopped |
| `plugin inspect <name>` | Source | Inspect plugin entries and integration state without modifying files (`--json`) |
| `plugin register <name>` | Source | Install and register a plugin's Client, Server and CLI entries (`--dry-run`) |
| `plugin unregister <name>` | Source | Unregister a plugin while keeping it in `devDependencies` (`--dry-run`); does not delete business data |
| `plugin remove <name>` | Source | Unregister and uninstall a plugin together with its synchronized Skills (`--dry-run`) |
| `plugin update [name]` | Source | Update a named plugin (or all registered plugins) and synchronize Skills (`--dry-run`) |
| `plugin eject` | Source | Take over ejectable plugin pages or API routes (`--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, `--sync`, `--dry-run`) |
| `package remove <package>` | Source | Remove a direct non-plugin NocoBase package and its Skills (`--dry-run`) |
| `skills sync` | Source | Refresh `.agents/skills/` and `.claude/skills/` from installed packages (`--dry-run`) |
| `cli link` / `cli build` | Source | Link the application's own branded CLI (`nocobase.cli`) locally / pack distributable CLI or runner tarballs (`--runner`, `--universal`) |

## Configuration and runtime store commands

Inspect effective configuration and decide which layer controls a path before writing:

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain`:** Reports the effective value, active source (`defaults`, `deployment`, `store`, `env` or `runtime`), write policy, `recommendedTarget`, active store name, and `revisions.file` / `revisions.store` for optimistic concurrency (`--if-revision`).
- **`config set --from-env`:** Reads a secret from an existing environment variable into `config.yml` or the store without placing the secret on the command line (or use `--from-file` / `--stdin` for JSON batches and `--json-value` for arrays/objects such as `config.locked`). Passing an existing env variable name to a sensitive setting without `--from-env` is refused unless `--literal` is passed.
- **Target selection (`--target auto | file | store`):** `auto` sends writable unlocked paths to the active runtime store (`@nocobase/app-plugin-config`) and bootstrap/offline paths to `config.yml`, failing with `CONFIG_MIXED_TARGET` if a batch mixes both. Pin `--target file` or `--target store` explicitly in scripts and CI.
- **Store migration:** `config store export --file settings.json` exports plain values under `entries` and seals secrets with `secrets.keys` under `sealed`; `config store import settings.json` restores them in one revision; `config store clear` removes stored overrides (including unsealable or obsolete entries). See [Configuration reference](configuration.md).

## Database and collection commands

Database commands accept `--connection <name>` or `--all` (mutually exclusive); omitting both selects the default connection.

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **Preview with `--dry-run`:** `db apply`, `db rollback`, `db redo`, `db reset` and `db repair` support `--dry-run`, which modifies nothing (not even creating a missing SQLite file) and returns `result.plan`.
- **Non-interactive safety (`--force`):** `db reset`, `db rollback`, `db redo` and `db repair` refuse without `--force` outside an interactive terminal (`error.code: FORCE_REQUIRED`, exit code `2`), returning the exact plan in `error.details.plan`. Never add `--force` blindly against meaningful data — `db reset` drops all managed tables.
- **Lock handling:** If a migration lock is held, commands fail with `DATABASE_LOCKED` and report `lockedBy`, `heartbeatAt` and `expired`. Only run `db unlock --force` after confirming no active migration process is running.
- **Sample data:** `db sample` loads pending sample seeds (`sample: true`) and `sampleDataToken` registrations in development; it is refused in production deployments. See [Migrations and seeds](../app/database/migrations.md).

## OpenAPI, authorization and locale checks

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export`:** Boot the application offline against temporary SQLite databases (with in-process queue, jobs and realtime backends), validate every application route's `describeRoute()`, schemas, `$ref` resolution and built-in Agent read policy (`runToken` or `'x-agent-read-opt-out'`), or write the OpenAPI 3.1 document to stdout/`--output`. Pass `--all` to also check plugin and framework routes, and `--verbose` to show application logs on stderr. Match `APP_SERVER_PORT` and `APP_BASE_PATH` when comparing offline exports with a running server's `/api/swagger`.
- **`authorization check`:** Statically analyzes application and plugin sources without starting the app to catch mixed authorization surfaces, missing page/resource bindings, label issues and grant inconsistencies. Dynamic runtime checks still require automated tests.
- **`locales check`:** Verifies client and server locale definitions match. See [Testing and checks](../app/testing.md).

## Plugins, `plugin eject`, packages and Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- Preinstalled optional plugins live in `devDependencies` and provide Agent Skills; `plugin register` moves them into active registration, `plugin unregister` disables them while retaining development files and Skills, and `plugin remove` uninstalls the package and cleans up synchronized Skills.
- **`plugin eject`:** Accepts short plugin names (such as `users`) and never executes plugin code. Modes include `--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check` and `--sync`, all previewable with `--dry-run`. Ejected files live under `client/overrides/` and `server/overrides/` with generated `index.ts` registries. See [Plugin management](../plugins/delivery/build-and-publish.md) and [Plugin eject](../plugins/delivery/source-customization.md).
- **`skills sync`:** Regenerates `.agents/skills/` (and `.claude/skills/`) from installed NocoBase packages and plugins. Never edit synchronized copies directly; edit source Skills in the package and re-sync. See [Plugin Skills](../plugins/delivery/plugin-skills.md).

## Plugin scaffolder (`@nocobase/create-plugin`)

Run from an existing App root to scaffold a local plugin under `packages/app-plugin-<name>/` and wire it into the pnpm workspace (pass at least one `--with` or `--empty`; they cannot be combined):

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| Option | Purpose |
| --- | --- |
| `--with <capability>` | Repeatable capability selector (`all` selects all 12): `database`, `server.service-providers`, `server.routes`, `server.jobs`, `server.locales`, `client.routes`, `client.components`, `client.service-providers`, `client.react-providers`, `client.locales`, `cli`, `skills` |
| `--empty` | Generate only the package foundation with no runtime entrypoints |
| `--dir <directory>` | Target App directory explicitly (defaults to current working directory) |
| `--display-name <name>` / `--description <text>` | Set human-readable package display name and description |
| `--no-install` | Write plugin and root workspace edits without running `pnpm install` |
| `--dry-run` / `--json` | Validate and preview without writing, or emit the standard JSON envelope (branch on `error.code`) |

Short names (such as `audit-log`) default to `@nocobase/app-plugin-audit-log`; pass a full scoped name (such as `@my-company/app-plugin-audit-log`) to preserve your organization scope. See [Plugin structure](../plugins/start/plugin-structure.md) for the directory and entry mapping of each capability.

## Portal scaffolder (`@nocobase/create-portal`)

Run from an Enterprise App root where `@nocobase/app-plugin-multi-portal` is installed and registered on both Client and Server to scaffold a local portal under `packages/app-portal-<name>/`, install dependencies, and register its Client and Server entries:

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| Option | Purpose |
| --- | --- |
| `--dir <directory>` | Target App directory explicitly (defaults to current working directory) |
| `--template minimal` | Portal template (only `minimal` is currently supported) |
| `--title <locale=text>` | Localized portal title, repeatable (bare text defaults to `en-US`; use `en-US=A=B` when English text contains `=`) |
| `--description <locale=text>` | Localized portal description, repeatable (may be empty) |
| `--key <key>` | Custom URL segment for `/portals/<key>` and `/api/portals/<key>` (defaults to short package name without `app-portal-`; keep stable after publishing) |
| `--icon <name>` | Supported built-in icon name (12 supported icons; defaults to `LayoutGrid`) |
| `--tone <n>` | Integer chart tone from `1` to `5` (defaults to `1`) |
| `--no-install` | Write files only and print follow-up `pnpm install` and `plugin register` commands |
| `--dry-run` / `--json` | Validate and preview the plan and `result.nocobase` without writing, or emit machine-readable JSON |

Generated portals start uninstalled; install and enable them under **System settings › Portals** after database initialization. See [Write your first portal](../portal/start/first-portal.md) and [Portal structure](../portal/start/portal-structure.md).

## Application commands and branded business CLI

- **Application commands (`app` topic):** Files under `cli/commands/` map directly to `pnpm nocobase app ...` (for example, `cli/commands/orders/sync.ts` → `pnpm nocobase app orders sync`). Plugins register commands under their own topic (package name without scope and `app-plugin-` prefix). See [Commands](../app/cli/app-commands.md) and [CLI extensions](../plugins/extensions/cli.md).
- **Branded application CLI (`nocobase.cli`):** Configured in `package.json` under `nocobase.cli` and powered by `@nocobase/app-cli-client`, this standalone CLI lets people and external coding agents sign in via browser device authorization and call endpoints published by `GET /api/cli/manifest`. Use `pnpm nocobase cli link` for local `pnpm exec <bin>` testing and `pnpm nocobase cli build --universal` (or `--runner`) to build distributable tarballs. See [Application CLI client](../app/cli/app-cli.md).

## JSON output, exit codes and automation

Pass `--json` to any supported command (or set `NOCOBASE_CONTENT_TYPE=json` for a session) to receive a single JSON document on stdout while logs and progress go to stderr:

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **`status` values:** `success`, `success-noop` (preview or nothing to change), `partial-success` (inspect `warnings` and remaining items) or `failure` (inspect `error.code`, `error.suggestions` and `error.details`).
- **Exit codes:** `0` for success, `1` for runtime failure, `2` for invalid usage (such as `INVALID_USAGE`, `FORCE_REQUIRED` or `CONFIG_SHADOWED`).
- **Diagnostics:** Set `NOCOBASE_CLI_DEBUG=1` to print redacted underlying error details on stderr when troubleshooting failures. Inspect `pnpm nocobase commands --json` to verify which commands support `--json`, `--dry-run` and `--force` (passthrough commands `dev`, `build` and `start` do not emit the JSON envelope).

## Related documentation

- Write custom project maintenance commands under `cli/commands/`: [Writing app commands](../app/cli/app-commands.md)
- Expose business APIs as a branded end-user CLI: [Application CLI](../app/cli/app-cli.md)
- Contribute CLI commands, build hooks, and dev hooks from plugins: [Developing plugins › CLI extensions](../plugins/extensions/cli.md)
- Built-in configuration sections, environment variables, and `CONFIG_*` codes: [Configuration reference](configuration.md)
