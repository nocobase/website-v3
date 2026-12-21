---
title: Background jobs and server localization
metaDescription: Define NocoBase 3 plugin background jobs, schedules, queues, and transactional messages, and implement ten-language Server localization for HTTP requests, structured API errors, and recipient-scoped background messages.
---

Plugins execute asynchronous work through the host application's jobs, queue, and message broker services, and maintain server-side translations independently under `server/locales/`. This guide covers both: choosing and implementing background work inside a Server `ServiceProvider`, and translating HTTP responses, structured API errors, and outbound background messages in the right namespace and locale.

For framework-level background engines and application setup, see [Background queues and workers](../../framework/background-queues-and-workers.md) and [Background tasks and queues](../../app/server/background-tasks-and-queues.md). For browser-side translations, see [Client services and localization](../client/services-and-i18n.md).

## Choose the right background mechanism

Select the mechanism based on delivery semantics rather than whichever API looks closest:

| Requirement | Mechanism |
| --- | --- |
| One-off work outside the HTTP request that retries on failure | `JobExecutor` from `@nocobase/jobs` (default choice) |
| Recurring cron or interval work not tracked by administrators in the UI | `ScheduleExecutor` from `@nocobase/jobs` |
| Recurring work administrators view, enable, disable, and audit | Scheduler plugin (`@nocobase/app-plugin-scheduler`) |
| Delay, priority, deduplicating job ID, atomic batch, global rate limit, running-job cancellation, or multiple handlers per message | `@nocobase/queue` via `queueServiceToken` |
| Business events published only if a DB transaction commits (outbox), idempotent DB consumers (inbox), independent multi-subscriptions, or cross-system events | `@nocobase/message-broker` via `messageBrokerServiceToken` |

The host App chooses and configures the backend (`memory` for single-process development, `redis` for multi-instance production). A plugin never replaces global App backend configuration for its own tasks, and the legacy `queue: { jobs }` field on `defineServerPlugin()` is deprecated and ignored.

## Implement one-off jobs with `JobExecutor`

### 1. Define a Job class with a JSON payload

In `@nocobase/app-plugin-announcements` (declare `@nocobase/jobs`, `@nocobase/app-server`, and `@nocobase/service-provider` in `peerDependencies`; paths relative to plugin root), create `server/jobs/summary.ts`:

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

A `Job` constructor accepts only strict JSON payloads (pass record IDs rather than services, request contexts, connections, or secrets). Bind Services through a factory closure in the owning Provider; jobs never resolve the container directly. Keep `static jobName` stable across file or class renames so queued tasks remain recognizable, honor `context.signal` (`signal.throwIfAborted()` or `JobInterruptedError` returns an interrupted job to waiting without consuming an attempt), and make business writes idempotent because execution is at-least-once.

### 2. Register the executor and submission service in a Provider

Create `server/jobs/provider.ts`:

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
    // Register every job class before setup() so queued tasks find their handler.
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

Include `AnnouncementJobsProvider` in `server/providers/index.ts` (or `serviceProviders` in `server/plugin.ts` without duplicating it), and re-export `announcementSummaryJobsToken` and `AnnouncementSummaryJobs` from `server/index.ts`.

Key lifecycle rules:

- Register every job class on the executor **before** calling `executor.setup()`, and store the executor reference before `setup()` so failed startup still cleans up.
- Only accept submissions after `setup()` succeeds, and flip `accepting = false` before awaiting `executor.shutdown()`. Never shut down the host App's `jobExecutorServiceToken` or `loggingToken`.
- `addJob()` returns a `JobReceipt` (`{ jobId, jobName, enqueuedAt }`), which proves backend acceptance rather than completion; persist a status record separately if users query job progress.

### 3. Schedules, queues, and transactional messages

- **Recurring jobs (`ScheduleExecutor`)**: obtain via `service.getScheduleExecutor(scope)`, call `addJob({ name, options: { cron, tz } | { every }, payload, execute })` in `start()`, then `setup()`, and `shutdown()` in `shutdown()`. Rules persist across restarts; do not delete them during shutdown, and offload long-running work to a `JobExecutor`.
- **Queues (`@nocobase/queue`)**: resolve `queueServiceToken` from `@nocobase/app-server/queue`, register handlers with `queue.consumer('<package>/...').consume(withChannel(...))` in `boot()`, and await the returned unregister function in `shutdown()`. Redis queues require the commercial `@nocobase/app-plugin-queue-redis/server` plugin.
- **Transactional messages (`@nocobase/message-broker`)**: resolve `messageBrokerServiceToken` from `@nocobase/app-server/message-broker`, register logical subscriptions (`consume()` with `inbox: true`) in `boot()`, await unregister in `shutdown()`, and publish inside business transactions via `publish(message, { transaction })` with a stable `messageId` (backed by `@nocobase/app-plugin-message-broker`'s outbox/inbox tables).

### 4. Test background jobs with a real memory executor

Create `tests/server/jobs.test.ts` (declaring `@nocobase/logging` in `devDependencies`):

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

Also cover invalid input, retries after failure, aborted signals, setup failures, and idempotency on repeated business IDs.

## Server localization (`server/locales/`)

Server translations live in their own `server/locales/` directory and are registered through `locales` in `server/plugin.ts`. Never import `client/locales/` from Server code or `server/locales/` from Client code.

### 1. Declare ten-language Server resources

Select `--with server.locales` when creating a plugin, or create `server/locales/` with `en-US.ts` defining the canonical `LocaleResource<typeof enUS>` type, complete translations for all ten BCP 47 locales (`en-US`, `zh-CN`, `zh-TW`, `ja-JP`, `es-ES`, `pt-BR`, `fr-FR`, `de-DE`, `vi-VN`, `id-ID`), and lazy loaders in `server/locales/index.ts`. Pass the loader map statically into `defineServerPlugin()` (each language stays lazy through its dynamic import):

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

Declare `@nocobase/i18n` in `peerDependencies`. Adding files alone does not register resources; the host App must register the plugin's `./server` entry in `server/plugins.ts`. See [Manifest and public exports](../start/manifest-and-exports.md).

### 2. Translate inside HTTP requests and structured API errors

The App Server i18n middleware resolves request language from session preference, `Accept-Language`, and App default. Because Hono context does not infer plugin ownership, always pass the plugin's full package name as the namespace to `getRequestTranslator(context, namespace)`:

```ts
import { ApiError } from '@nocobase/app-server/router';
import { getRequestLocale, getRequestTranslator } from '@nocobase/i18n/server';

const PLUGIN_NS = '@nocobase/app-plugin-notice-i18n';

// Inside an App-mounted Hono handler:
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

When domain services throw errors without touching Hono context, throw `AppI18nError` from `@nocobase/i18n/server` and translate it at the HTTP router boundary into a standard `ApiError` carrying `reason`, `localizedMessage`, and `metadata: { ns, key, params }` (so Clients can branch on `ApiClientError.reason` or retranslate into their active UI locale):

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

### 3. Translate outside a request (jobs, mail, notifications, webhooks)

Background jobs, scheduled tasks, emails, notifications, and webhooks have no incoming HTTP request. Resolve `i18nToken` from `@nocobase/app-server/i18n` in a Container-owned dispatcher or queue handler (or inject it via the Provider factory closure for `JobExecutor` jobs), choose each recipient's own locale, explicitly load it with `ensureLocaleLoaded(locale)`, and then call `getFixedT(namespace, locale)` (namespace first, locale second):

```ts
const locale = recipient.appLang;

await i18n.ensureLocaleLoaded(locale);
const t = i18n.getFixedT('@nocobase/app-plugin-notice-i18n', locale);

await sendMail(recipient.email, {
  subject: t('mail.reportReady'),
});
```

Skipping `ensureLocaleLoaded(locale)` fails silently by returning keys or fallback copy. Always resolve and load per recipient rather than reusing the triggering user's language or storing mutable current-language state across concurrent jobs.

### 4. Verify Server localization integration

Test the registered Server plugin inside a real App fixture across at least two request languages (checking `localizedMessage` alongside stable `ApiError.reason` and response shape), verify outbound messages for multiple recipients with different non-default locales, and confirm compiled locale modules remain loadable from `dist/`. See [Server localization](../../app/server/localization.md) and [Routes and HTTP APIs](routes-and-apis.md).
