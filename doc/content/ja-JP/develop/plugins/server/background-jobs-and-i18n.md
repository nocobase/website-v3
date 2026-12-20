---
title: バックグラウンドジョブとサーバー多言語対応
metaDescription: NocoBase 3 プラグインでバックグラウンドジョブ、定期実行、キュー、トランザクション連携メッセージを実装し、10 言語の Server ローカライズでリクエスト、構造化エラー、受信者別メッセージを翻訳します。
---

プラグインはホストアプリのジョブ、キュー、メッセージブローカーサービスを通じて非同期処理を実行し、`server/locales/` 配下でサーバー側の翻訳を独立管理します。このページでは、Server の `ServiceProvider` での非同期処理の選択と実装方法、および HTTP レスポンス、構造化 API エラー、バックグラウンド通知での名前空間とロケールの扱いを解説します。

フレームワークのバックグラウンド基盤とアプリ側設定は [バックグラウンドキューとワーカー](../../framework/background-queues-and-workers.md) および [バックグラウンドタスクとキュー](../../app/server/background-tasks-and-queues.md) を、Client 側の翻訳は [クライアントサービスと多言語対応](../client/services-and-i18n.md) を参照してください。

## 配信セマンティクスに応じてバックグラウンド機構を選ぶ

要件に最も合う実行機構を選択します。

| 要件 | 利用する機構 |
| --- | --- |
| リクエスト外で 1 回実行し、失敗時に再試行する処理 | `@nocobase/jobs` の `JobExecutor`（既定） |
| UI 上の管理を要しない cron または一定間隔の定期処理 | `@nocobase/jobs` の `ScheduleExecutor` |
| 管理者が画面で閲覧、有効化、無効化、追跡する定期処理 | Scheduler プラグイン（`@nocobase/app-plugin-scheduler`） |
| 遅延、優先度、重複排除用ジョブ ID、アトミックバッチ、全体レート制限、実行中キャンセル、複数ハンドラー | `queueServiceToken` 経由の `@nocobase/queue` |
| DB トランザクション確定時のみ発行（Outbox）、メッセージ単位の冪等 DB 更新（Inbox）、独立した複数購読、外部システム連携 | `messageBrokerServiceToken` 経由の `@nocobase/message-broker` |

バックエンドはホストアプリが設定します（単一プロセス開発は `memory`、複数インスタンス本番は `redis`）。プラグインが自分のジョブのためにアプリ全体設定を書き換えてはならず、`defineServerPlugin()` の旧 `queue: { jobs }` フィールドは廃止され無視されます。

## `JobExecutor` で単発ジョブを実装する

### 1. JSON ペイロードの Job クラスを定義する

`@nocobase/app-plugin-announcements`（`@nocobase/jobs`、`@nocobase/app-server`、`@nocobase/service-provider` を `peerDependencies` に宣言、パスはプラグインルート基準）に `server/jobs/summary.ts` を作成します。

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

`Job` コンストラクターは厳密な JSON ペイロードのみを受け取ります（サービス、リクエストコンテキスト、接続、シークレットは渡さず、通常はレコード ID を渡します）。必要なサービスは所有 Provider のファクトリークロージャーで注入し、ジョブ自身はコンテナを解決しません。`static jobName` はファイルやクラス名を変更しても変えず、`context.signal`（中断時は `signal.throwIfAborted()` や `JobInterruptedError` で再試行回数を消費せず待機へ戻す）を尊重し、少なくとも 1 回実行される前提で業務書き込みを冪等に保ちます。

### 2. Provider でエグゼキューターと投入サービスを登録する

`server/jobs/provider.ts` を作成します。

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
    // setup() の前にすべての Job クラスを登録し、再起動時の待機ジョブを処理できるようにする。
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

`AnnouncementJobsProvider` を `server/providers/index.ts`（または重複しないよう `server/plugin.ts` の `serviceProviders`）へ加え、`server/index.ts` から `announcementSummaryJobsToken` と `AnnouncementSummaryJobs` をエクスポートします。

重要なライフサイクルルール：

- `executor.setup()` の**前に**必要な Job クラスをすべて登録し、起動失敗時もクリーンアップできるよう `setup()` 前にエグゼキューター参照を保持します。
- `setup()` 成功後にのみ受付を開始し、`shutdown()` の冒頭で `accepting = false` にしてから `executor.shutdown()` を待機します。ホストの `jobExecutorServiceToken` や `loggingToken` 自体は閉じません。
- `addJob()` が返す `JobReceipt`（`{ jobId, jobName, enqueuedAt }`）は受付完了のみを示し、処理完了を意味しません。進捗照会が必要な場合は別途状態レコードを永続化します。

### 3. 定期ルール、キュー、トランザクション連携メッセージ

- **定期ジョブ（`ScheduleExecutor`）**：`service.getScheduleExecutor(scope)` を取得し、`start()` で `addJob({ name, options: { cron, tz } | { every }, payload, execute })` を登録してから `setup()` を呼び、`shutdown()` で停止します。ルールは再起動をまたいで永続化されるため停止時に削除せず、長時間処理は `JobExecutor` へ委譲します。
- **キュー（`@nocobase/queue`）**：`@nocobase/app-server/queue` から `queueServiceToken` を解決し、`boot()` で `queue.consumer('<package>/...').consume(withChannel(...))` を登録して、`shutdown()` で解除関数を待機します。Redis キューには商用プラグイン `@nocobase/app-plugin-queue-redis/server` が必要です。
- **トランザクション連携メッセージ（`@nocobase/message-broker`）**：`@nocobase/app-server/message-broker` から `messageBrokerServiceToken` を解決し、`boot()` で論理購読（`inbox: true`）を登録して `shutdown()` で解除します。発行は業務トランザクション内で安定した `messageId` を添えて `publish(message, { transaction })` を呼び出します（`@nocobase/app-plugin-message-broker` の Outbox と Inbox を利用）。

### 4. 実メモリーエグゼキューターでテストする

`tests/server/jobs.test.ts` を作成します（`@nocobase/logging` は `devDependencies` に宣言します）。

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

不正入力、失敗後の再試行、中断シグナル、起動失敗時のクリーンアップ、同一業務 ID に対する冪等性も合わせて検証します。

## サーバー多言語対応（`server/locales/`）

サーバー側の翻訳は独立した `server/locales/` で管理し、`server/plugin.ts` の `locales` で登録します。Server から `client/locales/` を、Client から `server/locales/` をインポートしないでください。

### 1. 10 言語の Server リソースを宣言する

プラグイン作成時に `--with server.locales` を選ぶか、`server/locales/` に基準となる `en-US.ts`（`LocaleResource<typeof enUS>` 型をエクスポート）と対応 10 言語の BCP 47 ファイル（`en-US`、`zh-CN`、`zh-TW`、`ja-JP`、`es-ES`、`pt-BR`、`fr-FR`、`de-DE`、`vi-VN`、`id-ID`）、および動的インポートによる `server/locales/index.ts` を用意し、`defineServerPlugin()` に渡します。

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

`@nocobase/i18n` は `peerDependencies` に宣言します。ファイルを置いただけでは登録されず、ホストアプリの `server/plugins.ts` で `./server` エントリを登録する必要があります（[マニフェストと公開エントリ](../start/manifest-and-exports.md)）。

### 2. HTTP リクエストと構造化 API エラーを翻訳する

アプリサーバーの i18n ミドルウェアは、セッション設定、`Accept-Language`、アプリ既定値の順でリクエスト言語を決定します。Hono コンテキストはソース所有者から名前空間を推測しないため、`getRequestTranslator(context, namespace)` にプラグインの完全なパッケージ名を明示します。

```ts
import { ApiError } from '@nocobase/app-server/router';
import { getRequestLocale, getRequestTranslator } from '@nocobase/i18n/server';

const PLUGIN_NS = '@nocobase/app-plugin-notice-i18n';

// アプリにマウントされた Hono ハンドラー内：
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

ドメインサービスが Hono コンテキストへ依存せず翻訳可能エラーを返す場合は、`@nocobase/i18n/server` の `AppI18nError` を投げ、ルーターの `onError` 境界で標準 `ApiError`（安定した `reason`、訳文の `localizedMessage`、Client 側で再翻訳できる `metadata: { ns, key, params }`）へ変換します。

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

### 3. リクエスト外で翻訳する（ジョブ、メール、通知、Webhook）

バックグラウンドジョブ、定期処理、メール、通知、Webhook には現在の HTTP リクエストがありません。コンテナを持つディスパッチャーやキューハンドラー（`JobExecutor` ジョブでは Provider のファクトリークロージャー経由で渡す）で `@nocobase/app-server/i18n` の `i18nToken` を解決し、受信者ごとのロケールで `ensureLocaleLoaded(locale)` を呼んでから `getFixedT(namespace, locale)`（第 1 引数が名前空間、第 2 引数がロケール）を取得します。

```ts
const locale = recipient.appLang;

await i18n.ensureLocaleLoaded(locale);
const t = i18n.getFixedT('@nocobase/app-plugin-notice-i18n', locale);

await sendMail(recipient.email, {
  subject: t('mail.reportReady'),
});
```

`ensureLocaleLoaded(locale)` を省くと例外を投げずにキー文字列やフォールバック文言が返ることがあります。起動ユーザーの言語を全受信者へ使い回さず、並行処理間で可変の現在言語状態も共有しないでください。

### 4. Server 多言語統合を検証する

実際の Server プラグインを登録したテストアプリで、少なくとも 2 言語のリクエストを投げて `localizedMessage` と安定した `ApiError.reason`、レスポンス形式を検証し、非既定ロケールの複数受信者向けバックグラウンドメッセージと `dist/` からのロケール読み込みを確認します。詳細は [サーバー多言語対応](../../app/server/localization.md) と [ルートと HTTP API](routes-and-apis.md) を参照してください。
