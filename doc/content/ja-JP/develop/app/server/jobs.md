---
title: バックグラウンドジョブ
metaDescription: "NocoBase 3 サーバーでバックグラウンドジョブを段階的に活用する方法：3 ステップで動かす単発非同期ジョブ、最小構成から管理画面連携までの定期実行ジョブ、信頼性を守る 3 つの原則、ワーカースレッドでの高負荷計算のオフロード、Enterprise 版 Redis マルチインスタンス構成、および単体テスト。"
---

API エンドポイントで時間のかかる処理（大規模レポートのエクスポート、ドキュメントの一括生成、低速な外部 API との同期など）を行う場合や、計画どおりに定期処理を実行する場合は、HTTP リクエストをブロックせず、バックグラウンドでの非同期実行に委ねるべきです。

NocoBase 3 には `@nocobase/jobs` と `@nocobase/app-server/jobs` に基づくバックグラウンドジョブエンジンが組み込まれています。デフォルトテンプレートでは `server/app.ts` に `JobExecutorServiceProvider` が登録済みで、`server/config/jobs.ts` にもすぐに使える単一プロセス `memory` バックエンドが構成されているため、**事前の設定なしでそのまま業務コードを書いて動かせます**。

> [!TIP]
> 定期実行ジョブを管理画面、実行履歴、およびインスタンス横断の重複実行防止に連携する場合は [定期タスク](scheduler.md) を参照してください。遅延配信、優先度、カスタム重複排除、または全体レート制限が必要な場合は [キュー](queues.md) を、業務データベースのトランザクションと原子的に整合する非同期イベントが必要な場合は [メッセージブローカー](message-broker.md) を参照してください。

## バックグラウンドジョブを使う場面

| よくあるシナリオ | 推奨方式 | 主な違い |
| --- | --- | --- |
| レポート出力、一括生成、低速な外部同期 | 単発バックグラウンドジョブ（`JobExecutor`、本ページ） | 独立したジョブクラス、進捗通知（`0..100`）、停止中断からの復旧 |
| 日次集計、定期巡回、期限切れデータのクリーンアップ | 定期実行エグゼキューター（`ScheduleExecutor`、本ページ）＋[定期タスク](scheduler.md) | 永続 Cron／間隔ルール。`meta` を宣言すると管理画面と実行履歴へ自動連携 |
| 遅延実行、優先度制御、重複排除、全体レート制限、または実行キャンセルが必要 | [キュー](queues.md) | より細粒度なキュースケジューリング制御と複数ハンドラーチャネルを提供 |
| DB 書き込みと非同期イベントの原子的整合、または複数モジュールの独立消費が必要 | [メッセージブローカー](message-broker.md) | トランザクション Outbox と冪等 Inbox により、コミット後のイベント欠損を防止 |

## 単発バックグラウンドジョブ

単発バックグラウンドジョブを動かす手順は 3 ステップです。**ジョブクラスを定義する、Provider でエグゼキューターを登録して起動する、業務コードからジョブを投入する**の順に進めます。

### ステップ 1：ジョブクラスを定義する

`@nocobase/jobs` の `Job<TPayload>` を継承し、静的プロパティ `jobName` を宣言して、`execute()` 内で `this.payload` からパラメーターを読み取ります。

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

- `static readonly jobName` は現在のサブクラス**自身**に宣言する必要があります（親クラスから継承した `jobName` は拒否されます）。また、空白文字や `:` を含めることはできません。コンストラクタは `payload` 引数を 1 つだけ受け取ります。

### ステップ 2：Provider でエグゼキューターを登録して起動する

アプリの `ServiceProvider` で `@nocobase/app-server/jobs` の `jobExecutorServiceToken` を解決し、`boot()` でジョブクラスを登録、`start()` で消費開始、`shutdown()` でグレースフル停止という順序でエグゼキューターを管理します。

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
    // 投入のみで消費しないノードでは { consume: false } を指定
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **`scope` の命名推奨**：`@アプリ名/モジュール名`（例：`'@my-app/reports'`）または `/` を含まない名前（例：`'app.reports'`）を推奨します。フレームワークの仕様上、`scope` に `:`、`\`、空白を含めることはできず、`.` や `..` をパスセグメントに使うことも禁止されています。単一の `/` は `@scope/name` 形式の場合のみ許可されます（`'app/reports'` のように直接書くと検証エラーになります）。

### ステップ 3：ルートや業務サービスからジョブを投入する

**同じ `scope`** で `jobs.getJobExecutor('@my-app/reports')` を呼び出すと、フレームワークは `ReportJobsProvider` がすでに登録して起動済みの同一エグゼキューターインスタンスを返します。`executor.addJob(...)` を呼び出すと非同期にジョブを投入し、即座にジョブ受領情報（receipt）を受け取れます。

```ts
// ルートハンドラーまたは業務サービス内
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt: { jobId, jobName: 'export-orders', enqueuedAt }
```

### よく使う拡張：進捗通知とイベント購読

処理時間が長く、ログやフロントエンドへ進捗を報告したい場合は、`execute(context)` 内で `await context.reportProgress(value)`（`0..100`）を呼び出します。

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

外部からは `const off = executor.subscribe(listener)` で本インスタンスのライフサイクルイベントを購読できます。対象イベントは `JobStart`、`JobProgress`（`progress` を含む）、`JobEnd`、および `JobError`（`reason` は `'handler-not-registered' | 'execute-failed' | 'interrupted'`）です。あるインスタンスに対応するジョブ処理クラスが未登録の場合、ジョブはリトライせず即座に失敗します。

## 定期実行エグゼキューター

Cron 式または固定間隔でコードを周期実行する場合は `jobs.getScheduleExecutor(scope)` を使用します。まずは最小構成の定期ジョブから始め、必要に応じて管理画面へ連携します。

### ステップ 1：最小構成の定期ジョブを登録する

`ServiceProvider` 内で `boot()` によるルール登録、`start()` による消費開始、`shutdown()` によるグレースフル停止の流れに沿って定期ジョブを宣言します。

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

各ルールでは `cron` または `every`（ミリ秒）のいずれか 1 つを必ず指定する必要があります。`ScheduleJobOption` で指定できる全フィールドは以下のとおりです。

| フィールド | 説明 |
| --- | --- |
| `cron` / `every` | いずれか 1 つ必須：Cron 式または間隔ミリ秒数 |
| `tz` | IANA タイムゾーン（既定 `'UTC'`） |
| `limit` | 最大スケジュール発火回数（手動の `triggerNow` は上限に計上されません） |
| `startDate` / `endDate` | 有効時間枠。`startDate` は `immediately: true` と併用不可。`endDate <= Date.now()` の場合は既存ルールを削除し、新規ルールを書き込みません |
| `immediately` | ルールの初回作成時に即時 1 回実行するかどうか（既存ルールの更新時は無視されます） |

注意：フレームワークは `job` または `job.options` に `enabled`、`retry`、`retries`、`attempts`、`timeout`、`concurrency` の各キーを書くことを**禁止**しており、指定すると即座に例外を送出します（それぞれ `meta.pausable`、バックエンドの `attempts`、`AbortSignal`、`meta.overlap` を使用してください）。

### ステップ 2：meta を追加して管理画面と重複実行防止へ連携する

既定で登録される定期ジョブは内部タスク（`visibility: 'internal'`）扱いとなり、管理画面には表示されません。`addJob(...)` に `meta` を追加し、`execute` からプレーンオブジェクトのサマリーを返すと、[定期タスク](scheduler.md)（`@nocobase/app-plugin-scheduler`）の **システム設定 › 自動化 › 定期タスク** 画面、実行履歴、およびインスタンス横断の重複実行防止へ自動で連携されます。

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal'（既定） | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // 既定では分散 DB リースで重複実行を防止。並列許可する場合は 'allow' を指定
    pausable: true, // 管理者が画面から有効化／停止できるようにする（既定 false）
    manualTrigger: true, // 管理者が画面から手動実行できるようにする（既定 false）
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // 自動マスク後に実行サマリーとして記録
  },
});
```

### 手動実行、ルール照会、および削除

- **即時 1 回実行**：`await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` は即時実行を 1 回キューへ投入し、`ScheduleTriggerReceipt` を返します。これは**非同期のキュー投入**であり、`execute` の完了を待たないため、完了を検知するには `schedule.subscribe(...)` で `ScheduleEnd` を購読してください（`attempts: 1` 固定、`memory` バックエンドではエグゼキューターが消費状態である必要あり、Redis バックエンドでは保持期間内に重複 `jobId` を渡すと暗黙的に重複排除されます）。
- **ルールの照会と削除**：登録済みルールの照会には `getJob(name)`、`listJob(start, end)`、`countJob()` を使用します。永続ルールの削除には `removeJob(name)` を使用します（アプリ終了時は `shutdown()` のみを呼び出し、ルールは削除しないでください。再起動時には引き続きハンドラーの再登録が必要です）。
- **イベント購読**：`schedule.subscribe(...)` で `ScheduleStart`、`ScheduleEnd`、`ScheduleError`、`ScheduleSkipped` を購読できます。

## 信頼性の高いジョブを書くための 3 つの原則

ローカル開発から本番環境での安定運用へ移行する際は、`Job` と `ScheduleJob` を実装するときに必ず次の 3 つの原則を守ってください。

1. **ペイロードには純粋な JSON データのみを渡す**：投入時、フレームワークは `payload` に対して厳格な JSON ディープコピー検証を行い、`undefined`、`NaN` / `Infinity`、`BigInt`、`Symbol`、関数、`Date` やクラスインスタンス、循環参照、疎配列、アクセサプロパティを拒否します。ORM エンティティや `Date` をそのまま入れず、主キー ID やタイムスタンプ文字列などの純粋なデータだけを渡してください。
2. **ジョブの処理ロジックを冪等にする**：失敗リトライ、停止復旧、重複投入によって同じ業務コードが複数回実行される可能性があります。DB 書き込みには一意制約や冪等キーを併用し、ファイル生成では一時ファイルに書き出してから原子的に置換してください。`addJob()` は業務データベースのトランザクション外で動作するため、「トランザクション確定後にイベントを決して欠損させたくない」場合は [メッセージブローカー](message-broker.md) のトランザクション Outbox を使用してください。
3. **`context.signal` に応答してグレースフル中断と復旧に対応する**：`context.attempt` は実際の実行回数を記録します。アプリ停止時に `executor.shutdown()` が呼ばれると `context.signal` が中断されます。
   - ジョブがキャンセルシグナルを検知して `context.signal.throwIfAborted()` を呼ぶか、`JobInterruptedError`（`signal.aborted === true` のときのみ）を送出すると、`'interrupted'` として記録され、**`attempts` のリトライ枠を消費せずに**次回起動時の復旧用として再キューされます。
   - すでに業務結果のコミットまで完了している場合は、その後に中断を送出せず通常どおり return してください。
   - 停止順序は、まず `ScheduleExecutor` を止め、新規ジョブ投入の受付を止めてから、最後に `JobExecutor` を閉じます（残ったエグゼキューターは `JobExecutorServiceProvider.shutdown()` が安全網として閉じます）。

## 発展：ワーカースレッドへの CPU 負荷処理のオフロード

大規模ファイルの解析、画像処理、圧縮など CPU 負荷の高い計算を含むバックグラウンドジョブをメインスレッドで実行すると、HTTP リクエストがブロックされます。`jobs.createWorker()`（`@nocobase/jobs/worker` と併用）を使うと、計算処理を Node.js の Worker Thread へオフロードできます。

```ts
// server/workers/build-report.ts（モジュールモード）
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // CPU 負荷の高い計算を実行
    await context.reportProgress(100);
  }
}
```

```ts
// Provider の boot() でワーカースレッドジョブを作成して登録
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- モジュールモード（`WorkerJob` / `WorkerScheduleJob` と `createWorkerRpc` による双方向 RPC）のほか、ネイティブモード `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` もサポートされています（`transferList` を使用する場合、`workerOptions` は実行ごとにオプションを返す関数にする必要があります）。
- `abortTimeout` の既定値は `5000` ミリ秒です（`0` を指定するとキャンセル時にスレッドを即時終了します）。ワーカースレッドモジュールは子スレッド内で再読み込みされるため、ホスト側モジュールから型を取り込む際は副作用を防ぐために必ず `import type` のみを使用してください。

## 本番設定：チューニングと Enterprise 版 Redis バックエンド

単一ノードでの開発段階ではデフォルト設定のままで動作します。並列数やリトライ回数を調整したい場合、またはマルチインスタンスの本番デプロイへ移行する場合は、`config.yml` に `jobs` セクションを構成します。

### ローカル並列数とリトライの調整（config.yml）

`jobs` 設定セクションは**厳格なトップレベル検証**を行います。ルートノードで許可されるキーは `default` と `backends` の 2 つだけで、旧形式のトップレベルキー（`jobs.memory`、`jobs.redis` など）は未選択であっても起動時の検証で即座に例外となります。

デフォルトテンプレートの `server/config/jobs.ts` では、`validateAppJobsConfig` を通じて単一プロセス `memory` バックエンドが事前構成されています（既定の永続化パスは `storage/jobs`、`concurrency` と `attempts` はいずれも既定値 `1`、`backends.*.connection.password` と `url` は自動でシークレット扱い、組み込みの `JOBS_*` 環境変数なし）。必要に応じて `config.yml` でチューニングできます。

```yaml
# config.yml のチューニング例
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
| `adapter` | 必須 | `'memory'`（組み込み）または `'redis'`（Enterprise 版プラグイン） |
| `namespace` | `appName` | 物理分離用の名前空間。Redis バックエンドでは BullMQ のプレフィックスとして使用 |
| `concurrency` | `1` | 単一エグゼキューターインスタンス内のローカル並列数（正整数、クラスタ全体の上限ではない） |
| `attempts` | `1` | 通常失敗時の最大実行回数（初回試行を含む、正整数） |
| `persistence.path` | `storage/jobs` | `memory` 専用の状態ファイルディレクトリ |

**バックエンド解決順序と単一プロセス `memory` の制約**：

1. `getJobExecutor(scope, name?)` に明示的に渡された `name`（`'default'` 以外かつ `jobs.backends` に宣言されている場合）を優先。
2. 次に `jobs.default` を使用（設定されているのに `jobs.backends` に存在しない場合は**即座に例外を送出**）。
3. いずれも該当しない場合は組み込み `memory` へフォールバック（`develop` / `development` 以外の環境では警告ログを出力）。

単一プロセス `memory` はグレースフルシャットダウン時のみ状態を `storage/jobs/` へ書き出すため、プロセスを強制終了するとジョブの喪失や古いジョブの再実行が起きる可能性があり、**複数プロセスで同一の状態ディレクトリを共有することは禁止**されています。同一プロセス内で 2 つの `memory` 設定が同じ単発ジョブの状態ファイルを指す場合は同一エグゼキューターを共有し、`concurrency` または `attempts` が一致しないと例外を送出します。

### マルチインスタンス構成：Enterprise 版 Redis バックエンドへの切り替え

> [!NOTE]
> Redis 実行バックエンドは Enterprise 版プラグイン `@nocobase/app-plugin-jobs-redis` が提供します。Community 版および Professional 版テンプレートには含まれておらず、Enterprise 版テンプレートでもプリインストール済みですが未有効化の状態です。使用前にすべてのプロデューサーおよびコンシューマーインスタンスの `server/plugins.ts` で `@nocobase/app-plugin-jobs-redis/server` を明示的に登録してください。

プラグインを登録したら、`config.yml` で既定バックエンドを `redis` に切り替えます。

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

- **暗黙フォールバックなし**：Redis プラグインを登録せずに `adapter: redis` を選択すると `JobsBackendNotRegisteredError` が送出され、`memory` へ暗黙的にフォールバックすることはありません。
- **Redis の運用要件**：永続化を有効にし、`maxmemory-policy noeviction` を設定する必要があります。Redis Cluster への接続は非推奨です（やむを得ず使用する場合は `namespace` に `{hash-tag}` を含めてください）。既定値は `removeOnComplete` が `{ count: 1000 }`、`removeOnFail` が `{ age: 604800 }`（7 日、単位は秒）です。

## 単体テスト

単体テストでは、`@nocobase/jobs/testing` からエクスポートされている同期関数 `createTestJobExecutorService()` を直接呼び出すことで、アプリ全体を起動せずに独立した一時ディレクトリ付きのテストサービスを作成できます。定期ジョブをテストする場合は、`schedule.triggerNow()` を呼び出し、`schedule.subscribe(...)` で `ScheduleEnd` イベントの完了を待ってからアサーションを行います。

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

マルチインスタンスでの競合消費や障害復旧は、実際の Redis 環境で `@nocobase/app-plugin-jobs-redis` と組み合わせて検証する必要があります（[テスト](../testing.md) を参照）。

## 関連ドキュメント

- [定期タスク](scheduler.md)：定期タスク管理画面、分散リースによる重複実行防止、実行履歴、およびオンライン設定
- [キュー](queues.md)：遅延実行、優先度、重複排除、および全体レート制限に対応したタスクキュー
- [メッセージブローカー](message-broker.md)：トランザクション Outbox と冪等 Inbox に基づくモジュール間非同期イベント
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンのインポートパス早見表
- [テスト](../testing.md)：分離テスト環境と統合テストの構成方法
