---
title: Transactions and concurrency
metaDescription: Define database transaction boundaries, handle unique-constraint and version conflicts, implement idempotent writes with executeIdempotentMutation, and coordinate concurrency locks with @nocobase/app-plugin-concurrency.
---

A transaction commits or rolls back a group of operations on one database connection. Organize it around a business result, such as checking that a task and target project are eligible before saving an assignment. When multiple requests compete on the same record or retry after a network failure, combine transactions with database constraints, idempotent mutation receipts, and concurrency locks.

This guide retains the historical `tutorialTasks` and `tutorialProjects` model and prerequisites from [historical project data setup](https://github.com/nocobase/website-v3/blob/e7f20aeea2f9e63d396cb99a4e3775902823f3cb/doc/content/core/developing-apps/data-models-and-migrations.md), not the current getting-started `tasks` model. See [historical project service source](https://github.com/nocobase/website-v3/blob/963e7d7570b6f4b0a4bb37ba48af54bff2f219e6/doc/content/core/developing-apps/server-business-services.md) for the complete service.

## Use the transaction connection in a service

Use a transaction for operations that must succeed or fail together, taking every operation from the callback's `connection`:

```ts
await database.transaction(async (connection) => {
  const tasks = connection.repository('tutorialTasks').withPolicy(taskPolicy);
  const projects = connection
    .repository('tutorialProjects')
    .withPolicy(projectPolicy);

  const task = await tasks.findOne({ filter: { id: taskId } });
  if (!task) throw new Error('Task unavailable.');
  const project = await projects.findOne({ filter: { id: projectId } });
  if (!project) throw new Error('Project unavailable.');

  await tasks.updateOne({
    filter: { id: taskId },
    values: { projectId, updatedAt: new Date() },
  });
});
```

This illustrates transaction structure. Production services use distinguishable business errors translated into API errors by routes; see [HTTP routes and APIs](../server/routes-and-apis.md). Calling the outer `database.repository()` runs outside this transaction. Catching an error and returning normally may commit partial work.

Transactions do not automatically prevent concurrent overwrites. If last successful write wins is unacceptable, add concurrency controls such as version conditions or locks. Trigger external effects such as notifications after commit. `connection.afterCommit()` is useful for that boundary, but failure cannot undo committed data and does not guarantee external message delivery.

## Propagate the connection to collaborating methods

Pass the transaction connection into helper methods rather than letting them return to a global manager. Never store it on a singleton or pass it to background work after the transaction ends.

For a named connection, use `database.connection('analytics').transaction(...)`. A default-connection transaction does not cover analytics writes. Multiple connections are not a distributed transaction; see [Multiple and existing databases](multiple-and-existing-databases.md).

## Transactions do not replace business constraints

| Requirement | Additional mechanism |
| --- | --- |
| A business key must be unique | A database unique constraint and 409 conflict handling |
| References must point to existing records | Appropriate foreign keys and deletion rules |
| Do not overwrite another user's recent changes | Optimistic version preconditions or concurrency locks |
| Do not duplicate a write when a client retries | `Idempotency-Key` receipts on the same database connection |
| Modify only authorized records | Authorization policies bound to transactional Repositories |

Reading before updating does not automatically prevent lost updates. Define version fields and preconditions when optimistic locking is required, and test concurrent behavior on the target database.

### Handle unique-constraint and version conflicts (409)

Checking for an existing row before inserting leaves a race window between concurrent requests. Enforce uniqueness with a database unique constraint or unique index, then detect driver violations with `isUniqueConstraintViolation()` from `@nocobase/db` and translate them into a `409` `ApiError`:

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await connection.repository('projects').withPolicy(policy).createOne({
    values: { code, title },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'PROJECT_CODE_TAKEN',
      domain: 'myApp',
      message: 'A project with this code already exists.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` inspects driver codes across supported dialects (including PostgreSQL `23505`, MySQL, MariaDB, and OceanBase `ER_DUP_ENTRY` or `1062`, SQLite `SQLITE_CONSTRAINT_UNIQUE` and `SQLITE_CONSTRAINT_PRIMARYKEY`, Oracle `1`, SQL Server `2601` and `2627`, and Dameng `-6602`), including wrapped error causes, without parsing error message strings.

For optimistic concurrency on updates, a Repository version mismatch raises `VERSION_CONFLICT`, which maps to HTTP `409` (`ABORTED`). Let Repository errors propagate from routes instead of catching and flattening them. See [Request validation and error handling](../server/validation-and-errors.md).

## Idempotent writes and duplicate submission protection

Network timeouts, lost responses, and double submissions can cause a client to send the same write request more than once. Default NocoBase 3 applications register `SubmissionProvider`, which requires an `Idempotency-Key` header on standard Repository `createOne`, `updateOne`, and `deleteOne` endpoints (as well as native user administration, permission set, and default-access write endpoints).

Each key has the format `<13-digit Unix milliseconds>.<UUIDv4>` and carries a 24-hour retry window with 1 minute of future clock tolerance. Receipts are stored in the internal `mutationReceipts` collection on the same managed database connection as the business write, and pruned hourly in bounded batches via `pruneMutationReceipts(connection, limit)`.

### Adapt custom transactional actions with `executeIdempotentMutation`

Standard Repository endpoints handle receipts automatically, while custom HTTP routes opt in explicitly using `executeIdempotentMutation` from `@nocobase/app-server/router`:

```ts
import { executeIdempotentMutation } from '@nocobase/app-server/router';

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `user:${actor.id}`,
  operation: `orders:approve:${orderId}`,
  input: body,
  authorize: async () => {
    await ensureCanApproveOrder(actor, orderId);
  },
  authorizeReplay: async (result) => {
    await ensureCanReadOrder(actor, result.id);
  },
  execute: async (tx) => {
    return approveOrderInTransaction(tx, actor, orderId, body);
  },
});
```

Keep these contract rules in mind when integrating `executeIdempotentMutation`:

- **Single transaction**: First execution claims the unique receipt key, runs `execute(tx)`, and writes the response payload inside one transaction. Every database write must use `tx`. If `execute(tx)` throws and rolls back, no receipt is committed.
- **Concurrent attempts**: Two concurrent requests with the same key contend on the receipt key. The losing transaction rolls back and reads the winner's committed receipt instead of running `execute` twice.
- **Replays and error codes**: A matching replay returns `{ data, replayed: true }` without rerunning write side effects; routes set `Idempotency-Replayed: true`. Reusing a key with a different canonical request payload fails with `OPERATION_CONFLICT` (`409` `ALREADY_EXISTS`). Expired keys fail with `OPERATION_EXPIRED` (`400`), future keys beyond tolerance fail with `OPERATION_CLOCK_SKEW` (`400`), and inaccessible replay results fail with `REPLAY_FORBIDDEN`.
- **Current authorization**: Both `authorize` and `authorizeReplay` run against current permissions. Do not rerun a state-transition precondition in `authorizeReplay`; check whether the caller is currently allowed to view the action result.
- **Client pairing**: On the client, coordinate forms and retries with `useSubmission({ scope })` from `@nocobase/app-client` (and `deriveSubmissionKey(groupKey, fixedStepLabel)` for multi-step write sequences) rather than disabling buttons alone. An idempotency key does not replace authorization, unique constraints, or optimistic version checks.

## Coordinate critical sections with concurrency locks

When concurrent workflows must serialize access to a shared logical resource (such as external synchronization, sequence allocation, or non-database side effects), use the concurrency service provided by `@nocobase/app-plugin-concurrency` and the shared contracts in `@nocobase/concurrency`.

Default applications preinstall and enable `@nocobase/app-plugin-concurrency`. It registers `concurrencyServiceToken` with a default process-local `memory` backend (`adapter: mutex`, overridable via `CONCURRENCY_DEFAULT`):

```ts
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous('orders:sync', {
  ttl: 10_000,
});

const outcome = await executor.tryRun(async () => {
  await syncOrdersBatch();
  return 'synced';
}, 500);

if (!outcome.acquired) {
  // Another caller holds the lock within the 500 ms try budget.
}
```

### Lock and executor semantics

- **`createLock(name, options?)`**: Returns a `Lock` with `lock({ signal })` (waits until acquired or aborted) and `tryLock(timeoutMs?, { signal })` (returns a `Lease` or `undefined` if busy). Always call `await lease.release()` in a `finally` block. Release is idempotent and retryable on failure.
- **`createSynchronous(name, options?)`**: Returns a `SynchronousExecutor` with `run(runner, { signal })` and `tryRun(runner, timeoutMs?, { signal })` (`{ acquired: true, value }` or `{ acquired: false }`). It acquires the lock, awaits runner settlement, and releases the lock without masking business return values or exceptions.
- **Shared contention and errors**: Lock and Executor handles with the same resource name share the same lock domain regardless of TTL. Use bounded, stable resource names so process-local Mutex tables do not grow unboundedly. Shared error classes from `@nocobase/concurrency` are `ConcurrentConfigurationError`, `ConcurrentAcquireError`, `ConcurrentAbortError`, `ConcurrentReleaseError`, and `ConcurrentCloseError`.
- **Single-instance vs multi-instance**: The built-in `memory` backend coordinates only within one Node.js process and validates but ignores `ttl`. For multi-instance deployments, install the Enterprise plugin `@nocobase/app-plugin-concurrency-redis`, register it after `@nocobase/app-plugin-concurrency/server`, and declare a Redis backend under `concurrency.backends.<name>` (`adapter: redis`, renewable `ttl` in milliseconds, and standalone Redis `connection`). See [Multi-instance and cluster adaptation](../engineering/cluster-adaptation.md).

A lock or renewable Redis lease is not a database fencing guarantee. Keep database transactions, unique constraints, and idempotency keys in place for critical state transitions.

## After-commit work is not reliable delivery

`connection.afterCommit()` callbacks run after commit and are discarded on rollback. Callback failures neither undo committed data nor reject the transaction Promise; `onTransactionCallbackError` handles them, with a warning by default. See [Database engine](../../framework/database-engine.md) for waiting and nesting semantics.

Mail, HTTP calls, and job submission do not roll back with the database. For eventual delivery after commit, persist pending-delivery records in the same transaction, then use a recoverable background process with business idempotency keys. See [Background tasks and queues](../server/background-tasks-and-queues.md).

For persisting record transitions, history, and queued post-commit work together, see [Business workflows and lifecycle](../server/workflows-and-lifecycle.md). External calls still run after commit, and the application must integrate external idempotency and result reconciliation.

### Migration and seed locks

Database migrations and seeds also coordinate via database lock tables (`__nocobase_migration_lock` and `__nocobase_seed_lock`) backed by a heartbeat. If a migration process crashes, a subsequent run automatically takes over the stale lock after 30 seconds. To inspect lock holders or release a stale lock immediately, run `pnpm nocobase db unlock` (or pass `--force` only when certain no active run is still modifying the database).

## Verify persisted results

In isolated databases, cover successful commit, failure after the first write, and after-commit callback failure. Read data again after failures to establish whether it rolled back; asserting an exception alone is insufficient.

Also test unique-key races (verifying HTTP `409` `ALREADY_EXISTS`), optimistic version conflicts, `Idempotency-Key` replay and payload conflict (`OPERATION_CONFLICT`), lock contention and `AbortSignal` cancellation, authorization scopes, and connection isolation. SQLite can verify basic rules, but not another database's isolation, locking, or DDL behavior. The project endpoint tests are linked from the [historical project API example](https://github.com/nocobase/website-v3/blob/963e7d7570b6f4b0a4bb37ba48af54bff2f219e6/doc/content/core/developing-apps/apis-and-services.md); see [Testing and quality checks](../engineering/testing-and-checks.md) for test organization.
