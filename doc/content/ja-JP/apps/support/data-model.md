---
title: データモデル
description: NocoSupport の主なデータテーブルです。顧客とサービス、チケットと履歴、タスクと承認、チャネル、Agent とナレッジ、およびそれらの関係を説明します。
---

NocoSupport のデータテーブルはすべてアプリのメインデータベースにあり、`database/main/migrations/` のマイグレーションで作成されます。以下に業務ごとの主なテーブルを示します。すべてのフィールドは **システム設定 › データベースエクスプローラー** で読み取り専用で閲覧するか、`database/main/collections/` で生成された定義を確認できます。

## 顧客とサービス

| テーブル | 内容 |
| --- | --- |
| `companies` | 顧客の会社 |
| `contacts` | 連絡先。1 つの会社に属する。顧客ポータルを有効にした連絡先は、ログイン用のアカウントに関連付けられる |
| `services` | サービスカタログ：営業時間、優先度ごとの目標、リスクありのしきい値 |
| `companyServices` | 会社が購入したサービスと、その開始日と終了日 |

## チケット

| テーブル | 内容 |
| --- | --- |
| `tickets` | チケット：番号、タイトル、会社、連絡先、ソース、優先度、担当者、サービス、および保存された SLA の目標と期限 |
| `ticketEntries` | チケットの履歴：顧客のメッセージ、返信、内部メモ、アクティビティ |
| `ticketSubstatuses` | 5 つのチケットのステータス |
| `tags`、`ticketTags` | タグ、およびチケットとタグの関係 |
| `ticketParticipants` | チケットの参加者 |
| `ticketNextResponses` | 各回の次回応答の目標と結果 |
| `assignmentRules` | 割り当てルール |

チケットと履歴への書き込みはすべてアプリのサービスを経由し、履歴の各項目には誰が書いたかが記録されます。サービスを経由せずにこれらのテーブルを直接変更しないでください。

## タスクと承認

| テーブル | 内容 |
| --- | --- |
| `tasks`、`taskEntries` | タスクと、タスクのコメントとアクティビティ |
| `ticketTaskLinks` | タスクとチケットの関連付け |
| `issueLinks` | タスクがフォローする外部の項目と、最後に読み取った内容 |
| `approvalFlowDocuments`、`approvalFlowTasks`、`approvalFlowEvents` | 承認、処理する人、処理の経過。承認プラグインのテーブルです |

## チャネル

| テーブル | 内容 |
| --- | --- |
| `supportMailboxes`、`supportMailThreads`、`supportMailMessages` | サポート用メールボックス、メールのやり取り、個々のメール |
| `supportFormRequests` | Web フォームのリクエスト |
| `supportApiClients`、`supportWebhookDeliveries` | API アクセスと Webhook の配信記録 |
| `support<プラットフォーム>Connections` | 各プラットフォームの接続に対する NocoSupport 独自の設定。例：`supportGithubConnections` |
| `messaging*` | チャットプラットフォームのグループ、会話、メッセージ、送信待ちの返信 |
| `supportImPeople`、`supportImChatContacts` | チャットの参加者がどの連絡先か |
| `channelNotificationRules` | チケットのプッシュのルール |

## Agent とナレッジ

| テーブル | 内容 |
| --- | --- |
| `supportAgentRuns` | Agent の実行ごとの記録：機能、トリガー方法、ステータス、使ったスキルのバージョン、設定をオンにした人 |
| `supportAgentSuggestions` | Agent の成果物と人の判断。例：採用、修正、却下 |
| `supportAgentGroups` | 類似チケットのグループ |
| `supportKnowledgeGaps` | ナレッジギャップ |
| `supportKnowledgeSources`、`supportKnowledgePages` | 外部ドキュメントのソースと読み取ったページ |
| `supportInsights` | 毎週のインサイト |
| `supportTranslations`、`supportTextTranslations` | メッセージと内容の訳文 |
| `supportEvalRuns`、`supportEvalJobs` | 評価の記録と、ページから開始した評価 |
| `supportSettings` | NocoSupport の設定。例：Agent のオン・オフとレベル |

ナレッジベースの記事そのものはナレッジベースプラグインのテーブルに、モデルサービスとスキルは Agents プラグインのテーブルに保存されます。

## デモデータ

`supportDemoRecords` と `supportDemoState` は、デモデータがどのレコードを作成したかを記録し、デモモードのリセット時に正確に削除できるようにします。
