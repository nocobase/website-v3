---
title: Creating a plugin and structure
metaDescription: Generate a local NocoBase 3 plugin with @nocobase/create-plugin, select explicit capabilities, understand the directory layout, and connect runtime entries to an App.
---

First [create an application](../../../getting-started/develop-your-first-app.md) and install its dependencies. Local plugins live under the App's `packages/` directory and are developed, tested, and built alongside the application.

You can ask a Coding Agent to create the plugin, or run `pnpm create @nocobase/plugin@beta` directly. Both paths use `@nocobase/create-plugin` and require no NocoBase source checkout.

## Create a plugin with an agent

Plugin development guidance ships with the App's `@nocobase/app-skills` and synchronizes to `.agents/skills/nocobase-app-plugin-development/SKILL.md`, with no global installation required. If the file is missing, check whether the installed package contains the Skill. If it does, run `pnpm nocobase skills sync`; otherwise follow [Build and upgrade](../../app/engineering/build-and-upgrade.md) to move to a compatible release instead of updating a single framework package in isolation.

Open your agent in the application directory and describe the plugin's name and purpose:

```text
Create a plugin called demo-tools to extend this application's command-line tools.
Start with the basic structure and check that it builds successfully.
```

The agent invokes `@nocobase/create-plugin`, selects capabilities matching the requirement, resolves dependencies from packages already installed in the App, and checks the generated result. Replace the example name and purpose with your own requirements; you do not need to spell out every CLI flag or file edit.

## Create a plugin manually

Run the commands below from the App root using the Node.js and pnpm versions required by the application. The generator and App CLI must support application workspaces; `@beta` selects the generator's beta channel. The walkthrough uses `demo-tools` with only the `cli` capability, so no running database or web server is needed.

### What the generator does

`@nocobase/create-plugin` scaffolds a plugin package for your chosen capabilities and wires it into the current App's pnpm workspace.

| Task | Generated or updated content |
| --- | --- |
| Package foundation | Manifest (`package.json`), `package.ts` marker, development guidance (`AGENTS.md`, `CLAUDE.md`), TypeScript, lint, and build configuration |
| Capability code | Directories, static declarations, examples or drafts, and matching tests selected by `--with` |
| Public entries | Client, Server, CLI, or component exports paired for source and compiled artifacts |
| Dependencies | Dependency categories for the selected capabilities with versions resolved from packages installed in this App |
| Workspace integration | A package under `packages/app-plugin-<name>/`, required workspace settings, and the App's `workspace:*` dependency |
| Installation | Dependency installation and lockfile update by default; defer with `--no-install` |

After generation, implement the feature, complete its tests, and register any runtime entries in the App. The generator creates inspectable wiring rather than invented business behavior: it does not build business pages, endpoints, or permission rules, publish the plugin, or run database migrations.

### Select capabilities explicitly

Basic usage:

```bash
pnpm create @nocobase/plugin@beta <name> --with <capability>
```

`--with` selects **code capabilities to generate**. It does not install an existing plugin or enable a finished feature. Select at least one capability, or pass `--empty` for the package foundation alone. Repeat `--with` to combine capabilities (repeated values are deduplicated); do not join names with commas. Omitting both `--with` and `--empty` is an error.

| Category | `--with` value | Generated content | What you still implement |
| --- | --- | --- | --- |
| Client | `client.routes` | Route declaration scaffold in `client/routes.ts` and tests | Page components, paths, navigation, and access conditions |
| Client | `client.components` | Example `client/components/plugin-component.tsx`, public export, and tests | Reusable component UI, props, and interactions |
| Client | `client.service-providers` | ServiceProvider scaffold under `client/providers/` and tests | Browser-side service registration and lifecycle handling |
| Client | `client.react-providers` | `client/contexts.ts`, Provider component, `client/react-providers/` declarations, and tests | React context data, state, and component-tree composition |
| Client | `client.locales` | Locale files and aggregation entry under `client/locales/` | Translations and their usage in components |
| Server | `server.service-providers` | `server/services/`, `server/providers/`, `server/tokens.ts`, and tests | Service contracts, business logic, and service registration |
| Server | `server.routes` | Route declaration scaffold in `server/routes/index.ts` and tests | API or Root Route methods, paths, validation, authentication, authorization, and responses |
| Server | `server.jobs` | Example `JobExecutor` job, executor-owning Provider under `server/jobs/`, and tests | Job logic, submission points, retry, and idempotency rules |
| Server | `server.locales` | Locale files and aggregation entry under `server/locales/` | Server-side translations |
| Database | `database` | `.ts.example` drafts under `database/migrations/` and `database/seeds/`, Server resource declarations, tests, and build-time manifest generation | Schema, migrations, and seeds; complete drafts and rename to `.ts` to activate |
| CLI | `cli` | `cli/index.ts`, example `info` command, `./cli` export, and tests | Actual commands, options, results, and error handling |
| Skills | `skills` | Draft `skills/<plugin-skill-name>/SKILL.md` included in package distribution | Integration guidance for agents consuming the plugin |

A few boundaries matter when choosing capabilities:

- A Client `ServiceProvider` manages application services and lifecycle; a React Provider supplies context to the component tree. Select each as needed. Client capabilities also add `components.json` and `client/styles.css` for shadcn configuration and styles.
- `server.routes` does not generate CRUD endpoints or require `server.service-providers`; combine them when you need a separate business service. `server.jobs` already includes the Provider managing its executor, while the App configures the job backend.
- Locale capabilities are explicit: selecting routes or Providers does not generate locale resources.
- `skills` targets the application agent consuming the plugin. The plugin root's `AGENTS.md` targets developers and agents maintaining plugin source and is part of the foundation regardless of `--with skills`.

### How runtime entries are derived

The generator derives runtime entries from your capability selection. There is no `--with client` or `--with server` flag:

| Selected capabilities | Generated runtime entry |
| --- | --- |
| Any of `client.routes`, `client.service-providers`, `client.react-providers`, `client.locales` | `client/index.ts`, `client/plugin.ts`, and `./client` export |
| Any `server.*` capability, or `database` | `server/index.ts`, `server/plugin.ts`, and `./server` export |
| `cli` | `cli/index.ts` and `./cli` export |
| Only `client.components` | Public component exports, with no Client plugin registration entry |
| Only `skills`, or `--empty` | No runtime entry |

Common combinations:

```bash
# Reusable components only
pnpm create @nocobase/plugin@beta feature-card --with client.components

# Full-stack business module with pages, services, APIs, and plugin-owned tables
pnpm create @nocobase/plugin@beta orders \
  --with client.routes \
  --with server.service-providers \
  --with server.routes \
  --with database

# CLI commands with agent integration guidance
pnpm create @nocobase/plugin@beta audit-tools --with cli --with skills

# Package foundation only
pnpm create @nocobase/plugin@beta shared-tools --empty
```

`--empty` cannot be combined with `--with`. `--with all` selects every capability supported by that generator version and is useful for exploring the full layout; for real development, list only the capabilities you need.

### Preview, generate, and verify the scaffold

Preview the generation plan first:

```bash
pnpm create @nocobase/plugin@beta demo-tools --with cli --dry-run --json
```

A dry run creates no plugin files, edits no App files, and installs no App dependencies (`pnpm create` itself may still download and cache the generator). JSON output uses the standard `nocobase` envelope (`schemaVersion: 1`, `ok`, `command`, `status`, `result`, `warnings`). A dry run returns `ok: true` and `status: "success-noop"`. Inspect these fields before writing:

| Field | Expected result |
| --- | --- |
| `result.project` | `kind` is `application` and `root` is the App root directory |
| `result.plugin` | Package name (`@nocobase/app-plugin-demo-tools`) and destination (`packages/app-plugin-demo-tools/`) |
| `result.requestedCapabilities`, `result.capabilities` | Requested capabilities and normalized selections |
| `result.derivedStructure` | Whether Client or Server plugin entries are generated (both `false` in this example) |
| `result.files` | Planned file paths and reasons, including `cli/index.ts`, `cli/info.ts`, and tests |
| `result.projectEdits` | Planned root edits (`package.json`, and `pnpm-workspace.yaml` when needed), including planned contents |
| `result.dependencies` | Plugin dependencies resolved from packages already installed in the App |
| `result.nextSteps` | Suggested install, check, and registration steps |

The generator identifies an App from `nocobase.templateKind: "app"` in `package.json`, checks paths, names, and compatible dependency versions before writing, and exits nonzero on failure with `error.code` and `error.suggestions` (branch on `error.code`, not human-readable messages).

Apply the same selection without `--dry-run`:

```bash
pnpm create @nocobase/plugin@beta demo-tools --with cli
```

The generator creates `packages/app-plugin-demo-tools/` (with `private: true` by default), ensures `pnpm-workspace.yaml` includes the plugin directory without discarding existing settings, adds `"@nocobase/app-plugin-demo-tools": "workspace:*"` to the App's `dependencies`, resolves external dependency versions from the installed App, and runs installation to update the lockfile. Do not copy source-repository `catalog:` or `workspace:` ranges for packages that are not local to this App.

Verify the generated scaffold:

```bash
pnpm --filter @nocobase/app-plugin-demo-tools check
```

Dependency installation makes the package resolvable; runtime registration determines which capabilities the App loads. Once ready, preview and register runtime entries from the App root:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-demo-tools --no-install --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-demo-tools --no-install --json
```

### Names, options, and troubleshooting

A short name like `demo-tools` defaults to `@nocobase/app-plugin-demo-tools`. Pass a full scoped package name to preserve your organization scope:

```bash
pnpm create @nocobase/plugin@beta @my-company/app-plugin-audit-tools --with cli
```

The directory remains `packages/app-plugin-audit-tools/`, while registration uses the full package name. The capability portion starts with a lowercase letter and uses lowercase letters, digits, and single hyphens. Existing directories and colliding package names are rejected.

| Option | Purpose |
| --- | --- |
| `--dir <directory>` | Select an existing App explicitly, such as `--dir ./my-app` |
| `--dry-run --json` | Preview generated files, App edits, and resolved dependency versions without writing |
| `--json` | Emit one structured JSON document on stdout; installation logs go to stderr |
| `--no-install` | Write plugin and App files without installing; run `pnpm install` from the App root before registering |
| `--display-name <name>`, `--description <text>` | Set display title and description; quote values with spaces |
| `--help`, `-h` | Show capabilities and options supported by this version |
| `--version` | Show the generator version |

| Symptom | What to do |
| --- | --- |
| App cannot be found | Run from a create-app App root or pass `--dir`; verify dependencies are installed and the generator supports App workspaces |
| Error looks for `packages/plugins` | An older source-repo-only generator was resolved. Check `pnpm create @nocobase/plugin@beta --version`, inspect package-manager cache and release-age rules, pick a version supporting App workspaces, and rerun the dry run. Do not create `packages/plugins` in an App |
| Missing or incompatible dependencies | Finish `pnpm install` in the App, resolve the reported versions, and preview again |
| Directory, package name, or App dependency already exists | Inspect the existing plugin or choose a non-conflicting name |
| Workspace rules exclude the destination | Review exclusions in `pnpm-workspace.yaml`, adjust them, and preview again |
| Files were written but installation failed | Keep the generated files, fix the installation error, and rerun `pnpm install` from the App root instead of regenerating |
| Need to add a capability to an existing plugin | The generator creates new packages only; follow the directory layout below to add implementation, declarations, exports, dependencies, and tests, then update registration |
| Selecting routes or database gave no working feature | Those capabilities scaffold declarations or `.ts.example` drafts; implement the pages, endpoints, or migrations and verify them |
| Package is installed but its CLI command is missing | Check the `./cli` export and `cli/plugins.ts` registration, and invoke it from the App root; run `pnpm nocobase plugin inspect <name> --json` if registration looks inconsistent |

## Where a plugin lives in an App

Consider an announcements plugin that provides a page and an API for reading announcements (implemented in [Write your first plugin](write-your-first-plugin.md)). After implementation and registration, its main files sit inside the App like this:

```text
my-app/
├── client/plugins.ts                          # App registers the Client entry
├── server/plugins.ts                          # App registers the Server entry
├── packages/
│   └── app-plugin-announcements/
│       ├── client/
│       │   ├── components/                    # Page container and header components
│       │   ├── pages/announcements.tsx        # Page: requests and displays announcements
│       │   ├── locales/                       # Menu and page translations
│       │   ├── routes.ts                      # Page route and navigation
│       │   ├── plugin.ts                      # Composes Client contributions
│       │   └── index.ts                       # Public Client entry
│       ├── server/
│       │   ├── routes/index.ts                # Announcement API
│       │   ├── routes/schemas.ts              # API response schema
│       │   ├── plugin.ts                      # Composes Server contributions
│       │   └── index.ts                       # Public Server entry
│       ├── shared/announcement.ts             # Shared data type
│       ├── tests/                             # API, page, and route tests
│       ├── package.json                       # Dependencies, exports, and scripts
│       └── AGENTS.md                          # Plugin development guidance
├── package.json                               # References the plugin via workspace:*
└── pnpm-workspace.yaml                        # Includes the plugin directory
```

The plugin's `package.json` exports `./client` and `./server`, and the App registers them in `client/plugins.ts` and `server/plugins.ts`. This example serves fixed sample data, so it needs neither `database/` nor `cli/`.

## Complete directory structure

The `demo-full` layout below shows the union of all capabilities for a local plugin inside an App. Only the directories matching your selected capabilities are generated; `client/pages/` is added as needed during development, and `dist/` is generated by builds.

```text
packages/app-plugin-demo-full/
├── client/                                     # Client (optional)
│   ├── components/                             # Plugin components
│   │   ├── plugin-component.tsx
│   │   └── provider.tsx
│   ├── contexts.ts                             # React context definitions
│   ├── index.ts                                # Public Client entry
│   ├── locales/                                # Lazy Client translations
│   │   ├── en-US.ts
│   │   ├── index.ts
│   │   ├── zh-CN.ts
│   │   └── …
│   ├── pages/                                  # Added as needed: lazy page modules
│   ├── plugin.ts                               # Static Client declaration
│   ├── providers/                              # Client services and lifecycle
│   │   ├── demo-full.ts
│   │   └── index.ts
│   ├── react-providers/                        # React Provider registrations
│   │   └── index.ts
│   ├── routes.ts                               # App route declarations
│   └── styles.css                              # Client styles
├── server/                                     # Server (optional)
│   ├── index.ts                                # Public Server entry and deliberate named exports
│   ├── jobs/                                   # JobExecutor jobs and owning Provider
│   │   ├── demo-full.ts
│   │   └── provider.ts
│   ├── locales/                                # Lazy Server translations
│   │   ├── en-US.ts
│   │   ├── index.ts
│   │   ├── zh-CN.ts
│   │   └── …
│   ├── plugin.ts                               # Static Server composition and absolute baseDir
│   ├── providers/                              # Service registration and lifecycle
│   │   ├── demo-full.ts
│   │   └── index.ts
│   ├── routes/                                 # Direct HTTP route contributions
│   │   └── index.ts
│   ├── services/                               # Domain implementations
│   │   └── demo-full.ts
│   └── tokens.ts                               # Public service contracts and original Tokens
├── database/                                   # Plugin data (optional)
│   ├── README.md
│   ├── migrations/                             # Migration drafts; rename to .ts to enable
│   │   └── 202610260001_demo_full_create_records.ts.example
│   └── seeds/                                  # Seed drafts; rename to .ts to enable
│       └── 202610260002_demo_full_create_welcome_record.ts.example
├── cli/                                        # CLI (optional)
│   ├── index.ts                                # CLI declaration
│   └── info.ts                                 # Example command implementation
├── skills/                                     # App agent integration guidance (optional)
│   └── nocobase-app-plugin-demo-full/
│       └── SKILL.md
├── tests/                                      # Behavior and integration tests by capability
│   ├── cli/
│   │   └── info.test.ts
│   ├── client/
│   │   ├── component.test.tsx
│   │   ├── react-provider.test.tsx
│   │   ├── routes.test.ts
│   │   └── service-provider.test.ts
│   ├── database/
│   │   └── migrations.test.ts
│   └── server/
│       ├── jobs.test.ts
│       ├── plugin.test.ts
│       ├── routes.test.ts
│       └── service-provider.test.ts
├── dist/                                       # Build output: compiled plugin artifacts
├── components.json                             # shadcn configuration for Client code
├── package.json                                # Metadata, dependencies, exports, and scripts
├── package.ts                                  # Foundation marker; keeps empty plugins buildable
├── tsconfig.json                               # Type checking and compilation
├── eslint.config.js                            # Lint configuration
├── vitest.config.ts                            # Test configuration
├── .gitignore                                  # Git ignore rules
├── .prettierignore                             # Formatting ignore rules
├── AGENTS.md                                   # Plugin source development guidance
├── CLAUDE.md                                   # Agent entry referencing AGENTS.md
├── README.md                                   # Plugin documentation
└── CHANGELOG.md                                # Release history
```

Creating `client/pages/` does not register routes automatically; wire pages through `client/routes.ts`. Likewise, `server/jobs/` files are not auto-discovered; register executors through their owning ServiceProvider.

## How entries connect to the App

Implementation modules, plugin declarations, public exports, and App composition roots have distinct roles. See [Manifest and public exports](manifest-and-exports.md) for full declaration and export contract rules.

| Location | Responsibility |
| --- | --- |
| Plugin components, routes, services, or commands | Implement the feature |
| Plugin `client/plugin.ts` and `server/plugin.ts` | Compose static contributions for each runtime |
| Plugin `client/index.ts` and `server/index.ts` | Export the plugin definition and any deliberate named exports |
| Plugin `cli/index.ts` | Declare and export the CLI plugin directly, without a separate `cli/plugin.ts` |
| Plugin `package.json` | Expose runtime entries and public subpaths via `exports` and `publishConfig.exports` |
| App `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` | Explicitly register the plugin entries the App loads |

Each runtime follows a clear integration chain:

```text
Client: pages/announcements.tsx → client/routes.ts → client/plugin.ts
        → client/index.ts → package.json ./client → App client/plugins.ts

Server: server/routes/index.ts → server/plugin.ts
        → server/index.ts → package.json ./server → App server/plugins.ts

CLI:    cli/info.ts → cli/index.ts → package.json ./cli → App cli/plugins.ts
```

A plugin's `client/plugin.ts` and the App's `client/plugins.ts` belong to different packages: the plugin declares what it contributes, while the App selects which plugins it loads. Adding a page or endpoint updates files inside the plugin; an App that already registers that runtime entry does not need to re-register the plugin.

## Key files and ownership boundaries

### Package manifest and dependencies

Each plugin maintains its own `package.json`, separate from the App root manifest:

| Field | Role in the plugin |
| --- | --- |
| `name`, `version` | Identify the plugin package and its version |
| `private` | Defaults to `true` for local plugins so they work in an App without npm publication |
| `exports` | Consumer-accessible import paths using source entries during workspace development |
| `publishConfig.exports` | Export mappings for compiled artifacts, also used when App builds collect local packages |
| `files` | Package contents to ship (such as `dist/`, plus `skills/` when provided) |
| `scripts` | Plugin-local `check`, `typecheck`, `test`, `format`, and `build` commands |

Declare dependencies in the package that imports them and keep the scaffold's categories: ordinary Server, database, and CLI runtime dependencies belong in `dependencies`; shared host runtimes, Tokens, React contexts, and Client value imports belong in `peerDependencies`; testing and build tools belong in `devDependencies`.

### Database resources

`database/migrations/` holds historical schema operations and `database/seeds/` holds initial records. Generated `.ts.example` files are inactive drafts; complete them, rename them to `.ts`, and keep filenames aligned with exported task names.

`server/plugin.ts` declares these directories relative to its absolute `baseDir`:

| Loaded code | `baseDir` points to | Database resource locations |
| --- | --- | --- |
| Source `server/plugin.ts` | Plugin root | `database/migrations/`, `database/seeds/` |
| Compiled `dist/server/plugin.js` | Plugin `dist/` | `dist/database/migrations/`, `dist/database/seeds/` |

Keep the generated `baseDir` calculation and build script that emits `.manifest.json` files alongside compiled migrations and seeds. Building prepares resources without running migrations.

### UI components and source ownership

`client/components/` holds plugin-maintained components, while `client/pages/` holds lazy business page modules connected via `client/routes.ts`. Plugins with Client code include `components.json` and `client/styles.css` for shadcn configuration and styles. Package-local aliases such as `#components/*` are defined in the plugin's own `package.json` and stay independent of private App aliases.

Apps and plugins write frontend components using shadcn primitives and consult the [NocoBase UI Library](https://ui.nocobase.com/) first for modular components and blocks. Source installed into an App belongs to that App; source installed into a plugin belongs to that plugin. Components exposed through a plugin's public export remain maintained by the plugin, while editable UI source assets distributed through shadcn UI Registry live in an independent Registry package under `packages/`. See [Components, styles, and theme tokens](../client/components-and-tokens.md).

### AGENTS.md and skills/

| File | Audience | Purpose |
| --- | --- | --- |
| Plugin root `AGENTS.md` | Developers and agents maintaining plugin source | Internal development conventions and constraints |
| Plugin root `CLAUDE.md` | Claude Code working inside the plugin | References the same `AGENTS.md` |
| Plugin `skills/*/SKILL.md` | Application agents consuming the plugin | Public capabilities, prerequisites, integration, and verification |
| App `.agents/skills/` | Agents developing the App | Generated, git-ignored synchronized copies |

Author integration guidance in the plugin's `skills/` directory and synchronize it into the App with `pnpm nocobase skills sync`; never treat App `.agents/skills/` as editable source. See [Plugin Skills and development guidance](../delivery/plugin-skills.md).

### Tests and shared development configuration

`tests/` organizes tests by capability. Keep the `@nocobase/dev-config`-backed `tsconfig.json`, `eslint.config.js`, and `vitest.config.ts` emitted by `@nocobase/create-plugin`: browser-only plugins use `client-library` without a Node requirement, Server plugins use `server-library`, and full-stack plugins add DOM/JSX support locally. When adding a capability, update its implementation, declarations, public exports, dependencies, and tests together.

## Source, plugin builds, and App builds

The plugin's `dist/` and the App's `dist/` are distinct build layers:

| Location | Contents |
| --- | --- |
| `packages/app-plugin-<name>/client/`, `server/` | Plugin Client and Server source |
| `packages/app-plugin-<name>/dist/` | Compiled plugin JavaScript, type declarations, and database manifests |
| `dist/` at the App root | Application build output, including application code and bundled runtime dependencies |

Build a single plugin from the App root:

```bash
pnpm --filter @nocobase/app-plugin-announcements build
```

During development, the App consumes the local plugin through workspace dependencies and source exports. When building the application for delivery, run from the App root:

```bash
pnpm build
```

The App build compiles local packages in dependency order and collects required workspace packages into `dist/vendor/` using compiled export mappings. **A local plugin builds and ships with the App without being published to npm.** Never edit `dist/` directly; edit source files and rebuild, then verify both the plugin and the complete App build.

## Next steps

- Follow [Write your first plugin](write-your-first-plugin.md) to build, test, register, and verify a full-stack announcements plugin.
- Continue with [Manifest and public exports](manifest-and-exports.md) for package metadata, declarations, export contracts, and inter-plugin calls.
- See [Plugin management](../../app/capabilities/plugin-management.md) for installing, updating, disabling, and removing plugins in an App.
- Continue with [Building and publishing](../delivery/build-and-publish.md) when you need to share a plugin across multiple Apps with independent versions.
