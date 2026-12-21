---
title: Plugin Skills and development guidance
metaDescription: Author plugin-owned Skills in skills/ for App Agents consuming public capabilities, synchronize and verify them, and maintain source-level development conventions in AGENTS.md.
---

A NocoBase 3 plugin carries two distinct kinds of agent guidance, serving different audiences and workflows:

| File | Audience | Purpose | Synchronized by `skills sync`? |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | Application Agents consuming the plugin | Public entries, prerequisites, integration workflow, permissions, and verification | Yes (copied to `<app>/.agents/skills/<skill>/`) |
| `<plugin>/AGENTS.md` (and `CLAUDE.md`) | Developers and Agents maintaining plugin source | Internal responsibilities, file boundaries, compatibility rules, and check commands | No (remains in plugin root) |

Plugin Skills do not implement features or register Client, Server, or CLI runtime entries. Keep consumer integration knowledge in `skills/` and internal maintenance conventions in `AGENTS.md` so each document stays concise and accurate.

## Authoring Plugin Skills (`skills/`)

### When to add a Skill and how to name it

Add a Plugin Skill when application Agents regularly call the plugin's APIs, compose its public components or hooks, consume its `ServiceToken`s, invoke its CLI commands, or diagnose its configuration. A simple single-page plugin with no special integration steps does not need a Skill just to fill a directory.

For a new plugin, scaffold a draft with `--with skills` (`pnpm create @nocobase/plugin@beta <name> --with skills`) and replace every placeholder with verified behavior before registering the plugin. For an existing plugin (such as `notice-cli` from [CLI extensions](cli-extensions.md)), add `skills/` directly without rerunning the generator:

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── nocobase-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Follow package-ownership naming rules strictly:

- For `@nocobase/app-plugin-notice-cli`, the owned prefix is `nocobase-app-plugin-notice-cli`.
- For custom scopes, preserve the scope in the prefix: `@acme/app-plugin-notice-cli` owns `acme-app-plugin-notice-cli`, never `nocobase-app-plugin-notice-cli`.
- Split multiple Skills by independent App tasks (not by `client/` or `server/` source folders) using lowercase kebab-case suffixes under the same prefix (for example, `nocobase-app-plugin-audit-log` and `nocobase-app-plugin-audit-log-diagnostics`).
- Never claim another package's prefix or the reserved `nocobase-app-plugin-development` name owned by `@nocobase/app-skills`.

Ensure `skills` is included in the plugin's `package.json` `files` array alongside `dist` so published tarballs deliver the Skill without needing TypeScript compilation:

```json
{
  "files": ["dist", "skills"]
}
```

### Write a task-oriented executable Skill

Organize `SKILL.md` around real App tasks, with frontmatter `name` matching the folder name and a `description` stating concrete triggers and explicit exclusions. Keep `SKILL.md` focused on routing, prerequisites, the shortest executable workflow, ownership, and verification, moving lengthy schemas or troubleshooting tables into directly linked `references/` files beside it.

Example `skills/nocobase-app-plugin-notice-cli/SKILL.md`:

````markdown
---
name: nocobase-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish or send notices.
---

# Preview notice text

Work from the target App root. This Skill describes the public CLI of the installed plugin; do not import its private source files.

## Prerequisites

The App depends on `@nocobase/app-plugin-notice-cli` and registers its `./cli` export in `cli/plugins.ts`. If the command is unavailable, check the installed package exports and registration before retrying.

## Preview

Run:

```bash
pnpm nocobase notice-cli preview --text "Hello" --json
```

The command trims surrounding whitespace, accepts 1-200 UTF-16 code units after trimming, and returns `result.text` plus `result.length` counted in Unicode code points. It creates no records and starts no App background services. For deployment-only use, run the built CLI entry instead of pnpm.

A successful result has `ok: true`, `result.text: "Hello"` and `result.length: 5`. Blank or oversized text returns `error.code: "INVALID_TEXT"` and a nonzero exit status. Report the error and correct the input; do not retry unchanged input.

This capability does not store, publish or send notices. Those actions need a separate implemented capability and the user's request.
````

### Document ownership, public entries, permissions, and UI assets

Make ownership and public contract boundaries explicit in every Skill:

| State clearly | Never instruct App Agents to do |
| --- | --- |
| Public package exports, original `ServiceToken`s, APIs, CLI commands, and UI Library items | Import private source files or deep unexported paths |
| Separate authentication, resource/action authorization, and data scopes | Treat hidden UI buttons as server security |
| App-owned prerequisites (collections, permissions, configuration, runtime registration) | Assume a file's existence means a capability is registered |
| Stable error codes, outputs, idempotency, and observable verification steps | Guess success from incidental logs or treat `plugin inspect` as behavioral proof |
| Actually implemented behavior and explicit exclusions | Call planned or unimplemented capabilities |

Spell out subtle composition boundaries explicitly: importing a public Client component does not justify adding the package to `client/plugins.ts` unless `./client` actually exports a Client plugin factory, and Server consumers must import the owner-created `ServiceToken` rather than recreating one with the same string.

When a feature also involves editable UI source assets distributed through the UI Library (`shadcn add`), document the asset identifier, dependencies, public plugin prerequisites (routes, locales, backend plugins), and the fact that installed UI source is owned by the App and is not overwritten when upgrading the plugin package. See [Components, styles, and theme tokens](../client/components-and-tokens.md).

### Synchronize and verify Plugin Skills

Plugin registration (`pnpm nocobase plugin register`) synchronizes shipped Skills by default unless `--no-skills` is passed. You can also synchronize explicitly from the target App root:

```bash
# Synchronize all directly declared @nocobase/* dependencies and registered plugins
pnpm nocobase skills sync

# Synchronize a single installed package
pnpm nocobase skills sync --package @nocobase/app-plugin-notice-cli
```

The App's entire `.agents/` directory is generated, git-ignored output tracked in `.agents/.skills-sync.json`. Full sync removes tracked copies from uninstalled packages while preserving App-owned Skills whose names do not start with `nocobase-`. Never edit synchronized copies in `.agents/skills/`; edit `<plugin>/skills/` and rerun sync.

Verify both delivery and actual execution:

1. Confirm the synchronized copy exists in `<app>/.agents/skills/<skill>/SKILL.md` and that `pnpm --filter <plugin> pack` includes `skills/`.
2. Have an Agent follow the Skill in the target App (for example, executing `preview --text "Hello" --json` and checking blank-input error handling) and confirm every claimed command, permission, and output matches reality.
3. Update `skills/` in the same change whenever public exports, commands, inputs, outputs, permissions, or verification steps change.

## Maintaining plugin development guidance (`AGENTS.md`)

### Location and relationship to `CLAUDE.md`

Every plugin scaffolded by `@nocobase/create-plugin` includes `AGENTS.md` and `CLAUDE.md` at the plugin root:

```text
my-app/
├── AGENTS.md                       # Application-wide development conventions
├── .agents/skills/                 # Synchronized development and plugin usage Skills
└── packages/
    └── app-plugin-notice-cli/
        ├── AGENTS.md              # This plugin's source maintenance conventions
        ├── CLAUDE.md              # References @AGENTS.md
        ├── README.md              # Plugin overview and integration
        ├── cli/                   # Implementation
        ├── tests/                 # Tests
        └── skills/                # Consumer-facing Skills (optional)
```

Keep `CLAUDE.md` pointing to `@AGENTS.md` so maintenance rules have a single source of truth. The generated `AGENTS.md` references the App's synchronized `.agents/skills/nocobase-app-plugin-development/SKILL.md` from `@nocobase/app-skills`; add plugin-specific rules without duplicating the general NocoBase plugin development guide.

### What to record in `AGENTS.md`

Prioritize concrete facts an Agent cannot infer from filenames alone:

| Topic | What to record |
| --- | --- |
| Responsibility and boundaries | Implemented capabilities vs data, permissions, and rules owned by the App or other plugins |
| Key entries | Implementation modules alongside declaration, registration, and export files |
| Coupled changes | Declarations, dependencies, tests, README, and Skills that must update together |
| Compatibility contracts | Public paths, CLI arguments, response shapes, error codes, `operationId`s, and `ServiceToken`s |
| Verification commands | Exact working directory, package scripts, expected output, and whether a target App check is needed |
| Special constraints | Edge-case rules (such as UTF-16 vs Unicode code points), migration constraints, or resource cleanup rules |

Example maintenance section appended to `packages/app-plugin-notice-cli/AGENTS.md`:

````markdown
## notice-cli maintenance

### Responsibility

This plugin previews text through `notice-cli preview`. It does not save,
publish, or send notices, and the preview command does not start application services.

### Implementation and public contract

- `cli/preview.ts` implements the preview command.
- `cli/index.ts` declares commands. Preserve the generated `info` command when adding commands.
- `package.json` exposes `./cli` for source and compiled consumers. Keep both mappings valid.
- Input is trimmed and must contain 1-200 UTF-16 code units after trimming.
- `result.text` is the trimmed value; `result.length` counts Unicode code points.
- Blank or oversized text returns `INVALID_TEXT` with exit code 2.

### Changes and verification

When changing command behavior, update `tests/cli/preview.test.ts`, `README.md`,
and `skills/nocobase-app-plugin-notice-cli/SKILL.md` where affected.

Run from the owning application root:

```bash
pnpm --filter @nocobase/app-plugin-notice-cli test tests/cli/preview.test.ts
pnpm --filter @nocobase/app-plugin-notice-cli typecheck
pnpm --filter @nocobase/app-plugin-notice-cli build
```

After the application's `cli/plugins.ts` registers this plugin, verify:

```bash
pnpm nocobase notice-cli preview --text " Hello " --json
```

Expect `ok: true`, `result.text: "Hello"`, and `result.length: 5`.
````

### Verify and maintain guidance alongside the plugin

Test `AGENTS.md` with a real maintenance task to verify that every listed path exists, every command matches actual `package.json` scripts (never copy NocoBase source-repository-only scripts into an ordinary App plugin's `AGENTS.md`), and plugin-level checks are clearly separated from target App acceptance.

Remove temporary debugging history and obsolete steps as the plugin evolves, keeping `AGENTS.md`, `README.md`, tests, and `skills/` synchronized whenever public contracts change. See [Creating a plugin and structure](../start/create-and-structure.md), [Manifest and public exports](../start/manifest-and-exports.md), [Testing and verification](testing-and-verification.md), [Testing and checks](../../app/engineering/testing-and-checks.md), and [Building and publishing](build-and-publish.md).
