---
title: 页面与菜单
metaDescription: "在 NocoBase 3 客户端使用 defineAppRoutes、系统与个人设置路由、defaultChild、路由浮层与自动 DiscardScope、路由级独立侧边栏、菜单编排、个人设置弹窗模式及插件弹出覆盖构建页面导航。"
---

NocoBase 3 客户端通过声明式路由表统一描述页面地址、懒加载组件、呈现容器、认证与权限规则、侧边栏工作区及面包屑，并由独立的菜单配置文件负责分组与排序编排。

## 路由声明与三大区域

### defineAppRoutes、系统设置与个人设置路由

`@nocobase/app-client/plugins`（以及 `@nocobase/app-client` 根导出）提供三个区域路由声明函数：

| 函数 | 挂载前缀 | 适用区域与内置分类 |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | 应用根路径 `/` | 主工作区页面；`options` 支持 `{ layout?: 'none' | 'fullWidth'; disabled?: boolean }` |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings`（`SYSTEM_SETTINGS_ROUTE_PATH`） | 系统设置；内置 `SYSTEM_SETTINGS_CATEGORIES`（`account`、`ai` 默认子菜单、`messages`、`automation`、`data`、`application`、`system`、兜底 `other`） |
| `definePersonalSettingsRoutes(routes, options?)` | `/me`（`PERSONAL_SETTINGS_ROUTE_PATH`） | 个人设置；内置 `PERSONAL_SETTINGS_CATEGORIES`（兜底 `account`、`integrations`；旧别名 `preferences`/`messages`/`other` 映射到 `account`） |

应用路由统一在 `client/routes.ts` 中通过 `defineAppRoutes()` 声明并在 `client/runtime.ts` 接入：

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### 路由默认子页与运行时禁用排除

- **原生 `defaultChild`**：带子路由的页面或持路径的分组可以直接声明 `defaultChild: '<childName>'`。框架在启动期校验该目标为静态路径后代页，并自动渲染 `<Route index element={<Navigate replace to={route.defaultChild.path} />} />`，无需手写 `matchPath` 与 `<Navigate>` 跳转逻辑。
- **批量禁用与运行时排除**：单个路由贡献文件可传入 `{ disabled: true }`；宿主应用也可在 `client/runtime.ts` 的 `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })` 中按路由 ID 或区域关闭路由。
- **`client.systemSettings.enabled` 边界**：在静态 `config.yaml` 中将 `client.systemSettings.enabled` 设为 `false` 会使 `AppRouter` 跳过挂载系统设置页（`/settings` 返回未找到）；需注意 `server/config/client.ts` 未将该键列为 `writable`，不可通过 `nocobase config set` 在线修改。

## 路径参数、嵌套与呈现方式

### 静态路径、动态参数与查询参数

- 同一层级内，静态路径（如 `orders/new`）与动态参数（如 `orders/:id`）可安全共存；禁止声明重复规范路径或仅参数名不同的冲突路径（如 `:id` 与 `:orderId`）。
- 列表筛选、分页与排序应保持在 URL 查询参数中，参见 [接口请求](api-requests.md) 中的 `useListLocation` 与 `useTableUrlState`。组件可通过 `useHasRoute(routeId)` 在跳转前判断目标路由是否已注册启用。

### 覆盖子页、路由弹窗与路由抽屉

子路由通过 `presentation` 声明相对于父页面的呈现方式（`AppClientRoutePresentation`）：

| `presentation.kind` | 行为与对应壳组件 |
| --- | --- |
| `'content'` | 常规内嵌渲染在父路由 `<Outlet />` 内 |
| `'child-page'` | 覆盖父页面主内容区，同时保留父路由状态；子页面内使用 `#components/route-child-page` 的 `<RouteChildPage>` |
| `'dialog'` | 在父页面之上弹出模态对话框（需声明 `presentation.title`，可选 `namespace`）；子页面内使用 `#components/route-overlay` 的 `<RouteDialog>` |
| `'drawer'` | 在父页面右侧滑出抽屉（需声明 `presentation.title`，可选 `namespace`）；子页面内使用 `<RouteDrawer>` |

`@nocobase/app-client/route-containers` 共享 `RouteOverlayContext`、`RouteOverlayHostContext` 与 `RouteChildPageHostContext`，确保插件与宿主应用的 `RouteDialog` / `RouteDrawer` / `RouteChildPage` 复用同一个浮层宿主。

### 返回父页、自动 DiscardScope 与离开守卫

- **保留父页查询条件返回**：子页面顶部可使用 `#components/back-button` 的 `<BackButton>`（或 `useAncestorSearch(pathname, publicKeys)`），自动恢复离开父列表前的筛选与页码参数。
- **自动未保存更改保护（`DiscardScope`）**：`<RouteDialog>`、`<RouteDrawer>` 与 `<RouteChildPage>` 已**自动内置 `DiscardScope`**。页面只需在 `#components/feedback-form` 的 `<FeedbackForm values={...} savedValues={...}>` 中绑定表单值（或额外传入 `dirty` 属性），点击遮罩、按 `Esc`、浏览器后退或站内跳转时即可自动弹出统一的放弃修改确认框，**不要再在 `RouteDialog` 内手写第二套 `AlertDialog` 与 `useNavigationGuard`**。
- **自定义离开守卫签名**：仅在非表单自定义场景下使用 `useNavigationGuard(guard)`。回调签名为 `(attempt: NavigationAttempt) => boolean | Promise<boolean>`，其中 `attempt` 包含 `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }`。移动端由 `useOverlayBackDismiss` 引起的同 URL 浮层深度变化会自动绕过页面级守卫。

## 认证、权限与布局约束

### auth 重定向、authz 继承与个人设置默认规则

- **登录自动回跳**：`auth` 支持 `'required'`（默认）、`'guest'` 与 `'optional'`。访问 `auth: 'required'` 的深链接而未登录时，`RequiredAuthentication` 会自动跳转至 `/login?redirect=<encodedPath>`，登录成功后由 `GuestAuthentication` 校验为合法站内路径并自动跳回原地址。
- **`authz` 权限声明与数组 OR**：支持 `'skip'`、`'unrestricted'`、单个权限检查（`pageAccess(...)`、`actionAccess(...)`）或非空权限检查数组（满足数组内任一项即放行）。子路由省略 `authz` 时继承最近父路由的 `authz`。
- **顶层默认兜底规则**：
  - `defineAppRoutes` 与 `defineSystemSettingsRoutes` 中 `auth: 'required'` 的顶层页若省略 `authz`，默认回退为 `'unrestricted'`（开发期会提示告警）。
  - **`definePersonalSettingsRoutes` 例外**：个人设置路由即便是 `auth: 'required'`，省略 `authz` 时默认值为 **`'skip'`**（每位已登录用户均可访问自己的个人设置）。
  - `auth: 'guest'` 与 `'optional'` 路由默认 `'skip'`。

### layout 约束、权限复核草稿保留与加载重试

- **`layout` 合法矩阵**：`layout` 可设为 `'fullWidth'` 或 `'none'`，且仅允许在 `auth: 'required'` 路由上设置；`defineSystemSettingsRoutes()` **仅允许 `'fullWidth'`**；`definePersonalSettingsRoutes()` **禁止设置 `layout`**；子路由不可更改祖先页面已声明的 `layout`。
- **权限实时复核保留草稿**：`ClientRoute` 在权限被实时推送失效并重新校验期间，使用 React 19 `<Activity mode="hidden">` 暂时隐藏已挂载页面，同时挂载 `useNavigationGuard` 与 `beforeunload` 阻止误离开。若复核通过，页面与未保存草稿无缝恢复；若确认无权，才卸载并展示拒绝访问页。
- **两段式加载失败恢复**：路由懒加载模块失败时先展示「重试」按钮重新请求模块；若再次失败，会额外提供「刷新页面」按钮以绕过浏览器模块映射缓存。

## 菜单编排、独立侧边栏与顶栏扩展

### 应用菜单与设置菜单声明式配置

导航结构与路由解耦，通过 `@nocobase/app-client/menu` 的编排原语（`item`、`submenu`、`group`、`divider`、`hide`、`remaining`）在 `client/config/` 中集中声明：

- `client/config/app-menu.ts`：主应用菜单（`appMenu`）及各工作区独立侧边栏菜单（`sidebarMenus`）。
- `client/config/settings-menu.ts`：系统设置菜单（`systemSettingsMenu`，取代已废弃的 `defineSettingsCategories()`）与个人设置菜单（`personalSettingsMenu`）。
- `client/config/header-menu.ts`：顶栏动作编排（`headerActionsMenu`）与用户头像菜单编排（`userMenu`）。

上述 6 个配置导出均同时支持**静态条目数组**或**动态构建回调 `(context) => entries`**。折叠状态由 `useMenuFolds` / `useSettingsFolds` 跨移动端抽屉卸载保持，并自动展开当前选中项的祖先节点。

### 路由级独立工作区侧边栏与动作按钮

在 `defineAppRoutes()` 中，**普通页面与纯分组均可声明 `sidebar`**（前提是 `auth: 'required'`、`layout !== 'none'` 且祖先路由未声明 `sidebar`）：

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // 既可指向路由（routeId，支持裸名、<pkg>:<name> 或 app:<name>），也可使用 useAction 原地触发动作
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- 纯分组声明 `sidebar` 时，主菜单会将其折叠为单个入口，点击进入首个有权限的子页。
- `sidebarMenus` 的键名如果是裸路由名，仅匹配 `source === 'application'` 的应用路由；插件工作区须使用 `<packageName>:<routeName>`。
- 进入设置区或工作区子侧边栏后，顶部返回按钮由 `useSidebarReturn` 维护区域栈返回上一工作区。

### 顶栏动作、用户菜单项、角标与布局扩展

- **顶栏动作（`defineHeaderActions` / `defineHeaderActionOverrides`）**：支持 `name`、`order`、`placement?: 'auto' | 'beforeAccount'`、`component`、`auth?: 'required' | 'optional'`、`routeId?`、`badge?` 与 `visibility?: 'default' | 'optional'`。在 `< 768px` 移动端视口下，普通动作最多内联保留 2 个（超出时改为 1 个 + 更多弹窗，并汇总溢出角标数与最高紧急度 `danger > attention > default`），`beforeAccount` 始终内联展示。
- **用户菜单项（`defineUserMenuItems` / `defineUserMenuItemOverrides`）**：`component` 接收 `{ closeMenu }`；如需在点击菜单项后弹出对话框，应将对话框放到 `overlay?: ComponentType` 中，避免下拉菜单关闭时把对话框一同卸载。
- **菜单角标**：默认模板的 `AppLayout` 通过 `<ComposedNavigation>` 与 `<SettingsNavigation>` 渲染主菜单、工作区菜单与设置菜单（`<NavigationMenu>` 仅用于底栏固定的系统设置入口）。业务角标应传给 `<ComposedNavigation>` 的 `badges` 属性或路由上的 `navigation.badge`，且**折叠子菜单内的页面条目同样支持渲染 `SubEntryBadge`**。
- **布局扩展（`defineLayoutExtensions`）**：插件可通过 `{ name, provider?, aside? }` 向已登录外壳注入全局上下文（`AppLayoutProviders`）或在 `<main>` 旁渲染常驻侧栏（`AppAsideOutlet`，例如 AI 助手面板）。

### 个人设置弹窗模式与面包屑

- **个人设置弹窗模式**：在 `config/config.yaml` 中设置 `client.personalSettings.openMode: 'dialog'`（默认 `'page'`）时，通过 `usePersonalSettingsNavigation()` 打开 `/me/*` 会在当前页面之上以模态弹窗展示个人设置（URL 查询参数 `?personalSettings=<subpath>`），保持背景页面挂载且不触发背景页的离开守卫。
- **动态面包屑**：`Breadcrumbs` 自动收录祖先菜单页面，并自动补全设置区首页层级、过滤无权限祖先。详情页需要补充动态标题（如订单编号）时调用 `usePageBreadcrumb(levels)`（内部通过 `JSON.stringify` 比对层级，切勿在层级对象中放入不可序列化值）。

## 跨包挂载与组件覆盖

### parent 挂载规则与设置分组类型

- **跨包挂载目标**：`parent` 可指向纯分组，也可指向**声明了 `children` 的布局页面**。在 `defineSystemSettingsRoutes` / `definePersonalSettingsRoutes` 中，裸 `parent` 指向跨包共享分类（未命中时分别回退到 `'other'` / `'account'`）。
- **设置分组元数据**：系统与个人设置中，顶层分类使用 `category: true`（仅允许根级，可设 `submenu?: boolean`）；非分类设置分组必须声明 `kind: 'module' | 'submenu'`（`kind: 'module'` 由 `SettingsModulePage` 将子页渲染为 URL 同步的标签页，并支持 `defaultOpen`）。

### 使用插件弹出覆盖与 presentation 保留陷阱

定制插件页面时，应优先通过 `pnpm nocobase plugin eject <plugin>` 生成并维护 `client/overrides/index.ts`（默认模板已在 `client/runtime.ts` 中接入 `applyClientRouteComponentOverrides`）。

**关键陷阱**：`applyClientRouteComponentOverrides()` 在替换路由组件时，**默认会剥离原路由的 `presentation`**！如果被覆盖的插件路由原本是弹窗（`dialog`）、抽屉（`drawer`）或覆盖子页（`child-page`），覆盖项**必须显式声明 `presentation: 'inherit'`**（或声明新的 `presentation` 对象），否则页面会降级为普通内嵌渲染：

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // 保留原路由的 dialog / drawer / child-page 呈现方式
  },
]);
```

## 路由配置参考

| 字段 | 适用对象 | 默认值 / 规则 |
| --- | --- | --- |
| `name` | 页面 / 分组 | 必填，同包内唯一，拼接包名形成完整 `routeId` |
| `path` | 页面 / 持路径分组 | 支持绝对路径、相对子路径与 `:param` 动态参数；禁止路径冲突 |
| `componentLoader` | 页面 | `() => import('./page.js')`；加载后自动包裹 `<NamespaceScope ns={route.packageName}>` |
| `defaultChild` | 页面 / 持路径分组 | 静态路径后代页名称，自动生成 `index` 重定向 |
| `auth` | 页面 / 分组 | `'required'`（默认）、`'guest'`、`'optional'`；子路由不可更改祖先 `auth` |
| `authz` | 页面 / 分组 | `'skip'`、`'unrestricted'`、单个权限检查或非空检查数组；个人设置默认 `'skip'` |
| `layout` | 页面 / 分组 | `'fullWidth' | 'none'`；需 `auth: 'required'`；系统设置仅允许 `'fullWidth'`；个人设置禁用 |
| `presentation` | 子路由页面 | `{ kind: 'content' | 'child-page' | 'dialog' | 'drawer', title?, namespace? }` |
| `sidebar` | 主应用页面 / 纯分组 | `true` 或 `{ primaryAction?, footerItems?, backLabel?, contentLoader? }`；祖先不可嵌套 |
| `navigation` | 页面 / 分组 | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | 跨包挂载项 | 目标分组或布局页的 `routeId`（设置区裸名指向共享分类） |
| `category` / `kind` / `submenu` / `defaultOpen` | 设置区纯分组 | 顶层分类用 `category: true`；子分组用 `kind: 'module' | 'submenu'` |

## 相关文档

- 基于 shadcn 规范与 NocoBase UI Library 业务区块构建页面：[前端组件](components.md)
- 配置页面认证与权限守卫，并在组件内按权限控制交互：[认证与授权](auth.md)
- 为导航标题、面包屑与页面文案配置前端多语言：[多语言](i18n.md)
- 面向管理员与应用使用者的界面区域与菜单编排说明：[使用手册 › 页面与菜单](../../../manual/foundation/pages-and-menus.md)
