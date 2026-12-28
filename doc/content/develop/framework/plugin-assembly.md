---
title: Plugin assembly
metaDescription: "Deep dive into NocoBase 3's explicit three-runtime static assembly model, three-layer client React Providers and page overrides, server config and in-place /api replacement pipeline, CLI topic trimming and build hooks, and static registration, Eject, and Skills sync tooling."
---

NocoBase 3 uses an **explicit static assembly** model instead of implicitly scanning `node_modules` or application directories at runtime. Each of the three application runtimes — client, server, and CLI — maintains its own composition root that deterministically combines host declarations and all plugin contributions at build time and startup.

> [!TIP]
> This page is for developers who want to understand how plugins assemble into all three runtimes, how conflicts and overrides are validated, and how the CLI source orchestration toolchain works. To build a plugin hands-on, see [Plugin structure](../plugins/start/plugin-structure.md) and [Configuration extensions](../plugins/extensions/configuration.md). For startup and shutdown phase order, see [Startup lifecycle](startup-lifecycle.md). For five-layer configuration loading, see [Configuration loading](configuration-loading.md).

## Explicit three-runtime static assembly model

Installing a package does not activate a plugin automatically; a plugin participates in a runtime only after its public export is added to that runtime's composition root array.

::figure plugin-assembly-overview | NocoBase 3 explicit three-runtime static assembly and toolchain loop

### Composition roots and package naming contract

Each of the three runtimes has its own composition root file, registration helper, and array entry shape:

| Runtime | App composition root | Registration helper | Plugin export subpath | Entry shape |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | Function call, e.g. `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | Value reference, e.g. `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | Value reference, e.g. `agents` |

Assembly and tooling follow four shared rules:

- **Shared dual-prefix convention**: recognizes both scoped `app-plugin-*` packages and Enterprise multi-portal `app-portal-*` packages, sharing the same short-name and local import identifier derivation rules.
- **Array order is contribution order**: plugins merge strictly in the order they appear in the composition root array; removing the import and array entry disables the plugin for that runtime.
- **Export only needed surfaces, declare deprecations**: a plugin only needs to export the runtime entrypoints it actually implements (a server-only plugin omits `./client`, and a Skills-only package needs no runtime entrypoints); legacy entries listed in `nocobase.deprecatedEntries` inside `package.json` are skipped automatically by registration tooling.
- **Explicit wrapping for non-plugin packages**: ordinary packages that contribute only locales or lightweight extensions (such as `@nocobase/audit`) can still be wrapped with `defineClientPlugin()` and registered explicitly in the composition root.

Requiring static ES imports provides three key benefits: **build-time analyzable boundaries** (bundlers leave unregistered plugins out of artifacts), **fully deterministic startup order across environments**, and **zero side effects at import time** (`define*Plugin()` only returns frozen declarations or factories — connecting to a database, starting timers, or touching the DOM at module top level is forbidden).

## Client plugin assembly

On the client, `resolveAppRuntime()` merges the host declaration from `defineAppRuntime()` with the plugins in `client/plugins.ts` into a read-only `AppRuntimeContext`:

| Client contribution | Sources | Merge and ordering rules |
| --- | --- | --- |
| `config` | App, plugins | Zero-template client default config sections; cross-plugin replacement declares `{ factory, replaces }` explicitly, and a same-named host section under `client/config/` overrides naturally |
| `serviceProviders` | App, plugins | Application providers come first, followed by plugin providers in registration order, each receiving `{ packageName, source, options }` context |
| `reactProviders` | App, plugins | Grouped into `root`, `application`, and `extension` layers first, then stably topologically sorted by `before` / `after` within each layer |
| `routes` | App, plugins | Merged across three surfaces: main routes `/`, system settings `/settings`, and personal settings `/me` |
| `routeComponentOverrides` | App, plugins, Eject | Concatenated in "plugin → app → Eject" order, replacing only the page component loader and presentation |
| `locales` | App, plugins | Supported locales are determined by the application; plugins register namespaces under their own `packageName` |
| `headerActions` / `userMenuItems` | App, plugins | Merged by unique `name` and sorted by `order` (preserving registration order on ties), then hidden or replaced via the corresponding `Overrides` |
| `layoutExtensions` | Plugins only | Collected in registration order by unique `name` for signed-in layout `provider`s and sidebar `aside` drawers |

### Three-layer React Provider isolation and intra-layer topological sort

Client React Providers are stacked outer-to-inner across three fixed layers: **outer `root`** (application only, such as global theme and error boundaries), **middle `application`** (application default layer only), and **inner `extension`** (plugins only, always nested inside the application's base context and unable to preempt the root layer). A plugin declaring an application layer or an application declaring an extension layer fails startup immediately.

Every provider receives a fully qualified unique ID `<packageName>:<name>`. Intra-layer `before` / `after` constraints may only reference existing IDs in the same layer and are resolved with a stable Kahn topological sort (unconstrained nodes dequeue in original registration order); cross-layer references, missing targets, or cycles block startup immediately.

### Three-surface route merging, pruning, and override validation

`defineAppRoutes()` (application root), `defineSystemSettingsRoutes()` (default `/settings`, disableable by the app via `systemSettingsRoutes: false`), and `definePersonalSettingsRoutes()` (default `/me`, disableable via `personalSettingsRoutes: false`) merge into a single route tree sharing authentication, authorization, and lazy loading. Only the application may call `defineSettingsCategories()` to arrange settings categories; plugins can only declare new categories or attach pages to existing ones.

After merging, the route tree and UI extensions pass through three stages (shown on the left side of the diagram below):

1. **Route pruning (`excludedRouteIds` and `disabled`)**: removes targeted package-qualified IDs and their subtrees, automatically cleans up emptied non-category groups (keeping shared settings categories), and records removed items in an exclusion map to distinguish intentional exclusions from typos.
2. **Page component overrides (`routeComponentOverrides`)**: override sources concatenate in "plugin → app → Eject" order, automatically skipping any excluded `routeId`. Duplicate overrides for the same `routeId` are rejected, and targets must be real pages (not groups or missing routes); an override replaces only the component loader and optional `presentation` while preserving paths and access metadata.
3. **Header / menu overrides and shortcut validation**: `headerActionOverrides` and `userMenuItemOverrides` fail immediately if they reference an unregistered `name`; startup also validates every `routeId` referenced by header actions, account menu items, and sidebar shortcuts — targets must be real pages, and references to a page intentionally excluded by the app pass validation and are filtered out automatically.

## Server plugin assembly

On the server, `resolveAppServerPlugins()`, `resolveAppRuntime()`, and `Application` resolve and assemble plugins together. Each plugin calls `defineServerPlugin()` to declare its `packageName`, absolute `baseDir`, and contributions:

| Server contribution | Assembly timing | Core constraints and behavior |
| --- | --- | --- |
| `config` | `resolveAppRuntime()` (before DB connection) | Zero-template default config sections; supports `{ factory, replaces }` to explicitly replace another plugin's same-named section, with host `server/config/` overriding naturally; declaring reserved bootstrap sections (`config`, `database`, `secrets`, `server`, `snowflake`) is forbidden |
| `configVariants` | Before environment loading | Merged into the config engine before resolving the `env` layer so dynamic variant env mappings and redaction rules take effect; see [Configuration loading](configuration-loading.md) |
| `requiredConfigSections` | Plugin definition or static property on Provider | Statically declares required config sections so `config check` can validate without instantiating providers |
| `serviceProviders` | `Application.addRuntimeContributions()` | Registers all plugin providers in order first, followed by the application's own providers |
| `routes` | `Application.registerRoutes()` | Separates `scope: 'api'` (mounted under the unified `/api` router) and `scope: 'root'` (mounted under the root `/` router) |
| `locales` | After database and config store attach | Loads only the default language at startup; other languages load lazily per request |
| `database` | Database task resolution phase | Resolves migration and seed directories for both the default connection and named connections |

> [!NOTE]
> Global HTTP middleware and API middleware are application-side capabilities registered on `Application` via `addHttpMiddleware()` and `addApiMiddleware()`; they are not plugin declaration fields on `defineServerPlugin()`.

### Multi-connection database paths and `nocobase-db-manifests`

Server plugin resolution enforces that `baseDir` is an absolute path and that every database subpath starts with `./` with no `..` traversal. Plugins may declare flat default-connection `migrations` / `seeds` as well as named-connection tasks under `database.connections.<name>` (omitted paths default to `./database/<name>/{migrations,seeds}`).

Because migration and seed history tracks the SHA-256 checksum of TypeScript source text, any plugin shipping database tasks must run `nocobase-db-manifests` after compilation to generate `.manifest.json` (recording both `sourceChecksum` and `artifactChecksum`) alongside the compiled `migrations` and `seeds` directories. Before importing, the runtime loader verifies artifact integrity and aligns history tables via `sourceChecksum`, giving source and compiled builds the same task identity.

### `/api` route deduplication and in-place override pipeline

Hono matches routes in registration order, so a duplicate route registered later would silently become dead code. To prevent this, `Application.registerRoutes()` runs a complete deduplication and in-place override pipeline before mounting `/api`. The diagram below compares the client assembly guards and the server `/api` override pipeline side by side:

::figure plugin-override-pipelines | Client and server conflict guards and override pipelines

`assertNoDuplicateApiRoutes()` and `planApiRouteOverrides()` enforce four core guarantees:

- **Parameter-normalized deduplication**: aggregates all `scope: 'api'` routes, built-in `/swagger` and `/cli` routes, and runtime-forwarded `forwardedApiRoutes` registered during `boot()`; normalizes `/users/:id` and `/users/:userId` to the same pattern (checking endpoints only, not middleware) and blocks startup immediately on collision.
- **Order-preserving in-place replacement and catch-all preemption**: when overriding a regular route, the new endpoint **replaces the original route in its exact slot** (for example, overriding `/users/:userId` never disturbs a static `/users/options` route registered ahead of it); when the target is handled by a catch-all route (such as `/auth/*`), the override is inserted immediately before the catch-all to take over only that specific path.
- **Strict guards against silent failures**: startup fails immediately on any dangling override with no matching target (such as when a plugin upgrade renames a path), overriding an application's own route (edit application source directly instead), overriding a runtime-forwarded route, overriding the same endpoint twice, or using `use()` or wildcard `all()` inside an override router.
- **Mount order aligned with docs and introspection**: mounts the overridden `/api` router and `apiNotFoundHandler` first, mounts `root`-scoped routes afterward (so SPA `/*` catch-alls never swallow unknown API paths), and calls `apiDocs.attach()` last, ensuring `/api/swagger`, `/api/cli/manifest`, and `inspectApiRoutes(app)` all reflect the live active routes.

## CLI assembly and build hooks

CLI plugins are declared with `defineCliPlugin()` and aggregated in `cli/plugins.ts` via `defineCliPlugins()`, enforcing three sets of rules during assembly:

- **Topic derivation and extension**: automatically strips the package scope and `app-plugin-` / `app-portal-` prefix (or trailing `-cli` for non-plugin packages) to derive the top-level topic; an explicit `topic` that disagrees with the derived name fails immediately. Companion or extension plugins can declare `extendsTopic` (mutually exclusive with `topic`) to add subcommands under an existing plugin topic without claiming a new top-level namespace.
- **Dual-track commands and dev-time trimming**: `commands` and `rootCommand` remain available in both source workspaces and built `dist/cli/index.js` artifacts; `devCommands` and `devRootCommand` (mutually exclusive with `rootCommand`) exist only in source workspaces and are stripped automatically when building `dist/`. Command classes use duck-type validation to avoid cross-version `instanceof` mismatches and support colon-separated nested subcommands.
- **Build and dev pipeline hooks**:

| Pipeline | Field | Available stages | Trigger semantics |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild` | Triggered at artifact-readiness checkpoints; `beforeBuild` runs **after** `dist` is cleared so hooks can safely write into `dist` |
| `pnpm dev` | `devHooks` | `beforeDev` | Dev mode spawns concurrent long-running client and server processes, so only a pre-start stage exists |

Each hook specifies `command: string[]` and spawns a child process directly without a shell, avoiding whitespace escaping issues and cross-platform discrepancies while intentionally disallowing `&&`, pipes, or inline environment variable prefixes.

## Source orchestration toolchain: registration, Eject, and Skills sync

Built around explicit composition roots, the CLI provides three automated source-orchestration mechanisms to maintain registration, source takeover, and AI guidance without disturbing hand-written code:

- **Narrow AST-guided text splices for `plugin register` / `unregister`**: commands use a two-phase `plan/apply` design (supporting `--dry-run` previews and snapshot rollback on failure), splicing `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` by AST byte offsets to preserve author comments, blank lines, and ordering while checking `exports` and `nocobase.deprecatedEntries` to prevent invalid imports. Config sections prefer zero-template injection via `defineServerPlugin({ config })` / `defineClientPlugin({ config })`; for legacy template plugins still declaring `nocobase.appConfig`, registration copies and wires `server/config/` automatically, and unregistration checks whether the file was customized, referenced, or shared — keeping it when deletion would be unsafe.
- **Source takeover and full regeneration for `plugin eject`**: copies declared ejectable units into `client/overrides/<package>/...` or `server/overrides/<package>/...` (hand-authored overrides for non-plugin routes live in the reserved `server/overrides/_app/` directory), prepending a version and SHA-256 tracking header on the first line:

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` and `server/overrides/index.ts` are never patched incrementally; they are always regenerated in full from the copies on disk and wired into `routeComponentOverrides` / `apiRouteOverrides`. After upgrading plugins, run `pnpm nocobase plugin eject --status` to detect upstream changes (see [Source customization](../plugins/delivery/source-customization.md)).
- **Skills synchronization and mirroring via `skills sync`**: reads `skills/nocobase-*` directories from direct application dependencies and registered plugins across all three runtimes, syncs them into `.agents/skills/`, records ownership in `.agents/.skills-sync.json` (without touching `.agents/rules/` or application-owned files), and mirrors them into `.claude/skills/` as relative symlinks so different AI coding agents read one up-to-date copy.

## Related documentation

- Phase barriers and three-runtime startup order: [Startup lifecycle](startup-lifecycle.md)
- Container state machine and cross-package token alignment: [Dependency injection container](dependency-injection.md)
- Five-layer config merging, zero-template plugin config, and variants: [Configuration loading](configuration-loading.md)
- Declaring plugin config, cross-plugin replacement, and migrations: [Developing plugins › Configuration extensions](../plugins/extensions/configuration.md)
- Plugin directory layout, export surfaces, and manifest metadata: [Plugin structure](../plugins/start/plugin-structure.md)
- Taking over plugin pages and server routes with `plugin eject`: [Source customization](../plugins/delivery/source-customization.md)
- Core package inventory and built-in plugins: [Core packages and plugins](../reference/packages-and-plugins.md)
