---
title: Plugin Skills
metaDescription: Author and synchronize plugin integration Skills in skills/ for host application Agents, while maintaining source-level development and verification conventions in the plugin root AGENTS.md.
---

A NocoBase 3 plugin can include two kinds of Agent guidance targeting different audiences and responsibilities:

| File | Audience | Core content | Synchronized by `skills sync`? |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | Host application Agents using the plugin | Public entries, prerequisites, integration steps, permissions, and verification methods | Yes (synchronized to `<app>/.agents/skills/<skill>/`) |
| `<plugin>/AGENTS.md` (and `CLAUDE.md`) | Developers and Agents maintaining plugin source | Internal module layout, coupled changes, compatibility contracts, and check commands | No (stays in the plugin root) |

A plugin Skill only explains how to use the plugin's public contract. It **does not** implement runtime logic and **does not** automatically register Client, Server, or CLI entrypoints. Keeping consumer integration instructions in `skills/` and source-maintenance constraints in `AGENTS.md` keeps both documents focused and concise.

## Authoring plugin Skills (`skills/`)

### When to write one and package-ownership naming rules

Provide a plugin Skill when application Agents need to call the plugin's public APIs, compose exported components or hooks, resolve a `ServiceToken`, run CLI commands, or troubleshoot configuration. A plugin that only contains a simple standalone page with no extra integration steps does not need one.

When creating a new plugin, pass `--with skills` to scaffold a draft and replace it with verified real capabilities before registering the plugin. For an existing plugin, create a `skills/` directory directly:

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

The Skill directory name must match the frontmatter `name` and strictly follow the package-ownership prefix (lowercase kebab-case):

- `@nocobase/app-plugin-notice-cli` maps to the prefix `nocobase-app-plugin-notice-cli`.
- Preserve custom scopes in the prefix: `@acme/app-plugin-notice-cli` maps to `acme-app-plugin-notice-cli` and must not claim the `nocobase-*` prefix.
- When splitting into multiple Skills, split by **independent host tasks** (not by `client/` or `server/` directories) and append a task suffix after the owned prefix (for example, `acme-app-plugin-audit-diagnostics`).
- Never claim another package's prefix or the reserved name `nocobase-app-plugin-development`.

Ensure the plugin's `package.json` `files` array includes both `dist` and `skills` so Skills ship with the published package:

```json
{
  "files": ["dist", "skills"]
}
```

### Structure `SKILL.md` around host tasks

Organize the content around the actual tasks application Agents will handle:

- State concrete trigger conditions and explicit exclusions in `description`.
- Keep `SKILL.md` short and actionable, covering only prerequisites, the shortest integration steps, permission and ownership boundaries, and observable acceptance criteria. Move lengthy parameter tables or troubleshooting guides into directly linked files under a sibling `references/` directory.
- The table below summarizes the boundaries to state clearly when authoring a Skill:

| What to state clearly | What never to instruct App Agents to do |
| --- | --- |
| Public subpath exports, original `ServiceToken`s, API paths, CLI commands, and UI Library assets | Import private plugin source files or unexported deep paths |
| Authentication identity, resource and action permissions, data scopes, and public endpoint boundaries | Treat hiding frontend buttons as server-side permission checks |
| App-provided prerequisites (business tables, configuration sections, role grants, explicit plugin registration) | Assume a plugin is registered and enabled just because the dependency is installed |
| Stable error codes, output fields, idempotency requirements, and observable verification methods | Substitute `plugin inspect` for real behavioral verification |
| Describe only currently implemented capabilities and explicit non-goals | Document planned or unimplemented interfaces in the Skill |

Call out easily misunderstood boundaries directly: for example, merely importing a public Client component does not require adding the plugin to `client/plugins.ts` (register it only when `./client` provides a runtime plugin factory), and server consumers must import the provider's original exported `ServiceToken` rather than recreating one with the same string.

Minimal `SKILL.md` example:

````markdown
---
name: acme-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish, or send notices.
---

# Preview notice text

Work from the target App root using the plugin's public CLI; do not import private source files.

- **Prerequisites**: `@acme/app-plugin-notice-cli` is installed and its `./cli` entry is registered in `cli/plugins.ts`.
- **Command**: run `pnpm nocobase notice-cli preview --text "Hello" --json`.
- **Contract**: trims surrounding whitespace, accepts 1-200 UTF-16 code units, and returns `ok: true`, `result.text`, and `result.length` (Unicode code points). Blank or oversized text exits nonzero with `error.code: "INVALID_TEXT"`.
- **Scope**: read-only preview; does not persist, publish, or send notices.
````

### Synchronize and verify plugin Skills

Running `pnpm nocobase plugin register` in the target App automatically synchronizes the plugin's bundled Skills by default (unless `--no-skills` is passed). You can also synchronize manually from the App root at any time:

```bash
# Synchronize Skills from all directly declared @nocobase/* dependencies and registered plugins
pnpm nocobase skills sync

# Synchronize only a specific installed package
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

Keep the application-side `.agents/` ownership boundaries in mind (matching the template `.gitignore`):

- **`.agents/skills/`, `.claude/skills/`, and `.agents/.skills-sync.json`** are generated sync outputs already listed in `.gitignore`. Never edit the synchronized copies directly. A full sync automatically cleans up stale Skills from uninstalled packages while preserving application-owned Skills that do not use the `nocobase-` prefix.
- **`.agents/rules/`** is owned by the application, committed to Git, and never overwritten by `skills sync`.

After synchronization, verify three things:

1. Confirm `<app>/.agents/skills/<skill>/SKILL.md` is synchronized and that the archive produced by `pnpm --filter <plugin> pack` includes `skills/`.
2. Follow the Skill end-to-end in the target App for both the integration path and error paths, confirming that commands, inputs, permissions, and outputs match the implementation exactly.
3. Whenever public exports, commands, inputs, permissions, or verification steps change, update `skills/` in the same change.

## Maintaining plugin development guidance (`AGENTS.md`)

`@nocobase/create-plugin` generates `AGENTS.md` and `CLAUDE.md` at the plugin root (`CLAUDE.md` only references `@AGENTS.md` to preserve a single source of truth). Focus `AGENTS.md` on plugin-specific conventions that an Agent cannot infer directly from directory names, without duplicating the general plugin development guide:

| Topic | Key details to document |
| --- | --- |
| Responsibilities and ownership | What this plugin owns, and which tables, permissions, or workflows belong to the host application or other plugins |
| Key entrypoints and coupled changes | Core module paths, plus the exports, tests, README, and Skills that must be updated together when changing behavior |
| Compatibility contracts | Externally consumed export paths, API paths, `operationId`s, CLI arguments, error codes, and `ServiceToken`s |
| Verification commands | Actual package scripts run from the App root (such as `pnpm --filter <pkg> check`) and host acceptance steps |
| Special constraints | Easy-to-miss details (such as character counting rules, migration constraints, or shutdown resource release order) |

Whenever public contracts change, update `AGENTS.md`, `README.md`, tests, and `skills/` together, and remove temporary troubleshooting notes promptly.

## Related documentation

- Plugin directory layout, package manifest, and public entries: [Plugin structure](../start/plugin-structure.md)
- Plugin testing and packaging for release: [Testing](testing.md), [Build and publish](build-and-publish.md)
