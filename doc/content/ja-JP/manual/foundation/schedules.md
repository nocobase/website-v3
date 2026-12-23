---
title: スケジュール実行
metaDescription: 定期バッチ、重複実行防止、マスク済み履歴と手動再実行、クラスター向け Redis スケジューリングなど NocoBase のスケジュール実行機能と管理画面の使い方を解説します。
---

**スケジュール実行**は、日次の受注突合、期限切れ監視、ERP／会計システムとの定期同期、ログやインデックスの自動整理といった定周期バックグラウンド処理を確実に実行します。プラグインや Coding Agent がコードで登録し、重複防止・マスク済み履歴・手動再実行・マルチインスタンス分散実行と統合管理画面を備えています。

- **管理画面**：**System settings › Schedules**（`/main/settings/automation/schedules`）

## 主な機能と安全境界

- **自動同期とノイズ除外**：管理者向けと宣言された業務タスクと保守タスクは起動時に自動同期され、数秒おきに動く内部ポーリング処理は自動非表示になります。
- **既定は読み取り専用**：システム保守タスクの誤停止・誤実行を防ぎます。業務タスクがコードで明示許可し、管理者が **Manage** 権限を持つ場合のみ次を操作できます。
  - **有効化・停止**：停止状態は再起動・再デプロイ後も保持され、実行中の処理は強制終了しません。
  - **今すぐ実行**：即時手動実行して[監査ログ](audit-logs.md)に記録します（次回スケジュールや回数上限には影響しません）。
- **重複防止とマルチインスタンス**：既定は**前回未完了ならスキップ**です。単一環境は既定の `memory`、複数ノードクラスターでは共有 Redis バックエンド（`@nocobase/app-plugin-jobs-redis`）へ切り替えて 1 周期 1 実行を保証します（外部書込や課金は業務側で冪等化）。

## システム設定での監視とトラブルシューティング

**Tasks** タブで業務タスクと保守タスクのスケジュール・次回予定・直近結果を確認します（失敗があると上部に通知バー表示）。

![System settings › Schedules：業務タスクと保守タスクのスケジュール、次回予定、直近状態を表示](/assets/manual/foundation/schedules-tasks.webp)

**Run history** タブでステータス（**Succeeded / Failed / Skipped / Interrupted / Queued / Running**）・トリガー元・期間ごとに履歴を確認でき、機密キー（`password`、`token`、`secret`、`key` 等）が自動マスクされた詳細や、許可された失敗／中断履歴の **Rerun**（元の失敗履歴は監査用に保持）を実行できます。

![Schedules の Run history タブ：予定時刻、タスク、トリガー元、状態、所要時間を一覧表示](/assets/manual/foundation/schedules-runs.webp)

**Runtime configuration** タブではスケジューラーバックエンド、各業務キュー（承認・通知・メール・監査など）の待機／実行／失敗件数を確認し、履歴保持設定（既定 **90 日**・**タスクあたり 1,000 件**、失敗・中断を優先保持）をオンライン調整できます。

## スケジュール以外の非同期基盤：キュー・メッセージブローカー・並行ロック

定周期のスケジュール実行に加え、NocoBase は同じバックグラウンド実行基盤上で次の 3 つのサーバー側機能も提供します（必要に応じ Coding Agent がコードへ組み込みます）。

- **永続タスクキュー（Queue）**：大量インポート・エクスポート・レポート生成などのオンデマンド非同期処理を遅延実行・優先度制御・自動再試行付きで処理し、再起動でもタスクを失いません。クラスター時は共有 Redis（`@nocobase/app-plugin-queue-redis`）へ切り替えます。
- **トランザクション対応メッセージブローカー（Message Broker / RabbitMQ）**：Outbox / Inbox パターンにより DB コミット後の確実なイベント配信と重複排除を保証します。Enterprise 版は RabbitMQ 連携（`@nocobase/app-plugin-message-broker-rabbitmq`）を備え、パブリッシュ確認・自動再接続・デッドレターキューに対応します。
- **並行ロックとレート制限（Concurrency）**：自動延長付きの名前付き分散ロック（二重課金や競合防止）とクラスター全体のレート制限を `@nocobase/app-plugin-concurrency-redis` で提供します。

## 権限と Coding Agent でのタスク追加

[ロールと権限](roles-and-permissions.md)でページアクセス権と `scheduler.schedules` の **View** / **Manage**（停止・手動実行・再実行・保持設定、機密操作）を分離し、すべての管理操作は[監査ログ](audit-logs.md)に記録されます。

```prompt
毎日午前 2 時（Asia/Tokyo）に動く受注突合の定期タスクを追加してください：
前日の入金済み受注と入金記録を突合し、差異にフラグを付けて件数を集計する。
Schedules に業務タスクとして表示し、管理者が停止と手動実行できるようにする。前回実行中ならスキップし、同日の再実行で差異が重複しないようにし、失敗時は経理管理者へアプリ内通知を送る。
```

## 関連ドキュメント

- 権限割り当て：[ロールと権限](roles-and-permissions.md)
- 管理操作の監査記録：[監査ログ](audit-logs.md)
- マルチインスタンスと Redis 設定：[クラスターデプロイ](../operations/cluster/overview.md) · [設定管理](../operations/configuration.md)
- 開発者向けリファレンス：[開発 › スケジューラー](../../core/using-plugins/automation/scheduler.md) · [バックグラウンドタスク](../../core/developing-apps/background-tasks.md)
