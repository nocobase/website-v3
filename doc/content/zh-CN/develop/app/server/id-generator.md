---
title: ID 生成器
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/snowflake、idGeneratorToken 与企业版 @nocobase/app-plugin-snowflake-worker 生成 53 位 JS 安全整数分布式 ID，掌握 workerId 0..31 边界、溢出与时钟回拨及自动槽位分配。"
---

NocoBase 3 使用 `@nocobase/snowflake` 生成 53 位 JavaScript 安全整数（`Number.MAX_SAFE_INTEGER` 以内）的趋势递增分布式 ID，兼顾数据库主键索引局部性、JSON 无精度丢失传输与多实例无中心生成。

## 53 位安全整数 Snowflake 结构

与常见的 64 位毫秒级 Snowflake 不同，`@nocobase/snowflake` 采用**秒级时间戳**，确保生成的 ID 直接表示为标准 JavaScript `number` 且不会在 JSON 序列化时丢失低位精度：

```text
id = timestampOffset * 32 * 65536 + workerId * 65536 + sequence
```

| 组成段 | 位宽 / 范围 | 说明 |
| --- | --- | --- |
| `timestampOffset` | 高位（最多 32 位） | 相对起始纪元 `epoch` 的 **Unix 秒数**（非毫秒）；默认 `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000`（`2020-11-10T16:00:00Z`） |
| `workerId` | 5 位（`0..31`） | 并发运行实例的唯一节点编号，`SNOWFLAKE_MAX_WORKER_ID = 31`，最多 32 个并发工作节点 |
| `sequence` | 16 位（`0..65535`） | 同一秒内的递增序列号，单节点每秒最多生成 `65,536` 个 ID |

构造函数同时兼容秒级或毫秒级 `epoch` 入参（数值大于 `1e12` 时会自动除以 `1000` 换算为秒）。

## 在应用与迁移中生成 ID

### 解析 idGeneratorToken 与 SnowflakeIdGenerator.parse

`@nocobase/app-server/id-generator` 通过 `IdGeneratorProvider`（默认在 `server/app.ts` 注册）向容器提供 `idGeneratorToken`，并自动桥接到数据库迁移与种子任务的执行容器中，因此业务代码与数据迁移均可使用同一套生成器。

`IdGeneratorService` 仅暴露 `generate()` 与 `generateString()` 两个方法；如需反解析 ID 内的时间戳、节点编号与序列号，直接调用 `@nocobase/snowflake` 中的 `SnowflakeIdGenerator.parse()`：

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { SnowflakeIdGenerator } from '@nocobase/snowflake';

const idGenerator = container.resolve(idGeneratorToken);

const orderId = idGenerator.generate();        // 53 位安全整数 number
const orderIdStr = idGenerator.generateString(); // 十进制字符串形式

// 调试或排错时解析 ID 结构（使用与配置一致的 epoch）
const parts = SnowflakeIdGenerator.parse(orderId);
// -> { timestamp, workerId, sequence }
```

### 单实例与手动多实例配置（workerId 0..31）

默认模板的 `server/config/snowflake.ts` 声明了启动期只读配置（`bootstrap: true`，不支持热更新）：

```ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { SnowflakeIdGeneratorConfig } from '@nocobase/snowflake';
import { SNOWFLAKE_EPOCH_SECONDS } from '@nocobase/snowflake';

const snowflake: AppConfigFactory<SnowflakeIdGeneratorConfig> = defineAppConfig({
  bootstrap: true,
  defaults: { workerId: 0, epoch: SNOWFLAKE_EPOCH_SECONDS },
  env: {
    SNOWFLAKE_WORKER_ID: envInteger('workerId', {
      description: 'Unique worker ID for each concurrently running instance (0..31).',
    }),
  },
});

export default snowflake;
```

- **严格范围是 `0..31`**：部分旧版模板注释中曾误写为 `0 to 1023`，实际 `@nocobase/snowflake` 校验器严格限制 `workerId` 为 `0..31` 的整数，传入 `32` 及以上会在构造时立即抛错。
- **手动多实例部署**：每个并发实例通过环境变量 `SNOWFLAKE_WORKER_ID`（或对应 `config.yaml` 的 `snowflake.workerId`）分配互不重叠的编号；同一实例在容器启动后首次生成 ID 时才惰性实例化默认生成器。

## 溢出与时钟回拨行为

`@nocobase/snowflake` 在异常边界下采取**快速失败、不自旋等待**策略，避免阻塞事件循环：

- **单秒序列号溢出**：同一节点在同一 Unix 秒内生成超过 `65,536` 个 ID 时，直接抛出 `'Snowflake sequence exhausted for the current second.'`，不会忙等至下一秒。
- **系统时钟回拨**：若当前系统时钟相对上一次生成记录回拨超过或等于 1 秒（`timestamp < lastTimestamp`），`generate()` 会立即抛错拒绝生成，避免产出重复 ID。生产多节点必须启用 NTP 时钟同步。

## 企业版自动 Worker ID 分配

### 启用 @nocobase/app-plugin-snowflake-worker 与自动模式

在容器编排或弹性扩缩容场景下手动维护 `SNOWFLAKE_WORKER_ID` 容易冲突。企业版插件 **`@nocobase/app-plugin-snowflake-worker`**（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`）使用应用默认关系数据库自动分配与回收 `0..31` 槽位。

在 `server/plugins.ts` 注册插件，在 `server/config/snowflake.ts` 改用 `defineSnowflakeWorkerConfig()`，并在配置中开启 `mode: 'auto'`：

```ts
// server/plugins.ts
import snowflakeWorkerPlugin from '@nocobase/app-plugin-snowflake-worker/server';

export default [
  // ...其他插件
  snowflakeWorkerPlugin,
];
```

```yaml
snowflake:
  mode: auto
  # 可选：限定允许分配的槽位子集（1..32 个 0..31 内的不重复整数，默认全部 32 个）
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    strategy: manual # 默认安全策略；也可设为 heartbeat-timeout
```

插件在 `register()` 阶段向 `idGeneratorImplementationToken` 注入 `AutomaticIdGenerator`，并挂载 `databaseTaskHooksToken`（`beforeTasks`），确保数据库迁移与种子脚本在应用完整启动前也能取得合法 Worker ID。

### 数据库要求、SQLite 回退与释放策略风险

自动分配模式依赖共享关系数据库（PostgreSQL、MySQL 等），并具备以下运行时行为：

- **SQLite 自动回退手动模式**：在 SQLite 下即使配置 `mode: 'auto'`，插件也会自动回退到宿主手动生成器（默认 `workerId: 0`）并记录告警 `SQLITE_MANUAL_WORKER`。
- **冷却期与进程时钟边界**：正常关闭实例归还槽位后会写入 `60` 秒冷却期，后续接管者在**每一次生成 ID 时**都会校验 `second > worker.reuseAfterSecond`（否则报 `CLOCK_BEFORE_COOLDOWN`）。协调判断以**应用节点本机时钟**而非数据库时间为准（`CLOCK_BOUNDARY`），各节点须保持时钟同步。
- **心跳仅作诊断，不阻塞本地发号**：实例每 `30` 秒上报心跳（失败指数退避至 `300` 秒）并约每 `5` 分钟执行回收巡检；数据库短暂抖动只会记录 `CENTER_UNAVAILABLE` / `CENTER_TIMEOUT` 告警，**绝不中断**已持有槽位节点的本地 ID 生成。
- **超时自动回收风险**：`releasePolicy.strategy: 'heartbeat-timeout'` 要求 `timeoutSeconds` 为 `>= 86400`（至少 24 小时，上限 `2147483647`）的整数，并在启动时输出 `TIMEOUT_RECYCLING_RISK` 告警——超时回收并非 Fencing 机制，若旧进程仅是长时间失联后又恢复发号，仍存在冲突风险；对强一致要求场景应保持默认的 `strategy: 'manual'`。

### 运维 HTTP 接口、权限与 CLI 命令

`@nocobase/app-plugin-snowflake-worker` 导出 `snowflakeWorkerStoreToken`，并提供 3 个可弹出 HTTP 接口（全部带 `Cache-Control: private, no-store`，接受带作用域的 API 密钥）与 4 条 CLI 运维命令：

| HTTP 接口 | `operationId` | 所需权限与说明 |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`；查看全部 32 个槽位状态 |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read`（仅 `mode: 'auto'`）；查看单槽位及最近 20 条释放审计 |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | 同时需要 `resource:cluster.readiness` `read` 与 `resource:snowflakeWorker` `release`（`risk: 'high'`）；`apply: false` 仅预览，`apply: true` 必须带 `Idempotency-Key`、`expectOwner`、`confirmedStopped: true` 与 `reason`（若持有者已变更或近期仍有心跳则拒绝） |

离线或灾难恢复时也可使用插件提供的 4 条 CLI 命令：`prepare`、`list`、`inspect`、`release`。

## 自定义生成器与验证测试

如需替换默认 Snowflake 算法或接入外部号段服务，可在自定义插件的 `register()` 阶段向容器注册唯一实现到 `idGeneratorImplementationToken`（来自 `@nocobase/app-server/id-generator`，接口为 `IdGeneratorService & { initialize(): Promise<void> }`）。`IdGeneratorProvider` 会在 `boot()` 阶段自动调用其 `initialize()`。

单元测试可直接构造 `SnowflakeIdGenerator` 验证单调递增、编解码往返、非法 `workerId` 拒绝与时钟回拨拦截：

```ts
import { describe, expect, it } from 'vitest';
import { SnowflakeIdGenerator } from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs and rejects workerId above 31', () => {
    const gen = new SnowflakeIdGenerator({ workerId: 7 });
    const id = gen.generate();

    expect(Number.isSafeInteger(id)).toBe(true);
    expect(SnowflakeIdGenerator.parse(id).workerId).toBe(7);

    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
  });
});
```
