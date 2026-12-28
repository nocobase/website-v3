---
title: Approval actions
description: See the supported approval actions and their settings for applicants, handlers, added signers, CC recipients and administrators, and add custom actions to approvals with plugin code.
deprecated: true
---

## Supported actions

The server decides which buttons appear in the request details: only the actions available to the current role in the current step are shown. The settings below are written in `flow.json`; with Pro, they can also be changed in the designer's start node and node settings. Actions and settings marked Pro are not available with Community alone; if `flow.json` contains these settings (even set to `false`), the Community check reports `FEATURE_UNAVAILABLE`.

### Applicant

| Action | When available | Setting | Comment |
| --- | --- | --- | --- |
| Submit | Among the applicants, with the approval enabled | Applicants on the start node (`start.initiators`) | — |
| Save draft, Delete draft | The approval allows drafts | `start.draft`, allowed by default | — |
| Withdraw | The approval is in progress and the withdraw rule allows it | `settings.withdraw`: before the first node is handled (default), before the flow ends, never. A withdrawn request waits for changes; it has not ended | Not needed |
| Remind (Pro) | The approval is in progress, once an hour per request | — | Not needed |
| Resubmit | The request was withdrawn, or returned to the applicant | The editable fields are decided by the field permissions in the "resubmit" column | Not needed |
| Cancel request | The request was withdrawn, or returned to the applicant. Canceling ends it; it can no longer be changed or submitted | — | Not needed |
| Comment | Can view the request | — | Comment text required |

### Handler

| Action | Node | Setting | Comment |
| --- | --- | --- | --- |
| Approve | Approval | `actions.approveNeedsComment` | Optional by default |
| Reject | Approval | `actions.reject` (allowed by default), `actions.rejectNeedsComment` | Required by default |
| Complete | Handling | `actions.doneNeedsComment` | Optional by default |
| Return | Approval, handling | `actions.return`: the applicant (default), the previous handling node, any visited node, or not allowed | Always required |
| Transfer (Pro) | Approval, handling | `actions.transfer`, allowed by default; restricted by the approval or step people range when configured | Optional |
| Add signer (Pro) | Approval, handling | `actions.addSigner`: not allowed (default), the added signer handles it and the flow moves on (`next`), the added signer gives an opinion and it comes back to me (`back`); restricted by the people range | Optional |
| Comment | Any | — | Comment text required |

An approval node's review mode decides how the step reaches a conclusion with several people: any-one, unanimous and sequential review are in both editions, and voting by ratio or count (`mode: "vote"`) comes with Pro; when voting, a rejection counts as one vote against.

### Added signer (Pro)

| Add signer mode | What the added signer can do | Comment |
| --- | --- | --- |
| The added signer handles it and the flow moves on (`next`) | Approve, reject, return or complete like a handler; the flow moves to the next step afterwards | Same as the node's handlers |
| The added signer gives an opinion and it comes back to me (`back`) | Agree or disagree; the opinion goes back to the person who asked and does not reject the request | Required when disagreeing |

### CC recipient

CC recipients can view the request (fields are shown according to the CC node's field permissions), comment, and mark their own copies as read or unread. A CC node's recipients are set in `to`: roles, named people or the applicant.

### Administrator

| Action | Permission needed | Comment |
| --- | --- | --- |
| Terminate | `approvalFlows.documents/manage`, with the request in progress or waiting to be revised (withdrawn or returned) | Reason required |
| Custom actions that allow administrators | `approvalFlows.documents/view` and `approvalFlows.documents/manage` | As the action defines |
| Reassign (administrator, Pro) | `approvalFlows.documents/manage`; respects the people range and preserves withdrawal before first handling | Optional |
| Assign handler (Pro) | `approvalFlows.documents/manage`, with the step having tasks waiting for a handler | Not needed |
| Remind (Pro) | `approvalFlows.documents/manage`, without the rate limit | Not needed |
| Retry external sync (Pro) | `approvalFlows.documents/manage`, when an external write or service call registered by a hook failed | Not needed |
| Task handover (Pro) | `approvalFlows.documents/view` and `handover` | Not needed |

What happens when no handler is found is decided by `settings.onEmpty`: Community has only `fail` (the action fails and rolls back); Pro also has `admin` (sent to an administrator to assign, Pro's default) and `autoApprove` (approved automatically). Whether a handler who is also the applicant handles it normally or it is approved automatically is decided by `settings.onApplicant`, in both editions. With approval deduplication on (`settings.dedupe`, Pro), the same person is approved automatically in later steps using their earlier opinion.

## Add a custom approval action

When the built-in actions are not enough, you can register your own actions in code, in both Community and Pro. Take an expense claim: during finance review, finance wants to ask the manager who approved earlier, without returning the whole claim. The example application [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) is a Community application that depends only on `@nocobase/app-plugin-approvals` as published on npm. It registers two actions for this:

- **Request info** (`expense.requestInfo`): a handler with a pending task at finance review opens **More** on the task card, chooses someone who already handled an earlier step in this round and writes a question.
- **Answer request** (`expense.answerInfo`): the person asked answers from the request header, once per question, while the asker's task is still pending. It shares a switch with "Request info".

The question and answer appear in the request's activity, visible to everyone who can see the request, and each side gets an inbox notification. The two actions grant no extra viewing permission, cast no vote, change no handler and do not affect the outcome.

![Finance chooses an earlier reviewer and writes a question in the custom action dialog in the two-pane workspace](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![After the manager answers, the exchange appears in the activity timeline on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

A custom action has three parts: the action's logic registered on the server, the button registered on the client, and the switch that an approval version turns on for a node. To run the example application, follow its [README](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/README.MD).

### Register the action on the server

Register the notice event and the action in `boot()` of a server Provider in your application or plugin. The code below is taken from the example's [`server/providers/expense-feedback.ts`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/server/providers/expense-feedback.ts) and keeps only "Request info" and its notice event:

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

// People who handled an earlier step of this round and are still participating, excluding yourself and automatic tasks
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
    // notify must use a registered notice event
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
      // Offer only the earlier reviewers; an empty list hides the button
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

"Answer request" is written the same way: `switchKey: 'expense.requestInfo'` shares the switch, and `target` is `document`. Its `available` returns, as choices, the questions from `context.events` that were sent to the current person, have no answer yet and whose asker's task is still pending; `execute` checks again and notifies the asker. Add the Provider to the list in `server/providers/index.ts`, and the actions are registered when the application starts.

Main options:

| Option | Description |
| --- | --- |
| `key` | A unique namespaced key, for example `expense.requestInfo` |
| `label` | The name per language, used by the designer switch and the button |
| `target` | `task`: the current person's pending task; `document`: the whole request |
| `nodes` | Node types it applies to: `approve`, `handle` |
| `roles` | Who can use it: `applicant`, `assignee`, `cc`, `admin`. `assignee` includes people who already handled a task in this round; `admin` means someone with both `approvalFlows.documents/view` and `manage`; a `task` target also requires being the handler of that task |
| `statuses` | Request statuses in which it is available, for example `running` |
| `bumpRevision` | Whether the action changes the request's revision; if so, callers must pass the revision from when they opened it |
| `schema` | Validation rules for the input |
| `available` | Optional. Returns whether it is available, or returns choices (such as the people who can be asked). Keep it a pure function |
| `execute` | Runs the action and returns the public `data` written to the activity, plus `notify` when it sends a notification |
| `switchKey` | Optional. Shares a switch with another registered action, for example "Answer request" sharing the switch of "Request info" |

In `execute`, check the input again against the read-only round, tasks, participants and earlier extension events. Do not cause external side effects in the callbacks: a precheck runs them and rolls back, and `approvals test` runs the same code. Notifications are sent after the transaction commits; `notify.event` must be a registered notice event (see [Custom notification events](hooks.md#custom-notification-events)) and only reaches people who are still participating. An action cannot change tasks or the route.

The register functions return an unregister function. The example registers in the application's own Provider, and the registrations go away with the application's container, so it does not unregister in `shutdown()`: `approvals test` starts and closes the application before it reads the registered actions, and unregistering early would leave the tests without them.

### Register the button on the client

Call `registerApprovalActionButton` when the client starts, with the same `key` as on the server. The example registers the two buttons in [`client/approvals/expense-feedback.ts`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/client/approvals/expense-feedback.ts), called by the client Provider in `client/service-provider.ts` during `register()`:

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

`position` is `task` (on the task card), `taskMore` (in the task card's More menu) or `header` (in the request header). Without `form`, the default comment box is used and submits `comment`. The choices returned by `available` are not shown automatically; when the action needs input such as whom to ask, pass a custom `form` component. It receives the visible request, the available action (with `choices`), the current input and `onChange`. The example's [`expense-feedback-forms.tsx`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/client/approvals/expense-feedback-forms.tsx) shows the choices as a radio list and takes the names from the tasks of the request's steps. Use `activity` to customize how the action appears in the activity; the example writes "Asked Mike Brown". No page or API needs to be overridden.

### Enable it in an approval version

Once it is registered, go to the approval's `flow.json` and turn it on in `actions.extensions` of the nodes it applies to, keeping the other action settings. With Pro, `approvals options --json` in the application CLI lists the registered actions (`actionExtensions`). The example's [`flow.json`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/approvals/expense-claim/flow.json) turns it on for finance review:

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

Leave it out or set it to `false` to turn it off; "Answer request", which shares the switch, needs no entry of its own. The Pro designer shows the same switches under "Settings › Allowed actions" in the node settings. After the change, deliver a new version and have someone choose to use it; requests in progress keep their version and do not get the new action.

The offline check (`approvals check --offline`) only checks the file structure; `approvals check` against the application confirms that the action is registered and the node type matches. When a version refers to an action the application has not registered, the check reports `FEATURE_UNAVAILABLE`; ask the application developer to register it rather than making up a key in the version.

### Test a custom action

In a test case, call the action with an `executeAction` step: `as` is the test person's alias and `node` picks that person's pending task (leave it out for a `document` target). In the input, `{ "$user": "mike" }` refers to a test person and `{ "$event": "request" }` to an activity entry saved by an earlier step with `saveAs`. The example's [`request-info.test.json`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/approvals/expense-claim/tests/route/request-info.test.json):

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

When an approval version turns on a custom action, `approvals test` starts the application to load the registered actions, so configure the application first (`pnpm nocobase config init`). Repeating the same `requestId` tests a replay; check precheck results with `{ "expect": "precheck", "event": "extension", ... }`. In Pro, you can also add `actionSteps` to the `approvals simulate` input to rehearse these steps in a temporary database. For the full test case format, see [Approval files](files.md#test-cases).

### Call it from the API

`actions.extensions` in the request details lists the custom actions currently available. Call `POST /api/approvalFlows/documents/{id}/precheck` to precheck, with `event` set to `extension`, plus the `key`, `input`, the task ID for a `task` target, and the revision from when the request was opened; to run it for real, replace `event` with a unique `requestId`. When the result is uncertain, retry with the same content; a replay returns the current details with the `Idempotency-Replayed: true` response header.
