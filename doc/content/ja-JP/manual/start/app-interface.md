---
title: アプリ画面の構成
metaDescription: デフォルトの NocoBase 3 アプリを構成する 4 つのエリア（メインメニューとホーム、上部ツールバー、システム設定、個人設定）を簡潔に把握します。
---

## 画面の全体像

新しく作成したアプリにサインインすると、画面は次の 4 つのエリアで構成されています。

| エリア | パス | 対象 | 主な用途 |
| --- | --- | --- | --- |
| メインメニューとホーム | `/` | 全ユーザー | 業務ページのナビゲーションと作業領域。左下にシステム設定への入口があります |
| 上部ツールバー | 右上 | 全ユーザー | オンラインエージェントの呼び出し、受信箱の確認、言語・テーマ切替、個人設定への移動 |
| システム設定 | `/settings` | 管理者 | ユーザー、ロールと権限、AI 機能、通知、スケジュール、ファイル、データベース、プラグインの管理 |
| 個人設定 | `/me` | 全ユーザー | 自身のアカウントとセキュリティ、表示設定、通知デバイス、エージェント設定、個人 API キーの管理 |

## メインメニューとホーム

左側のメインメニューには、初期状態で **Home**（`/`）だけがあり、画面中央にはプロンプト例と組み込み機能へのショートカットが表示されます。ローカルエージェントで構築した業務ページはこのメニューに追加され、ロールごとのページ権限に応じて表示が制御されます。

サイドバーの下部には、**System settings**（設定により配置変更・非表示が可能）とアプリのブランド情報が表示されます。

![デフォルトアプリのホーム画面。左にメインメニューとシステム設定、右上にツールバー、中央にプロンプト例と組み込み機能が表示されます](/assets/manual/start/home.png)

## 上部ツールバー

右上のツールバーには、どの画面からでも使える共通操作が集約されています。

- **受信箱（Inbox）**：未読バッジを表示し、アプリ内通知の確認や `/inbox` での一覧管理を行います。
- **AI Agent**：右側のチャットパネルを開くか全画面の `/chat` へ切り替え、現在のユーザーの権限範囲内でオンラインエージェントに業務を依頼できます（詳しくは[オンラインエージェント](../agent/online-agent.md)を参照）。
- **アカウントメニュー**：サインイン中のアカウント確認、**個人設定**への移動、表示言語やライト／ダークテーマの切替、サインアウトを行います。

![上部ツールバーから開いた AI Agent のサイドパネル](/assets/manual/start/agent-panel.png)

## システム設定

`/settings` は管理者向けのコントロールセンターです。サインイン中のユーザーがアクセス権を持つカテゴリーとモジュールだけが表示され、権限のないカテゴリーは自動的に非表示になります。

デフォルトテンプレートでは次の 5 つのカテゴリーが用意されています。

| カテゴリー | 標準モジュール | 役割と参照先 |
| --- | --- | --- |
| Accounts & permissions | ユーザー、ロールと権限、認証、API キー | アカウント、権限、サインイン方式、キーの管理（[ユーザー](../foundation/users.md)、[ロールと権限](../foundation/roles-and-permissions.md)、[認証](../foundation/authentication.md)、[API キー](../foundation/api-keys.md)） |
| Workflows & automation | スケジュール | 定期タスクの確認と有効／無効の切替（[スケジュール](../foundation/schedules.md)） |
| Communications | 通知 | 通知チャネル、通知種別、送信履歴の設定（[通知](../foundation/notifications.md)） |
| AI | Agents、Model services、Runtimes、Skills、Usage | エージェント、モデルサービス、スキル、利用状況の設定（[エージェント](../foundation/agents/index.md)） |
| System | File storage、Database、Plugins | ストレージ設定、テーブル構造の閲覧、有効なプラグインの確認（[ファイルストレージ](../foundation/file-storage.md)、[データベース](../foundation/database.md)、[プラグイン](../foundation/plugins.md)） |

補足：

- **エンタープライズ版の既定差分**：エンタープライズ版テンプレートでは **System** カテゴリーに **Cluster readiness** が追加されます（下図はエンタープライズ版の画面。詳しくは[クラスター構成](../operations/cluster/index.md)を参照）。
- **外観とグローバル設定**：アプリ名、ロゴ、既定言語、テーマ、サイドバーレイアウトは **Application & appearance › Interface and appearance**（`/settings/appearance`、詳しくは[外観](../foundation/appearance.md)）からオンラインで変更できます。その他のランタイム設定は各モジュールの設定画面に分かれており、全体の設定ソースやノード状態は `pnpm nocobase config` で確認します（詳しくは[アプリ設定](../operations/configuration.md)を参照）。

![システム設定画面。左サイドバーに 5 つの標準カテゴリーが並びます](/assets/manual/start/system-settings.png)

## 個人設定

右上のアカウントメニューから開く `/me` は、サインイン中のユーザー本人が自分の設定を管理する領域です。ロールのページ権限の対象外で、本人のデータのみを参照・更新します。

- **Account**：**Account & security**（プロフィール、パスワード、アクティブセッション、外部連携）、**Preferences**（テーマ、配色、言語）、**Agent** 設定、**Notifications**（アプリ内通知とブラウザーのプッシュ通知デバイス）。
- **Integrations**：個人の **API keys** を管理します。

![Account と Integrations の 2 グループで構成される個人設定画面](/assets/manual/start/personal-settings.png)

## 次のステップ

- ローカルエージェントで最初の業務機能を作成する：[ローカルエージェントでアプリを構築する](../agent/local-agent.md)
- メンバーとロール権限を管理する：[ユーザー](../foundation/users.md)・[ロールと権限](../foundation/roles-and-permissions.md)
