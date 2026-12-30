---
title: 客户端扩展
metaDescription: 围绕 defineClientPlugin 组织 NocoBase 3 插件客户端入口，覆盖三大路由区域、工作区独立侧栏、顶栏动作、用户菜单、布局扩展、路由组件覆盖、客户端 Provider 与可弹出页面边界。
---

插件的客户端能力统一通过 `./client` 入口导出 **`defineClientPlugin()`** 工厂函数，由宿主应用在 `client/plugins.ts` 中调用并传入可选配置项。应用侧页面路由、组件与容器基础见[页面与菜单](../../app/client/pages-and-menus.md)和[客户端服务与容器](../../app/client/services-and-container.md)；本页聚焦 **`defineClientPlugin()` 全部插槽与插件独有的跨包契约**。

## `defineClientPlugin` 入口与贡献全览

与服务端直接导出静态对象不同，`defineClientPlugin<TOptions>()` 返回一个**注册工厂函数** `AppClientPluginFactory<TOptions>`。几乎所有插槽都支持直接传入静态声明或按 `(options) => ...` 动态推导：

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| 字段 | 支持 `(options) =>` | 职责说明 |
| --- | --- | --- |
| `packageName` | 否 | 与 `package.json#name` 一致的带作用域包名；驱动默认翻译命名空间与全局路由 ID（`<packageName>:<name>`） |
| `routes` | 是 | `defineAppRoutes()`、`defineSystemSettingsRoutes()`、`definePersonalSettingsRoutes()` 路由贡献 |
| `serviceProviders` | 是 | 客户端 `ServiceProvider` 构造函数数组，构造函数接收 `(app, { packageName, source, options })` |
| `reactProviders` | 是 | 包裹应用树的 `root` / `application` 两层 React Provider，支持 `before` / `after` 顺序声明 |
| `locales` | 否 | 客户端 12 语种懒加载清单；详见[多语言扩展](i18n.md) |
| `headerActions` | 是 | 顶栏右侧（用户账号菜单左侧）的快捷动作按钮 |
| `userMenuItems` | 是 | 已登录账号下拉菜单项（支持配对独立弹窗 `overlay`） |
| `layoutExtensions` | 是 | 包裹已登录应用壳的 `provider` 与主内容区右侧的 `aside` 边栏（如常驻助手面板） |
| `routeComponentOverrides` | 是 | 在不重声明路径、权限与子路由的前提下替换已有路由页面组件 |

> [!NOTE]
> `defineClientPlugin()` 没有客户端 `config` 贡献字段：前端应用级配置由宿主 `client/config/` 管理，服务端公开配置通过 `app.config.public.get()` 读取（详见[配置扩展](configuration.md)）。凡在启动阶段静态注册的 Provider、顶栏动作或布局扩展都会随首屏加载，应保持外壳轻量并在内部通过 `React.lazy()` 懒加载重型模块。

## 路由贡献：业务页、系统设置与个人设置

### 三大路由注册入口与禁用开关

`client/routes.ts` 可以数组形式同时贡献三个互不干扰的区域：

| 辅助函数 | 挂载前缀 | 默认权限与适用场景 |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | 应用根路径 | 业务页面与模块工作区；须显式声明 `auth` 与 `authz`（如 `pageAccess('orders')`） |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | 后台管理页；用 `parent: SYSTEM_SETTINGS_CATEGORIES.<cat>` 归类（`account`、`ai`、`messages`、`automation`、`data`、`application`、`system`、`other`）；省略 `authz` 默认仅管理员可访问 |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | 用户自助页（偏好、密钥、个人绑定）；用 `parent: PERSONAL_SETTINGS_CATEGORIES.<cat>`（`account` / `integrations`）归类；默认允许全部已登录用户 |

当插件提供开关选项允许宿主关闭某组自带页面（例如 `agents({ chatRoutes: false })`）时，向上述辅助函数传入 `{ disabled: true }`，而不要简单返回空数组——这样路径会完全释放给应用，同时任何指向这些被禁用路由 ID 的覆盖、顶栏动作和用户菜单项都会平滑忽略而不会报错。

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // 最终地址为 /settings/help
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### 跨包挂载、独立侧边栏与导航角标

- **跨包挂载（`parent`）**：`defineAppRoutes()` 的根级条目可设置 `parent: '<packageName>:<groupName>'` 挂载到其他插件的导航分组或布局路由下，子路径相对目标分组解析，翻译命名空间仍归属贡献插件。对少数应用才需要的入口可设 `navigation.visibility: 'optional'`，默认隐藏直到应用在 `client/config/app-menu.ts` 或 `settings-menu.ts` 中显式编排。
- **工作区独立侧边栏（`route.sidebar`）**：仅限 `defineAppRoutes()` 下 `auth: 'required'` 且带外壳的路由使用（不可嵌套，不可用于系统/个人设置）。可配置 `primaryAction`、`footerItems` 与懒加载 `contentLoader`（渲染邮件夹、会话列表等数据驱动导航），页面内用 `useRouteSidebarActive()` 判断是否激活并在缺席时回退。
- **导航角标（`navigation.badge`）**：传入返回 `{ count, tone?: 'default' | 'attention' }` 或 `undefined` 的 React Hook（`0` 或 `undefined` 隐藏），只读受实时失效或查询缓存驱动的数据，切勿在渲染时直接发网络请求。

## 顶栏动作、用户菜单与布局扩展

### `headerActions` 与 `userMenuItems`

在 `defineClientPlugin()` 中注册顶栏按钮与账号下拉菜单项时，`name` 必须在全应用与所有插件间全局唯一（作为宿主隐藏或替换该项的稳定契约）：

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // 移动端也保留在账号菜单左侧
    auth: 'required',           // 默认 'required'；设为 'optional' 可在未登录顶栏显示
    routeId: '@nocobase/app-plugin-notification:inbox', // 目标页被排除或无权访问时自动隐藏
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // overlay 挂载在下拉菜单之外，确保点击打开的弹窗不会随菜单关闭而销毁
    overlay: SwitchWorkspaceDialog,
  },
]);
```

当按钮链接到另一个可选插件页面时，不要硬绑定 `routeId`，而是在组件内部调用 `useHasRoute('<packageName>:<routeName>')` 动态判断是否渲染。

### `layoutExtensions` 与 `routeComponentOverrides`

- **`layoutExtensions`**：用于在已登录主布局壳上包裹全局上下文（`provider`）或在主内容右侧挂载持久边栏（`aside`，例如全局 AI 助手抽屉），每项需提供全局唯一 `name`。
- **`routeComponentOverrides`**：用于在商业扩展或组合插件中替换已有路由页面（保留原路径、认证、权限与子路由）。若替换组件沿用原页面的容器形态（弹窗、抽屉、子页等），务必显式设置 **`presentation: 'inherit'`**——省略 `presentation` 不会自动继承原路由呈现方式：

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## 客户端 ServiceProvider、React Provider 与组件导出

### 通过 `options` 驱动服务与 React 上下文

- **客户端 `ServiceProvider`**：构造函数签名为 `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)`，可读取 `context.options` 并在 `register()` / `boot()` / `shutdown()` 中管理客户端服务 Token。
- **`reactProviders`**：通过 `name`、`component`、`layer`（`'root'` 或 `'application'`）以及可选 `before` / `after` 控制挂载层级与包裹顺序；服务状态变更不会自动触发 React 重渲染，需配合订阅 Hook 或 Context 驱动更新。

### 插件 UI 组件归属与可弹出页面边界

- **组件归属与 `#imports`**：插件安装的 shadcn / NocoBase UI Library 原语归插件自身维护，位于 `client/components/` 并通过 `package.json#imports` + `publishConfig.imports`（`#components/*`、`#hooks/*`、`#lib/*`）解析，运行时值依赖（`react`、`react-router`、`@base-ui/react`、`cn`、`lucide-react` 等）放入 `peerDependencies`。仅导出可复用组件的包可以只暴露公开子路径而不提供 `./client` 插件入口；但一旦组件使用插件翻译，宿主仍需注册翻译入口。
- **可弹出页面（`nocobase.ejectable.client`）**：在 `package.json` 登记允许 `nocobase plugin eject` 接管的页面时，页面文件必须保持纯组合结构、禁止相对路径导入（`./` / `../`），且凡自行渲染文本的页面必须显式调用 `useTranslation('<packageName>')`（详见[开放源码定制](../delivery/source-customization.md)）。

## 验证与测试

使用 `@nocobase/app-testing/client`（`renderWithApp`、`answerApi`）验证真实插件注册、路由跳转、权限隐藏与多语言切换（详见[插件测试](../delivery/testing.md)）：

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## 相关文档

- 应用侧页面、容器与组件详解：[页面与菜单](../../app/client/pages-and-menus.md)、[客户端 › 服务与容器](../../app/client/services-and-container.md)、[前端组件](../../app/client/components.md)
- 插件其他扩展：[服务端扩展](server.md)、[配置扩展](configuration.md)、[多语言扩展](i18n.md)
- 可弹出页面与插件结构：[开放源码定制](../delivery/source-customization.md)、[插件结构](../start/plugin-structure.md)
