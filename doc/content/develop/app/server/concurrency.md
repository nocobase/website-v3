---
title: Concurrency locks
metaDescription: "Coordinate critical sections in NocoBase 3 using @nocobase/concurrency, @nocobase/app-plugin-concurrency, and Enterprise Redis locks, including the ready() lifecycle requirement, renewable TTL semantics, and shutdown ordering."
---

`@nocobase/concurrency` provides a unified mutual-exclusion abstraction (`Lock` and `SynchronousExecutor`) to serialize critical sections sharing the same resource name, preventing duplicate deductions, overlapping relay loops, or concurrent writes to shared external resources.

## Use cases and boundaries

The concurrency stack consists of three packages:

| Package | Edition and policy | Responsibility |
| --- | --- | --- |
| `@nocobase/concurrency` | Community library | Defines `ConcurrentManager`, `Lock`, `Lease`, `SynchronousExecutor`, and standard error classes |
| `@nocobase/app-plugin-concurrency` | Community (`pluginPolicy: "preinstall-and-enable"`, registered first in the default template) | Registers `concurrencyServiceToken`, the built-in in-process `mutex` backend, config validation, and backend lifecycle |
| `@nocobase/app-plugin-concurrency-redis` | **Enterprise** (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`) | Cross-process standalone Redis backend (`adapter: 'redis'`) powered by `redis-semaphore` and a dedicated `ioredis` client |

Keep two architectural boundaries in mind:

- **Not a replacement for database transactions**: use concurrency locks to coordinate application-level critical sections (such as the `message-broker:outbox` relay, idempotent calls to payment gateways, or per-merchant reconciliation). Enforce data integrity with database transactions, unique constraints, or optimistic locking.
- **No fencing-token protocol**: the Enterprise Redis adapter renews leases automatically, but if a process pauses during a long GC or loses network connectivity, downstream storage does not automatically reject writes from the expired holder. Keep write paths idempotent or version-checked.

## Setup and configuration

### Default template config and CONCURRENCY_DEFAULT

The default application template registers `@nocobase/app-plugin-concurrency/server` first in `server/plugins.ts` and declares the config schema and reload rules in `server/config/concurrency.ts` using `defineConcurrencyConfig()` from `@nocobase/app-plugin-concurrency/config`:

```ts
import { defineConcurrencyConfig } from '@nocobase/app-plugin-concurrency/config';

export default defineConcurrencyConfig({
  fields: {
    default: { references: 'concurrency.backends' },
    'backends.*.ttl': { type: 'number' },
  },
  variants: {
    'backends.*': { by: 'adapter', fields: { mutex: ['namespace', 'ttl'] } },
  },
  secret: ['backends.*.connection.password', 'backends.*.connection.url'],
  writable: ['default'],
  apply: { '*': 'restart', default: 'live' },
});
```

Without additional configuration, the service uses the built-in memory backend:

```yaml
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
```

Set the **`CONCURRENCY_DEFAULT`** environment variable to select another declared backend name as the default (for example `redis` in multi-instance deployments).

### Switching the default backend live and strict validation

Concurrency configuration validation is strict and rejects invalid keys at boot or save time:

- **Strict root keys**: `concurrency` accepts only `default` and `backends`.
- **Backend naming**: backend names must match `/^[A-Za-z][A-Za-z0-9_-]*$/u`, and `'default'` is disallowed as a selector key.
- **`ttl` range**: integer milliseconds between `1` and `2147483647`.
- **`mutex` rules**: `adapter: 'mutex'` forbids a `connection` field, and two enabled `mutex` backends cannot share the same `namespace`.
- **Live default switch (`apply: { '*': 'restart', default: 'live' }`)**: `concurrency.default` can be switched at runtime only to a backend already present in the boot-time `backends` snapshot. Existing managers remain bound to their original domain, while subsequent `getManager()` calls resolve the new default. Changing any backend option requires a restart.

## Acquiring locks and synchronous executors

### Obtaining a manager in ready() or at runtime

**Critical lifecycle constraint**: `ConcurrencyServiceProvider` initializes the default backend during **`start()`**. Calling `concurrency.getManager()` in `register()` or `boot()` throws `ConcurrentAcquireError('Concurrency service is not started.')`.

Always acquire `ConcurrentManager` inside **`ready()`**, HTTP route handlers, or background job execution:

```ts
import type { ServiceProvider } from '@nocobase/service-provider';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import type { ConcurrentManager } from '@nocobase/concurrency';

export class OrderSettlementProvider implements ServiceProvider {
  private manager!: ConcurrentManager;

  public async ready(container: { resolve: <T>(token: symbol) => T }): Promise<void> {
    const concurrency = container.resolve(concurrencyServiceToken);
    // Omit name for the default backend; unknown names throw ConcurrentConfigurationError
    this.manager = await concurrency.getManager();
  }
}
```

`getManager(name)` is strict: passing a name missing from `concurrency.backends` throws `ConcurrentConfigurationError` instead of falling back to the default backend.

### Auto-releasing with SynchronousExecutor

For most critical sections, use `manager.createSynchronous(name, options)` so lock acquisition and release are always paired:

```ts
const executor = await this.manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

// Wait until acquired, then release automatically when the callback settles
const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});

// Try for up to 500 ms; returns { acquired: false } on timeout
const result = await executor.tryRun(
  async () => syncMerchantSettlement(merchantId),
  500,
);
if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, value: result.value };
```

If `lease.release()` fails after the callback finishes inside `run()` or `tryRun()`, the error is logged without replacing the runner's return value or original thrown error.

### Managing leases manually with Lock

When ownership spans multiple steps or requires conditional release, create a `Lock` with `manager.createLock(name, options)` and always release the `Lease` in `try / finally`:

```ts
const lock = await this.manager.createLock('orders:outbox:relay', {
  ttl: 10_000,
});

const lease = await lock.tryLock(0);
if (!lease) {
  return; // Another instance is already relaying this cycle
}

try {
  await relayPendingOutboxBatch();
} finally {
  await lease.release();
}
```

Handles created through `createLock` and `createSynchronous` contend on the same underlying lock whenever they share the same `name` within a backend namespace, regardless of their `ttl` values.

## Timeouts, abort signals, and TTL semantics

### lock, tryLock, and AbortSignal boundaries

- **`tryLock(0)` or omitted `timeoutMs`**: performs one non-blocking attempt and returns `undefined` (`{ acquired: false }` in `tryRun`) when already held.
- **Positive `timeoutMs` (`1..2147483647`)**: waits up to the timeout window before returning `undefined` or `{ acquired: false }`.
- **Errors are never masked as contention**: network outages or Redis errors throw `ConcurrentAcquireError` rather than returning `undefined`.
- **`AbortSignal` cancels waiting only**: passing `{ signal }` aborts a pending wait with `ConcurrentAbortError` (and automatically releases any late native grant that races with cancellation). Once acquired, the signal does not interrupt the active `Lease` or `runner`; check `signal.aborted` inside your business code if cooperative cancellation is needed.

### Renewable TTL semantics and error types

`options.ttl` specifies the **renewable lease duration in milliseconds**, not an execution timeout:

- **Local `mutex` backend**: validates `ttl` as a positive integer and then **ignores it**; the lock stays held in memory until `release()`.
- **Enterprise `redis` backend**: maps `ttl` to `redis-semaphore`'s `lockTimeout` (default `10000` ms) and automatically renews the lease while either `Lock` or `SynchronousExecutor` holds it. If renewal fails due to network disruption or a stall, `onLockLost` logs a warning.

Standard error classes exported from `@nocobase/concurrency`:

| Error class | When it is thrown |
| --- | --- |
| `ConcurrentConfigurationError` | Invalid config structure, unknown `getManager(name)`, or disallowed Redis connection fields |
| `ConcurrentAcquireError` | Service not started or already closed, or backend/Redis transport failure during acquisition |
| `ConcurrentAbortError` | The caller's `AbortSignal` triggered while waiting for the lock |
| `ConcurrentReleaseError` | Backend failure during manual `lease.release()` |
| `ConcurrentCloseError` | Failure while shutting down a backend or releasing resources |

## Local mutex and Enterprise Redis backend

### Single-process mutex limits and resource-name cardinality

The built-in `mutex` backend is backed by `async-mutex` and coordinates **within a single Node.js process only**. Initializing it outside `develop` or `development` logs a production warning.

**High-cardinality memory trap**: the `mutex` backend caches every seen resource `name` in an internal `Map` until `shutdown()`. Never use unbounded ephemeral keys such as per-request UUIDs or timestamps (for example `order:request:${uuid}`); keep resource names bounded and stable (such as merchant IDs, queue lanes, or fixed hash shards).

### Enterprise standalone Redis config and physical key format

For multi-instance deployments, enable the Enterprise plugin `@nocobase/app-plugin-concurrency-redis` and register it **after** `@nocobase/app-plugin-concurrency/server` in `server/plugins.ts`:

```ts
// server/plugins.ts
import concurrencyPlugin from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedisPlugin from '@nocobase/app-plugin-concurrency-redis/server';

export default [
  concurrencyPlugin,
  // ...other plugins
  concurrencyRedisPlugin,
];
```

Configure the backend in `config/config.yaml`:

```yaml
concurrency:
  default: redis
  backends:
    memory:
      adapter: mutex
    redis:
      adapter: redis
      namespace: orders-prod
      ttl: 10000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: ${REDIS_PASSWORD}
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

The Enterprise Redis adapter enforces a **strict connection whitelist** and throws `ConcurrentConfigurationError` for any unknown field:

- Each Redis backend opens one dedicated standalone `ioredis` connection; **Redis Cluster, Sentinel, and `url` strings are not supported**.
- Allowed fields only: `host` (`127.0.0.1`), `port` (`6379`), `db` (`0`), `username`, `password`, `connectTimeout` (`1000` ms), `commandTimeout` (`1000` ms), and `tls` (`true` or `{ servername?, ca?, cert?, key? }`, where `cert` and `key` must be paired and `rejectUnauthorized: true` is hardcoded).
- Physical lock keys follow `nb-concurrency:v2:<base64url(JSON.stringify([namespace, name]))>`. Use distinct `namespace` values when multiple apps share one Redis instance.

## Shutdown ordering, custom backends, and testing

**Graceful shutdown order**: during `shutdown()`, `ConcurrencyService` actively releases confirmed leases (`leases.releaseAll()`) and disconnects Redis **without waiting for running `runner()` callbacks to finish**. Background jobs, outbox relays, and queue consumers that rely on locks must stop their work before the concurrency service shuts down.

To implement a custom distributed lock backend, `@nocobase/app-plugin-concurrency/server` exports the full adapter toolkit: `ConcurrencyImplementation`, `ManagedLeaseRegistry`, `startAcquire`, `createSynchronousExecutor`, and `encodeResourceKey`.

Test serialization, non-blocking contention, and `AbortSignal` cancellation directly against the service:

```ts
import { describe, expect, it } from 'vitest';
import { ConcurrentAbortError } from '@nocobase/concurrency';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

describe('order settlement concurrency lock', () => {
  it('serializes critical sections and aborts queued waiters', async () => {
    const concurrency = app.container.resolve(concurrencyServiceToken);
    const manager = await concurrency.getManager();
    const executor = await manager.createSynchronous('orders:settlement:m-1');

    let releaseFirst!: () => void;
    const enteredFirst = new Promise<void>((resolve) => {
      void executor.run(async () => {
        resolve();
        await new Promise<void>((done) => {
          releaseFirst = done;
        });
      });
    });

    await enteredFirst;

    // Non-blocking attempt returns { acquired: false } immediately
    const skipped = await executor.tryRun(() => 'never', 0);
    expect(skipped).toEqual({ acquired: false });

    // Queued waiter can be aborted via AbortSignal
    const ac = new AbortController();
    const waiting = executor.run(() => 'aborted', { signal: ac.signal });
    ac.abort();
    await expect(waiting).rejects.toBeInstanceOf(ConcurrentAbortError);

    releaseFirst();
  });
});
```
