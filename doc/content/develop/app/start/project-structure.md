---
title: Project structure
metaDescription: "Understand the NocoBase 3 application layout: directory ownership boundaries, registration entry points for new features, and the local development and verification loop."
---

Once you initialize and start a project by following [Create and start an application](../../../manual/start/create-and-start.md), you have a single full-stack TypeScript repository. Before writing business code, familiarize yourself with where files live, how new modules wire into the app, and how changes take effect during development.

## Directory overview

Using the default template as a reference, an initialized application has the following root layout (Pro and Enterprise templates follow the same conventions, adding preinstalled plugins and database drivers):

```text
my-app/
├── client/                # React frontend (pages, components, routes, themes, locales)
├── server/                # Node.js / Hono backend (API routes, services, config definitions)
├── database/main/         # Default connection migrations/, seeds/, and generated collections/
├── cli/                   # CLI plugin registry (add custom commands under cli/commands/)
├── tests/                 # Automated tests (database, server, client, playwright, etc.)
├── public/                # Static assets served as-is
├── ai/                    # Business Skills packaged with the app's own CLI
├── scripts/               # Build and package-boundary check scripts
├── .agents/               # rules/ for project rules; skills/ synced from installed packages
├── AGENTS.md              # Coding Agent project rule index
├── config.example.yml     # Shareable config example (committed to Git)
├── config.yml             # Local configuration and secrets (gitignored)
├── components.json        # shadcn component configuration
├── package.json           # Scripts, dependencies, and # subpath imports
├── storage/               # Persistent runtime data (uploads, logs, local SQLite DB)
└── dist/                  # Production build output from pnpm build
```

Optional directories—`shared/` (shared constants and types), `server/services/` (standalone domain services), `cli/commands/` (application-owned commands), and `packages/` (local plugins or workspace packages)—are created on demand.

## What to edit and what not to touch

Group the repository into three ownership zones:

| Zone | Typical paths | Working rule |
| --- | --- | --- |
| **Application business code** | `database/main/{migrations,seeds}/`, `server/{routes,providers,services,config,locales}/`, `client/{pages,components,hooks,locales}/`, `client/routes.ts`, `client/config/{app-menu,settings-menu}.ts`, `shared/`, `tests/` | Write most business features here; iterate freely without coupling to template upgrades |
| **Template scaffolding** | `client/{layouts,routing,theme,runtime.ts,react-providers.ts,service-provider.ts}`, `server/{app.ts,runtime.ts,standalone.ts,embedded.ts}`, `scripts/`, `vite.config.ts`, `tsconfig*.json` | Application-owned source you may edit when needed; prefer built-in extension points first, and document any customization in code comments and `.agents/rules/` for future template upgrades |
| **Generated artifacts & runtime data** | `database/<conn>/collections/`, `.agents/skills/`, `client/locales/system/`, `client/overrides/index.ts`, `server/overrides/index.ts`, `dist/`, `config.yml`, `storage/` | Never hand-edit generated files (commands overwrite them). `storage/`, local SQLite files, and `config.yml` store persistent data and secrets—never delete them as cache |

> [!NOTE]
> `client/components/ui/` holds shadcn primitives installed via CLI rather than hand-written code. To override plugin or system labels, add keys in `client/locales/en-US.ts` and `zh-CN.ts` instead of editing `client/locales/system/`.

## Where new features go and how they register

Creating a new page, route, or service file does not activate it automatically. Wire each contribution into its explicit entry point by appending to existing entries rather than overwriting template defaults:

| Task | File location | Registration entry |
| --- | --- | --- |
| Create or alter tables | `database/main/migrations/` | Timestamped file; run `pnpm nocobase db apply` |
| Seed initial or sample data | `database/main/seeds/` | Regular seeds run with `db apply`; `sample: true` seeds load with `db sample` |
| Add HTTP API endpoints | `server/routes/` | Append to the exported array in `server/routes/index.ts` |
| Register services, permissions, or jobs | `server/providers/` (pure logic in `server/services/`) | Append to the exported array in `server/providers/index.ts` |
| Declare config sections and env mappings | `server/config/` | Register in `defaultAppConfigs` in `server/config/index.ts` |
| Add frontend pages and navigation | `client/pages/<feature>/` | Append to `defineAppRoutes` in `client/routes.ts` |
| Add translations | `client/locales/`, `server/locales/` | Add keys per locale; register new locales in both `locales/index.ts` files |
| Customize a plugin page or endpoint | `client/overrides/`, `server/overrides/` | Generate and maintain `index.ts` via `pnpm nocobase plugin eject`; see [Source customization](../../plugins/delivery/source-customization.md) |
| Write automated tests | `tests/{database,server,client,playwright}/` | Keep all tests under `tests/`, never beside source files |

To enable or disable plugins, run `pnpm nocobase plugin register <name>` or `unregister <name>`. The CLI updates `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` together so you do not need to edit the three lists by hand.

## Development server and daily checks

While `pnpm dev` is running, most changes take effect automatically:

| What changed | `pnpm dev` behavior |
| --- | --- |
| `client/` pages, components, or copy | Instant browser refresh via Vite HMR |
| `server/` code or `config.yml` | Automatic backend restart while keeping the entry port open |
| `.env` or `.env.local` | Full dev server restart to reload environment variables |
| New files in `database/main/migrations/` | Applied automatically on startup/restart for the default `main` connection, or on demand via `pnpm nocobase db apply` |

Run targeted checks as you iterate (all management and diagnostic commands use `pnpm nocobase <topic> <command>` and do not require `pnpm dev` to be running):

- **Database changes**: `pnpm nocobase db apply`
- **Unit and integration tests**: `pnpm test` (pass a file path to run a single suite)
- **Linting and type checking**: `pnpm lint`, `pnpm typecheck`
- **Full pre-commit gate**: `pnpm check` (runs package boundary checks, OpenAPI checks, Oxlint and UI checks, formatting, type checking, tests, and production build)

Keep two baseline conventions in mind before writing your first files (see [Project conventions](../../reference/project-conventions.md) for the full reference):

- **Module imports**: The project uses Node ESM (`"type": "module"`), so relative imports include the `.js` extension (for example, `import { orders } from './orders.js'`). Frontend shared directories use `package.json#imports` subpaths (`#components/*`, `#hooks/*`, `#lib/*`, `#pages/*`) instead of `@/` aliases.
- **Dependency placement**: Put packages imported at runtime by `server/`, `database/`, or `cli/`—plus registered plugins—in `dependencies`. Put client-only libraries, type-only imports, test tools, and build tools in `devDependencies`, then verify with `pnpm check:packages`.

## Next steps

- [Anatomy of your first feature](first-feature.md): Trace a complete feature end to end—from table migration, permissions, and API routes to UI and tests
- [Project conventions](../../reference/project-conventions.md): Full directory map, menu orchestration, workspace packages, and Git rules
- [CLI reference](../../reference/cli.md): Complete `pnpm nocobase` command list and automation flags
