---
title: ローカルエージェントでアプリを構築する
metaDescription: カスタマーサポートチケット機能を題材に、ローカルのコーディングエージェントでテーブル・画面・権限・通知を構築し、管理画面で検収・統制する方法を学びます。
---

ローカルのコーディングエージェント（Codex、Claude Code、Antigravity、DeepSeek Harness、OpenCode など）は、アプリのソースディレクトリ内でテーブル・ページ・API の実装や組み込みプラグイン連携を担当します。3 層の役割分担と共通の権限境界は[概要](overview.md)を参照してください。

この一連のガイドではすべて**カスタマーサポートチケット（Support Tickets）**を共通シナリオとし、ローカルエージェントでの機能構築から[オンラインエージェント](online-agent.md)、[アプリ CLI](app-cli.md)、さらに[基盤機能の組み込み](built-in-capabilities.md)まで一貫して解説します。

## 要件を出し、計画を確認して反復する

アプリを作成して起動したら（[アプリを作成して起動する](../start/create-and-start.md)）、プロジェクトのルートディレクトリでローカルのコーディングエージェントを開き、新しいセッションを始めます。プロジェクト同梱の `AGENTS.md` と `.agents/skills/` が自動で読み込まれ、統一された構成に沿って開発が進みます。

日常の開発は次の 4 ステップで進めます。

1. **業務目的とルールだけを自然言語で伝える**：誰が使い、何を記録し、どの操作ができ、誰がどのデータを見られるかを具体的に書きます。

   ```prompt
   カスタマーサポートチケット機能を作ってください。チケット番号、件名、顧客名、優先度、ステータス、担当者、問題の詳細、調査メモを持ちます。
   サポート担当者（Support agent）は自分に割り当てられたチケットだけを閲覧・更新でき、新規作成も行えます。サポートリーダー（Support lead）はチーム全体のチケットを閲覧し、顧客確認後にチケットをクローズできます。
   クローズ操作は重要操作として扱い、クローズ時に担当者へチケット詳細へのリンク付きで受信箱通知を送ってください。
   まず設計案を示し、私が確認してからコードを変更してください。
   ```

2. **コード変更前に設計案を確認する**：画面構成、フィールド、権限境界を確認してから実装に進めます。
3. **稼働中のアプリで実機検収する**：エージェントのテスト結果だけでなく、異なるロールのアカウントに切り替えてブラウザー上で操作します。問題があれば「使ったアカウント・手順・実際の結果・期待する結果」を伝えて修正を依頼します。
4. **継続的な規約をルールに残す**：チケット採番や SLA 判定基準など繰り返し適用したい規約は、`.agents/rules/` に記録して `AGENTS.md` へ登録させると、新しいセッションでも引き継がれます。

設計・レビュー・引き継ぎ・アップグレード・デプロイなどの定型例は[よく使うプロンプト](prompts.md)を参照してください。

## アプリ画面で構築結果を検収・管理する

ローカルエージェントがコード側で実装したサポートチケット機能はアプリの管理画面にそのまま反映されるため、UI 上から検収・調整できます。

### テーブル作成とデータベース閲覧での確認

ローカルエージェントは `database/main/migrations/` にマイグレーションを作成し、起動時にテーブルへ反映します。実装後、**System settings › System › Database**（`/settings/database-explorer`）で次を確認します。

- 左側のテーブル一覧に組み込みテーブルと並んで新しい業務テーブル `supportTickets` が表示され、マイグレーションが適用されていること。
- 右側の **Logical definition** と **Physical structure** で、カラム型・既定値（`priority = 'medium'`、`status = 'open'`）・NOT NULL 制約・主キー `id`・一意インデックス `ticketNo` が設計どおりであること。

![System settings の Database 画面で作成した supportTickets テーブルのカラム定義、主キー、一意制約、既定値を確認する](/assets/manual/agent/database-explorer.png)

### ページ作成、メインメニュー、ページ権限

`client/routes.ts` に登録された業務ページ **Support tickets** は左側の **メインメニュー** に自動追加され、検索・ステータス／優先度絞り込み・新規作成・詳細遷移を備えます。管理画面は **System settings**（`/settings`）の該当カテゴリーに組み込まれます。

![左側のメインメニューに追加された Support tickets ページ。検索、ステータス・優先度絞り込み、新規作成、一覧表示を備える](/assets/manual/agent/support-tickets-page.png)

**System settings › Accounts & permissions › Roles & permissions** の **Page access** タブで各ロールのページ権限を設定すると、権限のないページやメニューは自動的に非表示になります。

![Roles & permissions の Page access タブで Support agent ロールの Support tickets ページ権限を確認する](/assets/manual/agent/page-permissions.png)

### API 作成、操作権限、行レベルのデータルール

サーバー側で業務オブジェクト、ルート、認可ポリシーが宣言されると、**Roles & permissions** の **Business operations** タブにサポートチケットの各業務操作（`View`、`Create`、`Update triage notes`、`Close ticket`）とデータ範囲が一覧表示されます。

- **操作権限**：ロールがどの API 操作を実行できるかを制御し、`Close ticket` のような重要操作には自動で `Sensitive` バッジが付きます。
- **行レベルのデータルール**：`All Records`、`Own assigned tickets`、`Active tickets` やカスタム条件で参照・操作対象を絞り込みます。

![Roles & permissions の Business operations タブで Support lead ロールの閲覧・作成・更新・重要クローズ操作とデータ範囲を確認する](/assets/manual/agent/action-permissions.png)

ルール変更後は、そのロールを割り当てた一般ユーザーでサインインし、画面操作だけでなく一覧に権限外データが出ないことも確認してください（詳しくは[ロールと権限](../foundation/roles-and-permissions.md)を参照）。たとえばサポート担当者 `Maya Lin`（`support-agent`）でサインインすると、**System settings** は非表示になり、本人に割り当てられた 3 件（`TK-2026-0001`、`TK-2026-0002`、`TK-2026-0005`）だけが表示され、同僚 `Liam Park` のチケットやクローズ操作は表示されません。

![サポート担当者 Maya Lin でサインインして実機確認。本人の 3 件のみ表示され、System settings やクローズ操作は表示されない](/assets/manual/agent/support-agent-view.png)

### 組み込み通知機能の再利用

ステータス通知が必要な場合、ローカルエージェントは同梱の `nocobase-app-plugin-notification` Skill に従って NocoBase の通知基盤を接続するため、テーブルや受信箱 UI を一から作り直す必要はありません。接続後は **System settings** で一元管理でき、利用者側の受信箱もそのまま活かせます。

チケットクローズ通知を例に、次の 2 段階で検収します。

1. **管理画面での登録確認**：**System settings › Communications › Notifications › Notification templates** を開き、`Customer support` 配下に `Support ticket closed` が自動登録され、配信ポリシー（アプリ内通知は常時 `Always`）と直近 7 日間の送信件数が確認できること。

   ![System settings の Notifications › Notification templates で自動登録された Support ticket closed の配信ポリシーと送信件数を確認する](/assets/manual/agent/notification-kinds.png)

2. **利用者画面での到達確認**：サポートリーダー `Nora Chen` が `TK-2026-0005` をクローズしたあと、担当者 `Maya Lin` で上部バーの **Inbox**（`/inbox`）を開き、未読通知が届いて対象チケット詳細へ直接遷移できること。

   ![リーダー Nora Chen が TK-2026-0005 をクローズした後、担当者 Maya Lin の Inbox に届いたアプリ内通知。タイトルからチケット詳細へ直接遷移できる](/assets/manual/agent/inbox-notification.png)

通知だけでなく、サポートチケット機能全体がアプリシェル・権限・ファイルストレージ・スケジュール・拡張プラグインといった基盤を再利用しています。詳しくは[エージェントで基盤機能を再利用する](built-in-capabilities.md)を参照してください。

## 次のステップ

- 同じサポートチケットにアプリ内 AI 協働とフォーム下書き支援を組み込む：[オンラインエージェント](online-agent.md)
- 同じサポートチケットの操作をターミナルや外部コーディングエージェントへ公開する：[アプリ CLI](app-cli.md)
- エージェントは業務ロジックだけ書き、残りは基盤を再利用する全体像を見る：[エージェントで基盤機能を再利用する](built-in-capabilities.md)
- よく使うシナリオのプロンプト集を見る：[よく使うプロンプト](prompts.md)
