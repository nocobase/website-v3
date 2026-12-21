---
title: 核心包与官方插件索引
metaDescription: 完整索引 NocoBase 3 应用运行时、核心库、开源与商业数据库方言、Agent 与 CLI 工具、模板、社区版/专业版/企业版官方插件及其 pluginPolicy 安装策略与已废弃插件替代方案。
---

本页索引 NocoBase 3 开源仓库与商业仓库中的运行时、核心库、数据库方言、开发与部署工具、应用模板及官方插件。本索引用于按能力查找对应包，并非每个应用都必须安装全部包；具体依赖以应用的 `package.json` 与 `pnpm-lock.yaml` 为准。公开接口见[API 参考与 HTTP API 规范](api-and-http-conventions.md)，插件启用、升级与卸载见[插件管理](../app/capabilities/plugin-management.md)。

## 版本级别与插件安装策略

每个官方插件都在 `package.json` 中声明了所属版本（`nocobase.edition`）与安装策略（`nocobase.pluginPolicy`）：

- **版本级别（`edition`）：**
  - `community`（省略该字段）：社区版、专业版和企业版模板均适用。
  - `pro`：需要专业版或企业版授权。
  - `enterprise`：需要企业版授权。
- **安装策略（`pluginPolicy`）：**
  - `preinstall-and-enable`：写入 `dependencies`，并在对应版本模板中默认注册其 Client、Server、CLI 入口。
  - `preinstall-only`：预装在 `devDependencies` 中（默认未注册），同步提供 Agent Skills；需要启用时执行 `pnpm nocobase plugin register <name>`。
  - `do-not-preinstall`：模板不预装，按需单独安装并注册。
  - `deprecated`：已废弃，仅供旧应用继续使用，不推荐在新应用中启用。

请始终从 `package.json` 声明的包根路径或公开子路径导入，切勿直接引用依赖内部的 `src/` 或 `dist/` 文件，并避免将服务端库打入浏览器端产物。

## 应用运行时、宿主与模板

| 包名 | 版本 | 用途 |
| --- | --- | --- |
| [`@nocobase/app-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-client) | 社区版 | React 客户端运行时、路由、菜单、服务、防重复提交与客户端扩展 |
| [`@nocobase/app-server`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-server) | 社区版 | 服务端运行时、HTTP 路由、OpenAPI、配置、发信、幂等写入与资源整合 |
| [`@nocobase/app-cli`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli) | 社区版 | 应用命令行（`pnpm nocobase`）、运行时命令、插件管理及开发/构建工具 |
| [`@nocobase/app-websocket`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-websocket) | 社区版 | WebSocket 契约与 Node 服务端适配器 |
| [`@nocobase/app-host`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-host) | 社区版 | NocoBase 应用独立运行时宿主 |
| [`@nocobase/app-host-docker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-host-docker) | 社区版 | App Host 的 Docker 容器激活后端 |
| `@nocobase/app-daemon` | 企业版 | 面向托管 App Host 的独立 NocoBase App Daemon |
| [`@nocobase/app-template-default`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/templates/app-template-default) | 社区版 | 包含标准社区版能力的默认应用模板 |
| `@nocobase/app-template-pro` | 专业版 | 在默认模板基础上预装专业版包的应用模板 |
| `@nocobase/app-template-enterprise` | 企业版 | 在默认模板基础上预装专业版与企业版包的应用模板 |

## 核心库

| 包名 | 版本 | 用途 |
| --- | --- | --- |
| [`@nocobase/api-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/api-client) | 社区版 | 基于 Fetch 的 HTTP、流式响应与远程 Repository 客户端 |
| [`@nocobase/audit`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/audit) | 社区版 | 声明式请求审计事件、可配置传输器与 JSON Lines 文件输出 |
| [`@nocobase/authorization`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/authorization) | 社区版 | 授权模型、权限集、记录访问与数据范围 |
| [`@nocobase/backup`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/backup) | 社区版 | 应用数据库与本地文件的备份与恢复 |
| [`@nocobase/caching`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/caching) | 社区版 | 缓存接口与适配器 |
| [`@nocobase/concurrency`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/concurrency) | 社区版 | 业务并发控制接口、互斥锁契约与通用错误构造 |
| [`@nocobase/config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/config) | 社区版 | 可组合配置源、解析器与合并器 |
| [`@nocobase/db`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db) | 社区版 | 数据模型、查询、Repository、迁移、种子数据、事务与权限策略 |
| [`@nocobase/document-extractor`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/document-extractor) | 社区版 | 隔离线程内的本地文档文本提取 |
| [`@nocobase/drive`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/drive) | 社区版 | 文件存储管理与驱动（`fs`、`s3`、`oss` 及自定义驱动） |
| [`@nocobase/i18n`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/i18n) | 社区版 | 客户端与服务端共享的国际化运行时 |
| [`@nocobase/jobs`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/jobs) | 社区版 | 后台任务与持久化周期调度 |
| [`@nocobase/lifecycle`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/lifecycle) | 社区版 | 记录生命周期状态、声明式流转与提交后副作用调度 |
| [`@nocobase/logging`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/logging) | 社区版 | 结构化日志接口、格式化器与文件轮转 |
| [`@nocobase/mailer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/mailer) | 社区版 | SMTP 与 Resend 邮件投递 |
| [`@nocobase/markdown-mermaid`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/markdown-mermaid) | 社区版 | React Markdown 中的懒加载、主题感知 Mermaid 图表渲染 |
| [`@nocobase/message-broker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/message-broker) | 社区版 | 中间件无关的消息发布与订阅抽象 |
| [`@nocobase/queue`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/queue) | 社区版 | 应用任务队列、生产者与消费者 |
| [`@nocobase/realtime`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/realtime) | 社区版 | 实时通信协议、浏览器客户端与受权服务端主题服务 |
| [`@nocobase/repository-input`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/repository-input) | 社区版 | 前后端共享的可移植 Repository 筛选与查询构建器 |
| [`@nocobase/secrets`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/secrets) | 社区版 | 带版本密钥环、按用途派生密钥与 AES-256-GCM 密文封装 |
| [`@nocobase/service-provider`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/service-provider) | 社区版 | 服务容器、类型令牌、依赖注入与生命周期基础设施 |
| [`@nocobase/session`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/session) | 社区版 | 会话管理与可插拔会话存储 |
| [`@nocobase/snowflake`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/snowflake) | 社区版 | 分布式 Snowflake ID 生成 |
| [`@nocobase/tar`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/tar) | 社区版 | 安全创建、检查与解压 tar 归档 |
| [`@nocobase/worker-thread`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/worker-thread) | 社区版 | 在 Node.js Worker 线程中隔离执行单次任务 |
| `@nocobase/app-daemon-protocol` | 企业版 | NocoBase App Daemon 通信协议 |
| `@nocobase/portal-metadata` | 企业版 | 多门户与部署共享的门户清单校验与本地化元数据 |

## 数据库方言

`@nocobase/db` 通过八个官方方言包支持不同数据库（五个开源、三个商业）。方言是按配置加载的数据库适配器，不属于应用插件。详见[数据库配置与版本兼容性](../app/database/database-configuration-and-compatibility.md)。

| 包名 | 数据库 | 版本 | 说明 |
| --- | --- | --- | --- |
| [`@nocobase/db-sqlite`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-sqlite) | SQLite | 社区版 | 默认本地开发方言 |
| [`@nocobase/db-postgres`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-postgres) | PostgreSQL | 社区版 | 开源 |
| [`@nocobase/db-mysql`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-mysql) | MySQL 与 MariaDB | 社区版 | 开源 |
| [`@nocobase/db-mssql`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-mssql) | Microsoft SQL Server | 社区版 | 开源 |
| [`@nocobase/db-oracle`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-oracle) | Oracle Database | 社区版 | 开源 |
| `@nocobase/db-dameng` | 达梦（DM） | 专业版 / 企业版 | 通过 Pro 私有源分发；在针对目标达梦服务端版本完成集成契约验证前仍标记为实验性 |
| `@nocobase/db-kingbase` | 人大金仓 KingbaseES | 专业版 / 企业版 | 通过 Pro 私有源分发；PostgreSQL 兼容模式 |
| `@nocobase/db-oceanbase` | OceanBase CE | 专业版 / 企业版 | 通过 Pro 私有源分发；MySQL 兼容租户 |

## Agent 与远程命令行包

| 包名 | 用途 |
| --- | --- |
| [`@nocobase/acp-bridge`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/acp-bridge) | 通过 Agent Client Protocol（ACP）连接本地 Coding Agent |
| [`@nocobase/agent-protocol`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/agent-protocol) | 应用、Runner 与远程 CLI 共享的通信协议 Schema 与错误码 |
| [`@nocobase/agent-runner`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/agent-runner) | 向应用注册宿主机、认领排队的 Agent 运行任务并驱动本地 Coding Agent |
| [`@nocobase/app-cli-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli-client) | 应用自有品牌业务 CLI，支持浏览器设备授权登录并调用 `/api/cli/manifest` 命令 |
| [`@nocobase/app-cli-distribution`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli-distribution) | 服务端 CLI 产物分发与安装辅助 |
| [`@nocobase/cli-envelope`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/cli-envelope) | 共享 CLI `--json` 输出信封契约与 Node 版本守卫 |

## 开发、测试与部署工具

| 包名 | 版本 | 用途 |
| --- | --- | --- |
| [`@nocobase/app-skills`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-skills) | 社区版 | 面向应用开发、插件开发、升级与部署的官方 Agent Skills |
| [`@nocobase/app-testing`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/app-testing) | 社区版 | 覆盖多数据库方言的应用、CLI 与客户端页面测试夹具 |
| [`@nocobase/db-testing`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-testing) | 社区版 | 可移植的隔离数据库测试环境夹具 |
| [`@nocobase/db-testkit`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-testkit) | 社区版 | `@nocobase/db` 各方言共用的集成测试契约 |
| [`@nocobase/dev-config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/dev-config) | 社区版 | 共享 TypeScript、Oxlint、ESLint、Prettier、Vitest 与 Vite 配置 |
| [`@nocobase/create-app`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/create-app) | 社区版 | 应用脚手架（`pnpm create @nocobase/app@beta`） |
| [`@nocobase/create-plugin`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/create-plugin) | 社区版 | 插件脚手架（`pnpm create @nocobase/plugin@beta`） |
| [`@nocobase/app-installer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/app-installer) | 社区版 | 在服务器上从部署归档安装、升级与回滚应用 |
| [`@nocobase/typescript7`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/typescript7) | 社区版 | 面向应用开发的原生 TypeScript 编译器工具 |
| `@nocobase/create-portal` | 企业版 | 在多门户应用中脚手架创建业务门户 |
| `@nocobase/deploy-cli` | 企业版 | 项目本地包发布与应用部署命令 |

## 社区版官方插件

开源仓库包含 29 个在用应用插件（按包名字母序）：

| 包名 | 安装策略（`pluginPolicy`） | 用途 |
| --- | --- | --- |
| [`@nocobase/app-plugin-agents`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-agents) | `preinstall-and-enable` | Agent、模型服务、会话、Runner 及 CLI/Runner 产物分发 |
| [`@nocobase/app-plugin-api-keys`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-api-keys) | `preinstall-and-enable` | 系统密钥与个人 API Key，支持作用域限制与有效期策略 |
| [`@nocobase/app-plugin-approvals`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-approvals) | `preinstall-only` | 独立表单审批流：带版本的审批定义、审批引擎、审批中心与仓库编排交付 |
| [`@nocobase/app-plugin-auth-ldap`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-auth-ldap) | `do-not-preinstall` | 使用 LDAP 目录或 Microsoft Active Directory 账号登录 |
| [`@nocobase/app-plugin-authentication`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authentication) | `preinstall-and-enable` | 登录方式、会话、密码找回与账号安全 |
| [`@nocobase/app-plugin-authorization`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authorization) | `preinstall-and-enable` | 角色、业务权限声明、授权检查与权限管理界面 |
| [`@nocobase/app-plugin-authz-default-access`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-default-access) | `preinstall-and-enable` | 业务资源的默认数据访问范围规则 |
| [`@nocobase/app-plugin-authz-restriction-rules`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-restriction-rules) | `preinstall-and-enable` | 按条件进一步收紧记录可见范围的限制规则 |
| [`@nocobase/app-plugin-authz-sharing-rules`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-sharing-rules) | `preinstall-and-enable` | 按规则将记录共享给其他成员 |
| [`@nocobase/app-plugin-concurrency`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-concurrency) | `preinstall-and-enable` | 应用级并发控制服务与进程内互斥锁 |
| [`@nocobase/app-plugin-config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-config) | `preinstall-and-enable` | 数据库运行时配置存储、实例同步与外观设置 |
| [`@nocobase/app-plugin-database-explorer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-database-explorer) | `preinstall-and-enable` | 只读浏览数据库连接、表结构、字段、索引与约束 |
| [`@nocobase/app-plugin-demo-mode`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-demo-mode) | `do-not-preinstall` | 隔离演示数据集、访客账号、写保护、定时重置与可选模拟 Agent 模型 |
| [`@nocobase/app-plugin-department`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-department) | `preinstall-and-enable` | 共享部门目录服务、成员关系管理与扩展入口 |
| [`@nocobase/app-plugin-file`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-file) | `preinstall-and-enable` | 文件 Repository、上传接口与稳定内容访问 URL |
| [`@nocobase/app-plugin-foundation`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-foundation) | `preinstall-and-enable` | 展示应用已安装/已注册插件、版本状态与启用/停用命令 |
| [`@nocobase/app-plugin-i18n`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-i18n) | `preinstall-and-enable` | 应用多语言集成与界面语言切换 |
| [`@nocobase/app-plugin-knowledge`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-knowledge) | `preinstall-only` | 带版本的 Markdown 文档空间，支持搜索、向量索引、提案审阅与快照导出 |
| [`@nocobase/app-plugin-mail`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-mail) | `preinstall-and-enable` | 团队邮箱与个人邮箱、发信、可恢复邮箱同步与可扩展服务商 |
| [`@nocobase/app-plugin-message-broker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-message-broker) | `preinstall-and-enable` | 事务内发布业务事件与幂等消费的发件箱/收件箱中继 |
| [`@nocobase/app-plugin-notification`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification) | `preinstall-and-enable` | 通知类型、存储、投递运行时、发送日志与个人接收偏好 |
| [`@nocobase/app-plugin-notification-in-app`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-in-app) | `preinstall-and-enable` | 站内通知渠道、消息中心页面与顶栏消息入口 |
| [`@nocobase/app-plugin-notification-providers`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-providers) | `preinstall-and-enable` | 内置通知渠道与发送提供方（邮件、飞书/钉钉群机器人、短信） |
| [`@nocobase/app-plugin-notification-web-push`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-web-push) | `preinstall-and-enable` | 浏览器与移动端 Web Push 订阅与推送 |
| [`@nocobase/app-plugin-scheduler`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-scheduler) | `preinstall-and-enable` | 代码声明的定时任务、执行记录与启停控制 |
| [`@nocobase/app-plugin-table-views`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-table-views) | `preinstall-only` | 列表个人列显示、列宽、排序、默认条件与导出（含全员默认视图） |
| [`@nocobase/app-plugin-template-print`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-template-print) | `preinstall-only` | 仅提供 DOCX 与 PDF 模板打印指导的 Agent Skill（无 Client/Server/CLI 运行时入口） |
| [`@nocobase/app-plugin-users`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-users) | `preinstall-and-enable` | 成员管理、个人资料、邀请、角色分配与会话吊销 |
| [`@nocobase/app-plugin-verification`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-verification) | `do-not-preinstall` | 一次性验证码、已验证手机号与敏感操作前二次身份核验 |

## 商业版官方插件（专业版与企业版）

商业仓库包含 17 个在用应用插件（按包名字母序），通过 Pro 私有源分发并受相应商业许可约束。

| 包名 | 最低版本 | 安装策略（`pluginPolicy`） | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | 审批商业扩展：在线设计器、自定义节点界面、外部数据源、个人委托、任务交接、投票与在线 Agent |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | 审计日志数据库存储、管理页面、Excel 导出与保留期管理 |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | 通过 Redis 在多个应用实例间共享缓存、计数器与布隆过滤器 |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | 检查多实例集群部署就绪状态，并提供配置与验证 Agent Skills |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | 基于 Redis 的分布式互斥锁与并发限制 |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `do-not-preinstall` | 为部门目录（`@nocobase/app-plugin-department`）接入企业版扩展 |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | 管理运行节点与应用实例、部署应用版本包并查看部署历史 |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | OpenID Connect 身份提供方，由主应用为接入应用认证成员身份 |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | 跨实例普通后台任务与定时任务的 Redis 后端 |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | 在父记录生命周期中协调条件分支与独立子流程 |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | 通过预建 RabbitMQ 交换机与队列发布和消费消息 |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | 管理成员从主工作台可打开的子应用目录 |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | 在单一应用内管理多业务门户隔离与切换 |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | 让成员使用平台主账号单点登录各子应用 |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | 基于 Redis 与 BullMQ 的跨实例队列后端 |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | 基于 Redis Pub/Sub 的跨实例实时消息传递 |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | 自动为集群各实例分配唯一 Snowflake Worker ID 并提供诊断 |

## 已废弃插件

以下插件在 `package.json` 中标记为 `nocobase.pluginPolicy: "deprecated"`。既有应用可以继续使用，但新应用请采用对应替代方案：

| 包名 | 版本 | 状态与替代建议 |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | 已废弃；新应用请使用 `@nocobase/app-plugin-department` |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | 已废弃；新应用请使用 `@nocobase/app-plugin-department` 及可选的 `@nocobase/app-plugin-department-pro` |
| `@nocobase/app-plugin-approval` | `pro` | 已废弃的旧版生命周期审批插件；新应用请使用 `@nocobase/app-plugin-approvals`（及可选 `@nocobase/app-plugin-approvals-pro`） |
| `@nocobase/app-plugin-task-center` | `pro` | 已废弃；不推荐在新应用中使用（现有应用可继续保留） |

## 版本号与脚手架

- 各包独立维护版本号，主版本号不代表 NocoBase 2 或 3。请始终通过 `pnpm-lock.yaml` 复现依赖，升级时一并核对模板、运行时、插件对等依赖与数据库方言。
- 创建新应用使用 `pnpm create @nocobase/app@beta`（`@nocobase/create-app`），创建新插件使用 `pnpm create @nocobase/plugin@beta`（`@nocobase/create-plugin`）。
- 插件注册、注销、卸载、更新、检查与接管命令见[命令行参考](cli.md)；在多实例集群中组合使用 Redis、RabbitMQ、Snowflake Worker 与集群就绪检查见[集群适配](../app/engineering/cluster-adaptation.md)。
