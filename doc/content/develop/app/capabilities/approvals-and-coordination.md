---
title: Approvals and lifecycle coordination
metaDescription: Build repository-managed approvals with @nocobase/app-plugin-approvals, extend with Approvals Pro, and orchestrate parent-child processes with @nocobase/app-plugin-lifecycle-coordination.
---

NocoBase 3 separates human approval flows from parent-child process orchestration across three packages:

| Package | Edition | Responsibility |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | Community | Repository-managed approval flows (`approvals/<key>/`), `/approvals` approval center workspace, main-database hooks, and offline CLI checks and tests |
| `@nocobase/app-plugin-approvals-pro` | Professional and Enterprise | Incremental extension adding the online visual designer, `pull`/`push`/`simulate` CLI sync, voting thresholds, deduplication, delegations (`/approvals/delegations`), custom step pages (`steps/*.tsx`), and external `HookOutbox` |
| `@nocobase/app-plugin-lifecycle-coordination` | Professional and Enterprise | Server-only parent-child orchestration (`LifecycleCoordinator`) for `@nocobase/lifecycle` processes with conditional fork/join, thresholds, strategies, cooperative cancellation, and durable recovery |

> [!NOTE]
> Legacy `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` are marked `deprecated` and should not be installed for new applications. Use `@nocobase/app-plugin-approvals` (and optionally `@nocobase/app-plugin-approvals-pro`) for approvals, and `@nocobase/lifecycle` plus `@nocobase/app-plugin-lifecycle-coordination` for multi-record workflow coordination.

## Repository-managed approvals (`@nocobase/app-plugin-approvals`)

> [!NOTE]
> This section only outlines the integration points developers need. For the approval directory files, actions, hooks, form pages and command line, see the [Approvals plugin reference](../../../core/using-plugins/approvals/index.md); for people using and administering approvals, see the [Approvals manual](../../../manual/foundation/approvals/overview.md).

### Enable and configure Community Approvals

The default template preinstalls `@nocobase/app-plugin-approvals` without enabling it. The command below registers it on Server, Client, and CLI, and creates and registers `server/config/approvals.ts`. Then verify the configuration:

```bash
pnpm nocobase plugin register approvals
pnpm nocobase config check
pnpm nocobase db apply
```

Once registered, the plugin adds the **Approval center** at `/approvals` with its own application-shell sidebar (**Start an approval**, **Waiting for me** `/approvals/pending`, **Started by me** `/approvals/mine` with Drafts tab, **Handled by me**, **Copied to me**, and **Approval administration**). Customize sidebar items through `sidebarMenus['@nocobase/app-plugin-approvals:approvals']`, hide the main navigation entry with `hide('@nocobase/app-plugin-approvals:approvals')` in `appMenu`, add the optional header button with `headerAction('approval-flows-todo')` in `client/config/header-menu.ts`, or add custom task boxes via `ApprovalTaskBoxView` from `@nocobase/app-plugin-approvals/client`.

### Approval package layout and local CLI workflow

Each approval flow lives under `approvals/<key>/` in your repository:

| File or directory | Purpose |
| --- | --- |
| `approval.json` | Metadata, display name, category, and summary fields |
| `flow.json` | Start rules, nodes (`approve`, `handle`, `branch`, `cc`), parallel or sequential review (`mode: "all"` with `sequential: true`), assignees (`env`, `users`, `role`, `applicant`), and actions (`approve`, `reject`, `complete`, `return` to `applicant`/`previous`/`visited`, `withdraw`, `cancel`, `comment`) |
| `model.json` | Form field model, including `relation` references |
| `permissions.json` | Per-node field permission matrix |
| `env.json` | Environment-specific user bindings (`start.users`, `nodes.<key>.users`) |
| `hooks/*.ts` | Transactional main-database hooks (`defineHook`) |
| `locales/*.json` | Localized names and field labels |
| `tests/**/*.test.json` | Offline package tests executed by the CLI |

Validate and test locally before starting the app to import candidate versions:

```bash
pnpm nocobase approvals options --json
pnpm nocobase approvals check approvals/<key> --offline --json
pnpm nocobase approvals test approvals/<key> --json
pnpm nocobase approvals versions list <key> --json
```

Startup imports create **candidate** versions only; a human administrator reviews the candidate in **System settings › Approvals**, activates it with **Use this version**, and enables submissions. Community supports `onEmpty: "fail"` and sequential or parallel all-approver steps.

## Commercial extensions (`@nocobase/app-plugin-approvals-pro`)

To add online design, advanced routing, delegations, or external writebacks, first install the `@codemirror/*` and `@lezer/highlight` packages used by the designer's code editor (listed in the [Install and register manually](../../../core/using-plugins/approvals/index.md#install-and-register-manually)), then register `approvals` followed by `approvals-pro` across Server, Client, and CLI, and replace `defineApprovalsConfig()` in `server/config/index.ts` with `defineApprovalsProConfig()` from `@nocobase/app-plugin-approvals-pro/server`:

- **Online designer and CLI sync**: Edit candidate versions online (`flows/manage` permission — high risk because hooks execute with system-level database privileges inside the approval transaction, so grant only to system administrators), and sync via `nocobase approvals pull`, `push` (development apps only), `status`, `diff`, and `simulate`.
- **Advanced routing and assignees**: Voting thresholds (`mode: "vote"`, `passPercentage`, `passCount`), approver deduplication (`settings.dedupe`), dynamic `envScope` assignees (`env.<name>.json`), `onEmpty: "admin" | "autoApprove"`, added signers (`addSigner: "next" | "back"`), and task transfers (`actions.transfer`, `actions.delegate`).
- **Delegations and handover**: Adds **Delegations** inside the Approval center sidebar at `/approvals/delegations` (`?tab=mine`, `?tab=toMe`, `?tab=tasks`; legacy `/me/approval-delegations` and `/approvals/delegated` redirect here), plus bulk handover, unassigned queue, and admin interventions.
- **Custom step UI and external writebacks**: Render custom step pages (`steps/*.tsx`) using `ApprovalFields` and `ApprovalField` from `@nocobase/approval-ui` (Vite plugin `@nocobase/app-plugin-approvals-pro/vite` loads automatically via `loadAppVitePlugins`), configure `connections/<name>/...` with outbox-backed retries (`retryExternalSync`), customize `notifications.json`, and enable the Approvals Online Agent (`approvals.agent: true`).

When `approvals check` reports `FEATURE_UNAVAILABLE`, inspect the JSON Pointer to either enable `@nocobase/app-plugin-approvals-pro` (in `cli/plugins.ts` for offline checks and `server/plugins.ts` for online checks) or remove the Pro-only option.

## Lifecycle coordination (`@nocobase/app-plugin-lifecycle-coordination`)

Choose `@nocobase/app-plugin-lifecycle-coordination` when a parent record built on `@nocobase/lifecycle` (see [Workflows and lifecycle](../server/workflows-and-lifecycle.md)) must fork and wait on **independent child processes** that each have their own lifecycle, approvals, revisions, and side effects. Sequential states on one record belong in `@nocobase/lifecycle`; standalone async jobs belong in [Background tasks and queues](../server/background-tasks-and-queues.md).

### Register and wire `LifecycleCoordinator`

Register `@nocobase/app-plugin-lifecycle-coordination/server` in `server/plugins.ts` and apply its migration (`lifecycleCoordinations` ledger table). No Client or CLI plugin is required. Every participating definition must declare a stable `key`, numeric `version`, and `definitionField`; child tables also need a `coordination` JSON column written solely by the coordinator.

```ts
import {
  LifecycleCoordinator,
  createRepositoryCoordinationStorage,
} from '@nocobase/app-plugin-lifecycle-coordination/server';

const coordinator = new LifecycleCoordinator(
  runtime,
  createRepositoryCoordinationStorage(database, store),
);

// Inside the parent definition's states (e.g. procurement.v1):
coordinator.waitingState('waiting', 'reviews', ({ record }) => ({
  key: 'reviews',
  success: 'order',
  failure: 'reject',
  remaining: 'cancel',
  branches: (record.financeRequired ? ['legal', 'finance'] : ['legal']).map(
    (department) => ({
      key: department,
      lifecycle: `procurement.${department}.v1`,
      values: { department },
      outcomes: {
        succeeded: ['succeeded'],
        failed: ['failed'],
        cancelled: ['cancelled'],
      },
      cancelTransition: 'cancel',
    }),
  ),
}));

// Protect conclusion transitions after runtime.register(parent):
coordinator.protect('procurement.v1', ['order', 'reject']);

// Inside a child definition's business terminal state:
{
  name: 'succeeded',
  final: true,
  onEnterState: (context) =>
    coordinator.complete(context, 'succeeded', { receipt: 'business-result' }),
}
```

![Procurement coordination execution diagram and branch progress in the example host UI](/assets/core/lifecycle-coordination/coordination-execution.png)

Key runtime contracts:

- **Protected conclusions**: `success` and `failure` transitions leave the waiting state with `manual: false` and `coordinator.protect(...)`, preventing external callers from forcing conclusions.
- **Thresholds and strategies**: Omit `required` to require all selected branches, set `required: 1` (any-one) or `required: K` (threshold), or register a versioned `CoordinationStrategy` via `coordinator.registerStrategy({ name, version, decide })` for branch-identity rules.
- **Cooperative cancellation and round isolation**: `remaining: 'retain'` lets unfinished children continue; `'cancel'` delivers `cancelTransition` (`cancellation: 'delivered'` confirms delivery only; `outcome: 'cancelled'` records once the child reaches its terminal state). Withdrawal and resubmission open a fresh round isolated from late results of older rounds. Nesting is supported up to 16 levels.
- **Transactions, recovery, and diagrams**: Child completion commits in the child transaction and parent settlement runs post-commit so committed child work is preserved. Wrap concurrent route boundaries in `coordinator.transaction(tx => ...)` for optimistic retries, call `coordinator.recover()` at startup and inside host Jobs `onSweep`, inspect runs via `inspect(id)` / `resume(id)`, and pass graph metadata as the 4th argument of `waitingState()` for host execution diagrams.

## Scenarios and Coding Agent prompt

### Example: purchase approval flow plus parallel Legal and Finance coordination

```text
1. Register @nocobase/app-plugin-approvals (and @nocobase/app-plugin-approvals-pro
   if licensed and needed for voting or delegations) and declare the approvals
   config section. Build approvals/purchase-request/ with approval.json, flow.json,
   model.json, permissions.json, env.json, transactional hooks, and offline tests.
   Run pnpm nocobase approvals check --offline and approvals test, leaving version
   activation to a human administrator.
2. For multi-department procurement execution, register
   @nocobase/app-plugin-lifecycle-coordination/server, wire LifecycleCoordinator
   with waitingState(), protect(), terminal complete() hooks, coordinator.transaction(),
   and startup + onSweep coordinator.recover().
Verify conditional branching, required thresholds, withdrawal round isolation,
cooperative cancellation, and post-interruption recovery.
```

## Constraints and verification

- **Keep deprecated packages out of new apps**: never install `@nocobase/app-plugin-approval` or `@nocobase/app-plugin-task-center` for new work.
- **Restrict `flows/manage`**: approval hooks execute with system-level database privileges; grant `flows/manage` strictly to system administrators and require human review before activating candidate versions.
- **Guard coordination boundaries**: never expose raw `complete()` or direct writes to `lifecycleCoordinations` or child `coordination`/`definitionField` columns; never call `complete()` inside child creation hooks; retain old definition and strategy versions until in-flight runs finish.

Related guides: [Workflows and lifecycle](../server/workflows-and-lifecycle.md), [Background tasks and queues](../server/background-tasks-and-queues.md), [Transactions and concurrency](../database/transactions-and-concurrency.md), [Managing plugins](plugin-management.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
