---
title: 設定リファレンス
metaDescription: NocoBase 3 既定テンプレートの組み込みサーバー設定セクション一覧、config.* ストアとロック項目、client.* 外観設定、環境変数マッピング、ランタイム機能マトリクス、CONFIG_* エラー・警告コード辞典。
---

このページは NocoBase 3 既定テンプレート（`@nocobase/app-template-default`）の設定システム早見表です。組み込みセクション、外観キー、環境変数、ランタイム別の機能境界、エラー・警告コードをまとめています。インストール済みアプリの最新メタデータは `pnpm nocobase config manifest --json` と `pnpm nocobase config variables --json` で確認できます。

| 目的 | 参照ドキュメント |
| --- | --- |
| デプロイ時の `config.yml`、環境変数設定、マスターキーのローテーション | [マニュアル › アプリ設定](../../manual/operations/configuration.md) |
| サーバー側で設定セクションを宣言、読み取り、実行時編集に対応させる | [サーバー › 設定](../app/server/configuration.md) |
| クライアントで `client/config/` の既定値宣言と 2 系統読み取りを行う | [クライアント › 設定](../app/client/configuration.md) |
| プラグインで両端ゼロテンプレート設定、動的変種、アップグレード移行を実装する | [プラグイン開発 › 設定拡張](../plugins/extensions/configuration.md) |
| エンタープライズ版ポータルで設定境界とアンインストール時保持を設計する | [ポータル開発 › 設定拡張](../portal/extensions/configuration.md) |
| 5 層マージ、リコンサイルエンジン、マルチインスタンス同期の仕組みを学ぶ | [フレームワーク › 設定読み込みの仕組み](../framework/configuration-loading.md) |
| 既定テンプレートの組み込み 29 セクションとエラーコードを調べる | **設定リファレンス（本ページ）** |

## 実行時設定ストアとロック（`config.*`）

`config` セクションはランタイムが `defineConfigStoreSettings`（`bootstrap: true`・読み取り専用）で自動登録するため、`server/config/index.ts` に手動宣言する必要はありません。`@nocobase/app-plugin-config` と既定 DB 接続があれば `database` が既定となり、そうでなければ `none` へフォールバックします。

| パス | 既定値 | 環境変数 | 説明 |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | ストア種別：`database`、登録済み外部ストア名、または `none`（切替後も旧ストアのデータは残存） |
| `config.locked` | `[]` | — | 運用者が固定するドット区切りパスまたはパターン配列。一致項目は画面・`store` 書き込みとも読み取り専用 |
| `config.notifier.adapter` | `inProcess` | — | インスタンス間通知アダプター名（`inProcess` は単一プロセスのみ、クラスターでは共有アダプターを登録） |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | ストアリビジョン監視のフォールバック間隔（ミリ秒、`0` で無効） |
| `config.node.id` | 自動生成 | `APP_CONFIG_NODE_ID` | `configNodes` および `config status` に表示されるノード識別子（1〜100 文字の `[\w.:-]`） |

## 既定テンプレートの組み込み設定セクション

既定テンプレート `server/config/index.ts` は次の 28 セクションを登録します（自動登録の `config` を含め計 29 セクション）。

| セクション | ブートストラップ | 実行時書き込み可否 | 用途 |
| --- | --- | --- | --- |
| `config` | はい | 不可 | 実行時ストア、パスロック、通知アダプター、マルチインスタンス同期 |
| `server` | はい | 不可 | HTTP 待受 `host`（`127.0.0.1`）・`port`（`13000`）・`startLog`（`true`） |
| `database` | はい | 不可 | `default`（`main`）および `connections.<name>` の方言・認証・プール・`schemaManagement`（`managed` / `external`） |
| `secrets` | はい | 不可 | `keys`（`version:key` 形式、先頭が現行キー）。AES-256-GCM 暗号化とモジュール鍵派生に使用 |
| `snowflake` | はい | 不可 | 53 ビット安全整数 Snowflake の `workerId`（`0`〜`31`）と `epoch` |
| `app` | いいえ | 不可 | `publicOrigin`（マウントパスを含まない外部オリジン）、`sampleData`、`testData` |
| `api` | いいえ | 可（`restart`） | `/api` 全体の `bodyLimit`・`timeout`・`rateLimit`（`max`・`window`）、既定無効 |
| `apiKeys` | いいえ | 可（`live`） | `allowSameAsMe`・`personalMaxDays`・`personalDefaultDays`・`idleDisableDays` |
| `auth` | いいえ | 一部可 | 認証シークレット、`emailAndPassword.disableSignUp`、`passwordReset.*`、動的 `authenticators.*` |
| `authorization` | いいえ | 不可 | 権限セット（`rootSet`・`defaultSet`）およびデータルールプラグイン設定 |
| `session` | いいえ | 不可 | セッションシークレット、Cookie オプション、セッションバックエンド（`memory`・`fs`・`redis`・`null`） |
| `users` | いいえ | 不可 | `initialAdmin`（`username`・`email`・`password`）。ユーザーテーブルが空のときのみ適用 |
| `client` | いいえ | すべて可（`live`） | HTML に注入される外観・設定入口・サイドバーレイアウト設定（次節参照） |
| `i18n` | いいえ | `defaultLocale`（`live`） | アプリ既定言語（既定 `en-US`）およびサポート言語一覧 |
| `spa` | いいえ | 不可 | `viteDevUrl`（開発時 Vite プロキシ先、`false` または `0` でビルド済み資産を直接配信） |
| `logging` | いいえ | `level`（`live`）、出力先・ファイル設定（`restart`） | ログレベル、コンソール整形、ファイルローテーション（`retentionDays`・`maxFileSizeMB`・`maxTotalSizeMB`） |
| `audit` | いいえ | `retentionDays`（`live`） | 監査ログトランスポート、マスキング、Enterprise 版 DB 監査の保持日数 |
| `drive` | いいえ | `default`（`live`）、`disks.*`（動的、`live`、`local` は保護され `maxFileSizeMb` のみ変更可） | ファイル保存ディスク（`fs`・`s3`・`oss` およびプラグイン提供の種別）と既定ディスク |
| `caching` | いいえ | 不可 | キャッシュ名前空間の既定プロバイダー（メモリまたは Enterprise 版 Redis） |
| `concurrency` | いいえ | `default`（`live`） | 排他ロックの既定バックエンド（ローカル `mutex` または Enterprise 版 Redis） |
| `queue` | いいえ | 不可 | キューバックエンド（`inMemory` または Enterprise 版 Redis）とチャネル設定 |
| `jobs` | いいえ | 不可 | バックグラウンドジョブ実行バックエンド（`memory` または Enterprise 版 Redis）とワーカー設定 |
| `scheduler` | いいえ | 保持設定（`live`）、`jobs` / `autoPrune`（`restart`） | 実行履歴の保持ポリシー、自動掃除、スケジューラー有効化 |
| `messageBroker` | いいえ | 不可 | ブローカーバックエンド、論理バインディング、Outbox / Inbox ポーリング、Enterprise 版 RabbitMQ |
| `realtime` | いいえ | 不可 | WebSocket バックエンド、接続上限、ハートビート、Enterprise 版 Redis ブロードキャスト |
| `mailers` | いいえ | 動的エントリ（`live`） | 共有メール送信器（通知とパスワードリセットで共用する `default` と名前付き送信器） |
| `notification` | いいえ | `channels.*`（動的、`live`） | 通知チャネル（メール・SMS・Webhook・WeCom・Feishu/DingTalk・Pro 拡張チャネル） |
| `push` | いいえ | 不可 | Web Push 用 VAPID キーとサブジェクト |
| `agents` | いいえ | 一部可 | アプリ内 Agent 実行上限、会話ポリシー、MCP サーバー、CLI 公開設定 |

> [!NOTE]
> 任意のプリインストールプラグイン（`@nocobase/app-plugin-mail` の `mail` セクション等）は `pnpm nocobase plugin register` で有効化すると、プラグイン内蔵の `config` 宣言によって自動登録されます。ホスト側で `server/config/<name>.ts` を作成する必要があるのは、既定値やルールをカスタマイズする場合のみです。DB 複数接続と方言の詳細は [データベース接続と方言](../app/database/connections-and-dialects.md) を参照してください。

## 外観とナビゲーション設定（`client.*`）

`server/config/client.ts` で定義されエントリー HTML へ注入されます。全項目がライブ更新（`live`）に対応し、`i18n.defaultLocale` とあわせて **システム設定 › 外観**（`/settings/appearance`、`/api/config/appearance`）から管理できます（[外観設定](../../manual/foundation/appearance.md)）。

| 設定キー | 許可値 / 形式 | 説明 |
| --- | --- | --- |
| `client.app.title` | 空でない文字列 | ブラウザーのタブやシェルに表示されるアプリ名 |
| `client.app.logo` | 画像パス / URL または `{ light, dark, mark, markDark }` | ブランドロゴ変種。ルート相対（`/assets/...`）・HTTP(S) URL・アップロード資産（`/api/config/appearance/assets/<name>`）に対応 |
| `client.app.favicon` | ルート相対パス・HTTP(S) URL・インライン画像 | ブラウザータブアイコン |
| `client.app.watermark` | 画像パス / URL または `''`（無効）、旧 `true` / `false` 互換 | 背景透かし。未設定時は既定透かしを表示 |
| `client.app.defaultColorScheme` | `light`・`dark`・`system` | 個人設定未保存時の既定配色モード |
| `client.app.defaultTheme` | `client/theme/theme-presets.ts` のプリセット ID（`default`・`compact` 等） | 個人設定未保存時の既定テーマプリセット |
| `client.systemSettings.entry` | `sidebar`（既定）・`header`・`none` | アプリシェル上のシステム設定入口の表示位置 |
| `client.personalSettings.openMode` | `page`（既定）・`dialog` | 個人設定を独立ページまたはダイアログで表示 |
| `client.layout.sidebarVariant` | `sidebar`（既定）・`floating`・`inset` | サイドバーコンテナの表示スタイル |
| `client.layout.sidebarFooter` | `default`・`compact`・`false` または `{ title, subtitle?, href? }` | サイドバーフッター様式。カスタム文言項目は Pro / Enterprise で書き込み可能 |

コードレベルのナビゲーション定義（`client/config/app-menu.ts`・`settings-menu.ts`・`header-menu.ts`・`menu-icons.ts` および `client/config/shell.ts` の `systemSettings.enabled`）は `config.yml` では制御されません。

## 環境変数

`pnpm nocobase config env` を実行すると、現在のアプリと有効化済みプラグインが認識するすべての環境変数を一覧できます。

### 組み込みセクションのマッピング変数

| 環境変数 | マッピング先パス |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*`（追加接続は `connectionEnvironment()` で宣言） |
| `SECRETS_KEYS` | `secrets.keys`（カンマ区切り `version:key`、現行キーを先頭） |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / `auth` CLI クライアント一覧 |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId`（有効範囲 `0`〜`31`） |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### ランタイム／ビルド時直読変数

以下は個別セクションの `env` マッピングではなく、ランタイムまたはビルドツールが直接読み取る変数です。

| 環境変数 | 読み取りタイミング | 説明 |
| --- | --- | --- |
| `APP_BASE_PATH` | サーバー実行時 | アプリのマウントパス（例：`/main`・`/crm`）。同一 `dist/` を任意パスで起動可能 |
| `APP_CONFIG_FILE` | サーバー実行時 | デプロイルートの `config.yml` を置き換える設定ファイルパス |
| `NOCOBASE_STRICT_STARTUP` | サーバー実行時 | `true` 指定時、開発監視を無効化し起動失敗時に即座に非ゼロ終了 |
| `APP_STORAGE_DIR` | 単体プロセス実行時 | 単体デプロイのデータ保存先ルート（既定 `storage/` の代替） |
| `NOCOBASE_DEV_ISOLATED` | 開発／テスト実行時 | `true` 指定時、ローカル `.env` / `.env.local` を読まず明示環境のみ使用 |
| `CDN_BASE_URL` | 本番ビルド時（`pnpm build`） | 末尾 `/` の絶対 HTTPS 資産プレフィックス。Vite `base` へ埋め込まれるため変更時は再ビルドが必要 |

## ランタイム別機能マトリクス

| 機能 | サーバー（`app.config`） | クライアント（`app.config` / `app.config.public`） | CLI（`pnpm nocobase config`） |
| --- | --- | --- | --- |
| 設定値の読み取り | `app.config.get(path)`（平文資格情報も取得可） | `app.config.get()`（プラグインおよびホストのクライアント `config` とシェル `client.*`、`ClientAppConfig` 対応）と `app.config.public.get()`（サーバー `public` 許可分） | `config get <path> [--explain]`、`config list`（自動マスク） |
| 層・メタデータの参照 | `items()`・`layers()`・`provenance()`・`revisions()`・`status()`・`manifest()` | サーバー層や宣言ルールへは非アクセス | `config manifest`・`config env`・`config variables`・`config status` |
| `config.yml` の編集 | ファイルを直接書かない | 不可 | `config init`・`config set --target file`・`config unset --target file` |
| 実行時ストアの編集 | 各モジュールルートが `sectionSettings()`、`namedEntryConfig()`、または低レベルの `update()` / `planLeafPatch()` を呼び出し | 各モジュールの権限付き設定 API 経由のみ（例：`/api/config/appearance`） | `config set --target store`、`config unset --target store`、`config store export/import/clear` |
| ライブ更新の反映 | `subscribe(namespace, listener)` または `read-on-use` | ページ再読込の HTML 注入またはモジュール API 再取得 | コマンド単位の実行（`AppCommand.withApp()`） |
| 再起動オーケストレーション | `app.config.requestRestart()`（`restartOrchestratorToken` が必要） | モジュール設定 API 経由 | 手動または外部プロセスマネージャー |

## エラーコードと警告コード

### 書き込み・検証・API エラーコード

`app.config.toApiError()` で標準 `ApiError` へ変換されるか、`ConfigStoreError`・`AppConfigInvalidError`・`ConfigRestartError` として送出されます。

| コード | HTTP ステータス | 原因と対処 |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | フィールド検証・遷移二重検証・`validate()` に不合格。`metadata.paths` の対象パスを修正 |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | パスが `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u` または `300` 文字制限・エントリ名規約に違反 |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | 非 `writable`、`bootstrap` セクション、`config.locked` でロック済み、または保護識別子 |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | 値の型が対象パスまたはフィールドスキーマと不一致 |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | `dynamicEntries` 外のパスへオブジェクトマップを直接書き込み |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | JSON シリアライズ後の値が `64 KiB`（65,536 バイト）を超過 |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | ストアの保存件数が上限 `2000` 件（`maxConfigStoreEntries`）に到達 |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | 暗号化必須パスの読み書き時に `secrets.keys` が未準備、またはストアが `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` が `none` またはストアプラグイン未登録。`config.yml` を使うかストアを有効化 |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | 並行更新やマイグレーションにより `expectedRevision` が古い。再読込して再送信 |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | 基盤 DB または外部設定センターへ到達不能 |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | `restartOrchestratorToken` 未登録。プロセスマネージャーから手動再起動 |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | 再起動待ちの変更がなく、`force: true` も未指定 |

### 起動・リコンサイル・運用警告コード

`app.config.status().warnings`・`pnpm nocobase config check`・`pnpm nocobase config status` で報告されます。

| 警告コード | 意味と対処 |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | `ServiceProvider.register()` がストア接続前に `writable` セクションを参照。`boot()` または利用時へ移動 |
| `CONFIG_STORE_ORPHAN` | 有効な書き込み宣言のない孤立エントリ・ブートストラップ・非リーフ値。自動スキップされるため `config unset --target store` で整理 |
| `CONFIG_STORE_UNSEALABLE` | 暗号化行の復号失敗（`keyMismatch`・`corrupted`・想定外 `plaintext`）。下位層へフォールバック済み。元の `secrets.keys` 復旧または再保存で解消 |
| `CONFIG_NOTIFIER_LOCAL` | 複数オンラインノード構成でローカル `inProcess` 通知器を使用中。即時同期のため共有通知アダプターを導入 |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` がストア無効または接続不能を検出 |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | CLI `config set` で上位環境変数による遮蔽、または 1 コマンド内の `file` / `store` 混在を検出 |

## 関連ドキュメント

- 日常の `config.yml` 設定とキーローテーション：[マニュアル › アプリ設定](../../manual/operations/configuration.md)
- アプリ独自のカスタム設定と設定 API：[サーバー › 設定](../app/server/configuration.md)、[クライアント › 設定](../app/client/configuration.md)
- プラグイン両端のゼロテンプレート設定、動的変種、アップグレード移行：[プラグイン開発 › 設定拡張](../plugins/extensions/configuration.md)
- 5 層モデル、リコンサイルエンジン、拡張トークン：[設定読み込みの仕組み](../framework/configuration-loading.md)
- CLI オプション全体：[CLI リファレンス](cli.md)
