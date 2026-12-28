---
title: Worker 线程
deprecated: true
---

[后台任务](jobs.md)和[任务队列](task-queues.md)的处理函数默认运行在主线程。处理函数中的长时间同步计算会阻塞事件循环，在计算结束前，应用无法响应其他请求。`@nocobase/jobs` 和 `@nocobase/queue` 都提供 `createWorker`，可以把这类计算放到 Node.js 的 Worker 线程中运行，同时保留原有的投递、重试和关闭流程。两者都基于 `@nocobase/worker-thread`，要求 Node.js 24 或更高版本。

## 什么时候使用 Worker 线程

适合 CPU 密集的处理，例如压缩或生成文件、汇总大量记录、解析大文档。主要时间花在等待数据库、HTTP 或文件读写的处理不会阻塞事件循环，继续在主线程运行即可。

每次执行（后台任务的每次尝试、定时任务的每次触发、队列消息的每次处理和重试）都会启动一个新的 Worker 线程，执行结束后线程退出，没有线程池。启动 Worker 线程有固定开销，耗时很短的处理不值得放进 Worker 线程。

Worker 线程不改变排队方式：并发、重试、持久化和恢复仍由执行器或队列及其后端负责，不会多出第二层队列或额外的重试。同时运行的 Worker 线程数等于同时进行的执行数：

- 后台任务中，执行器的 `concurrency` 同时限制它运行的 Worker 线程数。
- 任务队列中，每条消息上每个匹配的 Worker 处理器各占一个 Worker 线程。`concurrency` 为 4、有两个匹配的 Worker 处理器时，最多同时运行 8 个 Worker 线程。

## 在后台任务中使用

下面的例子用 Brotli 压缩订单导出文件。`brotliCompressSync` 是同步的 CPU 密集操作，放在主线程会阻塞请求，放在 Worker 线程中则不会。

### 声明普通任务

每个 Worker 任务放在单独的模块中，并从 `@nocobase/jobs/worker` 导入声明类型。普通任务继承 `WorkerJob<TPayload>`，而不是 `Job`：

```ts
// server/order-exports/compress.worker.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export interface CompressExportInput {
  readonly filePath: string;
}

export default class CompressExportJob extends WorkerJob<CompressExportInput> {
  static readonly jobName = 'orders.compress-export';

  override async execute({
    signal,
    reportProgress,
  }: JobExecutionContext): Promise<void> {
    const contents = await readFile(this.payload.filePath, { signal });
    signal.throwIfAborted();
    // 同步压缩在 Worker 线程中执行，不阻塞主线程
    const compressed = brotliCompressSync(contents);
    await writeFile(`${this.payload.filePath}.br`, compressed, { signal });
    await reportProgress(100);
  }
}
```

类必须声明自己的 `static readonly jobName`，规则与普通任务相同。`execute` 接收常规的 `JobExecutionContext`，可以读取 `signal`、`jobId`、`attempt`，并通过 `reportProgress` 报告进度。Worker 线程中可以直接使用 `node:fs`、`node:zlib` 等 Node.js 模块，但拿不到应用的服务容器和数据库连接；需要业务数据时见[调用主线程服务](#调用主线程服务)。

`WorkerJob` 不是 `Job`，不能直接注册，要先经过 `createWorker` 转换。

### 声明定时任务

定时任务仍是带 `name`、`options` 和 `payload` 的对象，用 `WorkerScheduleJob<TPayload>` 标注类型。下面的规则每天凌晨压缩导出目录中尚未压缩的 CSV 文件：

```ts
// server/order-exports/compress.schedule.worker.ts
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerScheduleJob } from '@nocobase/jobs/worker';

const schedule: WorkerScheduleJob<{ directory: string }> = {
  name: 'nightly-export-compression',
  options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
  payload: { directory: '/data/order-exports' },
  async execute({ signal }) {
    const names = await readdir(this.payload.directory);
    const pending = names.filter(
      (name) => name.endsWith('.csv') && !names.includes(`${name}.br`),
    );
    for (const name of pending) {
      signal.throwIfAborted();
      const filePath = join(this.payload.directory, name);
      const contents = await readFile(filePath, { signal });
      await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
    }
  },
};

export default schedule;
```

触发时 `execute` 的 `this` 指向声明的对象，因此可以读取 `this.payload`。上下文是常规的 `ScheduleExecutionContext`，没有进度和尝试次数。示例中的目录只作演示，实际应使用应用配置的存储目录。时间参数见[定时任务](scheduling.md)。

### 注册与投递

从宿主的 `jobExecutorServiceToken` 取得服务，把 Worker 模块的文件 URL 和导出的类型传给 `createWorker`：

```ts
// server/order-exports/start.ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressSchedule from './compress.schedule.worker.js';
import type CompressExportWorker from './compress.worker.js';

export async function startExportCompression(container: ServiceResolver) {
  const jobs = container.resolve(jobExecutorServiceToken);

  const CompressExportJob = await jobs.createWorker<
    typeof CompressExportWorker
  >(new URL('./compress.worker.js', import.meta.url));
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(CompressExportJob);
  await executor.setup();

  const schedule = await jobs.createWorker<typeof compressSchedule>(
    new URL('./compress.schedule.worker.js', import.meta.url),
  );
  const scheduler = jobs.getScheduleExecutor('@example/orders');
  await scheduler.addJob(schedule);
  await scheduler.setup();

  return {
    executor,
    scheduler,
    compress: (filePath: string) =>
      executor.addJob(new CompressExportJob({ filePath })),
  };
}
```

`createWorker` 在主线程导入模块，检查导出并读取 `jobName`，或者定时任务的 `name`、`options` 和 `payload`；它不运行 `execute`，也不启动 Worker 线程。载荷类型从导出推断，投递时不用重复声明。

- 普通任务得到一个继承 `Job` 的类，`registerJob` 和 `addJob` 都要使用这同一个类。每次调用 `createWorker` 都会返回新类，执行器会拒绝同名的第二个类，所以只创建一次并保存下来。
- 定时任务得到普通的 `ScheduleJob` 对象，交给 `ScheduleExecutor.addJob`，规则比较和更新方式与其他定时任务相同。
- URL 指向运行时实际加载的文件。TypeScript 编译后应指向输出的 `.js` 文件。
- 模块用具名导出时，通过 `exportName` 选择导出，默认是 `default`。

和其他后台任务一样，在 Provider 的 `start()` 中调用启动函数并保存执行器，业务代码通过保存的类投递，`shutdown()` 中关闭执行器。投递回执、载荷限制和执行器生命周期见[后台任务](jobs.md)。

## 在任务队列中使用

### 编写消费函数

消费函数放在单独的模块中，作为默认导出。参数与普通消费处理器相同：

```ts
// server/order-exports/compress.consumer.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerConsumeHandler } from '@nocobase/queue';

const consume: WorkerConsumeHandler<{ filePath: string }> = async (
  _channel,
  { filePath },
  signal,
) => {
  const contents = await readFile(filePath, { signal });
  signal.throwIfAborted();
  // 同步压缩在 Worker 线程中执行，不阻塞主线程
  await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
};

export default consume;
```

队列忽略返回值；写文件等必须完成的操作，要在返回前等待完成。

### 注册消费者

`queue.createWorker` 同步返回一个普通的消费处理器，可以像其他处理器一样用 `withChannel` 筛选通道：

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressConsumer from './compress.consumer.js';

export function consumeExportCompression(container: ServiceResolver) {
  const queue = container.resolve(queueServiceToken);
  const handler = queue.createWorker<typeof compressConsumer>(
    new URL('./compress.consumer.js', import.meta.url),
  );
  return queue.consumer('orders').consume(withChannel('compress', handler));
}

export async function requestExportCompression(
  container: ServiceResolver,
  filePath: string,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('compress', { filePath });
}
```

注册时不加载模块，处理消息时才在 Worker 线程中加载默认导出。与其他消费者一样，在 Provider 的 `boot()` 中注册并保存返回的注销函数，关闭时等待它完成；投递在队列启动后进行。注销会等待已开始的处理结束，包括其中的 Worker 线程退出。

## 调用主线程服务

Worker 线程中拿不到应用的服务容器、数据库连接或请求上下文。需要读写业务数据时，由主线程定义一组方法，通过 `createWorkerRpc` 交给 `createWorker`，Worker 线程再通过 `host` 调用这些方法。下面的例子按客户汇总一个销售渠道的订单金额：Worker 线程向主线程读取订单明细，在 Worker 线程中计算，再交给主线程保存。

先在主线程一侧定义方法。`OrderSummaryServices` 由应用提供，可以是 Repository 或业务服务；`createOrderSummaryHost` 只暴露 Worker 线程需要的两个方法：

```ts
// server/order-summary/host.ts
export interface OrderLine {
  readonly customerId: string;
  readonly amount: number;
}

export interface OrderSummaryServices {
  readonly orders: {
    listLines(salesChannel: string): Promise<OrderLine[]>;
  };
  readonly summaries: {
    save(salesChannel: string, totals: Record<string, number>): Promise<void>;
  };
}

export function createOrderSummaryHost(services: OrderSummaryServices) {
  return {
    loadOrderLines: (salesChannel: string) =>
      services.orders.listLines(salesChannel),
    saveSummary: (salesChannel: string, totals: Record<string, number>) =>
      services.summaries.save(salesChannel, totals),
  };
}

export type OrderSummaryHost = ReturnType<typeof createOrderSummaryHost>;
```

Worker 模块用第二个类型参数声明需要的主线程方法，并通过 `execute` 的第二个参数取得 `host`。在 Worker 线程中，每个主线程方法都返回 Promise：

```ts
// server/order-summary/summary.worker.ts
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob, type WorkerContext } from '@nocobase/jobs/worker';

import type { OrderSummaryHost } from './host.js';

export default class OrderSummaryJob extends WorkerJob<
  { salesChannel: string },
  OrderSummaryHost
> {
  static readonly jobName = 'orders.summary';

  override async execute(
    { signal }: JobExecutionContext,
    { host }: WorkerContext<OrderSummaryHost>,
  ): Promise<void> {
    const lines = await host.loadOrderLines(this.payload.salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const line of lines) {
      totals[line.customerId] = (totals[line.customerId] ?? 0) + line.amount;
    }
    await host.saveSummary(this.payload.salesChannel, totals);
  }
}
```

注册时用 `createWorkerRpc` 包装这些方法，作为 `rpc` 传给 `createWorker`：

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { createWorkerRpc } from '@nocobase/worker-thread';

import { createOrderSummaryHost, type OrderSummaryServices } from './host.js';
import type OrderSummaryWorker from './summary.worker.js';

export async function startOrderSummaries(
  container: ServiceResolver,
  services: OrderSummaryServices,
) {
  const jobs = container.resolve(jobExecutorServiceToken);
  const rpc = createWorkerRpc(createOrderSummaryHost(services));
  const OrderSummaryJob = await jobs.createWorker<typeof OrderSummaryWorker>(
    new URL('./summary.worker.js', import.meta.url),
    { rpc },
  );
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(OrderSummaryJob);
  await executor.setup();
  return { executor, OrderSummaryJob };
}
```

定时任务的写法相同：`WorkerScheduleJob<TPayload, THost>` 的 `execute` 同样从第二个参数取得 `host`。任务队列中，`host` 位于消费函数的第四个参数，注册时同样传入 `rpc`：

```ts
const consume: WorkerConsumeHandler<{ salesChannel: string }, OrderSummaryHost> =
  async (_channel, { salesChannel }, signal, { host }) => {
    const lines = await host.loadOrderLines(salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const { customerId, amount } of lines) {
      totals[customerId] = (totals[customerId] ?? 0) + amount;
    }
    await host.saveSummary(salesChannel, totals);
  };

const handler = queue.createWorker<typeof consume>(
  new URL('./summary.consumer.js', import.meta.url),
  { rpc: createWorkerRpc(createOrderSummaryHost(services)) },
);
```

调用 `createWorkerRpc` 的应用或插件要把 `@nocobase/worker-thread` 声明为依赖。

- `createWorkerRpc` 接收由函数和嵌套命名空间组成的普通对象，只有对象自身可枚举的函数属性能被调用，`then` 不能用作命名空间名。只暴露 Worker 线程需要的方法，并在这些方法中校验参数和权限。
- Worker 模块声明的主线程类型在 `createWorker` 处做类型检查：缺少方法或签名不兼容时编译失败。不调用主线程方法的 Worker 模块可以不传 `rpc`。提供的方法可以多于某个 Worker 模块需要的，同一组方法可以供多个 Worker 模块共用。
- 参数和返回值经过结构化克隆，只传 ID 和记录这类数据，不传服务对象、函数或连接。
- 一次主线程调用默认最多等待 30 秒。超时、取消或 Worker 线程结束只会停止 Worker 线程一侧的等待，主线程上已经开始的操作仍可能完成并提交。支持取消的操作应接收取消信号，可能被重试的写入要保持幂等。

## 编写 Worker 模块的注意事项

- **模块会被加载多次。** 每次执行都会在新的 Worker 线程中重新加载模块，后台任务的 `createWorker` 还会先在主线程导入一次。主线程和 Worker 线程之间不共享类、单例或静态状态，每次执行开始时模块状态都是全新的。
- **顶层只放声明。** 不要在模块顶层建立连接、启动定时器、调用 `defineWorker` 或执行计算。
- **只按类型导入主线程服务。** 模块的依赖也会在 Worker 线程中加载，因此主线程一侧的服务和 `host.ts` 这类文件只用 `import type` 导入。
- **数据会被复制。** 后台任务的载荷以结构化克隆传入 Worker 线程；队列消息先经过队列的 JSON 序列化，再传入 Worker 线程。在 Worker 线程中修改它们不会影响主线程。
- **文件扩展名以运行时为准。** 使用 TypeScript 构建时，`new URL()` 和导入路径都写编译后的 `.js`。

## 原生 Worker 入口

不经过后台任务或任务队列，也可以用 `@nocobase/worker-thread` 的 `runWorker` 直接在 Worker 线程中执行一次计算，并在主线程等待结果。例如导入订单 CSV 前，在 Worker 线程中解析并校验整个文件，再把结果返回给接口。

入口文件在顶层调用一次 `defineWorker`，处理函数接收任务数据和 Worker 上下文，返回值就是结果：

```ts
// server/order-imports/validate-worker.ts
import { readFile } from 'node:fs/promises';

import { defineWorker } from '@nocobase/worker-thread/worker';

export interface ValidateTask {
  readonly filePath: string;
}

export interface ValidateResult {
  readonly rows: number;
  readonly errors: string[];
}

defineWorker<ValidateTask, ValidateResult>(async ({ filePath }, { signal }) => {
  const text = await readFile(filePath, { encoding: 'utf8', signal });
  const lines = text.split('\n').filter((line) => line.length > 0);
  const errors: string[] = [];
  for (const [index, line] of lines.entries()) {
    const [orderNo, , amount] = line.split(',');
    if (!orderNo || Number.isNaN(Number(amount))) {
      errors.push(`Line ${index + 1}: invalid order row`);
    }
  }
  return { rows: lines.length, errors };
});
```

主线程用 `runWorker` 启动 Worker 线程。每次调用启动一个新的 Worker 线程，等它退出后才返回结果：

```ts
// server/order-imports/validate.ts
import { runWorker } from '@nocobase/worker-thread';

import type { ValidateResult, ValidateTask } from './validate-worker.js';

export async function validateOrderImport(
  filePath: string,
  signal: AbortSignal,
): Promise<ValidateResult> {
  const outcome = await runWorker<ValidateTask, ValidateResult>({
    entry: new URL('./validate-worker.js', import.meta.url),
    task: { filePath },
    signal,
    taskTimeout: 60_000,
  });
  if (outcome.status === 'done') return outcome.value;
  if (outcome.status === 'failed') throw outcome.error;
  throw signal.reason;
}
```

`runWorker` 返回三种结果：`done` 带返回值，`failed` 带错误，`interrupted` 表示 `signal` 中止。它不限制并发，由请求触发时要自己控制同时运行的 Worker 线程数，避免大量请求同时启动线程。

| 选项 | 含义 |
| --- | --- |
| `entry` | `new Worker` 接受的任何形式：绝对路径、相对工作目录的路径、`file:` 或 `data:` URL，或配合 `workerOptions: { eval: true }` 的源码。只使用服务端自己的可信入口 |
| `task` | 传给处理函数的数据，经过结构化克隆 |
| `signal` | 中止时通知 Worker 线程；已中止时不启动 Worker 线程 |
| `abortTimeout` | 中止后等待 Worker 线程自行结束的毫秒数，超时则终止，默认 5000，`0` 表示立即 |
| `startupTimeout` | 等待入口完成握手的毫秒数，默认 30000 |
| `taskTimeout` | 握手后执行的最长毫秒数，超时则终止 Worker 线程；默认不限制 |
| `onProgress` | 接收处理函数通过 `reportProgress` 报告的进度；不提供时进度被丢弃 |
| `rpc` | `createWorkerRpc` 创建的主线程方法，用法见[调用主线程服务](#调用主线程服务) |
| `workerOptions` | 原样传给 `new Worker`。传递缓冲区或端口时提供函数，为每次执行生成新的 `workerData` 和 `transferList` |

后台任务和任务队列的 `createWorker` 也接受 `mode: 'native'`，用于包装这种 `defineWorker` 入口。后台任务需要另外提供 `type: 'job'` 和 `name`，或者 `type: 'schedule'` 以及 `name`、`options`、`payload`；任务队列的入口接收 `{ channel, message }`。详细输入格式见下方的接口链接。

## 失败、取消与关闭

Worker 线程中抛出的错误会带着名称、消息、堆栈以及可克隆的 `code` 和 `cause` 回到主线程。以下情况都算作一次失败，按后台任务的 `attempts` 或队列的重试设置处理：

- 处理函数抛出错误
- 模块导出无效或 Worker 线程启动失败
- 载荷无法克隆，或 Worker 线程中出现未捕获的异常
- Worker 线程没有返回结果就退出
- 主线程方法调用失败

后台任务中，这类失败的事件原因为 `execute-failed`。队列中，Worker 处理器失败与其他处理器失败一样，会让整条消息重试，见[消费语义](task-queues.md#消费语义)。

取消和关闭时，后台任务与任务队列的处理不同：

| 情况 | 后台任务 | 任务队列 |
| --- | --- | --- |
| 执行器或队列关闭 | Worker 线程的 `signal` 中止；超过 `abortTimeout`（默认 5000 毫秒，`0` 表示立即）仍未结束时终止 Worker 线程 | 先等待队列配置的关闭时长，再停止 Worker 线程，被中断的消息回到等待状态 |
| 主动取消 | 无单独取消接口 | 管理器 `cancelJob()` 立即终止 Worker 线程，消息失败且不重试 |
| 中断后的结果 | 普通任务保留原任务 ID，下次启动时恢复，不消耗尝试次数；定时任务的这次触发失败，规则保留 | 关闭前已经返回结果的消息保持完成 |

纯同步的计算看不到中止信号，例如正在执行的 `brotliCompressSync`，只能在宽限期后被终止。后台任务中，被中止的普通任务只要仍然正常完成，就按完成处理；中止后出现的其他错误，例如处理函数自己的超时导致的 `AbortError`，仍算作普通失败。

Worker 线程被终止后，它发起的主线程操作仍可能继续执行，因此写入要保持幂等，可以使用后台任务的 `jobId` 或稳定的业务键。

## 接口与实现

- [Jobs worker threads](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/README.md#running-cpu-heavy-work-in-worker-threads)
- [Jobs worker examples](https://github.com/nocobase/nocobase/tree/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/examples)
- [Queue Worker handlers](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/README.md#running-cpu-intensive-handlers-in-worker-threads)
- [Queue Worker example](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/examples/with-rpc.ts)
- [Worker thread runner](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/worker-thread/README.md)
