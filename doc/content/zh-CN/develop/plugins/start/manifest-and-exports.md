---
title: 插件清单与公开入口
metaDescription: 声明 NocoBase 3 插件的 package.json 元数据（edition、pluginPolicy、ejectable）、三端扩展声明、公开导出边界与跨插件服务协作。
---

插件内部的页面、接口、服务与命令通过静态扩展声明和 `package.json` 元数据接入应用；计划让应用或其他插件直接使用的组件、类型、Token 与配置工厂，还需要声明清晰的公开包导出。

[创建插件与目录结构](create-and-structure.md)说明了目录与文件职责。本篇聚焦 `package.json` 清单字段、三端运行时入口、扩展声明、导出边界规范以及插件间协作。完整实践流程见[编写第一个插件](write-your-first-plugin.md)。

以下示例沿用 `@nocobase/app-plugin-announcements`（包含客户端路由与语言资源、服务端路由与 ServiceProvider，以及可选的 CLI 入口）：

```bash
pnpm create @nocobase/plugin@beta announcements \
  --with client.routes --with client.locales \
  --with server.routes --with server.service-providers --with cli
```

下文中的插件路径均相对于 `packages/app-plugin-announcements/`；应用注册文件位于 App 根目录。

## 包清单元数据（`nocobase` 字段）

除标准 npm 字段外，NocoBase 会从 `package.json` 的 `nocobase` 区块读取插件元数据。

### 展示信息与前置插件依赖

应用的“系统设置 › 系统 › 插件”页面使用 `nocobase.title` 和单行 `nocobase.description` 展示每个插件，并可选附带 `nocobase.docs` 文档链接。这些字段既可以是单个字符串，也可以是按语种键控的对象。缺少 `nocobase.title` 时页面回退为短包名，且从不显示面向开发者的顶层 npm `description`。

```json
{
  "nocobase": {
    "title": {
      "en-US": "Announcements",
      "zh-CN": "公告栏"
    },
    "description": {
      "en-US": "Publish and read workspace announcements",
      "zh-CN": "发布和查看工作区公告"
    },
    "docs": "https://example.com/docs/announcements"
  }
}
```

位于 `packages/plugins/` 的产品插件必须为 `nocobase.title` 和 `nocobase.description` 提供非空的 `en-US` 与 `zh-CN` 文案。插件管理页面还会读取 `peerDependencies` 中的 `app-plugin-*` 包，向管理员展示前置依赖插件；插件启用后，若缺失非可选的前置插件会被标为异常。

### 最低版本与安装策略（`edition` 与 `pluginPolicy`）

产品插件在 `package.json` 中声明最低支持版本与模板安装策略：

- **`nocobase.edition`**：声明最低支持版本。省略该字段表示社区版（Community）插件，其策略同时适用于社区版、专业版（Professional）和企业版（Enterprise）；设为 `"pro"` 时策略适用于专业版与企业版；设为 `"enterprise"` 时仅适用于企业版。低于该版本的模板不包含此包。
- **`nocobase.pluginPolicy`**：定义在满足最低版本的应用模板中如何预装和注册该插件。

| `nocobase.pluginPolicy` | 模板依赖分组 | 模板默认注册状态 |
| --- | --- | --- |
| `preinstall-and-enable` | 仅加入 `dependencies` | 注册所有已导出的 `./client`、`./server` 和 `./cli` 入口 |
| `preinstall-only` | 仅加入 `devDependencies` | 保持所有运行时入口未注册 |
| `do-not-preinstall` | 不加入任何依赖分组 | 保持所有运行时入口未注册 |
| `deprecated` | 不加入任何依赖分组 | 保持所有运行时入口未注册；用于标记已退役插件 |

例如，声明 `"edition": "pro"` 且 `"pluginPolicy": "preinstall-only"` 的商业插件，会出现在专业版与企业版模板的 `devDependencies` 中且两端均不默认注册，同时不会出现在社区版模板中：

```json
{
  "nocobase": {
    "title": { "en-US": "Audit exports", "zh-CN": "审计导出" },
    "description": { "en-US": "Export audit histories", "zh-CN": "导出审计记录" },
    "edition": "pro",
    "pluginPolicy": "preinstall-only"
  }
}
```

在产品仓库根目录运行 `pnpm plugins:check` 可校验各插件清单与模板依赖、注册数组是否一致。应用本地插件（位于 App 的 `packages/` 下）自行管理组合，不要求填写 `edition` 或 `pluginPolicy`。

### 可弹出单元（`nocobase.ejectable`）

如果允许应用通过 `nocobase plugin eject` 接管并定制插件的页面或接口，在 `nocobase.ejectable` 中声明每个可弹出的客户端页面（以路由 `name` 为键）和服务端端点（以 `operationId` 为键）：

```json
{
  "nocobase": {
    "ejectable": {
      "client": {
        "settingsUsers": "client/pages/users/users.tsx"
      },
      "server": {
        "usersListUsers": "server/routes/users/list.ts"
      }
    }
  }
}
```

每个列出的单元都属于公开契约：其键名、路由方法与路径以及通过包名导入的公开符号都应保持稳定，避免破坏已弹出该文件的应用。完整的编写、打包和校验规则见[可弹出页面与接口](../delivery/ejectable-units.md)。

## 运行时入口

单个插件包最多提供三个运行时入口，由应用分别注册：

| 运行端 | 插件公开路径 | 默认导出 | 应用注册文件 |
| --- | --- | --- | --- |
| 客户端 | `@nocobase/app-plugin-announcements/client` | `defineClientPlugin()` 返回的工厂函数 | `client/plugins.ts` |
| 服务端 | `@nocobase/app-plugin-announcements/server` | `defineServerPlugin()` 返回的声明对象 | `server/plugins.ts` |
| CLI | `@nocobase/app-plugin-announcements/cli` | `defineCliPlugin()` 返回的声明对象 | `cli/plugins.ts` |

在应用的组合根（`defineClientPlugins()`、`defineServerPlugins()`、`defineCliPlugins()`）中，客户端需要调用工厂函数（如 `announcements()`），服务端与 CLI 则直接传入声明对象。

客户端和服务端通常在 `plugin.ts` 编写声明，由同级 `index.ts` 转出：

```ts
export { default } from './plugin.js';
```

CLI 声明直接写在 `cli/index.ts`，不需要单独的 `cli/plugin.ts`。

当本地插件已作为工作区依赖可解析时，在 App 根目录预览并执行注册：

```bash
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-announcements --no-install --json
```

核对命令对 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` 的改动并保留现有插件。安装依赖让包可导入，运行时注册让应用加载声明的功能，二者不可互代，旧式 `nocobase.plugins` 映射也不作为运行时发现依据。详见[插件管理](../../app/capabilities/plugin-management.md)。

只提供包真正需要的入口：纯组件包无需客户端插件入口，纯 Skill 包无需任何运行时入口，而提供数据库资源的插件必须包含服务端入口。

## 静态扩展声明

导入任何插件声明模块都必须保持静态、无启动副作用：不要在模块顶层连接外部服务、注册事件监听、启动定时器、渲染 React 或执行任务。应用组合根会静态导入这些声明，顶层副作用会绕过 Provider 生命周期提前执行。

### 客户端声明

`client/plugin.ts` 通过 `defineClientPlugin()` 组合客户端贡献：

```ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const announcements: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  routes,
  locales,
});

export default announcements;
```

支持的贡献字段包括 `routes`、`locales`、`serviceProviders`、`reactProviders`、带类型的工厂选项，以及按需用于替换现有页面而不重申路由的 `routeComponentOverrides`。客户端插件不存在 `config` 贡献字段，也没有独立的设置加载器或组件注册加载器。页面组件和语言字典应在叶子边界保持按需加载。

具体实现见[页面、路由与菜单](../client/pages-and-menus.md)、[组件、样式与主题 Token](../client/components-and-tokens.md)、[React Context 与 Provider](../client/context-and-providers.md)和[客户端服务与多语言](../client/services-and-i18n.md)。

### 服务端声明

`server/plugin.ts` 通过 `defineServerPlugin()` 组合服务端贡献：

```ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const announcements: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes,
});

export default announcements;
```

即使没有数据库资源，每个服务端插件也必须声明绝对路径 `baseDir`。`serviceProviders` 应从聚合模块（`./providers/index.js`）导入并使用属性简写，不要在声明中内联构造函数数组。

服务端插件还可声明 `locales` 和 `database`：

| 字段 | 声明方式 | 作用 |
| --- | --- | --- |
| `locales` | 从 `server/locales/index.ts` 导入加载器集合 | 提供按需加载的服务端语言资源 |
| `database` | `{ migrations: './database/migrations', seeds: './database/seeds' }` | 声明相对于 `baseDir` 的迁移与种子目录 |

资源路径必须以 `./` 开头且不能向上越界。`path.resolve(import.meta.dirname, '..')` 在源码中指向插件根目录，编译后在 `dist/server/plugin.js` 中指向 `dist/`。请保留为编译后的数据库资源生成 `.manifest.json` 校验清单的构建脚本。详见[数据库资源、迁移与种子](../server/database-and-migrations.md)。

后台任务执行器必须由所属 ServiceProvider 注册，仅在 `server/jobs/` 放置文件不会自动发现。详见[路由与 HTTP 接口](../server/routes-and-apis.md)、[业务服务、ServiceProvider 与权限声明](../server/services-and-permissions.md)和[后台任务与服务端多语言](../server/background-jobs-and-i18n.md)。

### CLI 声明

`cli/index.ts` 使用 `defineCliPlugin()` 直接声明命令行贡献：

```ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import PluginInfo from './info.ts';

const announcements: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  commands: { info: PluginInfo },
});

export default announcements;
```

注册后可执行 `pnpm nocobase announcements info`。业务逻辑应放在命令执行阶段，仅在需要时启动应用服务。详见[命令行扩展](../delivery/cli-extensions.md)。

## 插件配置

插件负责提供配置契约，应用负责决定具体取值并接入运行时：

- 可复用的服务端配置应从插件公开入口导出配置工厂（如 `defineAuthConfig()`）与类型，由应用在 `server/config/<module>.ts` 调用并加入 `server/config/index.ts` 的 `defaultAppConfigs()`。不要在 `defineServerPlugin()` 中虚构 `config` 字段期待自动加载。
- 客户端工厂可接收带类型的选项，用于稳定的单次注册参数；全应用共享的浏览器公开配置放在应用的 `client/config/`，敏感信息始终留在服务端。

详见[插件配置与系统设置](../delivery/configuration-and-settings.md)与[配置与密钥](../../app/engineering/configuration-and-secrets.md)。

## 公开导出与边界规则

### 配对源码导出与产物导出

`index.ts` 控制导出哪些符号，`package.json` 的 `exports` 与 `publishConfig.exports` 控制消费者可导入的包路径：

```json
{
  "exports": {
    "./client": { "types": "./client/index.ts", "import": "./client/index.ts" },
    "./server": { "types": "./server/index.ts", "import": "./server/index.ts" },
    "./cli": { "types": "./cli/index.ts", "import": "./cli/index.ts" }
  },
  "publishConfig": {
    "access": "public",
    "exports": {
      "./client": { "types": "./dist/client/index.d.ts", "import": "./dist/client/index.js" },
      "./server": { "types": "./dist/server/index.d.ts", "import": "./dist/server/index.js" },
      "./cli": { "types": "./dist/cli/index.d.ts", "import": "./dist/cli/index.js" }
    }
  }
}
```

维护公开导出时遵循以下边界规则：

- **保持 `exports` 与 `publishConfig.exports` 成对一致。** 工作区开发使用源码入口，发布包和 App 生产构建收集的 `dist/vendor/` 使用 `publishConfig.exports`；构建后必须存在对应的 `.js` 和 `.d.ts`。
- **禁止通配符深层导入。** 源码文件存在并不构成公开契约，应显式声明需要公开的子路径（如 `./server/route-kit` 或 `./shared`），不要暴露 `./*`。
- **隔离浏览器与 Node 运行时。** `./client` 及客户端子路径只能导出浏览器可用代码，`./server` 与 `./cli` 可使用 Node.js 能力；前后端共用类型放到独立共享模块，避免混合根入口把服务端依赖带入浏览器。
- **满足 `isolatedDeclarations` 要求。** 可发布库的公开导出需要显式类型标注；保留在 `.d.ts` 中的外部类型必须对消费者可解析。
- **声明 `nocobase.ejectable` 时遵循源码打包规则。** 可弹出插件在 `files` 中包含 `client` 与 `server`，`publishConfig.exports` 中的 `./client*` 项保留 `dist` 下的 `types` 并将 `import` 指向 `.ts` 源码（同时在 `files` 中排除 `dist/client/**/*.js`），服务端入口保持指向编译产物，并始终禁止将 `database/` 源码打入发布包，确保迁移与种子从 `dist/` 解析。详见[可弹出页面与接口](../delivery/ejectable-units.md)和[构建与发布](../delivery/build-and-publish.md)。
- **移除能力时同步清理。** 同步删除对应声明、两组导出映射、无用依赖与脚本、测试和文档。

### 依赖分类规则

| 导入用途 | `package.json` 归属 |
| --- | --- |
| 宿主运行时、共享 Token、React 上下文、单例、前置兄弟插件 | `peerDependencies` |
| 插件客户端的值导入（包含动态导入） | `peerDependencies` |
| 普通服务端、数据库与 CLI 运行依赖（共享 peer 除外） | `dependencies` |
| 测试工具、构建工具与编译期擦除的类型导入 | `devDependencies` |
| 保留在发布 `.d.ts` 声明中的类型依赖 | 消费者可解析的 `dependencies` 或 `peerDependencies` |

仅在消费者确实无需该依赖时才标记为可选 peer，不要因为纯服务端部署未引入前端工具就把客户端 peer 标为可选。

### 对外提供服务

若要向应用或其他插件提供进程内服务（如[业务服务、ServiceProvider 与权限声明](../server/services-and-permissions.md)中的 `AnnouncementPreviewService`），在 `server/index.ts` 保留默认插件导出并命名导出原始 `ServiceToken` 和契约类型：

```ts
export { default } from './plugin.js';
export { announcementPreviewToken } from './tokens.js';
export type { AnnouncementPreview, AnnouncementPreviewService } from './tokens.js';
```

调用方从 `@nocobase/app-plugin-announcements/server` 导入 Token 和类型；Provider 与实现细节继续留在内部。导出 Token 不等于注册实现，宿主 App 仍需注册该服务端插件。客户端服务在独立容器内采用同样模式，见[客户端服务与多语言](../client/services-and-i18n.md)。

## 插件间协作

### 声明 peer 依赖并完成双方注册

当报表插件需要调用 `announcementPreviewToken` 时，在 `peerDependencies` 中声明对 `@nocobase/app-plugin-announcements` 的依赖，确保两端共享由宿主 App 提供的同一服务身份：

```json
{
  "peerDependencies": {
    "@nocobase/app-plugin-announcements": "workspace:^"
  }
}
```

同一工作区内使用 `workspace:^`（发布时由包管理工具解析为实际版本范围）；独立 App 中保留按已安装包解析出的具体版本范围。宿主 App 必须安装兼容版本并在 `server/plugins.ts` 中注册提供方插件，仅声明 npm 依赖不会自动注册 Provider。

### 解析公开服务

在消费方的 `server/services/announcement-preview.ts` 中通过提供方的公开入口导入原始 Token：

```ts
import {
  announcementPreviewToken,
  type AnnouncementPreview,
} from '@nocobase/app-plugin-announcements/server';
import type { ServiceContainer } from '@nocobase/service-provider';

export function previewAnnouncement(
  container: ServiceContainer,
  text: string,
): AnnouncementPreview {
  return container.resolve(announcementPreviewToken).preview(text);
}
```

切勿用相同字符串重新创建 Token，也不要跨包相对导入其他插件的内部实现。在消费方 Provider 中，应先在 `register()` 注册自身工厂，并在工厂内部或更晚的生命周期阶段（如 `boot()`）解析依赖。包依赖关系不会自动决定 Provider 启动顺序，详见[框架总览与运行时](../../framework/overview-and-runtime.md)和[服务容器与 ServiceProvider](../../framework/service-container.md)。

### 验证公开入口

在插件测试中直接从公开入口导入，覆盖已注册时的正常调用与未注册时的明确报错，然后运行插件与应用验证：

```bash
pnpm --filter @nocobase/app-plugin-announcements typecheck
pnpm --filter @nocobase/app-plugin-announcements test
pnpm --filter @nocobase/app-plugin-announcements build
pnpm nocobase announcements info --json
pnpm build
```

除源码导入外，还需核对编译产物中的公开路径、类型声明与数据库或可弹出资产。后续验证与交付步骤见[测试与验证](../delivery/testing-and-verification.md)和[构建与发布](../delivery/build-and-publish.md)。
