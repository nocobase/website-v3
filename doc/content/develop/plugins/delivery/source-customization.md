---
title: Source customization
metaDescription: Enable safe nocobase plugin eject overrides for NocoBase 3 plugin pages and APIs using the package.json nocobase.ejectable manifest, public page-kit and route-kit exports, source packaging rules, and validateEjectableManifest() plus testEjectableRoutes() checks.
---

After a plugin declares ejectable units, a consuming application can run `pnpm nocobase plugin eject` to copy the source of a single plugin page or API endpoint into `client/overrides/` or `server/overrides/` and customize it as needed without forking the entire plugin. The plugin's remaining pages, services, data models, and future version upgrades continue to come from the installed package.

## How it works and compatibility contracts

When a consuming application runs `pnpm nocobase plugin eject <plugin> <unit>`, the CLI writes an origin header on the first line of the copied file (recording the upstream package name, version, source path, first 12 characters of the SHA-256 hash, and unit name) and regenerates `client/overrides/index.ts` or `server/overrides/index.ts`:

```bash
pnpm nocobase plugin eject <plugin> --list     # List ejectable units declared by a plugin
pnpm nocobase plugin eject <plugin> <unit>     # Eject a single page or API endpoint
pnpm nocobase plugin eject --status            # Inspect ejected copies and upstream version changes
pnpm nocobase plugin eject --check             # Verify override registration consistency
```

To ensure ejected source works out of the box in consuming applications and merges smoothly after plugin upgrades, a plugin must uphold three contracts:

- **Copy and run**: Every file in the manifest passes type-checking and runs after being copied into the application tree, without manual import path adjustments.
- **Keep shared logic in public exports**: Keep data loading, state management, Zod schemas, permission guards, and error mapping in the plugin's public subpath exports so ejected copies automatically receive bug fixes from plugin upgrades.
- **Public compatibility contract**: Unit keys in the manifest, endpoint HTTP methods and paths, and public symbols imported by unit files all belong to the public contract. Breaking them causes build or runtime failures in applications that ejected those units.

## Declare `nocobase.ejectable` in `package.json`

Declare customizable pages and API routes under `nocobase.ejectable` in the plugin's `package.json`:

- **`nocobase.ejectable.client`**: Maps each registered Client route `name` to a plugin-root-relative source path under `client/` (`.ts`, `.tsx`, `.js`, or `.jsx`, never `.d.ts`). Unit names must be valid identifiers (hyphens are allowed on the client); multiple related routes (such as create and edit pages) may point to the same source file.
- **`nocobase.ejectable.server`**: Maps each endpoint's OpenAPI `operationId` to a plugin-root-relative source path under `server/`. Unit names must be valid JavaScript identifiers (**no hyphens**), because the application's generated server overrides index imports each copy using that name as the import variable identifier.
- Within the same plugin, unit names must not collide across `client` and `server`.

```json
{
  "name": "@my-company/app-plugin-announcements",
  "nocobase": {
    "ejectable": {
      "client": {
        "announcementsList": "client/pages/announcements/list.tsx",
        "announcementDetail": "client/pages/announcements/detail.tsx"
      },
      "server": {
        "announcementsList": "server/routes/announcements/list.ts",
        "announcementsCreate": "server/routes/announcements/create.ts"
      }
    }
  }
}
```

## Authoring rules for ejectable source

`validateEjectableManifest()` statically analyzes listed files with an AST parser without executing plugin code or requiring dependencies to be installed first. Every file declared as ejectable must satisfy the following four rules.

### Server: one endpoint per file

Each file in `nocobase.ejectable.server` must default-export a `defineApiRoutes(({ container }) => new Hono()...)` contribution and **register only a single endpoint**:

- Write the full path beneath `/api` (for example, `/announcements` or `/announcements/:id`).
- Inline all middleware directly on the endpoint method call (`.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`), placing authentication and authorization guards first (except on intentionally public endpoints).
- **Never call `.use()`** and never register wildcard routes; a router-level `.onError()` handler is allowed.
- Keep `server/routes/index.ts` as an ordered array of route contributions, mounting fixed path segments (such as `/announcements/options`) before sibling parameterized paths (`/announcements/:id`).

```ts
// server/routes/announcements/list.ts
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
  AnnouncementSchema,
  guardAnnouncements,
  handleAnnouncementApiError,
  ListAnnouncementsQuery,
  requireSignIn,
} from '@my-company/app-plugin-announcements/server/route-kit';
import { announcementServiceToken } from '@my-company/app-plugin-announcements/server/tokens';

const announcementsList: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const service = container.resolve(announcementServiceToken);
    return new Hono()
      .onError(handleAnnouncementApiError)
      .get(
        '/announcements',
        requireSignIn(container, { scopedKeys: true }),
        guardAnnouncements(container, 'view'),
        describeRoute({
          tags: ['Announcements'],
          summary: 'List announcements',
          operationId: 'announcementsList',
          responses: {
            200: listResponse(AnnouncementSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListAnnouncementsQuery),
        async (context) => {
          const query = context.req.valid('query');
          const result = await service.list(query);
          return context.json({
            data: result.items,
            meta: { total: result.total },
          });
        },
      );
  });

export default announcementsList;
```

### Client: keep pages lightweight compositions

Move data fetching, form submission state, validation logic, and reusable blocks into publicly exported hooks and components. Keep the page file itself responsible only for assembling those modules and default-exporting the page component, while leaving extension points on the hooks (such as appending columns or passing `extraFields` / `validate`).

### Import by package name and reuse `page-kit` and `route-kit`

Once a file is copied into the application tree, relative paths pointing to private plugin modules break immediately:

- **No private relative imports**: Import shared capabilities from the plugin's public subpaths using the full package name (typically `<package>/client` or `<package>/client/page-kit` on the client, and `<package>/server/route-kit` plus `<package>/server/tokens` on the server). Export request and response schemas as Zod objects so applications can extend fields with `.extend()`.
- **Use `#` aliases on the client only**: Client pages may import the application's shared `#components/*`, `#hooks/*`, and `#lib/*` modules. Server route files must never import `#` aliases (validation reports `server-package-import`), because applications do not provide server-side `#` aliases.
- If a file uses a relative import targeting one of the package's own public entry files declared in `exports`, `plugin eject` automatically rewrites it to the package name during copy. Even so, write imports by package name directly so the plugin source and ejected copies stay identical.

### Declare the translation namespace explicitly

Any page component that renders its own translated strings must pass the plugin package name explicitly as the `useTranslation()` namespace:

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

Once a page is copied into the application's `client/overrides/`, its default namespace can no longer be inferred from its directory path; passing the namespace explicitly ensures translations load properly and are recognized by the application's locale checks. Pages that only compose child components or render redirects without rendering text of their own do not need to call `useTranslation()`.

### Route boundaries not suited for ejectable overrides

Business pages and standard `/api` business endpoints should all be included in `nocobase.ejectable`. Only low-level WebSocket upgrade routes, runtime dynamic dispatchers, native OAuth/OIDC protocol callbacks, and static build asset endpoints should be excluded from `nocobase.ejectable.server`.

## Packaging rules for source and `dist`

When packaging and publishing a plugin that declares `nocobase.ejectable`, ship `client/` and `server/` source alongside compiled `dist/`, while **always excluding `database/` source**:

| `package.json` field | Ejectable plugin requirement |
| --- | --- |
| `files` | Include `"client"`, `"server"`, and `"dist"` (plus `"shared"` and `"skills"` as needed), and exclude `"!dist/client/**/*.js"` and `"!dist/client/**/*.js.map"`; **always exclude `"database"` and `"CHANGELOG.md"`** |
| `exports` | Development source entries (`./server`, `./server/route-kit`, `./client`, `./client/page-kit`, `./package.json`) |
| `publishConfig.exports` | Each `./client*` entry keeps `./dist/client/...d.ts` for `types` and points `import` at `./client/...ts` source; each `./server*` entry points both `types` and `import` at compiled `./dist/server/...` output |
| `imports` and `publishConfig.imports` | Map `#components/*`, `#hooks/*`, and `#lib/*` to `./client/.../*.js` so module resolution stays consistent across workspaces and installed packages |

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

> **Why `server/` source can be shipped while `database/` source must be excluded**: The server runtime no longer scans `server/` by filesystem path, so shipped `server/` source is used only for `nocobase plugin eject` copies and does not shadow `dist/server/`. Database migrations and seeds still load by path relative to `baseDir`, so the published package must contain only compiled `dist/database/` and `.manifest.json`.

## Automated validation

Combine `validateEjectableManifest()` and `testEjectableRoutes()` in plugin tests to guard both static manifest rules and per-endpoint anonymous access safety:

```ts
// tests/server/ejectable.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { describe, expect, it } from 'vitest';
import packageMetadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/plugin.js';

describe('ejectable units', () => {
  it('passes static ejectable manifest validation', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // Mount each ejectable endpoint individually and verify anonymous requests cannot bypass auth to hit business services
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` returns the following structured error codes:

| Error code | Meaning |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | Missing `nocobase.ejectable`, invalid side group, invalid or cross-side duplicate unit name, or out-of-bounds file path |
| `file-missing` / `file-unreadable` | A listed file does not exist or has a syntax error |
| `relative-import` | A file contains a relative import that is not a public entry |
| `server-package-import` | An ejectable server file imports a `#` alias |
| `server-use` | An ejectable server file calls `.use()` instead of inlining middleware on a single endpoint |

## Related documentation

- Application-side ejecting and override rules: [Routes](../../app/server/routes.md), [Pages and menus](../../app/client/pages-and-menus.md), [CLI reference](../../reference/cli.md)
- Plugin testing and publishing: [Testing](testing.md), [Build and publish](build-and-publish.md)
