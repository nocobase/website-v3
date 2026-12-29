---
title: 扩展开发
metaDescription: "面向 NocoBase 3 应用与插件开发者的审批扩展开发：调整审批中心入口与复用组件、自定义审批操作、自定义通知事件、自定义流程节点与程序化发起和终止审批单。"
---

除审批包文件、业务联动钩子与自定义表单页外，应用或独立插件还可以调整审批中心入口、扩展自定义审批操作、注册自定义通知事件、注册自定义流程节点，以及以程序方式发起和终止审批单。

## 调整审批中心入口与复用组件

审批中心（`/approvals`）默认挂载在主菜单并展示待处理数量。在客户端配置中按需调整：

- 在 `client/config/app-menu.ts` 中用 `hide('@nocobase/app-plugin-approvals:approvals')` 隐藏主菜单入口。
- 在 `client/config/header-menu.ts` 中加入 `headerAction('approval-flows-todo')`，在顶栏显示带待办计数的快捷入口。
- 在自定义扩展页面中，可直接从 `@nocobase/app-plugin-approvals/client` 导入 `ApprovalTaskBoxView` 和 `useTaskCounts` 复用审批中心的列表与计数，无需覆盖审批页面或接口。

## 自定义审批操作

内置操作无法满足协作需求时（例如财务审批时向之前的经理请求补充说明而不退回审批单），可按“服务端注册操作 → 客户端注册按钮 → 审批版本开启”三步扩展自定义操作，社区版和专业版均支持。完整可运行示例见 [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim)。

![两栏布局下财务在自定义操作弹窗里选择之前的审批人并填写问题](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225-zh.webp)

![经理回复后，问答记录显示在审批单右侧的流程动态里](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225-zh.webp)

### 在服务端注册操作

在服务端 Provider 的 `boot()` 中调用 `registerApprovalAction`（如需发通知，先通过 `registerApprovalNoticeEvent` 注册对应事件）：

```ts
// server/providers/expense-feedback.ts（摘自示例应用）
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

function earlierReviewers(context: ApprovalActionContext): string[] {
  return [
    ...new Set(
      context.tasks
        .filter(
          (t) =>
            t.kind !== 'cc' &&
            t.nodeKey !== context.node.key &&
            t.status !== 'pending' &&
            !t.auto &&
            t.assigneeId &&
            t.assigneeId !== context.actorId &&
            context.participants.has(t.assigneeId),
        )
        .map((t) => t.assigneeId as string),
    ),
  ];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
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
      available: (ctx) => earlierReviewers(ctx).map((userId) => ({ id: userId, userId })),
      execute: (ctx, input) => {
        if (!earlierReviewers(ctx).includes(input.recipientId)) {
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        }
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

| 配置项 | 说明 |
| --- | --- |
| `key` / `label` | 带命名空间的唯一 key 及多语言名称 |
| `target` | `task`（针对当前人的待办）或 `document`（针对整张审批单） |
| `nodes` / `roles` / `statuses` | 适用节点（`approve` / `handle`）、角色（`applicant` / `assignee` / `cc` / `admin`）与审批单状态 |
| `bumpRevision` | 是否推进审批单修订号；为 `true` 时调用方须传打开时的修订号 |
| `schema` | Zod 输入校验 |
| `available` | 可选纯函数，返回是否可用或候选项列表；列表为空时隐藏按钮 |
| `execute` | 复核输入并返回写入动态的 `data` 与可选 `notify`；不可修改任务或流程走向，不可产生外部副作用（预检会回滚） |
| `switchKey` | 可选，与另一个操作共用节点开关（如“回复补充说明”共用“请求补充说明”的开关） |

> [!NOTE]
> 在应用自有 Provider 中注册时，无需在 `shutdown()` 中注销：注册随应用容器释放，提前注销会导致 `approvals test` 读取不到已注册操作。独立插件如需卸载清理，可在关闭时调用返回的注销函数。

### 在客户端注册按钮

在客户端 Provider 的 `register()` 中调用 `registerApprovalActionButton`，保持 `key` 与服务端一致：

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

`position` 可选 `task`（任务卡片操作栏）、`taskMore`（任务卡片更多菜单）或 `header`（详情页头）。省略 `form` 时默认渲染意见框提交 `comment`；需要展示 `available` 返回的候选项时，传入自定义 `form` 组件；`activity` 用于自定义动态时间线中的展示内容。

### 在审批版本中开启与测试

在 `flow.json` 适用节点的 `actions.extensions` 中开启（专业版也可在设计器节点“允许的操作”里勾选；共用 `switchKey` 的配对操作无需单独开启）：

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

离线检查只校验文件格式；运行不带 `--offline` 的 `pnpm nocobase approvals check` 会验证操作是否已注册且节点类型匹配（未注册时校验会失败）。在 `tests/*.test.json` 中通过 `executeAction` 测试（可用 `{ "$user": "mike" }` 与 `{ "$event": "request" }` 引用人员和前面 `saveAs` 保存的事件）；由于 `pnpm nocobase approvals test` 会启动应用加载扩展，需先完成 `pnpm nocobase config init`。

### 从 HTTP 接口调用

审批单详情的 `actions.extensions` 返回当前可用的自定义操作：

- **预检**：`POST /api/approvalFlows/documents/{id}/precheck`，设置 `event: "extension"`，传入 `key`、`input`、`task` 目标的任务 ID 与当前修订号。
- **执行**：将 `event` 替换为唯一幂等 `requestId` 提交；重试相同 `requestId` 返回当前详情并附带 `Idempotency-Replayed: true` 响应头。

## 自定义通知事件

插件需要发出自定义审批通知（如“报销逾期”或自定义操作通知）时，在服务端 Provider 的 `boot()` 中调用 `registerApprovalNoticeEvent`：

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // 沿用某个内置事件的接收人身份语义
  contributor: 'expense-plugin',
  contributorLabel: 'Expense',
  name: 'Claim overdue',
  trigger: 'A claim exceeds its review SLA',
  recipients: 'Current reviewer',
  locales: ['en-US'],
  variables: [],
  defaults: () => ({
    title: 'Overdue: {{document.title}}',
    body: 'Please review {{document.title}}: {{document.url}}',
  }),
});
```

注册后该事件自动出现在系统通知模板与专业版设计器中。业务事务提交后调用 `handle.notify({ documentId, taskId, factId, variables })` 发送（面向任务传 `taskId`，面向申请人省略 `taskId`；重试沿用同一 `factId`），接收人、锁定版本、语言、可见字段和渠道由审批插件自动解析。在插件 `shutdown()` 中调用 `handle.unregister()`。

## 自定义流程节点

除内置的 `approve`、`handle`、`branch`、`cc` 外，扩展插件可以通过审批内核的节点扩展点注册新的流程节点类型（例如对接外部合规核验或嵌套子流程）。导入审批前需在服务端与客户端注册同一节点 `type`，并在使用该节点的版本存续期间保持注册可用。

### 节点配置格式

自定义节点在 `flow.json` 中使用常规的 `key`、`name`、`description`，并将自定义参数放在 `config` 字段中；除非节点声明了 `envUsers`，否则不在 `permissions.json` 建列，也不在 `env.json` 写 `nodes.<key>`：

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### 在服务端注册节点与恢复执行

在插件服务端 Provider 的 `register()` 中（审批插件注册服务之后），从 `@nocobase/app-plugin-approvals/server/tokens` 解析 `approvalExtensionsToken`，通过 `registry.nodeTypes.set(type, definition)` 注册节点定义；异步等待型节点在外部事件到达后，通过 `approvalEngineToken` 的 `kernel.resumeNode(...)` 恢复流转：

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. 注册节点类型（在 Provider.register() 中，每个应用注册一次）
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return { description: String(team), outcome: 'verified', values: { score: 90 } };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

// 2. 异步任务完成后恢复节点（重试复用同一 requestId）
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

关键契约与注意事项：

- **校验与条件引用**：用 `schema` 校验 `config`，按需实现 `check(config, context)` 结合 `context.flow`、`context.documentModel` 校验跨字段映射。通过 `outcomes` 和 `resultFields(config)` 暴露输出，后续条件分支即可引用 `steps.vendor.outcome == "verified"` 和 `steps.vendor.values.score >= 80`。
- **同步与异步结果**：`enter` 内全部数据库写入必须使用上下文提供的事务连接 `db`，外部调用放进 `afterCommit` 或发件箱。同步节点可直接从 `enter` 返回最终结果；异步节点返回 `{ kind: 'wait' }` 后由 `kernel.resumeNode` 结束。结果支持 `complete`、`reject`、`return`、`cancel`（将单据置为 `withdrawn`）；正常结束调用 `leave(..., 'completed')`，被撤回或终止调用 `leave(..., 'cancelled')`。
- **写回字段（`save`）**：`complete` 结果可附带 `save: { ... }` 在同一事务内更新单据字段与标题。**`save` 被引擎视为受信任写入**，会绕过字段写权限与附件归属校验，必须在服务端鉴权并构造补丁，禁止透传用户输入。
- **权限隔离与多语言原因**：`view(run, viewer)` 只返回该查看者有权看到的数据（前端接收为 `node.pluginView`）；结果可用结构化 `cause` 替代明文 `comment`，再通过 `view` 和 `describe(run, { userId, locale })` 按查看者权限和语言渲染，避免泄露敏感信息。
- **环境人员与撤回判定**：需要按环境配置人员时声明 `envUsers: { requiredWhen: { ... } }`，名单存于 `env.json` 的 `nodes.<key>.users`，`compile` 接收已解析的用户 ID；实现 `hasProcessed(db, nodeRun)` 可将节点外部处理计入“是否已有处理”，影响撤回规则。
- **缺失类型与测试**：若节点插件缺失，相关版本无法启用，运行中单据到达该节点时会暂停；安装包测试中用 `{"action": "resumeNode", "node": "vendor", "result": ...}` 模拟恢复。

### 在客户端注册节点与扩展插槽

从 `@nocobase/app-plugin-approvals/client` 导入 `ApprovalClientNodeType`、`ApprovalSlotContext`、`useApprovalSlots`，通过 `ApprovalSlotContext.Provider` 叠加到已有插槽上：

```tsx
import {
  ApprovalSlotContext,
  useApprovalSlots,
  type ApprovalClientNodeType,
} from '@nocobase/app-plugin-approvals/client';
import { BadgeCheck } from 'lucide-react';

const verificationNode: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) => String(node.pluginView ?? node.description ?? 'Vendor verification'),
};

export function VerificationSlotsProvider({ children }: { children: React.ReactNode }) {
  const base = useApprovalSlots();
  return (
    <ApprovalSlotContext.Provider
      value={{
        ...base,
        nodeTypes: [...base.nodeTypes, verificationNode],
      }}
    >
      {children}
    </ApprovalSlotContext.Provider>
  );
}
```

- 需要精细控制动态时间线样式、卡片或管理员动作时，用 `timelineRow({ document, event, last, view, node })` 替代 `activity`；被该节点退回时可用 `returnReason(node)` 展示退回原因。
- 声明了 `envUsers` 的节点同时实现 `people(config)`，以便节点列表和缺人检查识别人员条件。
- 除 `nodeTypes` 外，`ApprovalSlotContext` 还支持叠加 `documentBanners`（单据横幅）、`documentBadges`（列表徽标）、`confirmations`（操作确认提示）、`adminQueues`（审批管理自定义队列页签）与 `deleteDialog`（自定义删除确认框）。

## 程序化发起与终止审批单

受信任的服务端代码可通过 `approvalEngineToken` 的 `kernel` 以程序方式发起、终止审批单或删除插件草稿（调用方须先完成业务认证与授权，并为每次操作提供稳定的幂等 `requestId` 和可展示的 `source`）：

```ts
const { kernel } = app.container.resolve(approvalEngineToken);

const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});

await kernel.terminateDocument({
  documentId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

- `submit: true` 直接提交；`skipEnabled`、`skipInitiator`、`skipDraft` 与 `trustedValues` 仅限受信任服务端调用（HTTP 客户端不可设置），传入 `versionId` 与 `revision` 可校验版本未漂移，传入 `onCreated(db, documentId)` 可在同一事务中落库关联记录。
- 删除插件创建的草稿使用 `kernel.deleteDraft({ documentId, source, onDelete })`，在事务提交前同步清理插件侧关联。

### 删除保护与终态监听

需要阻止外部删除被引用的审批流程或监听审批单终态时，在 `approvalExtensionsToken` 上注册 `registry.beforeDeleteFlow.add(async (db, key) => ...)` 与 `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)`（后置监听需保持幂等）。
