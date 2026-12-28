---
title: Plugin structure
metaDescription: Understand where NocoBase 3 plugins live in an App workspace, the full directory layout mapped to all 12 --with capabilities, 3-runtime wiring flows, package.json metadata and paired exports, dependency rules, and plugin vs App build outputs.
---

After completing [Write your first plugin](first-plugin.md), use this guide as a structural reference for a NocoBase 3 plugin: workspace placement, directories and `--with` capability mapping, three-runtime wiring, manifest contracts, dependency rules, and build boundaries.

## Where a plugin lives in an App

Local plugins are created under `packages/app-plugin-<name>/` inside the App's pnpm workspace. The App owns dependency linkage and explicit runtime registration:

```text
my-app/
├── client/plugins.ts                          # Registers plugin ./client entries
├── server/plugins.ts                          # Registers plugin ./server entries
├── cli/plugins.ts                             # Registers plugin ./cli entries (if any)
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # Client pages, routes, components, locales
│       ├── server/                            # Server routes, services, jobs, locales
│       ├── shared/                            # Shared types and pure utilities
│       ├── tests/                             # Capability-grouped tests
│       ├── package.json                       # Standalone manifest, exports, and scripts
│       └── AGENTS.md                          # Plugin source authoring guidance
├── package.json                               # Depends on local plugin via workspace:*
└── pnpm-workspace.yaml                        # Includes packages/* in the workspace
```

The App's `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` control which plugins load; the plugin's `client/plugin.ts`, `server/plugin.ts`, and `cli/index.ts` declare what the plugin contributes.

## Directory layout and capability mapping

The tree below shows the union of all capabilities supported by `@nocobase/create-plugin`. Only directories for your chosen `--with` capabilities are generated; `client/pages/` and `templates/` are added on demand, and `dist/` is produced at build time:

```text
packages/app-plugin-demo/
├── client/                                     # Client (optional)
│   ├── components/                             # Plugin-owned components (including shadcn source)
│   ├── contexts.ts                             # React context definitions
│   ├── index.ts                                # Public ./client entry (exports factory)
│   ├── locales/                                # 12-locale lazy Client translations
│   ├── pages/                                  # Added on demand: lazy page modules
│   ├── plugin.ts                               # Static Client declaration (defineClientPlugin)
│   ├── providers/                              # Client ServiceProviders and lifecycle
│   ├── react-providers/                        # React Provider declarations
│   ├── routes.ts                               # Route and menu declarations
│   └── styles.css                              # shadcn generation entrypoint
├── server/                                     # Server (optional)
│   ├── config.ts                               # Added on demand: pure config factory
│   ├── index.ts                                # Public ./server entry and deliberate exports
│   ├── jobs/                                   # JobExecutor jobs and owning Provider
│   ├── locales/                                # 12-locale lazy Server translations
│   ├── plugin.ts                               # Static Server composition and absolute baseDir
│   ├── providers/                              # ServiceProvider registration and lifecycle
│   ├── routes/                                 # HTTP contributions (defineApiRoutes / defineRootRoutes)
│   ├── services/                               # Domain implementations
│   └── tokens.ts                               # Public service contracts and original ServiceTokens
├── database/                                   # Database resources (optional)
│   ├── migrations/                             # Drafts (.ts.example becomes active as .ts)
│   └── seeds/                                  # Drafts (.ts.example becomes active as .ts)
├── cli/                                        # CLI (optional)
│   ├── index.ts                                # Public ./cli plugin declaration
│   └── info.ts                                 # Command implementation
├── templates/                                  # Added on demand: nocobase.appConfig templates
├── skills/                                     # App Agent integration guidance (optional)
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # Organized under client / server / database / cli
├── dist/                                       # Build output (JS, .d.ts, database .manifest.json)
├── components.json                             # shadcn (base-nova) config for client code
├── package.json                                # Manifest, nocobase metadata, exports, scripts
├── package.ts                                  # Marker file so empty packages still build
├── tsconfig.json                               # TypeScript compilation and typecheck config
├── oxlint.config.ts                            # Lint config based on @nocobase/dev-config/oxlint
├── vitest.config.ts                            # Test config
├── AGENTS.md / CLAUDE.md                       # Plugin source maintenance guidelines
└── README.md / CHANGELOG.md                    # Package docs and changelog
```

Each `--with` capability maps to its generated files and automatically derived runtime entry (`--empty` creates only the package foundation with no runtime entry; `--with all` selects all 12):

| Category | `--with` value | Generated directories / files | Derived runtime entry |
| --- | --- | --- | --- |
| Client | `client.routes` | `client/routes.ts` and tests | `./client` (`client/index.ts`, `client/plugin.ts`) |
| Client | `client.service-providers` | `client/providers/` and tests | `./client` |
| Client | `client.react-providers` | `client/contexts.ts`, `client/react-providers/`, `client/components/provider.tsx` | `./client` |
| Client | `client.locales` | `client/locales/` (12-locale scaffold) | `./client` |
| Client | `client.components` | `client/components/plugin-component.tsx` and public export | Component export only (no `./client` plugin entry) |
| Server | `server.service-providers` | `server/services/`, `server/providers/`, `server/tokens.ts` | `./server` (`server/index.ts`, `server/plugin.ts`) |
| Server | `server.routes` | `server/routes/index.ts` and tests | `./server` |
| Server | `server.jobs` | `server/jobs/` (`JobExecutor` and owning Provider) | `./server` |
| Server | `server.locales` | `server/locales/` (12-locale scaffold) | `./server` |
| Database | `database` | `database/migrations/`, `database/seeds/` (`.ts.example`) and manifest build | `./server` |
| CLI | `cli` | `cli/index.ts`, `cli/info.ts`, and tests | `./cli` (`cli/index.ts`) |
| Skills | `skills` | `skills/<plugin-skill-name>/SKILL.md` draft | No runtime entry |

Keep two conventions in mind:
- Creating `client/pages/` does not auto-register routes (declare them in `client/routes.ts`), and `server/jobs/` files are not auto-discovered (register executors in their owning `ServiceProvider`).
- Locale directories require selecting `client.locales` or `server.locales` explicitly; selecting routes or providers alone does not create them.

## Static declarations and three-runtime wiring

Client, Server, and CLI wiring stay completely independent:

```text
Client: client/pages/*.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json (./client) → App client/plugins.ts

Server: server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json (./server) → App server/plugins.ts

CLI:    cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **Client entry (`defineClientPlugin()`)**: exports a factory function accepting typed registration options and declares `serviceProviders`, `reactProviders`, `routes`, `locales`, and optional `routeComponentOverrides` (there is no client `config` contribution).
- **Server entry (`defineServerPlugin()`)**: exports a static plugin definition directly and must declare an absolute `baseDir: path.resolve(import.meta.dirname, '..')` (even without database resources) so compiled plugins locate migrations, seeds, and jobs reliably.
- **Static declarations without top-level side effects**: importing a declaration module must never connect to services, attach listeners, start timers, or touch the DOM. Lazy-load page components, locale resources, and heavy SDKs at leaf boundaries. Adding a route or page inside an already-registered plugin requires no re-registration in the App.

## Manifest, dependencies, and resource ownership

### `package.json` metadata and paired exports

Each plugin maintains its own `package.json` (starting at `3.0.0-beta.0` on the `>= 3.0.0` NocoBase 3 line, with `private: true` for App-local plugins):

- **Pair `exports` with `publishConfig.exports`**: during development, `exports` points to TypeScript sources (`./client/index.ts`, `./server/index.ts`); `publishConfig.exports` points to compiled `./dist/.../*.js` and `.d.ts` files. Application builds read `publishConfig.exports` even for local workspace plugins, so always keep both maps aligned.
- **`nocobase` metadata**:
  - `title`, `description` (single string or 12-locale map), and optional `docs`: rendered in **System settings › System › Plugins** (the developer-facing `package.json#description` is never shown there).
  - `appConfig`: declares auto-wired configuration section metadata and template file (see [Configuration extensions](../extensions/configuration.md)).
  - `ejectable`: declares pages and API routes an App may take over with `nocobase plugin eject` (see [Source customization](../delivery/source-customization.md)).
  - `deprecatedEntries`: retires one runtime entry (such as `["cli"]`) without breaking existing registrations.
- **`scripts.check`**: every package under `packages/**` must define a non-empty `check` script invoked by `pnpm check:packages` at the App root.

### Dependency classification

| Usage | Manifest section |
| --- | --- |
| Host runtimes, shared ServiceTokens, React contexts, singletons, and all Client value imports (including dynamic imports) | `peerDependencies` |
| Ordinary Server, database, and CLI runtime dependencies (excluding shared host peers) | `dependencies` |
| Test, build, and lint tooling, plus type-only imports erased at compile time | `devDependencies` |

In App-local plugins, reference local workspace packages with `workspace:*` and keep concrete versions resolved from the App for external dependencies—never copy `catalog:` ranges from the NocoBase source repository. The Plugins page also inspects `app-plugin-*` entries in `peerDependencies` to prompt users about prerequisite plugins.

### Database `baseDir`, UI components, and Skills ownership

- **Database resources and `baseDir`**: generated `.ts.example` files in `database/migrations/` and `database/seeds/` stay inactive until renamed to `.ts` with matching exported task names. From source, `baseDir` points to the plugin root; from `dist/server/plugin.js`, `baseDir` points to `dist/`, alongside build-generated `.manifest.json` checksum files. Never ship raw `database/` source directories inside published tarballs where they could shadow `dist/`.
- **UI components and `#imports`**: client-capable plugins include `components.json` (`base-nova` style and `@nocobase` UI Library registry) and `client/styles.css`. Installed shadcn / UI Library components belong to the plugin and resolve through `package.json#imports` and `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`, `#extensions/*`). Generated primitives import `cn` from the `cn` package rather than adding `clsx` or `tailwind-merge`.
- **`AGENTS.md` vs `skills/`**: root `AGENTS.md` (referenced by `CLAUDE.md`) guides developers maintaining plugin source; `skills/*/SKILL.md` guides App Agents consuming the plugin and syncs into the App's `.agents/skills/` via `pnpm nocobase skills sync` (never edit synced copies).
- **Shared dev configs**: keep the generated `oxlint.config.ts`, `tsconfig.json`, and `vitest.config.ts` powered by `@nocobase/dev-config` instead of duplicating full configs.

## Plugin build vs App build

Plugin `dist/` and App `dist/` serve different build layers:

| Directory | Contents |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | Compiled JS, `.d.ts`, and database manifests for one plugin |
| App root `dist/` | Complete deployable application, with compiled local workspace plugins collected into `dist/vendor/` |

Build an individual plugin with `pnpm --filter <package> build`, or build the entire deployable app with `pnpm build`. **Local plugins build and deploy with the App without publishing to npm first.** Never edit files inside `dist/` by hand.

## Next steps

- Implement server services, routes, client pages, and database migrations in a plugin: [Server extensions](../extensions/server.md), [Client extensions](../extensions/client.md), [Database extensions](../extensions/database.md)
- Add zero-template configuration, 12-locale i18n, and CLI commands: [Configuration extensions](../extensions/configuration.md), [Internationalization extensions](../extensions/i18n.md), [CLI extensions](../extensions/cli.md)
- Declare ejectable units, author plugin Skills, test, and publish packages: [Source customization](../delivery/source-customization.md), [Plugin Skills](../delivery/plugin-skills.md), [Testing](../delivery/testing.md), [Build and publish](../delivery/build-and-publish.md)
- Full command options for plugin scaffolding and lifecycle management: [CLI reference](../../reference/cli.md)
