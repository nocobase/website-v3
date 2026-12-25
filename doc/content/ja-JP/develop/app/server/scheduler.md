---
title: 定期タスク
metaDescription: "NocoBase 3 の @nocobase/app-plugin-scheduler により @nocobase/jobs 定期ジョブを自動検出・分散リース排他・結果マスク・自動履歴整理・オンライン保持設定・管理画面へ統合する方法。"
---

`@nocobase/app-plugin-scheduler`（Community、デフォルトテンプレートでプリインストール有効）は、[バックグラウンドジョブ](jobs.md)（`@nocobase/jobs` `ScheduleExecutor`）の上に構築された**ガバナンス制御プレーン兼管理 UI** であり、別個のスケジューリングエンジンではありません。管理画面の操作は [定期タスク](../../../manual/foundation/schedules.md) を参照してください。

## 位置づけと自動検出メカニズム

`SchedulerProvider` は `register()` 段階で内部の `managedJobExecutorServiceToken` へ `SchedulerGovernor` を接続します。以降、アプリやプラグインが `jobExecutorServiceToken.getScheduleExecutor(scope).addJob(...)` に `meta.visibility: 'business' | 'system'` を付けて登録すると、以下が自動的に有効になります。

- メタデータとスケジュール規則を `schedule_definitions` テーブルへ同期
- 各実行の時刻・トリガー種別・マスク済みサマリー・失敗理由を `schedule_occurrences` へ記録
- `overlap: 'skip'` に対するマルチインスタンス分散 DB リース排他
- **システム設定 › 自動化 › 定期タスク**（`/settings/automation/schedules`）への自動表示

> [!IMPORTANT]
> **`@nocobase/app-plugin-scheduler/server/tokens` はインポート禁止**：旧 `schedulerServiceToken`、`registerTarget()`、`defineSchedule()` は非推奨です（NocoBase ソースワークスペースでは `pnpm plugins:check` が `/server/tokens` を参照するプラグインをエラーで拒否します）。

## 管理対象となる業務定期タスクの実装

### ScheduleExecutor と meta による登録

`ServiceProvider` で `@nocobase/app-server/jobs` の `jobExecutorServiceToken` を解決して登録します。

```ts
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
    this.schedule = jobs.getScheduleExecutor('app.daily-summary');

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

- `meta.visibility` の既定値は `'internal'`（管理画面非表示）です。`'business'` または `'system'` を指定したジョブのみ管理対象になります。60 秒未満の高頻度ポーリングは履歴膨張を防ぐため可視化しないでください。
- `meta.pausable`・`meta.manualTrigger` は既定 `false`（無効時は `403 SCHEDULE_OPERATION_DISABLED`）。`pausable` を `true` から `false` へ変更すると次回起動同期時に自動で有効へ戻されます。

### 重い処理を JobExecutor へ委譲するパターン

定期ハンドラーはリース維持下で動くため、長時間処理や大規模バッチは条件判定と `JobExecutor` への投入だけを行い、投入領収書をサマリーとして返します（[単発バックグラウンドジョブ](jobs.md#単発バックグラウンドジョブ)）。

```ts
execute: async (context) => {
  const receipt = await reportJobs.addJob(
    new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
  );
  return { queuedJobId: receipt.jobId };
}
```

## 分散ガバナンスと実行保証

### 自動同期、アーカイブと autoPrune

- **フェイルクローズ保護**：ガバナーは DB 読み書き前に 3 回リトライし、到達不能なら `SchedulerUnavailableError` を送出して停止済みジョブの誤起動を防ぎます。
- **自動アーカイブ**：コードから `meta.visibility` を外すと `definition_hidden`（裏の実行自体は継続）、ジョブ自体を削除すると `definition_removed` にアーカイブされ永続ルールも削除されます。
- **`autoPrune` とローリング更新**：既定 `scheduler.autoPrune: true` では `SchedulerProvider.ready()` が未ロードプラグインの `scope` を `plugin_removed` へアーカイブし `{ consume: false }` で孤立ルールを掃除します。異種ノード構成やローリング更新中は `scheduler.autoPrune: false`（`SCHEDULER_AUTO_PRUNE=false`）に設定してください。

### インスタンス横断の重複実行防止リースと回数上限

- **60 秒リース＋20 秒ハートビート**：`overlap: 'skip'`（既定）では条件付き原子的更新で `schedule_definitions.activeLeaseToken` を確保（同時に `enabled = true` を確認）し、20 秒ごとに更新します。実行中や停止中なら `ScheduleSkipped` でスキップ。保持ノードが 60 秒超停止した場合は次ノードが引き継ぎ、前回実行を `interrupted`（`lease-expired`）として古い書き込みをトークン条件で遮断します。
- **並列実行とリトライ**：`overlap: 'allow'` は実行単位リースで並列動作を許可します。バックエンドリトライ（`attempts > 1`）は同一 `jobId` を再利用して `attempt` を更新します。分散リースは業務冪等性の代替にはならないため、`context.jobId` ベースの冪等設計を維持してください。
- **`limit` の計上**：定期発火（`trigger: 'scheduled'`）のみが `options.limit` を消費し、手動実行は計上されません。

### サマリーマスクと日次履歴クリーンアップ

- **マスクとサイズ制限**：失敗 `reason` は 1 行化され、`Bearer`/`Basic`/`password=`/`token:`・URL 認証情報を除去して最大 **255 文字**へ丸められます。戻り値 `resultSummary` は `password`/`passwd`/`secret`/`token`/`key`/`authorization`/`cookie` を含むキーを再帰的に `'[redacted]'` へ置換します（最大深度 8、配列 100 件、UTF-8 最大 **16,384 バイト**、超過時は `{ truncated: true, bytes, limit }`）。
- **日次クリーンアップ**：組み込みシステムジョブ `prune-occurrences`（毎日 UTC `04:00`）が、期限切れ放置 `running` や 24 時間超の未開始手動 `pending`（`never-started`）を閉じ、`retentionDays` 超過分を削除し、`maxOccurrencesPerSchedule` 超過分をトリミングします（保持期間内の `failed`・`interrupted` は優先保持）。

## 設定とランタイムパラメータ

### server/config/scheduler.ts と環境変数

デフォルトテンプレートの `server/config/scheduler.ts` は `@nocobase/app-plugin-scheduler/server` の `defineSchedulerConfig()` を使用します。

| 設定キー | 環境変数 | 既定値と範囲 | 反映方式と備考 |
| --- | --- | --- | --- |
| `scheduler.jobs` | `SCHEDULER_JOBS` | 未設定（`jobs.default` 追従） | 再起動必要・UI 読み取り専用。`prune-occurrences` 用のバックエンド指定（`jobs.backends` に未定義なら起動失敗） |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90`（整数 `1..3650`） | ライブ反映（`read-on-use`）、次回清掃から適用 |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000`（整数 `100..50000`） | ライブ反映（`read-on-use`）、次回清掃から適用 |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | 再起動必要・UI 読み取り専用。未登録 `scope` の起動時アーカイブ可否 |

### 保持ポリシーのオンライン変更と楽観的リビジョン

設定タブまたは `PATCH /api/scheduler/config` で `retentionDays`・`maxOccurrencesPerSchedule`（または `restore: true`）を更新する際は、`GET /api/scheduler/schedules` で取得した `revision` の送信が必須です（競合時は `409 CONFIG_REVISION_CONFLICT`）。

## 管理画面、権限と HTTP API

### 画面権限とイジェクトカスタマイズ

クライアントプラグインは **システム設定 › 自動化 › 定期タスク**（`/settings/automation/schedules`、ルート ID `@nocobase/app-plugin-scheduler:schedules`）に **タスク**・**実行履歴**・**設定** の 3 タブを自動登録します。

- **ページ権限**：`page:settings.schedules/access`（`pageAccess('settings.schedules')`）。
- **API 操作権限（相互独立、パラメータ検証前に判定）**：
  - `scheduler.schedules/read`：一覧・詳細・履歴参照（不足時は `403 SCHEDULE_ACCESS_REQUIRED`）
  - `scheduler.schedules/manage`（`risk: 'high'`）：有効／無効・手動実行・再試行・設定更新（不足時は `403 SCHEDULE_MANAGE_REQUIRED`）
- **カスタマイズ**：`routeComponentOverrides` による差し替え、または `pnpm nocobase plugin eject scheduler --list` で画面 `schedules` と全 9 サーバー API ユニットをイジェクトできます（[プラグインのイジェクトとソース上書き](../../plugins/delivery/source-customization.md)）。

### HTTP 管理 API とエラーコード

全応答に `Cache-Control: private, no-store` が付き、更新系は監査ログを記録します。

| 操作 | エンドポイント（`operationId`） | 必要権限 |
| --- | --- | --- |
| タスク一覧と概要 | `GET /api/scheduler/schedules`（`schedulerListSchedules`） | `read` |
| タスク詳細と次回 3 件 | `GET /api/scheduler/schedules/:scheduleId`（`schedulerGetSchedule`） | `read` |
| タスク別履歴（カーソル） | `GET /api/scheduler/schedules/:scheduleId/occurrences`（`schedulerListOccurrences`） | `read` |
| アプリ全体の履歴 | `GET /api/scheduler/occurrences`（`schedulerListAllOccurrences`） | `read` |
| 有効化 / 無効化 | `POST /api/scheduler/schedules/:scheduleId/enable`、`.../disable`（`schedulerEnableSchedule` / `schedulerDisableSchedule`） | `manage` |
| 即時手動実行 | `POST /api/scheduler/schedules/:scheduleId/run`（`schedulerRunSchedule`） | `manage` |
| 失敗・中断履歴の再試行 | `POST /api/scheduler/occurrences/:occurrenceId/retry`（`schedulerRetryOccurrence`） | `manage` |
| 保持設定の更新 | `PATCH /api/scheduler/config`（`schedulerUpdateConfig`） | `manage` |

主なエラーコード：`400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`、`403 SCHEDULE_OPERATION_DISABLED`、`404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`、`409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`、`503 SCHEDULER_UNAVAILABLE`。

### クラスタ稼働準備プローブ

`@nocobase/app-plugin-scheduler/server` の `schedulerReadinessToken` を解決して `await readiness.probe()`（3 秒タイムアウト）を呼ぶと、`{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }` を取得できます。

## 検証、テストと旧 API 移行メモ

- **検証項目**：`createTestJobExecutorService()`＋`triggerNow()` で業務ロジックを単体検証し、アプリ統合テストで（1）`meta.visibility: 'business'` の自動掲載、（2）無効化時のスキップと `pausable: false` の `403`、（3）`overlap: 'skip'` 競合時の `409 SCHEDULE_ALREADY_RUNNING`／スキップ、（4）サマリー機密キーの `'[redacted]'` マスクを確認します。
- **非推奨 API からの移行**：`@nocobase/app-plugin-scheduler/server/tokens` の `schedulerServiceToken`・`registerTarget()`・`defineSchedule()`、および空実装の `pnpm nocobase scheduler sync`（`deprecatedEntries: ["cli"]`）は廃止予定です。新規の定期ジョブはすべて `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })` で登録してください。
