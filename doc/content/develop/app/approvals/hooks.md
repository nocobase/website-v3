---
title: Event
metaDescription: "Approval event trigger moments, capability boundaries, authoring events to read and write business data, external database write-back, and registering server functions."
---

By default, approvals read and write only their own requests. When you need pre-submission business validation, post-approval updates to business tables, or external system synchronization, define approval events (`hooks/<moment>.ts`) inside the approval package.

> [!NOTE]
> Community supports authoring and running basic events that read or write primary database tables or invoke synchronous server functions, and displays a read-only Events view in Flow design. Pro adds online Agent event authoring, external database write-back, and asynchronous external service calls.

## Trigger moments and capability boundaries

Hooks attach to key points in an approval's lifecycle and fall into two types—**intercept** hooks (validate or compute before saving; failure blocks the action and shows an error) and **post** hooks (read or write business tables or trigger external calls after saving):

| Moment | Type | When it runs |
| --- | --- | --- |
| Before submit / resubmit | Intercept | Validate business rules or compute non-editable fields for that step |
| After submit / resubmit | Post | Run business writes after saving the request (such as reserving a budget) |
| After entering a node | Post | When an approval, handling, or copy node is reached and tasks or copies are created |
| Before handling a task | Intercept | Validate or compute before a handler's action is saved |
| After handling a task | Post | After a task action finishes (including auto-approve, transfer, add signer, or assignment) |
| After leaving a node | Post | When a node concludes or is interrupted by return, reject, withdraw, or terminate |
| After request ends | Post | When a request finishes as approved, rejected, canceled, or terminated |

Hooks operate within strict boundaries:

- **Cannot change routing**: hooks cannot alter flow routing, assignees, or request status. Condition branch and subflow nodes have no hooks. A parallel approval node runs its own `node.<key>.afterEnter` (before branch `afterEnter`, including when no branch participates) and `node.<key>.afterLeave` (`ctx.outcome`: `approved`, `rejected`, `returned`, `skipped`, or `cancelled`), while rejecting `beforeAct` and `afterAct` (each branch approval node keeps all four step hooks).
- **Transaction consistency**: primary-database hooks run inside the approval action's database transaction and share a 3-second timeout budget across all synchronous hooks in one action. Any failure or timeout rolls back the entire action.
- **Security boundary**: hooks run in a server sandbox with no filesystem or arbitrary network access, but hold system-level database privileges on non-approval tables (bulk writes are capped at 200 rows). Writing or importing hook code requires the high-risk **Edit approval code** (`approvalFlows.flows/code`) permission—grant it only to system administrators.

### How withdrawal and cancellation affect business data

When asking an Agent to reserve a budget or inventory on submission and release it if the request does not pass, keep the difference between **Withdraw** and **Cancel request** in mind:

- **Withdraw**: the applicant pulls the request back for revision. The request has not ended, so the "after request ends" hook does not run. Resubmitting triggers the before/after submit hooks again, so remind the Agent not to reserve the quota twice.
- **Cancel request**: the applicant permanently drops the request. This ends the request and runs the "after request ends" hook once so reserved quotas can be released (the same applies to rejection and administrator termination).

## Authoring events and reading or writing business data

Approval hooks execute in a restricted server sandbox without filesystem or network access. Read or write primary database tables directly via `ctx.db.repository(...)`, write back to external databases via Pro `outbox`, or register server functions in the application and invoke them via `ctx.fn` or `ctx.enqueue`.

Place each hook at `approvals/<key>/hooks/<moment>.ts` and default-export `defineHook(...)` from `@nocobase/app-plugin-approvals/hooks`. Hooks run inside the current approval action's database transaction and roll back the entire action on failure.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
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

- **Metadata and types**: keep `id` unique and stable; `title` and `description` are locale keys; `kind` is `validate`, `compute`, `write`, `function`, or `custom`. Types such as `Values` are generated from `model.json` and `flow.json`; place shared pure helpers in `lib/*.ts`.
- **Moments**: intercept hooks are `beforeStart` and `node.<key>.beforeAct` (may call `ctx.reject({ field, message })` or compute non-editable fields); post hooks are `afterStart`, `node.<key>.afterEnter`, `node.<key>.afterAct`, `node.<key>.afterLeave`, and `afterEnd`. Filter `afterLeave`/`afterEnd` by `outcome`, and `beforeAct`/`afterAct` by `action`.
- **Withdrawal vs. cancellation outcome names**: clicking **Withdraw** runs the current node's `afterLeave` with `outcome: 'cancelled'` without running `afterEnd`, and resubmitting re-runs `beforeStart`/`afterStart`; clicking **Cancel request** ends the request and runs `afterEnd` once with `outcome: 'withdrawn'`.
- **Database access**: `ctx.db.repository(<table>)` supports `findOne`, `findMany`, `count`, and `exists`; post hooks also support `createOne`, `updateMany`, `upsertOne`, `deleteMany` (including atomic `{ increment }` / `{ decrement }`), and `ctx.writeBack(...)`. Bulk writes require a filter and fail above 200 matched rows; approval tables are off-limits; prefer static table names so Pro's activation dialog does not display `*`. On Pro, inspect available connections, tables, and fields via `nocobase-app approvals data options --json`.

## External database write-back and external calls

When writing to external databases or calling external systems (via server functions registered by a developer), tell the Agent which failure behavior the business requires:

| Business requirement | Mechanism | Behavior on external failure | Edition |
| --- | --- | --- | --- |
| Read or write primary app database tables | Transactional repository access | Rolls back together with the approval action | Community |
| External service must succeed before the approval proceeds | Synchronous server function | Blocks and rolls back the approval action; actor sees an error | Community |
| Write to an external database, or message must not be lost | External write-back / async queue | Approval completes; retries automatically 3 times, then shows "External sync failed" in activity so an administrator can click **Retry external sync** after recovery | Pro |
| Best-effort external notice that may be lost | Optional async call | Approval completes; attempts once and logs failure without a retry button | Pro |

Before activating a version that uses hooks, check the added and removed connections, tables, and operations in Pro's confirmation dialog (or the local Agent's diff summary). If any entry shows `*` (a dynamic table name), have a developer inspect the hook code; [audit logs](../server/audit-logs.md) record actual writes at runtime.

- **External DB write-back (Pro)**: post hooks can write to external data sources after commit via `ctx.db.connection(...).outbox(...)`. Before enabling, verify: (1) each target database has `approvalHookReceipts` created and registered (string primary key `id` ≥ 64 chars, integer `affectedRows`); (2) the app DB account has CRUD on the receipt table, minimal privileges on target business tables, and passes an atomic rollback test; (3) concurrency service (shared lock backend), background jobs, and audit transport are healthy. Each write retries up to 3 times (1s, 2s backoff); confirmed receipts older than 30 days are pruned in batches of up to 100. For declaring connections and keeping companion files, see [External connection files](definition.md#external-connection-files).
- **Calling registered functions from hooks**: use `ctx.fn(...)` for synchronous calls (Community/Pro; failure or timeout rolls back with `HOOK_FAILED`, not suppressible with `try/catch`) and `ctx.enqueue(...)` for async post-commit delivery (Pro, post hooks only, plain JSON arguments with no secrets; retries 3 times, after which an admin clicks **Retry external sync** or runs `nocobase-app approvals documents retry-external-sync <request ID> <retryId>`; `{ optional: true }` attempts once without a retry button). Intercept hooks may only invoke `readOnly: true` functions.
- **Timeouts and test fixtures**: all synchronous hooks in one action (including `ctx.fn`) share a **3-second** budget; external DB reads have a 1-second limit (Pro); `ctx.enqueue` runs outside that budget. `pnpm nocobase approvals test` stubs server functions via `tests/fixtures/functions.json` (e.g., `{ "finance.reserveBudget": { "result": null } }` or `{ "error": "Unavailable" }`) and verifies calls and writes via `calls` and `writes`.

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // Pro
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // Pro
  },
});
```

## Register server functions for events

Define functions with `defineApprovalFunction` and register them into `approvalFunctionsToken` inside `ServiceProvider.register()`:

- Use a globally unique `<namespace>.<name>` key; declare `args` and `result` with Zod for runtime validation and build-time hook type generation.
- Set `delivery` to `'sync'` (default, for `ctx.fn`), `'async'` (Pro, for post-hook `ctx.enqueue`), or `'both'` (distinguished via `context.delivery`).
- Intercept hooks may only invoke `readOnly: true` functions. Functions that write data set `readOnly: false` and receive `transaction` on the context argument to join the approval transaction.
- Register inside **`register()`**, never `boot()`: build checks only run through `register()`, so registering in `boot()` fails with `HOOKS_UNKNOWN_FUNCTION`.

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

Add the provider to `server/providers/index.ts` so hooks can call `await ctx.fn('expense.limitFor', { expenseType })`. Rebuild the app whenever function signatures change.

### External services and idempotency

Pass `idempotencyKey` and `signal` from the function context when calling external HTTP services:

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **Timeouts and cancellation**: `timeoutMs` accepts 1–3000 ms; always forward `signal`. `delivery: 'async'` functions execute post-commit without `db`, `transaction`, `setRefKey`, or `afterCommit` (obtain a fresh DB connection from the container if needed), and should combine `AbortSignal.timeout(...)` within 5 minutes for slow endpoints.
- **Idempotency**: forward `idempotencyKey` so the remote service deduplicates in the same transaction. Multiple `ctx.fn` calls within one hook share the same key—include a row index when looping, and add a business key for `afterStart` retries.
- **Error logs**: attach `status` to thrown errors so failure logs record HTTP status codes without logging response bodies. Community `ctx.fn` supports `afterCommit(...)` for best-effort post-commit work, but does not retry and must not be used for messages that cannot be lost.
