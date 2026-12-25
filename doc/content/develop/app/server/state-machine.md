---
title: State machines
metaDescription: "Build code-first record state machines in NocoBase 3 with @nocobase/lifecycle and Pro @nocobase/app-plugin-lifecycle-coordination, covering transactional hooks, async effects, timers, versioned parameter snapshots, admin management, and multi-workflow coordination."
---

`@nocobase/lifecycle` is a code-first record state machine engine for long-running business processes driven by human actions, external callbacks, and time-based triggers (such as order payment and fulfillment, expense claims, or support tickets). While waiting, only the record's state fields are persisted—no background task needs to remain running.

## Positioning and core concepts

- **Versus human approval workflows**: `@nocobase/lifecycle` targets code-defined domain state machines stored directly on business tables. For form-driven human approvals with visual designers, countersigning, and added reviewers, use the approvals plugin (`@nocobase/app-plugin-approvals` and Pro `approvals-pro`; see [Approvals overview](../../../manual/foundation/approvals/overview.md). The legacy `@nocobase/app-plugin-approval` package is deprecated).
- **Package entrypoints**: `@nocobase/lifecycle` has no built-in core `ServiceToken`—applications and plugins assemble their own runtime using four entrypoints:
  - `@nocobase/lifecycle`: definitions, runtime, repository store adapter, error mapping, and parameter store.
  - `@nocobase/lifecycle/jobs`: `createLifecycleJobs`, integrating effects and periodic sweeps with [Background jobs](jobs.md).
  - `@nocobase/lifecycle/react`: `createLifecycleClient`, `useLifecycle`, and `createLifecycleHook`.
  - `@nocobase/lifecycle/testing`: `createLifecycleTestKit`, `MemoryLifecycleStore`, and `InProcessDispatcher`.
- **Plugin dependency rule**: plugins that use lifecycles must declare `@nocobase/lifecycle` in **`peerDependencies`** so only one copy of the library loads per process and `instanceof LifecycleError` / `instanceof EffectFailure` checks work across plugin boundaries.

## Declaring states, transitions, and hooks

### State graph, guards, and multi-target routing

Declare collections, states, transitions, and guards with `defineLifecycle()`. Static graph validation runs immediately at load time:

- Identifiers (lifecycle, state, and transition names) must match `/^[A-Za-z][A-Za-z0-9_.:-]*$/`.
- Every state must be reachable from `initial` (or `initialStates`). States marked `final: true` cannot have outgoing transitions or `onLeaveState`; non-final states must have at least one outgoing transition.
- Transitions with an array of `to` targets must provide a `route()` function to choose the destination state.
- **Mandatory rule**: if a lifecycle declares both `parameterConfiguration` and `triggers`, **`dueAtField` is required**; omitting it throws `INVALID_DEFINITION` at load time.

A `guard` returns `boolean`, a message string, or structured `GuardVerdict` objects (`{ code, message, kind: 'permission' | 'precondition' }`). Other plugins can attach cross-cutting guards via `runtime.addGuard(lifecycle, transitions, guard)`.

```ts
import {
  defineLifecycle,
  describeLifecycle,
  toMermaid,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'cancelled' | 'shipped';
  statusChangedAt: string;
  lifecycleVersion: number;
  lifecycleDefinition: string | null;
  paymentDueAt: string | null;
  amountCents: number;
  paidAmountCents?: number;
  cancelReason?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: {
    paymentTimeoutMinutes: number;
    autoCancelMinAmountCents: number;
  };
}

export const orderPaymentV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_payment_v1',
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  definitionField: 'lifecycleDefinition',
  dueAtField: 'paymentDueAt',
  parameters: {
    paymentTimeoutMinutes: 30,
    autoCancelMinAmountCents: 0,
  },
  states: {
    pending: { label: 'Pending payment' },
    paying: { label: 'Paying', onEnter: ['createPaymentCharge'] },
    paid: { label: 'Paid' },
    shipped: { label: 'Shipped', final: true },
    cancelled: { label: 'Cancelled', final: true },
  },
  transitions: {
    startPayment: {
      from: 'pending',
      to: 'paying',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: 'Order amount must be greater than zero',
              kind: 'precondition',
            },
    },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      accept: { paidAmountCents: { type: 'number', required: true } },
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: {
      from: 'paid',
      to: 'shipped',
    },
    cancel: {
      from: ['pending', 'paying'],
      to: 'cancelled',
      accept: { cancelReason: { type: 'string', maxLength: 200 } },
      set: ({ input }) => ({
        cancelReason: typeof input.cancelReason === 'string' ? input.cancelReason : undefined,
      }),
    },
  },
});

// Export description views or Mermaid source for UI diagrams and docs
const mermaidSource = toMermaid(describeLifecycle(orderPaymentV1));
```

### Transactional state and transition hooks

State and transition hooks execute synchronously inside the transition transaction; throwing from any hook rolls back the transition. The exact execution order is:

1. `onLeaveState` (state-level hook, then lifecycle-level hook).
2. `onEnterState` (state-level hook, then lifecycle-level hook; may register `afterEntry()` callbacks).
3. `onTransition` (hook declared on the transition).
4. Enqueue `onEnter` effect runs declared on the destination state.
5. Run all `afterEntry()` callbacks registered in step 2.

### Input validation, field ownership, and built-in rules

- `accept` declares allowed transition inputs and basic constraints; `validate` performs cross-field checks and rejects with `INVALID_INPUT` when returning `InputProblem[]`.
- `set` computes record column updates written atomically with the transition.
- **Owned-field protection**: `accept`, `set`, `create` initial values, and administrator `management.set` cannot write lifecycle-owned fields (`stateField`, `changedAtField`, `versionField`, `definitionField`, `dueAtField`, and management state/revision fields).

## Storage and application integration

### Required tables, indexes, and store adapters

`@nocobase/lifecycle` is a pure library and **ships no database migrations**; the host application or owning plugin writes migrations for the business table columns and supporting tables (table names are exported in `LIFECYCLE_COLLECTIONS` and `LIFECYCLE_PARAMETER_COLLECTIONS`).

| Table / collection | Required columns and indexes |
| --- | --- |
| Business table (e.g. `orders`) | `stateField` (default `status`), `changedAtField` (`datetimeTz`), `versionField` (integer, default `0`); optional `definitionField` (nullable string), `dueAtField` (nullable `datetimeTz`, composite index `(stateField, dueAtField)`), management JSON column and `<field>Revision` integer column |
| `lifecycleTransitions` | Non-null `requestKey` (`requestId ?? '$v:' + version`); unique `(lifecycle, recordId, version)` (or `(lifecycle, recordId, version, journalRevision)` when `management` is enabled, plus `management` JSON and `journalRevision` default `0`); unique `(lifecycle, recordId, requestKey)` |
| `lifecycleEffectRuns` | `status` (`queued`, `running`, `succeeded`, `failed`, `dead`, `cancelled`), `stayBound`, `continuation`, indexed `continuationDueAt`, and indexed `continuationAbandonedAt` |
| `lifecycleCreationRequests` | Required when calling `runtime.create(..., { requestId })` for idempotent creation (customizable via `creationRequestsCollection`) |
| Parameter tables (6 tables) | Required when using `StoredLifecycleParameters` (`LIFECYCLE_PARAMETER_COLLECTIONS`) |

Bind to `@nocobase/db` via `createRepositoryLifecycleStore(database, { connection?, collections? })`, or use `MemoryLifecycleStore` in unit tests.

### Runtime registration, service injection, and error mapping

Assemble `LifecycleRuntime` inside a service provider or plugin and register your definitions:

```ts
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
  lifecycleErrorFields,
} from '@nocobase/lifecycle';

const store = createRepositoryLifecycleStore(database);
const runtime = new LifecycleRuntime({ store, dispatcher });

runtime.register(orderPaymentV1, {
  // Always use a factory bound to the active transaction handle to prevent SQLite deadlocks
  services: (txHandle) => ({
    paymentGateway: createPaymentGateway(txHandle),
  }),
});
```

Three integration details are essential:

1. **SQLite deadlock trap**: always pass `services` as a **factory `(transactionHandle) => ...`** so database queries inside guards and transactional hooks reuse the active transaction handle. Querying the outer `database` instance inside a transaction deadlocks SQLite.
2. **Error mapping**: call `lifecycleErrorFields(error)` in API error handlers. `GUARD_REJECTED` maps to `PERMISSION_DENIED` (`403`) by default, and maps to `FAILED_PRECONDITION` (`400`) only when every blocker has `kind: 'precondition'`.
3. **Idempotent `requestId` rules**: caller `requestId` values must not start with `'$'` (reserved for internal version keys). Reusing a `requestId` with a different payload throws `REQUEST_REUSED` (`400`) in `fire()` and `create()`, and `CONFLICT` (`409`) in `management.manage()`.

## Async effects and time-based triggers

### Defining effects, leases, and EffectFailure

Use `defineEffect()` for external API calls, payment charges, or slow work attached to a state's `onEnter`. Effects execute asynchronously after commit so state transitions stay fast:

```ts
import { defineEffect, EffectFailure } from '@nocobase/lifecycle';

const createPaymentCharge = defineEffect<OrderLifecycleTypes>({
  name: 'createPaymentCharge',
  leaseMs: 300_000, // 5-minute default lease
  retry: { attempts: 3, delayMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure defaults to retry: false, stopping retries and running onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', 'Exceeds single payment limit');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});
```

- **Plain `Error` vs `EffectFailure`**: plain `Error` instances retry according to `retry`. `EffectFailure(code, message, { details?, retry? })` defaults to **`retry: false`** for deterministic business rejections that should go directly to `onFailure` (pass `{ retry: true }` explicitly when an `EffectFailure` is transient).
- **Lease reclamation**: each attempt holds a `300,000` ms (5-minute) lease by default. If a worker crashes mid-execution, `reclaim()` reclaims expired leases on the next sweep and re-dispatches them.

### Pending continuations and history pruning

Once an external effect succeeds or fails definitively, the runtime fires its `onSuccess` or `onFailure` continuation transition. If committing that continuation fails due to transient lock contention or a database blip, the runtime stores a `PendingContinuation` rather than re-running the external side effect:

- Periodic `reclaim()` retries pending continuations with exponential backoff (starting at 1 minute, factor 2, capped at 1 hour, max 10 attempts). After 10 attempts, `continuationAbandonedAt` is stamped; operators can still resume it manually via `runtime.continueRun(lifecycle, recordId, runId)`.
- Use `runtime.cancelRun()` to cancel queued or running attempts, and `runtime.prune({ olderThan, statuses? })` to clean up old runs. `statuses` defaults to `['succeeded', 'cancelled']` and **never deletes runs that still hold a pending continuation**.

Wire execution and sweeps into [Background jobs](jobs.md) with `createLifecycleJobs` from `@nocobase/lifecycle/jobs`:

```ts
import { createLifecycleJobs } from '@nocobase/lifecycle/jobs';
import { jobExecutorsToken } from '@nocobase/app-server/jobs';

const executors = container.resolve(jobExecutorsToken);
const lifecycleJobs = createLifecycleJobs({
  jobs: executors.getJobExecutor('orders-lifecycle'),
  schedule: executors.getScheduleExecutor('orders-lifecycle'),
  jobName: 'orders/lifecycle-effect',
  sweepEveryMs: 60_000, // default 60 s sweep: reclaim -> runTriggers -> onSweep
  onSweep: async () => {
    const cutoff = new Date(Date.now() - 30 * 86_400_000);
    await runtime.prune({ olderThan: cutoff });
  },
});

const runtime = new LifecycleRuntime({ store, dispatcher: lifecycleJobs });
// Call start() after registering definitions: registers job before setup and runs runtime.recover()
await lifecycleJobs.start(runtime);
```

Retry backoffs wait in-process via `setTimeout`; if the process restarts while waiting, persisted runs are recovered automatically by `recover()` and `reclaim()`.

### Time-based triggers and dueAtField

Automatic time-based transitions (such as expiring unpaid orders) are declared in `triggers` and processed periodically by `runtime.runTriggers()` (default `batchSize: 100`):

```ts
triggers: [
  {
    name: 'expireUnpaidOrder',
    state: 'pending',
    after: ({ parameters }) => parameters.paymentTimeoutMinutes * 60_000,
    transition: 'cancel',
    input: { cancelReason: 'Payment expired automatically' },
  },
],
```

Trigger evaluation differs depending on parameter configuration:

- **Without `parameterConfiguration`**: `runTriggers()` reads synchronous overrides only (**ignoring async `parameterProvider`**) and computes due times from `changedAtField`.
- **With `parameterConfiguration`**: `dueAtField` is mandatory. When a record enters a state, the runtime computes and writes `dueAtField` using the record's frozen parameter snapshot, allowing `runTriggers()` to query the `(stateField, dueAtField)` index directly.

## Versioning and parameter snapshots

### Multiple versions and record binding

When workflow rules change incompatibly (new states, altered guards, or new branches), keep existing definitions intact and register a new version (for example `order_payment_v2`) sharing the same collection and `definitionField`:

- Newly created records bind to the latest definition name in `definitionField`.
- In-flight records keep running under their bound version until they reach a final state.
- APIs and UI pages call `lifecycleDescriptionView()` or `lifecycleDescriptionViewAsync()` to inspect the exact version bound to each record.

### Parameter storage and idempotent creation

When operators need to tune deadlines, thresholds, or reviewer groups **without altering already running records**, declare `parameterConfiguration` (along with `dueAtField` when `triggers` are present) and attach `StoredLifecycleParameters`:

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});

// Idempotent creation via requestId returns the same record on network retry
const created = await runtime.create(
  'order_payment_v2',
  { amountCents: 19_900 },
  { actor: { id: userId }, requestId: idempotencyKey },
);
```

Each record freezes a parameter snapshot at creation time, and `lifecycleCreationRequests` prevents duplicate inserts when a client retries with the same `requestId`.

## Administrator management and realtime updates

### Policy declaration, suspend/resume, and reset/reentry

To allow authorized administrators to intervene on stuck records, declare a `management` policy supporting four commands:

- `suspend` / `resume`: pause and resume an in-flight record. When `onResume` is defined, calling `tx.fire()` inside `onResume` is forbidden, and throwing rolls back the resume.
- `reset` / `restartAt`: reset a record back to its initial state or a target intermediate state, invoking `onReenter` to clean up or re-initialize side state.

Keep two implementation behaviors in mind:

1. **`runtime.history()` filters out `$manage` entries**: standard timelines show business transitions only; read management audit entries from `runtime.managementDetails(lifecycle, recordId).history`.
2. **Row-lock no-op updates fire repository mutation hooks**: `lockInstance` executes a no-op `UPDATE` to lock the record row inside a transaction, which emits `@nocobase/db`'s `onRepositoryMutation` `updated` event (see [Events and lifecycle hooks](../database/events.md)). Diff meaningful fields in repository listeners before reacting.

### Change events and client hooks

`LifecycleRuntime` emits best-effort, process-local events through `runtime.on('completed' | 'entered' | 'announce', listener)` and `runtime.onChange(filter, listener)`. Bridge `runtime.onChange()` to a [Realtime](realtime.md) topic so open browser pages refresh immediately instead of relying solely on polling.

For frontend integration via `@nocobase/lifecycle/react`:

- Expose standard routes from your plugin: `GET <basePath>/<lifecycle>/lifecycle`, `GET .../:id`, `POST .../:id/fire`, and `POST .../:id/effectRuns/:runId/{retry,continue,cancel}`.
- Consume them with `createLifecycleClient`, `useLifecycle` (default polling `refreshMs: 4_000` ms, which can be relaxed when paired with realtime push), and `createLifecycleHook`.
- Render interactive state diagrams using the default template's `#components/lifecycle-diagram` component (`presentation="process"` and `configuration` modes; see [Lifecycles](../../../manual/foundation/lifecycles.md) for the end-user guide).

## Pro multi-workflow coordination

When a parent state needs to spawn multiple child lifecycles (for example, an order entering `fulfilling` starts both warehouse picking and fraud review child workflows) and settle automatically once child outcomes satisfy a rule, use the Pro plugin **`@nocobase/app-plugin-lifecycle-coordination`** (`edition: "pro"`, `pluginPolicy: "preinstall-only"`).

This server-only plugin ships the `lifecycleCoordinations` table migration and exports `LifecycleCoordinator`, `CoordinationConflict`, `COORDINATION_COLLECTION`, and `createRepositoryCoordinationStorage`:

- **Waiting states and child binding**: define parent waiting states with `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)`, naming exact child definition versions. Child tables must include a JSON `coordination` column; nesting is capped at depth `16`.
- **Protected conclusion transitions**: parent conclusion transitions must declare `manual: false` and be protected immediately after registration with `coordinator.protect(parentLifecycle, ['allFulfilled', 'fulfillmentFailed'])`. Internally an `AsyncLocalStorage` single-use permit ensures only the coordinator can fire them.
- **Aggregation and remaining branches**: configure a `required` completion threshold or register versioned strategies with `coordinator.registerStrategy({ name, version, ... })`. Child terminal hooks call `coordinator.complete()`, settling the parent after commit. Unfinished sibling branches follow `remaining: 'retain' | 'cancel'` (failed cancellations back off from `1s` to `5m`).
- **Reentry, recovery, and deadlock retries**: if the parent enables `management.reset` or `management.restartAt`, you **must** wire `waitingState.onReenter` into `management.onReenter` or `protect()` throws at startup. Host applications must call `coordinator.recover()` on startup and inside `onSweep`, and wrap coordination writes in `coordinator.transaction()`, which retries optimistic conflicts and database deadlocks up to `5` times.

## Verification and testing

`@nocobase/lifecycle/testing` provides an in-memory store, fake clock, and in-process dispatcher so guards, effect retries, backoff timing, and trigger deadlines can be tested synchronously without a database or job worker:

```ts
import { describe, expect, it } from 'vitest';
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';

describe('order payment lifecycle', () => {
  it('retries failed payment charge and expires unpaid orders', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    // Use start() to run full creation checks and bind the definition version
    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // Simulate one transient payment error and verify backoff retry
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    // Advance fake clock and execute due retries
    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // Verify timeout trigger
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```
