---
title: メッセージブローカー
metaDescription: "NocoBase 3 サーバーで @nocobase/message-broker と @nocobase/app-plugin-message-broker を使い、トランザクション Outbox・冪等 Inbox・Standard Schema 検証・並行ロックリレー・Enterprise RabbitMQ を統合する方法。"
---

`@nocobase/message-broker` は、DB トランザクションと原子的に連携するドメインイベントや非同期コマンドの発行・消費を担います。「トランザクション確定時のみ必ず発行したい」「複数サブシステムが独立したリトライと冪等重複排除で反応したい」場合に使用します。オンラインブラウザの画面更新には [リアルタイム通信](realtime.md)、単発・定期処理には [バックグラウンドジョブ](jobs.md) を使います。

## コア機能とパッケージ構成

| パッケージ | エディションとポリシー | 役割 |
| --- | --- | --- |
| `@nocobase/message-broker`＋`@nocobase/app-server/message-broker` | Community（`server/app.ts` で `MessageBrokerServiceProvider` を登録済み） | コアサービス（`messageBrokerServiceToken`）、組み込み `inMemory`、コーデック、能力検証、コントラクトテスト |
| `@nocobase/app-plugin-message-broker` | Community（プリインストール有効） | `messageBrokerOutbox`／`messageBrokerInbox` マイグレーション、`OutboxRelay`（`messageBrokerOutboxRelayToken`）、定期クリーンアップ |
| `@nocobase/app-plugin-message-broker-rabbitmq` | **Enterprise**（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`） | `amqplib` ベースの RabbitMQ アダプター（`adapter: 'rabbitmq'`）、トポロジー検証、リトライ・デッドレター経路 |

業務コードは**論理パブリッシャー名**と**論理サブスクリプション名**（`/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`）のみを参照し、物理資源は設定でマッピングします。

## 設定と論理バインディング

### messageBroker バックエンドとバインディング規則

`server/config/message-broker.ts` は `validateAppMessageBrokerConfig` で厳格なルート構造（`default` と `backends` のみ、バックエンド間の同名パブリッシャー／サブスクリプション禁止）を検証します。

```yaml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **解決規則**：明示バインドのあるバックエンドが優先され、未宣言時は `implicitBindings === true` の既定バックエンド（`inMemory` のみ）へ自動接続します。RabbitMQ 等の本番バックエンドでは全パブリッシャー・サブスクリプションの明示宣言が必須です。
- **起動後バインド（`lateBinding`）**：`setup()` 後に初回要求された名称は初回実行時に能力・トポロジーを検査します。失敗結果はキャッシュされないため、運用側で資源作成後に再起動なしで復旧します。

### Outbox／Inbox のポーリングと保持設定

`@nocobase/app-plugin-message-broker` は `messageBrokerOutbox` セクションでリレー間隔と保持期間を設定します（ミリ秒整数、組み込み環境変数なし）。

```yaml
messageBrokerOutbox:
  pollInterval: 5000       # ポーリング間隔、既定 5000 ms（1..2147483647）
  outboxRetention: 86400000 # 送信済み Outbox 保持期間、既定 1 日（0 は次回清掃で削除）
  inboxRetention: 604800000 # Inbox 重複排除保持期間、既定 7 日
```

> [!NOTE]
> デフォルトテンプレートの `server/config/index.ts` では `messageBrokerOutbox` が `defineAppConfig` で未宣言のため、`config.yml` に書けばリレー側で有効化・検証される一方、`pnpm nocobase config manifest` の一覧には表示されません。

## トランザクション Outbox と冪等 Inbox

### 業務トランザクション内でのイベント発行

デフォルト DB 接続のトランザクションを `{ transaction }` として渡すと、業務データと Outbox レコードが原子的に確定します。

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

const broker = container.resolve(messageBrokerServiceToken);

await database.transaction(async (transaction) => {
  await transaction.repository('orders').createOne({ values: order });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customerId: order.customerId, total: order.total },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

トランザクション発行の厳格な制約：

- **デフォルト DB のトランザクション必須**：非トランザクション接続や別名接続は拒否されます。`@nocobase/app-plugin-message-broker` 未登録時もエラーになります。
- **ボディサイズ上限**：永続 Outbox 本文の上限は全方言統一で **`65,535` バイト**（MySQL `BLOB` 上限、超過時 `RangeError`）です。大きなデータは参照 ID のみ渡します。
- **戻り値と直接発行**：`{ messageId, deferred: true }` を返し、`transaction.afterCommit` でリレーを非同期起動するためコミットを遅延させません。`{ transaction }` なしの直接 `publish()` は `ready` 後のみ呼び出せます（タイムアウト `10,000` ms）。

### Inbox による冪等コンシューム

`ServiceProvider.boot()` でサブスクリプションを登録し、`shutdown()` で解除を待ちます。

```ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await shipments.createFromOrder(message.body, tx);
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

- **トランザクション重複排除**：`inbox: true` ではデフォルト接続でトランザクションを開始し、先に `messageBrokerInbox` へ `(subscription, messageId, processedAt)` を挿入します。この挿入が一意制約違反の場合のみハンドラーをスキップして ack し、ハンドラー内部の一意制約違反はリトライ可能な失敗として扱います。
- **必ず `context.transaction` を使用**：ハンドラー内の DB 書き込みはすべて `context.transaction` 経由で行わないと原子性が崩れ SQLite ではデッドロックします。`retry()` や `reject()` を返すとトランザクション全体がロールバックされます。
- **外部副作用の冪等キー**：Inbox が守るのは自 DB トランザクションのみのため、外部 HTTP やメール送信では引き続き `message.messageId` を冪等キーに使います。

### Outbox リレー、並行ロックとバックオフ再試行

- **マルチインスタンス排他**：各インスタンスはインデックス付き軽量クエリで期限到来行を確認し、存在時のみ [並行ロック](concurrency.md) で非ブロッキング `tryRun(..., 0)` により `message-broker:outbox` ロックを獲得して `id ASC` 最大 `100` 件ずつ送信します。共有 Redis ロックがない場合も安定した `messageId`＋`inbox` が重複を吸収します。
- **バックオフと順序境界**：失敗時は `2s, 4s, 8s...`（最大 **5 分**）で**無制限リトライ**し、確定済みメッセージを破棄しません（`lastError` は `1024` 文字上限）。1 ラウンド内では失敗した `(publisher, key)` の後続を保留しますが、ラウンドを跨ぐ厳密順序は保証されません。
- **1 時間ごとの清掃と `inMemory` 注意**：送信済み Outbox と期限切れ Inbox はロック下で最長 1 時間に 1 回削除されます。`inMemory` はメモリ内確認後に永続化しないためプロセス終了で未処理分が失われます。本番では永続ブローカーを使ってください。

## コーデック、検証と決済セマンティクス

### コーデックと Standard Schema 検証

- 既定は `jsonCodec`、バイナリには `rawCodec`（`Buffer`）またはカスタム `Codec` を使用します。1 サブスクリプションに 1 ハンドラーのみ登録でき、異なる `{ codec, schema, inbox }` で再取得すると例外になります。
- Zod 等の Standard Schema 検証に対応し、**デコード失敗・スキーマ検証失敗はハンドラーを呼ばずリトライもせず直接 `deadLetter` へ送られます**。`headers` の値は文字列のみ許可されます。

### 確認、遅延再試行、拒否と能力検査

通常リターンで `ack()`、例外送出で `maxAttempts` まで再試行、あるいは明示ヘルパーを返します。

- `ack()`：処理完了
- `retry({ delay })`：再試行要求（`delay > 0` はバックエンドの `delayedRetry` が必要。非対応時は実行時に直接 `deadLetter` 行き）
- `reject(reason)`：リトライせずデッドレターへ送付

`setup()` で能力適合（`deadLetter` 必須、`concurrency > 1` は `perMessageAck`、`retryDelay > 0` は `delayedRetry`、`ordered: true` は `orderedByKey`）を検査し、不足時は `UnsupportedCapabilityError` を送出します。シャットダウンで `context.signal` が中断されると、例外や `retry()` は `maxAttempts` 到達時でも即座に `retry({ delay: 0 })` となりデッドレター誤送を防ぎます。

## Enterprise RabbitMQ 連携

### 接続設定と事前作成トポロジー検証

> [!NOTE]
> RabbitMQ アダプターは **Enterprise** プラグイン `@nocobase/app-plugin-message-broker-rabbitmq`（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`）が提供します。`server/plugins.ts` に `@nocobase/app-plugin-message-broker-rabbitmq/server` を登録し、`server/config/message-broker.ts` で `rabbitmqPasswordEnvironment`（`@nocobase/app-plugin-message-broker-rabbitmq/config`）によりパスワード環境変数を設定します。

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

- `connection` は個別項目（`host`/`port`/`vhost`/`username`/`password`/`tls`＋`rabbitmqPasswordEnvironment`）または `{ url: 'amqp://...' | 'amqps://...', tls? }`（`tls` は `amqps:` 専用）のいずれかを選びます。
- **事前トポロジー検証**：Exchange／Queue は運用側で事前作成が必要で、起動時のパッシブ `checkExchange`/`checkQueue` で欠落があると `MissingTopologyError` により起動中止します。

### リトライ経路、デッドレター方針と運用境界

- **能力と `maxAttempts` の注意点**：RabbitMQ は `perMessageAck: true`・`delayedRetry: true`・`deadLetter: true`・**`orderedByKey: false`** です。**`retry` 経路未指定時の `maxAttempts` 既定値は `1`（指定時は `3`）であり、`retry` なしで `maxAttempts > 1` を指定すると `TypeError` になります**。`retry` なしの `retryDelay` は警告後無視されます。
- **キュー分離要件**：入力 `queue`・`retry.queue`・`deadLetter.queue` はすべて別名必須です。遅延再試行はメッセージ単位 AMQP `expiration` と DLX 回帰で実現されるため、遅延混在時の先頭ブロッキングに注意してください。
- **発行確認と予約ヘッダー**：`ConfirmChannel`（`mandatory: true`・`persistent: true`、確認タイムアウト `9,000` ms）を用い、経路不能時は `basic.return` で `publish()` が失敗します。`x-nocobase-*` ヘッダーは予約済みです。`deadLetter` 未構成時は起動警告を出し、最終失敗をマスク済みカテゴリのみ記録して `nack(delivery, false, false)` します。

## キュー・ジョブ連携と検証テスト

- **重い処理の委譲**：[キュー](queues.md) へ渡す場合は `message.messageId` から有効な `jobId`（例：`` `ship-${Buffer.from(message.messageId).toString('base64url')}` ``）を生成して重複投入を防ぎ、[バックグラウンドジョブ](jobs.md) へ渡す場合は対象テーブルの一意制約で重複排除します。
- **テスト検証**（[テスト](../testing.md)）：`@nocobase/app-testing/server` の `createDatabaseTest` と `inMemory`、および `messageBrokerOutboxRelayToken` の `relay.round()`／`relay.idle()`・`inMemory.deadLetters(subscription)` を使い、ロールバック時の未送信、失敗ロールバック＋再試行、重複 `messageId` の 1 回実行、`broker.describe()` の能力と `outbox: true`/`inbox: true` を確認します。独自バックエンドは `@nocobase/message-broker/contract` の `defineMessageBrokerContract` で適合検証できます。
