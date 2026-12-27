---
title: キュー
metaDescription: "NocoBase 3 サーバーで @nocobase/queue と queueServiceToken を段階的に活用する方法：2 ステップで動かすチャネル消費とメッセージ発行、遅延配信や優先度および jobIdProducer 重複排除、複数ハンドラーの並列ファンアウト、実行時のレート制限とキャンセル、ワーカースレッド消費、および Enterprise 版 Redis バックエンド。"
---

処理をバックグラウンドへ逃がすだけでなく、**遅延配信、メッセージ優先度、カスタム重複排除キー、インスタンス横断の全体レート制限、または実行中タスクの能動キャンセル**まで必要な場合は、NocoBase 3 組み込みのキューサービス（`@nocobase/queue` と `@nocobase/app-server/queue`）を使用します。

デフォルトテンプレートでは `server/app.ts` に `QueueServiceProvider`（`queueServiceToken` を提供）が登録済みで、`server/config/queue.ts` にもすぐに使える単一プロセス `inMemory` バックエンドが事前構成されています。**開発段階では追加設定なしで、そのままコンシューマーと発行コードを書いて動かせます。**

> [!TIP]
> 通常の単発バックグラウンドジョブや定期実行タスクには [バックグラウンドジョブ](jobs.md) を優先して使用してください。業務データベースのトランザクションと原子的に整合する非同期イベント（Outbox / Inbox）が必要な場合は [メッセージブローカー](message-broker.md) を参照してください。

## キューを使う場面

| 要件 | [バックグラウンドジョブ](jobs.md)（`@nocobase/jobs`） | キュー（`@nocobase/queue`、本ページ） |
| --- | --- | --- |
| 遅延配信（`delay`）とメッセージ優先度（`priority`） | 非対応 | 対応 |
| カスタム `jobIdProducer` 重複排除と一括発行（`publishMany`） | 非対応 | 対応 |
| インスタンス横断の全体レート制限（`rateLimit`）と実行時の `configure` / `drain` | 非対応 | 対応 |
| 実行中タスクの能動キャンセル（`cancelJob` / `cancelAllJobs`） | 非対応 | 対応 |
| 単一消費インスタンス内でのチャネル別（`withChannel`）複数ハンドラー並列ファンアウト | 非対応 | 対応 |
| トランザクションイベント発行と消費側の冪等重複排除 | [メッセージブローカー](message-broker.md) を参照 | [メッセージブローカー](message-broker.md) を参照 |

## クイックスタート：消費と発行

NocoBase 3 のキューは「論理キュー名（`queue`）＋メッセージチャネル（`channel`）」を軸に構成されます。コンシューマーはアプリ起動前（`ServiceProvider.boot()`）に登録しておき、アプリ起動完了後に業務コードからメッセージを発行します。

### ステップ 1：Provider でコンシューマーを登録する

`ServiceProvider.boot()`（`QueueServiceProvider.start()` が `setup()` を実行する前）で `queueServiceToken` を解決し、`withChannel()` でチャネルを絞り込んで消費ハンドラーを登録します。終了時は `shutdown()` で登録解除関数の完了を待ちます。

```ts
// server/providers/order-queue.ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **消費ハンドラー内部で絶対に `await unregister()` を呼ばないでください**：`unregister()` は実行中の全ハンドラーの終了を待機するため、ハンドラー自身から呼ぶと永久にデッドロックします。キュー上の最後のハンドラーが解除されると、ローカル消費は自動的に一時停止します。

### ステップ 2：ルートや業務サービスからメッセージを発行する

`QueueServiceProvider.start()` の初期化が完了した後、ルートハンドラーや業務サービスから `producer.publish()` または `publishMany()` を呼び出してメッセージを投入します。

```ts
// ルートハンドラーまたは業務サービス内
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// 単一発行（遅延、優先度、カスタム重複排除キー生成関数に対応）
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// 一括発行（全件のシリアライズとオプション検証を先に通過してからまとめて書き込み）
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **カスタムジョブ ID は `jobIdProducer` でのみ指定可能**：`PublishOptions` は厳格なホワイトリスト検証を行っており、`jobId` フィールドは存在しません。未宣言のフィールドを渡すと実行時に直接 `TypeError` が送出されます。
- **バックエンドキーの永続バインド**：同一の論理キュー名は最初の `producer` / `consumer` / `manager(queue, configKey?)` 呼び出し時に解決されたバックエンド設定キーへ永続的に固定されます。以降、同じキューに対して別のバックエンドへ解決される `configKey` を渡すと即座に例外になります。

## 主要セマンティクスとランタイム制御

### 消費セマンティクス、優先度、および重複排除の境界

- **インスタンス間は競合、単一インスタンス内は並列ファンアウト**：クラスタ内の同一メッセージは**1 つ**のインスタンスのみが取得します。そのインスタンスは該当キューに登録済みの全ハンドラーを並列に呼び出します（各ハンドラーには個別にデシリアライズされたメッセージの複製が渡されます）。いずれか 1 つのハンドラーが例外を送出するとジョブ全体が失敗となり、リトライ時には**全ハンドラーが再び実行**されます。すべてのハンドラーが `withChannel` によって該当チャネルをスキップした場合は、ジョブは完了扱いになります。
- **優先度順序の注意点**：BullMQ と同じく、**優先度未設定（`priority: 0` または省略）のジョブが最優先で実行**され、その後に `1..2097151` が昇順で実行されます（数値が小さいほど高優先度です）。
- **カスタム `jobId` の制約**：`jobIdProducer` は空でない文字列を返す必要があり、**純粋な数字のみの文字列**（例：`'123'`）は禁止です。また、**`:` はちょうど 3 セグメントをコロン区切りで構成する場合を除き含められません**。重複排除が有効なのは、ジョブが待機中、遅延中、実行中、または完了／失敗履歴に保持されている間だけです（`inMemory` は再起動後に履歴を保持しません）。
- **シリアライズと 10 秒の発行時間上限**：トップレベルの `undefined` メッセージは `{}` へ、`Date` は ISO 文字列へ変換され、`BigInt` や循環参照は例外になります。1 回の発行には **10 秒** のハード上限（キューの遅延オープンを含む）があり、タイムアウトで例外になってもメッセージが未書き込みであることは保証されません。Redis における `publishMany` はパイプライン送信のためネットワーク障害時に部分書き込みが起こり得るため、一括発行の再試行時は安定した `jobIdProducer` を併用してください。

### 動的設定、キューの空化、キャンセル、およびグレースフルシャットダウン

`const manager = queue.manager('order-sync')` を使って実行時にキューを管理できます。

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`**：実行パラメーターを動的に調整します。**インスタンス横断で全体に適用されるのは `rateLimit` のみ**（`null` を渡すと保存済みのレート制限を解除）であり、その他のオプションは現在のインスタンスのみを変更する点に注意してください。
- **`await manager.drain({ delayed?: boolean })`**：物理キュー内の待機中（および任意で遅延中）のジョブを空にします。その物理キューを共有する全インスタンスに影響します。
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`**（**同期メソッドであり `await` 不要**）：**本インスタンスで実行中**のジョブに対してのみキャンセルシグナルを送ります。`cancelJob` は実行中ジョブに一致したかどうかを `boolean` で返します。キャンセルされたジョブは `UnrecoverableError` で失敗してリトライされません（ハンドラーが `signal` を無視して通常終了した場合も同様です）。
- **グレースフル停止と中断時リキュー**：`queueService.shutdown()` は新規ジョブの取得を止めた後、実行中ジョブの完了を最大 `shutdownTimeoutMs`（既定 30 秒。この間も `publish` の継続が可能）待機し、タイムアウト後に停止中断シグナルを送ってさらに `cancellationGraceMs`（既定 5 秒）待機します。停止中断によって中止されたジョブは **`attempts` を消費せず** 待機キューへ戻されます。ハンドラーが猶予時間を超えてシグナルを無視した場合、`shutdown()` は reject されます。

## 発展：ワーカースレッドでの消費

消費ロジックに CPU 負荷の高い計算が含まれる場合は、`queue.createWorker(entry, options?)` を使って Node.js の Worker Thread 上で動く `ConsumeHandler` を同期的に作成できます。

```ts
// server/workers/export-order.ts（モジュールモード、WorkerConsumeHandler をデフォルトエクスポート）
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// Provider の boot() で登録（メインスレッドの読み込み副作用を避けるため import type のみ使用）
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- モジュールモードのほか、ネイティブモード `{ mode: 'native', workerOptions }`（`defineWorker` と併用、`transferList` を渡す場合 `workerOptions` は実行ごとに返す関数にする必要あり）もサポートされており、双方向 RPC には `@nocobase/worker-thread` の `createWorkerRpc` を使用します。
- 停止またはキャンセルの猶予時間が経過すると、`createWorker` はワーカースレッドを直接終了します。高い `concurrency` を設定すると並列スロット数に応じてワーカースレッド数も増える点に注意してください。

## 本番設定：チューニングと Enterprise 版 Redis バックエンド

### ローカル並列数とリトライの調整（config.yml）

`jobs` と同じく、`queue` 設定のルートノードで許可されるのは `default` と `backends` のみです（旧形式のフラットなトップレベルキーは `validateAppQueueConfig` により直接拒否され、組み込みの `QUEUE_*` 環境変数はありません）。**特に注意：キューの組み込みメモリアダプター名はキャメルケースの `inMemory`**（`memory` ではない）です。

デフォルトテンプレートの `server/config/queue.ts` では単一プロセス `inMemory` バックエンドのみが事前構成されています（既定 `persistence.path: storage/queue`、`concurrency` と `attempts` はいずれも既定値 `1`）。並列数、リトライ回数、バックオフ戦略を調整したい場合は `config.yml` で上書きできます。

```yaml
# config.yml のチューニング例
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

全バックエンド設定項目と優先順位（単一発行オプション > `manager.configure()` > バックエンド設定 > 既定値）：

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `adapter` | 必須 | `'inMemory'`（組み込み）または `'redis'`（Enterprise 版プラグイン） |
| `namespace` | `appName` | 物理名前空間（空不可、制御文字不可、最大 256 UTF-8 バイト） |
| `concurrency` | `1` | インスタンスごと、キューごとの並列数（正整数） |
| `rateLimit` | なし | `{ max, duration }`（ミリ秒、インスタンス横断の全体レート制限）。`null` を渡すと保存済みのレート制限を解除 |
| `attempts` | `1` | 失敗時の最大試行回数（初回を含む） |
| `backoff` | なし | ミリ秒数または `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }`（BullMQ 組み込み戦略のみ対応） |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | 完了履歴と失敗履歴の保持ポリシー（`age` の単位は秒） |
| `jobIdProducer` | なし | コード設定のみ：`(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | `inMemory` 専用（`inMemory` 以外で指定するとエラー） |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | 起動、停止待機、および強制中断猶予の時間上限（ミリ秒） |

組み込み `inMemory` では `connection` と `queueBackend` の指定が禁止されています。状態ファイルは正常終了時のみ `<persistence.path>/queue.<base64url>.state.json` へ書き出されるため、クラッシュすると未保存の変更は失われます。単一プロセスの開発とテスト用途に限定してください。

### マルチインスタンス構成：Enterprise 版 Redis バックエンドへの切り替え

> [!NOTE]
> Redis キューバックエンドは Enterprise 版プラグイン `@nocobase/app-plugin-queue-redis`（BullMQ ベース）が提供します。Community 版および Professional 版テンプレートには含まれておらず、Enterprise 版テンプレートでもプリインストール済みですが未有効化の状態です。使用前にすべてのインスタンスの `server/plugins.ts` で `@nocobase/app-plugin-queue-redis/server` を明示的に登録してください。

プラグインを登録したら、`config.yml` で既定バックエンドを `redis` に切り替えます。

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- **暗黙フォールバックなし**：未登録のアダプターを選択すると起動時に直接例外となり、`inMemory` へ暗黙的に降格することはありません。`setup()` は登録済みアダプターに対応するすべてのバックエンド設定を検証します。
- **Redis の運用要件**：永続化と `maxmemory-policy noeviction` を有効にする必要があります。**Redis Cluster および ioredis の `keyPrefix` は非対応です。** カスタム BullMQ `BackendFactory` が必要な場合は、アプリ独自の Provider で `new RedisQueueImplementation({ custom: factory })` を登録し、`queueBackend` で選択します。

> [!NOTE]
> **旧プラグイン宣言からの移行案内**：旧形式の `defineServerPlugin({ queue: { jobs } })` は非推奨となり、実行時は無視されます（起動時に警告が出力され、`pnpm nocobase plugin inspect` は `SERVER_QUEUE_JOBS_DEPRECATED` を報告します）。`ServiceProvider.boot()` 内で `queueServiceToken` を使ってコンシューマーを登録するか、[バックグラウンドジョブ](jobs.md) へ移行してください。

## 関連ドキュメント

- [バックグラウンドジョブ](jobs.md)：通常の単発バックグラウンドジョブ、定期実行エグゼキューター、およびワーカースレッド
- [メッセージブローカー](message-broker.md)：トランザクション Outbox と冪等 Inbox に基づくモジュール間非同期イベント
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンのインポートパス早見表
- [テスト](../testing.md)：分離テスト環境、単一ノードのキューテスト、およびマルチインスタンス Redis 統合テスト
