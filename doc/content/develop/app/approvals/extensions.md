---
title: Extension development
metaDescription: "Extend NocoBase 3 Approvals in application or plugin code: approval center UI entries, custom approval actions, custom notification events, custom flow nodes, and programmatic document control."
---

Beyond approval definition files, hooks, and custom form pages, applications and plugins can customize approval center entries, add custom approval actions, register custom notification events, contribute custom flow node types, and start or terminate approval documents programmatically.

## Customize approval center entries and reuse components

The approval center (`/approvals`) appears in the main menu with a pending count by default:

- Hide the main menu item in `client/config/app-menu.ts` with `hide('@nocobase/app-plugin-approvals:approvals')`.
- Show a pending badge button in the header by adding `headerAction('approval-flows-todo')` in `client/config/header-menu.ts`.
- Reuse `ApprovalTaskBoxView` and `useTaskCounts` from `@nocobase/app-plugin-approvals/client` inside custom pages without overriding built-in approval pages or routes.

## Custom approval actions

When built-in actions are not enough—for example, letting finance ask an earlier reviewer a question without returning the request—extend approvals in three steps (supported in both Community and Pro): register the server action, register the client button, and enable it in the approval version. See the runnable example app [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim).

![Finance chooses an earlier reviewer and writes a question in the custom action dialog in the two-pane workspace](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![After the manager answers, the exchange appears in the activity timeline on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

### Register the action on the server

Call `registerApprovalAction` inside your server provider's `boot()` (registering any required notification event first with `registerApprovalNoticeEvent`):

```ts
// server/providers/expense-feedback.ts (excerpt from example app)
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

| Option | Description |
| --- | --- |
| `key` / `label` | Namespaced unique key and localized labels |
| `target` | `task` (current user's task) or `document` (whole request) |
| `nodes` / `roles` / `statuses` | Applicable node types (`approve` / `handle`), roles (`applicant` / `assignee` / `cc` / `admin`), and request statuses |
| `bumpRevision` | Whether execution advances the request revision (requiring callers to pass the opened revision) |
| `schema` | Zod schema validating action input |
| `available` | Optional pure function returning availability or choice items; empty choices hide the button |
| `execute` | Re-validates input and returns public timeline `data` plus optional `notify`; must not mutate tasks/routing or cause external side effects (prechecks roll back) |
| `switchKey` | Optional key sharing a node switch with a paired action (e.g. Answer shares Request info's switch) |

> [!NOTE]
> When registering from an application provider, do not unregister in `shutdown()`: registrations release with the app container, and unregistering early prevents `approvals test` from discovering registered actions.

### Register the button on the client

Call `registerApprovalActionButton` during client `register()` with the matching `key`:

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

`position` accepts `task`, `taskMore`, or `header`. Omit `form` to use the default comment input; supply a custom `form` when rendering `available` choices, and `activity` to customize timeline rendering.

### Enable in an approval version and test

Enable the action under `actions.extensions` on the target node in `flow.json` (or in the Pro designer's Allowed actions; paired actions using `switchKey` need no separate entry):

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

Run `pnpm nocobase approvals check` (without `--offline`) to verify the action is registered and valid for that node type (unregistered actions fail validation). In `tests/*.test.json`, exercise custom actions with `executeAction` (referencing actors via `{ "$user": "mike" }` and saved events via `{ "$event": "request" }`); because `pnpm nocobase approvals test` boots the app to load extensions, run `pnpm nocobase config init` first.

### Call from HTTP APIs

Request details list available custom actions under `actions.extensions`:

- **Precheck**: `POST /api/approvalFlows/documents/{id}/precheck` with `event: "extension"`, `key`, `input`, task ID (for `task` targets), and current revision.
- **Execute**: replace `event` with a unique idempotency `requestId`. Replaying the same `requestId` returns the current detail with an `Idempotency-Replayed: true` header.

## Custom notification events

Register custom approval notification events (such as overdue reminders or custom-action notices) during `boot()`:

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // Inherits recipient role semantics from a built-in event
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

Registered events appear automatically in system notification templates and the Pro designer. After your business transaction commits, call `handle.notify({ documentId, taskId, factId, variables })` (pass `taskId` for task-scoped events, omit for applicant events, and reuse `factId` on retries); Approvals resolves recipients, locked version overrides, locales, visible fields, and channels. Call `handle.unregister()` in `shutdown()`.

## Custom flow nodes

Beyond the built-in `approve`, `handle`, `branch`, and `cc` nodes, plugins can register custom flow node types (plugin steps) such as external compliance checks or nested subflows. Register the same `type` on both server and client before importing approvals, and keep both registrations loaded for the lifetime of versions using them.

### Node configuration format

In `flow.json`, a plugin step uses standard `key`, `name`, and optional `description`, storing plugin-specific settings in `config`. Do not add a column in `permissions.json` or an entry in `env.json` unless the node type declares `envUsers`:

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### Register on the server and resume execution

In your plugin's server `ServiceProvider.register()` (after Approvals registers its services), resolve `approvalExtensionsToken` from `@nocobase/app-plugin-approvals/server/tokens` and call `registry.nodeTypes.set(type, definition)`. Resume waiting nodes later through `approvalEngineToken`'s `kernel.resumeNode(...)`:

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. Register the node type once per application in Provider.register()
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

// 2. Resume an asynchronous step once external work completes (reuse requestId on retries)
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

Key contracts:

- **Validation and downstream expressions**: validate `config` via JSON Schema `schema` and optional `check(config, context)` (with read-only access to `context.flow` and `context.documentModel`). Expose `outcomes` and `resultFields(config)` so later branches can evaluate `steps.vendor.outcome == "verified"` and `steps.vendor.values.score >= 80`.
- **Synchronous vs. asynchronous results**: perform all database writes inside `enter` and `leave` using the supplied transaction `db`, scheduling external work with `afterCommit` or an outbox. Synchronous nodes return a final result directly from `enter`; waiting nodes return `{ kind: 'wait' }` and finish via `kernel.resumeNode`. Results support `complete`, `reject`, `return`, and `cancel` (ends the request as `withdrawn`); normal completion calls `leave(..., 'completed')`, whereas withdrawal or termination calls `leave(..., 'cancelled')`.
- **Trusted field write-back (`save`)**: a `complete` result may include `save: { ... }` to update document fields and title in the same transaction. **`save` is trusted**—it bypasses field write permissions and attachment ownership checks, so authorize and construct patches strictly on the server.
- **Viewer-scoped visibility and localized causes**: return only viewer-authorized data from `view(run, viewer)` (exposed to the client as `node.pluginView`). Prefer structured `cause` facts over plain `comment` so `view` and `describe(run, { userId, locale })` tailor wording per recipient without leaking restricted details.
- **Environment people and withdrawal tracking**: declare `envUsers: { requiredWhen: { ... } }` to store per-environment people in `env.json` under `nodes.<key>.users` (resolved IDs are passed to `compile`); implement `hasProcessed(db, nodeRun)` so external work counts as a first action for withdrawal rules.
- **Missing types and testing**: versions referencing an unregistered node type cannot be activated, and running requests pause if they reach a missing type. Package tests simulate resuming with `{"action": "resumeNode", "node": "vendor", "result": ...}`.

### Register on the client and extend UI slots

Import `ApprovalClientNodeType`, `ApprovalSlotContext`, and `useApprovalSlots` from `@nocobase/app-plugin-approvals/client` and compose onto existing slots via `ApprovalSlotContext.Provider`:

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

- Replace `activity` with `timelineRow({ document, event, last, view, node })` for full control over timeline tone, badges, or admin actions; implement `returnReason(node)` to display why a step returned the request.
- Steps declaring `envUsers` should also implement `people(config)` so node lists and missing-people checks recognize their conditions.
- Alongside `nodeTypes`, `ApprovalSlotContext` supports `documentBanners`, `documentBadges`, `confirmations`, `adminQueues`, and `deleteDialog`.

## Start or terminate documents programmatically

Trusted server code can start or terminate requests and discard plugin-created drafts via `approvalEngineToken`'s `kernel` (authenticate and authorize the caller first, and supply a stable idempotent `requestId` and safe display `source`):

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

- Pass `submit: true` to submit immediately. `skipEnabled`, `skipInitiator`, `skipDraft`, and `trustedValues` are server-only flags (never settable by HTTP clients); pass `versionId` and `revision` to guard against stale definitions and `onCreated(db, documentId)` to persist plugin links in the same transaction.
- Discard plugin drafts with `kernel.deleteDraft({ documentId, source, onDelete })` to clean up plugin records atomically before commit.

### Deletion guards and terminal listeners

To prevent deletion of referenced approvals or react to terminal states, register `registry.beforeDeleteFlow.add(async (db, key) => ...)` and `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)` on `approvalExtensionsToken` (keep `onDocumentEnd` handlers idempotent).
