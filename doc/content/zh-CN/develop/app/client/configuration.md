---
title: 配置
metaDescription: "掌握 NocoBase 3 浏览器端配置双通道：使用 app.config.public.get() 读取服务端公开配置，通过 client/config/ 与 ClientAppConfig 声明纯前端代码钩子与默认值，并厘清默认模板外壳配置与服务端 client 段覆写边界。"
---

在浏览器端开发界面时，通常会遇到两类不适合直接写死在组件里的配置：

1. **来自服务端的公开开关或阈值**（例如当前环境是否启用某模块、默认每页展示多少条）：它们由运维通过 `config.yml`、环境变量或管理员在后台维护，前端只需要安全地只读消费，同时必须避免把服务端密钥或内部连接参数带到浏览器；
2. **只有浏览器端才具备的代码级配置**（例如自定义标题格式化回调函数、Better Auth 客户端插件数组，以及应用外壳自身的标题、Logo 与侧栏布局默认值）：这类配置可能包含函数或对象实例，无法写入 YAML，但在整个前端应用中需要统一读取和按需覆写。

为了既不泄漏敏感信息，又不把两类性质不同的配置混在一起，NocoBase 3 在 `ClientApplication` 的 `app.config` 上提供了两条严格隔离的读取通道：

| 读取接口 | 数据来源与适用范围 | 典型例子 |
| --- | --- | --- |
| `app.config.public.get(path, defaultValue?)` | 服务端各配置段通过 `public: true` 放行的只读配置，外加运行时附带的 `i18n.defaultLocale`、`app.displayName`、`app.version` | `feature.enabled`、`feature.pageSize`、`i18n.defaultLocale` |
| `app.config.get(path, defaultValue?)` | 客户端默认配置（插件 `defineClientPlugin({ config })` 与宿主 `client/config/index.ts`），叠加服务端 `server/config/client.ts` 对外壳字段的运行时覆盖 | `feature.formatTitle`、`app.title`、`api.baseURL`、`layout.sidebarVariant` |

选通道只需记住一条边界：**凡是需要运维在 `config.yml`、环境变量或后台在线修改的参数（无论后端用还是前端用），一律在 [服务端 › 配置](../server/configuration.md) 定义并标 `public: true`**；只有无法序列化为 JSON / YAML 的纯前端代码钩子以及应用外壳自身配置，才放在客户端 `client/config/` 中。

## 运行时首屏注入的双通道结构

服务端响应 SPA 首屏 HTML 时，会把两条通道分别序列化到 `<script id="nocobase-runtime-config" type="application/json">` 中。以下是一次真实运行的注入内容（已将 `feature.pageSize` 在线调整为 `25`，并安装示例插件 `example`）：

```json
{
  "version": 1,
  "config": {
    "personalSettings": { "openMode": "page" },
    "app": {
      "title": "NocoBase 配置示例应用",
      "basePath": "/main"
    },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" },
    "api": { "baseURL": "/main/api" }
  },
  "public": {
    "feature": {
      "enabled": true,
      "pageSize": 25
    },
    "example": {
      "enabled": true,
      "pageSize": 4
    },
    "auth": {
      "emailAndPassword": { "enabled": true }
    },
    "i18n": { "defaultLocale": "zh-CN" },
    "app": {
      "displayName": "Configuration Demo App",
      "version": "3.0.0-beta.15"
    }
  }
}
```

可以看到：

- `config` 通道只承载服务端 `client.*` 外壳外观覆写与运行时推导的挂载路径（`app.basePath`、`api.baseURL`），并与浏览器端 `client/config/` 合并后由 `app.config.get()` 读取；
- `public` 通道只包含显式声明 `public: true` 的字段与系统公共元信息，未标 `public` 的 `timeoutMs` 以及 `secret: true` 的 `apiSecret`、`secrets.keys` 绝不会出现在 HTML 中。

## 读取服务端公开配置（`app.config.public`）

延续 [服务端 › 配置](../server/configuration.md) 中的 `feature` 分区，在 `server/config/feature.ts` 为 `enabled` 与 `pageSize` 标上 `public: true` 后，在客户端通过模块增强声明 `PublicAppConfig` 类型（可独立放在 `client/config/public.ts`，也可与同分区的 `ClientAppConfig` 写在同一个 `client/config/feature.ts` 中）：

```ts
// client/config/feature.ts（PublicAppConfig 类型声明部分）
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}
```

在任意 React 组件或客户端服务中通过 `useClientApplication()` 读取：

```tsx
import { useClientApplication } from '@nocobase/app-client';

export function useFeaturePublicConfig() {
  const app = useClientApplication();
  return {
    // 传入默认值时，若服务端未发布该路径会直接静默回退，无需额外套 has()
    enabled: app.config.public.get('feature.enabled', true),
    pageSize: app.config.public.get('feature.pageSize', 20),
  };
}
```

注意两条保护机制：

- **禁止用 `app.config.get()` 读取服务端公开项**：开发模式下对已发布路径误用 `app.config.get()` 会直接抛错提醒改用 `app.config.public.get()`，生产模式则返回 `undefined` 或默认值。
- **未传默认值的读取会触发开发期告警**：如果省略第二个参数直接调用 `app.config.public.get('feature.enabled')` 且服务端未发布该路径，开发模式会打印告警帮助排查漏写 `public: true`。

## 声明纯浏览器代码级配置（`client/config/`）

当应用需要在前端集中管理包含回调函数、对象实例或客户端插件数组的代码级配置（例如自定义展示标题格式 `formatTitle(item)`）时，在 `client/config/` 下新建分区文件，并通过 `ClientAppConfig` 模块增强获得与 `PublicAppConfig` 同等的路径补全与类型安全：

```ts
// client/config/feature.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface FeaturePreviewItem {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export interface FeatureClientConfig {
  readonly labelPrefix: string;
  readonly minQueryLength: number;
  readonly formatTitle: (item: FeaturePreviewItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    feature: FeatureClientConfig;
  }

  interface PublicAppConfig {
    feature: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

const feature: AppConfigFactory<FeatureClientConfig> = defineAppConfig(() => ({
  labelPrefix: '#',
  minQueryLength: 2,
  formatTitle: (item) => `#${item.id} ${item.title.trim()}`,
}));

export default feature;
```

挂进 `client/config/index.ts` 的 `defaultAppConfigs({ ... })`（保留模板原有的外壳分区）：

```ts
// client/config/index.ts
import { defaultAppConfigs, type AppConfigFactory } from '@nocobase/app-client';
import type { AuthConfig } from '@nocobase/app-plugin-authentication/client';
import api from './api.js';
import app from './app.js';
import auth from './auth.js';
import feature from './feature.js';
import { layout, systemSettings } from './shell.js';

const defaultConfigs: AppConfigFactory<{
  auth: AuthConfig;
  app: ReturnType<typeof app>;
  api: ReturnType<typeof api>;
  feature: ReturnType<typeof feature>;
  systemSettings: ReturnType<typeof systemSettings>;
  layout: ReturnType<typeof layout>;
}> = defaultAppConfigs({
  auth,
  app,
  api,
  feature,
  systemSettings,
  layout,
});

export default defaultConfigs;
```

之后在任意组件或客户端服务中即可类型安全读取完整分区或具体子路径：

```tsx
const app = useClientApplication();
const featureClientConfig = app.config.get('feature');
const labelPrefix = app.config.get('feature.labelPrefix');
```

客户端 `defineAppConfig((runtime) => ...)` 接收运行时上下文（支持调用 `resolveAppUrl()` 适配任意部署子路径），不具备服务端的 `env`、`secret` 或数据库 `writable` 能力。如果应用安装了自带 `config` 的客户端插件，宿主只在需要覆写默认钩子或参数时才需创建同名文件（详见 [开发插件 › 配置扩展](../../plugins/extensions/configuration.md)）。

## 默认模板 `client/config/` 目录分工与服务端覆写

默认模板的 `client/config/` 下存放两类职责完全不同的文件，只有第一类参与 `AppConfig` 合并：

| 分类 | 文件 | 职责与生效机制 |
| --- | --- | --- |
| **外壳配置段（参与 `defaultAppConfigs`）** | `app.ts`、`api.ts`、`auth.ts`、`shell.ts`、`index.ts` | 声明应用壳的默认配置（`app`、`api`、`auth`、`systemSettings`、`layout`），其中外观与布局项可被服务端 `server/config/client.ts` 运行时覆盖 |
| **静态导航与图标定制** | `app-menu.ts`、`settings-menu.ts`、`header-menu.ts`、`menu-icons.ts` | 由前端布局直接导入的静态代码配置，控制主导航、设置菜单、顶栏动作与自定义图标映射，不进入 `AppConfig`（详见 [页面与菜单](pages-and-menus.md)） |

五个内置外壳分区各自负责：

- `app`（`app.ts`）：应用标题、Logo 变体（`light`、`dark`、`mark`、`markDark`）、`favicon` 与背景水印。
- `api`（`api.ts`）：通过 `resolveAppUrl('/api')` 推导当前挂载前缀下的 API 基础地址。
- `auth`（`auth.ts`）：Better Auth 客户端选项与自定义认证器浏览器参数。
- `systemSettings`（`shell.ts`）：系统设置入口位置（`sidebar`、`header`、`none`）与总开关（`enabled`）。
- `layout`（`shell.ts`）：侧栏样式（`sidebar`、`floating`、`inset`）与侧栏页脚配置（`sidebarFooter`）。

### 与服务端 `client` 配置段的运行时覆盖

默认模板在 `server/config/client.ts` 中声明了服务端 `client` 配置段（所有已声明字段均为 `writable`、`apply: 'live'`、`liveMode: 'read-on-use'`），并在响应 HTML 时把最终合并值注入 `<script id="nocobase-runtime-config">` 的 `config` 通道，覆盖客户端 `client/config/app.ts` 与 `client/config/shell.ts` 中的同名默认值。

管理员在「系统设置 › 外观」调整应用名称、品牌标识、默认色彩模式与导航布局时，实际上就是通过受保护接口写入服务端 `client.*` 段并即时生效：

![系统设置 › 外观：在线编辑应用名称、默认语言、品牌标识与主题预设，保存后写入 server/config/client.ts 对应的运行时存储并在首屏覆盖 client/config/ 默认值](/assets/develop/configuration/app-client-appearance-zh.png)

- **可被 `config.yml` 或「系统设置 › 外观」在线覆盖的路径**：`app.title`、`app.defaultColorScheme`、`app.defaultTheme`、`app.logo.{light,dark,mark,markDark}`、`app.favicon`、`app.watermark`、`personalSettings.openMode`、`systemSettings.entry`、`layout.sidebarVariant`（专业版与企业版额外开放 `layout.sidebarFooter.{title,subtitle,href}`）。
- **版本边界**：在社区版中 `server/config/client.ts` 不声明自定义页脚字段，外壳会忽略该配置；专业版与企业版才开放自定义侧栏页脚文案与链接。
- **不要把敏感参数或业务/插件配置塞进 `client` 段**：`client.*` 明文注入前端 HTML，仅面向应用外壳外观与布局；业务和插件的运行期配置应声明在各自服务端配置段，并通过 `public: true` 按需放行。

## 相关文档

- 服务端配置声明、环境变量与在线热更新：[服务端 › 配置](../server/configuration.md)
- 插件双端零模板配置声明与覆写：[开发插件 › 配置扩展](../../plugins/extensions/configuration.md)
- 客户端容器、Provider 与页面注入：[客户端服务与容器](services-and-container.md)、[配置加载机制](../../framework/configuration-loading.md)
- 内置配置分区与 `client.*` 字典：[配置项参考](../../reference/configuration.md)
