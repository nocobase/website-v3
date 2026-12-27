---
title: Cache
metaDescription: "Use @nocobase/caching and cachingToken on the NocoBase 3 server, from the built-in memory cache, Cache wrap and take, fixed-window Counter, and BloomFilter checks to config.yml tuning and Enterprise Redis shared caching."
---

When the server needs to cache expensive query results, exchange one-time state tokens, track fixed-window rate limits, or check whether massive sets of items have already been seen using minimal memory, use NocoBase 3's built-in caching service (`@nocobase/caching` and `@nocobase/app-server/caching`).

The default template already registers `CachingProvider` in `server/app.ts` (providing the singleton `cachingToken`) and preconfigures an out-of-the-box single-process `memory` provider in `server/config/caching.ts`. **No configuration is required during development: resolve `cachingToken` and start using it immediately.** For multi-instance deployments, switch the configuration to a shared provider without modifying business code.

> [!TIP]
> To serialize critical sections across instances (rather than only caching results), see [Concurrency locks](concurrency.md). To invalidate cache entries after business table writes commit, see [Data change events](../database/events.md) or [Transactions](../database/transactions.md). For troubleshooting shared authentication state across multiple instances, see [Authentication](authentication.md) and [Deployment](../deployment.md).

## Choosing the right caching primitive

`@nocobase/caching` provides three namespace-isolated primitives. Choose the interface that fits your business semantics:

| Primitive | How to acquire | Typical use cases | TTL behavior |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | Query result caching, hot configuration, one-time token exchange (`take`) | Inherits namespace and provider `defaultTtl`; can be overridden per write |
| `Counter` | `caching.getCounter(...)` | Fixed-window rate limiting, retry counting, short-term quota tracking | **Does not inherit** `defaultTtl`; supports only a fixed-window TTL set when the key is first created |
| `BloomFilter` | `caching.getBloomFilter(...)` | High-volume deduplication pre-checks (claimed coupons, processed IDs, blocklist pre-filtering) | **No automatic TTL**; call `delete(key)` explicitly when the business lifecycle ends |

## Quick start: caching queries and one-time consumption

Most use cases work directly with `Cache`, which provides `get`, `getMany`, `has`, `set`, `setMany`, `delete`, `deleteMany`, `take`, and `wrap`.

### Option 1: automatic loading and active invalidation (`wrap` + `delete`)

Resolve `cachingToken` and acquire a namespaced cache per module. Prefer `wrap()` for reads: on a cache miss, it runs the loader and writes the result to the cache while coalescing concurrent loads for the same key within the current process. Call `delete()` to invalidate actively after the underlying data changes:

```ts
// Inside a business service or route handler
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// Loads on miss using the namespace default TTL (1 minute); pass a 3rd argument to override the per-call TTL in ms
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// Actively invalidate the cache after updating the customer's tier
await pricingCache.delete(`customer:${customerId}`);
```

### Option 2: atomic one-time consumption (`take`)

When handling OAuth callback states, one-time authorization codes, or short-lived credential exchanges, use `take()` to atomically read and delete the entry so the same token can only be consumed once:

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// Atomically reads and removes the entry; returns undefined if missing or already consumed
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **Partition namespaces by module**: use `<module>:<purpose>` (such as `orders:pricing`); blank strings are rejected. Centralize `getCache()` calls for the same namespace in a single service or factory (see [Services and container](services-and-container.md)) so different call sites do not pass conflicting `defaultTtl` values.
- **When to acquire primitives**: `cachingToken` is registered early during startup, whereas external drivers such as Enterprise Redis attach during plugin `register()`. Acquire `Cache`, `Counter`, or `BloomFilter` handles inside `boot()`, container singleton factories, or request handlers rather than triggering lookups in `register()` before external drivers finish registering.

## Advanced usage and pitfalls

### Fixed-window counting (`Counter`)

`Counter` provides `get(key)` (returning `0` if the key does not exist), `increment(key, amount = 1, ttl?)`, and `reset(key)`, making it ideal for rate limiting and short-term quota tracking:

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// Sets a 60-second window when the key is first created; subsequent increments do not reset expiration
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error('Too many export requests in this minute');
}
```

- **First-write fixed-window TTL**: `ttl` passed to `increment()` applies only when the key is first created, and subsequent increments do not renew it. `Counter` does not inherit the provider's `defaultTtl`; omitting `ttl` creates a key that never expires.
- **Not for financial ledgers**: `amount` accepts any finite positive, negative, or floating-point number, but `Counter` does not provide database transactions or ledger precision. Never use it for financial accounting.

### High-volume deduplication pre-checks (`BloomFilter`)

`BloomFilter` checks whether an item may already have been seen using very little memory (allowing a small false-positive rate with zero false negatives):

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// Preallocate capacity and error rate during campaign setup (idempotent with identical options; no need to call on every request)
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false guarantees the item has not been seen; true means it may have been seen and still requires a database check
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **Reserve before use, delete when done**: reading or writing before `reserve()`, or calling `reserve()` again with different options, throws an error. `BloomFilter` never expires automatically, so call `delete(campaignId)` explicitly when the campaign ends to reclaim memory.
- **Ready for multi-instance deployments out of the box**: the Enterprise Redis driver runs on standard Redis >= 6.2 with no RedisBloom module required. However, exceeding `capacity` or experiencing Redis key eviction increases the false-positive rate and invalidates the zero-false-negative guarantee.

### Four key development boundaries

1. **`wrap()` only coalesces concurrent loads within one process**: concurrent requests for the same missing key on the same `Cache` instance execute `loader` only once, but separate instances in a multi-instance cluster can still each run `loader` once. Pair with [Concurrency locks](concurrency.md) when strict cross-instance serialization is required.
2. **`undefined` is not cached, while `null` and other falsy values are**: if `wrap()`'s `loader` returns `undefined`, nothing is written to storage (calling `cache.set(key, undefined)` directly throws under Enterprise Redis). `null`, `false`, `0`, and `''` are cached normally. Return and cache `null` explicitly to guard against cache penetration.
3. **TTL precedence and unit constraints**: effective precedence is "per-operation `ttl` > namespace `defaultTtl` > provider config `defaultTtl` > no expiration" (when the `memory` driver configures `maxTtl`, the effective TTL is also capped at `maxTtl`). Configuration fields and `getCache({ defaultTtl })` accept positive millisecond numbers or lowercase duration strings (such as `'500ms'`, `'30s'`, `'5m'`, `'1h'`, `'1d'`). Runtime method `ttl` arguments must be positive finite millisecond numbers (`0`, negative values, `NaN`, and `Infinity` all throw).
4. **Choose among multiple providers explicitly, with no silent fallback**: pass `provider` to `getCache`, `getCounter`, or `getBloomFilter` to select a non-default provider (for instance keeping local hot entries in `provider: 'memory'` while using the default `redis` for cluster-shared state). Unconfigured provider names or unregistered drivers throw immediately instead of silently falling back to memory.

## Production configuration and Enterprise Redis shared cache

### Tuning the local memory provider (config.yml)

The default template's `server/config/caching.ts` preconfigures the `memory` provider (defaults: `default: 'memory'`, `defaultTtl: '5m'`, `maxSize: 2_000`, `useClone: true`) and defines no built-in `CACHING_*` environment variable mappings. Override settings as needed in `config.yml` at the deployment root:

```yaml
# config.yml (at the application root)
caching:
  default: memory
  providers:
    memory:
      driver: memory
      defaultTtl: 10m
      maxTtl: 1h
      maxSize: 5000
      checkInterval: 1m
      useClone: true
```

| Option | Template default | Description |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | Provider-level default TTL for `Cache` (positive milliseconds or duration string) |
| `maxTtl` | None | Maximum allowed TTL cap for `Cache` (positive milliseconds or duration string) |
| `maxSize` | `2000` | Independent LRU entry limit per `Cache` or `Counter` namespace (positive integer) |
| `checkInterval` | None | Background sweep interval for purging expired `Cache` entries (positive milliseconds or duration string) |
| `useClone` | `true` | Deep-clones `Cache` values on read and write so caller mutations cannot corrupt cached data |

### Multi-instance deployments: switching to the Enterprise Redis provider

> [!NOTE]
> The Redis cache provider is supplied by the Enterprise plugin `@nocobase/app-plugin-caching-redis` and requires a standard standalone Redis >= 6.2 server. Community and Professional templates do not include this plugin. The Enterprise template preinstalls it without enabling it; before use, explicitly register `@nocobase/app-plugin-caching-redis/server` in `server/plugins.ts` on every instance.

Step 1: register the plugin in `server/plugins.ts`, preferably first (at least before authentication and any other plugin that relies on shared caching; the default template already registers core `CachingProvider` in `server/app.ts` ahead of plugins, ensuring connections open first in `boot()` and drain before disconnecting in reverse order during `shutdown()`):

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... other plugin imports

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... other plugins
]);

export default serverPlugins;
```

Step 2: configure `driver: redis` in `config.yml` at the deployment root and set `default` to that provider:

```yaml
# config.yml
caching:
  default: redis
  providers:
    memory:
      driver: memory
      defaultTtl: 5m
    redis:
      driver: redis
      keyPrefix: orders-prod
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

> [!WARNING]
> Do not use `${VAR}` placeholders in `config.yml`: YAML configuration does not automatically expand environment variables, and the caching plugin has no built-in implicit `REDIS_PASSWORD` mapping (see [Configuration](configuration.md)). To inject the password from an environment variable, add an explicit `env` mapping with `secret: true` in your application's `server/config/caching.ts`.

```ts
// server/config/caching.ts (add an env mapping on top of the default template config)
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... keep the template's original fields, secret, and defaults
});
```

The `redis` segment in the path must match the provider name in `config.yml`, and `REDIS_PASSWORD` should only be set in environments where that provider is declared (otherwise config merging creates an invalid entry missing `driver` and blocks startup). If Redis ACL is enabled, also set `username` under `connection`.

Five key constraints when using Redis cache in production:

1. **Strict allowlist and connection boundaries**: requires `driver: 'redis'`, a non-empty `keyPrefix`, and `connection.host`. `connection` accepts only `host`, `port` (default `6379`), `db` (default `0`), `username`, and `password`; `connection.url`, TLS, Redis Cluster, Sentinel, and `memory`-only fields are not supported. During `boot()`, the plugin validates and actively connects to **all** `driver: 'redis'` providers in `caching.providers` (even if `default` is still `memory`).
2. **Strict plain-JSON value validation**: values written to `Cache` may only be `null`, booleans, strings, finite numbers (excluding `-0`), dense arrays, and plain objects. `Date`, `Buffer`, `Map` / `Set`, custom class instances, `undefined` property values, function properties, accessors, and circular references all throw immediately. Convert dates and domain objects to plain JSON before caching (for example converting dates to ISO strings).
3. **Hard size and batch caps**: the default `limits` are hard upper bounds: `1 MiB` per value, `4 KiB` per physical key, `1000` items and `8 MiB` per batch operation, and `8 MiB` bitmap with `32` hash functions for Bloom filters. Configured `limits` can only be lowered, never raised. `setMany` is not transactional, so a mid-batch failure does not roll back entries already written.
4. **Fail-fast with no automatic reconnection**: offline queueing, command retries, and automatic reconnection are disabled. Failures throw sanitized errors without leaking credentials or key values, and a fully dropped TCP connection requires restarting the application instance to recover. Never blindly retry a `take()` or `increment()` whose outcome is unknown.
5. **Environment isolation and operational diagnostics**: use a distinct `keyPrefix` per environment (identical across all instances in the same environment, though prefixes are not an access-control boundary). Configure `maxmemory-policy noeviction` on Redis servers holding authentication state or rate-limit counters, and never run `FLUSHDB` / `FLUSHALL`. Call `caching.describe()` to safely read a credential-free sharing summary (modules such as [Authentication](authentication.md) use this to verify `sharing === 'shared'`).

### Custom drivers and unit test isolation

- **Extending with custom cache drivers**: in a custom `ServiceProvider.register()`, call `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` to register an instance-level driver. `createProvider` must be synchronous, and you should explicitly declare `sharing: 'local' | 'shared'` (otherwise `caching.describe()` reports `'unknown'`).
- **Unit test isolation**: in Vitest unit tests, call `createCaching()` from `@nocobase/caching` to create an isolated in-memory instance for the service under test, and clean it up in `afterEach`:

```ts
import { afterEach, expect, it } from 'vitest';
import { createCaching, type Caching } from '@nocobase/caching';

let caching: Caching | undefined;

afterEach(async () => {
  await caching?.dispose();
  caching = undefined;
});

it('uses an isolated in-memory cache', async () => {
  caching = createCaching();
  const cache = caching.getCache({ namespace: 'orders:test' });
  await cache.set('customer:1', { tier: 'gold' });
  expect(await cache.get('customer:1')).toEqual({ tier: 'gold' });
});
```

## Related documentation

- [Concurrency locks](concurrency.md): cross-instance critical section mutual exclusion and synchronous executors
- [Configuration](configuration.md): `server/config/` declarations, explicit environment variable mappings, and secret redaction
- [Authentication](authentication.md): multi-instance authentication state sharing and coordination with `caching.describe()`
- [Data change events](../database/events.md): precise cache invalidation after database transactions commit
- [Deployment](../deployment.md): single-node production setups and Enterprise stateless multi-instance clusters
- [Cluster deployment overview](../../../manual/operations/cluster/overview.md): Enterprise cluster readiness checks and shared infrastructure
- [Service tokens](../../reference/service-tokens.md): quick lookup for core and plugin `ServiceToken` import paths
- [Testing](../testing.md): application test layers, isolated Vitest environments, and integration verification
