---
title: Project structure
metaDescription: "Explore the NocoBase 3 project directory from an app developer's perspective: distinguish business code, template scaffolding, and runtime data, find where new pages, routes, services, configs, and tests belong, and master HMR, verification commands, dependency placement, and import conventions."
---

After creating and initializing a NocoBase 3 application, you get a full-stack source repository ready for direct editing. You do not need to read every template internal up front. Once you know **where business code goes, how to wire it into the app, and how to run and verify changes**, you can start building features immediately.

> [!NOTE]
> Templates evolve across releases, and each application enables a different set of plugins. Whether you are inspecting the codebase yourself or directing an Agent, treat the repository's actual `package.json`, `client/plugins.ts`, `server/plugins.ts`, `server/config/index.ts`, and `.agents/skills/` as the primary source of truth.

## Exploring the project layout

### Top-level directory overview

Using the default template `@nocobase/app-template-default` as an example, an initialized application root looks like this (Professional and Enterprise templates add their respective preinstalled plugins and drivers while following the exact same layout):

```text
my-app/
├── client/                # React frontend source (pages, components, routes, locales)
├── server/                # Node.js / Hono backend source (APIs, services, config definitions)
├── database/              # Database migrations and seeds by connection (default connection: main)
├── cli/                   # CLI plugin registrations (create cli/commands/ as needed)
├── tests/                 # Automated tests and test helpers
├── public/                # Static assets (images, icons, etc., served as-is)
├── ai/                    # Business Skills bundled with the Application CLI
├── scripts/               # Build and UI convention check scripts
├── AGENTS.md              # Project rule index read automatically by Coding Agents on startup
├── .agents/
│   ├── rules/             # Project-maintained detailed rules (committed to Git)
│   └── skills/            # Official Skills synced from packages (generated, do not edit)
├── config.example.yml     # Committable configuration example (no real secrets)
├── config.yml             # Local configuration and secrets (generated on init, gitignored)
├── components.json        # shadcn component library configuration
├── package.json           # Dependencies, scripts, # subpath imports, and nocobase metadata
├── pnpm-lock.yaml         # Locked dependency versions (committed to Git)
├── storage/               # Runtime data (uploaded files, logs, or local database files)
├── dist/                  # Production build output from pnpm build
└── node_modules/          # Installed dependency packages
```

Create `shared/` (permission constants and pure types shared between client and server), `server/services/` (standalone business services), `cli/commands/` (app-specific local CLI commands), and `packages/` (local workspace packages) **on demand**—no need to create empty folders upfront.

### Business code, template scaffolding, and generated artifacts

When opening a project, split every directory into three zones based on whether and how you should edit it:

| Zone | Typical paths | How to handle while building your app |
| --- | --- | --- |
| **Daily business code** | `database/main/{migrations,seeds}/`, `server/{routes,providers,services,config,locales}/`, `client/{pages,components,hooks,locales}/`, `client/routes.ts`, `client/config/settings-menu.ts`, `shared/`, `tests/` | **Write almost all business code here.** Add, edit, and remove freely—naturally decoupled from framework upgrades |
| **Template scaffolding** | `client/{layouts,routing,theme,runtime.ts,react-providers.ts,service-provider.ts}`, `server/{app.ts,runtime.ts,standalone.ts,embedded.ts}`, `scripts/`, `vite.config.ts`, `tsconfig*.json` | Part of your app source and **editable when truly needed**, but prefer built-in extension points (route `navigation`, `settings-menu.ts`, `plugin eject`) to avoid manual merge conflicts on template upgrades. If you customize these files, leave clear comments and record why in `.agents/rules/` |
| **Generated artifacts and runtime data** | `database/<conn>/collections/`, `.agents/skills/`, `client/overrides/index.ts`, `server/overrides/index.ts`, `client/locales/system/`, `node_modules/`, `dist/`, `config.yml`, `storage/` | **Never hand-edit generated files**, or CLI commands will overwrite them or fail validation. `database/<conn>/collections/` is a read-only snapshot maintained by `db apply` / `collections generate`; always change schemas through new migrations. `storage/`, local SQLite files, and `config.yml` hold runtime data and secrets—**do not delete them as cache** |

> [!NOTE]
> `client/components/ui/` holds base components installed following shadcn conventions via the CLI rather than manual edits; put your own reusable components in `client/components/`. To customize plugin or system UI copy, override the matching keys in `client/locales/en-US.ts` or `zh-CN.ts` instead of editing `client/locales/system/`.

## Where feature code belongs

For a typical business feature with UI pages, 80% of your edits land in **five core locations**:

1. **Schema migrations**: `database/main/migrations/`
2. **Backend APIs**: `server/routes/` → register in `server/routes/index.ts`
3. **Permissions and services**: `server/providers/` → register in `server/providers/index.ts`
4. **Frontend pages and navigation**: `client/pages/<feature>/` → register in `client/routes.ts`
5. **UI and permission copy**: `client/locales/` and `server/locales/`

### Finding directories and registration entry points by task

**Creating a new page, route, or service file alone does not activate it.** Wire each piece into its registration entry point:

| What you are building | Where to place the code | How to register it |
| --- | --- | --- |
| Create or alter database tables | `database/main/migrations/` | Name with a timestamp prefix and run `pnpm nocobase db apply` |
| Prepare initial or demo data | `database/main/seeds/` | `db apply` runs normal seeds; import `sample: true` sample data with `db sample` |
| Permission keys and constants shared by client and server | Create `shared/` on demand | Import directly from both `server/` and `client/` |
| Add HTTP / API endpoints | `server/routes/` | Append to the exported array in `server/routes/index.ts` |
| Register permission catalogs, business services, or background jobs | `server/providers/` (pure logic can live in `server/services/`) | Append to the exported array in `server/providers/index.ts` |
| Add business config options and env var mappings | `server/config/` | Register in `defaultAppConfigs` inside `server/config/index.ts` |
| Add business pages and navigation items | `client/pages/<feature>/` | Append to `defineAppRoutes` in `client/routes.ts` |
| Arrange System settings or Personal settings menus | `client/config/settings-menu.ts` | Export `systemSettingsMenu` or `personalSettingsMenu` |
| Customize a single plugin page or API route | `client/overrides/`, `server/overrides/` | Run `pnpm nocobase plugin eject` to generate the files and `index.ts` |
| Add translations or a new locale | `client/locales/`, `server/locales/` | Add keys to each locale file; register new locales in `locales/index.ts` on both sides |
| Add app-specific local CLI commands | Create `cli/commands/` on demand | Auto-discovered when running `pnpm nocobase` |
| Add images, icons, or static files | `public/` | Reference directly from pages or styles |

### Wiring pages, routes, services, and plugins into the app

Here are the minimal patterns for the three most frequent registration entry points (**always append after existing entries—never overwrite the entire file**):

```ts
// 1. server/routes/index.ts — append app routes (keep built-in entries such as manifest)
import { customerRoutes } from './customers.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  customerRoutes,
];
export default routes;
```

```ts
// 2. server/providers/index.ts — append ServiceProviders (keep built-in entries)
import CustomersProvider from './customers.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CustomersProvider,
];
export default serviceProviders;
```

```ts
// 3. client/routes.ts — append inside defineAppRoutes([...]) (keep home, auth, and settings shell routes)
{
  name: 'customers',
  path: '/customers',
  auth: 'required',
  authz: CUSTOMERS_PAGE,
  navigation: { title: 'navigation.customers', icon: Building2 },
  componentLoader: () => import('./pages/customers/index.js'),
}
```

Two additional organization conventions:

- **Page granularity**: A single page without child routes can be a single file. Once a page has dialog/drawer child routes or page-private subcomponents, create a `client/pages/<feature>/index.tsx` directory and keep private components inside it; move components to `client/components/` only when shared across modules. UI source installed under `client/extensions/` is also imported directly by your app.
- **Plugin wiring**: Enabled plugins are listed in `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` (array order determines contribution priority). Use `pnpm nocobase plugin register` and `unregister` to enable or disable plugins rather than editing the three manifests by hand.

### Test directory and organization

Place all tests under the root `tests/` directory. **Do not colocate `*.test.ts` files next to application source files:**

| Directory | What it tests |
| --- | --- |
| `tests/database/` | Migration up/down behavior (`describeMigration`) and database constraints |
| `tests/server/` | Server endpoints, business rules, idempotent writes, and permission matrices (`createAppTest`) |
| `tests/client/` | Page interactions, permission-based button visibility, and error states (`renderWithApp`) |
| `tests/project/` | Project-level guards (such as the `AGENTS.md` index guard and plugin override consistency checks) |
| `tests/playwright/` | Browser end-to-end tests (added as needed) |
| `tests/fixtures/`, `tests/helpers/`, `tests/setup/` | Shared test data, helper utilities, and test environment setup |

## Local development and daily loop

### Starting the dev server and common debugging modes

Run `pnpm dev` from the application root:

```bash
pnpm dev
```

In normal full-stack dev mode, the Hono server reverse-proxies Vite (default entry port `13000`, automatically incrementing if occupied, with default mount path `/main/`). **Always use the `Local:` URL printed in the terminal when accessing or reporting the address.**

Automatic reload and restart behavior after code edits means you rarely need to restart manually:

| What you changed | How `pnpm dev` responds |
| --- | --- |
| `client/` pages, components, or locales | Vite Hot Module Replacement (HMR) refreshes the browser immediately |
| `server/` code or `config.yml` | Automatically restarts only the local backend while keeping the outer entry port open (new connections wait up to 30 seconds) |
| `.env` or `.env.local` | Restarts the entire `pnpm dev` process group to reload env vars and ports (check the new `Local:` URL) |
| `package.json` or `pnpm-lock.yaml` | Waits a few quiet seconds after installation finishes, then restarts the local backend once |
| New migrations in `database/main/migrations/` | Automatically applied for the default `main` connection on start/restart; you can also run `pnpm nocobase db apply` anytime |

Common debugging scenarios and shutdown rules:

- **Single instance per directory**: Only one `pnpm dev` instance may run in a given app root; starting a second one is rejected by lock protection.
- **LAN or mobile device testing**: The dev server binds to `127.0.0.1` by default. To expose it on your LAN, explicitly open the listen host and set `app.publicOrigin` (or `APP_PUBLIC_ORIGIN`) to the exact `protocol + host + port` opened in the browser (without `/main`, otherwise sign-in fails with `403 INVALID_ORIGIN`):
  ```bash
  APP_VITE_DEV_HOST=0.0.0.0 APP_SERVER_HOST=0.0.0.0 pnpm dev
  ```
- **Frontend debugging against a remote staging backend**: `PROXY_TARGET_URL` **must include the remote app's mount base path** (without `/api`). This mode skips the local Hono server and exposes Vite directly as the local entry (default port `5173`; set `APP_VITE_DEV_HOST=0.0.0.0` to open on LAN):
  ```bash
  PROXY_TARGET_URL=https://staging.example.com/main pnpm dev
  ```
- **Loading local sample data**: Start with `APP_SAMPLE_DATA=true pnpm dev`, or run `pnpm nocobase db sample` once the database is ready.
- **Stopping the dev server safely**: Use `Ctrl+C` in the foreground. For background processes, send termination signals only to the specific PID belonging to this app directory—**never use `pkill -f` or `killall`**, which can terminate other dev servers or runners on the same machine.

### Frequently used commands

Aside from `pnpm dev`, `build`, `start`, and quality scripts, all management and verification commands run through `pnpm nocobase <topic> <command>` (**never invoke a global `nocobase` binary directly**, and running `pnpm nocobase` **does not require `pnpm dev` to be running**). Match each edit to its immediate check:

| What you just changed | Command to run | Pass criterion |
| --- | --- | --- |
| Added or edited migrations or seeds | `pnpm nocobase db apply` (`db redo` to fix an unmerged branch, `db sample` to load sample data) | Exit code `0`, all pending batches `completed` |
| Edited `config.yml` or `server/config/` | `pnpm nocobase config check` / `config get <path> --explain` | No missing required keys, no unexpected `shadowed` env overrides |
| Added, removed, or moved `package.json` dependencies | `pnpm check:packages` | Exit code `0`, client and server dependencies properly placed |
| Added or changed API routes or schemas | `pnpm nocobase openapi check` | Exit code `0`, every route has a complete specification |
| Added or changed permission catalogs or route guards | `pnpm nocobase authorization check` | Exit code `0`, catalog aligns with page and API guards |
| Updated client or server locale files | `pnpm nocobase locales check` | Exit code `0`, client and server locale lists match |
| Ejected or upgraded plugin overrides | `pnpm nocobase plugin eject --check` / `--status` | Override directories match `overrides/index.ts` |
| Quick local check after business edits | `pnpm test` / `pnpm lint` / `pnpm typecheck` (`pnpm fix` to auto-fix) | Relevant tests, Oxlint, and UI convention checks pass |
| Full gate before merging or delivering | `pnpm check` | Sequentially passes dependency, OpenAPI, lint, format, type, all tests, and build checks |
| List all available commands and flags | `pnpm nocobase commands --json` | Outputs the full command manifest for the app and all plugins |

## Dependencies, imports, and extension conventions

### Installing third-party packages: dependencies and devDependencies

Client code is fully bundled by Vite at build time, whereas **server, database, and CLI code is not bundled**—`pnpm build` reads `dependencies` from `package.json` directly to generate `dist/package.json`. Always place packages according to where they run:

| Where to put it | Applies to | Typical examples |
| --- | --- | --- |
| **`dependencies`** | Packages directly imported at runtime by `server/`, `database/`, or `cli/`; registered/enabled plugins; `@nocobase/db` and the active database driver; `@nocobase/i18n` | `@nocobase/app-server`, `hono`, `zod`, enabled plugins, active DB driver |
| **`devDependencies`** | Frontend libraries used only in `client/`; type-only (`import type`) packages; build, lint, and test tools; **preinstalled but unregistered plugins** and unused database drivers | `react`, `lucide-react`, `@tanstack/react-table`, `vitest`, `oxlint`, unregistered optional plugins |

> [!WARNING]
> When adding frontend components with CLI tools such as `shadcn`, the tool may add new packages to `dependencies` by default. Move frontend-only dependencies back to `devDependencies` (keep `@nocobase/i18n` in `dependencies`), then verify with `pnpm check:packages`.

### Enabling plugins and local workspace packages

- **Enabling preinstalled plugins**: Application templates preinstall several optional plugins in `devDependencies` (such as Knowledge, Table Views, and Template Print). Enable one with `pnpm nocobase plugin register <short-name>`, which automatically moves the dependency, updates all three plugin manifests, and syncs `.agents/skills/`. Use `plugin unregister <short-name>` to disable temporarily, or `plugin remove <short-name>` to uninstall completely.
- **Expanding to local workspace packages**: A freshly scaffolded single-app root does not include `pnpm-workspace.yaml`. When you need local packages shared across modules, app-internal private plugins, or standalone UI assets, **create `packages/` and `pnpm-workspace.yaml`** (declaring `packages: ['packages/*']`) on demand and manage them as a standard pnpm workspace.

### Import paths and file naming conventions

- **Frontend subpath imports**: The template configures standard `package.json#imports` subpaths: `#components/*`, `#components/data-table`, `#hooks/*`, `#lib/*`, `#extensions/*`, and `#pages/*`. **Do not use `@/` aliases or TypeScript `paths`.**
- **Server relative paths**: `server/` and `database/` do not define `#` aliases; always use relative paths across files.
- **Always include `.js` extensions for ESM**: The project uses `"type": "module"`, so relative imports must carry the `.js` extension regardless of whether the source file is `.ts` or `.tsx` (for example, `import('./pages/customers/index.js')`).

## Next steps

- Walk through an end-to-end feature from migration to UI, CLI/MCP, and tests: [Build your first feature](first-feature.md)
- Review common production pitfalls and engineering guardrails: [Best practices](project-structure.md)
- Learn how to combine `AGENTS.md`, live contracts, and quality gates with a Coding Agent: [Collaborating with Agents](project-structure.md)
