---
title: 本番環境へのデプロイ
metaDescription: チームの自社サーバーにローカルの Coding Agent または Docker Compose で NocoBase Studio をデプロイし、HTTPS リバースプロキシ設定と初回ログイン確認を行います。
---

チームで本格運用する場合は、Studio サーバーと Runner ホストを別々のサーバーに分離し、HTTPS 対応のリバースプロキシ経由で公開することを推奨します。SSH 接続できるローカルの Coding Agent に構築から検証まで任せるか、サーバーのターミナルで Docker Compose を使って手動デプロイできます。

まず手元の PC で手軽に試したい場合は[ローカルでのクイック体験](quick-try.md)をご覧ください。チームから招待を受け取ったメンバーはデプロイ不要ですので、[メンバーとロール](../admin/members-and-roles.md#personal-settings)へ直接進んでください。

## デプロイ前の準備

- **サーバーリソース**：Studio サーバーは 4 vCPU / 16 GB メモリ / 100 GB 以上ディスク、Runner ホストは 16 vCPU / 32 GB メモリ / 200 GB 以上ディスクからのスタートを推奨します。詳細は[ハードウェアと容量計画](hardware.md)を参照してください。
- **基本ソフトウェア**：対象サーバーに Docker と Docker Compose がインストールされていること（イメージは Linux の `amd64` と `arm64` に対応しており、単一インスタンスでは Redis 不要です。既存の PostgreSQL、リバースプロキシ、オブジェクトストレージ、メールサーバーがある場合はそのまま流用できます）。
- **ドメインと HTTPS**：チーム用のアクセスドメインを用意し、リバースプロキシで WebSocket パススルーを有効にできること。
- **標準イメージ**：コミュニティ版のイメージは `nocobase/studio-ce:latest` です（オフライン環境では先に `docker load -i <イメージアーカイブ>` で取り込みます）。

<span id="start-the-services"></span>

## インストールと起動

次のいずれかの方法でサーバーに Studio をデプロイ・起動します。

### ローカルの Coding Agent で自動デプロイする（推奨）

ローカルの Coding Agent が対象サーバーへ SSH 接続できる場合、デプロイ作業をそのまま任せられます。

```prompt
https://docs.nocobase.com/ja-JP/studio/setup/install/ を読み、サーバー <SSH エイリアスまたはホスト> に Docker Compose で NocoBase Studio をデプロイしてください。
1. Docker と Compose 環境を確認し、デプロイディレクトリを作成して config.yml テンプレートを取り出す。
2. ランダムな暗号化キーとデータベースパスワードを生成し、ドキュメントに従って PostgreSQL の JIT を無効化しつつ UID 1000 向けに権限を設定する。
3. ドメイン https://<あなたのドメイン> 向けに、WebSocket と HTTPS に対応したリバースプロキシを設定する。
4. 起動後にヘルスチェックとログインページを検証する。変更を実行する前に、設定概要を提示して確認を求めてください。
```

### コマンドラインで手動デプロイする

以下は、新規の PostgreSQL コンテナーとあわせてコミュニティ版を手動デプロイする例です。

**1. ディレクトリと設定ファイルの準備**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

`config.yml` を開き、以下の主要セクションを取り出したテンプレートの該当箇所へ統合します（同じトップレベルキーを重複させず、その他の既定値はそのまま残してください）。

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: ja-JP

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- `app.publicOrigin` には、ブラウザーから Studio にアクセスする際のスキーマ・ホスト・ポートを指定します（末尾の `/main` は不要です）。
- `users.initialAdmin` は、空のデータベースに対する初回起動時にのみ反映されます。
- 既存の PostgreSQL を使う場合は、`database.connections.main` の接続先を変更し、下の Compose ファイルから `postgres` サービス、`depends_on`、`postgres-data` ボリュームを削除してください。

> [!NOTE] 暗号化キーは必ずバックアップしてください
> `secrets.keys` は Studio が保存する各種認証情報の暗号化に使われます。アップグレードや移行時にも必ず引き継ぎ、データベースとあわせて安全にバックアップしてください。

ローカルストレージは初期設定のまま利用できます（添付ファイル 1 件あたり既定 20 MiB 上限）。Amazon S3 や S3 互換オブジェクトストレージへ切り替える場合は[ファイルと成果物のストレージ](../reference/storage.md)、招待メールやパスワード再設定メールの設定は[通知とプッシュ](../admin/notifications.md#invitation-email)、全項目の仕様は[設定リファレンス](../reference/config.md)を参照してください。

**2. Compose ファイルの作成と起動**

`studio/` ディレクトリに `docker-compose.yml` を作成し、データベースの環境変数を `config.yml` と一致させます。

```yaml
services:
  studio:
    image: nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] PostgreSQL の JIT を無効にする
> Studio は高頻度かつ短時間のクエリが中心のため、PostgreSQL の JIT コンパイルが有効だと逆にレイテンシーが悪化します。上の `command` ではすでに JIT を無効化しています。既存の PostgreSQL を使う場合は `ALTER DATABASE "your_studio_database" SET jit = off;` を実行して再接続し、`SHOW jit;` が `off` になることを確認してください。

Studio コンテナーは **UID 1000** で動作します。起動前に所有者とパーミッションを整え、サービスを起動してヘルスチェックを確認します。

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

コンテナーの状態が `healthy` になり、ヘルスチェックが `"ok": true` を返すまで待ちます。

## リバースプロキシと HTTPS

上記のポートマッピングでは、ポート `13000` をローカルループバックのみに公開しています。チームから安全にアクセスできるよう、独自ドメイン・HTTPS・**WebSocket** パススルーを備えたリバースプロキシを配置してください（添付ファイルの上限を引き上げた場合は、プロキシ側のリクエストサイズ上限もあわせて引き上げます）。同じサーバーで Caddy を使う場合の構成例は次のとおりです。

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

ドメインの設定が終わったら、`config.yml` の `app.publicOrigin` を `https://studio.example.com` に更新し、コンテナーを再作成します。

```bash
docker compose up -d --force-recreate studio
```

## 初回ログインと動作確認

`https://<あなたのドメイン>/main/` を開き、`users.initialAdmin` で設定した認証情報でログインします。

![初期管理者アカウントで Studio にログインする画面](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

ログイン後に空のプロジェクト一覧が表示され、ログイン画面に新規登録リンクが表示されていなければ基本デプロイは完了です。今後ランナーや `nb-studio` CLI を接続する際は、`/main` まで含めた完全な URL を指定してください。

![初回ログイン後の空のプロジェクト一覧画面](https://static-docs.nocobase.com/studio-en-ce-empty-projects-20261119-7bcc68297d.webp)

チームへ案内する前に、次の点もあわせて確認しておくと安心です。

- タスクやコメントにテストファイルを添付し、ページ再読み込み後に問題なくダウンロードできること。
- メール送信を設定している場合、テスト招待メールを送信してリンクが開けること。
- パスワード再設定を有効にしている場合、「パスワードを忘れた場合」のフローが機能すること。

デプロイが完了したら、まず[ローカルのエージェントで Studio を運用する](../admin/local-agent-ops.md)に沿ってローカル運用環境を整え、続けて[最初のプロジェクトを準備する](new-project.md)へ進んで Git プラットフォーム接続・共有ランタイム導入・初回プロジェクトの初期化を行います（GitHub、GitLab、Gitea、Gitee の接続だけを先に進める場合は[Git プラットフォーム連携](../configure/git.md)も参照できます）。日常的な保守手順は[アップグレードとバックアップ](../admin/upgrade-and-backup.md)を参照してください。

## よくある起動トラブル

| 現象 | 確認・対処方法 |
| --- | --- |
| イメージの取得がタイムアウトまたは認証エラーになる | Docker のプロキシ設定、外部ネットワーク接続、レジストリ認証情報を確認してください。 |
| コンテナーが再起動を繰り返す | `docker compose logs --tail=100 studio` を実行し、データベース接続や YAML 構文のエラーを確認してください。 |
| 設定ファイルを読めない、またはストレージへ書き込めない | `./config.yml` がディレクトリではなくファイルであることを確認し、`sudo chown 1000:1000 config.yml storage` を実行してください。 |
| ページが開けない、またはログインコールバックが失敗する | アクセス URL に `/main/` が含まれていること、`app.publicOrigin` がブラウザーの URL と一致していること、リバースプロキシが WebSocket を転送していることを確認してください。 |
