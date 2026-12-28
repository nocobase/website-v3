---
title: Worker スレッド
deprecated: true
---

[バックグラウンドジョブ](jobs.md)と[タスクキュー](task-queues.md)のハンドラーは、既定ではメインスレッドで実行されます。ハンドラーの中で長い同期処理を行うとイベントループがブロックされ、処理が終わるまでアプリは他のリクエストに応答できません。`@nocobase/jobs` と `@nocobase/queue` はどちらも `createWorker` を提供しており、こうした処理を Node.js の Worker スレッドで実行できます。投入、再試行、終了の流れはそのまま使えます。どちらも `@nocobase/worker-thread` を基盤としており、Node.js 24 以降が必要です。

## Worker スレッドを使う場面

ファイルの圧縮や生成、大量のレコードの集計、大きな文書の解析など、CPU を多く使う処理に向いています。データベース、HTTP、ファイルの読み書きを待つ時間が中心の処理はイベントループをブロックしないため、メインスレッドのままで構いません。

実行のたび（バックグラウンドジョブの試行ごと、定期ジョブの起動ごと、キューのメッセージの処理と再試行ごと）に新しい Worker スレッドが起動し、実行が終わるとスレッドは終了します。スレッドプールはありません。Worker スレッドの起動には一定のコストがかかるため、ごく短い処理を Worker スレッドに移す意味はありません。

Worker スレッドはキューの仕組みを変えません。並行性、再試行、永続化、復旧は引き続きエグゼキューターまたはキューとそのバックエンドが担い、2 つ目のキューや追加の再試行は生じません。同時に動く Worker スレッドの数は、同時に進行している実行の数と同じです。

- バックグラウンドジョブでは、エグゼキューターの `concurrency` が、そのエグゼキューターが動かす Worker スレッドの数も制限します。
- タスクキューでは、1 つのメッセージに一致する Worker ハンドラーがそれぞれ 1 つの Worker スレッドを使います。`concurrency` が 4 で、一致する Worker ハンドラーが 2 つある場合、最大 8 つの Worker スレッドが同時に動きます。

## バックグラウンドジョブで使う

以下の例では、注文のエクスポートファイルを Brotli で圧縮します。`brotliCompressSync` は CPU を多く使う同期処理で、メインスレッドで実行するとリクエストをブロックしますが、Worker スレッドで実行すればブロックしません。

### 通常のジョブを宣言する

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

クラスは自分の `static readonly jobName` を宣言する必要があり、規則は通常のジョブと同じです。`execute` は通常の `JobExecutionContext` を受け取るため、`signal`、`jobId`、`attempt` を読み取り、`reportProgress` で進捗を報告できます。Worker スレッドでは `node:fs` や `node:zlib` などの Node.js モジュールを直接使えますが、アプリのサービスコンテナやデータベース接続にはアクセスできません。業務データが必要な場合は[メインスレッドのサービスを呼び出す](#メインスレッドのサービスを呼び出す)を参照してください。

`WorkerJob` は `Job` ではないため、直接登録することはできません。先に `createWorker` で変換します。

### 定期ジョブを宣言する

定期ジョブは引き続き `name`、`options`、`payload` を持つオブジェクトで、型は `WorkerScheduleJob<TPayload>` で指定します。次のルールは、エクスポートディレクトリの中でまだ圧縮されていない CSV ファイルを毎晩圧縮します。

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

起動時、`execute` の `this` は宣言したオブジェクトを指すため、`this.payload` を読み取れます。コンテキストは通常の `ScheduleExecutionContext` で、進捗と試行回数はありません。例のディレクトリは説明用です。実際にはアプリで設定したストレージのディレクトリを使ってください。時間のオプションについては[定期ジョブ](scheduling.md)を参照してください。

### 登録して投入する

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

他のバックグラウンドジョブと同じく、Provider の `start()` で起動の関数を呼んでエグゼキューターを保持し、業務コードでは保持したクラスで投入し、`shutdown()` でエグゼキューターを終了します。受付記録、ペイロードの制限、エグゼキューターのライフサイクルについては[バックグラウンドジョブ](jobs.md)を参照してください。

## タスクキューで使う

### 消費関数を書く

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

### コンシューマーを登録する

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

## メインスレッドのサービスを呼び出す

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

## Worker モジュールを書くときの注意

- **モジュールは複数回読み込まれます。** 実行のたびに新しい Worker スレッドでモジュールが読み込み直され、バックグラウンドジョブの `createWorker` はその前にメインスレッドでも一度インポートします。メインスレッドと Worker スレッドの間でクラス、シングルトン、静的な状態は共有されず、モジュールの状態は実行のたびに初期状態から始まります。
- **トップレベルには宣言だけを置きます。** モジュールのトップレベルで接続を開いたり、タイマーを始めたり、`defineWorker` を呼んだり、計算をしたりしないでください。
- **メインスレッドのサービスは型としてだけインポートします。** モジュールの依存先も Worker スレッドで読み込まれるため、メインスレッド側のサービスや `host.ts` のようなファイルは `import type` でだけインポートします。
- **データはコピーされます。** バックグラウンドジョブのペイロードは構造化複製されて Worker スレッドに渡されます。キューのメッセージは先にキューの JSON シリアライズを経てから Worker スレッドに渡されます。Worker スレッドで変更しても、メインスレッドには影響しません。
- **ファイルの拡張子は実行時のものを使います。** TypeScript でビルドする場合、`new URL()` とインポートのパスにはコンパイル後の `.js` を書きます。

## ネイティブの Worker エントリー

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
| `rpc` | `createWorkerRpc` で作成したメインスレッドのメソッド。使い方は[メインスレッドのサービスを呼び出す](#メインスレッドのサービスを呼び出す)を参照してください |
| `workerOptions` | そのまま `new Worker` に渡されます。バッファーやポートを転送する場合は関数を渡し、実行ごとに新しい `workerData` と `transferList` を作ります |

バックグラウンドジョブとタスクキューの `createWorker` も `mode: 'native'` を受け付け、このような `defineWorker` のエントリーを包むことができます。バックグラウンドジョブでは、さらに `type: 'job'` と `name`、または `type: 'schedule'` と `name`、`options`、`payload` を指定します。タスクキューのエントリーは `{ channel, message }` を受け取ります。入力の詳しい形式は、下のインターフェースのリンクを参照してください。

## 失敗、キャンセル、終了

Worker スレッドで投げられたエラーは、名前、メッセージ、スタック、複製可能な `code` と `cause` を持ったままメインスレッドに戻ります。次のいずれも 1 回の失敗として扱われ、バックグラウンドジョブの `attempts` またはキューの再試行の設定に従って処理されます。

- ハンドラーがエラーを投げた
- モジュールのエクスポートが無効、または Worker スレッドの起動に失敗した
- ペイロードを複製できない、または Worker スレッドで捕捉されない例外が起きた
- Worker スレッドが結果を返さずに終了した
- メインスレッドのメソッドの呼び出しに失敗した

バックグラウンドジョブでは、このような失敗はイベントの理由 `execute-failed` で報告されます。キューでは、Worker ハンドラーの失敗も他のハンドラーの失敗と同じく、メッセージ全体の再試行につながります。[配信の動作](task-queues.md#配信の動作)を参照してください。

キャンセルと終了の扱いは、バックグラウンドジョブとタスクキューで異なります。

| 状況 | バックグラウンドジョブ | タスクキュー |
| --- | --- | --- |
| エグゼキューターまたはキューの終了 | Worker スレッドの `signal` が中止され、`abortTimeout`（既定 5000 ミリ秒、`0` はすぐ）を過ぎても終わらない Worker スレッドは強制終了されます | キューは設定された終了待ちの時間だけ待ってから Worker スレッドを止め、中断されたメッセージは待機状態に戻ります |
| 明示的なキャンセル | 個別のキャンセルの API はありません | マネージャーの `cancelJob()` は Worker スレッドをすぐに強制終了し、メッセージは再試行されずに失敗します |
| 中断後の結果 | 通常のジョブはジョブ ID を保ったまま次の起動時に復旧され、試行回数を消費しません。定期ジョブはその起動が失敗し、ルールは残ります | 終了前に結果が受け付けられたメッセージは完了のままです |

実行中の `brotliCompressSync` のような純粋な同期処理は中止のシグナルを確認できず、猶予時間のあとに強制終了されるだけです。バックグラウンドジョブでは、中止された通常のジョブでも正常に完了すれば完了として扱われます。中止のあとに起きたその他のエラー、たとえばハンドラー自身のタイムアウトによる `AbortError` は、通常の失敗のままです。

Worker スレッドが強制終了されても、そのスレッドが始めたメインスレッドの操作は続くことがあります。書き込みは冪等にしてください。たとえばバックグラウンドジョブの `jobId` や安定した業務キーを使います。

## インターフェースと実装

- [Jobs の Worker スレッド](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/README.md#running-cpu-heavy-work-in-worker-threads)
- [Jobs の Worker の例](https://github.com/nocobase/nocobase/tree/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/jobs/examples)
- [Queue の Worker ハンドラー](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/README.md#running-cpu-intensive-handlers-in-worker-threads)
- [Queue の Worker の例](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/queue/examples/with-rpc.ts)
- [Worker スレッドの実行](https://github.com/nocobase/nocobase/blob/9ef3abd19411ace4c5e779fc8c976fbf0ff88dca/packages/libs/worker-thread/README.md)
