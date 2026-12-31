---
title: 命令行
metaDescription: "审批插件手动安装与注册、应用 CLI 运维边界、pnpm nocobase approvals 本地工程命令、本地与版本同步、config.yml 配置项与开发期错误码参考。"
---

汇总审批插件手动安装注册、应用 CLI 运维边界、本地 `pnpm nocobase approvals` 工程命令、底层 `config.yml` 配置与开发期错误码。

## 手动安装与注册

日常可让 Coding Agent 直接完成启用。手动在应用根目录执行以下命令注册社区版：

```bash
pnpm nocobase plugin register approvals
```

该命令会在 `server/plugins.ts`、`client/plugins.ts`、`cli/plugins.ts` 三处写入注册（其中 CLI 注册同时挂载构建钩子，缺少时构建不会携带审批定义），生成并登记 `server/config/approvals.ts` 配置段（使用 `defineApprovalsConfig()`），并同步审批 Skill。

需要专业版设计器、在线 Agent、自定义表单页、跨库写回等能力时，先完成商业包授权配置（见[升级与版本切换](../../../manual/operations/upgrade.md)），再安装设计器代码编辑器依赖并一起注册两个插件（社区版在前，同时切换为 `defineApprovalsProConfig()`）：

```bash
pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
pnpm nocobase plugin register approvals approvals-pro
```

注册后重启应用生效。如需确认已暴露的审批公开服务 Token，查阅[服务 Token 索引](../../reference/service-tokens.md#agent审批与知识库)。

> [!NOTE]
> `@nocobase/app-plugin-approvals` 与已废弃的 `@nocobase/app-plugin-approval`、`@nocobase/app-plugin-task-center` 不共用数据表、路由和全局名称，不会自动读取或迁移旧插件数据。

## 应用 CLI 运维边界

已登录[应用 CLI](../cli/app-cli.md) 的运维管理员或授权的本机 Agent，可通过 `nocobase-app approvals` 对运行中的应用执行查询与运维操作（运行 `nocobase-app approvals --help` 查看当前账号可用命令）：

- **严格遵循角色权限**：命令以当前登录账号身份运行，权限边界与浏览器管理界面一致。
- **高风险操作仅限真人执行**：导入审批、启用版本、启停审批、删除审批或版本、查看与处理他人审批单、重试外部同步、执行待办交接均拒绝 Agent 调用；Agent 获授权后仅可用于查找人员（`people list`）、查询版本状态或预览交接范围（`preview-handover`）。
- **典型运维场景**：社区版在目标环境为候选版本补配处理人（见[多环境处理人](../../../manual/foundation/approvals/config.md#版本控制)）、排查外部同步失败的 `retryId`，或在终端查看版本与交付记录。

## 本地工程命令与构建验证

在应用源码根目录运行 `pnpm nocobase approvals <命令>` 处理本地审批目录与本地应用连接的数据库，不登录也不检查审批权限（加 `--json` 返回结构化结果，成功读 `result`，失败读 `error.code` 与 `error.details`；部署产物中仅保留 `check`）。专业版命令需在 `cli/plugins.ts` 中同时登记两个审批插件。

| 命令 | 版本 | 可用位置 | 作用 |
| --- | --- | --- | --- |
| `check [dir]` | 社区版 | 源码目录、部署产物 | 校验审批目录，不导入。`--offline` 离线仅查文件；`--version <no>` 按指定版本人员检查。有错误退出码为 1 |
| `test [dir]` | 社区版 | 源码目录 | 在临时 SQLite 库中运行 `tests/` 用例；`--only <id>`、`--tag <tag>` 筛选；有失败退出码为 1 |
| `build` | 社区版 | 源码目录 | 检查全部审批并复制到 `dist/approvals/`，生成 `manifest.json`（随 `pnpm build` 自动执行） |
| `verify <dir>` | 社区版 | 源码目录 | 核对解压后的部署产物与当前检出及构建清单一致 |
| `simulate <key> <no> --file <json>` | 专业版 | 源码目录 | 按给定数据预演路径、处理人和事件，不产生审批单 |
| `diff <key> <no>` | 专业版 | 源码目录 | 与父版本、指定版本（`--against <no>`）或本地目录（`--dir <path>`）对比差异 |
| `pull` / `status` / `push` | 专业版 | 源码目录 | 本地目录与本地数据库版本双向同步 |

CI 或手动发布前可在应用根目录依次执行：

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

可在干净检出中运行 `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` 验证解压产物与源码一致。

## 本地与版本同步

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

以下命令仅操作本地目录与本地开发数据库（不直连正式环境），且不会写入人员文件：

| 命令 | 作用 |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | 拉取指定版本到 `approvals/<key>/` 并建立绑定（`--current` 选当前版本，`--dir <path>` 指定目录） |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | 保留已有本地文件，仅建立绑定 |
| `pnpm nocobase approvals status <key>` | 查看本地文件与绑定版本各自的修改 |
| `pnpm nocobase approvals push <key>` | 将本地文件写回绑定版本并保留目标环境人员；加 `--as version` 作为新候选版本交付 |

两边均有改动时，先备份本地改动，将目标版本拉到临时目录合并后再用 `pull --version <no> --bind` 重新绑定。

## 配置项与环境变量

底层运行配置写在 `config.yml` 的 `approvals` 段，修改后重启应用生效。环境变量优先于 `config.yml`；**已设置但值为空的 `APPROVALS_*` 环境变量会阻止应用启动**。下表标注“专业版”的选项在注册 `@nocobase/app-plugin-approvals-pro` 后生效；未启用专业版时不要在配置或环境变量中声明这些项。

| 配置项 | 版本 | 取值 | 默认值 | 环境变量 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dir` | 社区版 | 路径 | `approvals/`（部署时为 `dist/approvals/`） | `APPROVALS_DIR` | 审批目录路径，相对路径按应用根目录解析 |
| `agentMaxSteps` | 专业版 | 正整数 | — | `APPROVALS_AGENT_MAX_STEPS` | 在线 Agent 每轮对话的模型步数上限 |
| `ui.packages` | 专业版 | npm 包名列表 | `[]` | `APPROVALS_UI_PACKAGES`（逗号分隔） | 允许自定义表单页额外导入的第三方包（需安装到应用 `dependencies`） |

## 开发期与编译错误码

以下为审批包定义、钩子类型检查与自定义表单页编译阶段常见错误码：

| 错误码 | 含义与处理 |
| --- | --- |
| `LOCALE_KEY_MISSING` | 引用的文案 key 在默认语言中不存在，审批包不会导入；补齐对应 key |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | 版本存在校验错误无法模拟或启用，或 `revision` 已过期需重新读取合并 |
| `HOOKS_SHAPE`、`HOOKS_METADATA_REQUIRED`、`HOOKS_DUPLICATE_ID`、`HOOKS_WHEN_INVALID` | 钩子文件路径、导出、`id`/`title`/`description`/`kind` 或 `when` 不符合规范 |
| `HOOKS_TYPE`、`HOOKS_UNKNOWN_FUNCTION`、`HOOKS_FUNCTION_NOT_READONLY`、`HOOKS_DATA_NOT_ALLOWED` | 钩子类型检查失败、调用了未在 `register()` 注册的函数、拦截型钩子调用了写函数，或访问了审批自有表 |
| `UI_COMPILE`、`UI_IMPORT` | 自定义表单页编译失败，或导入了未登记的 npm 包 |
| `INVALID_PACKAGE` | 上传的审批包 ZIP 格式或目录结构不合法 |
