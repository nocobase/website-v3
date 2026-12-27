---
title: State machines
metaDescription: "Build code-first server state machines in NocoBase 3 step by step with @nocobase/lifecycle and Pro multi-workflow coordination: launch a minimal state machine in three steps, layer async effects and timed triggers, manage versioning and parameter snapshots, handle admin interventions, and run virtual-clock unit tests."
---

When a business record spans multiple requests and progresses through human actions, external callbacks, and timeout conditions (such as order payment and fulfillment, expense claims, or support tickets), use NocoBase 3's code-first state machine engine `@nocobase/lifecycle`. While waiting, only the state column on the business table needs to be persisted—no resident background task is required.

> [!TIP]
> For visual form-based approvals with countersigning and added reviewers tailored to business administrators, use the approvals plugin (`@nocobase/app-plugin-approvals`, see [Overview](../../../manual/foundation/approvals/overview.md)). To inspect workflow diagrams and in-flight records in the admin UI, see [Record lifecycles](../../../manual/foundation/lifecycles.md).

`@nocobase/lifecycle` ships no built-in core `ServiceToken`; applications and plugins assemble it on demand using four entrypoints:

- `@nocobase/lifecycle`: state machine definitions, runtime, `@nocobase/db` storage adapter, standard error mapping, and parameter store;
- `@nocobase/lifecycle/jobs`: `createLifecycleJobs`, integrating async effects and periodic sweeps with [Background jobs](jobs.md);
- `@nocobase/lifecycle/react`: `createLifecycleClient`, `useLifecycle`, and `createLifecycleHook`;
- `@nocobase/lifecycle/testing`: `createLifecycleTestKit`, `MemoryLifecycleStore`, and `InProcessDispatcher`.

When authoring a plugin, always declare `@nocobase/lifecycle` in `peerDependencies` so multiple copies of its classes are not loaded across packages, preventing `instanceof LifecycleError` or `instanceof EffectFailure` checks from breaking.

## Quick start: build your first state machine in three steps

Start with a minimal synchronous order flow to complete the full loop: **declare the state machine → wire the database and runtime → create records and advance state in an endpoint**.

### Step 1: Declare a minimal state machine (`defineLifecycle`)

Use `defineLifecycle()` to declare the business collection, states array, and transition rules. The framework runs static graph validation immediately when loading the definition (every state must be reachable from `initial`, `final: true` states cannot have outgoing edges, non-final states must have at least one outgoing edge, and identifiers must match `/^[A-Za-z][A-Za-z0-9_.:-]*$/`):

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: 'Pending payment' },
    { name: 'paid', title: 'Paid' },
    { name: 'shipped', title: 'Shipped', final: true },
    { name: 'cancelled', title: 'Cancelled', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: 'Order amount must be greater than 0',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // Field names allowed to be copied directly from input to the record
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: 'Cancellation reason cannot exceed 200 characters' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // Server-derived fields written atomically
    },
  },
});
```

- **Roles of `accept`, `validate`, and `set`**: `accept` lists only the string field names allowed to copy directly from `input`; input validation belongs in `validate(input)`; server-derived fields belong in `set()` (if a field name appears in both, `set` overrides `accept`). None of these three—nor initial values passed to `create`—may modify lifecycle-owned fields (`stateField`, `changedAtField`, `versionField`, `definitionField`, `dueAtField`, and so on).
- To export a workflow diagram, call `toMermaid(describeLifecycle(orderLifecycleV1))`.

### Step 2: Connect the database and register the runtime

`@nocobase/lifecycle` does not ship database migration files. Your application must add `stateField`, `changedAtField`, and `versionField` (plus `definitionField` and `dueAtField` as needed) to the business table in migrations, and create the supporting tables:

- Two core tables exported in `LIFECYCLE_COLLECTIONS`: `lifecycleTransitions` (transition history) and `lifecycleEffectRuns` (async effect runs);
- When using `runtime.create(..., { requestId })` for idempotent creation, also create `lifecycleCreationRequests` (customizable via `new LifecycleRuntime({ creationRequestsCollection })`).

Assemble `LifecycleRuntime` inside a `ServiceProvider` and register it in the container:

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **SQLite deadlock caveat**: if guards or transactional hooks query the database through `services`, always pass a factory function `services: (txHandle) => ({ ... })` when registering so queries reuse the active transaction connection. Re-entering through the outer `database` connection inside a SQLite transaction causes a deadlock.

### Step 3: Create records and advance transitions in endpoints

Call `runtime.create()` and `runtime.fire()` in business routes or services, and pair them with `lifecycleErrorFields(error)` to convert business rejections into standard `ApiError` responses (see [Routes](routes.md)):

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. Create the record in the initial state (pass requestId for idempotent creation)
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. Advance the transition (manual: true rejects system-only transitions marked manual: false)
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // Server-side bugs (such as invalid definitions or disallowed set writes) return undefined; rethrow for 500
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **Error code mapping**: `GUARD_REJECTED` maps to `PERMISSION_DENIED` (`403`) by default; when every blocker has `kind: 'precondition'`, it maps to `FAILED_PRECONDITION` (`400`).
- **Idempotent `requestId` rules**: values must not start with `'$'` (reserved for internal version keys). Replaying the same `requestId` with a different payload throws `REQUEST_REUSED` (`400`) in `create()` / `fire()`, and `CONFLICT` (`409`) in `management.manage()`.

## Layering core capabilities on demand

### Multi-target branching, cross-cutting guards, and transactional hooks

- **Multi-target branching and system transitions**: when `to` is an array of target states (such as `to: ['paid', 'cancelled']`), provide `route({ record, input })` to select the destination dynamically. Transitions driven exclusively by server code or effect callbacks can set `manual: false` to block direct manual triggers. Other plugins can attach cross-cutting guards at runtime via `runtime.addGuard(lifecycle, transitions, guard)`.
- **Transactional hook execution order**: use state or transition hooks when writing related tables in the same transaction (throwing from any hook rolls back the transition; never perform external network requests inside transactional hooks):
  1. `onLeaveState` (state's own hook first, then lifecycle-level hook);
  2. `onEnterState` (state's own hook first, then lifecycle-level hook; may register `afterEntry()`);
  3. `onTransition` (hook on the current transition);
  4. Persist async effect run records declared in the destination state's `onEnter`;
  5. Run `afterEntry()` callbacks registered in step 2.

### Async effects, timed triggers, and background scheduling

For external payment gateways or emails, declare async effects with `defineEffect()` and bind them via top-level `onEnter` (or transition-level `effects`) in `defineLifecycle`. Declare timeout-based auto-advancement via the top-level `triggers` **object map**:

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // Per-attempt timeout; concurrency leaseMs is configured in LifecycleRuntimeOptions (default 5 minutes)
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure defaults to retry: false, stopping retries immediately and falling into onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', 'Exceeds single payment limit');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: 'Pending payment' },
    { name: 'paying', title: 'Paying' },
    { name: 'paid', title: 'Paid' },
    { name: 'shipped', title: 'Shipped', final: true },
    { name: 'cancelled', title: 'Cancelled', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

Wire async effect dispatch and 60-second periodic sweeps (lease reclamation `reclaim` → timed triggers `runTriggers` → cleanup `onSweep`) into [Background jobs](jobs.md) using `createLifecycleJobs` from `@nocobase/lifecycle/jobs` inside a `ServiceProvider`:

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **Plain `Error` vs `EffectFailure`**: plain exceptions retry with backoff per `retry`; `EffectFailure` defaults to `retry: false`, immediately ending retries and firing `onFailure` (pass `{ retry: true }` explicitly when retries are wanted).
- **Pending continuation compensation**: if firing `onSuccess` or `onFailure` after an effect finishes fails due to lock contention, the engine persists a pending continuation and retries it automatically with backoff (up to 10 attempts by default; after the limit, operators can still resume manually via `runtime.continueRun()`). `runtime.prune()` defaults to pruning only `succeeded` and `cancelled` runs and never deletes records holding a pending continuation.

## Advanced: versioning, in-flight management, and multi-workflow coordination

### Multi-version definitions and parameter snapshots

When rules undergo an incompatible change, never mutate the existing definition in place. Add a new definition with the same `key` and an incremented `version` (for example `order_payment_v2`), sharing the same business table and `definitionField`. New records bind to the latest version while in-flight records continue to completion under their original version.

When operators need to tune parameters dynamically **without affecting already in-flight records**, declare `parameterConfiguration` on the definition (when `triggers` are also present, **`dueAtField` must be declared**, otherwise loading throws `INVALID_DEFINITION`, and scanning uses the `(stateField, dueAtField)` index; without `parameterConfiguration`, `runTriggers()` reads only synchronous parameters and calculates due times from `changedAtField`). After creating the 6 parameter tables from `LIFECYCLE_PARAMETER_COLLECTIONS` in migrations, register with `StoredLifecycleParameters`:

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### Administrator in-flight management and realtime frontend integration

- **In-flight management (`management`)**: declaring a `management` policy exposes permission-gated `suspend` / `resume` (calling `tx.fire()` inside `onResume` is forbidden) and `reset` / `restartAt` (paired with `onReenter` for cleanup and re-initialization). `runtime.history()` automatically filters out administrator `$manage` records; read management details and history via `await runtime.managementDetails(key, recordId, actor, authorize)`.
- **No-op update event caveat**: when acquiring a row lock inside a transaction, the engine runs a no-op `UPDATE` that modifies no business fields, which triggers the `updated` callback of [Data change events](../database/events.md). Business listeners should check whether meaningful fields actually changed before executing downstream logic.
- **Realtime refresh and frontend integration**: bridge `runtime.onChange(filter, listener)` to a [Realtime](realtime.md) topic to refresh the frontend immediately. On the frontend, consume standard endpoints via `@nocobase/lifecycle/react` (`createLifecycleClient`, `useLifecycle`, `createLifecycleHook`), and reuse the default template's `#components/lifecycle-diagram` component for rendering state diagrams.

### Pro multi-workflow coordination

When a parent record in a waiting state needs to spawn multiple child workflows (for example, an order entering `fulfilling` dispatches warehouse picking and fraud review child records concurrently) and advance automatically once child outcomes satisfy a rule, use the Pro plugin `@nocobase/app-plugin-lifecycle-coordination` (preinstalled but disabled by default in Professional and Enterprise templates; register it explicitly in `server/plugins.ts` before use):

- **Waiting state and child binding**: declare the parent waiting state via `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)`. Child tables must reserve a JSON column named `coordination`.
- **Protecting conclusion transitions**: parent conclusion transitions must declare `manual: false`, and call `coordinator.protect(parentLifecycle, [...])` after registration to prevent external callers from bypassing the coordinator.
- **Aggregation and remaining branches**: supports a `required` success threshold or custom strategies registered via `coordinator.registerStrategy(...)`. Child terminal states call `coordinator.complete()`, and unfinished sibling branches follow `remaining: 'retain' | 'cancel'`.
- **Reentry and recovery**: when the parent exposes `reset` / `restartAt`, you must wire `waitingState.onReenter` into `management.onReenter`. Call `coordinator.recover()` on application startup and inside `createLifecycleJobs`'s `onSweep`, and wrap business transactions touching the coordination ledger with `coordinator.transaction()` to retry concurrency conflicts automatically.

## Unit testing

`@nocobase/lifecycle/testing` includes an in-memory store, virtual clock, and in-process synchronous dispatcher, letting you test `orderPaymentV1`'s effect retry backoff and timeout auto-cancellation without a real database or background queue:

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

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

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // Simulate one failed external payment attempt and verify backoff retry
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // Verify automatic timeout cancellation
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## Related documentation

- [Background jobs](jobs.md): `jobExecutorServiceToken`, `JobExecutor`, and `ScheduleExecutor` usage
- [Realtime](realtime.md): bridging `runtime.onChange()` to live frontend subscriptions
- [Routes](routes.md): standard `ApiError` error responses and idempotent write endpoint conventions
- [Transactions](../database/transactions.md) and [Data change events](../database/events.md): database transaction boundaries and repository mutation listener caveats
- [Record lifecycles](../../../manual/foundation/lifecycles.md) and [Overview](../../../manual/foundation/approvals/overview.md): viewing workflows in the admin UI and choosing between lifecycles and the approvals plugin
- [Testing](../testing.md): structuring isolated application test environments
