---
title: 审批操作
description: 按发起人、处理人、加签人、抄送人和管理员查看已支持的审批操作及其配置项，并用插件代码给审批添加自定义操作。
deprecated: true
---

## 已支持的操作

审批单详情里出现哪些按钮由服务端决定：只显示当前身份、当前环节可以用的操作。下面的配置项写在 `flow.json` 里，专业版也可以在设计器的发起节点和各节点设置中修改。标为专业版的操作和配置项，只有社区版时不提供；在 `flow.json` 里写了这些配置项（包括设为 `false`），社区版检查会报 `FEATURE_UNAVAILABLE`。

### 发起人

| 操作 | 何时可用 | 配置项 | 意见 |
| --- | --- | --- | --- |
| 提交 | 在发起人范围内，审批已启用 | 发起节点的发起人（`start.initiators`） | — |
| 存草稿、删除草稿 | 审批允许存草稿 | `start.draft`，默认允许 | — |
| 撤回 | 审批进行中，且符合撤回规则 | `settings.withdraw`：第一个节点处理前（默认）、流程结束前、不允许。撤回后审批单等待修改，没有结束 | 不需要 |
| 催办（专业版） | 审批进行中，同一张审批单每小时一次 | — | 不需要 |
| 重新提交 | 审批单已撤回，或被退回给申请人 | 可修改的字段由“退回修改”列的字段权限决定 | 不需要 |
| 撤销申请 | 审批单已撤回，或被退回给申请人；撤销后审批单结束，不能再修改或提交 | — | 不需要 |
| 评论 | 能查看这张审批单 | — | 评论内容必填 |

### 处理人

| 操作 | 节点 | 配置项 | 意见 |
| --- | --- | --- | --- |
| 同意 | 审批 | `actions.approveNeedsComment` | 默认选填 |
| 拒绝 | 审批 | `actions.reject`（默认允许）、`actions.rejectNeedsComment` | 默认必填 |
| 完成办理 | 办理 | `actions.doneNeedsComment` | 默认选填 |
| 退回 | 审批、办理 | `actions.return`：申请人（默认）、上一个处理节点、走过的任一节点，或不允许 | 总是必填 |
| 转签（专业版） | 审批、办理 | `actions.transfer`，默认允许；受节点或审批默认的人员范围限制 | 选填 |
| 加签（专业版） | 审批、办理 | `actions.addSigner`：不允许（默认）、加签人处理后直接往下（`next`）、加签人提意见后回到我（`back`）；受人员范围限制 | 选填 |
| 评论 | 任意 | — | 评论内容必填 |

审批节点的审批方式决定多人时如何得出这一步的结论：或签、会签和顺序会签两版都有，按比例和按人数表决（`mode: "vote"`）由专业版提供；表决时一次拒绝计为一张反对票。

### 加签人（专业版）

| 加签方式 | 加签人能做什么 | 意见 |
| --- | --- | --- |
| 加签人处理后直接往下（`next`） | 和处理人一样同意、拒绝、退回或完成办理，处理后进入下一步 | 与该节点的处理人相同 |
| 加签人提意见后回到我（`back`） | 赞同或反对，意见回到请他提意见的人，不会拒绝审批单 | 反对时必填 |

### 抄送人

抄送人可以查看审批单（字段按抄送节点的字段权限显示）、评论，以及把自己的抄送标为已读或未读。抄送节点的对象在 `to` 中配置：角色、指定人员或申请人。

### 管理员

| 操作 | 需要的权限 | 意见 |
| --- | --- | --- |
| 终止 | `approvalFlows.documents/manage`，审批单进行中或待修改（已撤回或被退回） | 原因必填 |
| 允许管理员使用的自定义操作 | `approvalFlows.documents/view` 和 `approvalFlows.documents/manage` | 按操作的定义 |
| 改派（管理员，专业版） | `approvalFlows.documents/manage`，遵循人员范围且保留无人审批前的撤回规则 | 选填 |
| 指定处理人（专业版） | `approvalFlows.documents/manage`，环节有待指定处理人的任务 | 不需要 |
| 催办（专业版） | `approvalFlows.documents/manage`，不受频率限制 | 不需要 |
| 重试外部同步（专业版） | `approvalFlows.documents/manage`，钩子登记的外部写入或外部服务调用失败 | 不需要 |
| 待办交接（专业版） | `approvalFlows.documents/view` 和 `handover` | 不需要 |

找不到处理人时怎么办由 `settings.onEmpty` 决定：社区版只有 `fail`（本次操作失败并回滚）；专业版还有 `admin`（转给管理员指定，专业版的默认值）和 `autoApprove`（自动通过）。处理人是申请人本人时照常处理还是自动通过，由 `settings.onApplicant` 决定，两版都有。开启审批合并（`settings.dedupe`，专业版）后，同一个人在后续环节会沿用之前的意见自动通过。

## 添加自定义审批操作

内置操作不够用时，可以用代码注册自己的操作，社区版和专业版都支持。以费用报销为例：财务审批时想先问问之前审批过的经理，但不想退回整张审批单。示例应用 [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) 是一个社区版应用，只依赖 npm 上公开发布的 `@nocobase/app-plugin-approvals`，为此注册了两个操作：

- **请求补充说明**（`expense.requestInfo`）：财务审批环节待处理的处理人，在任务卡片的“更多”里选择本轮之前环节已经处理过的人，填写问题。
- **回复补充说明**（`expense.answerInfo`）：被问到的人在审批单页头回复，前提是提问人的任务仍待处理，每个问题回复一次。它和“请求补充说明”共用一个开关。

问题和回复会显示在审批单动态里，能查看审批单的人都能看到；双方各收到一条站内通知。这两个操作不授予额外的查看权限、不计票、不改变处理人，也不影响审批结论。

![两栏布局下财务在自定义操作弹窗里选择之前的审批人并填写问题](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225-zh.webp)

![经理回复后，问答记录显示在审批单右侧的流程动态里](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225-zh.webp)

一个自定义操作由三部分组成：服务端注册操作的逻辑，客户端注册按钮，审批版本在节点上开启它。运行示例应用的步骤见它的 [README](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/README.MD)。

### 在服务端注册操作

在应用或插件的服务端 Provider 的 `boot()` 中注册通知事件和操作。下面摘自示例的 [`server/providers/expense-feedback.ts`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/server/providers/expense-feedback.ts)，只保留“请求补充说明”和它的通知事件：

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

// 本轮之前环节已经处理过、仍在参与的人，不含自己和自动处理的任务
function earlierReviewers(context: ApprovalActionContext): string[] {
  const ids = context.tasks
    .filter(
      (task) =>
        task.kind !== 'cc' &&
        task.nodeKey !== context.node.key &&
        task.status !== 'pending' &&
        !task.auto &&
        task.assigneeId !== null &&
        task.assigneeId !== context.actorId &&
        context.participants.has(task.assigneeId),
    )
    .map((task) => task.assigneeId as string);
  return [...new Set(ids)];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
    // notify 要用已注册的通知事件
    await registerApprovalNoticeEvent(this.app, {
      event: 'expense.infoRequested',
      context: 'cc',
      contributor: 'approvals-expense-claim',
      contributorLabel: 'Expense claims',
      name: 'Information requested',
      trigger: 'A finance reviewer asks you about a claim',
      recipients: 'The earlier reviewer who was asked',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({
        title: '{{actor.nickname}} asks about “{{document.title}}”',
        body: '{{actor.nickname}} needs more information about {{approval.name}} “{{document.title}}”. Open it to answer: {{document.url}}',
      }),
    });

    registerApprovalAction(this.app, {
      key: 'expense.requestInfo',
      label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
      target: 'task',
      nodes: ['approve'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipientId: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      // 只提供之前的审批人；列表为空时按钮不显示
      available: (context) =>
        earlierReviewers(context).map((userId) => ({ id: userId, userId })),
      execute: (context, input) => {
        if (!earlierReviewers(context).includes(input.recipientId))
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

“回复补充说明”的写法相同：`switchKey: 'expense.requestInfo'` 共用开关，`target` 为 `document`；`available` 从 `context.events` 里找出发给当前人、还没有回复、提问人任务仍待处理的问题，作为可选项返回；`execute` 再核对一次，并通知提问人。把 Provider 加入 `server/providers/index.ts` 的列表后，应用启动时就会注册。

主要配置项：

| 配置项 | 说明 |
| --- | --- |
| `key` | 带命名空间的唯一 key，例如 `expense.requestInfo` |
| `label` | 按语言的名称，设计器开关和按钮都使用它 |
| `target` | `task`：针对当前人的待办；`document`：针对整张审批单 |
| `nodes` | 适用的节点类型：`approve`、`handle` |
| `roles` | 谁可以用：`applicant`、`assignee`、`cc`、`admin`。`assignee` 包括本轮里处理过的人；`admin` 指同时有 `approvalFlows.documents/view` 和 `manage` 的人；`task` 目标还要求是这条待办的处理人 |
| `statuses` | 审批单处于哪些状态时可用，例如 `running` |
| `bumpRevision` | 操作是否改变审批单的修订号；改变时，调用方必须带上打开时的修订号 |
| `schema` | 输入的校验规则 |
| `available` | 可选。返回是否可用，或返回可选项（例如可提问的人）。保持为纯函数 |
| `execute` | 执行操作，返回写进动态的公开字段 `data`，需要通知时返回 `notify` |
| `switchKey` | 可选。与另一个已注册操作共用开关，例如“回复补充说明”共用“请求补充说明”的开关 |

`execute` 里要按只读的本轮、任务、参与人和之前的扩展事件再核对一次输入。回调里不要产生外部副作用：预检会执行后回滚，`approvals test` 也运行同一段代码。通知在事务提交后发送；`notify.event` 要用已注册的通知事件（见[自定义通知事件](hooks.md#自定义通知事件)），只发给仍在参与的人。操作不能修改任务或流程走向。

注册函数返回注销函数。示例在应用自己的 Provider 里注册，注册随应用的容器一起释放，所以没有在 `shutdown()` 里注销：`approvals test` 会先启动再关闭应用，然后读取已注册的操作，提前注销会让测试找不到它们。

### 在客户端注册按钮

在客户端启动时调用 `registerApprovalActionButton`，`key` 与服务端相同。示例在 [`client/approvals/expense-feedback.ts`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/client/approvals/expense-feedback.ts) 里注册两个按钮，由 `client/service-provider.ts` 的客户端 Provider 在 `register()` 中调用：

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { AnswerInfoForm, RequestInfoActivity, RequestInfoForm } from './expense-feedback-forms.js';

registerApprovalActionButton({
  key: 'expense.requestInfo',
  label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
  position: 'taskMore',
  form: RequestInfoForm,
  activity: RequestInfoActivity,
});
registerApprovalActionButton({
  key: 'expense.answerInfo',
  label: { 'en-US': 'Answer request', 'zh-CN': '回复补充说明' },
  position: 'header',
  form: AnswerInfoForm,
});
```

`position` 可以是 `task`（任务卡片上）、`taskMore`（任务卡片的更多操作里）或 `header`（详情页头）。不传 `form` 时使用默认的意见输入框，提交 `comment`。`available` 返回的可选项不会自动显示，需要选择提问对象等输入时，传入自定义 `form` 组件：它收到可见的审批单、可用操作（含 `choices`）、当前输入和 `onChange`。示例的 [`expense-feedback-forms.tsx`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/client/approvals/expense-feedback-forms.tsx) 用单选列表显示可选项，并从审批单的环节任务里取出人名。用 `activity` 自定义这条操作在动态里的显示，例如示例写出“Asked Mike Brown”。不需要覆盖页面或接口。

### 在审批版本中开启

注册后，在审批的 `flow.json` 中，给适用节点的 `actions.extensions` 开启它，保留其他操作配置。专业版可以用应用 CLI 的 `approvals options --json` 查看已注册的操作（`actionExtensions`）。示例的 [`flow.json`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/approvals/expense-claim/flow.json) 在财务审批上开启：

```json
{
  "key": "fin",
  "type": "approve",
  "name": "node.fin",
  "assignee": { "type": "env" },
  "actions": {
    "return": ["applicant", "previous"],
    "extensions": { "expense.requestInfo": true }
  }
}
```

不写或设为 `false` 即关闭；共用开关的“回复补充说明”不用单独写。专业版的设计器在节点设置的“设置 › 允许的操作”里显示同样的开关。修改后交付新版本，由人选择使用；进行中的审批单仍按原版本，看不到新操作。

离线检查（`approvals check --offline`）只检查文件结构；在应用里运行 `approvals check` 会确认操作已注册、节点类型匹配。版本里引用了应用没有注册的操作时检查会报 `FEATURE_UNAVAILABLE`，请应用开发者先注册对应操作，不要在审批版本里自己编造 key。

### 测试自定义操作

在测试用例里用 `executeAction` 步骤调用操作，`as` 是测试人员别名，`node` 选这个人的待办（`document` 目标省略）。输入里可以用 `{ "$user": "mike" }` 引用测试人员，用 `{ "$event": "request" }` 引用前面步骤用 `saveAs` 保存的动态。示例的 [`request-info.test.json`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/approvals/expense-claim/tests/route/request-info.test.json)：

```json
{
  "title": "Finance asks the manager for more information",
  "steps": [
    { "action": "submit", "values": { "title": "Client dinner", "expenseType": "meals", "amount": 1240, "expenseDate": "2026-12-17" } },
    { "action": "approve", "as": "mike" },
    {
      "action": "executeAction",
      "as": "fiona",
      "node": "fin",
      "key": "expense.requestInfo",
      "input": { "recipientId": { "$user": "mike" }, "comment": "Which client attended?" },
      "saveAs": "request"
    },
    {
      "action": "executeAction",
      "as": "mike",
      "key": "expense.answerInfo",
      "input": { "requestId": { "$event": "request" }, "comment": "Northwind Traders, two people." }
    },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } },
    {
      "expect": "notices",
      "items": [
        { "type": "expense.infoRequested", "to": "mike" },
        { "type": "expense.infoAnswered", "to": "fiona" }
      ]
    }
  ]
}
```

审批版本开启了自定义操作时，`approvals test` 会启动应用来加载已注册的操作，因此要先完成应用配置（`pnpm nocobase config init`）。重复同一个 `requestId` 可以测试重放；用 `{ "expect": "precheck", "event": "extension", ... }` 检查预检结果。专业版还可以在 `approvals simulate` 的输入里加 `actionSteps`，在临时数据库里预演这些步骤。测试用例的完整写法见[审批目录文件](files.md#测试用例)。

### 从接口调用

审批单详情的 `actions.extensions` 列出当前可用的自定义操作。调用 `POST /api/approvalFlows/documents/{id}/precheck` 预检，`event` 设为 `extension`，带上 `key`、`input`、`task` 目标的任务 ID 和打开时的修订号；正式执行时把 `event` 换成唯一的 `requestId`。结果不确定时按原内容重试，重放会返回当前详情，并带上 `Idempotency-Replayed: true` 响应头。
