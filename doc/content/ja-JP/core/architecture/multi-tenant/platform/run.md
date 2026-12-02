---
title: プラットフォームのデプロイ
metaDescription: 提供されたプラットフォームイメージを Docker Compose でデプロイし、License Key を入力して実行ノードの準備を確認し、プラットフォームをアップグレードします。
---

提供されたイメージでプラットフォームをデプロイし、管理者アカウントでサインインしてライセンスを入力し、実行ノードの準備ができていることを確認します。その後、バージョンのアップロードとテナントの開通を始められます。

## 始める前に

マルチテナントプラットフォームはエンタープライズ版の機能です。プラットフォームイメージと License Key は[お問い合わせ](https://www.nocobase.com/ja-JP/contact/)ください。

次のものを用意します。

- **Docker と Docker Compose がインストールされたサーバー**。提供されたイメージレジストリにアクセスできる必要があります。オフラインでインストールする場合は、先に `docker load -i <イメージアーカイブ>` でイメージを読み込みます。プラットフォームでホストされるテナントのインスタンスも同じサーバーで稼働するため、テナント数に応じてディスクとメモリを確保してください。
- **プラットフォームのアクセス URL**。本番利用には `https://tenants.example.com` のような HTTPS の URL が必要です。テナント管理者がプラットフォームアカウントでテナントアプリにサインインするときはシングルサインオン（SSO、1 回のサインインを複数のアプリで共有する仕組み）を経由し、これには HTTPS が必要です。画面を確認するだけなら、一時的に `http://<サーバー IP>:13000` を使用できます。

> [!NOTE]
> プラットフォームのアクセス URL は最初のテナントを開通する前に決め、デプロイ後は変更しないでください。テナントのアクセス URL、シングルサインオン、ライセンスの同期はすべてこの URL を基に設定されます。変更する場合は、既存のテナントインスタンス、アプリの入口、シングルサインオンの設定もあわせて調整する必要があります。

以下では、提供されたイメージ名とタグを `<platform image>` と表記します。実際の値に置き換えてください。

## デプロイディレクトリと設定の準備

サーバーにデプロイディレクトリを作成します。イメージは UID `1000` のユーザーで実行されるため、このユーザーがデプロイディレクトリと `storage/` に書き込める必要があります。

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

イメージ内のコマンドで `config.yml` を生成します。

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform image> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml
```

最初の管理者のパスワードを設定します。

```bash
read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD

docker run --rm \
  -e ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform image> \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=ADMIN_PASSWORD

unset ADMIN_PASSWORD
```

デフォルトの管理者ユーザー名は `nocobase` です。初期管理者は初回起動時、ユーザーテーブルが空のときだけ作成されます。後で設定を変更しても既存のアカウントはリセットされません。

`config.yml` のシークレットはデータベースと一緒にバックアップし、アクセスを制限してください。再起動やアップグレードでもこの設定を使い続け、再生成しないでください。

例では SQLite を使用し、データは `storage/` に保存されます。PostgreSQL などの外部データベースを使う場合は、設定の生成時に `--dialect` を対応するデータベースに変更し、`config.yml` に接続情報を入力します。

## Compose ファイルの作成

デプロイディレクトリに `docker-compose.yml` を作成し、イメージ名とアクセス URL を実際の値に置き換えます。

```yaml
services:
  platform:
    image: <platform image>
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: https://tenants.example.com
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
      - type: bind
        source: ./storage
        target: /app/storage
```

- `APP_PUBLIC_ORIGIN` は、ユーザーがプラットフォームにアクセスするときのプロトコル、ドメイン、ポートで、`/main` は含めません。
- `storage/` にはプラットフォームのデータベース、アップロードされたバージョンパッケージ、プラットフォームでホストされるテナントのインスタンスが保存されます。SQLite を使うテナントのデータもここに保存されます。永続化し、定期的にバックアップしてください。
- HTTPS を使う場合は、リバースプロキシでリクエストをサーバーの `13000` ポートに転送し、パスをそのまま保持し、WebSocket と Cookie をサポートしてください。プロキシが同じサーバーにある場合は、ポートのマッピングを `127.0.0.1:13000:13000` に変更できます。

## 起動とサインイン

デプロイディレクトリで次を実行します。

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

1 つ目のコマンドは設定とデータベース接続を確認し、2 つ目はプラットフォームを起動してヘルスチェックが通るまで待ちます。初回起動時にテーブルと管理者が自動で作成されます。タイムアウトや起動失敗の場合は、`docker compose -p multi-tenant logs --tail=100 platform` でログを確認します。

`<アクセス URL>/main/` を開き、`nocobase` と設定したパスワードでサインインします。初回サインイン時のテナント一覧は空で、サンプルのテナントやアカウントは作成されません。下図はテナントを 1 つ開通した後の **Tenants** ページです。

![プラットフォームの Tenants ページ。左側に Operations と Administration の 2 つのメニューグループがあります。](/assets/core/multi-tenant/platform-tenants.png)

左側のメニューは 2 つのグループに分かれています。

| メニュー | 用途 |
| --- | --- |
| Platform overview | 今日のブリーフィングと対応事項（オフラインのインスタンス、開通の失敗、期限が近いテナントなど） |
| Tenants | テナントの開通、確認、管理 |
| Apps & versions | バージョンパッケージのアップロード、バージョンの公開、テナントのアップグレード |
| Portal catalog | バージョンパッケージから登録されたポータルの確認、表示名と説明の編集、よく使うポータルの組み合わせの管理 |
| Operations monitor | 実行ノード、インスタンス、アラート |
| Accounts、Roles & permissions | プラットフォーム担当者のアカウントと、各担当者ができること |
| Logs | サインインログと操作ログ |
| System settings | ブランド、サインインのセキュリティ、通知、バックアップ、AI モデル、API キー、ライセンスなどのプラットフォーム設定 |

## License Key の入力

プラットフォームは提供された License Key でライセンスされます。管理者は **System settings → License** で入力し、ライセンスの状態と利用可能な新しいバージョンを確認できます。

## 実行ノードの確認

プラットフォームでホストされるテナントのインスタンスは、**実行ノード**によって起動・実行されます。プラットフォームの起動時にデフォルトの `Local Host` ノードが自動で起動します。このノードはプラットフォームと同じコンテナで稼働するため、追加のポートを開く必要はありません。ブラウザーはプラットフォームの URL を通して各テナントにアクセスします。

**Operations monitor** の **Deployment nodes** タブを開き、`Local Host` が準備完了と表示されていることを確認します。

**完了の条件**：管理者がサインインでき、License Key が有効で、`Local Host` ノードの準備ができていること。次は[バージョンを公開](publish-versions.md)します。

## プラットフォームのアップグレード

プラットフォームの新しいバージョンがリリースされると、サービス提供者から新しいイメージのタグが提供されます。手順は次のとおりです。

1. デプロイディレクトリの `storage/` と `config.yml` をバックアップします。`storage/` にはプラットフォームのデータベース、バージョンパッケージ、プラットフォームでホストされるすべてのテナントのインスタンスが含まれるため、必ず完全にバックアップしてください。
2. `docker-compose.yml` のイメージを新しいタグに変更し、デプロイディレクトリで次を実行します。

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. プラットフォームにサインインし、左下のバージョン番号が更新されたこと、`Local Host` ノードの準備ができていること、一覧のテナントが正常に稼働していることを確認します。

既存の `config.yml` と `storage/` をそのまま使い、設定を再生成しないでください。新しいバージョンは起動時にデータベースを自動でアップグレードします。プラットフォームをアップグレードしてもテナントアプリはアップグレードされません。テナントのアップグレードは[テナントのアップグレード](upgrade.md)を参照してください。
