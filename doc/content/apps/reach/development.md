---
title: Development
description: NocoReach's source layout, data model, common commands, the usual places to customize, and its API document.
---

NocoReach is a complete NocoBase 3 application, with its own tables, services, APIs and pages on top of the application template. All of its source is in the [GitHub repository](https://github.com/nocobase/NocoReach), and you can add data sources, pages, rules and reports.

We recommend letting a coding agent such as Claude Code or Codex change the code. `AGENTS.md` at the repository root sets out the development conventions, and `pnpm install` also syncs NocoBase 3's development skills into `.agents/skills/`. To get the code and start it locally, see [Get started](get-started.md#run-from-the-source-code).

## Code structure

NocoReach's own code is mainly in these places:

```text
client/
  nocoreach-routes.ts          Routes and menus of the business pages
  pages/                       Business pages: insights, opportunities, tasks, data pages and settings
server/
  nocoreach/                   Business core: data sources, daily analysis, keywords, task execution and publishing
  nocoreach/demo-data/         Demo data
  providers/                   Connects the business services to NocoBase
  routes/                      HTTP APIs
  access/                      Roles, abilities, invitations and API keys
shared/                        Code shared by the client and server
  playbook-catalog.ts          Built-in playbooks
  analysis-rule-categories.ts  Categories of the analysis rules
  event-taxonomy.ts            How GA4 events are sorted into tiers
  i18n/                        Translations of the interface and AI text
database/main/migrations/      Database migrations
collectors/                    Collectors for Bilibili and Xiaohongshu
tests/                         Tests
```

The other directories follow the common structure of a NocoBase 3 application; see [Project structure](../../develop/app/start/project-structure.md).

## Data model

Business tables start with `nr` in the code and `nr_` in the database. The main ones:

| Table | What it holds |
| --- | --- |
| `nrTasks` | Tasks |
| `nrSnapshots` | Data synced from each data source, and analysis results |
| `nrSyncJobs`, `nrSyncPartitions` | Sync jobs and their progress |
| `nrKeywordRuns`, `nrKeywordCandidates` | Keyword research and its results |
| `nrPageDays` | Each page's traffic and search data by day |
| `nrProjectMembers`, `nrMemberInvitations` | Project members and invitations |
| `nrVariables` | Settings and encrypted credentials |

To change a table, add a migration and leave published ones as they are; see [Database migrations](../../develop/app/database/migrations.md). The data in these tables has its own structure and validation, so write it through a service or API rather than in the database directly.

## Common commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the server and client with hot reload; pending migrations run on start |
| `pnpm build` | Builds to `dist/` |
| `pnpm start` | Runs the build |
| `pnpm test` | Runs the tests in `tests/` |
| `pnpm typecheck` | Type-checks the client and server |
| `pnpm lint` | Lints the code |
| `pnpm check` | Runs every check, the tests and the build; suits the time before a release |
| `pnpm nocobase db apply` | Runs pending migrations and seeds without starting the application |

For everyday changes, run only the related tests, for example `pnpm exec vitest related --run server/nocoreach/signals.ts`.

## Common customizations

Many adjustments need no code: [analysis rules](daily-analysis.md), [playbooks](playbooks.md), [skills](skills.md), [project knowledge](project-knowledge.md), [roles](members-and-keys.md#custom-roles) and [publishing targets](publishing-targets.md) are all changed in the interface.

When you do need to change the code, start here:

| To | Start from |
| --- | --- |
| Add a page | Create it in `client/pages/` and declare its route and menu in `client/nocoreach-routes.ts`; see [Pages and menus](../../develop/app/client/pages-and-menus.md) |
| Add a data source | Follow an existing `*-source.ts` in `server/nocoreach/`, such as `hackernews-source.ts` |
| Add a built-in analysis rule | The signal code in `server/nocoreach/`, and `shared/analysis-rule-categories.ts` |
| Change a built-in playbook | `shared/playbook-catalog.ts` |
| Change how events are sorted into tiers | `shared/event-taxonomy.ts` |
| Add an API | `server/routes/`, checking sign-in and permissions yourself; see [Routes](../../develop/app/server/routes.md) and [Authorization](../../develop/app/server/authorization.md) |
| Change interface text | `shared/i18n/`; see [Internationalization](../../develop/app/client/i18n.md) |

For more conventions, see [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md) in the repository.

## API document

Once signed in, you can read the API document in the application:

- OpenAPI document: `<app URL>/api/swagger`
- Interactive Swagger page: `<app URL>/api/swagger/docs`, usually `http://127.0.0.1:13000/main/api/swagger/docs` in local development

Business APIs are at `/api/nocoreach/<resource>/<action>`. Requests use a signed-in session or carry an `x-api-key` header; see [Personal and organization keys](members-and-keys.md#personal-and-organization-keys).
