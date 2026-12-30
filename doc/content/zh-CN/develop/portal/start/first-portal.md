---
title: 编写第一个门户
metaDescription: 在已有 NocoBase 3 企业版应用中端到端创建一个库存管理门户（inventory），涵盖脚手架生成、门户授权面资源声明、受保护业务接口、TanStack Query 页面、安装授权与质量检查。
---

本篇在已有 NocoBase 3 企业版应用中从零实现一个“库存管理（`inventory`）”门户：使用脚手架创建门户骨架后，在门户授权面上声明物料业务资源，提供受保护的物料列表接口，再新增物料页面并接入侧栏导航与权限控制，最终完成安装、授权与全套静态检查。

为聚焦门户核心契约，本例先用静态物料数据跑通端到端链路；接入持久化数据表与仓储策略见[数据库扩展](../extensions/database.md)。

## 1. 检查前提并创建门户骨架

开始前，确认目标应用是一个已安装依赖的 NocoBase 3 企业版应用，且 `@nocobase/app-plugin-multi-portal` 已在根 `package.json` 的 `dependencies` 中声明，并同时注册在 `client/plugins.ts` 与 `server/plugins.ts` 中。尚未准备好企业版应用时，先参考[创建并启动应用](../../../manual/start/create-and-start.md)与[多门户使用指南](../../../manual/platform/multi-portal.md)。

**以下所有命令均在 App 根目录执行，文件路径均相对于 App 根目录。** 先使用 `--dry-run --json` 预览生成文件、根工程改动与 `result.nocobase` 元数据，确认无误后再去掉 `--dry-run` 正式创建：

```bash
# 预览生成计划（不写入磁盘）
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# 正式创建、安装依赖并注册双端入口
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

默认模式下，`@nocobase/create-portal` 会依次自动完成以下工作：

- 基于 `minimal` 模板在 `packages/app-portal-inventory/` 下生成 `@nocobase/app-portal-inventory` 包，包含默认首页（`client/pages/overview.tsx`）、示例接口（`GET /api/portals/inventory/summary`）以及一次性安装种子 `database/main/seeds/portal_inventory_installation.ts`（调用 `seedPortalInstallation(context, manifest, false)`，让新门户默认保持未安装状态）。
- 将 `packages/*` 写入 `pnpm-workspace.yaml`，并在 App 根 `package.json` 中添加 `"@nocobase/app-portal-inventory": "workspace:*"`。
- 在 App 根目录执行 `pnpm install`。
- 调用 `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json`，自动将 `./client` 与 `./server` 入口追加到 `client/plugins.ts` 和 `server/plugins.ts`（排在 `@nocobase/app-plugin-multi-portal` 之后）。
- 执行 `pnpm --filter @nocobase/app-portal-inventory format` 格式化生成源码。

如果希望先只生成源码、稍后手动安装与注册，可追加 `--no-install`，脚手架会打印后续需要执行的 `pnpm install`、`plugin register` 与 `check` 命令。所有选项说明见[CLI 命令参考](../../reference/cli.md)。

## 2. 在门户授权面上声明业务资源

在 `packages/app-portal-inventory/server/access.ts` 中保留脚手架生成的 `PORTAL_ID` 与 `OVERVIEW`，新增物料资源常量 `MATERIALS_RESOURCE` 与动作检查 `MATERIALS`：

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

接着更新 `packages/app-portal-inventory/server/providers/portal-provider.ts`，在 `boot()` 中把 `MATERIALS_RESOURCE` 定义到该门户的授权面 `portalSurface(PORTAL_ID)` 上：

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

- `register()` 调用 `portalCenterServiceToken` 的 `register({ ...portalFromPackage(manifest), defaultInstalled: false })` 时，会自动注册该门户的授权面 `portalSurface(PORTAL_ID)`（值为 `portal:@nocobase/app-portal-inventory`）。
- 挂载到该授权面上的所有业务动作，在被真人会话、API 密钥或 Agent 调用前，都会自动校验门户已授权、已安装、已启用且调用者持有门户总开关 `portalAccess(PORTAL_ID)`。
- `usedOn` 指向完整页面 ID `` `portal:${PORTAL_ID}/materials` ``，角色编辑器的 **多门户** 页签据此把页面权限与业务操作关联起来，并在开放页面却漏开查看权限时给出告警。

## 3. 添加受保护的门户业务接口

更新 `packages/app-portal-inventory/server/routes.ts`，在 `definePortalApiRoutes` 中补充 `GET /materials` 路由（运行时对外路径为 `/api/portals/inventory/materials`）：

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

- 路由路径相对 `/api/portals/inventory` 编写，直接写 `/materials`，不要再重复拼入 `/inventory` 或 `/api`。
- 多门户调度器会在进入路由器前校验登录状态（`401`）、门户安装状态（`404`）和门户总开关与启停状态（`403`），并将当前门户定义注入 `c.var.portal`。
- 每条业务接口仍必须通过 `authz.guard(...)` 校验自己的业务动作（切勿在接口中校验页面权限）；后续改为查询数据库表时，再通过 `const policy = await c.var.authz.policy(MATERIALS.view)` 与 `repository.withPolicy(policy)` 应用数据范围策略。
- `operationId` 必须以门户路径键的小驼峰形式开头并紧跟大写动词（本例为 `inventoryListMaterials`），启动时会做强制校验。

## 4. 添加物料页面、路由与语言资源

本页的列表使用 `DataTable`，这也是门户检查对记录列表的要求。门户只能从自己的包中导入组件，因此先从 App 复制 `DataTable` 及其依赖的组件：

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

这些组件是 shadcn/ui 源码，会在同一文件中同时导出组件和样式变体，也没有显式标注返回类型，需要在门户包中放行这两种写法。将 `packages/app-portal-inventory/oxlint.config.ts` 替换为以下内容，沿用 App 自身的例外规则：

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

再在 `packages/app-portal-inventory/tsconfig.json` 的 `compilerOptions` 中加入 `isolatedDeclarations`，其余选项保持不变：

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

接着声明页面和这些组件用到的客户端依赖：在 `packages/app-portal-inventory/package.json` 的 `peerDependencies` 中添加 `@base-ui/react`、`@tanstack/react-query`、`@tanstack/react-table`、`class-variance-authority`、`cn`、`lucide-react`、`react` 与 `react-router`，版本范围照抄 App 根 `package.json`，然后在 App 根目录运行 `pnpm install`。

新增 `packages/app-portal-inventory/client/pages/materials.tsx`，通过 `usePortalApi()` 请求门户业务接口，并用 `api.portalQueryKey('materials')` 隔离 TanStack Query 缓存键：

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

更新 `packages/app-portal-inventory/client/routes.ts`，在 `definePortalRoutes` 中注册 `materials` 页面与 `pageAccess('materials')` 页面权限：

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

更新 `packages/app-portal-inventory/client/locales/index.ts`，补充页面标题、加载状态和列标题的翻译（保留 12 种支持语言键以通过语言一致性检查，对外发布前再补齐其余语种文案）：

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

## 5. 安装、授权并运行检查

先应用数据库初始化任务（使生成的 `portal_inventory_installation` 种子写入未安装记录），再启动或重启本地开发服务：

```bash
pnpm nocobase db apply
pnpm dev
```

随后在浏览器中完成安装与授权验证：

1. **安装门户**：以管理员身份打开 **系统设置 › 门户**，找到 **库存管理**（新门户默认处于未安装状态），点击操作菜单中的 **安装**。
2. **配置角色权限**：打开 **系统设置 › 角色与权限**，选中目标角色并切换到 **多门户** 页签，选择 **库存管理**：
   - 打开 **门户总开关**；
   - 在 **页面访问** 中勾选 **概览** 与 **物料清单**（或直接勾选 **全部页面**）；
   - 在 **业务操作** 中勾选 **Materials › View**（如需访问示例接口 `/summary`，一并勾选 **Overview › View**）。
3. **验证访问**：从主菜单 **我的门户** 进入，或直接打开 `/portals/inventory`，在门户左侧切换到 **物料清单**，确认页面从 `GET /api/portals/inventory/materials` 渲染出物料条目。

最后回到 App 根目录运行包质量门禁、静态授权检查与完整 OpenAPI 检查（`--all` 用于一并覆盖插件与门户路由）：

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

三项检查全部通过，说明该门户的 Lint、UI 组件规范、格式、类型、构建、页面与资源授权绑定以及 OpenAPI 契约均满足要求。

## 下一步

- 系统掌握门户目录布局、`package.json` 元数据契约与依赖边界：[门户结构](portal-structure.md)
- 定制门户框架布局、导航菜单与客户端 `usePortalApi()` 调用：[客户端扩展](../extensions/client.md)
- 深入了解门户业务接口规范、错误域与服务端服务注册：[服务端扩展](../extensions/server.md)
- 理解门户总开关、数据范围策略与 API 密钥授权边界：[权限与边界](../permissions-and-isolation.md)
