---
title: 并发锁
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/concurrency、@nocobase/app-plugin-concurrency 与企业版 Redis 插件使用互斥锁与同步执行器，掌握 ready 生命周期约束、TTL 续期语义与优雅关闭顺序。"
---

`@nocobase/concurrency` 提供统一的并发互斥抽象（`Lock` 与 `SynchronousExecutor`），用于将针对同一业务资源名的并发临界区串行化，避免重复扣减、并发中继或共享外部资源竞争。

## 适用场景与边界

并发锁体系由三层组成：

| 包名 | 版本与策略 | 职责 |
| --- | --- | --- |
| `@nocobase/concurrency` | 社区版基础库 | 定义 `ConcurrentManager`、`Lock`、`Lease`、`SynchronousExecutor` 与标准错误类型 |
| `@nocobase/app-plugin-concurrency` | 社区版（`pluginPolicy: "preinstall-and-enable"`，默认模板首位注册） | 注册 `concurrencyServiceToken`、内置进程内 `mutex` 后端、配置校验与后端生命周期管理 |
| `@nocobase/app-plugin-concurrency-redis` | **企业版**（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`） | 基于 `redis-semaphore` 与独立 `ioredis` 的跨进程单机 Redis 锁后端（`adapter: 'redis'`） |

使用前需明确两项工程边界：

- **不是数据库事务或隔离级别替代品**：并发锁用于协调应用层临界区（例如发件箱中继 `message-broker:outbox`、外部支付网关幂等调用、单单据并发计算）；数据一致性仍须配合数据库事务、唯一索引或乐观锁。
- **不提供 Fencing Token 协议**：企业版 Redis 锁支持租约自动续期，但若进程因长 GC 停顿或网络分区丢失租约，下游存储不会自动拒绝过期持锁方的写入，因此写路径仍需保持幂等或版本校验。

## 接入与配置

### 默认模板配置与 CONCURRENCY_DEFAULT

默认应用模板已将 `@nocobase/app-plugin-concurrency/server` 注册在 `server/plugins.ts` 首位，并在 `server/config/concurrency.ts` 中通过 `defineConcurrencyConfig()`（来自 `@nocobase/app-plugin-concurrency/config`）声明配置模式与动态更新规则：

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

未做任何自定义配置时，服务默认采用如下配置：

```yaml
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
```

可以通过环境变量 **`CONCURRENCY_DEFAULT`** 覆盖默认后端名（例如在多实例环境中指定为已配置的 `redis` 后端名）。

### 在线切换默认后端与严格校验规则

并发锁配置的校验非常严格，任何非法结构都会在启动或保存配置时直接拒绝：

- **严格根键**：`concurrency` 根节点只允许包含 `default` 和 `backends`。
- **后端名称规则**：每个后端键必须匹配 `/^[A-Za-z][A-Za-z0-9_-]*$/u`，且禁止使用保留字 `'default'` 作为选择器键名。
- **`ttl` 范围**：必须是 `1` 到 `2147483647` 之间的正整数（毫秒）。
- **`mutex` 专属约束**：`adapter: 'mutex'` 禁止声明 `connection` 字段；同一应用中若配置了多个启用的 `mutex` 后端，它们不能共享相同的 `namespace`。
- **在线切换边界（`apply: { '*': 'restart', default: 'live' }`）**：运行时可以热切换 `concurrency.default`，但目标后端必须是**应用启动时已在 `backends` 快照中声明的后端**；切换只影响之后调用 `getManager()` 获取的新管理器，已持有的旧管理器仍留在原后端域内。修改任何后端的具体参数（如连接信息或 `ttl`）必须重启应用生效。

## 获取锁与同步执行器

### 在 ready 或运行时获取管理器

**关键生命周期约束**：`ConcurrencyServiceProvider` 在 **`start()`** 阶段才初始化默认后端。因此，在插件或服务提供者的 `register()` 或 `boot()` 阶段调用 `concurrency.getManager()` 会直接抛出 `ConcurrentAcquireError('Concurrency service is not started.')`。

请始终在 **`ready()`** 钩子、HTTP 路由处理器或后台任务执行时获取 `ConcurrentManager`：

```ts
import type { ServiceProvider } from '@nocobase/service-provider';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import type { ConcurrentManager } from '@nocobase/concurrency';

export class OrderSettlementProvider implements ServiceProvider {
  private manager!: ConcurrentManager;

  public async ready(container: { resolve: <T>(token: symbol) => T }): Promise<void> {
    const concurrency = container.resolve(concurrencyServiceToken);
    // 省略参数获取默认后端；传入名称时为严格查找，不存在直接抛 ConcurrentConfigurationError
    this.manager = await concurrency.getManager();
  }
}
```

`getManager(name)` 采用严格语义：传入未在 `concurrency.backends` 中声明的名称会立即抛出 `ConcurrentConfigurationError`，不会静默回退到默认后端。

### 使用 SynchronousExecutor 自动释放

绝大多数业务临界区推荐使用 `manager.createSynchronous(name, options)`，它自动保证锁的获取与释放，避免漏写 `finally` 导致死锁或租约残留：

```ts
const executor = await this.manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

// 阻塞等待直到获取锁，执行完毕自动释放
const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});

// 尝试在 500ms 内获取锁；超时未获锁返回 { acquired: false }
const result = await executor.tryRun(
  async () => syncMerchantSettlement(merchantId),
  500,
);
if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, value: result.value };
```

`run()` 与 `tryRun()` 若在临界区执行结束后的 `lease.release()` 阶段遇到异常，会记录错误日志，而**不会覆盖**业务 `runner` 已正常返回的 `value` 或业务本身抛出的异常。

### 使用 Lock 手动管理租约

当锁的持有跨越多段逻辑、或需要根据中间状态决定是否提前释放时，使用 `manager.createLock(name, options)` 手动操作 `Lease`，并始终在 `try / finally` 中调用 `lease.release()`：

```ts
const lock = await this.manager.createLock('orders:outbox:relay', {
  ttl: 10_000,
});

const lease = await lock.tryLock(0);
if (!lease) {
  return; // 已有其他实例在执行本轮中继
}

try {
  await relayPendingOutboxBatch();
} finally {
  await lease.release();
}
```

对同一个 `name`，无论通过 `createLock` 还是 `createSynchronous` 创建、也不管传入的 `ttl` 是否相同，在同一后端命名空间内都会相互竞争同一把锁。

## 等待超时、取消信号与 TTL 语义

### lock、tryLock 与 AbortSignal 边界

- **`tryLock(0)` 或省略 `timeoutMs`**：执行单次非阻塞尝试，未能立即获锁时返回 `undefined`（`tryRun` 返回 `{ acquired: false }`）。
- **正整数 `timeoutMs`（`1..2147483647`）**：在超时窗口内等待获锁，窗口届满仍未获锁返回 `undefined` 或 `{ acquired: false }`。
- **故障不伪装为未获锁**：底层网络中断、Redis 拒绝连接或命令异常会直接抛出 `ConcurrentAcquireError`，不会返回 `undefined`。
- **`AbortSignal` 仅取消等待阶段**：通过 `{ signal }` 传入的取消信号只负责中止尚未获锁的等待队列，中止时抛出 `ConcurrentAbortError`（若底层在中止瞬间正好成功授锁，封装层会自动立即释放该租约）。一旦锁已成功获取并进入业务临界区，信号不会中断已在运行的 `Lease` 或 `runner`，业务代码需自行检查 `signal.aborted`。

### TTL 续期语义与错误类型

`options.ttl` 表示**可续期租约的生命周期（毫秒）**，而不是业务代码的执行超时时间：

- **本地 `mutex` 后端**：校验 `ttl` 为合法正整数后**直接忽略**，锁在进程内一直持有到 `release()`。
- **企业版 `redis` 后端**：将 `ttl` 映射为 `redis-semaphore` 的 `lockTimeout`（默认 `10000` ms），并在 `Lock` 与 `SynchronousExecutor` 持有期间自动周期性续期。若因网络抖动或长停顿导致租约续期失败，插件会通过 `onLockLost` 记录告警日志。

所有标准错误类均从 `@nocobase/concurrency` 导出：

| 错误类 | 常见触发场景 |
| --- | --- |
| `ConcurrentConfigurationError` | 配置校验失败、`getManager(name)` 名称不存在、Redis 连接字段非法 |
| `ConcurrentAcquireError` | 服务尚未 `start()` 或已关闭、Redis 通信错误导致无法获锁 |
| `ConcurrentAbortError` | 等待获锁期间传入的 `AbortSignal` 被触发 |
| `ConcurrentReleaseError` | 释放租约时底层存储失败（手动 `lease.release()` 会抛出） |
| `ConcurrentCloseError` | 关闭后端实例或清理资源时发生错误 |

## 本地 mutex 与企业版 Redis 后端

### 单进程 mutex 限制与资源名基数控制

内置 `mutex` 后端基于 `async-mutex` 实现，仅在**单个 Node.js 进程内**有效，无法在多副本集群间互斥。当运行环境不是 `develop` / `development` 时，服务初始化 `mutex` 后端会输出生产告警提示。

**高基数资源名内存陷阱**：`mutex` 后端会将每一次使用过的 `name` 对应的 `Mutex` 实例缓存在内部 `Map` 中，直到应用 `shutdown()` 才统一释放。切勿将一次性 UUID、时间戳或无界递增的订单流水号直接作为资源名（例如避免 `order:request:${uuid}`），应优先使用有界、稳定的资源键（如租户、商户、队列槽位或固定哈希分片键）。

### 企业版单机 Redis 配置与物理键格式

多实例部署需启用企业版插件 `@nocobase/app-plugin-concurrency-redis`，并在 `server/plugins.ts` 中将其注册在 `@nocobase/app-plugin-concurrency/server` **之后**：

```ts
// server/plugins.ts
import concurrencyPlugin from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedisPlugin from '@nocobase/app-plugin-concurrency-redis/server';

export default [
  concurrencyPlugin,
  // ...其他插件
  concurrencyRedisPlugin,
];
```

在 `config/config.yaml` 中配置 Redis 后端：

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

企业版 Redis 后端的连接参数采用**严格白名单校验**，传入任何未列出的字段都会抛出 `ConcurrentConfigurationError`：

- 每个 Redis 后端独占一条单机 `ioredis` 连接；**不支持 Redis Cluster、Sentinel 或 `url` 连接串**。
- 仅允许字段：`host`（默认 `127.0.0.1`）、`port`（默认 `6379`）、`db`（默认 `0`）、`username`、`password`、`connectTimeout`（默认 `1000` ms）、`commandTimeout`（默认 `1000` ms）、`tls`（`true` 或 `{ servername?, ca?, cert?, key? }`，其中 `cert` 与 `key` 必须成对提供，且底层硬编码 `rejectUnauthorized: true` 拒绝自签不受信任证书）。
- 物理锁键格式为 `nb-concurrency:v2:<base64url(JSON.stringify([namespace, name]))>`，同一 Redis 实例下的不同应用应通过 `namespace` 隔离。

## 关闭顺序、自定义后端与验证测试

**优雅关闭顺序**：`ConcurrencyService` 在 `shutdown()` 时会主动调用 `leases.releaseAll()` 释放全部已确认的租约并立即断开 Redis 连接，**不会等待正在执行中的 `runner()` 回调结束**。因此，依赖并发锁的后台任务、发件箱中继或队列消费者必须在服务关闭阶段先于并发锁服务停止自身工作。

如需实现第三方分布式锁适配器，`@nocobase/app-plugin-concurrency/server` 导出了完整的扩展原语：`ConcurrencyImplementation` 接口、`ManagedLeaseRegistry`、`startAcquire`、`createSynchronousExecutor` 以及 `encodeResourceKey`。

验证并发互斥行为时，可以直接在单元测试中构造两个并发任务竞争同一资源名，验证互斥串行、`tryRun(fn, 0)` 快速拒绝以及 `AbortSignal` 中止等待：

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

    // 非阻塞尝试立即返回 { acquired: false }
    const skipped = await executor.tryRun(() => 'never', 0);
    expect(skipped).toEqual({ acquired: false });

    // 等待队列支持 AbortSignal 中止
    const ac = new AbortController();
    const waiting = executor.run(() => 'aborted', { signal: ac.signal });
    ac.abort();
    await expect(waiting).rejects.toBeInstanceOf(ConcurrentAbortError);

    releaseFirst();
  });
});
```
