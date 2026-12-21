---
title: 钩子与通知事件
description: 在审批的各个时机用钩子校验、计算和读写业务数据，了解内置通知事件及其变量，并用插件代码注册自定义通知事件。
---

## 钩子

钩子写在审批目录的 `hooks/<时机>.ts` 中，每个时机一个文件，默认导出一个从 `@nocobase/app-plugin-approvals/hooks` 引入的 `defineHook(...)`。钩子在当前操作的数据库事务里执行，失败时整次操作回滚，并把错误返回给操作人。

> [!NOTE]
> 社区版会导入并执行随应用仓库交付的钩子，但不提供钩子的编写入口：没有事件编辑器，社区版 Skill 也不包含钩子的编写指南。要让 Agent 编写或修改钩子，需要专业版的 Skill（`nocobase-app-plugin-approvals-pro`）；写入外部数据库的钩子也只有专业版提供。

下面的钩子在费用报销通过后，为申请人写一条报销记录，供财务对账：

```ts
// hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

`expenseRecords` 是应用里已有的业务表。`id` 在审批包内唯一且保持稳定；`title`、`description` 是文案 key，在设计器的“事件”视图里展示；`kind` 为 `validate`、`compute`、`write`、`function` 或 `custom`。`Values` 和节点 key 的类型由检查根据 `model.json` 和 `flow.json` 生成。共用的函数放在 `lib/*.ts`。

### 时机

| 时机 | 类型 | 何时运行 |
| --- | --- | --- |
| `beforeStart` | 拦截 | 提交和重新提交，保存本轮内容之前 |
| `afterStart` | 后置 | 提交和重新提交，保存本轮内容之后 |
| `node.<key>.afterEnter` | 后置 | 到达节点、待办已生成时（抄送节点：抄送已发出时），每轮一次 |
| `node.<key>.beforeAct` | 拦截 | 处理人处理自己的待办、写入改动之前 |
| `node.<key>.afterAct` | 后置 | 一条待办处理完成之后，包括自动同意、转交、加签和指定处理人 |
| `node.<key>.afterLeave` | 后置 | 节点得出结论或被退回、驳回、撤回、终止打断时，每轮一次 |
| `afterEnd` | 后置 | 审批单进入最终状态时 |

- `when` 用来过滤：`afterLeave` 和 `afterEnd` 按结果（`outcome`，例如 `approved`、`rejected`），`beforeAct` 和 `afterAct` 按操作（`action`，例如 `return`）。只想在整张审批单被驳回时执行一次，用 `afterEnd` 加 `when: { outcome: ['rejected'] }`。
- **拦截型**可以拒绝本次操作（`ctx.reject({ field, message })`），或计算并返回本环节不可编辑的字段，计算结果可以参与后续条件分支。
- **后置型**用于和业务表联动：用 `ctx.db.repository(...)` 读写业务表，用 `ctx.writeBack(...)` 把审批单的值写回业务表，或用 `ctx.fn(...)` 调用插件用 `defineApprovalFunction` 注册的服务端函数。
- 钩子不能改变流程走向、处理人或审批单状态。条件分支节点没有钩子，抄送节点只有 `afterEnter` 和 `afterLeave`。

### 读写业务数据

用 `pnpm nocobase approvals data options --json` 查看钩子可以读写的连接、业务表和字段。`ctx.db.repository(<表>)` 提供 `findOne`、`findMany`、`count`、`exists`；后置型钩子还可以用 `createOne`、`updateMany`、`upsertOne`、`deleteMany`，用 `{ increment }`、`{ decrement }` 做原子增减。批量写入必须带过滤条件，匹配超过 200 行时操作失败。审批自己的表不能读写。

钩子在服务端沙箱里运行，不能访问服务器或发网络请求，但它以系统级数据库权限执行，可以读写审批自有表以外的任意表，包括操作人自己无权访问的记录。所以编写钩子需要“管理审批流程”权限（`approvalFlows.flows/manage`），只授予系统管理员。

写外部数据库由专业版提供，需要通过发件箱并在目标库准备回执表，失败的写入由管理员在审批单详情里重试，见[跨库写回](../../../manual/foundation/approvals/operations.md#跨库写回)。

### 审核数据访问

尽量用固定的表名，便于对比。使用版本前的确认弹窗（专业版）列出钩子相对当前版本新增和减少的连接、数据表与操作，名称动态确定的表显示为星号，需要复核钩子代码，实际写入以审计记录为准。用测试用例的 `writes` 和 `calls` 断言覆盖符合条件和不符合条件的两种情况，见[测试用例](files.md#测试用例)。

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

应用默认文案在 **系统设置 › 通知 › 通知类型** 的审批分组里按语言设置，之后每次发送都读取它，包括进行中的审批单。专业版里，`notifications.json` 的 `events` 和 `flow.json` 节点上的 `notifications` 可以覆盖应用默认值；节点改名或移动时保留它的文案 key。文案可用 `{{document.title}}`、`{{values.<字段>}}`、`{{node.name}}`、`{{action.comment}}` 等变量，只能引用接收人可见的字段。申请人主动撤回或撤销申请不发结果通知。

## 自定义通知事件

插件可以注册自己的通知事件，例如“报销逾期”，或[自定义操作](actions.md)要发的通知。在服务端 Provider 的 `boot()` 中调用：

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  // 带命名空间的事件 key（如 expense.overdue）、接收人身份（沿用一个内置事件）、
  // 名称、多语言默认标题和正文、变量说明，以及可选的预览示例值
});
```

注册后，这个事件出现在系统通知设置里；专业版的设计器和支持这种接收人身份的节点里也会出现。业务事务提交后调用 `handle.notify({ documentId, taskId, factId, variables })` 发送：面向任务的事件传任务 ID，面向申请人的事件省略 `taskId`；同一次事件重试时使用相同的 `factId`。接收人、锁定的版本、文案覆盖、语言、可见字段和启用的渠道由审批插件确定。在 `shutdown()` 中调用 `handle.unregister()`。
