---
title: 后台任务
metaDescription: "由浅入深在 NocoBase 3 服务端使用后台任务：三步跑通一次性异步任务、从极简到带管理界面的定时任务、可靠任务三条守则、工作线程卸载重计算、企业版 Redis 多实例配置与单元测试。"
---

当接口需要处理耗时操作（如导出大报表、批量生成文档、同步慢外部接口）或按计划周期执行任务时，不应阻塞 HTTP 请求，而应交给后台异步执行。

NocoBase 3 内置了基于 `@nocobase/jobs` 与 `@nocobase/app-server/jobs` 的后台任务引擎：默认模板已在 `server/app.ts` 注册 `JobExecutorServiceProvider`，并在 `server/config/jobs.ts` 配好了开箱即用的单进程 `memory` 后端——**无需先做任何配置，直接写业务代码即可运行**。

> [!TIP]
> 需要将定时任务接入后台管理界面、历史记录与跨实例防重入，见 [定时任务](scheduler.md)；需要延迟投递、优先级、自定义去重或全局限速，见 [队列](queues.md)；需要与业务数据库事务原子一致的异步事件，见 [消息代理](message-broker.md)。

## 什么时候用后台任务

| 常见场景 | 推荐方案 | 核心差异 |
| --- | --- | --- |
| 导出报表、批量生成、慢外部同步 | 一次性后台任务（`JobExecutor`，本文） | 独立任务类、进度上报（`0..100`）、停机中断恢复 |
| 每日汇总、定时巡检、过期清理 | 定时任务执行器（`ScheduleExecutor`，本文）+ [定时任务](scheduler.md) | 持久化 Cron / 间隔规则，声明 `meta` 后自动接入管理页与历史记录 |
| 需要延迟执行、优先级排序、去重、全局限速或取消任务 | [队列](queues.md) | 提供更细粒度的队列调度控制与多处理器通道 |
| 业务落库与异步事件必须原子一致，或多模块独立消费 | [消息代理](message-broker.md) | 基于事务发件箱与幂等收件箱，确保提交后不丢事件 |

## 一次性后台任务

跑通一个一次性后台任务只需三步：**定义任务类 → 在 Provider 中注册并启动执行器 → 在业务代码里投递任务**。

### 第一步：定义任务类

继承 `@nocobase/jobs` 的 `Job<TPayload>`，声明静态 `jobName` 并在 `execute()` 中通过 `this.payload` 读取任务参数：

```ts
// server/jobs/export-orders.ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(_context: JobExecutionContext): Promise<void> {
    const { reportId, branch } = this.payload;
    await buildOrderReport(reportId, branch);
  }
}
```

- `static readonly jobName` 必须声明在当前子类**自身**（继承自父类的 `jobName` 会被拒绝），且不可包含空白字符或 `:`；构造函数只接受一个 `payload` 参数。

### 第二步：在 Provider 中注册并启动执行器

在应用的 `ServiceProvider` 中解析 `@nocobase/app-server/jobs` 的 `jobExecutorServiceToken`，按 `boot()` 注册任务类 → `start()` 启动消费 → `shutdown()` 优雅停止的顺序管理执行器：

```ts
// server/providers/report-jobs.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { ExportOrdersJob } from '../jobs/export-orders.js';

export default class ReportJobsProvider extends ServiceProvider<Application> {
  readonly name = 'app/report-jobs';
  private executor?: JobExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.executor = jobs.getJobExecutor('@my-app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // 仅投递不消费的节点可传 { consume: false }
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **`scope` 命名建议**：推荐用 `@应用名/模块名`（如 `'@my-app/reports'`）或不含 `/` 的名称（如 `'app.reports'`）。框架要求 `scope` 不含 `:`、`\`、空白，也不允许 `.` 或 `..` 作为路径段；只有符合 `@scope/name` 格式时才允许包含单个 `/`（直接写 `'app/reports'` 会抛出校验错误）。

### 第三步：在业务接口或服务中投递任务

用**同一个 `scope`** 调用 `jobs.getJobExecutor('@my-app/reports')`，框架会返回 `ReportJobsProvider` 已经注册并启动的同一个执行器实例。调用 `executor.addJob(...)` 即可异步投递并立即返回任务回执：

```ts
// 在路由处理函数或业务服务中
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt: { jobId, jobName: 'export-orders', enqueuedAt }
```

### 常用增强：进度上报与事件监听

当任务较长、需要向日志或前端回报进度时，可在 `execute(context)` 内调用 `await context.reportProgress(value)`（`0..100`）：

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

在外部通过 `const off = executor.subscribe(listener)` 可订阅本实例的生命周期事件：`JobStart`、`JobProgress`（含 `progress`）、`JobEnd` 与 `JobError`（`reason` 为 `'handler-not-registered' | 'execute-failed' | 'interrupted'`）。若某实例未注册对应的任务处理类，任务会直接失败而不再重试。

## 定时任务执行器

需要按 Cron 表达式或固定间隔周期运行代码时，使用 `jobs.getScheduleExecutor(scope)`。先从最小定时任务开始，再按需接入管理界面。

### 第一步：注册一个最小定时任务

在 `ServiceProvider` 中按 `boot()` 注册规则 → `start()` 启动消费 → `shutdown()` 优雅停止的节奏声明定时任务：

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'daily-order-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: { branch: 'all' },
      execute: async (context) => {
        context.signal.throwIfAborted();
        await generateDailySummary(context.signal);
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

每条规则必须且只能提供 `cron` 或 `every`（毫秒）之一。`ScheduleJobOption` 支持的完整字段如下：

| 字段 | 说明 |
| --- | --- |
| `cron` / `every` | 二选一：Cron 表达式或间隔毫秒数 |
| `tz` | IANA 时区（默认 `'UTC'`） |
| `limit` | 最大计划触发次数（手动 `triggerNow` 不计入该上限） |
| `startDate` / `endDate` | 生效时间窗；`startDate` 不可与 `immediately: true` 同用；`endDate <= Date.now()` 会移除已有规则且不写入新规则 |
| `immediately` | 首次创建规则时是否立即执行一次（更新已有规则时忽略） |

注意：框架**禁止**在 `job` 或 `job.options` 中写入 `enabled`、`retry`、`retries`、`attempts`、`timeout`、`concurrency` 等键，违者直接抛错（应分别改用 `meta.pausable`、后端 `attempts`、`AbortSignal` 与 `meta.overlap`）。

### 第二步：加上 meta 接入管理界面与防重入

默认注册的定时任务为内部任务（`visibility: 'internal'`），不会出现在后台管理页。在 `addJob(...)` 中补上 `meta` 并将 `execute` 返回一个普通对象摘要，即可自动接入 [定时任务](scheduler.md)（`@nocobase/app-plugin-scheduler`）的 **系统设置 › 自动化 › 定时任务** 页面、运行历史记录与跨实例防重入：

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal'（默认） | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // 默认由分布式数据库租约防重入；设为 'allow' 允许并发
    pausable: true, // 允许管理员在界面启停（默认 false）
    manualTrigger: true, // 允许管理员在界面手动触发（默认 false）
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // 自动脱敏后记录为执行摘要
  },
});
```

### 手动触发、查询与删除规则

- **立即触发一次**：`await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` 会立即入队一次执行并返回 `ScheduleTriggerReceipt`。注意它是**异步入队**，不会等待 `execute` 完成，需通过 `schedule.subscribe(...)` 监听 `ScheduleEnd` 感知结束（固定 `attempts: 1`；`memory` 后端要求执行器处于消费状态；Redis 后端在保留期内传入重复 `jobId` 会被静默去重）。
- **查询与移除规则**：`getJob(name)`、`listJob(start, end)`、`countJob()` 查询已注册规则；`removeJob(name)` 删除持久规则（应用关闭时只调 `shutdown()`，不要删规则；重启后仍须重新注册处理函数）。
- **事件订阅**：`schedule.subscribe(...)` 可监听 `ScheduleStart`、`ScheduleEnd`、`ScheduleError`、`ScheduleSkipped`。

## 编写可靠任务的三条守则

从本地开发走向线上稳定运行，编写 `Job` 与 `ScheduleJob` 时务必遵守三条守则：

1. **载荷只传纯 JSON 数据**：投递时框架对 `payload` 执行严格 JSON 深拷贝校验，拒绝 `undefined`、`NaN` / `Infinity`、`BigInt`、`Symbol`、函数、`Date` 或类实例、循环引用、稀疏数组与访问器属性。只传递主键 ID、时间戳字符串等纯数据，不要把 ORM 实体或 `Date` 直接塞进 `payload`。
2. **任务逻辑必须幂等**：失败重试、停机恢复和重复提交都可能再次执行业务代码。数据库写入应配合唯一约束或幂等键，文件生成应先写临时文件再原子替换；`addJob()` 与业务数据库写入不在同一事务内，若要求「事务提交后绝不丢事件」，请改用 [消息代理](message-broker.md) 的事务发件箱。
3. **响应 `context.signal` 支持优雅中断恢复**：`context.attempt` 记录实际执行次数。应用停机调用 `executor.shutdown()` 时会中止 `context.signal`：
   - 任务检测到取消信号后调用 `context.signal.throwIfAborted()` 或抛出 `JobInterruptedError`（须在 `signal.aborted === true` 时），会被识别为 `'interrupted'` 并重新入队等待下次启动恢复，**不消耗 `attempts` 重试额度**；
   - 若任务已经提交完业务结果，直接正常返回，切勿在提交后再抛中断；
   - 关闭顺序应先关 `ScheduleExecutor`，再停止接受新任务投递，最后关 `JobExecutor`（`JobExecutorServiceProvider.shutdown()` 会兜底关闭剩余执行器）。

## 进阶：工作线程卸载 CPU 密集任务

当后台任务包含大型文件解析、图像或压缩等 CPU 密集型计算时，放在主线程执行会阻塞 HTTP 请求。使用 `jobs.createWorker()`（配套 `@nocobase/jobs/worker`）可把计算卸载到 Node.js Worker Thread：

```ts
// server/workers/build-report.ts（模块模式）
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // 执行 CPU 密集型计算
    await context.reportProgress(100);
  }
}
```

```ts
// 在 Provider 的 boot() 中创建并注册工作线程任务
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- 除模块模式（`WorkerJob` / `WorkerScheduleJob` + `createWorkerRpc` 双向 RPC）外，也支持原生模式 `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })`（若使用 `transferList`，`workerOptions` 必须写成按次返回的函数）。
- `abortTimeout` 默认 `5000` 毫秒（`0` 表示取消时立即终止线程）；工作线程模块会在子线程重新加载，从宿主模块引入类型时只应使用 `import type` 以避免触发副作用。

## 生产配置：调优与企业版 Redis 后端

单机开发阶段使用默认配置即可；需要调整并发度与重试次数，或进入多实例生产部署时，再在 `config.yml` 中配置 `jobs` 段。

### 调整本地并发与重试（config.yml）

`jobs` 配置段执行**严格顶层校验**：根节点只允许 `default` 与 `backends` 两个键；任何旧版顶层键（如 `jobs.memory`、`jobs.redis`）——即使未被选中——都会在启动校验时直接抛错。

默认模板的 `server/config/jobs.ts` 已通过 `validateAppJobsConfig` 预置单进程 `memory` 后端（默认持久化路径 `storage/jobs`，`concurrency` 与 `attempts` 默认均为 `1`，`backends.*.connection.password` 与 `url` 自动标记为密钥；没有内置 `JOBS_*` 环境变量）。可在 `config.yml` 中按需调优：

```yaml
# config.yml 调优示例
jobs:
  default: memory
  backends:
    memory:
      adapter: memory
      namespace: my-app
      concurrency: 2
      attempts: 3
      persistence:
        path: storage/jobs
```

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `adapter` | 必填 | `'memory'`（内置）或 `'redis'`（企业版插件） |
| `namespace` | `appName` | 物理隔离命名空间；Redis 后端作为 BullMQ 前缀 |
| `concurrency` | `1` | 单个执行器实例内的本地并发数（正整数，非集群全局上限） |
| `attempts` | `1` | 普通失败最大执行次数（含首次尝试，正整数） |
| `persistence.path` | `storage/jobs` | 仅 `memory` 使用的状态文件目录 |

**后端解析顺序与单进程 `memory` 边界**：

1. 优先使用 `getJobExecutor(scope, name?)` 显式传入的 `name`（不为 `'default'` 且在 `jobs.backends` 中声明）；
2. 其次使用 `jobs.default`（若已配置但不在 `jobs.backends` 中则**直接抛错**）；
3. 否则回退到内置 `memory`（在非 `develop` / `development` 环境下会输出警告日志）。

单进程 `memory` 仅在优雅关闭时把状态落盘至 `storage/jobs/`，强制杀进程可能丢任务或重放旧任务，且**禁止多进程共享同一状态目录**。同一进程内两个 `memory` 配置若指向同一普通任务状态文件，会共用同一执行器，并在 `concurrency` 或 `attempts` 不一致时抛错。

### 多实例部署：切换企业版 Redis 后端

> [!NOTE]
> Redis 执行后端由企业版插件 `@nocobase/app-plugin-jobs-redis` 提供。社区版与专业版模板不含该插件；企业版模板默认预装但未启用，使用前须在每个生产者与消费者实例的 `server/plugins.ts` 中显式注册 `@nocobase/app-plugin-jobs-redis/server`。

注册插件后，在 `config.yml` 中将默认后端切为 `redis`：

```yaml
jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      attempts: 3
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
      removeOnComplete:
        count: 1000
      removeOnFail:
        age: 604800
```

- **不静默降级**：未注册 Redis 插件而选中 `adapter: redis` 时会抛出 `JobsBackendNotRegisteredError`，绝不会静默回退到 `memory`。
- **Redis 运维要求**：必须开启持久化并配置 `maxmemory-policy noeviction`；不建议接入 Redis Cluster（若必须使用，需在 `namespace` 中加 `{hash-tag}`）。`removeOnComplete` 默认 `{ count: 1000 }`，`removeOnFail` 默认 `{ age: 604800 }`（7 天，单位秒）。

## 单元测试

单元测试可直接调用 `@nocobase/jobs/testing` 导出的同步函数 `createTestJobExecutorService()` 创建带独立临时目录的测试服务，无需启动完整应用；测试定时任务时，调用 `schedule.triggerNow()` 并通过 `schedule.subscribe(...)` 等待 `ScheduleEnd` 事件完成后再断言：

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('runs a scheduled job via triggerNow', async () => {
  const harness = createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('@my-app/reports');
  let runs = 0;

  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  schedule.subscribe(async (event) => {
    if (event.name === 'ScheduleEnd' && event.jobName === 'ping') {
      resolveDone();
    }
  });

  await schedule.addJob({
    name: 'ping',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    payload: {},
    execute: async () => {
      runs += 1;
    },
  });
  await schedule.setup({ consume: true });
  await schedule.triggerNow('ping');
  await done;

  expect(runs).toBe(1);
});
```

多实例竞争消费与故障恢复须在真实 Redis 环境下配合 `@nocobase/app-plugin-jobs-redis` 验证（见 [测试](../testing.md)）。

## 相关文档

- [定时任务](scheduler.md)：定时任务管理页、分布式租约防重入、历史记录与在线配置
- [队列](queues.md)：支持延迟、优先级、去重与全局限速的任务队列
- [消息代理](message-broker.md)：基于事务发件箱与幂等收件箱的跨模块异步事件
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [测试](../testing.md)：隔离测试环境与集成测试组织方式
