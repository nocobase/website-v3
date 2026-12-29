---
title: Testing
metaDescription: "Master NocoBase 3 quality gates (pnpm check), dual-environment Vitest setup, pnpm dev debugging and proxy modes, server and multi-dialect database tests, renderWithApp integration tests, CLI tests, and Playwright E2E."
---

Before shipping a feature, verify business logic, permission boundaries, database dialect portability, and project contracts together. NocoBase 3 integrates full static gates (`pnpm check`), CLI diagnostics, local hot-reload debugging, and layered testing with `Vitest`, `@nocobase/app-testing`, and `Playwright`.

## Quality gates and test layers

Organize tests by runtime under `tests/` rather than placing `*.test.ts` beside source files or overriding `@vitest-environment` at the top of individual files:

```text
tests/
├── database/     # Migrations, seeds, constraints, and transactions (Node)
├── server/       # HTTP routes, services, auth, authorization, and OpenAPI (Node)
├── client/       # Pages, components, client services, locale coverage, and in-process integration (application)
├── cli/          # Application CLI command tests (Node)
├── project/      # Root config, package metadata, plugin overrides, and build artifact checks (Node)
├── fixtures/     # Shared test fixtures (no test files)
├── helpers/      # Shared test helpers (no test files)
├── setup/        # Vitest environment and global setup files
└── playwright/   # Real-browser end-to-end tests (Playwright)
```

### pnpm check gates and dual-environment Vitest setup

Run `pnpm check` before committing or releasing to execute the full engineering gate in sequence:

```text
pnpm check
  = pnpm check:packages          # Validate and run check scripts across ./packages/**
  && pnpm nocobase openapi check # Validate describeRoute, schemas, and cliRoute contracts
  && pnpm lint                   # ESLint plus scripts/lint-ui.mjs UI conventions
  && pnpm format:check           # Prettier formatting check
  && pnpm typecheck              # Multi-tsconfig type checking (client, server, tests)
  && pnpm test                   # Full Vitest suite
  && pnpm build                  # Full production build and server dependency verification
```

Note that `pnpm nocobase authorization check` and `pnpm nocobase locales check` are **not** included in `pnpm check`; run them explicitly when changing permissions or locale files.

Root `vitest.config.ts` splits tests into two Vitest projects:

| Project | Glob | Runtime and concurrency |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Node runtime; test files run **in parallel** by default, with `@nocobase/app-testing` provisioning isolated temp directories and databases per test app |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | Uses custom `./tests/setup/application-environment.ts` (`name: 'application'`, `viteEnvironment: 'ssr'`, extending `jsdom`) with `setupFiles: ['./tests/setup/client-config.ts']` and `server.deps.inline`, supporting both mocked React tests and real in-process Node server integration tests |

### Diagnostic CLI checks and isolated screenshot verification

Beyond automated test suites, NocoBase 3 ships built-in CLI diagnostics and visual verification commands:

| Command | Scope and caveats |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | Checks `describeRoute()`, named schemas, and `cliRoute({ action })` on `{ runToken: [] }` routes |
| `pnpm nocobase authorization check [--dir \| --json]` | Statically verifies page access, resource definitions, presets, and route guards |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | Validates configuration schemas, environment interpolation, and optional service connectivity |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | Diagnoses drift between physical tables and `database/<conn>/collections/` metadata cache, with optional auto-fix |
| `pnpm nocobase locales check [--json]` | Compares **only** `*.ts` filenames between `client/locales/` and `server/locales/`; it does not inspect missing translation keys (key coverage is verified by `tests/client/app-locale-coverage.test.ts`) |
| `pnpm nocobase plugin eject --status \| --check` | Lists ejected plugin units and detects upstream drift |
| `pnpm nocobase commands --json` | Prints the discovered CLI command catalog and sources |
| `pnpm nocobase screenshot` | Boots a disposable isolated dev app (`NOCOBASE_DEV_ISOLATED=true`) and captures screenshots across `--widths`, `--locales`, `--themes`, `--serve`, `--setup`, `--script`, `--sample-data`, and `--guest` |

## Local dev server and debugging modes

Run `pnpm dev` (backed by `pnpm nocobase dev`) for full-stack hot reload during daily development. For server log fields and structured logging, see [Logging](server/logging.md).

### Full-stack hot reload, LAN origins, and remote proxy mode

In default full-stack mode, `pnpm dev` coordinates three components:

1. **Vite client dev server** (default `127.0.0.1:5173`): Serves HMR modules and proxies `/api` and `/ws` to the server entry.
2. **Hono connection-proxy entry** (default `127.0.0.1:13000`): Keeps a stable browser-facing port and buffers connections across backend restarts.
3. **`tsx watch` server worker** (internal port `14000`): Restarts on `server/` and `database/` changes with `APP_SHUTDOWN_TIMEOUT_MS=4000` (below `tsx watch`'s 5-second `SIGKILL` timeout) so shutdown drains cleanly.

Key runtime behaviors and debugging flags:

- **Single-instance lock**: `storage/.dev-server.lock` prevents accidentally running two dev servers against the same directory; set `NOCOBASE_DEV_ALLOW_MULTIPLE=true` to intentionally run a second instance.
- **Config-triggered restarts**: Editing `.env` or `.env.local` restarts both Vite and the server; editing `config.yml`, `package.json`, or the lockfile restarts the server only. Control collection cache refresh with `NOCOBASE_COLLECTIONS_REFRESH`.
- **Local and LAN origins**: Dev mode automatically appends `localhost` and `127.0.0.1` to `BETTER_AUTH_TRUSTED_ORIGINS`. When previewing from another LAN device, bind host addresses and explicitly set `APP_PUBLIC_ORIGIN` to avoid `403 INVALID_ORIGIN`:

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **Remote proxy mode (`PROXY_TARGET_URL`)**: Set `PROXY_TARGET_URL=https://staging.example.com` to develop the client against a remote backend. Proxy mode skips the local server and dev lock, proxies `/api` and `/ws` (including WebSockets), rewrites `Origin`, `Referer`, and cookie `Domain`/`Path`, and loads `#nocobase-runtime-config` from the remote HTML.

### Strict startup, polling watchers, and safely stopping processes

- **Strict startup (`NOCOBASE_STRICT_STARTUP=true`)**: Disables the `.env` watcher, `tsx watch`, connection proxy, and config/dependency watchers, exiting immediately (`process.exit(1)`) on startup errors — useful for CI smoke scripts.
- **Polling file watchers (`CHOKIDAR_USEPOLLING=true` or `1`)**: **Explicit opt-in only** (there is no automatic fallback) for container bind mounts or network filesystems where `inotify` fails. Tune the interval with `CHOKIDAR_INTERVAL` (default `300` ms); enabling polling automatically sets `AGENT_ANNOTATIONS_ENABLED='false'`.
- **Stopping dev processes safely**: Use `Ctrl+C` in the foreground, or send `SIGTERM` to a verified exact PID. Never run broad `pkill -f` or `killall` commands that could terminate dev servers in sibling worktrees.

## Server, database, and multi-dialect tests

`@nocobase/app-testing/server` re-exports `@nocobase/db-testing/vitest`, so server and database tests import from a single entry point.

### Using createAppTest and createDatabaseTest

- **`createAppTest()`**: Boots an isolated application (routes, auth, authorization, container, and database) and injects `fetch`, `database`, `expectCollection`, and related fixtures. Control lifecycle granularity with `scope: 'test' | 'file'`:

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('orders API', () => {
  test('rejects anonymous requests with 401', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`**: Runs database or repository tests without HTTP overhead. `isolation: 'schema'` (default) runs migrations and seeds on clean databases per test and automatically isolates `test.concurrent` cases; `isolation: 'none'` shares one `DatabaseManager` across the file. Underneath, `createTestDatabase({ template: true })` caches migrated SQLite templates to keep suites fast.

### Testing migrations, seeds, and ejected routes

- **Migration verification**: Use `describeMigration()` and `verifyMigration()` to validate `up()` / `down()` and resulting schema snapshots (see [Migrations](database/migrations.md)).
- **Test datasets**: Set `APP_TEST_DATA=quality` or `APP_TEST_DATA=perf` to load richer seed fixtures (see [Seeds](database/seeds.md)).
- **Ejected route regressions**: For plugin API routes taken over with `nocobase plugin eject`, call `requestOverriddenApiRoutesAnonymously()` to verify anonymous requests do not bypass auth and `testEjectableRoutes()` to check registration parity (see [Source customization](../plugins/delivery/source-customization.md)).

### Multi-dialect execution and capability gating

Tests built on `@nocobase/app-testing/server` or `@nocobase/db-testing` default to SQLite and switch to PostgreSQL, MySQL, or MariaDB via `NOCOBASE_TEST_DB_DIALECT` and corresponding connection environment variables.

Gate dialect-specific behavior with `testDatabaseCapabilities()` and `test.skipIf(...)` instead of hardcoding dialect names:

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('returns inserted columns via RETURNING', async () => {
  // ...
});
```

Dialect maintainers developing lower-level adapters can also use `@nocobase/db-testkit`; see [Connections and dialects](database/connections-and-dialects.md).

## Client component and CLI command tests

### Mocked and in-process real integration tests with renderWithApp

`@nocobase/app-testing/client` provides `renderWithApp()` and `answerApi()` for two modes:

1. **Mocked client tests**: Pass `fetch: answerApi(...)` to stub `/api/*` endpoints and assert form validation, `useCan()` visibility, and `toasts()`.
2. **In-process real server integration tests**: Thanks to `application-environment.ts`, pass a real `server: testApp` (from `createTestApp()`) and session `cookie` directly to `renderWithApp()` to exercise full React-to-database flows without opening a network socket or browser:

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('loads orders and displays toast feedback', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### Testing app commands with bindTestAppCommand

Place CLI tests in `tests/cli/` using `createTestAppConfig()`, `bindTestAppCommand()`, and `runAppCommand()` from `@nocobase/app-testing/cli`. `bindTestAppCommand()` already configures `configPath`, `storageDir`, and `consoleLogStream: 'stderr'` automatically — do not wire `loadRuntime()` manually. See [Writing app commands](cli/app-commands.md) for a full test example.

## Playwright end-to-end tests and common pitfalls

End-to-end browser tests live under `tests/playwright/*.test.ts` and are configured in `playwright.config.ts` (`workers: 1`, `timeout: 120_000` ms), covering full login redirects, file uploads/downloads, live WebSocket updates, and visual regressions.

Watch out for these recurring pitfalls:

- **Silent pass with `passWithNoTests`**: When `passWithNoTests: true` or `--pass-with-no-tests` is active, a typo in a test file path matches zero tests and still exits `0`. Always confirm the executed test count when targeting a single file.
- **Minimal composition guard**: `tests/server/app-server.test.ts` boots the server with minimal plugins to verify core code tolerates missing optional services such as `authorizationToken`. Guard optional container tokens with `app.container.has(token)`.
- **Project contract checks**: `tests/project/` enforces `config.example.yml`, plugin overrides, and build invariants. After editing config schemas or build scripts, run `pnpm check` or re-run `tests/project/` alongside [Build](build.md) checks.

## Related documentation

- Verify production `dist/` bundles, native dependencies, and template upgrades: [Build](build.md)
- Write reversible migration tests (`describeMigration`) and seed idempotency checks: [Database migrations](database/migrations.md), [Seeds and sample data](database/seeds.md)
- Test custom routes, authentication tiers, and permission boundaries: [Routes](server/routes.md), [Authorization](server/authorization.md)
- Plugin-specific testing practices and pre-publish verification: [Developing plugins › Testing](../plugins/delivery/testing.md)
