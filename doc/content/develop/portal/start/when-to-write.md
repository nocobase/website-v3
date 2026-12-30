---
title: When to write a portal
metaDescription: Understand what a NocoBase 3 Enterprise portal is, how it compares to workspace pages, plugins, Multi-app, and Multi-tenant architectures, and how portal documentation relates to plugin guides.
---

In NocoBase 3 Enterprise, a **portal** is an application-owned package (`packages/app-portal-<name>/`) built on standard Client (`defineClientPlugin`) and Server (`defineServerPlugin`) plugins and managed by the Enterprise plugin `@nocobase/app-plugin-multi-portal`. Write a portal when one application serves multiple business lines that each need their own brand, layout, and navigation while continuing to share one user directory, runtime, and release cadence.

## What a portal is

A portal does not introduce a separate plugin runtime. Because `app-portal-*` shares the full plugin package contract with `app-plugin-*` (Server, Client, Database, CLI, Configuration, i18n, and optional portal Skills and `plugin eject`), a portal layers multi-portal contracts on top of standard plugin capabilities:

- **Dedicated brand and workspace frame**: Each portal owns its `client/layout.tsx` (built on `PortalLayout`), logo, and navigation tree. `definePortalRoutes` mounts it under `/portals/<key>` without the host application's default sidebar while keeping shared header actions and the account menu configurable.
- **Dedicated business API prefix**: Server routes declared with `definePortalApiRoutes` answer under `/api/portals/<key>`, behind the Multi-portal dispatcher that enforces session authentication, installation state, and the portal master switch before forwarding requests.
- **Master switch and dedicated authorization surface**: Registering a portal on `portalCenterServiceToken` automatically registers its authorization surface `portalSurface(portalId)`. Role and API key editors expose the portal master switch `portalAccess(portalId)`, page access, and business operations in one place.
- **In-app lifecycle management**: Portals build and deploy with the host application, start uninstalled by default, and are installed, enabled, disabled, or uninstalled by administrators under **Settings › Portals** (uninstalling preserves business data and migration history).

## How portals compare to other options

Before splitting a feature into a portal, compare the five organizational models in NocoBase 3:

| Dimension | App workspace pages | Reusable plugins | Multi-portal (Enterprise) | Multi-app | Multi-tenant |
| --- | --- | --- | --- | --- | --- |
| Unit of ownership | Pages and routes inside the host App source | `packages/app-plugin-*` or published npm package | Application-owned `packages/app-portal-*` package | Independent deployed Apps linked by a Main app | One dedicated App instance per customer |
| Brand and layout | Shares the App layout and main navigation | Integrates into host menus or component slots | Independent logo, home page, and navigation frame per portal | Separate frontend, domain, and branding per app | Dedicated domain, branding, and instance per tenant |
| Runtime and database | Single process and App database connections | Runs inside the host App process | Shares host App process, config, and configured database connections | Separate process, config, and database per app | Physically isolated database, files, and runtime per tenant |
| Permissions and lifecycle | App page access and business operations | Enabled via `plugin register`, no portal master switch | Reuses App roles with master switch `portalAccess`, `portalSurface`, and install/enable/uninstall lifecycle | Separate roles per child app; Main app provides SSO identity only | Platform console controls portal bundles and instance operations |
| Best fit | Everyday screens within one business domain | Cross-app capabilities or modular domains inside one App | Multiple departmental workspaces inside one App (Inventory, Orders, Assets) | Independent teams, separate data ownership, and independent release schedules | Multi-customer SaaS / ISV delivery or isolated subsidiary deployments |

## What a portal is not

Keep four architectural boundaries clear so portals are not misused as an isolation layer:

- **Not a tenant isolation boundary**: All portals run in the same application process and share one identity and role directory. Data visibility between portals is governed by roles, business actions, and record policies. When customers require physical isolation, use [Multi-tenant](../../../manual/platform/multi-tenant/overview.md).
- **Not a separate process**: Portals start and stop with the host application and share its runtime environment and configuration store.
- **Not a separate database by itself**: Declaring `database.connections.main` references a named connection owned by the host App; it never provisions a database on its own. An App may configure multiple connections for different portals, but the host always owns and configures them.
- **Not a standalone release unit**: Portals compile, package, deploy, and upgrade together with the host application. When business lines need separate repositories, databases, and release schedules, split them with [Multi-app](../../../manual/platform/multi-app.md).

## Prerequisites and division of responsibility

Start with an Enterprise application that has Multi-portal enabled:

- `@nocobase/app-plugin-multi-portal` must be installed in the App and registered in both `client/plugins.ts` and `server/plugins.ts`.
- For creating an Enterprise App, enabling Multi-portal, and operating portals in the UI, see [Create and start an app](../../../manual/start/create-and-start.md) and the [Multi-portal guide](../../../manual/platform/multi-portal.md). This section focuses on developer contracts rather than operations or upgrades.

Use these guides together with the Developing plugins documentation:

- **General plugin mechanics**: Standard Server, Client, Database, CLI, Configuration, i18n, Skills, and build/test mechanics live in [When to write a plugin](../../plugins/start/when-to-write.md), [Plugin structure](../../plugins/start/plugin-structure.md), [Server extensions](../../plugins/extensions/server.md), [Client extensions](../../plugins/extensions/client.md), [Database extensions](../../plugins/extensions/database.md), [CLI extensions](../../plugins/extensions/cli.md), [Configuration extensions](../../plugins/extensions/configuration.md), and [Internationalization extensions](../../plugins/extensions/i18n.md).
- **Portal-specific contracts**: `package.json` portal metadata, portal-center registration, `PortalLayout` and `definePortalRoutes`, `definePortalApiRoutes` and `usePortalApi()`, portal wiring for CLI, configuration, and i18n (see [CLI extensions](../extensions/cli.md), [Configuration extensions](../extensions/configuration.md), and [Internationalization extensions](../extensions/i18n.md)), the `portalAccess` master switch and `portalSurface`, cross-portal dependencies, and installation lifecycle are covered in this section.

## Next steps

- Build an end-to-end portal with business permissions, an API route, and a page: [Write your first portal](first-portal.md)
- Inspect the generated directory tree, manifest schema, and dependency rules: [Portal structure](portal-structure.md)
- Customize portal pages, navigation, and layout framing: [Client extensions](../extensions/client.md)
