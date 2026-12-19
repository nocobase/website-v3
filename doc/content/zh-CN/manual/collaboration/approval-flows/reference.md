---
title: 参考
description: 审批插件的命令行、配置项与环境变量、权限、审批目录文件格式、通知事件和错误码。
---

## CLI

### 本地命令

在应用仓库根目录运行 `pnpm nocobase approvals <命令>`。这些命令读写本地文件和开发数据库，不登录、不检查审批权限，只能写开发环境的应用。加 `--json` 输出结构化结果：成功时读 `result`，失败时读 `error.code` 和 `error.details`。专业版的命令需要在 `cli/plugins.ts` 里同时登记两个审批插件。

| 命令 | 版本 | 作用 |
| --- | --- | --- |
| `info` | 社区版 | 查看应用和审批目录的信息 |
| `options [--include-collections]` | 社区版 | 列出角色及成员数，可附带可导入字段的业务表 |
| `data options` | 社区版 | 列出钩子可以读写的业务表、字段和操作 |
| `people --q <名字>` | 社区版 | 按名字查找用户，得到用户 ID |
| `check [dir]` | 社区版 | 检查一个审批目录，或审批目录下的每个审批。`--offline` 只检查文件，`--env prod` 检查 `env.prod.json` 的人员（专业版），`--version <no>` 按已保存的人员检查而不交付。有错误时退出码为 1 |
| `test [dir]` | 社区版 | 在临时 SQLite 数据库里运行 `tests/` 下的用例。`--only <id>`、`--tag <tag>` 选择用例。用例失败时退出码为 1 |
| `versions list <key>` | 社区版 | 列出版本、当前版本、状态、冻结和 revision |
| `versions env set <key> <no> --file <json>` | 社区版 | 设置未冻结版本的人员，需带最新 revision |
| `build` | 社区版 | 构建钩子：检查全部审批并复制到 `dist/approvals/`，生成 `manifest.json`。注册 CLI 后随 `pnpm build` 自动运行 |
| `verify <dir>` | 社区版 | 核对构建产物里的审批与当前检出是否一致 |
| `simulate <key> <no> --file <json>` | 专业版 | 按给定的申请人和字段值计算路径、处理人和事件，不产生审批单 |
| `diff <key> <no>` | 专业版 | 和父版本比较；`--against <no>` 和指定版本比较，`--dir <path>` 和本地目录比较 |
| `pull <key>`、`status <key>`、`push <key>` | 专业版 | 本地目录与版本同步，见[版本、发布与交付](versions.md#本地与线上同步) |

### 应用 CLI 命令（专业版）

注册专业版插件后，运行中的应用通过[应用 CLI](../../agent/app-cli.md) 提供 `approvals …` 命令，在线 Agent 也用这些命令。它们以调用者的身份执行，逐个检查审批权限，用 `approvals --help` 查看当前身份可用的命令。只有社区版时没有这些命令。

| 分组 | 命令 |
| --- | --- |
| 审批 | `approvals list`、`get`、`create`、`settings get`、`export`、`import` |
| 版本 | `approvals versions list`、`get`、`create`、`copy`、`editor`、`edit`、`file get / put / delete`、`env set`、`ui` |
| 检查与测试 | `approvals check`、`simulate`、`diff`、`test run / get / cancel` |
| 查询 | `approvals options`、`options fields`、`people`、`data options`、`functions list`、`fields`、`initiators` |
| 交付记录 | `approvals deliveries list <key>` |
| 审批单 | `approvals documents list / get / events / retry-external-sync`、`tasks list / groups / counts`、`start-form`、`preview-path` |

导入、启用、删除和处理审批单的接口拒绝 Agent 调用。

## 配置项与环境变量

配置写在 `config.yml` 的 `approvals` 段，改后重启应用生效。环境变量优先于 `config.yml`；设置了但为空的 `APPROVALS_*` 变量会阻止应用启动。社区版出现专业版的配置项时报 `FEATURE_UNAVAILABLE`，应用不启动。

| 配置项 | 版本 | 取值 | 默认 | 环境变量 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `import.enabled` | 社区版 | `true` / `false` | `true` | `APPROVALS_IMPORT` | 启动时是否从审批目录导入 |
| `import.activate` | 社区版 | `auto` / `manual` | `auto` | `APPROVALS_IMPORT_ACTIVATE` | 仅导入模式下，自动选用通过校验的交付，或等人审核 |
| `import.only` | 社区版 | `all` / `new` | 开发环境 `new`，其他 `all` | `APPROVALS_IMPORT_ONLY` | 已废弃，不再限制导入范围 |
| `dir` | 社区版 | 路径 | 开发时 `approvals/`，部署时 `dist/approvals/` | `APPROVALS_DIR` | 审批目录，相对路径按应用根目录解析 |
| `editable` | 专业版 | `true` / `false` | 开发环境 `true`，其他 `false` | `APPROVALS_EDITABLE` | 设计器和 Agent 能否修改定义；社区版固定为 `false` |
| `agent` | 专业版 | `true` / `false` | `true` | — | 在线 Agent 能否新建审批、修改候选版本 |
| `agentMaxSteps` | 专业版 | 正整数 | `48` | `APPROVALS_AGENT_MAX_STEPS` | 在线 Agent 每轮对话的模型步数上限 |
| `env.file` | 专业版 | 名称 | 不设置，读 `env.json` | `APPROVALS_ENV_FILE` | 例如 `prod` 读 `env.prod.json`，文件不存在时不提供人员 |
| `ui.packages` | 专业版 | npm 包名列表 | `[]` | `APPROVALS_UI_PACKAGES`（逗号分隔） | 自定义页面还能导入的包，需装在应用的 `dependencies` 里；`lucide-react` 总是可用 |

在应用的 `server/config/index.ts` 里登记配置段后，`pnpm nocobase config check` 才会校验 `approvals`，`config set approvals.<item>=<value>` 写入前会校验，`config variables` 会列出这些环境变量。社区版用 `defineApprovalsConfig`：

```ts
import { defineApprovalsConfig } from '@nocobase/app-plugin-approvals/server';

const approvals: ReturnType<typeof defineApprovalsConfig> =
  defineApprovalsConfig();
// 在 defaultAppConfigs 的类型里加上 approvals: ReturnType<typeof approvals>，并把 approvals 加进它的配置段。
```

注册了专业版插件时，改用 `@nocobase/app-plugin-approvals-pro/server` 导出的 `defineApprovalsProConfig()`，命令行和服务端才会共用专业版的配置项；仍用社区版的工厂时，启动时会列出缺少的配置项。

没有登记时，审批插件仍然读取并使用这一段，但 `config check` 只提示 `approvals` 不是已知的配置段，`config set` 写入时不做审批相关的检查，空的 `APPROVALS_*` 变量要到启动时才被拦下。登记后，这两个命令也会拦截空变量。用到审批插件的应用都建议登记。

不合法的值会让应用启动失败；配置了不生效的项（例如关闭导入时配置了 `import.activate`）会在启动时提示。

## 权限

审批的权限在 **系统设置 › 角色和权限** 中授予：在“系统设置”页签里，“审批管理”一行同时列出“审批流程”和“审批”两项业务的操作。至少勾选“查看审批流程”或“查看全部审批”之一，角色才能打开审批管理。待办中心不需要授权，所有登录的人都能打开。

| 业务 | 界面名称（动作） | 版本 | 能做什么 | 授予在线 Agent |
| --- | --- | --- | --- | --- |
| 审批流程（`approvalFlows.flows`） | 查看审批流程（`view`） | 社区版 | 打开审批管理的“流程”页签和版本页（专业版为设计器），查看审批、版本和设置 | 默认授予 |
| | 启停审批流程版本（`publish`） | 社区版 | 启用版本、启停审批、回滚；专业版还可以导入 | 只能由人 |
| | 配置审批人员（`configure`） | 社区版 | 配置版本在本环境的指定人员，定义只读的环境也可以 | 默认授予 |
| | 删除审批流程（`delete`） | 社区版 | 删除没用过的非当前版本，删除没有审批单的审批 | 只能由人 |
| | 新建审批流程（`create`） | 专业版 | 新建审批 | 默认授予 |
| | 设计草稿（`design`） | 专业版 | 修改未冻结版本的字段、流程、权限和界面，不含代码 | 默认授予 |
| | 编写界面代码（`code`） | 专业版 | 编写自定义表单页和钩子的代码；相当于应用内的系统管理员 | 默认授予 |
| 审批（`approvalFlows.documents`） | 查看全部审批（`view`） | 社区版 | 打开审批管理的审批单列表，查看全部审批单和详情 | — |
| | 管理审批（`manage`） | 社区版 | 终止审批单；专业版还可以转交（管理员）、指定处理人、重试外部同步 | 只能由人 |
| | 按人交接（`handover`） | 专业版 | 按人交接，还需要“查看全部审批” | 只能由人 |
| 审批委托（`approvalFlows.delegations`） | 查看审批委托、修改审批委托 | 专业版 | 查看和修改个人的审批委托规则 | — |

在线 Agent 由专业版提供。设计和启用还要求有 `view`，`code` 还要求有 `design`。在设计器里按角色选人时，角色列表来自审批自己的接口，不需要额外的“查看用户”权限。

## 文件格式

每个审批是 `approvals/<key>/` 下的一组文本文件，`check` 会对照格式检查并给出文件、行号和位置。`notifications.json`、`env.<name>.json`、`steps/` 和 `connections/` 只在注册了专业版插件时可用；社区版遇到它们，以及 `mode: "vote"`、`settings.dedupe`、`actions.transfer`、`actions.addSigner`、节点 `notifications` 等专业版配置项时报 `FEATURE_UNAVAILABLE`。删除不用的配置项时连同键一起删掉，即使值为 `false`。

### approval.json

基本信息。`name` 必填；`name` 和 `category` 可以是文案 key 或直接写文字；`icon` 是 lucide 图标名；`title` 是审批单标题模板，可用 `{{字段}}` 和 `{{applicant.字段}}`；`summary` 是列表里显示的摘要字段；`refKey` 可选，用于关联业务记录；`startFormOrder` 调整默认发起表单的字段顺序。

```json
{
  "name": "approval.name",
  "icon": "receipt",
  "category": "Finance",
  "title": "{{applicant.nickname}}: {{reason}}",
  "summary": ["amount", "reason"]
}
```

### flow.json

流程。顶层有 `start`（发起人和是否允许草稿）、`settings`（撤回规则、审批合并、找不到处理人时、处理人是申请人时）和 `nodes`。节点类型为 `approve`（审批）、`handle`（办理）、`branch`（条件分支）和 `cc`（抄送），每个节点有稳定的 `key`。处理人写在 `assignee`：`{ "type": "role", "role": "<角色>" }` 或 `{ "type": "users" }`（具体的人写在人员文件里）。专业版还支持按表单人员字段（`userField`）和环境范围（`envScope`）选人；按上级（`manager`）没有提供，检查会报错。可用操作写在节点的 `actions`，节点级通知写在 `notifications`。

```json
{
  "start": { "draft": true, "initiators": [{ "type": "role", "role": "member" }] },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    { "key": "mgr", "type": "approve", "name": "node.mgr", "assignee": { "type": "role", "role": "manager" } },
    {
      "key": "amount",
      "type": "branch",
      "branches": [
        { "key": "large", "when": "values.amount > 50000", "nodes": [
          { "key": "cfo", "type": "approve", "assignee": { "type": "users" } }
        ] },
        { "key": "normal", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "to": [{ "type": "applicant" }] }
  ]
}
```

### permissions.json

字段权限矩阵：每个字段在每一列上的权限为 `hide`、`read`、`edit` 或 `req`（必填），没写的是 `hide`。列为 `start`（发起）、`resubmit`（退回修改）和每个审批、办理、抄送节点的 key；抄送列只能是 `hide` 或 `read`。

```json
{
  "fields": {
    "amount": { "start": "req", "resubmit": "edit", "mgr": "read", "cfo": "read", "cc": "read" }
  }
}
```

### notifications.json

可选，专业版。审批级的通知默认值，按事件写在 `events` 下：`channels` 是渠道类型数组（`[]` 表示不发送），`title` 和 `body` 是文案 key。节点级覆盖写在 `flow.json` 的节点上。

```json
{
  "events": {
    "todo": { "title": "notice.todo.title" },
    "cc": { "channels": [] }
  }
}
```

### env.json

本环境的指定人员，用用户名：发起人写在 `start.users`，节点写在 `nodes.<节点 key>.users`，范围条件写在 `scopes`。`env.<name>.json` 是某个环境的人员，由 `APPROVALS_ENV_FILE` 选择，只在专业版可用。人员文件不计入定义的 hash，`push` 和 `pull` 不写它。

```json
{
  "start": { "users": ["alice"] },
  "nodes": { "cfo": { "users": ["grace"] } }
}
```

### model.json

审批单字段，`fields` 是有序数组，每个字段有 `name` 和存储类型 `type`，用 `interface` 指定字段类型、`ui` 指定显示方式、`validation` 指定校验。`nullable: false` 表示存草稿时也必须有值。关联已有业务记录用 `belongsTo` 加 `target`，新建明细用 `hasOne` 或子表，附件用 `target: "files"`。字段标题和选项文案写在 `locales/` 的 `field.<name>`、`option.<name>.<value>` 中。

```json
{
  "fields": [
    { "name": "reason", "type": "text" },
    { "name": "amount", "type": "decimal", "interface": "money", "scale": 2, "validation": { "minimum": 0 } },
    { "name": "receipt", "type": "belongsTo", "target": "files" }
  ]
}
```

### tests

`tests/` 下每个 `*.test.json` 是一个用例，`tests/fixtures/people.json` 定义测试人员和他们的角色，`tests/fixtures/documents.json` 定义可复用的表单值。用例按步骤执行操作（`submit`、`approve`、`reject`、`return`、`resubmit` 等，用 `as` 指定由谁操作），再用 `expect` 断言路径、待办、审批单、可见字段、抄送、通知或业务表写入。

```json
{
  "title": "金额等于 5000 时不经过财务总监",
  "steps": [
    { "action": "submit", "values": { "amount": 5000 } },
    { "action": "approve", "as": "mike" },
    { "expect": "document", "status": "approved" }
  ]
}
```

## 通知事件

| 事件 | 何时发送 | 接收人 | 节点可覆盖 |
| --- | --- | --- | --- |
| `todo` | 出现可以处理的待办，包括顺序审批轮到下一人、转交或指定处理人后 | 任务的处理人 | 审批、办理 |
| `urge` | 催办登记成功（专业版） | 被催办的处理人 | 审批、办理 |
| `unassigned` | 找不到处理人，转给管理员指定（专业版的 `onEmpty: "admin"`） | 审批单管理员 | 审批、办理 |
| `cc` | 抄送节点发出抄送 | 抄送人 | 抄送 |
| `approved` | 审批单通过 | 申请人 | — |
| `rejected` | 审批单被驳回 | 申请人 | — |
| `returned` | 审批单被退回给申请人修改 | 申请人 | — |
| `terminated` | 管理员终止审批单 | 申请人 | — |

应用默认文案在 **系统设置 › 通知 › 通知类型** 的审批分组里按语言设置；专业版里，审批和节点上的设置覆盖应用默认值。文案可用 `{{document.title}}`、`{{values.<字段>}}`、`{{node.name}}`、`{{action.comment}}` 等变量，只能引用接收人可见的字段。申请人主动撤回或撤销申请不发结果通知。

## 错误码

| 错误码 | 含义与处理 |
| --- | --- |
| `NOT_INITIATOR` | 不在当前版本的发起人范围内 |
| `NOT_PARTICIPANT` | 不是这张审批单的申请人、处理人、抄送人，也没有查看全部审批单的权限 |
| `APPROVAL_DISABLED` | 审批已停用，或当前版本还没有启用 |
| `ACTION_NOT_ALLOWED` | 节点没有开启这个操作（驳回、转交、加签） |
| `WITHDRAW_NOT_ALLOWED` | 撤回规则不允许撤回 |
| `COMMENT_REQUIRED` | 这个操作必须填写意见 |
| `FIELD_NOT_WRITABLE` | 提交了当前环节只读或隐藏的字段 |
| `URGE_TOO_FREQUENT` | 一小时内已经催办过（专业版） |
| `DOCUMENT_CHANGED` | 审批单已被别人处理或修改，刷新后再操作 |
| `NO_ASSIGNEE` | 某一步找不到处理人，且审批设置为 `onEmpty: "fail"`（社区版只有这一种），本次操作回滚；给这个环节补人后重试 |
| `VERSION_FROZEN` | 版本已有正式审批单，不能再改定义或人员；交付新版本，或（专业版）复制后修改 |
| `FEATURE_UNAVAILABLE` | 用到了当前注册的插件没有提供的文件、字段或选项；按报出的文件、行列和 JSON 指针检查拼写，或注册专业版插件 |
| `HOOK_REJECTED` | 拦截型钩子拒绝了这次操作，按返回的字段提示修改 |
| `HOOK_FAILED` | 钩子编译或执行失败，查看诊断和日志 |
| `DRAFT_CHANGED` | 版本的 revision 已过期，重新读取并合并后再保存 |
| `VERSION_ACTIVE` | 已启用审批的当前版本不能由 Agent 直接修改：复制为新版本、切换版本或停用审批 |
| `VERSION_FROZEN` | 版本已冻结，复制后修改副本 |
| `DRAFT_NOT_EDITABLE` | 环境禁止在线修改定义，改动需随 Git 交付 |
| `ENV_MISSING` | 某个环节缺少指定人员，补齐后才能启用 |
| `ENV_UNUSED` | 人员文件里有流程不再引用的人员或范围，按指出的文件和字段删掉 |
| `MANAGER_UNAVAILABLE` | 处理人设为申请人的直属上级，但应用没有组织架构；改用角色，或先接入组织架构 |
| `DRAFT_HAS_ERRORS` | 版本有检查错误，不能模拟或启用 |
| `CODE_NOT_ALLOWED` | 没有编写代码的权限却修改了页面或钩子 |
| `AGENT_NOT_ALLOWED` | 这个操作只能由人做，或应用关闭了 Agent 写入 |
| `PERMISSION_DENIED` | 缺少需要的审批权限 |
| `KEY_EXISTS` | 新建审批的 key 已被使用 |
| `APPROVAL_BUSY` | 这个审批正在发布、导入或启用，稍后重试 |
| `UI_COMPILE`、`UI_IMPORT` | 自定义页面编译失败，或导入了未在 `ui.packages` 中列出的包 |
| `INVALID_PACKAGE` | 上传的审批包不是可读的 ZIP、路径不安全或缺少审批目录 |
