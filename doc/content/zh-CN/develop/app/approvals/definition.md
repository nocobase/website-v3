---
title: 审批定义结构
metaDescription: "NocoBase 3 审批定义结构：目录组成与核心 JSON 文件、数据与权限兜底、流程节点、条件表达式、部门选人及自动化测试格式参考。"
---

每个审批是应用仓库里 `approvals/<key>/` 下的一组文本文件，目录名就是审批 key。修改后运行 `pnpm nocobase approvals check`，命令会输出文件、行号与 JSON 路径，以检查结果为准。

## 审批包组成与核心文件

在应用代码仓库中，每个审批存放在 `approvals/<key>/` 目录下，目录名就是该审批的唯一标识（key）。核对 PR 差异或在专业版设计器的只读“代码”视图中查看改动时，可按以下映射判断影响范围：

| 文件或目录 | 对应功能或设计器页签 | 改动审核重点 |
| --- | --- | --- |
| `approval.json` | 基本信息（名称、图标、分类、标题模板、摘要字段、默认表单顺序） | 标题模板引用的字段须在全流程可见 |
| `model.json` | 表单字段（字段类型、选项、校验、关联与附件） | 新增字段在后续步骤默认只读，保密字段需核对权限 |
| `flow.json` | 流程画布（节点、条件分支、处理人规则、审批方式、允许的操作） | 核对分支边界、处理人规则与节点 `key` 是否变动 |
| `permissions.json` | 节点“字段”页签（各环节的隐藏、只读、可编辑、必填权限） | 核对保密字段是否在对应步骤及抄送环节设为隐藏 |
| `locales/<lang>.json` | 多语言文案（名称、字段标题、选项与节点名称） | 确认应用默认语言的文案完整，改名节点时保留原有 key |
| `env.json` | 指定人员名单（仅存放开发与测试账号） | 确认未混入正式环境的真实人员 |
| `hooks/` | 事件（`hooks/<时机>.ts`） | 重点核对读写的业务表、触发时机与外部同步策略 |
| `tests/` | 自动化测试用例与测试夹具 | 核对每条关键业务规则与权限边界均有测试覆盖 |
| `notifications.json` | 专业版“通知”页签（审批级通知覆盖） | 仅专业版支持；核对接收人、渠道与可见字段 |
| `steps/` | 专业版节点“界面”页签（自定义表单页） | 仅专业版支持；核对未漏摆必填字段 |

社区版已覆盖核心审批定义与基础事件（读写主库业务表与同步调用服务端函数）；注册专业版插件（`@nocobase/app-plugin-approvals-pro`）后，可进一步使用审批级通知覆盖（`notifications.json`）、自定义表单页（`steps/`）、跨库写回与异步事件，以及按比例表决、转签、加签、合并重复审批、空岗转管理员等扩展能力。包含这些专业版扩展文件或配置的审批包需在启用专业版插件后校验并导入。

```text
approvals/
  expense-claim/
    approval.json        名称、图标、分类、审批单标题和摘要字段
    model.json           审批单字段
    flow.json            节点、条件分支、处理人和可用操作
    permissions.json     各环节的字段权限
    locales/<lang>.json  各语言文案
    env.json             指定人员（仅开发和测试账号）
    hooks/<moment>.ts    可选：事件
    lib/*.ts             可选：钩子和页面共用的纯函数
    tests/               可选：自动化测试用例和测试夹具
    notifications.json   可选，专业版：审批级通知覆盖
    steps/<node>.tsx     可选，专业版：自定义表单页
```

注册专业版插件（`@nocobase/app-plugin-approvals-pro`）后，审批包可进一步使用 `notifications.json`、`steps/`，以及 `mode: "vote"`、`settings.dedupe`、`onEmpty: "admin"`、`actions.transfer`、`actions.addSigner`、节点 `notifications` 等扩展配置。如目标应用未启用专业版，请完整移除这些文件及对应键（包括值为 `false` 的键），以便校验通过并导入。

- **`approval.json`**：声明 `name`（必填）、`icon`（lucide 图标名）、`category`、`title`（`{{字段}}` 引用的字段须在发起、退回修改及全部审批/办理/抄送环节均可见；`{{applicant.nickname}}` 是唯一支持的申请人占位符）、`summary`（建议不超过 3 个）、可选 `refKey`（如 `"purchases:{{orderNo}}"`）和 `startFormOrder`。
- **`model.json`**：通过有序数组 `fields` 声明字段（`name`、`type`、可选 `interface`、`ui`、`validation`）：
  - 默认值支持 `{{today}}`、`{{now}}`、`{{actor.id}}`（用于 `belongsTo` 到 `users`）；
  - 校验支持 `minimum` / `maximum`、`minLength` / `maxLength` / `pattern`、`minItems` / `maxItems` 与 `nullable: false`（存草稿也必填）；
  - 单选用 `type: "enum"`，多选用 `type: "json"` 加 `interface: "multiSelect"`；关联支持 `belongsTo`（快照）、`hasOne` 与子表；附件为 `belongsTo` / `hasMany` 指向 `files`。
- **`permissions.json`**：按顶层字段与列（`start`、`resubmit` 及各审批/办理/抄送节点 key）声明 `hide`（默认）、`read`、`edit` 或 `req`（抄送列仅支持 `hide` / `read`）。新增或改名节点时需同步更新对应列。
- **`locales/<lang>.json`**：每种语言维护一份扁平 key-value 文案，从应用默认语言（默认 `en-US`）开始填写；`flow.json` 引用的 key 在默认语言中缺失时报 `LOCALE_KEY_MISSING`。
- **`env.json`**：为 `{ "type": "env" }` 环节存放开发测试用户名（`start.users` 与 `nodes.<key>.users`），不计入定义 hash；导入时按用户名映射目标环境用户 ID，未匹配项记入 `unknownUsers`。

### 审批包通知文件覆盖

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

在审批包中，可通过 `notifications.json` 的 `events` 字段覆盖整个审批的通知配置，或在 `flow.json` 对应节点的 `notifications` 中做节点级覆盖（节点级优先于审批级）。节点改名或移动时保留原有文案 key，以免覆盖文案失效；需注册 `@nocobase/app-plugin-approvals-pro` 后使用。

## 数据、权限与多环境规则

### 独立存储与业务快照

审批单的数据独立保存，发起审批不需要先建业务表。审批字段若关联了业务表记录（例如选择已有客户或采购订单），提交时会保存该记录当时的内容快照；后续业务记录发生变化，已提交和已结束的历史审批单不会随之改变。

审批表单支持上传附件，但需应用已启用[文件存储](../server/file-storage.md)并配置默认存储。

### 服务端字段权限兜底

每一步能看到或修改哪些字段，全部由服务端强制校验，不只依赖前端隐藏：

- **表单与接口一致**：对当前步骤隐藏的字段不会下发到前端，只读字段无法通过请求篡改。
- **标题与摘要一致**：审批单标题模板中引用的字段必须在发起、退回修改及所有审批、办理、抄送步骤均可见；某个步骤看不到的字段不会出现在该步骤的摘要卡片里。
- **通知内容一致**：审批通知模板中引用表单字段时，对接收人隐藏的字段不会出现在通知正文里。

### 流程与人员环境隔离

审批流程逻辑随代码或审批包在开发、测试、正式环境间流转，而具体处理人按环境分别维护：

- **优先按角色选人**：人员入职或调岗时只需维护角色成员，不需要修改和重新发布流程。
- **真实人员不进代码仓库**：仓库里的 `env.json` 仅保留开发与测试账号；交付到目标环境后，不会覆盖线上已配置好的处理人，仅补齐仍为空缺的环节。
- **按部门和上级选人的交付限制**：离线校验与随仓库构建打包时不加载部门插件，且不同环境的部门 ID 各不相同。因此按部门或上级选人的审批应在目标环境的专业版设计器中维护，不要直接随应用仓库构建交付。

## 流程节点、条件表达式与部门选人

`flow.json` 包含发起规则 `start`（`allUsers`、`initiators`、`draft`）、全局规则 `settings`（`withdraw`、`onApplicant`、`onEmpty`、专业版 `dedupe`）以及有序节点树 `nodes`：

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **节点与方式**：`key` 整树唯一、小写字母开头并保持稳定。内置类型包括 `approve`、`handle`、`branch`、`cc`；`approve` 和 `handle` 支持 `mode: "any"`（默认）、`"all"`（加 `sequential: true` 为顺序会签）和专业版 `"vote"`（`passCount` / `passPercentage`）。
- **操作配置**：节点 `actions` 可配置 `approveNeedsComment`、`reject`、`rejectNeedsComment`、`doneNeedsComment`、`return`（`applicant` / `previous` / 走过的节点）、专业版 `transfer` 与 `addSigner`（`next` / `back`），以及自定义操作 `extensions`。
- **条件分支**：每个分支写 `when` 表达式或 `else: true`（唯一且放最后）。表达式支持 `values.<字段>`、`applicant.<字段>`、`steps.<节点 key>.outcome`、比较、逻辑（`and`/`or`/`not`）、`in [...]` 和算术，不能调用函数，求值出错按 `false` 处理。
- **处理人格式**：通用格式为 `{ "type": "role", "params": { "roles": ["finance"] } }`、`{ "type": "env" }`、`{ "type": "users", "params": { "userIds": ["12"] } }`（抄送另支持 `{ "type": "applicant" }`，专业版增加 `envScope` 与表单人员字段）。

启用部门插件后，运行中的应用与不带 `--offline` 的 `approvals check` 支持按组织架构解析处理人（`check --offline`、`approvals test`、`approvals build` 和 `pnpm build` 不加载部门插件，包含部门选人的审批包无法通过离线与构建校验；以下格式供审阅导出包参考）：

| `type` | `params` | 解析目标 |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | 申请人主部门（或上 `up` 级部门）的负责人；`onVacant` 可选 `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<部门 ID>"] }` | 指定部门的负责人 |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | 申请人主部门（可选含下级）成员 |
| `department.members` | `{ "departmentIds": ["<部门 ID>"], "includeDescendants": true }` | 指定部门（可选含下级）成员 |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | 申请人的第 N 级上级；`type: "direct"` 优先直属上级（需企业版部门插件） |

`department.subjectLeaders` 仅用于兼容历史配置，新流程请使用 `department.leaders`。

## 自动化测试格式

每次由本地 Agent 或在线 Agent 创建、修改审批时，Agent 会将业务规则转化为自动化测试用例并运行验证：

- **完全隔离**：测试在临时 SQLite 数据库中运行，不读写应用真实数据；涉及外部服务的钩子使用模拟桩数据，不会触发真实外部调用。
- **核对重点**：管理员在审核 Agent 测试结论时，无需阅读测试源码，只需确认每条核心规则均有对应通过用例，重点覆盖：条件分支的临界值（低于、等于、高于）、各步骤待办处理人、字段隐藏与可编辑权限、抄送与通知结果，以及命中与未命中条件时的业务数据写入。

`tests/*.test.json` 在临时 SQLite 库中运行；`tests/fixtures/people.json` 定义测试人员、角色和替代 `env.json` 的配置，`tests/fixtures/documents.json` 存放复用表单值：

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **动作（`action`，`as` 默认为申请人）**：`submit`、`save`、`resubmit`、`withdraw`、`cancel`、`terminate`、`approve`、`reject`、`complete`、`return`（`target` 为 `applicant` 或节点 key）、`markRead`、`executeAction`（自定义操作）、`resumeNode`（自定义节点），专业版增加 `transfer`、`assign`、`addSigners`、`opine`。加 `expectError`（如 `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`）断言预期失败。
- **断言（`expect`）**：`path`（`startable`/`nodes`/`assignees`）、`pendingExactly`、`document`（`status`/`title`/`refKey`/`data`/`revision`）、`visible`、`copies`、`notices`、`calls`、`writes`、`precheck`。
