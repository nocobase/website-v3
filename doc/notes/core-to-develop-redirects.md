# `/getting-started/` 与 `/core/` 下线及 SEO 重定向映射方案（草案）

共盘点 **168 个**旧页面（`/getting-started/` 5 页 + `/core/` 163 页，三语合计 **504 个 URL**），所有目标路径均已核验存在于当前 `doc/content/` 三语目录中：

- 迁往 `/develop/`：**102 页**（源码开发、插件、门户、框架与参考）
- 迁往 `/manual/`：**63 页**（使用手册、界面配置、插件管理、多应用/多租户与部署运维）
- 迁往 `/studio/`：**2 页**（Studio 协作入门）
- 迁往 `/guides/`：**1 页**（常见问题）

## 上线前保护（已完成）

在 `/develop/` 正文写完并正式替换 `/core/` 前，已启用三处临时 SEO 保护：

1. `doc/astro.config.ts`：`noindex` 过滤列表临时包含 `p.section === 'develop'`，将 `/develop/` 从 `sitemap-0.xml` 中排除。
2. `doc/src/pages/[...slug].astro`：为 `/develop/` 页面输出 `<meta name="robots" content="noindex">` 并跳过 Pagefind 站内搜索索引，避免与 `/core/` 重复展示。
3. `doc/src/lib/llms.mjs`：`llms.txt` 暂时跳过 `develop` 分区，避免与 `core` 同时出现两套「开发」目录。

## 正式切换清单（移除 `/getting-started/` 与 `/core/` 时执行）

1. **解除临时保护**：撤销上面 `astro.config.ts`、`[...slug].astro`、`llms.mjs` 中针对 `develop` 的临时过滤。
2. **切换导航与首页归属**：
   - 在 `doc/docs.config.ts` 中删除 `getting-started` 和 `core` 两个分区；
   - 将原挂在 `getting-started` 上的 `extra: ['index']` 移到 `manual` 分区；
   - 移除 `develop` 的 `showInNav: false`；
   - 在三语 `doc/content/{,zh-CN/,ja-JP/}index.md` 首页卡片区补上 **开发手册（`develop/index.md`）** 入口。
3. **写入精确重定向**：将下方 5 条 `/getting-started/` + 163 条 `/core/` 映射（展开到 `''`、`'/zh-CN'`、`'/ja-JP'` 三语，共 504 条）写入 `doc/astro.config.ts` 的 `redirects`，并把已有的 `approvalRedirects` 与 `business-workflows` 改写为直指最终目标（消除二次跳链）。
4. **CDN EdgeScript 301 兜底**：在阿里云 CDN EdgeScript 增加 `/getting-started/` 与 `/core/` 三语根路径及未命中静态文件的 301 兜底规则。
5. **全站内链直连**：将 `doc/content/`（`manual/`、`guides/`、`studio/`、`apps/`）及 `homepage/` 中所有指向 `/getting-started/` 与 `/core/` 的链接更新为直链 `/manual/`、`/develop/` 或 `/studio/`。
6. **移除旧目录并校验**：删除 `doc/content/{,zh-CN/,ja-JP/}{getting-started,core}/`，运行 `pnpm doc:test`、`pnpm doc:build`、`pnpm homepage:test`、`pnpm homepage:build`。
7. **搜索引擎提交**：合并上线后在 Google Search Console / Bing Webmaster 重新提交 `sitemap-index.xml`，持续观察 2～4 周的 404 与重定向报表。

## 阿里云 CDN EdgeScript 兜底参考（未命中精确映射时返回 301）

```text
# 根入口直接 301（先于回源改写执行）
if match_re($uri, '^/getting-started/?$') {
  rewrite('/manual/', 'permanent')
}
if match_re($uri, '^/zh-CN/getting-started/?$') {
  rewrite('/zh-CN/manual/', 'permanent')
}
if match_re($uri, '^/ja-JP/getting-started/?$') {
  rewrite('/ja-JP/manual/', 'permanent')
}
if match_re($uri, '^/core/?$') {
  rewrite('/develop/', 'permanent')
}
if match_re($uri, '^/zh-CN/core/?$') {
  rewrite('/zh-CN/develop/', 'permanent')
}
if match_re($uri, '^/ja-JP/core/?$') {
  rewrite('/ja-JP/develop/', 'permanent')
}
```

## 旧 `/getting-started/` 5 页 1 对 1 映射表

> 下表展示英文根路径；部署时按相同路径同步展开到 `/zh-CN/...` 与 `/ja-JP/...`。

| 旧路径（`/getting-started/...`） | 原中文标题 | 目标路径 | 归属 |
| --- | --- | --- | --- |
| `/getting-started/what-is-nocobase/` | 什么是 NocoBase | `/manual/` | `manual` |
| `/getting-started/develop-your-first-app/` | 用 Core 开发第一个应用 | `/manual/start/create-and-start/` | `manual` |
| `/getting-started/learning-path/` | 学习路径 | `/manual/` | `manual` |
| `/getting-started/collaborate-with-studio/` | 安装并使用 Studio | `/studio/` | `studio` |
| `/getting-started/from-core-to-studio/` | 从 Core 接入 Studio | `/studio/intro/what-is-studio/` | `studio` |

## 全部 163 个旧 `/core/` 页面 1 对 1 映射表

> 下表展示英文根路径；部署时按相同路径同步展开到 `/zh-CN/...` 与 `/ja-JP/...`。

| 旧路径（`/core/...`） | 原中文标题 | 目标路径 | 归属 |
| --- | --- | --- | --- |
| `/core/architecture/multi-app/artifacts/` | 管理构建产物 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/development/` | 开发与部署子应用 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/external-apps/` | 接入已有应用 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/management/` | 管理应用实例 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/nodes/` | 配置主应用与运行节点 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/overview/` | 概述 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/quickstart/` | 快速开始 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-app/single-sign-on/` | 统一登录与业务权限 | `/manual/platform/multi-app/` | `manual` |
| `/core/architecture/multi-portal/access/` | 门户权限 | `/develop/portal/permissions-and-isolation/` | `develop` |
| `/core/architecture/multi-portal/develop/` | 开发门户 | `/develop/portal/pages-and-layout/` | `develop` |
| `/core/architecture/multi-portal/enable-in-existing-app/` | 为已有应用启用多门户 | `/develop/portal/create-and-register/` | `develop` |
| `/core/architecture/multi-portal/manage/` | 管理门户 | `/develop/portal/lifecycle-and-host/` | `develop` |
| `/core/architecture/multi-portal/migrate/` | 迁移旧版门户 | `/develop/portal/lifecycle-and-host/` | `develop` |
| `/core/architecture/multi-portal/quickstart/` | 快速开始 | `/develop/portal/create-and-register/` | `develop` |
| `/core/architecture/multi-portal/reference/` | 门户开发参考 | `/develop/portal/api-and-client/` | `develop` |
| `/core/architecture/multi-tenant/overview/` | 多租户概述 | `/manual/platform/multi-tenant/overview/` | `manual` |
| `/core/architecture/multi-tenant/platform/accounts-and-ops/` | 管理平台账号与设置 | `/manual/platform/multi-tenant/operations/` | `manual` |
| `/core/architecture/multi-tenant/platform/alerts/` | 配置告警与通知 | `/manual/platform/multi-tenant/operations/` | `manual` |
| `/core/architecture/multi-tenant/platform/backups/` | 备份与恢复 | `/manual/platform/multi-tenant/operations/` | `manual` |
| `/core/architecture/multi-tenant/platform/create-tenants/` | 开通租户 | `/manual/platform/multi-tenant/tenants/` | `manual` |
| `/core/architecture/multi-tenant/platform/manage-tenants/` | 管理租户 | `/manual/platform/multi-tenant/tenants/` | `manual` |
| `/core/architecture/multi-tenant/platform/nodes/` | 管理部署节点与实例 | `/manual/platform/multi-tenant/setup-and-security/` | `manual` |
| `/core/architecture/multi-tenant/platform/publish-versions/` | 发布租户应用版本 | `/manual/platform/multi-tenant/apps-and-releases/` | `manual` |
| `/core/architecture/multi-tenant/platform/remote-nodes/` | 接入远程节点 | `/manual/platform/multi-tenant/setup-and-security/` | `manual` |
| `/core/architecture/multi-tenant/platform/run/` | 部署平台端 | `/manual/platform/multi-tenant/setup-and-security/` | `manual` |
| `/core/architecture/multi-tenant/platform/upgrade/` | 升级租户 | `/manual/platform/multi-tenant/operations/` | `manual` |
| `/core/architecture/overview/` | 概览 | `/manual/platform/overview/` | `manual` |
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
| `/core/developing-apps/configuration-and-settings/` | 应用配置（config.yml） | `/develop/app/configuration/` | `develop` |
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
| `/core/extension-development/create-plugin/` | 创建插件 | `/develop/plugins/start/create-and-structure/` | `develop` |
| `/core/extension-development/database-and-migrations/` | 数据库资源与迁移 | `/develop/plugins/extensions/database/` | `develop` |
| `/core/extension-development/extend-command-line/` | 命令行扩展 | `/develop/plugins/extensions/cli/` | `develop` |
| `/core/extension-development/frontend-components/` | 组件与样式 | `/develop/plugins/extensions/client/` | `develop` |
| `/core/extension-development/localization/` | 客户端多语言 | `/develop/plugins/extensions/i18n/` | `develop` |
| `/core/extension-development/pages-and-menus/` | 页面、路由与菜单 | `/develop/plugins/extensions/client/` | `develop` |
| `/core/extension-development/plugin-declarations/` | 插件声明与公开入口 | `/develop/plugins/start/create-and-structure/` | `develop` |
| `/core/extension-development/plugin-development-guidance/` | 插件开发指引（AGENTS.md） | `/develop/plugins/delivery/plugin-skills/` | `develop` |
| `/core/extension-development/plugin-structure/` | 插件结构 | `/develop/plugins/start/create-and-structure/` | `develop` |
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
| `/core/framework/database/aggregation/` | 聚合与统计 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/association-queries/` | 关联查询 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/connections/` | 连接与数据库方言 | `/develop/app/database/connections-and-dialects/` | `develop` |
| `/core/framework/database/filtering-pagination/` | 过滤、排序与分页 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/migrations/` | 数据库迁移 | `/develop/app/database/migrations/` | `develop` |
| `/core/framework/database/overview/` | 数据库概览 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/query-inputs/` | 查询输入与构造器 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/relations/` | 关系与关联 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/repositories/` | Repository 与数据操作 | `/develop/app/database/repositories/` | `develop` |
| `/core/framework/database/schema/` | 数据表与字段 | `/develop/app/database/migrations/` | `develop` |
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
| `/core/` | NocoBase Core | `/develop/` | `develop` |
| `/core/quickstart/` | 快速开始 | `/manual/start/create-and-start/` | `manual` |
| `/core/reference/api/` | API 参考 | `/develop/reference/http-api/` | `develop` |
| `/core/reference/cli/` | 命令行参考 | `/develop/reference/cli/` | `develop` |
| `/core/reference/configuration/` | 配置项参考 | `/develop/reference/configuration/` | `develop` |
| `/core/reference/faq/` | 常见问题 | `/guides/faq/` | `guides` |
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
| `/core/using-plugins/approvals/actions/` | 审批操作 | `/manual/foundation/approvals/participate/` | `manual` |
| `/core/using-plugins/approvals/cli/` | 命令行与配置 | `/manual/foundation/approvals/overview/` | `manual` |
| `/core/using-plugins/approvals/files/` | 审批目录文件 | `/manual/foundation/approvals/form-and-flow/` | `manual` |
| `/core/using-plugins/approvals/form-pages/` | 自定义表单页 | `/manual/foundation/approvals/form-and-flow/` | `manual` |
| `/core/using-plugins/approvals/hooks/` | 钩子与通知事件 | `/manual/foundation/approvals/notifications-and-operations/` | `manual` |
| `/core/using-plugins/approvals/` | 审批开发参考 | `/manual/foundation/approvals/overview/` | `manual` |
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
