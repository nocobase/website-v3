---
title: バックグラウンドジョブ、メッセージキュー、Worker スレッド
metaDescription: "@nocobase/jobs、@nocobase/queue、@nocobase/message-broker、@nocobase/worker-thread のバックグラウンドジョブ、定期スケジュール、タスクキュー、トランザクション Outbox と Inbox、Worker スレッドを解説します。"
---

NocoBase 3 は、HTTP リクエストの外で動作する処理のために 4 つのパッケージを提供します。バックグラウンドジョブと定期スケジュールの `@nocobase/jobs`、チャネルや遅延、優先度、レート制限を備えたタスクキューの `@nocobase/queue`、独立した購読や外部システム向けにトランザクション整合な Outbox と Inbox を提供する `@nocobase/message-broker`、CPU 負荷の高い処理を Node.js の Worker スレッドに逃がす `@nocobase/worker-thread` です。

## バックグラウンドジョブ、タスクキュー、メッセージキューの選び方

バックグラウンドジョブ、タスクキュー、メッセージキューは、いずれもリクエストの外でコードを実行し、失敗すると再試行します。違いは、誰が処理するかと、何を保証するかです。

| 必要なこと | バックグラウンドジョブ（`@nocobase/jobs`） | タスクキュー（`@nocobase/queue`） | メッセージキュー（`@nocobase/message-broker`） |
| --- | --- | --- | --- |
| 主な用途 | バックグラウンドの作業を実行する | このアプリの作業をキューに入れ、実行のしかたを制御する | 互いに独立した購読にメッセージを届け、業務トランザクションと整合させる |
| 業務トランザクションのコミット後にだけ送る | できない | できない | `publish(message, { transaction })` が同じトランザクションで Outbox に書き込む |
| 1 つのメッセージを複数で処理する | できない。1 回の投入で 1 つのジョブクラスを実行する | キューのすべてのハンドラーが同じジョブを処理し、すべて成功して完了する。再試行ではすべてをやり直す | 購読ごとに確認、再試行、デッドレターを個別に行う |
| 重複排除 | なし。投入のたびに新しいジョブになる | 同じジョブ ID が残っている間は追加されない。履歴から消えると再び追加できる | Inbox がハンドラーのトランザクション内で（購読、`messageId`）を記録する |
| 遅延、優先度、レート制限、キャンセル | できない | できる | 遅延付きの再試行のみ |
| 物理名とメッセージ形式 | 自動で決まる | 自動で決まる。独自の形式に包んだ JSON | 論理名ごとに、ミドルウェアのリソースに合わせて設定する。本文はバイト列で、ヘッダーを伴う |

次の場合はメッセージキューを使います。業務データのコミット後にだけイベントを送る必要がある。ハンドラーによるデータベースへの書き込みを、メッセージごとに 1 回だけ反映させる必要がある。複数の購読がそれぞれすべてのメッセージを受け取る必要がある。メッセージを他のシステムが生成または処理する。リクエストの外で作業を 1 つ実行するだけならバックグラウンドジョブを、遅延、優先度、レート制限、キャンセルが必要ならタスクキューを使います。外部システムが関わるかどうかは、選ぶ基準になりません。

購読のハンドラーからバックグラウンドジョブやタスクキューに投入する場合、その投入と Inbox のトランザクションはアトミックではありません。トランザクション内で投入すると再試行で再び投入されることがあり、コミット後に投入するとクラッシュで引き渡しが失われることがあります。タスクキューへの投入は、メッセージから導いた固定のジョブ ID で重複を防げます。バックグラウンドジョブの `addJob()` は ID を受け取らないため、ジョブが書き込む結果の側で重複を防ぎます。たとえば、書き込むデータに一意制約を付けます。

## バックグラウンドジョブ

HTTP リクエストより長く続くべき作業には `@nocobase/jobs` を使います。`@nocobase/app-server/jobs` から `jobExecutorServiceToken` を解決し、プラグインや業務領域の範囲を持つエグゼキューターを取得します。

### ジョブを定義して投入する

タスクはサーバーのディレクトリに置きます。たとえば `server/jobs/count-orders-job.ts` です。

```ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export class CountOrdersJob extends Job<{ orderIds: string[] }> {
  static readonly jobName: string = 'orders.count';

  async execute(context: JobExecutionContext): Promise<void> {
    context.signal.throwIfAborted();
    for (let index = 0; index < this.payload.orderIds.length; index += 1) {
      context.signal.throwIfAborted();
      await context.reportProgress(
        ((index + 1) / this.payload.orderIds.length) * 100,
      );
    }
  }
}
```

ペイロードは永続化される JSON の値で、試行のたびに新しいインスタンスが作られます。接続、コンテナ、関数、`Date`、`bigint`、`undefined` ではなく、レコードの ID と必要なパラメーターを渡します。日付は ISO 文字列で表します。

アプリまたはプラグインのホストの `app.container` を起動のコードに渡し、公開のトークンで共有のサービスを解決します。

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { CountOrdersJob } from './count-orders-job.js';

export async function startOrderJobs(container: ServiceResolver) {
  const service = container.resolve(jobExecutorServiceToken);
  const executor = service.getJobExecutor('@example/orders');
  executor.registerJob(CountOrdersJob);
  await executor.setup();
  const receipt = await executor.addJob(
    new CountOrdersJob({ orderIds: ['order-1', 'order-2'] }),
  );
  return { executor, receipt };
}
```

すべてのコンシューマーのプロセスは、`setup()` の前にタスクのクラスを登録します。投入側で登録しても、リモートのワーカーには登録されません。投入だけを行うプロセスでは `setup({ consume: false })` を呼び出せます。アプリでは、Provider の起動時にエグゼキューターを初期化し、ルートや業務サービスから投入し、後片付けで `shutdown()` を待ちます。

受付記録は受け付けたことを示すだけで、完了したことは示しません。アプリの名前空間、エグゼキューターのスコープ、固定の `jobName` が、永続化された作業を識別します。保留中のタスクがまだそれに依存している間は、名前を変えないでください。

### 役割、ストレージ、失敗、終了

アプリは jobs の設定とアダプターを提供します。プラグインは固定のパッケージのスコープを使い、自分のジョブを登録します。この例では、流れを示すために初期化と 1 回の投入をまとめています。実際の組み込みでは、エグゼキューターを保持し、業務上のイベントが起きたときに投入します。プラグインが閉じるのは自分のエグゼキューターで、共有のホストの Jobs サービスではありません。

ジョブの投入は、業務のデータベースのトランザクションと自動でアトミックになるわけではありません。失ってはならない作業には、永続的な保留中のレコードやアウトボックスと、冪等な消費が必要です。[バックグラウンドタスクとキュー](../app/server/background-tasks-and-queues.md) と、プラグインの Provider の完全な例である [バックグラウンドジョブと国際化](../plugins/server/background-jobs-and-i18n.md) を参照してください。

メモリは開発に向いており、分散したコンシューマーには Redis を使います。メモリでは、プロセスがクラッシュしたあとの復旧は保証できません。Redis の永続性も、永続化と追い出しの設定に依存します。

再試行によって業務操作が繰り返されることがあるため、外部の呼び出しとデータベースへの書き込みは冪等にしてください。`reportProgress()` は進捗を報告するもので、業務の完了を正式に示すものではありません。ローカルのイベントは永続的なタスクの履歴ではありません。中止の `signal` を確認し、依存するリソースが閉じる前に後片付けを終えてください。CPU を多く使う計算はメインスレッドをブロックするため、下の Worker スレッドのセクションに従ってオフロードできます。

## 定期ジョブ

`ScheduleExecutor` は、Cron または一定の間隔で作業を起動します。コードで定義する片付け、集計、同期に使います。運用担当者がタスクの一覧、有効と無効の切り替え、実行記録を必要とする場合は、定期タスクプラグインを使います。

### スケジュール宣言と時刻の設定

`jobExecutorServiceToken` を解決し、Provider からこの起動の関数を呼び出します。

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

export async function startOrderSchedule(
  container: ServiceResolver,
  runDigest: (signal: AbortSignal) => Promise<void>,
) {
  const service = container.resolve(jobExecutorServiceToken);
  const executor = service.getScheduleExecutor('@example/orders');
  await executor.addJob({
    name: 'daily-digest',
    payload: {},
    options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
    execute: async ({ signal }) => runDigest(signal),
  });
  await executor.setup();
  return executor;
}
```

`runDigest` は呼び出し側が提供する業務の関数です。消費が始まるときにハンドラーが存在するよう、`setup()` の前にルールを登録します。固定の名前で既存のルールが更新されます。名前を変えても、古いルールは削除されません。

| 設定 | 意味 |
| --- | --- |
| `cron` | 5 つまたは 6 つのフィールドの Cron 式 |
| `every` | ミリ秒単位の間隔。`cron` とは同時に使えない |
| `tz` | Cron のタイムゾーン。既定は UTC |
| `startDate` / `endDate` | スケジュールの範囲 |
| `limit` | 起動の最大回数 |
| `immediately` | Cron での最初の即時実行。開始時刻の設定に従う |

業務のタイムゾーンは明示的に宣言してください。スケジュールはリアルタイムの保証ではありません。負荷、停止時間、再試行が実際の実行に影響します。明示的な業務上の時間枠を持つ、繰り返し可能なジョブを優先してください。

### 更新と終了

`addJob()` は固定の名前でルールを作成または更新します。定義が変わらなければ、スケジュールはそのまま保たれます。変更したルールでは、今後の起動が再スケジュールされ、起動の回数の上限もやり直されることがあるため、ルールの移行は明示的に計画してください。

アプリの停止時には `shutdown()` を呼び出し、永続化されたルールは残ります。`removeJob()` は業務操作としてルールを削除するもので、プロセスの終了のたびに実行すべきではありません。並行性、再試行、保持は、ホストの jobs の設定で設定します。

ハンドラーはキャンセルを確認し、冪等であるべきです。ローカルのイベントは、全体の履歴を提供しません。履歴、権限、管理ページにはプラグインを使います。

## タスクキュー

`@nocobase/queue` は、メッセージの生成と消費を提供します。ほとんどのバックグラウンドの作業は `@nocobase/jobs` から始めます。チャネル、遅延、優先度、バッチ、レート制限が必要な場合に、タスクキューを直接使います。

### ホストのサービスとチャネル

`@nocobase/app-server/queue` から `queueServiceToken` を解決し、接続とライフサイクルを共有します。`producer(name)` と `consumer(name)` は同じキューを指し、チャネルはメッセージの目的を区別します。

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

export function consumeOrderRefresh(
  container: ServiceResolver,
  refresh: (message: unknown, signal: AbortSignal) => Promise<void>,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.consumer('orders').consume(
    withChannel('refresh', async (_channel, message, signal) => {
      await refresh(message, signal);
    }),
  );
}

export async function requestOrderRefresh(container: ServiceResolver, orderId: string) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('refresh', { orderId });
}
```

業務の層は、ペイロードの検証を含む `refresh` を提供します。コンシューマーは Provider の `boot()` で登録し、ホストの Queue の Provider が `start()` で消費を始めます。公開は起動が完了してから行います。`consume()` が返す登録解除の関数を保持し、業務の依存関係を解放する前にそれを待ちます。

アプリとプラグインは、どちらのヘルパーにも `app.container` を渡せます。キューの名前は業務モジュールやプラグインが所有するものを使い、投入側とコンシューマーで同じ慣習を使います。アプリが接続、アダプター、名前空間を設定します。プラグインは自分のコンシューマーの登録を解除し、共有のホストの Queue サービスは止めません。

ジョブのクラス、進捗、定期的なルールには Jobs を使います。ページの購読には [リアルタイム通信と WebSocket](realtime-and-websocket.md) を使います。キューはメッセージをワーカーに割り当てるもので、接続しているすべてのページにブロードキャストはしません。

### 配信の動作、設定、永続性

1 つのプロセスで登録したハンドラーは、そのプロセスが受け取ったメッセージに対して並行して実行されます。どれか 1 つが失敗するとメッセージ全体が再試行され、すでに成功したハンドラーも繰り返されることがあります。異なるプロセスはメッセージを奪い合い、配信はブロードキャストではありません。

`withChannel()` はチャネルで絞り込むだけで、ペイロードは検証しません。`publish()` の受付記録は受け付けたことを示すだけで、完了は示しません。独自の Job ID による重複の排除は、ジョブがキューに残っている間だけ有効で、永久ではありません。必要な場合は、業務上の冪等性キーを保持してください。

キューのアダプターの名前は `inMemory` と `redis` で、jobs のアダプターの `memory` とは異なります。設定は、既定値、接続、名前空間、並行性、再試行、バックオフ、レート制限を扱います。キューは最初に解決されたときに設定に結び付けられ、以降の呼び出し側が同じキューを別の設定で解釈し直すことはできません。

メモリはローカルの開発に向いています。正常な終了時に状態を保存しても、突然の終了後の復旧は保証されません。Redis には、適切な永続化とリソースの上限が必要です。バッチの入力は投入の前に確認されますが、ネットワークやサーバーの障害で、バッチの一部だけが投入されることもあります。

キャンセルのシグナルを確認してください。ハンドラーから自分自身の登録解除を待たないでください。自分自身の完了を待つことになりかねません。CPU を多く使うハンドラーは Worker スレッドで実行できます。業務の正式な結果を保存し、繰り返しの配信と復旧が安全になるようにします。

## メッセージキュー

`@nocobase/message-broker` は、アプリ内、アプリ間、アプリと外部システムの間でメッセージを公開し受信します。業務コードはパブリッシャーと購読の論理名だけを使い、どのミドルウェアでメッセージを運ぶか、どのエクスチェンジやキューに対応させるかはアプリの設定で決めます。Default テンプレートには、ホストのメッセージブローカーサービスと、Outbox と Inbox を提供する `@nocobase/app-plugin-message-broker` が登録済みです。

### メッセージの公開と購読

以下の例では注文を扱います。注文を作成すると「注文作成」イベントを公開し、出荷の購読がそれを受け取って出荷データを作成します。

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

| フィールド | 説明 |
| --- | --- |
| `body` | メッセージ本文。コーデックでバイト列に変換される |
| `messageId` | 1 つの業務イベントを識別し、再配信されても変わらない。省略するとランダムな UUID |
| `key` | パーティションキーまたは順序キー |
| `type` | メッセージの種類。たとえば `order.placed` |
| `headers` | メッセージヘッダー。値は文字列でなければならない |
| `contentType` | コーデックが設定するコンテンツタイプを上書きする |
| `correlationId`、`replyTo` | そのまま運ばれる。リクエストとリプライが必要な場合は業務側で実装する |
| `timestamp` | 省略すると公開時刻 |

デフォルトは `jsonCodec` です。`Buffer` をそのまま送るには `rawCodec` を使います。`contentType`、`encode()`、`decode()` を持つオブジェクトを渡すこともできます。コーデックは `publisher(name, { codec })` または `subscription(name, { codec })` で指定します。

購読の `schema` には、zod など [Standard Schema](https://standardschema.dev) に対応する任意のバリデーターを指定できます。デコードや検証に失敗したメッセージはハンドラーに渡らず、再試行もされず、そのまま最終的な失敗として扱われます。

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

### 配信のセマンティクスとメッセージの順序

送信と受信のどちらの方向も、配信は「少なくとも 1 回」です。

- Outbox は、ミドルウェアが受信を確認してから行を送信済みにします。確認後、送信済みにする前にプロセスがクラッシュすると、そのメッセージはもう一度送信されます。
- 確認応答が途中で失われると、ミドルウェアはメッセージを再配信します。

そのため、どのメッセージにも、業務イベントを識別し、再送のたびに変わらない固定の `messageId` が必要です。`order-placed:<注文 ID>` のようにイベントから導くか、イベントごとに UUID を 1 回だけ生成し、イベントとともに保存して使い回します。Outbox 経由で公開する場合、デフォルトの UUID は行とともに保存されるため、再送しても変わりません。トランザクションなしの `publish()` を `messageId` を指定せずに繰り返すと、そのたびに新しい ID になります。同じレコードの後からの変更は新しいイベントなので、新しい `messageId` を使います。

ハンドラーは、重複したメッセージを受け取っても問題がないようにする必要があります。結果がすでに反映されているかを自分で確認するか、購読で `inbox: true` を設定します。

- サービスは（購読、`messageId`）の記録とハンドラーの実行を 1 つのトランザクションで行い、ハンドラーは `context.transaction` を通じてデータベースに書き込みます。記録済みのメッセージは、ハンドラーを実行せずに確認されてスキップされます。
- ハンドラーが例外を投げたり、`retry()` や `reject()` を返したりすると、業務の書き込みは Inbox の記録とともにロールバックされます。
- Inbox がメッセージを覚えているのは `inboxRetention`（デフォルトは 7 日）の間だけで、保護されるのは `context.transaction` を通じて書き込んだデータだけです。外部 API の呼び出しやメールの送信などの外部への影響は、二重に実行されないよう業務側で防ぐ必要があります。

同じ `key` のメッセージが公開順に処理されるのは、次の両方を満たす場合だけです。

- バックエンドが `orderedByKey` の機能を宣言している。
- 購読に `ordered: true` を設定している。

Outbox は 1 回の送信の中で、失敗したメッセージと同じ `key` を持つ後続のメッセージを待たせ、追い越させません。ただし、回をまたぐ再試行では順序が入れ替わることがあります。状態のスナップショットを送る場合は、メッセージにバージョンを含め、受信側で古いバージョンを捨てます。順番どおりに適用しなければならない差分のイベントには、`key` ごとの連番など、独自の順序の仕組みが必要です。

### バックエンド設定、機能、リソースの確認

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
      connection: # アカウント、ポート、TLS などはクラスター対応を参照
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

ミドルウェアを切り替えるときは、このセクションだけを変更し、業務コードは変わりません。接続オプションと物理名は、それぞれのバックエンドの実装が定義します。RabbitMQ の設定全体は、[クラスター対応](../app/engineering/cluster-adaptation.md) を参照してください。

バックエンドが定義する物理名のほかに、どの購読の対応付けも次のオプションを受け付けます。

| オプション | デフォルト | 説明 |
| --- | --- | --- |
| `maxAttempts` | バックエンドのデフォルト。なければ `3` | メッセージごとの最大処理回数。初回を含む |
| `retryDelay` | `0` | 失敗したメッセージを再配信するまでの待ち時間（ミリ秒） |
| `concurrency` | `1` | 各インスタンスが同時に処理するメッセージ数 |
| `ordered` | `false` | `key` ごとに順序を保つかどうか |

`inMemory` は現在のプロセス内だけでメッセージを届け、インスタンス間では何も共有しません。プロセスが終了すると、Outbox がすでに引き渡して送信済みにしたものも含め、すべてのメッセージが失われます。開発やテストには向いていますが、本番環境やマルチインスタンスデプロイには向いていません。`inMemory` はトピックでメッセージを整理します。`publishers.<名前>.topic` と `subscriptions.<名前>.topic` で対応付けのトピックを指定し（省略すると論理名）、同じトピックのすべての購読が公開されたすべてのメッセージを受け取ります。`topics` のリストを指定すると、すべての対応付けのトピックがそのリストに含まれている必要があります。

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

### Outbox、Inbox、RabbitMQ の統合

`@nocobase/app-plugin-message-broker` は、デフォルトのデータベース接続に `messageBrokerOutbox` と `messageBrokerInbox` の 2 つのテーブルを作成し、Outbox の送信処理を実行します。自身はバックエンドを提供せず、どのバックエンドとも組み合わせられます。ミドルウェアのバックエンドを登録するときも、このプラグインは削除しないでください。

Outbox がメッセージを送信する仕組みは次のとおりです。

- トランザクション付きの公開は、業務トランザクションに書き込みを 1 回追加します。コミット後、現在のインスタンスがすぐに送信します。さらに、各インスタンスが `pollInterval` ごとに確認し、クラッシュしたインスタンスや処理中のインスタンスが残したメッセージを送信します。
- 1 回の処理で期限の来た行を最大 100 件読み込んで公開し、ミドルウェアが確認した行を送信済みにします。確認されなかった行は、2 秒から始めて倍々に、最長 5 分の間隔で、回数の制限なく再試行されます。業務データはすでにコミットされているため、メッセージが捨てられることはありません。行の `attempts` と `lastError` で、試行回数と直近の失敗の理由がわかります。
- アイドル時の 1 回の処理は、インデックスを使うクエリを 1 回実行するだけで、ロックは取りません。期限の来た行がある場合、インスタンスは並行制御のロック `message-broker:outbox` を取得してから読み込みと送信を行うため、同じ行を同時に送信するのは 1 つのインスタンスだけです。マルチインスタンスデプロイでは、Redis などの共有の並行制御バックエンドが必要です。プロセス内のロックでは各インスタンスが別々に送信するため、受信側は `messageId` による重複排除に頼るしかありません。
- Outbox に保存するメッセージ本文は、どのデータベースでも 64 KB までです。大きなデータは、レコード ID やファイルの URL などの参照を公開します。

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

本番環境やマルチインスタンスデプロイでは、`inMemory` をインスタンス間で共有されるミドルウェアに置き換える必要があります。現在提供されている本番用のバックエンドは、商用プラグイン `@nocobase/app-plugin-message-broker-rabbitmq` です。

- アプリに RabbitMQ プラグインを登録し、`@nocobase/app-plugin-message-broker` は残します。トランザクション内の公開と Inbox による重複排除は、引き続きこちらが提供します。
- `messageBroker` に `rabbitmq` バックエンドを追加します。パブリッシャーはエクスチェンジとルーティングキーに、購読はキューに、失敗時の再試行とデッドレターはそれぞれ再試行キューとデッドレターキューに対応します。
- エクスチェンジ、キュー、バインディング、デッドレターの設定は RabbitMQ の管理者が事前に作成し、アプリのアカウントに必要な権限を付与します。
- マルチインスタンスデプロイでは、並行制御も Redis バックエンドに切り替え、複数のインスタンスが Outbox の同じメッセージを重複して送信しないようにします。

外部システムからメッセージを受け取るには、外部システムが公開するキューに購読を対応付けます。外部システムも、同じミドルウェアを通じてアプリが公開したメッセージを読み取れます。メッセージ本文が JSON でない場合は、購読に `rawCodec` または独自のコーデックを指定します。プラグインの登録、RabbitMQ の設定、リソースの一覧、アカウントの権限については、[クラスター対応](../app/engineering/cluster-adaptation.md) を参照してください。

## Worker スレッド

バックグラウンドジョブとタスクキューのハンドラーは、既定ではメインスレッドで実行されます。ハンドラーの中で長い同期処理を行うとイベントループがブロックされ、処理が終わるまでアプリは他のリクエストに応答できません。`@nocobase/jobs` と `@nocobase/queue` はどちらも `createWorker` を提供しており、こうした処理を Node.js の Worker スレッドで実行できます。投入、再試行、終了の流れはそのまま使えます。どちらも `@nocobase/worker-thread` を基盤としており、Node.js 24 以降が必要です。

### Worker スレッドを使う場面

ファイルの圧縮や生成、大量のレコードの集計、大きな文書の解析など、CPU を多く使う処理に向いています。データベース、HTTP、ファイルの読み書きを待つ時間が中心の処理はイベントループをブロックしないため、メインスレッドのままで構いません。

実行のたび（バックグラウンドジョブの試行ごと、定期ジョブの起動ごと、キューのメッセージの処理と再試行ごと）に新しい Worker スレッドが起動し、実行が終わるとスレッドは終了します。スレッドプールはありません。Worker スレッドの起動には一定のコストがかかるため、ごく短い処理を Worker スレッドに移す意味はありません。

Worker スレッドはキューの仕組みを変えません。並行性、再試行、永続化、復旧は引き続きエグゼキューターまたはキューとそのバックエンドが担い、2 つ目のキューや追加の再試行は生じません。同時に動く Worker スレッドの数は、同時に進行している実行の数と同じです。

- バックグラウンドジョブでは、エグゼキューターの `concurrency` が、そのエグゼキューターが動かす Worker スレッドの数も制限します。
- タスクキューでは、1 つのメッセージに一致する Worker ハンドラーがそれぞれ 1 つの Worker スレッドを使います。`concurrency` が 4 で、一致する Worker ハンドラーが 2 つある場合、最大 8 つの Worker スレッドが同時に動きます。

### バックグラウンドジョブと定期ジョブで使う

以下の例では、注文のエクスポートファイルを Brotli で圧縮します。`brotliCompressSync` は CPU を多く使う同期処理で、メインスレッドで実行するとリクエストをブロックしますが、Worker スレッドで実行すればブロックしません。

Worker ジョブはそれぞれ専用のモジュールに置き、宣言用の型を `@nocobase/jobs/worker` からインポートします。通常のジョブは `Job` ではなく `WorkerJob<TPayload>` を継承します。

```ts
// server/order-exports/compress.worker.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export interface CompressExportInput {
  readonly filePath: string;
}

export default class CompressExportJob extends WorkerJob<CompressExportInput> {
  static readonly jobName = 'orders.compress-export';

  override async execute({
    signal,
    reportProgress,
  }: JobExecutionContext): Promise<void> {
    const contents = await readFile(this.payload.filePath, { signal });
    signal.throwIfAborted();
    // 同期の圧縮は Worker スレッドで実行され、メインスレッドをブロックしない
    const compressed = brotliCompressSync(contents);
    await writeFile(`${this.payload.filePath}.br`, compressed, { signal });
    await reportProgress(100);
  }
}
```

クラスは自分の `static readonly jobName` を宣言する必要があり、規則は通常のジョブと同じです。`execute` は通常の `JobExecutionContext` を受け取るため、`signal`、`jobId`、`attempt` を読み取り、`reportProgress` で進捗を報告できます。Worker スレッドでは `node:fs` や `node:zlib` などの Node.js モジュールを直接使えますが、アプリのサービスコンテナやデータベース接続にはアクセスできません。業務データが必要な場合は、下の RPC の手順を使います。`WorkerJob` は `Job` ではないため、直接登録することはできません。先に `createWorker` で変換します。

定期ジョブは引き続き `name`、`options`、`payload` を持つオブジェクトで、型は `WorkerScheduleJob<TPayload>` で指定します。

```ts
// server/order-exports/compress.schedule.worker.ts
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerScheduleJob } from '@nocobase/jobs/worker';

const schedule: WorkerScheduleJob<{ directory: string }> = {
  name: 'nightly-export-compression',
  options: { cron: '0 2 * * *', tz: 'Asia/Shanghai' },
  payload: { directory: '/data/order-exports' },
  async execute({ signal }) {
    const names = await readdir(this.payload.directory);
    const pending = names.filter(
      (name) => name.endsWith('.csv') && !names.includes(`${name}.br`),
    );
    for (const name of pending) {
      signal.throwIfAborted();
      const filePath = join(this.payload.directory, name);
      const contents = await readFile(filePath, { signal });
      await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
    }
  },
};

export default schedule;
```

起動時、`execute` の `this` は宣言したオブジェクトを指すため、`this.payload` を読み取れます。コンテキストは通常の `ScheduleExecutionContext` で、進捗と試行回数はありません。例のディレクトリは説明用です。実際にはアプリで設定したストレージのディレクトリを使ってください。

ホストの `jobExecutorServiceToken` からサービスを取得し、Worker モジュールのファイル URL とエクスポートの型を `createWorker` に渡します。

```ts
// server/order-exports/start.ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressSchedule from './compress.schedule.worker.js';
import type CompressExportWorker from './compress.worker.js';

export async function startExportCompression(container: ServiceResolver) {
  const jobs = container.resolve(jobExecutorServiceToken);

  const CompressExportJob = await jobs.createWorker<
    typeof CompressExportWorker
  >(new URL('./compress.worker.js', import.meta.url));
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(CompressExportJob);
  await executor.setup();

  const schedule = await jobs.createWorker<typeof compressSchedule>(
    new URL('./compress.schedule.worker.js', import.meta.url),
  );
  const scheduler = jobs.getScheduleExecutor('@example/orders');
  await scheduler.addJob(schedule);
  await scheduler.setup();

  return {
    executor,
    scheduler,
    compress: (filePath: string) =>
      executor.addJob(new CompressExportJob({ filePath })),
  };
}
```

`createWorker` はメインスレッドでモジュールをインポートし、エクスポートを確認して `jobName`、または定期ジョブの `name`、`options`、`payload` を読み取ります。`execute` は実行せず、Worker スレッドも起動しません。ペイロードの型はエクスポートから推論されるため、投入時に改めて宣言する必要はありません。

- 通常のジョブは `Job` を継承するクラスになります。`registerJob` と `addJob` の両方で同じクラスを使ってください。`createWorker` を呼ぶたびに新しいクラスが返され、エグゼキューターは登録済みの名前で 2 つ目のクラスを拒否するため、一度だけ作成して保持します。
- 定期ジョブは通常の `ScheduleJob` オブジェクトになり、`ScheduleExecutor.addJob` に渡します。ルールの比較と更新は他の定期ジョブと同じです。
- URL は実行時に実際に読み込まれるファイルを指します。TypeScript のビルド後は、出力された `.js` ファイルを指定します。
- 名前付きエクスポートを使う場合は `exportName` で選びます。既定は `default` です。

他のバックグラウンドジョブと同じく、Provider の `start()` で起動の関数を呼んでエグゼキューターを保持し、業務コードでは保持したクラスで投入し、`shutdown()` でエグゼキューターを終了します。

### タスクキューで使う

消費関数は専用のモジュールに置き、デフォルトエクスポートにします。引数は通常の消費ハンドラーと同じです。

```ts
// server/order-exports/compress.consumer.ts
import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import type { WorkerConsumeHandler } from '@nocobase/queue';

const consume: WorkerConsumeHandler<{ filePath: string }> = async (
  _channel,
  { filePath },
  signal,
) => {
  const contents = await readFile(filePath, { signal });
  signal.throwIfAborted();
  // 同期の圧縮は Worker スレッドで実行され、メインスレッドをブロックしない
  await writeFile(`${filePath}.br`, brotliCompressSync(contents), { signal });
};

export default consume;
```

キューは戻り値を無視します。ファイルの書き込みなど完了が必要な処理は、戻る前に待ってください。

`queue.createWorker` は通常の消費ハンドラーを同期的に返すため、他のハンドラーと同じく `withChannel` でチャネルを絞り込めます。

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel } from '@nocobase/queue';
import type { ServiceResolver } from '@nocobase/service-provider';

import type compressConsumer from './compress.consumer.js';

export function consumeExportCompression(container: ServiceResolver) {
  const queue = container.resolve(queueServiceToken);
  const handler = queue.createWorker<typeof compressConsumer>(
    new URL('./compress.consumer.js', import.meta.url),
  );
  return queue.consumer('orders').consume(withChannel('compress', handler));
}

export async function requestExportCompression(
  container: ServiceResolver,
  filePath: string,
) {
  const queue = container.resolve(queueServiceToken);
  return queue.producer('orders').publish('compress', { filePath });
}
```

登録時にはモジュールを読み込まず、メッセージを処理するときに Worker スレッドでデフォルトエクスポートを読み込みます。他のコンシューマーと同じく、Provider の `boot()` で登録して返された登録解除の関数を保持し、終了時にその完了を待ちます。投入はキューの起動後に行います。登録解除は、すでに始まっている処理が終わるまで待ちます。その中の Worker スレッドの終了も含みます。

### RPC でメインスレッドのサービスを呼び出す

Worker スレッドからは、アプリのサービスコンテナ、データベース接続、リクエストのコンテキストにアクセスできません。業務データを読み書きする必要がある場合は、メインスレッドでメソッドの集まりを定義し、`createWorkerRpc` を通して `createWorker` に渡します。Worker スレッドは `host` を通してそれらを呼び出します。次の例では、1 つの販売チャネルの注文金額を顧客ごとに集計します。Worker スレッドはメインスレッドから注文明細を読み取り、Worker スレッドで計算し、結果をメインスレッドに渡して保存させます。

まず、メインスレッド側でメソッドを定義します。`OrderSummaryServices` はアプリが提供するもので、Repository や業務サービスなどです。`createOrderSummaryHost` は、Worker スレッドが必要とする 2 つのメソッドだけを公開します。

```ts
// server/order-summary/host.ts
export interface OrderLine {
  readonly customerId: string;
  readonly amount: number;
}

export interface OrderSummaryServices {
  readonly orders: {
    listLines(salesChannel: string): Promise<OrderLine[]>;
  };
  readonly summaries: {
    save(salesChannel: string, totals: Record<string, number>): Promise<void>;
  };
}

export function createOrderSummaryHost(services: OrderSummaryServices) {
  return {
    loadOrderLines: (salesChannel: string) =>
      services.orders.listLines(salesChannel),
    saveSummary: (salesChannel: string, totals: Record<string, number>) =>
      services.summaries.save(salesChannel, totals),
  };
}

export type OrderSummaryHost = ReturnType<typeof createOrderSummaryHost>;
```

Worker モジュールは、必要なメインスレッドのメソッドを 2 つ目の型引数で宣言し、`execute` の 2 つ目の引数から `host` を取得します。Worker スレッドでは、メインスレッドのメソッドはすべて Promise を返します。

```ts
// server/order-summary/summary.worker.ts
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob, type WorkerContext } from '@nocobase/jobs/worker';

import type { OrderSummaryHost } from './host.js';

export default class OrderSummaryJob extends WorkerJob<
  { salesChannel: string },
  OrderSummaryHost
> {
  static readonly jobName = 'orders.summary';

  override async execute(
    { signal }: JobExecutionContext,
    { host }: WorkerContext<OrderSummaryHost>,
  ): Promise<void> {
    const lines = await host.loadOrderLines(this.payload.salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const line of lines) {
      totals[line.customerId] = (totals[line.customerId] ?? 0) + line.amount;
    }
    await host.saveSummary(this.payload.salesChannel, totals);
  }
}
```

登録時に、これらのメソッドを `createWorkerRpc` で包み、`rpc` として `createWorker` に渡します。

```ts
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ServiceResolver } from '@nocobase/service-provider';
import { createWorkerRpc } from '@nocobase/worker-thread';

import { createOrderSummaryHost, type OrderSummaryServices } from './host.js';
import type OrderSummaryWorker from './summary.worker.js';

export async function startOrderSummaries(
  container: ServiceResolver,
  services: OrderSummaryServices,
) {
  const jobs = container.resolve(jobExecutorServiceToken);
  const rpc = createWorkerRpc(createOrderSummaryHost(services));
  const OrderSummaryJob = await jobs.createWorker<typeof OrderSummaryWorker>(
    new URL('./summary.worker.js', import.meta.url),
    { rpc },
  );
  const executor = jobs.getJobExecutor('@example/orders');
  executor.registerJob(OrderSummaryJob);
  await executor.setup();
  return { executor, OrderSummaryJob };
}
```

定期ジョブも書き方は同じで、`WorkerScheduleJob<TPayload, THost>` の `execute` も 2 つ目の引数から `host` を取得します。タスクキューでは `host` は消費関数の 4 つ目の引数にあり、登録時に同じく `rpc` を渡します。

```ts
const consume: WorkerConsumeHandler<{ salesChannel: string }, OrderSummaryHost> =
  async (_channel, { salesChannel }, signal, { host }) => {
    const lines = await host.loadOrderLines(salesChannel);
    signal.throwIfAborted();
    const totals: Record<string, number> = {};
    for (const { customerId, amount } of lines) {
      totals[customerId] = (totals[customerId] ?? 0) + amount;
    }
    await host.saveSummary(salesChannel, totals);
  };

const handler = queue.createWorker<typeof consume>(
  new URL('./summary.consumer.js', import.meta.url),
  { rpc: createWorkerRpc(createOrderSummaryHost(services)) },
);
```

`createWorkerRpc` を呼ぶアプリまたはプラグインは、`@nocobase/worker-thread` を依存関係として宣言します。

- `createWorkerRpc` は、関数と入れ子の名前空間から成るプレーンなオブジェクトを受け取ります。呼び出せるのはオブジェクト自身の列挙可能な関数プロパティだけで、`then` は名前空間の名前に使えません。Worker スレッドが必要とするメソッドだけを公開し、その中で引数と権限を検証してください。
- Worker モジュールが宣言したメインスレッドの型は、`createWorker` の呼び出しで型チェックされます。メソッドが足りない場合やシグネチャが合わない場合はコンパイルに失敗します。メインスレッドのメソッドを呼ばない Worker モジュールでは `rpc` を省略できます。提供するメソッドは、ある Worker モジュールが必要とする分より多くても構わず、同じメソッドの集まりを複数の Worker モジュールで共有できます。
- 引数と戻り値は構造化複製されます。ID やレコードのようなデータを渡し、サービスのオブジェクト、関数、接続は渡しません。
- メインスレッドの呼び出しは、既定で最大 30 秒待ちます。タイムアウト、キャンセル、Worker スレッドの終了で止まるのは Worker 側の待機だけで、メインスレッドですでに始まった操作は完了してコミットされることがあります。キャンセルに対応する操作にはキャンセルのシグナルを渡し、再試行されうる書き込みは冪等にしてください。

### Worker モジュールの注意点とネイティブの Worker エントリー

Worker モジュールを書くときは次の点に注意します。

- **モジュールは複数回読み込まれます。** 実行のたびに新しい Worker スレッドでモジュールが読み込み直され、バックグラウンドジョブの `createWorker` はその前にメインスレッドでも一度インポートします。メインスレッドと Worker スレッドの間でクラス、シングルトン、静的な状態は共有されず、モジュールの状態は実行のたびに初期状態から始まります。
- **トップレベルには宣言だけを置きます。** モジュールのトップレベルで接続を開いたり、タイマーを始めたり、`defineWorker` を呼んだり、計算をしたりしないでください。
- **メインスレッドのサービスは型としてだけインポートします。** モジュールの依存先も Worker スレッドで読み込まれるため、メインスレッド側のサービスや `host.ts` のようなファイルは `import type` でだけインポートします。
- **データはコピーされます。** バックグラウンドジョブのペイロードは構造化複製されて Worker スレッドに渡されます。キューのメッセージは先にキューの JSON シリアライズを経てから Worker スレッドに渡されます。Worker スレッドで変更しても、メインスレッドには影響しません。
- **ファイルの拡張子は実行時のものを使います。** TypeScript でビルドする場合、`new URL()` とインポートのパスにはコンパイル後の `.js` を書きます。

バックグラウンドジョブやタスクキューを通さずに、`@nocobase/worker-thread` の `runWorker` で 1 つの計算を直接 Worker スレッドで実行し、メインスレッドで結果を待つこともできます。たとえば注文の CSV をインポートする前に、Worker スレッドでファイル全体を解析して検証し、結果を API に返します。

エントリーファイルはトップレベルで `defineWorker` を一度だけ呼びます。ハンドラーはタスクのデータと Worker のコンテキストを受け取り、その戻り値が結果になります。

```ts
// server/order-imports/validate-worker.ts
import { readFile } from 'node:fs/promises';

import { defineWorker } from '@nocobase/worker-thread/worker';

export interface ValidateTask {
  readonly filePath: string;
}

export interface ValidateResult {
  readonly rows: number;
  readonly errors: string[];
}

defineWorker<ValidateTask, ValidateResult>(async ({ filePath }, { signal }) => {
  const text = await readFile(filePath, { encoding: 'utf8', signal });
  const lines = text.split('\n').filter((line) => line.length > 0);
  const errors: string[] = [];
  for (const [index, line] of lines.entries()) {
    const [orderNo, , amount] = line.split(',');
    if (!orderNo || Number.isNaN(Number(amount))) {
      errors.push(`Line ${index + 1}: invalid order row`);
    }
  }
  return { rows: lines.length, errors };
});
```

メインスレッドは `runWorker` で Worker スレッドを起動します。呼び出すたびに新しい Worker スレッドが起動し、そのスレッドが終了してから結果が返ります。

```ts
// server/order-imports/validate.ts
import { runWorker } from '@nocobase/worker-thread';

import type { ValidateResult, ValidateTask } from './validate-worker.js';

export async function validateOrderImport(
  filePath: string,
  signal: AbortSignal,
): Promise<ValidateResult> {
  const outcome = await runWorker<ValidateTask, ValidateResult>({
    entry: new URL('./validate-worker.js', import.meta.url),
    task: { filePath },
    signal,
    taskTimeout: 60_000,
  });
  if (outcome.status === 'done') return outcome.value;
  if (outcome.status === 'failed') throw outcome.error;
  throw signal.reason;
}
```

`runWorker` の結果は 3 種類です。`done` は戻り値を持ち、`failed` はエラーを持ち、`interrupted` は `signal` が中止されたことを示します。並行性は制限しません。リクエストから呼び出す場合は、同時に動く Worker スレッドの数を自分で制限し、大量のリクエストが一斉にスレッドを起動しないようにしてください。

| オプション | 意味 |
| --- | --- |
| `entry` | `new Worker` が受け付ける任意の形式。絶対パス、作業ディレクトリからの相対パス、`file:` または `data:` の URL、`workerOptions: { eval: true }` と組み合わせたソースコード。サーバー自身が管理する信頼できるエントリーだけを使います |
| `task` | ハンドラーに渡すデータ。構造化複製されます |
| `signal` | 中止されると Worker スレッドに通知します。すでに中止されている場合は Worker スレッドを起動しません |
| `abortTimeout` | 中止後、Worker スレッドが自分で終わるのを待つミリ秒数。超えると強制終了します。既定は 5000 で、`0` はすぐに終了します |
| `startupTimeout` | エントリーがハンドシェイクを終えるのを待つミリ秒数。既定は 30000 です |
| `taskTimeout` | ハンドシェイク後の実行の最大ミリ秒数。超えると Worker スレッドを強制終了します。既定では制限しません |
| `onProgress` | ハンドラーが `reportProgress` で報告した進捗を受け取ります。指定しない場合、進捗は破棄されます |
| `rpc` | `createWorkerRpc` で作成したメインスレッドのメソッド |
| `workerOptions` | そのまま `new Worker` に渡されます。バッファーやポートを転送する場合は関数を渡し、実行ごとに新しい `workerData` と `transferList` を作ります |

バックグラウンドジョブとタスクキューの `createWorker` も `mode: 'native'` を受け付け、このような `defineWorker` のエントリーを包むことができます。バックグラウンドジョブでは、さらに `type: 'job'` と `name`、または `type: 'schedule'` と `name`、`options`、`payload` を指定します。タスクキューのエントリーは `{ channel, message }` を受け取ります。

### 失敗、キャンセル、終了

Worker スレッドで投げられたエラーは、名前、メッセージ、スタック、複製可能な `code` と `cause` を持ったままメインスレッドに戻ります。次のいずれも 1 回の失敗として扱われ、バックグラウンドジョブの `attempts` またはキューの再試行の設定に従って処理されます。

- ハンドラーがエラーを投げた
- モジュールのエクスポートが無効、または Worker スレッドの起動に失敗した
- ペイロードを複製できない、または Worker スレッドで捕捉されない例外が起きた
- Worker スレッドが結果を返さずに終了した
- メインスレッドのメソッドの呼び出しに失敗した

バックグラウンドジョブでは、このような失敗はイベントの理由 `execute-failed` で報告されます。キューでは、Worker ハンドラーの失敗も他のハンドラーの失敗と同じく、メッセージ全体の再試行につながります。

キャンセルと終了の扱いは、バックグラウンドジョブとタスクキューで異なります。

| 状況 | バックグラウンドジョブ | タスクキュー |
| --- | --- | --- |
| エグゼキューターまたはキューの終了 | Worker スレッドの `signal` が中止され、`abortTimeout`（既定 5000 ミリ秒、`0` はすぐ）を過ぎても終わらない Worker スレッドは強制終了されます | キューは設定された終了待ちの時間だけ待ってから Worker スレッドを止め、中断されたメッセージは待機状態に戻ります |
| 明示的なキャンセル | 個別のキャンセルの API はありません | マネージャーの `cancelJob()` は Worker スレッドをすぐに強制終了し、メッセージは再試行されずに失敗します |
| 中断後の結果 | 通常のジョブはジョブ ID を保ったまま次の起動時に復旧され、試行回数を消費しません。定期ジョブはその起動が失敗し、ルールは残ります | 終了前に結果が受け付けられたメッセージは完了のままです |

実行中の `brotliCompressSync` のような純粋な同期処理は中止のシグナルを確認できず、猶予時間のあとに強制終了されるだけです。バックグラウンドジョブでは、中止された通常のジョブでも正常に完了すれば完了として扱われます。中止のあとに起きたその他のエラー、たとえばハンドラー自身のタイムアウトによる `AbortError` は、通常の失敗のままです。

Worker スレッドが強制終了されても、そのスレッドが始めたメインスレッドの操作は続くことがあります。書き込みは冪等にしてください。たとえばバックグラウンドジョブの `jobId` や安定した業務キーを使います。

## インターフェースと実装

- [ジョブの取り決め、実行、スケジュールのエグゼキューター](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/jobs/README.md)
- [Jobs の Worker スレッド](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/README.md#running-cpu-heavy-work-in-worker-threads)
- [Jobs の Worker の例](https://github.com/nocobase/nocobase/tree/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/examples)
- [ホストのジョブサービス](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/jobs/index.ts)
- [ホストのジョブサービスの取り決め](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/jobs/token.ts)
- [キューの API と保証](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/queue/README.md)
- [Queue の Worker ハンドラー](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/README.md#running-cpu-intensive-handlers-in-worker-threads)
- [Queue の Worker RPC の例](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/examples/with-rpc.ts)
- [ホストのキューサービスの取り決め](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/queue/token.ts)
- [Worker スレッドの実行](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/worker-thread/README.md)
- [Message broker API、セマンティクス、バックエンドの取り決め](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/libs/message-broker/README.md)
- [Outbox、Inbox、リレー](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/plugins/app-plugin-message-broker/README.md)
- [ホストのメッセージブローカーサービスの取り決め](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/app/app-server/src/message-broker/token.ts)
- [プラグインの例：注文、出荷、支払い](https://github.com/nocobase/nocobase/tree/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/examples/app-plugin-message-broker-example)
