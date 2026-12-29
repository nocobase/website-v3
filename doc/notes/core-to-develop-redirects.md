# `/getting-started/` 与 `/core/` 下线及 301 重定向映射方案

本文档记录下线废弃分区 `/getting-started/`（5 页）与 `/core/`（163 页）时的完整 301 重定向规划、前置阻塞项、历史旧链拍平清单、以及阿里云 CDN EdgeScript 规则参考。

> **当前进展**
> - 新版 `/develop/`（82 页，中/英/日三语完整重写并配齐 7 张三语框架架构图）已完成并解除临时 SEO 保护，已在导航、首页卡片、站内搜索、sitemap、`llms.txt` 与官网路由中正式开放。
> - 旧分区 `/getting-started/` 与 `/core/` 已从 `sitemap-0.xml`、`llms.txt` 与 Pagefind 站内搜索中排除（页面本身不加 `noindex` 以保留原有外链权重，待旧目录删除时一并下线），在 `doc/docs.config.ts` 中保持 `showInNav: false`。
> - `docs.nocobase.com` 生产环境已运行完整的 301 脚本：`/getting-started/` 与 `/core/` 的 162 个旧页，在 7 个语种和 `/en/` 前缀下都一跳直达最终页面；第六节的历史旧址同样如此。`/de/`、`/fr/`、`/id/`、`/vi/` 首页 301 到对应语种的新文档首页，内页仍去 `nocode.docs.nocobase.com`。
> - 审批开发参考 6 页（`/core/using-plugins/approvals/*`）已迁出至 `/manual/foundation/approvals/reference/{files,hooks,form-pages,extensions,cli}/`；旧路径及其 3 组旧别名（`collaboration/{approvals,approval-flows}/{actions-and-extensions,form-pages,reference}/`）当前仍返回 200，待上线对应 301。
> - 删除旧目录前还剩两件事：清理剩余站内旧链接与插件 README 外链、把审批开发参考 6 页及其别名切换为 301。

## 一、盘点概览与关键约束

1. **真实 HTTP 301 与 Astro 静态跳页的区别**
   - 文档站通过阿里云 OSS + 阿里云 CDN 回源改写发布（见 `scripts/deploy-cdn/deploy-cdn.mjs`）。
   - `doc/astro.config.ts` 中的 `redirects` 在静态构建模式下输出的是 HTTP `200` 的 `<meta http-equiv="refresh">` + `<link rel="canonical">` 静态 HTML，**不会返回 HTTP 301**。
   - 因此，线上 SEO 权重迁移必须在**阿里云 CDN EdgeScript** 中配置 `rewrite(..., 'redirect', 301)`（先于回源改写执行）；`doc/astro.config.ts` 中的 `redirects` 同步保留，用于本地 `pnpm doc:preview` 与无 CDN 环境兼容。

2. **语言覆盖范围**
   - EdgeScript 先拆出语种前缀再查映射表，一条映射覆盖全部 7 个语种，不用按语种展开。
   - `en`（根路径）、`zh-CN`、`ja-JP` 的 168 个旧页有正文并被搜索引擎收录，共 504 个 URL；`de-DE`、`fr-FR`、`id-ID`、`vi-VN` 的旧页全部是 `status: placeholder` + `noindex`，但新目录 7 个语种都有正文。
   - `doc/astro.config.ts` 仍按 `''`、`'/zh-CN'`、`'/ja-JP'` 展开。

3. **总页数去向统计（168 个现存旧页，单语口径）**
   - 迁往 `/develop/`：**102 页**（应用源码开发、插件开发、企业版门户开发、框架机制与参考索引）
   - 迁往 `/manual/`：**63 页**（使用手册、界面配置、插件管理、多应用、多租户、部署运维，以及原审批开发参考 6 页归入 `manual/foundation/approvals/reference/`）
   - 迁往 `/studio/`：**2 页**（Studio 协作入口）
   - 迁往 `/guides/`：**1 页**（常见问题）

## 二、下线前阻塞项（必须先处理）

### 1. `/core/using-plugins/approvals/*`（已完成正文迁出，待同步插件 README 外链）

- 原 6 页已统一迁入使用手册默认折叠子目录 `manual/foundation/approvals/reference/`（**开发参考**，5 篇），全 7 语种 `manual/foundation/approvals/` 站内链接与 `doc/astro.config.ts` 的 `APPROVAL_PAGE_TARGETS` 已切换完毕：
  - `files.md`（审批包文件、数据与权限规则、流程节点与选人、自动化测试）→ `/manual/foundation/approvals/reference/files/`
  - `hooks.md`（业务联动钩子、跨库写回与服务端函数）→ `/manual/foundation/approvals/reference/hooks/`
  - `form-pages.md`（自定义表单页）→ `/manual/foundation/approvals/reference/form-pages/`
  - `index.md`、`actions.md`（审批中心入口复用、自定义操作、自定义通知事件、自定义流程节点与程序化控单）→ `/manual/foundation/approvals/reference/extensions/`
  - `cli.md`（手动安装注册、应用 CLI 运维边界、本地工程命令、版本同步、配置项与错误码）→ `/manual/foundation/approvals/reference/cli/`
- 仍需同步主仓库与商业仓库的审批插件 README（`app-plugin-approvals`、`app-plugin-approvals-pro`、`app-plugin-approval-flows-example`）中的外链，再在下线 PR 中删除旧 `core/using-plugins/approvals/` 并上线对应 301。

### 2. 清理站内旧直链（不依赖 301 硬扛）

截至当前基线，英文 `doc/content/` 中（不含 `core/` 与 `getting-started/` 目录自身）仍有 **147 处相对链接**指向旧目录（各已翻译语种同理）：

- `doc/content/manual/`：53 处（31 个文件，含上述 14 处审批开发参考链接）
- `doc/content/apps/`：37 处（16 个文件，覆盖 NocoCRM、NocoITAM、NocoSupport）
- `doc/content/guides/`：57 处（23 个文件，含 FAQ）

删除旧目录时，`pnpm doc:build` 的链接校验会自动列出所有残留断链，应在同一 PR 中全部改为直链 `/manual/`、`/develop/` 或 `/studio/`。

## 三、正式下线切换清单

1. **迁出审批开发参考 6 页**，并确定其最终目标路径，更新 `manual/foundation/approvals/` 内链与插件 README 外链。
2. **清理全站内链**：将 `manual/`、`apps/`、`guides/`（全部语种）中指向 `/getting-started/` 与 `/core/` 的相对链接全部改为直链；同时更新 `homepage/content/pages/core.body.html` 中指向 `/core/` 与 `/core/using-plugins/overview/` 的链接。
3. **切换审批开发参考的 301**：前两步部署上线后，按第七节更新 EdgeScript，在模拟环境验证后发布到生产环境，确认 6 页及其旧别名返回 `301` 且一跳直达 `200`。必须先于删除旧目录：这样没有 404 空窗，回滚规则后旧页面也还在。
4. **更新 `doc/docs.config.ts` 与首页归属**：
   - 删除 `getting-started` 与 `core` 两个分区；
   - 将原挂在 `getting-started` 上的 `extra: ['index']` 移到 `manual` 分区；
   - 同步移除 `homepage/src/lib/config.mjs` 中 `DOCS_V3` 里不再需要的旧目录名（保留 `core` 与 `getting-started` 直至外链全部迁移完成，以确保旧文章的 `/zh-CN/core/`、`/ja-JP/core/` 能正确命中对应语种 301）。
5. **写入精确映射并拍平历史跳链**：
   - 将下方「四、旧 `/getting-started/` 5 页」「五、旧 `/core/` 163 页」「六、历史旧重定向拍平表」写入 `doc/astro.config.ts`（展开至 `''`、`'/zh-CN'`、`'/ja-JP'`），消除全部二级跳链；
   - 同步将 `doc/astro.config.ts` 中的 `approvalRedirects` 指向审批开发参考的新路径。
6. **删除旧目录并校验**：删除 `doc/content/{,zh-CN/,ja-JP/,de-DE/,fr-FR/,id-ID/,vi-VN/}{getting-started,core}/`，运行 `pnpm doc:test`、`pnpm doc:build`、`pnpm homepage:test`、`pnpm homepage:figs`、`pnpm homepage:build`。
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
| `/core/using-plugins/approvals/` | 审批开发参考 | `/manual/foundation/approvals/reference/files/` | `manual` |
| `/core/using-plugins/approvals/actions/` | 审批操作 | `/manual/foundation/approvals/reference/extensions/` | `manual` |
| `/core/using-plugins/approvals/cli/` | 命令行与配置 | `/manual/foundation/approvals/reference/cli/` | `manual` |
| `/core/using-plugins/approvals/files/` | 审批目录文件 | `/manual/foundation/approvals/reference/files/` | `manual` |
| `/core/using-plugins/approvals/form-pages/` | 自定义表单页 | `/manual/foundation/approvals/reference/form-pages/` | `manual` |
| `/core/using-plugins/approvals/hooks/` | 钩子与通知事件 | `/manual/foundation/approvals/reference/hooks/` | `manual` |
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

`doc/astro.config.ts` 中的这些历史规则大多仍指向 `/getting-started/` 或 `/core/`，下线旧分区时需同步拍平为直指最终页面（均按对应语种展开）。除最后一行外，线上已由 EdgeScript 一跳直达最终目标：

| 历史旧路径 | 原指向（将失效） | 拍平后的最终目标 |
| --- | --- | --- |
| `/start/what-is-nocobase/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/start/glossary/` | `/getting-started/what-is-nocobase/` | `/manual/` |
| `/start/`、`/getting-started/` | 无（原为 404） | `/manual/` |
| `/start/from-v2/`、`/getting-started/from-v2/` | `/guides/faq/from-v2/`（已是最终页面） | `/guides/faq/from-v2/` |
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
| `/core/using-plugins/collaboration/{approval,task-center}/` | `/manual/foundation/approvals/overview/`（已是最终页面） | 同左 |
| `/core/using-plugins/collaboration/{approvals,approval-flows}/*`（使用手册部分） | `approvalRedirects` 中对应的 `/manual/foundation/approvals/*`（已是最终页面） | 同左 |
| `approvalRedirects` 中的 `actions-and-extensions/`、`form-pages/`、`reference/`（3 组 × 3 个前缀） | `/core/using-plugins/approvals/{actions,form-pages,cli}/` | 分别直指 `/manual/foundation/approvals/reference/extensions/`、`/manual/foundation/approvals/reference/form-pages/`、`/manual/foundation/approvals/reference/files/` |

## 七、阿里云 CDN EdgeScript 301 规则参考

### 规则配置

`docs.nocobase.com` 只用一条规则 `v2_paths_to_nocode_301`：执行位置为请求处理开始（`head`），优先级 `0`，Break 开启。`head` 规则先于缓存和 `back_to_origin_url_rewrite` 执行，`deploy-cdn.mjs` 发版不会改动它。脚本按顺序执行，第一条命中的生效：

| 顺序 | 内容 | 状态 |
| --- | --- | --- |
| 1 | `/v1/zh-CN`、`/v1/ja-JP` 到新文档首页 | 已上线 |
| 2 | `/en/`、`/cn/`、`/ja/`、`/de/`、`/fr/`、`/id/`、`/vi/` 首页到新文档首页 | 已上线 |
| 3 | 拆出语种和路径，先查精确映射表，再走目录兜底；审批开发参考及其旧别名除外 | 已上线 |
| 4 | `/en/` 加新分区名的地址去掉 `/en` | 已上线 |
| 5 | `packages/shared/v2-redirect-prefixes.txt` 中的路径和 `/en/` 到 `nocode.docs.nocobase.com` | 已上线 |

第 3、4 步必须在第 5 步之前，否则 `/en/core/` 会被转到 `nocode.docs.nocobase.com` 并返回 404。

### 语法要点

- 301 写作 `rewrite(url, 'redirect', 301)`，保留原查询参数；没有 `'permanent'` 这个 flag。跳到其他域名时用 `'enhance_redirect'`，并自行拼上 `$request_uri`。
- `match_re` 只返回真假。取捕获组用 `m = capture_re(...)`，再 `get(m, 1)`。
- 每条规则都判断 `not(handled)`，命中后设 `handled = true`。
- 映射表用字典字面量，可以跨行。脚本主函数最多 200 个局部变量，逐条 `set()` 建表会被控制台拒绝。
- 当前脚本约 23.5 KB，单条规则加字典字面量，阿里云 CDN 可以直接接受，不用拆分。

### 映射表与目录兜底（已上线）

第 3、4 步如下。映射表共 178 条，内容为第四、五、六节，与目录兜底结果相同的行已省略，这里只列几条。完整脚本在控制台的生产环境中查看。

```text
# 3. lang 为语种前缀（英文和 /en/ 为空），key 为去掉语种、结尾的 /、/index.html、/index.md 和 .md 的路径
lang = ''
path = $uri
if match_re($uri, '^/(zh-CN|ja-JP|de-DE|fr-FR|id-ID|vi-VN)/') {
    m = capture_re($uri, '^(/[^/]+)(/.*)$')
    lang = get(m, 1)
    path = get(m, 2)
}
if match_re($uri, '^/en/') {
    m = capture_re($uri, '^/en(/.*)$')
    path = get(m, 1)
}
m = capture_re(path, '^(/.*?)(/index\.html|/index\.md|\.md|/)?$')
key = get(m, 1)

# 审批开发参考及其旧别名保持 200
if not(match_re(key, '^/core/using-plugins/(approvals(/|$)|collaboration/(approvals|approval-flows)/(actions-and-extensions|form-pages|reference)$)')) {
    if and(not(handled), match_re(key, '^/(core|getting-started|start|guides/upgrade-core)(/|$)')) {
        to = [
            '/core/developing-apps/project-structure' = '/develop/app/start/project-structure/',
            '/guides/upgrade-core' = '/manual/operations/upgrade/',
            '/start/from-v2' = '/guides/faq/from-v2/'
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
}

# 4. /en/ 加新分区名
if and(not(handled), match_re($uri, '^/en/(core|studio|guides|manual|develop|apps|getting-started|faq|start)(/|$)')) {
    rewrite(path, 'redirect', 301)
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
| 6 | `^/(getting-started\|start)(/\|$)` | `/manual/` |
| 7 | `^/core/using-plugins(/\|$)` | `/manual/foundation/plugins/` |
| 8 | `^/core/architecture/multi-tenant(/\|$)` | `/manual/platform/multi-tenant/overview/` |
| 9 | `^/core/architecture/multi-portal(/\|$)` | `/develop/portal/start/when-to-write/` |
| 10 | `^/core/deployment(/\|$)` | `/manual/operations/deployment/overview/` |
| 11 | `^/core(/\|$)` | `/develop/` |

精确映射必须写进 EdgeScript，不能留给 `doc/astro.config.ts` 的静态跳页：`^/core(/|$)` 在回源前就返回 301，请求到不了 Astro 生成的页面。

### 审批开发参考（迁出后发布）

去掉第 3 步外层的 `if not(...)`，在映射表之后、目录兜底之前加入：

```text
# 审批旧页面映射（统一指向使用手册 › 审批 › 开发参考）
if and(not(handled), match_re(key, '^/core/using-plugins/approvals$')) {
    rewrite(concat(lang, '/manual/foundation/approvals/reference/files/'), 'redirect', 301)
    handled = true
}
if and(not(handled), match_re(key, '^/core/using-plugins/approvals/actions$')) {
    rewrite(concat(lang, '/manual/foundation/approvals/reference/extensions/'), 'redirect', 301)
    handled = true
}
if and(not(handled), match_re(key, '^/core/using-plugins/approvals/(files|cli|hooks|form-pages)$')) {
    m = capture_re(key, '^/core/using-plugins/approvals/(.*)$')
    rewrite(concat(lang, '/manual/foundation/approvals/reference/', get(m, 1), '/'), 'redirect', 301)
    handled = true
}
```

`collaboration/{approvals,approval-flows}/` 下的 `actions-and-extensions`、`form-pages`、`reference` 分别到 `/manual/foundation/approvals/reference/extensions/`、`/manual/foundation/approvals/reference/form-pages/`、`/manual/foundation/approvals/reference/files/`，写在同一位置。

### 发布与验证

1. 保存当前生产脚本，用于回滚。
2. 在控制台的模拟环境中从生产环境复制规则，替换脚本，发布到模拟环境。
3. 解析 `staging.myalicdn.com` 得到测试 IP，用 `curl -sI --resolve docs.nocobase.com:443:<IP> <URL>` 验证。本机有代理时 `--resolve` 可能不生效：把 IP 换成 `192.0.2.1`，仍有响应就说明请求没有到达模拟环境。
4. 通过后发布所有规则到生产环境，再去掉 `--resolve` 验证一遍。
