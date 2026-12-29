---
title: 工程约定
metaDescription: 查阅 NocoBase 3 应用、插件与门户目录结构、client/overrides 与 server/overrides 接管目录、菜单配置、ai/ 与 shared/、.agents 规则与 Skills、#components/* 子路径导入、.js ESM 扩展名及 dependencies 与 devDependencies 划分规则。
---

入门介绍见[项目结构](../app/start/project-structure.md)。本页系统列出 NocoBase 3 默认应用模板、本地插件与企业版业务门户的目录职责、导入约定、依赖划分与文件归属规则。

## 应用目录结构

```tree
my-app/
├── .agents/
│   ├── rules/                    # 项目自维护的 Agent 规则（shell、components、workspace、build 等）
│   └── skills/                   # 从依赖同步的 Skills（自动生成，同步镜像至 .claude/skills/）
├── ai/
│   └── skills/                   # 随应用自有品牌 CLI（nocobase.cli）分发的应用自维护 Skills
├── cli/
│   ├── commands/                 # 挂在 `app` 主题下的应用命令（可选）
│   └── plugins.ts                # CLI 插件注册
├── client/
│   ├── config/                   # 客户端配置与菜单编排（app-menu.ts、settings-menu.ts、shell.ts 等）
│   ├── pages/                    # 业务页面（含子路由或局部文件时建目录并用 index.tsx）
│   ├── layouts/                  # 应用外壳与页面布局
│   ├── routing/                  # 模板路由脚手架
│   ├── components/               # 应用级复用组件（ui/ 为 shadcn/ui 基础组件）
│   ├── hooks/                    # 跨功能共享 Hooks
│   ├── lib/                      # 客户端辅助工具（品牌、版本等）
│   ├── extensions/               # 客户端扩展辅助
│   ├── locales/                  # 多语言文案（system/ 为模板自带文案）
│   ├── theme/                    # 主题预设与样式
│   ├── overrides/                # 通过 `plugin eject` 接管的插件页面（index.ts 自动生成）
│   ├── routes.ts                 # 页面路由、authz 与导航声明
│   ├── react-providers.ts        # 分层 React Provider（root、application、extension）
│   ├── service-provider.ts       # 客户端启动 ServiceProvider
│   ├── plugins.ts                # 客户端插件注册
│   ├── runtime.ts                # 客户端运行时组装
│   └── app.ts                    # 客户端应用入口
├── database/
│   └── main/
│       ├── migrations/           # 可执行的表结构与元数据迁移
│       ├── seeds/                # 初始数据与示例种子
│       ├── metadata/             # 外部数据库手工维护的元数据（可选）
│       └── collections/          # 解析后的 Collection 缓存（自动生成，不入 Git）
├── server/
│   ├── routes/                   # HTTP API 路由与 `index.ts` 汇总注册
│   ├── services/                 # 业务领域服务（可选）
│   ├── providers/                # 服务端 ServiceProvider、生命周期与任务/消费者注册
│   ├── config/                   # 配置分区默认值、环境变量映射、校验与 `index.ts`
│   ├── overrides/                # 通过 `plugin eject` 接管的插件/框架 API 路由（index.ts 自动生成）
│   ├── plugins.ts                # 服务端插件注册
│   ├── config.ts                 # 配置文件加载器
│   ├── runtime.ts                # 服务端运行时组装与 `AppPaths`
│   ├── app.ts                    # `createAppFromRuntime()` 组装入口
│   ├── standalone.ts             # 独立 Node HTTP 监听入口
│   └── embedded.ts               # 宿主嵌入式挂载入口
├── shared/                       # 前后端同构共享代码（如 `access.ts` 权限常量，可选）
├── packages/                     # 本地插件、业务门户与内部工作区包（可选）
├── scripts/                      # 构建、内部包检查（`check-packages.mjs`）与 UI 检查脚本
├── public/                       # 直接发布的静态资源
├── tests/                        # 单元测试、集成测试与 Playwright 测试（不与源码混放）
├── storage/                      # 运行期数据库、上传文件与导出产物（自动生成但具持久数据）
├── dist/                         # 生产构建输出（自动生成）
├── node_modules/                 # 已安装依赖（自动生成）
├── AGENTS.md                     # 常驻项目指引索引（保持精简，不超过 32 KB）
├── CLAUDE.md                     # Claude Code 指引入口
├── config.example.yml            # 可提交的配置示例
├── config.yml                    # 本地/部署配置（不入 Git）
├── components.json               # shadcn/ui 配置
├── package.json                  # 脚本、依赖、`imports` 映射与 `nocobase.cli`
├── pnpm-lock.yaml                # 工作区共享锁文件
└── pnpm-workspace.yaml           # 工作区包匹配模式（`packages/*`）
```

可选目录（`shared/`、`server/services/`、`cli/commands/`、`packages/`、外部库 `database/<connection>/metadata/`）按需创建，不必预建空目录。测试文件统一放在 `tests/`，不要放在业务源码目录旁边。

## 实现位置与注册入口

| 内容 | 实现目录 | 接入入口 |
| --- | --- | --- |
| 业务页面 | `client/pages/` | `client/routes.ts` |
| 侧栏与设置菜单 | `client/config/app-menu.ts`、`client/config/settings-menu.ts`、`client/config/header-menu.ts` | 由客户端外壳导入（外壳开关见 `client/config/shell.ts`） |
| 复用组件与 Hooks | `client/components/`、`client/hooks/` | 通过 `#components/*` 与 `#hooks/*` 导入 |
| shadcn/ui 基础原语 | `client/components/ui/` | 通过 shadcn CLI 添加，不要手写或直接手改 |
| 接管的插件页面 | `client/overrides/` | `client/overrides/index.ts`（由 `pnpm nocobase plugin eject` 生成） |
| 接管的插件/框架 API | `server/overrides/` | `server/overrides/index.ts`（由 `pnpm nocobase plugin eject` 生成） |
| HTTP API 路由 | `server/routes/` | `server/routes/index.ts` |
| 前后端共享常量/权限标识 | `shared/`（如 `shared/access.ts`） | 由 `client/` 与 `server/` 共同导入 |
| 业务服务与后台任务 | `server/providers/`、可选 `server/services/`、`client/service-provider.ts` | 在各端 `runtime.ts` / `app.ts` 中显式注册 |
| 服务端配置分区 | `server/config/<section>.ts` | `server/config/index.ts`（`defaultAppConfigs`） |
| 应用命令行命令 | `cli/commands/` | 自动发现并挂载到 `pnpm nocobase app ...` |
| 应用 CLI 内置 Skills | `ai/skills/<bin>-cli/SKILL.md` | 在 `package.json -> nocobase.cli.skills` 中声明 |
| 插件 | 已安装包或 `packages/app-plugin-<name>/` | 按实际提供的入口注册到 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` |
| 业务门户（企业版） | `packages/app-portal-<name>/`（通过 `@nocobase/create-portal` 创建） | 通过 `workspace:*` 依赖，在 `client/plugins.ts`、`server/plugins.ts` 中排在 `@nocobase/app-plugin-multi-portal` 之后注册（按需注册 `cli/plugins.ts`） |

## 运行时组装、菜单编排与插件接管

- **客户端组装：** `client/runtime.ts` 组装浏览器运行时。`client/react-providers.ts` 按由外向内的三层声明 React Provider：`root`、`application`、`extension`（应用使用前两层，插件使用 `extension`；`before`/`after` 仅在同层内排序）。
- **菜单配置（`client/config/`）：**
  - `client/config/app-menu.ts` 导出 `appMenu`（使用 `item`、`group`、`divider`、`hide`、`remaining` 自由编排主侧栏，可将业务页面、插件可选页面与系统设置页组合在一起）以及 `sidebarMenus`（配置独立子侧栏，或设为 `false` 保持模块在主侧栏内展开）。保留为 `undefined` 时使用基于路由的默认导航。
  - `client/config/settings-menu.ts` 导出 `systemSettingsMenu` 与 `personalSettingsMenu`，用于定制系统设置和个人设置菜单。
- **服务端组装：** `server/runtime.ts` 组装配置、插件、提供者与路由；`server/app.ts` 调用 `createAppFromRuntime(runtime)`，由 `startApplicationInScope` 负责启动与优雅关闭。`server/standalone.ts` 负责独立监听，`server/embedded.ts` 供宿主嵌入挂载。`runtime.paths`、配置上下文 `paths` 与 `app.paths` 共享同一个 `AppPaths` 对象（`paths.storage(...)`、`paths.database(...)`）。队列消费者和后台任务需在 `ServiceProvider` 中显式注册，不按目录自动扫描。
- **插件接管（`client/overrides/` 与 `server/overrides/`）：** 通过 `pnpm nocobase plugin eject` 生成与校验；每个接管文件顶部记录来源版本与哈希，两个目录下的 `index.ts` 均为自动生成。见[开放源码定制](../plugins/delivery/source-customization.md)。
- **业务代码与模板脚手架边界：** `client/routing/`、`client/layouts/`、`client/theme/`、服务端入口、构建脚本与 tsconfig 仍属于应用源码，可在内置机制确无法满足需求时修改；修改时应注释说明原因，并将约定同步记录到 `.agents/rules/`，以便后续模板升级合并。

## 导入规则、`.js` ESM 扩展名与依赖划分

### 子路径导入（`#components/*`）

默认模板在 `package.json` 的 `imports` 字段中定义了包内子路径别名，避免冗长的相对路径：

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

客户端代码中应优先使用 `#components/...`、`#hooks/...`、`#lib/...`、`#extensions/...`、`#pages/...`。页面局部辅助组件放在该页面目录（`client/pages/<feature>/`）下，仅将跨页面复用组件放入 `client/components/`。

### `.js` ESM 扩展名

项目采用 `"type": "module"`。服务端、数据库、CLI 与共享 TypeScript 模块中的相对导入应使用 `.js` 扩展名（例如 `import { orders } from './orders.js'`），与 `dist/` 下的 Node ESM 解析保持一致（`tsconfig.server.json` 同时启用了 `tsc-alias` 的 `resolveFullPaths: true`）。外部依赖一律从其 `package.json` 声明的公开 `exports` 导入，禁止引用私有 `src/` 或 `dist/` 路径。

### `dependencies` 与 `devDependencies`

依赖归属取决于应用哪一侧导入它：Vite 会将 `client/` 代码打包进 `dist/client`，而服务端代码不打包，`dist/server` 在生产环境仅按 `dependencies` 生成的 `dist/package.json` 解析裸导入：

| 导入来源 | 声明位置 |
| --- | --- |
| `server/`、`database/`、`cli/` 中的运行时值导入（含动态 `import()`） | `dependencies` |
| 已启用注册的运行时插件（`preinstall-and-enable` 或经 `plugin register` 启用） | `dependencies` |
| `@nocobase/db` 及数据库驱动 | `dependencies` |
| 仅 `client/` 使用的依赖、构建工具、Lint 与测试框架 | `devDependencies` |
| 仅 `import type` 的类型导入（无论位于哪一端） | `devDependencies` |
| 预装但未注册的可选插件（`preinstall-only`） | `devDependencies` |

- `pnpm build` 会静态检查 `server/`、`database/`、`cli/` 的所有值导入是否都存在于 `dist/package.json`（运行期动态拼接的 ``import(`${name}/index.js`)`` 无法被静态检测，必须手动加入 `dependencies`）。
- shadcn CLI 新增的纯客户端依赖（如 `react-day-picker`）应从 `dependencies` 移至 `devDependencies`，避免膨胀生产服务端 `node_modules`；`@nocobase/i18n` 因服务端同样使用，需保留在 `dependencies` 并保留 `^` 范围。

## 数据库资源

应用按连接在 `database/<connection>/` 下组织数据库资源：

- `migrations/`：只增不改的可执行结构与元数据迁移，禁止改写已执行的迁移。
- `seeds/`：必需的初始数据与可选示例数据（`sample: true`）。
- `metadata/`：可选，外部数据库手工编写并提交的 `<name>.json` 元数据（标题、描述与关系）。
- `collections/`：自动生成的检查缓存（`collection.json`、`metadata.json`、`schema.json`、`_manifest.json`），不提交 Git，不手工编辑，由 `db apply` / `pnpm dev` 自动刷新或通过 `pnpm nocobase collections generate` 重新生成。

面向默认连接的插件将数据库资源放在包内的 `database/migrations/` 与 `database/seeds/`；通过 `database.connections` 声明命名连接时（例如企业版业务门户默认使用的 `main: {}` 或多连接插件），则放在 `database/<connection>/migrations/` 与 `database/<connection>/seeds/`。见[数据库扩展](../plugins/extensions/database.md)。

## 本地插件、门户与内部工作区包

应用保持在工作区根目录，在 `pnpm-workspace.yaml` 中声明 `packages: ['packages/*']` 并共用一份 `pnpm-lock.yaml`：

```tree
packages/
├── app-plugin-orders/            # 本地运行时插件
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # 企业版业务门户（由 `@nocobase/create-portal` 创建，可选）
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # 独立 UI Registry 包（可选）
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # 普通内部共享包（可选）
    ├── src/
    └── package.json
```

- 普通内部共享包可以保持 `"private": true`，并通过 `"workspace:*"` 引用（服务端/CLI 用入 `dependencies`，纯客户端用入 `devDependencies`）；禁止通过相对文件系统路径跨包导入。
- 推荐在 `exports` 中指向 `./src/...`（类型指向 `./dist/*.d.ts`）以支持开发期源码联调，并在 `publishConfig.exports` 中指向 `./dist/*.js`，供 `pnpm build` 将编译产物打入 `dist/vendor`。
- `packages/**` 下每个内部包都必须声明非空的 `check` 脚本（`pnpm check:packages` 会在应用检查前逐一校验并执行；根目录的 Oxlint 与 Prettier 会排除 `packages/`）。见[插件结构](../plugins/start/plugin-structure.md)与[门户结构](../portal/start/portal-structure.md)。

## Agent 指引文件归属

| 路径 | 读者与维护责任 |
| --- | --- |
| `AGENTS.md` | 常驻精简索引（不超过 32 KB），链接到 `.agents/rules/`，由应用维护 |
| `.agents/rules/` | 应用专属规则（`workspace.md`、`components.md`、`shell.md`、`build-and-deploy.md`、`notification-templates.md`），由应用维护 |
| `.agents/skills/`（与 `.claude/skills/`） | 从已安装 NocoBase 包与插件同步的只读副本；通过 `pnpm nocobase skills sync` 更新，禁止手改 |
| `ai/skills/` | 随应用自有品牌 CLI（`nocobase.cli`）分发的自维护 Skills |
| 插件/门户 `AGENTS.md` 与 `skills/<name>/SKILL.md` | 插件或门户维护指引与消费方 Skill，随对应包源码维护 |

## 生成文件与版本控制

- **不提交到 Git：** `dist/`、`node_modules/`、`storage/`（运行期持久化数据，生成目录不等于可随意删除）、`database/<connection>/collections/`、`.agents/skills/`、`.claude/skills/`、`config.yml`。
- **应提交到 Git：** `config.example.yml`（不含真实密钥）、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`.agents/rules/`、`AGENTS.md`、`ai/skills/`、`client/overrides/`、`server/overrides/` 以及外部库的 `database/<connection>/metadata/`。

## 相关文档

- 应用源码目录职责、路径别名与日常工程命令：[项目结构](../app/start/project-structure.md)
- 内置配置分区、环境变量映射与错误码速查：[配置项参考](configuration.md)
- 完整的 `pnpm nocobase` 命令清单与 JSON 输出规范：[CLI 命令参考](cli.md)
- 框架核心包职责与官方预装应用插件索引：[核心包与插件索引](packages-and-plugins.md)
