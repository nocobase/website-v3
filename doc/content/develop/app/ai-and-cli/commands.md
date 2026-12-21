---
title: Application and plugin commands
metaDescription: Author auto-discovered AppCommand CLI commands under cli/commands/, integrate plugin CLI contributions in cli/plugins.ts, follow the JSON envelope and discovery contract, and test deployment builds.
---

Applications run local maintenance, diagnostics, and data exports through `pnpm nocobase`. You can author application-owned commands under `cli/commands/` and enable reusable plugin commands in `cli/plugins.ts`.

Always invoke commands with `pnpm nocobase <topic> <command>` rather than a bare `nocobase` binary so pnpm resolves the application's own `@nocobase/app-cli` dependency. Only `pnpm dev`, `pnpm build`, `pnpm start`, and quality scripts (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`) are package scripts; all other commands run through `pnpm nocobase`.

This guide targets developers and operators working inside the application directory. To expose server-side business commands to users or coding agents over the network, see [Application CLI client](app-cli.md). To author and publish a plugin's `./cli` entry, see [CLI extensions](../../plugins/delivery/cli-extensions.md).

## Directory layout and auto-discovery

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # Helper module, skipped by discovery
└── plugins.ts              # Plugin CLI registration
```

Every file under `cli/commands/` that default-exports an `AppCommand` subclass is automatically discovered beneath the `app` topic based on its relative path, with no index file to maintain (`cli/commands/sync-orders.ts` becomes `pnpm nocobase app sync-orders`, and `cli/commands/statuses/export.ts` becomes `pnpm nocobase app statuses export`).

Follow these discovery and packaging rules:

- Files and directories prefixed with `_`, as well as directories named `lib`, are skipped so helper modules can live beside commands.
- Never name a directory under `cli/commands/` `dist`, `build`, `coverage`, or `generated`; project gitignore, formatting, and lint rules ignore those names.
- Every application command compiles into `dist/cli/` and ships in deployments, so runtime imports must be declared in production `dependencies`. Application commands have no development-only mode; put source-only generators in project scripts or a plugin's `devCommands`.
- Keep top-level imports limited to `@nocobase/app-cli`, `@oclif/core`, and Node built-ins because `--help` and command discovery import every command module. Dynamically `await import(...)` heavier dependencies inside `run()`, and never open database connections at module scope.

## Write an application command

The example below reads the `appStatuses` dictionary created in [Migrations and seeds](../database/migrations-and-seeds.md) and exports it to JSON without overwriting existing files.

Create `cli/commands/statuses/export.ts`:

```ts
// cli/commands/statuses/export.ts
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { Flags, type Interfaces } from '@oclif/core';

export interface StatusExportResult {
  readonly file: string;
  readonly count: number;
  readonly written: boolean;
}

export default class ExportStatuses extends AppCommand {
  static override summary = 'Export the application status dictionary.';
  static override examples = [
    '<%= config.bin %> <%= command.id %> --dry-run --json',
    '<%= config.bin %> <%= command.id %> --output ./statuses.json --json',
  ];
  static override flags: {
    output: Interfaces.OptionFlag<string | undefined>;
    'dry-run': Interfaces.BooleanFlag<boolean>;
  } = {
    output: appPath({ description: 'Write a new JSON file at this path.' }),
    'dry-run': Flags.boolean({
      default: false,
      description: 'Read the dictionary without writing a file.',
    }),
  };

  async run(): Promise<StatusExportResult> {
    const { flags } = await this.parse(ExportStatuses);
    const { databaseManagerToken } = await import('@nocobase/db');
    const result = await this.withApp(async ({ app }) => {
      app.registerProviders();
      const database = app.container.resolve(databaseManagerToken);
      const rows = await database.repository('appStatuses').findMany({
        select: (s) => s.fields('code', 'title'),
        sort: (s) => [s.field('code').asc()],
        limit: 101,
      });
      if (rows.length > 100) {
        throw new CommandError('This example exports at most 100 statuses.', {
          code: 'EXPORT_LIMIT_EXCEEDED',
          suggestions: ['Add pagination before exporting larger dictionaries.'],
        });
      }

      const file = flags.output ?? app.paths.storage('exports/statuses.json');
      if (flags['dry-run'] || rows.length === 0) {
        return { file, count: rows.length, written: false };
      }
      try {
        await mkdir(dirname(file), { recursive: true });
      } catch (cause) {
        throw new CommandError('The output directory could not be prepared.', {
          code: 'EXPORT_WRITE_FAILED',
          cause,
        });
      }
      try {
        await writeFile(file, JSON.stringify(rows, null, 2) + '\n', {
          encoding: 'utf8',
          flag: 'wx',
        });
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code === 'EEXIST') {
          throw new CommandError('The output file already exists.', {
            code: 'OUTPUT_EXISTS',
            exit: 2,
            suggestions: ['Choose another path with --output.'],
          });
        }
        throw new CommandError('The export file could not be written.', {
          code: 'EXPORT_WRITE_FAILED',
          cause,
        });
      }
      return { file, count: rows.length, written: true };
    });

    if (!result.written) this.setStatus('success-noop');
    this.log(result.written
      ? `Exported ${result.count} statuses to ${result.file}.`
      : `No file written: ${result.count} statuses; target ${result.file}.`);
    return result;
  }
}
```

Run it from the application root:

```bash
pnpm nocobase app statuses export --help
pnpm nocobase app statuses export --dry-run --json
pnpm nocobase app statuses export --output ./statuses.json --json
```

Re-running the last command with the same path fails with `OUTPUT_EXISTS` and exit code `2` without overwriting the file.

### Choose the application facilities and resolve paths

| Need | Entry point |
| --- | --- |
| Locate files in the application | `this.rootDir` (loads no application runtime) |
| Read configuration, paths, or environment | `await this.withApp(async ({ app, env }) => ...)` |
| Resolve database or business services | Call `app.registerProviders()` inside `withApp()`, then use `app.container` |
| Run full startup lifecycle | Call `await app.start()` inside `withApp()` only when providers must be running |

`withApp()` creates the application from `server/app`, runs the callback, and shuts down and destroys the runtime even if the callback throws. Cleanup failures emit warnings instead of marking completed work as failed. Avoid `await app.start()` unless necessary, because starting also starts background consumers and schedules. Use `app` only inside the callback and return plain data.

Local commands use application configuration directly and do not inherit browser sessions or user data scopes. Validate identity explicitly for user-bound actions or expose them through protected HTTP APIs; see [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md).

For file paths, declare options with `appPath({ description, default })`. User-supplied relative paths resolve from the current working directory while declared defaults resolve from the application root; `run()` always receives an absolute path. Compute storage defaults with `app.paths.storage()` so deployments with external storage directories work cleanly.

## Command discovery and JSON envelope contract

### Discover commands with `pnpm nocobase commands --json`

Run `pnpm nocobase commands --json` to list every registered command (built-in, application-owned, and plugin-contributed) along with its source, summary, positional arguments, flags, examples, and whether it supports `--json`, `--dry-run`, and `--force`. Coding agents and automation scripts read this manifest before choosing a command.

Lead `examples` with safe invocations (`--dry-run --json`), give every flag a clear description, and use conventional safety flags:

- **`--dry-run`**: Previews the plan without modifying files or databases (not even creating a missing SQLite file), calls `this.setStatus('success-noop')`, and returns the plan in `result`.
- **`--force`**: Required for destructive operations outside an interactive terminal. Throw `new CommandError(..., { code: 'FORCE_REQUIRED', exit: 2, details: { plan }, suggestions })` when confirmation cannot be prompted.

### JSON envelope, exit codes, and logging rules

`AppCommand` automatically provides `--json` (also enabled session-wide with `NOCOBASE_CONTENT_TYPE=json`). Every command emits one consistent JSON document on stdout:

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "app statuses export",
  "status": "success-noop",
  "result": {
    "file": "/path/to/my-app/storage/exports/statuses.json",
    "count": 2,
    "written": false
  },
  "warnings": []
}
```

On failure, `ok` is `false`, `status` is `"failure"`, and `error` carries `{ code, message, suggestions, details }`.

| Purpose | API | Without `--json` | With `--json` |
| --- | --- | --- | --- |
| Human-readable summary | `this.log(text)` | stdout | Suppressed |
| Structured result | `return result` | Omitted | `result` |
| Progress updates | `this.logToStderr(text)` | stderr | stderr |
| Warnings | `this.warn(text)` | stderr | `warnings` array |
| Failures | `throw new CommandError(msg, opts)` | Message and suggestions on stderr | `error` object and non-zero exit |

Follow these envelope rules strictly:

- **Status values**: Defaults to `success`; call `this.setStatus('success-noop')` for previews or no-op runs, and `this.setStatus('partial-success')` when partial work remains. Never put secrets or unbounded dumps in `result`.
- **Exit codes**: `0` for success, `1` for runtime errors (default on `CommandError`), and `2` for invalid usage (`INVALID_USAGE`, `FORCE_REQUIRED`, `OUTPUT_EXISTS`).
- **Actionable suggestions**: Use strings or `{ message, run: this.cliCommand(['db', 'apply']) }`. `this.cliCommand()` automatically emits `pnpm nocobase ...` in source checkouts and `node <dist>/cli/index.js ...` in built deployments.
- **Forbidden output APIs**: Never call `console.log()`, `process.exit()`, `this.exit()`, `this.logJson()`, or `this.error()`; they corrupt the JSON envelope or exit semantics (and the shared lint rules forbid them in `cli/`).
- **Logs and debugging**: Application logs emitted during a command write to stderr so stdout stays valid JSON. `CommandError` suppresses its `cause` by default to prevent secret leakage; set `NOCOBASE_CLI_DEBUG=1` to inspect redacted cause chains on stderr. For persistent operational logs inside `withApp()`, resolve `loggingToken` from `@nocobase/app-server/logging` (see [Support utilities](../../framework/support-utilities.md)).

## Integrate plugin commands

Plugins expose CLI capabilities through their `./cli` entry point, registered in `cli/plugins.ts`. Check the plugin's documentation and `package.json` exports first; registering a plugin in `cli/plugins.ts` does not automatically register its server services in `server/plugins.ts` (see [Plugin management](../capabilities/plugin-management.md)).

### Register in `cli/plugins.ts`

Preview and apply registration with the plugin command (using the tutorial package `@nocobase/app-plugin-notice-cli` from [CLI extensions](../../plugins/delivery/cli-extensions.md)):

```bash
pnpm nocobase plugin register @nocobase/app-plugin-notice-cli --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-cli --no-install
```

Inspect `cli/plugins.ts` and preserve existing entries such as Foundation, Scheduler, or Agents:

```ts
// cli/plugins.ts
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';
import foundation from '@nocobase/app-plugin-foundation/cli';
import scheduler from '@nocobase/app-plugin-scheduler/cli';
import noticeCli from '@nocobase/app-plugin-notice-cli/cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  scheduler,
  foundation,
  noticeCli,
]);

export default cliPlugins;
```

Plugin topics default to the package name without its npm scope and `app-plugin-` prefix (for example `notice-cli` or `cli-example`). Duplicate topics conflict and cannot be overridden by array order. Invoke plugin commands under their topic:

```bash
pnpm nocobase notice-cli preview --help
pnpm nocobase notice-cli preview --text " Hello " --json
pnpm nocobase cli-example greet world --json
```

### Runtime commands, development commands, and build hooks

| Plugin CLI contribution | Purpose | In built `dist/` |
| --- | --- | --- |
| `commands` | Runtime diagnostics and maintenance | Included |
| `devCommands` | Source inspection and code generation | Excluded |
| `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` tasks | Executed during `pnpm build` |
| `devHooks` | `beforeDev` setup tasks | Executed before `pnpm dev` |

Use `pnpm build` and `pnpm dev` so the application CLI collects plugin hooks automatically; do not duplicate hook logic in custom package scripts. Hook `command` definitions use an executable and argument array rather than shell strings.

To stop exposing only a plugin's CLI commands, remove its import and entry from `cli/plugins.ts` and rebuild.

## Test and verify in built deployments

Place CLI tests under `tests/cli/` using `@nocobase/app-testing/cli`:

- Use `bindAppCommand()` and `runAppCommand()` for commands that work on flags/files or injected service stubs.
- Use `createTestAppConfig()` and `bindTestAppCommand()` for commands that open a real application and isolated test database (always call `config.dispose()` in `finally`).
- Assert on `exitCode ?? 0`, `run.json()`, database rows, and generated files, running process-capturing CLI tests sequentially. See [Testing and quality checks](../engineering/testing-and-checks.md).

Verify both the source checkout and the compiled deployment entry:

```bash
pnpm lint
pnpm typecheck
pnpm nocobase commands --json
pnpm build
node dist/cli/index.js commands --json
node dist/cli/index.js app statuses export --dry-run --json
```

In a built `dist/`, `node dist/cli/index.js` registers runtime built-in commands (`config`, `db`, `collections`, `locales`, `info`), application commands under `cli/commands/`, and plugin `commands`, while excluding `devCommands` and source-only commands (`dev`, `build`, `start`, `dist`, `plugin`, `package`, `skills`).

References: [application command authoring reference](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-skills/skills/nocobase-app-development/references/commands.md), [default template CLI registration](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/cli/plugins.ts), [CLI Example declaration](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/examples/app-plugin-cli-example/cli/index.ts), [Overview and runtime](../../framework/overview-and-runtime.md), and [CLI reference](../../reference/cli.md).
