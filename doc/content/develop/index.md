---
title: Developer overview
metaDescription: "Entry point for NocoBase 3 developer documentation: understand the standalone application architecture and foundation boundaries, Community vs. commercial templates and registry setup, and navigate source-level guides for apps, plugins, multi-app, and framework reference."
---

A NocoBase 3 application is a **standard, standalone TypeScript, React, and Node.js project**. Pages, APIs, database migrations, business services, and tests all live in your application source code, while enterprise foundation capabilities such as accounts, permissions, authentication, files, notifications, and the AI runtime evolve across releases as composable plugins and framework packages.

## NocoBase 3 from a developer's perspective

### Standalone application and foundation boundaries

Scaffolding a NocoBase 3 application gives you an independent repository you can version, build, and deploy on your own, rather than configuration scripts locked inside a closed runtime:

| Layer | Ownership and responsibility | Typical contents |
| --- | --- | --- |
| **Application-owned code** | Owned by your product team and iterated as needed | Migrations and seeds under `database/`, business routes and services under `server/routes/` and `server/providers/`, pages and routes under `client/pages/` and `client/routes.ts`, custom commands under `cli/commands/`, and tests under `tests/` |
| **Ejectable plugin units** | Reuse the plugin core while taking over only the specific page or route you need to customize | Files exported to `client/overrides/` and `server/overrides/` via `pnpm nocobase plugin eject`, plus settings menu composition in `client/config/settings-menu.ts` |
| **Framework and foundation plugins** | Maintained and upgraded continuously via `@nocobase/*` packages | `@nocobase/db`, `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-cli`, and plugins for authentication, authorization, users, departments, files, notifications, mail, AI, and more |

When building business features, write code in your application directories and reuse foundation services and components. Never edit `node_modules/`, and avoid rebuilding capabilities that plugins already provide.

### Three ways developers work

You can hand-write every line of code or collaborate with a local Coding Agent. Both workflows follow the exact same project contracts:

- **Hand-written application development**: Write migrations, Hono API routes, `ServiceProvider` classes, React pages, and Vitest or Playwright tests in standard directories, and validate everything with `pnpm check`.
- **Human and Agent collaboration**: Every app ships with `AGENTS.md` and `.agents/rules/` for project conventions, and installing dependencies automatically syncs official development Skills from installed plugins into `.agents/skills/`. Developers define business rules, review permission boundaries, and verify results; Coding Agents implement changes to spec and run verification checks. See [Collaborating with Agents](app/start/agent-engineering.md).
- **Reusable capabilities across apps**: When a business module or foundation extension needs to be shared across multiple applications, package it as a standalone NocoBase 3 plugin and declare its runtime entries, ejectable units, and bundled Skills in `package.json` under `nocobase`. See [When to write a plugin](plugins/start/when-to-write.md).

## Community and commercial editions

The application architecture stays identical across Community, Professional, and Enterprise editions. Commercial templates compose the open-source Community default template (`@nocobase/app-template-default`) with additional preinstalled packages:

| Edition | Template package | Added core capabilities |
| --- | --- | --- |
| **Community** | `@nocobase/app-template-default` | Complete open-source framework, standard business UI and component library, Community plugins (authentication, authorization, users, departments, files, notifications, mail, approvals, scheduler, AI, and more), and SQLite, PostgreSQL, MySQL, MariaDB, SQL Server, and Oracle drivers |
| **Professional** | `@nocobase/app-template-pro` | Everything in Community plus preinstalled lifecycle coordination (`@nocobase/app-plugin-lifecycle-coordination`), Approvals Pro (`@nocobase/app-plugin-approvals-pro`), and commercial database drivers (Dameng, KingbaseES, OceanBase) |
| **Enterprise** | `@nocobase/app-template-enterprise` | Everything in Professional plus preinstalled audit logs, Department Pro, high-availability cluster backends (Redis caching, concurrency, queue, jobs, and realtime, RabbitMQ message broker, distributed Snowflake worker IDs, cluster readiness checks), Multi-portal, Multi-app, Platform SSO, and OpenID Connect Identity Provider packages |

### Configure the commercial package registry

Before installing Professional or Enterprise templates, commercial plugins, commercial database drivers, or Multi-app and Multi-portal packages, configure your commercial package read token (typically starting with `nbr_`) in the environment where install commands run. Skip this step if valid credentials are already configured:

```bash
npm config set "@nocobase:registry" "https://pkg-v3.nocobase.com/"
npm config set "//pkg-v3.nocobase.com/:_authToken" "<read-token>"
npm whoami --registry=https://pkg-v3.nocobase.com/
```

If your license provider supplies a dedicated private registry URL, replace `https://pkg-v3.nocobase.com/` above with that URL, and replace `//pkg-v3.nocobase.com/` with the host and path without `https://` or the trailing `/`.

- **Scope to `@nocobase` only**: The commercial registry proxies public `@nocobase/*` packages as well. Do not replace the default npm registry, or third-party packages may return 404.
- **Keep credentials isolated**: These commands write to user-level `~/.npmrc` (read by both npm and pnpm). Never commit tokens into source code, documentation, or Agent chat logs, and configure remote machines or CI environments separately.
- **Verify per-package access**: `npm whoami` only verifies authentication. To confirm that your account is authorized for a specific commercial package, run `npm view <package-name> version --registry=https://pkg-v3.nocobase.com/`.

## Choose your path

### Developing apps

The complete engineering lifecycle for a single business application, from getting started to database, server, client, AI integration, delivery, and reusing built-in capabilities:

| Topic | What it covers | Key entry points |
| --- | --- | --- |
| **Getting started** | Directory boundaries, registration entry points, dev loop, end-to-end feature walkthrough, and Agent collaboration | [Project structure](app/start/project-structure.md), [Build your first feature](app/start/build-a-feature.md), [Best practices](app/start/best-practices.md), [Collaborating with Agents](app/start/agent-engineering.md) |
| **Database** | Schema migrations, Repository reads and writes, transactions, multiple connections, and dialect compatibility | [Migrations and seeds](app/database/migrations-and-seeds.md), [Querying and repositories](app/database/querying-and-repositories.md), [Transactions and concurrency](app/database/transactions-and-concurrency.md) |
| **Server** | Hono routes and validation, `ServiceProvider`, permissions and row-level data scopes, workflows, background jobs, and realtime | [HTTP routes and APIs](app/server/routes-and-apis.md), [Server services and ServiceProvider](app/server/services-and-providers.md), [Auth, permissions, and data scopes](app/server/auth-permissions-and-data-scopes.md) |
| **Client** | Pages, dedicated workspace sidebars and menu composition, shadcn components, forms, layouts, and themes | [Pages, routes, and navigation](app/client/pages-routes-and-navigation.md), [UI components and interactions](app/client/ui-components-and-interactions.md), [Data requests, forms, and state](app/client/data-requests-and-forms.md) |
| **AI and CLI** | Custom app commands, branded Application CLI clients for external tools, MCP servers, and Online Agent integration | [Application and plugin commands](app/ai-and-cli/commands.md), [Application CLI client](app/ai-and-cli/app-cli.md), [MCP integration](app/ai-and-cli/mcp.md), [Online Agent integration](app/ai-and-cli/online-agent.md) |
| **Configuration, build, and testing** | Layered configuration and secrets, logging and debugging, quality gates, production builds, template upgrades, and cluster backends | [Configuration and secrets](app/engineering/configuration-and-secrets.md), [Testing and quality checks](app/engineering/testing-and-checks.md), [Production build and template upgrades](app/engineering/build-and-upgrade.md), [Cluster and distributed backend adaptation](app/engineering/cluster-adaptation.md) |
| **Built-in capabilities** | Managing plugins, overriding plugin source (`plugin eject`), and integrating authentication, departments, permissions, files, notifications, mail, Agents, and approvals in code | [Managing plugins](app/capabilities/plugin-management.md), [Overriding plugin source](app/capabilities/plugin-eject.md), [Authentication and users](app/capabilities/authentication-and-users.md), [Departments and organization](app/capabilities/departments.md) |

### Developing plugins

Package cross-app capabilities or self-contained modules inside large systems as standard plugins:

- **Getting started and conventions**: [When to write a plugin](plugins/start/when-to-write.md), [Creating a plugin and structure](plugins/start/create-and-structure.md), [Manifest and public exports](plugins/start/manifest-and-exports.md), [Write your first plugin](plugins/start/write-your-first-plugin.md)
- **Client and server extensions**: [Pages, routes, and menus](plugins/client/pages-and-menus.md), [Database resources, migrations, and seeds](plugins/server/database-and-migrations.md), [Routes and HTTP APIs](plugins/server/routes-and-apis.md)
- **Advanced capabilities and delivery**: [Configuration and system settings](plugins/delivery/configuration-and-settings.md), [Declaring ejectable units](plugins/delivery/ejectable-units.md), [Plugin Skills and development guidance](plugins/delivery/plugin-skills.md), [Building and publishing](plugins/delivery/build-and-publish.md)

### Developing multi-app

Enterprise architecture development for multiple business entry points, main and child app separation, or SaaS multi-tenant delivery:

- **Architecture selection**: [Multi-app architecture overview](multi-app/overview.md)
- **Multi-portal**: [Quickstart and enabling in an existing app](multi-app/multi-portal/quickstart-and-setup.md), [Developing a portal](multi-app/multi-portal/develop-a-portal.md), [Portal access and isolation](multi-app/multi-portal/access-and-isolation.md)
- **Multi-app**: [Overview and quickstart](multi-app/apps/overview-and-quickstart.md), [Developing and packaging sub-apps](multi-app/apps/develop-sub-apps.md), [Platform SSO and unified access](multi-app/apps/platform-sso.md)
- **Multi-tenant**: [Multi-tenant overview](multi-app/multi-tenant/overview.md), [Developing and adapting tenant apps](multi-app/multi-tenant/develop-tenant-app.md), [Running the platform and managing nodes](multi-app/multi-tenant/platform-and-nodes.md)

### Framework and reference

Underlying mechanisms and day-to-day references shared across all three tracks:

- **Framework internals**: [Overview and runtime lifecycle](framework/overview-and-runtime.md), [Service container, tokens, and DI](framework/service-container.md), [Database engine and query syntax](framework/database-engine.md), [Background jobs, message queues, and workers](framework/background-queues-and-workers.md)
- **Reference**: [API reference and HTTP conventions](reference/api-and-http-conventions.md), [CLI reference](reference/cli.md), [Configuration reference](reference/configuration.md), [Core packages and official plugins](reference/packages-and-plugins.md)

## How Develop relates to User Guide and Studio

- **[User Guide](../manual/index.md)**: For business builders, system administrators, and operations teams. Covers preparing environments, building with natural language and Agents, configuring foundation modules in the UI, and production deployment.
- **Develop (this section)**: For developers and Coding Agents working directly in source code. Provides exact directory conventions, client, server, and database APIs, plugin specifications, multi-app architecture, and technical references. For Agent retrieval, pair this site's `/llms.txt` with `.agents/skills/` inside your application repository.
- **[Studio](../studio/index.md)**: An Agent collaboration workbench for multi-person, multi-project teams. Application code itself runs completely standalone and does not depend on Studio.

## Next steps

- Need a local project first? Follow [Create and start an app](../manual/start/create-and-start.md) to initialize and run a new application.
- Already have a local project? Read [Project structure](app/start/project-structure.md) to learn directory boundaries, registration entry points, and the local dev loop.
- Want to see a complete vertical slice right away? Jump to [Build your first feature](app/start/build-a-feature.md) to walk through migrations, APIs, permissions, pages, CLI and MCP exposure, and tests with a Customers example.
