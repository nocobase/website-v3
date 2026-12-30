---
title: Testing
metaDescription: Write layered database, server, client, and CLI tests for NocoBase 3 plugins with @nocobase/app-testing, combining multi-dialect switching, ejectable manifest validation, and target App build verification.
---

Passing a plugin's own unit tests, registering it in an App, and confirming real user workflows work are three distinct verification layers. Advance verification layer by layer along the impact surface of your changes: run the plugin's own unit and integration tests first, then verify runtime behavior and the full build in the target App; when publishing externally, also verify the package manifest and consumer-side installation.

## Test directories and `@nocobase/app-testing` entries

Declare `@nocobase/app-testing` in the plugin's `devDependencies` and import fixtures from its `/server`, `/client`, or `/cli` subpath according to the test directory (it does not export `/database` or `/playwright`). Place test fixtures under `tests/fixtures/` and shared helpers under `tests/helpers/`, and preserve the scaffolded `vitest.config.ts` environment split (`createNodeVitestConfig()` for Node suites and `createReactVitestConfig()` for `tests/client/**/*.test.{ts,tsx}`).

| Directory | Environment and entry | Coverage |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `describeMigration()` up, down, and replay; `createDatabaseTest()` repository and seed verification |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createRouter()`, `testEjectableRoutes()`, `createAppTest()` / `createTestApp()` for APIs, services, and permissions |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` and `answerApi()` for components, locales, interactions, and request contracts |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()`, `runAppCommand()`, `bindTestAppCommand()`, and `validateEjectableManifest()` |
| Target App `tests/playwright/` | Real browser, `@playwright/test` | Real sign-in, cross-page navigation, reload, focus, and end-to-end page workflows |

Run targeted tests from the App root (run database, server, and CLI suites sequentially to avoid state interference):

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## Test production implementations directly

Tests must drive the plugin's real declarations and implementations directly rather than reimplementing simplified routes, services, or models inside test files.

### Database and multi-dialect migration tests

Use `describeMigration()` and `createDatabaseTest({ migrations })` from `@nocobase/app-testing/server` to verify against a real database instead of hard-coding SQLite connections in plugin tests:

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

By default, tests run against an isolated SQLite database. To verify target dialects such as PostgreSQL or MySQL, switch directly via the environment variable:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

For more migration and seed test patterns, see [Tables and migrations](../../app/database/migrations.md) and [Seeds and sample data](../../app/database/seeds.md).

### Server routes, permissions, and OpenAPI checks

- **Lightweight route unit tests**: call the production `apiRoutes.createRouter({ container })` directly with a real `Request` to verify parameter validation, status codes, and error responses.
- **Full application integration tests**: when authentication, permissions, transactions, or cross-plugin collaboration are involved, maintain a minimal fixture App in `tests/fixtures/app/`, register production plugins through a real `createStandaloneServer` passed to `createAppTest({ createServer: createStandaloneServer })`, sign in with `signIn()` from `@nocobase/app-plugin-authentication/testing`, and verify all three paths: **anonymous access (`401`)**, **signed-in without permission (`403`)**, and **authorized access**.
- **OpenAPI and ejectable route checks**: assert that `findUndeclaredApiRoutes()` and `findApiDocumentSchemaProblems()` return empty results in integration tests; if the plugin declares `nocobase.ejectable`, also use `validateEjectableManifest()` and `testEjectableRoutes()` to verify the manifest and per-endpoint anonymous security policies (see [Source customization](source-customization.md)).

### Client components and `answerApi()`

`renderWithApp()` mounts the real Client plugin, service container, router, and i18n runtime (no manual `MemoryRouter` wrapper is needed). Follow three practices when mocking requests:

- Match both `call.method` and the API-relative `call.path` in `answerApi()`, and return a `404` or failure response for unexpected requests.
- Keep `expect(...)` assertions outside the callback so assertion errors are not caught and converted into HTTP 500 responses.
- When testing loading states and duplicate-submission guards, suspend the request with `Promise.withResolvers<Response>()` and release it inside `act()` in `finally` instead of using a fixed `sleep`.

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('renders empty state in Chinese', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
    locale: 'zh-CN',
    fetch: answerApi((call) => {
      calls.push({ method: call.method, path: call.path });
      if (call.method === 'GET' && call.path === 'announcements') {
        return { data: [], meta: { total: 0 } };
      }
      return new Response(null, { status: 404 });
    }),
  });

  expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
});
```

### CLI command tests

Use `bindAppCommand()` / `runAppCommand()` from `@nocobase/app-testing/cli` to bind production command classes and verify `--json` output and exit codes. When a command needs to open a full database-backed App, combine `createTestAppConfig()` with `bindTestAppCommand()` (and dispose of the config directory and temporary database in `finally`). See [CLI extensions](../extensions/cli.md).

## Keep tests lean and pre-delivery checks

- **Prove behavior at the lowest-cost layer**: put copy, interactions, and empty/error/loading states in component unit tests; put validation, permissions, and data boundaries in route or application integration tests; put cross-page navigation, browser reloads, and real sign-in in the target App's Playwright tests.
- **Avoid real-time waits**: inject short values through configuration or use fake timers for polling intervals, backoff delays, and cache TTLs, and never use a timeout delay to prove something "did not happen".
- **Clean up tests when removing capabilities**: delete or update corresponding tests in the same change when removing routes, options, or exports; do not keep redundant cases for documentation wording or removed features.
- **Confirm test cases actually ran**: never treat an empty suite passing under `--passWithNoTests` as a passing test run.

Before committing or delivering, run the plugin check, authorization check, OpenAPI check, and full App build in sequence from the App root:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # When the plugin declares authorization resources and actions
pnpm nocobase openapi check         # Verify route OpenAPI declarations
pnpm build
```

| Changed surface | Additional pre-delivery verification |
| --- | --- |
| Client pages | Signed-in access, direct URLs, reload, Back/Forward navigation, light/dark themes, and language switching |
| Server APIs | Real deployment prefix, anonymous/unauthorized/authorized responses, error shapes, and `/api/swagger/docs` |
| Migrations and seeds | Fresh database install, existing-data upgrade, rollback and replay, plus compiled `dist/database/` and `.manifest.json` artifacts |
| CLI commands | Actual execution of registered dev-mode commands and the built production CLI |
| Public exports or external publishing | Verify export maps, dependency categories, and tarball contents via `pnpm pack`, and validate installation in a separate App |

> `pnpm nocobase plugin inspect` reads static registration metadata only and cannot substitute for tests or runtime verification. Next, see [Build and publish](build-and-publish.md).

## Related documentation

- Verify tarball exports and publish packages to a private registry: [Build and publish](build-and-publish.md)
- Package layout, paired exports, and dependency placement rules: [Plugin structure](../start/plugin-structure.md)
- Validate `nocobase.ejectable` manifests and ejected route compatibility: [Source customization](source-customization.md)
- Application-level Vitest and Playwright test infrastructure: [Testing](../../app/testing.md)
