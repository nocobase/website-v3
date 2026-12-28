---
title: アプリ設定
metaDescription: "NocoBase 3 で config.yml や環境変数に必須となるデプロイパラメーターと初期化ルール、管理画面のシステム設定から直接編集できる日常設定、運用ロック、よく使うコマンド、secrets.keys マスターキーのローテーション手順を解説します。"
---

NocoBase 3 では既定でデータベース設定ストア（`config.store.type: database`）が有効になっています。本番デプロイや基盤インフラの調整時にデプロイディレクトリの `config.yml`（または環境変数）へ記述するのは、起動と基盤に不可欠な項目だけです。外観、認証方式、通知、メールなどの日常的な運用設定は**管理画面の「システム設定」から直接変更**でき、設定ファイルを手編集する必要はありません。

## `config.yml`（または環境変数）で必須となる設定

以下の項目は起動前に準備が必要なパラメーターや基盤インフラに該当するため、管理画面からは変更できません。`config.yml` に記述する（または環境変数で注入する）必要があり、変更後は**アプリの再起動で反映**されます。

### 1. 初回本番公開時の必須設定

| 設定項目 | 用途 | 対応する環境変数 |
| --- | --- | --- |
| `server` | HTTP 待受アドレス（`host`、既定 `127.0.0.1`）とポート（`port`、既定 `13000`） | `APP_SERVER_HOST`、`APP_SERVER_PORT` |
| `app.publicOrigin` | ブラウザーがアクセスするスキーム、ドメイン、ポート（**`/main` などのマウントパスは含めない**）。ログインコールバックとオリジン検証に使用され、不一致時はログインで `403 INVALID_ORIGIN` が返ります | `APP_PUBLIC_ORIGIN`（マウントパスは `APP_BASE_PATH`） |
| `database` | 既定のデータベース接続と方言（SQLite、PostgreSQL、MySQL、SQL Server、Oracle） | `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL` |
| `secrets.keys` | バージョン付き暗号化マスターキーの一覧（現行キーを先頭）。ログインセッション鍵の派生とデータベース保存時の認証情報暗号化に使用 | `SECRETS_KEYS` |
| `users.initialAdmin` | 初回起動時にユーザーテーブルが空の場合のみ作成される初期管理者（運用開始後に変更しても既存アカウントはリセットされません） | `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD` |

最小構成の本番用 `config.yml` の例は次のとおりです（パスワードはファイルへ平文で書かず、環境変数から注入することを推奨します）。

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # パスワードは環境変数 DB_PASSWORD で注入

secrets:
  keys:
    - version: 1
      key: "<openssl rand -hex 32 で生成した 64 文字の 16 進キー>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # 初期パスワードは環境変数 INITIAL_ADMIN_PASSWORD で注入
```

> [!CAUTION] `secrets.keys` の YAML と環境変数での書式の違いに注意
> `config.yml` では、`secrets.keys` を上記のオブジェクト配列形式（`- version` / `key`）で記述する必要があり、`version:key` の文字列としては書けません。カンマ区切りの `version:key` 形式（例：`SECRETS_KEYS=2:<新キー>,1:<旧キー>`）を使うのは環境変数 `SECRETS_KEYS` の場合のみです。

### 2. 必要に応じて設定するインフラ項目

単一インスタンス構成は既定値のまま利用できます。本番環境の要件に応じて、次の設定を `config.yml` に追記してください。

| 設定セクション | 設定が必要になる場面 | 説明 |
| --- | --- | --- |
| `drive` | 添付ファイルを S3 や Alibaba Cloud OSS に保存したいとき | 既定ではローカルの `storage/` ディスクを使用します。[ファイルストレージ](../foundation/file-storage.md)の管理画面は読み取り専用の点検と接続テストのみを提供し、ディスクの追加・変更は `config.yml` で行います |
| `logging` | ログファイルの保持日数、単一ファイル上限、コンソール出力形式を調整したいとき | `logging.level` は CLI からオンライン変更できますが、ファイルローテーションや出力形式は `config.yml` を変更して再起動します |
| `api` | API 全体のリクエストボディ上限、タイムアウト、レート制限を設けるとき | `bodyLimit`、`timeout`、`rateLimit` を制御します（環境変数 `API_BODY_LIMIT`、`API_TIMEOUT`） |
| `audit.transports` | 操作監査ログの収集を有効にしたいとき | 既定では無効です。ローカルの `.jsonl` ファイル（`driver: file`）またはエンタープライズ版のデータベース監査ストア（`driver: database`、[監査ログ](../foundation/audit-logs.md) を参照）を設定できます |
| **クラスター共有バックエンド** | マルチインスタンスの高可用性構成を行うとき | ノードごとの `snowflake.workerId` 割り当てに加え、エンタープライズ版の共有 Redis / RabbitMQ バックエンド（`caching`、`concurrency`、`jobs`、`queue`、`realtime`、`messageBroker`）を設定します。詳細は [クラスター構成概要](cluster/overview.md) を参照してください |

## `config.yml` の初期化と編集

アプリを作成・初期化すると、ルートディレクトリに `config.yml` とコメント付きの参考テンプレート `config.example.yml` が生成されます。デプロイ先に設定ファイルがない場合は初期化ウィザードを実行します。

```bash
# 対話形式で DB 方言を選択し、接続テストと最初の secrets.keys マスターキーを自動生成
pnpm nocobase config init

# 非対話環境（コンテナーやスクリプト）では方言を直接指定
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

設定ファイルを管理する際は次の 4 点を守ってください。

- **`config.yml` や `.env` を Git にコミットしない**：DB パスワードやマスターキーが含まれるため、各環境のデプロイディレクトリにのみ配置し、リポジトリには `config.example.yml` のみをコミットします。
- **YAML は `${VAR}` を展開しない**：`config.yml` 内に `${DB_PASSWORD}` と記述するとリテラル文字列として読み込まれます（`config check` で警告されます）。環境変数から注入する場合は、デプロイディレクトリの `.env` / `.env.local` に書くかプロセス環境変数を直接渡してください（`.env < .env.local < プロセス環境変数` の順で自動読み込みされ、`.env` では `$VAR` / `${VAR}` の展開に対応しています）。
- **別パスの設定ファイルに対応**：`APP_CONFIG_FILE` を指定すると任意のパスの設定ファイルを読み込めます（相対パスはデプロイルート基準）。未指定時は `config.yml`、`config.yaml`、`config.toml`、`config.json` の順に自動探索します。最小構成のコンテナーや PaaS では `config.yml` を置かず、環境変数のみで起動することも可能です。
- **ファイル変更後は再起動が必要**：`config.yml`、`.env`、環境変数を変更した後はアプリを再起動して反映します。

## 管理画面から直接変更できる設定（`config.yml` 不要）

アプリの起動後、以下モジュールの日常設定は既定でデータベース設定ストアに保存されます。管理者は管理画面の「システム設定」から直接変更でき、認証情報は自動暗号化され、項目ごとの**既定値に戻す**にも対応します。マルチインスタンス構成でも自動で同期されるため（既定で 30 秒ごとのポーリング）、サーバーごとにファイルを書き換える必要はありません。

| システム設定メニュー | オンライン編集できる内容 | 反映タイミング |
| --- | --- | --- |
| [外観](../foundation/appearance.md)（`/settings/appearance`） | アプリ名、既定言語、ロゴ / Favicon / ウォーターマーク、既定配色モードとテーマ、サイドバー様式とフッター | 即時反映 |
| [認証](../foundation/authentication.md)（`/settings/authentication`） | セルフサインアップ、パスワードポリシーとメール再設定、セッションポリシー、OAuth / SSO / LDAP などのログイン方式 | 主な項目は即時反映、基盤項目は再起動が必要 |
| [API キー](../foundation/api-keys.md)（`/settings/api-keys`） | 個人キーの最大・既定有効期間、「自分の権限と同じ」の許可可否、未使用自動無効化日数 | 即時反映 |
| [通知](../foundation/notifications.md)（`/settings/notifications`） | アプリ内通知、メールチャネルと共有送信器、Webhook、SMS、ブラウザー通知チャネル | 即時反映 |
| [メール](../foundation/mail.md)（`/settings/mail`） | Gmail / Microsoft 365 / IMAP / SMTP プロバイダー、同期ポリシー、アカウント設定 | 即時反映 |
| [スケジュール実行](../foundation/schedules.md)（`/settings/automation/schedules`） | 実行履歴の保持日数、ジョブごとの最大保持件数などの運用ポリシー | 即時反映（スケジューラーバックエンド切替は再起動が必要） |
| [CLI と MCP](../foundation/cli-and-mcp.md)（`/settings/mcp`） | MCP Server の有効化スイッチ、全体の読み取り専用モード、公開モジュール範囲 | 即時反映 |
| [監査ログ](../foundation/audit-logs.md)（`/settings/system/audit-logs`、エンタープライズ版） | データベース監査ログの保持日数 | 即時反映 |

## 高度な制御、よく使うコマンド、マスターキー保護

### 優先順位と運用ロック

同じ設定項目が複数箇所に存在する場合、反映される優先順位は常に次のとおりです。

```text
コード既定値  <  config.yml  <  管理画面のオンライン変更（データベース）  <  環境変数
```

日常運用では次の 3 点を覚えておいてください。

- **環境変数は管理画面の入力欄をロックする**：コンテナーや `.env` で宣言済み環境変数が設定されている場合、`config.yml` やオンライン変更より常に優先され、管理画面の該当項目は自動で読み取り専用になります。
- **個別項目または全項目のオンライン変更を禁止する**：コンプライアンス基準値などを管理画面から変更させたくない場合は、`config.yml` の `config.locked` にパスを追加します。厳格な GitOps 運用でオンライン編集を完全に禁止する場合は、`config.store.type` を `none`（または `APP_CONFIG_STORE=none`）に設定します。

```yaml
config:
  store:
    type: database # none に変更すると管理画面のオンライン変更を全面無効化（DB 履歴は消去しない）
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(ストアを無効化してもデータベース内の保存済み上書き値は削除されないため、`database` に戻すと再び有効になります。完全に消去したい場合は `pnpm nocobase config store clear` を実行してください。)*

- **マルチインスタンスでは静的ファイルを統一する**：クラスター内の全インスタンスで同一の `config.yml`（または同じ静的環境変数セット）と同一の `secrets.keys` を共有し、ノードごとに異なる `APP_CONFIG_NODE_ID`（および手動モードの `SNOWFLAKE_WORKER_ID`）のみ個別に注入します。

### よく使う運用コマンド

ソースディレクトリでは `pnpm nocobase ...` を使用します。本番ビルド成果物ディレクトリ（`dist/`）では先頭を `node dist/cli/index.js ...` に置き換えてください。

```bash
# 1. 再起動前の総合チェック（構文、必須項目、シークレット、SQLite 以外の DB 接続を検証）
pnpm nocobase config check
pnpm nocobase config check --connect      # SQLite 接続も含めて検証
pnpm nocobase config check --no-connect   # DB に接続しないオフライン静的チェック
pnpm nocobase config check --strict       # 警告がある場合もエラー終了

# 2. 「config.yml を変更しても効かない」原因の切り分けと環境変数の確認
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # オンライン変更済みの項目を一覧表示
pnpm nocobase config env --missing-required       # 未設定の必須環境変数をチェック

# 3. 安全な設定書き込み、またはオンライン上書きを解除して config.yml 基準値へ戻す
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. マルチインスタンス間の設定同期とドリフト点検
pnpm nocobase config status

# 5. データベース設定ストアのエクスポート、インポート、初期化（別環境へ DB を複製した後は clear を推奨）
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### `secrets.keys` マスターキーの保護とローテーション

> [!IMPORTANT] アップグレードや移行時は必ず既存のマスターキーを引き継ぐ
> バージョンアップやサーバー移行では必ず既存の `secrets.keys` を保持し、`config init --force` で上書きしないでください。マスターキーを定期ローテーションする際は、次の 4 手順を厳守してください。
>
> 1. 新しい 32 バイトの 16 進キー（`openssl rand -hex 32`）を生成し、より大きいバージョン番号で `secrets.keys` の**先頭**に追加しつつ、**旧キーを後ろに残します**。
> 2. `pnpm nocobase secrets rotate --dry-run` を実行して再暗号化対象を事前確認します。
> 3. `pnpm nocobase secrets rotate` を実行し、既存の暗号化データを新キーで再暗号化します（アプリ稼働中でも安全に実行でき、中断しても再実行できます）。
> 4. `pnpm nocobase secrets status` で旧キー参照が残っていないことを確認してから、旧キーを削除します。
>
> 現行のマスターキーを切り替えると既存のログインセッションが無効化されるため、メンバーは再ログインが必要です。

データベースバックアップを別環境へリストアした際に起動ログへ `CONFIG_STORE_UNSEALABLE` が出力される場合、新環境の `secrets.keys` では元環境で暗号化された設定を復号できません。

- **元環境の暗号化設定を維持したい場合**：元環境の旧キーを `secrets.keys` 末尾へ追加したうえで、上記 4 手順でローテーションしてください。
- **元環境のオンライン上書きを引き継がない場合**：`pnpm nocobase config store clear` で旧上書き値を削除するか、該当するシステム設定画面から再保存してください。

## Coding Agent で設定の点検や変更案を作成する

アプリのソースディレクトリやデプロイディレクトリでは、ローカルの Coding Agent に読み取り専用の診断や設定変更案の作成を依頼できます（パスワードやシークレットは環境変数で注入し、プロンプトには貼り付けないでください）。

```prompt
現在のアプリ設定を読み取り専用で点検してください。config check、config list --status customized、config env --missing-required を実行し、警告、不足している環境変数、再起動待ちの項目がないかをまとめてください。config.yml やデータベースは変更しないでください。
```

```prompt
本番環境のデータベースを PostgreSQL に切り替え、audit.retentionDays と apiKeys.personalMaxDays を管理画面から変更できないようロックしたいです。最小限の config.yml 変更案と検証手順を提示してください。パスワードは環境変数から注入し、ファイルへ平文で書かないでください。
```

## 関連ドキュメント

- 管理画面からブランド外観と既定言語を直接管理：[外観](../foundation/appearance.md)
- オブジェクトストレージの設定と管理画面での接続点検：[ファイルストレージ](../foundation/file-storage.md)
- 本番運用とクラスター共有バックエンドの設定：[本番デプロイ概要](deployment/overview.md)、[クラスター構成概要](cluster/overview.md)
- 組み込み 29 セクション、環境変数、エラーコード一覧：[開発マニュアル › 設定リファレンス](../../develop/reference/configuration.md)、[CLI リファレンス](../../develop/reference/cli.md)
- 5 層読み込みの仕組みとカスタム設定開発の詳細：[開発マニュアル › 設定読み込みの仕組み](../../develop/framework/configuration-loading.md)、[設定](../../develop/app/server/configuration.md)
