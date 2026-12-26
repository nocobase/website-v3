---
title: CLI extensions
metaDescription: Build NocoBase 3 CLI plugins around defineCliPlugin, covering commands, devCommands, rootCommand, extendsTopic, build and dev lifecycle hooks, testing, and dist packaging.
---

A plugin exposes CLI capabilities through `./cli` using **`defineCliPlugin()`**, registered explicitly by the host App in `cli/plugins.ts`. CLI is an independent composition surface alongside `./client` and `./server`—neither client nor server code is required. For App-owned `app` commands, see [Writing app commands](../../app/cli/app-commands.md); this page covers **every `defineCliPlugin()` slot and plugin-specific cross-package contracts**.

## `defineCliPlugin` overview and contribution slots

Import command classes statically in `cli/index.ts` and pass them to `defineCliPlugin()` (no separate `cli/plugin.ts` is needed):

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Commands for the Notice plugin.',
  topics: {
    artifact: 'Manage generated notice artifacts.',
  },
  commands: {
    preview: PreviewNotice,
  },
  devCommands: {
    'artifact:build': ArtifactBuild,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Verify notice artifacts',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| Field | Responsibility |
| --- | --- |
| `packageName` | Required scoped package name; derives the default topic and names the package in collision errors |
| `topic` / `extendsTopic` | Optional and mutually exclusive: `topic` must match the derived name (cannot rename); `extendsTopic` contributes subcommands under another plugin's topic |
| `description` / `topics` | `--help` descriptions for the top-level topic and nested subtopics (e.g., `artifact` for `artifact:build`); keys without commands are rejected |
| `commands` / `devCommands` | `commands` run in both source and built `dist/`; `devCommands` run only in source checkouts and are omitted from `dist/`; keys cannot collide |
| `rootCommand` / `devRootCommand` | Mutually exclusive handlers invoked by `pnpm nocobase <topic>` itself (subcommands take precedence, so prefer flags over positional arguments) |
| `buildHooks` / `devHooks` | Hook arrays attached to `pnpm build` (4 stages) and `pnpm dev` (`beforeDev`) |

> [!NOTE]
> `pnpm nocobase --help` imports every registered `cli/index.ts` and command class while assembling the tree. Keep top-level imports restricted to `@nocobase/app-cli`, `@oclif/core`, and Node built-ins, lazy-loading heavy dependencies via `await import()` inside `run()`.

## Authoring commands and output contract

### Extend `AppCommand` and choose startup depth

Plugin commands extend `AppCommand` from `@nocobase/app-cli` (which supplies `--json` and the unified JSON envelope; never redeclare `--json` and never call `this.exit()`, `this.logJson()`, `this.error()`, or `console.log()`):

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Preview normalized notice text.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Notice text to preview.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text must be 1 to 200 characters.', {
        code: 'INVALID_TEXT',
        exit: 2,
      });
    }
    const result: NoticePreviewResult = { text, length: Array.from(text).length };
    this.log(`${result.text} (${result.length})`);
    return result;
  }
}
```

Pick the lightest App startup depth required (never boot full providers just to inspect a file or static config):

| Need | API |
| --- | --- |
| Application directory files only | `this.rootDir` (zero loading overhead) |
| Static config, env, or container services | `await this.withApp(async ({ app, env }) => ...)`; call `app.registerProviders()` when services are needed |
| Migrations, config store, or full lifecycle | Call `await app.start()` inside the `withApp()` callback |

### Path flags, logging, and errors

- **Use `appPath()` for path flags**: `appPath({ description, default })` resolves user input from the current directory and defaults from the App root, handing the command an absolute path directly instead of using `process.cwd()`.
- **Separate output channels**: use `this.log()` for human output (suppressed under `--json`), `return result` for programmatic output, `this.logToStderr()` for progress, `this.warn()` for warnings, and `throw new CommandError(message, { code, suggestions, details, exit })` for failures (`exit: 2` for invalid usage; use `this.cliCommand(['db', 'apply'])` in suggestions so commands adapt between source and `dist/`). Call `this.setStatus('success-noop')` on dry runs or no-ops.
- **Keep `isolatedDeclarations` clean**: annotate `args`, `flags`, `examples`, and result types explicitly so published `.d.ts` declarations emit cleanly.

## Topic naming, `extendsTopic`, and dev commands

### Derived topics and cross-package `extendsTopic`

Plugins share one flat top-level topic namespace:
- **Derived automatically**: package name without scope and `app-plugin-` prefix (or `-cli` suffix for non-plugin packages), e.g., `@nocobase/app-plugin-notice` → `notice`, `@nocobase/audit-cli` → `audit`. Two packages with the same short name under different scopes collide and fail assembly, and built-in reserved topics (`build`, `config`, `db`, `plugin`, etc.) cannot be claimed.
- **Extending another plugin's topic (`extendsTopic`)**: companion or commercial extension plugins (such as `@nocobase/app-plugin-approvals-pro` extending `approvals`) declare `extendsTopic: 'approvals'` and omit `topic`. If the package is also discovered via `package.json#nocobase.cli.entry`, declare the matching `nocobase.cli.extendsTopic: "approvals"` in `package.json`. If the target plugin is absent, the CLI warns and skips the extension; duplicate subcommands fail assembly.

### `commands`, `devCommands`, and `rootCommand`

- **`commands`**: available in both source checkouts (`pnpm nocobase <topic> <cmd>`) and built `dist/` (`node dist/cli/index.js <topic> <cmd>`); use colons for nested commands (`'artifact:build'` → `nocobase notice artifact build`).
- **`devCommands` / `devRootCommand`**: available only in source checkouts (code generation, source checks) and stripped from `dist/` so production bundles stay free of dev tooling.
- Hook-only plugins without commands are supported; declaring neither commands nor hooks logs a warning.

## Build and dev lifecycle hooks

Attach commands to `pnpm build` via `buildHooks` and to `pnpm dev` via `devHooks`:

| Hook map | Stage | When it runs |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | Immediately **after** `dist/` is cleared (files written here survive the build) |
| `buildHooks` | `afterClientBuild` | After `dist/client` finishes building |
| `buildHooks` | `afterServerBuild` | After `dist/server` finishes building |
| `buildHooks` | `afterBuild` | Right before `pnpm build` completes |
| `devHooks` | `beforeDev` | Before `pnpm dev` spawns concurrent client and server watchers (no `after*` stage because `dev` runs indefinitely) |

Each hook has shape `{ command: readonly string[], label?: string }`. Commands are spawned directly as argument arrays **without a shell**—never use `&&`, pipes, redirection, or `FOO=1` prefixes; declare multiple hooks for sequential steps. Any non-zero exit stops the build or dev run.

## Exports, testing, and registration

Pair source and compiled `./cli` exports in `package.json`, declaring `@nocobase/app-cli` and `@oclif/core` in `peerDependencies` (and `@nocobase/app-testing` in `devDependencies`).

In `tests/cli/`, use `bindAppCommand()` and `runAppCommand()` from `@nocobase/app-testing/cli` (or `createTestAppConfig()` + `bindTestAppCommand()` when testing against a real fixture App; keep command tests sequential because stdio is captured):

```ts
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import cliPlugin from '../../cli/index.js';
import PreviewNotice from '../../cli/preview.js';

const Bound = bindAppCommand(PreviewNotice, {
  id: `${cliPlugin.topic}:preview`,
  rootDir: import.meta.dirname,
});

describe('notice preview', () => {
  it('returns structured JSON on success and exit 2 on invalid input', async () => {
    const ok = await runAppCommand(Bound, ['--text', ' Hello ', '--json']);
    expect(ok.exitCode ?? 0).toBe(0);
    expect(ok.json()).toMatchObject({
      ok: true,
      command: 'notice preview',
      result: { text: 'Hello', length: 5 },
    });

    const bad = await runAppCommand(Bound, ['--text', ' ', '--json']);
    expect(bad.exitCode).toBe(2);
    expect(bad.json()).toMatchObject({ ok: false, error: { code: 'INVALID_TEXT' } });
  });
});
```

Register in the App root and verify both source and built `dist/` execution:

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## Related documentation

- App-owned `app` commands: [Writing app commands](../../app/cli/app-commands.md)
- Built-in CLI and JSON envelope reference: [CLI reference](../../reference/cli.md)
- Structure and tests: [Plugin structure](../start/plugin-structure.md), [Plugin testing](../delivery/testing.md)
