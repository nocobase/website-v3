# `/getting-started/` 与 `/core/` 下线及 301 重定向映射方案

本文档记录下线废弃分区 `/getting-started/`（5 页）与 `/core/`（163 页）时的完整 301 重定向规划、前置阻塞项、历史旧链拍平清单、以及阿里云 CDN EdgeScript 规则参考。

> **当前进展（与 PR #227 同步）**
> - 新版 `/develop/`（82 页，中/英/日三语完整重写并配齐 7 张三语框架架构图）已完成并解除临时 SEO 保护，已在导航、首页卡片、站内搜索、sitemap、`llms.txt` 与官网路由中正式开放。
> - 旧分区 `/getting-started/` 与 `/core/` 已从 `sitemap-0.xml`、`llms.txt` 与 Pagefind 站内搜索中排除（页面本身不加 `noindex` 以保留原有外链权重，待 301 切换 PR 正式下线），在 `doc/docs.config.ts` 中保持 `showInNav: false`。

## 一、盘点概览与关键约束

1. **真实 HTTP 301 与 Astro 静态跳页的区别**
   - 文档站通过阿里云 OSS + 阿里云 CDN 回源改写发布（见 `scripts/deploy-cdn/deploy-cdn.mjs`）。
   - `doc/astro.config.ts` 中的 `redirects` 在静态构建模式下输出的是 HTTP `200` 的 `<meta http-equiv="refresh">` + `<link rel="canonical">` 静态 HTML，**不会返回 HTTP 301**。
   - 因此，线上 SEO 权重迁移必须在**阿里云 CDN EdgeScript** 中配置 `rewrite(..., 'permanent')`（先于回源改写执行）；`doc/astro.config.ts` 中的 `redirects` 同步保留，用于本地 `pnpm doc:preview` 与无 CDN 环境兼容。

2. **语言覆盖范围**
   - **精确 1 对 1 映射（3 语种）**：`en`（根路径）、`zh-CN`、`ja-JP` 为实际发布并被搜索引擎收录的语言，168 个现存旧页展开为 **504 个精确 URL**，叠加历史旧重定向拍平（43 组显式规则 + `approvalRedirects`）。
   - **目录前缀兜底（全部 7 语种）**：`de-DE`、`fr-FR`、`id-ID`、`vi-VN` 中 `getting-started/` 与 `core/` 全部为 `status: placeholder` + `noindex`（未进入 sitemap），无需展开单页规则，统一由目录前缀 301 规则兜底即可。

3. **总页数去向统计（168 个现存旧页，单语口径）**
   - 迁往 `/develop/`：**102 页**（应用源码开发、插件开发、企业版门户开发、框架机制与参考索引）
   - 迁往 `/manual/`（不含待迁出审批开发参考）：**57 页**（使用手册、界面配置、插件管理、多应用、多租户与部署运维）
   - 迁往 `/studio/`：**2 页**（Studio 协作入口）
   - 迁往 `/guides/`：**1 页**（常见问题）
   - **待迁出阻塞项（审批开发参考）**：**6 页**（`/core/using-plugins/approvals/*`，详见下一节）

## 二、下线前阻塞项（必须先处理）

### 1. `/core/using-plugins/approvals/*`（6 页开发者参考尚未迁出）

- 当前 `doc/content/manual/foundation/approvals/`（新版审批使用手册）中有 **15 处站内链接**（含 `#install-and-register-manually`、`#build-and-import-with-the-application`、`#people-files` 等精确锚点）直接指向 `core/using-plugins/approvals/{index,files,hooks,actions,form-pages,cli}.md`。
- 同时，主仓库与商业仓库的审批插件 README（`app-plugin-approvals`、`app-plugin-approvals-pro`、`app-plugin-approval-flows-example`）也直接引用了这 6 个页面。
- **处理要求**：删除 `/core/` 前，先决定这 6 页的新归属（例如迁入 `/develop/app/server/approvals/` 或 `/manual/foundation/approvals/reference/`），迁移正文并更新 `manual/foundation/approvals/` 与插件 README 中的链接，再将旧 URL 301 到新的开发者参考路径（不要简单折叠到使用手册概览页，以免丢失锚点与扩展契约文档）。

### 2. 清理站内旧直链（不依赖 301 硬扛）

截至当前基线，英文 `doc/content/` 中（不含 `core/` 与 `getting-started/` 目录自身）仍有 **147 处相对链接**指向旧目录（各已翻译语种同理）：

- `doc/content/manual/`：53 处（31 个文件，含上述 15 处审批开发参考链接）
- `doc/content/apps/`：37 处（16 个文件，覆盖 NocoCRM、NocoITAM、NocoSupport）
- `doc/content/guides/`：57 处（23 个文件，含 FAQ）

删除旧目录时，`pnpm doc:build` 的链接校验会自动列出所有残留断链，应在同一 PR 中全部改为直链 `/manual/`、`/develop/` 或 `/studio/`。

## 三、正式下线切换清单

1. **迁出审批开发参考 6 页**，并确定其最终目标路径，更新 `manual/foundation/approvals/` 内链与插件 README 外链。
2. **清理全站内链**：将 `manual/`、`apps/`、`guides/`（全部语种）中指向 `/getting-started/` 与 `/core/` 的相对链接全部改为直链。
3. **更新 `doc/docs.config.ts` 与首页归属**：
   - 删除 `getting-started` 与 `core` 两个分区；
   - 将原挂在 `getting-started` 上的 `extra: ['index']` 移到 `manual` 分区；
   - 同步移除 `homepage/src/lib/config.mjs` 中 `DOCS_V3` 里不再需要的旧目录名（保留 `core` 与 `getting-started` 直至外链全部迁移完成，以确保旧文章的 `/zh-CN/core/`、`/ja-JP/core/` 能正确命中对应语种 301）。
4. **写入精确映射并拍平历史跳链**：
   - 将下方「四、旧 `/getting-started/` 5 页」「五、旧 `/core/` 163 页」「六、历史旧重定向拍平表」写入 `doc/astro.config.ts`（展开至 `''`、`'/zh-CN'`、`'/ja-JP'`），消除全部二级跳链；
   - 同步将 `doc/astro.config.ts` 中的 `approvalRedirects` 指向审批开发参考的新路径。
5. **删除旧目录并校验**：删除 `doc/content/{,zh-CN/,ja-JP/,de-DE/,fr-FR/,id-ID/,vi-VN/}{getting-started,core}/`，运行 `pnpm doc:test`、`pnpm doc:build`、`pnpm homepage:test`、`pnpm homepage:figs`、`pnpm homepage:build`。
6. **上线阿里云 CDN EdgeScript 301 规则**：在回源改写前部署下方第七节的 301 规则，抽测高频 URL（含博客历史外链 `/core/`、`/core/quickstart/`、`/core/developing-apps/project-structure/`、`/core/using-plugins/agents-and-knowledge/agents/`）确认返回 HTTP `301` 且一跳直达 `200`。
7. **搜索引擎提交与观察**：在 Google Search Console 与 Bing Webmaster 重新提交 `sitemap-index.xml`，持续观察 2 至 4 周的 404 与重定向报表。

## 四、旧 `/getting-started/` 5 页 1 对 1 映射表

> 下表列出英文根路径；部署时按相同路径展开到 `/zh-CN/...` 与 `/ja-JP/...`（根路径 `/getting-started/` 及带语种前缀版本同样 301 到对应语种 `/manual/`）。

| 旧路径（`/getting-started/...`） | 原中文标题 | 目标路径 | 归属 |
| --- | --- | --- | --- |
| `/getting-started/what-is-nocobase/` | 什么是 NocoBase | `/manual/` | `manual` |
| `/getting-started/develop-your-first-app/` | 用 Core 开发第一个应用 | `/manual/start/create-and-start/` | `manual` |
| `/getting-started/learning-path/` | 学习路径 | `/manual/` | `manual` |
| `/getting-started/collaborate-with-studio/` | 安装并使用 Studio | `/studio/` | `studio` |
| `/getting-started/from-core-to-studio/` | 从 Core 接入 Studio | `/studio/` | `studio` |

## 五、全部 163 个旧 `/core/` 页面 1 对 1 映射表

> 下表列出英文根路径；部署时按相同路径展开到 `/zh-CN/...` 与 `/ja-JP/...`。所有目标路径均已按当前 `doc/content/` 实际文件核验存在。标有「待迁出审批开发参考」的 6 行在迁出完成后应改为新开发参考路径。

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
| `/core/using-plugins/approvals/` | 审批开发参考（待迁出审批开发参考） | `/manual/foundation/approvals/overview/` | `manual` |
| `/core/using-plugins/approvals/actions/` | 审批操作（待迁出审批开发参考） | `/manual/foundation/approvals/center/` | `manual` |
| `/core/using-plugins/approvals/cli/` | 命令行与配置（待迁出审批开发参考） | `/manual/foundation/approvals/versions/` | `manual` |
| `/core/using-plugins/approvals/files/` | 审批目录文件（待迁出审批开发参考） | `/manual/foundation/approvals/designer/` | `manual` |
| `/core/using-plugins/approvals/form-pages/` | 自定义表单页（待迁出审批开发参考） | `/manual/foundation/approvals/designer/` | `manual` |
| `/core/using-plugins/approvals/hooks/` | 钩子与通知事件（待迁出审批开发参考） | `/manual/foundation/approvals/manage/` | `manual` |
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

## 六、历史旧重定向拍平表（消除 `doc/astro.config.ts` 二次跳链）

以下规则已在 `doc/astro.config.ts` 中存在，但目前目标仍指向 `/getting-started/` 或 `/core/`。下线旧分区时需同步拍平为直指最终页面（均按对应语种展开）：

| 历史旧路径 | 原指向（将失效） | 拍平后的最终目标 |
| --- | --- | --- |
| `/start/what-is-nocobase/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/start/glossary/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/getting-started/glossary/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/getting-started/quick-install-studio/` | `/getting-started/collaborate-with-studio/` | `/studio/` |
| `/guides/upgrade-core/` | `/core/developing-apps/upgrade-nocobase-core/` | `/manual/operations/upgrade/` |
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
| `approvalRedirects` 中的 `actions-and-extensions/`、`form-pages/`、`reference/`（3 组 × 3 个前缀） | `/core/using-plugins/approvals/{actions,form-pages,cli}/` | 随审批开发参考迁出后的新路径同步更新 |

## 七、阿里云 CDN EdgeScript 301 规则参考

以下规则需配置在**回源改写规则之前**，使旧链接一跳返回 HTTP `301`。采用「提取语种前缀 + 整组正则收敛 + 高频精确映射 + 目录兜底」的写法，既覆盖已收录的 `en`、`zh-CN`、`ja-JP`，也自动兜底 `de-DE`、`fr-FR`、`id-ID`、`vi-VN`：

```text
# 1. 提取可选的语种前缀（英文为空字符串，其余为 /zh-CN、/ja-JP 等）
lang = ''
path = $uri
if match_re($uri, '^/(zh-CN|ja-JP|de-DE|fr-FR|id-ID|vi-VN)(/.*)$') {
  lang = concat('/', $1)
  path = $2
}

# 2. 整组收敛的高频前缀 301（先于通用兜底执行）
if match_re(path, '^/core/(?:architecture/)?multi-app(?:/.*)?$') {
  rewrite(concat(lang, '/manual/platform/multi-app/'), 'permanent')
}
if match_re(path, '^/core/using-plugins/authorization(?:/.*)?$') {
  rewrite(concat(lang, '/manual/foundation/roles-and-permissions/'), 'permanent')
}
if match_re(path, '^/core/using-plugins/departments(?:/.*)?$') {
  rewrite(concat(lang, '/manual/foundation/organization/'), 'permanent')
}
if match_re(path, '^/core/using-plugins/notifications/mail/?$') {
  rewrite(concat(lang, '/manual/foundation/mail/'), 'permanent')
}
if match_re(path, '^/core/using-plugins/notifications(?:/.*)?$') {
  rewrite(concat(lang, '/manual/foundation/notifications/'), 'permanent')
}

# 3. 高频单页精确 301（外部博客、README 与历史文档重点引用）
if match_re(path, '^/getting-started/(?:collaborate-with-studio|from-core-to-studio|quick-install-studio)/?$') {
  rewrite(concat(lang, '/studio/'), 'permanent')
}
if match_re(path, '^/getting-started/develop-your-first-app/?$') {
  rewrite(concat(lang, '/manual/start/create-and-start/'), 'permanent')
}
if match_re(path, '^/core/quickstart/?$') {
  rewrite(concat(lang, '/manual/start/create-and-start/'), 'permanent')
}
if match_re(path, '^/core/developing-apps/project-structure/?$') {
  rewrite(concat(lang, '/develop/app/start/project-structure/'), 'permanent')
}
if match_re(path, '^/core/developing-apps/upgrade-nocobase-core/?$') {
  rewrite(concat(lang, '/manual/operations/upgrade/'), 'permanent')
}
if match_re(path, '^/core/developing-apps/manage-plugins/?$') {
  rewrite(concat(lang, '/manual/foundation/plugins/'), 'permanent')
}
if match_re(path, '^/core/using-plugins/agents-and-knowledge/agents/?$') {
  rewrite(concat(lang, '/manual/foundation/business-agents/'), 'permanent')
}
if match_re(path, '^/core/reference/faq/?$') {
  rewrite(concat(lang, '/guides/faq/'), 'permanent')
}

# 注：正式下线时可将第四、五、六节的全部精确路径一并生成进此处规则表，
# 或对未放进 EdgeScript 的低频路径保留 doc/astro.config.ts 静态跳页。

# 4. 目录级 301 兜底（覆盖全部 7 种语言及未命中的深层旧路径）
if match_re(path, '^/(?:getting-started|start)(?:/.*)?$') {
  rewrite(concat(lang, '/manual/'), 'permanent')
}
if match_re(path, '^/core/using-plugins(?:/.*)?$') {
  rewrite(concat(lang, '/manual/foundation/plugins/'), 'permanent')
}
if match_re(path, '^/core/architecture/multi-tenant(?:/.*)?$') {
  rewrite(concat(lang, '/manual/platform/multi-tenant/overview/'), 'permanent')
}
if match_re(path, '^/core/architecture/multi-portal(?:/.*)?$') {
  rewrite(concat(lang, '/develop/portal/start/when-to-write/'), 'permanent')
}
if match_re(path, '^/core/deployment(?:/.*)?$') {
  rewrite(concat(lang, '/manual/operations/deployment/overview/'), 'permanent')
}
if match_re(path, '^/core(?:/.*)?$') {
  rewrite(concat(lang, '/develop/'), 'permanent')
}
```
