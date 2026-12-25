---
title: 缓存
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/caching、cachingToken 与企业版 @nocobase/app-plugin-caching-redis 使用 Cache、Counter 和 BloomFilter，掌握 wrap 并发合并、首次 TTL、严格 JSON 编解码与快速失败语义。"
---

`@nocobase/caching` 为服务端提供带命名空间隔离的三种缓存原语：`Cache`（键值缓存）、`Counter`（原子计数器）与 `BloomFilter`（布隆过滤器）。应用代码只面向统一接口编程，单机与集群部署只需通过配置切换底层提供者。

## 核心能力与版本分工

| 包名 | 版本与策略 | 职责 |
| --- | --- | --- |
| `@nocobase/caching` | 社区版基础库 | `Caching` 管理器、内置 `memory` 驱动（`sharing: 'local'`）、`Cache` / `Counter` / `BloomFilter` 接口与持续时间解析 |
| `@nocobase/app-server/caching` | 社区版（默认 `server/app.ts` 注册 `CachingProvider`） | 注册单例 `cachingToken`，读取 `caching` 配置并在 `shutdown()` 时自动调用 `dispose()` |
| `@nocobase/app-plugin-caching-redis` | **企业版**（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`） | 注册跨进程共享驱动 `driver: 'redis'`（`sharing: 'shared'`），附带容量上限、Lua 原子计数与纯 Lua 布隆过滤器 |

## 接入与配置

### 默认内存提供者与 TTL 语法

默认模板通过 `server/config/caching.ts` 配置默认提供者 `memory`：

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

- **内存驱动可配置项**：`defaultTtl`、`maxTtl`、`maxSize`（每个 `Cache` 或 `Counter` 命名空间独立上限，默认 `2000`）、`checkInterval` 与 `useClone`（默认 `true`，读写深拷贝以避免调用方误改缓存对象）。
- **持续时间格式**：配置中的 `defaultTtl`、`maxTtl`、`checkInterval` 既支持正整数毫秒，也支持带单位的字符串（`ms`、`s`、`m`、`h`、`d`，如 `'500ms'`、`'30s'`、`'5m'`、`'1h'`、`'1d'`）；但运行时调用 `set()`、`wrap()`、`increment()` 传入的 `ttl` 参数必须是**毫秒正整数**。

### 运行时选项约束与诊断摘要

从 `@nocobase/app-server/caching` 解析 `cachingToken` 后，按命名空间获取实例：

```ts
import { cachingToken } from '@nocobase/app-server/caching';

const caching = container.resolve(cachingToken);
const productCache = caching.getCache({
  namespace: 'catalog:products',
  defaultTtl: 60_000,
});
```

调用时需注意两项运行时约束：

- **运行时选项冲突校验**：向 `getCache`、`getCounter`、`getBloomFilter` 传入额外驱动选项时，如果与静态配置或已初始化的同提供者选项不一致，框架会直接抛出错误。
- **命名空间 `defaultTtl` 行为差异**：`memory` 驱动对同一命名空间以不同的 `defaultTtl` 重复调用 `getCache()` 会抛错；企业版 `redis` 驱动则会直接复用首次创建的 `RedisCache` 实例，不再校验后续传入的 `defaultTtl`。建议将每个命名空间的构造封装在单一服务工厂中。
- **安全诊断**：`caching.describe()` 返回提供者列表、驱动名、`sharing`（`'local' | 'shared'`）、注册状态及各提供者非默认命名空间采样（上限 20 条），不暴露连接选项或凭据。

## 使用 Cache、Counter 与 BloomFilter

### Cache 基本操作、take 与 wrap 并发合并

`Cache` 提供 `get`、`getMany`、`has`、`set`、`setMany`、`delete`、`deleteMany`、`take` 与 `wrap`：

```ts
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: 30_000,
});

// 未命中时加载并写入缓存，同时合并当前进程内的并发回源
const quote = await pricingCache.wrap(
  `customer:${customerId}`,
  () => pricingService.loadTier(customerId),
  60_000,
);

// 原子读取并删除（适合一次性状态令牌或短时凭据交换）
const oneTimePayload = await pricingCache.take<{ orderId: string }>(tokenKey);
```

使用 `wrap()` 须牢记两条语义：

1. **仅进程内合并（in-process coalescing）**：同一进程内并发访问同一缺失键时只执行一次 `loader`；在多实例集群中，不同实例仍可能各自回源一次，必要时需配合 [并发锁](concurrency.md)。
2. **`undefined` 不会被缓存**：如果 `loader` 返回 `undefined`，该结果不会写入底层缓存，后续请求仍会触发 `loader`；若需缓存空结果以防穿透，请显式存入 `null` 或哨兵对象。

### Counter 原子计数与首次 TTL 语义

`Counter` 提供 `get(key)`、`increment(key, amount = 1, ttl?)` 与 `reset(key)`，适用于接口限流窗口、重试计数或短时配额统计：

```ts
const rateCounter = caching.getCounter({ namespace: 'orders:export-limit' });

// 首次创建键时写入 60 秒窗口；窗口内后续自增不会重置过期时间
const current = await rateCounter.increment(`user:${userId}`, 1, 60_000);
if (current > 10) {
  throw new Error('Too many export requests in this minute');
}
```

**首次 TTL 语义**：`increment()` 传入的 `ttl` **仅在键首次创建时生效**（内存与 Redis Lua 脚本均保持一致），后续递增不会续期，天然构成固定时间窗口计数。

### BloomFilter 预分配与去重

`BloomFilter` 适合低内存占用的快速存在性预判（允许极小假阳性，绝无假阴性）：

```ts
const seenCoupons = caching.getBloomFilter({ namespace: 'orders:coupons' });

// 必须先 reserve() 预分配容量与误判率，才能调用 add/has
await seenCoupons.reserve('campaign-2026', {
  capacity: 100_000,
  errorRate: 0.001,
});

await seenCoupons.add('campaign-2026', couponCode);
const maybeUsed = await seenCoupons.has('campaign-2026', couponCode);
```

- **必须先 `reserve()`**：未预分配直接调用 `add`、`addMany` 或 `has` 会抛错；对同一键以不同的 `capacity` 或 `errorRate` 重复 `reserve()` 也会抛错。
- **无自动 TTL 与淘汰**：布隆过滤器不会自动过期，业务周期结束后需显式调用 `delete(key)` 释放空间。
- **无需 RedisBloom 模块**：企业版 Redis 驱动采用标准 Redis 字符串位操作（`SETBIT` / `GETBIT`）加纯 Lua 双重 SHA-256 哈希实现，普通 Redis 实例开箱即用。

## 企业版 Redis 缓存提供者

### 插件注册、连接校验与容量上限

多实例共享缓存使用企业版插件 `@nocobase/app-plugin-caching-redis`（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`）。在 `server/plugins.ts` 中注册并在 `config/config.yaml` 中配置：

```ts
// server/plugins.ts
import cachingRedisPlugin from '@nocobase/app-plugin-caching-redis/server';

export default [
  // ...其他插件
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

配置采用**严格校验**，任何未知字段都会直接报错：

- **必填项**：`driver: 'redis'`、非空 `keyPrefix` 与 `connection.host`。
- **连接字段注意**：`connection` 仅接受 `host`、`port`（默认 `6379`）、`db`（默认 `0`）、`username` 与 `password`；**不支持 `connection.url`**（虽然默认模板的脱敏清单中保留了该路径，但 Redis 插件校验器会拒绝 `url` 字段）。
- **超时与体积上限**：`connectTimeoutMs`（默认 `2000`，上限 `300000`）、`commandTimeoutMs`（默认 `5000`，上限 `300000`）、`shutdownTimeoutMs`（默认 `30000`，上限 `300000`）；内置保护上限包括 `maxValueBytes`（1 MiB）、`maxKeyBytes`（4096 字节）、`maxBatchItems`（1000）、`maxBatchBytes`（8 MiB）、`maxReadBytes`（8 MiB）、`readChunkSize`（8）、`maxBloomBytes`（8 MiB）与 `maxBloomHashes`（32）。
- **启动期主动连接**：插件在 `boot()` 阶段即主动连接所有已声明的 `driver: 'redis'` 提供者，配置错误会在启动时立即暴露。

### 严格 JSON 编解码与快速失败语义

企业版 Redis 提供者在序列化与故障处理上有两项重要约束：

1. **严格 JSON 编解码**：写入值会先经严格校验——拒绝 `undefined`、`-0`、`NaN`、`Infinity`、`Date` 或自定义类实例、稀疏数组、嵌套深度超过 `100` 层以及编码后超出 `maxValueBytes` 的载荷。需要缓存日期或领域对象时，应先显式转换为 ISO 字符串与纯 JSON 对象。
2. **快速失败、不静默重放**：底层 `ioredis` 强制关闭离线队列与自动重发（`enableOfflineQueue: false`、`maxRetriesPerRequest: 0`、`retryStrategy: () => null`、`autoResendUnfulfilledCommands: false`）。Redis 异常时会立即抛出脱敏后的错误（提示变更结果可能未知），避免写操作在网络抖动后被盲目重放或拖垮请求线程池。

## 自定义驱动与验证测试

如需接入其他缓存后端，可通过 `caching.registerDriver(driver)` 注册自定义 `CacheProviderDriver`。注意 `driver.createProvider` **必须是同步函数**（传入 `async` 函数会被校验器拒绝），并建议声明 `sharing: 'local' | 'shared'` 以供诊断与集群检查识别。

单元测试可直接构造内存 `Caching` 实例或从测试应用解析 `cachingToken`，覆盖 `wrap()` 合并、`undefined` 不缓存、`Counter` 首次 TTL 与 `BloomFilter` 预分配边界：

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
