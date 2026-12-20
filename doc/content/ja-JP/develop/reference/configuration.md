---
title: 設定リファレンス
metaDescription: "NocoBase 3 の 5 層設定上書き優先順位、ランタイムデータベースストアと config.locked、secrets.keys、app.publicOrigin、外観とナビゲーション設定項目、環境変数マッピング、カスタム defineAppConfig セクションをまとめたリファレンスです。"
---

アプリの設定は、アプリ本体と登録済みプラグインが協調して定義します。このページでは、既定テンプレートにおける 5 層の設定モデル、主要セクション、外観とナビゲーション設定、環境変数、カスタム検証ルールをまとめています。インストール済みアプリの完全なメタデータは `pnpm nocobase config manifest --json` と `pnpm nocobase config variables --json` で確認できます。運用手順は [設定とシークレット管理](../app/engineering/configuration-and-secrets.md) を参照してください。

## 5 層の上書き優先順位

設定値は低い層から高い層へ次の 5 段階でマージされます。

```text
1. defaults    （server/config/*.ts のコード既定値）
2. deployment  （config.yml または APP_CONFIG_FILE、およびカスタムデプロイプロバイダー）
3. store       （ランタイム設定ストア。例: @nocobase/app-plugin-config のデータベースストア）
4. env         （各セクションの env に明示的にマッピングされた環境変数）
5. runtime     （起動前に config.overrideRuntimeValues() で注入するプロセス限定の上書き）
```

プレーンオブジェクトは再帰的にマージされ、配列とスカラー値は置き換えられます。環境変数は各セクションの `env` で明示的に宣言されたパスにのみ適用され、任意の環境変数名から自動推測されません。YAML 内の `${NAME}` はリテラル文字列として読まれ、展開は行われません。

- **ブートストラップセクション**（`bootstrap: true` が付いた `server`、`database`、`secrets`、`snowflake`、`config`）および `writable` に含まれないパスはランタイムストアに書き込めません。`config.yml` または環境変数で設定します。
- **環境変数による上書き（シャドーイング）:** マッピング済みの環境変数が設定されている間は `config.yml` と `store` の双方より優先され、項目は `lockedByEnv` として扱われます。
- **プロセス限定のランタイム上書き:** `config.overrideRuntimeValues()` は単一プロセス内で最優先に適用されます（ホスト実行やテストハーネス向け）。起動時にストアがアタッチされる前に呼び出す必要があり、ファイルやストアは変更しません。

| 場所 | 用途 |
| --- | --- |
| `server/config/` | セクション既定値、環境変数マッピング、フィールドメタデータ、書き込み規約、検証器 |
| `config.example.yml` | Git 管理可能な設定例（`pnpm nocobase config init` の元ファイル） |
| `config.yml` | 環境固有のローカル設定。機密値を含み得るため Git 管理外に置く |
| `APP_CONFIG_FILE` | 別の設定ファイルを指定（相対パスはアプリルート基準で解決） |
| `dist/variables.json` | ビルド時に生成されるデプロイ環境変数メタデータ（機密値のバックアップではない） |
| `dist/config-manifest.json` | セクション規則、型、列挙値、書き込みポリシーの一覧（`pnpm nocobase config manifest`） |

新規チェックアウトでは `pnpm nocobase config init --dialect sqlite` を実行して `config.yml` と初期キーを作成します。アップグレード時は既存のキーを保持し、再初期化は行わないでください。

## ランタイム設定ストアとロック（`config.*`）

`@nocobase/app-plugin-config` が登録され既定データベース接続がある場合、ランタイム設定ストアは既定で `database` が有効になります。プラグイン設定ページや `pnpm nocobase config set --target store` から変更した書き込み可能設定はストアへ保存され、稼働中インスタンスに同期されます。

| フィールド | 既定値 | 意味 |
| --- | --- | --- |
| `config.store.type` | `database` | 使用するストア種別。`database`、登録済みカスタムストア、または `none`（`APP_CONFIG_STORE=none` で無効化） |
| `config.locked` | `[]` | デプロイ管理者がロックするドット区切りパスまたはパターンの配列（例: `['audit.retentionDays', 'apiKeys.personalMaxDays']`）。ロックされたパスは設定ページからも `--target store` からも変更不可 |
| `config.notifier.adapter` | `inProcess` | インスタンス間通知アダプター（`inProcess` は自プロセスのみ通知。複数インスタンスで即時同期するには共有クラスターアダプターを登録） |
| `config.sync.pollIntervalMs` | `30000` | 各インスタンスがストアのリビジョンを確認するフォールバック間隔（ミリ秒、`0` で無効、`APP_CONFIG_SYNC_POLL_MS`） |
| `config.node.id` | 自動生成 | `pnpm nocobase config status` に表示されるインスタンス識別子（`APP_CONFIG_NODE_ID`） |

```yaml
config:
  store:
    type: database
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
  sync:
    pollIntervalMs: 30000
```

`config.store.type` を切り替えても以前のストアに保存された上書きデータは削除されないため、元に戻すと再有効化される場合があります。内部テーブル（`configEntries`、`configMeta`、`configNodes`）は直接操作せず、プラグインの設定 API または `pnpm nocobase config` を使用してください。

## 主要およびモジュール別設定セクション

| フィールド / セクション | 意味 |
| --- | --- |
| `server.host` / `server.port` / `server.startLog` | リッスンアドレス、ポート、起動ログ表示の切替。既定は `127.0.0.1`、`13000`、`true` |
| `app.publicOrigin` | ブラウザーがアクセスするスキーム、ホスト、ポート（ベースパスなし。例: `https://apps.example.com`）。コールバック、リダイレクト、オリジン検証に使われ、不一致時はサインインが `403 INVALID_ORIGIN` で失敗します。明示的な `APP_PUBLIC_ORIGIN`（`.env` / `.env.local` を含む）は設定ファイルより優先されます |
| `app.sampleData` | 未適用のサンプルシードと `sampleDataToken` 登録を起動時に実行するか（`APP_SAMPLE_DATA`） |
| `database.default` | 既定のデータベース接続名（既定テンプレートでは `main`） |
| `database.connections.<name>` | 方言、接続資格情報、`schemaManagement`（`managed` または `external`） |
| `secrets.keys` | バージョン付きマスターキー（`version:key`、最新キーを先頭）。データベースとランタイム設定ストアの機密値を AES-256-GCM で暗号化し、各種モジュールキーを導出します。全インスタンスで一致させ、アップグレード後も保持する必要があります |
| `api.bodyLimit` / `api.timeout` / `api.rateLimit` | `/api` 全体のボディ上限、タイムアウト、クライアント単位のレート制限（`max`, `window`）。いずれも既定で無効 |
| `auth` / `session` / `apiKeys` | 認証プロバイダー、パスワード復旧、Cookie とセッションストア（`memory`, `fs`, `redis`, `null`）、API キーの有効期限やアイドル無効化ルール |
| `authorization` | 権限セット（`rootSet`, `defaultSet`）とデータ認可ルールプラグイン |
| `users.initialAdmin` | ユーザーテーブルが空のときだけ適用される初期管理者の `username`、`email`、`password`（既存アカウントは上書きしない） |
| `i18n.defaultLocale` | 既定ロケール（既定 `en-US`、リアルタイム変更可）。個人設定がないユーザーに適用 |
| `logging` | `level`（リアルタイム変更可、`APP_LOG_LEVEL` で上書き可）、`console.enabled`、`console.pretty`、`file.enabled`、`file.retentionDays`、`file.maxFileSizeMB`、`file.maxTotalSizeMB` |
| `audit` | 監査ログトランスポートと保持期間（`audit.retentionDays` など） |
| `snowflake.workerId` / `snowflake.epoch` | 並列稼働する各インスタンス固有のワーカー ID（`0` から `1023`、`SNOWFLAKE_WORKER_ID`） |
| `spa.viteDevUrl` | `pnpm dev` がプロキシする Vite 開発サーバーの URL（`false` または `0` でビルド済みクライアントを配信） |
| `caching` / `concurrency` / `drive` / `jobs` / `queue` / `messageBroker` / `realtime` | キャッシュ、排他制御、ファイルストレージ、ジョブ、キュー、メッセージブローカー、リアルタイム通信のバックエンド設定 |
| `mailers` / `mail` / `notification` / `push` / `scheduler` / `agents` / `knowledge` | メール送信サービス、メールボックス連携、通知チャネル、Web Push の VAPID キー、スケジューラー履歴保持、エージェント、ナレッジのベクトルインデックス設定 |

## 外観とナビゲーション設定（`client.*`）

`server/config/client.ts` で定義される `client.*` 設定はブラウザー向けページに埋め込まれ、実行時にリアルタイムで変更できます。`i18n.defaultLocale` とあわせて **システム設定 › 外観**（`/settings/appearance`、API は `/api/config/appearance`）または `pnpm nocobase config set` から管理できます。詳細は [外観](../../manual/foundation/appearance.md) を参照してください。

| 設定キー | 許可される値 / 形式 | 説明 |
| --- | --- | --- |
| `client.app.title` | 空でない文字列 | ブラウザーに表示されるアプリ名 |
| `client.app.logo` | 画像 URL/パス または `{ light, dark, mark, markDark }` | ブランドロゴのバリアント（展開サイドバー用 `light`/`dark`、折りたたみサイドバーやサインイン画面用の正方形マーク `mark`/`markDark`）。ルート相対パス（`/assets/...`）、HTTP(S) URL、インライン画像に対応。アップロード済み画像は `/api/config/appearance/assets/<name>` で配信 |
| `client.app.favicon` | ルート相対パス、HTTP(S) URL、またはインライン画像 | ブラウザータブのアイコン |
| `client.app.watermark` | 画像 URL/パス、`''`（なし）、旧仕様の `true` / `false` | 背景透かし。省略時は既定の NocoBase 透かしを表示 |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | ユーザーが個人設定を選ぶ前の既定カラースキーム |
| `client.app.defaultTheme` | `client/theme/theme-presets.ts` のプリセット ID（`default`, `compact` など） | ユーザーが個人設定を選ぶ前の既定テーマプリセット |
| `client.systemSettings.entry` | `sidebar`（既定）, `header`, `none` | シェル上で **システム設定** の入口を表示する位置 |
| `client.personalSettings.openMode` | `page`（既定）, `dialog` | **個人設定**を専用ページまたはダイアログのどちらで開くか |
| `client.layout.sidebarVariant` | `sidebar`（既定）, `floating`, `inset` | サイドバーコンテナの表示スタイル |
| `client.layout.sidebarFooter` | `default`, `compact`, `false`, または `{ title, subtitle?, href? }` | サイドバーフッターの表示。カスタムテキスト項目（`title`, `subtitle`, `href`）は Professional と Enterprise エディションで書き込み可能として宣言されます |

```yaml
client:
  app:
    title: Acme Workspace
    defaultColorScheme: system
    defaultTheme: default
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
  systemSettings:
    entry: sidebar
  personalSettings:
    openMode: page
  layout:
    sidebarVariant: sidebar
```

ユーザー自身が保存した個人設定（カラースキーム、テーマ、言語）は常にアプリ既定値より優先されます。コードレベルのメニュー構成（サイドバー項目の並び替え、設定ページの昇格、`systemSettings.enabled` による `/settings` 全体の無効化）は `config.yml` ではなく `client/config/app-menu.ts`、`client/config/settings-menu.ts`、`client/config/shell.ts` で定義します。

## データベース設定

接続設定は `database.connections.<name>` に置き、`database.default` で既定接続（`main`）を指定します。SQLite は `filename`、ネットワーク型データベースは `host`、`port`、`database`、`username`、`password` と各データベース固有の TLS やプール設定を使用します。詳細は [データベース設定と互換性](../app/database/database-configuration-and-compatibility.md) を参照してください。

- `schemaManagement: managed` はフレームワークによるマイグレーション管理を許可します。`external` はスキーマ変更を抑止しますが、業務データの読み書き制御は引き続き認可ポリシーで管理します。
- SQLite はテンプレート互換の `database` 表記も受け付け、両方が存在すると `database` が優先されます。古い `database` 値が `DB_FILENAME` を覆い隠さないよう表記を統一してください。
- 既定の `DB_*` 環境変数は `main` 接続専用です。追加接続には `server/config/database.ts` で `@nocobase/app-server/database` の `connectionEnvironment('<name>', '<PREFIX>')` を宣言します。
- 接続の `dialect` を切り替える際は、古い方言固有の項目（SQLite の `filename` など）が残らないよう `pnpm nocobase config init` で新しい接続定義を生成することを推奨します。

## 環境変数

現在のアプリとプラグインが認識する全環境変数は `pnpm nocobase config env` で一覧できます。既定テンプレートの主なマッピングは次のとおりです。

| 環境変数 | 設定パス |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` | `app.publicOrigin` / `app.sampleData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` |
| `SECRETS_KEYS` | `secrets.keys`（カンマ区切りの `version:key`、最新キーが先頭） |
| `AUTH_SECRET` / `SESSION_SECRET` | `auth.secret` / `session.secret` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `MAIL_JOBS` / `MAIL_SYNC_BATCH_SIZE` / `MAIL_AUTOMATIC_SYNC_INTERVAL_MS` / `MAIL_OAUTH_*` / `MAIL_PUSH_WEBHOOK_*` | `mail.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

次の 3 つの環境変数はセクション読み込み前にランタイム自身が参照します。

| 環境変数 | 用途 |
| --- | --- |
| `APP_BASE_PATH` | アプリのマウントベースパス（例: `/main`、`/crm`） |
| `APP_CONFIG_FILE` | デプロイルートの `config.yml` の代わりに読み込む設定ファイルパス |
| `NOCOBASE_STRICT_STARTUP` | `true` の場合、起動失敗時に即座に非ゼロ終了してプロセスマネージャーへ通知 |

`pnpm nocobase secrets rotate` で既存データの再暗号化が完了するまで、`SECRETS_KEYS` 内の古いキーは残しておいてください。署名キーやマスターキーを変更すると既存セッションが無効化されることがあります。

## ブラウザー公開設定とカスタムセクション

`client` セクション全体がブラウザーに公開されます。その他のサーバーセクションでは `defineAppConfig()` の `public` に明示的に列挙したリーフパスだけが公開されます。データベースパスワード、署名キー、API 資格情報は `client` や `public` に含めないでください。

`server/config/announcements.ts` でカスタムセクションを定義する例:

```ts
import { defineAppConfig, envInteger } from '@nocobase/app-server/config';

export default defineAppConfig({
  defaults: { pageSize: 20 },
  fields: {
    pageSize: {
      type: 'number',
      description: 'Default number of announcements per page.',
      examples: [10, 20],
    },
  },
  writable: ['pageSize'],
  apply: 'live',
  env: {
    ANNOUNCEMENTS_PAGE_SIZE: envInteger('pageSize', {
      description: 'Default number of announcements per page.',
    }),
  },
  public: ['pageSize'],
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

定義したファクトリーを `server/config/index.ts` の `defaultAppConfigs({ ... })` に登録します。設定セクションを必要とするプラグインは `defineServerPlugin()` の `requiredConfigSections: ['announcements']`（または `ServiceProvider` の静的 `requiredConfigSections`）を宣言すると、起動前に `pnpm nocobase config check` で未登録を検出できます。

検証関数は起動、再読み込み、`config check` 時に実行されるため、ネットワーク通信や書き込みを行わない純粋な検証に留め、エラーメッセージに機密値を含めないでください。

## 確認、編集、検証

```bash
pnpm nocobase config get client.app.title --explain --json
pnpm nocobase config list --section client --editable true
pnpm nocobase config set --from-env database.connections.main.password=MAIN_DB_PASSWORD
pnpm nocobase config set --json-value 'config.locked=["audit.retentionDays"]' --target file
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

書き込む前に `config get <path> --explain` で有効値の由来と推奨ターゲット（`file`、`store`、`env`）を確認してください。機密パス、接続文字列に埋め込まれた資格情報、および機密値と一致する別フィールドは CLI 出力で自動的に `[redacted]` としてマスクされます。すべてのフラグやストアのエクスポート、インポート手順は [CLI リファレンス](cli.md) を参照してください。
