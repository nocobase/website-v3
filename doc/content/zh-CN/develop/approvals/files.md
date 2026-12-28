---
title: 审批目录文件
description: 审批目录 approvals/<key>/ 中各文件的格式：approval.json、model.json、flow.json、permissions.json、locales、人员文件和测试用例。
---

每个审批是应用仓库里 `approvals/<key>/` 下的一组文本文件，目录名就是审批的 key。`pnpm nocobase approvals check` 按格式检查每个文件，并给出文件、行号和 JSON 路径；以检查结果为准。本页用一个费用报销审批做例子：经理审批，金额超过 1000 美元时再由财务审批，最后抄送应付会计。

```text
approvals/
  expense-claim/
    approval.json        名称、图标、分类、审批单标题和摘要字段
    model.json           审批单字段
    flow.json            节点、条件分支、处理人和可用操作
    permissions.json     各环节的字段权限
    locales/<lang>.json  各语言文案
    env.json             指定人员（开发和测试用的人员）
    hooks/<moment>.ts    可选：钩子
    lib/*.ts             可选：钩子和页面共用的代码
    tests/               可选：测试用例和测试人员
    notifications.json   可选，专业版：审批级的通知设置
    env.<name>.json      可选，专业版：某个环境的人员
    steps/<node>.tsx     可选，专业版：自定义表单页
```

`notifications.json`、`env.<name>.json`、`steps/`，以及 `mode: "vote"`、`settings.dedupe`、`onEmpty: "admin"`、`actions.transfer`、`actions.addSigner`、节点上的 `notifications` 等配置只在注册了专业版插件时可用。只有社区版时，检查在对应的文件和 JSON 指针上报 `FEATURE_UNAVAILABLE`，整个审批包不会导入。删除这类配置时连同键一起删掉，即使值为 `false`。

## approval.json

```json
{
  "name": "approval.name",
  "icon": "receipt",
  "category": "Finance",
  "title": "{{title}}",
  "summary": ["expenseType", "amount"],
  "startFormOrder": ["title", "expenseType", "amount", "expenseDate", "description"]
}
```

| 键 | 说明 |
| --- | --- |
| `name` | 必填。文案 key 或直接写文字 |
| `icon` | lucide 图标名 |
| `category` | 分类，文案 key 或文字 |
| `title` | 审批单标题模板。`{{字段}}` 引用的字段要在发起、退回修改和每个审批、办理、抄送环节都可见；`{{applicant.nickname}}` 是唯一支持的申请人占位符 |
| `summary` | 卡片上显示的摘要字段，建议不超过三个 |
| `refKey` | 可选，关联业务记录，例如 `"purchases:{{orderNo}}"` |
| `startFormOrder` | 可选，默认发起表单和退回修改表单里字段的先后顺序 |

## model.json

审批单字段是有序数组 `fields`，每个字段有 `name` 和存储类型 `type`，用 `interface` 指定字段类型、`ui` 指定显示方式、`validation` 指定校验。字段标题、说明和选项文案写在 `locales/` 中。

```json
{
  "fields": [
    { "name": "title", "type": "string", "validation": { "maxLength": 120 } },
    { "name": "expenseType", "type": "enum", "values": ["travel", "meals", "office"] },
    { "name": "amount", "type": "decimal", "interface": "money", "scale": 2, "ui": { "currency": "USD" }, "validation": { "minimum": 0 } },
    { "name": "expenseDate", "type": "date", "defaultValue": "{{today}}" },
    { "name": "description", "type": "text" }
  ]
}
```

- **默认值**：`{{today}}`（日期）、`{{now}}`（时间）、`{{actor.id}}`（当前人，用于 `belongsTo` 到 `users`）。
- **校验**：数字用 `minimum`、`maximum`；文本用 `minLength`、`maxLength`、`pattern`；多选和多条关联用 `minItems`、`maxItems`。`nullable: false` 表示存草稿时也必须有值。
- **选项**：单选用 `type: "enum"`，多选用 `type: "json"` 加 `interface: "multiSelect"`，都在 `values` 里写稳定的选项值。
- **关联与明细**：`belongsTo` 加 `target` 选择已有业务记录并保存快照，`hasOne` 加 `fields` 新建一条记录，子表可以逐行填写。
- **附件**：`"type": "belongsTo", "target": "files"` 是单个附件，`hasMany` 是多个。应用需要注册文件插件并配置默认存储。

## flow.json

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

- **节点**按顺序执行。`key` 在整棵树里唯一，用小写字母开头，它也是 `permissions.json` 的列名，定下来后不要改。类型有 `approve`（审批）、`handle`（办理）、`branch`（条件分支）和 `cc`（抄送）。
- **审批方式**：`approve` 和 `handle` 的 `mode` 为 `any`（或签，默认）或 `all`（会签），`all` 加 `sequential: true` 为顺序会签。专业版增加 `vote`（按 `passCount` 或 `passPercentage` 表决）。
- **处理人和发起人**：`{ "type": "role", "params": { "roles": ["finance"] } }` 按角色；`{ "type": "users", "params": { "userIds": ["12"] } }` 是固定的本地用户 ID；`{ "type": "env" }` 表示具体的人写在人员文件里。抄送的 `to` 还可以是 `{ "type": "applicant" }`。按部门和上级选人见[下一节](#按部门和上级选人)。专业版增加 `envScope` 和按表单人员字段选人。
- **发起人范围**：`start.allUsers: true` 表示所有在用的人都能发起；设为 `false` 时按 `start.initiators`。`start.draft` 默认允许存草稿。
- **条件分支**：每个分支有 `key`、`name`，以及 `when` 表达式或 `else: true`；`else` 恰好一个，放在最后。表达式可以用字段（`values.amount`）、申请人字段（`applicant.<字段>`）、前序结果（`steps.<节点 key>.outcome`）、比较、`and`/`or`/`not`、`in [...]` 和算术，不能调用函数。出错的表达式（例如比较空字段）按 false 处理。
- **规则**：`settings.withdraw` 为 `beforeFirstAction`（默认）、`beforeEnd` 或 `never`；`settings.onApplicant` 为 `normal`（默认）或 `autoApprove`；找不到处理人时社区版只支持 `onEmpty: "fail"`。
- **可用操作**写在节点的 `actions`，自定义操作写在 `actions.extensions`，见[审批操作](actions.md)。

### 按部门和上级选人

应用启用部门插件（默认应用模板已启用）后，处理人还可以按部门和上级选：

| `type` | `params` | 谁来处理 |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | 申请人主部门的负责人 |
| `department.leaders` | `{ "departmentIds": ["<部门 ID>"] }` | 指定部门的负责人 |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | 申请人主部门的成员 |
| `department.members` | `{ "departmentIds": ["<部门 ID>"], "includeDescendants": true }` | 指定部门的成员 |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | 申请人的第 N 级上级，只取这一级 |

- `up` 是从申请人的主部门向上数的级数，`0` 是主部门本身，`1` 是上一级部门。
- `onVacant` 决定那个部门没有负责人时怎么办：`ascend`（默认）继续向上一级部门找，`stop` 按找不到处理人处理。申请人自己就是那个部门的负责人时，总是由上一级部门的负责人处理。
- `includeDescendants` 为 `true` 时包含下级部门。
- `type` 为 `department` 时按部门关系找上级；为 `direct` 时优先按直属上级找，需要企业版部门插件，没有时按部门关系找。
- `department.subjectLeaders`（`params` 为 `{}`）只用于兼容已有的配置，新的审批用 `department.leaders`。

例如，由申请人主部门的负责人审批，空缺时向上一级部门找：

```json
{
  "key": "mgr",
  "type": "approve",
  "name": "node.mgr",
  "assignee": {
    "type": "department.leaders",
    "params": { "from": "subject", "up": 0, "onVacant": "ascend" }
  }
}
```

申请人没有主部门、向上的级数超出部门层级，或一直到最上级都没有负责人时，按找不到处理人处理。上级的计算规则见[部门上级的计算规则](../../manual/foundation/organization.md#按部门控制数据范围与审批找人)。

不带 `--offline` 的 `approvals check` 和运行中的应用都接受这些类型。`check --offline`、`approvals test`、`approvals build` 和 `pnpm build` 不加载部门插件，会在处理人的 `type` 上报 `FEATURE_UNAVAILABLE`，构建随之停止，注册专业版也一样。所以放在应用仓库 `approvals/` 里交付的审批，处理人用角色或 `env`；需要按部门或上级选人时，用专业版在目标环境的设计器里设置。部门 ID 因环境而异，不要从一个环境抄到另一个环境。

## permissions.json

每个顶层字段在每一列上的权限为 `hide`、`read`、`edit` 或 `req`（必填），没写的是 `hide`。列为 `start`（发起）、`resubmit`（退回或撤回后修改）和每个审批、办理、抄送节点的 key；抄送列只能是 `hide` 或 `read`。新增或改名节点时，同时加上它的列。

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "read" },
    "amount": { "start": "req", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "read" },
    "description": { "start": "edit", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "hide" }
  }
}
```

## locales/&lt;lang&gt;.json

每种语言一个扁平的文案文件，从应用的默认语言（默认 `en-US`）开始写。`flow.json` 里用到的名称 key 必须在默认语言里存在，缺少时检查报 `LOCALE_KEY_MISSING`，审批包不会导入。

```json
{
  "approval.name": "Expense claim",
  "field.title": "Title",
  "field.amount": "Amount",
  "option.expenseType.travel": "Travel",
  "help.description": "What the expense was for",
  "node.mgr": "Manager review",
  "node.big": "Amount check",
  "br.big.over1k": "Over $1,000",
  "br.big.other": "$1,000 or less",
  "node.fin": "Finance review",
  "node.cc": "Copy to accounts payable"
}
```

## 人员文件

`env.json` 写 `{ "type": "env" }` 的环节具体由谁处理，用用户名：发起人写在 `start.users`，节点写在 `nodes.<节点 key>.users`。导入时转换成目标环境的用户 ID，找不到的用户名记在导入日志的 `unknownUsers` 里。人员文件不计入定义的 hash。

```json
{
  "nodes": {
    "mgr": { "users": ["mike"] },
    "fin": { "users": ["fiona"] },
    "cc": { "users": ["carol"] }
  }
}
```

`env.<name>.json` 是专业版里某个环境的人员。

### 多环境的人员

- 社区版只读 `env.json`，适合放开发和测试用的人员；正式环境的处理人建议按角色指定，人员变动时调整角色成员即可，不用交付新版本。两个版本都可以登录目标环境的[应用 CLI](cli.md#应用-cli-命令)，用 `approvals versions env set <key> <版本号> --revision <revision> --file <json>` 给还没发起过审批单的版本指定人员。
- 专业版可以按环境区分人员文件：用 `APPROVALS_ENV_FILE=prod`（或 `config.yml` 的 `approvals.env.file: prod`）选择 `env.prod.json`；没有选择时读 `env.json`；选中的文件不存在时不提供任何人员，也不会退回到 `env.json`。
- 构建产物包含所有环境文件。专业版的每个非开发环境都要设置 `APPROVALS_ENV_FILE`，即使没有对应文件，否则会读 `env.json`，可能把同名的真实账号当成测试用户分配任务。
- 真实人员不进 Git：`env.json` 只放测试用的合成账号。正式环境的人员在那个环境里由有“配置审批人员”权限的人选择。
- 导入时人员文件里的用户名转换成目标环境的用户 ID。导入日志的 `unknownUsers` 列出找不到的用户名，`missing` 列出缺人员的环节；缺人员的版本不能使用，需要先补齐。

部署后、使用版本前，在每个环境里核对人员：

1. 登录那个环境的应用 CLI，用 `approvals people list --q <名字>` 和 `approvals versions get <key> <版本号> --json` 对照用户名和用户 ID。同名不能作为判断依据。
2. 查看导入日志，逐一排查 `unknownUsers` 里被跳过的用户名：即使 `missing` 为空，也可能只匹配到了部分人员。
3. 按 `missing` 列出的环节补人。流程仍是“指定人员”时，把名单清空会使版本无法使用。
4. `check` 报 `ENV_UNUSED` 时，按指出的文件和字段删掉不再被流程引用的人员或范围，例如环节改成按角色处理后留下的名单。

人员按“已有选择优先、交付只补空位”合并：线上已经选好的人不会被 Git 里的人员文件覆盖，交付只填补还空着的环节。如果当前定义和 Git 不同，只改人员文件也会让 Git 里的定义再交付一次。

## 测试用例

`tests/` 下每个 `*.test.json` 是一个用例，它的 id 是相对路径（例如 `route/large`）。`tests/fixtures/people.json` 定义测试人员、他们的角色，以及代替 `env.json` 的人员；`tests/fixtures/documents.json` 可以定义复用的表单值。每个用例在临时 SQLite 数据库里运行，不碰应用数据。

```json
{
  "actors": {
    "alice": { "roles": ["member"] },
    "mike": { "roles": ["member"] },
    "fiona": { "roles": ["member"] },
    "carol": { "roles": ["member"] }
  },
  "defaultApplicant": "alice",
  "env": {
    "nodes": {
      "mgr": { "users": ["mike"] },
      "fin": { "users": ["fiona"] },
      "cc": { "users": ["carol"] }
    }
  }
}
```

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

**操作**（`action`，用 `as` 指定由谁操作，省略时是申请人）：`submit`、`save`、`resubmit`、`withdraw`、`cancel`、`terminate`，以及对待办的 `approve`、`reject`、`complete`、`return`（`target` 为 `applicant` 或节点 key）、`markRead` 和 `executeAction`（[自定义操作](actions.md#测试自定义操作)）。专业版增加 `transfer`、`assign`、`addSigners` 和 `opine`。动作上加 `expectError` 表示预期失败，例如 `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`。`withdraw` 之后审批单的 `status` 是 `returned`，接着可以 `resubmit` 或 `cancel`；`cancel` 之后是 `withdrawn`。

**断言**（`expect`）：

| `expect` | 检查什么 |
| --- | --- |
| `path` | 不发起审批单，按给定的值计算能否发起（`startable`）、经过的节点（`nodes`）和处理人（`assignees`） |
| `pendingExactly` | 当前所有待办，按节点列出处理人；`{}` 表示没有 |
| `document` | 审批单的 `status`、`title`、`refKey`、`data`、`revision` 等 |
| `visible` | 某一列或某个参与人能看到、只读或能编辑的字段 |
| `copies` | 某人收到的抄送数量和已读状态 |
| `notices` | 已经记录的通知，按事件、接收人、渠道和文案匹配 |
| `calls`、`writes` | 钩子调用的服务端函数，以及对业务表的写入 |
| `precheck` | 存草稿或预检时钩子返回的结果 |

用 `pnpm nocobase approvals test approvals/expense-claim` 运行全部用例，`--only <id>`、`--tag <tag>` 选择用例；有用例失败时退出码为 1。失败时报告给出失败的步骤、期望值和实际值。
