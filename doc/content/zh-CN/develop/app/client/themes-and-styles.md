---
title: 主题与样式
metaDescription: "使用 NocoBase 3 语义主题变量与 Tailwind v4 样式规范编写界面，理解 compact 与 default 预设及组件密度补偿，注册自定义主题预设、通过 useAppTheme 同步账号偏好，并配置品牌 Logo 回退链与布局外观。"
---

NocoBase 3 前端样式建立在 Tailwind CSS v4 与语义主题变量之上。颜色、间距、字号、圆角和阴影集中在主题样式文件中维护，业务页面、shadcn 基础组件与 NocoBase UI Library 区块都会自动随主题预设和明暗模式切换。

## 明暗模式与主题预设体系

### 语义 Token 清单与 Tailwind v4 阴影映射

默认模板的 `client/styles.css` 按固定顺序导入样式：先 `@import './theme/themes/default.css'`（**必须排在首位作为基准**），再导入 `compact.css` 与自定义预设；同时在 `@theme` 中重置 `--shadow-*: initial` 并用 `@utility shadow-*` 映射为 `shadow-(--shadow-*)`，确保阴影保持为运行时 CSS 变量而非静态编译值。

每套内置预设包含的语义变量完整清单如下：

| 作用域 | 数量 | 涵盖变量 |
| --- | --- | --- |
| 亮色模式（79 项） | 32 核心色 + 4 状态色 + 3 认证品牌色 + 40 排版/尺寸/阴影 | 32 核心色（含 `--hover`，映射为 `bg-hover`）、4 状态色（`--status-success`、`--status-success-background`、`--status-warning`、`--status-warning-background`）、3 认证品牌色（`--auth-brand-background`、`--auth-brand-highlight`、`--auth-brand-muted`）、4 字体栈、`--spacing`、26 项 `--text-*` 字号与行高、7 项 `--shadow-*`、`--app-content-max-width: 1440px` 与 `--radius: 0.5rem` |
| 暗色模式（36 项） | 32 核心色 + 4 状态色 | 覆盖暗黑表面、前景色、边框、`--hover` 与 4 状态色 |
| 全局布局变量（`styles.css`） | 辅助常量 | `--app-header-height: calc(var(--spacing) * 16)` 以及 `.theme-preview` 缩略预览缩放变量（`--preview-pad`、`--preview-gap`、`--preview-row`） |

### compact 与 default 预设差异及组件密度补偿

默认模板注册了 `compact`（默认紧凑密度）与 `default`（宽松密度）两套预设：

- **基础密度差异**：`default.css` 使用 `--spacing: 0.25rem`，`compact.css` 使用 `--spacing: 0.225rem`。
- **组件级密度补偿**：`compact.css` 并非只改 `--spacing`，还针对 `[data-slot='switch']` 与 `[data-slot='chart']:has(.recharts-pie)` 单独重置 `--spacing: 0.25rem`，防止开关和饼图在紧凑预设下变形。
- **测试允许差异范围**：`tests/client/theme-tokens.test.ts` 允许预设间在 `--spacing`、`--radius` 与 `--text-*` 上有差异（并断言 `compact` 的 `--spacing` 小于 `default`），同时强制要求非尺寸类颜色与字体 Token 保持完整一致。

## 使用主题变量编写组件

### 颜色、悬停、状态标签与交互反馈

编写业务组件时只使用语义类，不硬编码 Tailwind 调色板（如 `bg-blue-600`）或十六进制色值（默认模板的 `pnpm lint` UI 检查会直接拦截）：

- **表面与文字**：`bg-background`、`bg-card`、`bg-muted`、`text-foreground`、`text-muted-foreground`、`border-border`。
- **行悬停与焦点**：表格行、菜单项和可点击卡片使用语义悬停类 `hover:bg-hover`（底层映射到 `--hover`）。
- **状态指示**：枚举状态统一使用 `#components/status-badge` 的 `<StatusBadge tone="neutral | info | warning | success" />`，避免用实心主色 `<Badge>` 表示业务状态。

### 间距、圆角、字体与滚动条约定

- 间距、圆角与字号直接使用标准 Tailwind 阶梯类（`p-4`、`gap-3`、`rounded-md`、`text-sm`），自动随 `--spacing`、`--radius` 与 `--text-*` 响应预设切换，避免任意像素值（如 `p-[13px]`）。
- `client/styles.css` 默认对滚动容器采用自动隐藏滚动条（`[data-scrolling]` 激活显示）；如果宽表格或代码块需要始终显示横向滚动条，为容器添加 `.scroll-shown` 类。

## 定制与新增主题预设

### 修改现有预设与 theme-tokens 测试契约

修改 `client/theme/themes/default.css` 或 `compact.css` 后，运行 `pnpm test` 会触发 `tests/client/theme-tokens.test.ts`：

- 校验所有已注册预设均完整定义 32 项核心色、全部共享 Token 以及结构一致的 `.theme-preview` 预览选择器。
- 校验 Tailwind 编译出的颜色、字体、字号、间距、阴影与圆角类均指向 `var(--...)` 运行时变量。

### 注册自定义主题预设与移动端 theme-color

新增一套自定义主题预设（例如 `brand`）需要完成四步（注意 `package.json#imports` **没有 `#theme/*` 别名**，引用 `client/theme/` 下的模块请使用相对路径）：

1. 在 `client/theme/themes/brand.css` 中定义 `[data-theme='brand']`、`.dark[data-theme='brand']` 与 `.theme-preview[data-theme='brand']` 全部必需变量。
2. 在 `client/styles.css` 中于 `default.css` 之后导入 `@import './theme/themes/brand.css'`。
3. 在 `client/theme/theme-presets.ts` 中追加预设条目（该文件同时被前端切换器与服务端 `server/config/client.ts` 读取用于校验合法预设 ID）：

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. 在 `client/locales/en-US.ts`、`client/locales/zh-CN.ts` 与 `client/locales/ja-JP.ts` 中补齐 `appearance.themes.brand` 文案。
5. **移动端浏览器顶栏色同步**：`client/theme/theme-preferences.ts` 中的 `applyThemeColor()` 当前将 `<meta name="theme-color">` 硬编码为 `#002ad1`（亮色）与 `#070707`（暗色）；如果自定义品牌主色有变化，需一并更新该常量。

## 运行时读取与切换外观

### 使用 useAppTheme 与账号偏好同步

`AppThemeProvider` 由 `client/react-providers.ts` 挂载在 `'root'` 层（`name: 'theme'`），组件通过 `useAppTheme()` 读取或切换外观：

```tsx
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} / {mode}
    </button>
  );
}
```

- **首屏防闪烁初始化**：`client/index.tsx` 在 React 挂载前同步执行 `initializeTheme(base, presets)`，从 `localStorage` 键 `nocobase:<encodedBase>:theme:color-scheme` 与 `nocobase:<encodedBase>:theme:preset` 或运行时默认值立即写入 `<html>` 属性。
- **登录后账号偏好同步**：`AppLayout` 挂载的 `ThemeAccountSync` 将 `theme.mode` 与 `theme.preset` 双向同步到 `@nocobase/app-plugin-users/client/preferences`（`useUserPreferenceStore`）。

### 跨标签隔离与保存失败回滚机制

- **已登录跨标签隔离**：用户登录后，为了防止同一浏览器另一标签页登录了不同账号时通过 `localStorage` 劫持当前页面外观，`AppThemeProvider` 会主动屏蔽 `StorageEvent` 跨标签主题同步；未登录访客态仍保持跨标签同步。
- **保存失败自动回滚**：在线保存账号主题偏好失败时，`ThemeAccountSync` 会通过 `useToaster()` 弹出错误提示并将界面回滚到保存前的模式与预设。

## 配置品牌与布局外观

### 标题、Logo 多变体回退链与水印规则

在 `config/config.yaml` 的 `client.app` 段中配置站点标题、默认外观与品牌资源：

```yaml
client:
  app:
    title: Acme Commerce
    defaultColorScheme: system # light | dark | system
    defaultTheme: compact
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
      mark: /assets/mark.svg
      markDark: /assets/mark-dark.svg
    favicon: /assets/favicon.png
    watermark: "" # '' 关闭水印；省略使用默认几何水印；支持路径、https URL、data:image/ 或旧版 boolean
```

品牌资源解析遵循以下精确规则：

- **Logo 多变体回退链**：若 `logo` 为对象，基准值 `base = light ?? mark ?? dark ?? markDark`；`light = base`、`dark = dark ?? base`、`mark = mark ?? base`，而 **`markDark` 回退链为 `markDark -> mark -> dark -> light`**（并非直接回退到 `light`）。只要配置了任意自定义 Logo，`customLogo` 即为 `true`，登录与注册页会自动隐藏 NocoBase 营销侧栏。
- **服务端 HTML 注入与 `og:image` 规则**：服务端在返回 HTML 时重写 `<title>`、替换 `<link rel="icon">`（保留 `apple-touch-icon` 与 `mask-icon`），并按 **`mark -> light -> dark -> markDark`** 顺序设置 `og:image` 与 `twitter:image`。内联 `data:image/` 可用于 `favicon` 与前端 Logo，但**不能用于 `og:image` / `twitter:image`**；根相对路径仅在配置了 `app.publicOrigin` 时才会转为绝对 URL。

### 侧边栏样式、页脚配置与公开配置边界

- **侧边栏外观**：`client.layout.sidebarVariant` 支持 `'sidebar'`、`'floating'` 与 `'inset'`（`'inset'` 模式下布局会重映射内容区背景变量）。
- **侧边栏页脚与商业版门控**：`client.layout.sidebarFooter` 支持 `'default'`、`'compact'`、`false` 或自定义对象 `{ title, subtitle?, href? }`。需注意：**自定义对象形式仅在专业版（Pro）与企业版（Enterprise）生效**，社区版会静默回退到 `'default'`。
- **配置读取边界**：`client.app.*` 与 `client.layout.*` 属于客户端配置段，前端通过 `app.config.get('app.title')` 读取；切勿与服务端公开配置 `app.config.public.get(...)` 混淆（详见 [服务与容器](services-and-container.md)）。

## 验证主题效果

调整主题或品牌配置后，执行三项检查：

1. 运行 `pnpm test` 通过 `tests/client/theme-tokens.test.ts` 变量完整性与编译映射测试。
2. 运行 `pnpm lint` 确认新增业务页面未引入硬编码颜色或非法任意尺寸。
3. 在浏览器中分别切换亮色 / 暗色与 `compact` / `default`（及自定义预设），抽检表格悬停、开关、弹窗、状态标签与登录页品牌面板的对比度与对齐效果。

## 相关文档

- shadcn 组件约定、受保护基础组件与 UI Library 接入：[前端组件](components.md)
- 读取服务端动态下发的 `client.app.*` 品牌与默认主题配置：[配置](configuration.md)
- 配置侧边栏变体、页面布局与导航菜单结构：[页面与菜单](pages-and-menus.md)
- 管理员在后台直接修改品牌 Logo、水印、默认主题与侧栏样式：[使用手册 › 外观](../../../manual/foundation/appearance.md)
