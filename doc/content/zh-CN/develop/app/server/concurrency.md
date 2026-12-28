---
title: 并发锁
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/concurrency 与 concurrencyServiceToken：开箱即用的同步执行器、超时跳过与手动租约、高基数资源名避坑，以及 config.yml 与企业版 Redis 分布式锁配置。"
---

当多个请求或后台任务可能同时操作同一业务资源（例如商户对账结算、外部支付网关幂等同步或发件箱中继抢占）时，需要把针对同一资源名的临界区串行化。

NocoBase 3 默认模板已在 `server/plugins.ts` 预装启用 `@nocobase/app-plugin-concurrency/server`，并在 `server/config/concurrency.ts` 预置了单进程 `mutex` 后端——**开发阶段无需任何配置，直接解析 `concurrencyServiceToken` 即可使用**。

> [!TIP]
> 并发锁只负责协调应用层临界区互斥，不能替代数据库事务与唯一约束，也不提供限流或信号量。需要数据库原子一致性与乐观锁，见 [事务](../database/transactions.md)；需要异步削峰或跨实例全局限速，见 [队列](queues.md)；需要与数据库事务原子一致的事件投递，见 [消息代理](message-broker.md)。

## 什么时候用并发锁

| 机制 | 解决什么问题 | 典型场景 |
| --- | --- | --- |
| [事务](../database/transactions.md) 与唯一约束 / 乐观锁 | 保证数据库多表写入的原子性与最终一致性 | 扣减余额、订单状态流转、防唯一键冲突 |
| **并发锁（本文）** | 将针对同一逻辑资源名的应用层临界区串行化 | 外部接口幂等同步、商户对账、单实例定时中继抢占 |
| [缓存](cache.md) `wrap()` | 合并同一进程内对同一缺失缓存键的并发回源计算 | 热点字典与配置查询防击穿 |
| [队列](queues.md) / [后台任务](jobs.md) | 异步削峰、重试、延迟投递与跨实例全局限速 | 批量导出、异步通知、受限速保护的外部 API 调用 |

## 快速上手：用同步执行器串行化临界区

绝大多数场景优先使用 `manager.createSynchronous(name, options?)`，由框架自动加锁并在回调结束后释放，避免漏写 `try / finally` 造成锁泄漏。

### 方式一：等待获锁并自动释放（`run`）

在路由处理函数或业务服务方法中，解析 `concurrencyServiceToken`，获取默认管理器并执行临界区：

```ts
// 在路由处理函数或业务服务方法中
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

### 方式二：带超时或非阻塞跳过（`tryRun`，接口推荐）

`executor.run()` 没有默认等待上限，面对外部 HTTP 请求时建议使用 `executor.tryRun(fn, timeoutMs, { signal? })` 控制等待时间，避免请求无限堆积：

```ts
// 最多等待 500ms；超时未获锁时跳过执行
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- 省略 `timeoutMs` 或传入 `0` 表示**单次非阻塞尝试**（已有持锁方时立刻返回 `{ acquired: false }`），适合后台中继或定时巡检抢占；传入正整数（`1..2147483647` ms）则在超时窗口内等待。

> [!IMPORTANT]
> **生命周期调用时机**：在 `ServiceProvider.register()` / `boot()` 或路由工厂顶层提前 `resolve(concurrencyServiceToken)` 是安全的；但 **`concurrency.getManager()` 必须在应用 `start()` 之后调用**（HTTP 请求处理函数、后台任务执行时或 `ServiceProvider.ready()` 中），提前调用会抛出 `ConcurrentAcquireError`。

## 按需进阶与避坑要点

### 手动管理租约（`createLock`）

仅当锁的持有跨越多段条件逻辑、或需根据中间状态提前释放时，再改用 `manager.createLock(name, options?)`，并始终在 `try / finally` 中释放租约：

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // 非阻塞尝试；未获锁返回 undefined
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

同一命名空间下，`createLock` 与 `createSynchronous` 对相同的资源名 `name` 竞争同一把锁。

### 开发必知的四条边界

1. **禁止用无界高基数字符串做资源名**：内置单进程 `mutex` 会把每个用过的 `name` 保存在内存 `Map` 中直到应用停机。切勿把一次性 UUID、时间戳或请求流水号拼进锁名（如 `order:req:${uuid}`），应使用租户、商户、模块或固定分片等有界稳定键。
2. **`ttl` 是可续期租约生命周期，不是业务执行超时**：优先级为 `options.ttl` > 后端配置 `ttl` > 默认 `10000` ms。本地 `mutex` 后端仅校验后忽略 `ttl`；企业版 Redis 后端在持锁期间会自动续期，续期失败会记录告警但不会强行中断正在执行的业务回调。
3. **`AbortSignal` 只取消等待阶段，故障绝不伪装成未获锁**：传入 `{ signal }` 中止等待时抛出 `ConcurrentAbortError`，不会影响同资源下的其他排队者，也不会自动释放已进入临界区的租约。Redis 断连、超时或服务未启动等底层故障会直接抛错，不会返回 `{ acquired: false }` 或 `undefined`。
4. **标准错误类速查（均从 `@nocobase/concurrency` 导出）**：

| 错误类 | 常见触发场景 |
| --- | --- |
| `ConcurrentConfigurationError` | 配置结构或选项非法、`getManager(name)` 名称不存在、重复本地命名空间或未注册适配器 |
| `ConcurrentAcquireError` | 服务未完成 `start()` 即调用 `getManager()`、底层 Redis 通信异常或命令超时 |
| `ConcurrentAbortError` | 等待期间 `AbortSignal` 触发，或服务进入 `shutdown()` / 关闭后继续获取管理器或加锁 |
| `ConcurrentReleaseError` | 手动 `lease.release()` 底层释放失败（可在同一 `lease` 上重试） |
| `ConcurrentCloseError` | 停机清理底层连接或锁资源时关闭失败 |

## 生产配置与企业版 Redis 分布式锁

### 本地调优与多命名空间（config.yml）

默认模板的 `server/config/concurrency.ts` 通过 `defineConcurrencyConfig()` 预置了单进程 `memory` 后端（`adapter: mutex`），并支持通过环境变量 **`CONCURRENCY_DEFAULT`** 覆盖默认后端。根节点严格只允许 `default` 与 `backends`：

```yaml
# config.yml（位于应用根目录）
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

- `namespace` 省略时默认等于应用名；同一应用内定义多个本地 `mutex` 后端时，**必须指定不同的 `namespace`**，且 `adapter: mutex` 禁止配置 `connection`。
- `getManager(name)` 做严格名称查找，传入不存在的名称或 `'default'` 会直接抛错，不静默回退。运行时热切换 `concurrency.default` 仅影响此后无参调用 `getManager()` 的新查找（须指向启动时已声明的后端）；修改 `connection`、`namespace` 或 `ttl` 均需重启生效。
- 单进程 `mutex` 仅在单个 Node.js 进程内有效（非开发环境首次初始化会打印告警）。

### 多实例部署：切换企业版 Redis 后端

> [!NOTE]
> Redis 分布式锁后端由企业版插件 `@nocobase/app-plugin-concurrency-redis` 提供。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，使用前须在每个实例的 `server/plugins.ts` 中显式注册，且**必须位于 `@nocobase/app-plugin-concurrency/server` 之后**。

第一步，在 `server/plugins.ts` 中注册插件：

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
  // ...其他插件
  concurrencyRedis,
]);

export default serverPlugins;
```

第二步，在应用根目录的 `config.yml` 中配置 `adapter: redis` 并设为默认（YAML 字符串为字面量，不会自动展开 `${...}`；密码与证书请通过受限文件权限、配置存储或显式环境变量映射注入）：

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

生产环境使用 Redis 分布式锁的 4 条关键约束：

- **独占单机连接，快速失败**：每个启用的 Redis 后端独占一条单机连接，禁用离线队列与自动重连；未注册适配器时直接报错，绝不静默降级为本地 `mutex`。**不支持 Redis Cluster、Sentinel 或 `url` 连接串**。
- **连接字段严格校验**：仅接受 `host`（默认 `'127.0.0.1'`）、`port`（默认 `6379`）、`db`（默认 `0`）、`username`、`password`、`connectTimeout` / `commandTimeout`（默认 `1000` ms）及 `tls`（`true` 或 `{ servername?, ca?, cert?, key? }`，证书字段自动脱敏且强制校验证书）。
- **多应用隔离**：同一 Redis `db` 下共享相同 `namespace` 的配置会竞争同一把锁，多应用共用 Redis 时请分配不同的 `namespace`；调用 `concurrency.describe?.()` 可读取不含凭据的后端状态摘要。
- **不提供 Fencing Token**：若节点发生长时间停顿或网络分区导致租约失效，下游存储不会自动拒绝过期持锁方的延迟写入，因此写路径仍需保持幂等或数据库版本校验。

### 停机顺序与自定义后端

- **先停业务再停锁**：应用停机时，`ConcurrencyService.shutdown()` 会立即拒绝新加锁、释放已确认租约并断开连接，不会等待正在执行的回调结束；因此依赖并发锁的定时或中继循环须先于并发锁停止。
- **扩展自定义锁后端**：如需对接其他分布式锁存储，可在 `ServiceProvider.register()` 中调用 `concurrency.registerImplementation(adapter, implementation)` 注册自定义实现。

## 相关文档

- [事务](../database/transactions.md)：数据库事务边界、唯一约束与乐观锁
- [消息代理](message-broker.md)：基于并发锁抢占的多实例发件箱中继
- [缓存](cache.md)：进程内并发回源合并与企业版共享 Redis 缓存
- [配置](configuration.md)：配置文件、密钥脱敏与环境变量映射
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [集群部署概览](../../../manual/operations/cluster/overview.md)：企业版多实例集群就绪检查与共享基础设施
