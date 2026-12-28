---
title: 主题与样式
metaDescription: "掌握 NocoBase 3 前端主题与 Tailwind CSS v4 样式开发：主题预设与运行时变量机制、语义颜色与表面层级速查、定制品牌主色与新增主题预设、通过 useAppTheme 读写与同步外观，以及主题契约测试与交互预览验收。"
---

NocoBase 3 前端样式建立在 Tailwind CSS v4 与运行时语义 CSS 变量之上。颜色、间距、字号、行高、圆角和阴影集中在主题样式文件中维护，业务页面、shadcn 基础组件与 NocoBase UI Library 区块都会随明暗模式与主题预设即时切换，无需重新构建。

> [!TIP]
> 如果只需要修改应用名称、Logo、Favicon、水印、全站默认外观或侧栏样式，无需改动代码：管理员可直接在后台在线配置（见 [使用手册 › 外观](../../../manual/foundation/appearance.md)），或通过 `config.yml` 的 `client.*` 段设置（字段字典见 [配置项参考](../../reference/configuration.md)）。本篇聚焦样式编写、主题代码定制与运行时外观 API。

## 主题体系与工作原理

应用前端通过 `client/styles.css` 将预设变量接入 Tailwind CSS v4：

- **运行时切换机制**：`AppThemeProvider` 将当前预设写入 `<html>` 的 `data-theme="<id>"`，`next-themes` 将配色模式写入 `.light` / `.dark` 类名与 `color-scheme`；`@theme inline` 把语义类直接映射到运行时变量（例如 `bg-card` 编译为 `var(--card)`，`p-4` 编译为 `calc(var(--spacing) * 4)`）。
- **阴影运行时适配**：Tailwind 默认会把命名阴影静态编译成字面量。`client/styles.css` 在 `@theme` 中将 `--shadow-2xs` 至 `--shadow-2xl` 重置为 `initial`，再用 `@utility shadow-*` 映射为 `@apply shadow-(--shadow-*)`，确保阴影同样随主题变量实时生效且保留与 `ring-*` 的组合能力。
- **预设导入顺序**：`client/styles.css` 必须将 `@import './theme/themes/default.css'` 排在所有预设首位——只有 `default.css` 同时声明了裸 `:root` 与 `:root.dark` 作为未挂载预设时的兜底值，其余预设排在其后。

默认模板内置两套预设，共享全部颜色、字体与阴影，仅在密度与行高上区分：

| 预设 ID | 界面名称 | 定位 | `--spacing` | 行高 |
| --- | --- | --- | --- | --- |
| `compact` | 紧凑（Compact） | `themePresets` 首项，默认与内置回退预设 | `0.225rem` | 略紧于 Tailwind 默认值 |
| `default` | 宽松（Spacious） | 留白更充裕的替代预设 | `0.25rem` | Tailwind 默认行高 |

`default` 因历史兼容原因保留该 ID（浏览器缓存与 `config.yml` 均按 ID 存储），界面标签为「宽松」而非「默认」，请勿改回「默认」。在 `compact.css` 中，除调整 `--spacing` 与 `--text-*--line-height` 外，还针对两类固定像素组件做了密度补偿：`[data-slot='switch']` 按 `default` / `sm` 尺寸以 `calc(var(--spacing) * ...)` 重写开关轨道宽高，`[data-slot='chart']:has(.recharts-pie)` 局部恢复 `--spacing: 0.25rem`，避免固定半径的饼图环变细。

## 使用语义变量编写样式

### 语义颜色与表面层级

编写业务页面与组件时只使用语义类，不硬编码 Tailwind 调色板（如 `bg-blue-600`、`text-gray-500`）或十六进制色值：

| 用途 | 推荐语义类或变量 | 避免写法 |
| --- | --- | --- |
| 页面底色 | `bg-background` | `bg-white`、`bg-gray-50` |
| 卡片与面板 | `bg-card text-card-foreground` | `bg-white` |
| 浮层（弹窗、抽屉、菜单） | `bg-popover text-popover-foreground` | 手写固定背景色 |
| 弱化底色与次要文字 | `bg-muted`、`text-muted-foreground` | `bg-gray-100`、`text-gray-500` |
| 正文与主操作 | `text-foreground`、`bg-primary text-primary-foreground`、`text-primary` | `text-black`、`bg-blue-600` |
| 悬停与高亮项 | `hover:bg-hover`、`bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| 危险操作与错误 | `text-destructive`、`bg-destructive/10`（暗色 `/20`） | `bg-red-500` |
| 边框、输入框与焦点 | `border`（默认 `border-border`）、`border-input`、`ring-ring` | `border-gray-200` |
| 图表系列 | `fill-chart-1` 至 `fill-chart-5`、`var(--chart-1)` 至 `var(--chart-5)` | 硬编码色值 |
| 侧边栏 | `bg-sidebar`、`text-sidebar-foreground`、`border-sidebar-border` | 在侧栏内覆写 `--card` |

遵循四条界面配色约定：

- **按表面层级选底色**：`bg-background`（页面）→ `bg-card`（卡片面板）→ `bg-popover`（弹窗与下拉浮层）。侧边栏处于 `inset` 样式时，布局还会自动将内容区的 `--background` 重映射为 `var(--card)`，使用语义类即可自动适配亮暗模式与所有布局变体，一般无需额外写 `dark:` 前缀。
- **没有 `--destructive-foreground`**：危险按钮与提示使用 `text-destructive` 搭配淡底色 `bg-destructive/10`（暗色 `/20`），因此 `--destructive` 在亮暗两种模式下都必须对页面、卡片和浮层具备足够对比度。
- **边框区分分割线与输入框**：`--border` 刻意比 `--input` 更淡，用于卡片、表格与分隔线；表单输入框保持 `border-input`，确保输入区域清晰可见。
- **状态标签与图表**：枚举状态统一使用 `#components/status-badge` 的 `<StatusBadge>`（`tone` 取 `'neutral'`、`'info'`、`'warning'` 或 `'success'`，底层读取 `--status-success*`、`--status-warning*` 等状态变量），不要直接用实心主色 `<Badge>` 表达业务状态；Recharts 图表在 `ChartConfig` 中绑定 `'var(--chart-1)'` 至 `'var(--chart-5)'`（`--chart-1` 默认跟随 `var(--primary)`）。

### 间距、字号、圆角、阴影与全局样式

- **遵循主题阶梯类**：间距、尺寸、字号、圆角与阴影直接使用标准 Tailwind 类（`p-4`、`gap-3`、`h-8`、`text-sm`、`rounded-md`、`shadow-sm`），自动响应 `--spacing`、`--text-*`、`--radius`（`rounded-sm` 至 `rounded-4xl` 由 `--radius` 按 `0.6x` 到 `2.6x` 推导）与 `--shadow-*`。`pnpm lint` 内置的 UI 检查会拦截业务页面中的硬编码颜色与任意像素值（如 `text-[13px]`、`p-[7px]`）；确需固定尺寸时，在上一行添加 `// ui-component-exception: <reason>` 说明原因。
- **字体与内容宽度**：`body`、`h1` 至 `h6`、`code`/`pre` 已全局绑定 `--font-sans`、`--font-heading` 与 `--font-mono`。内容区最大宽度由 `--app-content-max-width`（默认 `1440px`）控制且不随 `--spacing` 缩放；需要铺满内容列的页面在路由上声明 `layout: 'fullWidth'` 即可（见 [页面与菜单](pages-and-menus.md)）。
- **复用 `client/styles.css` 全局兜底规则**：默认样式表已经为应用和插件页面统一了可点击元素的手型光标、2px 半透明焦点环（不要在单个控件上用 `focus-visible:ring-*` 覆盖）、表格表头与悬停行底色（`--hover`）、紧凑 Badge 尺寸以及滚动时显现的细滚动条（`[data-scrolling]`）。如果宽表格或看板需要常显横向滚动条，为滚动容器添加 `.scroll-shown` 类。

## 定制品牌主色与新增主题预设

### 调整品牌主色或现有预设

如果只需将全站品牌主色从默认蓝换成企业自有颜色，不必新增预设：

1. **双文件同步修改变量**：在 `client/theme/themes/compact.css` 与 `client/theme/themes/default.css` 的亮色和暗色规则中，同时修改 `--primary` 与 `--primary-foreground`（以及需要联动时的 `--accent`、`--accent-foreground`）。`--ring`、`--chart-1`、`--sidebar-primary` 与 `--sidebar-primary-foreground` 均引用 `var(--primary)`，会自动跟随更新。
2. **遵守双预设一致性契约**：`tests/client/theme-tokens.test.ts` 要求 `compact.css` 与 `default.css` 在亮暗规则中，除 `--spacing`、`--radius` 与 `--text-*` 外**完全一致**。凡修改颜色、字体、阴影或 `--app-content-max-width`，必须同时更新这两个文件；若更换字体栈，确保每条预设规则都保留 `--font-heading` 声明并提供中文字体回退。
3. **同步移动端顶栏色与首屏加载色**：品牌主色变更后，同步更新 `client/theme/theme-preferences.ts` 中的 `THEME_COLORS`、`index.html` 的 `<meta name="theme-color">` 以及 `.app-bootstrap-loading` 中的初始颜色，避免首屏加载和移动端浏览器顶栏闪出旧品牌色。

### 新增一套自定义主题预设

需要让用户在原有预设之外自由切换专属主题（例如新增 `brand` 预设）时，按以下五步完成。注意默认模板 `package.json#imports` **没有 `#theme/*` 别名**，引用 `client/theme/` 模块请使用相对路径。

1. **创建预设样式文件并写准四个选择器**：按目标密度复制 `compact.css` 或 `default.css` 为 `client/theme/themes/brand.css`（文件名须与预设 ID 完全一致，ID 仅使用小写字母、数字与连字符）。如果从 `default.css` 复制，**务必删除裸 `:root` 与 `:root.dark` 选择器**。亮色规则必须定义全部 32 项核心色、4 项状态色及字体、字号、间距、圆角、阴影与 `--app-content-max-width`；暗色规则定义全部 32 项核心色与 4 项状态色。四个选择器须严格保持以下写法（含单引号，供单测精确匹配）：

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* 从 compact.css 或 default.css 复制完整变量后，按需调整颜色与圆角 */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... 其余核心色、状态色、字体、字号、间距、阴影与 --app-content-max-width */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... 暗色模式下的 32 项核心色与 4 项状态色 */
}
```

2. **在 `client/styles.css` 中导入**：将新预设追加在 `default.css` 与 `compact.css` 之后：

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **在 `client/theme/theme-presets.ts` 中注册**：追加条目并保持 `compact` 位于首位（首项作为内置回退预设，多项模板测试依赖此顺序）。该清单同时被前端切换器与服务端 `server/config/client.ts` 读取，`ThemePresetId` 类型与 `client.app.defaultTheme` 校验会自动生效：

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **在 `client/locales/*.ts` 中补齐多语言名称**：在 `en-US.ts`、`zh-CN.ts` 及其他应用语言文件中扩展 `appearance.themes`，**务必先展开系统分组**，避免覆盖整组系统外观文案（详见 [多语言](i18n.md)）：

```ts
// client/locales/zh-CN.ts
const zhCN: AppResource = {
  ...systemZhCN,
  ...fileUi,
  appearance: {
    ...systemZhCN.appearance,
    themes: {
      ...systemZhCN.appearance.themes,
      brand: '品牌绿',
    },
  },
};
```

5. **按需同步顶栏色并复用内置入口**：注册完成后，账号菜单的「主题」子菜单以及「个人设置 › 偏好设置」的缩略图预览卡片（依赖 `.theme-preview[data-theme='brand']`）会自动渲染新预设，无需另建切换组件。如果新预设成为默认主题且主色变化明显，可同步调整 `THEME_COLORS` 与 `index.html`。

### 移除自定义预设

移除自定义预设时，同步删除四处：`client/theme/theme-presets.ts` 条目、`client/styles.css` 中的 `@import`、`client/theme/themes/<id>.css` 文件以及各语言文件中的 `appearance.themes.<id>`。若 `config.yml` 或后台外观仍指向该预设，需一并更新；用户浏览器中残留的旧 ID 会在启动时自动忽略并回退到默认预设，无需数据迁移。请勿删除或重排内置的 `compact` 与 `default` 预设。

## 运行时读取与切换外观

### 使用 useAppTheme 与优先级解析

`AppThemeProvider` 由 `client/react-providers.ts` 挂载在 `'root'` 层（`name: 'theme'`），组件中通过 `useAppTheme()` 读取当前外观或触发切换：

```tsx
import { Button } from '#components/ui/button';
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <Button
      variant="outline"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} ({mode})
    </Button>
  );
}
```

- **使用 `useAppTheme()` 而非 `useTheme()`**：`client/theme/index.ts` 也再导出了 `next-themes` 的 `useTheme()`，但 `useTheme().setTheme()` 只修改当前浏览器本地状态，不会同步保存到已登录用户的账号偏好。修改外观一律调用 `useAppTheme()`，不要自行读写存储键或直接修改 `<html>` 属性。
- **不要在 `AppThemeProvider` 上直接传 `defaultTheme` prop**：首屏初始化函数 `initializeTheme()` 读取不到 React prop，会导致挂载瞬间闪屏切换；全站默认值应通过 `config.yml` 的 `client.app.defaultColorScheme` / `client.app.defaultTheme` 或后台「系统设置 › 外观」设置。

配色模式与主题预设各自独立按以下优先级解析：

| 优先级 | 配色模式（`mode`） | 主题预设（`preset`） |
| --- | --- | --- |
| 1. 已登录账号偏好 | 用户偏好 `theme.mode` | 用户偏好 `theme.preset` |
| 2. 浏览器本地缓存（未登录或首屏） | `localStorage` 中的有效模式 | `localStorage` 中已注册的预设 ID |
| 3. 应用默认配置 | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. 内置回退 | `system` | `themePresets` 首项（`compact`） |

### 首屏防闪烁、账号同步与跨标签隔离

- **首屏防闪烁初始化**：`client/index.tsx` 在 React 挂载前同步调用 `initializeTheme(resolveAppBase(), presetIds)`，读取按部署路径隔离的存储键 `nocobase:<scope>:theme:color-scheme` 与 `nocobase:<scope>:theme:preset`（同域下多应用互不串扰），立即写入 `<html>` 属性与 `<meta name="theme-color">`，并清理非法缓存值。
- **登录后账号双向同步**：`AppLayout` 挂载的 `ThemeAccountSync` 将 `theme.mode` 与 `theme.preset` 双向同步到 `@nocobase/app-plugin-users/client/preferences`（`useUserPreferenceStore`）。从未设置过偏好的账号会回退到应用默认配置，不会继承同一浏览器上先前登录者的外观选择。
- **已登录跨标签隔离与失败回滚**：用户登录后，`AppThemeProvider` 会屏蔽 `StorageEvent` 跨标签监听，防止同一浏览器另一标签页登录不同账号时通过共享 `localStorage` 劫持当前页外观（未登录访客态仍保持跨标签同步）。在线保存账号偏好失败时，`ThemeAccountSync` 会通过 `useToaster()` 弹出错误提示并将界面回滚到保存前的模式与预设。

## 验证与排查

修改主题变量、预设清单或样式代码后，按三步完成验证：

1. **运行主题与文案契约测试**：

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` 会校验每个已注册预设的 32 项核心色与非颜色变量完整性、四组选择器完全一致、`compact` 与 `default` 仅允许尺寸差异，并真实调用 Tailwind 编译 `client/styles.css` 确认颜色、字体、字号、间距、圆角与阴影类全部指向 `var(--...)` 运行时变量；`pnpm lint` 负责拦截业务页面中的硬编码颜色与任意尺寸。

2. **使用内置交互式预览夹具核对视觉**：启动 `pnpm dev` 后，在浏览器打开 `<应用挂载地址>/tests/fixtures/theme-tokens.html`（例如 `http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`）。该页面集中渲染了侧栏、主题菜单、按钮、输入框、浮层、卡片、图表色板以及全部圆角与阴影，并与主应用共用存储键。
3. **抽检亮暗对比度与响应密度**：在主应用中分别切换亮色 / 暗色与 `compact` / `default`（及自定义预设），重点核对正文与 `--primary-foreground` 在对应背景上的可读对比度、图表系列与 `--card` 至少 `3:1` 的图形对比度，以及开关、弹窗、状态标签与移动端的对齐效果。

## 相关文档

- shadcn Base UI 约定、全局 React Provider 与 UI Library 接入：[前端组件](components.md)
- 双通道客户端配置与 `server/config/client.ts` 外壳覆写机制：[配置](configuration.md)
- 维护 `client/locales/` 与扩展系统文案分组：[多语言](i18n.md)
- `client.app.*` 与 `client.layout.*` 外观配置项字典：[配置项参考](../../reference/configuration.md)
- 管理员在线配置应用名称、Logo、水印、默认外观与侧栏样式：[使用手册 › 外观](../../../manual/foundation/appearance.md)
