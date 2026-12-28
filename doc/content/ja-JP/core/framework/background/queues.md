---
title: メッセージキュー
deprecated: true
---

`@nocobase/message-broker` は、アプリ内、アプリ間、アプリと外部システムの間でメッセージを公開・受信します。業務コードはパブリッシャーと購読の論理名だけを使い、どのミドルウェアでメッセージを運ぶか、どのエクスチェンジやキューに対応させるかはアプリの設定で決めます。Default テンプレートには、ホストのメッセージブローカーサービスと、Outbox と Inbox を提供する `@nocobase/app-plugin-message-broker` が登録済みです。

## バックグラウンドジョブ、タスクキュー、メッセージキューの選び方

3 つとも、リクエストの外でコードを実行し、失敗すると再試行します。違いは、誰が処理するかと、何を保証するかです。

| 必要なこと | [バックグラウンドジョブ](jobs.md) `@nocobase/jobs` | [タスクキュー](task-queues.md) `@nocobase/queue` | メッセージキュー `@nocobase/message-broker` |
| --- | --- | --- | --- |
| 主な用途 | バックグラウンドの作業を実行する | このアプリの作業をキューに入れ、実行のしかたを制御する | 互いに独立した購読にメッセージを届け、業務トランザクションと整合させる |
| 業務トランザクションのコミット後にだけ送る | できない | できない | `publish(message, { transaction })` が同じトランザクションで Outbox に書き込む |
| 1 つのメッセージを複数で処理する | できない。1 回の投入で 1 つのジョブクラスを実行する | キューのすべてのハンドラーが同じジョブを処理し、すべて成功して完了する。再試行ではすべてをやり直す | 購読ごとに確認、再試行、デッドレターを個別に行う |
| 重複排除 | なし。投入のたびに新しいジョブになる | 同じジョブ ID が残っている間は追加されない。履歴から消えると再び追加できる | Inbox がハンドラーのトランザクション内で（購読、`messageId`）を記録する |
| 遅延、優先度、レート制限、キャンセル | できない | できる | 遅延付きの再試行のみ |
| 物理名とメッセージ形式 | 自動で決まる | 自動で決まる。独自の形式に包んだ JSON | 論理名ごとに、ミドルウェアのリソースに合わせて設定する。本文はバイト列で、ヘッダーを伴う |

次の場合はメッセージキューを使います。業務データのコミット後にだけイベントを送る必要がある。ハンドラーによるデータベースへの書き込みを、メッセージごとに 1 回だけ反映させる必要がある。複数の購読がそれぞれすべてのメッセージを受け取る必要がある。メッセージを他のシステムが生成または処理する。リクエストの外で作業を 1 つ実行するだけならバックグラウンドジョブを、遅延、優先度、レート制限、キャンセルが必要ならタスクキューを使います。外部システムが関わるかどうかは、選ぶ基準になりません。

購読のハンドラーからバックグラウンドジョブやタスクキューに投入する場合、その投入と Inbox のトランザクションはアトミックではありません。トランザクション内で投入すると再試行で再び投入されることがあり、コミット後に投入するとクラッシュで引き渡しが失われることがあります。タスクキューへの投入は、メッセージから導いた固定のジョブ ID で重複を防げます。バックグラウンドジョブの `addJob()` は ID を受け取らないため、ジョブが書き込む結果の側で重複を防ぎます。たとえば、書き込むデータに一意制約を付けます。

## メッセージを公開・購読する

以下の例では注文を扱います。注文を作成すると「注文作成」イベントを公開し、出荷の購読がそれを受け取って出荷データを作成します。

### サービスを取得して購読を登録する

アプリが共有するサービスは、`@nocobase/app-server/message-broker` の `messageBrokerServiceToken` で解決します。同じ名前の Token を自分で作らないでください。名前が同じでも別のキーになり、ホストのサービスを解決できません。

購読は Provider の `boot()` で登録します。ホストの `MessageBrokerServiceProvider` は、すべての Provider の `boot()` が終わったあとに `start()` でサービスをセットアップし、そのときに各購読のオプションをバックエンドの機能と照合します。

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { DatabaseConnection } from '@nocobase/db';
import type { StandardSchema, UnregisterHandler } from '@nocobase/message-broker';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

export interface OrderPlaced {
  readonly orderId: string;
  readonly customer: string;
}

export const orderPlacedSchema: StandardSchema<OrderPlaced> = z.object({
  orderId: z.string().min(1),
  customer: z.string().min(1),
});

export class OrderShipmentsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@example/order-shipments';
  private unregister?: UnregisterHandler;

  public override boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const transaction = context.transaction as DatabaseConnection;
        await transaction.repository('shipments').createOne({
          values: { orderId: message.body.orderId, customer: message.body.customer },
        });
      });
    return Promise.resolve();
  }

  public override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

1 つの購読に登録できるハンドラーは 1 つです。サービスのセットアップ後に登録した購読は、すぐに消費を始めます。`consume()` は登録解除の関数を返し、その完了時には、すでに始まっていた処理はすべて終わっています。`shutdown()` でこれを呼んで待ってから、ハンドラーが依存するリソースを解放します。

### 業務トランザクション内でメッセージを公開する

業務トランザクションを `publish()` に渡すと、メッセージは業務データと同じトランザクションで Outbox に書き込まれ、コミット後に送信されます。トランザクションがロールバックされると、メッセージは送信されません。

```ts
import type { DatabaseConnection } from '@nocobase/db';
import type { MessageBrokerService } from '@nocobase/message-broker';
import type { OrderPlaced } from './order-shipments-provider.js';

export async function placeOrder(
  broker: MessageBrokerService,
  transaction: DatabaseConnection,
  order: { id: string; customer: string },
) {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
}
```

トランザクション付きの `publish()` は、Outbox の行が書き込まれた時点で完了し、受領情報の `deferred` は `true` になります。`@nocobase/app-plugin-message-broker` が必要で、サービスのセットアップ前にも呼べます。Outbox のテーブルはデフォルトのデータベース接続にあるため、業務トランザクションもその接続を使う必要があります。

トランザクションなしの `publish()` はバックエンドに直接渡され、バックエンドが受信を確認した時点で完了します。10 秒以内に確認されないと失敗します。サービスのセットアップが済んでいる必要があるため、`boot()` の中でこの方法で直接公開することはできません。

### メッセージの内容とコーデック

| フィールド | 説明 |
| --- | --- |
| `body` | メッセージ本文。コーデックでバイト列に変換される |
| `messageId` | 1 つの業務イベントを識別し、再配信されても変わらない。省略するとランダムな UUID |
| `key` | パーティションキーまたは順序キー。[メッセージの順序](#メッセージの順序)を参照 |
| `type` | メッセージの種類。たとえば `order.placed` |
| `headers` | メッセージヘッダー。値は文字列でなければならない |
| `contentType` | コーデックが設定するコンテンツタイプを上書きする |
| `correlationId`、`replyTo` | そのまま運ばれる。リクエスト・リプライが必要な場合は業務側で実装する |
| `timestamp` | 省略すると公開時刻 |

デフォルトは `jsonCodec` です。`Buffer` をそのまま送るには `rawCodec` を使います。`contentType`、`encode()`、`decode()` を持つオブジェクトを渡すこともできます。コーデックは `publisher(name, { codec })` または `subscription(name, { codec })` で指定します。

購読の `schema` には、zod など [Standard Schema](https://standardschema.dev) に対応する任意のバリデーターを指定できます。デコードや検証に失敗したメッセージはハンドラーに渡らず、再試行もされず、そのまま最終的な失敗として扱われます。

### 処理結果と再試行

ハンドラーが正常に戻るとメッセージは確認され、例外を投げると再試行が要求されます。`@nocobase/message-broker` の次の関数の結果を返すこともできます。

| 戻り値 | 結果 |
| --- | --- |
| `ack()` | メッセージを確認する |
| `retry({ delay })` | `delay` ミリ秒後に再試行する。遅延付きの再試行に対応しないバックエンドでは最終的な失敗になる |
| `reject(reason)` | 再試行をやめ、最終的な失敗として扱う |

```ts
import { reject, retry } from '@nocobase/message-broker';

broker.subscription<ErpOrder>('erpOrders', { schema: erpOrderSchema, inbox: true })
  .consume(async (message, { transaction }) => {
    if (message.type !== 'order.updated') return reject('unknown type');
    if (!(await erpIsReady())) return retry({ delay: 30_000 });
    await saveErpOrder(message.body, transaction);
  });
```

例の `ErpOrder`、`erpOrderSchema`、`erpIsReady()`、`saveErpOrder()` は業務側で用意します。

処理回数が購読の `maxAttempts` に達した場合や、ハンドラーが `reject()` を返した場合、バックエンドは最終的な失敗として処理します。たとえば、メッセージをデッドレターキューに移します。失敗の理由はメッセージとともにデッドレターへ転送されることがあるため、例外のメッセージや拒否の理由に機密データを含めないでください。

`context.attempt` は 1 から始まります。サービスの終了時には `context.signal` が中止されます。中止後に例外を投げたり `retry()` を返したりすると、試行回数の上限に達していてもメッセージはすぐに再配信され、それによってデッドレターに移されることはありません。

## 配信のセマンティクス

### 少なくとも 1 回の配信と重複排除

送信と受信のどちらの方向も、配信は「少なくとも 1 回」です。

- Outbox は、ミドルウェアが受信を確認してから行を送信済みにします。確認後、送信済みにする前にプロセスがクラッシュすると、そのメッセージはもう一度送信されます。
- 確認応答が途中で失われると、ミドルウェアはメッセージを再配信します。

そのため、どのメッセージにも、業務イベントを識別し、再送のたびに変わらない固定の `messageId` が必要です。`order-placed:<注文 ID>` のようにイベントから導くか、イベントごとに UUID を 1 回だけ生成し、イベントとともに保存して使い回します。Outbox 経由で公開する場合、デフォルトの UUID は行とともに保存されるため、再送しても変わりません。トランザクションなしの `publish()` を `messageId` を指定せずに繰り返すと、そのたびに新しい ID になります。同じレコードの後からの変更は新しいイベントなので、新しい `messageId` を使います。

ハンドラーは、重複したメッセージを受け取っても問題がないようにする必要があります。結果がすでに反映されているかを自分で確認するか、購読で `inbox: true` を設定します。

- サービスは（購読、`messageId`）の記録とハンドラーの実行を 1 つのトランザクションで行い、ハンドラーは `context.transaction` を通じてデータベースに書き込みます。記録済みのメッセージは、ハンドラーを実行せずに確認されてスキップされます。
- ハンドラーが例外を投げたり、`retry()` や `reject()` を返したりすると、業務の書き込みは Inbox の記録とともにロールバックされます。
- Inbox がメッセージを覚えているのは `inboxRetention`（デフォルトは 7 日）の間だけで、保護されるのは `context.transaction` を通じて書き込んだデータだけです。外部 API の呼び出しやメールの送信などの外部への影響は、二重に実行されないよう業務側で防ぐ必要があります。

### メッセージの順序

同じ `key` のメッセージが公開順に処理されるのは、次の両方を満たす場合だけです。

- バックエンドが `orderedByKey` の機能を宣言している。
- 購読に `ordered: true` を設定している。

Outbox は 1 回の送信の中で、失敗したメッセージと同じ `key` を持つ後続のメッセージを待たせ、追い越させません。ただし、回をまたぐ再試行では順序が入れ替わることがあります。状態のスナップショットを送る場合は、メッセージにバージョンを含め、受信側で古いバージョンを捨てます。順番どおりに適用しなければならない差分のイベントには、`key` ごとの連番など、独自の順序の仕組みが必要です。

## バックエンドを設定する

### 論理名とバックエンドの対応付け

アプリ設定の `messageBroker` セクションでバックエンドを定義し、論理名を物理リソースに対応付けます。Default テンプレートは、`server/config/message-broker.ts` でプロセス内の `inMemory` バックエンドを使います。

```ts
defaults: () => ({
  default: 'memory',
  backends: { memory: { adapter: 'inMemory' } },
}),
```

本番環境では通常、実行時の設定で実際のミドルウェアに置き換えます。たとえば次のとおりです。

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection: # アカウント、ポート、TLS などはマルチインスタンスデプロイを参照
        host: rabbitmq.internal
        vhost: my-app-production
      publishers:
        orderEvents:
          exchange: orders.events
          routingKey: order.placed
      subscriptions:
        orderShipments:
          queue: orders.shipments
          maxAttempts: 5
          retryDelay: 10000
          concurrency: 4
```

名前は次の規則で対応付けられます。

- 論理名は、`publishers` または `subscriptions` でそれを宣言したバックエンドに対応付けられます。宣言されていない名前は、`default` で指定したバックエンドを使います。
- 宣言されていない名前を受け付けるのは、暗黙の対応付けを許可するバックエンドだけです。`inMemory` は許可し、本番用のバックエンドは許可しません。
- 同じ名前を 2 つのバックエンドで宣言するとエラーになります。

ミドルウェアを切り替えるときは、このセクションだけを変更し、業務コードは変わりません。接続オプションと物理名は、それぞれのバックエンドの実装が定義します。RabbitMQ の設定全体は、[マルチインスタンスデプロイ](../../deployment/multi-instance-deployment.md#message-brokerrabbitmq-でインスタンス間と外部システムにメッセージを届ける)を参照してください。

### 購読の共通オプション

バックエンドが定義する物理名のほかに、どの購読の対応付けも次のオプションを受け付けます。

| オプション | デフォルト | 説明 |
| --- | --- | --- |
| `maxAttempts` | バックエンドのデフォルト。なければ `3` | メッセージごとの最大処理回数。初回を含む |
| `retryDelay` | `0` | 失敗したメッセージを再配信するまでの待ち時間（ミリ秒） |
| `concurrency` | `1` | 各インスタンスが同時に処理するメッセージ数 |
| `ordered` | `false` | `key` ごとに順序を保つかどうか |

### 開発用の inMemory バックエンド

`inMemory` は現在のプロセス内だけでメッセージを届け、インスタンス間では何も共有しません。プロセスが終了すると、Outbox がすでに引き渡して送信済みにしたものも含め、すべてのメッセージが失われます。開発やテストには向いていますが、本番環境やマルチインスタンスデプロイには向いていません。

`inMemory` はトピックでメッセージを整理します。

- `publishers.<名前>.topic` と `subscriptions.<名前>.topic` で対応付けのトピックを指定します。省略すると論理名と同じになります。
- 同じトピックのすべての購読が、そのトピックに公開されたすべてのメッセージを受け取ります。
- `topics` のリストを指定すると、すべての対応付けのトピックがそのリストに含まれている必要があります。

たとえば、`orderEvents` が公開するメッセージを 2 つの購読の両方で受け取るには次のようにします。

```ts
defaults: () => ({
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents' },
      },
    },
  },
}),
```

### バックエンドの機能とリソースの確認

各バックエンドは、対応する機能を宣言します。設定や呼び出しがバックエンドの対応しない機能を必要とする場合、サービスは機能を落として黙って動くのではなく、それを拒否します。

| 機能 | 必要とする設定や呼び出し | 確認のタイミング |
| --- | --- | --- |
| `perMessageAck` | `concurrency` が 1 より大きい | セットアップ時 |
| `delayedRetry` | `retryDelay` が 0 より大きい | セットアップ時 |
| `delayedRetry` | ハンドラーが `retry({ delay })` を返す | 呼び出し時。対応しなければ最終的な失敗 |
| `orderedByKey` | `ordered: true` | セットアップ時 |
| `deadLetter` | 最終的な失敗の処理 | セットアップ時 |

`inMemory` は 4 つの機能すべてに対応しています。`inbox: true` の購読には登録済みの Inbox が、トランザクション付きの `publish()` には登録済みの Outbox が必要で、これらも確認されます。

アプリはエクスチェンジ、キュー、トピック、コンシューマーグループを作成しません。これらは運用担当者が作成し、他のシステムもその名前と設定に依存します。セットアップ時に、各バックエンドは設定で参照しているリソースが存在するかを確認します。不足があると起動は失敗し、不足している各リソースとそれを使う論理名を 1 つのエラーにまとめて示します。たとえば次のとおりです。

```text
Message broker backend "rabbit" is missing exchange "shop.orders" (publisher "orderEvents")
```

セットアップ後に初めて使われる名前は、最初の呼び出しで対応付けと確認が行われます。トランザクション付きの公開でも同じです。これにより、ミドルウェアがルーティングできないメッセージは Outbox に滞留せず、呼び出し元がすぐに失敗します。確認に失敗しても次の呼び出しで再確認されるため、運用担当者が後からリソースを作成すれば、再起動せずに反映されます。

`describe()` は、デフォルトのバックエンド、各バックエンドのアダプターと機能、インスタンス間で共有されるかどうか、使用中の論理名とそのバックエンド、Outbox と Inbox が登録されているかどうかを返します。ステータスページはこれを使って設定の問題を知らせることができます。

## Outbox と Inbox

`@nocobase/app-plugin-message-broker` は、デフォルトのデータベース接続に `messageBrokerOutbox` と `messageBrokerInbox` の 2 つのテーブルを作成し、Outbox の送信処理を実行します。自身はバックエンドを提供せず、どのバックエンドとも組み合わせられます。ミドルウェアのバックエンドを登録するときも、このプラグインは削除しないでください。

### Outbox がメッセージを送信する仕組み

- トランザクション付きの公開は、業務トランザクションに書き込みを 1 回追加します。コミット後、現在のインスタンスがすぐに送信します。さらに、各インスタンスが `pollInterval` ごとに確認し、クラッシュしたインスタンスや処理中のインスタンスが残したメッセージを送信します。
- 1 回の処理で期限の来た行を最大 100 件読み込んで公開し、ミドルウェアが確認した行を送信済みにします。確認されなかった行は、2 秒から始めて倍々に、最長 5 分の間隔で、回数の制限なく再試行されます。業務データはすでにコミットされているため、メッセージが捨てられることはありません。行の `attempts` と `lastError` で、試行回数と直近の失敗の理由がわかります。
- アイドル時の 1 回の処理は、インデックスを使うクエリを 1 回実行するだけで、ロックは取りません。期限の来た行がある場合、インスタンスは並行制御のロック `message-broker:outbox` を取得してから読み込みと送信を行うため、同じ行を同時に送信するのは 1 つのインスタンスだけです。マルチインスタンスデプロイでは、Redis などの共有の並行制御バックエンドが必要です。プロセス内のロックでは各インスタンスが別々に送信するため、受信側は `messageId` による重複排除に頼るしかありません。
- Outbox に保存するメッセージ本文は、どのデータベースでも 64 KB までです。大きなデータは、レコード ID やファイルの URL などの参照を公開します。

### 保持期間の設定

送信済みの Outbox の行と Inbox の行は定期的に削除されます。削除は各インスタンスで 1 時間に最大 1 回で、同じ並行制御のロックを使います。保持期間は `messageBrokerOutbox` セクションでミリ秒単位で設定し、どのフィールドも省略できます。

```yaml
messageBrokerOutbox:
  pollInterval: 5000
  outboxRetention: 86400000
  inboxRetention: 604800000
```

| フィールド | デフォルト | 説明 |
| --- | --- | --- |
| `pollInterval` | `5000`（5 秒） | 各インスタンスが送信待ちのメッセージを確認する間隔 |
| `outboxRetention` | `86400000`（1 日） | 送信済みの行を調査用に残しておく期間。`0` にすると次の削除で消える |
| `inboxRetention` | `604800000`（7 日） | 処理済みのメッセージを覚えておく期間。再配信を見分けられる範囲になる |

`inboxRetention` は、ミドルウェアが同じメッセージを再配信しうる期間より長くしてください。保持期間を過ぎて届いた重複は、ハンドラーを再び実行します。

## RabbitMQ などのメッセージミドルウェアに接続する

本番環境やマルチインスタンスデプロイでは、`inMemory` をインスタンス間で共有されるミドルウェアに置き換える必要があります。現在提供されている本番用のバックエンドは、商用プラグイン `@nocobase/app-plugin-message-broker-rabbitmq` です。

- アプリに RabbitMQ プラグインを登録し、`@nocobase/app-plugin-message-broker` は残します。トランザクション内の公開と Inbox による重複排除は、引き続きこちらが提供します。
- `messageBroker` に `rabbitmq` バックエンドを追加します。パブリッシャーはエクスチェンジとルーティングキーに、購読はキューに、失敗時の再試行とデッドレターはそれぞれ再試行キューとデッドレターキューに対応します。
- エクスチェンジ、キュー、バインディング、デッドレターの設定は RabbitMQ の管理者が事前に作成し、アプリのアカウントに必要な権限を付与します。
- マルチインスタンスデプロイでは、並行制御も Redis バックエンドに切り替え、複数のインスタンスが Outbox の同じメッセージを重複して送信しないようにします。

外部システムからメッセージを受け取るには、外部システムが公開するキューに購読を対応付けます。外部システムも、同じミドルウェアを通じてアプリが公開したメッセージを読み取れます。メッセージ本文が JSON でない場合は、購読に `rawCodec` または独自のコーデックを指定します。

プラグインの登録、RabbitMQ の設定、リソースの一覧、アカウントの権限については、[マルチインスタンスデプロイ](../../deployment/multi-instance-deployment.md#message-brokerrabbitmq-でインスタンス間と外部システムにメッセージを届ける)を参照してください。他のミドルウェアには新しいバックエンドの実装が必要です。実装方法は下のインターフェースの説明にあります。

## インターフェースと実装

- [Message broker API, semantics and backend contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/libs/message-broker/README.md)
- [Outbox, inbox and relay](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/plugins/app-plugin-message-broker/README.md)
- [Host service contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/app/app-server/src/message-broker/token.ts)
- [Example plugin: orders, shipments and payments](https://github.com/nocobase/nocobase/tree/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/examples/app-plugin-message-broker-example)
