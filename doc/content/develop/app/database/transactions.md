---
title: Transactions
metaDescription: Define transaction boundaries in NocoBase 3, use nested savepoints and afterCommit/afterRollback callbacks, handle unique-constraint and optimistic-lock 409 conflicts, and divide responsibilities among transactions, idempotency receipts, concurrency locks, and migration locks.
---

Transactions ensure that a group of operations on the same database connection commit or roll back together. Under concurrent modifications or client timeout retries, transactions alone are not enough: combine them with database unique constraints, optimistic-lock version checks, and idempotency receipts to maintain data consistency.

## Using the transaction connection

Place reads and writes that must succeed or fail together inside one transaction, and ensure every operation inside the callback uses the passed transaction connection `tx`:

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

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

- **Never mix outer connections**: calling outer `db.repository()` or `db.query()` inside a transaction runs outside that transaction; swallowing an error and returning normally can cause partial commits.
- **Pass `tx` down**: when splitting a service across collaborating helper methods, pass `tx` as a parameter. Never store it on a singleton field or hand it to a background job to reuse after the transaction ends.
- **Nested transactions automatically create savepoints**: calling `tx.transaction(...)` inside a transaction automatically creates a savepoint; throwing inside the inner callback rolls back only that savepoint, allowing the outer transaction to catch the error and still commit the remaining changes.
- **Named connections and cross-connection boundaries**: use `db.connection('analytics').transaction(...)` for named connections. Multiple database connections do **not** form a distributed transaction; see [Connecting external databases](external-databases.md).
- **Isolate cache on schema changes**: only when a transaction modifies table schema or metadata, pass `{ collectionCache: 'isolated' }` to prevent uncommitted metadata from polluting the shared cache.

## Commit and rollback callbacks

When you need to invalidate caches or notify downstream systems after a transaction commits, or clean up temporary resources on rollback, register `afterCommit()` and `afterRollback()` on the transaction connection:

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // The outermost transaction has committed and tx is closed; never reuse tx here
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`**: runs only after the outermost transaction commits. Callbacks registered inside a nested savepoint commit along with the outer transaction and are discarded if that savepoint rolls back. The outer `transaction()` waits for all `afterCommit` callbacks to finish before resolving. An error thrown inside a callback does not undo committed data; if you need to write to the database again inside the callback, open a new transaction through the outer `db`.
- **`tx.afterRollback(callback)`**: receives the error object and runs when its owning transaction or savepoint rolls back (including commit failures); ignored when called outside a transaction.

> **Commit callbacks are not reliable delivery**
>
> Emails, external HTTP calls, and asynchronous messages do not roll back with the database, and a process crash can prevent `afterCommit` from executing. When delivery must eventually succeed after data commits, write the pending outbound record alongside the business mutation in the same transaction (the outbox pattern), then let recoverable [Background jobs](../server/jobs.md) or [State machines](../server/state-machine.md) deliver it asynchronously.

## Transactions and concurrency consistency

### Transactions do not replace business constraints

| Requirement | Mechanism needed alongside transactions |
| --- | --- |
| Unique business keys | Database unique constraint + `409` conflict translation |
| References must point to valid records | Foreign-key constraints and delete rules matching business rules |
| Prevent lost updates from later writes | Optimistic lock `ifVersion` (`VERSION_CONFLICT`) or concurrency locks |
| Prevent duplicate writes on timeout retries | Same-connection `Idempotency-Key` receipt |
| Allow modifying only authorized records | Bind `withPolicy()` on Repositories inside the transaction |

### Handling unique-constraint and optimistic-lock conflicts

Checking for duplicates before inserting still leaves a race window under concurrency. Rely on database unique constraints as the backstop and convert violations to HTTP `409` with `isUniqueConstraintViolation()` exported from `@nocobase/db`:

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await tx.repository('orders').withPolicy(policy).createOne({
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

`isUniqueConstraintViolation()` automatically recognizes unique-constraint violations across all officially supported databases (and inspects nested `cause` chains), so you do not need to write database-specific error code checks by hand.

For optimistic-lock update collisions, Repository throws `VERSION_CONFLICT`, which maps to HTTP `409` (`ABORTED`); simply let it propagate in your route handler (see [Routes](../server/routes.md)).

### Preventing duplicate submissions with idempotency receipts

Against network timeout retries or accidental double submissions from the frontend, a transaction alone cannot stop the same business request from executing twice. Standard Repository write routes enable `Idempotency-Key` protection by default. For custom write routes, use `executeIdempotentMutation()` from `@nocobase/app-server/router` so that **the receipt record and the business write commit or roll back atomically in the same transaction `tx`** (failures leave no dangling receipt, and concurrent replays automatically read the winning result). See [Routes](../server/routes.md) for full integration details, key format, and client form wiring.

### Division of responsibility with concurrency and migration locks

| Mechanism | What it protects | Boundary and entry point |
| --- | --- | --- |
| **Database transaction** | Atomic commit and rollback across multiple SQL statements on one connection | `db.transaction()`, single connection only |
| **Unique constraint / optimistic lock** | Prevents duplicate business keys and lost concurrent updates | Table constraints + `ifVersion` |
| **Idempotency receipt** | Prevents network retries and duplicate submissions from executing twice | `executeIdempotentMutation()` + `Idempotency-Key` |
| **Concurrency lock** | Serializes critical sections such as external sync or sequence allocation | `@nocobase/app-plugin-concurrency`, switchable to a Redis backend for multi-instance deployments; see [Concurrency locks](../server/concurrency.md) |
| **Migration / seed lock** | Prevents multiple processes from running schema migrations or initialization concurrently | `__nocobase_migration_lock` / `__nocobase_seed_lock`, with automatic stale timeout takeover; see [Database migrations](migrations.md) |

## Related documentation

- Scoped Repository reads, writes, and optimistic locking (`ifVersion`): [Reading and writing with Repository](repositories.md)
- In-transaction and post-commit data change hooks: [Data change events](events.md)
- Distributed locks for critical sections outside a single database transaction: [Concurrency locks](../server/concurrency.md)
- Idempotent HTTP mutations (`executeIdempotentMutation`) and conflict error responses: [Routes](../server/routes.md)
