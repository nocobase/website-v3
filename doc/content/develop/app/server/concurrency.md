---
title: Concurrency locks
metaDescription: "Use @nocobase/concurrency and concurrencyServiceToken on the NocoBase 3 server, covering the built-in synchronous executor, timed skips and manual leases, high-cardinality resource name pitfalls, config.yml setup, and Enterprise Redis distributed locks."
---

When multiple requests or background jobs may operate on the same business resource at the same time (such as merchant reconciliation, idempotent sync with an external payment gateway, or outbox relay leadership), you need to serialize the critical section for that resource name.

The NocoBase 3 default template already preinstalls and enables `@nocobase/app-plugin-concurrency/server` in `server/plugins.ts` and preconfigures a single-process `mutex` backend in `server/config/concurrency.ts`. **No configuration is required during development: resolve `concurrencyServiceToken` and start using it immediately.**

> [!TIP]
> Concurrency locks only coordinate application-level critical section mutual exclusion; they cannot replace database transactions or unique constraints, and they do not provide rate limiting or semaphores. For database atomic consistency and optimistic locking, see [Transactions](../database/transactions.md). For asynchronous load leveling or cross-instance global rate limiting, see [Queues](queues.md). For event delivery atomically coupled with database transactions, see [Message broker](message-broker.md).

## When to use concurrency locks

| Mechanism | What it solves | Typical use cases |
| --- | --- | --- |
| [Transactions](../database/transactions.md), unique constraints, and optimistic locking | Guarantees atomicity and consistency across multi-table database writes | Balance deductions, order state transitions, preventing unique key conflicts |
| **Concurrency locks (this page)** | Serializes application-level critical sections for the same logical resource name | Idempotent external API sync, merchant reconciliation, single-instance scheduled relay preemption |
| [Cache](cache.md) `wrap()` | Coalesces concurrent loads for the same missing cache key within one process | Preventing stampedes on hot dictionaries and configuration queries |
| [Queues](queues.md) / [Background jobs](jobs.md) | Asynchronous load leveling, retries, delayed delivery, and cross-instance global rate limiting | Batch exports, async notifications, rate-limited external API calls |

## Quick start: serializing critical sections with a synchronous executor

For most scenarios, prefer `manager.createSynchronous(name, options?)`. The framework acquires the lock automatically and releases it once the callback settles, preventing lock leaks from a missing `try / finally`.

### Option 1: wait for the lock and auto-release (`run`)

Inside a route handler or business service method, resolve `concurrencyServiceToken`, get the default manager, and run the critical section:

```ts
// Inside a route handler or business service method
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = app.container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});
```

### Option 2: timed or non-blocking skip (`tryRun`, recommended for endpoints)

`executor.run()` has no default wait timeout. For external HTTP requests, use `executor.tryRun(fn, timeoutMs, { signal? })` to bound wait time and prevent unbounded request buildup:

```ts
// Wait up to 500ms; skip execution if the lock is not acquired in time
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- Omitting `timeoutMs` or passing `0` performs a **single non-blocking attempt** (immediately returning `{ acquired: false }` if another holder already owns the lock), which fits background relays or scheduled polling preemption. Passing a positive integer (`1..2147483647` ms) waits up to that timeout window.

> [!IMPORTANT]
> **Lifecycle timing**: calling `resolve(concurrencyServiceToken)` early in `ServiceProvider.register()`, `boot()`, or at the top level of a route factory is safe. However, **`concurrency.getManager()` must only be called after the application has completed `start()`** (inside HTTP route handlers, background job execution, or `ServiceProvider.ready()`). Calling it earlier throws `ConcurrentAcquireError`.

## Advanced usage and pitfalls

### Managing leases manually (`createLock`)

Use `manager.createLock(name, options?)` only when lock ownership spans multiple conditional steps or needs early release based on intermediate state, and always release the lease inside `try / finally`:

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // Non-blocking attempt; returns undefined if not acquired
if (!lease) {
  return { skipped: true, processed: 0 };
}

try {
  const processed = await relayBatch();
  return { skipped: false, processed };
} finally {
  await lease.release();
}
```

Within the same namespace, `createLock` and `createSynchronous` contend on the same lock whenever they use the same resource `name`.

### Four key development boundaries

1. **Never use unbounded high-cardinality strings as resource names**: the built-in single-process `mutex` retains every seen `name` in an in-memory `Map` until shutdown. Never embed one-off UUIDs, timestamps, or per-request IDs in lock names (such as `order:req:${uuid}`); use bounded, stable keys such as tenant, merchant, module, or fixed shard identifiers.
2. **`ttl` is a renewable lease lifetime, not an execution timeout**: precedence is `options.ttl` > backend config `ttl` > default `10000` ms. The local `mutex` backend validates `ttl` and then ignores it. The Enterprise Redis backend renews the lease automatically while held; if renewal fails, it logs a warning without forcibly interrupting the running callback.
3. **`AbortSignal` cancels only the wait phase, and failures are never disguised as contention**: aborting a wait with `{ signal }` throws `ConcurrentAbortError`, does not affect other waiters queued on the same resource, and does not automatically release a lease that has already entered the critical section. Underlying failures such as Redis disconnects, timeouts, or an unstarted service throw directly instead of returning `{ acquired: false }` or `undefined`.
4. **Standard error classes quick reference (all exported from `@nocobase/concurrency`)**:

| Error class | Common trigger scenarios |
| --- | --- |
| `ConcurrentConfigurationError` | Invalid config structure or options, missing backend name in `getManager(name)`, duplicate local namespace, or unregistered adapter |
| `ConcurrentAcquireError` | Calling `getManager()` before the service completes `start()`, underlying Redis communication errors, or command timeouts |
| `ConcurrentAbortError` | `AbortSignal` triggered while waiting, or calling `getManager()` / acquiring a lock after the service enters `shutdown()` or closes |
| `ConcurrentReleaseError` | Underlying release failed during manual `lease.release()` (can be retried on the same `lease`) |
| `ConcurrentCloseError` | Failed to close underlying connections or release lock resources during shutdown |

## Production configuration and Enterprise Redis distributed locks

### Local tuning and multiple namespaces (config.yml)

The default template's `server/config/concurrency.ts` uses `defineConcurrencyConfig()` to preconfigure the single-process `memory` backend (`adapter: mutex`) and supports overriding the default backend with the **`CONCURRENCY_DEFAULT`** environment variable. The root section strictly allows only `default` and `backends`:

```yaml
# config.yml (at the application root)
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
      namespace: orders-main
    reports:
      adapter: mutex
      namespace: orders-reports
```

- When `namespace` is omitted, it defaults to the application name. Defining multiple local `mutex` backends in the same application **requires distinct `namespace` values**, and `adapter: mutex` forbids configuring `connection`.
- `getManager(name)` performs a strict lookup: passing an unknown name or `'default'` throws immediately without silent fallback. Switching `concurrency.default` live at runtime only affects subsequent no-argument `getManager()` calls (and must point to a backend declared at startup); changing `connection`, `namespace`, or `ttl` requires a restart.
- Single-process `mutex` works only within a single Node.js process (initializing it outside development environments logs a warning).

### Multi-instance deployments: switching to the Enterprise Redis backend

> [!NOTE]
> The Redis distributed lock backend is supplied by the Enterprise plugin `@nocobase/app-plugin-concurrency-redis`. Community and Professional templates do not include this plugin. The Enterprise template preinstalls it without enabling it; before use, explicitly register it in `server/plugins.ts` on every instance, and **it must appear after `@nocobase/app-plugin-concurrency/server`**.

Step 1: register the plugin in `server/plugins.ts`:

```ts
// server/plugins.ts
import concurrency from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedis from '@nocobase/app-plugin-concurrency-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  concurrency,
  // ...other plugins
  concurrencyRedis,
]);

export default serverPlugins;
```

Step 2: configure `adapter: redis` in `config.yml` at the application root and set it as default (YAML strings are literal and do not automatically expand `${...}`; inject passwords and certificates via restricted file permissions, config storage, or explicit environment variable mappings):

```yaml
# config.yml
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
        password: replace-with-your-redis-password
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

Four key constraints when using Redis distributed locks in production:

- **Dedicated standalone connection, fail-fast**: each enabled Redis backend opens one dedicated standalone connection with offline queueing and automatic reconnection disabled. Unregistered adapters throw immediately and never silently fall back to local `mutex`. **Redis Cluster, Sentinel, and `url` connection strings are not supported.**
- **Strict connection field validation**: only `host` (default `'127.0.0.1'`), `port` (default `6379`), `db` (default `0`), `username`, `password`, `connectTimeout` / `commandTimeout` (default `1000` ms), and `tls` (`true` or `{ servername?, ca?, cert?, key? }`, with certificate fields automatically redacted and certificate verification enforced) are accepted.
- **Multi-app isolation**: configurations sharing the same `namespace` within the same Redis `db` contend on the same locks. Assign distinct `namespace` values when multiple applications share Redis. Call `concurrency.describe?.()` to read a credential-free backend status summary.
- **No fencing tokens**: if a long process pause or network partition causes a lease to expire, downstream storage does not automatically reject delayed writes from the expired lock holder, so write paths must still be idempotent or validate database versions.

### Shutdown ordering and custom backends

- **Stop business work before stopping locks**: during application shutdown, `ConcurrencyService.shutdown()` immediately rejects new lock acquisitions, releases confirmed leases, and closes connections without waiting for running callbacks to finish. Scheduled tasks and relay loops that depend on concurrency locks must therefore stop before the concurrency service shuts down.
- **Extending with custom lock backends**: to integrate another distributed lock store, call `concurrency.registerImplementation(adapter, implementation)` in `ServiceProvider.register()` to register a custom implementation.

## Related documentation

- [Transactions](../database/transactions.md): database transaction boundaries, unique constraints, and optimistic locking
- [Message broker](message-broker.md): multi-instance outbox relay coordination using concurrency locks
- [Cache](cache.md): in-process concurrent load coalescing and Enterprise shared Redis caching
- [Configuration](configuration.md): configuration files, secret redaction, and environment variable mappings
- [Service tokens](../../reference/service-tokens.md): quick lookup for core and plugin service token import paths
- [Cluster deployment overview](../../../manual/operations/cluster/overview.md): Enterprise cluster readiness checks and shared infrastructure
