---
title: Plugin assembly
metaDescription: Deep dive into NocoBase 3's explicit three-runtime composition model, client React Provider layering and route overrides, server plugin resolution and API route deduplication/override pipeline, CLI command and hook assembly, and static registration, eject, and Skills sync tooling.
---

NocoBase 3 uses an **explicit static assembly** model rather than scanning `node_modules` or filesystem directories at runtime. Each of the three runtimes (client, server, and CLI) maintains its own composition root that deterministically combines application code and registered plugins at build time and startup.

This page explains how plugins enter each runtime, how route conflicts and overrides are resolved, and how the CLI registration toolchain edits composition roots safely. For the overall startup stages, see [Startup lifecycle](startup-lifecycle.md). For plugin package layout and manifest rules, see [Plugin structure](../plugins/start/plugin-structure.md).

## Explicit three-runtime composition

Applications and plugins connect through public package subpath exports and explicit registration arrays. Installing a package does not activate it; a plugin participates in a runtime only when imported and listed in that runtime's composition root.

### Composition roots and package naming contract

Each runtime has its own composition root, helper function, and array entry shape, defined centrally in `@nocobase/app-server/plugins/source-entries`:

| Runtime | App composition root | Registration helper | Plugin export subpath | Entry shape |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | Factory call, e.g. `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | Value reference, e.g. `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | Value reference, e.g. `agents` |

Assembly and tooling share a consistent package naming contract:

- **Shared plugin and portal contract**: `isPluginPackageName()` in `@nocobase/app-cli` recognizes both `app-plugin-*` and Enterprise `app-portal-*` scoped packages (`^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-[a-z0-9]+(?:-[a-z0-9]+)*$`). `pluginShortName()` and local identifier generation (`localNameFor()`) handle both prefixes uniformly.
- **Array order is contribution order**: plugins merge in the order they appear in each array. Removing a plugin's entry and import disables it on that runtime.
- **Optional surfaces and deprecation**: a plugin exports only the surfaces it implements (for example, a server-only plugin omits `./client`, and a Skills-only package has no runtime exports). A package may also mark legacy exports in `nocobase.deprecatedEntries` inside `package.json`, and registration tooling skips them automatically.
- **Explicit wrapping for non-plugin packages**: non-plugin packages that contribute lightweight assets such as locales (for example, `@nocobase/audit`) can still be wrapped with `defineClientPlugin()` and added explicitly to `client/plugins.ts`.

### Static imports and declaration boundaries

Composition roots rely on static ES imports rather than runtime discovery for three reasons:

1. **Build-time analyzability**: Vite, TypeScript, and bundlers trace exact client and server dependency graphs and exclude unregistered plugins from release builds.
2. **Deterministic startup**: the same source tree or compiled build assembles in the exact same order across environments, independent of filesystem ordering.
3. **Side-effect-free declarations**: `defineClientPlugin()`, `defineServerPlugin()`, and `defineCliPlugin()` return frozen metadata and factories. Importing a declaration module must never connect to a database, start background tasks, or touch the DOM.

## Client plugin assembly

On the browser side, `resolveAppRuntime()` in `@nocobase/app-client/runtime` combines the application's `defineAppRuntime()` declaration with plugins from `client/plugins.ts` into a read-only `AppRuntimeContext`:

```text
defineAppRuntime() + client/plugins.ts
  → createAppConfig()                        Resolve runtime config and HTML-injected public config
  → resolveAppClientContributions()          Merge route tree, prune exclusions, sort React Providers
  → createI18nRuntime()                      Collect app and plugin locales (app defines supported locales)
  → applyClientRouteComponentOverrides()     Replace page component loaders in precedence order
  → resolveHeaderActions() / UserMenuItems() Merge header and account slots, validate routeId shortcuts
  → resolveLayoutExtensions()                Collect signed-in layout providers and aside panels
  → AppRuntimeContext                        Consumed by ClientApplication for startup and rendering
```

Each contribution category follows explicit merging rules:

| Contribution | Sources | Merge and ordering rules |
| --- | --- | --- |
| `serviceProviders` | App, plugins | Application providers first, then plugin providers in registration order, each with `{ packageName, source, options }` context |
| `reactProviders` | App, plugins | Grouped into `root`, `application`, and `extension` layers, then topologically sorted by `before` / `after` within each layer |
| `routes` | App, plugins | Merged into a single route tree across the root app surface, `/settings`, and `/me` |
| `locales` | App, plugins | Application locales determine supported languages; plugins register translations under their `packageName` namespace |
| `headerActions` | App, plugins | Merged by unique `name`, ordered by `order` (registration order breaks ties), then filtered through `headerActionOverrides` |
| `userMenuItems` | App, plugins | Merged by unique `name`, ordered by `order`, with optional `overlay` portal components, then filtered through `userMenuItemOverrides` |
| `layoutExtensions` | Plugins only | Collected in registration order by unique `name` with `provider` (wrapping signed-in layout) and/or `aside` (rendered via `AppLayoutProviders` and `AppAsideOutlet`) |

### Three-layer React Provider model and topological sorting

Client React Providers are ordered outer-to-inner across three fixed layers enforced by `normalizeReactProviderLayer()` and `sortReactProviders()`:

```text
Outer   root         Application only (global theme, error boundary, top-level context)
  ↓
Middle  application  Application only (default layer for application providers)
  ↓
Inner   extension    Plugins only (default layer for plugin providers)
```

Ordering follows strict validation rules:

- **Layer ownership enforcement**: a plugin declaring `root` or `application` throws at resolution time, and an application declaring `extension` throws as well. Plugin contexts always sit inside application contexts.
- **Package-qualified IDs**: every provider receives an ID of `<packageName>:<name>`; duplicates fail immediately.
- **Intra-layer `before` / `after` constraints**: `before` and `after` arrays must use full `<packageName>:<name>` IDs and may only reference providers in the **same layer**. Cross-layer constraints, duplicate targets, or missing targets raise an error.
- **Stable topological sort and cycle detection**: `sortReactProviderLayer()` runs Kahn's algorithm inside each layer, breaking ties among zero-indegree nodes by original registration index so unconstrained order stays stable. Any circular ordering throws an error naming the full cycle path.

### Route tree merging, UI overrides, and shortcut validation

`resolveAppClientContributions()` merges three route surfaces into a single route tree that shares authentication, authorization, breadcrumbs, and lazy loading:

- **`defineAppRoutes()`**: primary application pages mounted at the application root.
- **`defineSystemSettingsRoutes()`**: system configuration pages mounted under `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`), disableable via `systemSettingsRoutes: false`. Includes eight built-in categories (`SYSTEM_SETTINGS_CATEGORIES`: `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`).
- **`definePersonalSettingsRoutes()`**: per-user account settings mounted under `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`), disableable via `personalSettingsRoutes: false`. Includes built-in categories (`PERSONAL_SETTINGS_CATEGORIES`: `account`, `integrations`).
- **Settings category ownership**: only the application may call `defineSettingsCategories()` to rearrange settings categories; plugins declare new categories or attach pages to existing ones.

After tree assembly, routes and UI slots pass through three validation and override stages:

1. **Exclusion and disabling (`excludedRouteIds` and `disabled`)**: before claiming URL paths, `excludeRoutes()` prunes matching package-qualified route IDs along with all descendants and any emptied non-category groups, while leaving shared settings categories intact. Removed entries are recorded in `excludedRoutes` (`'page'` or `'group'`) so downstream checks distinguish intentional exclusions from typos.
2. **Route component overrides (`applyClientRouteComponentOverrides()`)**: override lists are combined in order: **plugin `routeComponentOverrides` → application `routeComponentOverrides` → `sourceExtensions` route overrides**, automatically skipping entries whose `routeId` was excluded. Overriding the same `routeId` twice, targeting a missing route, or targeting a route group (no `componentLoader`) throws an error. Overrides swap the component loader and optional `presentation` (supporting `'inherit'`) while preserving paths, auth, and access metadata.
3. **Slot overrides and shortcut target validation**:
   - Applications use `headerActionOverrides` and `userMenuItemOverrides` to hide (`hidden: true`) or replace `component`, `order`, `badge`, or `overlay` by `name`; referencing an unregistered name throws an error.
   - `assertShortcutTargets()` validates every `routeId` referenced by `headerActions`, `userMenuItems`, and route sidebar `primaryAction` / `footerItems`. Every target must name a real page (never a group or unknown ID). Targeting an intentionally excluded page passes validation and automatically filters the shortcut out of the resolved header or menu list. Sidebar links also require a display title (`link.title`, target `navigation.title`, or target `breadcrumb.title`).

## Server plugin assembly

On the server side, assembly spans `resolveAppServerPlugins()` in `@nocobase/app-server/plugins`, `resolveAppRuntime()` in `@nocobase/app-server/runtime`, and `Application`.

### Server contribution resolution and database task manifests

Each server plugin calls `defineServerPlugin()` with `packageName`, an absolute `baseDir`, and its server contributions:

| Server contribution | Resolution point | Behavior and constraints |
| --- | --- | --- |
| `configVariants` | `registerPluginConfigVariants()` inside `resolveAppRuntime()` | Merged into `AppConfig` **before** `loadSectionEnvironment()` runs so dynamic variant env mappings and redaction rules apply; see [Configuration loading](configuration-loading.md) |
| `requiredConfigSections` | Plugin definition or Provider static property | Static config section requirements inspected without instantiating providers (used by `config check`) |
| `serviceProviders` | `Application.addRuntimeContributions()` | Plugin providers register in plugin order, followed by the application's own `serviceProviders` |
| `routes` | `Application.registerRoutes()` | Split into `scope: 'api'` (mounted under unified `/api` router) and `scope: 'root'` (mounted under `/`) |
| `httpMiddleware` / `apiMiddleware` | `Application.addHttpMiddleware()` / `addApiMiddleware()` | `httpMiddleware` attaches to the root Hono router; `apiMiddleware` attaches to `/api` after `requestIdMiddleware` and `noSniffMiddleware`, before `installApiLimits` and handlers |
| `locales` | `Application.addLocaleNamespace()` | Registered after database boot and config store attachment; only the default locale loads at startup, others load lazily on demand |
| `database` | `resolveAppServerPlugins()` and `createAppDatabaseTaskContributions()` | Resolves default and named connection migration and seed directories |

Database task assembly relies on two important guarantees:

- **Default and named connection resolution**: `resolveAppServerPlugins()` requires an absolute `baseDir`, walks upward to find the matching `package.json`, and validates that every configured database subpath starts with `./` without `..` traversal. Plugins may declare flat default-connection `migrations` / `seeds` as well as `database.connections.<name>` entries (defaulting to `./database/<name>/migrations` and `./database/<name>/seeds`).
- **`nocobase-db-manifests` task manifests**: migration and seed history tracks the SHA-256 checksum of TypeScript source text. Database-capable plugins must run `nocobase-db-manifests` after compilation to seal compiled tasks and write `.manifest.json` (recording `sourceChecksum` and `artifactChecksum`) beside compiled tasks in every `migrations` and `seeds` directory. The loader verifies artifact integrity before import and records history under `sourceChecksum`, giving source TypeScript and compiled JavaScript one shared task identity.

The legacy `queue.jobs` auto-discovery field is deprecated and ignored (emitting a single startup warning). Plugins should register queue handlers explicitly from a provider's `boot()` hook using `queueServiceToken`.

### API route deduplication and in-place override pipeline

Because Hono matches routes in registration order, a duplicate registration would silently become unreachable dead code. `Application.registerRoutes()` runs a strict deduplication and override pipeline before exposing `/api`:

```text
1. Create the api Hono router (requestId, noSniff, apiMiddleware, installApiLimits, api.onError)
2. Build all scope: 'api' and scope: 'root' routers, plus apiRouteOverrides routers
3. Append framework routers when available: /swagger (apiDocsToken) and /cli including /api/cli/manifest (cliToken)
4. Collect runtime-dispatched forwardedApiRoutes registered during boot() (e.g., Multi-portal's /api/portals/*)
5. assertNoDuplicateApiRoutes([...apiRouters, ...forwardedRouters])
     └─ Normalizes param names (/users/:id == /users/:userId), checks endpoints only, fails startup on collision
6. planApiRouteOverrides({ routers: apiRouters, forwarded: forwardedRouters, overrides: overrideRouters })
     └─ Validates override shape and targets, builds an in-place mount plan
7. overrides.mount(api) → apiNotFoundHandler → mount /api on root router → mount root routers → attach apiDocs
```

`planApiRouteOverrides()` enforces exact placement and safety guarantees:

- **In-place replacement preserves matching order**: when overriding a concrete route with the same HTTP method and normalized pattern, the original route's entries are skipped and the override's entries are mounted in their exact position. Static routes registered earlier (such as `/users/options` before `/users/:userId`) keep matching first.
- **Catch-all precedence**: when no exact route matches but a catch-all route (such as `/auth/*`) answers that path, the override is mounted directly ahead of the catch-all to claim that single path.
- **Strict override shape**: an override router may only register specific HTTP method endpoints with inline middleware; `use()`, wildcard `all()`, and middleware on unrelated paths are rejected.
- **Fail-fast safety checks**: startup fails if an override matches nothing (for instance after a plugin upgrade renamed or removed the route), targets one of the application's own routes (`own: true`), targets a route behind a plugin's runtime dispatcher (`mounted: false`), or collides with another override for the same endpoint.
- **Consistent inspection and docs**: because overrides mount directly into `api` before `apiDocs.attach()`, Swagger (`/api/swagger`), `/api/cli/manifest`, and `inspectApiRoutes(app)` all inspect and document the active overridden endpoints. Mounting `/api` ahead of `root` routers also prevents SPA `/*` catch-alls from serving HTML for unknown API paths.

## CLI plugin assembly

The CLI runtime in `@nocobase/app-cli` aggregates plugin contributions declared with `defineCliPlugin()` and listed in the application's `cli/plugins.ts` via `defineCliPlugins()`.

### Topic derivation, commands, and build-time trimming

`defineCliPlugin()` validates topic ownership and command declarations up front:

- **Automatic topic derivation**: `pluginTopicFor()` strips the package scope and the `app-plugin-` or `app-portal-` prefix (or trailing `-cli` suffix for non-plugin packages). For example, `@nocobase/app-plugin-scheduler` mounts under `scheduler`, and `@nocobase/audit-cli` mounts under `audit`. Declaring a conflicting `topic` throws an error.
- **Extending an existing topic (`extendsTopic`)**: companion or commercial extension plugins (such as `@nocobase/app-plugin-approvals-pro`) can declare `extendsTopic: 'approvals'` to contribute subcommands into an existing plugin topic without claiming a separate top-level name. `extendsTopic` and `topic` are mutually exclusive.
- **Runtime vs source-only commands**:
  - `commands`: oclif command classes available both in source checkouts and in compiled `dist/cli/index.js` artifacts.
  - `devCommands`: source-only commands (such as scaffolding, compilation, or static validation) stripped when building `dist/`.
  - `rootCommand` / `devRootCommand` (mutually exclusive): executed when invoking `nocobase <topic>` directly, with `devRootCommand` omitted from `dist/`.
- **Duck-typed validation and nested topics**: commands are validated by checking for a static `run` method rather than `instanceof`, keeping plugins compatible across separate copies of `@oclif/core`. Nested commands use colon notation (`'artifact:build'` becomes `nocobase <topic> artifact build`), and entries in `topics` must match at least one command beneath them.

### Build and dev pipeline hooks

CLI plugins may also attach subprocess hooks to application build and dev pipelines:

| Pipeline | Field | Stages | Execution semantics |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` | Keyed to artifact availability; `beforeBuild` runs **after** `dist` is cleared so hooks can safely write into `dist` |
| `pnpm dev` | `devHooks` | `beforeDev` | Single pre-start stage because `pnpm dev` spawns concurrent long-running client and server processes |

Each `AppCliHook` specifies `command: string[]` and an optional `label`. Hooks are spawned directly without a shell so arguments containing spaces behave consistently across platforms; shell operators such as `&&`, pipes, or inline env assignments are disallowed by design.

## Static registration, ejection, and Skills synchronization toolchain

Because composition roots are explicit source files, `@nocobase/app-cli` ships dedicated static tooling to register plugins, take over ejectable units, and synchronize agent Skills without disturbing hand-authored code.

### Narrow text splices and automatic config section wiring

`pnpm nocobase plugin register`, `unregister`, `remove`, and `inspect` separate planning from writing so `--dry-run` reports exact changes and callers can snapshot files for rollback:

- **Narrow AST-guided text splices**: `@nocobase/app-server/plugins/source-entries` parses `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` with `@babel/parser` to locate exact byte offsets and splices only the targeted import and array entry (formatting via the application's own Prettier when installed). Author comments, formatting, and ordering of unrelated entries remain intact byte-for-byte.
- **Export-aware registration**: before editing a composition root, registration reads the plugin's `package.json` `exports` (`./client`, `./server`, `./cli`) and `nocobase.deprecatedEntries`, skipping missing or deprecated surfaces so invalid imports are never written.
- **Automatic `nocobase.appConfig` wiring**: when a plugin declares `nocobase.appConfig` (`namespace`, `configFile`, and optional `replaces`), `planConfigRegistration()` copies its configuration template to `server/config/<configFile>` and registers it in `server/config/index.ts`. During unregistration, `planConfigUnregistration()` protects files that were customized by the application (`customized`), are still referenced by application sources (`referenced`), or remain required by another plugin (`shared`), refusing to delete them automatically.

### Source ejection and Skills synchronization

When an application needs source-level control over a plugin page or server endpoint, the CLI coordinates override files and agent Skills deterministically:

- **Ejected copies with tracking headers**: `pnpm nocobase plugin eject` copies declared units into `client/overrides/<package>/...` or `server/overrides/<package>/...` (hand-authored API overrides for non-ejectable routes live in the reserved `server/overrides/_app/` directory). Each ejected file carries a first-line provenance header:

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

- **Regenerated override registries**: `client/overrides/index.ts` and `server/overrides/index.ts` are always regenerated whole from the copies on disk rather than patched, and wire directly into `routeComponentOverrides` (`client/runtime.ts`) and `apiRouteOverrides` (`server/runtime.ts`). After upgrading plugins, `pnpm nocobase plugin eject --status` compares recorded SHA-256 hashes against installed upstream sources; see [Source customization and eject](../plugins/delivery/source-customization.md).
- **Skills synchronization and mirroring**: `pnpm nocobase skills sync` reads direct dependencies and the three composition roots, synchronizes `nocobase-`-prefixed skill directories from each package's `skills/` directory into `.agents/skills/`, and records ownership in `.agents/.skills-sync.json` without modifying `.agents/rules/` or application-owned guidance. Each synchronized directory is mirrored into `.claude/skills/` as a relative symbolic link so coding agents resolve one authoritative copy.

## Related documentation

- Startup order and lifecycle hooks across runtimes: [Startup lifecycle](startup-lifecycle.md)
- Configuration layers, plugin `configVariants`, and startup validation: [Configuration loading](configuration-loading.md)
- Plugin package layout, exports, and manifest metadata: [Plugin structure](../plugins/start/plugin-structure.md)
- Taking over plugin pages and API routes with `plugin eject`: [Source customization and eject](../plugins/delivery/source-customization.md)
- Core package inventory and built-in plugins: [Packages and plugins](../reference/packages-and-plugins.md)
