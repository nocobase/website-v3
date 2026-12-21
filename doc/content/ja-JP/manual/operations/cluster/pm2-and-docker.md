---
title: PM2 クラスターと Docker Compose 複数インスタンス
metaDescription: "共有データベース、Redis、オブジェクトストレージ、Enterprise 分散プラグインを整備した NocoBase 3 アプリを、PM2 cluster モードまたは Docker Compose 複数レプリカで稼働・単発マイグレーション・スケールする方法を案内します。"
minimumEdition: enterprise
---

[クラスター構成概要](index.md)に沿って共有データベース、Redis（必要に応じ RabbitMQ）、オブジェクトストレージ、Enterprise 分散プラグインの登録を終え、本番 `config.yml` で `migrations.autoRun` と `seeds.autoRun` を `false` にした後は、**PM2 クラスターモード** または **Docker Compose 複数レプリカ** でマルチインスタンス運用を開始できます。

> [!NOTE]
> 1 台のサーバー上で PM2 マルチワーカーや Docker Compose 複数レプリカを動かす構成は、マルチコア活用や単一プロセス再起動時の可用性向上に有効ですが、サーバー本体障害は防げません。複数物理ノードでの耐障害性が必要な場合は、複数ホストへ展開して高可用ロードバランサーを前段に置くか、[Kubernetes と Helm デプロイ](kubernetes.md)を利用してください。

## 複数インスタンス間の共有項目と独立項目

2 つの手法はプロセス管理の仕組みが異なるだけで、共有・分離の境界は同一です（以下は 2 インスタンス、公開 URL `https://apps.example.com/main/` の例）。

| 項目 | 複数インスタンス間の扱い |
| --- | --- |
| **アプリビルド / イメージ** | 同一バージョンのビルド成果物またはイメージを実行 |
| **データベース、Redis、RabbitMQ** | 同一の共有サービスに接続し、名前空間・`keyPrefix`・vhost を統一 |
| **業務ファイル** | オブジェクトストレージ（S3、OSS 等）または共有ファイルシステムを使用。各インスタンスのローカル `storage/` は共有領域ではない |
| **本番設定とシークレット** | 同一の `config.yml`（`secrets.keys`、`app.publicOrigin`、`APP_BASE_PATH` を含む）を共有 |
| **インスタンス固有設定** | ローカル作業ディレクトリ（`APP_STORAGE_DIR`）とノード ID を分離。Snowflake は自動割り当て（`mode: auto`）または個別の `SNOWFLAKE_WORKER_ID` を使用 |

## PM2 クラスターモードでデプロイする

Linux サーバーに Node.js 24+ とグローバル PM2（`npm install -g pm2`）を用意し、以降の操作はすべて同一サービスアカウントで実行します。PM2 `cluster` モードでは全ワーカーが 1 つのローカルポート（例：`127.0.0.1:13000`）を共有するため、ワーカー数を増減してもリバースプロキシ設定を変更せずに済みます。

### ディレクトリ、起動エントリ、プロセス設定の準備

開発機でサーバー環境向けアーカイブをビルドして転送し（基本手順は[PM2 によるデプロイ](../deployment/pm2.md)参照）、サーバー側で展開します。

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

共有バックエンド設定済み・自動マイグレーション無効の本番 `config.yml` を `/srv/my-app/config.yml` へ配置し、権限を絞ります（`chmod 600 config.yml`）。

`pm2-entry.cjs` を作成し、PM2 の `NODE_APP_INSTANCE` に応じてワーカー別のローカルディレクトリとノード ID を割り当てて起動します。

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

ドメインとマウントパスを実環境に合わせて `ecosystem.config.cjs` を作成します。

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> PM2 の `NODE_APP_INSTANCE` はローカル作業ディレクトリやノード表示名を分けるだけで、Snowflake `workerId` にはなりません。`@nocobase/app-plugin-snowflake-worker` の自動モード（`mode: auto`）を有効化することを推奨します。

### 設定チェック、単発マイグレーション、起動

デプロイディレクトリで本番と同じ環境変数を設定し、接続検証とデータベースマイグレーションを 1 回だけ実行します。

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

マイグレーション成功後、クラスターを起動してヘルスチェックを確認します。

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

2 つの `my-app` ワーカーが `online` になり `ok: true` が返れば、リバースプロキシへ接続します。

### オンラインスケールと起動時自動復旧

`pm2 scale` でワーカー数を調整できます（例：4 ワーカーへ拡張、または 2 ワーカーへ縮小）。

```bash
pm2 scale my-app 4
pm2 status
```

変更後は `ecosystem.config.cjs` の `instances` も合わせて更新し、`pm2 save` で保存します。初回のみ `pm2 startup` を実行して出力されたシステムコマンドを適用してから `pm2 save` してください。縮小時に停止ワーカー上の WebSocket 接続は切断されますが、ブラウザ側が自動再接続して最新データを再取得します。

## Docker Compose で複数レプリカを起動する

サーバーに Docker と `--wait` 対応の Docker Compose を用意します。全レプリカは同一イメージから起動し、同じ `config.yml` を読み取り専用でマウントします。

### イメージ、本番設定、共有ファイルストレージ

Enterprise 分散プラグイン登録後にイメージをビルド・転送します（手順は[Docker によるデプロイ](../deployment/docker.md)参照）。

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

サーバー側に `/srv/my-app` を作成し、本番 `config.yml` を配置してコンテナ実行ユーザー（UID `1000`）へ権限を設定します。

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

コンテナ内の `/app/storage` は再作成時に消える一時領域です。アップロードファイル、監査ログエクスポート、ジョブ添付はオブジェクトストレージ（または明示的にマウントした共有ファイルシステム）へ保存します。

### スケール可能な Compose 定義

`/srv/my-app` に `compose.yml` を作成します。

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

ホスト側ポートを固定しないことで、Docker が各レプリカへ `127.0.0.1` の別ポートを自動割り当てします。構文を検証します。

```bash
docker compose -p my-app config --quiet
```

### 単発マイグレーション、レプリカ起動、スケール

一時コンテナで設定チェックとデータベースマイグレーションを 1 回実行します。

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

完了後、希望するレプリカ数で起動してヘルスチェック通過を待ちます。

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

`docker compose ps` の `PORTS` 列に各レプリカのホスト側ポートが表示されます。スケール変更時は `--scale app=<数>` を指定して `up -d` を再実行してください。

## リバースプロキシ連携と検証

- **ロードバランサーへの登録**：PM2 `cluster` モードは `127.0.0.1:13000` を指定し、Docker Compose 複数レプリカは Nginx の `upstream` に各レプリカのポートを列挙します（または同一 Docker ネットワークからサービス名へ転送）。Compose のスケールや再作成でポートが変わった場合は上流設定を更新・リロードしてください。`/main` パスを維持し WebSocket アップグレードを有効化します（[リバースプロキシと HTTPS](../deployment/reverse-proxy.md)参照）。
- **2 インスタンス検証**：`https://apps.example.com/main/settings/distributed` で **対応必須** が 0 件であることを確認し、[本番切り替え前の受け入れチェックリスト](index.md#本番切り替え前の受け入れチェックリスト)に沿ってログイン、ファイル、ジョブ、リアルタイム、片系停止を検証します。

## 関連ドキュメント

- 準備状況診断、分散プラグイン選定、受け入れチェックリスト：[クラスター構成概要](index.md)
- マルチノードオーケストレーションと Helm 運用：[Kubernetes と Helm デプロイ](kubernetes.md)
- 単機デプロイの基礎とリバースプロキシ設定：[PM2 によるデプロイ](../deployment/pm2.md)、[Docker によるデプロイ](../deployment/docker.md)、[リバースプロキシと HTTPS](../deployment/reverse-proxy.md)
