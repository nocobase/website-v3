---
title: 命令行与配置
description: 审批的命令行、config.yml 配置项与环境变量、权限和错误码。
deprecated: true
---

## CLI

### 本地命令

在应用仓库根目录运行 `pnpm nocobase approvals <命令>`。这些命令处理本地文件和本地应用连接的数据库，不登录，也不检查审批权限。部署产物里只有 `check`，其余命令只能在应用源码目录里使用。加 `--json` 输出结构化结果：成功时读 `result`，失败时读 `error.code` 和 `error.details`。专业版的命令需要在 `cli/plugins.ts` 里同时登记两个审批插件。

| 命令 | 版本 | 在哪里可用 | 作用 |
| --- | --- | --- | --- |
| `check [dir]` | 社区版 | 源码目录、部署产物 | 检查一个审批目录，或审批目录下的每个审批，不会导入。`--offline` 不加载应用，只检查文件；`--env prod` 检查 `env.prod.json` 的人员（专业版）；`--version <no>` 按这个版本已保存的人员检查一个审批目录。有错误时退出码为 1 |
| `test [dir]` | 社区版 | 源码目录 | 在临时 SQLite 数据库里运行 `tests/` 下的用例。`--only <id>`、`--tag <tag>` 选择用例。用例失败时退出码为 1 |
| `build` | 社区版 | 源码目录 | 检查全部审批并复制到 `dist/approvals/`，生成 `manifest.json`。注册 CLI 后随 `pnpm build` 自动运行 |
| `verify <dir>` | 社区版 | 源码目录 | 核对解压后的部署产物里的审批与当前检出和构建清单是否一致 |
| `simulate <key> <no> --file <json>` | 专业版 | 源码目录 | 按给定的申请人和字段值计算路径、处理人和事件，不产生审批单 |
| `diff <key> <no>` | 专业版 | 源码目录 | 和父版本比较；`--against <no>` 和指定版本比较，`--dir <path>` 和本地目录比较 |
| `pull <key>`、`status <key>`、`push <key>` | 专业版 | 源码目录 | 本地目录与版本同步，见[本地与版本同步](#本地与版本同步) |

查看版本、查找和设置人员、启用版本等操作针对运行中的应用，使用下面的应用 CLI 命令。

### 应用 CLI 命令

运行中的应用通过[应用 CLI](../../../manual/foundation/cli-and-mcp.md) 提供 `approvals …` 命令，例如 `nocobase-app approvals list`。先登录目标环境；命令以登录者的身份执行，逐个检查审批权限。`approvals --help` 列出当前身份可用的命令，`<命令> --help` 查看参数。

社区版和专业版都有：

| 分组 | 命令 |
| --- | --- |
| 审批 | `approvals list`、`get`、`settings update`、`delete` |
| 版本 | `approvals versions list`、`get`、`enable`、`env set`、`delete` |
| 人员 | `approvals people list` |
| 交付记录 | `approvals deliveries list` |
| 审批单 | `approvals documents list`、`get`、`events list`、`terminate` |

专业版增加的命令如下。在线 Agent 也用它们工作，但 `import`、`retry-external-sync`、`tasks list` 和 `handover` 只能由人执行：

| 分组 | 命令 |
| --- | --- |
| 审批 | `approvals create`、`export`、`import` |
| 版本 | `approvals versions create`、`copy`、`editor`、`edit`、`file get / put / delete` |
| 检查与测试 | `approvals check`、`simulate`、`diff`、`test run / get / cancel` |
| 查询 | `approvals options`、`data options`、`functions list` |
| 审批单和待办 | `approvals documents retry-external-sync`、`tasks list`、`preview-handover`、`handover` |

例如，在目标环境里按名字查找用户，再给一个版本的环节指定人员：

```bash
nocobase-app approvals people list --q mike
nocobase-app approvals versions get expense-claim 2 --json
nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<用户 ID>"]}}'
```

有“配置审批人员”或“管理审批”权限就能使用 `people list`，专业版有“待办交接”权限也可以。`versions env set` 需要“配置审批人员”，修改当前版本的人员时还需要“管理审批流程”；`--revision` 填 `versions get` 返回的 `revision`；`--nodes` 按节点 key 写用户 ID，也可以用 `--file` 从 JSON 文件读取。

在专业版中，高风险的审批操作必须由人执行：导入、使用版本、启停审批、删除，以及查看和处理审批单的接口都拒绝 Agent 调用。待办交接也由人执行，Agent 获授权后只能用 `people list` 查找人员、用 `preview-handover` 预览。在社区版中，Agent 被授予了相应权限、所代表的人也有这些权限时，可以使用版本、启用审批、删除和终止，但不能发起或处理审批单。

## 随应用构建和导入

### 检查、测试和构建

在应用根目录依次运行：

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

- `check --offline` 只检查文件，不认识[按部门和上级选人](files.md#按部门和上级选人)，也读不到[服务端函数](hooks.md#调用服务端函数)的返回类型；不带 `--offline` 时加载应用，还会对照开发数据库检查角色和人员。有错误时命令以非零状态退出，只有警告时不会。
- `test` 在临时数据库里用测试人员运行 `tests/` 下的用例，不碰应用数据。
- `pnpm build` 会再检查一遍所有审批，有错误时构建失败；通过后把 `approvals/` 复制到 `dist/approvals/`，并生成 `manifest.json`，记录每个审批的内容 hash 和构建时的提交号。

社区版检查时，专业版才有的文件和配置项（例如 `env.prod.json`、`notifications.json`、`steps/`、投票）报 `FEATURE_UNAVAILABLE`，整个审批包不会导入。注册专业版插件，或删掉这些内容；值为 `false` 的专业版配置项也要整项删除。

发布前可以在干净的检出里运行 `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh`：它构建应用、解压产物，再核对产物里的审批定义和源码一致。只部署构建成功的产物。

### 启动时导入

开启启动导入（`approvals.import.enabled`，默认开启）时，应用每次启动都检查部署目录里的所有审批：

- **新的审批**：导入为 V1，作为当前版本，审批保持停用。
- **有变化的交付**：生成一个候选，或复用内容相同的已有候选，当前版本不变。
- **没有变化的交付**：跳过。同一份交付反复重启只处理一次；只改了提交号或测试用例不算变化。
- **读不了或导入失败的审批**：在启动日志里按 key 记录，当前版本保持不变，其余审批照常导入。

删除一个交付生成的候选，等于放弃这次交付：同一个包重启也不会再生成它。需要找回时，交付一份内容或人员不同的定义；专业版也可以显式导入这个审批包。

专业版在版本历史的“Git 交付记录”里查看导入结果。社区版看启动日志，版本来源用应用 CLI 的 `approvals versions list <key> --json` 查看（`origin.commit` 和 `hash`），可与 `dist/approvals/manifest.json` 对照。

## 本地与版本同步

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

同步命令需要在 `cli/plugins.ts` 里同时登记两个审批插件的命令。它们在应用仓库里运行，读写本地文件和本地应用连接的数据库，不会连到正式环境。这里的“线上版本”指这个数据库里的版本，例如你在本地应用的设计器里改过的版本：

| 命令 | 作用 |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | 把指定版本拉到 `approvals/<key>/` 并建立绑定；`--current` 选当前版本，`--dir <path>` 指定目录 |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | 已有 Git 源码时只建立绑定，保留本地文件 |
| `pnpm nocobase approvals status <key>` | 查看本地文件和绑定版本各自的改动 |
| `pnpm nocobase approvals push <key>` | 把本地文件写回绑定的版本，保留目标环境的人员配置 |
| `pnpm nocobase approvals push <key> --as version` | 把目录作为一个新的候选版本交付，等人选择使用 |

两边都改过时，`push` 和 `pull` 会提示冲突：先备份本地改动，把线上版本拉到另一个目录比较合并，再用 `pull --version <no> --bind` 重新绑定，然后检查和测试。`push` 和 `pull` 不写人员文件。

正式环境里改过的审批，用设计器导出审批包后合并到仓库，见[同步线上改动](../../../manual/foundation/approvals/versions.md#同步线上改动)。

## 配置项与环境变量

配置写在 `config.yml` 的 `approvals` 段，改后重启应用生效。环境变量优先于 `config.yml`；设置了但为空的 `APPROVALS_*` 变量会阻止应用启动。社区版出现专业版的配置项时报 `FEATURE_UNAVAILABLE`，应用不启动。

| 配置项 | 版本 | 取值 | 默认 | 环境变量 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `import.enabled` | 社区版 | `true` / `false` | `true` | `APPROVALS_IMPORT` | 启动时是否从审批目录导入；每次交付都只生成或复用候选版本 |
| `import.only` | 社区版 | `all` / `new` | — | `APPROVALS_IMPORT_ONLY` | 已弃用，不再限制导入哪些审批 |
| `dir` | 社区版 | 路径 | `database/` 旁的 `approvals/`，部署时为 `dist/approvals/` | `APPROVALS_DIR` | 审批目录，相对路径按应用根目录解析 |
| `agent` | 专业版 | `true` / `false` | `true` | — | 在线 Agent 能否新建审批、修改候选版本 |
| `agentMaxSteps` | 专业版 | 正整数 | — | `APPROVALS_AGENT_MAX_STEPS` | 在线 Agent 每轮对话的模型步数上限 |
| `env.file` | 专业版 | 名称 | 不设置，读 `env.json` | `APPROVALS_ENV_FILE` | 例如 `prod` 读 `env.prod.json`，文件不存在时不提供人员，也不退回 `env.json` |
| `ui.packages` | 专业版 | npm 包名列表 | `[]` | `APPROVALS_UI_PACKAGES`（逗号分隔） | 自定义页面还能导入的包，需装在应用的 `dependencies` 里；`lucide-react` 总是可用 |

`draft`、`activateOnSave`、`editable` 和 `import.activate` 已经移除：在线修改和 Git 交付在每个环境都可以并存，由权限决定谁能在线修改，每次交付都由人选择使用。配置了这些项时启动日志会提示它们不再生效。

`pnpm nocobase plugin register approvals` 会新建 `server/config/approvals.ts`，并在 `server/config/index.ts` 里登记 `approvals` 配置段。登记后，`pnpm nocobase config check` 会校验 `approvals`，`config set approvals.<item>=<value>` 写入前会校验，`config variables` 会列出这些环境变量。社区版生成的文件是：

```ts
// server/config/approvals.ts
import {
  defineApprovalsConfig,
  type ApprovalsConfigInput,
} from '@nocobase/app-plugin-approvals/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

const approvals: AppConfigFactory<ApprovalsConfigInput> =
  defineApprovalsConfig();

export default approvals;
```

用 `pnpm nocobase plugin register approvals approvals-pro` 注册专业版时，这个文件换成专业版的配置，命令行和服务端共用专业版的配置项：

```ts
// server/config/approvals.ts
import { defineApprovalsProConfig } from '@nocobase/app-plugin-approvals-pro/server';

const approvals: ReturnType<typeof defineApprovalsProConfig> =
  defineApprovalsProConfig();

export default approvals;
```

`plugin unregister approvals-pro` 会换回社区版的文件。你改过这个文件时，命令保留它并提示文件名，需要自己换成对应的工厂；注册了专业版却仍用社区版的工厂时，启动会列出缺少的配置项。早先注册过插件、但还没有这个文件的应用，重新运行注册命令即可补上。

没有登记时，审批插件仍然读取并使用这一段，但 `config check` 只提示 `approvals` 不是已知的配置段，`config set` 写入时不做审批相关的检查，空的 `APPROVALS_*` 变量要到启动时才被拦下。登记后，这两个命令也会拦截空变量。用到审批插件的应用都建议登记。

不合法的值会让应用启动失败；配置了不生效的项会在启动时提示。

## 权限

审批的权限在 **系统设置 › 角色与权限** 中授予：在“系统设置”页签里，“审批管理”一行同时列出页面，以及“审批流程”和“审批”两项业务的操作。角色要能打开“审批管理”页面（`page:settings.approvals/access`），并至少勾选“查看审批流程”或“查看全部审批”之一；只有其中一项时，进不了审批管理。审批中心不需要授权，所有登录的人都能打开，只看到自己的审批单和待办。

| 业务 | 界面名称（动作） | 能做什么 | 授予在线 Agent（专业版） |
| --- | --- | --- | --- |
| 审批流程（`approvalFlows.flows`） | 查看审批流程（`view`） | 打开审批管理的“流程”页签和设计器（社区版为只读视图），查看审批、版本和设置 | 单独勾选后可以 |
| | 管理审批流程（`manage`） | 新建和设计审批、编写钩子和自定义页面代码、运行测试、导入和使用版本、启停审批。角色编辑器把它标为高风险，相当于系统管理员 | 要为 Agent 单独勾选，之后它可以修改版本；使用版本和启停审批只能由人 |
| | 配置审批人员（`configure`） | 给还没发起过审批单的版本指定本环境的人员，只能通过导入修改定义的环境也可以；修改当前版本的人员还需要“管理审批流程” | 单独勾选后可以 |
| | 删除审批流程（`delete`） | 删除没用过的非当前版本，删除没有审批单的审批 | 只能由人 |
| 审批（`approvalFlows.documents`） | 查看全部审批（`view`） | 打开审批管理的“单据”页签，查看全部审批单和详情 | 可以勾选，但只用于预览待办交接；查看审批单只能由人 |
| | 管理审批（`manage`） | 终止审批单，执行允许管理员使用的自定义操作；专业版还可以转交（管理员）、指定处理人、重试外部同步 | 只能由人 |

在线 Agent 选择“跟随当前用户（仅业务操作）”时，没有任何审批管理权限，查看和配置人员也不行。要用到的权限都在 Agent 的“自定义范围”里逐项勾选，并且不会超过当前用户自己的权限，见[在线 Agent 权限与限制](../../../manual/foundation/approvals/design-with-agent.md#在线-agent-权限与限制)。

专业版会在这两项业务上增加自己的动作，例如待办交接，以及个人的审批委托设置。Agent 同时获得“待办交接”和“查看全部审批”权限后，只能查找人员和预览交接，执行必须由人完成。“管理审批流程”的持有人或代其操作的 Agent 可以写在审批事务里以系统级数据库权限运行的钩子，只授予系统管理员。在设计器里按角色选人时，角色列表来自审批自己的接口，不需要额外的“查看用户”或角色设置权限。

## 错误码

| 错误码 | 含义与处理 |
| --- | --- |
| `NOT_INITIATOR` | 不在当前版本的发起人范围内 |
| `NOT_PARTICIPANT` | 不是这张审批单的申请人、处理人、抄送人，也没有查看全部审批单的权限 |
| `APPROVAL_DISABLED` | 审批没有启用 |
| `ACTION_NOT_ALLOWED` | 节点没有开启这个操作（拒绝、转交、加签），或要重试的外部同步不是失败状态、允许丢失 |
| `WITHDRAW_NOT_ALLOWED` | 审批单不在进行中，或撤回规则不允许撤回 |
| `COMMENT_REQUIRED` | 这个操作必须填写意见 |
| `FIELD_NOT_WRITABLE` | 提交了当前环节只读或隐藏的字段 |
| `URGE_TOO_FREQUENT` | 一小时内已经催办过（专业版） |
| `DOCUMENT_CHANGED` | 审批单已被别人处理或修改，刷新后再操作 |
| `NO_ASSIGNEE` | 某一步找不到处理人，且审批设置为 `onEmpty: "fail"`（社区版只有这一种），本次操作回滚；给这个环节补人后重试 |
| `FEATURE_UNAVAILABLE` | 用到了当前注册的插件没有提供的文件、字段或选项；离线检查和构建时，[按部门和上级选人](files.md#按部门和上级选人)也报这个错误。按报出的文件、行列和 JSON 指针检查拼写，或注册专业版插件。钩子里的 `ctx.enqueue` 也需要专业版，见[调用外部服务](hooks.md#调用外部服务) |
| `HOOK_REJECTED` | 拦截型钩子拒绝了这次操作，按返回的字段提示修改 |
| `HOOK_FAILED` | 钩子编译或执行失败，或 `ctx.fn` 调用的函数失败、超时，本次操作已回滚；查看诊断和日志，恢复服务后再操作 |
| `DRAFT_CHANGED` | 版本的 revision 已过期，重新读取并合并后再保存 |
| `VERSION_ACTIVE` | 已启用审批的当前版本不能由 Agent 直接修改：复制为新版本、切换版本或停用审批 |
| `VERSION_FROZEN` | 版本已经发起过审批单，不能再改定义或人员；交付新版本，或（专业版）复制后修改副本 |
| `ENV_MISSING` | 某个环节缺少指定人员，补齐后才能使用这个版本 |
| `ENV_UNUSED` | 人员文件里有流程不再引用的人员或范围，按指出的文件和字段删掉 |
| `DRAFT_HAS_ERRORS` | 版本有检查错误，不能模拟或使用 |
| `LOCALE_KEY_MISSING` | `flow.json` 等文件引用的文案 key 在默认语言里不存在，审批包不会导入；补上这个 key |
| `HOOKS_SHAPE`、`HOOKS_METADATA_REQUIRED`、`HOOKS_DUPLICATE_ID`、`HOOKS_WHEN_INVALID` | 钩子文件的位置、导出、`id`/`title`/`description`/`kind` 或 `when` 不符合要求，按报出的文件修改 |
| `HOOKS_TYPE` | 钩子的类型检查没有通过。提示 `Invalid delivery mode` 时，函数的 `delivery` 和调用方式不一致；提示 `Only post hooks can enqueue functions` 时，把 `ctx.enqueue` 移到后置型钩子 |
| `HOOKS_UNKNOWN_FUNCTION` | 钩子调用的函数没有注册，或没有在 `register()` 里注册 |
| `HOOKS_FUNCTION_NOT_READONLY` | 拦截型钩子调用了会写数据的函数 |
| `HOOKS_DATA_NOT_ALLOWED` | 钩子访问了不允许的连接、表或字段，审批自己的表不能读写 |
| `CODE_NOT_ALLOWED` | 没有“管理审批流程”权限却修改了页面或钩子 |
| `AGENT_NOT_ALLOWED` | 这个操作只能由人做，或应用关闭了 Agent 写入 |
| `PERMISSION_DENIED` | 缺少需要的审批权限 |
| `KEY_EXISTS` | 新建审批的 key 已被使用 |
| `APPROVAL_BUSY` | 这个审批正在导入或切换版本，或同一条外部同步正在重试；稍后再试 |
| `UI_COMPILE`、`UI_IMPORT` | 自定义页面编译失败，或导入了未在 `ui.packages` 中列出的包 |
| `INVALID_PACKAGE` | 上传的审批包不是可读的 ZIP、路径不安全或缺少审批目录 |

## 常见报错

### 检查报 `FEATURE_UNAVAILABLE`

审批包用到了当前注册的插件没有提供的文件、字段或选项，例如社区版里的 `env.prod.json`、`notifications.json`、`steps/`、投票或转交设置。按报出的文件、行列和 JSON 指针检查拼写；确实需要时注册专业版插件，否则连同键一起删掉这些配置，即使值为 `false`。社区版里有这类错误的审批包不会导入。

### `config check` 说 `approvals` 不是已知配置段，`config set approvals.…` 报 `UNKNOWN_KEY`

应用还没有登记审批的配置段。没登记时审批插件照样读取这一段，只是配置命令不认识它。重新运行 `pnpm nocobase plugin register approvals`（专业版为 `approvals approvals-pro`）会补上 `server/config/approvals.ts` 和登记，之后两个命令就会校验审批配置。见[配置项与环境变量](#配置项与环境变量)。

### 启动日志提示 `editable` 或 `import.activate` 不再生效

这些配置项已经移除，`draft`、`activateOnSave` 也一样。在线修改和 Git 交付在每个环境都可以并存，由权限决定谁能在线修改；每次交付都生成候选、由人选择使用。删掉这些配置项即可。`import.only` 已弃用，不再限制导入。

### 改了 `config.yml` 的 `approvals.ui.packages` 不生效

部署里设置了环境变量 `APPROVALS_UI_PACKAGES` 时，它会整个替换 `config.yml` 里的列表，要改环境变量。其他 `APPROVALS_*` 变量同理，环境变量优先。

### 启动时报 `APPROVALS_… is set but empty`

部署里定义了这个环境变量但没有填值。空变量既不会沿用 `config.yml` 的值，也不会退回默认值。去掉这个变量就使用 `config.yml` 的设置，或者给它填上值。
