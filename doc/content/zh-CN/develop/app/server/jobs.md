---
title: 后台任务
metaDescription: "在 NocoBase 3 服务端使用 @nocobase/jobs 与 jobExecutorServiceToken 运行一次性后台任务和周期性定时任务：严格 backends 配置、JobExecutor、ScheduleExecutor、ScheduleJob.meta、triggerNow、工作线程与企业版 Redis 后端。"
---

`@nocobase/jobs` 与 `@nocobase/app-server/jobs` 是 NocoBase 3 默认的后台执行引擎，负责运行耗时异步任务（`JobExecutor`）和代码声明的周期性定时任务（`ScheduleExecutor`）。默认模板已在 `server/app.ts` 注册 `JobExecutorServiceProvider` 并在 `server/config/jobs.ts` 提供单进程 `memory` 配置。

## 执行方式选型

| 需求 | 推荐方案 | 原因 |
| --- | --- | --- |
| 导出报表、批量生成、慢外部同步 | `JobExecutor`（本文） | 独立任务类、进度上报（`0..100`）、优雅停机中断恢复 |
| 每日汇总、定时巡检、清理任务 | `ScheduleExecutor`（本文）+ [定时任务](scheduler.md) | 持久化 Cron/间隔规则；声明 `meta.visibility` 后自动接入管理页、跨实例防重入与历史记录 |
| 需要延迟投递、优先级、自定义 `jobId` 去重、全局限速或主动取消任务 | [队列](queues.md)（`@nocobase/queue`） | 提供 `delay`、`priority`、`jobIdProducer`、`rateLimit`、`cancelJob` 与多处理器通道分发 |
| 异步事件必须与数据库业务事务原子一致，或多个子系统独立幂等消费 | [消息代理](message-broker.md)（`@nocobase/message-broker`） | 事务发件箱（Outbox）+ 幂等收件箱（Inbox） |

## 配置执行后端

### 默认模板配置与严格结构校验

`jobs` 配置段执行**严格顶层校验**：根节点只允许 `default` 与 `backends` 两个键；任何旧版顶层键（如 `jobs.memory`、`jobs.redis`）——即使未被选中——都会在启动校验时直接抛错。

默认模板的 `server/config/jobs.ts` 已通过 `validateAppJobsConfig` 声明单进程 `memory` 后端（`backends.*.connection.password` 与 `url` 自动标记为密钥；没有内置 `JOBS_*` 环境变量）：

```yaml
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

### 后端选择顺序与单进程 memory

调用 `jobsService.getJobExecutor(scope, name?)` 或 `getScheduleExecutor(scope, name?)` 时按以下顺序解析后端：

1. 显式传入的 `name`（若存在且不为 `'default'`，并在 `jobs.backends` 中声明）；
2. `jobs.default`（若已配置但不在 `jobs.backends` 中则**直接抛错**）；
3. 内置默认 `memory`（在非 `develop` / `development` 环境下会打印警告日志）。

单进程 `memory` 将状态保留在内存中，仅在优雅关闭时落盘至 `storage/jobs/`（状态文件名由 `namespace` 与 `scope` 决定，与配置键名无关）。强制杀进程可能丢失未落盘任务或重放旧任务，且**禁止多进程共享同一状态目录**。同一进程内两个 `memory` 配置若指向同一个普通任务状态文件，会共用同一执行器，并在 `concurrency` 或 `attempts` 不一致时直接抛错。

### 企业版 Redis 后端与多实例部署

> [!NOTE]
> Redis 执行后端由**企业版**插件 `@nocobase/app-plugin-jobs-redis`（`edition: "enterprise"`，`pluginPolicy: "preinstall-only"`）提供。社区版与专业版模板不含该插件；企业版模板仅预装在 `devDependencies` 中，启用前须显式注册到 `server/plugins.ts`。

在每个生产者与消费者实例的 `server/plugins.ts` 中注册 `@nocobase/app-plugin-jobs-redis/server`，并在 `config.yml` 配置 `adapter: redis`：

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

- **不静默降级**：未注册 Redis 插件而选中 `adapter: redis` 时会抛出 `JobsBackendNotRegisteredError`，绝不会回退到 `memory`。
- **Redis 运维要求**：必须开启持久化并配置 `maxmemory-policy noeviction`；不建议接入 Redis Cluster（若必须使用，需在 `namespace` 中加 `{hash-tag}`）。`removeOnComplete` 默认 `{ count: 1000 }`，`removeOnFail` 默认 `{ age: 604800 }`（7 天，单位秒）。

## 一次性后台任务

### 定义 Job 类与载荷校验

继承 `@nocobase/jobs` 的 `Job<TPayload>`，声明类**自身**的静态 `jobName`（继承自父类的 `jobName` 会被拒绝；不可包含空白字符或 `:`；构造函数参数个数不超过 1）：

```ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(context: JobExecutionContext): Promise<void> {
    context.signal.throwIfAborted();
    await context.reportProgress(30);
    // 执行幂等导出逻辑
    await context.reportProgress(100);
  }
}
```

投递时框架对 `payload` 执行严格 JSON 深拷贝校验：拒绝 `undefined`、`NaN`/`Infinity`、`BigInt`、`Symbol`、函数、`Date` 或类实例、循环引用、稀疏数组与访问器属性。

### 在 Provider 中注册、启动与投递

在 `ServiceProvider` 中解析 `@nocobase/app-server/jobs` 的 `jobExecutorServiceToken`，按 `boot()` 注册任务类 → `start()` 启动消费 → `shutdown()` 优雅停止的顺序管理执行器：

```ts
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
    this.executor = jobs.getJobExecutor('app/reports');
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

- `scope` 命名不可含 `:`、`\`、空白、`.` 或 `..`，仅允许 `@scope/name` 形式的单个 `/`。
- 调用 `const receipt = await executor.addJob(new ExportOrdersJob({ reportId, branch }))` 返回 `{ jobId, jobName, enqueuedAt }`。

### 进度上报与生命周期事件

在 `execute(context)` 内调用 `await context.reportProgress(value)`（`0..100`）；在外部通过 `const off = executor.subscribe(listener)` 订阅本地事件：`JobStart`、`JobProgress`（含 `progress`）、`JobEnd` 与 `JobError`（`reason` 为 `'handler-not-registered' | 'execute-failed' | 'interrupted'`）。缺少已注册处理类时任务会直接失败而不再重试。

## 定时任务执行器

### 使用 ScheduleExecutor 声明周期规则

通过 `jobs.getScheduleExecutor(scope, name?)` 管理周期规则。每条规则必须且只能提供 `cron` 或 `every`（毫秒）之一：

```ts
import { APP_NS } from '@nocobase/i18n';

const schedule = jobs.getScheduleExecutor('app/reports');

await schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count };
  },
});

await schedule.setup({ consume: true });
```

`ScheduleJobOption` 完整字段：

| 字段 | 说明 |
| --- | --- |
| `cron` / `every` | 二选一：Cron 表达式或间隔毫秒数 |
| `tz` | 时区（默认 `'UTC'`） |
| `limit` | 最大计划触发次数（手动 `triggerNow` 不计入该上限） |
| `startDate` / `endDate` | 生效时间窗；`startDate` 不可与 `immediately: true` 同用；`endDate <= Date.now()` 会移除已有规则且不写入新规则 |
| `immediately` | 启动后是否立即执行一次 |

注意：框架**禁止**在 `job` 或 `job.options` 中写入 `enabled`、`retry`、`retries`、`attempts`、`timeout`、`concurrency` 等键，违者直接抛错（应分别改用 `meta.pausable`、后端 `attempts`、`AbortSignal` 与 `meta.overlap`）。

### 配合 meta 接入定时任务管理

`ScheduleJobMeta` 控制任务是否接入 [定时任务](scheduler.md)（`@nocobase/app-plugin-scheduler`）的治理与管理界面（不允许传入未知键）：

- `visibility`：`'internal'`（默认，不入管理页）、`'system'` 或 `'business'`（自动同步到 **系统设置 › 自动化 › 定时任务** 并记录运行历史）。
- `overlap`：`'skip'`（默认，由 Scheduler 通过分布式数据库租约防重入）或 `'allow'`。
- `pausable`（默认 `false`）与 `manualTrigger`（默认 `false`）：控制管理员能否在界面启停或手动运行。
- `title` / `description`：纯字符串或多语言 `{ key, ns }` 标签。`execute` 可选返回 `Record<string, unknown>` 作为自动脱敏后的执行摘要。

### 手动触发、查询与删除规则

- `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })`：立即触发一次（固定 `attempts: 1`；`memory` 后端要求执行器处于消费状态；Redis 后端在保留期内传入重复 `jobId` 会被 BullMQ 静默去重）。
- `getJob(name)`、`listJob(start, end)`、`countJob()` 查询已注册规则；`removeJob(name)` 删除持久规则（应用关闭时只调 `shutdown()`，不要删规则；重启后仍须重新注册处理函数）。
- 可通过 `schedule.subscribe(...)` 监听 `ScheduleStart`、`ScheduleEnd`、`ScheduleError`、`ScheduleSkipped`。

## 失败重试、中断恢复与优雅关闭

- **幂等是前提**：重试、停机恢复和重复提交都可能再次触发业务代码。数据库写入应配合唯一约束或幂等键，文件输出应先写临时文件再原子替换；业务写入与 `addJob()` 不在同一事务内，要求「提交后绝不丢任务」时请使用 [消息代理](message-broker.md) 的事务发件箱。
- **区分普通失败与停机中断**：`context.attempt` 统计实际执行次数（含中断恢复）。应用关闭调用 `executor.shutdown()` 时会中止 `context.signal`：
  - 普通任务在收到取消信号后调用 `context.signal.throwIfAborted()` 或抛出 `JobInterruptedError`（须在 `signal.aborted === true` 时），会被识别为 `'interrupted'` 并重新放回队列等待下次启动恢复，**不消耗 `attempts` 重试额度**；
  - 若业务函数正常返回，则视为已完成，不要在提交业务结果后再抛中断。
- **关闭顺序**：先关闭 `ScheduleExecutor`，再停止接受新的业务投递，最后关闭 `JobExecutor`（`JobExecutorServiceProvider.shutdown()` 会兜底关闭所有尚未关闭的执行器）。

## 工作线程执行计算密集任务

CPU 密集型计算（如大型文件解析、图像/压缩处理）不应阻塞主事件循环，可使用 `jobs.createWorker()`（配套 `@nocobase/jobs/worker`）将任务卸载到 Node.js Worker Thread：

```ts
// server/workers/build-report.ts（模块模式）
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context) {
    await context.reportProgress(50);
    // 执行 CPU 密集型计算
    await context.reportProgress(100);
  }
}
```

```ts
// 在 Provider 中注册工作线程任务
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- 除模块模式（`WorkerJob` / `WorkerScheduleJob` + `createWorkerRpc` 双向 RPC）外，也支持原生模式 `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })`（若使用 `transferList`，`workerOptions` 必须写成按次返回的函数）。
- `abortTimeout` 默认 `5000` 毫秒（`0` 表示取消时立即终止线程）；工作线程模块会在子线程重新加载，只应从宿主模块 `import type` 避免触发副作用。

## 验证与测试

单元测试可直接导入 `@nocobase/jobs/testing` 的 `createTestJobExecutorService()` 创建独立临时存储环境，无需启动完整应用，并用 `schedule.triggerNow()` 同步验证定时逻辑而不必等待真实时钟：

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('runs job retries and schedule triggerNow', async () => {
  const harness = await createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('test/reports');
  let runs = 0;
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
  expect(runs).toBe(1);
});
```

多实例竞争消费与故障恢复须在真实 Redis 环境下配合 `@nocobase/app-plugin-jobs-redis` 验证（见 [测试](../testing.md)）。
