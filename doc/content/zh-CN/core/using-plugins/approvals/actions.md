---
title: 审批操作
description: 按发起人、处理人、加签人、抄送人和管理员查看已支持的审批操作及其配置项，并用插件代码给审批添加自定义操作。
---

## 已支持的操作

审批单详情里出现哪些按钮由服务端决定：只显示当前身份、当前环节可以用的操作。下面的配置项写在 `flow.json` 里，专业版也可以在设计器的发起节点和各节点设置中修改。标为专业版的操作和配置项，只有社区版时不提供；在 `flow.json` 里写了这些配置项（包括设为 `false`），社区版检查会报 `FEATURE_UNAVAILABLE`。

### 发起人

| 操作 | 何时可用 | 配置项 | 意见 |
| --- | --- | --- | --- |
| 提交 | 在发起人范围内，审批已启用 | 发起节点的发起人（`start.initiators`） | — |
| 存草稿、删除草稿 | 审批允许存草稿 | `start.draft`，默认允许 | — |
| 撤回 | 审批进行中，且符合撤回规则 | `settings.withdraw`：第一个节点处理前（默认）、流程结束前、不允许 | 不需要 |
| 催办（专业版） | 审批进行中，同一张审批单每小时一次 | — | 不需要 |
| 重新提交 | 审批单被退回给申请人 | 可修改的字段由“退回修改”列的字段权限决定 | 不需要 |
| 撤销申请 | 审批单被退回给申请人 | — | 不需要 |
| 评论 | 能查看这张审批单 | — | 评论内容必填 |

### 处理人

| 操作 | 节点 | 配置项 | 意见 |
| --- | --- | --- | --- |
| 同意 | 审批 | `actions.approveNeedsComment` | 默认选填 |
| 驳回 | 审批 | `actions.reject`（默认允许）、`actions.rejectNeedsComment` | 默认必填 |
| 完成办理 | 办理 | `actions.doneNeedsComment` | 默认选填 |
| 退回 | 审批、办理 | `actions.return`：申请人（默认）、上一个处理节点、走过的任一节点，或不允许 | 总是必填 |
| 转交（专业版） | 审批、办理 | `actions.transfer`，默认允许 | 选填 |
| 加签（专业版） | 审批、办理 | `actions.addSigner`：不允许（默认）、加签人处理后直接往下（`next`）、加签人提意见后回到我（`back`） | 选填 |
| 评论 | 任意 | — | 评论内容必填 |

审批节点的审批方式决定多人时如何得出这一步的结论：或签、会签和顺序会签两版都有，按比例和按人数表决（`mode: "vote"`）由专业版提供；表决时一次驳回计为一张反对票。

### 加签人（专业版）

| 加签方式 | 加签人能做什么 | 意见 |
| --- | --- | --- |
| 加签人处理后直接往下（`next`） | 和处理人一样同意、驳回、退回或完成办理，处理后进入下一步 | 与该节点的处理人相同 |
| 加签人提意见后回到我（`back`） | 同意或不同意，意见回到请他提意见的人，不会驳回审批单 | 不同意时必填 |

### 抄送人

抄送人可以查看审批单（字段按抄送节点的字段权限显示）、评论，以及把自己的抄送标为已读或未读。抄送节点的对象在 `to` 中配置：角色、指定人员或申请人。

### 管理员

| 操作 | 需要的权限 | 意见 |
| --- | --- | --- |
| 终止 | `approvalFlows.documents/manage`，审批单进行中或退回修改 | 原因必填 |
| 允许管理员使用的自定义操作 | `approvalFlows.documents/view` 和 `approvalFlows.documents/manage` | 按操作的定义 |
| 转交（管理员，专业版） | `approvalFlows.documents/manage` | 选填 |
| 指定处理人（专业版） | `approvalFlows.documents/manage`，环节有待指定处理人的任务 | 不需要 |
| 催办（专业版） | `approvalFlows.documents/manage`，不受频率限制 | 不需要 |
| 重试外部同步（专业版） | `approvalFlows.documents/manage`，钩子登记的外部写入失败 | 不需要 |
| 按人交接（专业版） | `approvalFlows.documents/view` 和 `handover` | 不需要 |

找不到处理人时怎么办由 `settings.onEmpty` 决定：社区版只有 `fail`（本次操作失败并回滚）；专业版还有 `admin`（转给管理员指定，专业版的默认值）和 `autoApprove`（自动通过）。处理人是申请人本人时照常处理还是自动通过，由 `settings.onApplicant` 决定，两版都有。开启审批合并（`settings.dedupe`，专业版）后，同一个人在后续环节会沿用之前的意见自动通过。

## 添加自定义审批操作

内置操作不够用时，可以用插件代码注册自己的操作，社区版和专业版都支持。以费用报销为例：财务审批时，财务想先问问之前审批过的经理，但不想退回整张审批单。专业版的示例插件 `@nocobase/app-plugin-approval-flows-example` 为此注册了两个操作：

- **征询意见**（`example.consult`）：审批或办理节点上待处理的处理人，选择本轮里已经处理过的人或抄送人，填写问题。
- **答复征询**（`example.reply`）：被征询的人在审批单页头答复一次，前提是提问人的任务仍待处理。它和“征询意见”共用一个开关。

问题、答复和双方都会显示在审批单动态里，能查看审批单的人都能看到。这两个操作不授予额外的查看权限、不计票、不改变处理人，也不影响审批结论。

![财务在征询意见弹窗里选择经理并填写问题](/assets/manual/foundation/approvals/custom-action-dialog.webp)

![经理答复后，问答显示在财务这一步的动态里](/assets/manual/foundation/approvals/custom-action-activity.webp)

一个自定义操作由三部分组成：服务端注册操作的逻辑，客户端注册按钮，审批版本在节点上开启它。

### 在服务端注册操作

在插件服务端 Provider 的 `boot()` 中注册通知事件和操作，保存 `registerApprovalAction` 返回的注销函数，在 `shutdown()` 中调用。下面的代码简化自示例插件的 `server/consultation.ts`，只保留“征询意见”；“答复征询”的写法相同，用 `switchKey: 'example.consult'` 共用开关，`target` 为 `document`，`roles` 为 `['assignee', 'cc']`：

```ts
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const askLabel = { 'en-US': 'Ask for feedback', 'zh-CN': '征询意见', 'ja-JP': '意見を求める' };

// 可以征询的人：本轮里已经处理过的审批人和办理人，以及抄送人，不含自己和自动处理的任务
function recipients(ctx: ApprovalActionContext) {
  if (ctx.task?.kind !== 'main') return [];
  const people = new Set<string>();
  for (const t of ctx.tasks) {
    if (
      t.assigneeId &&
      t.assigneeId !== ctx.actorId &&
      ctx.participants.has(t.assigneeId) &&
      !t.auto &&
      (t.kind === 'cc' || ['approved', 'done', 'agreed', 'disagreed'].includes(t.status))
    )
      people.add(t.assigneeId);
  }
  return [...people].map((id) => ({ id, userId: id }));
}

export class ConsultActionsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@example/approval-consult';
  private unregister?: () => void;

  public override async boot(): Promise<void> {
    // 通知要用已注册的通知事件
    await registerApprovalNoticeEvent(this.app, {
      event: 'example.consult',
      context: 'todo',
      contributor: '@example/approval-consult',
      contributorLabel: 'Approval example',
      name: askLabel['en-US'],
      trigger: 'A reviewer asks for feedback',
      recipients: 'Selected participant',
      variables: [],
      locales: Object.keys(askLabel),
      defaults: (locale) => ({
        title: askLabel[locale as keyof typeof askLabel] + ' ({{document.title}})',
        body: '{{actor.nickname}}\n{{action.comment}}',
      }),
    });
    this.unregister = registerApprovalAction(this.app, {
      key: 'example.consult',
      label: askLabel,
      target: 'task',
      nodes: ['approve', 'handle'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipient: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      available: recipients,
      execute(ctx, { recipient, comment }) {
        if (!recipients(ctx).some((p) => p.id === recipient)) {
          throw new ApprovalFlowsError('INVALID_ASSIGNEE', 'Select a previous reviewer or copied participant.');
        }
        return {
          data: { recipient, comment },
          notify: { event: 'example.consult', userIds: [recipient], comment },
        };
      },
    });
  }

  public override async shutdown(): Promise<void> {
    this.unregister?.();
  }
}
```

主要配置项：

| 配置项 | 说明 |
| --- | --- |
| `key` | 带命名空间的唯一 key，例如 `example.consult` |
| `label` | 按语言的名称，设计器开关和按钮都使用它 |
| `target` | `task`：针对当前人的待办；`document`：针对整张审批单 |
| `nodes` | 适用的节点类型：`approve`、`handle` |
| `roles` | 谁可以用：`applicant`、`assignee`、`cc`、`admin`。`admin` 指同时有 `approvalFlows.documents/view` 和 `manage` 的人；`task` 目标还要求是这条待办的处理人 |
| `statuses` | 审批单处于哪些状态时可用，例如 `running` |
| `bumpRevision` | 操作是否改变审批单的修订号；改变时，调用方必须带上打开时的修订号 |
| `schema` | 输入的校验规则 |
| `available` | 可选。返回是否可用，或返回可选项（例如可提问的人）。保持为纯函数 |
| `execute` | 执行操作，返回写进动态的公开字段 `data`，需要通知时返回 `notify` |
| `switchKey` | 可选。与另一个已注册操作共用开关，例如“答复征询”共用“征询意见”的开关 |

`execute` 里要按只读的本轮、任务、参与人和之前的扩展事件再核对一次输入。回调里不要产生外部副作用：预检会执行后回滚，测试也运行同一段代码。通知在事务提交后发送；`notify.event` 要用已注册的通知事件（见[自定义通知事件](hooks.md#自定义通知事件)），只发给仍在参与的人。操作不能修改任务或流程走向。

### 在客户端注册按钮

在客户端插件初始化时调用 `registerApprovalActionButton`，`key` 与服务端相同。示例插件把“征询意见”放在任务卡片上，把“答复征询”放在详情页头，两个按钮共用一个选择对象并填写内容的表单：

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { ConsultationForm, Activity } from './consultation';

registerApprovalActionButton({
  key: 'example.consult',
  position: 'task',
  label: { 'en-US': 'Ask for feedback', 'zh-CN': '征询意见', 'ja-JP': '意見を求める' },
  form: ConsultationForm,
  activity: Activity,
});
registerApprovalActionButton({
  key: 'example.reply',
  position: 'header',
  label: { 'en-US': 'Reply to question', 'zh-CN': '答复征询', 'ja-JP': '質問に回答' },
  form: ConsultationForm,
  activity: Activity,
});
```

`position` 可以是 `task`（任务卡片上）、`taskMore`（任务卡片的更多操作里）或 `header`（详情页头）。不传 `form` 时使用默认的意见输入框，提交 `comment`；需要选择提问对象等输入时，传入自定义 `form` 组件，它收到可见的审批单、可用操作、当前输入和 `onChange`。用 `activity` 自定义这条操作在动态里的显示。两个注册函数都返回注销函数，不需要覆盖页面或接口。

### 在审批版本中开启

注册后，操作出现在 `approvals options --json` 的 `actionExtensions` 里。在审批的 `flow.json` 中，给适用节点的 `actions.extensions` 开启它，保留其他操作配置：

```json
{
  "key": "fin",
  "type": "approve",
  "actions": { "extensions": { "example.consult": true } }
}
```

不写或设为 `false` 即关闭。专业版的设计器在节点设置的“设置 › 可以做什么”里显示同样的开关。修改后交付新版本，由人选择使用；进行中的审批单仍按原版本，看不到新操作。

先运行离线检查确认文件结构，再在应用里检查操作已注册、节点类型匹配。版本里引用了应用没有注册的操作时检查会报错，请应用开发者先安装对应插件，不要在审批版本里自己编造 key。

### 测试自定义操作

在测试用例里用 `executeAction` 步骤调用操作，`as` 是测试人员别名，`node` 选这个人的待办（`document` 目标省略）。输入里可以用 `{ "$user": "mike" }` 引用测试人员，用 `{ "$event": "question" }` 引用前面步骤用 `saveAs` 保存的动态：

```json
{
  "title": "Finance asks the manager for feedback",
  "steps": [
    { "action": "submit", "values": { "title": "Booth", "amount": 2400, "expenseType": "travel" } },
    { "action": "approve", "as": "mike" },
    {
      "action": "executeAction",
      "as": "fiona",
      "node": "fin",
      "key": "example.consult",
      "input": { "recipient": { "$user": "mike" }, "comment": "Does this include delivery?" },
      "saveAs": "question"
    },
    {
      "action": "executeAction",
      "as": "mike",
      "key": "example.reply",
      "input": { "replyTo": { "$event": "question" }, "comment": "Yes" }
    },
    { "expect": "notices", "items": [{ "type": "example.reply", "to": "fiona" }] }
  ]
}
```

重复同一个 `requestId` 可以测试重放；用 `{ "expect": "precheck", "event": "extension", ... }` 检查预检结果。专业版还可以在 `approvals simulate` 的输入里加 `actionSteps`，在临时数据库里预演这些步骤。测试用例的完整写法见[审批目录文件](files.md#测试用例)。

### 从接口调用

审批单详情的 `actions.extensions` 列出当前可用的自定义操作。调用 `POST /api/approvalFlows/documents/{id}/precheck` 预检，`event` 设为 `extension`，带上 `key`、`input`、`task` 目标的任务 ID 和打开时的修订号；正式执行时把 `event` 换成唯一的 `requestId`。结果不确定时按原内容重试，重放会返回当前详情，并带上 `Idempotency-Replayed: true` 响应头。
