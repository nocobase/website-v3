---
title: 插件结构
metaDescription: 了解 NocoBase 3 插件在 App 工作区中的位置、完整目录结构与 12 项 --with 能力对应、三端声明接入链路、package.json 元数据与导出配对、依赖分类以及插件与 App 的构建产物边界。
---

跑通[编写第一个插件](first-plugin.md)后，本页从全局梳理一个 NocoBase 3 插件的目录布局、能力与运行时入口对应关系、包清单契约、依赖分类以及本地与生产构建边界。

## 插件在 App 中的位置

本地插件默认生成在 App 根目录的 `packages/app-plugin-<name>/` 下，通过 pnpm 工作区与 App 联动开发；App 根目录负责声明依赖与显式注册运行时入口：

```text
my-app/
├── client/plugins.ts                          # 注册插件的 ./client 入口
├── server/plugins.ts                          # 注册插件的 ./server 入口
├── cli/plugins.ts                             # 注册插件的 ./cli 入口（如有）
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # 客户端页面、路由、组件与翻译
│       ├── server/                            # 服务端路由、服务、任务与翻译
│       ├── shared/                            # 前后端共享类型与纯工具
│       ├── tests/                             # 按能力组织的测试
│       ├── package.json                       # 插件独立清单、导出与脚本
│       └── AGENTS.md                          # 插件源码开发指引
├── package.json                               # 通过 workspace:* 依赖本地插件
└── pnpm-workspace.yaml                        # 将 packages/* 纳入工作区
```

应用中的 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` 决定加载哪些插件；插件内部的 `client/plugin.ts`、`server/plugin.ts`、`cli/index.ts` 定义该插件贡献什么能力。

## 目录结构与能力对应

下面是 `@nocobase/create-plugin` 支持的全部能力目录并集。实际只会生成所选 `--with` 能力对应的目录；`client/pages/` 与 `templates/` 按需在开发中新增，`dist/` 在构建时产出：

```text
packages/app-plugin-demo/
├── client/                                     # 客户端（可选）
│   ├── components/                             # 插件自有组件（含 shadcn 源码）
│   ├── contexts.ts                             # React 上下文定义
│   ├── index.ts                                # 公开 ./client 入口（导出插件工厂）
│   ├── locales/                                # 12 语种懒加载客户端翻译
│   ├── pages/                                  # 按需新增：懒加载页面模块
│   ├── plugin.ts                               # 静态客户端声明（defineClientPlugin）
│   ├── providers/                              # 客户端 ServiceProvider 与生命周期
│   ├── react-providers/                        # React Provider 声明
│   ├── routes.ts                               # 页面路由与菜单声明
│   └── styles.css                              # shadcn 生成样式入口
├── server/                                     # 服务端（可选）
│   ├── config.ts                               # 按需新增：无副作用配置工厂
│   ├── index.ts                                # 公开 ./server 入口与显式命名导出
│   ├── jobs/                                   # JobExecutor 任务及所属 Provider
│   ├── locales/                                # 12 语种懒加载服务端翻译
│   ├── plugin.ts                               # 静态服务端组合与绝对路径 baseDir
│   ├── providers/                              # ServiceProvider 注册与生命周期
│   ├── routes/                                 # HTTP 路由贡献（defineApiRoutes / defineRootRoutes）
│   ├── services/                               # 领域业务实现
│   └── tokens.ts                               # 公开服务契约与原始 ServiceToken
├── database/                                   # 数据库资源（可选）
│   ├── migrations/                             # 迁移草稿（.ts.example 改为 .ts 后生效）
│   └── seeds/                                  # 种子草稿（.ts.example 改为 .ts 后生效）
├── cli/                                        # 命令行（可选）
│   ├── index.ts                                # 公开 ./cli 插件声明
│   └── info.ts                                 # 命令实现
├── templates/                                  # 按需新增：nocobase.appConfig 自动接线模板
├── skills/                                     # 应用 Agent 集成指引（可选）
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # 按 client / server / database / cli 组织测试
├── dist/                                       # 编译输出（JS、.d.ts、数据库 .manifest.json）
├── components.json                             # 客户端插件的 shadcn（base-nova）配置
├── package.json                                # 包清单、nocobase 元数据、导出与脚本
├── package.ts                                  # 基础标记文件（空包也可构建）
├── tsconfig.json                               # TypeScript 编译与类型检查配置
├── oxlint.config.ts                            # 基于 @nocobase/dev-config/oxlint 的检查配置
├── vitest.config.ts                            # 测试配置
├── AGENTS.md / CLAUDE.md                       # 插件源码维护指引
└── README.md / CHANGELOG.md                    # 插件说明与版本记录
```

每个 `--with` 能力对应的生成目录与自动推导的运行时入口如下（`--empty` 仅生成基础骨架，不生成运行时入口；`--with all` 选择全部 12 项）：

| 类别 | `--with` 能力值 | 生成目录 / 文件 | 自动推导的运行时入口 |
| --- | --- | --- | --- |
| 客户端 | `client.routes` | `client/routes.ts` 及测试 | `./client`（`client/index.ts`、`client/plugin.ts`） |
| 客户端 | `client.service-providers` | `client/providers/` 及测试 | `./client` |
| 客户端 | `client.react-providers` | `client/contexts.ts`、`client/react-providers/`、`client/components/provider.tsx` | `./client` |
| 客户端 | `client.locales` | `client/locales/`（12 语种骨架） | `./client` |
| 客户端 | `client.components` | `client/components/plugin-component.tsx` 及公开组件导出 | 仅组件导出（不生成 `./client` 插件入口） |
| 服务端 | `server.service-providers` | `server/services/`、`server/providers/`、`server/tokens.ts` | `./server`（`server/index.ts`、`server/plugin.ts`） |
| 服务端 | `server.routes` | `server/routes/index.ts` 及测试 | `./server` |
| 服务端 | `server.jobs` | `server/jobs/`（`JobExecutor` 与所属 Provider） | `./server` |
| 服务端 | `server.locales` | `server/locales/`（12 语种骨架） | `./server` |
| 数据库 | `database` | `database/migrations/`、`database/seeds/`（`.ts.example` 草稿）与清单构建脚本 | `./server` |
| 命令行 | `cli` | `cli/index.ts`、`cli/info.ts` 及测试 | `./cli`（`cli/index.ts`） |
| Skills | `skills` | `skills/<plugin-skill-name>/SKILL.md` 草稿 | 无运行时入口 |

补充两条容易忽略的约定：
- 创建 `client/pages/` 目录不会自动注册路由，必须经 `client/routes.ts` 声明；`server/jobs/` 也不会自动扫描，必须由所属 `ServiceProvider` 注册执行器。
- 语言资源需要显式选择 `client.locales` 或 `server.locales`；仅选择路由或 Provider 不会自动生成翻译目录。

## 三端声明与入口接入链路

三端从实现文件到宿主 App 的接入路径彼此独立：

```text
客户端：client/pages/*.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json (./client) → App client/plugins.ts

服务端：server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json (./server) → App server/plugins.ts

命令行：cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **客户端入口（`defineClientPlugin()`）**：导出一个工厂函数（允许接收带类型的注册选项），只声明 `serviceProviders`、`reactProviders`、`routes`、`locales` 及可选 `routeComponentOverrides`；没有单独的客户端 `config` 贡献字段。
- **服务端入口（`defineServerPlugin()`）**：直接导出插件定义对象，必须声明绝对路径 `baseDir: path.resolve(import.meta.dirname, '..')`（即使暂不含数据库资源），以保证编译后仍能定位迁移、种子与任务。
- **静态声明、零顶层副作用**：导入插件声明模块时，严禁连接服务、注册监听器、启动定时器或访问 DOM；页面组件、翻译文案与重型 SDK 应在叶子边界懒加载。新增页面或路由只需修改插件内部声明，App 已注册对应入口时无需重复运行 `plugin register`。

## 包清单、依赖与资源边界

### `package.json` 元数据与导出配对

每个本地插件都维护独立的 `package.json`（初始版本固定从 `3.0.0-beta.0` 起步，保持在 `>= 3.0.0` 版本线；本地插件默认 `private: true`），核心字段职责如下：

- **成对维护 `exports` 与 `publishConfig.exports`**：开发期 `exports` 指向 `./client/index.ts`、`./server/index.ts` 等源码入口；`publishConfig.exports` 指向 `./dist/.../*.js` 与 `.d.ts` 编译产物。App 构建收集本地插件时同样读取 `publishConfig.exports`，严禁遗漏配对。
- **`nocobase` 元数据块**：
  - `title`、`description`（支持单字符串或 12 语种映射）与可选 `docs`：显示在应用 **系统设置 › 系统 › 插件** 列表页中（不会显示面向开发者的 `package.json#description`）。
  - `appConfig`：声明插件独立配置分区与自动接线模板（见[配置扩展](../extensions/configuration.md)）。
  - `ejectable`：声明允许宿主通过 `nocobase plugin eject` 接管的页面与接口（见[开放源码定制](../delivery/source-customization.md)）。
  - `deprecatedEntries`：逐步废弃某一端入口（如 `["cli"]`）而不破坏现有应用注册。
- **`scripts.check`**：`packages/**` 下每个包都必须提供非空 `check` 脚本，供 App 根目录 `pnpm check:packages` 统一校验。

### 依赖分类规则

| 导入用途 | 声明位置 |
| --- | --- |
| 宿主运行时、共享 ServiceToken、React 上下文、单例，以及全部客户端值导入（含动态导入） | `peerDependencies` |
| 服务端、数据库与 CLI 普通运行时依赖（排除共享宿主 peer） | `dependencies` |
| 测试、构建、Lint 工具，以及仅编译期擦除的类型依赖 | `devDependencies` |

在 App 本地插件中，本地工作区包使用 `workspace:*`，外部包保持从 App 解析出的具体版本；切勿把 NocoBase 源码仓库里的 `catalog:` 范围复制到 App 插件中。应用插件管理页还会根据 `peerDependencies` 中的 `app-plugin-*` 提示前置依赖插件。

### 数据库 `baseDir`、UI 组件与 Skills 归属

- **数据库资源与 `baseDir`**：`database/migrations/` 与 `database/seeds/` 中的 `.ts.example` 默认不会执行，完善后去掉 `.example` 后缀并保持文件名与导出名一致。源码态 `baseDir` 指向插件根目录，编译态 `dist/server/plugin.js` 的 `baseDir` 指向 `dist/`，构建脚本同时生成 `.manifest.json` 校验清单；发布时不要把 `database/` 源码目录打包进去覆盖 `dist/`。
- **UI 组件与 `#imports`**：带客户端代码的插件包含 `components.json`（`base-nova` 风格与 `@nocobase` UI Library 注册源）和 `client/styles.css`。安装进插件的 shadcn / UI Library 组件归插件维护，通过插件自身 `package.json#imports` 与 `publishConfig.imports`（`#components/*`、`#hooks/*`、`#lib/*`、`#extensions/*`）解析，生成原语使用 `cn` 包而非重复引入 `clsx` / `tailwind-merge`。
- **`AGENTS.md` 与 `skills/`**：插件根目录 `AGENTS.md`（及指向它的 `CLAUDE.md`）服务于维护插件源码的开发者；`skills/*/SKILL.md` 服务于使用该插件的宿主应用 Agent，由 `pnpm nocobase skills sync` 同步到 App 的 `.agents/skills/`（切勿手改同步副本）。
- **共享工程配置**：保留 `@nocobase/create-plugin` 生成的 `oxlint.config.ts`、`tsconfig.json` 与 `vitest.config.ts`（均基于 `@nocobase/dev-config`），避免手工拷贝冗长规则。

## 插件构建与 App 构建

插件的 `dist/` 与 App 的 `dist/` 处于不同构建层级：

| 目录 | 产出内容 |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | 单个插件编译后的 JS、`.d.ts` 与数据库清单 |
| App 根目录 `dist/` | 完整应用交付产物，工作区本地插件经编译后收集进 `dist/vendor/` |

单独构建插件运行 `pnpm --filter <包名> build`，交付完整应用运行 `pnpm build`。**本地插件无需先发布到 npm，即可随应用一同编译和部署。** 切勿手工修改 `dist/`。

## 下一步

- 为插件编写服务端、客户端与数据库扩展：[服务端扩展](../extensions/server.md)、[客户端扩展](../extensions/client.md)、[数据库扩展](../extensions/database.md)
- 补充零模板配置、12 语种多语言与 CLI 命令扩展：[配置扩展](../extensions/configuration.md)、[多语言扩展](../extensions/i18n.md)、[CLI 扩展](../extensions/cli.md)
- 开放源码定制、编写插件 Skills、运行测试并构建发布：[开放源码定制](../delivery/source-customization.md)、[插件 Skills](../delivery/plugin-skills.md)、[测试](../delivery/testing.md)、[构建与发布](../delivery/build-and-publish.md)
- 查看插件脚手架与注册管理相关的全部命令行选项：[CLI 命令参考](../../reference/cli.md)
