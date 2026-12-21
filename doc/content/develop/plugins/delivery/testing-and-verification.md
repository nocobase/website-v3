---
title: Testing and verification
metaDescription: Structure NocoBase 3 plugin tests with @nocobase/app-testing, run multi-dialect database integration tests via @nocobase/db-testkit, and verify manifests, ejectable units, peerDependencies, and publishable tarballs.
---

Plugin checks, App registration, and a working end-to-end user workflow prove different things. Verify every boundary affected by your change: the plugin's own unit and integration suites first, then target App behavior and builds, and finally manifest, peer dependency, and packaging checks before publication.

## Use an agent

```text
Add behavior tests for this plugin, covering success, invalid input, and access boundaries.
Use production implementations and real plugin declarations.
Distinguish component, API, database, and App checks, run plugin checks and the App build,
and report which user workflows were and were not verified.
```

## Test locations and Vitest environments

Declare `@nocobase/app-testing` in the plugin's `devDependencies` and import fixtures through its `/server`, `/client`, or `/cli` entries (it has no `/database` or `/playwright` export). Keep fixtures in `tests/fixtures/` and shared helpers in `tests/helpers/`, and preserve the scaffold's Node vs jsdom project separation in `vitest.config.ts` (`createNodeVitestConfig()` for Server, database, and CLI tests; `createReactVitestConfig()` for `tests/client/**/*.test.{ts,tsx}`).

| Directory | Environment and entry | Coverage |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `describeMigration()` apply/rollback/reapply; `createDatabaseTest()` repository and seed behavior |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createAppTest()` / `createTestApp()` and `createRouter()` for APIs, services, auth, and permissions |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` and `answerApi()` for components, locales, interactions, and request contracts |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()`, `runAppCommand()`, and `bindTestAppCommand()` for command output and errors |
| Target App `tests/playwright/` | Browser, `@playwright/test` | Real sign-in, cross-page navigation, reload, focus, and live API flows |

Run focused suites from the App or workspace root (keeping database, Server, and CLI tests sequential):

```bash
pnpm --filter <plugin-package> exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter <plugin-package> exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter <plugin-package> exec vitest run tests/client/page.test.tsx --project client
pnpm --filter <plugin-package> exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## Exercise production implementations

Always test the plugin's real declarations and implementations rather than reimplementing routes, services, or models inside test files:

- **Server routes and App fixtures**: for narrow unit checks, call `apiRoutes.createRouter({ container })` directly (see [Routes and HTTP APIs](../server/routes-and-apis.md)). For authentication, authorization, database transactions, or lifecycle tests, keep a small fixture App in `tests/fixtures/app/` with a real `createStandaloneServer` factory registering production plugins, pass it to `createAppTest({ createServer: createStandaloneServer })`, create test users through real signup APIs, and sign in via `signIn()` from `@nocobase/app-plugin-authentication/testing`. Always assert anonymous (`401`), signed-in-but-denied (`403` with `AUTHORIZATION_DENIED`), and granted requests, plus `findUndeclaredApiRoutes()` and `findApiDocumentSchemaProblems()`.
- **Client components and `answerApi()`**: `renderWithApp()` mounts the real Client plugin, services, router, and i18n runtime (never wrap it in an extra `MemoryRouter`). Match both HTTP method and API-relative path in `answerApi()`, return a non-success response for unexpected paths, keep assertions outside the handler (because handler throws become HTTP 500 responses), and control loading states with `Promise.withResolvers<Response>()` released inside `act()` in `finally` rather than fixed sleeps:

```tsx
const calls: { method: string; path: string }[] = [];
await renderWithApp(<Page />, {
  plugins: [plugin()],
  namespace: '@nocobase/app-plugin-announcements',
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
```

- **CLI commands**: bind the production command class via `bindAppCommand()` / `runAppCommand()`, or `bindTestAppCommand()` with `createTestAppConfig()` (disposed in `finally`) when the command opens a database-backed App. See [CLI extensions](cli-extensions.md) and [Pages, routes, and menus](../client/pages-and-menus.md).

## Database integration tests with `@nocobase/db-testkit`

Database and migration tests must stay portable across all supported dialects rather than hard-coding SQLite connections:

- Use `describeMigration()` and `createDatabaseTest({ migrations })` from `@nocobase/app-testing/server` (see [Database resources, migrations, and seeds](../server/database-and-migrations.md)). Both honor `NOCOBASE_TEST_DB_DIALECT`, verify physical schema and metadata, and clean up owned resources.
- In a NocoBase source workspace, `@nocobase/db-testkit` orchestrates Docker-backed database services via each dialect package's `integration-service.ts`. Run a plugin's database tests against a specific dialect with `pnpm test:db`:

```bash
pnpm test:db postgres --filter @nocobase/app-plugin-scheduler -- tests/database.test.ts
pnpm test:db mysql --filter @nocobase/app-plugin-scheduler -- tests/database.test.ts
```

- When changing shared database adapters or contracts, run dialect-specific integration suites one at a time (never run `pnpm --filter @nocobase/db test:integration`, and always include the standalone `--` before `--test-file` arguments):

```bash
pnpm --filter @nocobase/db-postgres test:integration
pnpm --filter @nocobase/db-mysql test:integration -- \
  --test-file tests/integration/schema/inspector.test.ts
```

Use `KEEP_TEST_DB=1` or `--pause-on-failure` only when debugging an interactive failure locally. Commercial dialect suites (`@nocobase/db-kingbase`, `@nocobase/db-dameng`, `@nocobase/db-oceanbase`) run in the commercial repository with the same package-scoped commands against the shared contracts from `@nocobase/db-testkit`.

## Manifest, ejectable, peer dependency, and packaging checks

In addition to unit and integration tests, NocoBase provides dedicated structural checks that catch publishing and integration defects before release.

### Manifest and ejectable verification (`plugins:check`)

In product repositories, run `pnpm plugins:check` from the repository root to verify:

- Product plugin manifests under `packages/plugins/` supply nonblank `en-US` and `zh-CN` values for `nocobase.title` and `nocobase.description`.
- Each plugin's `nocobase.edition` and `nocobase.pluginPolicy` (`preinstall-and-enable`, `preinstall-only`, `do-not-preinstall`, `deprecated`) match the generated template `dependencies`, `devDependencies`, and registration arrays (`client/plugins.ts`, `server/plugins.ts`, `cli/plugins.ts`).
- Every registered page name and API route `operationId` declared in `nocobase.ejectable` passes `validateEjectableManifest(packageDirectory)` from `@nocobase/app-testing/cli`.

For authorization declarations, also run `pnpm nocobase authorization check` in the App (or with `--dir <plugin-directory>` in a workspace). See [Manifest and public exports](../start/manifest-and-exports.md) and [Ejectable pages and API routes](ejectable-units.md).

### Peer dependency checks (`peers:check`)

Workspace links (`workspace:^`) hide duplicate-package bugs during local development that only surface after publishing when a package manager installs a second copy of an identity-sensitive runtime. Run `pnpm peers:check` (powered by `scripts/check-peer-deps.mjs`) to verify two strict rules:

- **Identity-sensitive packages must be in `peerDependencies`, never `dependencies`**: `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, and any sibling `@nocobase/app-plugin-*` package.
- **Host-only packages must not appear in any dependency field**: `hono-openapi` is owned exclusively by `@nocobase/app-server`; plugins must import `describeRoute`, `apiValidator`, and response helpers from `@nocobase/app-server/router` instead.

### Tarball and export verification (`pack:check`)

Run `pnpm pack:check` (powered by `scripts/pack-check.mjs`) or inspect `pnpm --filter <plugin> pack` output to verify publishable artifacts:

- `name`, `version`, `private` (must not be `true`), `publishConfig`, and non-empty `files` are valid.
- Zero unresolved `workspace:` or `catalog:` protocol strings remain in the packed `package.json`.
- Emitted `.js` and `.d.ts` files exist for every public export and pass package linting (`publint` and `@arethetypeswrong/cli`).
- `CHANGELOG.md` is not packed in `files` (kept in repository only).
- **No shadowed runtime source directories**: `database/` source must NEVER be published alongside `dist/` (migrations and seeds must resolve from `dist/` via `baseDir`). `server/` source is rejected alongside `dist/` unless the plugin declares `nocobase.ejectable`, in which case `server/` source is allowed for `nocobase plugin eject` while `database/` remains forbidden.

## Keep tests lean and verify before delivery

Follow these habits so suites stay fast and reliable:

- Test at the cheapest layer that proves the behavior (logic and copy in unit/component tests, APIs in router/App tests, cross-page flows and real sign-in in Playwright).
- Do not repeat expensive migrations or full App boots per case when suite scope suffices, and never use fixed sleeps to prove something did not happen.
- Delete or update tests in the same change when removing a route, option, or export; do not keep tests guarding absent features or prose wording.
- Check that suites actually executed cases rather than passing silently with zero tests (`--passWithNoTests`).

Run scoped checks from the App root before finishing:

```bash
pnpm --filter @nocobase/app-plugin-notice-api check
pnpm build
```

| Changed surface | Additional verification before delivery |
| --- | --- |
| Client pages | Signed-in navigation, direct URLs, browser reload, Back/Forward, light/dark themes, and language switching |
| Server APIs | Real App mount prefix, auth/authz (`401`/`403`/allowed), error shapes, and OpenAPI docs (`/api/swagger/docs`) |
| Migrations and seeds | Fresh install, old-data upgrade, rollback/reapply, and compiled `.manifest.json` checksums |
| CLI commands | Registered App CLI execution and built production CLI execution |
| Public exports or publication | Consumption from public entries, `pack:check` / `peers:check`, and installation in a separate App |

Report exact commands run, outcomes, and any unverified boundaries clearly. `pnpm nocobase plugin inspect` checks static registration only and never substitutes for behavioral tests. Continue with [Building and publishing](build-and-publish.md).
