---
title: Write your first portal
metaDescription: "Build an Inventory portal end to end in an existing NocoBase 3 Enterprise App: scaffold with @nocobase/create-portal, declare a business resource on the portal surface, add a guarded API route and TanStack Query page, install, authorize, and run checks."
---

This walkthrough builds an `inventory` portal from scratch inside an existing NocoBase 3 Enterprise App. You will scaffold the portal, declare a business resource on its authorization surface, add a protected API route, wire a Materials page with TanStack Query and translations, and verify installation, permissions, and static checks.

To keep the focus on portal contracts, the API returns static sample materials first. When you are ready to persist records in a database collection, continue with [Database extensions](../extensions/database.md).

## 1. Check prerequisites and scaffold the portal

Confirm that your target project is an installed NocoBase 3 Enterprise App with `@nocobase/app-plugin-multi-portal` declared in root `package.json` `dependencies` and registered in both `client/plugins.ts` and `server/plugins.ts`. If you do not have an Enterprise App ready yet, start with [Create and start an app](../../../manual/start/create-and-start.md) and the [Multi-portal guide](../../../manual/platform/multi-portal.md).

**Run all commands below from the App root; all file paths are relative to the App root.** Preview the manifest, generated files, and root edits with `--dry-run --json` first, then run without `--dry-run` to create the portal:

```bash
# Preview the plan without writing to disk
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# Create files, install dependencies, and register Client/Server entries
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

By default, `@nocobase/create-portal` automatically performs five steps:

- Scaffolds `packages/app-portal-inventory/` (`@nocobase/app-portal-inventory`) from the `minimal` template, including a starter Overview page (`client/pages/overview.tsx`), a working example route (`GET /api/portals/inventory/summary`), and the one-time installation seed `database/main/seeds/portal_inventory_installation.ts` (calling `seedPortalInstallation(context, manifest, false)` so the portal starts uninstalled).
- Adds `packages/*` to `pnpm-workspace.yaml` and `"@nocobase/app-portal-inventory": "workspace:*"` to the App's root `package.json`.
- Runs `pnpm install` in the App root.
- Runs `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json`, appending `./client` to `client/plugins.ts` and `./server` to `server/plugins.ts` (after `@nocobase/app-plugin-multi-portal`).
- Formats the generated package with `pnpm --filter @nocobase/app-portal-inventory format`.

Pass `--no-install` if you want to generate source files only and run the printed `pnpm install`, `plugin register`, and `check` commands yourself. See the [CLI reference](../../reference/cli.md) for all generator flags.

## 2. Declare a business resource on the portal surface

Edit `packages/app-portal-inventory/server/access.ts` to keep the scaffolded `PORTAL_ID` and `OVERVIEW` constants while adding `MATERIALS_RESOURCE` and `MATERIALS`:

```ts
import { actionAccess, type AccessCheck } from '@nocobase/authorization/core';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID: string = portalFromPackage(manifest).id;

export const OVERVIEW_RESOURCE = 'inventory.overview';
export const OVERVIEW: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(OVERVIEW_RESOURCE, 'view'),
};

export const MATERIALS_RESOURCE = 'inventory.materials';
export const MATERIALS: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(MATERIALS_RESOURCE, 'view'),
};
```

Next, update `packages/app-portal-inventory/server/providers/portal-provider.ts` to define `MATERIALS_RESOURCE` on `portalSurface(PORTAL_ID)` inside `boot()`:

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, OVERVIEW_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-portal-inventory';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .register({ ...portalFromPackage(manifest), defaultInstalled: false });
  }

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    const surface = portalSurface(PORTAL_ID);

    authz.resources.define({
      id: OVERVIEW_RESOURCE,
      surface,
      title: 'Overview',
      description: 'The portal summary.',
      actions: { view: { title: 'View' } },
    });

    authz.resources.define({
      id: MATERIALS_RESOURCE,
      surface,
      title: 'Materials',
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: { view: { title: 'View' } },
    });
  }
}
```

- Calling `register({ ...portalFromPackage(manifest), defaultInstalled: false })` on `portalCenterServiceToken` inside `register()` automatically registers the portal's authorization surface `portalSurface(PORTAL_ID)` (`portal:@nocobase/app-portal-inventory`).
- Every action defined on that surface automatically verifies that the portal is entitled, installed, and enabled and that the caller holds the portal master switch `portalAccess(PORTAL_ID)`, across interactive users, API keys, and agents alike.
- `usedOn` links the resource to the qualified page ID `` `portal:${PORTAL_ID}/materials` `` so the role editor's **Portals** tab surfaces missing view permissions when a role opens the page without the matching operation.

## 3. Add a protected business API route

Update `packages/app-portal-inventory/server/routes.ts` to add `GET /materials` inside `definePortalApiRoutes` (serving `/api/portals/inventory/materials`):

```ts
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import {
  MATERIALS,
  MATERIALS_RESOURCE,
  OVERVIEW,
  OVERVIEW_RESOURCE,
} from './access.js';

const summarySchema = z.object({
  portal: z.string().meta({ description: 'The portal id.' }),
});

const materialSchema = z.object({
  id: z.string().meta({ description: 'Material ID.' }),
  sku: z.string().meta({ description: 'Material SKU.' }),
  name: z.string().meta({ description: 'Material name.' }),
  quantity: z.number().int().meta({ description: 'Stock quantity.' }),
});

const sampleMaterials = [
  { id: 'mat-1', sku: 'SKU-1001', name: 'Aluminum Plate', quantity: 120 },
  { id: 'mat-2', sku: 'SKU-1002', name: 'Steel Bolt M8', quantity: 540 },
] as const;

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      return new Hono<PortalApiEnv>()
        .get(
          '/summary',
          authz.guard(OVERVIEW.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryGetSummary',
            summary: 'Get the portal summary',
            description: `Requires the ${OVERVIEW_RESOURCE} view action.`,
            responses: {
              200: dataResponse(summarySchema),
              ...apiErrorResponses,
            },
          }),
          (c) => c.json({ data: { portal: c.var.portal.id } }),
        )
        .get(
          '/materials',
          authz.guard(MATERIALS.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryListMaterials',
            summary: 'List materials',
            description: `Requires the ${MATERIALS_RESOURCE} view action.`,
            responses: {
              200: listResponse(materialSchema),
              ...apiErrorResponses,
            },
          }),
          (c) =>
            c.json({
              data: sampleMaterials,
              meta: { total: sampleMaterials.length },
            }),
        );
    },
  });

export default routes;
```

- Write paths relative to `/api/portals/inventory` (`/materials`, never `/inventory/materials` or `/api/...`).
- Before forwarding, the Multi-portal dispatcher enforces authentication (`401`), portal installation (`404`), enabled state, host entitlement, and the portal master switch (`403`), and puts the current portal descriptor in `c.var.portal`.
- Every business endpoint still guards its own business action with `authz.guard(...)` rather than checking a page grant. When reading from a database collection, apply record access through `const policy = await c.var.authz.policy(MATERIALS.view)` and `repository.withPolicy(policy)`.
- Startup validates that every `operationId` begins with the camelCase portal key followed by a capitalized verb (`inventoryListMaterials`).

## 4. Add the Materials page, route, and translations

The list on this page uses `DataTable`, the component the portal check requires for record lists. A portal imports components only from its own package, so copy `DataTable` and the components it depends on from the App:

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

The copied components are shadcn/ui source files that export variants next to components and omit explicit return types. Allow both in the portal package. Replace `packages/app-portal-inventory/oxlint.config.ts` with the following, which applies the same exceptions the App uses:

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

Then add `isolatedDeclarations` to `compilerOptions` in `packages/app-portal-inventory/tsconfig.json`, keeping the other options:

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

Next, declare the client packages that the page and these components import. In `packages/app-portal-inventory/package.json`, add `@base-ui/react`, `@tanstack/react-query`, `@tanstack/react-table`, `class-variance-authority`, `cn`, `lucide-react`, `react`, and `react-router` to `peerDependencies`, copying each version range from the App's root `package.json`. Then run `pnpm install` from the App root.

Create `packages/app-portal-inventory/client/pages/materials.tsx`, using `usePortalApi()` and `api.portalQueryKey('materials')` with TanStack Query:

```tsx
import type { ReactElement } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import {
  usePortal,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { PortalPage } from '@nocobase/app-plugin-multi-portal/client/page';
import { DataTable } from '#components/data-table/data-table';

interface Material {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
}

export default function MaterialsPage(): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-portal-inventory');
  const portal = usePortal()?.portal;
  const api = usePortalApi();

  const { data, isPending, isError } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        signal,
      }),
  });

  if (!portal) return null;

  const columns: ColumnDef<Material>[] = [
    { accessorKey: 'name', header: t('name') },
    { accessorKey: 'sku', header: t('sku') },
    {
      accessorKey: 'quantity',
      header: t('quantity'),
      cell: ({ row }) => (
        <span className='tabular-nums'>{row.original.quantity}</span>
      ),
    },
  ];

  return (
    <PortalPage portal={portal} title={t('materials')}>
      {isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('loading')}
        </p>
      ) : isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('loadFailed')}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={data.data}
          getRowId={(item) => item.id}
          pagination={false}
        />
      )}
    </PortalPage>
  );
}
```

Wire the new route in `packages/app-portal-inventory/client/routes.ts` using `definePortalRoutes` and `pageAccess('materials')`:

```ts
import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { ChartNoAxesCombined, Package } from 'lucide-react';
import {
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import manifest from '../package.json' with { type: 'json' };

const routes: AppClientRouteContribution = definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'overview', icon: ChartNoAxesCombined },
      breadcrumb: { title: 'overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'materials', icon: Package },
      breadcrumb: { title: 'materials' },
      componentLoader: () => import('./pages/materials.js'),
    },
  ],
});

export default routes;
```

Update `packages/app-portal-inventory/client/locales/index.ts` to add translations for the page title, loading states, and column headers while keeping all 12 supported locale keys registered for `locales check` (fill in the remaining locales before production release):

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const supportedLocales = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'de-DE',
  'es-ES',
  'fr-FR',
  'pt-BR',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
] as const;

const messages: Record<string, Record<string, string>> = {
  'en-US': {
    overview: 'Overview',
    addPages:
      'Add each page of this portal in client/routes.ts, starting from the matching page of the UI reference.',
    materials: 'Materials',
    loading: 'Loading materials…',
    loadFailed: 'Could not load materials. Please try again.',
    name: 'Name',
    sku: 'SKU',
    quantity: 'Quantity',
  },
  'zh-CN': {
    overview: '概览',
    addPages:
      '在 client/routes.ts 中为门户添加页面，每个页面从 UI 参考中对应类型的页面开始。',
    materials: '物料清单',
    loading: '正在加载物料…',
    loadFailed: '物料加载失败，请重试。',
    name: '名称',
    sku: 'SKU',
    quantity: '库存数量',
  },
  'ja-JP': {
    overview: '概要',
    addPages:
      'client/routes.ts でポータルのページを追加します。各ページは、UI リファレンスにある同種のページをもとに作成します。',
    materials: '資材一覧',
    loading: '資材を読み込み中…',
    loadFailed: '資材を読み込めませんでした。再試行してください。',
    name: '名称',
    sku: 'SKU',
    quantity: '在庫数',
  },
};

const locales: LocaleLoaders = Object.fromEntries(
  supportedLocales.map((locale) => [
    locale,
    async () => ({ default: messages[locale] ?? messages['en-US'] }),
  ]),
);

export default locales;
```

## 5. Install, authorize, and verify

Apply pending database tasks (so `portal_inventory_installation` records the new portal's initial uninstalled state) and start or restart the development server:

```bash
pnpm nocobase db apply
pnpm dev
```

Then verify the portal in the browser:

1. **Install the portal**: Sign in as an administrator, open **System settings › Portals**, locate **Inventory** (new portals start uninstalled), and click **Install** in its action menu.
2. **Grant role permissions**: Open **System settings › Roles & permissions**, select a role, open the **Portals** tab, and choose **Inventory**:
   - Turn on the **portal master switch**;
   - Under **Page access**, grant **Overview** and **Materials** (or toggle **All pages**);
   - Under **Business operations**, grant **Materials › View** (and **Overview › View** if calling `/summary`).
3. **Open the portal**: Enter **Inventory** from **My portals** or open `/portals/inventory`, switch to **Materials** in the portal sidebar, and confirm the list renders from `GET /api/portals/inventory/materials`.

Finally, run the portal package check, static authorization check, and full OpenAPI check from the App root (`--all` includes plugin and portal routes in the OpenAPI check):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

Passing all three checks confirms that linting, UI component rules, formatting, TypeScript declarations, build outputs, page/resource authorization bindings, and OpenAPI declarations are all valid.

## Next steps

- Review the full directory layout, `package.json` metadata rules, and dependency boundaries: [Portal structure](portal-structure.md)
- Customize portal layouts, navigation, and client `usePortalApi()` calls: [Client extensions](../extensions/client.md)
- Learn portal API conventions, error domains, and server services: [Server extensions](../extensions/server.md)
- Master the portal master switch, record policies, and API key boundaries: [Permissions and boundaries](../permissions-and-isolation.md)
