---
title: 缓存
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/caching 与 cachingToken：开箱即用的内存缓存、Cache 的 wrap 与 take、Counter 固定窗口计数、BloomFilter 预判，以及 config.yml 与企业版 Redis 共享缓存配置。"
---

当服务端需要缓存高开销查询结果、交换一次性状态令牌、统计固定时间窗口限流，或以极低内存预判海量元素是否已出现时，可以使用 NocoBase 3 内置的缓存服务（`@nocobase/caching` 与 `@nocobase/app-server/caching`）。

默认模板已在 `server/app.ts` 注册 `CachingProvider`（提供单例 `cachingToken`），并在 `server/config/caching.ts` 预置了开箱即用的单进程 `memory` 提供者——**开发阶段无需任何配置，直接解析 `cachingToken` 即可使用**；多实例部署时只需切换配置为共享提供者，业务代码无需改动。

> [!TIP]
> 需要在多实例间串行化临界区（而非仅缓存结果），见 [并发锁](concurrency.md)；需要在业务表写入提交后清理缓存，见 [数据变更事件](../database/events.md) 或 [事务](../database/transactions.md)；排查多实例认证状态共享，见 [认证](authentication.md) 与 [部署](../deployment.md)。

## 选择合适的缓存原语

`@nocobase/caching` 提供三种带命名空间隔离的原语，按业务语义选择对应接口：

| 原语 | 获取方式 | 典型场景 | TTL 行为 |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | 查询结果缓存、热点配置、一次性令牌交换（`take`） | 继承命名空间与提供者 `defaultTtl`，可按单次写入覆盖 |
| `Counter` | `caching.getCounter(...)` | 固定时间窗口限流、重试计数、短时配额统计 | **不继承** `defaultTtl`，仅支持首次创建时的固定窗口 TTL |
| `BloomFilter` | `caching.getBloomFilter(...)` | 大容量去重预判（已领券、已处理 ID、黑名单预筛） | **无自动 TTL**，业务周期结束后需显式 `delete(key)` |

## 快速上手：缓存查询与一次性消费

绝大多数场景直接使用 `Cache`。它提供 `get`、`getMany`、`has`、`set`、`setMany`、`delete`、`deleteMany`、`take` 与 `wrap` 等方法。

### 方式一：自动回源与主动失效（`wrap` + `delete`）

解析 `cachingToken` 并按模块获取命名空间缓存。查询时优先使用 `wrap()`，未命中时自动执行回源并写入缓存，同时合并当前进程内对同一键的并发回源；底层数据变更后调用 `delete()` 主动失效：

```ts
// 在业务服务或路由处理函数中
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// 未命中时执行回源，并复用命名空间默认 TTL（1 分钟）；也可传第 3 参数覆盖单次毫秒 TTL
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// 客户等级更新后主动失效缓存
await pricingCache.delete(`customer:${customerId}`);
```

### 方式二：一次性原子消费（`take`）

处理 OAuth 回调态、一次性授权码或短时凭据交换时，使用 `take()` 原子读取并删除条目，保证同一令牌只能被消费一次：

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// 读取并原子删除；不存在或已被消费时返回 undefined
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **按模块划分命名空间**：推荐使用 `<模块>:<用途>`（如 `orders:pricing`），不可为空白字符串，且建议将同一命名空间的 `getCache()` 调用收敛在单一服务或工厂中（见 [服务与容器](services-and-container.md)），避免多处重复传入不一致的 `defaultTtl`。
- **获取原语的时机**：`cachingToken` 在应用早期即已注册，但企业版 Redis 等外部驱动是在插件 `register()` 阶段才挂入的；获取 `Cache`、`Counter` 或 `BloomFilter` 请放在 `boot()`、容器单例工厂或请求处理期，避免在 `register()` 中先于外部驱动注册前触发查找。

## 按需进阶与避坑要点

### 固定时间窗口计数（`Counter`）

`Counter` 提供 `get(key)`（键不存在时返回 `0`）、`increment(key, amount = 1, ttl?)` 与 `reset(key)`，适合限流与短时配额统计：

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// 首次创建键时写入 60 秒窗口；窗口内后续自增不会重置过期时间
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error('Too many export requests in this minute');
}
```

- **首次 TTL 固定窗口**：`increment()` 的 `ttl` 仅在键首次创建时生效，后续递增不会续期；`Counter` 不继承提供者的 `defaultTtl`，未传 `ttl` 时永不过期。
- **非账本用途**：`amount` 支持任意有限正负数与小数，但不具备数据库事务与账本精度保障，请勿用于财务记账。

### 大容量去重预判（`BloomFilter`）

`BloomFilter` 以极低内存判断元素是否可能已存在（允许极小假阳性，绝无假阴性）：

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// 建议在活动初始化时预分配容量与误判率（相同参数重复调用幂等，无需每次请求都调用）
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false 表示一定未出现；true 表示可能已出现，仍需回查数据库确认
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **先预分配、后使用、用完即删**：未 `reserve()` 直接读写或以不同参数重复 `reserve()` 均会抛错；`BloomFilter` 永不自动过期，活动结束后请显式调用 `delete(campaignId)` 释放空间。
- **多实例开箱可用**：企业版 Redis 驱动基于标准 Redis >= 6.2 实现，无需额外安装 RedisBloom 模块；但若超出 `capacity` 或底层 Redis 发生驱逐，误判率上升且无假阴性假设将失效。

### 开发必知的四条边界

1. **`wrap()` 只合并单进程内的并发回源**：同一 `Cache` 实例同时请求同一缺失键时只执行一次 `loader`；但在多实例集群中，不同实例仍可能各自回源一次。需要跨实例严格串行时请配合 [并发锁](concurrency.md)。
2. **`undefined` 不会被缓存，`null` 与其他假值会被缓存**：`wrap()` 的 `loader` 返回 `undefined` 时不会写入存储（直接调用 `cache.set(key, undefined)` 在企业版 Redis 下会抛错）；`null`、`false`、`0`、`''` 均会正常缓存。防缓存穿透时请显式返回并缓存 `null`。
3. **TTL 优先级与单位约束**：生效顺序为「单次操作 `ttl` > 命名空间 `defaultTtl` > 提供者配置 `defaultTtl` > 永不过期」（`memory` 驱动配置了 `maxTtl` 时还会对最终生效 TTL 封顶）。配置项与 `getCache({ defaultTtl })` 接受正毫秒数或小写时长字符串（如 `'500ms'`、`'30s'`、`'5m'`、`'1h'`、`'1d'`）；运行时方法参数 `ttl` 必须为正有限毫秒数（`0`、负数、`NaN`、`Infinity` 均抛错）。
4. **多提供者按需选择，绝不静默降级**：可在 `getCache`、`getCounter`、`getBloomFilter` 中通过 `provider` 字段指定非默认提供者（例如局部热点保留在 `provider: 'memory'`，全局共享状态使用默认 `redis`）。名称未配置或驱动未注册时直接抛错，不会静默回退到内存。

## 生产配置与企业版 Redis 共享缓存

### 本地内存调优（config.yml）

默认模板的 `server/config/caching.ts` 预置了 `memory` 提供者（默认值：`default: 'memory'`、`defaultTtl: '5m'`、`maxSize: 2_000`、`useClone: true`），且没有内置 `CACHING_*` 环境变量映射。如需调优，在部署根目录的 `config.yml` 中覆盖即可：

```yaml
# config.yml（位于应用根目录）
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

| 配置项 | 模板默认值 | 说明 |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | 提供者级 `Cache` 默认 TTL（毫秒正数或时长字符串） |
| `maxTtl` | 无 | `Cache` 允许的最大 TTL 上限（毫秒正数或时长字符串） |
| `maxSize` | `2000` | 每个 `Cache` 或 `Counter` 命名空间独立的 LRU 条目上限（正整数） |
| `checkInterval` | 无 | `Cache` 后台定期清理过期条目的时间间隔（毫秒正数或时长字符串） |
| `useClone` | `true` | `Cache` 读写时深拷贝缓存值，避免调用方修改对象污染缓存 |

### 多实例部署：切换企业版 Redis 提供者

> [!NOTE]
> Redis 缓存提供者由企业版插件 `@nocobase/app-plugin-caching-redis` 提供，要求普通单节点 Redis >= 6.2。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，使用前须在每个实例的 `server/plugins.ts` 中显式注册 `@nocobase/app-plugin-caching-redis/server`。

第一步，在 `server/plugins.ts` 中注册插件，建议放在最前面（至少先于认证及其他依赖共享缓存的插件；默认模板已在 `server/app.ts` 先于插件注册核心 `CachingProvider`，这样可保证 `boot()` 先建连、`shutdown()` 逆序排空后再断连）：

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... 其他插件导入

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... 其他插件
]);

export default serverPlugins;
```

第二步，在部署根目录的 `config.yml` 中配置 `driver: redis` 并将 `default` 切换为该提供者：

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
> 不要在 `config.yml` 中使用 `${VAR}` 占位符：YAML 配置不会自动展开环境变量，且缓存插件没有内置 `REDIS_PASSWORD` 隐式映射（详见 [配置](configuration.md)）。如需通过环境变量注入密码，请在应用的 `server/config/caching.ts` 中显式补充 `env` 映射并标记 `secret: true`。

```ts
// server/config/caching.ts（在默认模板配置基础上补充 env 映射）
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... 保留模板原有的 fields、secret 与 defaults
});
```

路径中的 `redis` 必须与 `config.yml` 中的提供者名称一致，且仅在已声明该提供者的环境中设置 `REDIS_PASSWORD`（否则配置合并会生成缺少 `driver` 的无效条目并阻断启动）；若启用了 Redis ACL，再在 `connection` 中补充 `username`。

生产环境使用 Redis 缓存的 5 条关键约束：

1. **严格白名单与连接边界**：必填 `driver: 'redis'`、非空 `keyPrefix` 与 `connection.host`；`connection` 仅接受 `host`、`port`（默认 `6379`）、`db`（默认 `0`）、`username`、`password`，不支持 `connection.url`、TLS、Redis Cluster、Sentinel 或 `memory` 专属字段。插件在 `boot()` 会校验并主动连接 `caching.providers` 中**所有** `driver: 'redis'` 提供者（即使 `default` 仍为 `memory`）。
2. **严格纯 JSON 值校验**：写入 `Cache` 的值仅接受 `null`、布尔、字符串、有限数字（不含 `-0`）、稠密数组与普通对象；`Date`、`Buffer`、`Map` / `Set`、自定义类实例、`undefined` 属性值、函数属性、访问器或循环引用都会直接抛错。缓存日期或领域对象前请先转为纯 JSON 对象（例如将日期转为 ISO 字符串）。
3. **体积与批量硬上限**：默认 `limits` 即为硬性上限——单值 `1 MiB`、物理键 `4 KiB`、批量操作 `1000` 条与 `8 MiB`、布隆位图 `8 MiB` 与 `32` 个哈希函数——配置 `limits` 只能调低不能调高。`setMany` 不是事务，中途失败不会回滚此前已成功写入的条目。
4. **快速失败、不自动重连**：禁用离线队列、命令重试与自动重连，故障时抛出脱敏后的错误且不泄露凭据或键值；底层 TCP 连接彻底断开需重启应用实例恢复。切勿对结果未知的 `take()` 或 `increment()` 盲目重试。
5. **环境隔离与运维诊断**：不同环境使用独立 `keyPrefix`（同环境所有实例保持一致，但前缀不是权限隔离机制）；承载认证状态或限流计数的 Redis 须配置 `maxmemory-policy noeviction`，切勿执行 `FLUSHDB` / `FLUSHALL`。调用 `caching.describe()` 可安全读取不含凭据的共享状态摘要（[认证](authentication.md) 等模块即据此判断 `sharing === 'shared'`）。

### 自定义驱动与单测隔离

- **扩展自定义缓存驱动**：在自定义 `ServiceProvider.register()` 中调用 `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` 注册实例级驱动。`createProvider` 必须为同步函数，并请显式声明 `sharing: 'local' | 'shared'`（否则 `caching.describe()` 报告为 `'unknown'`）。
- **单元测试隔离**：在 Vitest 单测中可直接调用 `@nocobase/caching` 的 `createCaching()` 创建独立内存实例传入待测服务，并在 `afterEach` 中清理：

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

## 相关文档

- [并发锁](concurrency.md)：跨实例临界区互斥与同步执行器
- [配置](configuration.md)：`server/config/` 声明、环境变量显式映射与密钥脱敏
- [认证](authentication.md)：多实例认证状态共享与 `caching.describe()` 协同
- [数据变更事件](../database/events.md)：在数据库事务提交后精准失效缓存
- [部署](../deployment.md)：生产单机与企业版多实例无状态集群架构
- [集群部署概览](../../../manual/operations/cluster/overview.md)：企业版多实例集群就绪检查与共享基础设施
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件 `ServiceToken` 导入路径速查
- [测试](../testing.md)：应用测试分层、Vitest 隔离环境与集成验证
