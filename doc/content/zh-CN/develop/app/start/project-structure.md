---
title: 项目结构
metaDescription: 快速了解 NocoBase 3 应用目录布局、业务代码落点、核心装配入口、Git 与依赖边界及日常开发命令。
---

按 [创建并启动应用](../../../manual/start/create-and-start.md) 生成并启动 `my-app/` 后，本篇回到项目源码本身，带你理清 NocoBase 3 应用的目录布局、业务代码落点、核心装配入口、Git 与依赖边界，以及日常开发命令。

新建的 NocoBase 3 应用是一个标准的 ESM TypeScript 工程（`"type": "module"`，要求 Node.js `>= 24.0.0`），将前端、服务端、数据库与命令行代码放在同一个仓库中。你拥有仓库内的全部源码，可以直接在这里编写业务表、接口、页面和命令。

## 目录总览

```text
my-app/
├── client/                     # React 前端应用
│   ├── pages/                  # 业务页面组件
│   ├── routes.ts               # 前端页面路由注册
│   ├── components/             # 业务组件（含 data-table）与 ui/ 下的 shadcn 原语
│   ├── config/                 # 前端运行时配置与菜单编排
│   ├── layouts/ / routing/     # 应用布局壳、路由渲染与访问控制
│   ├── extensions/ / theme/    # 业务扩展区块与主题样式
│   ├── overrides/              # 弹出定制的插件页面（index.ts 由 CLI 生成）
│   ├── locales/                # 前端多语言文案
│   ├── plugins.ts              # 客户端插件清单
│   └── runtime.ts              # 客户端组合根
├── server/                     # Node.js 服务端应用
│   ├── routes/                 # 自定义 HTTP / Repository API 路由
│   ├── providers/              # 业务 ServiceProvider 与生命周期
│   ├── config/                 # 应用配置段声明
│   ├── overrides/              # 弹出定制的插件 API 路由（index.ts 由 CLI 生成）
│   ├── locales/                # 服务端多语言文案
│   ├── plugins.ts              # 服务端插件清单
│   ├── runtime.ts              # 服务端组合根
│   └── standalone.ts / embedded.ts  # 独立进程与宿主嵌入入口
├── database/
│   └── main/
│       ├── migrations/         # 数据库迁移（表结构变更与升级回填）
│       ├── seeds/              # 初始数据与示例数据
│       ├── metadata/           # 可选，外部只读表的手写元数据
│       └── collections/        # 开发期自动刷新的逻辑集合缓存（忽略提交）
├── cli/
│   ├── plugins.ts              # CLI 插件清单
│   └── commands/               # 自定义应用命令（按需创建，自动发现）
├── tests/                      # Vitest 单元/集成测试与 Playwright E2E 测试
├── public/                     # 静态资源（favicon、自定义 Logo 等）
├── config.example.yml          # 带注释的配置示例模板（提交 Git）
├── config.yml                  # 本机运行配置（由 config init 生成，忽略提交）
└── storage/                    # 本地 SQLite、日志、上传与导出文件（忽略提交）
```

- **从组合根读懂应用**：想快速确认应用加载了哪些模块以及加载顺序，先看 `server/runtime.ts`、`client/runtime.ts`，以及两端的 `plugins.ts` 和 `routes.ts`。
- **商业版模板差异**：专业版与企业版沿用同一套目录骨架，区别在于预装了对应版本的商业插件与驱动；企业版额外自带 `presets/` 目录与 `pnpm app:enable` 命令，用于按需开启多应用、子应用、多门户与多租户能力。
- **可选的 `packages/` 目录**：新建应用默认不包含 `packages/`；需要拆分应用本地插件时再按需创建，并配合 `pnpm-workspace.yaml` 纳入检查。

## 开发时代码放哪里

| 开发任务 | 编写位置 | 相关文档 |
| --- | --- | --- |
| 建表、改表、索引与历史数据回填 | `database/main/migrations/` | [数据表与字段](../database/collections.md)、[数据库迁移](../database/migrations.md) |
| 写入默认字典、内置角色或演示数据 | `database/main/seeds/` 与 `sampleDataToken` | [初始数据与示例数据](../database/seeds.md) |
| 编写后端业务服务与启动生命周期 | `server/providers/` | [服务与容器](../server/services-and-container.md) |
| 编写自定义接口或开放数据接口 | `server/routes/` | [路由](../server/routes.md) |
| 编写前端页面、菜单与复用组件 | `client/pages/`、`client/routes.ts`、`client/components/` | [页面、路由与菜单](../client/pages-and-menus.md)、[组件](../client/components.md) |
| 新增配置段与环境映射 | `server/config/` 与 `config.example.yml` | [服务端配置](../server/configuration.md)、[客户端配置](../client/configuration.md) |
| 添加前后端多语言文案 | `client/locales/` 与 `server/locales/` | [前端多语言](../client/i18n.md)、[服务端多语言](../server/i18n.md) |
| 编写自定义 CLI 命令与测试 | `cli/commands/`、`tests/` | [编写应用命令](../cli/app-commands.md)、[测试](../testing.md) |

准备好动手时，可结合 [解剖第一个业务功能](first-feature.md) 查看一套完整的前后端业务代码如何组织。

## 需要留意的几条边界

- **本地私密与运行产物不提交 Git**：`config.yml`（含加密主密钥）、`.env`、`storage/`、`dist/`、`database/*/collections/` 与同步生成的 `.agents/skills/` 已加入 `.gitignore`，切勿强行提交。
- **自动生成文件不要手改**：`client/overrides/index.ts` 与 `server/overrides/index.ts` 由 `pnpm nocobase plugin eject` 维护；`.agents/skills/` 与 `.claude/skills/` 在 `pnpm install` 后自动同步（应用自有的 AI 规范写在 `.agents/rules/` 与 `AGENTS.md` 中并正常入库）。
- **保留模板预置条目**：向 `server/providers/index.ts`、`server/routes/index.ts` 与 `database/main/migrations/` 追加业务代码时，不要删除模板预置的基准项。
- **插件管理优先用 CLI**：启用、停用或卸载插件使用 `pnpm nocobase plugin register`、`unregister` 或 `remove`，由工具同步更新 `package.json` 与前后端 `plugins.ts`。
- **依赖按运行端归位**：服务端、数据库与 CLI 在生产环境的 `dist/` 中由 Node.js 直接加载，运行时导入的包和已启用数据库驱动必须放在 `dependencies`；纯前端组件和开发测试工具放在 `devDependencies`（详见 [构建与产物验证](../build.md)）。客户端代码可直接使用 `#components/*`、`#components/data-table`、`#hooks/*`、`#lib/*`、`#extensions/*` 与 `#pages/*` 路径别名。

## 日常命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动本地前后端热重载开发服务器（设置 `PROXY_TARGET_URL` 时仅启前端并代理到远端后端） |
| `pnpm check` | 提交前全量门禁，依次执行包检查、OpenAPI 检查、Lint、格式校验、类型检查、测试与构建 |
| `pnpm fix` | 自动修复 Lint 问题并格式化代码 |
| `pnpm test` / `pnpm test:e2e` | 运行 Vitest 单元与集成测试，或 Playwright 端到端测试 |
| `pnpm build` / `pnpm start` | 构建可重定位生产产物 `dist/` 并启动服务（详见 [构建与产物验证](../build.md)、[部署与运维](../deployment.md)） |
| `pnpm nocobase <命令>` | 执行数据库迁移、配置管理、插件管理、多语言检查等应用 CLI 命令（运行 `pnpm nocobase --help` 查看全部，见 [CLI 命令参考](../../reference/cli.md)） |

## 下一步

- 沿着一个完整业务功能串起迁移、接口、权限与前端页面：[解剖第一个业务功能](first-feature.md)
- 从数据建模与服务端依赖注入开始编写业务代码：[数据表与字段](../database/collections.md)、[服务与容器](../server/services-and-container.md)
- 查阅目录命名约定、生成产物与 Git 提交边界：[工程约定](../../reference/project-conventions.md)
