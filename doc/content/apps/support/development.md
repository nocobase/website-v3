---
title: "Development overview"
description: "NocoSupport's source structure, how to develop it, common commands and the API document, and the capabilities it gets from the NocoBase 3 platform."
---

NocoSupport is a complete NocoBase 3 application: it was generated from the NocoBase application template, and on top of the platform it has its own data model, services, API and pages. All of its source code is in the [GitHub repository](https://github.com/nocobase/NocoSupport), and you can change it directly to add fields, pages, channels or Agent capabilities for your own business. To get the code and start it locally, see [Get started](get-started.md#run-from-the-source-code).

**Platform capabilities NocoSupport uses**

General capabilities such as permissions, agents, the knowledge base, notifications and scheduled jobs all come from NocoBase 3; NocoSupport does not build them again. Before you change these parts, read the documentation of the matching plugin.

| From NocoBase 3 | What NocoSupport uses it for |
| --- | --- |
| The application server, database layer and command line | The server, migrations and seed data, configuration, building and deployment |
| The application template and UI component library | Layout, routing, themes, the sign-in page, and the components every page uses |
| Authentication, users and API keys | Sign-in for your team and customers, member accounts, and the service accounts behind API access |
| Authorization (permission sets, record access rules) | The Agent and Supervisor roles, record and field permissions, page grants, and the role settings page |
| The Agents plugin | Each Agent capability on tickets, the ticket assistant, the skill library, model services and usage |
| The knowledge plugin | The help center and internal spaces, and external documents |
| The mail plugin | Sending and receiving through support mailboxes |
| The notification plugins | The Inbox and ticket push |
| The lifecycle library | The statuses and transitions of tickets and tasks |
| The approvals plugin | The approval flow, its records and its notifications |
| Scheduled jobs | Mail checks, SLA reminders, tickets waiting on the customer, external document sync, weekly insights |
| The file and i18n plugins | Attachments, and the 12 interface languages |
| The demo mode plugin | Generating, resetting and write-protecting the data of the public demo site |

**Local plugins in this repository**

`packages/` holds the local plugins that come with NocoSupport. They provide only general capabilities; the support business itself is written in the application:

| Plugin | What it does |
| --- | --- |
| `app-plugin-connections` | The Connections page and what every platform connection shares |
| `app-plugin-messaging` | What two-way messaging with chat platforms shares |
| `app-plugin-slack`, `-discord`, `-teams`, `-feishu`, `-whatsapp`, `-wechat` | Each chat platform's connection, messaging and notifications |
| `app-plugin-issue-tracking` | What following external issues shares |
| `app-plugin-github`, `-linear`, `-jira`, `-nocobase-studio` | Each issue platform's connection, reading and writing |

**Develop with a coding agent**

We recommend having a coding agent such as Claude Code or Codex change the code. `AGENTS.md` at the root of the repository is the development guide written for them: where code goes, how to write migrations, the rules for APIs and permissions, and the checks to run after a change. `.agents/rules/` records NocoSupport's own conventions and decisions by topic, such as ticket handling, Agent runs, channels, external issues, lifecycles and demo data, and `AGENTS.md` has an index saying which file to read when changing which part. `pnpm install` also syncs NocoBase 3's development skills into `.agents/skills/`.

When you hand a request to the agent, just state the business goal clearly, for example "Add an 'Affected version' field to tickets, show it on the ticket page and in the list, and have triage take it into account." The agent follows these guides to find what to change.

**Code structure**

NocoSupport's own code is mainly in these places:

```text
client/
  routes.ts                    Routes and menus of every page
  pages/support/               Business pages: tickets, customers, tasks, approvals, channels, knowledge, insights, Agent, settings
  pages/portal/                The customer portal
  pages/help/                  The public help center
  components/                  The application's components; components/ui/ holds shadcn/ui primitives, added only with the CLI
  locales/                     Interface text, one file for each of the 12 languages
server/
  support/                     The business core: tickets, SLA, assignment, channels, the portal, reports, demo data and more
  providers/support*.ts        Services and their lifecycle, and what connects to each plugin
  providers/support-agents/    The Agent's capabilities: triage, finding the same problem, investigation, summaries, drafts, auto-reply, translation, insights, the ticket assistant
  routes/support/              Business endpoints under /api; integration.ts is the API for customer systems
  lifecycles/                  Status transition definitions for tickets and tasks
approvals/support-request/     The approval flow: fields, steps, permissions and what happens after a decision
ai/skills/                     SKILL.md of the built-in skills
ai/evals/                      The eval set of each skill
cli/commands/                  Commands the application owns: evaluations and demo replay
database/main/migrations/      Database migrations
database/main/seeds/           Initial data: ticket statuses, services, roles and permissions, and more
packages/                      Local plugins
tests/                         Logic tests, component tests and browser tests
```

These folders are the general structure of a NocoBase 3 application; see [Project structure](../../core/developing-apps/project-structure.md). For the general way to write pages, APIs, permissions and tests, see [Application development overview](../../core/developing-apps/overview.md).

**Common commands**

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the server and client with hot reload; runs pending migrations on start |
| `pnpm build` | Builds into `dist/`; `--tar` also packs a tarball for deployment |
| `pnpm start` | Runs the build |
| `pnpm test` | Runs the tests in `tests/` |
| `pnpm typecheck` | Type-checks the client and server |
| `pnpm lint` | Lints the code |
| `pnpm nocobase db apply` | Runs pending migrations and seed data without restarting |
| `pnpm nocobase db sample` | Adds the demo data to an existing system |
| `pnpm nocobase app eval-triage --runs 3` | Runs a skill's evaluation (calls the real model); see [Evaluations](evaluations.md) |
| `pnpm nocobase --help` | Lists every other command |

For everyday changes, check only the affected files, for example `pnpm exec vitest run tests/server/support-github.test.ts`. `pnpm check` runs every check and the build, and suits the time before a release.

**Run the tests on PostgreSQL or MySQL**

Tests run on SQLite by default, and the server tests pass on all three databases. To run the database tests on a PostgreSQL or MySQL server, set `NOCOBASE_TEST_DB_DIALECT` to `postgres` or `mysql`. The connection is read from `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE`, or from `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER` and `MYSQL_ADMIN_PASSWORD`.

**API document and API keys**

Every NocoSupport endpoint is declared in the API document:

- The OpenAPI document: `<application address>/api/swagger`
- The interactive Swagger page: `<application address>/api/swagger/docs`, usually `http://127.0.0.1:13000/main/api/swagger/docs` in local development

Requests can use a signed-in session, or carry `x-api-key` in the request header. Each person manages their own keys in **System settings › API keys**, and a key calls the API with its creator's identity and permissions. The API for customer systems is a separate one; see [API access](api.md).

A success returns `{ data }`, and an error returns a uniform error structure.
