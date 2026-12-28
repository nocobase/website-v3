---
title: Project conventions
metaDescription: "Look up NocoBase 3 application, plugin and portal directory layouts, client/server overrides, menu configs, ai/ and shared/ folders, .agents rules and skills, #components/* subpath imports, .js ESM extensions, and dependencies vs devDependencies rules."
---

Read [Project structure](../app/start/project-structure.md) for a guided introduction. This reference maps every path in a default NocoBase 3 application, local plugin and Enterprise business portal to its responsibility, import conventions, dependency rules and maintenance ownership.

## Application directory layout

```tree
my-app/
├── .agents/
│   ├── rules/                    # Project-owned Agent rules (shell, components, workspace, build)
│   └── skills/                   # Synchronized dependency Skills (generated; mirrored to .claude/skills/)
├── ai/
│   └── skills/                   # App-owned Skills bundled for the application's own CLI (nocobase.cli)
├── cli/
│   ├── commands/                 # Application commands under the `app` topic (optional)
│   └── plugins.ts                # CLI plugin registration
├── client/
│   ├── config/                   # Client config and menu layouts (app-menu.ts, settings-menu.ts, shell.ts, ...)
│   ├── pages/                    # Business pages (use a folder with index.tsx for child routes/local files)
│   ├── layouts/                  # Application shell and page layouts
│   ├── routing/                  # Template routing scaffolding
│   ├── components/               # App-wide components (`ui/` holds shadcn/ui primitives)
│   ├── hooks/                    # Hooks shared across features
│   ├── lib/                      # Client helpers (branding, edition, utilities)
│   ├── extensions/               # Client extension helpers
│   ├── locales/                  # User-visible strings (`system/` holds template copy)
│   ├── theme/                    # Theme presets and styles
│   ├── overrides/                # Plugin pages taken over via `plugin eject` (`index.ts` is generated)
│   ├── routes.ts                 # Page routes, authz and navigation declarations
│   ├── react-providers.ts        # Layered React providers (`root`, `application`, `extension`)
│   ├── service-provider.ts       # Client startup ServiceProvider
│   ├── plugins.ts                # Client plugin registration
│   ├── runtime.ts                # Client runtime assembly
│   └── app.ts                    # Client app entry
├── database/
│   └── main/
│       ├── migrations/           # Executable schema and metadata migrations
│       ├── seeds/                # Initial data and sample seeds
│       ├── metadata/             # Hand-authored external-connection metadata (optional)
│       └── collections/          # Resolved Collection cache (generated, gitignored)
├── server/
│   ├── routes/                   # HTTP API routes and `index.ts` aggregator
│   ├── services/                 # Business domain services (optional)
│   ├── providers/                # Server ServiceProviders, lifecycle hooks and jobs/consumers
│   ├── config/                   # Section defaults, env mappings, validation and `index.ts`
│   ├── overrides/                # Plugin or framework API routes taken over via `plugin eject` (`index.ts` is generated)
│   ├── plugins.ts                # Server plugin registration
│   ├── config.ts                 # Configuration file loader
│   ├── runtime.ts                # Server runtime assembly and `AppPaths`
│   ├── app.ts                    # `createAppFromRuntime()` assembly
│   ├── standalone.ts             # Standalone Node HTTP entry
│   └── embedded.ts               # Embedded host mount entry
├── shared/                       # Isomorphic code shared by client and server (e.g. `access.ts`, optional)
├── packages/                     # Local plugins, business portals and internal workspace packages (optional)
├── scripts/                      # Build, package check (`check-packages.mjs`) and UI lint helpers
├── public/                       # Static assets served directly
├── tests/                        # Unit, integration and Playwright tests (never beside source)
├── storage/                      # Runtime databases, uploads and exports (generated, persistent)
├── dist/                         # Production build output (generated)
├── node_modules/                 # Installed dependencies (generated)
├── AGENTS.md                     # Always-on project guidance index (keep concise, <= 32 KB)
├── CLAUDE.md                     # Claude Code guidance entry
├── config.example.yml            # Committable configuration example
├── config.yml                    # Local/deployment configuration (gitignored)
├── components.json               # shadcn/ui configuration
├── package.json                  # Scripts, dependencies, `imports` map and `nocobase.cli`
├── pnpm-lock.yaml                # Shared workspace lockfile
└── pnpm-workspace.yaml           # Workspace package patterns (`packages/*`)
```

Create optional directories (`shared/`, `server/services/`, `cli/commands/`, `packages/`, external `database/<connection>/metadata/`) only when needed. Never put test files beside source files; keep all tests under `tests/`.

## Implementation and registration map

| Concern | Implementation location | Integration entry |
| --- | --- | --- |
| Business pages | `client/pages/` | `client/routes.ts` |
| Sidebar and settings menus | `client/config/app-menu.ts`, `client/config/settings-menu.ts`, `client/config/header-menu.ts` | Imported by client shell (`client/config/shell.ts` for shell options) |
| Shared components and hooks | `client/components/`, `client/hooks/` | Imported via `#components/*` and `#hooks/*` |
| shadcn/ui primitives | `client/components/ui/` | Added via the shadcn CLI; never hand-write or hand-edit primitives |
| Ejected plugin pages | `client/overrides/` | `client/overrides/index.ts` (generated by `pnpm nocobase plugin eject`) |
| Ejected plugin/framework APIs | `server/overrides/` | `server/overrides/index.ts` (generated by `pnpm nocobase plugin eject`) |
| HTTP API routes | `server/routes/` | `server/routes/index.ts` |
| Shared constants / access IDs | `shared/` (for example, `shared/access.ts`) | Imported by both `client/` and `server/` |
| Business services and jobs | `server/providers/`, optional `server/services/`, `client/service-provider.ts` | Registered in each runtime's `runtime.ts` / `app.ts` |
| Server configuration sections | `server/config/<section>.ts` | `server/config/index.ts` (`defaultAppConfigs`) |
| Application CLI commands | `cli/commands/` | Discovered automatically under `pnpm nocobase app ...` |
| Bundled CLI Agent Skills | `ai/skills/<bin>-cli/SKILL.md` | Referenced by `package.json -> nocobase.cli.skills` |
| Plugins | Installed packages or `packages/app-plugin-<name>/` | Registered in `client/plugins.ts`, `server/plugins.ts` and `cli/plugins.ts` |
| Business portals (Enterprise) | `packages/app-portal-<name>/` (created via `@nocobase/create-portal`) | Referenced via `workspace:*` and registered in `client/plugins.ts` and `server/plugins.ts` after `@nocobase/app-plugin-multi-portal` (plus `cli/plugins.ts` when needed) |

## Runtime composition, menus and plugin overrides

- **Client composition:** `client/runtime.ts` assembles the browser runtime. `client/react-providers.ts` declares React providers across three outer-to-inner layers: `root`, `application` and `extension` (apps use the first two; plugins use `extension`; `before`/`after` only order within the same layer).
- **Menu configuration (`client/config/`):**
  - `client/config/app-menu.ts` exports `appMenu` (custom main sidebar layout using `item`, `group`, `divider`, `hide`, `remaining` — can compose business pages, optional plugin pages and promoted System settings pages) and `sidebarMenus` (independent route sidebars or `false` to keep a module inside the main sidebar). Leave `undefined` to use default route-driven navigation.
  - `client/config/settings-menu.ts` exports `systemSettingsMenu` and `personalSettingsMenu` to customize System settings and Personal settings navigation.
- **Server composition:** `server/runtime.ts` wires configuration, plugins, providers and routes; `server/app.ts` calls `createAppFromRuntime(runtime)` and `startApplicationInScope` manages startup and shutdown. `server/standalone.ts` runs the Node listener while `server/embedded.ts` lets a host mount the same runtime. `runtime.paths`, config context `paths`, and `app.paths` share a single resolved `AppPaths` instance (`paths.storage(...)`, `paths.database(...)`). Queue consumers and background jobs are registered explicitly in a `ServiceProvider`, not discovered from a folder.
- **Plugin overrides (`client/overrides/` and `server/overrides/`):** Created and checked with `pnpm nocobase plugin eject`. Each ejected copy carries a header tracking the upstream plugin version and hash; `index.ts` in both folders is generated. See [Source customization](../plugins/delivery/source-customization.md).
- **Business code vs template scaffolding:** `client/routing/`, `client/layouts/`, `client/theme/`, server entry files, build scripts and tsconfigs belong to the application and may be changed when built-in options cannot express a requirement. Comment why a scaffolding change was needed and record it in `.agents/rules/` so future template upgrades can reconcile it cleanly.

## Imports, `.js` ESM extensions and `dependencies` vs `devDependencies`

### Subpath imports (`#components/*`)

Default template `package.json` defines Node package subpath imports so client code avoids brittle relative paths:

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

Use `#components/...`, `#hooks/...`, `#lib/...`, `#extensions/...` and `#pages/...` across client code. Keep page-local helpers inside the page's own folder (`client/pages/<feature>/`) and reserve `client/components/` for application-wide components.

### `.js` ESM extensions

Applications declare `"type": "module"`. Use explicit `.js` extensions on relative TypeScript imports in ESM server, database, CLI and shared modules (for example, `import { orders } from './orders.js'`) so Node ESM resolution matches compiled output under `dist/` (`tsconfig.server.json` also enables `tsc-alias` with `resolveFullPaths: true`). Always import external packages from their declared public `package.json` `exports`, never from internal `src/` or `dist/` paths.

### `dependencies` vs `devDependencies`

Placement in `package.json` depends on which half of the application imports the package, because Vite bundles `client/` into `dist/client` whereas `dist/server` resolves bare imports at runtime against `dist/package.json` (generated from `dependencies` only):

| Where the package is imported | Put it in |
| --- | --- |
| Runtime value imports (including dynamic `import()`) in `server/`, `database/`, or `cli/` | `dependencies` |
| Active registered runtime plugins (`preinstall-and-enable` or enabled via `plugin register`) | `dependencies` |
| `@nocobase/db` alongside database drivers | `dependencies` |
| `client/` runtime imports, build tools, linters, test frameworks | `devDependencies` |
| `import type` only (anywhere in the repo) | `devDependencies` |
| Preinstalled unregistered optional plugins (`preinstall-only`) | `devDependencies` |

- `pnpm build` statically verifies that every value import in `server/`, `database/` and `cli/` is covered by `dist/package.json` (dynamic computed specifiers like ``import(`${name}/index.js`)`` cannot be checked statically and must be added to `dependencies` manually).
- When the shadcn CLI adds client-only packages (such as `react-day-picker`), move them from `dependencies` to `devDependencies` so they are not installed into production server `node_modules`. Leave `@nocobase/i18n` in `dependencies` with its `^` range because the server uses it too.

## Database resources

Database assets are grouped per connection under `database/<connection>/`:

- `migrations/`: append-only executable schema and metadata changes. Never modify applied migrations; add new migrations instead.
- `seeds/`: required initial data and opt-in sample data (`sample: true`).
- `metadata/`: optional committed metadata JSON (`<name>.json`) adding titles, descriptions and relations for external databases.
- `collections/`: generated inspection cache (`collection.json`, `metadata.json`, `schema.json`, `_manifest.json`). Gitignored, never hand-edited, automatically refreshed by `db apply` / `pnpm dev` or regenerated via `pnpm nocobase collections generate`.

Default-connection plugins place database assets in `database/migrations/` and `database/seeds/`. When declaring named connections via `database.connections` (such as `main: {}` in Enterprise business portals or multi-connection plugins), assets live under `database/<connection>/migrations/` and `database/<connection>/seeds/`. See [Database extensions](../plugins/extensions/database.md).

## Local plugins, portals and internal workspace packages

An application stays at the workspace root and declares `packages: ['packages/*']` in `pnpm-workspace.yaml` with one shared `pnpm-lock.yaml`:

```tree
packages/
├── app-plugin-orders/            # Local runtime plugin
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # Enterprise business portal (created via `@nocobase/create-portal`, optional)
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # Independent UI Registry package (optional)
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # Ordinary internal shared package (optional)
    ├── src/
    └── package.json
```

- Ordinary internal packages can remain `"private": true` and be referenced via `"workspace:*"` (in `dependencies` if imported by server/CLI, or `devDependencies` if client-only). Never import a sibling package through relative filesystem paths.
- Define `exports` pointing to `./src/...` for development (with `./dist/*.d.ts` for types) and `publishConfig.exports` pointing to `./dist/*.js` so `pnpm build` vendors compiled runtime packages into `dist/vendor`.
- Every internal package under `packages/**` must define its own non-empty `check` script (`pnpm check:packages` verifies and runs them before application checks; root Oxlint and Prettier exclude `packages/`). See [Plugin structure](../plugins/start/plugin-structure.md) and [Portal structure](../portal/start/portal-structure.md).

## Agent guidance ownership

| Path | Audience and ownership |
| --- | --- |
| `AGENTS.md` | Concise always-on index (<= 32 KB) pointing to `.agents/rules/`; maintained by the app |
| `.agents/rules/` | Project-specific rules (`workspace.md`, `components.md`, `shell.md`, `build-and-deploy.md`, `notification-templates.md`); maintained by the app |
| `.agents/skills/` (and `.claude/skills/`) | Synchronized read-only copies from installed NocoBase packages and plugins; refresh via `pnpm nocobase skills sync`, never hand-edit |
| `ai/skills/` | App-owned Skills shipped with the app's own branded CLI (`nocobase.cli`) |
| Plugin/portal `AGENTS.md` and `skills/<name>/SKILL.md` | Plugin or portal maintainer guidance and consumer Skills; maintained inside the package |

## Generated files and version control

- **Do not commit:** `dist/`, `node_modules/`, `storage/` (persistent runtime data — generated does not mean disposable), `database/<connection>/collections/`, `.agents/skills/`, `.claude/skills/`, `config.yml`.
- **Commit:** `config.example.yml` (without real secrets), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.agents/rules/`, `AGENTS.md`, `ai/skills/`, `client/overrides/`, `server/overrides/`, and `database/<connection>/metadata/` (for external DBs).

## Related documentation

- Directory roles, path aliases, and everyday project commands: [Project structure](../app/start/project-structure.md)
- Built-in configuration sections, environment variables, and error codes: [Configuration reference](configuration.md)
- Complete `pnpm nocobase` CLI command and JSON output reference: [CLI reference](cli.md)
- Core framework packages and preinstalled application plugins: [Core packages and plugins](packages-and-plugins.md)
