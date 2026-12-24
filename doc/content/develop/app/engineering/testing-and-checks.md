---
title: Testing and quality checks
metaDescription: Structure NocoBase 3 tests across database, server, client, cli, project, and playwright directories with describeMigration, createAppTest, and renderWithApp, and run pnpm check, check:packages, openapi check, authorization check, and locales check.
---

After implementing a feature, verify normal workflows, restricted permissions, error paths, and project-level contracts. NocoBase 3 pairs layered automated tests (`Vitest`, `@nocobase/app-testing`, and `Playwright`) with built-in CLI quality gates (`pnpm check`, `pnpm check:packages`, `openapi check`, `authorization check`, and `locales check`).

## Test directories and quality gates

### Test directory layout (`tests/`)

Organize test files by runtime scope under `tests/` (never place `*.test.ts` files beside source files, and do not add per-file `@vitest-environment` overrides):

```text
tests/
├── database/     # Migrations, seeds, constraints, and transactions (Node)
├── server/       # HTTP routes, services, auth, permissions, and OpenAPI (Node)
├── client/       # Pages, components, client services, and i18n (jsdom)
├── cli/          # Application CLI commands (Node)
├── project/      # Root config, package metadata, overrides, and build checks (Node)
├── fixtures/     # Shared test data and fixture apps (no test files)
├── helpers/      # Shared test helpers (no test files)
├── setup/        # Vitest setup modules
└── playwright/   # Real-browser end-to-end tests (Playwright)
```

`vitest.config.ts` splits Vitest into two projects: the React preset discovers `tests/client/**/*.test.{ts,tsx}` in jsdom, and the Node preset runs `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` sequentially. `playwright.config.ts` runs `tests/playwright/` separately against a running application.

`tests/project/` guards application-wide contracts such as `config.example.yml` consistency, plugin overrides, Tailwind sources, internal package structure, and compiled build outputs.

### Built-in quality gates and scripts

Default templates wire quality checks directly into `package.json` scripts and `pnpm nocobase`:

| Command | What it verifies |
| --- | --- |
| `pnpm check` | Full gate: `pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | Verifies every internal workspace package under `packages/**` defines a non-empty `check` script and runs `pnpm --filter './packages/**' check` |
| `pnpm nocobase openapi check` | Starts on temporary SQLite databases and checks `describeRoute()` coverage, `$ref` schemas, CLI command grouping, and built-in Agent read declarations (`--all` includes plugins) |
| `pnpm nocobase authorization check` | Statically validates authorization resource registrations, route guards, labels, and policy bindings |
| `pnpm nocobase locales check` | Verifies that client and server declare matching supported locales and consistent i18n resources |
| `pnpm lint` and `pnpm format:check` | Runs `oxlint --disable-nested-config --type-aware --deny-warnings`, UI lint rules (`scripts/lint-ui.mjs`), and Prettier checks |
| `pnpm typecheck` | Runs TypeScript 7 incremental project checks across root, Node, and server configs |
| `pnpm test`, `pnpm test:watch`, `pnpm test:coverage` | Runs Vitest suites, watch mode, and coverage reports |
| `pnpm test:e2e` | Runs Playwright browser suites against a running test instance |

During active development, scope checks to the affected files and suites (`pnpm exec vitest run <affected-files>`). Run full `pnpm check`, `pnpm nocobase authorization check`, and `pnpm nocobase locales check` when changes span boundaries or before merging.

## Testing tools and `@nocobase/app-testing` helpers

`@nocobase/app-testing` exposes three runtime-matched entry points (there is no `/database` or `/playwright` subpath; database helpers re-export from `/server`):

| Entry point | Key helpers | What they test |
| --- | --- | --- |
| `@nocobase/app-testing/server` | `createDatabaseTest()`, `createTestDatabase()`, `describeMigration()` | Isolated repositories, constraints, transactions, and migration `up` / `down` cycles |
| `@nocobase/app-testing/server` | `createAppTest()`, `createTestApp()` | Full server application in process with isolated databases, real auth, routes, and providers |
| `@nocobase/app-testing/client` | `renderWithApp()`, `answerApi()` | React components inside the real client runtime with routing, services, and real i18n |
| `@nocobase/app-testing/cli` | `bindAppCommand()`, `createTestAppConfig()`, `bindTestAppCommand()`, `runAppCommand()` | Application CLI flags, JSON envelopes, file output, and database-backed commands |

All database, server, and database-backed CLI helpers read `NOCOBASE_TEST_DB_DIALECT` (defaulting to SQLite when unset) so tests never import `@nocobase/db-*` directly or run dialect-specific SQL like `PRAGMA`:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test --project node tests/database/catalog-data.test.ts
```

## Writing tests with Vitest and `@nocobase/app-testing`

The excerpts below come from the Product Management testing example; see [Example source and setup](#example-source-and-setup) for full files.

### Database tests: `createDatabaseTest` and `describeMigration`

Use `createDatabaseTest()` when verifying repositories, constraints, or transactions without booting the full server. By default, `isolation: 'schema'` resets the schema per test case and runs the declared migrations and seeds.

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

const test = createDatabaseTest({
  migrations: [{
    packageName: metadata.name,
    directory: path.resolve(import.meta.dirname, '../../database/main/migrations'),
  }],
});

test('rolls back every product write when the transaction fails', async ({
  connection,
}) => {
  await expect(
    connection.transaction(async (transaction) => {
      await transaction.repository('catalogProducts').createOne({
        values: {
          id: 'rollback',
          name: 'Uncommitted',
          priceCents: 100,
          published: false,
        },
      });
      throw new Error('Simulated downstream failure');
    }),
  ).rejects.toThrow('Simulated downstream failure');
  expect(await connection.repository('catalogProducts').count()).toBe(0);
});
```

Use `describeMigration()` to test every migration against a real database. It applies earlier migrations, runs `up`, rolls back via `down`, and reapplies `up` (`up` assertions run twice), checking metadata and physical table agreement via `expectCollection()`:

```ts
describeMigration('202610310001_create_catalog', {
  sources: [
    {
      packageName: 'testing-acceptance',
      directory: path.resolve(
        import.meta.dirname,
        '../../database/main/migrations',
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('catalogProducts').toHaveField('published', {
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('catalogProducts').not.toExist();
    await expectCollection('catalogCategories').not.toExist();
  },
});
```

```bash
pnpm test --project node tests/database/catalog.test.ts tests/database/catalog-data.test.ts
```

Sources: [Data operation tests](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/database/catalog-data.test.ts) and [Migration tests](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/database/catalog.test.ts). Also see [Database test environment setup](https://github.com/nocobase/nocobase/blob/6cc8acf0c9062e99c759ed0a9ca1d038c4145705/packages/app/app-skills/skills/nocobase-app-development/references/testing/database/repository.md).

### Server tests: `createAppTest`, permissions, and OpenAPI assertions

`createAppTest()` starts the real server application in process with isolated database connections (`main` by default; list all owned connections in `connections`) and provides `request`, `testApp`, `app`, and `connection`. Tests in a file share one app by default; pass `scope: 'test'` for per-case isolation.

```ts
import { createAppTest } from '@nocobase/app-testing/server';
import { DEFAULT_ADMIN_CREDENTIALS, signIn } from '@nocobase/app-plugin-authentication/testing';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  server: { basePath: '/shop' },
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: {
      secret: 'catalog-test-secret-at-least-32-characters',
      trustedOrigins: ['http://localhost'],
      emailAndPassword: { disableSignUp: false },
    },
  },
});

test('creates a draft without duplicating retries', async ({ testApp, connection, request }) => {
  expect((await request('/products')).status).toBe(401);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const values = { name: 'Catalog test lamp', priceCents: 3500 };
  const operation = key();
  const created = await admin.fetch('/products', post(values, operation));
  expect(created.status).toBe(201);
  const { data } = await created.json();
  expect(data).toMatchObject({ ...values, published: false });
  const repeated = await admin.fetch('/products', post(values, operation));
  expect(repeated.headers.get('Idempotency-Replayed')).toBe('true');
  expect(await connection.repository('catalogProducts').count({
    filter: { name: values.name },
  })).toBe(1);
});
```

In the same started app, assert OpenAPI route declarations and schema integrity with `findUndeclaredApiRoutes` and `findApiDocumentSchemaProblems` from `@nocobase/app-server/router`:

```ts
import {
  apiDocsToken,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';

test('declares its routes in the API document', async ({ testApp }) => {
  expect(findUndeclaredApiRoutes(testApp.application)).toEqual([]);
  const document = await testApp.application.container
    .resolve(apiDocsToken)
    .getDocument();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

Always retain and run `tests/server/authorization-assignment-safety.test.ts` from the default template to catch unintended wildcard or `member` role grants, and test anonymous (`401`), unpermitted (`403`), restricted-scope, and permitted identities. For list and statistics endpoints, assert a fixed query-count upper bound across small and large row counts rather than wall-clock timings.

Source: [Complete server tests](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/server/catalog.test.ts).

### Client tests: `renderWithApp` and `answerApi`

Use `renderWithApp()` from `@nocobase/app-testing/client` to render components inside the real client runtime with routing, services, and real translations (never mock `@nocobase/i18n/client`, because mocked `t` functions hide missing keys and wrong namespaces). Control HTTP responses with `fetch: answerApi(handler)`:

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';

const requests = vi.fn((call: ApiCall) =>
  call.method === 'POST' && call.path === 'products'
    ? respond()
    : new Response(null, { status: 404 }),
);

await renderWithApp(<ProductForm onCreated={onCreated} />, {
  namespace: metadata.name,
  namespaces: { [metadata.name]: locales },
  locale: 'en-US',
  fetch: answerApi(requests),
});
```

Cover pending states (preventing duplicate submissions), success feedback and form resets, and failure feedback with retained input and retry.

```bash
pnpm test --project client tests/client/product-form.test.tsx
```

Source: [Complete client tests](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/client/product-form.test.tsx).

![The page after creating a product draft.](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-draft.png)

![A failed save retains input and offers a retry.](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-failure.png)

![The button is disabled while the request is pending.](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-pending.png)

### CLI tests: `bindTestAppCommand` and `runAppCommand`

Use `bindAppCommand()` + `runAppCommand()` for file/flag commands, or `createTestAppConfig()` + `bindTestAppCommand()` for database-backed commands (always calling `config.dispose()` in `finally` and setting `consoleLogStream: 'stderr'` to keep logs out of JSON stdout):

```ts
const Command = bindTestAppCommand(ExportProducts, {
  rootDir, config, id: 'app:products:export', createApp,
  loadRuntime: () => resolveStandaloneAppRuntime(runtime, {
    rootDir,
    configPath: config.path,
    consoleLogStream: 'stderr',
    env: { APP_STORAGE_DIR: path.join(config.directory, 'storage') },
  }),
});

const run = await runAppCommand(Command, ['--output', file, '--json']);
expect(run.exitCode ?? 0).toBe(0);
expect(run.json()).toMatchObject({
  ok: true,
  result: { count: 1, written: true },
});
```

```bash
pnpm test --project node tests/cli/export.test.ts
```

Sources: [Complete command tests](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/cli/export.test.ts), [Export command implementation](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/cli/commands/products/export.ts), and [file-command example](https://github.com/nocobase/nocobase/blob/6cc8acf0c9062e99c759ed0a9ca1d038c4145705/packages/app/app-skills/skills/nocobase-app-development/references/testing/cli/files.md).

## UI testing and acceptance verification

| Method | Best suited for | Output |
| --- | --- | --- |
| Playwright | Repeatable regression testing of complete browser journeys | Specs, HTML reports, and failure traces |
| Autonomous Agent verification | Interactive runtime verification of UI changes during development | Visited pages, roles, actions, fixes, and recheck evidence |
| Manual verification | Usability, domain terminology, and end-to-end business sign-off | Role scenarios, expected vs actual results, and user feedback |

### Automated browser tests with Playwright

Playwright drives a real browser against a running test instance (`pnpm exec playwright install chromium`):

```bash
APP_URL='http://<host>:13320/main' pnpm test:e2e tests/playwright/products.test.ts
pnpm test:e2e --reporter=html --trace=retain-on-failure
```

Locate elements by role, label, or accessible name, and verify persistence across `page.reload()`:

```ts
await page.getByLabel('Product name', { exact: true }).fill(name);
await page.getByLabel('Price in cents', { exact: true }).fill('2400');
await page.getByRole('button', { name: 'Create draft', exact: true }).click();
await expect(page.getByText('Draft created.', { exact: true })).toBeVisible();
await page.reload();
const row = page.getByRole('row').filter({ hasText: name });
await expect(row).toContainText('Draft');
await row.getByRole('button', { name: 'Publish', exact: true }).click();
await expect(row).toContainText('Published');
await page.reload();
await expect(row).toContainText('Published');
```

![The product remains Published after reloading.](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-published.png)

![The read-only account can view products but cannot create or publish them.](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-viewer.png)

Source: [Complete browser tests](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/playwright/products.test.ts). See [Playwright reporters](https://playwright.dev/docs/test-reporters) and [Trace Viewer](https://playwright.dev/docs/trace-viewer-intro).

### Autonomous Agent and manual verification

- **Autonomous Agent verification**: Following the [frontend workflow](https://github.com/nocobase/nocobase/blob/139e754fd526313ec36b8a31c5f99ee45a06467f/packages/app/app-skills/skills/nocobase-app-development/references/frontend/ui-workflow.md), verify runtime-visible changes in a real browser with signed-in sessions across roles, checking persistence across reload, console errors, network requests, and server logs. Report pages visited, roles used, actions taken, and any blockers explicitly.
- **Manual acceptance**: Walk through end-to-end workflows with real business roles (not only administrators), checking validation messages, cancel/back navigation, rapid clicks and slow requests, retry recovery, responsive layout, and keyboard accessibility.

## Keeping tests fast, isolated, and reliable

- **Use the cheapest layer that proves the behavior**: Put loading/error/copy/locale combinations in component tests (`renderWithApp`) and reserve Playwright for real browser navigation, focus, and cross-page persistence.
- **Migrate once when possible**: Pass `template: true` to `createTestDatabase()` when many cases need identical migrated schemas.
- **Avoid real-time sleeps**: Use configurable short intervals, fake timers (`vi.useFakeTimers()`, Playwright `page.clock`), or controlled promise gates instead of fixed delays.
- **Strict startup in automated runs**: Set `NOCOBASE_STRICT_STARTUP=true` when launching `pnpm dev` or `pnpm start` in automated verification so startup errors exit non-zero immediately instead of hiding behind watch mode.
- **Isolate auxiliary Vite caches**: Any test or helper starting an auxiliary Vite server must assign its own temporary `cacheDir` and clean it up afterward so it never corrupts a running dev server's `.vite` cache.
- **Assert behavior, not implementation details**: Delete or update obsolete tests alongside removed features instead of keeping tests for stubs or removed items.

## Example source and setup

The [product management example App](https://github.com/nocobase/docs-examples-v3/tree/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance) includes all five test scopes and setup scripts (see its [README](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/README.md)):

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 3e886903c7965530dd6ca50c7840d6ae991f2799
cd apps/testing-acceptance
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm run setup
pnpm dev
```

Open the printed URL, navigate to **Products**, and sign in with the editor or read-only account saved in `storage/demo.json`.
