---
title: 项目结构
metaDescription: 了解 NocoBase 3 应用工程的目录布局、文件归属边界、新增功能的注册入口，以及本地开发与日常验证方式。
---

按[创建并启动应用](../../../manual/start/create-and-start.md)初始化并跑起项目后，你会得到一个前后端一体的 TypeScript 源码工程。开始写业务代码前，先理清目录分工、注册入口和改完后的验证方式。

## 目录总览

以默认模板为例，初始化后的项目根目录如下（专业版与企业版模板目录规则一致，仅预装插件和数据库驱动不同）：

```text
my-app/
├── client/                # React 前端（页面、组件、路由、主题、多语言）
├── server/                # Node.js / Hono 服务端（接口、服务、配置定义）
├── database/main/         # 默认连接的 migrations/、seeds/ 与生成的 collections/
├── cli/                   # CLI 插件清单（应用自有命令按需放 cli/commands/）
├── tests/                 # 自动化测试（database、server、client、playwright 等）
├── public/                # 原样发布的静态资源
├── ai/                    # 随应用自有 CLI 分发的业务 Skills
├── scripts/               # 构建与依赖检查脚本
├── .agents/               # rules/ 为项目规则；skills/ 为依赖同步的官方 Skills
├── AGENTS.md              # Coding Agent 项目规则索引
├── config.example.yml     # 配置示例（提交到 Git）
├── config.yml             # 本地配置与密钥（不提交 Git）
├── components.json        # shadcn 组件配置
├── package.json           # 脚本、依赖与 # 子路径导入映射
├── storage/               # 运行期持久化数据（上传文件、日志、本地 SQLite 等）
└── dist/                  # pnpm build 生成的生产产物
```

`shared/`（前后端共享常量与类型）、`server/services/`（独立领域服务）、`cli/commands/`（应用自有命令）和 `packages/`（本地插件或工作区包）均按需创建，无需提前建空目录。

## 哪些能改、哪些别动

打开工程后，按修改边界把目录分成三类：

| 分类 | 常见路径 | 处理原则 |
| --- | --- | --- |
| **日常业务区** | `database/main/{migrations,seeds}/`、`server/{routes,providers,services,config,locales}/`、`client/{pages,components,hooks,locales}/`、`client/routes.ts`、`client/config/{app-menu,settings-menu}.ts`、`shared/`、`tests/` | 绝大多数业务代码写在这里，自由迭代，与框架升级解耦 |
| **模板骨架区** | `client/{layouts,routing,theme,runtime.ts,react-providers.ts,service-provider.ts}`、`server/{app.ts,runtime.ts,standalone.ts,embedded.ts}`、`scripts/`、`vite.config.ts`、`tsconfig*.json` | 属于应用源码，确有需要时可改；优先使用内置扩展点，修改时注明原因并在 `.agents/rules/` 记录，便于后续升级模板 |
| **生成物与运行数据** | `database/<conn>/collections/`、`.agents/skills/`、`client/locales/system/`、`client/overrides/index.ts`、`server/overrides/index.ts`、`dist/`、`config.yml`、`storage/` | 生成物不要手改（会被命令覆盖）；`storage/`、本地 SQLite 文件和 `config.yml` 存放持久化数据与密钥，不要当缓存删除 |

> [!NOTE]
> `client/components/ui/` 存放 shadcn 基础组件，通过 CLI 添加而非手写；需要调整插件或系统默认文案时，在 `client/locales/en-US.ts`、`zh-CN.ts` 中覆盖对应键，不要修改 `client/locales/system/`。

## 新增功能的落点与注册入口

在 NocoBase 3 中，单独新建页面、接口或服务文件不会自动生效，必须接入对应入口（在原有条目后追加，不要覆盖模板自带项）：

| 开发任务 | 文件放哪里 | 如何接入应用 |
| --- | --- | --- |
| 建表或改表 | `database/main/migrations/` | 按时间戳命名，运行 `pnpm nocobase db apply` 执行 |
| 准备初始或演示数据 | `database/main/seeds/` | 普通种子随 `db apply` 执行；`sample: true` 种子用 `db sample` 导入 |
| 新增 HTTP 接口 | `server/routes/` | 追加到 `server/routes/index.ts` 的导出数组 |
| 注册业务服务、权限或后台任务 | `server/providers/`（纯逻辑可放 `server/services/`） | 追加到 `server/providers/index.ts` 的导出数组 |
| 新增配置项与环境变量映射 | `server/config/` | 在 `server/config/index.ts` 的 `defaultAppConfigs` 中登记 |
| 新增前端页面与侧栏菜单 | `client/pages/<feature>/` | 追加到 `client/routes.ts` 的 `defineAppRoutes` |
| 补充多语言文案 | `client/locales/`、`server/locales/` | 在各语种文件中补键；新增语种时同步更新两侧 `locales/index.ts` |
| 局部定制插件页面或接口 | `client/overrides/`、`server/overrides/` | 用 `pnpm nocobase plugin eject` 生成并自动维护 `index.ts`，见[开放源码定制](../../plugins/delivery/source-customization.md) |
| 编写自动化测试 | `tests/{database,server,client,playwright}/` | 统一放在 `tests/` 下，不与业务源码混放 |

启停插件时，使用 `pnpm nocobase plugin register <名称>` / `unregister <名称>`，命令会自动同步 `client/plugins.ts`、`server/plugins.ts` 与 `cli/plugins.ts`，无需手动改三份清单。

## 开发服务与日常验证

`pnpm dev` 运行期间，多数改动会自动生效，一般无需反复手动重启：

| 改动内容 | `pnpm dev` 行为 |
| --- | --- |
| `client/` 前端页面、组件或文案 | Vite 模块热更新（HMR），浏览器即时刷新 |
| `server/` 服务端代码或 `config.yml` | 自动重启本地后端，对外端口保持监听 |
| `.env` 或 `.env.local` | 整组重启开发服务，重新加载环境变量 |
| `database/main/migrations/` 新迁移 | 默认连接 `main` 启动或重启时自动应用，也可随时运行 `pnpm nocobase db apply` |

日常改完代码后，按改动范围跑对应验证命令（其他运维与诊断命令统一走 `pnpm nocobase <topic> <command>`，无需先启动 `pnpm dev`）：

- **数据库改动**：`pnpm nocobase db apply`
- **单元测试与集成测试**：`pnpm test`（或传文件路径只跑相关用例）
- **代码规范与类型检查**：`pnpm lint`、`pnpm typecheck`
- **提交前全量门禁**：`pnpm check`（依次执行依赖归位、OpenAPI 校验、Oxlint 与 UI 检查、格式、类型检查、测试与构建）

写代码时还有两条基础约定需要提前留意，完整细则见[工程约定](../../reference/project-conventions.md)：

- **模块导入**：项目使用 Node ESM（`"type": "module"`），相对路径导入需保留 `.js` 后缀（如 `import { customers } from './customers.js'`）；前端复用目录使用 `package.json#imports` 提供的 `#components/*`、`#hooks/*`、`#lib/*`、`#pages/*`，不使用 `@/` 别名。
- **依赖归位**：`server/`、`database/`、`cli/` 运行时导入的包和已注册插件放在 `dependencies`；纯前端库、仅类型导入、测试与构建工具放在 `devDependencies`，改完依赖后运行 `pnpm check:packages` 校验。

## 下一步

- [解剖第一个业务功能](first-feature.md)：跟着一个完整模块走通建表、接口、权限、页面、CLI 与测试
- [工程约定](../../reference/project-conventions.md)：查阅完整目录树、菜单配置、工作区包与版本控制规则
- [CLI 命令参考](../../reference/cli.md)：查阅 `pnpm nocobase` 全部内置命令与自动化参数
