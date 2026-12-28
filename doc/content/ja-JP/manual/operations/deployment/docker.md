---
title: Docker でデプロイ
metaDescription: NocoBase 3 の Docker イメージをビルドしてレジストリまたはアーカイブで転送し、Docker Compose で初回デプロイ・永続化検証・新バージョン更新・ロールバックを行う手順を解説します。
---

Docker デプロイでは、開発機（または CI）でソースから本番イメージをビルドし、サーバーでは Docker Compose で `config.yml` と永続ストレージをマウントして実行します。テスト済みのアプリディレクトリがある前提で進めます（未作成の場合は[アプリの作成と起動](../../start/create-and-start.md)を参照）。

## デプロイ前の準備

> [!WARNING]
> 以下のサーバー IP と HTTP を使う例は信頼できる社内ネットワークでの確認用です。インターネットへ公開する前に[リバースプロキシと HTTPS の設定](reverse-proxy.md)でドメイン・HTTPS・プロキシを整えてから管理者ログインしてください。

- **ビルド側**：Node.js 24 以上、pnpm 11、Docker。テンプレート付属の `Dockerfile`、`Dockerfile.dockerignore`、`config.example.yml`、`pnpm-lock.yaml` を保持していること。
- **サーバー側**：Docker と `--wait` に対応した Docker Compose プラグイン。

双方の環境を確認します。

```bash
docker version
docker compose version
```

以下は **Linux x64・SQLite 単一インスタンス**、Compose プロジェクト名 `my-app`、ポート `13000` の例です。PostgreSQL や MySQL など外部 DB を使う場合は、イメージビルド前にドライバー（例：`pnpm add @nocobase/db-postgres`）を追加してください。同一サーバーに複数アプリを置く場合はプロジェクト名・ディレクトリ・ポートを分けます。

## Agent を使ってデプロイ

ローカルの Coding Agent を使う場合は、対象サーバーへの SSH 接続と Docker 実行権限（レジストリ利用時はログイン済み）を用意します。パスワードや認証情報はプロンプトに直書きせず安全な方法で渡してください。

### 初回デプロイ

```prompt
現在のアプリを Docker でサーバーへ初回デプロイしてください。

サーバー：<SSH ユーザーとアドレス>
デプロイ先ディレクトリ：<サーバー上の絶対パス（例：/srv/nocobase/my-app）>
公開 URL：<ベースパスを含む完全な URL（例：https://apps.example.com/main/）>
データベース：開発データやサンプルデータを含めない新規 SQLite データベース
イメージ転送：イメージを tar に書き出して SSH でサーバーへ転送

本番用 config.yml を初期化し、初期管理者パスワードを安全に設定してください。設定と永続データをホストにマウントし、コンテナ再作成後もデータが残る構成にしてください。
起動後、ログイン・主要業務の読み書き・コンテナ再作成による永続化確認を実施し、URL と結果を報告してください。
```

レジストリを使う場合は、転送の行を「`<レジストリ URL>` へプッシュしサーバー側でプル」に置き換えてください。

### 新バージョンのデプロイ

```prompt
現在のアプリの新バージョンを、既存の Docker 環境へデプロイして稼働中のバージョンを入れ替えてください。

サーバー：<SSH ユーザーとアドレス>
既存デプロイ先ディレクトリ：<サーバー上の絶対パス>
Compose プロジェクト名：<既存プロジェクト名>
新しいイメージタグ：<例：my-app:2>
許容ダウンタイム：<メンテナンス時間帯>

既存の転送方式・公開 URL・config.yml・secrets.keys・業務データを引き継ぎ、再初期化しないでください。
先に DB マイグレーション差分を確認して停止バックアップを取り、イメージ切替後に既存データ・権限・新機能を検証してください。失敗時はロールバック可否とデータ影響も報告してください。
```

## 手動での初回デプロイ

### イメージのビルドと転送

ビルド側のアプリルートで実行します（`Dockerfile` 内で依存インストールとビルドを行うため事前の `pnpm build` は不要です）。

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

ARM64 サーバーでは `linux/arm64` を指定します。ローカルで先に `pnpm build --target linux-x64` を実行し、`--build-arg DIST=prebuilt` でビルド済み `dist/` をイメージ化することもできます。

> イメージには本番コードと依存のみ含まれます。`Dockerfile.dockerignore` がローカル設定や開発 DB を除外するため削除しないでください。

ビルドと実行が同じサーバーなら転送は不要です。別サーバーへ送る場合はいずれかを選びます。

**方法 A：イメージレジストリ経由（推奨）**

```bash
# ビルド側
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# サーバー側
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**方法 B：イメージファイルを SSH 転送**

```bash
# ビルド側
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# サーバー側
docker load -i /tmp/my-app-1.tar
```

### デプロイ先ディレクトリ準備と設定初期化

以降はすべて**サーバー**で実行します。コンテナ内既定ユーザー（UID `1000`）が読み書きできるディレクトリを用意します。

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

イメージ内の CLI で `config.yml` を生成し、シェル履歴へ残さずに初期管理者パスワードを設定します。

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

既定の管理者ユーザー名は `nocobase` です（空のユーザーテーブル初期化時のみ有効）。`config.yml` 内の `secrets.keys` はデータベースと揃えて厳重に保管し、更新時に `config init` を再実行しないでください。

### Docker Compose の作成と起動

デプロイ先ディレクトリに `docker-compose.yml` を作成します（`YOUR_SERVER_IP` は実際のアドレスに置換）。

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` は読み取り専用、`storage/` は SQLite DB とアップロード保存先としてマウントします。`create_host_path: false` により、パス誤り時に空ディレクトリが誤生成されるのを防ぎます。
- `APP_PUBLIC_ORIGIN` には `/main` を含めません。同一ホストの Nginx 背後で動かす場合はポートを `127.0.0.1:13000:13000` に絞り、[リバースプロキシと HTTPS の設定](reverse-proxy.md)へ進みます。

設定と接続を確認してから起動します。

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### アクセスとデータ永続化の検証

ヘルスチェックが `ok: true` を返すことを確認します。

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

`http://YOUR_SERVER_IP:13000/main/` から `nocobase` でログインしてレコード作成とファイルアップロードを試したあと、コンテナを強制再作成してデータが消えないことを確認します。

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

再度ログインし、先ほどのデータ・ファイル・権限がそのまま残っていることを確認してください。

## 手動での新バージョンデプロイ

### 新イメージのビルドとバックアップ

新しいタグ（例：`my-app:2`）をビルドしてサーバーへ転送します。サーバーでコンテナを停止し、設定とストレージをバックアップします（外部 DB・オブジェクトストレージは同時点で別途バックアップ）。

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### マイグレーション確認とバージョン切替

`docker-compose.yml` の `image` を `my-app:2` に書き換え（既存マウントと `config.yml` は維持）、新イメージで設定とマイグレーションをドライラン確認してから起動します。

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

想定どおりであることを確認したら（チェックサム変化が報告された場合はリリースノートを確認し、安易に `--dry-run` を外さないでください）、新バージョンを起動してログと動作を確認します。

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### ロールバックとデータ復旧

`image` を `my-app:1` へ戻すだけでは適用済み DB マイグレーションは巻き戻りません。スキーマ変更や非互換データがある場合は、コンテナ停止後に更新前バックアップの DB・ファイル・設定・旧イメージをセットで復元してください（バックアップ以降の書き込みは失われます）。

## 日常の起動停止とトラブルシューティング

```bash
# コンテナ停止・削除（ホスト上の config.yml と storage/ は保持）
docker compose -p my-app down

# 再起動
docker compose -p my-app up -d --wait --wait-timeout 180

# config.yml や環境変数を変更した後はコンテナを再作成して反映
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> `docker restart` 単体では Compose 環境変数の変更が反映されず、差し替えた単一ファイルマウントが旧 inode を指し続ける場合があるため、設定変更時は `up -d --force-recreate` を使います。

| 現象 | 確認ポイント |
| --- | --- |
| `permission denied` / `EACCES` | ホスト側ディレクトリと `storage/` が UID `1000` から読み書き可能か確認 |
| 設定ファイルやマウント先がない | `config.yml` の生成と `storage/` の作成漏れを確認 |
| コンテナが unhealthy またはタイムアウト | `docker compose -p my-app logs --tail=100 app` で DB 接続・ドライバー・マイグレーションエラーを確認 |
| ログイン後に社内アドレスへ飛ぶ／Origin エラー | `APP_PUBLIC_ORIGIN` と `APP_BASE_PATH` をブラウザの URL と一致させて再作成 |
| ホストポートが使用中 | `ports` 左側のポートを変更し、直接アクセス時は `APP_PUBLIC_ORIGIN` も合わせる |

## 関連ドキュメント

- デプロイ方式の比較と原則：[本番デプロイ概要](overview.md)
- ドメイン・HTTPS・WebSocket 設定：[リバースプロキシと HTTPS の設定](reverse-proxy.md)
- 設定レイヤー・ランタイムストア・鍵管理：[アプリ設定](../configuration.md)
- 複数インスタンス構成と Kubernetes：[クラスター構成概要](../cluster/overview.md)
