---
title: Cache
metaDescription: "Use Cache, Counter, and BloomFilter in NocoBase 3 with @nocobase/caching, cachingToken, and Enterprise @nocobase/app-plugin-caching-redis, covering in-process wrap coalescing, first-write TTLs, strict JSON encoding, and fail-fast semantics."
---

`@nocobase/caching` exposes three namespaced server primitives—`Cache` (key-value store), `Counter` (atomic counters), and `BloomFilter` (probabilistic membership)—behind a single interface so single-instance and multi-instance deployments differ only by configuration.

## Core capabilities and edition split

| Package | Edition and policy | Responsibility |
| --- | --- | --- |
| `@nocobase/caching` | Community library | `Caching` manager, built-in `memory` driver (`sharing: 'local'`), `Cache` / `Counter` / `BloomFilter` interfaces, and duration parsing |
| `@nocobase/app-server/caching` | Community (`CachingProvider` registered in `server/app.ts`) | Registers singleton `cachingToken` from `caching` config and calls `dispose()` during `shutdown()` |
| `@nocobase/app-plugin-caching-redis` | **Enterprise** (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`) | Registers shared `driver: 'redis'` (`sharing: 'shared'`) with size limits, Lua atomic counters, and pure-Lua Bloom filters |

## Setup and configuration

### Default memory provider and TTL syntax

The default template defines the built-in `memory` provider in `server/config/caching.ts`:

```ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

const caching: AppConfigFactory<CachingConfig> = defineAppConfig({
  fields: {
    default: { references: 'caching.providers' },
    'providers.*.maxSize': { type: 'number' },
    'providers.*.useClone': { type: 'boolean' },
  },
  secret: ['providers.*.connection.password', 'providers.*.connection.url'],
  defaults: {
    default: 'memory',
    providers: {
      memory: {
        driver: 'memory',
        defaultTtl: '5m',
        maxSize: 2_000,
        useClone: true,
      },
    },
  },
});

export default caching;
```

- **Memory provider options**: `defaultTtl`, `maxTtl`, `maxSize` (per `Cache` or `Counter` namespace, default `2000`), `checkInterval`, and `useClone` (default `true`, cloning values on read/write to prevent accidental shared mutations).
- **Duration syntax**: config fields `defaultTtl`, `maxTtl`, and `checkInterval` accept either positive millisecond numbers or unit strings (`ms`, `s`, `m`, `h`, `d`, such as `'500ms'`, `'30s'`, `'5m'`, `'1h'`, `'1d'`). Runtime `ttl` arguments passed to `set()`, `wrap()`, and `increment()` must be **millisecond numbers**.

### Runtime option constraints and diagnostics

Resolve `cachingToken` from `@nocobase/app-server/caching` and obtain namespaced handles:

```ts
import { cachingToken } from '@nocobase/app-server/caching';

const caching = container.resolve(cachingToken);
const productCache = caching.getCache({
  namespace: 'catalog:products',
  defaultTtl: 60_000,
});
```

Keep two runtime rules in mind:

- **Runtime option conflicts**: passing extra driver options to `getCache`, `getCounter`, or `getBloomFilter` that disagree with static config or an already-initialized provider throws immediately.
- **Namespace `defaultTtl` difference across drivers**: the `memory` driver throws if `getCache()` is called twice for the same namespace with a different `defaultTtl`, whereas the Enterprise `redis` driver returns the first `RedisCache` instance without rechecking `defaultTtl`. Encapsulate each namespace behind one factory.
- **Safe diagnostics**: `caching.describe()` returns provider names, driver types, `sharing` (`'local' | 'shared'`), registration status, and up to 20 non-default namespace bindings per provider without exposing credentials or connection options.

## Using Cache, Counter, and BloomFilter

### Cache operations, take, and wrap coalescing

`Cache` exposes `get`, `getMany`, `has`, `set`, `setMany`, `delete`, `deleteMany`, `take`, and `wrap`:

```ts
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: 30_000,
});

// Loads and caches on miss while coalescing concurrent loads inside this process
const quote = await pricingCache.wrap(
  `customer:${customerId}`,
  () => pricingService.loadTier(customerId),
  60_000,
);

// Atomically reads and removes a one-time entry
const oneTimePayload = await pricingCache.take<{ orderId: string }>(tokenKey);
```

Two key `wrap()` rules:

1. **In-process coalescing only**: concurrent misses on the same key share one `loader` call within the same Node.js process, but separate cluster instances do not deduplicate each other—pair with [Concurrency locks](concurrency.md) when cluster-wide single-flight is required.
2. **`undefined` is not cached**: returning `undefined` from `loader` bypasses caching so subsequent lookups run `loader` again. Store `null` or an explicit sentinel object when caching negative lookups.

### Counter atomic increments and first-write TTL

`Counter` provides `get(key)`, `increment(key, amount = 1, ttl?)`, and `reset(key)` for fixed-window rate limits, retry counts, and short-lived quotas:

```ts
const rateCounter = caching.getCounter({ namespace: 'orders:export-limit' });

// Applies the 60s TTL only when the key is created; subsequent increments keep the window
const current = await rateCounter.increment(`user:${userId}`, 1, 60_000);
if (current > 10) {
  throw new Error('Too many export requests in this minute');
}
```

**First-write TTL**: `ttl` passed to `increment()` applies **only when the counter key is first created** (consistent across both `memory` and the Redis Lua script), creating a fixed expiry window rather than a sliding one.

### BloomFilter reservation and deduplication

`BloomFilter` provides compact probabilistic membership checks (bounded false positives, zero false negatives):

```ts
const seenCoupons = caching.getBloomFilter({ namespace: 'orders:coupons' });

// Always call reserve() before add/has
await seenCoupons.reserve('campaign-2026', {
  capacity: 100_000,
  errorRate: 0.001,
});

await seenCoupons.add('campaign-2026', couponCode);
const maybeUsed = await seenCoupons.has('campaign-2026', couponCode);
```

- **Reserve before use**: calling `add`, `addMany`, or `has` before `reserve()` throws, and re-reserving the same key with different `capacity` or `errorRate` also throws.
- **No TTL or eviction**: Bloom filters stay until explicitly removed with `delete(key)`.
- **No RedisBloom module required**: the Enterprise Redis driver implements Bloom filters using standard Redis string bit operations (`SETBIT` / `GETBIT`) and pure Lua double SHA-256 hashing.

## Enterprise Redis cache provider

### Plugin registration, connection validation, and limits

Use the Enterprise plugin `@nocobase/app-plugin-caching-redis` (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`) for cross-instance caching. Register it in `server/plugins.ts` and configure `config/config.yaml`:

```ts
// server/plugins.ts
import cachingRedisPlugin from '@nocobase/app-plugin-caching-redis/server';

export default [
  // ...other plugins
  cachingRedisPlugin,
];
```

```yaml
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
        username: default
        password: ${REDIS_PASSWORD}
      limits:
        maxValueBytes: 1048576
        maxKeyBytes: 4096
        maxBatchItems: 1000
        maxBatchBytes: 8388608
```

Validation is strict—unknown keys throw at startup:

- **Required fields**: `driver: 'redis'`, non-empty `keyPrefix`, and `connection.host`.
- **Connection fields**: `connection` accepts only `host`, `port` (default `6379`), `db` (default `0`), `username`, and `password`. **`connection.url` is rejected** by the Redis validator even though the default template marks it as a secret path.
- **Timeouts and limits**: `connectTimeoutMs` (default `2000`, max `300000`), `commandTimeoutMs` (default `5000`, max `300000`), `shutdownTimeoutMs` (default `30000`, max `300000`); default safety caps include `maxValueBytes` (1 MiB), `maxKeyBytes` (4096), `maxBatchItems` (1000), `maxBatchBytes` (8 MiB), `maxReadBytes` (8 MiB), `readChunkSize` (8), `maxBloomBytes` (8 MiB), and `maxBloomHashes` (32).
- **Eager boot connection**: the plugin connects to every configured `driver: 'redis'` provider during `boot()` so misconfigurations fail early.

### Strict JSON codec and fail-fast semantics

Two behavioral guarantees distinguish the Enterprise Redis driver:

1. **Strict JSON codec**: payloads are validated before serialization—rejecting `undefined`, `-0`, `NaN`, `Infinity`, `Date` or class instances, sparse arrays, nesting deeper than `100` levels, and values exceeding `maxValueBytes`. Convert dates and domain models to plain JSON explicitly.
2. **Fail-fast without replay**: `ioredis` runs with `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `retryStrategy: () => null`, and `autoResendUnfulfilledCommands: false`. Outages fail fast with sanitized errors indicating a mutation result may be unknown rather than queueing or replaying writes unpredictably.

## Custom drivers and testing

Register custom backends via `caching.registerDriver(driver)`. `driver.createProvider` **must be synchronous** (async functions are rejected), and setting `sharing: 'local' | 'shared'` lets diagnostics and cluster checks classify the backend accurately.

Test cache behavior directly against an in-memory `Caching` instance or by resolving `cachingToken`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { Caching } from '@nocobase/caching';

describe('pricing cache semantics', () => {
  it('coalesces concurrent wrap calls and skips caching undefined', async () => {
    const caching = new Caching({
      default: 'memory',
      providers: { memory: { driver: 'memory', defaultTtl: '1m' } },
    });
    const cache = caching.getCache({ namespace: 'orders:test' });

    const loader = vi.fn(async () => ({ tier: 'gold' }));
    const [a, b] = await Promise.all([
      cache.wrap('c-1', loader),
      cache.wrap('c-1', loader),
    ]);
    expect(a).toEqual({ tier: 'gold' });
    expect(b).toEqual({ tier: 'gold' });
    expect(loader).toHaveBeenCalledTimes(1);

    const missLoader = vi.fn(async () => undefined);
    await cache.wrap('c-missing', missLoader);
    await cache.wrap('c-missing', missLoader);
    expect(missLoader).toHaveBeenCalledTimes(2);

    await caching.dispose();
  });
});
```
