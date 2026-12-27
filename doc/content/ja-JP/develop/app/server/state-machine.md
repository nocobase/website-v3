---
title: ステートマシン
metaDescription: "NocoBase 3 サーバーで @nocobase/lifecycle と Pro 版マルチフロー調停を段階的に習得するガイドです。3 ステップでの最小ステートマシン構築から、非同期副作用とタイマートリガーの追加、バージョン管理とパラメータースナップショット、管理者による進行中操作、仮想クロックを用いた単体テストまで解説します。"
---

業務レコードが複数のリクエストにまたがり、人の操作、外部コールバック、タイムアウト条件の組み合わせで進行する場合（注文の決済と履行、経費精算、サポートチケットの処理など）は、NocoBase 3 のコードファーストなステートマシンエンジン `@nocobase/lifecycle` を使用できます。待機中は業務テーブルの状態フィールドを永続化するだけでよく、常駐タスクを占有しません。

> [!TIP]
> 業務管理者向けのビジュアルなフォーム承認、合議、承認者追加が必要な場合は承認プラグイン（`@nocobase/app-plugin-approvals`、[概要](../../../manual/foundation/approvals/overview.md) を参照）を使用してください。管理画面でフロー図や進行中レコードを確認する手順は [レコードライフサイクル](../../../manual/foundation/lifecycles.md) を参照してください。

`@nocobase/lifecycle` はコアの `ServiceToken` を内蔵しておらず、アプリまたはプラグイン側で必要に応じて組み立てます。次の 4 つのサブエントリーを提供します。

- `@nocobase/lifecycle`：ステートマシン定義、ランタイム、`@nocobase/db` ストレージアダプター、標準エラーマッピング、パラメーターストア
- `@nocobase/lifecycle/jobs`：`createLifecycleJobs`。非同期副作用と定期巡回を [バックグラウンドジョブ](jobs.md) へ接続
- `@nocobase/lifecycle/react`：`createLifecycleClient`、`useLifecycle`、`createLifecycleHook`
- `@nocobase/lifecycle/testing`：`createLifecycleTestKit`、`MemoryLifecycleStore`、`InProcessDispatcher`

プラグインを開発する際は、複数パッケージ間でクラス定義が二重読み込みされて `instanceof LifecycleError` や `instanceof EffectFailure` が機能しなくなるのを防ぐため、必ず `@nocobase/lifecycle` を `peerDependencies` に宣言してください。

## クイックスタート：3 ステップで最初のステートマシンを動かす

まずは最小の同期注文フローで一通りのループを動かします。**ステートマシンの宣言 → データベースとランタイムの接続 → API での作成と遷移の実行**の順に進めます。

### ステップ 1：最小のステートマシンを宣言する（`defineLifecycle`）

`defineLifecycle()` で業務テーブル、状態配列、遷移ルールを宣言します。定義の読み込み時にフレームワークが静的グラフ検証を即座に実行します（すべての状態が `initial` から到達可能であること、`final: true` の終了状態に出力遷移がないこと、非終了状態に少なくとも 1 つの出力遷移があること、識別子が `/^[A-Za-z][A-Za-z0-9_.:-]*$/` に一致すること）。

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: '支払い待ち' },
    { name: 'paid', title: '支払い済み' },
    { name: 'shipped', title: '出荷済み', final: true },
    { name: 'cancelled', title: 'キャンセル済み', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: '注文金額は 0 より大きい必要があります',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // input からレコードへ直接コピーを許可するフィールド名の配列
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: 'キャンセル理由は 200 文字以内で入力してください' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // サーバー側で導出するフィールドを書き込み
    },
  },
});
```

- **`accept`、`validate`、`set` の役割分担**：`accept` には `input` から直接コピーを許可するフィールド名文字列の配列のみを記述します。入力検証は `validate(input)` に記述し、サーバー側で導出するフィールドは `set()` に記述します（`accept` と同名フィールドがある場合は `set` が優先されます）。これら 3 つおよび `create` 時の初期値はいずれも、ライフサイクル固有フィールド（`stateField`、`changedAtField`、`versionField`、`definitionField`、`dueAtField` など）を書き換えられません。
- フロー図を出力したい場合は、`toMermaid(describeLifecycle(orderLifecycleV1))` を呼び出します。

### ステップ 2：データベースを接続してランタイムを登録する

`@nocobase/lifecycle` にはデータベースマイグレーションファイルが同梱されていません。アプリ側のマイグレーションで業務テーブルに `stateField`、`changedAtField`、`versionField`（および必要に応じて `definitionField`、`dueAtField`）を用意し、補助テーブルを作成します。

- `LIFECYCLE_COLLECTIONS` でエクスポートされる 2 つのコアテーブル：`lifecycleTransitions`（遷移履歴）と `lifecycleEffectRuns`（非同期副作用の実行記録）
- 作成の冪等性に `runtime.create(..., { requestId })` を使う場合は、`lifecycleCreationRequests` テーブルも追加作成します（`new LifecycleRuntime({ creationRequestsCollection })` でカスタムテーブル名を指定可能）

`ServiceProvider` 内で `LifecycleRuntime` を組み立ててコンテナに登録します。

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **SQLite デッドロックに関する注意**：ガードやトランザクションフックから `services` 経由でデータベースを参照する場合、登録時に必ずファクトリー関数 `services: (txHandle) => ({ ... })` を渡して現在のトランザクション接続を再利用してください。SQLite トランザクション内で外側の `database` 接続を直接呼び出すとデッドロックが発生します。

### ステップ 3：API でレコードを作成して遷移を進める

業務ルートやサービスから `runtime.create()` と `runtime.fire()` を呼び出し、`lifecycleErrorFields(error)` を組み合わせて業務上の拒否を標準の `ApiError` へ変換します（[ルート](routes.md) を参照）。

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. レコードを作成して初期状態へ遷移（requestId 指定で作成を冪等化）
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. 遷移を実行（manual: true の場合、manual: false のシステム専用遷移は拒否される）
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // サーバー自身の不具合（定義不備や set の禁止列書き込み等）は undefined を返すため、そのまま再スローして 500 に委ねる
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **エラーコードのマッピング**：`GUARD_REJECTED` は既定で `PERMISSION_DENIED`（`403`）へマップされます。すべてのブロック要因の `kind` が `'precondition'` である場合のみ、`FAILED_PRECONDITION`（`400`）へマップされます。
- **冪等 `requestId` の制約**：`'$'` で始まる値は指定できません（内部のバージョンキー用に予約されています）。同じ `requestId` を異なるペイロードで再送すると、`create()` / `fire()` は `REQUEST_REUSED`（`400`）を、`management.manage()` は `CONFLICT`（`409`）を送出します。

## 必要に応じてコア機能を追加する

### 複数分岐、横断ガード、トランザクションフック

- **複数分岐とシステム遷移**：`to` に遷移先状態の配列を指定した場合（例：`to: ['paid', 'cancelled']`）、動的に遷移先を選ぶ `route({ record, input })` を必ず定義します。サーバー処理や副作用コールバックからのみ進める遷移には `manual: false` を付け、手動での直接実行を防ぎます。他プラグインは実行時に `runtime.addGuard(lifecycle, transitions, guard)` で横断ガードを追加できます。
- **トランザクション内フックの実行順序**：同一トランザクション内で関連テーブルを更新したい場合は状態フックまたは遷移フックを使用します（いずれかのフックが例外を投げると遷移全体がロールバックされます。トランザクションフック内で外部ネットワーク通信は行わないでください）。
  1. `onLeaveState`（遷移元状態自身のフック、次にライフサイクル全体のフック）
  2. `onEnterState`（遷移先状態自身のフック、次にライフサイクル全体のフック。`afterEntry()` を登録可能）
  3. `onTransition`（当該遷移のフック）
  4. 遷移先状態の `onEnter` に宣言された非同期副作用レコードを書き込み
  5. ステップ 2 で登録された `afterEntry()` コールバックを実行

### 非同期副作用、タイマートリガー、バックグラウンドスケジューリング

外部決済ゲートウェイ呼び出しやメール送信には `defineEffect()` で非同期副作用を宣言し、`defineLifecycle` トップレベルの `onEnter`（または遷移レベルの `effects`）に紐付けます。タイムアウトによる自動進行はトップレベルの `triggers` **オブジェクトマップ**で宣言します。

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // 1 回の試行タイムアウト。並行リース leaseMs は LifecycleRuntimeOptions で設定（既定 5 分）
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure は既定 retry: false のため、即座にリトライを終了して onFailure へ遷移
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', '1 回の決済上限額を超えています');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: '支払い待ち' },
    { name: 'paying', title: '決済処理中' },
    { name: 'paid', title: '支払い済み' },
    { name: 'shipped', title: '出荷済み', final: true },
    { name: 'cancelled', title: 'キャンセル済み', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

`ServiceProvider` 内で `@nocobase/lifecycle/jobs` の `createLifecycleJobs` を通じて [バックグラウンドジョブ](jobs.md) に接続し、副作用の非同期ディスパッチと 60 秒周期の巡回（リース回収 `reclaim` → タイマートリガー `runTriggers` → クリーンアップ `onSweep`）を行います。

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **通常の `Error` と `EffectFailure`**：通常の例外は `retry` ポリシーに従ってバックオフ付きで再試行されます。一方、`EffectFailure` は既定で `retry: false` のため即座に再試行を打ち切り `onFailure` を発火します（再試行したい場合は明示的に `{ retry: true }` を渡します）。
- **保留継続遷移の補償**：副作用の完了後に続く `onSuccess` / `onFailure` の遷移がロック競合などで失敗した場合、エンジンは保留継続遷移として永続化し自動でバックオフ再試行します（既定最大 10 回。上限到達後も `runtime.continueRun()` で手動復旧可能です）。`runtime.prune()` は既定で `succeeded` / `cancelled` のみを整理し、保留継続遷移を保持するレコードは決して削除しません。

## 応用：バージョン管理、進行中レコードの運用、マルチフロー調停

### マルチバージョン定義とパラメータースナップショット

ルールに非互換な変更を加える場合は、既存の定義をその場で書き換えず、同一 `key` で `version` を増やした新定義（例：`order_payment_v2`）を追加し、旧定義と同一の業務テーブルおよび `definitionField` を共有します。新規レコードは最新版に紐付き、進行中の旧レコードは元のバージョンのまま終了状態まで進みます。

運用者がパラメーターを動的に調整しつつ**既に進行中のレコードへ影響を与えない**ようにするには、定義に `parameterConfiguration` を宣言します（`triggers` を併用する場合は **`dueAtField` の宣言が必須** であり、未宣言だと読み込み時に `INVALID_DEFINITION` が送出されます。走査には `(stateField, dueAtField)` インデックスが使用されます。`parameterConfiguration` 未使用時、`runTriggers()` は同期パラメーターのみを参照し `changedAtField` から期限を計算します）。マイグレーションで `LIFECYCLE_PARAMETER_COLLECTIONS` の 6 つのパラメーターテーブルを作成したうえで、`StoredLifecycleParameters` を介して登録します。

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### 管理者による進行中操作とフロントエンドのリアルタイム連携

- **進行中操作（`management`）**：`management` ポリシーを宣言することで、権限に応じて `suspend` / `resume`（`onResume` 内での `tx.fire()` 呼び出しは禁止）および `reset` / `restartAt`（クリーンアップと再初期化を行う `onReenter` と併用）を許可できます。`runtime.history()` は管理者の `$manage` 記録を自動除外するため、管理詳細と履歴は `await runtime.managementDetails(key, recordId, actor, authorize)` から取得します。
- **空更新イベントに関する注意**：エンジンがトランザクション内で行ロックを取得する際、業務フィールドを変更しない空の `UPDATE` を実行するため、[データ変更イベント](../database/events.md) の `updated` コールバックが発火します。業務リスナー側では主要フィールドに実際の変化があるか比較してから後続処理を実行してください。
- **リアルタイム更新とフロントエンド連携**：`runtime.onChange(filter, listener)` を [リアルタイム通信](realtime.md) のトピックへ橋渡しすることで、フロントエンドを即座に更新できます。フロントエンドは `@nocobase/lifecycle/react`（`createLifecycleClient`、`useLifecycle`、`createLifecycleHook`）で標準 API に接続でき、フロー図の表示には既定テンプレートの `#components/lifecycle-diagram` を再利用できます。

### Pro 版マルチフロー調停

親レコードがある待機状態で複数の子フローを派生させ（例：メイン注文が `fulfilling` に入ったタイミングで倉庫ピッキングと不正審査の子レコードを同時起票）、子フローが条件を満たした時点で親レコードを自動進行させる場合は、Pro 版プラグイン `@nocobase/app-plugin-lifecycle-coordination` を使用します（Professional 版および Enterprise 版テンプレートでは既定でプリインストール済みですが無効のため、使用前に `server/plugins.ts` へ明示的に登録してください）。

- **待機状態と子レコードの紐付け**：`LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)` で親フローの待機状態を宣言します。子レコードには JSON フィールド `coordination` を用意しておく必要があります。
- **結論遷移の保護**：親フローの集約遷移には `manual: false` を宣言し、登録後に `coordinator.protect(parentLifecycle, [...])` を呼び出して調停器を経由しない外部からの直接発火を防ぎます。
- **集約と残余ブランチ**：`required` 成功しきい値または `coordinator.registerStrategy(...)` によるカスタム戦略に対応しています。子フローの終了状態で `coordinator.complete()` を呼び出すと、未完了の残余子ブランチは `remaining: 'retain' | 'cancel'` に従って保持または自動キャンセルされます。
- **再入と復旧**：親フローで `reset` / `restartAt` を有効にする場合は、`waitingState.onReenter` を必ず `management.onReenter` へ接続してください。アプリ起動時と `createLifecycleJobs` の `onSweep` 内で `coordinator.recover()` を呼び出し、調停台帳に触れる業務トランザクションは同時実行競合を自動再試行できるよう `coordinator.transaction()` で包みます。

## 単体テスト

`@nocobase/lifecycle/testing` にはインメモリストア、仮想クロック、インプロセス同期ディスパッチャーが内蔵されており、実データベースやバックグラウンドキューなしで前述の `orderPaymentV1` の副作用リトライバックオフとタイムアウト自動キャンセルを検証できます。

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

describe('order payment lifecycle', () => {
  it('retries failed payment charge and expires unpaid orders', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // 最初の 1 回の外部決済失敗をシミュレートし、バックオフ再試行を検証
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // タイムアウトによる自動キャンセルを検証
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## 関連ドキュメント

- [バックグラウンドジョブ](jobs.md)：`jobExecutorServiceToken`、`JobExecutor`、`ScheduleExecutor` の使い方
- [リアルタイム通信](realtime.md)：`runtime.onChange()` をフロントエンドのリアルタイム購読へ橋渡しする方法
- [ルート](routes.md)：標準の `ApiError` エラー返却と冪等書き込み API の規約
- [トランザクション](../database/transactions.md) と [データ変更イベント](../database/events.md)：データベーストランザクション境界とリポジトリ変更リスナーの注意点
- [レコードライフサイクル](../../../manual/foundation/lifecycles.md) と [概要](../../../manual/foundation/approvals/overview.md)：管理画面でのフロー確認と承認プラグインとの使い分け
- [テスト](../testing.md)：アプリ分離テスト環境の構成方法
