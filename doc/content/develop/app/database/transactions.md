---
title: Transactions
metaDescription: Define transaction boundaries in NocoBase 3 services, use afterCommit and afterRollback callbacks, handle 409 unique and version conflicts, implement idempotent writes with executeIdempotentMutation, and separate transactions from locks.
---

Transactions ensure that a group of operations on the same database connection commit or roll back together. Under concurrent writes or client retries, combine transactions with database unique constraints, optimistic locking, and idempotency receipts to maintain consistency.

## Using the transaction connection in services

Keep all reads and writes that must succeed or fail together inside one transaction callback, using the `connection` passed into the callback:

```ts
await database.transaction(async (connection) => {
  const orders = connection.repository('orders').withPolicy(orderPolicy);
  const customers = connection
    .repository('customers')
    .withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Order unavailable.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Customer unavailable.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **Never mix outer connections**: calling outer `database.repository()` inside the callback leaves the transaction; catching an error and returning normally can commit partial work.
- **Pass `connection` down**: when splitting work across helper methods, pass `connection` as a parameter—never store it on a singleton or pass it into background jobs after the transaction ends.
- **Named connections and cross-connection limits**: use `database.connection('analytics').transaction(...)` for a named connection. Separate connections do **not** form a distributed transaction; see [Connecting external databases](external-databases.md).
- **Isolated Collection cache**: when a transaction modifies schema or metadata, pass `{ collectionCache: 'isolated' }` (`DatabaseTransactionOptions`) so resolution stays isolated to the transaction.

## Commit and rollback callbacks

`DatabaseConnection` provides two transaction lifecycle hooks:

- **`connection.afterCommit(callback)`**: runs once the outermost transaction commits and its metadata changes are applied. Callbacks registered inside a nested savepoint wait for the outermost commit and are discarded if the savepoint rolls back. `transaction()` resolves only after all `afterCommit` callbacks finish. Errors thrown by a callback never undo the commit; they route to `onTransactionCallbackError` (or emit a `TRANSACTION_CALLBACK_FAILED` process warning). Because the transaction connection is closed by then, open a new write on the root connection if further database work is needed.
- **`connection.afterRollback(callback)`**: runs with the error when the owning transaction or savepoint rolls back (including commit failures); ignored outside a transaction.

**`afterCommit` is not reliable delivery**: emails, external HTTP calls, and queue publishes do not roll back with the database and can be lost if the process crashes before the callback finishes. When delivery must never be lost, persist an outbox record inside the same transaction and process it asynchronously with [Background jobs](../server/jobs.md) or [State machines](../server/state-machine.md).

## Transactions do not replace business constraints

| Requirement | Additional mechanism required |
| --- | --- |
| Unique business keys | Database unique constraint + `409` error mapping |
| Valid references | Foreign-key constraints and delete rules matching business rules |
| Prevent lost updates | Optimistic lock `ifVersion` (`VERSION_CONFLICT`) or concurrency lock |
| Safe client retries | Same-connection `Idempotency-Key` receipt |
| Authorized writes only | Bind `withPolicy()` on the transactional Repository |

### Handling unique and version conflicts

Check-then-insert still has a race window under concurrency. Enforce uniqueness in the database and translate driver errors with `isUniqueConstraintViolation()` from `@nocobase/db`:

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await connection.repository('orders').withPolicy(policy).createOne({
    values: { orderNo, amount },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'ORDER_NO_TAKEN',
      domain: 'orders',
      message: 'An order with this number already exists.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` recognizes all 8 official dialects (PostgreSQL and KingbaseES `23505`, MySQL / MariaDB / OceanBase `ER_DUP_ENTRY` or `1062`, SQLite `SQLITE_CONSTRAINT_UNIQUE` / `SQLITE_CONSTRAINT_PRIMARYKEY`, Oracle `1`, SQL Server `2601` / `2627`, and Dameng `-6602`), walking nested `cause` chains automatically.

On optimistic-lock collisions, Repository throws `VERSION_CONFLICT`, which maps to HTTP `409` (`ABORTED`). Let Repository errors propagate to the route error handler; see [Routes](../server/routes.md).

### Idempotent writes and duplicate submission protection

The default application registers `SubmissionProvider`, enabling `Idempotency-Key` protection on standard Repository write routes (`createOne`, `updateOne`, `deleteOne`) and built-in administrative writes. Keys follow `<13-digit Unix ms>.<UUIDv4>` with a 24-hour replay window and 1-minute clock-skew tolerance; receipts are stored in `mutationReceipts` on the same connection and pruned periodically by `pruneMutationReceipts(connection, limit)`.

Wrap custom write routes with `executeIdempotentMutation` from `@nocobase/app-server/router`:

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

Key contract points:

- **Single-transaction atomicity**: the first execution claims the unique receipt key, runs `execute(tx)`, and stores the response in the same transaction. Always write through `tx` so rollbacks leave no orphaned receipt.
- **Concurrent races and replays**: losing concurrent callers roll back and read the winning receipt; matching replays return `{ data, replayed: true }` (routes can attach `Idempotency-Replayed`). Reusing a key with different input fails with `OPERATION_CONFLICT` (`409 ALREADY_EXISTS`); expired, malformed, or skewed keys fail with `OPERATION_EXPIRED`, `INVALID_OPERATION_KEY`, or `OPERATION_CLOCK_SKEW` (`400 FAILED_PRECONDITION`).
- **Live replay authorization**: `authorizeReplay` checks whether the caller may currently view the stored result—do not re-run stale state preconditions. Denials are thrown by the caller's `authorizeReplay` callback (standard Repository routes raise `REPLAY_FORBIDDEN`).
- **Client integration**: pair forms with `useSubmission({ scope })` from `@nocobase/app-client` (and `deriveSubmissionKey()` for multi-step retryable flows).

### Division of responsibility with concurrency and migration locks

| Mechanism | Protects against | Scope and reference |
| --- | --- | --- |
| **Database transaction** | Partial commits across statements on one connection | `database.transaction()`, single connection only |
| **Unique constraint / optimistic lock** | Duplicate business keys and lost concurrent updates | Schema constraints + `ifVersion` |
| **Idempotency receipt** | Duplicate writes from retries or double-clicks | `executeIdempotentMutation` + `Idempotency-Key` |
| **Concurrency lock** | Serializing critical sections such as external sync or sequence allocation | `@nocobase/app-plugin-concurrency` (Enterprise Redis backend supports standalone Redis); see [Concurrency](../server/concurrency.md) |
| **Migration / seed lock** | Concurrent schema or seed runs across processes | `__nocobase_migration_lock` / `__nocobase_seed_lock` (30 s stale takeover); see [Migrations](migrations.md) |

## Verification

In an isolated test database, test normal commits, mid-transaction errors followed by re-reading rows to prove rollback, `afterCommit`/`afterRollback` execution, unique-key races (`409 ALREADY_EXISTS`), version conflicts (`409 ABORTED`), and idempotent replays vs. `OPERATION_CONFLICT`. Validate isolation levels and locking against the target production dialect; see [Testing](../testing.md).
