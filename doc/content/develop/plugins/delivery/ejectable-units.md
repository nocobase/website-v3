---
title: Declaring ejectable units
metaDescription: Make NocoBase 3 plugin pages and API endpoints safely customizable via nocobase plugin eject using nocobase.ejectable manifests, page-kit and route-kit exports, source packaging rules, and plugins:check validation.
---

Declaring ejectable units lets a consuming application copy a single plugin page or API endpoint with `pnpm nocobase plugin eject`, edit that copy under `client/overrides/` or `server/overrides/`, and take over only that unit without forking the rest of the plugin. The remaining pages, services, schemas, and upgrades keep coming from the installed package. For application-side ejecting, status tracking, and upstream merging, see [Overriding plugin source](../../app/capabilities/plugin-eject.md).

## Why declare ejectable units

When an application overrides a plugin page or endpoint, the CLI records the upstream package name, version, file path, content SHA-256 hash, and unit names in the copied file's first-line header and updates the generated override index. For that workflow to work without breaking on plugin upgrades:

- Each unit must compile and run unchanged after being copied out of `node_modules/` into the application tree.
- Shared state, hooks, schemas, permission guards, and error mappers stay inside the plugin's public exports so ejected copies inherit bug fixes automatically.
- **Public contract**: every unit key, HTTP method and path, and public export imported by a listed file becomes part of the plugin's compatibility contract. Changing them breaks applications that ejected the unit.

`@nocobase/app-plugin-users` and `@nocobase/app-plugin-audit` serve as reference implementations of this pattern.

## Declare units in `package.json`

List every ejectable page and API route under `nocobase.ejectable` in the plugin's `package.json`:

- **`nocobase.ejectable.client`**: maps each registered Client route `name` to a package-relative source file under `client/` (`.ts`, `.tsx`, `.js`, or `.jsx`, never `.d.ts`). Client route names must match JavaScript identifiers, with hyphens also permitted. Multiple route names may point to the same file when one page handles related routes (for example, create and edit forms).
- **`nocobase.ejectable.server`**: maps each API endpoint's OpenAPI `operationId` to a package-relative source file under `server/`. Server unit names must be valid JavaScript identifiers (no hyphens), because the application's generated server overrides index imports each copy under that identifier.
- Unit names must be unique across both `client` and `server` within the same package.

```json
{
  "name": "@nocobase/app-plugin-audit",
  "nocobase": {
    "ejectable": {
      "client": {
        "auditLogs": "client/pages/audit-logs/index.tsx",
        "auditLogsList": "client/pages/audit-logs/logs.tsx",
        "auditLogDetail": "client/pages/audit-logs/detail.tsx",
        "auditLogsSettings": "client/pages/audit-logs/settings.tsx"
      },
      "server": {
        "auditListLogs": "server/routes/logs/list.ts",
        "auditGetLog": "server/routes/logs/get.ts",
        "auditGetSettings": "server/routes/settings/get.ts",
        "auditUpdateSettings": "server/routes/settings/update.ts"
      }
    }
  }
}
```

## Authoring rules for pages and API routes

`validateEjectableManifest()` inspects listed files statically with an AST parser without importing plugin code or installing dependencies. Every listed unit must satisfy four authoring rules.

### One endpoint per file on the server

Each file listed in `nocobase.ejectable.server` must default-export a `defineApiRoutes(({ container }) => new Hono()...)` contribution registering **exactly one endpoint**:

- Declare the full route path below `/api` (for example `/users` or `/users/:userId`).
- Place all middleware inline on the endpoint method call (`.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`), with sign-in and permission guards first (omitted only for intentionally public routes such as invitation lookup).
- Never call `.use()` and never register wildcards. A router-level `.onError()` handler is allowed.
- Keep `server/routes/index.ts` as a plain ordered array of route contributions, mounting fixed segments (such as `/users/options` or `/users/invitations`) before parameterized siblings (`/users/:userId`).

```ts
// server/routes/users/list.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  guardUsers,
  handleUsersApiError,
  ListUsersQuery,
  ManagedUserSchema,
  requireSignIn,
  UsersPageMeta,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

const usersListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono()
      .onError(handleUsersApiError)
      .get(
        '/users',
        requireSignIn(container, { scopedKeys: true }),
        guardUsers(container, 'view'),
        describeRoute({
          tags: ['Users'],
          summary: 'List users',
          operationId: 'usersListUsers',
          responses: {
            200: listResponse(ManagedUserSchema, UsersPageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListUsersQuery),
        async (context) => {
          const filters = context.req.valid('query');
          const page = await users.list(filters, context.get('userPolicies')[0]);
          return context.json({
            data: page.items,
            meta: { page: page.page, pageSize: page.pageSize, total: page.total },
          });
        },
      );
  });

export default usersListUsers;
```

### Composition-first pages on the client

Keep data fetching, mutation state, validation helpers, and reusable UI blocks in exported hooks and components. A listed page file should default-export a thin composition component that wires those pieces together and exposes clear extension points (for example, allowing an application to append custom table columns or pass `extraFields` and `validate` into a form hook).

### Import by package name with `page-kit` and `route-kit`

Because ejected files move into the application's directory tree, relative imports to private plugin modules break immediately:

- **No private relative imports**: import plugin internals through documented public subpaths by full package name, typically `<package>/client` or `<package>/client/page-kit` on the Client and `<package>/server/route-kit` plus `<package>/server/tokens` on the Server. Export request and response schemas as Zod objects so applications can call `.extend()`.
- **Client `#` aliases only**: Client page files may import shared UI primitives from `#components/*`, `#hooks/*`, and `#lib/*`. Server route files must never import `#` aliases (`server-package-import`), because applications define no server `#` aliases.
- If a file uses a relative import targeting one of the package's own public entry files declared in `exports`, `plugin eject` rewrites it to the package specifier during copy. Prefer importing by package name directly so plugin source and ejected copies stay identical.

### Explicit translation namespace

When a page component renders its own translated strings, always write the plugin package name explicitly in `useTranslation()`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function UsersPage() {
  const { t } = useTranslation('@nocobase/app-plugin-users');
  // ...
}
```

Once a page is copied into `client/overrides/`, it no longer inherits a default namespace from its package directory; naming the namespace explicitly keeps translations working and lets application locale checks recognize the keys. Pages that only compose components or render redirects need no `useTranslation()` call because their child components translate their own text.

## Packaging rules for source and `dist`

An ejectable plugin must ship source files for `client/` and `server/` alongside compiled `dist/` output while keeping `database/` source out of the tarball. See also [Manifest and public exports](../start/manifest-and-exports.md) and [Building and publishing](build-and-publish.md).

| Field in `package.json` | Ejectable plugin requirement |
| --- | --- |
| `files` | Include `"client"`, `"server"`, and `"dist"` (plus `"shared"`, `"locales"`, `"skills"` when used). Exclude `"!dist/client/**/*.js"` and `"!dist/client/**/*.js.map"`. **Never include `"database"` or `"CHANGELOG.md"`** |
| `exports` | Development source entries (`./server`, `./server/route-kit`, `./client`, `./client/page-kit`, `./package.json`) |
| `publishConfig.exports` | Every `./client` and `./client/*` entry keeps `types` in `./dist/client/...d.ts` and points `import` at `./client/...ts` source. Every `./server` and `./server/*` entry keeps both `types` and `import` compiled in `./dist/server/...` |
| `imports` and `publishConfig.imports` | Map `#components/*`, `#hooks/*`, and `#lib/*` to `./client/.../*.js` so plugin client source resolves identically in workspace and installed packages |

```json
{
  "files": [
    "client",
    "server",
    "shared",
    "dist",
    "!dist/client/**/*.js",
    "!dist/client/**/*.js.map",
    "README.md",
    "skills"
  ],
  "publishConfig": {
    "access": "public",
    "exports": {
      "./server": {
        "types": "./dist/server/index.d.ts",
        "import": "./dist/server/index.js"
      },
      "./server/route-kit": {
        "types": "./dist/server/route-kit.d.ts",
        "import": "./dist/server/route-kit.js"
      },
      "./client": {
        "types": "./dist/client/index.d.ts",
        "import": "./client/index.ts"
      },
      "./client/page-kit": {
        "types": "./dist/client/page-kit.d.ts",
        "import": "./client/page-kit.ts"
      },
      "./package.json": "./package.json"
    }
  }
}
```

Why `server/` source is allowed while `database/` source stays forbidden:

- The shared `pack:check` rule permits `server/` source beside `dist/` specifically when `nocobase.ejectable` is declared, because the server runtime no longer discovers files under `server/` by filesystem path and `nocobase plugin eject` (plus Agents) reads the source files there.
- Migrations and seeds still resolve by path relative to `baseDir`, and compiled database tasks rely on `.manifest.json` checksum files written by `nocobase-db-manifests`. Keeping `database/` source out of the tarball guarantees published installations always execute compiled tasks from `dist/database/`.

## Transport and dispatch exemptions

Every business page and standard `/api` endpoint should be listed in `nocobase.ejectable`. Only framework-level transport, runtime dispatch, asset serving, or authentication callback boundaries stay outside `nocobase.ejectable.server`:

- **WebSocket upgrade endpoints**: for example, `@nocobase/app-plugin-deployment`'s daemon WebSocket upgrade route (`server/routes/daemons.ts`), where the HTTP route returns `426` and the application WebSocket registry handles native upgrades.
- **Runtime API dispatchers**: for example, `@nocobase/app-plugin-multi-portal`'s `/api/portals/<key>` runtime dispatcher (`server/portal-api/dispatcher.ts`), which enforces portal access and forwards to each portal's own `definePortalApiRoutes` router.
- **Protocol callbacks and module asset servers**: native Authentication OIDC callbacks, browser SSO entry redirects (as in `@nocobase/app-plugin-platform-sso`), and prebuilt module asset routes (as in `@nocobase/app-plugin-approvals-pro`).

In NocoBase product repositories, these infrastructure contributions are explicitly enumerated as exemptions in `scripts/check-plugin-policies.mjs`; ordinary business API routes are never exempt.

## Validate with tests, `plugins:check`, and `pack:check`

### Static manifest validation and route isolation tests

Add a Vitest check using `validateEjectableManifest()` from `@nocobase/app-testing/cli`:

```ts
// tests/plugin.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

describe('ejectable manifest', () => {
  it('passes static ejectable validation', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
  });
});
```

`validateEjectableManifest()` reports problems with structured codes:

| Code | Meaning |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | Missing `nocobase.ejectable`, invalid side name, invalid or duplicate unit name, or non-source path |
| `file-missing` / `file-unreadable` | Listed file does not exist or fails syntax parsing |
| `relative-import` | Listed file imports a relative path that is not one of the package's public entry files |
| `server-package-import` | Listed server file imports a `#` alias |
| `server-use` | Listed server file calls `.use()` instead of placing middleware inline on a single endpoint |

Pair manifest validation with a standalone route test that mounts each server route file individually and verifies its anonymous response (`401` for protected endpoints, or the expected public response for intentionally public endpoints). See [Routes and HTTP APIs](../server/routes-and-apis.md).

### Repository policy and tarball checks

Before releasing, run the repository checks from the workspace root:

```bash
pnpm plugins:check
pnpm pack:check
```

- `pnpm plugins:check` runs `validateEjectableManifest()`, verifies that every registered Client page name appears in `nocobase.ejectable.client`, and confirms that every non-exempt registered API route has a source entry in `nocobase.ejectable.server`.
- `pnpm pack:check` packs the package and checks `files` hygiene (allowing `server/` source only when `nocobase.ejectable` is set, rejecting `database/` source and `CHANGELOG.md`), `exports` vs `publishConfig.exports` parity, zero unresolved `workspace:` or `catalog:` protocols, `publint`, and `@arethetypeswrong/cli`.

## Next steps

- Learn how applications copy, verify, and merge updates for ejected units in [Overriding plugin source](../../app/capabilities/plugin-eject.md).
- Review full testing and publishing gates in [Testing and verification](testing-and-verification.md) and [Building and publishing](build-and-publish.md).
