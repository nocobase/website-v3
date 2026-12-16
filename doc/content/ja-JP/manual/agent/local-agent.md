---
title: ローカルエージェントでアプリを構築する
metaDescription: ローカルのコーディングエージェントとアプリ画面の役割分担を把握し、自然言語で要件を出してデータベース閲覧・メインメニュー・ロール権限で検収する方法を学びます。
---

ローカルのコーディングエージェント（Codex、Claude Code、Antigravity、DeepSeek Harness、OpenCode など）は、アプリのソースディレクトリ内でテーブル・ページ・API の実装や組み込みプラグイン連携を担当します。3 層の役割分担と共通の権限境界は[概要](overview.md)を参照してください。

## 要件を出し、計画を確認して反復する

アプリを作成して起動したら（[アプリを作成して起動する](../start/create-and-start.md)）、プロジェクトのルートディレクトリでローカルのコーディングエージェントを開き、新しいセッションを始めます。プロジェクト同梱の `AGENTS.md` と `.agents/skills/` が自動で読み込まれ、統一された構成に沿って開発が進みます。

日常の開発は次の 4 ステップで進めます。

1. **業務目的とルールだけを自然言語で伝える**：誰が使い、何を記録し、どの操作ができ、誰がどのデータを見られるかを具体的に書きます。

   ```prompt
   購買注文機能を作ってください。注文番号、品目、申請者、金額、ステータスを持ちます。
   申請者は自分の注文だけを作成・閲覧でき、承認者は承認待ちの注文をすべて確認して承認または差し戻しできます。
   承認または差し戻しの後、申請者に注文詳細へのリンク付きで受信箱通知を送ってください。
   まず設計案を示し、私が確認してからコードを変更してください。
   ```

2. **コード変更前に設計案を確認する**：画面構成、フィールド、権限境界を確認してから実装に進めます。
3. **稼働中のアプリで実機検収する**：エージェントのテスト結果だけでなく、異なるロールのアカウントに切り替えてブラウザー上で操作します。問題があれば「使ったアカウント・手順・実際の結果・期待する結果」を伝えて修正を依頼します。
4. **継続的な規約をルールに残す**：タイムゾーンや採番ルールなど繰り返し適用したい規約は、`.agents/rules/` に記録して `AGENTS.md` へ登録させると、新しいセッションでも引き継がれます。

設計・レビュー・引き継ぎ・アップグレード・デプロイなどの定型例は[よく使うプロンプト](prompts.md)を参照してください。

## アプリ画面で構築結果を検収・管理する

ローカルエージェントがコード側で実装した機能はアプリの管理画面にそのまま反映されるため、UI 上から検収・調整できます。

### テーブル作成とデータベース閲覧での確認

ローカルエージェントは `database/main/migrations/` にマイグレーションを作成し、起動時にテーブルへ反映します。実装後、**System settings › System › Database**（`/settings/database-explorer`）で次を確認します。

- 左側のテーブル一覧に組み込みテーブルと並んで新しい業務テーブル（例：`purchaseOrders`）が表示され、マイグレーションが適用されていること。
- 右側の **Logical definition** と **Physical structure** で、テーブル名・カラム型・既定値・NOT NULL 制約・一意制約が設計どおりであること。

![System settings の Database 画面で作成した purchaseOrders テーブルのカラム定義、主キー、一意制約、既定値を確認する](/assets/manual/agent/database-explorer.png)

### ページ作成、メインメニュー、ページ権限

`client/routes.ts` に登録された業務ページは左側の **メインメニュー** に追加され、管理画面は **System settings**（`/settings`）の該当カテゴリーに組み込まれます。

![左側のメインメニューに追加された Purchase orders ページ。検索、ステータス絞り込み、新規作成、一覧表示を備える](/assets/manual/agent/purchase-orders-page.png)

**System settings › Accounts & permissions › Roles & permissions** の **Page access** タブで各ロールのページ権限を設定すると、権限のないページやメニューは自動的に非表示になります。

![Roles & permissions の Page access タブで Purchase applicant ロールの Purchase orders ページ権限を確認する](/assets/manual/agent/page-permissions.png)

### API 作成、操作権限、行レベルのデータルール

サーバー側で業務オブジェクト、ルート、認可ポリシーが宣言されると、**Roles & permissions** の **Business operations** タブに各業務操作（閲覧・作成・承認・差し戻しなど）とデータ範囲が一覧表示されます。

- **操作権限**：ロールがどの API 操作を実行できるかを制御し、重要な操作には `Sensitive` バッジが表示されます。
- **行レベルのデータルール**：本人の注文のみ、承認待ちの注文のみ、カスタム条件などで参照・操作対象を絞り込みます。

![Roles & permissions の Business operations タブで Purchase reviewer ロールの閲覧・承認・差し戻し権限と承認待ちスコープを確認する](/assets/manual/agent/action-permissions.png)

ルール変更後は、そのロールを割り当てた一般ユーザーでサインインし、画面操作だけでなく一覧に権限外データが出ないことも確認してください（詳しくは[ロールと権限](../foundation/roles-and-permissions.md)を参照）。たとえば申請者アカウント `Alice Chen` でサインインすると、**System settings** は非表示になり、本人の 3 件だけが表示され、他ユーザーの注文や承認ボタンは現れません。

![申請者アカウント Alice Chen でサインインして実機確認。本人の注文のみ表示され、新規作成は可能で管理設定や承認操作は表示されない](/assets/manual/agent/applicant-view.png)

### 組み込み基盤機能の再利用

通知などの共通機能が必要な場合、ローカルエージェントは同梱の Skills に従って NocoBase の組み込み基盤機能を接続するため、テーブルや画面を一から作り直す必要はありません。接続後は **System settings** で一元管理でき、利用者側の既存画面（受信箱など）もそのまま活かせます。

購買注文の承認通知を例に、次の 2 段階で検収します。

1. **管理画面での登録確認**：**System settings › Communications › Notifications › Notification kinds** を開き、`Purchase order reviewed` が自動登録され、配信ポリシー（アプリ内通知は常時）と送信件数が確認できること。

   ![System settings の Notifications › Notification kinds で自動登録された Purchase order reviewed の配信ポリシーと送信件数を確認する](/assets/manual/agent/notification-kinds.png)

2. **利用者画面での到達確認**：承認者 `Carol Wu` が注文を承認したあと、申請者 `Alice Chen` で上部バーの **Inbox**（`/inbox`）を開き、未読通知が届いて対象注文へ直接遷移できること。

   ![承認後に申請者 Alice Chen の Inbox に届いたアプリ内通知。タイトルから該当の購買注文詳細へ直接遷移できる](/assets/manual/agent/inbox-notification.png)

ファイルストレージ、スケジュール、各種オプションプラグインも同じ仕組みで組み込めます。機能ごとの要件の伝え方と検収方法は[エージェントで基盤機能を組み込む](built-in-capabilities.md)を参照してください。

## 次のステップ

- 通知・ファイル・スケジュール・プラグインを業務へ組み込む：[エージェントで基盤機能を組み込む](built-in-capabilities.md)
- よく使うシナリオのプロンプト集を見る：[よく使うプロンプト](prompts.md)
- アプリ内でオンラインエージェントを設定・活用する：[オンラインエージェント](online-agent.md)
