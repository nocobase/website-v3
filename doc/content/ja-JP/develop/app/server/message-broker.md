---
title: メッセージブローカー
metaDescription: "NocoBase 3 サーバーで @nocobase/message-broker と @nocobase/app-plugin-message-broker を段階的に活用する方法：トランザクション Outbox と冪等 Inbox、スキーマ検証と決済制御、マルチインスタンス並行制御ロックによるリレー、設定バインディング、および Enterprise 版 RabbitMQ 連携。"
---

業務要件が次の 2 つのシナリオに当てはまる場合は、NocoBase 3 のメッセージブローカー（`@nocobase/message-broker`）を使用します。

- **トランザクションと整合するドメインイベント**：業務データの永続化とイベント発行を原子的に一致させ、トランザクションがロールバックしたら発行せず、コミットされたらイベントを決して失わないようにしたい場合。
- **複数下流による独立した消費**：複数のモジュールがそれぞれ独自のリトライ、デッドレター処理、および冪等な重複排除を備えて同じイベントに応答し、互いにブロックしないようにしたい場合。

デフォルトテンプレートでは `server/app.ts` に `MessageBrokerServiceProvider` が登録され、`@nocobase/app-plugin-message-broker`（Outbox / Inbox テーブルとリレーを提供）がプリインストールおよび有効化済みであり、`server/config/message-broker.ts` にもすぐに使えるプロセス内 `inMemory` バックエンドが構成されています。

> [!TIP]
> オンラインのブラウザ画面を更新するだけなら [リアルタイム通信](realtime.md) を、単発バックグラウンドジョブや定期実行タスクなら [バックグラウンドジョブ](jobs.md) を、遅延配信や優先度および全体レート制限付きのジョブキューが必要なら [キュー](queues.md) を参照してください。

## コアコンポーネントと役割分担

| コンポーネント | エディションと既定状態 | 役割 |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community 版（デフォルトテンプレートで登録済み） | コアサービス（`messageBrokerServiceToken`）、組み込み `inMemory` バックエンド、コーデック、能力検証、およびコントラクトテストスイート |
| `@nocobase/app-plugin-message-broker` | Community 版（既定でプリインストールおよび有効化済み） | `messageBrokerOutbox` と `messageBrokerInbox` のマイグレーション、Outbox リレー `OutboxRelay`（`messageBrokerOutboxRelayToken`）、および定期クリーンアップ |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Enterprise 版（Enterprise 版テンプレートでプリインストール済み、有効化前に明示登録が必要） | `amqplib` ベースの RabbitMQ アダプター（`adapter: 'rabbitmq'`）、事前作成トポロジーの検証、遅延リトライ、およびデッドレタールーティング |

業務コードでは**論理パブリッシャー名**と**論理サブスクリプション名**（`/^[A-Za-z0-9][A-Za-z0-9._:-]*$/` に一致）のみを参照し、具体的なバックエンドや物理キュー／Exchange への対応付けは設定ファイルで行います。

## クイックスタート：トランザクション Outbox と冪等 Inbox

ここでは「注文作成（`orderEvents`）から出荷伝票作成（`orderShipments`）」を例に、2 ステップで完全な Outbox + Inbox の流れを動かします。

### ステップ 1：業務トランザクション内でイベントを発行する（Outbox）

デフォルトデータベース接続のトランザクション `{ transaction }` を `publish()` に渡すことで、業務テーブルへの書き込みと Outbox レコードを同一データベーストランザクション内で原子的にコミットします。

```ts
// 業務サービスまたはルートハンドラー内
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

トランザクション発行における 3 つの重要な制約：

- **デフォルト接続のトランザクションが必須**：非トランザクション接続やデフォルト以外の DB 接続を渡すと直接拒否されます。`@nocobase/app-plugin-message-broker` が有効でない場合、トランザクション発行と `inbox: true` はいずれもエラーになります。
- **メッセージ本文の上限は `65,535` バイト**：永続 Outbox ペイロードのサイズは厳格に制限されており（全 DB 方言で統一された MySQL `BLOB` 上限。超過時は同期的に `RangeError` を送出）、大きなオブジェクトは業務 ID のみを渡してください。
- **コミット後の非同期リレー**：トランザクション発行は `{ messageId, deferred: true }` を返し、トランザクションの `afterCommit` でリレーを非同期に起動するため業務トランザクションをブロックしません。`{ transaction }` を渡さない直接 `publish()` はアプリ起動完了後のみ呼び出せます（タイムアウト `10,000` ミリ秒）が、DB との整合性が不要なシナリオに限って使用してください。

### ステップ 2：Provider で inbox を使って冪等に消費する

`ServiceProvider.boot()` でサブスクリプションを登録し、`inbox: true` を有効にして Zod などの Standard Schema でペイロードを検証します。終了時は `shutdown()` で登録解除関数の完了を待ちます。

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> 既定の `inMemory` バックエンドでは、パブリッシャーとサブスクリプションが同名（例：どちらも `'orderEvents'`）であればフレームワークが自動で暗黙バインドします。上の例のように 1 つ以上のサブスクリプション（`'orderShipments'` や `'customerOrderStats'`）で同じトピック `'orderEvents'` を購読する場合は、`config.yml` で `topic: orderEvents` を宣言してください（後述の設定セクションを参照）。

`inbox: true` を使用するときに必ず把握すべき 3 つのルール：

- **トランザクション内での自動重複排除**：フレームワークはデフォルト接続でトランザクションを開始し、まず `messageBrokerInbox` へ `(subscription, messageId, processedAt)` を挿入します。この挿入で一意制約違反が発生した場合のみ、ハンドラーをスキップして即座に確認応答（ack）します（ハンドラー内の業務テーブルで起きた一意制約違反は引き続きリトライ可能エラーとして扱われます）。
- **すべての DB 読み書きは `context.transaction` 経由で行う**：消費ハンドラー内のデータベース読み書きは必ず `context.transaction` を使用してください。そうしないと原子性が壊れ、SQLite ではデッドロックも引き起こします。`inbox` ハンドラーで `retry()` または `reject()` を返すとトランザクションがロールバックされ、業務書き込みと Inbox レコードがまとめて取り消されます。
- **外部副作用には引き続き冪等キーが必要**：Inbox が保護するのは自アプリのデータベースのトランザクションのみです。外部 HTTP API 呼び出しやメール送信を行う際は、引き続き `message.messageId` を外部の冪等キーとして渡してください。

## 消費セマンティクス、リレーの仕組み、および非同期連携

### コーデック、スキーマ検証、および決済制御

- **コーデックと検証**：既定では `jsonCodec` を使用します。生のバイナリを送る場合は `rawCodec`（`Buffer`）またはカスタム `Codec` を指定します。各サブスクリプションには 1 組の `{ codec, schema, inbox }` と 1 つのハンドラーしか紐付けられず、異なるオプションで同じサブスクリプションを再度要求すると例外になります。**デコード失敗とスキーマ検証失敗はいずれもハンドラーを呼び出さずリトライもせず、直接 `deadLetter` へ送られます。** メッセージヘッダー `headers` の値には文字列のみ指定できます。
- **明示的な決済結果**：ハンドラーが通常終了すれば確認応答（`ack()`）、例外を送出すれば `maxAttempts` に従ってリトライされます。`@nocobase/message-broker` からエクスポートされる制御結果を明示的に返すこともできます。
  - `ack()`：処理完了を確認。
  - `retry({ delay })`：再試行を要求（`delay > 0` にはバックエンドの `delayedRetry` 能力が必要。非対応の場合は実行時に直接 `deadLetter` へ送られます）。
  - `reject(reason)`：リトライせず直接デッドレターへ送付。
- **起動時の能力検査とシャットダウン保護**：`setup()` 時にサブスクリプション要件とバックエンド能力マトリクスを照合します（`deadLetter` は必須、`concurrency > 1` には `perMessageAck`、`retryDelay > 0` には `delayedRetry`、`ordered: true` には `orderedByKey` が必要。満たさない場合は `UnsupportedCapabilityError` を送出）。アプリ終了で `context.signal` が中断された後にハンドラーが例外を送出するか `retry()` を返した場合、（`maxAttempts` に達していても）即座に `delay: 0` でリトライされ、停止に伴う誤ったデッドレター行きを防ぎます。

### Outbox リレーとマルチインスタンス並行制御ロック

- **マルチインスタンス並行制御ロック**：各インスタンスのリレーはまずインデックス付きクエリ 1 本で期限到来行の有無を検知し、対象行がある場合のみ [並行制御ロック](concurrency.md) を使って非ブロッキングの `tryRun(..., 0)` で `message-broker:outbox` ロックを獲得して、`id ASC` 順に 1 バッチ最大 `100` 件を処理します。共有 Redis 並行制御ロックを構成すると複数インスタンス間の重複リレーを防げます。未構成の場合でも、安定した `messageId` と `inbox` が重複配信を吸収します。
- **無制限の指数バックオフと同一ラウンド内の同キー保留**：リレー失敗時は `2s, 4s, 8s...` と指数バックオフで最大 **5 分** まで間隔を広げながら**無制限にリトライ**し、コミット済みレコードを決して破棄しません（`lastError` は `1024` 文字で切り詰められます）。1 回のスキャンラウンド内で特定の `key` が失敗すると、そのラウンド内の同一 `(publisher, key)` の後続レコードは一時保留されますが、**ラウンドをまたぐ厳密なグローバル順序は保証されません**。
- **定期クリーンアップと `inMemory` の境界**：リレーは 1 時間ごとにロック内で期限切れの `messageBrokerOutbox` と `messageBrokerInbox` レコードをクリーンアップします。`inMemory` バックエンドはメモリ上で確認した後に永続化を行わないため、プロセス終了時には未消費メッセージが失われます。本番環境では永続メッセージブローカーへ切り替えてください。

### 時間のかかる処理をキューやバックグラウンドジョブへ委譲する

メッセージ消費ハンドラーで長時間ブロックするのは避けるべきです。重い処理は [キュー](queues.md) または [バックグラウンドジョブ](jobs.md) へ委譲し、`message.messageId` で重複を防ぎます。

- **[キュー](queues.md) への委譲**：発行時に `jobIdProducer` を使って `message.messageId` から有効なジョブ ID を派生させます（例：`` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``）。これにより再配信時の重複投入を防げます。
- **[バックグラウンドジョブ](jobs.md) への委譲**：対象の業務テーブルで `message.messageId` に基づく一意キーを用いて冪等に重複排除します。

## 本番設定と Enterprise 版 RabbitMQ 連携

### 論理バインディングと Outbox パラメーター設定

デフォルトテンプレートの `server/config/message-broker.ts` は `validateAppMessageBrokerConfig` で厳格なルート構造（`default` と `backends` のみ許可、2 つのバックエンドで同名のパブリッシャーやサブスクリプションを宣言不可）を検証し、既定設定は `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }` です。`config.yml` で論理トピックの対応付けや並列数／リトライ設定を明示的に宣言できます。

```yaml
# config.yml での明示的なサブスクリプションバインディング例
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

- **バインディング解決**：その名称を明示的に宣言しているバックエンドが優先されます。未宣言の場合は、既定バックエンドが暗黙バインディングをサポートしている場合（`implicitBindings === true` なのは `inMemory` のみ）に限り自動バインドされます。RabbitMQ などの本番バックエンドでは、すべてのパブリッシャーとサブスクリプションの明示宣言が必須です。
- **起動後の動的リクエスト（`lateBinding`）**：`setup()` の後に初めてアクセスされた新しい名称は、リアルタイムで能力検証とトポロジー検査を実行します。失敗した検査結果はキャッシュされないため、運用側でミドルウェアのリソースを補完すれば再起動なしでそのまま動作します。

`@nocobase/app-plugin-message-broker` はリレーのポーリング間隔と保持期間を制御するために `messageBrokerOutbox` セクションも読み込みます（すべてミリ秒整数、組み込み環境変数なし）。

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # ポーリング間隔、既定 5000 ms（1..2147483647）
  outboxRetention: 86400000 # 送信済み Outbox レコードの保持期間、既定 1 日（0 は次回クリーンアップで即削除）
  inboxRetention: 604800000 # Inbox 重複排除レコードの保持期間、既定 7 日
```

> [!NOTE]
> デフォルトテンプレートの `server/config/index.ts` では `defineAppConfig` による `messageBrokerOutbox` セクションの明示宣言が行われていないため、`config.yml` に設定すれば正常に有効化されてリレー側で検証されますが、`pnpm nocobase config manifest` の一覧には表示されません。

### Enterprise 版 RabbitMQ 連携

> [!NOTE]
> RabbitMQ アダプターは Enterprise 版プラグイン `@nocobase/app-plugin-message-broker-rabbitmq` が提供します。Community 版および Professional 版テンプレートには含まれておらず、Enterprise 版テンプレートでもプリインストール済みですが未有効化の状態です。使用前に `server/plugins.ts` で `@nocobase/app-plugin-message-broker-rabbitmq/server` を明示的に登録し、`server/config/message-broker.ts` で `rabbitmqPasswordEnvironment`（`@nocobase/app-plugin-message-broker-rabbitmq/config` からインポート）を使ってパスワード環境変数をマッピングしてください。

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

RabbitMQ を本番デプロイする際の 4 つの重要な境界：

- **接続設定と事前作成トポロジーの検証**：`connection` は個別フィールド（`host` / `port` / `vhost` / `username` / `password` / `tls`、`rabbitmqPasswordEnvironment` と併用）または接続 URL（`amqp://` / `amqps://`、TLS オプションは `amqps:` のみ）をサポートします。すべての Exchange と Queue は運用側で事前に作成しておく必要があり、起動時にパッシブな `checkExchange` / `checkQueue` で照合し、不足があれば `MissingTopologyError` を送出して起動をブロックします。
- **能力と `maxAttempts` の注意点**：RabbitMQ の能力は `perMessageAck: true`、`delayedRetry: true`、`deadLetter: true`、および **`orderedByKey: false`** です。**`retry` ルートが未設定の場合、`maxAttempts` の既定値は `1`（`retry` を設定して初めて既定値 `3`）となり、`retry` 未設定のまま `maxAttempts` に `1` より大きい値を設定すると直接 `TypeError` が送出されます**。`retry` 未設定の状態で `retryDelay` を指定すると警告が出て無視されます。
- **独立したキューと遅延リトライ**：入力 `queue`、`retry.queue`、`deadLetter.queue` の 3 つは互いに異なる名前である必要があります。遅延リトライはメッセージ単位の AMQP `expiration` と入力キューへのデッドレター還流によって実現されるため、同一キュー内で異なる遅延時間が混在すると先頭 TTL ブロッキングが発生し得る点に注意してください。
- **発行確認とデッドレターのフォールバック**：パブリッシャー側は `ConfirmChannel`（`mandatory: true`、`persistent: true`、確認タイムアウト `9,000` ミリ秒）を使用し、ルーティング不能なメッセージは `basic.return` を発生させて `publish()` を失敗させます。フレームワークは `x-nocobase-*` プロトコルヘッダーを予約しています。`deadLetter` ルートが未設定の場合は起動時に警告を出し、最終失敗時はマスク済みカテゴリのみを記録して `nack(delivery, false, false)` を実行します。

## テスト補助とコントラクトテストスイート

- **統合テストでリレーを駆動する**：分離データベーステスト（[テスト](../testing.md) を参照）で `inMemory` バックエンドと組み合わせ、`@nocobase/app-plugin-message-broker/server` から `messageBrokerOutboxRelayToken` を解決して `await relay.round()` や `await relay.idle()` を明示的に呼び出すと、5 秒のポーリング間隔を待たずに決定論的に Outbox 配信を進められます。デッドレターの確認には `inMemory.deadLetters(subscription)` を、`outbox` と `inbox` の有効状態の確認には `broker.describe()` を使用します。
- **カスタムアダプターの適合性テスト**：サードパーティ製メッセージミドルウェアのアダプターを実装する際は、`@nocobase/message-broker/contract` がエクスポートする `defineMessageBrokerContract` を使って完全な契約動作を検証します。

## 関連ドキュメント

- [並行制御ロック](concurrency.md)：マルチインスタンス Outbox リレーで共有ロックを獲得するための設定方法
- [キュー](queues.md)：遅延配信、優先度、レート制限、および `jobIdProducer` 重複排除に対応したキュー
- [バックグラウンドジョブ](jobs.md)：通常の単発バックグラウンドジョブと定期実行タスク
- [リアルタイム通信](realtime.md)：オンラインブラウザ向けの軽量リアルタイムプッシュ
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンのインポートパス早見表
- [テスト](../testing.md)：分離データベーステスト環境とアプリ統合テストの構成方法
