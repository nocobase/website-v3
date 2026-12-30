---
title: 前端组件
metaDescription: "遵循 NocoBase 3 的 shadcn Base UI 规范与 pnpm lint 界面检查，复用 PageHeader、DataTable、StatusBadge、FeedbackForm、PendingButton 与 RouteDialog，使用 useToaster 和非路由关闭守卫，并通过 NocoBase UI Library 维护组件源码。"
---

NocoBase 3 前端统一采用 **shadcn Base UI（`base-nova`）** 规范：基础组件源码直接位于应用 `client/components/ui/` 中，由应用自主维护并在构建时与页面代码一起打包。

## shadcn Base UI 规范与 UI Lint 检查

### Base UI 约定、语义 Token 与图标规范

默认模板的 `components.json` 采用 `style: "base-nova"`、`iconLibrary: "lucide"`，底层原语基于 `@base-ui/react`（而非 Radix UI）：

- **使用 `render` 而非 `asChild`**：将 `Button` 渲染为 `<Link>` 等非 `<button>` 元素时，使用 Base UI 的 `render` 属性并传入 `nativeButton={false}`：

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  New order
</Button>
```

- **工具类与图标**：合并类名统一从 `'cn'` 包导入 `cn`（`client/lib/utils.ts` 仅供 shadcn CLI 兼容）；图标统一使用 `lucide-react`；枚举状态标签使用 `#components/status-badge` 的 `<StatusBadge>`，不要用实心主色 `<Badge variant="default">` 展示业务状态。
- **语义样式变量**：只使用语义 Token（如 `bg-background`、`text-muted-foreground`、`border-border`、`bg-hover`），不在业务页面硬编码 Tailwind 调色板色阶、十六进制色值或任意尺寸，见 [主题与样式](themes-and-styles.md)。

### pnpm lint 自动界面规范检查

默认模板在 `pnpm lint` 中内置了界面规范检查脚本（`scripts/lint-ui.mjs`），自动扫描 `client/pages/` 下的业务页面（排除模板自带的 `auth`、`home`、`me`、`settings`）：

- 禁止直接使用原生 `<button>`、`<input>`、`<select>`、`<textarea>`、`<dialog>`，须使用 `#components/ui/*` 原语。
- 禁止使用 `<input type="date">` 与原生 HTML 校验属性（`required`、`min`、`max`、`pattern`）；日期输入使用组合式 `DatePicker`，校验统一交给 `FeedbackForm`。
- 禁止在业务页上使用硬编码颜色、非 `lucide-react` 图标或以 `Badge` 替代 `StatusBadge`；记录列表须复用 `DataTable`。
- **`FeedbackForm` 与 `values` / `savedValues` 脏值保护规则不可豁免**；其余可豁免规则仅在确有必要时通过 `// ui-component-exception: <reason>` 说明原因。

## 复用应用内置组件

### 页面框架与列表组件（PageHeader、DataTable）

默认模板在 `client/components/`（导入别名 `#components/*`）中预装了完整的业务壳组件：

| 组件 | 导入路径 | 核心能力 |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`、`#components/page-header` | 统一页宽、标题、描述、操作区与 `eyebrow`（`< 640px` 自动隐藏） |
| `BackButton` / `RecordLink` | `#components/back-button`、`#components/record-link` | 带父列表查询参数返回的顶部返回按钮与记录跳转链接 |
| `DataTable` 及配套件 | `#components/data-table` | 导出 `DataTable`、`DataTableColumnHeader`、`DataTablePagination`、`DataTableViewOptions`、`DataTableSortMenu`、`DataTableSearch`、`DataTableFilter` 与 `DataTableConditionFilter`；原生支持 `search` / `searchBox`、`filters` / `filterCount`（移动端自动转抽屉）、`conditions`、`summary`、`views?: DataTableViews`（列宽拖拽、冻结、密度、移动端卡片切换）、`renderCard`、`listState`、`loadingIdentity` 与 `sortableColumns` |
| `RowActions` / `ListFeedback` | `#components/row-actions`、`#components/list-feedback` | 行级操作菜单与基于 `resolveListState` 的统一加载/空态/错态展示 |

搜索栏与筛选条应直接传入 `DataTable` 的 `searchBox`、`filters` 与 `conditions` 属性，不要把 `<Input>` 手塞进自定义 `toolbar`：

```tsx
import { DataTable, DataTableConditionFilter } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

<PageContainer>
  <PageHeader title={t('orders.title')} actions={headerActions} />
  <DataTable
    columns={columns}
    data={rows}
    listState={listState}
    sortableColumns={tableState.sortableColumns}
    searchBox={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
    conditions={<DataTableConditionFilter {...conditionProps} />}
  />
</PageContainer>;
```

### 表单、状态标签与交互反馈组件

| 组件 | 导入路径 | 核心能力 |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | 统一枚举状态标签，支持 `tone?: 'neutral' | 'info' | 'warning' | 'success'` 与 `size?: 'sm'` |
| `FeedbackForm` | `#components/feedback-form` | 集成服务端 `fieldViolations` 映射、DOM 顺序错误聚焦与 `values` / `savedValues` 自动离开确认 |
| `PendingButton` | `#components/pending-button` | 基于 `usePendingFeedback`（300ms 延迟 + 10s 长等待提示），CSS Grid 占位防按钮宽度抖动 |
| 其他专用组件 | `#components/*` | `Loading`、`TaskProgress`、`FlowDiagram`、`LifecycleDiagram`、`SetupReadiness`、`AttachmentList` |

## 应用级反馈与交互原语

### 使用 useToaster 报告操作结果

所有已提交动作的结果统一通过 `@nocobase/app-client` 的 `useToaster()`（非 React 场景用 `resolveToaster(services)` / `toasterToken`）反馈，由 `client/react-providers.ts` 挂载的单一 `<Toaster />`（视口层级 `z-index: 100`）渲染：

- 不要自建消息提示组件，也不要给 Toast 添加彩色边框或强调条（状态仅通过标准图标表达）。
- `Toaster` 仅暴露 `show(options: ToastOptions): string` 与 `close(id: string): void`（`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`，错误反馈配合 `errorToastOptions(error)` 自动透传 `requestId`）。
- **运行时细节**：无 `action` 的纯文本 `error` Toast 具有 `priority: 'high'`，带 JSX 或 `action` 的保持 `priority: 'low'`；`duration: 0` 或 `type: 'loading'` 不会自动关闭；相同 `id` 会原地替换且不触发旧 `onClose`；`<Toaster />` 挂载前发出的 Toast 会被丢弃。

### FormFeedback、usePendingFeedback 与非路由关闭守卫

- **`FormFeedback` 与 `formFeedbackErrors`**：若表单使用 React Hook Form，务必关闭 RHF 自带聚焦（`shouldFocusError: false`），把焦点管理交给 `FormFeedback` 以确保按 DOM 顺序展开折叠区并聚焦首个可编辑错误控件。
- **`usePendingFeedback(busy, identity?)`**：纯展示 Hook（不承担防重提交锁），超过 `300ms` 置 `visible: true`，超过 `10,000ms` 置 `longWaiting: true`。
- **非路由组件弹窗的离开确认**：对于不走子路由、由本地 `useState` 控制开关的弹窗（或插件自有弹窗），使用 `@nocobase/app-client` 的无头原语 `useUnsavedChangesGuard(dirty?)`、`useUnsavedChanges(dirty)`（返回 `markSaved`）与 `useGuardedClose(guard, onClose)`。

### 移动端返回关闭栈与头像首字母工具

- **`useOverlayBackDismiss`**：默认模板的 `dialog.tsx`、`alert-dialog.tsx`、`sheet.tsx` 与 `drawer.tsx` 已内置移动端返回键关闭支持（视口 `< 768px` 且处于用户激活态时推入同 URL 历史栈，按系统返回键关闭浮层而不退出页面）；由路由驱动的浮层需传入 `backDismiss={false}` 交由路由接管。
- **`getAvatarInitials(name, { cjk?, fallback? })`**：统一生成头像首字母——中日韩姓名取末 2 个非空白字符，拉丁姓名取前 2 个词首字母（空值回退到 `fallback` 或 `'?'`）。

## 路由浮层与未保存修改保护

### RouteDialog、RouteDrawer 与 RouteChildPage 契约

在子路由（`presentation: { kind: 'dialog' | 'drawer' | 'child-page' }`）中，组件须返回单一稳定的 `<RouteDialog>`、`<RouteDrawer>` 或 `<RouteChildPage>` 根节点，可通过 `useRouteOverlay()` 读取浮层关闭与提交态控制。若需要向全局注入自定义 React Context 或侧栏，见下文的 [全局 React Provider](#全局-react-provider) 与 [页面与菜单](pages-and-menus.md) 中的布局扩展。

### 自动 DiscardScope 与 FeedbackForm 脏值对比

`<RouteDialog>`、`<RouteDrawer>` 与 `<RouteChildPage>` 现已**默认包裹 `DiscardScope`**。业务表单只需向 `<FeedbackForm>` 传入 `values` 与 `savedValues`（或按需在浮层上追加 `dirty?: boolean | (() => boolean)`），即可自动获得遮罩点击、`Esc`、返回与路由跳转的统一放弃确认：

```tsx
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-overlay';

export default function EditOrderDialog() {
  return (
    <RouteDialog>
      <FeedbackForm
        values={draft}
        savedValues={initialValues}
        onSubmit={handleSubmit}
      >
        {/* 表单字段 */}
        <PendingButton type="submit" pending={submission.submitting}>
          Save
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**切勿在 `<RouteDialog>` 内部再手写一套 `AlertDialog` + `useNavigationGuard` + `beforeClose`**：这会与内置 `DiscardScope` 冲突，导致用户关闭时连续弹出两次确认框。

## 全局 React Provider

当需要在整棵应用组件树外层挂载共享 React Context、全局浮层宿主或错误边界等包装组件时，在 `client/react-providers.ts` 中通过 `defineClientReactProviders()` 声明（跨页面非 React 业务服务与启停资源由 `client/service-provider.ts` 管理，见 [服务与容器](services-and-container.md)）。

追加自定义包装组件时，务必保留默认模板预置的 `theme`（`'root'` 层）与 `toaster`（`'application'` 层）：

```ts
// client/react-providers.ts
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

import { Toaster } from '#components/ui/toast';

import { WorkspaceUiProvider } from './providers/workspace-ui-provider.js';
import { AppThemeProvider } from './theme/theme-provider.js';

export const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    { name: 'theme', layer: 'root', component: AppThemeProvider },
    // 模板唯一的 Toast 宿主，页面不要重复挂载第二个 Toaster
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` 渲染的组件树由外到内固定为：`<BrowserRouter>` → `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` → 模板固定层（`AppI18nProvider`、`AppSidebarPreferenceProvider`）→ 按层级排序的 `reactProviders`（`'root'` → `'application'` → `'extension'`）→ **`<RoutesQueryClientProvider>`** → `<AppRouter>`。编写 `client/react-providers.ts` 时需遵守三条硬约束：

- **层级隔离**：应用代码只能声明 `layer: 'root'`（如全局主题、错误边界）或 `layer: 'application'`（默认层，如 `toaster` 与业务界面上下文）；`'extension'` 仅限客户端插件使用（如认证与授权 Provider），跨层声明会在启动时抛错。
- **同层拓扑排序**：可通过 `before` 与 `after` 控制同层包裹顺序，引用目标必须写成完整包限定 ID（`<packageName>:<name>`），不可跨层引用且不允许循环依赖（排序算法与插件装配规则详见 [插件装配机制](../../framework/plugin-assembly.md)）。
- **可用路由与容器 Hooks，但不能读取页面 Query 缓存**：由于 `<BrowserRouter>` 与 `<ClientApplicationContext.Provider>` 位于外层，React Provider 内可以安全使用 `useService()`、翻译与 React Router Hooks；而 `<RoutesQueryClientProvider>` 位于所有 `reactProviders` 最内层（并在登录态切换时随授权 Provider 重建清空），因此任何 React Provider 内都无法读取路由页面的 TanStack Query 缓存——跨路由共享业务数据应交给客户端服务或路由内部组件处理。

## 使用 NocoBase UI Library 与维护组件源码

### 配置 Registry、添加区块与管理 devDependencies

默认模板已在 `components.json` 中配置 `@nocobase` 源（`https://ui.nocobase.com/r/{name}.json`）。添加新基础组件或业务区块时，务必加上 `yes n |` 防止覆盖已定制的基础组件，并将客户端新增依赖移至 `devDependencies`（客户端代码在构建时打包，`dependencies` 中仅保留服务端依赖与带 `^` 范围的 `@nocobase/i18n`）：

```bash
# 添加 shadcn 基础组件或 @nocobase 业务区块（自动跳过覆盖已有文件）
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

需要日期选择器时，先添加 `calendar` 组件并将 `react-day-picker` 移到 `devDependencies`，再组合成应用级 `DatePicker`，避免使用原生 `<input type="date">`。

### 禁止覆盖的七个定制基础组件与升级同步

以下 **7 个** `client/components/ui/` 文件包含 NocoBase 专属集成，升级或运行 `shadcn add` 时**严禁直接覆盖**：

1. `dialog.tsx`（`useOverlayBackDismiss`、`backDismiss`、`forceRender` 遮罩、`useTranslation`）
2. `alert-dialog.tsx`（`useOverlayBackDismiss`、`backDismiss`、`forceRender`）
3. `sheet.tsx`（`useOverlayBackDismiss`、`backDismiss`、`forceRender`、`useTranslation`）
4. `drawer.tsx`（基于 `@base-ui/react/drawer` 而非 `vaul`，集成 `useOverlayBackDismiss` 与 `useTranslation`）
5. `spinner.tsx`（导出品牌 `BrandSpinner`）
6. `toast.tsx`（Base UI Toast 管理器、`BrandSpinner`、`useTranslation`）
7. **`sidebar.tsx`**（导出 `SidebarExpandedScope`，供个人设置弹窗模式使用）

升级上游组件时，先通过 `pnpm exec shadcn diff <name>` 检查差异，再手工合并到业务定制代码中并运行 `pnpm lint` 与 `pnpm test` 验证。

## 相关文档

- 语义主题变量、亮暗色切换与紧凑/默认密度预设：[主题与样式](themes-and-styles.md)
- 注册页面路由、布局、弹窗/抽屉呈现方式与菜单入口：[页面与菜单](pages-and-menus.md)
- 为组件文案、轻提示与空状态接入前端多语言翻译：[多语言](i18n.md)
- NocoBase UI 组件库的业务区块与页面形态总览：[使用手册 › UI 组件库](../../../manual/foundation/ui-components.md)
