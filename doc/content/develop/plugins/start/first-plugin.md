---
title: Write your first plugin
metaDescription: Scaffold an announcements plugin inside an existing NocoBase 3 App with @nocobase/create-plugin, then build and verify its API route, page, menu, locales, tests, registration, and production build.
---

This guide walks you through creating and implementing an "announcements" plugin inside an existing NocoBase 3 application: users open Announcements from the sidebar menu, and the page fetches items from the plugin's API. The example spans both Client and Server so you experience scaffolding, implementation, testing, registration, and full App builds end to end.

Start with a fixed announcement to keep the first pass focused on wiring. Once it runs, add database tables, permissions, and configuration using [Plugin structure](plugin-structure.md) and the extension guides.

## 1. Create the plugin scaffold and add UI components

Start with an installed and runnable App created via [Create and start an app](../../../manual/start/create-and-start.md). **Run every command below from the App root; all file paths are relative to that root.**

Use `@nocobase/create-plugin` to scaffold the plugin with explicit `--with` capabilities. Preview the plan with `--dry-run --json` first, then run without `--dry-run` to write files and install dependencies:

```bash
# Preview generated files and root workspace edits without writing
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes \
  --dry-run --json

# Create the plugin and sync dependencies
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales --with server.routes
```

The generator sets up the package automatically:

- Creates `packages/app-plugin-announcements/` (version `3.0.0-beta.0`, `private: true` for App-local plugins), derives `./client` and `./server` entries from the selected capabilities, and emits shared configs (`oxlint.config.ts`, `vitest.config.ts`, `tsconfig.json`).
- Adds the directory to `pnpm-workspace.yaml`, adds `"@nocobase/app-plugin-announcements": "workspace:*"` to the App's `package.json`, resolves compatible dependency versions from the App, and runs `pnpm install`.
- A short name like `announcements` defaults to `@nocobase/app-plugin-announcements`; pass a full scoped name (such as `@my-company/app-plugin-announcements`) to keep your organization scope (directory remains `packages/app-plugin-announcements/`). See [Plugin structure](plugin-structure.md) for all 12 capabilities and [CLI reference](../../reference/cli.md) for all generator flags.

Keep the generated `client/plugin.ts`, `server/plugin.ts`, and both `index.ts` files. Next, install the NocoBase UI Library page container and header into the plugin's own `client/components/`:

```bash
pnpm --filter @nocobase/app-plugin-announcements exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

Review the plugin's `package.json`: place runtime client packages (`react` and client helpers added by shadcn such as `cn`) in `peerDependencies` using compatible ranges, and keep server runtime packages such as `hono` in `dependencies`. Run `pnpm install` at the App root to sync the lockfile.

## 2. Add the announcements API route

Create `packages/app-plugin-announcements/shared/announcement.ts` for shared types:

```ts
export interface Announcement {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}
```

Create `packages/app-plugin-announcements/server/routes/schemas.ts` for the OpenAPI response schema:

```ts
import type { ApiSchema } from '@nocobase/app-server/router';

export const announcementSchema: ApiSchema = {
  type: 'object',
  required: ['id', 'title', 'content'],
  properties: {
    id: { type: 'string', description: 'Announcement ID.' },
    title: { type: 'string', description: 'Announcement title.' },
    content: { type: 'string', description: 'Announcement body.' },
  },
};
```

Replace the empty route list in `packages/app-plugin-announcements/server/routes/index.ts`:

```ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import type { Announcement } from '../../shared/announcement.js';
import { announcementSchema } from './schemas.js';

const announcements: Announcement[] = [
  { id: 'welcome', title: 'Welcome', content: 'Your first plugin is ready.' },
];

export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(() => {
    const router = new Hono();
    router.get(
      '/announcements',
      describeRoute({
        operationId: 'announcementsList',
        summary: 'List public announcements',
        tags: ['Announcements'],
        security: [],
        responses: { 200: listResponse(announcementSchema) },
      }),
      (context) =>
        context.json({
          data: announcements,
          meta: { total: announcements.length },
        }),
    );
    return router;
  });

const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  apiRoutes,
];
export default routes;
```

`defineApiRoutes()` mounts the router under the App's API prefix, so declare `/announcements` without the base path or `/api`. Because this sample returns fixed public items, it explicitly sets `security: []`; when converting it to internal data, enforce authentication and authorization on the server rather than relying on client page guards.

## 3. Build the announcements page

Create `packages/app-plugin-announcements/client/pages/announcements.tsx`:

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import type { Announcement } from '../../shared/announcement.js';

export default function AnnouncementsPage(): ReactElement {
  const api = useApiClient();
  const { t } = useTranslation('@nocobase/app-plugin-announcements');
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.request<{ data: Announcement[] }>({ path: 'announcements' }).then(
      ({ data }) => {
        if (active) setItems(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      {failed ? (
        <p role='alert'>{t('error')}</p>
      ) : items === null ? (
        <p role='status'>{t('loading')}</p>
      ) : items.length === 0 ? (
        <p>{t('empty')}</p>
      ) : (
        <ul className='space-y-4'>
          {items.map((item) => (
            <li key={item.id} className='rounded-lg border p-4'>
              <h2 className='font-semibold'>{item.title}</h2>
              <p className='mt-2 text-sm text-muted-foreground'>
                {item.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
```

- `useApiClient()` reuses the host App's API client; `path` is relative to the API root without hardcoding origins or `/main/api`.
- Passing the plugin package name to `useTranslation('@nocobase/app-plugin-announcements')` guarantees namespace resolution even outside the plugin's own route subtree.
- `#components/*` resolves via the plugin's own `package.json#imports`, keeping it independent of host internals.

## 4. Register the menu route and locales

Replace `packages/app-plugin-announcements/client/routes.ts`:

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'announcements',
      path: '/announcements',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title' },
      componentLoader: () => import('./pages/announcements.js'),
    },
  ]),
];
export default routes;
```

`navigation` adds a sidebar menu entry and `componentLoader` lazy-loads the page; omit the App mount prefix (such as `/main`). `auth: 'required'` requires sign-in, while `authz: 'skip'` skips separate page-permission checks for this starter example.

The scaffold generates all 12 supported locale files under `client/locales/` typed from `en-US`. Update `packages/app-plugin-announcements/client/locales/en-US.ts`:

```ts
import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'Announcements',
  loading: 'Loading announcements…',
  empty: 'No announcements yet.',
  error: 'Could not load announcements. Please refresh to try again.',
};
export type AnnouncementsResource = LocaleResource<typeof enUS>;
export default enUS;
```

Update `packages/app-plugin-announcements/client/locales/zh-CN.ts`:

```ts
import type { AnnouncementsResource } from './en-US.js';

const zhCN: AnnouncementsResource = {
  title: '公告栏',
  loading: '正在加载公告…',
  empty: '暂无公告。',
  error: '公告加载失败，请刷新页面重试。',
};
export default zhCN;
```

For this local starter, trim `packages/app-plugin-announcements/client/locales/index.ts` to the languages you translated and remove the unused files (for published plugins, complete all 12 supported languages):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};
export default locales;
```

## 5. Write tests and run plugin checks

Replace the scaffold's empty-route assertions with real behavioral tests.

Update `packages/app-plugin-announcements/tests/server/routes.test.ts`:

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { describe, expect, it } from 'vitest';

import { apiRoutes } from '../../server/routes/index.js';

describe('announcements API', () => {
  it('returns public announcements without credentials', async () => {
    const router = await apiRoutes.createRouter(undefined);
    const response = await router.request('/announcements');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          id: 'welcome',
          title: 'Welcome',
          content: 'Your first plugin is ready.',
        },
      ],
      meta: { total: 1 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Announcements', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      (await router.request('/announcements', { method: 'POST' })).status,
    ).toBe(404);
  });
});
```

Update `packages/app-plugin-announcements/tests/client/routes.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import routes from '../../client/routes.js';

describe('announcements navigation', () => {
  it('declares the page and menu', () => {
    expect(routes).toMatchObject([
      {
        parent: 'app',
        routes: [
          {
            name: 'announcements',
            path: '/announcements',
            auth: 'required',
            authz: 'skip',
            navigation: { title: 'title' },
          },
        ],
      },
    ]);
  });
});
```

Create `packages/app-plugin-announcements/tests/client/page.test.tsx` to cover loading, rendering, empty state, and failure handling:

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import announcements from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

const options = {
  plugins: [announcements()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'en-US',
};

describe('announcements page', () => {
  it('requests the API and displays announcements', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi((call) => {
        expect(call).toMatchObject({ method: 'GET', path: 'announcements' });
        return {
          data: [{ id: 'one', title: 'Test announcement', content: 'Hello!' }],
          meta: { total: 1 },
        };
      }),
    });
    expect(await screen.findByText('Test announcement')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Announcements' }),
    ).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => ({ data: [], meta: { total: 0 } })),
    });
    expect(await screen.findByText('No announcements yet.')).toBeInTheDocument();
  });

  it('shows an API failure', async () => {
    await renderWithApp(<AnnouncementsPage />, {
      ...options,
      fetch: answerApi(() => new Response(null, { status: 500 })),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load announcements',
    );
  });
});
```

Format and run the plugin's full quality gate (Oxlint, Prettier, TypeScript, Vitest, and build):

```bash
pnpm --filter @nocobase/app-plugin-announcements format
pnpm --filter @nocobase/app-plugin-announcements check
```

## 6. Register in the App and verify runtime and build

Installing a workspace dependency only makes the package resolvable; runtime loading requires explicit registration in the App. Preview first, then apply with `--no-install` since the workspace dependency is already installed:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install
```

The CLI appends the plugin to `client/plugins.ts` and `server/plugins.ts` while preserving existing entries. Start or restart the dev server:

```bash
pnpm dev
```

Sign in and open **Announcements** from the sidebar (assuming default mount path `/main`):

| Check | Expected result |
| --- | --- |
| `/main/announcements` | Renders `Welcome` and `Your first plugin is ready.` |
| `/main/api/announcements` | Returns `{ data, meta: { total: 1 } }` without credentials |
| Switch locale | Menu title and UI copy switch while server data stays intact |

Finally, verify the full application build (which compiles local workspace plugins in order and bundles them into `dist/vendor/`):

```bash
pnpm build
```

## Next steps

- Review the full directory layout, all 12 `--with` capabilities, exports, and dependency rules: [Plugin structure](plugin-structure.md)
- Add database tables, server permissions, custom configuration, or CLI commands: [Database extensions](../extensions/database.md), [Server extensions](../extensions/server.md), [Client extensions](../extensions/client.md), [Configuration extensions](../extensions/configuration.md)
- Share and version across multiple apps: [Building and publishing](../delivery/build-and-publish.md)
