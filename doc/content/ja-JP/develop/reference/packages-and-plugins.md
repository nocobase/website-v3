---
title: コアパッケージと公式プラグイン一覧
metaDescription: "NocoBase 3 のランタイム、コアライブラリ、オープンソースおよび商用のデータベース方言、エージェントと CLI ツール、テンプレート、Community、Professional、Enterprise 向け公式プラグインと pluginPolicy、非推奨プラグインを網羅した一覧です。"
---

このページでは、オープンソースリポジトリと商用リポジトリに含まれる NocoBase 3 のランタイム、コアライブラリ、データベース方言、開発およびデプロイツール、アプリテンプレート、公式プラグインを一覧しています。すべてのアプリが全パッケージを導入する必要はなく、実際の依存関係は各アプリの `package.json` と `pnpm-lock.yaml` によって決まります。公開インターフェースは [API リファレンスと HTTP 規約](api-and-http-conventions.md)、プラグインの有効化や更新は [プラグイン管理](../app/capabilities/plugin-management.md) を参照してください。

## エディションとプラグインポリシー

公式プラグインはすべて `package.json` にエディション（`nocobase.edition`）と導入ポリシー（`nocobase.pluginPolicy`）を宣言しています。

- **エディション（`edition`）:**
  - `community`（省略時）: Community、Professional、Enterprise の全テンプレートで利用可能。
  - `pro`: Professional または Enterprise エディションが必要。
  - `enterprise`: Enterprise エディションが必要。
- **導入ポリシー（`pluginPolicy`）:**
  - `preinstall-and-enable`: 該当エディションのテンプレートで `dependencies` に含まれ、Client、Server、CLI 入口が既定で登録済み。
  - `preinstall-only`: 既定では未登録のまま `devDependencies` にプリインストールされ、Agent Skills を提供。有効化は `pnpm nocobase plugin register <name>` で実行。
  - `do-not-preinstall`: テンプレートには含まれず、必要に応じて個別にインストールして登録。
  - `deprecated`: 既存アプリ向けに維持されており、新規アプリでの利用は非推奨。

インポートは必ず `package.json` に宣言されたパッケージルートまたは公開サブパスから行い、内部の `src/` や `dist/` には直接依存しないでください。サーバー向けパッケージをクライアントバンドルに含めないようにしてください。

## アプリランタイム、ホスト、テンプレート

| パッケージ | エディション | 用途 |
| --- | --- | --- |
| [`@nocobase/app-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-client) | Community | React ランタイム、ルート、メニュー、サービス、重複送信防止、クライアント拡張 |
| [`@nocobase/app-server`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-server) | Community | サーバーランタイム、HTTP ルーター、OpenAPI、設定、メーラー、冪等処理、リソース統合 |
| [`@nocobase/app-cli`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli) | Community | アプリ CLI（`pnpm nocobase`）、ランタイムコマンド、プラグイン管理、開発およびビルドツール |
| [`@nocobase/app-websocket`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-websocket) | Community | WebSocket 契約と Node サーバーアダプター |
| [`@nocobase/app-host`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-host) | Community | NocoBase アプリ向け単体ランタイムホスト |
| [`@nocobase/app-host-docker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-host-docker) | Community | App Host 向けの Docker 起動バックエンド |
| `@nocobase/app-daemon` | Enterprise | マネージド App Host 向けの独立 NocoBase App Daemon |
| [`@nocobase/app-template-default`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/templates/app-template-default) | Community | 標準の Community 機能を備えた既定アプリテンプレート |
| `@nocobase/app-template-pro` | Professional | Default に Professional パッケージをプリインストールしたテンプレート |
| `@nocobase/app-template-enterprise` | Enterprise | Default に Professional と Enterprise パッケージをプリインストールしたテンプレート |

## コアライブラリ

| パッケージ | エディション | 用途 |
| --- | --- | --- |
| [`@nocobase/api-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/api-client) | Community | Fetch ベースの HTTP、ストリーミング、リモート Repository クライアント |
| [`@nocobase/audit`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/audit) | Community | 宣言的なリクエスト監査イベント、トランスポート設定、JSON Lines ファイル出力 |
| [`@nocobase/authorization`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/authorization) | Community | 認可モデル、権限セット、レコードアクセス、データスコープ |
| [`@nocobase/backup`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/backup) | Community | アプリのデータベースとローカルファイルのバックアップおよび復元 |
| [`@nocobase/caching`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/caching) | Community | キャッシュインターフェースとアダプター |
| [`@nocobase/concurrency`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/concurrency) | Community | 業務の同時実行制御インターフェース、Mutex 契約、共通エラー生成 |
| [`@nocobase/config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/config) | Community | 組み合わせ可能な設定プロバイダー、パーサー、マージ機構 |
| [`@nocobase/db`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db) | Community | データモデル、クエリ、Repository、マイグレーション、シード、トランザクション、ポリシー |
| [`@nocobase/document-extractor`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/document-extractor) | Community | ワーカー分離されたローカル文書テキスト抽出 |
| [`@nocobase/drive`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/drive) | Community | ファイルストレージ管理とドライバー（`fs`, `s3`, `oss`, カスタム） |
| [`@nocobase/i18n`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/i18n) | Community | クライアントとサーバー共通の多言語化ランタイム |
| [`@nocobase/jobs`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/jobs) | Community | バックグラウンドジョブおよび永続的な定期ジョブスケジューリング |
| [`@nocobase/lifecycle`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/lifecycle) | Community | レコード状態、宣言的遷移、コミット後エフェクトのディスパッチ |
| [`@nocobase/logging`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/logging) | Community | 構造化ログのインターフェース、フォーマット、ファイルローテーション |
| [`@nocobase/mailer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/mailer) | Community | SMTP および Resend によるメール送信 |
| [`@nocobase/markdown-mermaid`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/markdown-mermaid) | Community | React Markdown 向けの遅延読み込み、テーマ追従 Mermaid 描画 |
| [`@nocobase/message-broker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/message-broker) | Community | ミドルウェア非依存のメッセージ発行および購読 |
| [`@nocobase/queue`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/queue) | Community | アプリキュー、プロデューサー、コンシューマー |
| [`@nocobase/realtime`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/realtime) | Community | リアルタイム通信プロトコル、ブラウザークライアント、認可付きサーバートピック |
| [`@nocobase/repository-input`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/repository-input) | Community | クライアントとサーバーで共有する Repository フィルターおよびクエリ入力ビルダー |
| [`@nocobase/secrets`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/secrets) | Community | バージョン付きキーリング、用途別キー導出、AES-256-GCM 暗号化エンベロープ |
| [`@nocobase/service-provider`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/service-provider) | Community | サービスコンテナ、型付きトークン、DI、プロバイダーライフサイクル基盤 |
| [`@nocobase/session`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/session) | Community | セッション管理と差し替え可能なセッションストア |
| [`@nocobase/snowflake`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/snowflake) | Community | 分散 Snowflake ID 生成 |
| [`@nocobase/tar`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/tar) | Community | tar アーカイブの安全な作成、検査、展開 |
| [`@nocobase/worker-thread`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/worker-thread) | Community | Node.js ワーカー スレッドでの単一タスク分離実行 |
| `@nocobase/app-daemon-protocol` | Enterprise | NocoBase App Daemon 用ワイヤープロトコル |
| `@nocobase/portal-metadata` | Enterprise | Multi-portal と Deployment で共有するポータルマニフェスト検証と多言語メタデータ |

## データベース方言

`@nocobase/db` はオープンソース 5 種、商用 3 種の計 8 つの公式方言パッケージで各データベースに接続します。方言は設定に応じて読み込まれるデータベースアダプターであり、アプリプラグインではありません。詳細は [データベース設定と互換性](../app/database/database-configuration-and-compatibility.md) を参照してください。

| パッケージ | データベース | エディション | 備考 |
| --- | --- | --- | --- |
| [`@nocobase/db-sqlite`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-sqlite) | SQLite | Community | ローカル開発の既定方言 |
| [`@nocobase/db-postgres`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-postgres) | PostgreSQL | Community | オープンソース |
| [`@nocobase/db-mysql`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-mysql) | MySQL および MariaDB | Community | オープンソース |
| [`@nocobase/db-mssql`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-mssql) | Microsoft SQL Server | Community | オープンソース |
| [`@nocobase/db-oracle`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-oracle) | Oracle Database | Community | オープンソース |
| `@nocobase/db-dameng` | Dameng (DM) | Professional / Enterprise | Pro レジストリから配布。対象 Dameng バージョンでの結合契約検証が完了するまで実験的扱い |
| `@nocobase/db-kingbase` | KingbaseES | Professional / Enterprise | Pro レジストリから配布（PostgreSQL 互換モード） |
| `@nocobase/db-oceanbase` | OceanBase CE | Professional / Enterprise | Pro レジストリから配布（MySQL 互換テナント） |

## エージェントとリモート CLI パッケージ

| パッケージ | 用途 |
| --- | --- |
| [`@nocobase/acp-bridge`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/acp-bridge) | Agent Client Protocol（ACP）経由でローカルコーディングエージェントを接続 |
| [`@nocobase/agent-protocol`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/agent-protocol) | アプリ、ランナー、リモート CLI 間の共通スキーマとエラーコード |
| [`@nocobase/agent-runner`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/agent-runner) | マシンをアプリへ登録し、キュー内のエージェント実行を取得してローカルエージェントを駆動 |
| [`@nocobase/app-cli-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli-client) | ブラウザーのデバイス認可でサインインし `/api/cli/manifest` の業務コマンドを実行するブランド CLI |
| [`@nocobase/app-cli-distribution`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli-distribution) | サーバー側での CLI アーティファクト配布と導入支援 |
| [`@nocobase/cli-envelope`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/cli-envelope) | 共通の CLI `--json` エンベロープ仕様と Node バージョンチェック |

## 開発、テスト、デプロイツール

| パッケージ | エディション | 用途 |
| --- | --- | --- |
| [`@nocobase/app-skills`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-skills) | Community | アプリ開発、プラグイン開発、アップグレード、デプロイ向け公式 Agent Skills |
| [`@nocobase/app-testing`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/app-testing) | Community | 対応 DB 方言横断のアプリ、CLI、クライアントページ向けテストフィクスチャ |
| [`@nocobase/db-testing`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-testing) | Community | ポータブルで分離されたデータベーステスト環境フィクスチャ |
| [`@nocobase/db-testkit`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-testkit) | Community | `@nocobase/db` 方言共通の結合テスト契約 |
| [`@nocobase/dev-config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/dev-config) | Community | 共通の TypeScript、Oxlint、ESLint、Prettier、Vitest、Vite 設定 |
| [`@nocobase/create-app`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/create-app) | Community | アプリ作成スキャフォールディング（`pnpm create @nocobase/app@beta`） |
| [`@nocobase/create-plugin`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/create-plugin) | Community | プラグイン作成スキャフォールディング（`pnpm create @nocobase/plugin@beta`） |
| [`@nocobase/app-installer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/app-installer) | Community | デプロイアーカイブからサーバー上へアプリをインストール、更新、ロールバック |
| [`@nocobase/typescript7`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/typescript7) | Community | アプリ開発向けネイティブ TypeScript コンパイラツール |
| `@nocobase/create-portal` | Enterprise | Multi-portal アプリ内に業務ポータルを作成 |
| `@nocobase/deploy-cli` | Enterprise | プロジェクトローカルのパッケージ公開とアプリデプロイコマンド |

## Community 公式プラグイン

オープンソースリポジトリには現行のアプリプラグインが 29 個含まれています（アルファベット順）。

| パッケージ | 導入ポリシー（`pluginPolicy`） | 用途 |
| --- | --- | --- |
| [`@nocobase/app-plugin-agents`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-agents) | `preinstall-and-enable` | エージェント、モデルサービス、会話、ランナー、CLI やランナーのアーカイブ配信 |
| [`@nocobase/app-plugin-api-keys`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-api-keys) | `preinstall-and-enable` | スコープ制限と有効期限ポリシーを備えたシステムおよび個人 API キー |
| [`@nocobase/app-plugin-approvals`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-approvals) | `preinstall-only` | 独自フォーム項目付きの承認フロー、バージョン管理定義、承認センター、リポジトリ配信 |
| [`@nocobase/app-plugin-auth-ldap`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-auth-ldap) | `do-not-preinstall` | LDAP ディレクトリまたは Microsoft Active Directory アカウントでのサインイン |
| [`@nocobase/app-plugin-authentication`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authentication) | `preinstall-and-enable` | サインイン方式、セッション、パスワード復旧、アカウントセキュリティ |
| [`@nocobase/app-plugin-authorization`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authorization) | `preinstall-and-enable` | ロール、業務権限宣言、アクセス判定、権限管理 UI |
| [`@nocobase/app-plugin-authz-default-access`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-default-access) | `preinstall-and-enable` | 業務リソースの既定データアクセス範囲ルール |
| [`@nocobase/app-plugin-authz-restriction-rules`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-restriction-rules) | `preinstall-and-enable` | 条件によってレコードの閲覧範囲をさらに絞る制限ルール |
| [`@nocobase/app-plugin-authz-sharing-rules`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-sharing-rules) | `preinstall-and-enable` | ルールに基づいて他メンバーへレコードを共有 |
| [`@nocobase/app-plugin-concurrency`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-concurrency) | `preinstall-and-enable` | アプリ所有の同時実行制御サービスとプロセス内 Mutex |
| [`@nocobase/app-plugin-config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-config) | `preinstall-and-enable` | データベース型ランタイム設定ストア、インスタンス同期、外観設定 |
| [`@nocobase/app-plugin-database-explorer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-database-explorer) | `preinstall-and-enable` | データベース接続、コレクション、フィールド、インデックス、制約の読み取り専用ブラウザー |
| [`@nocobase/app-plugin-demo-mode`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-demo-mode) | `do-not-preinstall` | 独立デモデータセット、訪問者アカウント、書き込み保護、定期リセット、模擬エージェントモデル |
| [`@nocobase/app-plugin-department`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-department) | `preinstall-and-enable` | 共有部門ディレクトリサービス、所属メンバー管理、拡張ポイント |
| [`@nocobase/app-plugin-file`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-file) | `preinstall-and-enable` | ファイル Repository、アップロード API、安定したコンテンツ URL |
| [`@nocobase/app-plugin-foundation`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-foundation) | `preinstall-and-enable` | 導入および登録済みプラグイン、バージョン状態、有効化や更新コマンドの表示 |
| [`@nocobase/app-plugin-i18n`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-i18n) | `preinstall-and-enable` | アプリの多言語化統合と表示言語切り替え |
| [`@nocobase/app-plugin-knowledge`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-knowledge) | `preinstall-only` | バージョン付き Markdown 文書スペース、検索、ベクトルインデックス、提案レビュー、スナップショット出力 |
| [`@nocobase/app-plugin-mail`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-mail) | `preinstall-and-enable` | チームおよび個人メールボックス、送信、再開可能な同期、拡張可能なプロバイダー |
| [`@nocobase/app-plugin-message-broker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-message-broker) | `preinstall-and-enable` | 業務イベントのトランザクション送信と冪等消費を支えるアウトボックスおよびインボックスリレー |
| [`@nocobase/app-plugin-notification`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification) | `preinstall-and-enable` | 通知種別、保存、配信ランタイム、ログ、個人受信設定 |
| [`@nocobase/app-plugin-notification-in-app`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-in-app) | `preinstall-and-enable` | アプリ内通知チャネル、受信箱ページ、ヘッダー通知ボタン |
| [`@nocobase/app-plugin-notification-providers`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-providers) | `preinstall-and-enable` | 組み込み通知チャネルとプロバイダー（メール、Feishu や DingTalk ボット、SMS） |
| [`@nocobase/app-plugin-notification-web-push`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-web-push) | `preinstall-and-enable` | ブラウザーおよびモバイル向け Web Push 購読と配信 |
| [`@nocobase/app-plugin-scheduler`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-scheduler) | `preinstall-and-enable` | コード宣言による定期実行ジョブ、実行履歴、有効および無効切替 |
| [`@nocobase/app-plugin-table-views`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-table-views) | `preinstall-only` | 一覧テーブルの個人別列表示、幅、並び替え、既定条件、エクスポート（全員共通既定値付き） |
| [`@nocobase/app-plugin-template-print`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-template-print) | `preinstall-only` | DOCX および PDF テンプレート印刷実装用の Agent Skill 専用パッケージ（Client、Server、CLI 入口なし） |
| [`@nocobase/app-plugin-users`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-users) | `preinstall-and-enable` | ユーザー管理、プロフィール、招待、ロール割り当て、セッション失効 |
| [`@nocobase/app-plugin-verification`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-verification) | `do-not-preinstall` | ワンタイム認証コード、確認済み電話番号、重要操作前のステップアップ本人確認 |

## 商用公式プラグイン（Professional および Enterprise）

商用リポジトリには現行のアプリプラグインが 17 個含まれています（アルファベット順）。Pro レジストリから配布され、該当する商用ライセンスが適用されます。

| パッケージ | 最小エディション | 導入ポリシー（`pluginPolicy`） | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | 承認の商用拡張（オンラインデザイナー、カスタムステップ UI、外部接続、個人委任、引き継ぎ、投票、オンラインエージェント） |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | データベース監査トランスポート、監査ログ管理画面、Excel 出力、保持期間管理 |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | Redis により複数インスタンス間でキャッシュ、カウンター、ブルームフィルターを共有 |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | マルチインスタンス稼働の準備状況診断とクラスター設定用 Agent Skills |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | 複数インスタンス間のロックと同時実行数を制御する Redis Mutex バックエンド |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `do-not-preinstall` | 部門ディレクトリ（`@nocobase/app-plugin-department`）向けのエンタープライズ拡張 |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | 実行ノードとアプリインスタンスの管理、アプリパッケージのデプロイ、履歴表示 |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | メインアプリが接続アプリ向けに OpenID Connect でメンバーを認証する IdP 機能 |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | 複数インスタンス横断の通常および定期ジョブ向け Redis バックエンド |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | 条件分岐や子プロセスを待機する親レコードライフサイクルの調停 |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | 事前構築した RabbitMQ エクスチェンジとキューによるメッセージ送受信 |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | メンバーがメインワークスペースから開ける子アプリの一覧とアクセス管理 |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | 単一アプリ内で分離された複数業務ポータルとポータル切替を管理 |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | プラットフォームアカウントで子アプリへシングルサインオンする機能 |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | Redis と BullMQ を用いた複数インスタンス向けキューバックエンド |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | Redis Pub/Sub による複数インスタンス間のリアルタイムイベント配信 |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | クラスター各インスタンスへの Snowflake ワーカー ID 自動割り当てと診断 |

## 非推奨プラグイン

次のプラグインは `package.json` で `nocobase.pluginPolicy: "deprecated"` とマークされています。既存アプリでは引き続き利用できますが、新規アプリでは代替パッケージを使用してください。

| パッケージ | エディション | 状態と推奨される代替 |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | 非推奨。新規アプリでは `@nocobase/app-plugin-department` を使用 |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | 非推奨。新規アプリでは `@nocobase/app-plugin-department` と任意の `@nocobase/app-plugin-department-pro` を使用 |
| `@nocobase/app-plugin-approval` | `pro` | ライフサイクル連動型の旧承認プラグイン（非推奨）。新規アプリでは `@nocobase/app-plugin-approvals`（および任意の `@nocobase/app-plugin-approvals-pro`）を使用 |
| `@nocobase/app-plugin-task-center` | `pro` | 非推奨。新規アプリでの利用は非推奨（既存アプリは継続利用可能） |

## バージョン管理とスキャフォールディング

- 各パッケージは独立したバージョン番号を持ち、メジャーバージョンだけでは NocoBase 2 と 3 を判別できません。依存の再現には `pnpm-lock.yaml` を使い、アップグレード時はテンプレート、ランタイム、プラグインのピア依存、データベース方言をあわせて確認してください。
- 新規アプリ作成には `pnpm create @nocobase/app@beta`（`@nocobase/create-app`）、新規プラグイン作成には `pnpm create @nocobase/plugin@beta`（`@nocobase/create-plugin`）を使用します。
- `plugin register`、`plugin unregister`、`plugin remove`、`plugin update`、`plugin inspect`、`plugin eject` の詳細は [CLI リファレンス](cli.md)、マルチインスタンス構成での Redis、RabbitMQ、Snowflake Worker、Cluster Readiness の組み合わせは [クラスター対応](../app/engineering/cluster-adaptation.md) を参照してください。
