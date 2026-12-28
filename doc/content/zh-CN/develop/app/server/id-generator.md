---
title: ID 生成器
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/snowflake 与 idGeneratorToken 生成 53 位 JS 安全整数分布式 ID：开箱用法、迁移复用与反解析、溢出与时钟回拨边界、手动多实例配置及企业版自动 Worker ID 分配。"
---

NocoBase 3 使用 `@nocobase/snowflake` 生成 53 位 JavaScript 安全整数（`Number.MAX_SAFE_INTEGER` 以内）的趋势递增分布式 ID，兼顾数据库主键索引局部性、JSON 传输零精度丢失与多实例无中心生成。

默认模板已在 `server/app.ts` 注册 `IdGeneratorProvider`，并在 `server/config/snowflake.ts` 预置 `workerId: 0`——**单实例开发无需任何配置，直接解析 `idGeneratorToken` 即可使用**。

> [!TIP]
> 多实例并发部署必须确保每个实例拥有唯一 `workerId`（`0..31`）：静态副本可通过 `SNOWFLAKE_WORKER_ID` 手动分配，容器编排与弹性扩缩容可使用下文的企业版自动分配插件。多实例整体架构见 [集群部署概览](../../../manual/operations/cluster/overview.md) 与 [PM2 集群与 Docker Compose 多实例](../../../manual/operations/cluster/pm2-and-docker.md)。

## 快速上手：生成与解析 ID

### 在业务服务与路由中生成 ID

从 `@nocobase/app-server/id-generator` 解析 `idGeneratorToken`，同步调用 `generate()`（返回 53 位安全整数 `number`）或 `generateString()`（返回十进制字符串）：

```ts
// 在路由处理函数或业务服务方法中
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // 53 位安全整数 number
const orderIdStr = idGenerator.generateString(); // 十进制字符串形式
```

将数值型 Snowflake ID 存入数据库时，列类型必须使用 `bigInt`（32 位 `integer` 会立即溢出，见 [数据表与字段](../database/collections.md)）；使用 `generateString()` 时则对应 `string` 列。

### 在数据库迁移与种子中复用

数据库迁移和种子回调收到的 `container` 是一个白名单解析器，自动桥接了应用层的 `idGeneratorToken`（见 [数据库迁移](../database/migrations.md)）。即使启用了企业版自动槽位分配，框架也会在执行迁移任务前先完成节点编号申请，因此业务代码与迁移任务始终共用同一套生成器：

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### 排障时反解析 ID 结构

`IdGeneratorService` 仅暴露 `generate()` 与 `generateString()` 两个方法。排障或审计时需要反解析 ID 内部的时间戳、节点编号与序列号，须构造一个使用相同 `epoch` 的 `SnowflakeIdGenerator` 实例并调用其实例方法 `parse()`（不是静态方法，同时接受 `number` 与十进制 `string`）：

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// 仅用于反解析；epoch 须与生成该 ID 时的配置一致（默认 SNOWFLAKE_EPOCH_SECONDS）
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (Unix 秒), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **生命周期调用时机**：在 `ServiceProvider.register()` 阶段提前 `resolve(idGeneratorToken)` 是安全的（宿主返回稳定的转发对象），但**切勿在 `register()` 阶段调用 `generate()` 或 `generateString()`**。首次生成会立即锁定底层实现，若在扩展插件注册之前触发，应用会永久回落到默认手动生成器。在 `boot()`（位于 `IdGeneratorProvider` 之后）、路由处理函数、后台任务及数据库迁移中调用均安全。

## 结构原理、边界行为与手动多实例配置

### 53 位安全整数结构

与常见的 64 位毫秒级 Snowflake 不同，`@nocobase/snowflake` 采用**秒级时间戳**，编码公式为 `timestampOffset * 32 * 65536 + workerId * 65536 + sequence`，确保生成的 ID 直接表示为标准 JavaScript `number` 且不会在 JSON 序列化时丢失低位精度：

| 组成段 | 位宽与范围 | 说明 |
| --- | --- | --- |
| `timestampOffset` | 高位（最多 32 位） | 相对起始纪元 `epoch` 的 **Unix 秒数**；默认 `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000`（`2020-11-10T16:00:00Z`），传入大于 `1e12` 的毫秒值会自动除以 `1000` 换算为秒 |
| `workerId` | 5 位（`0..31`） | 并发运行实例的唯一节点编号，上限 `SNOWFLAKE_MAX_WORKER_ID = 31`（最多 32 个并发工作节点） |
| `sequence` | 16 位（`0..65535`） | 同一秒内的递增序列号，单节点每秒最多生成 `65,536` 个 ID |

### 溢出与时钟回拨行为

`@nocobase/snowflake` 在异常边界下采取**快速失败、不自旋等待**策略，避免阻塞 Node.js 事件循环：

- **单秒序列号耗尽**：同一节点在同一 Unix 秒内生成超过 `65,536` 个 ID 时，立即抛出 `'Snowflake sequence exhausted for the current second.'`，不会忙等至下一秒。
- **系统时钟回拨**：若当前系统时钟相对上一次生成记录回拨达到或超过 1 秒（`timestamp < lastTimestamp`），`generate()` 立即抛错拒绝生成，防止产出重复 ID。生产多节点必须启用 NTP 时钟同步。

### 手动多实例配置（workerId 0..31）

默认模板的 `server/config/snowflake.ts` 声明了启动期只读配置（`bootstrap: true`，修改需重启），默认 `workerId: 0`、`epoch: 1605024000`，并支持通过环境变量 **`SNOWFLAKE_WORKER_ID`** 覆盖：

```yaml
# config.yml（位于应用根目录）
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` 严格限制为 `0..31` 的整数**：注意忽略模板注释中可能出现的 `0 to 1023` 说明，实际校验器严格拒绝 `32` 及以上的数值；默认生成器在首次生成 ID 时惰性构造并校验。
- **手动多实例部署**：每个并发运行实例须通过环境变量 `SNOWFLAKE_WORKER_ID` 或各自的 `config.yml` 分配互不重叠的 `workerId`（`0..31`）。
- **切勿中途修改 `epoch`**：已有数据的应用保持默认纪元即可，中途更改会导致新旧 ID 碰撞或反解析出的时间戳失真。

## 企业版自动 Worker ID 分配

> [!NOTE]
> 自动 Worker ID 分配由企业版插件 `@nocobase/app-plugin-snowflake-worker` 提供。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，需要显式替换配置工厂、注册插件并在 `config.yml` 中开启 `mode: auto`。

在容器编排或弹性扩缩容场景下，手动维护 `SNOWFLAKE_WORKER_ID` 容易产生编号冲突。启用 `@nocobase/app-plugin-snowflake-worker` 后，各实例会通过应用默认共享关系数据库自动申请与归还 `0..31` 槽位，业务代码保持 `idGeneratorToken` 同步调用方式不变。

### 三步启用自动分配

第一步，**替换**应用中的 `server/config/snowflake.ts`（注意是替换原文件，不要叠加多个配置工厂；保留 `server/app.ts` 中位于 `DatabaseProvider` 之后的 `IdGeneratorProvider` 不变）：

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

第二步，在 `server/plugins.ts` 与 `cli/plugins.ts` 中显式注册服务端和 CLI 插件入口：

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...其他插件
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...其他 CLI 插件
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

如需在 **系统设置 › 系统 › 集群就绪检查** 页面查看「运行中实例」并在线安全释放异常槽位，一并在 `client/plugins.ts` 中导入 `@nocobase/app-plugin-snowflake-worker/client` 并将 `snowflakeWorker()` 加入 `defineClientPlugins([...])`（即使应用未安装集群就绪检查插件也能安全启动）。

第三步，在应用根目录的 `config.yml` 中显式开启 `mode: auto`（未设置或 `mode: manual` 时保持宿主手动模式，零数据库开销；切换模式须重启应用）：

```yaml
# config.yml（位于应用根目录）
snowflake:
  mode: auto
  # 可选：限定允许分配的槽位子集（1..32 个 0..31 内的不重复整数，默认全部 32 个；
  # 从手动模式滚动迁移至自动模式时，可用此项避开仍在运行的手动节点编号）
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # 默认安全策略；改用 heartbeat-timeout 时必须显式提供 timeoutSeconds（>= 86400）
    strategy: manual
```

### 生产必知的四条运行与风险边界

1. **数据库要求与配置生效范围**：自动分配支持默认共享关系数据库（不限于 PostgreSQL / MySQL），启动时会自动准备协调表并在数据库迁移与种子执行前完成编号分配。在 **SQLite** 下即使配置 `mode: auto` 也会自动回退为宿主手动模式并记录告警。非 SQLite 自动模式固定使用标准纪元，并直接忽略 `workerId`、`epoch` 与 `SNOWFLAKE_WORKER_ID`。
2. **心跳诊断与本地发号完全隔离**：实例通过独立单连接池每 `30` 秒上报心跳（失败指数退避至 `300` 秒）并约每 `5` 分钟执行回收巡检。数据库短暂抖动或超时只会记录诊断告警，**绝不阻塞或中断**已持有槽位节点的本地 ID 生成。
3. **正常归还、冷却期与释放策略风险**：
   - 实例正常停机会先同步永久关闭本地发号，再归还槽位；**正常归还与手动释放默认均不附加额外冷却期（`0` 秒）**，仅将槽位复用边界推进到本进程已生成的最大秒数以防止同秒复用。
   - 默认 `strategy: manual` 绝不自动回收异常退出实例占用的槽位；`strategy: heartbeat-timeout` 要求显式配置 `timeoutSeconds`（`86400..2147483647` 秒，至少 24 小时），超时回收时会附加固定 `60` 秒冷却期（启动时若槽位池耗尽，也会按各槽位已保存策略执行一次补偿扫描）。策略随槽位分配记录保存，**修改 `releasePolicy` 仅对后续新分配的槽位生效**，不会回溯回收此前已占用的旧槽位。此外，**超时回收与冷却期都不是 Fencing 机制**——若失联旧进程仍存活并继续发号，重新分配同一编号会导致重复 ID；对强一致要求场景应保持默认的 `manual`。
4. **本机时钟同步前提**：槽位分配、冷却期校验与超时判断均以**应用及 CLI 节点的本机时钟**为准（非数据库时间），且新接管节点每次生成 ID 都会校验本机时钟严格大于继承的复用边界。所有应用节点与运维主机必须启用 NTP 时钟同步。

### 运维排查、CLI 命令与 HTTP 接口

发现异常失联节点后，可通过 `cli/plugins.ts` 注册的 4 条 CLI 命令离线排查与安全释放（管理命令不启动应用也不占用槽位；`list`、`inspect` 与 `release` 不会自动建表，若应用尚未以 `mode: auto` 启动过须先执行 `prepare`；120 秒内有心跳的近期节点会被拒绝释放，不支持强行接管）：

```sh
pnpm nocobase snowflake-worker prepare --json             # 首次 mode: auto 启动会自动建表；离线提前操作须先执行
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# 确认旧进程已永久停止且不会自动重启后，先预览再加 --apply 执行（可选 --cooldown-seconds）
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server`（及 `@nocobase/app-plugin-snowflake-worker/server/tokens`）导出 `snowflakeWorkerStoreToken`，插件同时提供 3 个可弹出 HTTP 接口（所有响应均携带 `Cache-Control: no-store`，接受持有对应权限的 API 密钥）：

| HTTP 接口 | `operationId` | 所需权限与行为说明 |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`；返回已占用和冷却中的槽位（不含空闲槽位，总容量为 `capacity: 32`）；手动模式或 SQLite 下返回固定 `workerId` 与空列表 |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read`（仅非 SQLite 自动模式）；查看单个槽位状态及最近 20 条释放审计 |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | 同时需要 `resource:cluster.readiness` `read` 与 `resource:snowflakeWorker` `release`（高风险）；`apply: false` 仅预览，`apply: true` 须带 `Idempotency-Key` 请求头（严格格式 `<13位毫秒时间戳>.<UUIDv4>`，重试须复用同一 Key 与请求体）、`expectOwner`、`confirmedStopped: true` 与 `reason`（可选 `cooldownSeconds`） |

## 自定义实现与单元测试

如需替换默认 Snowflake 算法或对接外部号段服务，可在自定义插件的 `ServiceProvider.register()` 中向 `idGeneratorImplementationToken`（来自 `@nocobase/app-server/id-generator`，实现 `IdGeneratorImplementation` 接口，在 `IdGeneratorService` 基础上增加 `initialize(): Promise<void>`）注册唯一实现：

- `IdGeneratorProvider.boot()` 会自动等待该实现的 `initialize()` 完成；注册多个实现会按容器约束直接报错。
- 宿主不提供扩展清理钩子，插件须在自身的 `shutdown()` 中**先同步关闭发号，再异步释放资源**；初始化失败或关闭后绝不会静默回退到默认手动生成器。

单元测试可直接构造 `SnowflakeIdGenerator` 并注入可控 `clock`，验证安全整数、反解析往返、非法 `workerId` 与时钟回拨拦截：

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs, parses parts, and rejects invalid inputs', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // 拒绝越界 workerId 与时钟回拨
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## 相关文档

- [数据库迁移](../database/migrations.md)：在迁移与数据回填中通过受限容器复用 `idGeneratorToken`
- [配置](configuration.md)：启动期只读配置（`bootstrap: true`）、`config.yml` 与环境变量映射
- [服务与容器](services-and-container.md)：`ServiceProvider` 生命周期阶段与容器 Token 注册解析
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [集群部署概览](../../../manual/operations/cluster/overview.md)：企业版集群就绪检查页与运行中实例状态排查
- [PM2 集群与 Docker Compose 多实例](../../../manual/operations/cluster/pm2-and-docker.md)：多副本部署下的 `workerId` 分配与上线实践
