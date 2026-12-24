# 多租户文档整合方案（`/core` 合并入 `/manual/platform/multi-tenant/`）

## 1. 背景与判断

多租户是一个独立的企业级运营与运维平台，读者主要是服务商的管理员、发版、运营、运维和客服，不属于代码开发文档（`/develop/`）。后续 `/core/` 下线时，原 `/core/architecture/multi-tenant/` 的实操内容应当整合归入 `/manual/platform/multi-tenant/`。

### 现有两套文档对比

| 维度 | 现有 `/manual/platform/multi-tenant/`（5 篇，306 行） | 现有 `/core/architecture/multi-tenant/`（11 篇，1,442 行） |
| --- | --- | --- |
| **可执行性** | 全篇 **0 段命令**。缺少平台端 Docker Compose 完整部署步骤、远程节点安装/维护命令及排障细节，读者照着做不完 | 共 **15 段可执行命令**（`chown 1000`、`config init`、`docker-compose.yml`、远程节点安装/systemd/重接/排障、版本包构建上传），可真正落地 |
| **产品功能覆盖** | **更新更全**：包含品牌白标与地址变更一键同步、登录与安全策略（TOTP / 密码过期 / 5 次锁定 / IP 白名单）、五类预置角色与租户范围分权、内置 AI 助手诊断、只读排查三档开关、回收站、待审批队列 | **偏旧**：缺少上述近期新增功能，部分描述停留在早期版本 |
| **图片质量** | 11 张**新版高清中文 `.webp`** 截图 + 2 张 `::figure` 架构图 | 42 张旧版 `.png` 截图（部分界面已改版） |
| **目录粒度** | 偏粗（5 篇，部署与运维被压缩成概览摘要） | 略碎（11 篇，其中 `upgrade` 59 行、`alerts` 62 行、`accounts-and-ops` 77 行、`backups` 80 行） |

### 核心处理原则

**不做粗暴“原样覆盖”，而是「以 `/core/` 的完整实操步骤、可执行命令与排障为主体，融合 `/manual/` 新增的产品能力、高清中文 `.webp` 截图与架构图」。**

---

## 2. 目标目录结构与内容融合清单（推荐 9 篇）

将目录落在 `doc/content/{,zh-CN/,ja-JP/}manual/platform/multi-tenant/`，按服务商真实落地顺序排列：

| 序号 | 目标文件（slug） | 标题 | 主体来源（`/core/`） | 需融进的新增内容（`/manual/`） | 复用新版截图（`/manual/`） |
| --- | --- | --- | --- | --- | --- |
| 1 | `overview.md` | 概览 | `core/overview.md` | 保留 `manual/overview.md` 主干：驾驶舱说明、一租户一应用与多门户套餐示例、三种交付模式、三层权限边界、内置 AI 助手与阅读导航 | `multi-tenant-overview-zh.webp` + `::figure multi-tenant-roles` + `::figure multi-tenant-deployment` |
| 2 | `deploy-platform.md` | 部署平台端 | `core/platform/run.md`（完整目录权限、`config init`、`config set --from-env`、`docker-compose.yml`、License Key、时区、健康探针 `/main/api/healthz` 与 `/main/api/platformHealth`、平台升级） | 融进 `manual/setup-and-security.md` 的「首次初始化」：品牌白标（全称/简称/Logo/主色/客服邮箱）、平台访问地址变更一键同步 | `multi-tenant-settings-zh.webp` |
| 3 | `accounts-and-security.md` | 账号、分权与安全 | `core/platform/accounts-and-ops.md`（平台账号创建、日志查看与操作记录） | 融进 `manual/setup-and-security.md` 的登录与安全策略（TOTP、密码复杂度与过期、5 次锁定、空闲退出、IP 白名单）、五类预置角色（运营/发版/运维/客服/厂商支持）、三档租户范围分权与 180 天审计 | `multi-tenant-security-zh.webp` |
| 4 | `publish-versions.md` | 应用、门户与发版 | `core/platform/publish-versions.md`（版本包构建准备、手动上传、修改名称图标、整理门户目录与常用组合、测试租户验证后发布） | 融进 `manual/apps-and-releases.md` 的 CI 自动推送 API Key、AI 自动生成更新说明；同时补入 PR #226 变更：创建/改造租户应用需使用企业版 `tenant` 模板/能力（`--template tenant` / `pnpm app:enable tenant --apply`）而非 `sub-app`，`tenant` 已包含平台登录、租户许可证同步及 `NOCOBASE_TENANT_ID` 声明（切勿重复声明） | `multi-tenant-versions-zh.webp`、`multi-tenant-portals-zh.webp` |
| 5 | `create-tenants.md` | 开通租户 | `core/platform/create-tenants.md`（准备租户管理员、四步向导、SQLite/PostgreSQL/MySQL 连接、部署节点选择逻辑、测试租户隔离与自动删除、私有化离线交付、失败续跑） | 精简旧测试人名文案，融进 `manual/tenants.md` 的开通完成说明与按正式租户一键建测试租户 | `multi-tenant-create-zh.webp` |
| 6 | `manage-tenants.md` | 管理租户与升级 | `core/platform/manage-tenants.md` + `core/platform/upgrade.md`（租户列表、详情页签、资源用量、改授权、失败自动还原与回滚、停用删除、私有化升级） | 融进 `manual/tenants.md` 与 `manual/apps-and-releases.md` 的 30 秒在线热生效、到期自动只读保护、合同编号留痕、审计留痕只读排查与客户三档开关、30 天内回滚、批量升级四组分类与 AI 诊断、回收站 | `multi-tenant-list-zh.webp`、`multi-tenant-detail-zh.webp`、`multi-tenant-upgrade-zh.webp` |
| 7 | `nodes.md` | 管理部署节点与实例 | `core/platform/nodes.md`（节点状态机、容量与磁盘排行、维护模式、节点问题排查、实例启停管理） | 融进 `manual/operations.md` 的待审批队列（`运维监控 › 待审批`）与平台备份依赖工具检查说明 | `multi-tenant-nodes-zh.webp` |
| 8 | `remote-nodes.md` | 接入远程节点 | `core/platform/remote-nodes.md`（前置环境、10 分钟安装命令、systemd 守护进程、验证开通、重新接入与撤销凭据、节点服务器日常维护与排障） | 融进 `manual/operations.md` 的内网优先/公网回退、版本包架构一致性提示与「先保持维护中」选项 | 按需保留旧命令输出，界面图优先复用 `multi-tenant-nodes-zh.webp` |
| 9 | `backups-and-alerts.md` | 备份恢复与监控告警 | `core/platform/backups.md` + `core/platform/alerts.md`（平台备份与租户备份边界、需自行备份场景、私有部署备份、告警阈值表、通知人、静默、通知文案与告警检测停止排查） | 融进 `manual/operations.md` 的中断备份 30 分钟心跳检测、外部备份登记、根因归并告警与 30 分钟超时升级 | `multi-tenant-alerts-zh.webp` |

> **可选变体（10 篇）**：如果希望「批量升级与回滚」独立查阅更醒目，可将第 6 篇拆回 `manage-tenants.md`（管理租户）与 `upgrade.md`（升级与回滚）两篇，其余 8 篇不变。

---

## 3. 旧截图与文案清理要点

1. **优先复用 `/manual/` 已有的 11 张 `.webp` 截图**（中文版用 `*-zh.webp`，英文/日文版用对应 `*.webp`），覆盖总览、系统设置、登录安全、应用版本、门户目录、租户列表、自动开通、租户详情、批量升级、部署节点、告警配置。
2. **清理旧 `/core/` `.png` 截图**：上述已有对应新版 `.webp` 的页面不再保留旧 `.png`；其余强依赖步骤图的位置（如四步向导中的数据库表单、测试租户卡片），按 `write-docs` 规范决定是否补拍 `.webp` 或改用精炼文字/表格替代，避免同一篇里新旧两代 UI 混杂。
3. **统一术语与风格**：
   - 遵循 `write-docs` 原则：首段先交代能力和目标，去掉“本篇介绍……”等废话，不留旧的 `Core` 措辞。
   - 所有目录与页面均标记 `minimumEdition: enterprise`（写在 `multi-tenant/meta.json` 自动继承，避免每页漏标）。
   - 三语（`en`、`zh-CN`、`ja-JP`）保持文件集合与 `meta.json` 完全一致。

---

## 4. URL 兼容性与 SEO 重定向更新

当前 `/manual/platform/multi-tenant/` 已上线 5 个 URL，且 `doc/astro.config.ts` 中已有部分历史重定向指向它们。切换为新结构时，需同步做好两类重定向（均展开为 `''`、`'/zh-CN'`、`'/ja-JP'` 三语，**禁止二次跳链**）：

### 4.1 保留/重定向原有 `/manual/platform/multi-tenant/*` URL

| 原 URL（已上线或历史重定向） | 新目标 URL |
| --- | --- |
| `/manual/platform/multi-tenant/` | `/manual/platform/multi-tenant/overview/`（不变） |
| `/manual/platform/multi-tenant/setup-and-security/` | `/manual/platform/multi-tenant/deploy-platform/` |
| `/manual/platform/multi-tenant/deploy-and-nodes/`（原旧重定向） | `/manual/platform/multi-tenant/deploy-platform/`（直接改终点） |
| `/manual/platform/multi-tenant/apps-and-releases/` | `/manual/platform/multi-tenant/publish-versions/` |
| `/manual/platform/multi-tenant/tenants/` | `/manual/platform/multi-tenant/manage-tenants/` |
| `/manual/platform/multi-tenant/tenants-and-releases/`（原旧重定向） | `/manual/platform/multi-tenant/manage-tenants/`（直接改终点） |
| `/manual/platform/multi-tenant/operations/` | `/manual/platform/multi-tenant/nodes/` |
| `/manual/platform/multi-tenant/upgrade-backup-ops/`（原旧重定向） | `/manual/platform/multi-tenant/backups-and-alerts/`（直接改终点） |

### 4.2 同步更新 `/core/architecture/multi-tenant/*` 1 对 1 映射（对接 `core-to-develop-redirects.md`）

| 旧 `/core/` URL | 整合后精准目标 URL |
| --- | --- |
| `/core/architecture/multi-tenant/overview/` | `/manual/platform/multi-tenant/overview/` |
| `/core/architecture/multi-tenant/platform/run/` | `/manual/platform/multi-tenant/deploy-platform/` |
| `/core/architecture/multi-tenant/platform/accounts-and-ops/` | `/manual/platform/multi-tenant/accounts-and-security/` |
| `/core/architecture/multi-tenant/platform/publish-versions/` | `/manual/platform/multi-tenant/publish-versions/` |
| `/core/architecture/multi-tenant/platform/create-tenants/` | `/manual/platform/multi-tenant/create-tenants/` |
| `/core/architecture/multi-tenant/platform/manage-tenants/` | `/manual/platform/multi-tenant/manage-tenants/` |
| `/core/architecture/multi-tenant/platform/upgrade/` | `/manual/platform/multi-tenant/manage-tenants/`（或拆 10 篇时指向 `upgrade/`） |
| `/core/architecture/multi-tenant/platform/nodes/` | `/manual/platform/multi-tenant/nodes/` |
| `/core/architecture/multi-tenant/platform/remote-nodes/` | `/manual/platform/multi-tenant/remote-nodes/` |
| `/core/architecture/multi-tenant/platform/backups/` | `/manual/platform/multi-tenant/backups-and-alerts/` |
| `/core/architecture/multi-tenant/platform/alerts/` | `/manual/platform/multi-tenant/backups-and-alerts/` |

---

## 5. 执行步骤

1. **确认目录粒度**：拍板采用 **9 篇**（升级合并在 `manage-tenants.md`）还是 **10 篇**（升级独立 `upgrade.md`），确认每篇大纲。
2. **先改写中文 9 篇**：逐篇以 `/core/` 实操步骤和命令为底座，合入 `/manual/` 新增能力、新版 `.webp` 截图与 `::figure`；更新 `zh-CN/manual/platform/multi-tenant/meta.json` 及 `manual/platform/overview.md` 中的链接。
3. **同步英文与日文**：按三语同构要求完成 `en`、`ja-JP` 对应页面与 `meta.json`。
4. **更新重定向与站内链接**：更新 `doc/astro.config.ts` 中原有 `multi-tenant` 重定向终点、同步更新 `doc/notes/core-to-develop-redirects.md`，以及检查站内所有指向 `manual/platform/multi-tenant/` 的链接。
5. **校验与预览**：运行 `pnpm doc:test` 和 `pnpm doc:build`，并在局域网预览中逐页核查排版、图片、代码块和侧边栏。
