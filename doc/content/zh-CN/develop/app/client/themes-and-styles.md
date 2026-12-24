---
title: 主题与样式
metaDescription: 使用语义主题变量编写 NocoBase 3 界面，理解 compact 与 default 预设差异，在 client/theme/theme-presets.ts 注册自定义主题预设，并配置品牌与默认外观。
---

业务界面沿用应用已有的 shadcn 组件和语义主题变量。颜色、间距、字体和圆角在主题文件中调整，列表、表单、弹窗便能一起适配外观变化。NocoBase UI Library 的组件和业务区块也遵循这套组件约定。

商品目录示例基于默认模板 `1.0.0-beta.85`，包含商品列表、编辑弹窗和三种主题预设。商品编辑仅保存在内存中，刷新即复原；外观偏好使用模板的浏览器存储机制。可先[运行示例](#示例源码与运行)，再逐项操作。

## 明暗模式与主题预设

外观包含两项独立设置：

- **明暗模式**：`light`、`dark` 或 `system`，决定使用浅色还是深色规则。`system` 跟随操作系统。
- **主题预设**：决定配色、字体、密度、圆角和阴影。一个预设同时支持浅色和深色，切换预设不会改变明暗模式。

默认模板内置两套预设，共享相同的颜色（32 个核心颜色变量及 4 个状态色变量）、字体、阴影和 `--app-content-max-width`（`1440px`），仅在密度上不同：

| 预设 ID | 显示名称 | 定位 | `--spacing` | `--radius` | 行高 |
| --- | --- | --- | --- | --- | --- |
| `compact` | 紧凑（Compact） | `themePresets` 首位：默认值与回退值 | `0.225rem` | `0.5rem` | 比 Tailwind 默认更紧凑 |
| `default` | 宽松（Spacious） | 更宽敞的备选方案；`default.css` 同时承载裸 `:root` 与 `:root.dark` 回退规则 | `0.25rem` | `0.5rem` | Tailwind 默认值 |

`default` 是历史保留的预设 ID，并不是“自动选用默认主题”的指令，因此在界面上标注为**宽松（Spacious）**。下方示例额外注册了一套 `brand` 品牌预设。

这些文件属于应用模板，可在自己的应用内维护：

| 文件 | 用途 |
| --- | --- |
| `client/theme/themes/*.css` | 各预设的浅色、深色与 `.theme-preview` CSS 变量规则 |
| `client/styles.css` | 导入预设（保持 `default.css` 最先）并将变量连接到 Tailwind 类名 |
| `client/theme/theme-presets.ts` | 预设注册表（`id` 与 `labelKey`），供客户端界面与 `server/config/client.ts` 共同读取 |
| `client/theme/theme-provider.tsx`、`theme-context.ts`、`theme-account.tsx` | `AppThemeProvider`、`useAppTheme()` 与 `ThemeAccountSync`（账号偏好持久化与跨标签页同步） |
| `client/theme/theme-settings.tsx`、`client/pages/me/appearance.tsx` | 账号菜单**主题**子菜单与**个人设置 › 偏好设置**预览卡片 |
| `client/theme/theme-preferences.ts` | 存储 key、配置默认值读取以及启动时调用的 `initializeTheme()` |

已有 `AppThemeProvider` 在应用根部注册。业务组件直接消费其状态，不需要新增 Provider，也不需要重新执行 `shadcn init` 或 `shadcn apply`。

## 使用主题变量编写组件

### 颜色与交互状态

使用表示用途的类名，而不是固定颜色。例如，商品目录的面板使用 `bg-card text-card-foreground`，辅助文字使用 `text-muted-foreground`：

```tsx
// client/pages/products/index.tsx，组件内的面板结构
<section className='overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-sm'>
  <div className='flex flex-col gap-2 border-b border-border p-6'>
    <h2 className='font-heading text-lg font-semibold'>{t('products.inventory')}</h2>
    <p className='text-sm text-muted-foreground'>{t('products.editHint')}</p>
  </div>
  <DataTable columns={columns} data={products} pagination={false} getRowId={(product) => product.id} />
</section>
```

`DataTable` 是应用已有的表格组件，`columns` 和 `products` 来自该页面。完整导入、列定义和数据见[商品页源码](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/index.tsx)。

常用颜色按用途成对选择：

| 用途 | 类名 |
| --- | --- |
| 页面 | `bg-background text-foreground` |
| 卡片、面板 | `bg-card text-card-foreground` |
| 浮层 | `bg-popover text-popover-foreground` |
| 主要操作 | `bg-primary text-primary-foreground` |
| 辅助说明 | `text-muted-foreground` |
| 分隔线、错误文字 | `border-border`、`text-destructive` |

按钮、输入框和弹窗优先复用已有组件，它们已处理悬停、焦点和禁用状态。枚举状态使用 `#components/status-badge` 的 `StatusBadge`，它会读取 `--status-success`、`--status-success-background`、`--status-warning`、`--status-warning-background` 以及 `--primary` 与 `--muted`。表单校验失败时设置 `aria-invalid`，同时显示文字错误，不能只改变颜色。商品编辑表单的实现见[表单源码](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/edit.tsx)。

在示例页选择 **Light → Compact**，可看到面板、表格和状态标签；再选择 **Dark**，相同组件便使用深色变量。

![紧凑预设下的商品列表与语义颜色](https://static-docs.nocobase.com/v3/core/themes-and-styles/compact-light.png)

### 间距、圆角与字体

尺寸同样使用主题类。上面的 `p-6` 读取 `--spacing`，`rounded-lg` 读取 `--radius`，`shadow-sm` 读取 `--shadow-sm`。`font-heading` 用于标题，`font-sans` 用于正文，`font-mono` 用于代码或 SKU。

```tsx
// client/pages/products/index.tsx，SKU 列的内容
<code className='text-sm text-muted-foreground'>{row.original.sku}</code>
```

`text-sm` 同时使用字号与行高变量。只修改字号而保留不合适的固定高度，可能使输入框或按钮裁切文字；调整密度后应一起检查这些组件。

选择 **Spacious**，商品表格与面板间距会增大，颜色保持一致。选择 **Brand**，还可以看到衬线标题与更大的圆角，效果见[注册自定义主题预设](#注册自定义主题预设)。

![宽松预设下的商品列表](https://static-docs.nocobase.com/v3/core/themes-and-styles/default-light.png)

## 定制主题预设

### 修改现有预设

直接修改对应 CSS 文件。示例把 `compact.css` 的 `--spacing` 从模板的 `0.225rem` 调整为 `0.21rem`：

```css
/* client/theme/themes/compact.css，已有规则中的变量 */
:root[data-theme='compact'],
.theme-preview[data-theme='compact'] {
  /* 保留其余变量 */
  --spacing: 0.21rem;
}
```

选择 **Compact** 后，商品面板、按钮与表格都会收紧，效果见[紧凑预设截图](#颜色与交互状态)。`.theme-preview` 让外观选择器中的缩略图采用同一组变量。

模板的紧凑与宽松预设共享配色、字体和阴影，只在密度上不同，且 `tests/client/theme-tokens.test.ts` 会校验 `compact.css` 与 `default.css` 的颜色、字体与阴影保持一致。若改变它们共同使用的主色或字体，应同步修改两个文件；需要保留一套不同外观时，增加独立预设。保持已有 ID 不变，浏览器偏好、账号偏好和配置都通过 ID 引用预设。

[查看紧凑预设源码](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/themes/compact.css)

### 注册自定义主题预设

从完整预设（`compact.css` 或 `default.css`）复制一份 `client/theme/themes/brand.css`，将选择器中的 ID 改为 `brand`。保留全部 32 个颜色变量、状态色变量和非颜色变量，再修改所需值。下面只摘录品牌预设中调整的部分，完整文件见[品牌预设源码](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/themes/brand.css)：

```css
/* client/theme/themes/brand.css，节选 */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* 其余变量从完整预设保留 */
  --font-heading: var(--font-serif);
  --spacing: 0.25rem;
  --radius: 0.75rem;
  --primary: #0f766e;
  --primary-foreground: rgb(255 255 255);
  --accent: #f0fdfa;
  --accent-foreground: #115e59;
  --ring: var(--primary);
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  /* 保留完整的深色颜色变量 */
  --primary: #5eead4;
  --primary-foreground: #042f2e;
  --accent: #134e4a;
  --accent-foreground: #99f6e4;
  --ring: var(--primary);
}
```

变量值是完整 CSS 颜色，可以使用 HEX、RGB 或 OKLCH，无需再包一层 `hsl()`。背景与文字一起调整，浅色、深色和 `.theme-preview` 选择器都要覆盖（包括 `--font-heading: var(--font-sans)`、`--sidebar: var(--card)` 等别名声明）。新预设不要带裸 `:root` 或 `:root.dark` 规则，只有 `default.css` 可以携带它们。

接着完成三处接入：

1. 在 `client/styles.css` 的现有预设后导入新文件，保持 `default.css` 最先导入：

   ```css
   @import './theme/themes/default.css';
   @import './theme/themes/compact.css';
   @import './theme/themes/brand.css';
   ```

2. 在 `client/theme/theme-presets.ts` 注册新预设，保留 `compact` 在首位（首位即为内置回退预设）：

   ```ts
   // client/theme/theme-presets.ts
   export const themePresets = [
     { id: 'compact', labelKey: 'appearance.themes.compact' },
     { id: 'default', labelKey: 'appearance.themes.default' },
     { id: 'brand', labelKey: 'appearance.themes.brand' },
   ] as const;

   export type ThemePresetId = (typeof themePresets)[number]['id'];
   ```

3. 在应用语言文件中扩展预设名称，保留已有翻译（不要修改 `client/locales/system/`）。英文如下，中文文件在 `zh-CN.ts` 中以相同方式扩展 `systemZhCN.appearance`；详见[客户端多语言](localization.md)：

   ```ts
   // client/locales/en-US.ts，enUS 对象中的字段
   appearance: {
     ...systemEnUS.appearance,
     themes: { ...systemEnUS.appearance.themes, brand: 'Brand' },
   },
   ```

注册到 `client/theme/theme-presets.ts` 后，新预设会自动出现在所有内置外观设置入口中，无需修改应用壳或设置页面：

- **系统设置 › 外观**（`/settings/appearance`）：`server/config/client.ts` 直接读取 `themePresets` 生成 `client.app.defaultTheme` 的可选枚举，管理员可带缩略图预览选择默认主题预设。
- **个人设置 › 偏好设置**（`/me/preferences`）：将 `themePresets` 中的每一项渲染为独立的 `.theme-preview` 卡片。
- **账号菜单 › 主题**：按注册顺序自动列出全部预设。

[样式入口](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/styles.css)、[预设注册](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/theme-presets.ts)和[翻译源码](https://github.com/nocobase/docs-examples-v3/tree/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/locales)包含完整实现。

在商品页选择 **Brand**，再分别选择 **Light** 和 **Dark**，按钮主色、标题字体和圆角一起变化。

![品牌预设的浅色模式](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-light.png)

![品牌预设的深色模式](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-dark.png)

## 运行时读取与切换外观

### 使用 useAppTheme 同步账号明暗模式与主题预设

在当前模板中，从 `client/theme/index.ts` 导入 `useAppTheme()`。它返回 `mode`（`'light' | 'dark' | 'system'`）、`resolvedMode`（`'light' | 'dark'`）、`preset`、`setMode()` 和 `setPreset()`。通过 `useAppTheme()` 所做的选择会立即生效、刷新浏览器首帧缓存，并持久化到当前登录账号的偏好设置中（由 `ThemeAccountSync` 通过 `/api/users/me/preferences` 保存 `theme.mode` 与 `theme.preset`）：

```tsx
import { useAppTheme } from '../../theme/index.js';
import { themePresets } from '../../theme/theme-presets.js';
import { Button } from '#components/ui/button';

// 在 AppThemeProvider 内部的组件中使用
const { mode, resolvedMode, preset, setMode, setPreset } = useAppTheme();

{(['light', 'dark', 'system'] as const).map((nextMode) => (
  <Button
    key={nextMode}
    variant={mode === nextMode ? 'default' : 'outline'}
    aria-pressed={mode === nextMode}
    onClick={() => setMode(nextMode)}
  >
    {t(`appearance.${nextMode}`)}
  </Button>
))}

{themePresets.map(({ id, labelKey }) => (
  <Button
    key={id}
    variant={preset === id ? 'default' : 'outline'}
    aria-pressed={preset === id}
    onClick={() => setPreset(id)}
  >
    {t(labelKey)}
  </Button>
))}
```

判断 `system` 模式下当前实际应用的浅色或深色时，请读取 `resolvedMode`（仅读取浏览器状态时也可使用 `next-themes` 的 `useTheme().resolvedTheme`），不要只判断 `mode === 'dark'`。直接调用 `next-themes` 的 `useTheme().setTheme()` 只会修改当前浏览器而不会写入用户账号偏好，因此面向用户的切换控件应使用 `useAppTheme()`。

业务组件不要自行读写存储 key（`nocobase:<scope>:theme:color-scheme`、`nocobase:<scope>:theme:preset`）或修改 `<html>` 属性，也不要再用本地状态保存第二份外观选择。

![系统模式下显示实际应用的浅色外观](https://static-docs.nocobase.com/v3/core/themes-and-styles/system-light.png)

![外观面板显示品牌预设和深色缩略图](https://static-docs.nocobase.com/v3/core/themes-and-styles/appearance-preview.png)

[查看示例应用中的外观切换组件源码](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/appearance-controls.tsx)

## 配置品牌与默认外观

### 设置默认外观与品牌资源

在**系统设置 › 外观**、通过 CLI 或在 `config.yml` 的 `client.app` 与 `client.layout` 下配置默认外观与品牌信息，而不要直接修改 `app-brand.tsx`、`sidebar-footer.tsx` 或 `index.html`：

```bash
pnpm nocobase config set client.app.defaultColorScheme=dark client.app.defaultTheme=brand --json
```

```yaml
client:
  app:
    title: Acme Workspace
    defaultColorScheme: dark # light | dark | system
    defaultTheme: brand      # client/theme/theme-presets.ts 中已注册的预设 ID
    logo:
      light: /logo-light.svg
      dark: /logo-dark.svg
      mark: /mark.svg
      markDark: /mark-dark.svg
    favicon: /favicon.svg
    watermark: ''            # 图片路径或 URL，'' 表示不显示；省略则使用默认 NocoBase 几何水印
  layout:
    sidebarVariant: sidebar  # sidebar | floating | inset
    sidebarFooter: default   # default | compact | false | { title, subtitle?, href? }（专业版与企业版）
```

`client.app.logo` 既支持单个路径或 URL，也支持 `{ light, dark, mark, markDark }` 对象（`light`/`dark` 用于展开侧边栏，`mark`/`markDark` 用于折叠图标侧边栏和登录页，未配置项会自动回退至 `light`）。服务端会把 `title`、`favicon` 和标记图 URL（`og:image`、`twitter:image`）直接写入首屏 HTML，确保浏览器标签页和链接分享卡片在前端脚本执行前就展示品牌标识。

不要用 `AppThemeProvider` 的 `defaultTheme` 属性替代 `client.app.defaultColorScheme` 和 `client.app.defaultTheme`，否则启动脚本（`initializeTheme()`）与 React 挂载阶段可能使用不同的默认值。

用新的无痕窗口打开商品页，应看到 **Dark** 和 **Brand** 选中。这是默认值生效，不代表用户已经保存过选择。

![未保存偏好的浏览器使用配置中的品牌深色默认值](https://static-docs.nocobase.com/v3/core/themes-and-styles/configured-defaults.png)

恢复示例初始配置：

```bash
pnpm nocobase config set client.app.defaultColorScheme=system client.app.defaultTheme=compact --json
```

[查看配置样例](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/config.example.yml)

### 账号偏好、浏览器缓存与默认值的优先级

明暗模式和主题预设各自独立解析：

- 对已登录用户，`ThemeAccountSync` 优先应用账号保存的偏好（`theme.mode`、`theme.preset`），其次读取 `config.yml` 默认值（`client.app.defaultColorScheme`、`client.app.defaultTheme`），最后回退到内置值（`system` 和 `themePresets` 首位 `compact`）。浏览器 `localStorage` 按应用挂载路径（`resolveAppBase()`）隔离，用于在账号偏好返回前完成首帧绘制。
- 对未登录访客或未接入账号同步的独立示例，依次检查浏览器存储、`config.yml` 和内置回退值。
- 无效模式或未注册的预设 ID 会被静默忽略。默认值绝不会作为显式偏好写入存储，因此调整 `config.yml` 或**系统设置 › 外观**会立即对尚未做过个人选择的用户生效。

[查看偏好解析源码](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/theme-preferences.ts)

## 检查主题效果

每次修改预设后，在浅色、深色和窄屏下检查实际页面，特别是正文、辅助说明、主要按钮、键盘焦点和弹窗。颜色成对检查对比度；CSS 编译通过不能证明文字可读。

商品页中点击 **Arc desk lamp**，清空商品名称，将价格填为 `-1`，点击 **Save**。弹窗应保留输入并显示两处错误，焦点回到商品名称。修正后保存，列表更新；刷新后恢复示例数据。按 Escape 取消时，焦点回到打开弹窗的商品链接。

![浅色品牌预设中的表单错误与焦点](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-error-light.png)

![深色品牌预设中的表单错误与焦点](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-error-dark.png)

窄屏下外观控制区上下排列，宽表格在自身区域内横向滚动，不应撑宽整个页面。

在示例 App 根目录运行主题与页面测试、类型检查：

```bash
pnpm exec vitest run tests/client/theme-tokens.test.ts tests/client/theme-preferences.test.ts tests/client/client-theme.test.tsx tests/client/app-locale-coverage.test.ts tests/client/products.test.tsx
pnpm exec tsc -p tsconfig.json --noEmit
```

这些测试覆盖变量完整性、偏好回退、切换和表单交互。浏览器验证命令见示例 README；截图和自动化断言仍需配合实际阅读效果检查。

## 示例源码与运行

[完整示例与 README](https://github.com/nocobase/docs-examples-v3/tree/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles)使用 Node.js 24 或更高版本、pnpm 11，依赖锁定在提交中的 `pnpm-lock.yaml`。在独立目录获取源码：

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout d2a4fc7ef80558996299c2475abeefe049aa6874
cd apps/themes-and-styles
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite --json
pnpm nocobase config check --json
pnpm dev
```

在启动输出的应用地址后追加 `products`，例如应用地址以 `/main/` 结束时，打开 `/main/products`。演示页无需登录。SQLite 用于启动这个独立示例；主题功能不依赖某种数据库，也不需要外部服务。已有应用沿用自身配置，无需重新初始化。

README 提供用法与源码的对应关系、浏览器检查命令，以及实际验证范围。商品目录使用固定英文演示数据，不连接商品 API。
