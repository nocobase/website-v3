---
title: キュー
metaDescription: "NocoBase 3 サーバーで @nocobase/queue と queueServiceToken を使い、遅延配信・優先度・jobId 重複排除・全体レート制限・実行中キャンセル・複数ハンドラー配信および Enterprise BullMQ Redis を実装します。"
---

`@nocobase/queue` と `@nocobase/app-server/queue` は、チャネルベースの JSON メッセージキュー（`producer`・`consumer`・`manager`）を提供します。デフォルトテンプレートでは `server/app.ts` に `QueueServiceProvider`（`queueServiceToken`）、`server/config/queue.ts` に単一プロセス設定が組み込まれています。

## キューとバックグラウンドジョブの使い分け

通常の非同期・定期処理は [バックグラウンドジョブ](jobs.md)（`@nocobase/jobs`）を優先します。以下の要件が必要な場合のみ `@nocobase/queue` を選びます。

| 要件 | `@nocobase/jobs` | `@nocobase/queue` |
| --- | --- | --- |
| メッセージ単位の遅延（`delay`）・優先度（`priority`） | 非対応 | 対応 |
| カスタム `jobIdProducer` 重複排除と一括投入（`publishMany`） | 非対応 | 対応 |
| インスタンス横断の全体レート制限（`rateLimit`）と動的 `configure`／`drain` | 非対応 | 対応 |
| 実行中ジョブの能動キャンセル（`cancelJob`／`cancelAllJobs`） | 非対応 | 対応 |
| 同一インスタンス内での複数ハンドラー並列配信（`withChannel`） | 非対応 | 対応 |
| トランザクション Outbox と冪等 Inbox | [メッセージブローカー](message-broker.md) | [メッセージブローカー](message-broker.md) |

## 設定とバックエンドオプション

### server/config/queue.ts と厳格な設定構造

`jobs` と同様にルート直下は `default` と `backends` のみ許可されます（旧フラット形式は `validateAppQueueConfig` で拒否。組み込み `QUEUE_*` 環境変数なし）。**組み込みメモリアダプター名はキャメルケースの `inMemory`**（`memory` ではない）である点に注意してください。

```yaml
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

オプション優先順位は「投入時オプション > `manager.configure()` > バックエンド設定 > 既定値」です。

| 項目 | 既定値 | 説明 |
| --- | --- | --- |
| `adapter` | 必須 | `'inMemory'`（組み込み）または `'redis'`（Enterprise プラグイン） |
| `namespace` | `appName` | 物理名前空間（非空白、制御文字不可、最大 256 UTF-8 バイト） |
| `concurrency` | `1` | 1 インスタンス 1 キュー当たりの並列数（正整数） |
| `rateLimit` | なし | `{ max, duration }`（ミリ秒、全インスタンス共通のレート制限）。`null` で解除 |
| `attempts` | `1` | 初回を含む最大試行回数 |
| `backoff` | なし | ミリ秒数または `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }`（BullMQ 組み込み方式のみ） |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | 完了・失敗履歴保持（`age` は秒） |
| `jobIdProducer` | なし | コード専用：`(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | `inMemory` 専用（他アダプター指定時はエラー） |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | 初期化・停止待機・強制中断猶予（ミリ秒） |

### 組み込み inMemory と Enterprise Redis バックエンド

- **組み込み `inMemory`**：`connection` と `queueBackend` は指定不可。正常終了時のみ `<persistence.path>/queue.<base64url>.state.json` へ保存するため、クラッシュ時は変更を失います（単一プロセス開発・テスト向け）。
- **Enterprise `@nocobase/app-plugin-queue-redis`**（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`）：BullMQ 6.3.6 実装。Enterprise テンプレートでは `devDependencies` にのみ入るため、`server/plugins.ts` へ `@nocobase/app-plugin-queue-redis/server` を明示登録します。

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

- 未登録アダプターを選ぶと起動失敗します（`inMemory` への暗黙フォールバックなし）。`setup()` は登録済みアダプターの全バックエンド定義を検証します。
- Redis は永続化と `maxmemory-policy noeviction` が必須です。**Redis Cluster と ioredis の `keyPrefix` は非対応**です。独自 BullMQ `BackendFactory` はカスタム Provider で `new RedisQueueImplementation({ custom: factory })` を登録し `queueBackend` で選択します。

## メッセージの発行

### producer による単一・一括発行

`QueueServiceProvider.start()` が `queueService.setup()` を呼ぶため、発行はアプリ起動後のランタイム処理で行います。

```ts
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// 遅延・優先度・重複排除 ID 付き単一発行
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  { delay: 5_000, priority: 10, jobId: 'export-order-1' },
);

// 一括発行
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

同一論理キュー名は最初の `producer`／`consumer`／`manager(queue, configKey?)` 呼び出しでバックエンドキーに固定され、後から別バックエンドを指す `configKey` を渡すと例外になります。

### 優先度順序、重複排除キーとシリアライズ境界

- **優先度の落とし穴**：BullMQ 6.3.6 準拠のため、**優先度未指定（`priority: 0` または省略）が最優先で実行**され、その後に `1..2097151` が昇順（小さいほど高優先）で実行されます。
- **カスタム `jobId` 規則**：非空文字列で、**純粋な整数文字列（例：`'123'`）は不可**、**コロン `:` はちょうど 3 分割の場合のみ許可**されます。重複排除は待機・遅延・実行中または履歴保持中のみ有効です（`inMemory` は再起動で履歴消去）。
- **シリアライズと時間制限**：トップレベル `undefined` は `{}`、`Date` は ISO 文字列に変換され、`BigInt`・循環参照は例外になります。発行全体の上限は **10 秒**（遅延オープン含む）で、タイムアウトしても未書込は保証されません。Redis の `publishMany` はパイプライン実行のため通信障害時に部分成功しうるため、再送時は安定した `jobIdProducer` を併用します。

## メッセージの消費とチャネル配信

### boot でのコンシューマー登録と withChannel

コンシューマーは `ServiceProvider.boot()`（`setup()` 実行前）に登録し、`shutdown()` で解除完了を待ちます。

```ts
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
      withChannel('order.export', async (channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

### マルチインスタンス競合と単一インスタンス複数ハンドラー

- **インスタンス間**：競合コンシューマー方式となり、1 メッセージを 1 インスタンスのみが取得します。
- **取得インスタンス内**：そのキューへ登録された全ハンドラーを**並列実行**します（各ハンドラーに複製メッセージを提供）。いずれか 1 つでも失敗するとジョブ全体が失敗し、**リトライ時に全ハンドラーが再実行**されます。全ハンドラーが `withChannel` でスキップした場合は完了扱いとなります。
- **デッドロック注意**：**ハンドラー内部で `await unregister()` を呼ばないでください**（実行中処理の完了待ちによりデッドロックします）。最後のハンドラー解除時にローカル消費は自動停止します。

### ワーカースレッド消費

CPU 負荷の高い消費処理は `queue.createWorker(entry, options?)` で `ConsumeHandler` を生成します（モジュールモードは `WorkerConsumeHandler<T, THost>` を既定エクスポート、ネイティブモードは `mode: 'native'`＋`defineWorker`、RPC は `@nocobase/worker-thread` の `createWorkerRpc`）。猶予超過時はスレッドを即時終了し、`concurrency` に応じてスレッド数が増えます。

## ランタイム管理、キャンセルとグレースフルシャットダウン

### 動的設定、ドレインとジョブキャンセル

`const manager = queue.manager('order-sync')` で操作します。

- `await manager.configure({ concurrency, rateLimit, attempts, backoff })`：設定を動的更新
- `await manager.drain({ delayed?: boolean })`：待機中（任意で遅延含む）ジョブを消去
- `await manager.cancelJob(jobId, reason?)`／`cancelAllJobs(reason?)`：**自インスタンスで実行中のジョブのみ**中断し、ハンドラーが `signal` を無視して正常終了しても `UnrecoverableError`（リトライなし）として失敗させます。

### グレースフル停止と中断時リキュー

`queueService.shutdown()` は新規取得を止め、`shutdownTimeoutMs`（既定 30 秒、この間も実行中ジョブからの `publish` は可能）待機した後、中断シグナルを送って `cancellationGraceMs`（既定 5 秒）待ちます。中断に応じたジョブは `attempts` を消費せず再投入され、猶予を超えて無視した場合は `shutdown()` が reject されます。

## 非推奨のプラグイン宣言と検証テスト

> [!WARNING]
> **`defineServerPlugin({ queue: { jobs } })` は廃止され実行時に無視されます**：宣言があると起動時に警告ログが出て、`pnpm nocobase plugin inspect` は `SERVER_QUEUE_JOBS_DEPRECATED` を報告します。必ず `ServiceProvider.boot()` で `queueServiceToken` を使うか [バックグラウンドジョブ](jobs.md) へ移行してください。

検証（[テスト](../testing.md)）：分離した `persistence.path` の `inMemory` で遅延・優先度（`0` が `1` より先）・`jobId` 重複排除・`withChannel`・`cancelJob` 非リトライ・停止時リキューを確認し、全体レート制限と BullMQ 復旧は実 Redis で確認します。
