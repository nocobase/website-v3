---
title: 開発概要
metaDescription: "NocoBase 3 開発ドキュメントの入口です。標準的な独立アプリ構成と基盤の境界、コミュニティ版と商用版テンプレートおよびパッケージレジストリー設定を理解し、アプリ開発、プラグイン開発、マルチアプリ開発、フレームワークとリファレンスの 4 領域からガイドを参照できます。"
---

NocoBase 3 アプリケーションは、**標準的で独立稼働する TypeScript / React / Node.js プロジェクト**です。ページ、API、データベースマイグレーション、業務サービス、テストコードはすべてアプリ自身のソースコードとして保有し、アカウント、権限、認証、ファイル、通知、AI ランタイムなどの企業向け基盤機能は、組み合わせ可能なプラグインおよびフレームワークパッケージとしてバージョンとともに進化します。

## 開発者の視点から見た NocoBase 3

### 標準独立アプリと基盤の境界

スキャフォールディングで NocoBase 3 アプリを作成すると、クローズドなブラックボックスに閉じ込められた設定スクリプトではなく、独自にバージョン管理、ビルド、デプロイできる独立プロジェクトが手に入ります。

| レイヤー | 所有権と役割 | 主な内容 |
| --- | --- | --- |
| **アプリ固有コード** | 業務チームが所有し、要件に応じて継続的に開発 | `database/` のマイグレーションとシード、`server/routes/` と `server/providers/` の業務 API とサービス、`client/pages/` と `client/routes.ts` のページとルート、`cli/commands/` の独自コマンド、`tests/` のテスト |
| **上書き可能なプラグインユニット** | プラグイン本体を再利用しつつ、カスタマイズが必要なページや API だけをアプリ側へ引き継いで上書き | `pnpm nocobase plugin eject` で `client/overrides/`、`server/overrides/` に書き出したファイル、および `client/config/settings-menu.ts` の設定メニュー構成 |
| **フレームワークと基盤プラグイン** | `@nocobase/*` パッケージとして継続的に保守およびアップグレード | `@nocobase/db`、`@nocobase/app-server`、`@nocobase/app-client`、`@nocobase/app-cli`、および認証、権限、ユーザー、部門、ファイル、通知、メール、AI などのプラグイン |

業務機能を開発するときは、まずアプリ固有のディレクトリにコードを書き、基盤サービスとコンポーネントを再利用してください。`node_modules/` を直接編集したり、プラグインがすでに提供している機能を自前で作り直したりしないでください。

### 開発者の 3 つの進め方

すべて手書きで実装することも、ローカルの Coding Agent と協働して開発することもでき、どちらの成果物も同じプロジェクト規約に従います。

- **手書きでの業務開発**：標準ディレクトリに沿ってマイグレーション、Hono API ルート、`ServiceProvider`、React ページ、Vitest / Playwright テストを実装し、`pnpm check` で一括検証します。
- **人と Agent の協働開発**：アプリルートには `AGENTS.md` と `.agents/rules/` のプロジェクト規約が同梱されており、依存パッケージをインストールすると導入済みプラグインの開発 Skill が自動的に `.agents/skills/` へ同期されます。開発者が業務ルールを定義し、権限境界をレビューして検収を担い、Coding Agent が規約どおりに実装と検証を実行します。詳しくは[Agent との協働開発](app/start/agent-engineering.md)を参照してください。
- **複数アプリをまたぐ共通機能の切り出し**：業務モジュールや基盤拡張を複数アプリで再利用したい場合は、独立した NocoBase 3 プラグインとしてパッケージ化し、`package.json` の `nocobase` メタデータで実行側エントリ、上書き可能ユニット、同梱 Skill を宣言します。詳しくは[プラグインを作るべき場面](plugins/start/when-to-write.md)を参照してください。

## コミュニティ版と商用版

NocoBase 3 のアプリケーションアーキテクチャはコミュニティ版、プロフェッショナル版、エンタープライズ版で一貫しており、商用テンプレートはコミュニティ版の既定テンプレート `@nocobase/app-template-default` に追加パッケージをプリインストールする構成です。

| エディション | 対応テンプレートパッケージ | 追加される主な機能 |
| --- | --- | --- |
| **コミュニティ版** | `@nocobase/app-template-default` | 完全なオープンソースフレームワーク、標準業務 UI とコンポーネントライブラリ、認証、権限、ユーザー、部門、ファイル、通知、メール、承認、スケジューラー、AI などのコミュニティ版プラグイン、SQLite / PostgreSQL / MySQL / MariaDB / SQL Server / Oracle ドライバー |
| **プロフェッショナル版** | `@nocobase/app-template-pro` | コミュニティ版に加えて、ライフサイクル調停（`@nocobase/app-plugin-lifecycle-coordination`）、高度な承認（`@nocobase/app-plugin-approvals-pro`）、商用データベースドライバー（Dameng、KingbaseES、OceanBase）をプリインストール |
| **エンタープライズ版** | `@nocobase/app-template-enterprise` | プロフェッショナル版に加えて、監査ログ、部門エンタープライズ版、高可用性クラスター向けバックエンド（Redis キャッシュ、同時実行制御、キュー、ジョブ、リアルタイム、RabbitMQ メッセージブローカー、分散 Snowflake ID、クラスター稼働診断）、マルチポータル、マルチアプリ、プラットフォーム SSO、OpenID Connect IdP などのエンタープライズ向けパッケージをプリインストール |

### 商用パッケージの認証済みレジストリーを設定する

プロフェッショナル版やエンタープライズ版のテンプレート、商用プラグイン、商用データベースドライバー、マルチアプリやマルチポータルのパッケージを使用する前に、インストールコマンドを実行する環境で商用パッケージ読み取りトークン（通常は `nbr_` で始まる形式）を設定します。すでに有効な設定がある場合は再実行不要です。

```bash
npm config set "@nocobase:registry" "https://pkg-v3.nocobase.com/"
npm config set "//pkg-v3.nocobase.com/:_authToken" "<read-token>"
npm whoami --registry=https://pkg-v3.nocobase.com/
```

ライセンス提供元から専用のプライベートレジストリー URL が案内されている場合は、上記の `https://pkg-v3.nocobase.com/` をその URL に置き換え、`//pkg-v3.nocobase.com/` を先頭の `https://` と末尾の `/` を除いたホスト名およびパスに置き換えてください。

- **`@nocobase` スコープのみに紐付ける**：商用レジストリーは公開の `@nocobase/*` パッケージもプロキシします。既定の registry 全体は変更しないでください。変更すると通常のサードパーティパッケージが 404 になる場合があります。
- **認証情報を分離して管理する**：コマンドはユーザー単位の `~/.npmrc`（npm と pnpm の双方が参照）に書き込まれます。トークンをプロジェクトのソースコード、ドキュメント、Agent との会話ログに含めないでください。リモートマシンや CI 環境では個別に設定が必要です。
- **個別パッケージの権限を確認する**：`npm whoami` は認証成功のみを確認します。特定の商用パッケージへのアクセス権を確認したい場合は、`npm view <パッケージ名> version --registry=https://pkg-v3.nocobase.com/` を実行してください。

## 3 つの開発トラックから入口を選ぶ

### アプリ開発

単一の業務アプリにおける立ち上げからデータベース、サーバー、クライアント、AI 連携、運用ビルド、基盤機能の再利用までの開発サイクル全体を扱います。

| トピック | 主な内容 | 代表的な入口 |
| --- | --- | --- |
| **はじめに** | ディレクトリ境界、登録エントリ、ローカル開発ループの把握、一気通貫の機能実装と Agent 協働 | [プロジェクト構成](app/start/project-structure.md)、[最初の機能を開発する](app/start/build-a-feature.md)、[ベストプラクティス](app/start/best-practices.md)、[Agent との協働開発](app/start/agent-engineering.md) |
| **データベース** | テーブル作成マイグレーション、Repository 読み書き、トランザクション制御、複数 DB 接続と方言互換 | [マイグレーションとシードデータ](app/database/migrations-and-seeds.md)、[データ照会と操作](app/database/querying-and-repositories.md)、[トランザクションと並行制御](app/database/transactions-and-concurrency.md) |
| **サーバー** | Hono ルートとバリデーション、`ServiceProvider`、権限と行レベルデータ範囲、ワークフロー、バックグラウンドジョブ、リアルタイム通信 | [HTTP ルートと API](app/server/routes-and-apis.md)、[サーバーサービスと ServiceProvider](app/server/services-and-providers.md)、[認証、権限、行レベルデータ範囲](app/server/auth-permissions-and-data-scopes.md) |
| **クライアント** | ページ、独立ワークスペースのサイドバーとメニュー構成、shadcn コンポーネント、フォーム、レイアウトとテーマ | [ページ、ルート、ナビゲーション](app/client/pages-routes-and-navigation.md)、[UI コンポーネントとインタラクション](app/client/ui-components-and-interactions.md)、[データ取得、フォーム、状態管理](app/client/data-requests-and-forms.md) |
| **AI と CLI** | アプリ独自コマンド、外部ツール向けアプリ CLI クライアント、MCP サービス、オンライン Agent 連携 | [アプリコマンドとプラグインコマンド](app/ai-and-cli/commands.md)、[アプリ CLI クライアントの提供](app/ai-and-cli/app-cli.md)、[MCP サービス連携](app/ai-and-cli/mcp.md)、[オンライン Agent 連携](app/ai-and-cli/online-agent.md) |
| **設定、ビルド、テスト** | 多層設定とシークレット、ログとデバッグ、品質ゲート、本番ビルド、テンプレートアップグレード、クラスター分散バックエンド対応 | [アプリ設定とシークレット](app/engineering/configuration-and-secrets.md)、[テストと品質チェック](app/engineering/testing-and-checks.md)、[本番ビルドとテンプレートアップグレード](app/engineering/build-and-upgrade.md)、[クラスターと分散バックエンド対応](app/engineering/cluster-adaptation.md) |
| **基盤機能の活用とカスタマイズ** | プラグイン管理、プラグインソースの上書き（`plugin eject`）、および認証、部門、権限、ファイル、通知、メール、Agent、承認のコード連携 | [プラグイン管理](app/capabilities/plugin-management.md)、[プラグインソースの上書き](app/capabilities/plugin-eject.md)、[認証とユーザー](app/capabilities/authentication-and-users.md)、[部門と組織](app/capabilities/departments.md) |

### プラグイン開発

複数アプリで再利用する機能や大規模システム内の独立モジュールを、標準プラグインパッケージとして整備します。

- **導入と規約**：[プラグインを作るべき場面](plugins/start/when-to-write.md)、[プラグインの作成とディレクトリ構成](plugins/start/create-and-structure.md)、[マニフェストと公開エントリ](plugins/start/manifest-and-exports.md)、[最初のプラグインを書く](plugins/start/write-your-first-plugin.md)
- **クライアントおよびサーバー拡張**：[ページ、ルート、メニュー](plugins/client/pages-and-menus.md)、[データベースリソース、マイグレーション、シード](plugins/server/database-and-migrations.md)、[ルートと HTTP API](plugins/server/routes-and-apis.md)
- **高度な仕組みと公開**：[プラグイン設定とシステム設定](plugins/delivery/configuration-and-settings.md)、[上書き可能ユニットの宣言](plugins/delivery/ejectable-units.md)、[プラグイン Skill と開発ガイド](plugins/delivery/plugin-skills.md)、[ビルドと公開](plugins/delivery/build-and-publish.md)

### マルチアプリ開発

複数の業務入口、親アプリと子アプリの分離、あるいは SaaS 型マルチテナント提供に向けたエンタープライズ構成を開発します。

- **アーキテクチャ選定**：[マルチアプリ構成の概要](multi-app/overview.md)
- **マルチポータル**：[クイックスタートと既存アプリへの導入](multi-app/multi-portal/quickstart-and-setup.md)、[ポータルの開発](multi-app/multi-portal/develop-a-portal.md)、[ポータルの権限とデータ分離](multi-app/multi-portal/access-and-isolation.md)
- **マルチアプリ**：[概要とクイックスタート](multi-app/apps/overview-and-quickstart.md)、[子アプリの開発とパッケージング](multi-app/apps/develop-sub-apps.md)、[プラットフォーム SSO と統一権限](multi-app/apps/platform-sso.md)
- **マルチテナント**：[マルチテナント概要](multi-app/multi-tenant/overview.md)、[テナントアプリの開発と対応](multi-app/multi-tenant/develop-tenant-app.md)、[プラットフォーム構築とノード管理](multi-app/multi-tenant/platform-and-nodes.md)

### フレームワークとリファレンス

上記 3 つの開発トラックすべてが共通して依存する内部構造と、日常的に参照する技術リファレンスです。

- **フレームワークの仕組み**：[概要とランタイムライフサイクル](framework/overview-and-runtime.md)、[サービスコンテナ、トークン、DI](framework/service-container.md)、[データベースエンジンとクエリ構文](framework/database-engine.md)、[バックグラウンドジョブ、メッセージキュー、Worker スレッド](framework/background-queues-and-workers.md)
- **リファレンス**：[API リファレンスと HTTP 規約](reference/api-and-http-conventions.md)、[CLI リファレンス](reference/cli.md)、[設定リファレンス](reference/configuration.md)、[コアパッケージと公式プラグイン一覧](reference/packages-and-plugins.md)

## ガイドおよび Studio との役割分担

- **[ガイド](../manual/index.md)**：業務構築担当者、システム管理者、運用担当者向けです。環境準備、自然言語と Agent を使った業務構築、管理画面での基盤設定、本番デプロイと運用を解説します。
- **開発ドキュメント（本セクション）**：ソースコードを直接扱う開発者と Coding Agent 向けです。ディレクトリ規約、フロントエンドとバックエンドおよびデータベースの API、プラグイン仕様、マルチアプリ構成、技術リファレンスを提供します。Agent から検索する場合は、本サイトの `/ja-JP/llms.txt` とアプリリポジトリ内の `.agents/skills/` を併用してください。
- **[Studio](../studio/index.md)**：複数人や複数プロジェクトで進めるチーム向けの Agent 協働ワークベンチです。アプリコード自体は完全に独立稼働し、Studio には依存しません。

## 次のステップ

- まだローカルプロジェクトがない場合：まず[アプリを作成して起動する](../manual/start/create-and-start.md)に沿って新規アプリを初期化して起動します。
- すでにローカルプロジェクトがある場合：[プロジェクト構成](app/start/project-structure.md)へ進み、ディレクトリ境界、登録エントリ、ローカル開発ループを把握します。
- すぐに一気通貫の実装例を試したい場合：[最初の機能を開発する](app/start/build-a-feature.md)へ進み、顧客管理の例でテーブル作成、API、権限、画面、CLI と MCP、テストまで通して確認します。
