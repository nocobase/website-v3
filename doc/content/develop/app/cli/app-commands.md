---
title: Writing app commands
metaDescription: "Write auto-discovered AppCommand commands under cli/commands/, register plugin CLI contributions in cli/plugins.ts, follow the JSON envelope and runtime guards, and verify built dist/cli/index.js commands."
---

NocoBase 3 applications run local maintenance, diagnostics, database migrations, and export jobs via `pnpm nocobase <topic> <command>`. You can add application-owned commands under `cli/commands/`, enable plugin CLI contributions in `cli/plugins.ts`, and run production runtime commands from `node dist/cli/index.js` after building.

Always invoke `pnpm nocobase ...` rather than a bare global `nocobase` binary so pnpm resolves the application's own `@nocobase/app-cli` version. Only `pnpm dev`, `pnpm build`, `pnpm start`, and quality scripts (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`) live in root `package.json` scripts; every other operational or developer command runs through `pnpm nocobase`.

This page targets developers and operators with access to the application directory and configuration. To distribute a standalone branded CLI that talks to a running app over HTTP, see [Application CLI](app-cli.md). To author and publish a plugin's `./cli` entry, see [CLI extensions](../../plugins/extensions/cli.md).

## Command taxonomy and discovery rules

When `pnpm nocobase` runs, the CLI assembles commands from four sources: built-in topics, standalone CLI packages, plugin CLIs registered in `cli/plugins.ts`, and application commands discovered under `cli/commands/`.

### Auto-discovery and naming rules under cli/commands

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # Leading underscore: skipped by discovery
└── plugins.ts              # Plugin CLI registration entry
```

Every file under `cli/commands/` that default-exports an `AppCommand` subclass is automatically registered under the `app` topic according to its relative path, without a manual index file (for example, `cli/commands/sync-orders.ts` becomes `pnpm nocobase app sync-orders`, and `cli/commands/statuses/export.ts` becomes `pnpm nocobase app statuses export`).

Follow these layout and packaging rules:

- **No `index.ts` collapsing**: `cli/commands/orders/index.ts` registers as `pnpm nocobase app orders index`, not `pnpm nocobase app orders`. To expose `app orders`, name the file `cli/commands/orders.ts`.
- **Skipped helper paths**: Files or directories prefixed with `_` or `.`, as well as any directory named `lib`, are skipped by the scanner so helper modules can live next to commands.
- **Avoid reserved build directory names**: Do not name subdirectories under `cli/commands/` `dist`, `build`, `coverage`, or `generated`, because Git, formatting, and build rules ignore them.
- **Keep top-level imports light**: Command modules are imported during `--help` and `pnpm nocobase commands --json` discovery. Restrict top-level imports to `@nocobase/app-cli`, `@oclif/core`, and Node built-ins; load heavy runtime dependencies dynamically inside `run()` via `await import(...)`, and never open database connections at module load time.
- **Declare runtime dependencies in `dependencies`**: Every file under `cli/commands/` compiles into `dist/cli/` and ships with the production bundle, so its runtime imports must be declared in root `package.json` `dependencies`. Source-only scripts belong in `scripts/` or a plugin's `devCommands`.

### Built-in vs. development-only commands in dist/cli/index.js

In development (`pnpm nocobase`), every built-in topic is available. In the compiled production entry (`node dist/cli/index.js`), only runtime topics are included while development-only topics are stripped:

| Tier | Built-in topics | Plugin contributions |
| --- | --- | --- |
| **Included in `dist/cli/index.js`** | `backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, plus all `app` commands | Plugin `commands` and `rootCommand` |
| **Development-only (excluded from build)** | `authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start` | Plugin `devCommands` and `devRootCommand` |

Run `pnpm nocobase commands --json` during development — or `node dist/cli/index.js commands --json` against a production build — to inspect the exact command catalog, flags, and sources. See [CLI reference](../../reference/cli.md) for built-in topics.

## Writing AppCommand application commands

Application commands extend `AppCommand` from `@nocobase/app-cli`, built on `@oclif/core` with application root resolution, managed `withApp()` lifecycle, the standardized `--json` envelope, and structured errors.

### Arguments, flags, withApp, and the JSON contract

The following command at `cli/commands/orders/summary.ts` exposes `pnpm nocobase app orders summary`:

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Export sales order counts grouped by status.';

  static override flags = {
    status: Flags.string({
      description: 'Filter orders by status.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: 'Write the JSON summary to a file relative to the app root.',
    }),
  };

  override async run() {
    const { flags } = await this.parse(OrdersSummaryCommand);

    const summary = await this.withApp(async ({ app }) => {
      const db = app.container.resolve(databaseManagerToken);
      const repo = db.repository('orders');
      const total = await repo.count(flags.status ? { filter: { status: flags.status } } : {});
      return {
        status: flags.status ?? 'all',
        total,
      };
    });

    if (summary.total === 0) {
      this.setStatus('success-noop');
      this.warn('No matching orders were found.');
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Orders (${summary.status}): ${summary.total}`);
      this.log(`Run ${this.cliCommand(['orders', 'summary', '--json'])} for structured output.`);
    }

    return summary;
  }
}
```

Key `AppCommand` features demonstrated above:

- **`enableJsonFlag = true` by default**: Every command accepts `--json`, or can be switched globally via `NOCOBASE_CONTENT_TYPE=json`. In JSON mode, `AppCommand` wraps the return value of `run()` in the schema version 1 (`COMMAND_JSON_SCHEMA_VERSION = 1`) envelope on `stdout` and sends `warn()` messages to `stderr`:

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`**: Creates the server application against the resolved config and reliably shuts it down after the callback finishes or throws, releasing database connections and handles. Avoid opening the runtime outside `withApp()` — if a command leaves a runtime open, the CLI runner warns on `stderr` and closes it automatically before exit. Inside the callback, choose among three startup depths when reading configuration (see [Server > Configuration](../server/configuration.md)):
  - **Static config only (fastest, no DB connection)**: call `app.config.get(...)` directly for `defaults` + `config.yml` + `env` (excludes database `store` overrides);
  - **Registered services without lifecycle boot**: call `app.registerProviders()` first (database `store` is still not attached);
  - **Full runtime config and services**: call `await app.start()` first to load migrations, runtime `store` overrides, and all booted services.
- **`appPath()` flag helper**: Resolves file paths relative to `this.rootDir` consistently whether invoked from a subdirectory or `dist/cli/index.js`.
- **`cliCommand(args)`**: Formats copyable follow-up commands for the active entry point (`pnpm nocobase ...` in development, `node dist/cli/index.js ...` in production builds).

### Exit status, CommandError, and runtime guards

Use `setStatus()` and `CommandError` so scripts and CI jobs can distinguish clean no-ops, partial completions, and actionable errors:

- **`setStatus(status)`**: Accepts `'success'` (default), `'success-noop'`, or `'partial-success'`, recorded in the JSON envelope's `status` field.
- **`CommandError`**: Carries a stable machine-readable `code`, human-readable `message`, optional `exitCode` (default `1`), `details`, and `suggestions`. In `--json` mode it renders as `{ ok: false, command, error: { code, message, details, suggestions }, warnings }`. Set `NOCOBASE_CLI_DEBUG=1` to print the underlying error cause chain and stack trace:

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'No orders matched the given status filter.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Run without status filter' }],
});
```

- **Hard runtime and lint guards**:
  - Calling `this.exit()` or `this.logJson()` inside an `AppCommand` throws a runtime error to prevent bypassing the JSON envelope or leaking open connections. Throw `CommandError` to abort, and return a plain object for structured output.
  - Guard human-readable output behind `if (!this.jsonEnabled())` and send diagnostics via `this.logToStderr()` or `this.warn()`. ESLint rules from `@nocobase/dev-config` also forbid raw `process.stdout` writes and `process.exit()` calls inside `cli/`.

## Registering plugin CLIs in an application

Plugins can contribute maintenance commands, development commands, and lifecycle hooks through their `./cli` subpath export.

### Configuring cli/plugins.ts and extending existing topics

`cli/plugins.ts` is the explicit registration file for plugin CLIs. The default template registers only `@nocobase/app-plugin-agents/cli` (do not import `@nocobase/app-plugin-foundation/cli`, which does not exist):

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

Built-in plugins exporting `./cli` across OSS and commercial editions include:

- **Community**: `@nocobase/app-plugin-agents/cli`, `@nocobase/app-plugin-approvals/cli`, `@nocobase/app-plugin-demo-mode/cli`, `@nocobase/app-plugin-scheduler/cli`.
- **Commercial**: `@nocobase/app-plugin-approvals-pro/cli` (uses `extendsTopic` to extend the `approvals` topic), `@nocobase/app-plugin-snowflake-worker/cli` (Enterprise `snowflake-worker` management topic).

When authored with `defineCliPlugin()`, a plugin derives its default topic from `pluginTopicFor(packageName)` (for instance, `@nocobase/app-plugin-scheduler` becomes `scheduler`), may extend an existing topic via `extendsTopic`, may define a default `rootCommand` or `devRootCommand`, and separates production `commands` from development-only `devCommands`.

To enable a custom plugin CLI such as `@nocobase/app-plugin-orders-cli`, import its default export in `cli/plugins.ts` and include it in `defineCliPlugins([...])`. Its `commands` are automatically compiled and listed in `dist/cli/plugins.json` during `pnpm build`.

### Standalone CLI packages and build or dev hooks

Beyond `cli/plugins.ts`, `@nocobase/app-cli` supports two additional extension points:

- **Auto-discovered standalone CLI packages**: Dedicated `@nocobase/*-cli` packages listed in application dependencies can be discovered automatically from package metadata without manual registration.
- **Build and dev lifecycle hooks**: A plugin CLI definition may declare `buildHooks` (`beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild`) and `devHooks` (`beforeDev`). For example, `@nocobase/app-plugin-agents/cli` hooks into `afterServerBuild` to compile distributable universal CLI artifacts during `pnpm build`. See [Build](../build.md) and [CLI extensions](../../plugins/extensions/cli.md).

## Unit testing and command verification

Place command unit tests under `tests/cli/` using `createTestAppConfig()`, `bindTestAppCommand()`, and `runAppCommand()` from `@nocobase/app-testing/cli`. These helpers wire up an isolated config file, storage directory, and `stderr` log stream automatically:

```ts
// tests/cli/orders-summary.test.ts
import {
  bindTestAppCommand,
  createTestAppConfig,
  runAppCommand,
} from '@nocobase/app-testing/cli';
import { afterEach, describe, expect, it } from 'vitest';
import OrdersSummaryCommand from '../../cli/commands/orders/summary.js';

describe('app orders summary', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()?.();
    }
  });

  it('returns structured JSON summary on an isolated database', async () => {
    const config = await createTestAppConfig({ rootDir: process.cwd() });
    cleanups.push(config.cleanup);

    const Command = bindTestAppCommand(OrdersSummaryCommand, { config });
    const result = await runAppCommand(Command, ['--json']);

    expect(result.exitCode).toBe(0);
    const envelope = JSON.parse(result.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.status).toBe('success-noop');
    expect(envelope.result).toEqual({ status: 'all', total: 0 });
  });
});
```

Verify both development execution and the compiled production bundle before committing:

```bash
pnpm nocobase commands --json                  # Confirm discovery under the app topic
pnpm nocobase app orders summary --json        # Verify dev execution and JSON envelope
pnpm test tests/cli/orders-summary.test.ts     # Run unit tests
pnpm build && node dist/cli/index.js app orders summary --json  # Verify built CLI artifact
```

See [Testing](../testing.md) for additional testing helpers.

## Related documentation

- Build a user-facing branded CLI from your OpenAPI endpoints: [Application CLI](app-cli.md)
- Full built-in `pnpm nocobase` command list and `--json` envelope contract: [CLI reference](../../reference/cli.md)
- Extend topics, dev commands, and build hooks from reusable plugins: [Developing plugins › CLI extensions](../../plugins/extensions/cli.md)
- Isolated test setup for CLI, server, and database suites: [Testing](../testing.md)
