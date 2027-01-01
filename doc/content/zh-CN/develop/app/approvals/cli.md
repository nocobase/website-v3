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

需要专业版设计器、在线 Agent、自定义表单页、跨库写回等能力时，先完成商业包授权配置（见[升级与版本切换](../../../manual/operations/upgrade.md)），再将两个插件放在同一条命令里注册（社区版在前，同时切换为 `defineApprovalsProConfig()`；设计器已不再依赖 `@codemirror/*` 与 `@lezer/highlight`，仅为其安装的旧项目可自行移除）：

```bash
pnpm nocobase plugin register approvals approvals-pro
```

注册后重启应用生效。专业版对 `@nocobase/app-plugin-agents` 与 `@nocobase/app-plugin-template-print` 为可选依赖：未安装或未注册时，其余专业版能力（设计器、并行审批、子流程、委托、加签、标准单据打印等）均可正常运行（对应隐藏 Agent 入口或停用 Word 模板打印）。如需确认已暴露的审批公开服务 Token，查阅[服务 Token 索引](../../reference/service-tokens.md#agent审批与知识库)。

> [!NOTE]
> `@nocobase/app-plugin-approvals` 与已废弃的 `@nocobase/app-plugin-approval`、`@nocobase/app-plugin-task-center` 不共用数据表、路由和全局名称，不会自动读取或迁移旧插件数据。

## 应用 CLI 运维边界

已登录[应用 CLI](../cli/app-cli.md) 的运维管理员或授权的本机 Agent，可通过 `nocobase-app approvals` 对运行中的应用执行查询与运维操作（运行 `nocobase-app approvals --help` 查看当前账号可用命令）：

- **按登录账号的权限判断**：命令以当前登录账号身份运行，权限与管理界面一致。Agent 也按同样的权限判断，例如获得 `documents/view` 后可以查看他人提交的审批单。
- **需要确认的命令**：下表“需确认”一列标有 ✓ 的命令，在本机运行时会先询问，非交互运行要加 `--yes`。在线 Agent 不能执行这些命令，会收到 `CONFIRMATION_REQUIRED`，加 `--yes` 也无效，需由人完成。
- **典型运维场景**：社区版在目标环境复制已用版本并补配处理人（`versions copy` + `versions env set`）、查询个人待办（`tasks list --box pending`）、排查外部同步失败的 `retryId`，以及专业版使用 `approvals subflows options / issues / source / sources / retry / reassign / continue` 运维子流程。

### 远程命令

CLI 访问默认关闭，先由管理员[开启](../../../manual/foundation/cli-and-mcp.md)。下表命令都以 `nocobase-app approvals` 开头，只列必填参数；完整参数见 `nocobase-app approvals <命令> --help`。

权限列省略了 `approvalFlows.` 前缀，`/` 分隔的权限有其一即可。`versions copy` 以及需要管理、配置、发布、删除或交接权限的命令，还需要同组的查看权限（`flows/view` 或 `documents/view`）。

| 命令 | 版本 | 权限 | 需确认 | 作用 |
| --- | --- | --- | --- | --- |
| `list` | 社区版 | `flows/view` | | 列出审批 |
| `get <key>` | 社区版 | `flows/view` | | 查看审批概况，含 `settingsRevision` 和当前版本 |
| `functions list` | 社区版 | `flows/view` | | 列出可在钩子中调用的已注册函数 |
| `roles list` | 社区版 | `flows/view` | | 列出可选为发起人或处理人的角色 |
| `people list` | 社区版 | `flows/configure` / `documents/manage` / `documents/handover` | | 查找人员及其用户 ID |
| `deliveries list <key>` | 社区版 | `flows/view` | | 查看审批的导入和交付记录 |
| `settings update <key> --revision --enabled` | 社区版 | `flows/publish` | ✓ | 开启或停用发起 |
| `delete <key>` | 社区版 | `flows/delete` | ✓ | 删除没有审批单的审批 |
| `versions list <key>` | 社区版 | `flows/view` | | 列出版本 |
| `versions get <key> <no>` | 社区版 | `flows/view` | | 查看版本的人员、缺失项和文件 |
| `versions copy <key> <no>` | 社区版 | `flows/configure` / `flows/manage` | | 复制为新的候选版本，连同人员 |
| `versions env set <key> <no>` | 社区版 | `flows/configure` | | 设置本环境的处理人 |
| `versions enable <key> <no> --revision` | 社区版 | `flows/publish` | ✓ | 使用某个版本 |
| `versions delete <key> <no>` | 社区版 | `flows/delete` | ✓ | 删除未使用的版本 |
| `tasks list` | 社区版 | — | | 列出自己的待办、已办和抄送 |
| `documents list` | 社区版 | `documents/view` | | 列出全部审批单 |
| `documents get <id>` | 社区版 | `documents/view` | | 查看审批单详情 |
| `documents events list <id>` | 社区版 | `documents/view` | | 查看审批单的动态 |
| `documents terminate <id> --request-id --reason` | 社区版 | `documents/manage` | ✓ | 终止审批单 |
| `options` | 专业版 | `flows/view` | | 列出设计时可选的节点、操作、角色和数据表 |
| `data options` | 专业版 | `flows/view` | | 列出钩子可访问的连接、表和字段 |
| `create` | 专业版 | `flows/manage` | | 新建审批 |
| `import` | 专业版 | `flows/manage` | ✓ | 导入审批包为候选版本 |
| `export <key> --version` | 专业版 | `flows/view` | | 将指定版本导出为 ZIP |
| `versions create <key>` | 专业版 | `flows/manage` | | 新建可编辑的候选版本 |
| `versions editor <key> <no>` | 专业版 | `flows/view` | | 查看版本的文件、诊断和修改人 |
| `versions edit <key> <no>` | 专业版 | `flows/manage` | | 修改版本的多个文件 |
| `versions file get <key> <no> <path>` | 专业版 | `flows/view` | | 读取单个文件 |
| `versions file put <key> <no> <path>` | 专业版 | `flows/manage` | | 写入单个文件 |
| `versions file delete <key> <no> <path> --revision` | 专业版 | `flows/manage` | | 删除单个文件 |
| `check <key> <no>` | 专业版 | `flows/view` | | 检查指定版本 |
| `diff <key> <no>` | 专业版 | `flows/view` | | 比较两个版本 |
| `simulate <key> <no>` | 专业版 | `flows/view` | | 按一组数据模拟流转路径 |
| `test run <key>` | 专业版 | `flows/manage` | | 运行测试用例 |
| `test get <runId>` | 专业版 | `flows/view` | | 查看测试结果 |
| `test cancel <runId>` | 专业版 | `flows/manage` | | 取消测试 |
| `preview-handover` | 专业版 | `documents/handover` | | 预览待办交接范围 |
| `handover` | 专业版 | `documents/handover` | ✓ | 执行待办交接 |
| `documents retry-external-sync <id> <effectId>` | 专业版 | `documents/manage` | ✓ | 重试失败的外部同步 |
| `subflows options` | 专业版 | `flows/view` | | 列出可作为子流程的审批及其字段 |
| `subflows issues` | 专业版 | `documents/view` | | 列出待处理的子流程异常 |
| `subflows source <id>` | 专业版 | `documents/view` | | 查看子流程审批单的来源 |
| `subflows sources --document-ids` | 专业版 | `documents/view` | | 批量查看待本人提交的子流程审批单的来源 |
| `subflows retry <nodeRunId> --attempt` | 专业版 | `documents/manage` | ✓ | 重试失败的子流程步骤 |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | 专业版 | `documents/manage` | ✓ | 更换子流程发起人 |
| `subflows continue <nodeRunId> --attempt` | 专业版 | `documents/manage` | ✓ | 跳过结果写回并继续 |

使用时注意：

- **`settings update`**：用 `--enabled=true` 或 `--enabled=false` 开启或停用发起；`--revision` 填 `approvals get <key>` 返回的 `settingsRevision`。设置已被他人修改时返回 `SETTINGS_CHANGED`，重新读取后再试。
- **`versions enable`**：默认同时开启发起，加 `--enable-flow=false` 保持原状态。
- **`test run`**：默认立即返回，测试在后台继续。加 `--wait-ms <毫秒>`（最大 6000）可等待结果；到时仍未完成，用 `test get <runId>` 查看。
- **`diff`**：加 `--summary-only` 时，每个文件只返回路径和改动类型，不返回内容。
- **`versions get`**：加 `--names-only` 只列文件路径，用 `--paths` 指定要读取的文件。
- **`check`**：返回 `valid`、`errors`（错误数）、`warnings`（警告数）和 `problems`（问题明细）。检查出错误时命令仍算执行成功，脚本中应判断 `valid`。
- **代码文件**：导入或修改钩子、自定义表单页等代码还需要 `flows/code`；修改正在使用的版本还需要 `flows/publish`。
- **使用范围**：`tasks list` 只支持个人登录或个人 API 密钥；`export` 需要下载文件，在线 Agent 不能使用。

## 本地工程命令与构建验证

在应用源码根目录运行 `pnpm nocobase approvals <命令>` 处理本地审批目录与本地应用连接的数据库，不登录也不检查审批权限（加 `--json` 返回结构化结果，成功读 `result`，失败读 `error.code` 与 `error.details`；部署产物中仅保留 `check`）。专业版命令需在 `cli/plugins.ts` 中同时登记两个审批插件。

| 命令 | 版本 | 可用位置 | 作用 |
| --- | --- | --- | --- |
| `check [dir]` | 社区版 | 源码目录、部署产物 | 校验审批目录，不导入。`--offline` 离线检查（加载已注册插件与部门条件）；`--version <no>` 按指定版本人员检查。有错误退出码为 1 |
| `list` / `versions list <key>` | 社区版 | 源码目录 | 查看本地开发库中的审批及版本列表（无需重启服务） |
| `import <dir>` / `enable <key>` / `disable <key>` | 社区版 | 源码目录 | 在本地开发环境中直接导入候选版本（含 Word 模板）或启停审批，支持 `--dry-run`（仅限开发环境，绕过应用权限） |
| `test [dir]` | 社区版 | 源码目录 | 在临时 SQLite 库中运行 `tests/` 用例；`--only <id>`、`--tag <tag>` 筛选；有失败退出码为 1 |
| `build` | 社区版 | 源码目录 | 检查全部审批并复制到 `dist/approvals/`，生成 `manifest.json`（随 `pnpm build` 自动执行） |
| `verify <dir>` | 社区版 | 源码目录 | 核对解压后的部署产物与当前检出及构建清单一致 |
| `simulate <key> <no>` | 专业版 | 源码目录 | 按 `--file <json>` 或行内 `--applicant` / `--values` / `--action-steps` 预演路径与事件（`--path-only` 跳过钩子事务），不产生审批单 |
| `diff <key> <no>` | 专业版 | 源码目录 | 与父版本、指定版本（`--against <no>`）或本地目录（`--dir <path>`）对比差异，加 `--summary-only` 省略文件内容 |
| `sync pull` / `sync status` / `sync push` | 专业版 | 源码目录 | 本地目录与本地数据库版本双向同步 |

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
| `pnpm nocobase approvals sync pull <key> --version <no>` | 拉取指定版本到 `approvals/<key>/` 并建立绑定（`--current` 选当前版本，`--dir <path>` 指定目录） |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | 保留已有本地文件，仅建立绑定 |
| `pnpm nocobase approvals sync status <key>` | 查看本地文件与绑定版本各自的修改 |
| `pnpm nocobase approvals sync push <key>` | 将本地文件写回未使用的绑定候选版本并保留目标环境人员 |

两边均有改动时，先备份本地改动，将目标版本拉到临时目录合并后再用 `sync pull --version <no> --bind` 重新绑定；需交付独立新候选版本时，使用 `pnpm nocobase approvals import <dir>`。

## 配置项与环境变量

底层运行配置写在 `config.yml` 的 `approvals` 段，修改后重启应用生效。环境变量优先于 `config.yml`；**已设置但值为空的 `APPROVALS_*` 环境变量会阻止应用启动**。下表标注“专业版”的选项在注册 `@nocobase/app-plugin-approvals-pro` 后生效；未启用专业版时不要在配置或环境变量中声明这些项。

| 配置项 | 版本 | 取值 | 默认值 | 环境变量 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dir` | 社区版 | 路径 | `approvals/`（部署时为 `dist/approvals/`） | `APPROVALS_DIR` | 审批目录路径，相对路径按应用根目录解析 |
| `timeZone` | 社区版 | IANA 时区 | 服务器时区 | `APPROVALS_TIME_ZONE` | 计算所有审批单据编号日期所用的时区（如 `Asia/Shanghai`） |
| `agentMaxSteps` | 专业版 | 正整数 | `200` | `APPROVALS_AGENT_MAX_STEPS` | 新建在线审批会话每轮对话的模型步数上限 |
| `env.file` | 专业版 | 名称 | 不设置（读 `env.json`） | `APPROVALS_ENV_FILE` | 例如 `prod` 读 `env.prod.json`，不存在时不退回 `env.json` |
| `ui.packages` | 专业版 | npm 包名列表 | `[]` | `APPROVALS_UI_PACKAGES`（逗号分隔） | 允许自定义表单页额外导入的第三方包（需安装到应用 `dependencies`） |

`approvals.agent` 已弃用并忽略，在线 Agent 的修改范围完全由审批角色权限控制。

## 开发期与编译错误码

以下为审批包定义、钩子类型检查与自定义表单页编译阶段常见错误码：

| 错误码 | 含义与处理 |
| --- | --- |
| `LOCALE_KEY_MISSING` | 引用的文案 key 在默认语言中不存在，审批包不会导入；补齐对应 key |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | 版本存在校验错误无法模拟或启用，或 `revision` 已过期需重新读取合并 |
| `HOOKS_SHAPE`、`HOOKS_METADATA_REQUIRED`、`HOOKS_DUPLICATE_ID`、`HOOKS_WHEN_INVALID` | 钩子文件路径、导出、`id`/`title`/`description`/`kind` 或 `when` 不符合规范 |
| `HOOKS_TYPE`、`HOOKS_UNKNOWN_FUNCTION`、`HOOKS_FUNCTION_NOT_READONLY`、`HOOKS_DATA_NOT_ALLOWED` | 钩子类型检查失败、调用了未在 `register()` 注册的函数、拦截型钩子调用了写函数，或访问了审批自有表 |
| `UI_COMPILE`、`UI_IMPORT` | 自定义表单页编译失败，或导入了未登记的 npm 包 |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | 并行审批分支不足 2 个、子流程目标/发起人/字段映射不合法，或单据编号格式不合法 |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | 警告 `flow.json` 写了固定用户/部门 ID（应改用 `env` 或角色）；或目标环境缺少引用的部门/角色导致版本不可用 |
| `INVALID_PACKAGE` | 上传的审批包 ZIP 格式或目录结构不合法 |
