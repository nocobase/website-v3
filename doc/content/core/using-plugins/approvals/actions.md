---
title: Approval actions
description: See the supported approval actions and their settings for applicants, handlers, added signers, CC recipients and administrators, and add custom actions to approvals with plugin code.
---

## Supported actions

The server decides which buttons appear in the request details: only the actions available to the current role in the current step are shown. The settings below are written in `flow.json`; with Pro, they can also be changed in the designer's start node and node settings. Actions and settings marked Pro are not available with Community alone; if `flow.json` contains these settings (even set to `false`), the Community check reports `FEATURE_UNAVAILABLE`.

### Applicant

| Action | When available | Setting | Comment |
| --- | --- | --- | --- |
| Submit | Among the applicants, with the approval enabled | Applicants on the start node (`start.initiators`) | — |
| Save draft, Delete draft | The approval allows drafts | `start.draft`, allowed by default | — |
| Withdraw | The approval is in progress and the withdraw rule allows it | `settings.withdraw`: before the first node is handled (default), before the flow ends, never | Not needed |
| Remind (Pro) | The approval is in progress, once an hour per request | — | Not needed |
| Resubmit | The request was returned to the applicant | The editable fields are decided by the field permissions in the "resubmit" column | Not needed |
| Cancel request | The request was returned to the applicant | — | Not needed |
| Comment | Can view the request | — | Comment text required |

### Handler

| Action | Node | Setting | Comment |
| --- | --- | --- | --- |
| Approve | Approval | `actions.approveNeedsComment` | Optional by default |
| Reject | Approval | `actions.reject` (allowed by default), `actions.rejectNeedsComment` | Required by default |
| Complete | Handling | `actions.doneNeedsComment` | Optional by default |
| Return | Approval, handling | `actions.return`: the applicant (default), the previous handling node, any visited node, or not allowed | Always required |
| Transfer (Pro) | Approval, handling | `actions.transfer`, allowed by default | Optional |
| Add signer (Pro) | Approval, handling | `actions.addSigner`: not allowed (default), the added signer handles it and the flow moves on (`next`), the added signer gives an opinion and it comes back to me (`back`) | Optional |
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
| Terminate | `approvalFlows.documents/manage`, with the request in progress or returned | Reason required |
| Custom actions that allow administrators | `approvalFlows.documents/view` and `approvalFlows.documents/manage` | As the action defines |
| Transfer (administrator, Pro) | `approvalFlows.documents/manage` | Optional |
| Assign handler (Pro) | `approvalFlows.documents/manage`, with the step having tasks waiting for a handler | Not needed |
| Remind (Pro) | `approvalFlows.documents/manage`, without the rate limit | Not needed |
| Retry external sync (Pro) | `approvalFlows.documents/manage`, when an external write registered by a hook failed | Not needed |
| Handover by person (Pro) | `approvalFlows.documents/view` and `handover` | Not needed |

What happens when no handler is found is decided by `settings.onEmpty`: Community has only `fail` (the action fails and rolls back); Pro also has `admin` (sent to an administrator to assign, Pro's default) and `autoApprove` (approved automatically). Whether a handler who is also the applicant handles it normally or it is approved automatically is decided by `settings.onApplicant`, in both editions. With approval deduplication on (`settings.dedupe`, Pro), the same person is approved automatically in later steps using their earlier opinion.

## Add a custom approval action

When the built-in actions are not enough, you can register your own actions with plugin code, in both Community and Pro. Take an expense claim: during finance review, finance wants to ask the manager who approved earlier, without returning the whole request. The Pro example plugin `@nocobase/app-plugin-approval-flows-example` registers two actions for this:

- **Ask for feedback** (`example.consult`): a handler with a pending task at an approve or handle node chooses someone who already acted in this round, or a copied participant, and writes a question.
- **Reply to question** (`example.reply`): the person asked replies once from the request header, while the asker's task is still pending. It shares a switch with "Ask for feedback".

The question, the reply and both people appear in the request's activity, visible to everyone who can view the request. These two actions grant no extra view permission, do not count as votes, do not change handlers and do not affect the outcome.

![Finance chooses the manager and writes a question in the Ask for feedback dialog](/assets/manual/foundation/approvals/custom-action-dialog.webp)

![After the manager replies, the question and answer appear in the activity at the finance step](/assets/manual/foundation/approvals/custom-action-activity.webp)

A custom action has three parts: the server registers the action's logic, the client registers the button, and the approval version turns it on for a node.

### Register the action on the server

In `boot()` of the plugin's server Provider, register the notice event and the action, keep the unregister function returned by `registerApprovalAction`, and call it in `shutdown()`. The code below is simplified from the example plugin's `server/consultation.ts` and keeps only "Ask for feedback"; "Reply to question" is written the same way, with `switchKey: 'example.consult'` to share the switch, `target` set to `document` and `roles` set to `['assignee', 'cc']`:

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

// People who can be asked: reviewers and handlers who already acted in this round, plus copied participants, excluding yourself and automatic tasks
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
    // Notifications must use a registered notice event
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

Main settings:

| Setting | Description |
| --- | --- |
| `key` | A unique namespaced key, for example `example.consult` |
| `label` | The name per language, used by both the designer switch and the button |
| `target` | `task`: the current person's to-do; `document`: the whole request |
| `nodes` | Node types it applies to: `approve`, `handle` |
| `roles` | Who can use it: `applicant`, `assignee`, `cc`, `admin`. `admin` means someone with both `approvalFlows.documents/view` and `manage`; a `task` target also requires being this to-do's handler |
| `statuses` | The request statuses in which it is available, for example `running` |
| `bumpRevision` | Whether the action changes the request's revision; when it does, callers must pass the revision from when they opened it |
| `schema` | Validation rules for the input |
| `available` | Optional. Returns whether it is available, or returns choices (such as the people who can be asked). Keep it a pure function |
| `execute` | Runs the action, returns the public fields `data` written to the activity, and `notify` when a notification is needed |
| `switchKey` | Optional. Shares a switch with another registered action, for example "Reply to question" sharing the switch of "Ask for feedback" |

In `execute`, check the input again against the read-only round, task, participants and earlier extension events. Do not cause external side effects in the callbacks: prechecks run them and then roll back, and tests run the same code. Notifications are sent after the transaction commits; `notify.event` must be a registered notification event (see [Custom notification events](hooks.md#custom-notification-events)) and is sent only to people still participating. Actions cannot change tasks or the route.

### Register the button on the client

Call `registerApprovalActionButton` when the client plugin initializes, with the same `key` as on the server. The example plugin puts "Ask for feedback" on the task card and "Reply to question" in the request header; both buttons share a form for choosing whom to ask (or which question to answer) and writing the text:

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

`position` can be `task` (on the task card), `taskMore` (in the task card's more actions) or `header` (the details header). Without `form`, the default comment box is used and submits `comment`; when you need input such as choosing whom to ask, pass a custom `form` component, which receives the visible request, available actions, current input and `onChange`. Use `activity` to customize how the action appears in the activity. Both registration functions return an unregister function, and you do not need to override pages or APIs.

### Enable it in an approval version

Once registered, the action appears in `actionExtensions` of `approvals options --json`. In the approval's `flow.json`, turn it on in `actions.extensions` of the applicable node, keeping the other action settings:

```json
{
  "key": "fin",
  "type": "approve",
  "actions": { "extensions": { "example.consult": true } }
}
```

Leave it out or set it to `false` to turn it off. The Pro designer shows the same switch in the node settings under "Settings › What can be done". After changing it, deliver a new version for a person to choose to use; requests in progress stay on the original version and do not see the new action.

Run the offline check first to confirm the file structure, then check in the application that the action is registered and the node type matches. When a version references an action the application has not registered, the check reports an error; ask the application developer to install the corresponding plugin first, rather than inventing a key in the approval version.

### Test a custom action

Call the action in a test case with an `executeAction` step: `as` is the test person's alias, and `node` picks that person's to-do (omit it for a `document` target). In the input, `{ "$user": "mike" }` refers to a test person, and `{ "$event": "question" }` refers to an activity entry saved with `saveAs` in an earlier step:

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

Repeat the same `requestId` to test replays; check precheck results with `{ "expect": "precheck", "event": "extension", ... }`. With Pro you can also add `actionSteps` to the input of `approvals simulate` to rehearse these steps in a temporary database. For the full test case format, see [Approval directory files](files.md#test-cases).

### Call it from the API

`actions.extensions` in the request details lists the custom actions currently available. Call `POST /api/approvalFlows/documents/{id}/precheck` to precheck, with `event` set to `extension`, plus the `key`, `input`, the task ID for a `task` target, and the revision from when the request was opened; to run it for real, replace `event` with a unique `requestId`. When the result is uncertain, retry with the same content; a replay returns the current details with the `Idempotency-Replayed: true` response header.
