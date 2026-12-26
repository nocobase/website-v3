---
title: Portal structure
metaDescription: Reference for where a NocoBase 3 Enterprise portal lives in an App workspace, the complete directory tree from @nocobase/create-portal, differences from standard plugins, package.json metadata rules, dual-runtime registration order, dependency classification, and portal-local #imports.
---

After completing [Write your first portal](first-portal.md), use this reference to understand a portal package's layout inside an App workspace, how it differs from a standard plugin, its `package.json` metadata contract, explicit dual-runtime registration order, dependency classification, and portal-local `#imports`. For shared packaging and build-layer rules, see [Plugin structure](../../plugins/start/plugin-structure.md).

## Where a portal lives in an App

A portal is an application-owned workspace package under `packages/app-portal-<name>/`. The host App owns workspace linkage (`workspace:*`) and explicit Client/Server registration:

```text
my-app/
├── client/plugins.ts                          # Registers multi-portal/client first, then portal ./client entries
├── server/plugins.ts                          # Registers multi-portal/server first, then portal ./server entries
├── packages/
│   └── app-portal-inventory/                  # App-owned portal package (@nocobase/app-portal-inventory)
│       ├── client/                            # Portal layout, routes, pages, logo, and locales
│       ├── server/                            # Portal-center registration, authz resources, and business routes
│       ├── database/main/                     # Portal-owned migrations and one-time installation seed
│       └── package.json                       # Manifest, nocobase.portal metadata, exports, and #imports
├── package.json                               # Depends on portal packages via workspace:*
└── pnpm-workspace.yaml                        # Includes packages/* in the pnpm workspace
```

As with standard plugins, the host App controls loading via `client/plugins.ts` and `server/plugins.ts`; unlike ordinary plugins, every portal must be registered **after** `@nocobase/app-plugin-multi-portal`.

## Generated directory layout and differences from standard plugins

Scaffolding an `inventory` portal with `@nocobase/create-portal` produces the following package tree (hyphens in the portal name become underscores in the seed filename, so `quality-checks` generates `portal_quality_checks_installation.ts`):

```text
packages/app-portal-inventory/
├── package.json                                 # Package identity, portal metadata, paired exports & #imports
├── package.ts                                   # Base compilation marker
├── client/
│   ├── index.ts                                 # Public ./client entry (exports Client plugin factory)
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # definePortalRoutes + pageAccess(...) page catalogue
│   ├── layout.tsx                               # PortalLayout frame (logo, switcher, and navigation)
│   ├── assets/
│   │   └── logo.tsx                             # Placeholder logo component to replace
│   ├── pages/
│   │   └── overview.tsx                         # Starter home page built on PortalPage
│   ├── locales/
│   │   └── index.ts                             # 12-locale lazy Client translations
│   └── styles.css                               # shadcn / Tailwind style entrypoint
├── server/
│   ├── index.ts                                 # Public ./server entry (exports Server plugin)
│   ├── plugin.ts                                # defineServerPlugin, baseDir, and database.connections.main
│   ├── access.ts                                # PORTAL_ID and business resource/action constants
│   ├── routes.ts                                # definePortalApiRoutes mounted under /api/portals/<key>
│   └── providers/
│       ├── index.ts                             # Server ServiceProvider list
│       └── portal-provider.ts                   # Registers the portal and defines resources on portalSurface
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # Portal-owned schema migrations (initially empty)
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # One-time seed: seedPortalInstallation(..., false)
├── components.json                              # Portal-local shadcn (base-nova) configuration
├── tsconfig.json                                # TypeScript build and typecheck configuration
├── oxlint.config.ts                             # Lint config based on @nocobase/dev-config/oxlint
├── vitest.config.ts                             # Vitest test configuration
├── AGENTS.md                                    # Portal source guide (includes portal permissions contract)
├── CLAUDE.md                                    # References AGENTS.md
├── README.md                                    # Package overview and check commands
├── CHANGELOG.md                                 # Package changelog
├── .gitignore
└── .prettierignore
```

The generated `minimal` template intentionally omits business tables, services, and `tests/`; add `server/services/`, `database/main/migrations/`, and `tests/` as you implement domain features.

The table below highlights how a portal package differs from a [standard plugin](../../plugins/start/plugin-structure.md):

| Area | Standard plugin (`create-plugin`) | Portal package (`create-portal`) |
| --- | --- | --- |
| Package and directory | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/` (`@nocobase/app-portal-<name>`) |
| Capability scaffold | Pick from 12 capabilities via `--with` or `--empty` | Fixed dual-runtime (`client` + `server` + `database`) `minimal` skeleton without `cli/` or starter `tests/` (add any plugin extension on demand) |
| `package.json` metadata | `nocobase.title`, `description`, `appConfig`, `ejectable` | Adds required strict object `nocobase.portal` (`icon`, `tone`, optional `key`) validated by `portalFromPackage` |
| Client layout and routes | `defineAppRoutes` rendered inside the host App layout | `definePortalRoutes` mounts `/portals/<key>` with `layout: 'none'`; `client/layout.tsx` renders `PortalLayout` |
| Server API routes | `defineApiRoutes` under `/api/...` | `definePortalApiRoutes` under `/api/portals/<key>/...` behind the Multi-portal dispatcher |
| Permission model | App page grants, business operations, or settings resources | Master switch `portalAccess(id)`, portal pages `portal:<id>/<key>`, and dedicated surface `portalSurface(id)` |
| Database layout and seeds | `database/{migrations,seeds}` with `.ts.example` drafts | `database/main/{migrations,seeds}` with active one-time `portal_<id>_installation.ts` seed |

### How the six extension capabilities map to portals

A portal package inherits all six standard plugin extension capabilities, with Multi-portal adding portal-specific contracts on each layer:

| Extension | Inherited from standard plugins | Multi-portal additions | Portal guide |
| --- | --- | --- | --- |
| **Server** | `defineServerPlugin`, `ServiceProvider`, `ServiceToken`, Hono and Zod routes, background jobs and queues | `portalCenterServiceToken.register(...)`, `definePortalApiRoutes` (`/api/portals/<key>/*` dispatcher and `operationId` prefix), `portalSurface(id)`, `start(onStop)`, and cross-portal dependencies | [Server extensions](../extensions/server.md) |
| **Client** | `defineClientPlugin`, lazy React Router routes, UI Library components, TanStack Query, `useCan` | `definePortalRoutes` (`/portals/<key>`, `layout: 'none'`), `PortalLayout` / `PortalPage` / `PortalSwitcher`, `usePortal()` / `usePortalApi()` / `portalQueryKey`, and `PortalGate` | [Client extensions](../extensions/client.md) |
| **Database** | `defineServerPlugin({ baseDir, database })`, named-connection migrations and seeds, repositories with `withPolicy`, `nocobase-db-manifests` | Runs migrations and seeds only for installed portals, one-time `seedPortalInstallation` seed, preserves business data and task history on uninstall | [Database extensions](../extensions/database.md) |
| **CLI** | `./cli` entry and `defineCliPlugin`, `AppCommand`, `devCommands`, `buildHooks`, `devHooks`, `cli/plugins.ts` registration | `minimal` template omits `cli/` by default (add on demand); `pluginTopicFor()` strips the scope and `app-portal-` prefix for the default topic | [CLI extensions](../extensions/cli.md) |
| **Configuration** | Pure `defineAppConfig()` factory, `templates/server/config/*.ts` and `nocobase.appConfig` auto-wiring, live `writable` updates | Shares the host App config store; `plugin register @nocobase/app-portal-<name>` auto-wires the config file using the full scoped package name | [Configuration extensions](../extensions/configuration.md) |
| **Internationalization** | 12-locale lazy `client/locales/` and `server/locales/`, `AppI18nError`, `package.json` `nocobase.title` and `description` | `PortalLayout` wraps children in `<NamespaceScope ns={context.portal.namespace}>` so `useTranslation()` defaults to the portal namespace; `usePortalText(portal)` reads package metadata | [Internationalization extensions](../extensions/i18n.md) |

## `package.json` portal metadata contract

Portal display text, URL key, icon, and chart tone live in `package.json` under `nocobase`, validated against `@nocobase/portal-metadata`:

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### Field rules and fallback behavior

| Field | Required | Validation rules and fallback behavior |
| --- | --- | --- |
| `name` | Yes | Valid npm package ID (max 214 chars); serves as both the stable portal `id` and the client i18n `namespace` |
| `nocobase.title` | Yes | Nonempty single-line string (1–256 chars, no line breaks, must contain non-whitespace), or a non-empty locale map with BCP 47 keys (max 64 chars). Fallback order: requested locale → `en-US` → package `name` |
| `nocobase.description` | No | String (max 8192 chars) or BCP 47 locale map. Whitespace-only values are treated as missing. Fallback order: requested locale → `en-US` → omitted |
| `nocobase.portal` | Yes | **Strict object** — any property other than `key`, `icon`, and `tone` is rejected |
| `nocobase.portal.key` | No | Lowercase slug matching `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` (max 40 chars). Defaults to the unscoped package name without the leading `app-portal-` prefix. Determines `/portals/<key>`, `/api/portals/<key>`, and the camelCase `operationId` prefix; **keep stable after publishing** |
| `nocobase.portal.icon` | Yes | Must be one of the 12 built-in supported Lucide icon names |
| `nocobase.portal.tone` | Yes | Integer from `1` to `5`, mapping to CSS theme variable `--chart-<tone>` |

### Supported icons and chart tones

`nocobase.portal.icon` accepts exactly these 12 Lucide icon names (case-sensitive):

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid` (default in `@nocobase/create-portal`)
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` accepts an integer from `1` to `5` (default `1`), mapped to `var(--chart-<tone>)` for the icon color and tinted badge background in **My portals** and **System settings › Portals**.

### Startup validation with `portalFromPackage`

Both Client (`definePortalRoutes`) and Server (`PortalProvider.register()`, `definePortalApiRoutes`) read the manifest through `portalFromPackage(manifest)` exported from `@nocobase/app-plugin-multi-portal/shared`. It validates `package.json` and returns `{ id, namespace, entry, icon, tone, packageText }`. Any missing required field, invalid icon or tone, unknown property inside `nocobase.portal`, or invalid derived `key` throws `PortalManifestError` (with `field` and `derivedKey`) and fails startup immediately.

## Explicit dual-runtime registration, dependencies, and internal imports

### Client/Server entries and registration order

Portals follow the same static declaration and paired export contract as standard plugins (`exports` points to `.ts` sources; `publishConfig.exports` points to compiled `./dist/.../*.js` and `.d.ts` files):

- **Client entry (`client/plugin.ts`)**: Calls `defineClientPlugin({ packageName, locales, routes })`, re-exported from `client/index.ts`.
- **Server entry (`server/plugin.ts`)**: Calls `defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })`, re-exported from `server/index.ts`.
  - `baseDir` ensures migrations and seeds resolve reliably from source (package root) and compiled `dist/server/plugin.js` (`dist/`).
  - `database: { connections: { main: {} } }` selects default paths `database/main/migrations/` and `database/main/seeds/` on the host App's `main` connection; it is not a connection string and never provisions a database (see [Database extensions](../extensions/database.md)).

In the host App's `client/plugins.ts` and `server/plugins.ts`, always register `@nocobase/app-plugin-multi-portal` **before** every portal package:

```ts
// server/plugins.ts (illustrative)
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...other core plugins
  multiPortal,
  inventory,
]);
```

If a portal is listed before `multi-portal`, both `PortalProvider.register()` (resolving `portalCenterServiceToken`) and `definePortalApiRoutes` fail during startup.

### `peerDependencies` vs `dependencies`

Because portals execute inside the host App runtime, classify dependencies strictly to avoid duplicate runtime singletons:

| Manifest section | What belongs here | Typical portal examples |
| --- | --- | --- |
| `peerDependencies` | Host runtimes, shared `ServiceToken` packages, React contexts, and all Client value imports (including dynamic imports) | `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-client`, `@nocobase/app-server`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, plus Client libraries imported by pages (`react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `cn`) |
| `dependencies` | Ordinary Server and database runtime dependencies (excluding shared host singletons) | `hono`, `zod`, and portal-owned server libraries |
| `devDependencies` | Build, lint, and test tooling, plus compile-time type-only packages | `@nocobase/dev-config`, `@nocobase/app-skills`, `@nocobase/app-testing`, `typescript`, `oxlint`, `vitest`, `shadcn`, `@types/react` |

Use `workspace:*` for local workspace packages and concrete versions resolved from the App for external packages; never copy `catalog:` ranges from the NocoBase source repository.

### Portal-local `package.json#imports`

The scaffolder configures paired `imports` and `publishConfig.imports` in the portal's `package.json`:

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- `#components/*`, `#hooks/*`, `#lib/*`, and `#extensions/*` always resolve to the **portal package's own** `client/` tree (and `dist/client/` when built), never to the host App's private `client/` files.
- UI Library items installed with `shadcn add` inside the portal directory are maintained by the portal package. Any directory-level import such as `#components/data-table` requires an explicit exact entry in both `imports` and `publishConfig.imports`.

## Next steps

- Review portal API conventions, server services, and cross-portal dependencies: [Server extensions](../extensions/server.md)
- Customize portal pages, navigation menus, `PortalLayout`, and `usePortalApi()`: [Client extensions](../extensions/client.md)
- Add portal collections, named-connection migrations, and installation seeds: [Database extensions](../extensions/database.md)
- Reuse CLI commands, app configuration sections, and portal i18n scoping: [CLI extensions](../extensions/cli.md), [Configuration extensions](../extensions/configuration.md), [Internationalization extensions](../extensions/i18n.md)
- Dive into portal authorization surfaces, record policies, and host lifecycle control: [Permissions](../permissions-and-isolation.md), [Lifecycle and host](../lifecycle-and-host.md)
- Write portal tests and verify application builds: [Testing](../delivery/testing.md), [Build and publish](../delivery/build-and-publish.md)
