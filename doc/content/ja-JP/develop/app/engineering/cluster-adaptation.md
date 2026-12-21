---
title: クラスターと分散バックエンド対応
metaDescription: "@nocobase/app-plugin-cluster-readiness、Redis バックエンド、RabbitMQ メッセージブローカー、@nocobase/app-plugin-snowflake-worker を使って NocoBase 3 アプリをステートレスなマルチインスタンス構成へ適応させる手順を解説します。"
minimumEdition: enterprise
---

ロードバランサー配下で同じ NocoBase 3 アプリを複数インスタンス稼働させるには、スケールアウト前に各レプリカをステートレス化し、プロセスローカルなバックエンドを共有サービスへ切り替える必要があります。このガイドでは、アプリのコード適応、Enterprise プラグイン登録、設定契約、インスタンス間検証を扱います。PM2 クラスター、Docker Compose、Kubernetes、リバースプロキシの運用手順については、[クラスターデプロイ](../../../manual/operations/cluster/overview.md)と[デプロイ](../../../manual/operations/deployment/overview.md)を参照してください。

## ステートレスなランタイム制約

`package.json` の一覧だけで変更範囲を決めず、`server/plugins.ts`、`server/config/`、本番設定、業務コードおよびプラグインが実際に呼び出すサービスをすべて確認してください（たとえば、認証は Caching を、通知、メール、Scheduler、ナレッジ索引は Jobs を、アプリ内通知と進捗表示は Realtime を、トランザクション内イベント発行は Message Broker と Concurrency を利用します）。

### 共有インフラと単一責務の境界

すべてのレプリカは同一の互換ビルドを実行し、次のステートレス制約を満たす必要があります。

- **業務データベース**：すべてのインスタンスを同一のサーバーデータベースとスキーマに接続します。単一インスタンスの SQLite ファイルを複数コンテナーやプロセスに複製してはいけません。ビルド前にサーバーデータベースへ移行し、対応ドライバーを導入してください（[データベース設定と互換性](../database/database-configuration-and-compatibility.md)を参照）。本番では管理対象接続の自動マイグレーションとシードを無効化し、リリースごとに 1 回だけ適用して起動時の競合を防ぎます。

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

- **共有ファイルストレージ**：インスタンス A でアップロードしたファイルを、インスタンス B やバックグラウンドワーカーからも読み取れる必要があります。オブジェクトストレージまたは共有ファイルシステムを用意し、すべてのファイルコレクションが明示選択しているディスクを確認してください。既定ディスクを変えても既存ファイルは移動せず、明示指定も上書きされません。各インスタンスの `APP_STORAGE_DIR` はローカルの一時領域としてのみ扱います。
- **実行時設定ストアと共有シークレット**：全レプリカで同一の `secrets.keys`、認証およびセッション用鍵、`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH` を共有します。実行時設定ストア（`config.store.type`）を使う場合は、SQLite ではなく共有サーバーデータベースに配置し、ノード間でデプロイ設定層と環境変数層を一致させて設定リビジョンの乖離を防ぎます。
- **セッション**：アプリが `@nocobase/session` を直接使っている場合は、`session.default` を共有ストレージへ切り替えます。これは認証プラグインが Caching 経由で扱う状態とは別設定であり、Redis Caching を有効にしても自動では変わりません。
- **環境分離**：同一アプリの全レプリカでは Redis の名前空間、キャッシュ `keyPrefix`、RabbitMQ の vhost を統一し、テスト、ステージング、本番の各環境では必ず別値にします。スティッキーセッションは、共有キャッシュ、ロック、キュー、リアルタイムブローカーの代わりにはなりません。

### プロセスローカルと分散機能の対照

| 機能 | 主な利用元 | 複数インスタンスでローカル実装のままにした場合 |
| --- | --- | --- |
| **Caching** | クエリーキャッシュ、認証状態、回数およびレートカウンター | インスタンス A の書き込みや無効化が B に見えず、ログインや制限が不整合になる |
| **Concurrency** | 共有リソースの排他ロック、Message Broker のトランザクション送信リレー | ローカルロックは自プロセス内しか保護せず、複数インスタンスが同時に同一リソースを更新する |
| **Jobs** | 通知送信、文書処理、メール同期、スケジュール実行 | 未処理ジョブが単一プロセスに留まり、同じスケジュールが各レプリカで重複発火する |
| **Queue** | 遅延実行、優先度制御、共有レート制限 | メッセージ、重複排除、`rateLimit` カウンターがインスタンス間で共有されない |
| **Realtime** | アプリ内通知、タスク進捗、一覧のリアルタイム更新 | 発行したインスタンスに接続しているブラウザーにしかイベントが届かない |
| **Message Broker** | トランザクション後の業務イベント発行、外部システム連携 | 既定の `inMemory` は同一プロセス内のみ配信され、他インスタンスへ届かずプロセス終了で消失する |
| **ID Generator（Snowflake）** | 数値主キー ID | 複数インスタンスが同じ `workerId` を使うと重複 ID を生成し、書き込み衝突が起きる |

`scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs`、業務コードで名前指定されたキャッシュ、キュー、排他バックエンド、`server/config/message-broker.ts` での明示バインディングも必ず確認してください。`*.default` の変更だけでは明示指定は上書きされません。

## クラスター準備状況の診断

### cluster-readiness で実効設定を確認する

`@nocobase/app-plugin-cluster-readiness`（`@nocobase/app-template-enterprise` に事前登録済み）は、読み取り専用の診断ページ **System settings › System › Cluster readiness**（`/settings/distributed`、`pageAccess('settings.distributed')`）と、そのバックエンド API `GET /api/distributed/status`（`actionAccess('cluster.readiness', 'read')`、同権限を持つ API キーでも呼び出し可能）を提供します。

Enterprise アプリに手動登録する場合は、サーバー側とクライアント側の両方を登録します。

```ts
// server/plugins.ts（Authentication、Authorization、および利用時は File と Concurrency の後ろ）
clusterReadiness;

// client/plugins.ts
clusterReadiness();
```

`GET /api/distributed/status` は閉じたスキーマで診断結果を返します（接続先ホスト、ユーザー名、パスワード、トークンなどの機密情報は一切含みません）。

- **`services`**：Caching、Concurrency、Jobs、Queue、Realtime、および利用時の Message Broker について、既定と名前付きバックエンド、アダプターが宣言する共有区分（`sharing: 'shared' | 'local'`）、アダプター登録有無を報告します。
- **`configSync`**：実行時設定ストアの種類と共有性、変更通知アダプターの状態、ストアリビジョン、オンラインノード数、デプロイ層や環境変数層の乖離有無を報告します。
- **`idGeneration`**：`idGeneratorImplementationToken` による `auto` モードか、現在の `workerId` による `manual` モードかを報告します。
- **`checks`**：データベース方言（SQLite を検出）、ローカルファイルディスク、ローカル共有サービス、手動 `workerId`、`secrets.keys` や `app.publicOrigin` の不足、設定同期の乖離について、`required`、`recommended`、`ok` の判定とコピー可能な `config.yml` 断片を提示します。

`@nocobase/app-plugin-cluster-readiness` を登録しても Redis アダプターはインストールされず、アプリが分散化されるわけでもありません。また `GET /api/distributed/status` は応答した 1 インスタンスの状態だけを示すため、設定の事前確認に使い、実際の 2 インスタンス検証の代わりにはしないでください。

### 診断ページを拡張または引き継ぐ

独自のサーバープラグインは、`boot()` で `@nocobase/app-plugin-cluster-readiness/server` の `distributedStatusToken` を解決し、独自チェックや安全な拡張データを追加できます。

```ts
import { distributedStatusToken } from '@nocobase/app-plugin-cluster-readiness/server';

if (container.has(distributedStatusToken)) {
  const status = container.resolve(distributedStatusToken);
  status.addCheck({
    id: 'acme.workers',
    run: () => [
      { id: 'acme.workers', level: 'ok', title: 'Workers', detail: '2 running' },
    ],
  });
  status.addData('acme', {
    fields: { workers: 'number', nodes: [{ name: 'string' }] },
    read: () => workerPool.stats(),
  });
}
```

クライアント側では `@nocobase/app-plugin-cluster-readiness/client` の `distributedStatusSlotsToken` を使って `overview`、`services`、`idGeneration`、`checklist` スロットにブロックを登録できます（`@nocobase/app-plugin-snowflake-worker` の稼働インスタンス表もこの仕組みを使います）。`pnpm nocobase plugin eject cluster-readiness distributedStatus distributedGetStatus` でページと API ルートをアプリ側へ引き継ぐこともできます（[プラグイン管理](../capabilities/plugin-management.md)を参照）。

## Enterprise 分散バックエンドプラグイン

### 必要な商用プラグインをインストールして登録する

依存関係とプラグイン登録の変更は必ず**アプリのソースリポジトリ**で行い、その後に再ビルドします。本番コンテナーやリリースディレクトリ内に直接プラグインをインストールしないでください。商用レジストリーの認証を設定したうえで（[開発者概要](../../index.md)を参照）、調査で必要と判断したプラグインだけを登録します。

| 機能 | Enterprise プラグイン | 登録エントリー |
| --- | --- | --- |
| クラスター準備状況診断 | `@nocobase/app-plugin-cluster-readiness` | Server、Client |
| Caching（Redis） | `@nocobase/app-plugin-caching-redis` | Server |
| Concurrency（Redis） | `@nocobase/app-plugin-concurrency-redis` | Server |
| Jobs（Redis） | `@nocobase/app-plugin-jobs-redis` | Server |
| Queue（Redis） | `@nocobase/app-plugin-queue-redis` | Server |
| Realtime（Redis） | `@nocobase/app-plugin-realtime-redis` | Server |
| Message Broker（RabbitMQ） | `@nocobase/app-plugin-message-broker-rabbitmq` | Server |
| Snowflake ワーカー ID 自動割り当て | `@nocobase/app-plugin-snowflake-worker` | Server、CLI、Client（任意の診断ページ表示） |

登録前に、アプリの peer 依存に適合するバージョンを確認します。

```bash
pnpm view @nocobase/app-plugin-jobs-redis versions --json
pnpm view '@nocobase/app-plugin-jobs-redis@<compatible-version>' peerDependencies --json
pnpm nocobase plugin register @nocobase/app-plugin-jobs-redis --version '<compatible-version>'
pnpm nocobase skills sync
```

商用バックエンドを登録する際は、既存のオープンソース構成を維持します。

- `server/app.ts` にある Caching、Jobs、Queue、Message Broker、ID Generator のサービスプロバイダーをそのまま残します。
- オープンソースの `@nocobase/app-plugin-concurrency` を残し、そのあとに `@nocobase/app-plugin-concurrency-redis` を登録します。
- トランザクション送信（outbox）と受信重複排除（inbox）を担う `@nocobase/app-plugin-message-broker` を残し、`@nocobase/app-plugin-message-broker-rabbitmq` を併用します。
- `server/plugins.ts` では商用バックエンドプラグインを利用元の業務プラグインより前に配置します。特に `@nocobase/app-plugin-caching-redis` は起動時にキャッシュへアクセスする認証プラグイン等より前に置いてください。
- **登録だけではメモリー設定が Redis や RabbitMQ に切り替わりません。** 下のセクションを本番 `config.yml` にマージしてください（環境変数での機密値渡しは[設定リファレンス](../../reference/configuration.md)を参照）。

### Redis で Caching、Concurrency、Jobs、Queue、Realtime を構成する

下の設定例の `redis.internal:6379` は全レプリカから到達可能なアドレスに置き換えてください（コンテナー内の `127.0.0.1` は自コンテナーを指します）。Jobs と Queue 用の Redis では永続化を有効にし、`maxmemory-policy noeviction` を設定して未処理タスクの追い出しを防ぎます。

**Caching（`@nocobase/app-plugin-caching-redis`）** — `providers` と `driver` を使います（`maxSize` などのメモリー専用設定を引き継がないよう、既存の `memory` を書き換えず `shared` を追加します）。

```yaml
caching:
  default: shared
  providers:
    shared:
      driver: redis
      connection:
        host: redis.internal
        port: 6379
        db: 0
      keyPrefix: my-app-production
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
```

Redis Caching は JSON を保存するため、`Date`、`Buffer`、クラスインスタンスをキャッシュしていたコードは明示的にシリアライズして読み取り時に型を復元する必要があります。共有キャッシュは分散ロックではないため、インスタンス間の排他制御には Concurrency を使います。

**Concurrency（`@nocobase/app-plugin-concurrency-redis`）** — `backends` と `adapter` を使います。

```yaml
concurrency:
  default: shared
  backends:
    shared:
      adapter: redis
      namespace: my-app-production
      ttl: 10000
      connection:
        host: redis.internal
        port: 6379
        db: 0
        connectTimeout: 1000
        commandTimeout: 1000
```

`ttl`（ミリ秒）はプラグインが自動延長するロックリース期間であり、処理の強制タイムアウトではありません。重要な書き込みには引き続きデータベース制約、トランザクション、冪等性が必要です。

**Jobs（`@nocobase/app-plugin-jobs-redis`）** — 単発ジョブとスケジュールタスクをレプリカ間で協調実行します。

```yaml
jobs:
  default: shared
  backends:
    shared:
      adapter: redis
      namespace: my-app-production
      connection:
        host: redis.internal
        port: 6379
        db: 0
      concurrency: 2
      attempts: 1
```

`concurrency` はインスタンスごとの実行器単位です。オープンソースの Scheduler プラグインはそのまま維持し（Scheduler 用の Jobs では `attempts: 1` を保持）、`scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs` に `memory` の明示指定がないか確認してください。

**Queue（`@nocobase/app-plugin-queue-redis`）** — Jobs とは独立しており、遅延実行、優先度、共有レート制限に使います。

```yaml
queue:
  default: shared
  backends:
    shared:
      adapter: redis
      namespace: my-app-production
      connection:
        host: redis.internal
        port: 6379
        db: 0
      concurrency: 2
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
```

複数レプリカが同じ共有キューから競合消費し、`rateLimit` は全インスタンス共通で効きます。ローカル保存から Redis への切り替えで既存のメモリーファイルは自動移行されないため、事前に未処理作業を消化してください。

**Realtime（`@nocobase/app-plugin-realtime-redis`）** — クライアントの購読コードを変えずにレプリカ間でイベントを中継します。

```yaml
realtime:
  namespace: my-app-production
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: redis.internal
      port: 6379
      db: 0
```

`server/config/realtime.ts` が `@nocobase/app-server/realtime` の `defineRealtimeConfig()` をエクスポートし、`server/config/index.ts` に登録されていることを確認してください。Redis Pub/Sub は `db` 番号でチャンネルを分離しないため、環境ごとに異なる `realtime.namespace` を必ず設定します。Realtime はオフライン再送ではないため、再接続時は認可済み API で最新状態を読み直してください。

### RabbitMQ で Message Broker を構成する

業務コードが論理パブリッシャー名やサブスクリプション名でドメインイベントを発行したり外部システムと連携したりする場合は、`@nocobase/app-plugin-message-broker` のバックエンドを `inMemory` から `@nocobase/app-plugin-message-broker-rabbitmq` へ切り替えます。

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5671
        vhost: my-app-production
        username: my-app
        password: <RabbitMQ password>
        tls: true
      publishers:
        orders:
          exchange: orders.events
          routingKey: order.created
      subscriptions:
        erpOrders:
          queue: orders.erp
          concurrency: 4
          maxAttempts: 3
          retryDelay: 30000
          retry:
            exchange: orders.retry
            routingKey: erp
            queue: orders.erp.retry
          deadLetter:
            exchange: orders.dead
            routingKey: erp
            queue: orders.erp.dead
```

RabbitMQ Message Broker の主なアーキテクチャ要件は次のとおりです。

- **トポロジーの事前作成**：アプリは起動時に設定済みエクスチェンジとキューの存在を検査（欠落時は起動失敗）しますが、エクスチェンジ、キュー、バインディング、デッドレター設定を自動作成しません。RabbitMQ 側で事前に作成し、対象 vhost のアカウントへエクスチェンジへの `write` とキューへの `read` 権限を付与してください。
- **トランザクション送信には Redis Concurrency が必須**：トランザクション内で発行されたメッセージは業務データと共に永続化され、コミット後に Concurrency ロックの下で単一インスタンスが送信します。マルチインスタンス環境では `@nocobase/app-plugin-concurrency-redis` を設定しないと重複送信が起きます。
- **少なくとも 1 回の配信と冪等性**：発行時に安定した `messageId` を設定し、データベース書き込みを伴うサブスクリプションには `inbox: true` を設定して同一トランザクション内で重複を除外します。外部 API 呼び出しやメール送信などは別途重複防止を実装してください。RabbitMQ の `consumer_timeout`（通常既定 30 分）を超える長時間処理は Jobs へ移します。

### 分散 Snowflake ワーカー ID 割り当て

Snowflake は各プロセス内で 5 ビットの `workerId`（`0` から `31`）を使って数値 ID をローカル生成します。PM2 のプロセス番号やコンテナー名は自動で `workerId` になりません。

`@nocobase/app-plugin-snowflake-worker` で自動割り当てを有効にする手順は次のとおりです。

1. プラグインの Server、CLI、Client エントリーを登録します（`server/app.ts` の `IdGeneratorProvider` と `server/config/index.ts` の `snowflake` 登録は維持します）。
2. `server/config/snowflake.ts` を次の内容へ**置き換えます**。

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

3. `config.yml` で `mode: auto` を有効にします。

```yaml
snowflake:
  mode: auto
  releasePolicy:
    strategy: manual
```

運用および設計上の注意点：

- **共有サーバーデータベース**：`mode: auto` は独立した協調接続プールと 30 秒ハートビートを用いて、既定のサーバーデータベース上で一意の `workerId` を割り当てます。SQLite は自動割り当て非対応のため、警告を出して手動モードへフォールバックします。
- **スロット容量**：全 32 枠（`0`〜`31`）を、稼働中レプリカ、ローリング更新中の終了待ち旧レプリカ、ID 生成を伴う CLI コマンドプロセスで共有します。
- **確認と解放**：正常終了時は即座に返却されます。既定の `manual` ポリシーでは異常終了で残った割り当ては自動解放されません。全ノードで NTP 時刻同期を保ち、旧プロセスの恒久停止を確認したうえで CLI から解放します。

```bash
pnpm nocobase snowflake-worker list --json
pnpm nocobase snowflake-worker inspect <worker-id> --json
# 既定はプレビューのみ。対象プロセスの恒久停止を確認してから --apply を付けて実行：
pnpm nocobase snowflake-worker release <worker-id> \
  --expect-owner '<owner>' --confirmed-stopped --reason '<reason>' --apply
```

`@nocobase/app-plugin-cluster-readiness` と併用し `@nocobase/app-plugin-snowflake-worker` のクライアントエントリーを登録すると、**System settings › System › Cluster readiness** の **ID generation** 下に稼働インスタンス表が追加されます（`/api/snowflakeWorker/workers` API も利用可能）。UI や API からの強制解放には、人専用の個別権限 `actionAccess('snowflakeWorker', 'release')` と `Idempotency-Key` ヘッダーが必要です。

## エージェントによる事前調査とインスタンス間検証

### エージェントで改造対象を棚卸しする

ファイルの変更やスケールアウトの前に、同期済みの `nocobase-app-plugin-cluster-readiness` スキルを使ってリポジトリを調査できます。

```text
このアプリを、1 つの公開 URL の背後で動くステートレスな複数インスタンス構成に適応させたいです。
package.json、server/plugins.ts、server/config/、有効なプラグイン、ファイルコレクション、業務サービスを調査してください。
共有インフラへの切り替えが必要なローカル機能（Caching、Concurrency、Jobs、Queue、Realtime、Message Broker、セッション、ファイルストレージ、実行時設定ストア、Snowflake ID）と、必要な Enterprise プラグインおよび設定変更を一覧にしてください。まだファイルは変更しないでください。
```

### 本番スケール前のインスタンス間検証チェックリスト

単一インスタンスの `config check`、`/api/healthz`、`/api/distributed/status` が成功しても、インスタンス間連携の証明にはなりません。本番スケール前に、分離した共有インフラへ接続した 2 つの実インスタンスで次を検証してください。

| 機能 | インスタンス間検証で確認すること |
| --- | --- |
| **認証とセッション** | インスタンス A でサインイン後、B へのリクエストが再ログインなしで通り、サインアウト後は両インスタンスでセッションが無効化されること |
| **Caching** | インスタンス A で書き込んだ、または無効化した共有キャッシュキーが B から同じ結果として見えること |
| **Concurrency** | 同一ロックで保護されたリクエストを A と B に同時送信し、排他制御が機能すること |
| **Jobs と Queue** | A で投入した作業を B が処理でき、スケジュールタスクがレプリカ数ではなくトリガーごとに 1 回だけ実行されること |
| **Realtime** | B に接続したブラウザー WebSocket が A で発行した認可済みイベントを受信し、切断後の再接続で最新状態を復元できること |
| **Message Broker** | A のコミット済みトランザクションから発行したメッセージが RabbitMQ 経由で単一消費され、ロールバック時は送信されず、同一 `messageId` の再送が `inbox: true` で重複排除され、失敗時にリトライとデッドレターへ進むこと |
| **Snowflake** | `mode: auto` で A と B が異なる `workerId` を取得し、並列作成で ID 衝突が起きないこと |
| **ファイルストレージ** | A でアップロードしたファイルを B から認可チェック付きでダウンロードでき、バックグラウンドワーカーも添付ファイルを読めること |

インスタンス間の検証が完了したら、[クラスターデプロイ](../../../manual/operations/cluster/overview.md)と[デプロイ](../../../manual/operations/deployment/overview.md)の手順に従って PM2 クラスター、Docker Compose、Kubernetes、リバースプロキシへ展開してください。
