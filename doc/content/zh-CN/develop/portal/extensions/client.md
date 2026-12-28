---
title: 客户端扩展
metaDescription: 围绕 defineClientPlugin 组织 NocoBase 3 门户客户端入口，使用 definePortalRoutes 声明门户页面、嵌套子路由与导航，通过 PortalLayout 定制门户框架，借助 usePortalApi() 实现缓存隔离与统一访问恢复，并掌握门户页面开发约定。
---

门户挂载在独立路由 `/portals/<key>` 下并固定使用 `layout: 'none'`，不会显示宿主应用的侧边栏和顶栏。门户的客户端通过 `client/plugin.ts` 注册入口，在 `client/routes.ts` 中通过 `definePortalRoutes` 声明全部页面、导航与页面权限，在 `client/layout.tsx` 中组合 `PortalLayout` 构建门户框架，并在页面中通过 `usePortalApi()` 读写门户业务接口。目录结构见[门户结构](../start/portal-structure.md)，通用客户端插件能力见[客户端扩展](../../plugins/extensions/client.md)，服务端路由与权限模型见[服务端扩展](server.md)和[权限与边界](../permissions-and-isolation.md)。

## 门户客户端入口

门户的 `client/plugin.ts` 使用标准 `defineClientPlugin` 定义客户端插件工厂，并由 `client/index.ts` 默认导出：

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` 必须与 `package.json` 中的 `name` 一致，同时用作门户翻译命名空间与全局路由前缀。
- 除 `locales` 与 `routes` 外，门户可直接复用标准客户端插件的扩展插槽，包括客户端 `serviceProviders`、`reactProviders`、客户端配置辅助与翻译资源（详见[客户端扩展](../../plugins/extensions/client.md)、[配置扩展](configuration.md)和[多语言扩展](i18n.md)）。门户业务页面始终通过 `definePortalRoutes` 注册，而不会混入宿主应用的主侧边栏。
- 在宿主应用的 `client/plugins.ts` 中，门户必须排在 `@nocobase/app-plugin-multi-portal/client` 之后注册，确保多门户上下文与同步 Provider 先就绪。

## 用 `definePortalRoutes` 声明门户页面与导航

### 路由签名与完整示例

从 `@nocobase/app-plugin-multi-portal/client/routes` 导入 `definePortalRoutes`（该子路径同时重导出 `pageAccess`、`actionAccess`、`portalAccess`、`portalAllPagesAccess` 与 `portalSurface`），在 `client/routes.ts` 中调用 `definePortalRoutes({ manifest, layout?, routes })`：

- `manifest`：门户包的 `package.json`，用于读取门户 ID、入口路径 `/portals/<key>`、翻译命名空间和展示信息。
- `layout`（可选）：懒加载门户自定义布局组件 `() => import('./layout.js')`；省略时使用默认的侧边栏 `PortalLayout`。
- `routes`：门户页面路由表。

`definePortalRoutes` 会自动在 `/portals/<key>` 注册需登录的门户根路由（`name: 'portal'`、`auth: 'required'`、`layout: 'none'`、`authz: 'skip'`），由内置的 `PortalGate` 统一校验登录态、门户安装与启用状态、门户总开关以及当前成员是否拥有至少一个可打开的页面，通过后再渲染门户布局和匹配到的子页面。

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // 门户首页，挂载在 /portals/inventory
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // 省略 authz 时自动继承父路由的 pageAccess('materials')
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // 动作型子页面直接复用业务操作权限，不额外生成页面复选框
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // 可选参数段自动展开为 /portals/inventory/stock/:warehouse 与 /portals/inventory/stock，导航指向静态路径
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // 与 stock 共用同一个 pageAccess('stock')，在角色编辑器中合并为同一个页面复选框
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // 所有能进入该门户的成员均可打开，但仍受门户总开关约束
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

页面权限的编译规则、角色编辑器展示以及与后端操作权限的边界见[权限与边界](../permissions-and-isolation.md)。

### 启动期路由校验约束

`definePortalRoutes` 在注册路由时会严格校验每一条路由定义，不符合约束时直接抛出异常阻止启动：

| 约束维度 | 规则说明 |
| --- | --- |
| **路由名称唯一** | 同一门户内 `name` 不可重复，且必须匹配 `/^[a-z0-9][a-z0-9._-]*$/i`；`'portal'`（`PORTAL_ROOT_ROUTE`）由门户根路由保留。 |
| **首页唯一且无子路由** | 顶层最多允许声明一个 `path: ''` 首页，且首页不允许声明 `children`（子页面需使用独立相对路径）。 |
| **仅允许相对路径** | `path` 相对于 `/portals/<key>`（子路由相对于父路由），禁止以 `/` 开头，禁止包含路径穿越（`.`、`..`、`%2e`）、反斜杠 `\`、查询串 `?`（可选参数段 `:param?` 除外）、哈希 `#` 或通配符 `*`。 |
| **禁止声明托管或废弃字段** | 禁止传入 `auth`、`layout`、`parent`、`components`（由 `definePortalRoutes` 统一控制），同时禁止使用已移除的旧字段 `access` 与 `group`（统一改用 `authz: pageAccess('<key>')`）。 |
| **导航必须存在静态地址** | 声明了 `navigation` 的路由至少要有一个不含路径参数的静态 URL 形式；含可选参数段（如 `stock/:warehouse?`）的路由会自动展开多个变体，并把静态形式注册到导航。 |

### 导航生成与入口落点规则

门户页面永远不会出现在宿主应用的主侧边栏菜单中，而是只在当前门户的布局内渲染：

- **自动生成门户导航**：声明了 `navigation: { title, icon, order? }` 的路由会自动按同级 `order` 排序生成导航项，标题在当前门户的翻译命名空间下解析。含可选参数段的路由只为静态地址生成一条导航链接。
- **按权限自动隐藏**：`PortalLayout` 在渲染导航前会沿着每条路由的完整祖先链评估访问权限，当前成员无权打开的页面链接会自动隐藏（包括通过 `sidebar` 或 `topNav` 自定义传入的导航项）。
- **入口落点解析**：成员从 **我的门户**（`/portals`）或 `<PortalSwitcher />` 进入门户时，`useMyPortals()` 会按以下顺序确定打开地址：
  1. 如果成员有权打开门户首页（`/portals/<key>`），直接打开首页。
  2. 如果无权打开首页，则打开第一个有权访问的静态页面（不含必填路径参数）。
  3. 如果成员有权访问的全部页面都需要路径参数（例如仅授权了 `:id` 详情页），入口仍指向 `/portals/<key>`，但 `PortalOutlet` 会自动渲染内置引导页，提示成员通过具体记录链接进入对应页面。

> [!NOTE]
> 仅配置 `authz: 'skip'` 的页面不会单独让门户出现在 **我的门户** 列表中。成员除了持有门户总开关外，还必须至少拥有一个受权限校验（非 `skip`）的页面访问权限，门户才会对该成员开放入口。

## 用 `PortalLayout` 定制门户框架

### `PortalLayout` 属性说明

在 `client/layout.tsx` 中从 `@nocobase/app-plugin-multi-portal/client/layout` 导入 `PortalLayout` 及配套组件，通过属性即可组装侧边栏布局、顶部导航布局或自定义内容容器：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `logo` | `ReactNode` | 门户品牌标识，显示在侧边栏顶部或顶栏左侧。侧边栏折叠时仅保留前 `32px` 区域，建议将图形标记放在最左侧。 |
| `navigation` | `'sidebar' \| 'top'` | 根据路由 `navigation` 自动生成的链接放置位置，默认 `'sidebar'`；设为 `'top'` 时渲染在顶栏中。显式传入 `sidebar` 或 `topNav` 时忽略该项。 |
| `sidebar` | `readonly PortalNavItem[]` | 替换自动生成的侧边栏链接；每项为 `{ path, title, icon?, end? }`，其中 `title` 为已翻译文案，`end` 控制精确路径匹配。仍按路由权限自动过滤。 |
| `topNav` | `readonly PortalNavItem[]` | 在顶栏渲染自定义导航链接（无侧边栏），移动端自动移入抽屉。 |
| `switcher` | `ReactNode` | 通常传入 `<PortalSwitcher />`，位于侧边栏 Logo 下方或顶部导航的顶栏内；单一门户场景可直接省略。 |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | 复用宿主应用的顶栏动作，默认 `true` 显示全部；可按动作 ID 白名单 `include`、黑名单 `exclude` 筛选，或传 `false` 全部隐藏。自动遵循应用的 `headerActionOverrides` 与页面访问权限。 |
| `userMenu` | `ReactNode \| false` | 顶栏最右侧账号菜单，默认渲染 `<PortalUserMenu />`，可替换为自定义节点或传 `false` 隐藏。 |
| `children` | `ReactNode` | 替换主内容区；默认渲染 `<PortalOutlet />`。如需为门户内所有页面添加统一外层容器，可包裹 `<PortalOutlet />`。 |

### 内置响应式与运行时能力

无需额外编写样板代码，`PortalLayout` 与 `PortalGate` 已内置以下运行时能力：

- **桌面可折叠侧边栏**：桌面端侧边栏可在展开（`w-64`）与图标折叠态（`w-16`）之间切换，折叠状态按门户 ID 持久化在 `localStorage`（键名 `nocobase:portal-sidebar:collapsed:<portalId>`）并跨标签页同步。
- **移动端抽屉导航**：视口宽度 `<= 767px` 时，无论是侧边栏还是顶部导航布局，Logo、切换器与导航链接都会自动收进左侧抽屉，路由跳转后自动关闭。
- **移动端顶栏动作折叠**：手机端可见顶栏动作超过 2 个时，多余动作自动折叠到「更多」弹出菜单中，账号菜单始终固定在最右侧。
- **宿主布局能力透传**：内置包裹 `AppLayoutProviders` 与 `PageBreadcrumbProvider`，并在 `<main>` 旁渲染 `<AppAsideOutlet />`，因此宿主注册的侧边面板（如应用内 Agent 面板）可在门户内直接打开；顶栏动作通过 `useHeaderActions` 读取，同样遵循宿主应用的 `headerActionOverrides`。
- **自动翻译命名空间与语言同步**：`PortalGate` 与 `PortalLayout` 都会自动包裹 `<NamespaceScope ns={context.portal.namespace}>`，因此 `client/layout.tsx` 和门户内任意页面直接调用 `useTranslation()` 即可读取门户自己的翻译命名空间，无需重复传参（详见[多语言扩展](i18n.md)）；同时自动调用 `useSyncServerLocale()` 保持前后端语言一致。
- **统一状态与无权提示**：会话过期、门户未授权、门户停用或卸载、或无任何可打开页面时，`PortalGate` 会在整页展示统一的 `PortalNotice` 并提供重新登录、重试或返回 **我的门户** 按钮；无权访问的单个子页面或首页会在门户布局内渲染受限提示。

### 常见布局示例

顶部导航的外部客户门户（隐藏宿主顶栏动作与门户切换器）：

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

为门户内所有页面增加居中限宽内容容器（通过包裹 `<PortalOutlet />` 实现）：

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

如果只需要改变单个页面的版心宽度，直接在该页面组件内包裹容器即可，不必改动门户布局。

### 布局与门户辅助导出

除了 `PortalLayout` 与 `PortalOutlet`，多门户插件还提供以下常用组件与 Hook：

| 导出 | 导入路径 | 用途 |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page`（`/client/layout` 亦有重导出） | 轻量页面壳（`PageContainer` 与 `PageHeader`），自动读取门户元数据或命名空间中的标题与描述，适合首页或自定义信息页。 |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | 返回当前门户上下文 `{ portal, routes, Index?, landing? }`，在门户外部返回 `null`。 |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | 按当前界面语言解析门户描述符的 `{ title, description }`。 |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | 返回 `{ portals, status, retry }`，用于构建自定义门户切换器或入口卡片；`status` 取值为 `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`。 |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | 在侧边栏、抽屉或顶栏切换器插槽内返回 `{ collapsed, mobile, closeNavigation }`，外部返回 `null`。 |
| `MyPortals`、`PortalCard`、`PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | 渲染 `/portals` 我的门户页面、单张门户卡片以及带色板背景的门户图标（`size?: 'xs' \| 'sm' \| 'md'`）。 |
| `PortalHeaderActions`、`PortalUserMenu`、`PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | 可独立复用的顶栏动作区、账号菜单与门户切换器组件。 |

## 用 `usePortalApi()` 调用门户接口

### TanStack Query 调用与缓存隔离

在门户页面或布局中，从 `@nocobase/app-plugin-multi-portal/client/layout` 导入 `usePortalApi()`，配合 TanStack Query 的 `useQuery` 与 `useMutation` 读写门户业务接口（通用前端请求基础见[接口请求](../../app/client/api-requests.md)）：

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

关键行为约定：

- **上下文自动绑定与门户外部调用**：在门户的 `Layout` 与页面内部直接调用 `usePortalApi()`，自动绑定当前门户；在门户外部（例如主应用首页卡片或仪表板组件）调用时，必须显式传入门户包的 `manifest`（`usePortalApi(manifest)`），否则会直接抛出错误。
- **相对路径解析**：`api.request({ path })` 与 `api.stream({ path })` 均接收相对于 `/api/portals/<key>` 的路径，`'materials'` 与 `'/materials'` 都会规范化为 `portals/<key>/materials`（即 `/api/portals/<key>/materials`）。
- **按门户与用户隔离缓存并支持统一清理**：`api.portalQueryKey(...parts)` 生成 `['portal', key, userId, ...parts]`，确保不同门户、不同登录用户之间绝不共享缓存条目；同时同一门户的全部查询共享 `['portal', key]` 前缀，在门户触发访问失败、停用、卸载或整体退出清理时可以整组失效或移除，避免残留过期业务数据。
- **为何 `usePortalApi().repository()` 有意抛出错误**：通用数据表 CRUD 接口（`/api/<collection>/...`）并不会分发到 `/api/portals/<key>` 下，因此调用 `usePortalApi().repository(...)` 会直接抛出异常。需要直接操作受数据表权限保护的通用集合端点时，请使用 `useApiClient().repository(name)`（详见[数据仓储](../../app/database/repositories.md)和[服务端扩展](server.md)）。

### 访问失败拦截与恢复

`@nocobase/app-plugin-multi-portal/client/layout` 导出两个辅助函数，用于区分门户分发器拦截与普通页面业务错误：

- `portalAccessFailureKind(error)`：仅当 `error` 是 `ApiClientError`、错误域为 `portalCenter` 且命中分发器三个保留状态与原因码时返回对应类型，否则返回 `undefined`：
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)`：当 `portalAccessFailureKind(error) !== undefined` 时返回 `true`。

在门户内部，任意针对当前门户的 `usePortalApi()` 请求（`request` 或 `stream`）命中门户级访问失败时，外层 `PortalGate` 会卸载当前 `PortalLayout` 并以整页统一提示（`PortalNotice`）接管，同时使 `['portals']` 及当前门户查询前缀失效；原请求 Promise 仍然正常 reject 以便调用方清理局部状态。当发生以下任一事件时，提示会自动清除并重新挂载布局与页面以重新拉取数据，无需刷新浏览器：

1. 当前用户的权限版本号发生变化（例如管理员恢复授权）。
2. 其他浏览器标签页执行了门户安装、启用或卸载（通过 `BroadcastChannel` 跨标签页同步）。
3. 用户点击提示页上的 **重试** 按钮。

其余错误（包括 `400` 参数错误、`403` 单个业务动作无权、`404 INVENTORY_MATERIAL_NOT_FOUND`，以及从其他插件或外部集成透传的 `401` 错误）都不会触发整页拦截，由页面自行通过 `useToaster()` 或局部反馈处理。

## 门户页面编写约定

门户页面的表单、列表与详情 UI 沿用与主应用一致的 shadcn/ui 约定和交互规范（见[组件与 UI 规范](../../app/client/components.md)和[多语言扩展](../../plugins/extensions/i18n.md)），但在组件导入、查询状态传递和地址拼接上与主应用页面存在几项关键差异。

### 包内组件导入与样式隔离

- **组件归属门户包本身**：门户页面中的 `#components/*`、`#hooks/*`、`#lib/*` 通过门户自己的 `package.json#imports`（以及发布时的 `publishConfig.imports`）解析到当前门户包的 `client/` 目录，绝不会解析到宿主应用内部目录。目录级导入（如 `#components/data-table`）需要在 `imports` 中配置精确映射。
- **禁止导入宿主私有壳与路由文件**：不要从宿主应用导入私有布局文件或 `client/routing/` 及其关联组件（如 `back-button.tsx`、`breadcrumbs.tsx`）。门户依赖的公共客户端库应声明在 `peerDependencies` 中。
- **样式与 Tailwind 扫描**：优先复用宿主主题语义变量（如 `bg-background`、`text-foreground`、`border-border`、`bg-sidebar`）及应用已有工具类；如果门户包中使用了宿主未出现过的 Tailwind 工具类，需确认应用的 Tailwind 内容扫描路径已覆盖 `packages/app-portal-*`。

### 保留列表查询参数与返回链接

门户不维护应用级的路由历史查询缓存（`useRouteSearches()` 与 `useAncestorSearch()`），因此列表页的搜索词、筛选、排序与分页状态全部通过 URL 的 `location.search` 透传：

- **所有跳转链接透传 `location.search`**：从列表跳往详情页、抽屉、编辑页或打印页，以及这些子页面之间和返回列表的每一条链接，都应写成 `{ pathname, search: location.search }`，避免丢弃列表查询参数。
- **子页面显式渲染返回链接**：`PortalLayout` 的顶栏显示当前匹配分支最内层路由的标题（优先 `breadcrumb.title`，其次 `navigation.title`），不会渲染页面通过 `usePageBreadcrumb` 设置的面包屑。因此详情、编辑、打印等子页面应在 `PageHeader` 上方提供显式返回链接：

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

如果目标返回页面不是当前路由的直接父路由（例如从独立打印页返回详情页），将 `pathname` 写为带门户入口前缀的绝对路由路径，同样附带 `search`。

### 门户内绝对路径与文件下载地址

- **门户内绝对路由链接**：不要硬编码 `/main` 或部署子路径，通过 `usePortal()?.portal.entry` 拼接路由地址：

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // 例如 '/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **文件下载与直链地址**：不经过 `usePortalApi()` 的浏览器直链（如附件下载、图片预览）需通过 `resolveAppUrl` 拼接 `api${entry}/...`，确保在自定义部署基础路径（base path）下依然正确：

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## 相关文档

- 门户业务接口、领域服务与跨门户依赖声明：[服务端扩展](server.md)
- 门户 12 语种命名空间与宿主翻译完整性校验：[多语言扩展](i18n.md)
- 门户准入开关、角色权限配置与数据隔离边界：[权限与边界](../permissions-and-isolation.md)
- 主应用共用的 shadcn 组件约定与 NocoBase UI Library 规范：[前端组件](../../app/client/components.md)
