---
title: 后台任务与服务端多语言
metaDescription: 在 NocoBase 3 插件中实现后台任务、定时执行、队列与事务性消息，并维护十语种服务端翻译以支持请求响应、结构化错误与按接收人本地化的外发消息。
---

插件通过宿主应用提供的任务、队列与消息代理服务执行异步工作，并在 `server/locales/` 中独立维护服务端文案。本篇同时覆盖两部分：在服务端 `ServiceProvider` 中选择并实现后台处理机制，以及在 HTTP 请求、结构化 API 错误与后台外发消息中正确绑定插件命名空间和语言。

框架级后台机制与应用配置见[后台队列与工作器](../../framework/background-queues-and-workers.md)和[后台任务与队列](../../app/server/background-tasks-and-queues.md)；客户端翻译见[客户端服务与多语言](../client/services-and-i18n.md)。

## 按语义选择后台机制

按交付语义而不是按顺手程度选择异步机制：

| 业务需求 | 选用机制 |
| --- | --- |
| 请求外执行一次、失败后自动重试的后台任务 | `@nocobase/jobs` 的 `JobExecutor`（默认首选） |
| 按 cron 或固定间隔重复执行、无需管理员在界面查看的任务 | `@nocobase/jobs` 的 `ScheduleExecutor` |
| 需要管理员在界面查看、启停和追踪的定时任务 | Scheduler 插件（`@nocobase/app-plugin-scheduler`） |
| 需要延迟、优先级、去重任务 ID、原子批处理、全局限流、取消运行中任务或单消息多处理器 | 通过 `queueServiceToken` 使用 `@nocobase/queue` |
| 仅在数据库事务提交后发布事件（Outbox）、按消息幂等写库（Inbox）、多订阅各自消费或跨系统事件 | 通过 `messageBrokerServiceToken` 使用 `@nocobase/message-broker` |

具体后端由宿主应用配置（单进程开发使用 `memory`，多实例生产使用 `redis`）。插件不要为自身任务覆盖全局应用配置；`defineServerPlugin()` 上旧版的 `queue: { jobs }` 字段已废弃且会被忽略。

## 使用 `JobExecutor` 实现一次性后台任务

### 1. 定义纯 JSON 载荷的任务类

在 `@nocobase/app-plugin-announcements` 中（`@nocobase/jobs`、`@nocobase/app-server` 和 `@nocobase/service-provider` 声明在 `peerDependencies`，路径相对于插件根目录），创建 `server/jobs/summary.ts`：

```ts
import { Job, type JobClass, type JobExecutionContext } from '@nocobase/jobs';

export interface SummaryPayload {
  readonly text: string;
}

export type WriteSummary = (summary: string, signal: AbortSignal) => Promise<void>;

export function createSummaryJob(
  writeSummary: WriteSummary,
): JobClass<SummaryPayload> {
  return class SummaryJob extends Job<SummaryPayload> {
    public static readonly jobName: string =
      '@nocobase/app-plugin-announcements/summary';

    public async execute(context: JobExecutionContext): Promise<void> {
      context.signal.throwIfAborted();
      const summary = Array.from(this.payload.text.trim()).slice(0, 80).join('');
      await writeSummary(summary, context.signal);
      await context.reportProgress(100);
    }
  };
}
```

`Job` 构造函数仅接受严格 JSON 载荷（通常传递业务记录 ID，切勿传入服务实例、请求上下文、连接或密钥）。业务服务通过所属 Provider 的工厂闭包注入，任务类本身从不直接解析容器。文件或类重构时须保持 `static jobName` 稳定，以便消费进程识别排队中的任务；及时响应 `context.signal`（中止时抛出 `signal.throwIfAborted()` 或 `JobInterruptedError` 会将任务退回等待而不消耗重试次数），且按“至少一次”语义保证业务写入幂等。

### 2. 在 Provider 中注册执行器与投递服务

创建 `server/jobs/provider.ts`：

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import type { JobClass, JobExecutor, JobReceipt } from '@nocobase/jobs';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceContainer,
  type ServiceToken,
} from '@nocobase/service-provider';

import { createSummaryJob, type SummaryPayload } from './summary.js';

export interface AnnouncementSummaryJobs {
  enqueue(text: string): Promise<JobReceipt>;
}

export const announcementSummaryJobsToken: ServiceToken<AnnouncementSummaryJobs> =
  createServiceToken<AnnouncementSummaryJobs>(
    '@nocobase/app-plugin-announcements/summary-jobs',
  );

export interface AnnouncementJobsApplication {
  readonly container: ServiceContainer;
}

export class AnnouncementJobsProvider extends ServiceProvider<AnnouncementJobsApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/jobs';
  private executor: JobExecutor | undefined;
  private SummaryJob: JobClass<SummaryPayload> | undefined;
  private accepting: boolean = false;

  public override register(): void {
    this.app.container.singleton(announcementSummaryJobsToken, () => ({
      enqueue: async (text: string): Promise<JobReceipt> => {
        if (!this.accepting || !this.executor || !this.SummaryJob) {
          throw new Error('Announcement jobs are not ready.');
        }
        if (!text.trim() || text.length > 2000) {
          throw new Error('Invalid announcement text.');
        }
        return this.executor.addJob(new this.SummaryJob({ text }));
      },
    }));
  }

  public override async start(): Promise<void> {
    const logger = this.app.container
      .resolve(loggingToken)
      .getLogger('announcements');
    const service = this.app.container.resolve(jobExecutorServiceToken);
    this.SummaryJob = createSummaryJob(async (summary, signal) => {
      signal.throwIfAborted();
      logger.info({ summary }, 'Announcement summary generated');
    });
    this.executor = service.getJobExecutor('@nocobase/app-plugin-announcements');
    // 必须在 setup() 之前注册全部任务类，确保重启恢复的任务能找到处理器。
    this.executor.registerJob(this.SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    this.SummaryJob = undefined;
    await executor?.shutdown();
  }
}
```

将 `AnnouncementJobsProvider` 加入 `server/providers/index.ts`（或 `server/plugin.ts` 的 `serviceProviders`，避免重复添加），并在 `server/index.ts` 中公开导出 `announcementSummaryJobsToken` 与 `AnnouncementSummaryJobs`。

关键生命周期约束：

- 在调用 `executor.setup()` **之前**注册该消费端所需的全部任务类，并在 `setup()` 之前保存执行器引用以便启动失败时也能正常清理。
- 仅在 `setup()` 成功后开放投递，并在 `shutdown()` 开始时立即置 `accepting = false` 再等待 `executor.shutdown()`。切勿从插件关闭宿主应用的 `jobExecutorServiceToken` 或 `loggingToken`。
- `addJob()` 返回的 `JobReceipt`（`{ jobId, jobName, enqueuedAt }`）只代表后端已受理，不代表任务执行完成；如需查询进度请单独持久化状态记录。

### 3. 定时规则、队列与事务性消息

- **定时任务（`ScheduleExecutor`）**：通过 `service.getScheduleExecutor(scope)` 获取，在 `start()` 中调用 `addJob({ name, options: { cron, tz } | { every }, payload, execute })` 后执行 `setup()`，在 `shutdown()` 中关闭执行器。规则跨重启持久化，关闭时不要删除规则；耗时长的逻辑应转发给 `JobExecutor`。
- **任务队列（`@nocobase/queue`）**：通过 `@nocobase/app-server/queue` 解析 `queueServiceToken`，在 `boot()` 中使用 `queue.consumer('<package>/...').consume(withChannel(...))` 注册消费处理器，并在 `shutdown()` 中等待返回的注销函数。Redis 队列依赖商业插件 `@nocobase/app-plugin-queue-redis/server`。
- **事务性消息（`@nocobase/message-broker`）**：通过 `@nocobase/app-server/message-broker` 解析 `messageBrokerServiceToken`，在 `boot()` 中注册逻辑订阅（设置 `inbox: true`）并在 `shutdown()` 中注销；发布时在业务事务内调用 `publish(message, { transaction })` 并附带稳定 `messageId`（由 `@nocobase/app-plugin-message-broker` 提供 Outbox/Inbox 支持）。

### 4. 使用真实内存执行器测试任务

创建 `tests/server/jobs.test.ts`（将 `@nocobase/logging` 声明在 `devDependencies`）：

```ts
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import { createJobExecutorService } from '@nocobase/jobs';
import { createLogging } from '@nocobase/logging';
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it, vi } from 'vitest';

import {
  AnnouncementJobsProvider,
  announcementSummaryJobsToken,
} from '../../server/jobs/provider.js';

it('runs accepted jobs and stops accepting after shutdown', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'announcement-jobs-'));
  const jobs = createJobExecutorService(undefined, {
    appName: 'test',
    storagePath: directory,
  });
  const logging = createLogging();
  const log = vi
    .spyOn(logging.getLogger('announcements'), 'info')
    .mockImplementation(() => {});
  const container = new ServiceContainer();
  container.instance(jobExecutorServiceToken, jobs);
  container.instance(loggingToken, logging);

  const provider = new AnnouncementJobsProvider({ container });
  provider.register();
  const submit = container.resolve(announcementSummaryJobsToken);

  try {
    await expect(submit.enqueue('Hello')).rejects.toThrow('not ready');
    await provider.start();
    const receipt = await submit.enqueue('  Hello 👋  ');
    expect(receipt.jobName).toBe('@nocobase/app-plugin-announcements/summary');
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith(
        { summary: 'Hello 👋' },
        'Announcement summary generated',
      ),
    );
    await provider.shutdown();
    await expect(submit.enqueue('Hello')).rejects.toThrow('not ready');
  } finally {
    try {
      await provider.shutdown();
    } finally {
      try {
        await jobs.shutdown();
      } finally {
        await logging.close();
        await rm(directory, { recursive: true, force: true });
      }
    }
  }
});
```

同时覆盖非法输入、失败重试、中止信号、启动失败清理以及重复业务 ID 下的幂等性。

## 服务端多语言（`server/locales/`）

服务端文案独立存放在 `server/locales/`，通过 `server/plugin.ts` 的 `locales` 接入应用。禁止在服务端导入 `client/locales/`，也禁止在客户端导入 `server/locales/`。

### 1. 声明十语种服务端资源

创建插件时选择 `--with server.locales`，或在 `server/locales/` 下建立以 `en-US.ts` 为基准（导出 `LocaleResource<typeof enUS>` 类型）的完整十种 BCP 47 语言文件（`en-US`、`zh-CN`、`zh-TW`、`ja-JP`、`es-ES`、`pt-BR`、`fr-FR`、`de-DE`、`vi-VN`、`id-ID`），并在 `server/locales/index.ts` 中使用动态导入懒加载。在 `defineServerPlugin()` 中静态传入该加载器集合：

```ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import locales from './locales/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-notice-i18n',
  locales,
});

export default plugin;
```

将 `@nocobase/i18n` 声明在 `peerDependencies`。仅新增文件不会自动注册资源，宿主应用还必须在 `server/plugins.ts` 中注册插件的 `./server` 入口，见[插件清单与公开入口](../start/manifest-and-exports.md)。

### 2. 在 HTTP 请求与结构化 API 错误中翻译

应用服务端的 i18n 中间件会按“会话语言偏好 → `Accept-Language` → 应用默认语言”解析请求语种。Hono 上下文不会根据源码位置推断插件命名空间，因此必须向 `getRequestTranslator(context, namespace)` 显式传入完整插件包名：

```ts
import { ApiError } from '@nocobase/app-server/router';
import { getRequestLocale, getRequestTranslator } from '@nocobase/i18n/server';

const PLUGIN_NS = '@nocobase/app-plugin-notice-i18n';

// 在 App 挂载的 Hono 处理函数内：
const t = getRequestTranslator(context, PLUGIN_NS);
const locale = getRequestLocale(context) ?? 'en-US';

if (!record) {
  throw new ApiError({
    status: 'NOT_FOUND',
    reason: 'NOTICE_NOT_FOUND',
    domain: 'notice',
    message: `Notice ${id} was not found.`,
    localizedMessage: { locale, message: t('errors.notFound', { id }) },
  });
}
```

当领域服务在不接触 Hono 上下文的情况下抛出可翻译错误时，抛出 `@nocobase/i18n/server` 的 `AppI18nError`，并在路由器 `onError` 边界统一转换为标准 `ApiError`（保留稳定 `reason`、译文 `localizedMessage` 及 `metadata: { ns, key, params }`，方便客户端按 `ApiClientError.reason` 分支或按当前界面语言重新翻译）：

```ts
import { i18nToken } from '@nocobase/app-server/i18n';
import {
  ApiError,
  apiErrorHandler,
  apiErrorStatusFromHttp,
} from '@nocobase/app-server/router';
import {
  getRequestLocale,
  isAppI18nError,
  serializeI18nError,
  type AppI18nError,
} from '@nocobase/i18n/server';
import type { Context } from 'hono';

const i18n = container.resolve(i18nToken);

function toApiError(error: AppI18nError, context: Context): ApiError {
  const locale = getRequestLocale(context) ?? 'en-US';
  const serialized = serializeI18nError(i18n, error, locale);
  return new ApiError({
    status: apiErrorStatusFromHttp(error.status),
    reason: serialized.code,
    domain: 'notice',
    message: `${serialized.code}: ${serialized.ns}:${serialized.key}`,
    localizedMessage: { locale, message: serialized.message },
    metadata: {
      ns: serialized.ns,
      key: serialized.key,
      ...(serialized.params ? { params: serialized.params } : {}),
    },
    cause: error,
  });
}

router.onError((error, context) =>
  apiErrorHandler(
    isAppI18nError(error) ? toApiError(error, context) : error,
    context,
  ),
);
```

### 3. 在请求之外翻译（后台任务、邮件、通知、Webhook）

后台任务、定时作业、邮件、站内信和 Webhook 没有当前 HTTP 请求。在持有容器的分发器或队列处理器中解析 `@nocobase/app-server/i18n` 的 `i18nToken`（对于 `JobExecutor` 任务可通过 Provider 工厂闭包传入），按每位接收人的语言先调用 `ensureLocaleLoaded(locale)`，再按“命名空间在前、语种在后”的顺序调用 `getFixedT(namespace, locale)`：

```ts
const locale = recipient.appLang;

await i18n.ensureLocaleLoaded(locale);
const t = i18n.getFixedT('@nocobase/app-plugin-notice-i18n', locale);

await sendMail(recipient.email, {
  subject: t('mail.reportReady'),
});
```

跳过 `ensureLocaleLoaded(locale)` 不会抛错，但可能静默返回翻译键或回退语种。务必为每位接收人单独选择并加载语种，不要把触发操作者的语言套给所有接收人，也不要在并发任务间共享可变的“当前语言”状态。

### 4. 验证服务端多语言接入

在注册了真实 Server 插件的测试应用中，使用至少两种请求语言验证同一接口（检查 `localizedMessage`、稳定 `ApiError.reason` 与数据结构），验证不同非默认语种接收人的外发消息，并确认编译后的语言资源可在 `dist/` 中正常加载。详见[服务端多语言](../../app/server/localization.md)与[路由与 HTTP 接口](routes-and-apis.md)。
