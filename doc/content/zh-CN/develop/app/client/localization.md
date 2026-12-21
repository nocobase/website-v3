---
title: 客户端多语言
metaDescription: 在 NocoBase 3 中组织客户端多语言文案，遵守 client/locales/system/ 只读规则，在应用语言文件中覆盖插件文案，在 locales/index.ts 注册语言，并使用 pnpm nocobase locales check 校验。
---

应用通过 `client/locales/` 组织界面文案，并沿用内置的翻译与语言切换机制，使菜单、表单、空状态和错误反馈保持一致。外观与主题预设见[主题与样式](themes-and-styles.md)；服务端消息与后台通知文案见[服务端多语言](../server/localization.md)。

## 使用 Agent

```text
请补全项目功能的中英文文案。

保持 client/locales/system/ 只读，将所有业务文案放在 client/locales/en-US.ts 和 client/locales/zh-CN.ts 中。
菜单、按钮、字段提示、空状态、成功与失败反馈都要有完整文案，不显示翻译 key。
数字和日期按当前语言显示，不改变记录本身的值或业务时区规则。
沿用应用现有语言切换机制，保留用户已保存的偏好，并在新浏览器上下文中验证默认语言。
运行 pnpm nocobase locales check、类型检查和 app-locale-coverage 测试，在浏览器中实际检查两种语言，并说明哪些情况尚未验证。
```

## 语言文件结构与 system 目录只读规则

### 把业务文案放在应用语言文件中

| 位置 | 职责 |
| --- | --- |
| `client/locales/system/*.ts` | **只读的模板自带文案**（应用壳、`auth.*` 登录页、共享组件与首页），升级模板时会被替换 |
| `client/locales/en-US.ts` | 应用英文文案；展开 `system/en-US.ts`，添加业务分组与 `overrides`，并导出 `AppResource` 类型 |
| `client/locales/zh-CN.ts` | 对应中文文案，标注为 `AppResource` 类型，缺少或多余字段会在 TypeScript 编译时报错 |
| `client/locales/index.ts` | 浏览器可用语言注册表（`LocaleLoaders`），每种语言对应一个动态 `import()` |
| `server/locales/` | 服务端生成的文案（`AppServerResource`）与 `server/locales/index.ts` 加载入口 |

不要直接修改 `client/locales/system/`，也不要在其中添加业务 key。模板升级时会整体替换 `system/`，将系统文案与业务文案分离才能在不触碰业务文案的前提下安全升级模板。

在 `client/locales/en-US.ts` 或 `zh-CN.ts` 中编写同名顶层分组会替换而非深度合并系统分组。向 `navigation`、`actions`、`appearance` 等共享分组新增或改写文案时，必须先展开对应的系统分组：

```ts
// client/locales/en-US.ts（节选）
import type { LocaleResource } from '@nocobase/i18n';
import systemEnUS from './system/en-US.js';

const enUS = {
  ...systemEnUS,
  navigation: {
    ...systemEnUS.navigation,
    projects: 'Projects',
  },
  projects: {
    title: 'Projects',
    count_one: '{{count}} project',
    count_other: '{{count}} projects',
    create: {
      success: 'Created project "{{name}}"',
    },
  },
};

export type AppResource = LocaleResource<typeof enUS>;
export default enUS;
```

```ts
// client/locales/zh-CN.ts（节选）
import type { AppResource } from './en-US.js';
import systemZhCN from './system/zh-CN.js';

const zhCN: AppResource = {
  ...systemZhCN,
  navigation: {
    ...systemZhCN.navigation,
    projects: '项目',
  },
  projects: {
    title: '项目',
    count_one: '{{count}} 个项目',
    count_other: '{{count}} 个项目',
    create: {
      success: '已创建项目“{{name}}”',
    },
  },
};

export default zhCN;
```

在 React 组件中从 `@nocobase/i18n/client` 导入 `useTranslation()`（不要直接从 `react-i18next` 或 `i18next` 导入）：

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export function ProjectCount({ count }: { count: number }) {
  const { t } = useTranslation();
  return <span>{t('projects.count', { count })}</span>;
}
```

使用插值（`{{name}}`、`{{count}}`）表达完整句子而不是拼接多个片段；含数量的文案统一同时提供 `_one` 和 `_other` 后缀以保持各语言结构一致。在 `useMemo` 中生成表格列、下拉选项或 Zod 校验 Schema 时，将 `t` 加入依赖数组，确保切换语言时文案同步刷新。

### 在应用语言文件中覆盖插件文案

插件界面的文案（菜单名、设置页标题、按钮等）位于各自插件的翻译命名空间中。若需按产品口径改写插件文案，不要修改 `client/locales/system/` 或 `node_modules/` 下的文件，而是在应用语言文件（`client/locales/en-US.ts`、`client/locales/zh-CN.ts` 等）中按插件包名添加 `overrides`：

```ts
// client/locales/zh-CN.ts（节选）
const zhCN: AppResource = {
  ...systemZhCN,
  // 应用自身的业务分组...
  overrides: {
    '@nocobase/app-plugin-users': {
      nav: { users: '成员' },
    },
  },
};
```

`overrides` 会在所有命名空间注册完成后生效，因此应用文案始终优先。由于 `AppResource` 派生自 `en-US.ts`，如果在 `en-US.ts` 中添加了 `overrides`，`zh-CN.ts` 也需要保持一致结构以通过类型检查。覆盖前可查看目标插件已发布的语言资源（如 `node_modules/<包名>/dist/client/locales/zh-CN.js`）核对公开 key。

### 格式化展示数据与处理服务端文案

通过 `@nocobase/i18n/client` 的 `useLocale()` 获取当前语言，并在依赖 `locale` 的 `useMemo` 中创建 `Intl.NumberFormat`、`Intl.DateTimeFormat` 和 `Intl.Collator`。展示语言格式与业务时区是两件事：切换语言不得修改存储的日期值，也不要把纯日期误转为跨时区时间戳。

接口错误应按 HTTP 状态码和稳定的 `reason` 映射为应用内翻译文案，不要把服务端原始 `error.message` 直接展示给最终用户。服务端生成的错误、邮件与通知文案放在 `server/locales/`，后台发送内容按接收人语言翻译；详见[服务端多语言](../server/localization.md)。

## 注册语言与设置默认语言

### 在 locales/index.ts 中注册语言

浏览器语言选择器展示哪些语言，完全由应用自身的 `client/locales/index.ts` 决定；仅在某个插件中提供翻译文件不会把该语言加入应用的语言列表。

新增一种语言（以 `ja-JP` 为例）：

1. 创建 `client/locales/system/ja-JP.ts`（基于现有系统语言文件复制翻译）和展开 `./system/ja-JP.js` 的 `client/locales/ja-JP.ts`。标注为 `AppResource` 让缺失字段在编译阶段暴露；若需分批翻译，可暂时使用 `@nocobase/i18n` 的 `PartialLocaleResource<typeof enUS>`。
2. 在 `client/locales/index.ts` 中注册动态加载入口，确保浏览器只下载当前语言包：

```ts
// client/locales/index.ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'ja-JP': () => import('./ja-JP.js'),
};

export default locales;
```

3. 如果服务端生成的文本也需要支持该语言，补充 `server/locales/ja-JP.ts`（标注为 `AppServerResource`）并在 `server/locales/index.ts` 中注册加载入口。
4. 在 `client/components/date-picker.tsx` 的 `interfaceDateLocale` 中将该语言映射到对应的 `date-fns` locale，否则日期选择器的月份仍会显示英文。

### 使用 locales check 检查前后端语言一致性

在客户端或服务端增删语言后，执行内置 CLI 检查：

```bash
pnpm nocobase locales check
```

该命令比对 `client/locales/index.ts` 与 `server/locales/index.ts` 注册的语言列表，如果某语言仅在一侧声明则以非零状态退出。纯客户端语言仍可在界面中正常切换（服务端回退到英文，语言控件会显示提示说明），但 `locales check` 会报告这种差异。注意该命令仅校验语言列表是否对齐，不检查单条 key 是否已翻译。

### 配置默认语言与运行时切换

在 `config.yml` 中配置应用默认启动语言（可通过环境变量 `APP_DEFAULT_LOCALE` 覆盖，也可在**系统设置 › 外观**中在线修改并实时生效）：

```yaml
i18n:
  defaultLocale: zh-CN
```

浏览器启动语言的解析优先级为：

```text
访客已保存的 localStorage 选择  →  i18n.defaultLocale  →  en-US
```

系统刻意不读取浏览器的 `navigator.language`，也不会把默认值写入 `localStorage` 冒充用户选择，从而保证修改 `defaultLocale` 后能立即对尚未主动选过语言的访客生效。缺失翻译 key 的回退顺序为：

```text
当前语言  →  i18n.defaultLocale  →  en-US
```

`@nocobase/app-plugin-i18n` 负责账号菜单中的语言切换器（`client/layouts/components/language-switcher.tsx`）。组件中通过 `useLocale()` 读取当前语言；如果自定义界面需要以代码方式切换并持久化保存语言选择，请使用 `@nocobase/app-plugin-i18n/client` 的 `useAppLocale()`，不要调用仅修改内存状态的 `useLocale().setLocale`。修改应用壳时应保留 `client/layouts/app-layout.tsx` 中的 `useSyncServerLocale()`，确保服务端会话语言与浏览器保持同步。

## 验证多语言结果

在应用根目录运行文案覆盖、语言一致性和类型检查：

```bash
pnpm exec vitest run tests/client/app-locale-coverage.test.ts
pnpm exec tsc -p tsconfig.json --noEmit
pnpm nocobase locales check
```

- `tsc` 可以捕获各语言文件之间缺失或多余的字段（`AppResource` 结构不一致），但不会校验 `t('...')` 传入的 key 是否拼写正确。
- `tests/client/app-locale-coverage.test.ts` 会扫描 `client/` 中的字面量 `t('...')` 调用、路由标题与动态 key 前缀，及时发现漏翻或拼错的 key。
- 在浏览器中不刷新页面切换全部已启用语言，检查菜单、空状态、校验提示、`aria-label`、复数计数、日期选择器以及覆盖后的插件文案；在全新的无痕窗口验证 `defaultLocale`，不要通过清空现有用户偏好来测试默认值。
