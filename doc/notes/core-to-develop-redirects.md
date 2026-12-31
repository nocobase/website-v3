# 旧分区下线与 301 重定向

本文档记录 `/getting-started/`（5 页）、`/core/`（163 页）和 `/guides/`（31 页）下线后的 301 映射，以及阿里云 CDN EdgeScript 规则。

- 三个目录在 7 个语种中的内容都已删除。301 已于 2026-12-29 在 `docs.nocobase.com` 生产环境上线并验证。
- `/core/` 和 `/getting-started/` 逐页映射；原审批开发参考 6 页（`/core/using-plugins/approvals/*`）已迁入开发手册 `/develop/app/approvals/{definition,hooks,form-pages,extensions,cli}/`（在 EdgeScript 更新前暂由现有目录兜底转往 `/manual/foundation/plugins/` 与 `/manual/foundation/approvals/overview/`）。
- `/guides/` 和 `/faq/` 整体转到 `/manual/`，只有 6 个更早的旧址保留各自的目标。

## 一、关键约束

- 文档站通过阿里云 OSS 和 CDN 回源改写发布（见 `scripts/deploy-cdn/deploy-cdn.mjs`）。`doc/astro.config.ts` 的 `redirects` 只会生成 HTTP `200` 的静态跳页，不是 301，所以旧分区的重定向只写在 EdgeScript 里。
- EdgeScript 先拆出语种前缀再查映射表，一条映射覆盖 7 个语种和 `/en/`。
- 这些顶层名称的请求在回源前就会被 301，不能再用作内容目录：`core`、`getting-started`、`start`、`guides`、`faq`。
- 下线已发布的页面时，先上线并验证 301，再删除内容，避免出现 404。

## 二、`/guides/` 与 `/faq/`

| 旧路径 | 目标路径 |
| --- | --- |
| `/guides/prepare-environment/` | `/manual/start/create-and-start/` |
| `/guides/choose-agent-and-model/` | `/manual/start/create-and-start/` |
| `/guides/prompts/` | `/manual/agent/prompts/` |
| `/guides/operate-studio-with-local-agent/` | `/studio/admin/local-agent-ops/` |
| `/guides/optimize-studio-runtimes/` | `/studio/configure/runtime-tuning/` |
| `/guides/upgrade-core/` | `/manual/operations/upgrade/` |
| `/guides/`、`/faq/` 及其余所有页面 | `/manual/` |

## 三、审批开发参考

原 `/core/using-plugins/approvals/` 下的 6 页已迁入开发手册 **开发应用 › 审批**（`/develop/app/approvals/`，共 5 篇）。在 EdgeScript 按第七节“审批开发参考”更新前，已有目录兜底会先将它们转往 `/manual/foundation/plugins/` 与 `/manual/foundation/approvals/overview/`；更新后的目标映射如下：

| 旧路径 | 目标路径 |
| --- | --- |
| `/core/using-plugins/approvals/`、`/core/using-plugins/approvals/files/` | `/develop/app/approvals/definition/` |
| `/core/using-plugins/approvals/hooks/` | `/develop/app/approvals/hooks/` |
| `/core/using-plugins/approvals/form-pages/` | `/develop/app/approvals/form-pages/` |
| `/core/using-plugins/approvals/actions/` | `/develop/app/approvals/extensions/` |
| `/core/using-plugins/approvals/cli/` | `/develop/app/approvals/cli/` |
| `/core/using-plugins/collaboration/{approvals,approval-flows}/actions-and-extensions/` | `/develop/app/approvals/extensions/` |
| `/core/using-plugins/collaboration/{approvals,approval-flows}/form-pages/` | `/develop/app/approvals/form-pages/` |
| `/core/using-plugins/collaboration/{approvals,approval-flows}/reference/` | `/develop/app/approvals/definition/` |

使用手册的旧址 `/manual/collaboration/approval-flows/` 不在 EdgeScript 中，由 `doc/astro.config.ts` 的静态跳页处理。

## 四、旧 `/getting-started/` 5 页 1 对 1 映射表

> 下表列出英文根路径；其他语种路径相同（根路径 `/getting-started/` 及带语种前缀版本同样 301 到对应语种 `/manual/`）。

| 旧路径（`/getting-started/...`） | 原中文标题 | 目标路径 | 归属 |
| --- | --- | --- | --- |
| `/getting-started/what-is-nocobase/` | 什么是 NocoBase | `/manual/` | `manual` |
| `/getting-started/develop-your-first-app/` | 用 Core 开发第一个应用 | `/manual/start/create-and-start/` | `manual` |
| `/getting-started/learning-path/` | 学习路径 | `/manual/` | `manual` |
| `/getting-started/collaborate-with-studio/` | 安装并使用 Studio | `/studio/` | `studio` |
| `/getting-started/from-core-to-studio/` | 从 Core 接入 Studio | `/studio/` | `studio` |

## 五、全部 163 个旧 `/core/` 页面 1 对 1 映射表

> 下表列出英文根路径；其他语种路径相同。

| 旧路径（`/core/...`） | 原中文标题 | 目标路径 | 归属 |
| --- | --- | --- | --- |
| `/core/` | NocoBase Core | `/develop/` | `develop` |
| `/core/quickstart/` | 快速开始 | `/manual/start/create-and-start/` | `manual` |
| `/core/architecture/overview/` | 概览 | `/manual/platform/overview/` | `manual` |
| `/core/architecture/multi-app/artifacts/` | 管理构建产物 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/development/` | 开发与部署子应用 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/external-apps/` | 接入已有应用 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/management/` | 管理应用实例 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/nodes/` | 配置主应用与运行节点 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/overview/` | 概述 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/quickstart/` | 快速开始 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/single-sign-on/` | 统一登录与业务权限 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-portal/access/` | 门户权限 | `/develop/portal/permissions-and-isolation/` | `develop` |
| `/core/architecture/multi-portal/develop/` | 开发门户 | `/develop/portal/extensions/client/` | `develop` |
| `/core/architecture/multi-portal/enable-in-existing-app/` | 为已有应用启用多门户 | `/develop/portal/start/first-portal/` | `develop` |
| `/core/architecture/multi-portal/manage/` | 管理门户 | `/develop/portal/lifecycle-and-host/` | `develop` |
| `/core/architecture/multi-portal/migrate/` | 迁移旧版门户 | `/develop/portal/lifecycle-and-host/` | `develop` |
| `/core/architecture/multi-portal/quickstart/` | 快速开始 | `/develop/portal/start/first-portal/` | `develop` |
| `/core/architecture/multi-portal/reference/` | 门户开发参考 | `/develop/portal/start/portal-structure/` | `develop` |
| `/core/architecture/multi-tenant/overview/` | 多租户概述 | `/manual/platform/multi-tenant/overview/` | `manual` |
| `/core/architecture/multi-tenant/platform/accounts-and-ops/` | 管理平台账号与设置 | `/manual/platform/multi-tenant/security-and-permissions/` | `manual` |
| `/core/architecture/multi-tenant/platform/alerts/` | 配置告警与通知 | `/manual/platform/multi-tenant/backups-and-alerts/` | `manual` |
| `/core/architecture/multi-tenant/platform/backups/` | 备份与恢复 | `/manual/platform/multi-tenant/backups-and-alerts/` | `manual` |
| `/core/architecture/multi-tenant/platform/create-tenants/` | 开通租户 | `/manual/platform/multi-tenant/tenants/` | `manual` |
| `/core/architecture/multi-tenant/platform/manage-tenants/` | 管理租户 | `/manual/platform/multi-tenant/tenants/` | `manual` |
| `/core/architecture/multi-tenant/platform/nodes/` | 管理部署节点与实例 | `/manual/platform/multi-tenant/nodes/` | `manual` |
| `/core/architecture/multi-tenant/platform/publish-versions/` | 发布租户应用版本 | `/manual/platform/multi-tenant/releases/` | `manual` |
| `/core/architecture/multi-tenant/platform/remote-nodes/` | 接入远程节点 | `/manual/platform/multi-tenant/nodes/` | `manual` |
| `/core/architecture/multi-tenant/platform/run/` | 部署平台端 | `/manual/platform/multi-tenant/deploy/` | `manual` |
| `/core/architecture/multi-tenant/platform/upgrade/` | 升级租户 | `/manual/platform/multi-tenant/releases/` | `manual` |
| `/core/deployment/choose-a-deployment-method/` | 选择部署方式 | `/manual/operations/deployment/overview/` | `manual` |
| `/core/deployment/deploy-with-kubernetes/` | 使用 Kubernetes 部署 | `/manual/operations/cluster/kubernetes/` | `manual` |
| `/core/deployment/multi-instance-deployment/` | 多实例部署 | `/manual/operations/cluster/overview/` | `manual` |
| `/core/deployment/publish-app-release/` | 发布应用新版本 | `/develop/app/build/` | `develop` |
| `/core/deployment/reverse-proxy/` | 配置反向代理 | `/manual/operations/deployment/reverse-proxy/` | `manual` |
| `/core/developing-apps/apis-and-services/` | HTTP 路由与接口 | `/develop/app/server/routes/` | `develop` |
| `/core/developing-apps/application-commands/` | 编写应用命令 | `/develop/app/cli/app-commands/` | `develop` |
| `/core/developing-apps/authentication-and-permissions/` | 认证、权限与数据范围 | `/develop/app/server/authorization/` | `develop` |
| `/core/developing-apps/background-tasks/` | 后台任务与定时执行 | `/develop/app/server/jobs/` | `develop` |
| `/core/developing-apps/cli-client/` | 为应用提供 CLI 客户端 | `/develop/app/cli/app-cli/` | `develop` |
| `/core/developing-apps/client-business-services/` | 客户端服务 | `/develop/app/client/services-and-container/` | `develop` |
| `/core/developing-apps/compatibility/` | 数据库支持与版本兼容 | `/develop/app/database/connections-and-dialects/` | `develop` |
| `/core/developing-apps/configuration-and-settings/` | 应用配置（config.yml） | `/develop/app/server/configuration/` | `develop` |
| `/core/developing-apps/data-models-and-migrations/` | 建表与数据初始化 | `/develop/app/database/migrations/` | `develop` |
| `/core/developing-apps/data-requests-and-state/` | 数据请求与状态管理 | `/develop/app/client/api-requests/` | `develop` |
| `/core/developing-apps/database-configuration/` | 使用不同数据库创建应用 | `/develop/app/database/connections-and-dialects/` | `develop` |
| `/core/developing-apps/existing-databases/` | 接入已有数据库 | `/develop/app/database/external-databases/` | `develop` |
| `/core/developing-apps/lifecycle/` | 状态机 | `/develop/app/server/state-machine/` | `develop` |
| `/core/developing-apps/localization/` | 多语言 | `/develop/app/client/i18n/` | `develop` |
| `/core/developing-apps/manage-plugins/` | 管理插件 | `/manual/foundation/plugins/` | `manual` |
| `/core/developing-apps/multiple-databases/` | 多数据库连接 | `/develop/app/database/connections-and-dialects/` | `develop` |
| `/core/developing-apps/overview/` | 应用开发概览 | `/develop/` | `develop` |
| `/core/developing-apps/page-layouts/` | 页面布局 | `/develop/app/client/pages-and-menus/` | `develop` |
| `/core/developing-apps/pages-and-interactions/` | UI 组件与交互 | `/develop/app/client/components/` | `develop` |
| `/core/developing-apps/pages-routes-and-navigation/` | 页面、路由与导航 | `/develop/app/client/pages-and-menus/` | `develop` |
| `/core/developing-apps/plugin-commands/` | 接入插件命令 | `/develop/plugins/extensions/cli/` | `develop` |
| `/core/developing-apps/project-structure/` | 项目结构 | `/develop/app/start/project-structure/` | `develop` |
| `/core/developing-apps/querying-data/` | 查询与操作数据 | `/develop/app/database/repositories/` | `develop` |
| `/core/developing-apps/request-validation-and-errors/` | 请求校验与错误处理 | `/develop/app/server/routes/` | `develop` |
| `/core/developing-apps/server-business-services/` | 服务端服务 | `/develop/app/server/services-and-container/` | `develop` |
| `/core/developing-apps/server-localization/` | 服务端多语言 | `/develop/app/server/i18n/` | `develop` |
| `/core/developing-apps/testing-and-acceptance/` | 测试 | `/develop/app/testing/` | `develop` |
| `/core/developing-apps/themes-and-styles/` | 主题与样式 | `/develop/app/client/themes-and-styles/` | `develop` |
| `/core/developing-apps/transactions-and-consistency/` | 事务与数据一致性 | `/develop/app/database/transactions/` | `develop` |
| `/core/developing-apps/upgrade-nocobase-core/` | 升级 NocoBase Core | `/manual/operations/upgrade/` | `manual` |
| `/core/extension-development/background-jobs/` | 后台任务与执行器 | `/develop/plugins/extensions/server/` | `develop` |
| `/core/extension-development/client-services/` | 客户端服务 | `/develop/plugins/extensions/client/` | `develop` |
| `/core/extension-development/create-plugin/` | 创建插件 | `/develop/plugins/start/first-plugin/` | `develop` |
| `/core/extension-development/database-and-migrations/` | 数据库资源与迁移 | `/develop/plugins/extensions/database/` | `develop` |
| `/core/extension-development/extend-command-line/` | 命令行扩展 | `/develop/plugins/extensions/cli/` | `develop` |
| `/core/extension-development/frontend-components/` | 组件与样式 | `/develop/plugins/extensions/client/` | `develop` |
| `/core/extension-development/localization/` | 客户端多语言 | `/develop/plugins/extensions/i18n/` | `develop` |
| `/core/extension-development/pages-and-menus/` | 页面、路由与菜单 | `/develop/plugins/extensions/client/` | `develop` |
| `/core/extension-development/plugin-declarations/` | 插件声明与公开入口 | `/develop/plugins/start/plugin-structure/` | `develop` |
| `/core/extension-development/plugin-development-guidance/` | 插件开发指引（AGENTS.md） | `/develop/plugins/delivery/plugin-skills/` | `develop` |
| `/core/extension-development/plugin-structure/` | 插件结构 | `/develop/plugins/start/plugin-structure/` | `develop` |
| `/core/extension-development/publish-plugin/` | 构建与发布 | `/develop/plugins/delivery/build-and-publish/` | `develop` |
| `/core/extension-development/react-context-and-providers/` | React Context 与 Provider | `/develop/plugins/extensions/client/` | `develop` |
| `/core/extension-development/server-apis/` | 路由与 HTTP 接口 | `/develop/plugins/extensions/server/` | `develop` |
| `/core/extension-development/server-localization/` | 服务端多语言 | `/develop/plugins/extensions/i18n/` | `develop` |
| `/core/extension-development/server-services/` | 业务服务与 ServiceProvider | `/develop/plugins/extensions/server/` | `develop` |
| `/core/extension-development/service-provider/` | ServiceProvider 与服务生命周期 | `/develop/plugins/extensions/server/` | `develop` |
| `/core/extension-development/testing-and-verification/` | 测试与验证 | `/develop/plugins/delivery/testing/` | `develop` |
| `/core/extension-development/when-to-write-a-plugin/` | 什么时候写插件 | `/develop/plugins/start/when-to-write/` | `develop` |
| `/core/extension-development/write-plugin-skills/` | 插件 Skill | `/develop/plugins/delivery/plugin-skills/` | `develop` |
| `/core/extension-development/write-your-first-plugin/` | 编写第一个插件 | `/develop/plugins/start/first-plugin/` | `develop` |
| `/core/framework/background/jobs/` | 后台任务 | `/develop/app/server/jobs/` | `develop` |
| `/core/framework/background/queues/` | 消息队列 | `/develop/app/server/queues/` | `develop` |
| `/core/framework/background/scheduling/` | 定时任务 | `/develop/app/server/scheduler/` | `develop` |
| `/core/framework/background/task-queues/` | 任务队列 | `/develop/app/server/queues/` | `develop` |
| `/core/framework/background/workers/` | Worker 线程 | `/develop/app/server/jobs/` | `develop` |
| `/core/framework/database/aggregation/` | 聚合与统计 | `/develop/app/database/query/` | `develop` |
| `/core/framework/database/association-queries/` | 关联查询 | `/develop/app/database/query/` | `develop` |
| `/core/framework/database/connections/` | 连接与数据库方言 | `/develop/app/database/connections-and-dialects/` | `develop` |
| `/core/framework/database/filtering-pagination/` | 过滤、排序与分页 | `/develop/app/database/query/` | `develop` |
| `/core/framework/database/migrations/` | 数据库迁移 | `/develop/app/database/migrations/` | `develop` |
| `/core/framework/database/overview/` | 数据库概览 | `/develop/app/database/collections/` | `develop` |
| `/core/framework/database/query-inputs/` | 查询输入与构造器 | `/develop/app/database/query/` | `develop` |
| `/core/framework/database/relations/` | 关系与关联 | `/develop/app/database/collections/` | `develop` |
| `/core/framework/database/repositories/` | Repository 与数据操作 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/schema/` | 数据表与字段 | `/develop/app/database/collections/` | `develop` |
| `/core/framework/database/seeds/` | 初始数据 | `/develop/app/database/seeds/` | `develop` |
| `/core/framework/database/transactions/` | 事务 | `/develop/app/database/transactions/` | `develop` |
| `/core/framework/file-storage/` | 文件存储与驱动 | `/develop/app/server/file-storage/` | `develop` |
| `/core/framework/http/api-client/` | API Client | `/develop/app/client/api-requests/` | `develop` |
| `/core/framework/http/middleware/` | 中间件 | `/develop/app/server/routes/` | `develop` |
| `/core/framework/http/repository-routes/` | Repository 数据接口 | `/develop/reference/http-api/` | `develop` |
| `/core/framework/http/routes/` | 路由与请求上下文 | `/develop/app/server/routes/` | `develop` |
| `/core/framework/http/validation/` | 请求校验与响应处理 | `/develop/app/server/routes/` | `develop` |
| `/core/framework/overview/` | 框架概览 | `/develop/framework/startup-lifecycle/` | `develop` |
| `/core/framework/realtime/topics/` | 实时消息与主题订阅 | `/develop/app/server/realtime/` | `develop` |
| `/core/framework/realtime/websocket/` | WebSocket 协议与适配 | `/develop/app/server/realtime/` | `develop` |
| `/core/framework/runtime/cli/` | 命令行运行时 | `/develop/app/cli/app-commands/` | `develop` |
| `/core/framework/runtime/client/` | 客户端运行时 | `/develop/framework/startup-lifecycle/` | `develop` |
| `/core/framework/runtime/lifecycle/` | 应用启动与生命周期 | `/develop/framework/startup-lifecycle/` | `develop` |
| `/core/framework/runtime/plugins/` | 插件加载与扩展 | `/develop/framework/plugin-assembly/` | `develop` |
| `/core/framework/runtime/react-providers/` | React Provider 的注册与挂载 | `/develop/app/client/components/` | `develop` |
| `/core/framework/runtime/server/` | 服务端运行时 | `/develop/framework/startup-lifecycle/` | `develop` |
| `/core/framework/services/container/` | 服务容器 | `/develop/framework/dependency-injection/` | `develop` |
| `/core/framework/services/integration/` | 前后端服务接入 | `/develop/app/server/services-and-container/` | `develop` |
| `/core/framework/services/tokens/` | 服务契约与 Token | `/develop/reference/service-tokens/` | `develop` |
| `/core/framework/support/caching/` | 缓存 | `/develop/app/server/cache/` | `develop` |
| `/core/framework/support/ids/` | ID 生成 | `/develop/app/server/id-generator/` | `develop` |
| `/core/framework/support/logging/` | 日志 | `/develop/app/server/logging/` | `develop` |
| `/core/reference/api/` | API 参考 | `/develop/reference/http-api/` | `develop` |
| `/core/reference/cli/` | 命令行参考 | `/develop/reference/cli/` | `develop` |
| `/core/reference/configuration/` | 配置项参考 | `/develop/reference/configuration/` | `develop` |
| `/core/reference/faq/` | 常见问题 | `/manual/` | `manual` |
| `/core/reference/packages/` | 核心包与工具包索引 | `/develop/reference/packages-and-plugins/` | `develop` |
| `/core/reference/plugins/` | 插件索引 | `/develop/reference/packages-and-plugins/` | `develop` |
| `/core/reference/project-conventions/` | 项目目录与文件约定 | `/develop/reference/project-conventions/` | `develop` |
| `/core/tutorials/deploy-with-app-installer/` | 使用 PM2 部署（app-installer） | `/manual/operations/deployment/pm2/` | `manual` |
| `/core/tutorials/deploy-with-docker/` | 使用 Docker 部署 | `/manual/operations/deployment/docker/` | `manual` |
| `/core/using-plugins/agents-and-knowledge/agents/` | Agents | `/manual/foundation/business-agents/` | `manual` |
| `/core/using-plugins/agents-and-knowledge/knowledge/` | 知识库 | `/manual/foundation/knowledge/` | `manual` |
| `/core/using-plugins/application-support/audit-logs/` | 审计日志 | `/manual/foundation/audit-logs/` | `manual` |
| `/core/using-plugins/application-support/foundation/` | 应用底座 | `/manual/foundation/plugins/` | `manual` |
| `/core/using-plugins/application-support/i18n/` | 多语言 | `/manual/foundation/appearance/` | `manual` |
| `/core/using-plugins/approvals/` | 审批开发参考 | `/develop/app/approvals/definition/` | `develop` |
| `/core/using-plugins/approvals/actions/` | 审批操作 | `/develop/app/approvals/extensions/` | `develop` |
| `/core/using-plugins/approvals/cli/` | 命令行与配置 | `/develop/app/approvals/cli/` | `develop` |
| `/core/using-plugins/approvals/files/` | 审批目录文件 | `/develop/app/approvals/definition/` | `develop` |
| `/core/using-plugins/approvals/form-pages/` | 自定义表单页 | `/develop/app/approvals/form-pages/` | `develop` |
| `/core/using-plugins/approvals/hooks/` | 钩子与通知事件 | `/develop/app/approvals/hooks/` | `develop` |
| `/core/using-plugins/authentication/api-keys/` | API 密钥 | `/manual/foundation/api-keys/` | `manual` |
| `/core/using-plugins/authentication/sign-in/` | 身份认证 | `/manual/foundation/authentication/` | `manual` |
| `/core/using-plugins/authentication/users/` | 用户管理 | `/manual/foundation/users/` | `manual` |
| `/core/using-plugins/authorization/default-access/` | 默认数据范围 | `/manual/foundation/roles-and-permissions/` | `manual` |
| `/core/using-plugins/authorization/permissions/` | 权限管理 | `/manual/foundation/roles-and-permissions/` | `manual` |
| `/core/using-plugins/authorization/restriction-rules/` | 限制规则 | `/manual/foundation/roles-and-permissions/` | `manual` |
| `/core/using-plugins/authorization/sharing-rules/` | 共享规则 | `/manual/foundation/roles-and-permissions/` | `manual` |
| `/core/using-plugins/automation/scheduler/` | 定时任务 | `/manual/foundation/schedules/` | `manual` |
| `/core/using-plugins/automation/template-print/` | 模板打印 | `/manual/foundation/template-print/` | `manual` |
| `/core/using-plugins/collaboration/lifecycle-coordination/` | 流程协调器 | `/manual/foundation/lifecycles/` | `manual` |
| `/core/using-plugins/data-and-files/database-explorer/` | 数据库浏览 | `/manual/foundation/database/` | `manual` |
| `/core/using-plugins/data-and-files/file-management/` | 文件 | `/manual/foundation/file-storage/` | `manual` |
| `/core/using-plugins/departments/members/` | 部门与成员 | `/manual/foundation/organization/` | `manual` |
| `/core/using-plugins/departments/org-chart-and-reporting/` | 组织架构与汇报关系 | `/manual/foundation/organization/` | `manual` |
| `/core/using-plugins/notifications/in-app/` | 站内信 | `/manual/foundation/notifications/` | `manual` |
| `/core/using-plugins/notifications/mail/` | 邮箱 | `/manual/foundation/mail/` | `manual` |
| `/core/using-plugins/notifications/notification/` | 通知 | `/manual/foundation/notifications/` | `manual` |
| `/core/using-plugins/notifications/providers/` | 通知渠道 | `/manual/foundation/notifications/` | `manual` |
| `/core/using-plugins/notifications/web-push/` | 浏览器推送 | `/manual/foundation/notifications/` | `manual` |
| `/core/using-plugins/overview/` | 插件使用概览 | `/manual/foundation/plugins/` | `manual` |

## 六、更早的旧址

这些地址原来由 `doc/astro.config.ts` 转到旧分区，现在由 EdgeScript 一跳到最终页面。

| 旧路径 | 原指向 | 最终目标 |
| --- | --- | --- |
| `/start/what-is-nocobase/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/start/glossary/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/start/`、`/getting-started/` | 无（原为 404） | `/manual/` |
| `/start/from-v2/`、`/getting-started/from-v2/` | `/guides/faq/from-v2/` | `/manual/` |
| `/getting-started/glossary/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/getting-started/quick-install-studio/` | `/getting-started/collaborate-with-studio/` | `/studio/` |
| `/core/getting-started/what-is-core/` | `/core/` | `/develop/` |
| `/core/getting-started/what-is-core-2/` | `/core/` | `/develop/` |
| `/core/getting-started/create-app/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/create-and-start/` |
| `/core/getting-started/create-app-2/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/create-and-start/` |
| `/core/getting-started/build-your-first-app/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/getting-started/develop-with-an-agent/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/getting-started/create-app-with-database/` | `/core/developing-apps/database-configuration/` | `/develop/app/database/connections-and-dialects/` |
| `/core/getting-started/project-structure/` | `/core/developing-apps/project-structure/` | `/develop/app/start/project-structure/` |
| `/core/tutorials/build-your-first-app/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/tutorials/build-your-first-app-3/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/tutorials/build-your-first-app-agent-first/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/tutorials/build-your-first-feature/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/tutorials/build-your-first-feature-agent-first/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/developing-apps/overview-2/` | `/core/developing-apps/overview/` | `/develop/` |
| `/core/developing-apps/develop-with-an-agent/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/developing-apps/develop-with-an-agent-2/` | `/getting-started/develop-your-first-app/#...` | `/manual/start/first-feature/` |
| `/core/developing-apps/business-workflows/` | `/core/developing-apps/lifecycle/` | `/develop/app/server/state-machine/` |
| `/core/developing-apps/initial-data/` | `/core/developing-apps/data-models-and-migrations/` | `/develop/app/database/seeds/` |
| `/core/developing-apps/localization-and-themes/` | `/core/developing-apps/localization/` | `/develop/app/client/i18n/` |
| `/core/extension-development/initial-data/` | `/core/extension-development/database-and-migrations/` | `/develop/plugins/extensions/database/` |
| `/core/framework/services/client-services/` | `/core/framework/services/integration/` | `/develop/app/client/services-and-container/` |
| `/core/framework/services/server-services/` | `/core/framework/services/integration/` | `/develop/app/server/services-and-container/` |
| `/core/reference/compatibility/` | `/core/developing-apps/compatibility/` | `/develop/app/database/connections-and-dialects/` |
| `/core/reference/database-configuration/` | `/core/developing-apps/database-configuration/` | `/develop/app/database/connections-and-dialects/` |
| `/core/multi-app/*`（10 组） | `/core/architecture/multi-app/*` | `/manual/platform/multi-app/` |
| `/core/architecture/multi-app/{deployment,environments,migration,templates}/`（4 组） | `/core/architecture/multi-app/{nodes,external-apps,artifacts}/` | `/manual/platform/multi-app/` |
| `/core/using-plugins/collaboration/{approval,task-center}/` | `/manual/foundation/approvals/overview/` | `/manual/foundation/approvals/overview/` |
| `/core/using-plugins/collaboration/{approvals,approval-flows}/{actions-and-extensions,form-pages,reference}/` | `/core/using-plugins/approvals/{actions,form-pages,cli}/` | `/develop/app/approvals/{extensions,form-pages,definition}/` |

## 七、阿里云 CDN EdgeScript 301 规则参考

### 规则配置

`docs.nocobase.com` 只用一条规则 `v2_paths_to_nocode_301`：执行位置为请求处理开始（`head`），优先级 `0`，Break 开启。`head` 规则先于缓存和 `back_to_origin_url_rewrite` 执行，`deploy-cdn.mjs` 发版不会改动它。脚本按顺序执行，第一条命中的生效：

| 顺序 | 内容 |
| --- | --- |
| 1 | `/v1/zh-CN`、`/v1/ja-JP` 到新文档首页 |
| 2 | `/en/`、`/cn/`、`/ja/`、`/de/`、`/fr/`、`/id/`、`/vi/` 首页到新文档首页 |
| 3 | 拆出语种和路径，先查精确映射表，再走目录兜底 |
| 4 | `/en/` 加新分区名的地址去掉 `/en` |
| 5 | `packages/shared/v2-redirect-prefixes.txt` 中的路径和 `/en/` 到 `nocode.docs.nocobase.com` |

第 3、4 步必须在第 5 步之前，否则 `/en/core/` 会被转到 `nocode.docs.nocobase.com` 并返回 404。

### 语法要点

- 301 写作 `rewrite(url, 'redirect', 301)`，保留原查询参数；没有 `'permanent'` 这个 flag。跳到其他域名时用 `'enhance_redirect'`，并自行拼上 `$request_uri`。
- `match_re` 只返回真假。取捕获组用 `m = capture_re(...)`，再 `get(m, 1)`。
- 每条规则都判断 `not(handled)`，命中后设 `handled = true`。
- 映射表用字典字面量，可以跨行。脚本主函数最多 200 个局部变量，逐条 `set()` 建表会被控制台拒绝。
- 当前脚本约 22.6 KB。单条规则加字典字面量，阿里云 CDN 可以直接接受，不用拆分。

### 映射表与目录兜底

第 3 步的骨架如下，表里只列几条。映射表内容为第二、四、五、六节，与目录兜底结果相同的行已省略。完整脚本在控制台的生产环境中查看。

```text
# lang 为语种前缀（英文和 /en/ 为空），key 为去掉语种、结尾的 /、/index.html、/index.md 和 .md 的路径

# 精确映射，包括 6 个保留目标的 /guides/ 旧址，必须在 /guides/ 兜底之前
if and(not(handled), match_re(key, '^/(core|getting-started|start|guides)(/|$)')) {
    to = [
        '/core/developing-apps/project-structure' = '/develop/app/start/project-structure/',
        '/guides/upgrade-core' = '/manual/operations/upgrade/'
    ]
    target = get(to, key)
    if target {
        rewrite(concat(lang, target), 'redirect', 301)
        handled = true
    }
}

# 目录兜底，每个目录一条，按下表顺序
if and(not(handled), match_re(key, '^/core(/|$)')) {
    rewrite(concat(lang, '/develop/'), 'redirect', 301)
    handled = true
}
```

| 顺序 | 兜底正则 | 目标 |
| --- | --- | --- |
| 1 | `^/core/(architecture/)?multi-app(/\|$)` | `/manual/platform/multi-app/` |
| 2 | `^/core/using-plugins/authorization(/\|$)` | `/manual/foundation/roles-and-permissions/` |
| 3 | `^/core/using-plugins/departments(/\|$)` | `/manual/foundation/organization/` |
| 4 | `^/core/using-plugins/notifications(/\|$)` | `/manual/foundation/notifications/` |
| 5 | `^/core/using-plugins/collaboration/approv` | `/manual/foundation/approvals/overview/` |
| 6 | `^/(getting-started\|start\|guides\|faq)(/\|$)` | `/manual/` |
| 7 | `^/core/using-plugins(/\|$)` | `/manual/foundation/plugins/` |
| 8 | `^/core/architecture/multi-tenant(/\|$)` | `/manual/platform/multi-tenant/overview/` |
| 9 | `^/core/architecture/multi-portal(/\|$)` | `/develop/portal/start/when-to-write/` |
| 10 | `^/core/deployment(/\|$)` | `/manual/operations/deployment/overview/` |
| 11 | `^/core(/\|$)` | `/develop/` |

精确映射必须写进 EdgeScript，不能留给 `doc/astro.config.ts` 的静态跳页：`^/core(/|$)` 在回源前就返回 301，请求到不了 Astro 生成的页面。

### 审批开发参考（更新 EdgeScript）

在映射表之后、目录兜底之前加入以下规则，即可将已下线的审批开发参考旧址一跳至 `/develop/app/approvals/`：

```text
# 审批旧页面映射（统一指向开发手册 › 开发应用 › 审批）
if and(not(handled), match_re(key, '^/core/using-plugins/approvals(/files)?$')) {
    rewrite(concat(lang, '/develop/app/approvals/definition/'), 'redirect', 301)
    handled = true
}
if and(not(handled), match_re(key, '^/core/using-plugins/approvals/actions$')) {
    rewrite(concat(lang, '/develop/app/approvals/extensions/'), 'redirect', 301)
    handled = true
}
if and(not(handled), match_re(key, '^/core/using-plugins/approvals/(cli|hooks|form-pages)$')) {
    m = capture_re(key, '^/core/using-plugins/approvals/(.*)$')
    rewrite(concat(lang, '/develop/app/approvals/', get(m, 1), '/'), 'redirect', 301)
    handled = true
}
```

`collaboration/{approvals,approval-flows}/` 下的 `actions-and-extensions`、`form-pages`、`reference` 分别到 `/develop/app/approvals/extensions/`、`/develop/app/approvals/form-pages/`、`/develop/app/approvals/definition/`，写在同一位置。


### 发布与验证

1. 保存当前生产脚本，用于回滚。
2. 在控制台的模拟环境中从生产环境复制规则，替换脚本，发布到模拟环境。
3. 解析 `staging.myalicdn.com` 得到测试 IP，用 `curl -sI --resolve docs.nocobase.com:443:<IP> <URL>` 验证。本机有代理时 `--resolve` 可能不生效：把 IP 换成 `192.0.2.1`，仍有响应就说明请求没有到达模拟环境。
4. 通过后发布所有规则到生产环境，再去掉 `--resolve` 验证一遍。
