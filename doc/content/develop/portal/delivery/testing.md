---
title: Testing
metaDescription: "Write layered tests for NocoBase 3 portals: App-root checks and targeted Vitest runs, createAppTest server route, permission, and OpenAPI contract tests, database migration and installation seed tests, usePortalApi client tests, and lifecycle, persistence, and end-to-end verification checklists."
---

Passing package checks, registering a portal in the host App, and proving real end-to-end user workflows verify three separate layers. This page covers portal-specific verification: App-root check commands, server route and five-layer access-control integration tests, database migration and installation seed tests, client `usePortalApi()` and translation namespace tests, and lifecycle and end-to-end checklists. For general plugin and application test fixtures and multi-dialect tooling, see [Plugin testing](../../plugins/delivery/testing.md) and [App testing](../../app/testing.md).

## Essential check commands and targeted runs

Run these commands from the host application root to validate the portal package, authorization declarations, OpenAPI contracts, and the full production build:

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint, format:check, typecheck, test, and build
pnpm nocobase authorization check                    # validate portal and App resource/action declarations
pnpm nocobase openapi check --all                    # validate OpenAPI contracts and schemas for /api/portals/<key>/*
pnpm build                                           # verify the full production App build with all portals
```

Each command verifies a distinct layer:

- `pnpm --filter @nocobase/app-portal-<name> check`: runs lint, formatting, TypeScript type checking, unit/integration tests, and compilation (including `nocobase-db-manifests`).
- `pnpm nocobase authorization check`: verifies portal business resources declared on `portalSurface(PORTAL_ID)`, action dependencies, record access scopes, and page grants (see [Permissions and boundaries](../permissions-and-isolation.md)).
- `pnpm nocobase openapi check --all`: verifies `describeRoute` declarations, route coverage, unique camelCase `operationId` prefixes, and schema validity across all App and portal endpoints (see [Server extensions](../extensions/server.md) and [HTTP API reference](../../reference/http-api.md)).
- `pnpm build`: proves that client bundles, server exports, and database manifests package cleanly into the host App's `dist/` output.

Preserve the scaffold's Node vs jsdom project separation in `vitest.config.ts` and import fixtures from `@nocobase/app-testing` via its `/server`, `/client`, or `/cli` subpaths:

| Directory | Environment and entry | Portal test focus |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `database/main/migrations/` apply/rollback across dialects and `seedPortalInstallation` idempotency |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createAppTest()` (`scope: 'test'`) for install state, master switch, business actions, row policies, and OpenAPI |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` and `answerApi()` for `usePortalApi()`, access-failure classification, and `NamespaceScope` copy |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()` and `runAppCommand()` when the portal adds optional `./cli` commands |
| Host App `tests/playwright/` | Real browser, `@playwright/test` | Real sign-in, direct nested URLs, browser reload, base path, desktop sidebar, and mobile drawer |

Run targeted Vitest suites from the App root (keep database, server, and CLI suites sequential to avoid cross-file state interference):

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## Portal server route, permission, and OpenAPI integration tests

### Test dependencies and fixture isolation

Add the following packages to the portal package's `devDependencies` in `package.json`:

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

In `tests/server/routes.test.ts`, boot the host application's real `createStandaloneServer` factory via `createAppTest()` from `@nocobase/app-testing/server` with `scope: 'test'`. Generated portals start uninstalled; setting `scope: 'test'` provisions an isolated database per test so installing or granting a portal in one case never leaks into the next. Sign in test accounts using `signIn` and `DEFAULT_ADMIN_CREDENTIALS` from `@nocobase/app-plugin-authentication/testing`.

### Portal installation and grant helpers

Portal integration tests require two portal-specific helpers: installing the portal through the real lifecycle lock (`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`) and granting a test user `portalAccess(id)` along with any required business actions:

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry: /portals/<key>; API is /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** A generated portal starts uninstalled; install it through the real lifecycle lock. */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** Grant a user the portal's master switch plus optional business actions. */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// In tests, grant only the master switch or add specific business actions:
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> Both `request()` from `createAppTest` and `fetch()` on the client returned by `signIn()` resolve paths relative to the application's `/api` root: `${entry}/materials` requests `/api/portals/<key>/materials`, and `/swagger` fetches the live OpenAPI document.

### Mandatory test cases and OpenAPI contract assertions

Every portal's `tests/server/routes.test.ts` should cover at least these five HTTP access-control scenarios plus OpenAPI contract assertions:

| # | Scenario | Expected status and assertion |
| --- | --- | --- |
| 1 | Unauthenticated caller | `401` with `error.domain === 'portalCenter'` and `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | Signed-in caller while the portal is not installed | `404` with `error.domain === 'portalCenter'` and `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | Signed-in caller on an installed portal without the master switch | `403` with `error.domain === 'portalCenter'` and `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | Caller has the master switch but lacks the business action | `403` (blocked by `authz.guard(...)` on the route) |
| 5 | Caller has both the master switch and the business action | `200`, with returned rows constrained by the row-level policy (`withPolicy`) |
| 6 | OpenAPI route coverage and schema validity | Both `findUndeclaredApiRoutes(app)` and `findApiDocumentSchemaProblems(document)` return `[]` |

OpenAPI contract assertion example (reading the live document from `GET /swagger`):

```ts
test('declares every portal route and valid OpenAPI schemas', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## Database, client, and CLI tests

### Database migrations and installation seed

Use `describeMigration` and `createDatabaseTest` from `@nocobase/app-testing/server` against `database/main/migrations/` (and any extra named-connection directories) so migration tests remain portable instead of hard-coding SQLite connections (see [Database extensions](../extensions/database.md)):

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **Multi-dialect verification**: tests run on an isolated SQLite database by default. Before deploying to PostgreSQL or another supported dialect, switch the test dialect via environment variable:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **Verify `seedPortalInstallation` idempotency**: when replaying `database/main/seeds/portal_<id>_installation.ts` in database tests, assert that the first run inserts an initial `installed: false` row while subsequent runs never overwrite an existing `portalInstallations` row (such as `installed: true` or `enabled: false`).

### Client components, `usePortalApi()`, and translation namespace

Use `renderWithApp()` and `answerApi()` from `@nocobase/app-testing/client` to exercise the real portal client plugin, router, and i18n runtime (see [Client extensions](../extensions/client.md) and [Internationalization](../extensions/i18n.md)):

- **`usePortalApi()` paths and cache keys**: assert that requests made through `usePortalApi()` resolve to `portals/<key>/...` relative to `/api` (that is, `/api/portals/<key>/...`) and that `api.portalQueryKey(...)` produces `['portal', key, userId, ...parts]`. Because `usePortalApi()` reads the signed-in user ID, wrap standalone component tests in `<AuthenticationProvider>` and register a stub `authenticationClientToken` via `services`.
- **`isPortalAccessFailure` classification**: verify that dispatcher failures (`401 PORTAL_AUTHENTICATION_REQUIRED`, `403 PORTAL_ACCESS_DENIED`, `404 PORTAL_NOT_AVAILABLE` under `domain: 'portalCenter'`) are classified as portal access failures handled by `PortalGate`, whereas business route refusals stay inside the mounted page.
- **`NamespaceScope` translations**: components inside `PortalLayout` automatically resolve the portal namespace through `<NamespaceScope>`; when testing a component outside `PortalLayout`, pass `namespace: manifest.name` and the target `locale` to `renderWithApp()`. Keep `expect(...)` assertions outside the `answerApi()` callback so assertion errors are not turned into HTTP 500 responses.

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('calls /api/portals/<key>, applies portal namespace, and classifies access failures', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'en-US',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### CLI command tests

The `minimal` scaffold from `@nocobase/create-portal` does not generate `./cli` by default. When a portal adds CLI commands (see [CLI extensions](../extensions/cli.md)), test the production command classes under `tests/cli/` using `bindAppCommand()` and `runAppCommand()` from `@nocobase/app-testing/cli` to assert `--json` envelopes, argument validation, and exit codes—pairing them with `bindTestAppCommand()` and `createTestAppConfig()` when a command opens a database-backed App. For general fixtures across every layer, see [Plugin testing](../../plugins/delivery/testing.md) and [App testing](../../app/testing.md).

## Lifecycle, persistence, and end-to-end verification checklist

Beyond automated tests, verify real runtime behavior whenever installation lifecycle, persistence, or UI layout changes.

### Lifecycle and cross-portal dependencies

Exercise the full lifecycle flow in a disposable application (never uninstall an existing user's active portal merely to complete a checklist):

- Run install → normal access → disable or uninstall → denied business API → reinstall, confirming existing business data and settings remain intact after reinstall.
- When declaring cross-portal `dependencies` (see [Server extensions](../extensions/server.md)), confirm that installing a dependent fails before its prerequisite is installed and that an installed dependent blocks uninstalling its prerequisite.
- When acquiring timers, listeners, or persistent connections in `start(onStop)` (see [Lifecycle and host](../lifecycle-and-host.md)), confirm they release cleanly in LIFO order on uninstall and graceful server shutdown.

### Persistence and data boundaries

Run migrations and seeds against a test database—never use production data as test fixtures:

- Verify create → browser refresh → read so writes visibly survive reloads.
- Verify with an ordinary business role (never `root`) and a scoped API key that forbidden records and restricted fields cannot be read or modified (see [Permissions and boundaries](../permissions-and-isolation.md)).
- When targeting PostgreSQL or other dialects in production, re-verify migration apply/rollback and key queries against the target dialect.

### Frontend routing, layout, and styling

Verify real browser behavior for portal UI changes (see [Client extensions](../extensions/client.md)):

- **Routing and refresh**: direct URL entry on nested routes, full browser reload, and navigation between the home page and sub-pages all succeed—including when deployed under a non-root `APP_BASE_PATH`.
- **Responsive layout and navigation**: desktop collapsible sidebar and mobile drawer open and close cleanly; unauthorized menu items stay hidden and direct navigation to their URLs remains blocked.
- **Localization, switcher, and shared header**: localized titles and descriptions render properly, `<PortalSwitcher />` switches portals reliably, and shared host header actions match `headerActions` configuration.
- **Tailwind class scanning**: if new pages or components miss Tailwind styles, confirm the host App's Tailwind source scanning includes `packages/app-portal-*`.

Once tests and runtime checks pass, continue to [Build and publish](build-and-publish.md).

## Related documentation

- Build, check tarballs, publish shared portal packages, and sync portal Skills: [Build and publish](build-and-publish.md)
- Portal authorization surfaces and lifecycle state transitions under test: [Permissions and boundaries](../permissions-and-isolation.md), [Lifecycle and host](../lifecycle-and-host.md)
- General plugin testing layers and pre-delivery practices: [Developing plugins › Testing](../../plugins/delivery/testing.md)
