---
title: Approval actions and extensions
description: See the approval actions available to applicants, handlers, signers, CC recipients and administrators with their settings, and the three ways to extend an approval with hooks, form step pages and custom notification events.
---

## Supported actions

The server decides which buttons the approval details show: only the actions available to your role at the current step. The settings below live in `flow.json`; with Pro they can also be changed on the start node and each node's settings in the designer. Actions and settings marked Pro are not available with Community alone, and writing them in `flow.json` (even as `false`) fails Community's check with `FEATURE_UNAVAILABLE`.

### Applicants

| Action | When it is available | Setting | Comment |
| --- | --- | --- | --- |
| Submit | You are among the applicants and the approval is enabled | The start node's applicants (`start.initiators`) | — |
| Save draft, delete draft | The approval allows drafts | `start.draft`, allowed by default | — |
| Withdraw | The request is in progress and the withdrawal rule allows it | `settings.withdraw`: before the first node is handled (default), before the flow ends, or never | Not needed |
| Remind (Pro) | The request is in progress; once per hour per request | — | Not needed |
| Resubmit | The request was returned to the applicant | The editable fields come from the field permissions of the resubmission column | Not needed |
| Cancel request | The request was returned to the applicant | — | Not needed |
| Comment | You can view the request | — | The comment text is required |

### Handlers

| Action | Node | Setting | Comment |
| --- | --- | --- | --- |
| Approve | Approval | `actions.approveNeedsComment` | Optional by default |
| Reject | Approval | `actions.reject` (allowed by default), `actions.rejectNeedsComment` | Required by default |
| Complete | Handling | `actions.doneNeedsComment` | Optional by default |
| Return | Approval, handling | `actions.return`: the applicant (default), the previous handling node, any visited node, or not allowed | Always required |
| Transfer (Pro) | Approval, handling | `actions.transfer`, allowed by default | Optional |
| Add signer (Pro) | Approval, handling | `actions.addSigner`: not allowed (default), signers handle it and it moves on (`next`), or signers give their opinion and it comes back (`back`) | Optional |
| Comment | Any | — | The comment text is required |

An approval node's mode decides how a step with several people reaches its outcome: any one, all and all in order exist in both editions, while voting by ratio or count (`mode: "vote"`) comes with Pro. In a vote, a rejection counts as one vote against.

### Signers (Pro)

| Signer mode | What the signer can do | Comment |
| --- | --- | --- |
| Signers handle it and it moves on (`next`) | Approve, reject, return or complete like a handler; the request then moves to the next step | Same as the node's handlers |
| Signers give their opinion and it comes back (`back`) | Agree or disagree; the opinion goes back to the person who asked and never rejects the request | Required to disagree |

### CC recipients

CC recipients can view the request (with the field permissions of the CC node), comment, and mark their own copy as read or unread. A CC node's recipients are set in `to`: roles, named people or the applicant.

### Administrators

| Action | Permission | Comment |
| --- | --- | --- |
| Terminate | `approvalFlows.documents/manage`, when the request is in progress or returned | Reason required |
| Transfer (administrator, Pro) | `approvalFlows.documents/manage` | Optional |
| Assign (Pro) | `approvalFlows.documents/manage`, when a step has a task waiting for a handler | Not needed |
| Remind (Pro) | `approvalFlows.documents/manage`, without the frequency limit | Not needed |
| Retry external sync (Pro) | `approvalFlows.documents/manage`, when an external write registered by a hook failed | Not needed |
| Hand over (Pro) | `approvalFlows.documents/view` and `handover` | Not needed |

`settings.onEmpty` decides what happens at a step with no handler: Community offers only `fail` (the action fails and rolls back); Pro adds `admin` (an administrator assigns a handler, the Pro default) and `autoApprove`. `settings.onApplicant` decides whether a step whose handler is the applicant is handled normally or approved automatically, in both editions. With duplicate approvals merged (`settings.dedupe`, Pro), a person who already decided earlier is approved automatically at later steps with the same opinion.

## Ways to extend

Hooks work in both Community and Pro and are written in the approval directory in the application repository; writing hooks and custom pages online in Pro requires the `approvalFlows.flows/code` permission. Hooks can read and write all business data, which is equivalent to system administrator access within the application, so let only trusted people write them.

### Hooks

Hooks are written in the approval directory's `hooks/<moment>.ts`, one file per moment, each default-exporting a `defineHook(...)` imported from `@nocobase/app-plugin-approvals/hooks`. A hook runs synchronously in the database transaction of the current action; when it fails, the whole action rolls back and the error goes to the person acting.

| Moment | Kind | When it runs |
| --- | --- | --- |
| `beforeStart` | Intercepting | On submit and resubmit, before this round's content is saved |
| `afterStart` | After | On submit and resubmit, after this round's content is saved |
| `node.<key>.afterEnter` | After | When the request reaches the node and its tasks exist (for CC nodes, once copies are sent); once per round |
| `node.<key>.beforeAct` | Intercepting | When a handler acts on their own task, before the changes are written |
| `node.<key>.afterAct` | After | After a task is handled, including automatic approval, transfer, adding signers and assigning |
| `node.<key>.afterLeave` | After | When the node reaches its outcome or is interrupted by a return, rejection, withdrawal or termination; once per round |
| `afterEnd` | After | When the request reaches its final status; can be filtered by outcome (approved, rejected, withdrawn, terminated) |

- **Intercepting hooks** can reject the action (`ctx.reject`) or compute and set fields the current step cannot edit, and later condition branches can use the results.
- **After hooks** work with business collections, for example writing request values back with `ctx.writeBack(...)` or calling a function a plugin registered on the server with `defineApprovalFunction` (`ctx.fn(...)`).
- Hooks cannot change the route, the handlers or the request status. Condition branch nodes have no hooks, and CC nodes have only `afterEnter` and `afterLeave`.
- Hooks run in a server sandbox and cannot access the server or send network requests. Writing to another database is a Pro feature that goes through an outbox and needs a receipt table; an administrator can retry a failed external write from the approval details. See [Writes to other databases](operations.md#writes-to-other-databases-pro).

The confirmation dialog before enabling lists the connections, collections and operations the hooks add or remove compared with the current version; review them one by one. Collections whose names are decided at run time show as an asterisk: review the hook code, and rely on the audit log for the actual writes.

### Form step pages (Pro)

Each step's form is generated from the field permissions by default. When a step needs grouped fields, columns, a custom control or a live hint, write a page for it: `steps/start.tsx` for starting and resubmitting after a return, and `steps/<node key>.tsx` for an approval, handling or CC node. The page lays out fields with the components from `@nocobase/approval-ui` and only decides how they appear; which fields can be seen and written still comes from the field permissions. To change only the order of the start form's fields, set `startFormOrder` in `approval.json`.

See [Custom form pages](form-pages.md) for how to write them, what they can import, previewing and limits.

### Custom notification events

Besides the built-in events, a plugin can register its own notification event, such as an overdue expense. Call this in the boot phase of a server provider:

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

const handle = await registerApprovalNoticeEvent(app, {
  // a namespaced event key (such as expense.overdue), the recipient context (that of a built-in event),
  // labels, default titles and bodies per language, and variable descriptions
});
```

Once registered, the event appears in the system notification settings; with Pro it also appears on the designer's Notifications tab, and applicable nodes can override it. After the business transaction commits, call `handle.notify({ documentId, taskId, factId, variables })` to send it: pass the task ID for a node event, and leave out `taskId` for an event addressed to the applicant. Reuse the same `factId` when retrying the same occurrence. The Approvals plugin resolves the recipients, locked version, texts, language, visible fields and channels. Call `handle.unregister()` when the application shuts down.
