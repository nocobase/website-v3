---
title: 门户结构
metaDescription: 掌握 NocoBase 3 企业版门户在 App 工作区中的位置、@nocobase/create-portal 生成的完整目录树、与标准插件的差异、package.json 门户元数据契约与校验规则、双端注册顺序、依赖划分以及门户私有 #imports。
---

完成[编写第一个门户](first-portal.md)后，本页从结构视角梳理一个 NocoBase 3 门户包的目录布局、与标准插件的差异、`package.json` 元数据契约、双端显式注册顺序、依赖分类与私有 `#imports` 边界。通用插件的打包与构建层级规则沿用[插件结构](../../plugins/start/plugin-structure.md)。

## 门户在 App 中的位置

门户是宿主应用自持的工作区包，位于 App 根目录的 `packages/app-portal-<name>/` 下，由宿主 App 声明 `workspace:*` 依赖并显式注册双端入口：

```text
my-app/
├── client/plugins.ts                          # 先注册 multi-portal/client，再注册各门户 ./client
├── server/plugins.ts                          # 先注册 multi-portal/server，再注册各门户 ./server
├── packages/
│   └── app-portal-inventory/                  # 应用自持门户包（@nocobase/app-portal-inventory）
│       ├── client/                            # 门户布局、路由、页面、Logo 与翻译
│       ├── server/                            # 门户中心注册、授权资源与业务接口
│       ├── database/main/                     # 门户自有迁移与一次性安装种子
│       └── package.json                       # 门户清单、nocobase.portal 元数据、导出与 #imports
├── package.json                               # 通过 workspace:* 依赖门户包
└── pnpm-workspace.yaml                        # 将 packages/* 纳入工作区
```

与普通插件一样，门户本身不决定是否加载，而是由宿主 App 的 `client/plugins.ts` 与 `server/plugins.ts` 显式接入；不同之处在于，门户必须排在 `@nocobase/app-plugin-multi-portal` 之后注册。

## 生成的目录结构与插件差异

使用 `@nocobase/create-portal` 创建 `inventory` 门户时，生成的完整目录如下（连字符门户名在种子文件名中会转为下划线，例如 `quality-checks` 对应 `portal_quality_checks_installation.ts`）：

```text
packages/app-portal-inventory/
├── package.json                                 # 包身份、门户元数据、成对 exports 与 #imports
├── package.ts                                   # 基础编译标记文件
├── client/
│   ├── index.ts                                 # 公开 ./client 入口（导出客户端插件工厂）
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # definePortalRoutes 与 pageAccess(...) 页面清单
│   ├── layout.tsx                               # PortalLayout 门户框架（Logo、切换器与导航）
│   ├── assets/
│   │   └── logo.tsx                             # 占位 Logo 组件（按业务替换）
│   ├── pages/
│   │   └── overview.tsx                         # 基于 PortalPage 的默认首页
│   ├── locales/
│   │   └── index.ts                             # 12 语种懒加载客户端翻译
│   └── styles.css                               # shadcn / Tailwind 样式入口
├── server/
│   ├── index.ts                                 # 公开 ./server 入口（导出服务端插件）
│   ├── plugin.ts                                # defineServerPlugin、baseDir 与 database.connections.main
│   ├── access.ts                                # PORTAL_ID 与业务资源/动作检查常量
│   ├── routes.ts                                # definePortalApiRoutes（挂在 /api/portals/<key> 下）
│   └── providers/
│       ├── index.ts                             # 服务端 ServiceProvider 列表
│       └── portal-provider.ts                   # 向门户中心注册门户，并在授权面上定义业务资源
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # 门户自有结构迁移（初始为空）
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # 一次性种子：seedPortalInstallation(..., false)
├── components.json                              # 门户私有 shadcn（base-nova）组件配置
├── tsconfig.json                                # TypeScript 编译与类型检查配置
├── oxlint.config.ts                             # 基于 @nocobase/dev-config/oxlint 的 Lint 配置
├── vitest.config.ts                             # Vitest 测试配置
├── AGENTS.md                                    # 门户源码开发指引（内置门户权限规范章节）
├── CLAUDE.md                                    # 指向 AGENTS.md
├── README.md                                    # 门户说明与校验命令
├── CHANGELOG.md                                 # 变更记录
├── .gitignore
└── .prettierignore
```

脚手架生成的 `minimal` 模板不包含业务表、示例服务或测试目录，开发时按需补充 `server/services/`、`database/main/migrations/` 与 `tests/`。

下表总结门户包与[标准插件](../../plugins/start/plugin-structure.md)的核心差异：

| 对比项 | 标准插件（`create-plugin`） | 门户包（`create-portal`） |
| --- | --- | --- |
| 包名与目录 | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/`（`@nocobase/app-portal-<name>`） |
| 能力组合 | 按 `--with` 或 `--empty` 按需挑选 12 项能力 | 固定生成双端（Client + Server + Database）`minimal` 骨架，默认不含 `cli/` 或预设 `tests/`（可按需补充全部插件扩展） |
| `package.json` 元数据 | `nocobase.title`、`description`、`appConfig`、`ejectable` | 在 `title` / `description` 基础上必须声明严格对象 `nocobase.portal`（`icon`、`tone`、可选 `key`） |
| 客户端布局与路由 | `defineAppRoutes` 接入宿主 App 主布局 | `definePortalRoutes` 以 `layout: 'none'` 挂到 `/portals/<key>`，由 `client/layout.tsx` 渲染 `PortalLayout` |
| 服务端业务接口 | `defineApiRoutes` 直接挂在 `/api/...` 下 | `definePortalApiRoutes` 挂在 `/api/portals/<key>/...`，前置调度器统一做登录、安装与总开关校验 |
| 权限归属 | 应用页面权限、业务操作或系统设置权限 | 门户总开关 `portalAccess(id)`、门户页面 `portal:<id>/<key>` 与独立授权面 `portalSurface(id)` |
| 数据库目录与种子 | `database/{migrations,seeds}`，默认生成 `.ts.example` 草稿 | `database/main/{migrations,seeds}`，默认带已启用的 `portal_<id>_installation.ts` 一次性安装种子 |

### 六大扩展能力的继承与增量

门户包完整继承标准插件的六大扩展能力，并由多门户在每条能力线上叠加专属契约：

| 扩展维度 | 继承自标准插件 | 多门户增量契约 | 门户文档 |
| --- | --- | --- | --- |
| **服务端** | `defineServerPlugin`、`ServiceProvider`、`ServiceToken`、Hono 与 Zod 路由、后台任务与队列 | `portalCenterServiceToken.register(...)`、`definePortalApiRoutes`（`/api/portals/<key>/*` 调度器与 `operationId` 前缀）、`portalSurface(id)`、`start(onStop)` 与跨门户依赖 | [服务端扩展](../extensions/server.md) |
| **客户端** | `defineClientPlugin`、React Router 懒加载路由、UI Library 组件、TanStack Query、`useCan` | `definePortalRoutes`（`/portals/<key>`、`layout: 'none'`）、`PortalLayout` / `PortalPage` / `PortalSwitcher`、`usePortal()` / `usePortalApi()` / `portalQueryKey` 与 `PortalGate` | [客户端扩展](../extensions/client.md) |
| **数据库** | `defineServerPlugin({ baseDir, database })`、命名连接迁移与 Seed、Repository 与 `withPolicy`、`nocobase-db-manifests` | 仅对已安装门户执行迁移与 Seed、一次性安装种子 `seedPortalInstallation`、卸载保留业务数据与迁移历史 | [数据库扩展](../extensions/database.md) |
| **CLI** | `./cli` 入口与 `defineCliPlugin`、`AppCommand`、`devCommands`、`buildHooks`、`devHooks`、`cli/plugins.ts` 注册 | `minimal` 骨架默认不生成 `cli/`（按需添加）；`pluginTopicFor()` 自动剥离作用域与 `app-portal-` 前缀生成默认主题 | [CLI 扩展](../extensions/cli.md) |
| **配置** | `defineAppConfig()` 纯配置工厂、`templates/server/config/*.ts` 与 `nocobase.appConfig` 自动接线、`writable` 热更新 | 复用宿主 App 配置体系；通过完整包名执行 `plugin register @nocobase/app-portal-<name>` 即可自动完成配置接线 | [配置扩展](../extensions/configuration.md) |
| **多语言** | `client/locales/` 与 `server/locales/` 12 语种懒加载资源、`AppI18nError`、`package.json` `nocobase.title` / `description` | `PortalLayout` 自动包裹 `<NamespaceScope ns={context.portal.namespace}>`（门户内 `useTranslation()` 默认命中当前门户命名空间）；`usePortalText(portal)` 读取包元数据标题与简介 | [多语言扩展](../extensions/i18n.md) |

## `package.json` 门户元数据契约

门户的展示名称、简介、路径键、图标与色调统一声明在 `package.json` 的 `nocobase` 块中，由 `@nocobase/portal-metadata` 定义并校验：

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### 字段规范与回退规则

| 字段 | 是否必填 | 校验规则与行为 |
| --- | --- | --- |
| `name` | 必填 | 合法 npm 包名（最长 214 字符），同时作为门户稳定标识 `id` 与客户端国际化 `namespace` |
| `nocobase.title` | 必填 | 非空单行字符串（1 到 256 字符，不含换行且不能全为空白），或至少包含一项的语言映射（键符合 BCP 47，最长 64 字符）。回退顺序：当前请求语言 → `en-US` → 包名 `name` |
| `nocobase.description` | 可选 | 字符串（最长 8192 字符）或 BCP 47 语言映射。仅含空白字符的值视作缺失。回退顺序：当前请求语言 → `en-US` → 省略不展示 |
| `nocobase.portal` | 必填 | **严格对象**，禁止写入未声明的额外字段（`key`、`icon`、`tone` 之外的键会导致校验失败） |
| `nocobase.portal.key` | 可选 | 小写短横线路径键，匹配 `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`（最长 40 字符）。省略时默认取去掉作用域和 `app-portal-` 前缀后的包名。决定 `/portals/<key>`、`/api/portals/<key>` 以及接口 `operationId` 小驼峰前缀；**发布后必须保持稳定** |
| `nocobase.portal.icon` | 必填 | 必须是插件内置支持的 12 个 Lucide 图标名之一 |
| `nocobase.portal.tone` | 必填 | `1` 到 `5` 的整数，映射到主题 CSS 变量 `--chart-<tone>` |

### 内置图标与图表色调

`nocobase.portal.icon` 仅接受以下 12 个内置 Lucide 图标名称（区分大小写）：

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid`（`@nocobase/create-portal` 默认值）
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` 取整数 `1` 到 `5`（默认 `1`），用于 **我的门户** 卡片与门户管理列表中图标的前景色 `var(--chart-<tone>)` 及浅色背景。

### 启动期校验（`portalFromPackage`）

在客户端与服务端读取清单时，统一调用 `@nocobase/app-plugin-multi-portal/shared` 导出的 `portalFromPackage(manifest)`。该函数会在启动阶段解析并校验 `package.json`，产出 `{ id, namespace, entry, icon, tone, packageText }`；若字段缺失、类型错误、包含非法图标或未知字段、或推导出的默认 `key` 不合法，会立即抛出 `PortalManifestError`（携带 `field` 与 `derivedKey` 属性）并阻止应用继续启动。

## 双端显式注册、依赖与内部导入

### 双端插件入口与注册顺序

门户复用与标准插件相同的静态声明与成对导出约定（`exports` 指向源码 `.ts`，`publishConfig.exports` 指向编译产物 `./dist/.../*.js` 与 `.d.ts`）：

- **客户端入口（`client/plugin.ts`）**：调用 `defineClientPlugin({ packageName, locales, routes })` 并经 `client/index.ts` 导出工厂函数。
- **服务端入口（`server/plugin.ts`）**：调用 `defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })` 并经 `server/index.ts` 导出。
  - `baseDir` 确保源码态（指向包根目录）与编译态（`dist/server/plugin.js` 指向 `dist/`）均能定位迁移与种子清单。
  - `database: { connections: { main: {} } }` 声明该门户在宿主应用的 `main` 连接上使用默认目录 `database/main/migrations/` 与 `database/main/seeds/`，它不是连接串，也不会自动创建数据库（详见[数据库扩展](../extensions/database.md)）。

在宿主应用的 `client/plugins.ts` 与 `server/plugins.ts` 中，`@nocobase/app-plugin-multi-portal` 必须排在所有门户包之前：

```ts
// server/plugins.ts（示意）
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...其他基础插件
  multiPortal,
  inventory,
]);
```

如果门户排在 `multi-portal` 之前，`PortalProvider.register()` 解析 `portalCenterServiceToken` 以及 `definePortalApiRoutes` 检查多门户服务时会直接报错。

### `peerDependencies` 与 `dependencies` 划分

门户加载在宿主 App 运行时内，必须严格遵守宿主共享单实例规则：

| 依赖区段 | 适用包 | 门户常见示例 |
| --- | --- | --- |
| `peerDependencies` | 宿主运行时、共享 `ServiceToken`、React 上下文与全部客户端值导入（含动态导入） | `@nocobase/app-plugin-multi-portal`、`@nocobase/app-plugin-authorization`、`@nocobase/authorization`、`@nocobase/app-client`、`@nocobase/app-server`、`@nocobase/db`、`@nocobase/i18n`、`@nocobase/service-provider`，以及页面引入的 `react`、`react-router`、`@tanstack/react-query`、`lucide-react`、`cn` |
| `dependencies` | 服务端与数据库普通运行时库（非宿主单实例） | `hono`、`zod` 及门户自有服务端业务库 |
| `devDependencies` | 测试、构建、Lint 工具及编译期擦除的纯类型包 | `@nocobase/dev-config`、`@nocobase/app-skills`、`@nocobase/app-testing`、`typescript`、`oxlint`、`vitest`、`shadcn`、`@types/react` |

App 本地门户引用工作区包时使用 `workspace:*`，外部包保持从 App 解析出的具体版本，切勿复制 NocoBase 源码仓库中的 `catalog:` 协议。

### 门户私有 `package.json#imports`

脚手架自动在门户 `package.json` 中写入成对的 `imports` 与 `publishConfig.imports`：

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- 门户页面中的 `#components/*`、`#hooks/*`、`#lib/*` 与 `#extensions/*` 始终解析到**该门户自身**的 `client/`（构建后为 `dist/client/`），绝不直接引用宿主 App 的私有源码。
- 在门户目录运行 `shadcn add` 安装 UI Library 组件或复制通用组件时，组件归该门户独立维护；若需要目录级导入（如 `#components/data-table`），须同时在 `imports` 与 `publishConfig.imports` 中添加精确映射。

## 下一步

- 掌握门户业务接口规范、服务端服务与跨门户依赖：[服务端扩展](../extensions/server.md)
- 深入定制门户页面、导航菜单、`PortalLayout` 与 `usePortalApi()`：[客户端扩展](../extensions/client.md)
- 为门户增加数据库表、命名连接迁移与初始化种子：[数据库扩展](../extensions/database.md)
- 复用 CLI 命令、应用配置分区与门户多语言作用域：[CLI 扩展](../extensions/cli.md)、[配置扩展](../extensions/configuration.md)、[多语言扩展](../extensions/i18n.md)
- 了解门户授权面、记录策略与宿主生命周期控制：[权限与边界](../permissions-and-isolation.md)、[生命周期与宿主](../lifecycle-and-host.md)
- 编写门户测试并随应用完成构建交付：[测试](../delivery/testing.md)、[构建与发布](../delivery/build-and-publish.md)
