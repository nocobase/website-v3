---
title: アプリ設定
metaDescription: NocoBase 3 での config.yml の初期化と主要項目の設定、環境変数上書きとオンライン設定のオン／オフ、config check による事前検証、secrets.keys マスターキーの保護とローテーション手順を解説します。
---

NocoBase 3 のデプロイ設定は、アプリルート直下の `config.yml` で管理します。このページでは `config.yml` の初期化・編集方法、環境変数上書きとオンライン設定スイッチの扱い、再起動前の検証とマスターキー保護の基本を説明します。

## config.yml の初期化

アプリを作成・初期化すると、コメント付きテンプレート `config.example.yml` とあわせて `config.yml` が生成されます。デプロイ先にまだファイルがない場合はテンプレートから初期化できます。

```bash
pnpm nocobase config init
```

データベース方言を指定して初期接続とキーをまとめて生成することもできます（例：`pnpm nocobase config init --dialect sqlite` または `--dialect postgres`）。

`config.yml` を編集する際は次の 3 点を守ってください。

- **Git にコミットしない**：`config.yml` には DB パスワードや暗号化マスターキーが含まれるため各環境のデプロイ先にのみ配置し、リポジトリには `config.example.yml` のみをコミットします。
- **YAML は `${VAR}` を展開しない**：`config.yml` 内に `${DB_PASSWORD}` と書いても単なる文字列として読み込まれます。環境から注入したい場合は対応する環境変数を直接設定してください。
- **別パス指定に対応**：ルート以外の設定ファイルを使う場合は環境変数 `APP_CONFIG_FILE` で指定します（相対パスはデプロイルート基準）。未指定時は `config.yml`・`config.yaml`・`config.toml`・`config.json` を順に探索します。

## 主な設定セクション

通常のデプロイで主に調整するセクションは次のとおりです。

| セクション | 用途 |
| --- | --- |
| `server` | 待受アドレス（`host`、既定 `127.0.0.1`）とポート（`port`、既定 `13000`） |
| `app.publicOrigin` | ブラウザーがアクセスするスキーム・ホスト・ポート（`/main` などのマウントパスは含めない）。不一致だとサインイン時に `403 INVALID_ORIGIN` となります |
| `database` | 既定 DB 接続と方言（SQLite・PostgreSQL・MySQL 等）。初回起動前に必須 |
| `secrets.keys` | バージョン付きマスターキー一覧（`version:key`、現行キーを先頭）。セッション鍵の派生と機密設定の暗号化に使用 |
| `users.initialAdmin` | 初回起動時にユーザーテーブルが空のとき作成される初期管理者（後から変更しても既存アカウントはリセットされません） |
| `drive` | ファイル保存先ディスク。既定はローカル `storage/`、本番では S3 や Alibaba Cloud OSS へ切替可能（[ファイルストレージ](../foundation/file-storage.md)） |
| `logging` / `api` | ログレベルとローテーション、API リクエストサイズ上限、タイムアウト、レート制限 |
| `config` | 実行時ストアの切替（`config.store.type`）、運用ロック（`config.locked`）、マルチインスタンス同期設定 |

## 環境変数による上書きとオンライン設定スイッチ

設定は優先順位の低い方から順に `コード既定値` < `config.yml` < `オンライン保存設定（Store）` < `環境変数` でマージされます。日常運用では次の 3 点を押さえてください。

- **環境変数は `config.yml` とオンライン設定より常に優先**：コンテナーや CI で宣言済み環境変数（`DB_PASSWORD`・`SECRETS_KEYS`・`APP_PUBLIC_ORIGIN` 等）を設定すると強制的に上書きされます。対応変数の一覧は `pnpm nocobase config env` で確認できます。
- **オンライン設定の切替とロック**：公式テンプレートは既定で DB ストア（`config.store.type: database`）が有効であり、各モジュールのシステム設定画面から外観・認証・通知・API キー等をオンライン変更して全インスタンスへ同期できます。純粋な静的 GitOps 運用にしたい場合は `config.store.type: none`（または `APP_CONFIG_STORE=none`）とし、一部項目だけ固定したい場合は `config.locked` へ列挙します。

```yaml
config:
  store:
    type: database # オンライン編集を無効にする場合は none
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

- **クラスターでは静的ファイルを統一**：全ノードで同一の `config.yml`（または静的環境変数セット）を共有し、ノード固有の識別子（`APP_CONFIG_NODE_ID` と `SNOWFLAKE_WORKER_ID`）だけを個別に注入してください。

## 設定検証とマスターキー保護

`config.yml` の変更はアプリ再起動後に反映されます（本番 `dist/` 環境では `pnpm nocobase` を `node dist/cli/index.js` に読み替えてください）。再起動前のチェックや反映されない原因の切り分けには次の 3 コマンドを使います。

```bash
# 1. 構文・必須項目・シークレット・DB 接続の総合チェック
pnpm nocobase config check

# 2. 各層の値と最終反映元を確認（「config.yml を変えたのに効かない」ときの調査）
pnpm nocobase config get logging.level --explain

# 3. 未設定の必須環境変数を確認
pnpm nocobase config env --missing-required
```

> [!IMPORTANT]
> **`secrets.keys` のバックアップと安全なローテーション**：アップグレードや環境移行では既存マスターキーを必ず引き継ぎ、`config init` で上書きしないでください。ローテーション時は新しい上位バージョンキー（例：`openssl rand -hex 32`）を先頭に追加しつつ**旧キーを残し**（`SECRETS_KEYS=2:<新キー>,1:<旧キー>`）、`pnpm nocobase secrets rotate --dry-run` → `pnpm nocobase secrets rotate` を実行し、`pnpm nocobase secrets status` で旧キー参照がないことを確認してから旧キーを削除します。マスターキー変更時は既存ログインセッションが無効化されます。

別環境へ DB をリストアした際に `CONFIG_STORE_UNSEALABLE` 警告が出る場合は、新環境の `secrets.keys` で既存暗号化行を復号できていません。元のキーを戻して上記ローテーションを行うか、該当設定画面から再保存して復旧してください。

## 関連ドキュメント

- 外観と既定言語のオンライン設定：[外観](../foundation/appearance.md)
- ローカルディスクとオブジェクトストレージ：[ファイルストレージ](../foundation/file-storage.md)
- 本番運用とクラスター展開：[本番デプロイ](deployment/overview.md)、[クラスターデプロイ](cluster/overview.md)
- 全設定項目・環境変数・エラーコード一覧：[設定リファレンス](../../develop/reference/configuration.md)、[CLI リファレンス](../../develop/reference/cli.md)
- 5 層設定の仕組みとアプリ設定開発：[設定読み込みの仕組み](../../develop/framework/configuration-loading.md)、[カスタム設定](../../develop/app/configuration.md)
