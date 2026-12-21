---
title: アプリ設定
metaDescription: インストール時に生成される config.yml から始め、ランタイム設定ストア（config.store.type=database）の有効化、オンライン変更可能なシステム設定一覧、4 層の上書きルール、運用ロック、主要 CLI コマンドと secrets.keys ローテーションを解説します。
---

アプリ設定では、データベース接続、暗号化マスターキー、ファイルストレージ、外観、認証方式、通知チャネルなど NocoBase 3 の動作パラメーターを管理します。インストール直後の手順に沿って、設定ファイル・オンライン変更・優先順位ルールを順に整理します。

## インストールと config.yml

アプリを作成・初期化すると、ルートディレクトリに `config.yml`（およびコメント付きのひな形 `config.example.yml`）が自動生成されます。未生成の場合は `pnpm nocobase config init` で作成できます。

運用でよく調整する主要セクションは次のとおりです。

| セクション | 用途 |
| --- | --- |
| `app.publicOrigin` | ブラウザからアクセスするプロトコル・ドメイン・ポート（`/main` などのマウントパスは含めない）。コールバックや外部リンク生成に使用 |
| `database` | 既定データベースの方言と接続情報（SQLite・PostgreSQL・MySQL など）。初回起動前に必須 |
| `secrets.keys` | 暗号化マスターキー。ログインセッション鍵の派生と機密設定の暗号化に使用 |
| `users.initialAdmin` | 空のユーザーテーブル初期化時に作成する管理者アカウント（あとから書き換えても既存アカウントはリセットされない） |
| `drive` | ファイルストレージ。既定はローカル `storage/`、本番では S3 や Alibaba Cloud OSS へ切替可能（[ファイルストレージ](../foundation/file-storage.md)） |
| `logging` / `api` | ログレベル・ローテーション、API リクエストサイズ上限・タイムアウト・レート制限 |
| `config` | ランタイム設定ストア、運用ロック `config.locked`、複数インスタンス同期設定 |

`config.yml` を扱う際の基本ルールは次の 3 点です。

- **Git にコミットしない**：データベースパスワードやマスターキーが含まれるため、各環境のデプロイ先にのみ配置します。
- **YAML 内の `${VAR}` は自動展開されない**：`${DB_PASSWORD}` と書いても単なる文字列として扱われます。環境変数から渡す場合は対応する環境変数を直接設定します（一覧は `pnpm nocobase config env` で確認可能）。
- **変更後は起動前にチェック**：起動レベルの設定変更は再起動で反映されます。事前に `pnpm nocobase config check` で構文と接続を確認してください。

## ランタイム設定ストアの有効化

`config.yml` だけで管理すると、アプリ名やログイン設定・通知チャネルを変えるたびにサーバーへ入ってファイルを書き換え、再起動する必要があります。管理者が画面（または CLI）から**オンラインで設定変更**し、再起動後も保持・複数インスタンスへ自動同期できるようにするのがランタイム設定ストア（Store）です。

公式テンプレートでは `@nocobase/app-plugin-config` が登録され既定データベースへ接続されるため、**既定で `database` ストアが有効**になっています。カスタムアプリや明示設定時は `config.yml` に次を記述します。

```yaml
config:
  store:
    type: database # 既定で有効。none にするとオンライン変更を無効化
```

環境変数 `APP_CONFIG_STORE=database`（または `none`）でも切り替えられます。

- **機密値の自動暗号化**：画面から保存した SMTP パスワード、OAuth シークレット、Web Push 秘密鍵などは `secrets.keys` で自動暗号化してデータベースに保存され、画面や CLI にはマスク表示されます。本番では `secrets.keys` を必ず設定・保全してください。
- **複数インスタンス間の自動同期**：いずれかのインスタンスで変更を保存すると、他インスタンスは既定で 30 秒ごとのポーリング（`config.sync.pollIntervalMs`）で反映します。共有通知アダプター（`config.notifier.adapter`）を組み合わせると即時ブロードキャストできます。
- **外部設定センターへの拡張**：組み込みの `database` に加え、プラグインで Nacos や Consul などの外部ストアも接続できます。
- **無効化しても保存済みデータは消えない**：`config.store.type: none` にするとオンライン上書きを停止して `config.yml` に戻りますが、データベース内の保存値は残るため再有効化すると復帰します。完全に消す場合は `pnpm nocobase config store clear` を実行します。

## 現在オンラインで変更できる設定

ストアが有効な状態では、各機能が自身のシステム設定ページ内で権限を管理しながら設定を編集します。

| システム設定メニュー | オンラインで変更できる項目 | 反映タイミング |
| --- | --- | --- |
| [外観](../foundation/appearance.md)（`/settings/appearance`） | アプリ名、既定言語、ロゴ・Favicon・透かし、既定配色・テーマ、サイドバーとフッター | 即時反映 |
| [認証](../foundation/authentication.md)（`/settings/authentication`） | メール／パスワード登録・ログイン切替、パスワード再設定、OAuth / SSO / LDAP 認証器 | 主要項目は即時、基盤項目は再起動後 |
| [API キー](../foundation/api-keys.md)（`/settings/api-keys`） | 個人キーの最大／既定有効期限、「自分と同じ権限」許可、未使用時の自動無効化日数 | 即時反映 |
| [通知](../foundation/notifications.md)（`/settings/notifications`） | アプリ内通知、メールチャネル・送信サービス、Webhook、SMS、ブラウザプッシュ | 即時反映 |
| [メール](../foundation/mail/overview.md)（`/settings/mail`） | メールプロバイダー（OAuth / IMAP / SMTP）、自動同期間隔・バッチ設定 | 即時反映 |
| [スケジュール](../foundation/schedules.md)（`/settings/schedules`） | 実行履歴の保持日数、スケジュールごとの最大保持件数 | 即時反映（バックエンド変更は再起動後） |
| [AI › MCP](../foundation/agents/cli-and-mcp.md)（`/settings/mcp`） | アプリの MCP サーバー公開スイッチ、リクエスト制限、公開ツールの範囲 | 即時反映 |
| [監査ログ](../foundation/audit-logs.md)（`/settings/system/audit-logs`、Enterprise） | 監査ログの保持日数 | 即時反映 |

専用画面がない一部の変更可能項目（`logging.level` や `concurrency.default` など）も `pnpm nocobase config set` でオンライン変更できます。オンラインで変更した値は、画面の **既定に戻す** または `pnpm nocobase config unset <パス>` でストア上書きを解除し下位レイヤーへ戻せます（**空文字を書き込んで消去しようとしないでください**）。

## 設定レイヤーと上書き関係

コード既定値、`config.yml`、ランタイム Store、環境変数がどのように重なり、どれが優先されるかを次の図にまとめました。

::figure config-layers | NocoBase 3 設定レイヤーと優先順位

### 4 層の設定元と 3 種類の権限

設定は**左から右へ（優先度の低い順）**マージされ、右側が左側を上書きします。

1. **コード内の config（`server/config/*.ts`）**：出荷時の既定値と 3 種類の権限を定義します（運用側で制限を強めることはできますが、緩めることはできません）。
   - **起動項目（`bootstrap`）**：DB 接続前に確定が必要な基盤設定（`database`・`secrets`・`server`・`config`・`snowflake`）。**オンライン変更は常に不可**。
   - **読み取り専用（既定）**：静的なデプロイ設定（`app.publicOrigin`・`drive`・`api`）。`config.yml` または環境変数でのみ変更可能。
   - **変更可能（`writable`）**：ランタイム変更が許可された項目。Store 有効時に画面や CLI から変更可能。
2. **`config.yml`**：運用担当が管理するデプロイ基準ファイル。起動項目・読み取り専用項目を記述し、必要に応じて変更可能項目の基準値も置けます。
3. **Store（既定は `database`、外部拡張可）**：**オンラインで実際に変更した `writable` 項目のみ**を保存する上書き層。解除すると `config.yml` やコード既定値へ自動で戻ります。
4. **環境変数（`ENV`）**：最優先。`config.yml` と Store の両方を強制上書きします（コンテナでのシークレット注入や緊急切替に最適）。宣言された変数名のみ読み込み、上書きされた項目は画面上では読み取り専用になります。

*(補足：オフライン CLI 実行時などに、そのプロセス内のみで一時適用され保存されない `runtime` 上書き層がさらに上位に置かれる場合があります。)*

### 2 つの運用スタイル：動的分離と純静的

- **動的・静的の分離（既定・推奨）**：`config.store.type: database` のまま運用します。運用担当は `config.yml`（または環境変数）でデータベース・鍵・ストレージを管理し、管理者は各設定画面から外観・認証・通知・メールをオンライン調整します。
- **純静的モード（任意）**：`config.store.type: none`（または `APP_CONFIG_STORE=none`）にします。GitOps など実行時変更を禁止したい環境に最適で、すべてのカスタム設定を `config.yml` と環境変数に集約して再起動で反映します。

コンテナや PaaS など最小構成では、`config.yml` を置かずに環境変数だけで起動パラメーターを渡し、Store で動的設定を管理することもできます。

### 運用ロック・環境変数による上書きと切り分け

- **運用ロック（`config.locked`）**：本来オンライン変更できる項目を管理画面から触らせたくない場合は、`config.yml` でパスをロックします。

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

ロックされた項目は画面でも Store 書き込みでも読み取り専用になります。

- **`config.yml` を変えたのに反映されない場合**：多くの場合、データベース Store の保存値か環境変数が上書きしています。次のコマンドで各レイヤーの値と最終的な採用元を一目で確認できます。

```bash
pnpm nocobase config get logging.level --explain
```

Store の上書きが原因であれば、`pnpm nocobase config unset logging.level --target store` で `config.yml` の基準値に戻せます。

- **複数インスタンス運用時のポイント**：サーバーごとに別々の `config.yml` を作らず、全ノードで同一の `config.yml`（または共通環境変数）を共有し、ノード固有の `APP_CONFIG_NODE_ID` と `SNOWFLAKE_WORKER_ID` だけを個別に環境変数で注入してください。

## よく使う設定コマンドと鍵ローテーション

ソース環境では `pnpm nocobase ...`、本番ビルド成果物内では `node dist/cli/index.js ...` を実行します。

```bash
# 1. 起動前チェック（構文・必須項目・DB 接続を確認）
pnpm nocobase config check

# 2. 有効値と採用レイヤーの確認、未設定の必須環境変数の確認
pnpm nocobase config get <パス> --explain
pnpm nocobase config env --missing-required

# 3. 安全な変更・リセット（既定 --target auto で変更可能項目は Store、その他は config.yml へ自動振り分け）
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. 複数インスタンスの同期状態・再起動待ち・設定ドリフトの確認
pnpm nocobase config status

# 5. ランタイム設定ストアのエクスポート・インポート・初期化（DB 複製後は clear を推奨）
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **`secrets.keys` マスターキーのローテーション**：新しく生成した上位バージョンの鍵（例：`openssl rand -hex 32`）を `secrets.keys` の先頭に追加し、**旧鍵を残したまま**（環境変数形式：`SECRETS_KEYS=2:<新鍵>,1:<旧鍵>`）`pnpm nocobase secrets rotate --dry-run` → `pnpm nocobase secrets rotate` で既存データを再暗号化します。`pnpm nocobase secrets status` で旧鍵への依存がゼロであることを確認してから旧鍵を削除してください。現在の鍵を切り替えると既存セッションは無効になり、再サインインが必要です。

別環境へデータベースを復元した際に `CONFIG_STORE_UNSEALABLE` が出る場合は、復元先環境の `secrets.keys` で旧環境の暗号化エントリを復号できていません。元の鍵を一時的に戻してローテーションするか、`config set --target store --from-env`／`config store clear` で上書き・削除すると解消します。

## 関連ドキュメント

- 外観と既定言語をオンライン変更する：[外観](../foundation/appearance.md)
- ローカルディスクとオブジェクトストレージを設定する：[ファイルストレージ](../foundation/file-storage.md)
- 本番デプロイと複数インスタンス構成：[本番デプロイ](deployment/overview.md)・[クラスターデプロイ](cluster/overview.md)
- 全設定項目・環境変数・CLI 詳細リファレンス：[設定項目リファレンス](../../core/reference/configuration.md)・[CLI リファレンス](../../core/reference/cli.md)
- コードでの設定セクション追加や外部ストア拡張：[アプリ設定の開発](../../core/developing-apps/configuration-and-settings.md)
