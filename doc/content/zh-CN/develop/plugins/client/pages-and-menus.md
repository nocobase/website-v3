---
title: 页面、路由与菜单
metaDescription: 在 NocoBase 3 插件中贡献业务页面、系统与个人设置页、工作区独立侧边栏、菜单角标以及可弹出客户端页面。
---

插件通过 `client/routes.ts` 中的静态路由声明向应用贡献页面，应用的导航菜单与面包屑也由这些声明驱动。`client/plugin.ts` 汇总路由声明，App 注册插件的客户端工厂后即可加载。

本篇先实现一个带多视图子页面的“帮助中心”插件，随后介绍系统与个人设置菜单归属、工作区独立侧边栏、导航角标、顶栏动作、页面覆盖以及可弹出页面规则。单页面与接口对接见[编写第一个插件](../start/write-your-first-plugin.md)；组件与表单交互见[组件、样式与主题 Token](components-and-tokens.md)、[UI 组件与交互](../../app/client/ui-components-and-interactions.md)和[数据请求与表单](../../app/client/data-requests-and-forms.md)。

## 使用 Agent

在已有 App 中，直接说明页面和导航需求：

```text
请创建 help-center 插件，在登录后的菜单中加入“帮助中心”。
页面里有“使用指南”和“常见问题”两个子页面，默认打开使用指南。
切换页面、刷新和浏览器前进后退都保留对应内容，支持中英文。
用 @nocobase/create-plugin 创建，并完成测试和 App 注册。
```

下面是手动实现的完整步骤。

## 构建多视图插件页面

### 1. 准备插件与页面组件

以下命令均在 App 根目录执行，下文文件路径相对于 `packages/app-plugin-help-center/`。

```bash
pnpm create @nocobase/plugin@beta help-center \
  --with client.routes --with client.locales

pnpm --filter @nocobase/app-plugin-help-center exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

创建工具会把插件接入 App 的 `packages/` 工作区并声明 `workspace:*` 依赖，`shadcn add` 会将 `PageContainer` 与 `PageHeader` 安装到插件的 `client/components/`。将运行时导入（`react`、`react-router` 以及组件安装器新增的 `cn` 等客户端依赖）从 `devDependencies` 移至 `peerDependencies`（保留生成的版本），然后在 App 根目录运行 `pnpm install`。保留生成的 `client/plugin.ts` 与 `client/index.ts`。

### 2. 声明路由、菜单与访问守卫

替换 `client/routes.ts`：

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'help',
      path: '/help',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title', order: 100 },
      breadcrumb: { title: 'title' },
      componentLoader: () => import('./pages/help/index.js'),
      children: [
        {
          name: 'helpGuide',
          path: 'guide',
          componentLoader: () => import('./pages/help/guide.js'),
        },
        {
          name: 'helpFaq',
          path: 'faq',
          componentLoader: () => import('./pages/help/faq.js'),
        },
      ],
    },
  ]),
];

export default routes;
```

| 字段 | 作用 |
| --- | --- |
| `name` | 插件内稳定唯一的路由名（全局标识为 `<packageName>:<name>`） |
| `path` | 应用内部路径，不含部署前缀（子路由写相对路径，如 `guide`） |
| `auth` | `'required'`（默认）、`'guest'`（已登录用户自动跳转离开）或 `'optional'`；子路由继承且不可修改 |
| `authz` | 使用 `pageAccess('<id>')`、`actionAccess('<resource>', '<action>')`、`'skip'` 或 `'unrestricted'` 声明稳定权限守卫 |
| `componentLoader` | 按需加载默认导出 React 组件的页面模块（导入路径使用 `.js` 扩展名） |
| `navigation` | 添加菜单项；`title` 为插件命名空间下的翻译键，`icon` 为接受 `className` 的组件，`order` 越小越靠前 |
| `breadcrumb` | 独立控制面包屑项（允许用于带参页面；标签页、弹窗和抽屉不设置） |
| `children` | 渲染在父页面 `<Outlet />` 中的嵌套子页面 |

不要在 `path` 中硬编码 `/main` 或其他部署前缀，运行时会自动补全。包含动态参数（`:id`）或通配符的路径不能声明 `navigation`，因为菜单入口必须指向确定地址。

对于受权限保护的业务页面，从 `@nocobase/app-client/plugins`（或在共享代码中从 `@nocobase/authorization/core`）导入 `pageAccess` 与 `actionAccess`，在每条路径的第一个受保护页面上声明 `authz`：

```ts
authz: pageAccess('orders')
```

传入数组（如 `[pageAccess('orders'), pageAccess('reports')]`）表示满足任一项即可放行。无 `componentLoader` 的导航分组不能声明 `authz`。权限拒绝时，菜单自动隐藏且不会触发 `componentLoader`。前端的 `auth` 与 `authz` 仅控制浏览器导航，绝不能替代服务端接口的认证与授权，见[路由与 HTTP 接口](../server/routes-and-apis.md)。

### 3. 编写父页面与子页面

创建 `client/pages/help/index.tsx`：

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import {
  matchPath,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useResolvedPath,
} from 'react-router';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

export default function HelpPage(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const parentPath = useResolvedPath('.');
  const isParentEntry = matchPath(
    { path: parentPath.pathname, end: true },
    location.pathname,
  );

  if (isParentEntry) {
    return (
      <Navigate to={{ pathname: 'guide', search: location.search }} replace />
    );
  }

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      <nav aria-label={t('sections')} className='flex gap-4 border-b pb-3'>
        <NavLink
          to={{ pathname: 'guide', search: location.search }}
          className='text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground'
        >
          {t('guide.title')}
        </NavLink>
        <NavLink
          to={{ pathname: 'faq', search: location.search }}
          className='text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground'
        >
          {t('faq.title')}
        </NavLink>
      </nav>
      <Outlet />
    </PageContainer>
  );
}
```

页面级标签页默认采用子路由实现。通过 `useResolvedPath('.')` 与 `matchPath({ path: parentPath.pathname, end: true }, location.pathname)` 判断是否刚好停在父地址，再用 `replace` 跳转到默认子页并保留 `location.search`。不要虚构路由 `index` 字段，也不要因为显式子路由不是默认页或无权限而将其强行重定向。若各子标签页权限不同，等待权限加载完成后选择首个有权限的标签页；全无权限时直接展示空态或无权限提示。

创建 `client/pages/help/guide.tsx` 和 `client/pages/help/faq.tsx`：

```tsx
// client/pages/help/guide.tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export default function GuidePage(): ReactElement {
  const { t } = useTranslation();
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('guide.title')}</h2>
      <p className='text-sm text-muted-foreground'>{t('guide.content')}</p>
    </section>
  );
}
```

```tsx
// client/pages/help/faq.tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export default function FaqPage(): ReactElement {
  const { t } = useTranslation();
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('faq.title')}</h2>
      <p className='text-sm text-muted-foreground'>{t('faq.content')}</p>
    </section>
  );
}
```

子页面已处于父页面的 `PageContainer` 内，无需再包一层容器或重复页面主标题。如需带 URL 的路由弹窗或抽屉，将对应覆盖层组件复制到插件内维护，并在 `RouteDialog` 或 `RouteDrawer` 内部渲染的子组件中调用 `useRouteOverlay()`，切勿在直接返回该包装器的父页面组件中调用。

### 4. 补齐翻译、测试与注册

在 `client/locales/en-US.ts`、`client/locales/zh-CN.ts` 及全部十种支持语言中维护类型完整的翻译资源（完整规范见[客户端服务与多语言](services-and-i18n.md)），并保持 `client/locales/index.ts` 的按需动态导入。

在 `tests/client/routes.test.tsx` 中测试真实路由声明与组件加载：

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import type { AppClientRouteDefinition } from '@nocobase/app-client/plugins';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';

import helpCenter from '../../client/index.js';
import routes from '../../client/routes.js';

async function renderRoute(
  definition: AppClientRouteDefinition,
): Promise<ReactElement> {
  const Component = definition.componentLoader
    ? (await definition.componentLoader()).default
    : undefined;
  const children = await Promise.all(
    (definition.children ?? []).map(renderRoute),
  );
  return (
    <Route
      key={definition.name}
      path={definition.path}
      element={Component ? <Component /> : undefined}
    >
      {children}
    </Route>
  );
}

function LocationProbe(): ReactElement {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid='location'>
        {location.pathname}
        {location.search}
      </output>
      <button onClick={() => void navigate(-1)}>Back</button>
    </>
  );
}

async function openPage(route: string, locale = 'zh-CN'): Promise<void> {
  const children = await Promise.all(
    routes.flatMap((contribution) => contribution.routes).map(renderRoute),
  );
  await renderWithApp(
    <>
      <Routes>{children}</Routes>
      <LocationProbe />
    </>,
    {
      plugins: [helpCenter()],
      namespace: '@nocobase/app-plugin-help-center',
      locale,
      route,
    },
  );
}

describe('help center navigation', () => {
  it.each(['/help', '/help/'])(
    'redirects only the parent %s and preserves query and history',
    async (parent) => {
      await openPage(`${parent}?from=menu`);
      expect(
        await screen.findByRole('heading', { name: '使用指南' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/help/guide?from=menu',
      );
      fireEvent.click(screen.getByRole('link', { name: '常见问题' }));
      expect(
        await screen.findByRole('heading', { name: '常见问题' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '常见问题' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      await waitFor(() =>
        expect(screen.getByTestId('location')).toHaveTextContent(
          '/help/guide?from=menu',
        ),
      );
    },
  );

  it('keeps a direct child URL and renders English', async () => {
    await openPage('/help/faq?from=link', 'en-US');
    expect(
      await screen.findByRole('heading', { name: 'FAQ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Help center' }),
    ).toBeInTheDocument();
  });
});
```

运行检查、注册插件并在运行中的 App 中核验：

```bash
pnpm --filter @nocobase/app-plugin-help-center format
pnpm --filter @nocobase/app-plugin-help-center check
pnpm nocobase plugin register @nocobase/app-plugin-help-center --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-help-center --no-install
pnpm dev
```

验证点击“帮助中心”进入 `/main/help/guide`、打开 `/main/help?from=menu` 保留查询参数、直接刷新 `/main/help/faq` 保持在常见问题页、浏览器前进后退同步、语言切换生效、未登录触发登录跳转，以及 `pnpm build` 通过。

## 系统设置与个人设置的菜单归属

日常业务页面使用 `defineAppRoutes()`；后台管理页面通过 `defineSystemSettingsRoutes()` 挂载在 `/settings` 下；用户自助账户页面通过 `definePersonalSettingsRoutes()` 挂载在 `/me` 下。`client/routes.ts` 可以数组形式同时导出多组路由贡献。

### 系统设置路由

系统设置路径相对于 `/settings`（分类名不会出现在 URL 中）。顶级页面使用 `parent` 指向 `SYSTEM_SETTINGS_CATEGORIES` 内置分类（`account`、`ai`、`messages`、`automation`、`data`、`application`、`system`、`other`）：

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { HardDrive } from 'lucide-react';

export default [
  defineAppRoutes([/* 业务页面 */]),
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.data,
      name: 'storageSettings',
      path: '/storage', // 最终地址为 /settings/storage
      authz: pageAccess('settings.fileStorage'),
      navigation: {
        title: 'settings.storage',
        description: 'settings.storageDescription',
        icon: HardDrive,
        order: 100,
      },
      breadcrumb: { title: 'settings.storage' },
      componentLoader: () => import('./pages/storage-settings.js'),
    },
  ]),
];
```

系统设置归属规则：

- 内置分类的默认排序间隔为 100（`account` 100、`ai` 200、`messages` 300、`automation` 400、`data` 500、`application` 600、`system` 700、`other` 900）。常规分类默认将条目平铺在顶级菜单中，`ai` 默认渲染为折叠子菜单。
- 包含多个视图的设置模块在分类下声明 `kind: 'module'` 分组，其子页面自动成为 URL 驱动的标签页；折叠子菜单容器声明 `kind: 'submenu'`。需要独立业务配置分类的插件可声明根级分组并设置 `category: true`（可选 `submenu: true`），且不设 `parent`、`path` 与 `breadcrumb`。
- 未显式声明 `authz` 的系统设置页默认仅允许无限制管理员访问。务必为设置页声明稳定的 `pageAccess(...)`，并在服务端接口上独立校验 `actionAccess(...)`，不要在服务端校验页面权限。
- 应用可通过 `config.yml` 控制“系统设置”入口位置（`client.systemSettings.entry`: `sidebar` | `header` | `none`，以及 `client.systemSettings.enabled`），并在 `client/config/settings-menu.ts`（或主菜单的 `client/config/app-menu.ts`）调整菜单编排。对少数应用才需要的页面可声明 `navigation.visibility: 'optional'`，在应用显式编排前保持隐藏。

### 个人设置路由

面向每位登录用户配置自身偏好、API Key 或关联账号的页面使用 `definePersonalSettingsRoutes()`，挂载在 `/me` 并从头像菜单进入，通过 `PERSONAL_SETTINGS_CATEGORIES`（`account` 或 `integrations`）归类：

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // 最终地址为 /me/mail-accounts
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

个人设置页不声明 `authz` 时默认允许所有已登录用户访问（`auth: 'required'`、`authz: 'skip'`），不进入角色权限树；其服务端接口必须只读写当前会话用户的自有数据。同时包含全局管理与个人自助能力的功能，应在两个入口分别声明对应页面。设置接口与编辑器设计规范见[插件配置与系统设置](../delivery/configuration-and-settings.md)。

## 工作区独立侧边栏（`route.sidebar`）

当业务模块需要类似系统设置的独立左侧导航（如审批中心、邮箱或知识库工作区）时，可以在 `defineAppRoutes()` 的页面或分组上声明 `sidebar`。

- 设置 `sidebar: true` 时，进入该路由子树后宿主外壳会自动将主菜单切换为基于其 `children` 生成的模块侧边栏，并在顶部提供返回入口；主菜单中只显示该父入口，不展开其子项。
- 传入 `AppClientRouteSidebar` 对象可配置 `primaryAction`（主操作按钮）、`footerItems`（底部快捷入口）、自定义 `backLabel`，或用懒加载的 `contentLoader` 渲染数据驱动导航（如邮件文件夹、会话历史、文档目录树）：

```ts
import { defineAppRoutes, pageAccess } from '@nocobase/app-client/plugins';
import { Mail, PenSquare, Settings } from 'lucide-react';

export default defineAppRoutes([
  {
    name: 'mail',
    path: '/mail',
    auth: 'required',
    authz: pageAccess('mail'),
    navigation: { title: 'navigation.mail', icon: Mail },
    sidebar: {
      backLabel: 'navigation.back',
      primaryAction: { routeId: 'mailCompose', title: 'navigation.compose', icon: PenSquare },
      footerItems: [{ routeId: 'settingsMail', icon: Settings }],
      contentLoader: () => import('./sidebar/mail-sidebar.js'),
    },
    componentLoader: () => import('./pages/mail/layout.js'),
    children: [
      // 工作区内部子路由
    ],
  },
]);
```

`route.sidebar` 的使用约束与运行时 Hook：

- 仅允许在 `defineAppRoutes()` 下满足 `auth: 'required'` 且使用应用外壳（非 `layout: 'none'`）的路由上声明；子树内不能再次嵌套 `sidebar`；系统设置与个人设置路由已有独立侧边栏，不能声明 `sidebar`。
- `primaryAction` 与 `footerItems` 中的 `routeId` 可写当前包内的裸路由名、跨包的 `<packageName>:<name>` 或应用路由 `app:<name>`；仅当当前用户通过目标页 `authz` 检查时才显示。
- `contentLoader` 加载的组件接收 `{ routeId, collapsed, closeMobile }`（`AppClientRouteSidebarContentProps`），返回入口、主操作、底部快捷项、收起态与移动端抽屉仍由应用外壳统一管理。
- 页面内部调用 `@nocobase/app-client` 导出的 `useRouteSidebarActive()` 判断宿主是否正在展示该模块的独立侧边栏；返回 `undefined` 时（例如自定义外壳或在 `sidebarMenus` 中关闭了侧边栏）回退为页面内自有导航。

## 导航角标、分组、布局模式与顶栏动作

### 菜单分组与跨包挂载

- **菜单分组**：声明 `name`、`navigation` 和 `children`，不提供 `componentLoader`。省略 `path` 时仅作菜单归类，设置 `path` 时作为子路由前缀。
- **挂载到其他包的分组**：`defineAppRoutes()` 的根路由可声明 `parent: '<package-name>:<group-name>'`（或同包内的裸分组名），附加到已有的导航分组或布局路由下。子路径相对于目标分组解析，但翻译命名空间仍归属贡献插件。`children` 中的嵌套项不能再设置 `parent`。

### 导航角标

`navigation.badge` 在菜单项旁展示计数（例如未读消息或待办数量），接收一个返回 `{ count, tone?: 'default' | 'attention' }` 或 `undefined` 的 React Hook（返回 `undefined` 或 `0` 时不显示）：

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { useUnreadCount } from './hooks/use-unread-count.js';

export default defineAppRoutes([
  {
    name: 'inbox',
    path: '/inbox',
    authz: 'skip',
    navigation: {
      title: 'navigation.inbox',
      badge: () => {
        const unread = useUnreadCount();
        return unread ? { count: unread, tone: 'attention' } : undefined;
      },
    },
    componentLoader: () => import('./pages/inbox.js'),
  },
]);
```

角标 Hook 在已登录会话内执行，切换用户时随外壳重新挂载。应从受实时主题或写入失效驱动的查询缓存读取数据，切勿在 Hook 主体中随每次渲染直接发起请求。

### 布局模式与顶栏动作

- **布局模式**：省略 `layout` 使用标准限宽内容区；需要占满侧边栏右侧整列（如看板、流程图）时在业务页或系统设置页设置 `layout: 'fullWidth'`；全屏或打印页在业务路由中设置 `layout: 'none'`（省略外壳但保留登录与 `authz`）。子路由继承父页面布局。
- **顶栏动作**：在 `defineClientPlugin()` 中通过 `headerActions: defineHeaderActions([...])` 注册账号菜单左侧的顶栏按钮，指定唯一 `name`、`order`、`component`、可选 `badge`、`visibility: 'optional'` 以及关联目标页的 `routeId`（`<packageName>:<routeName>`），目标页被排除或无权访问时快捷按钮会自动隐藏。指向其他可选插件页面时省略 `routeId`，在组件内用 `useHasRoute('<packageName>:<routeName>')` 判断后再渲染。
- **页面覆盖与路由排除**：文档化稳定的 `<packageName>:<routeName>` 标识，方便应用在 `defineAppRuntime()` 中通过 `routeComponentOverrides` 替换组件（保留原路径、认证、权限、菜单与子路由）或通过 `excludedRouteIds` 隐藏路由。渲染指向可选页面的链接前先调用 `useHasRoute()`。

## 可弹出客户端页面规则

如果允许应用通过 `nocobase plugin eject` 复制并接管插件页面，在 `package.json` 的 `nocobase.ejectable.client` 中以路由 `name` 为键登记该页面，并满足以下要求：

- **页面文件保持纯组合结构。** 数据加载、表单状态与保存逻辑封装在导出的 Hook 与组件中，页面文件只做组合并默认导出页面组件。
- **仅使用包名导入。** 可弹出页面文件不能包含相对导入（`./` 或 `../`）；插件自身代码通过公开包路径导入（如 `@nocobase/app-plugin-users/client`），通用 UI 从 `#components/*`、`#hooks/*`、`#lib/*` 导入。
- **自行渲染文案时显式传入插件命名空间。** 页面弹出到应用的 `client/overrides/` 后不再自动继承插件路由命名空间，因此只要页面自身渲染文本，必须显式调用 `useTranslation('<package name>')`；仅做组件组合或重定向的页面则无需调用 `useTranslation`。
- **使用 `validateEjectableManifest()` 与 `pnpm plugins:check` 校验。** 更改登记的路由名或页面依赖的公开导出属于破坏性变更。

完整编写与打包规则见[可弹出页面与接口](../delivery/ejectable-units.md)，应用层路由编排见[页面、路由与导航](../../app/client/pages-routes-and-navigation.md)。
