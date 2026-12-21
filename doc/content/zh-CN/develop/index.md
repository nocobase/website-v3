---
title: 开发概览
metaDescription: NocoBase 3 开发文档入口：理解标准独立应用架构与底座边界、社区版与商业版模板及包源配置，并按开发应用、开发插件、开发多应用与框架参考四大板块查阅源码开发指南。
---

NocoBase 3 应用是一个**标准、独立运行的 TypeScript / React / Node.js 项目**。页面、接口、数据迁移、业务服务与测试代码全部属于应用源码本身；账号、权限、认证、文件、通知、AI 运行时等企业级底座能力以组合式插件和框架包的形式随版本演进。

## 开发者视角下的 NocoBase 3

### 标准独立应用与底座边界

使用脚手架创建 NocoBase 3 应用后，你会得到一个可独立版本管理、构建和部署的工程，而不是寄宿在闭源黑盒里的配置脚本：

| 层次 | 归属与职责 | 典型内容 |
| --- | --- | --- |
| **应用自有代码** | 归业务团队所有，按需迭代 | `database/` 迁移与种子、`server/routes/` 与 `server/providers/` 业务接口和服务、`client/pages/` 与 `client/routes.ts` 页面和路由、`cli/commands/` 自定义命令、`tests/` 测试 |
| **可覆盖插件单元** | 复用插件主干，仅接管需要定制的单个页面或接口 | 通过 `pnpm nocobase plugin eject` 导出到 `client/overrides/`、`server/overrides/` 的文件，以及 `client/config/settings-menu.ts` 设置菜单编排 |
| **框架与底座插件** | 由 `@nocobase/*` 包持续维护与升级 | `@nocobase/db`、`@nocobase/app-server`、`@nocobase/app-client`、`@nocobase/app-cli` 及认证、权限、用户、部门、文件、通知、邮件、AI 等插件 |

开发业务时，优先在应用自有目录编码并复用底座服务与组件；不要修改 `node_modules/`，也不要在插件已提供的功能上重复造轮子。

### 开发者的三种工作方式

你可以完全手写代码，也可以与本地 Coding Agent 协同完成开发，所有产出遵循同一套项目契约：

- **手写业务开发**：按标准目录编写迁移、Hono API 路由、`ServiceProvider`、React 页面与 Vitest / Playwright 测试，用 `pnpm check` 统一校验。
- **人机协作开发**：应用根目录自带 `AGENTS.md`、`.agents/rules/` 项目规则，安装依赖时自动将已装插件的开发 Skills 同步到 `.agents/skills/`。开发者负责定义业务规则、审查权限边界与验收，Coding Agent 负责按规范实现并运行校验。详见[Agent 协作开发](app/start/agent-engineering.md)。
- **跨应用能力沉淀**：当某个业务模块或底座扩展需要在多个应用间复用时，将其封装为独立的 NocoBase 3 插件，通过 `package.json` 的 `nocobase` 元数据声明运行端、可覆盖单元与配套 Skill。详见[什么时候写插件](plugins/start/when-to-write.md)。

## 社区版与商业版

NocoBase 3 的应用架构在社区版、专业版与企业版之间保持一致，商业模板基于社区版默认模板 `@nocobase/app-template-default` 叠加预装能力：

| 版本 | 对应模板包 | 叠加的核心能力 |
| --- | --- | --- |
| **社区版** | `@nocobase/app-template-default` | 完整开源框架、标准业务 UI 与组件库、认证/权限/用户/部门/文件/通知/邮件/审批/调度/AI 等社区版插件、SQLite / PostgreSQL / MySQL / MariaDB / SQL Server / Oracle 驱动 |
| **专业版** | `@nocobase/app-template-pro` | 在社区版基础上预装流程协同（`@nocobase/app-plugin-lifecycle-coordination`）、高级审批（`@nocobase/app-plugin-approvals-pro`）及国产数据库驱动（达梦、人大金仓、OceanBase） |
| **企业版** | `@nocobase/app-template-enterprise` | 在专业版基础上预装审计日志、部门企业版、高可用集群后端（Redis 缓存/并发/队列/任务/实时、RabbitMQ 消息代理、分布式雪花 ID、集群就绪检查）、多门户、多应用、平台 SSO 与身份提供商等企业级包 |

### 配置商业包授权源

使用专业版/企业版模板、商业插件、商业数据库驱动或多应用/多门户工具包前，需要先在执行安装命令的环境中配置商业包读取令牌（通常以 `nbr_` 开头）。已有有效配置时无需重复执行：

```bash
npm config set "@nocobase:registry" "https://pkg-v3.nocobase.com/"
npm config set "//pkg-v3.nocobase.com/:_authToken" "<read-token>"
npm whoami --registry=https://pkg-v3.nocobase.com/
```

如果授权交付方提供了专用私有仓库地址，将上面的 `https://pkg-v3.nocobase.com/` 替换为该地址，并将 `//pkg-v3.nocobase.com/` 替换为去掉 `https://` 与末尾 `/` 后的主机名及路径。

- **只绑定 `@nocobase` scope**：商业源同时代理公开的 `@nocobase/*` 包，不要修改默认 registry，否则安装普通第三方包可能返回 404。
- **凭据隔离**：命令写入用户级 `~/.npmrc`（npm 与 pnpm 均会读取），不要将令牌提交到项目代码、文档或 Agent 对话记录中；远程机器或 CI 环境需单独配置。
- **校验单个包权限**：`npm whoami` 仅验证身份通过，如需确认某商业包是否已授权，运行 `npm view <包名> version --registry=https://pkg-v3.nocobase.com/`。

## 按三大主线选择入口

### 开发应用

围绕单个业务应用的完整研发闭环，从起步到数据库、服务端、客户端、AI 接入、工程交付与底座复用：

| 专题 | 核心内容 | 常用入口 |
| --- | --- | --- |
| **起步** | 搞清目录边界、注册入口与开发循环，走通端到端功能与 Agent 协作 | [项目结构](app/start/project-structure.md)、[开发第一个功能](app/start/build-a-feature.md)、[最佳实践](app/start/best-practices.md)、[Agent 协作开发](app/start/agent-engineering.md) |
| **数据库** | 建表迁移、Repository 读写、事务控制、多数据库连接与方言兼容 | [建表迁移与初始化数据](app/database/migrations-and-seeds.md)、[查询与操作数据](app/database/querying-and-repositories.md)、[事务与并发控制](app/database/transactions-and-concurrency.md) |
| **服务端** | Hono 路由与校验、`ServiceProvider`、权限与行级数据范围、工作流、后台任务与实时通信 | [HTTP 路由与接口](app/server/routes-and-apis.md)、[服务端服务与 ServiceProvider](app/server/services-and-providers.md)、[认证、权限与行级数据范围](app/server/auth-permissions-and-data-scopes.md) |
| **客户端** | 页面、独立工作区侧边栏与菜单编排、shadcn 组件、数据表单、布局与主题 | [页面、路由与导航](app/client/pages-routes-and-navigation.md)、[UI 组件与交互](app/client/ui-components-and-interactions.md)、[数据请求、表单与状态管理](app/client/data-requests-and-forms.md) |
| **AI 与命令行** | 自定义应用命令、面向外部工具的应用 CLI 客户端、MCP 服务与在线 Agent 集成 | [编写应用命令与接入插件命令](app/ai-and-cli/commands.md)、[为应用提供 CLI 客户端](app/ai-and-cli/app-cli.md)、[接入 MCP 服务](app/ai-and-cli/mcp.md)、[集成在线 Agent](app/ai-and-cli/online-agent.md) |
| **配置、构建与测试** | 多层配置与密钥、日志调试、质量门禁、生产构建、模板升级与集群分布式后端适配 | [应用配置与密钥](app/engineering/configuration-and-secrets.md)、[测试与质量门禁](app/engineering/testing-and-checks.md)、[生产构建与模板升级](app/engineering/build-and-upgrade.md)、[集群与分布式后端适配](app/engineering/cluster-adaptation.md) |
| **复用与定制底座** | 管理插件、覆盖插件源码（`plugin eject`），以及认证、部门、权限、文件、通知、邮件、Agents 与审批等代码接入 | [管理插件](app/capabilities/plugin-management.md)、[覆盖插件源码](app/capabilities/plugin-eject.md)、[身份认证与用户](app/capabilities/authentication-and-users.md)、[部门与组织](app/capabilities/departments.md) |

### 开发插件

将跨应用复用的能力或大型应用内的独立模块沉淀为标准插件包：

- **起步与规范**：[什么时候写插件](plugins/start/when-to-write.md)、[创建插件与目录结构](plugins/start/create-and-structure.md)、[插件清单与公开入口](plugins/start/manifest-and-exports.md)、[编写第一个插件](plugins/start/write-your-first-plugin.md)
- **分端扩展**：[客户端页面、路由与菜单](plugins/client/pages-and-menus.md)、[数据库资源、迁移与初始数据](plugins/server/database-and-migrations.md)、[服务端路由与 HTTP 接口](plugins/server/routes-and-apis.md)
- **高级机制与交付**：[插件配置与系统设置](plugins/delivery/configuration-and-settings.md)、[声明可覆盖单元](plugins/delivery/ejectable-units.md)、[插件 Skill 与开发指引](plugins/delivery/plugin-skills.md)、[构建与发布](plugins/delivery/build-and-publish.md)

### 开发多应用

面向多业务入口、主子应用拆分或 SaaS 多租户交付的企业级架构开发：

- **选型概览**：[多应用架构概览](multi-app/overview.md)
- **多门户**：[快速开始与已有应用启用](multi-app/multi-portal/quickstart-and-setup.md)、[开发业务门户](multi-app/multi-portal/develop-a-portal.md)、[门户权限与数据隔离](multi-app/multi-portal/access-and-isolation.md)
- **多应用**：[多应用概述与快速开始](multi-app/apps/overview-and-quickstart.md)、[开发与打包子应用](multi-app/apps/develop-sub-apps.md)、[平台 SSO 与统一身份权限](multi-app/apps/platform-sso.md)
- **多租户**：[多租户概述](multi-app/multi-tenant/overview.md)、[租户应用开发与适配](multi-app/multi-tenant/develop-tenant-app.md)、[搭建平台端与管理运行节点](multi-app/multi-tenant/platform-and-nodes.md)

### 框架与参考

三类开发共同依赖的底层机制与日常速查：

- **框架原理**：[框架概览与运行时生命周期](framework/overview-and-runtime.md)、[服务容器、Token 与依赖注入](framework/service-container.md)、[数据库引擎与查询语法](framework/database-engine.md)、[后台任务、消息队列与 Worker 线程](framework/background-queues-and-workers.md)
- **技术参考**：[API 参考与 HTTP API 规范](reference/api-and-http-conventions.md)、[命令行参考](reference/cli.md)、[配置项参考](reference/configuration.md)、[核心包与官方插件索引](reference/packages-and-plugins.md)

## 与使用指南、Studio 的分工

- **[使用指南](../manual/index.md)**：面向业务搭建者、系统管理员与运维人员，介绍如何准备环境、用自然语言搭配 Agent 搭建业务、在界面配置底座能力以及部署运维。
- **开发文档（本栏目）**：面向深入源码的开发者与编码 Agent，提供准确的目录约定、前后端与数据库 API、插件规范、多应用架构与技术参考；面向 Agent 检索时可配合本站 `/zh-CN/llms.txt` 与当前应用仓内的 `.agents/skills/` 一起使用。
- **[Studio](../studio/index.md)**：面向多人多项目团队的 Agent 协作工作台；应用代码本身完全独立运行，不依赖 Studio。

## 下一步

- 尚未创建本地项目：先按[创建并启动应用](../manual/start/create-and-start.md)初始化并跑起一个新应用。
- 已有本地项目：进入[项目结构](app/start/project-structure.md)，熟悉目录边界、注册入口与本地开发循环。
- 想直接动手看完整链路：跳到[开发第一个功能](app/start/build-a-feature.md)，用客户管理示例走通建表、接口、权限、页面、CLI/MCP 与测试。
