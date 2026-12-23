---
title: Development overview
description: NocoITAM's source layout, how to develop it, common commands and the API document, and what it gets from the NocoBase 3 foundation.
---

NocoITAM is a complete NocoBase 3 application: it was generated from the NocoBase application template and has its own data model, services, APIs and pages on top of the foundation. All of its source is in the [GitHub repository](https://github.com/nocobase/NocoITAM), and you can change it directly to add fields, pages, reports or agent capabilities for your own business. To get the code and start it locally, see [Get started](get-started.md#run-from-the-source-code).

**Foundation capabilities NocoITAM uses**

General capabilities such as permissions, agents, notifications and scheduled tasks come from NocoBase 3; NocoITAM does not rebuild them. Before you change any of these parts, read the documentation of the plugin behind it.

| From NocoBase 3 | What NocoITAM uses it for |
| --- | --- |
| Application server, database layer and command line | The server, migrations and seed data, configuration, build and deployment |
| Application template and UI component library | Layout, routes, theme, the sign-in page, and the components every page uses |
| Authentication, users and API keys | Sign-in, the IT team's accounts and personal API keys |
| Authorization (permission sets, record access rules) | The two business roles, record and field permissions, page grants, and the role settings page |
| Agents plugin | Asset Steward, conversations, skills, model services, usage, and the commands NocoITAM gives agents |
| Approvals plugin | Approvals of purchase orders and disposals, and the page that manages approvals |
| Notification plugins | The inbox, other notification channels and the notification settings |
| Table settings plugin | Each person's own columns, sort and default filter on the main lists |
| Lifecycle library | The statuses and transitions of devices, purchase orders, repairs, audits and disposals |
| Scheduled tasks | The nightly MDM sync, employment status update, daily maintenance and monthly depreciation |
| File and i18n plugins | Attachments, model pictures, the documents the AI reads, and the 12 interface languages |
| Database Explorer | Read-only browsing of the application's tables |

**Develop with a coding agent**

We recommend letting a coding agent such as Claude Code or Codex change the code. `AGENTS.md` at the repository root is the development guide written for them: where code goes, how to write migrations, the rules for APIs and permissions, and what to check after a change. `.agents/rules/itam-*.md` records NocoITAM's own conventions and the decisions already made, by topic, such as devices, purchasing, MDM sync, Asset Steward and permissions; an index in `AGENTS.md` says which file to read when changing which part. `pnpm install` also syncs the NocoBase 3 development skills into `.agents/skills/`.

When you give an agent a task, just state the business goal, for example "Add an asset tag colour field to devices, and show it in the list and on the detail page." The agent follows these guides to find what to change.

**Code structure**

NocoITAM's own code lives mainly here:

```text
client/
  routes.ts                    Routes and menus of all pages
  pages/itam/                  Pages: Workbench, To decide, list and detail pages of each record type, reports, Agents, business guidance, settings
  components/itam/             NocoITAM components: page header, data table, detail page, forms, AI cards and more
  components/ui/               shadcn/ui primitives, added only with the CLI
  lib/itam/                    API calls, field metadata, formatting and more
  layouts/agent-chat.tsx       Asset Steward's conversation panel and header button
  locales/                     Interface text, one file for each of the 12 languages
server/
  providers/itam/              The business core: services for settings, numbering, history, reference data, devices, purchasing, MDM sync, background AI and more
  providers/itam/collections.ts  The tables as authorization sees them: actions, fields and cost fields
  providers/itam-agents/       How NocoITAM plugs into the Agents plugin: Asset Steward's tools, rules and skills, the background agents
  routes/itam/                 /api/itam/* APIs; http.ts holds the shared authentication and error handling
  routes/itam/agent-commands.ts  The itam commands agents call (/api/assistant/*)
  lifecycles/                  Status transition definitions of devices, purchase orders, repairs, audits and disposals
approvals/                     Approval flows of purchase orders and disposals
ai/skills/                     SKILL.md of the seven built-in method skills
database/main/migrations/      Database migrations
database/main/seeds/           Initial data: settings, categories, models, software products, locations, departments, onboarding kits and the two roles
tests/                         Logic tests, component tests and browser tests
```

These directories follow the common structure of a NocoBase 3 application; see [Project structure](../../core/developing-apps/project-structure.md). For the common way to build pages, APIs, permissions and tests, see [Application development overview](../../core/developing-apps/overview.md).

**Common commands**

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the server and client with hot reload; pending migrations run on start |
| `pnpm build` | Builds to `dist/` |
| `pnpm start` | Runs the build |
| `pnpm test` | Runs the tests in `tests/` |
| `pnpm typecheck` | Type-checks the client and server |
| `pnpm lint` | Lints the code |
| `pnpm nocobase db apply` | Runs pending migrations and seeds without a restart |
| `pnpm --silent data:reset --demo` | For local development: clears NocoITAM's data, runs the seeds again and generates demo data (without creating demo accounts) |
| `pnpm nocobase --help` | Lists all other commands |

For everyday changes, check only the affected files, for example `pnpm exec vitest run tests/logic/devices.test.ts`. `pnpm check` runs every check and the build, which suits the time before a release.

**Run the tests on PostgreSQL or MySQL**

The tests run on SQLite by default. To run the database tests on a PostgreSQL or MySQL server, set `NOCOBASE_TEST_DB_DIALECT`:

| Value | Connection read from | Each test runs in |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Its own schema |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Its own database |

For example, `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`.

**API document and API keys**

Every NocoITAM API is declared in the API document:

- OpenAPI document: `<app URL>/api/swagger`
- Interactive Swagger page: `<app URL>/api/swagger/docs`, usually `http://127.0.0.1:13000/main/api/swagger/docs` in local development

Requests can use a signed-in session or carry an `x-api-key` header. Everyone manages their own keys in **System settings › API keys**, and a key calls the API with the identity and permissions of the person who created it.

NocoITAM's APIs sit under `/api/itam/`, for example `/api/itam/devices`. On success they return `{ data }`; on failure they return the standard error structure.
