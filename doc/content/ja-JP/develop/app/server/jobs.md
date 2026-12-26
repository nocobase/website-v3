---
title: バックグラウンドジョブ
metaDescription: "NocoBase 3 サーバーで @nocobase/jobs と jobExecutorServiceToken を使って単発ジョブと定期ジョブを実行する方法：厳格な backends 設定、JobExecutor、ScheduleExecutor、ScheduleJob.meta、triggerNow、ワーカースレッド、Enterprise Redis バックエンド。"
---

`@nocobase/jobs` と `@nocobase/app-server/jobs` は、NocoBase 3 における標準バックグラウンド実行基盤です。単発の非同期処理（`JobExecutor`）とコード定義の定期処理（`ScheduleExecutor`）を提供します。デフォルトテンプレートでは `server/app.ts` に `JobExecutorServiceProvider`、`server/config/jobs.ts` に単一プロセス `memory` 設定が組み込まれています。

## 実行方式の選び方

| 要件 | 推奨方式 | 理由 |
| --- | --- | --- |
| レポート出力、バッチ生成、低速な外部同期 | `JobExecutor`（本ページ） | 型付きジョブクラス、進捗通知（`0..100`）、グレースフル停止時の中断復旧 |
| 日次集計、定期巡回、データ清掃 | `ScheduleExecutor`（本ページ）＋[定期タスク](scheduler.md) | 永続 Cron／間隔ルール。`meta.visibility` 設定で管理画面・分散排他・実行履歴へ自動連携 |
| 遅延配信、優先度、カスタム `jobId` 重複排除、全体レート制限、実行中キャンセル | [キュー](queues.md)（`@nocobase/queue`） | `delay`・`priority`・`jobIdProducer`・`rateLimit`・`cancelJob`・複数ハンドラーに対応 |
| DB トランザクションと原子的なイベント発行や複数サブシステムの独立冪等消費 | [メッセージブローカー](message-broker.md)（`@nocobase/message-broker`） | トランザクション Outbox＋冪等 Inbox |

## 実行バックエンドの設定

### デフォルトテンプレート構成と厳格な構造検証

`jobs` セクションは**厳格なルートスキーマ**を強制し、ルート直下には `default` と `backends` のみ許可されます。旧形式のフラット定義（`jobs.memory`・`jobs.redis` 等）は未選択でも起動検証で例外になります。

デフォルトテンプレートの `server/config/jobs.ts` は `validateAppJobsConfig` を備え、`backends.*.connection.password`・`url` をシークレット指定しています（組み込みの `JOBS_*` 環境変数はありません）。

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

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `adapter` | 必須 | `'memory'`（組み込み）または `'redis'`（Enterprise プラグイン） |
| `namespace` | `appName` | 物理分離名前空間（Redis では BullMQ プレフィックス） |
| `concurrency` | `1` | 1 エグゼキューター当たりのローカル並列数（正整数、クラスタ全体上限ではない） |
| `attempts` | `1` | 通常失敗の最大試行回数（初回含む、正整数） |
| `persistence.path` | `storage/jobs` | `memory` 専用の状態保存ディレクトリ |

### バックエンド選択順序と単一プロセス memory

`jobsService.getJobExecutor(scope, name?)`／`getScheduleExecutor(scope, name?)` は次の順で選択します。

1. 明示指定された `name`（`'default'` 以外で `jobs.backends` に存在する場合）
2. `jobs.default`（`jobs.backends` に未定義なら**例外送出**）
3. 組み込み `memory` フォールバック（`develop`／`development` 以外では警告ログ出力）

`memory` は実行中に状態をメモリへ保持し、正常終了時のみ `storage/jobs/` へ書き出します（ファイル名は `namespace` と `scope` から決まり設定キー名には非依存）。強制終了で損失・再実行が起きうるため**複数プロセスでの共有は禁止**です。同一プロセス内で 2 つの `memory` 設定が同じ単発ジョブ状態ファイルを指す場合は同一エグゼキューターを共有し、`concurrency` または `attempts` が異なると例外になります。

### Enterprise Redis バックエンドとマルチインスタンス構成

> [!NOTE]
> Redis バックエンドは **Enterprise** プラグイン `@nocobase/app-plugin-jobs-redis`（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`）が提供します。Community／Pro テンプレートには含まれず、Enterprise テンプレートでも `devDependencies` にのみ入っているため `server/plugins.ts` へ明示登録が必要です。

全プロデューサーおよびコンシューマーの `server/plugins.ts` に `@nocobase/app-plugin-jobs-redis/server` を登録し、`config.yml` で `adapter: redis` を設定します。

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

- **暗黙フォールバックなし**：プラグイン未登録のまま `adapter: redis` を選ぶと `JobsBackendNotRegisteredError` を送出し、`memory` へ降格しません。
- **Redis 要件**：永続化と `maxmemory-policy noeviction` が必須です。Redis Cluster は非推奨（利用する場合は `namespace` に `{hash-tag}` を付与）。既定保持設定は `removeOnComplete: { count: 1000 }`、`removeOnFail: { age: 604800 }`（7 日、秒単位）です。

## 単発バックグラウンドジョブ

### Job クラスの定義とペイロード検証

`@nocobase/jobs` の `Job<TPayload>` を継承し、クラス**自身**に静的 `jobName` を宣言します（継承 `jobName` は不可、空白や `:` 禁止、コンストラクタ引数 1 つ以下）。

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
    // 冪等な出力処理を実行
    await context.reportProgress(100);
  }
}
```

投入時の `payload` は厳格 JSON ディープコピー検証を通過する必要があり、`undefined`・`NaN`/`Infinity`・`BigInt`・`Symbol`・関数・`Date` やクラスインスタンス・循環参照・疎配列・アクセサプロパティは拒否されます。

### Provider での登録、起動と投入

`ServiceProvider` で `@nocobase/app-server/jobs` の `jobExecutorServiceToken` を解決し、`boot()` でジョブ登録、`start()` で消費開始、`shutdown()` で停止します。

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
    // 投入専用ノードでは { consume: false } を指定
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- `scope` には `:`・`\`・空白・`.`・`..` を含められません（`@scope/name` の `/` 1 つまで）。
- `const receipt = await executor.addJob(new ExportOrdersJob({ reportId, branch }))` は `{ jobId, jobName, enqueuedAt }` を返します。

### 進捗通知とライフサイクルイベント

`execute(context)` 内で `await context.reportProgress(value)`（`0..100`）を呼び出し、外部からは `executor.subscribe(listener)` で `JobStart`・`JobProgress`・`JobEnd`・`JobError`（`reason: 'handler-not-registered' | 'execute-failed' | 'interrupted'`）を購読します。ハンドラー未登録時は再試行せず即座に失敗します。

## 定期実行エグゼキューター

### ScheduleExecutor による周期ルール宣言

`jobs.getScheduleExecutor(scope, name?)` を使い、`cron` または `every`（ミリ秒）のどちらか一方を指定します。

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

`ScheduleJobOption` フィールド一覧：

| フィールド | 説明 |
| --- | --- |
| `cron` / `every` | いずれか 1 つ必須：Cron 式またはミリ秒間隔 |
| `tz` | タイムゾーン（既定 `'UTC'`） |
| `limit` | 定期実行の最大回数（手動 `triggerNow` は計上されない） |
| `startDate` / `endDate` | 有効期間。`startDate` と `immediately: true` は併用不可。`endDate <= Date.now()` の場合は既存ルールを削除し新規登録しない |
| `immediately` | セットアップ直後に 1 回実行するか |

`job` または `job.options` に `enabled`・`retry`・`retries`・`attempts`・`timeout`・`concurrency` を指定すると即座に例外になります（それぞれ `meta.pausable`、バックエンド `attempts`、`AbortSignal`、`meta.overlap` を使用）。

### meta による定期タスク管理との連携

`ScheduleJobMeta` で [定期タスク](scheduler.md)（`@nocobase/app-plugin-scheduler`）への自動連携を制御します（未知キーは拒否）。

- `visibility`：`'internal'`（既定、非表示）、`'system'`、`'business'`（**システム設定 › 自動化 › 定期タスク** に自動表示され履歴記録）。
- `overlap`：`'skip'`（既定、分散 DB リースによる二重実行防止）または `'allow'`。
- `pausable`（既定 `false`）・`manualTrigger`（既定 `false`）：管理画面からの停止／再開・手動実行の許可設定。
- `title`／`description`：文字列または `{ key, ns }` 多言語ラベル。`execute` は自動マスクされる結果サマリー `Record<string, unknown>` を返せます。

### 手動実行、照会とルール削除

- `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })`：即時実行します（`attempts: 1` 固定。`memory` では消費有効が必要。Redis では保持期間中の重複 `jobId` が BullMQ により重複排除されます）。
- `getJob(name)`・`listJob(start, end)`・`countJob()` で照会、`removeJob(name)` で永続ルールを削除します（終了時は `shutdown()` のみを呼び、再起動時にハンドラーを再登録してください）。
- `schedule.subscribe(...)` で `ScheduleStart`・`ScheduleEnd`・`ScheduleError`・`ScheduleSkipped` を購読できます。

## 失敗リトライ、中断復旧とグレースフルシャットダウン

- **ハンドラーの冪等性**：リトライ・停止復旧・重複投入で同一処理が再実行されうるため、DB 書き込みには一意制約や冪等キー、ファイル出力には一時ファイルからの原子的置換を用います。ジョブ投入は DB トランザクション外のため、コミット後欠損不可の用途には [メッセージブローカー](message-broker.md) の Outbox を利用します。
- **通常失敗と中断の区別**：`context.attempt` は中断復旧を含む総試行回数です。`executor.shutdown()` で `context.signal` が中断された場合：
  - `context.signal.throwIfAborted()` または `signal.aborted === true` 状態での `JobInterruptedError` 送出は `'interrupted'` となり、`attempts` 枠を消費せず再キューされます。
  - 通常リターンは完了扱いとなるため、業務結果を確定した後に中断扱いにしないでください。
- **停止順序**：`ScheduleExecutor` → 新規受付停止 → `JobExecutor` の順に停止します（未停止分は `JobExecutorServiceProvider.shutdown()` が一括停止）。

## ワーカースレッドでの CPU 負荷処理

大規模解析や圧縮など CPU 負荷の高い処理は、`jobs.createWorker()` と `@nocobase/jobs/worker` で Node.js ワーカースレッドへ分離します。

```ts
// server/workers/build-report.ts（モジュールモード）
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context) {
    await context.reportProgress(50);
    // CPU 負荷の高い計算処理
    await context.reportProgress(100);
  }
}
```

```ts
// Provider でワーカージョブを登録
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- モジュールモード（`WorkerJob`／`WorkerScheduleJob`＋`createWorkerRpc`）に加え、ネイティブモード `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` も利用できます（`transferList` を使う場合、`workerOptions` は実行ごとに関数で返す必要があります）。
- `abortTimeout` 既定値は `5000` ms（`0` は即時終了）。ワーカーファイルはスレッド内で再読み込みされるため、ホスト側からのインポートは `import type` に留めます。

## 検証とテスト

単体テストでは `@nocobase/jobs/testing` の `createTestJobExecutorService()` を使い、実クロックを待たずに `triggerNow()` で定期処理を決定論的に検証できます。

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

マルチインスタンス競合・フェイルオーバーは実 Redis 環境で `@nocobase/app-plugin-jobs-redis` と組み合わせて検証してください（[テスト](../testing.md)）。
