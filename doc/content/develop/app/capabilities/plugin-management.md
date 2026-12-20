---
title: Managing plugins
metaDescription: Inspect, register, update, unregister, and remove NocoBase 3 plugins, manage composition roots, dependency policies, Skills sync, and UI customization hooks.
---

A NocoBase 3 application created from the default template already includes core plugins for authentication, users, authorization, files, and settings. Application development reuses those capabilities directly and adds new plugins only after confirming the needed capability is not already installed. For the administrator overview of declared plugins and status in **System settings › System › Plugins**, see [Plugins](../../../manual/foundation/plugins.md).

This guide covers plugin lifecycle management inside an application. To build a new plugin, start with [When to write a plugin](../../plugins/start/when-to-write.md), scaffold it with [Create a plugin](../../plugins/start/create-and-structure.md), and walk through [Write your first plugin](../../plugins/start/write-your-first-plugin.md). For private team packages, configure registry access first as described in [Build and publish](../../plugins/delivery/build-and-publish.md).

## Working with a Coding Agent

Before implementing a cross-cutting capability such as permissions, notifications, schedules, or file storage, have the Coding Agent inspect installed dependencies, registered composition roots, and synchronized Skills in `.agents/skills/`.

```text
Inspect the plugins declared and registered in this application and identify which
business features use them.

Read package.json, the lockfile, client/plugins.ts, server/plugins.ts, cli/plugins.ts,
and the synchronized Skills under .agents/skills/. Do not infer capabilities from
package names or rebuild capabilities a plugin already provides. Do not add, upgrade,
or remove plugins during this review.

Report which plugins each feature depends on, which public exports it uses, and any
missing configuration. If a plugin change is needed, propose the package, compatible
version range, and affected features for review while preserving user permissions
and business data.
```

## Dependencies, composition roots, and inspection

### Enabled plugins vs. preinstalled optional plugins

NocoBase 3 distinguishes between enabled plugins and preinstalled optional plugins in `package.json`:

| Manifest section | Role in the application |
| --- | --- |
| `dependencies` | Enabled application plugins (including client-only plugins) required by production builds and deployments |
| `devDependencies` | Preinstalled optional plugins shipped by the template so their Skills are available to Coding Agents without enabling the runtime |

Installing a package does not activate it. Runtime registration lives in the three composition roots:

| File | Runtime contributions |
| --- | --- |
| `client/plugins.ts` | Browser plugins, routes, providers, and UI extensions |
| `server/plugins.ts` | Server ServiceProviders, HTTP routes, migrations, and services |
| `cli/plugins.ts` | Application CLI commands |

Presence in the array enables a plugin on that runtime, and array order defines contribution order. Do not reorder plugin arrays alphabetically. A plugin appears only in the roots matching what it ships (for example, a command-only plugin appears only in `cli/plugins.ts`).

### Inspect plugin status

Run `pnpm nocobase plugin inspect` to inspect every declared plugin or a specific package:

```bash
pnpm nocobase plugin inspect
pnpm nocobase plugin inspect @nocobase/app-plugin-scheduler
```

The command reports whether a plugin is enabled, preinstalled, or `PARTIALLY_REGISTERED` (registered on only one of its declared Client or Server runtimes), matching what **System settings › System › Plugins** displays.

## Registering, updating, and removing plugins

### Register a plugin

Use `pnpm nocobase plugin register <name>` to enable a preinstalled optional plugin or install and register a new one. You can pass either the full package name or a short name (such as `scheduler`), and pass multiple names in dependency order when one plugin requires another:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-scheduler
pnpm nocobase plugin register agents knowledge
```

`plugin register` installs the dependency into `dependencies` (migrating a preinstalled entry from `devDependencies` while preserving its declared version range), adds the plugin to matching composition roots, and synchronizes its Skills into `.agents/skills/`.

Key options and behaviors:

- `--version <range>`: Pin to a confirmed compatible version rather than assuming `latest` matches the current runtime.
- `--no-install`: Register an already installed package (such as a local `workspace:*` plugin) without running `pnpm install`; verify the lockfile afterward.
- `--disabled`: Install the package without activating its runtime contributions.
- `pnpm add` alone installs a dependency without registering composition roots; always use `plugin register` for plugin packages.

For commercial packages hosted on `https://pkg-v3.nocobase.com/`, pass scoped registry overrides locally to the command using your configured credentials:

```bash
env 'npm_config_@nocobase:registry=https://pkg-v3.nocobase.com/' \
  npm_config_registry=https://pkg-v3.nocobase.com/ \
  pnpm nocobase plugin register <package> --version <compatible-version>
```

### Plugin policies and deprecated plugins

Plugin manifests declare `nocobase.pluginPolicy` (for example, `preinstall-and-enable`, `preinstall`, or `deprecated`). `pnpm nocobase plugin register` rejects any plugin marked `nocobase.pluginPolicy: "deprecated"` unless the application already registers it.

- For new approval flows, register `@nocobase/app-plugin-approvals` (see [Approvals and lifecycle coordination](approvals-and-coordination.md)).
- For departments and organizational scopes, use `@nocobase/app-plugin-department` (see [Departments and organization](departments.md)).
- Pass `--allow-deprecated` only when maintaining a legacy registration that explicitly requires a deprecated package.

### Update plugins

Preview and apply updates within declared version ranges:

```bash
pnpm nocobase plugin update @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin update @nocobase/app-plugin-scheduler
```

The package name is positional (not `--plugin`). Omitting the name updates every registered plugin. After a successful update, all synchronized plugin Skills are refreshed automatically. Plugin updates stay within declared semver ranges and do not replace [Build and upgrade](../engineering/build-and-upgrade.md). Review migrations, configuration changes, and affected tests, then rebuild before deploying.

### Unregister vs. remove a plugin

Decide whether you want to keep the package installed for development or remove it completely:

- **Disable at runtime but keep installed (and keep Skills):** `pnpm nocobase plugin unregister <name>` removes composition root entries while retaining the package in `devDependencies`.
- **Uninstall completely:** `pnpm nocobase plugin remove <name>` removes composition root entries, uninstalls the dependency, updates the lockfile, and removes its synchronized Skills.
- **Remove any direct `@nocobase/*` package:** `pnpm nocobase package remove <full-package-name>` updates `package.json`, lockfile, and recorded Skill ownership, automatically delegating `@nocobase/app-plugin-*` targets to the plugin removal workflow.

```bash
pnpm nocobase plugin unregister @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin unregister @nocobase/app-plugin-scheduler

pnpm nocobase plugin remove @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin remove @nocobase/app-plugin-scheduler
```

Before unregistering or removing a plugin, search application imports, routes, services, configuration, and tests for references and migrate or remove them first. Neither `unregister` nor `remove` deletes historical business tables or acts as a database rollback; handle data retention or cleanup migrations explicitly.

## Automatic Skills synchronization

`pnpm nocobase plugin register`, `plugin update`, `plugin remove`, and `package remove` automatically synchronize Skills from direct `@nocobase/*` and `@scope/app-plugin-*` dependencies and registered plugins into `.agents/skills/`, and mirror each synchronized directory into `.claude/skills/` as symbolic links.

- Presence of a Skill in `.agents/skills/` does not prove the plugin is registered at runtime; always verify `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts`.
- Both `.agents/skills/` and `.claude/skills/` are generated and gitignored; every sync replaces package-owned directories wholesale. Never edit files inside them.
- Put project-specific development rules in committed `.agents/rules/` files linked from `AGENTS.md`.
- If manual edits or an interrupted install leave Skills out of date, resynchronize them:

```bash
pnpm nocobase skills sync
```

## Extending and customizing plugin interfaces

Choose the lightest supported customization layer before replacing plugin code:

| Need | Recommended approach |
| --- | --- |
| Adjust plugin behavior or copy | Public plugin registration options and locale overrides (`overrides['@nocobase/app-plugin-...']`) |
| Reuse plugin UI primitives | Import public exports and compose them in application pages |
| Editable UI building blocks | Install blocks from the [NocoBase UI Library](https://ui.nocobase.com/) into application source |
| Customize an ejectable plugin page or API route | Copy and register the unit with `pnpm nocobase plugin eject` (see [Plugin eject and overrides](plugin-eject.md)) |
| Replace a non-ejectable plugin page at the same URL | Register a lazy replacement via `routeComponentOverrides` in `client/runtime.ts`, or remove it with `excludedRouteIds` |
| Adjust toolbar or account menu entries | Use `headerActionOverrides` and `userMenuItemOverrides`, composed in `client/config/header-menu.ts` |
| Add new business pages | Declare routes in `client/routes.ts` |

Do not edit files inside `node_modules/` or `.agents/skills/`. Note that sign-in, registration, and password recovery pages under `client/pages/auth/` are application-owned source even though they call `@nocobase/app-plugin-authentication`.

## Verification

After any plugin registration, update, or removal:

1. Check `package.json`, the lockfile, all three composition roots, and `pnpm nocobase plugin inspect`.
2. Run database migrations if the plugin contributes schema changes (`pnpm nocobase db apply`).
3. Run type checks, tests, and builds (see [Testing and checks](../engineering/testing-and-checks.md)).
4. Verify both permitted workflows and ordinary-user permission boundaries in the running application.

Continue with the [Develop overview](../../index.md) or [Plugin eject and overrides](plugin-eject.md).
