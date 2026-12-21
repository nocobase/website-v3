---
title: Manifest and public exports
metaDescription: Declare NocoBase 3 plugin metadata (edition, pluginPolicy, ejectable), Client/Server/CLI contributions, public export boundaries, and inter-plugin service contracts.
---

A plugin's pages, APIs, services, and commands enter an application through static contribution declarations and `package.json` metadata. Components, types, Tokens, and configuration factories intended for direct consumption by applications or sibling plugins also require deliberate public package exports.

[Creating a plugin and structure](create-and-structure.md) explains the directory layout. This page covers `package.json` manifest fields, runtime entries, contribution declarations, export boundary rules, and cross-plugin collaboration. For a full walkthrough, see [Write your first plugin](write-your-first-plugin.md).

The examples use `@nocobase/app-plugin-announcements` with Client routes and locales, Server routes and a ServiceProvider, and an optional CLI entry:

```bash
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales \
  --with server.routes --with server.service-providers --with cli
```

Plugin file paths below are relative to `packages/app-plugin-announcements/`; application registration files belong to the App root.

## Package manifest metadata (`nocobase`)

In addition to standard npm fields, NocoBase reads plugin metadata from the `nocobase` block of `package.json`.

### Display metadata and plugin dependencies

An application's System settings › System › Plugins page lists each plugin by the human-readable `nocobase.title` and one-line `nocobase.description`, along with an optional `nocobase.docs` link. Each field accepts either a single string or a locale map. Without `nocobase.title`, the page falls back to the short package name; it never shows the developer-facing top-level npm `description`.

```json
{
  "nocobase": {
    "title": {
      "en-US": "Announcements",
      "zh-CN": "公告栏"
    },
    "description": {
      "en-US": "Publish and read workspace announcements",
      "zh-CN": "发布和查看工作区公告"
    },
    "docs": "https://example.com/docs/announcements"
  }
}
```

Product plugins under `packages/plugins/` must supply nonblank `en-US` and `zh-CN` values for both `nocobase.title` and `nocobase.description`. The Plugins page also inspects `app-plugin-*` packages listed in `peerDependencies` to tell administrators which sibling plugins must be enabled first; once enabled, any missing non-optional peer plugin is flagged as a problem.

### Edition and installation policy (`edition` and `pluginPolicy`)

Product plugins declare their minimum supported edition and template installation policy directly in `package.json`:

- **`nocobase.edition`**: specifies the minimum edition where the plugin applies. Omit `nocobase.edition` (or treat it as Community) for open-source Community plugins whose policy applies across Community, Professional, and Enterprise. Set `"pro"` when the policy applies to both Professional and Enterprise, or `"enterprise"` when it applies only to Enterprise. Lower editions omit the package.
- **`nocobase.pluginPolicy`**: defines how generated application templates install and register the plugin at or above its minimum edition.

| `nocobase.pluginPolicy` | Template dependency group | Default template registration |
| --- | --- | --- |
| `preinstall-and-enable` | `dependencies` only | Register every exported `./client`, `./server`, and `./cli` entry |
| `preinstall-only` | `devDependencies` only | Leave all runtime entries unregistered |
| `do-not-preinstall` | Neither `dependencies` nor `devDependencies` | Leave all runtime entries unregistered |
| `deprecated` | Neither `dependencies` nor `devDependencies` | Leave all runtime entries unregistered; marks a retired plugin |

For example, a commercial plugin configured with `"edition": "pro"` and `"pluginPolicy": "preinstall-only"` appears in `devDependencies` of both the Professional and Enterprise templates, remains unregistered in both, and is omitted from the Community template:

```json
{
  "nocobase": {
    "title": { "en-US": "Audit exports", "zh-CN": "审计导出" },
    "description": { "en-US": "Export audit histories", "zh-CN": "导出审计记录" },
    "edition": "pro",
    "pluginPolicy": "preinstall-only"
  }
}
```

In product repositories, run `pnpm plugins:check` from the repository root to verify manifests against template dependencies and registration arrays. Application-local plugins under an App's `packages/` directory manage their own composition and do not require `edition` or `pluginPolicy`.

### Ejectable units (`nocobase.ejectable`)

When an application should be able to take over and customize a plugin's page or HTTP endpoint with `nocobase plugin eject`, list every ejectable client page by its route name and every ejectable server endpoint by its `operationId` under `nocobase.ejectable`:

```json
{
  "nocobase": {
    "ejectable": {
      "client": {
        "settingsUsers": "client/pages/users/users.tsx"
      },
      "server": {
        "usersListUsers": "server/routes/users/list.ts"
      }
    }
  }
}
```

Each listed unit becomes part of the plugin's public contract: its key, route path/method, and package-name imports must remain stable so applications that ejected the file do not break. See [Ejectable pages and API routes](../delivery/ejectable-units.md) for the complete authoring, packaging, and validation rules.

## Runtime entries

One package can expose up to three runtime entries, registered independently by the application:

| Runtime | Public plugin path | Default export | Application registration file |
| --- | --- | --- | --- |
| Client | `@nocobase/app-plugin-announcements/client` | Factory returned by `defineClientPlugin()` | `client/plugins.ts` |
| Server | `@nocobase/app-plugin-announcements/server` | Declaration object returned by `defineServerPlugin()` | `server/plugins.ts` |
| CLI | `@nocobase/app-plugin-announcements/cli` | Declaration object returned by `defineCliPlugin()` | `cli/plugins.ts` |

In the application's composition roots (`defineClientPlugins()`, `defineServerPlugins()`, and `defineCliPlugins()`), call the Client factory (for example, `announcements()`), while passing Server and CLI declaration objects directly.

Client and Server declarations usually live in `plugin.ts` and are re-exported from the adjacent `index.ts`:

```ts
export { default } from './plugin.js';
```

The CLI declaration lives directly in `cli/index.ts` without a separate `cli/plugin.ts`.

Once the local plugin is a resolvable workspace dependency, preview and register it from the App root:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --json
```

Inspect the changes to `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` and preserve existing registrations. Dependency installation makes a package importable; runtime registration loads its contributions. Neither step replaces the other, and legacy `nocobase.plugins` maps are not used for runtime discovery. See [Plugin management](../../app/capabilities/plugin-management.md).

Expose only the entries your package actually provides. A component-only package needs no Client runtime entry, a Skills-only package needs no runtime entry at all, and database resources require a Server entry.

## Static contribution declarations

Importing any plugin declaration module must remain completely static and side-effect-free. Do not connect to external services, register event listeners, start timers, render React, or run jobs at module top level. App composition roots import declarations statically, so top-level effects would execute outside any Provider lifecycle.

### Client contributions

`client/plugin.ts` composes Client contributions with `defineClientPlugin()`:

```ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const announcements: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  routes,
  locales,
});

export default announcements;
```

Supported contribution fields are `routes`, `locales`, `serviceProviders`, `reactProviders`, typed factory options, and `routeComponentOverrides` when replacing an existing route's component without redeclaring its route. There is no plugin `config` contribution, separate Settings loader, or component registration loader. Keep page components and locale dictionaries lazy-loaded at their leaf boundaries.

See [Pages, routes, and menus](../client/pages-and-menus.md), [Components, styles, and theme tokens](../client/components-and-tokens.md), [React Context and providers](../client/context-and-providers.md), and [Client services and localization](../client/services-and-i18n.md).

### Server contributions

`server/plugin.ts` composes Server contributions with `defineServerPlugin()`:

```ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const announcements: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes,
});

export default announcements;
```

Every Server plugin must declare an absolute `baseDir`, even when it has no database resources. Import `serviceProviders` from its aggregation module (`./providers/index.js`) rather than inlining constructor arrays in the declaration.

Server plugins can also declare `locales` and `database`:

| Field | Declaration | Role |
| --- | --- | --- |
| `locales` | Loader map imported from `server/locales/index.ts` | Supplies lazy server-side locale resources |
| `database` | `{ migrations: './database/migrations', seeds: './database/seeds' }` | Declares migration and seed directories relative to `baseDir` |

Resource paths must start with `./` and cannot traverse above `baseDir`. `path.resolve(import.meta.dirname, '..')` resolves to the plugin root in source and to `dist/` in compiled output (`dist/server/plugin.js`). Keep the build script that emits `.manifest.json` checksum files for compiled database resources. See [Database resources, migrations, and seeds](../server/database-and-migrations.md).

Background job executors must be registered by their owning ServiceProvider rather than discovered from `server/jobs/`. See [Routes and HTTP APIs](../server/routes-and-apis.md), [Services, ServiceProvider, and permissions](../server/services-and-permissions.md), and [Background jobs and server localization](../server/background-jobs-and-i18n.md).

### CLI contributions

`cli/index.ts` declares plugin commands directly with `defineCliPlugin()`:

```ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import PluginInfo from './info.ts';

const announcements: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  commands: { info: PluginInfo },
});

export default announcements;
```

After registration, users invoke `pnpm nocobase announcements info`. Perform work inside the command execution method and boot application services only when required. See [CLI extensions](../delivery/cli-extensions.md).

## Plugin configuration

Plugins own configuration contracts; applications choose concrete values and wire them into the runtime.

- For reusable Server configuration, export a configuration factory (such as `defineAuthConfig()`) and its types from a public plugin entry. The App invokes it in `server/config/<module>.ts` and includes the section in `defaultAppConfigs()` inside `server/config/index.ts`. Do not invent a `config` field on `defineServerPlugin()` expecting automatic discovery.
- For Client configuration, accept typed options in the Client plugin factory for stable per-registration choices, while keeping application-wide public browser settings in the App's `client/config/`. Secrets always remain on the Server.

See [Plugin configuration and system settings](../delivery/configuration-and-settings.md) and [Configuration and secrets](../../app/engineering/configuration-and-secrets.md).

## Public exports and boundary rules

### Pair source and published export mappings

`index.ts` selects exported symbols; `package.json` `exports` and `publishConfig.exports` define the package paths consumers are allowed to import:

```json
{
  "exports": {
    "./client": { "types": "./client/index.ts", "import": "./client/index.ts" },
    "./server": { "types": "./server/index.ts", "import": "./server/index.ts" },
    "./cli": { "types": "./cli/index.ts", "import": "./cli/index.ts" }
  },
  "publishConfig": {
    "access": "public",
    "exports": {
      "./client": { "types": "./dist/client/index.d.ts", "import": "./dist/client/index.js" },
      "./server": { "types": "./dist/server/index.d.ts", "import": "./dist/server/index.js" },
      "./cli": { "types": "./dist/cli/index.d.ts", "import": "./dist/cli/index.js" }
    }
  }
}
```

Apply these boundary rules across every public export:

- **Keep `exports` and `publishConfig.exports` paired.** Workspace development resolves source entries; published tarballs and App production builds (`dist/vendor/`) resolve `publishConfig.exports`. Every compiled target `.js` and `.d.ts` must exist after build.
- **No wildcard deep imports.** A source file's existence is not a public contract. Expose intentional subpaths explicitly (for example, `./server/route-kit` or `./shared`) rather than `./*`.
- **Separate browser and Node runtimes.** `./client` and client subpaths must stay browser-safe; `./server` and `./cli` may use Node.js APIs. Put shared types in a neutral module instead of a mixed root entry that drags server code into the browser.
- **Keep `isolatedDeclarations` clean.** Published libraries must include explicit exported-type annotations so declaration emit succeeds without inferring private types, and any type retained in published `.d.ts` files must be resolvable by consumers.
- **Follow ejectable source rules when `nocobase.ejectable` is declared.** Ejectable plugins include `client` and `server` in `files`, keep `types` in `dist` while pointing `./client*` `publishConfig.exports` `import` entries at `.ts` source (omitting `dist/client/**/*.js` from `files`), keep compiled server exports in `dist`, and always keep `database/` source out of tarballs so migrations and seeds resolve from `dist/`. See [Ejectable pages and API routes](../delivery/ejectable-units.md) and [Building and publishing](../delivery/build-and-publish.md).
- **Clean up completely when removing a capability.** Remove its declaration, both export maps, unused dependencies and scripts, tests, and documentation in the same change.

### Dependency categorization

| Import usage | `package.json` section |
| --- | --- |
| Host runtimes, shared Tokens, React contexts, singletons, sibling plugins | `peerDependencies` |
| Plugin Client value imports (including dynamic imports) | `peerDependencies` |
| Ordinary Server, database, and CLI runtime dependencies (excluding shared peers) | `dependencies` |
| Tests, build tools, and erased type-only imports | `devDependencies` |
| Types retained in published `.d.ts` declarations | Consumer-resolvable `dependencies` or `peerDependencies` |

Mark a peer dependency optional only when consumers genuinely do not need it. Do not mark a Client peer optional solely because a Server-only deployment omits client tooling.

### Expose a service

To share in-process Server behavior (such as `AnnouncementPreviewService` from [Services, ServiceProvider, and permissions](../server/services-and-permissions.md)), keep the default plugin export in `server/index.ts` and export the original `ServiceToken` and contract types:

```ts
export { default } from './plugin.js';
export { announcementPreviewToken } from './tokens.js';
export type { AnnouncementPreview, AnnouncementPreviewService } from './tokens.js';
```

Consumers import the Token and types from `@nocobase/app-plugin-announcements/server`. The Provider and concrete implementation remain internal. Exporting a Token does not register the service: the host App must still register the Server plugin. Client services follow the same pattern in their own independent container; see [Client services and localization](../client/services-and-i18n.md).

## Collaboration between plugins

### Declare peer dependencies and register both plugins

When a reporting plugin consumes `announcementPreviewToken`, declare `@nocobase/app-plugin-announcements` in `peerDependencies` so both plugins share the same service identity supplied by the host App:

```json
{
  "peerDependencies": {
    "@nocobase/app-plugin-announcements": "workspace:^"
  }
}
```

Use `workspace:^` inside a monorepo workspace (package tooling resolves it to a concrete semver range on publish). In a standalone App, keep the concrete version range resolved from installed packages. The host App must install compatible versions and register the providing plugin in `server/plugins.ts`; adding an npm dependency alone does not register any Provider.

### Resolve the public service

In the consumer's `server/services/announcement-preview.ts`, import the original Token from the providing plugin's public entry:

```ts
import {
  announcementPreviewToken,
  type AnnouncementPreview,
} from '@nocobase/app-plugin-announcements/server';
import type { ServiceContainer } from '@nocobase/service-provider';

export function previewAnnouncement(
  container: ServiceContainer,
  text: string,
): AnnouncementPreview {
  return container.resolve(announcementPreviewToken).preview(text);
}
```

Never recreate a Token with the same string key, and never reach across packages with relative paths into another plugin's internal files. Inside a consumer Provider, register your own factory during `register()` and resolve dependencies inside that factory or a later lifecycle phase (`boot()`). Package dependencies do not automatically control Provider startup order; see [Overview and runtime](../../framework/overview-and-runtime.md) and [Service container](../../framework/service-container.md).

### Verify public entries

Test public imports directly so both successful resolution and clear failure when unregistered are covered, then run plugin and App verification:

```bash
pnpm --filter @nocobase/app-plugin-announcements typecheck
pnpm --filter @nocobase/app-plugin-announcements test
pnpm --filter @nocobase/app-plugin-announcements build
pnpm nocobase announcements info --json
pnpm build
```

Verify exported paths, type declarations, and database or ejectable artifacts in compiled output as well as workspace source. Continue with [Testing and verification](../delivery/testing-and-verification.md) and [Building and publishing](../delivery/build-and-publish.md).
