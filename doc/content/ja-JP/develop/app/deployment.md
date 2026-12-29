---
title: デプロイ
metaDescription: "NocoBase 3 の本番ランタイム契約（standalone/embedded 二重エントリ、ヘルスチェック、グレースフルシャットダウン、HTML 注入、PM2 の注意点）、Enterprise ステートレスクラスタ、マルチアプリホスティングを体系解説。"
---

本ページでは開発者・アーキテクト向けに、NocoBase 3 の本番ランタイム契約（Community 版の単一インスタンス運用）、Enterprise 版ステートレス・マルチインスタンスクラスタへの移行、および OSS / Enterprise のマルチアプリホスティング基盤を解説します。インフラ構築、リバースプロキシ、Docker Compose、PM2、Kubernetes の運用手順は [デプロイ概要](../../manual/operations/deployment/overview.md) および [クラスタデプロイ](../../manual/operations/cluster/overview.md) を参照してください。

## 本番ランタイムと単一インスタンスデプロイ契約

`pnpm build` が生成する `dist/` は、単独プロセス実行とホスト組み込み実行の双方を統一されたランタイム契約でサポートします。

### standalone / embedded 二重エントリとヘルスチェック

`dist/package.json` の `exports` は `.` と `./embedded` を `dist/server/embedded.js` に、`./standalone` を `dist/server/standalone.js` に公開します。

| エントリ | エクスポートと起動条件 | 用途 |
| --- | --- | --- |
| `dist/server/standalone.js` | `server/standalone.ts`（`defineStandaloneServer()`）由来。`if (import.meta.main)` が真の場合のみ `startServer()` を実行 | `node dist/server/standalone.js` 直接実行、Docker コンテナ、PM2 |
| `dist/server/embedded.js` | 自前でポートを開かず `createServer(scope)` を公開 | `@nocobase/app-host` によるオンデマンド起動とルーティング |

組み込みヘルスチェック `GET <APP_BASE_PATH>/api/healthz` の契約は次のとおりです。

- 認証不要、レート制限および通常の `info` リクエストログから除外されます。
- `{ data: ... }` で包まずフラットな JSON を返します。

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### グレースフルシャットダウン、起動時シグナル保護、復元ロック

- **タイムアウト予算**：既定で HTTP ドレイン `30_000` ms、強制終了フォールバック `35_000` ms、リクエストタイムアウト `600_000` ms が設定され、`APP_SHUTDOWN_TIMEOUT_MS` で停止予算を制御します。
- **起動時シグナル保護（`watchStartupShutdownSignals`）**：マイグレーションやシード実行中など起動完了前に `SIGINT` / `SIGTERM` を受けた場合も安全に DB ロックと接続を解放してから終了します。起動失敗時に即終了させたい場合は `NOCOBASE_STRICT_STARTUP=true` を設定します。
- **バックアップ復元ロック**：バックアップ・復元処理は `storage/.nocobase-backup/application.sqlite` に共有ロックを保持します。復元中にサーバーを起動すると不整合を防ぐため `RESTORE_IN_PROGRESS` で拒否されます。

### ランタイム HTML 注入、環境変数、PM2 起動の落とし穴

SPA の HTML 応答時、`runtime-html.ts` が `./` 相対パスを `publicBasePath` へ書き換え、動的な `client.app` ブランド情報（`title`、`favicon`、`APP_PUBLIC_ORIGIN` と組み合わせた `og:image`）、`<html lang>`、`<script id="nocobase-runtime-config">` を注入します。

主な本番環境変数は次のとおりです（階層ルールは [サーバー設定](server/configuration.md) を参照）。

| 環境変数 | 既定値と役割 |
| --- | --- |
| `APP_BASE_PATH` | 公開マウントパスプレフィックス（`/` や `/main` など） |
| `APP_CONFIG_FILE` | 本番設定 YAML のパス（例：`/app/config.yml`） |
| `APP_STORAGE_DIR` | ローカル作業・ストレージディレクトリ（クラスタではノードローカル一時領域扱い） |
| `APP_PUBLIC_ORIGIN` | 外部公開オリジン（`https://app.example.com`）。認証コールバック、Origin 検証、絶対 URL 生成に使用 |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | 待受ホスト・ポート（ランタイム既定 `127.0.0.1:13000`、Dockerfile は `0.0.0.0:13000`） |
| `APP_SHUTDOWN_TIMEOUT_MS` | グレースフルシャットダウン予算（ミリ秒） |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | DB 接続、セッションシークレット、手動 Worker ID |

> **PM2 起動時の重要な落とし穴**：`dist/server/standalone.js` は `if (import.meta.main)` で起動可否を判定します。PM2 の `ecosystem.config.js` で `script` に `./dist/server/standalone.js` を直接指定すると PM2 のラッパー経由で読み込まれるため `import.meta.main` が `false` になり、無音終了と再起動ループに陥ります。必ず `script: 'node'` と `interpreter: 'none'` を指定してください。

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Docker イメージ実行と同梱バックアップツール

テンプレートの `Dockerfile` は `node:24.15.0-bookworm-slim` をベースに非 root ユーザー `USER node` で動作し、`/app/storage`・`/app/backups` と `<APP_BASE_PATH>/api/healthz` への `HEALTHCHECK` を備えています。PostgreSQL 17（`pg_dump`、`pg_restore`、`psql`）、MySQL 8.4（`mysql`、`mysqldump`）、`mariadb-dump`、`pigz` も同梱されているため、コンテナ内でそのまま `node dist/cli/index.js backup ...` を実行できます。

## Enterprise 版ステートレス・マルチインスタンスクラスタ

ロードバランサー配下で複数レプリカを稼働させるには、プロセス内のローカル状態を排し、全協調サービスを共有バックエンドへ切り替える必要があります。

### クラスタ準備状況チェックによるローカル依存の診断

Enterprise テンプレートには `@nocobase/app-plugin-cluster-readiness` が `preinstall-and-enable` で同梱されています。管理者は **システム設定 › システム › クラスタ準備状況チェック**（`/settings/distributed`、`pageAccess('settings.distributed')`、イジェクト可能ユニット `distributedStatus` / `distributedGetStatus`）または `GET /api/distributed/status`（権限 `actionAccess('cluster.readiness', 'read')`、`scopedKeys: true`、`Cache-Control: no-store`）で診断できます。

レポートは全サービスを `sharing: 'local' | 'shared' | 'unknown'` に分類し、ローカル依存のサービスや共有区分未宣言のサービス（`sharing: 'unknown'` は `service.undeclared` を報告）を明示します。なお `config.yml` にトップレベルの `distributed:` セクションは存在せず、実行時のサービス登録状態から直接判定します。

### 分散バックエンドプラグインの有効化と共有ストレージ構成

スケールアウト前に次の 4 条件を整えます。

1. **共有サーバー DB と自動マイグレーション無効化**：全レプリカを同一の PostgreSQL / MySQL / MariaDB に接続し（[データベース接続と方言](database/connections-and-dialects.md)）、本番設定で `database.connections.main.migrations.autoRun: false` および `seeds.autoRun: false` を設定してリリース時に一度だけ `node dist/cli/index.js db apply` を実行します。
2. **共有ファイルストレージ**：すべてのファイルテーブルにオブジェクトストレージまたは共有ファイルシステムを割り当て、個別ディスクを明示指定したテーブルの漏れも点検します（[ファイルストレージ](server/file-storage.md)）。
3. **シークレット、設定ストア、セッションストアの統一**：全ノードで同一の `secrets.keys`、認証シークレット、`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH` を使用し、動的設定ストアを共有サーバー DB に置きます（ノード間の設定同期は現在約 30 秒間隔の DB ポーリングで動作します）。`@nocobase/session` を直接利用している場合、`session.stores.redis` は**Community 版組み込み機能**であり商用プラグインなしで切り替えられます（Caching プラグインとは独立）。
4. **Enterprise 分散バックエンドプラグインの登録**：次の 7 プラグインは Enterprise テンプレートに `preinstall-only` で導入済みのため、必要なものを `pnpm nocobase plugin register <package>` で登録します。

| Enterprise プラグイン | 置き換えるローカル機能 | 関連ドキュメント |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | インメモリキャッシュ（認証状態・業務キャッシュ） | [キャッシュ](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | プロセス内ロック・排他制御 | [並行制御](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | プロセス内バックグラウンドジョブ・スケジュール（BullMQ） | [バックグラウンドジョブ](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | 汎用キューバックエンド（BullMQ） | [キュー](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | 単一ノード WebSocket ルーム・配信 | [リアルタイム通信](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | プロセス内イベントバス・ノード間メッセージング | [メッセージブローカー](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | 環境変数 `SNOWFLAKE_WORKER_ID` の手動割り当て | [ID 生成](server/id-generator.md) |

### Redis と RabbitMQ アダプターのトポロジおよび設定制約

各アダプターは起動時に設定を厳格に検証します。

- **`realtime-redis`**：**スタンドアロン Redis 専用**です。`sentinels` と `cluster`、旧キー `realtime.adapter` / `realtime.redis`、`realtime.broker.namespace` の指定、および 5 つの内部安全フラグの上書きはすべて拒否されます。
- **`caching-redis`**：厳格なホワイトリスト方式で `host`、`port`、`db`、`username`、`password` のみ許可されます（**`url` と `tls` は非対応**）。`keyPrefix` が必須です。
- **`concurrency-redis`**：スタンドアロン Redis 専用で `host`、`port`、`db`、`username`、`password`、`tls`、`connectTimeout`、`commandTimeout` を受け付けます（`url`、Cluster、Sentinel は非対応）。`namespace` が必須です。
- **`jobs-redis` / `queue-redis`**：BullMQ 接続を使用します。`scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs` などの個別オーバーライドがローカル実行器のまま残っていないか点検してください。
- **`message-broker-rabbitmq`**：`{ url, tls? }` と `{ host, port, username, password, vhost, ... }` の排他的ユニオンであり混在不可です。`maxAttempts > 1` の場合は **`retry` ルート設定が必須**であり、`queue`・`retry.queue`・`deadLetter.queue` は互いに異なる名前にする必要があります。トポロジは自動作成されないため RabbitMQ 側で事前作成します。パスワード環境変数には `rabbitmqPasswordEnvironment()` を使用します。

### Snowflake 自動 Worker ID 割り当て、事前テーブル作成、解放権限

オートスケール環境では `@nocobase/app-plugin-snowflake-worker` により共有 DB から一意の Worker ID を自動リースできます。

- **起動前のテーブル作成（必須）**：本番クラスタは `migrations.autoRun: false` で運用するため、初回起動前に CLI でリース用テーブルを作成しておく必要があります。

```bash
node dist/cli/index.js snowflake-worker prepare   # 起動前にリースプールテーブルを作成
node dist/cli/index.js snowflake-worker list      # リース一覧の確認
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **範囲制限と解放ポリシー**：`workerIds` で割り当て可能なサブセットを指定でき、`releasePolicy` は `manual`（既定）または `heartbeat-timeout`（時刻巻き戻りや長時間 GC による重複を避けるため `86400` 秒以上が必須）を選べます。
- **解放 API の権限契約**：`POST /api/snowflakeWorker/workers/:workerId/release` は `risk: 'high'`（人間限定の `humanOnly` **ではなく**、`scopedKeys: true` の API キーや Run Token からも呼び出し可能）で、`cluster.readiness/read` と `snowflakeWorker/release` の**両方**が必要です。`apply: false` は影響のプレビューのみを行い、`Idempotency-Key` ヘッダーは実際に解放する `apply: true` の場合のみ必須です。

## マルチアプリホスティングとプラットフォーム制御面の概要

単一アプリの水平スケールに加え、NocoBase 3 は複数アプリを統合運用する OSS ホスト基盤と Enterprise プラットフォームプラグインを備えています。

### OSS の App Host と Docker ホスティングバックエンド

- **`@nocobase/app-host`**：`APP_HOST_MODE=standalone` と `managed` モードを備える OSS マルチアプリホストです。`dist/server/embedded.js` 契約で各アプリを隔離ロードし、`/__health`・`/__live`・`/__ready` プローブ、コールドアクティベーション、アイドル退去、`trustedApps` 呼び出しを提供します。詳細は [App Host](../framework/app-host.md) を参照してください。
- **`@nocobase/app-host-docker`**：コンテナ名プレフィックス `nb-`、コンテナ内ポート `13000`、`/app/storage`・`/app/config.yml`・`/app/backups` マウント規約に従う Docker ホスティングバックエンドです。

### Enterprise 版デプロイ管理、マルチアプリプラグイン、機能プリセット

Enterprise 版では次の制御面プラグインを `pnpm run app:enable <preset>`（`multi-app`、`sub-app`、`multi-portal`、`tenant` などの組み合わせ）で有効化できます。

- **`@nocobase/app-plugin-deployment`**：アプリパッケージ、不変バージョン、ローカル・リモート Daemon ノード、インスタンスライフサイクル、バックアップとオンライン移動を提供します。
- **`@nocobase/app-plugin-multi-app`**：利用者向けのマイアプリ一覧（`/multiApp/myApps`）と、独立稼働する親アプリ・子アプリ間のネイティブ SSO を提供します。

プラットフォーム運用全体については [マルチアプリ管理](../../manual/platform/multi-app.md) を参照してください。

## 関連ドキュメント

- 再配置可能な `dist/` ビルド、ネイティブ依存のターゲット切替、Docker イメージ作成：[ビルド](build.md)
- マルチアプリホスティング基盤、コールド起動、組み込みランタイム契約：[App Host ホスティングアーキテクチャ](../framework/app-host.md)
- 単機本番デプロイおよび Enterprise クラスター運用ガイド：[マニュアル › 本番デプロイ概要](../../manual/operations/deployment/overview.md)、[マニュアル › クラスター構成概要](../../manual/operations/cluster/overview.md)
- Enterprise マルチアプリ基盤の運用と SSO 統合管理：[マニュアル › マルチアプリ](../../manual/platform/multi-app.md)
