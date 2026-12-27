---
title: 定期タスク
metaDescription: "NocoBase 3 サーバーで @nocobase/app-plugin-scheduler を使い、@nocobase/jobs の定期ジョブを管理画面へ連携する方法：meta による自動検出、重い処理の JobExecutor への委譲、オンライン保持ポリシー設定、分散リースによる重複実行防止、サマリーマスク、HTTP 管理 API、およびクラスタ稼働準備プローブ。"
---

[バックグラウンドジョブ](jobs.md) の `ScheduleExecutor` がコードで宣言された定期ジョブを「スケジュールどおりに動かす」役割を担うのに対し、既定でプリインストールおよび有効化されている `@nocobase/app-plugin-scheduler` は、選択したジョブを「管理できるようにする」役割を担います。別個のスケジューリングエンジンではなく、管理画面への自動同期、実行ごとの履歴記録、分散リースによるマルチインスタンス重複実行防止、および有効化／停止や手動実行の制御を提供します。

> [!TIP]
> 管理者が管理画面でタスクの確認、有効化／停止、または手動実行を行う手順については [スケジュール実行](../../../manual/foundation/schedules.md) を参照してください。スケジュールルールの基本オプション（`cron`、`every`、`tz`、`triggerNow`）や単発バックグラウンドジョブの実装方法については [バックグラウンドジョブ](jobs.md) を参照してください。

## 定期ジョブを管理画面へ連携する

### meta による可視タスクの自動検出

アプリまたは任意のプラグインから通常どおり `@nocobase/app-server/jobs` の `jobExecutorServiceToken` を使って定期ジョブを登録し、`meta.visibility` に `'business'` または `'system'` を指定するだけで、`@nocobase/app-plugin-scheduler` がそのジョブを **システム設定 › 自動化 › 定期タスク**（`/settings/automation/schedules`）へ自動同期し、実行履歴を記録します。

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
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
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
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

`meta` を宣言する際は、次の 3 つの既定挙動を把握しておいてください。

- **可視性と実行頻度の境界**：`meta.visibility` の既定値は `'internal'` です（管理画面に表示されず、実行履歴も記録されません）。`'business'` または `'system'` を設定した場合のみ管理対象になります。60 秒未満の間隔で動く高頻度ポーリングは履歴テーブルが肥大化するため可視タスクとして公開しないことを推奨します（登録時に警告ログが出力されます）。
- **操作スイッチは既定で無効**：`meta.pausable` と `meta.manualTrigger` はいずれも既定値が `false` です。明示的に有効化していない場合、有効化／停止や手動実行 API は `403 SCHEDULE_OPERATION_DISABLED` を返します。後からコードで `pausable` を `true` から `false` へ戻した場合、次回の起動同期時にタスクは自動で有効状態へ強制復帰します。
- **実行サマリーの戻り値**：`execute` は任意でプレーンオブジェクト（例：`{ processedOrders: processed }`）を返すことができ、プラグインが自動で機密情報をマスクしたうえで実行履歴へ保存し、管理画面に表示します。

### 推奨パターン：重い処理を JobExecutor へ委譲する

定期実行ハンドラーはデータベースリースのハートビート周期内で動作するため、長時間の占有処理や重い分割計算には向いていません。定期タスクでは「条件確認、単発バックグラウンドジョブの投入、投入受領サマリーの返却」だけを行い、実際の長時間処理は [単発バックグラウンドジョブ](jobs.md#単発バックグラウンドジョブ) へ委譲する構成を推奨します。

```ts
// 同一 Provider の boot() で業務ジョブエグゼキューターを取得
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## 設定、画面権限、およびカスタマイズ

### server/config/scheduler.ts と環境変数

デフォルトテンプレートの `server/config/scheduler.ts` では、`@nocobase/app-plugin-scheduler/server` の `defineSchedulerConfig()` がすでに呼び出されています。2 つの保持ポリシー項目は再起動なしでオンライン反映され、残り 2 つのデプロイ設定項目は再起動後に反映されます。

| 設定キー | 環境変数 | 既定値と範囲 | 反映方式と説明 |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90`（整数 `1..3650`） | オンライン即時反映（`read-on-use`）、次回のクリーンアップ時に適用 |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000`（整数 `100..50000`） | オンライン即時反映（`read-on-use`）、次回のクリーンアップ時に適用 |
| `scheduler.jobs` | `SCHEDULER_JOBS` | 未設定（`jobs.default` に追従） | 再起動が必要、画面では読み取り専用。プラグイン自身の保守タスク（`prune-occurrences`）が使うバックエンドのみを制御し、`jobs.backends` に存在しない名前を渡すと起動をブロックします |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | 再起動が必要、画面では読み取り専用。起動時に未登録 `scope` の残留タスクをアーカイブするかどうかを制御 |

管理画面の **設定** タブまたは `PATCH /api/scheduler/config` を通じて `retentionDays` や `maxOccurrencesPerSchedule` を変更する（あるいは `restore: true` で既定値に戻す）際は、`GET /api/scheduler/schedules` の `settings.revision` から取得したリビジョン番号を必ず添付してください。同時更新による競合が発生すると `409 CONFIG_REVISION_CONFLICT` が返ります。

### 管理画面、権限境界、およびソースコードカスタマイズ

クライアントプラグインは **システム設定 › 自動化 › 定期タスク**（`/settings/automation/schedules`、ルート ID `@nocobase/app-plugin-scheduler:schedules`）を自動登録し、**タスク**、**実行履歴**、**設定** の 3 つのタブを提供します。

- **ページ権限**：`page:settings.schedules/access`（`pageAccess('settings.schedules')`）。
- **API 操作権限（相互に独立しており、パラメーター検証より前にチェックされます）**：
  - `scheduler.schedules/read`：タスク一覧と実行履歴の参照（権限不足時は `403 SCHEDULE_ACCESS_REQUIRED`）。
  - `scheduler.schedules/manage`（`risk: 'high'`）：有効化／停止、手動実行、再試行、および保持設定の更新（権限不足時は `403 SCHEDULE_MANAGE_REQUIRED`）。
- **ページとルートのカスタマイズ**：`routeComponentOverrides` で `@nocobase/app-plugin-scheduler:schedules` を差し替えるか、`pnpm nocobase plugin eject scheduler --list` を実行してフロントエンド画面 `schedules` と全 9 個のサーバールートユニットをイジェクトできます（[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md) を参照）。

## 発展：分散ガバナンスと運用保護

### インスタンス横断の重複実行防止リースと回数上限

- **60 秒リース＋20 秒ハートビート**：`overlap: 'skip'`（既定）のタスクでは、発火時にまず条件付き原子的更新で `schedule_definitions.activeLeaseToken` を確保し（同時に `enabled = true` を検証）、実行中は 20 秒ごとにリースを延長します。別インスタンスが実行中またはタスクが停止中の場合はそのままスキップして `ScheduleSkipped` を発出します。リース保持ノードがクラッシュして 60 秒以上更新が途絶えた場合は、次のインスタンスが引き継いで前回の実行を `interrupted`（`reason: 'lease-expired'`）としてマークし、期限切れインスタンスから遅れて届くステータス書き込みは条件付きリーストークン検証によって遮断されます。
- **並列実行とリトライのセマンティクス**：`overlap: 'allow'` は実行履歴単位のリースへ切り替えて並列実行を許可します。バックエンドの `attempts > 1` によるリトライ時は同一の `jobId` を再利用し、`attempt` をインクリメントしながら記録を更新します。分散リースは業務ロジックの冪等性を代替するものではないため、引き続き `context.jobId` と組み合わせて冪等性を担保してください。
- **`limit` の計上**：`options.limit` を消費するのはスケジュール発火（`trigger: 'scheduled'`）のみであり、管理者による手動実行は残り回数に計上されません。

### 自動同期、アーカイブ、およびローリングアップグレード時の注意点

`SchedulerProvider` は起動段階でガバナーをフレームワーク内部のスケジュールサービスへ接続し、`schedule_definitions` と `schedule_occurrences` の 2 つのテーブルを自動的に保守します。

- **フェイルクローズ安全保護**：ガバナーは `schedule_definitions` を読み書きする前に最大 3 回リトライします。データベースへ到達できない場合は `SchedulerUnavailableError` を送出し、可視タスクの書き込みも実行も行わないため、管理者が停止したタスクが誤って再有効化されるのを防ぎます。
- **自動アーカイブ状態**：同一 `scope` 内でかつて可視だったタスクからコード上の `meta.visibility` を削除すると `definition_hidden` としてアーカイブされます（下層のルール自体は引き続き実行されます）。コードからタスクを完全に削除した場合は `definition_removed` としてアーカイブされ、バックエンドの永続ルールも自動で削除されます。
- **ローリングアップグレード時は必ず `autoPrune` を無効化する**：`scheduler.autoPrune` は既定で `true` であり、起動完了後に未ロードのプラグインが残した `scope` をアーカイブ（`plugin_removed`）し、`{ consume: false }` のエグゼキューターを開いて孤立ルールを削除します。**複数バージョンのカナリアリリースや異種ノード構成のデプロイ中は、必ず `SCHEDULER_AUTO_PRUNE=false` を設定**し、旧ノードや一部ノードが他ノードのタスクを誤ってアーカイブするのを防いでください。全クラスタのバージョンが揃ってから再度有効化します。

### サマリーマスクと日次自動クリーンアップ

- **自動マスクとサイズ切り詰め**：失敗時の `reason` は 1 行に折りたたまれ、`Bearer`、`Basic`、`password=`、`token:`、および URL 認証情報を除去したうえで最大 **255 文字**へ切り詰められます。`execute` が返す `resultSummary` は、`password`、`passwd`、`secret`、`token`、`key`、`authorization`、`cookie` といった語を含むフィールドを再帰的に `'[redacted]'` へ置換します（最大深度 8、配列上限 100 件、JSON UTF-8 上限 **16,384 バイト**、超過時は `{ truncated: true, bytes, limit }` へ置換）。
- **日次自動クリーンアップ**：プラグイン組み込みのシステムタスク `prune-occurrences`（毎日 UTC `04:00` 実行）が、リース期限切れの残留 `running` 記録および 24 時間以上開始されていない `pending` 手動タスク（`never-started`）を自動でクローズし、`retentionDays` より古い完了済み記録を削除したうえで、`maxOccurrencesPerSchedule` を超えたタスク別の超過履歴をトリミングします（保持期間内の `failed` および `interrupted` 記録は優先的に残されます）。

## リファレンス：HTTP 管理 API とクラスタ稼働準備プローブ

すべての管理 API は `Cache-Control: private, no-store` を返し、すべての更新系 API は監査ログに記録されます。

| 操作 | エンドポイント（`operationId`） | 必要な権限 |
| --- | --- | --- |
| タスク一覧と概要 | `GET /api/scheduler/schedules`（`schedulerListSchedules`） | `read` |
| タスク詳細と直近 3 回の予定 | `GET /api/scheduler/schedules/:scheduleId`（`schedulerGetSchedule`） | `read` |
| タスク別実行履歴（カーソルページネーション） | `GET /api/scheduler/schedules/:scheduleId/occurrences`（`schedulerListOccurrences`） | `read` |
| アプリ全体の実行履歴 | `GET /api/scheduler/occurrences`（`schedulerListAllOccurrences`） | `read` |
| タスクの有効化 / 停止 | `POST /api/scheduler/schedules/:scheduleId/enable`、`.../disable`（`schedulerEnableSchedule` / `schedulerDisableSchedule`） | `manage` |
| 即時手動実行 | `POST /api/scheduler/schedules/:scheduleId/run`（`schedulerRunSchedule`） | `manage` |
| 失敗または中断記録の再試行 | `POST /api/scheduler/occurrences/:occurrenceId/retry`（`schedulerRetryOccurrence`） | `manage` |
| 保持ポリシー設定の更新 | `PATCH /api/scheduler/config`（`schedulerUpdateConfig`） | `manage` |

- **主なドメインエラーコード**：`400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`、`403 SCHEDULE_OPERATION_DISABLED`、`404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`、`409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`、`503 SCHEDULER_UNAVAILABLE`。
- **クラスタ稼働準備プローブ**：スケジュールバックエンドの疎通を確認したい場合は、`@nocobase/app-plugin-scheduler/server` から `schedulerReadinessToken` を解決して `await readiness.probe()`（3 秒タイムアウト）を呼び出します。戻り値は `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }` です。

> [!NOTE]
> **旧 API からの移行案内**：初期バージョンにあった `@nocobase/app-plugin-scheduler/server/tokens` の `schedulerServiceToken`、`registerTarget()`、`defineSchedule()`、および `pnpm nocobase scheduler sync` はすべて非推奨です。新規コードでは統一して `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })` で定期ジョブを登録してください。

## 関連ドキュメント

- [バックグラウンドジョブ](jobs.md)：単発ジョブ（`JobExecutor`）、`ScheduleExecutor` のルールオプション、ワーカースレッド、Redis バックエンド、および単体テスト
- [スケジュール実行](../../../manual/foundation/schedules.md)：管理者が管理画面で定期タスクを確認、有効化／停止、および手動実行するための操作ガイド
- [ソースコードカスタマイズ](../../plugins/delivery/source-customization.md)：定期タスク管理画面とサーバールートをイジェクトしてソースコードをカスタマイズする方法
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンのインポートパス早見表
- [テスト](../testing.md)：分離テスト環境とアプリ統合テストの構成方法
