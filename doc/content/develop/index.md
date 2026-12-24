---
title: Developer overview
metaDescription: "Entry point for the NocoBase 3 developer manual: understand the tech stack and code ownership boundaries, and navigate Developing apps, Developing plugins, Developing portals, and Framework and reference."
---

A NocoBase 3 application is a standard, standalone TypeScript, React, and Node.js project. Your application owns its business code (database migrations, API routes, services, pages, and tests), while shared capabilities such as authentication, authorization, file storage, notifications, and scheduled tasks evolve as framework packages and composable plugins.

## Tech stack

| Layer | Core technologies and packages |
| --- | --- |
| **Database** | `@nocobase/db`, supporting SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, Oracle, and commercial dialects, with migrations, seeds, Repository, and Query |
| **Server** | Node.js 24+, Hono, `@nocobase/app-server`, `@nocobase/service-provider` container and tokens, Zod validation, and OpenAPI |
| **Client** | React 19, React Router 7, TanStack Query, shadcn / Base UI, Tailwind CSS, and `@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli` (local operations and custom app commands) and `@nocobase/app-cli-client` (branded application CLI for users and Agents) |
| **Tooling** | pnpm, TypeScript, Vite, Vitest, Playwright, ESLint, and Prettier |

## Code ownership boundaries

Keep each layer in its own place: write business code in application directories, take over individual plugin units only when needed, and never edit `node_modules/`.

| Layer | Location | Ownership and how to customize |
| --- | --- | --- |
| **Application-owned code** | `database/`, `server/`, `client/`, `cli/`, `tests/` | Owned by your team; edit and version directly |
| **Ejected plugin source** | `client/overrides/`, `server/overrides/` | Copy individual pages or routes via `pnpm nocobase plugin eject` to override defaults while the rest of the plugin keeps upgrading |
| **Framework and official plugins** | `node_modules/@nocobase/*` | Maintained through package upgrades; extend through public exports, `ServiceToken`s, and configuration instead of editing in place |

## Documentation guide

This manual is written for developers reading and writing source code directly, organized into four sections:

| Section | When to use it | Key entry points |
| --- | --- | --- |
| **Developing apps** | Build a single business application across getting started, database, server, client, CLI, configuration, testing, build, and deployment | [Project structure](app/start/project-structure.md) · [Tables and migrations](app/database/migrations.md) · [Server services and container](app/server/services-and-container.md) · [Pages and menus](app/client/pages-and-menus.md) |
| **Developing plugins** | Package reusable capabilities as standalone plugins, including extensions, source customization, Skills, testing, and publishing | [When to write a plugin](plugins/start/when-to-write.md) · [Creating a plugin and package structure](plugins/start/create-and-structure.md) · [Write your first plugin](plugins/start/first-plugin.md) |
| **Developing portals** (Enterprise) | Build business portals inside a single application with independent layouts, route namespaces, access controls, and installation lifecycles | [Create and register](portal/create-and-register.md) · [Pages and layout](portal/pages-and-layout.md) · [Business APIs and client calls](portal/api-and-client.md) |
| **Framework and reference** | Dive into runtime internals or look up core packages, tokens, HTTP API conventions, configuration, and CLI commands | [Startup lifecycle](framework/startup-lifecycle.md) · [Core packages and plugins](reference/packages-and-plugins.md) · [Service tokens](reference/service-tokens.md) · [HTTP API specification](reference/http-api.md) |

## Next steps

- [Project structure](app/start/project-structure.md): understand application directories, composition roots, and core files
- [Anatomy of your first feature](app/start/first-feature.md): walk through the tables, APIs, and pages behind a complete feature
- [User Manual](../manual/index.md): build with natural language and Coding Agents, configure built-in modules in the UI, and operate production deployments
