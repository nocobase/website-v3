---
title: Developer overview
metaDescription: "Entry point for the NocoBase 3 Developer Guide: explore full-stack source development across Developing apps, Developing plugins, Developing approvals, Developing portals, and Framework and reference, and understand code ownership, customization boundaries, and the tech stack."
---

A NocoBase 3 application is a standard, standalone TypeScript, React, and Node.js project. Your application owns its business code (database migrations, API endpoints, services, pages, and tests), while shared capabilities such as authentication, authorization, file storage, notifications, and scheduled tasks are provided by framework packages and composable plugins that evolve across releases.

This guide is for engineers who need to read and write source code, review or take over Coding Agent output, customize official plugins selectively, or build standalone plugins and business portals. If you only need to install and run an app, build with a Coding Agent in natural language, configure built-in features, or manage production operations, start with the [Manual](../manual/index.md).

## Guide sections

This guide mirrors the left sidebar and is organized into five sections:

<div class="learn">

- [**Developing apps**](app/start/project-structure.md)
  End-to-end full-stack development for a single business application: project structure, database migrations and data access, server, client, CLI, configuration, testing, build, and deployment.
- [**Developing plugins**](plugins/start/when-to-write.md)
  Package capabilities shared across applications into standalone plugin packages, covering per-runtime extensions, source customization, Plugin Skills, testing, building, and publishing.
- [**Developing approvals**](approvals/index.md)
  Author, extend, test, and deliver approval workflows in your application repository with declarative approval files, business hooks, custom actions, custom form pages, and CLI tooling.
- [**Developing portals (Enterprise)**](portal/start/when-to-write.md)
  Build business portals inside a single Enterprise application with independent layouts, route namespaces, permission isolation, and installation lifecycles.
- [**Framework and reference**](framework/startup-lifecycle.md)
  Understand startup lifecycles, dependency injection, plugin assembly, configuration loading, and App Host internals, and look up core packages, tokens, HTTP APIs, configuration options, and CLI commands.

</div>

## Code ownership and customization boundaries

Before writing code, keep the ownership boundaries of these three layers clear. Prefer writing code in application directories, take over individual plugin pages or endpoints only when needed, and never edit `node_modules/` directly (see [Project structure](app/start/project-structure.md) for the complete directory layout):

| Layer | Typical location | Ownership and how to customize |
| --- | --- | --- |
| **Application-owned code** | `database/`, `server/`, `client/`, `cli/`, `tests/` | Owned by the application team; edit and version directly. `client/components/ui/` is also application-owned; create `packages/` on demand when extracting local plugins |
| **Selectively ejected plugin source** | `client/overrides/`, `server/overrides/` | Use `pnpm nocobase plugin eject` to copy only the specific page or endpoint you need to customize and override the default implementation, while the rest of the plugin keeps upgrading normally |
| **Framework and official plugins** | `node_modules/@nocobase/*` | Maintained through package versions; never edit directly, and integrate via public exports, `ServiceToken`s, configuration, and extension points |

## Tech stack and requirements

Local source development requires **Node.js 24+** and **pnpm 11** (on Windows, run inside WSL). The core tech stack is listed below (see [Core packages and plugins](reference/packages-and-plugins.md) for the full package inventory):

| Layer | Core technologies and packages |
| --- | --- |
| **Database** | `@nocobase/db`, supporting SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, Oracle, and enterprise databases such as Dameng, Kingbase, and OceanBase, with built-in migrations, seeds, Repository, and Query |
| **Server** | Node.js 24+, Hono, `@nocobase/app-server`, dependency injection container and `ServiceToken`s, Zod validation, and OpenAPI |
| **Client** | React 19, React Router 7, TanStack Query, Base UI / shadcn, Tailwind CSS, and `@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli` (operations and custom application commands), application-specific CLI, and MCP |
| **Tooling** | pnpm 11, TypeScript, Vite, Vitest, Playwright, Oxlint, and Prettier |

## Quick links

- **Just created a project and want the full-stack overview**: Read [Project structure](app/start/project-structure.md) followed by [Anatomy of your first feature](app/start/first-feature.md).
- **Customize only a few pages or endpoints in an official plugin**: Use `pnpm nocobase plugin eject` to override client pages or server endpoints; see [Pages and menus](app/client/pages-and-menus.md) and [Routes](app/server/routes.md).
- **Package a cross-app plugin or an Enterprise portal**: Start with [Write your first plugin](plugins/start/first-plugin.md) or [Write your first portal](portal/start/first-portal.md).
- **Look up contracts and commands**: Jump straight to [Service tokens](reference/service-tokens.md), [HTTP API specification](reference/http-api.md), [Configuration reference](reference/configuration.md), and [CLI reference](reference/cli.md).
