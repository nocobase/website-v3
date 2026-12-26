---
title: ステートマシン
metaDescription: "NocoBase 3 で @nocobase/lifecycle と Pro 版 @nocobase/app-plugin-lifecycle-coordination を使い、業務レコードのステートマシン・トランザクションフック・非同期副作用・タイマートリガー・バージョンとパラメータースナップショット・管理者による進行中操作・マルチフロー調停を実装します。"
---

`@nocobase/lifecycle` は、複数リクエストにまたがり人の操作・外部コールバック・時間条件で進行する長期業務プロセス（注文決済と出荷、経費精算、サポートチケットなど）をコードファーストで定義するレコードステートマシンエンジンです。待機中は業務テーブルの状態列を永続化するだけでよく、常駐タスクを占有しません。

## 位置づけと主要概念

- **人手承認ワークフローとの違い**：`@nocobase/lifecycle` はコードでルールを定義し業務テーブルの状態を直接駆動するドメインステートマシン向けです。フォーム起点のビジュアル承認設計・合議・承認者追加が必要な場合は承認プラグイン（`@nocobase/app-plugin-approvals` および Pro 版 `approvals-pro`。[承認の概要](../../../manual/foundation/approvals/overview.md) を参照。旧 `@nocobase/app-plugin-approval` は非推奨）を使用します。
- **パッケージ構成とエントリーポイント**：`@nocobase/lifecycle` は既定のコア `ServiceToken` を持たず、アプリやプラグイン側で 4 つのサブエントリーを組み合わせて構成します。
  - `@nocobase/lifecycle`：定義、ランタイム、リポジトリ向けストアアダプター、エラーマッピング、パラメーターストア。
  - `@nocobase/lifecycle/jobs`：`createLifecycleJobs`。非同期副作用と定期巡回を [バックグラウンドジョブ](jobs.md) に統合。
  - `@nocobase/lifecycle/react`：`createLifecycleClient`、`useLifecycle`、`createLifecycleHook`。
  - `@nocobase/lifecycle/testing`：`createLifecycleTestKit`、`MemoryLifecycleStore`、`InProcessDispatcher`。
- **プラグイン依存の制約**：プラグインから利用する場合は必ず `@nocobase/lifecycle` を **`peerDependencies`** に宣言してください。プロセス内でクラス定義が単一化され、`instanceof LifecycleError` や `instanceof EffectFailure` がプラグイン境界をまたいで正しく動作します。

## 状態、遷移、フックの宣言

### 状態グラフ、条件ガード、複数分岐

`defineLifecycle()` で対象コレクション・状態・遷移・ガードを宣言します。定義の読み込み時点で静的グラフ検証が即座に実行されます。

- 識別子（ライフサイクル名・状態名・遷移名）は `/^[A-Za-z][A-Za-z0-9_.:-]*$/` に一致する必要があります。
- すべての状態は `initial`（または `initialStates`）から到達可能でなければなりません。`final: true` の終了状態には出ていく遷移や `onLeaveState` を定義できず、非終了状態には少なくとも 1 つの出力遷移が必要です。
- `to` に複数の遷移先配列を指定した場合は、遷移先を決定する `route()` 関数が必須です。
- **必須ルール**：同一定義に `parameterConfiguration` と `triggers` を両方宣言する場合、**`dueAtField` の指定が必須** です。省略すると読み込み時に `INVALID_DEFINITION` が送出されます。

`guard` は `boolean`、拒否理由文字列、または構造化された `GuardVerdict`（`{ code, message, kind: 'permission' | 'precondition' }`）を返せます。別プラグインから `runtime.addGuard(lifecycle, transitions, guard)` で横断ガードを追加することもできます。

```ts
import {
  defineLifecycle,
  describeLifecycle,
  toMermaid,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'cancelled' | 'shipped';
  statusChangedAt: string;
  lifecycleVersion: number;
  lifecycleDefinition: string | null;
  paymentDueAt: string | null;
  amountCents: number;
  paidAmountCents?: number;
  cancelReason?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: {
    paymentTimeoutMinutes: number;
    autoCancelMinAmountCents: number;
  };
}

export const orderPaymentV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_payment_v1',
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  definitionField: 'lifecycleDefinition',
  dueAtField: 'paymentDueAt',
  parameters: {
    paymentTimeoutMinutes: 30,
    autoCancelMinAmountCents: 0,
  },
  states: {
    pending: { label: '支払い待ち' },
    paying: { label: '決済処理中', onEnter: ['createPaymentCharge'] },
    paid: { label: '支払い済み' },
    shipped: { label: '出荷済み', final: true },
    cancelled: { label: 'キャンセル済み', final: true },
  },
  transitions: {
    startPayment: {
      from: 'pending',
      to: 'paying',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: '注文金額は 0 より大きい必要があります',
              kind: 'precondition',
            },
    },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      accept: { paidAmountCents: { type: 'number', required: true } },
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: {
      from: 'paid',
      to: 'shipped',
    },
    cancel: {
      from: ['pending', 'paying'],
      to: 'cancelled',
      accept: { cancelReason: { type: 'string', maxLength: 200 } },
      set: ({ input }) => ({
        cancelReason: typeof input.cancelReason === 'string' ? input.cancelReason : undefined,
      }),
    },
  },
});

// UI 図表やドキュメント向けに記述ビューや Mermaid 記法を出力
const mermaidSource = toMermaid(describeLifecycle(orderPaymentV1));
```

### トランザクション内の状態フックと遷移フック

状態フックと遷移フックはすべて遷移トランザクション内で同期実行され、いずれかが例外を投げると遷移全体がロールバックされます。実行順は次のとおりです。

1. `onLeaveState`（遷移元状態のフック、次にライフサイクル共通フック）。
2. `onEnterState`（遷移先状態のフック、次にライフサイクル共通フック。コンテキスト経由で `afterEntry()` を登録可能）。
3. `onTransition`（当該遷移のフック）。
4. 遷移先状態の `onEnter` 副作用実行レコードをキュー登録。
5. 手順 2 で登録されたすべての `afterEntry()` コールバックを実行。

### 入力検証、フィールド制約、組み込み検証ルール

- `accept` で許可する入力フィールドと基本制約を宣言し、`validate` で複数項目にまたがる業務検証を記述します（`InputProblem[]` を返すと `INVALID_INPUT` で拒否）。
- `set` で遷移と同時に業務テーブルへ書き込む列を計算します。
- **ライフサイクル所有列の保護**：`accept`・`set`・`create` 初期値・管理者 `management.set` のいずれからも、ライフサイクル所有列（`stateField`・`changedAtField`・`versionField`・`definitionField`・`dueAtField`・管理状態列）は書き換えできません。

## データ永続化とアプリ組み込み

### 必須テーブル、インデックス、ストアアダプター

`@nocobase/lifecycle` は純粋なライブラリであり **DB マイグレーションを同梱しません**。ホストアプリまたはプラグイン側で業務テーブルの列と補助テーブル（名前定数は `LIFECYCLE_COLLECTIONS` と `LIFECYCLE_PARAMETER_COLLECTIONS` で提供）を作成します。

| テーブル / コレクション | 必須列とインデックス |
| --- | --- |
| 業務テーブル（例：`orders`） | `stateField`（既定 `status`）、`changedAtField`（`datetimeTz`）、`versionField`（整数、既定 `0`）。必要に応じて `definitionField`（null 可文字列）、`dueAtField`（null 可 `datetimeTz`、複合インデックス `(stateField, dueAtField)`）、管理 JSON 列と `<field>Revision` 整数列 |
| `lifecycleTransitions` | 非 null の `requestKey`（`requestId ?? '$v:' + version`）、一意インデックス `(lifecycle, recordId, version)`（`management` 有効時は `(lifecycle, recordId, version, journalRevision)` とし、`management` JSON と `journalRevision` 既定 `0` を追加）、一意インデックス `(lifecycle, recordId, requestKey)` |
| `lifecycleEffectRuns` | `status`（`queued`・`running`・`succeeded`・`failed`・`dead`・`cancelled`）、`stayBound`、`continuation`、インデックス付き `continuationDueAt` および `continuationAbandonedAt` |
| `lifecycleCreationRequests` | `runtime.create(..., { requestId })` で冪等作成を使う場合に必須（テーブル名は `creationRequestsCollection` で変更可） |
| パラメーターテーブル（6 種） | `StoredLifecycleParameters` 使用時に `LIFECYCLE_PARAMETER_COLLECTIONS` の 6 テーブルを作成 |

`@nocobase/db` へは `createRepositoryLifecycleStore(database, { connection?, collections? })` で接続し、単体テストでは `MemoryLifecycleStore` を使用します。

### ランタイム登録、サービス注入、権限マッピング

サービスプロバイダーやプラグイン内で `LifecycleRuntime` を組み立て、定義を登録します。

```ts
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
  lifecycleErrorFields,
} from '@nocobase/lifecycle';

const store = createRepositoryLifecycleStore(database);
const runtime = new LifecycleRuntime({ store, dispatcher });

runtime.register(orderPaymentV1, {
  // SQLite のデッドロックを防ぐため、必ずトランザクションハンドルを受けるファクトリーで注入
  services: (txHandle) => ({
    paymentGateway: createPaymentGateway(txHandle),
  }),
});
```

組み込み時は次の 3 点に注意してください。

1. **SQLite デッドロックの罠**：`services` は必ず **ファクトリー関数 `(transactionHandle) => ...`** として登録し、ガードやフック内の DB アクセスがすべて同じトランザクション接続を経由するようにしてください。トランザクション内で外側の `database` を直接叩くと SQLite でデッドロックします。
2. **エラーコードと HTTP ステータスの変換**：ルート側のエラーハンドラーで `lifecycleErrorFields(error)` を呼び出します。`GUARD_REJECTED` は既定で `PERMISSION_DENIED`（`403`）となり、すべてのブロッカーが `kind: 'precondition'` の場合のみ `FAILED_PRECONDITION`（`400`）にマップされます。
3. **冪等 `requestId` の規則**：呼び出し側 `requestId` は `'$'` で始められません（内部バージョンキー用）。同一 `requestId` を異なる内容で再利用すると、`fire()` と `create()` では `REQUEST_REUSED`（`400`）、`management.manage()` では `CONFLICT`（`409`）が送出されます。

## 非同期副作用とタイマートリガー

### Effect の定義、リース、EffectFailure

外部決済 API 呼び出しや重い処理は `defineEffect()` で定義して状態の `onEnter` に割り当てます。副作用はコミット後に非同期実行されるため、遷移レスポンスをブロックしません。

```ts
import { defineEffect, EffectFailure } from '@nocobase/lifecycle';

const createPaymentCharge = defineEffect<OrderLifecycleTypes>({
  name: 'createPaymentCharge',
  leaseMs: 300_000, // 既定リース 5 分
  retry: { attempts: 3, delayMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure は既定 retry: false。即座にリトライを止め onFailure を実行
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', '1 回の決済上限を超えています');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});
```

- **通常の `Error` と `EffectFailure` の違い**：通常の `Error` は `retry` ポリシーに従って指数バックオフ再試行されます。一方 `EffectFailure(code, message, { details?, retry? })` は **既定で `retry: false`** であり、業務上の確定拒否を即座に `onFailure` へ流します（一時障害として再試行したい場合のみ `{ retry: true }` を明示します）。
- **リース回収**：1 回の実行は既定で `300,000` ms（5 分）のリースを保持します。実行中にワーカーが異常終了しても、リース期限切れ後に `reclaim()` が自動回収して再投入します。

### 保留継続遷移の補償と履歴クリーンアップ

外部処理が成功または確定失敗した直後、ランタイムは `onSuccess` または `onFailure` の継続遷移を発火します。この DB コミットが一時的なロック競合などで失敗しても外部処理を再実行せず、`PendingContinuation` として永続化します。

- 定期巡回 `reclaim()` が保留継続遷移を自動再試行します（初回 1 分・倍率 2・上限 1 時間・最大 10 回。上限到達後は `continuationAbandonedAt` を記録し、運用者が `runtime.continueRun(lifecycle, recordId, runId)` で手動再開可能）。
- 待機中・実行中の副作用は `runtime.cancelRun()` で取り消せます。古い実行履歴は `runtime.prune({ olderThan, statuses? })` で整理します（`statuses` 既定値は `['succeeded', 'cancelled']` で、**保留継続遷移を持つレコードは決して削除しません**）。

`@nocobase/lifecycle/jobs` の `createLifecycleJobs` で [バックグラウンドジョブ](jobs.md) へ接続します。

```ts
import { createLifecycleJobs } from '@nocobase/lifecycle/jobs';
import { jobExecutorsToken } from '@nocobase/app-server/jobs';

const executors = container.resolve(jobExecutorsToken);
const lifecycleJobs = createLifecycleJobs({
  jobs: executors.getJobExecutor('orders-lifecycle'),
  schedule: executors.getScheduleExecutor('orders-lifecycle'),
  jobName: 'orders/lifecycle-effect',
  sweepEveryMs: 60_000, // 既定 60 秒ごとに reclaim -> runTriggers -> onSweep を実行
  onSweep: async () => {
    const cutoff = new Date(Date.now() - 30 * 86_400_000);
    await runtime.prune({ olderThan: cutoff });
  },
});

const runtime = new LifecycleRuntime({ store, dispatcher: lifecycleJobs });
// 全定義登録後に start()：setup 前にジョブ登録し runtime.recover() を実行
await lifecycleJobs.start(runtime);
```

リトライのバックオフ待機はプロセス内 `setTimeout` で行われますが、待機中にプロセスが再起動しても永続化済みレコードが起動時の `recover()` と `reclaim()` で自動復旧します。

### タイマートリガーと dueAtField

支払い期限切れによる自動キャンセルなどの時間駆動遷移は `triggers` で定義し、`runtime.runTriggers()`（既定 `batchSize: 100`）で定期走査します。

```ts
triggers: [
  {
    name: 'expireUnpaidOrder',
    state: 'pending',
    after: ({ parameters }) => parameters.paymentTimeoutMinutes * 60_000,
    transition: 'cancel',
    input: { cancelReason: '支払い期限切れにより自動キャンセル' },
  },
],
```

パラメーター設定の有無によって走査方式が異なります。

- **`parameterConfiguration` 未使用時**：`runTriggers()` は同期オーバーライドのみを参照し（**非同期 `parameterProvider` は無視**）、`changedAtField` から期限を計算します。
- **`parameterConfiguration` 使用時**：`dueAtField` が必須です。状態遷移時にレコードごとの凍結済みパラメータースナップショットから `dueAtField` を書き出し、`runTriggers()` が `(stateField, dueAtField)` インデックスを直接走査します。

## バージョン管理とパラメータースナップショット

### 複数バージョンの定義とレコード紐付け

承認段階の追加やガード条件の破壊的変更を行う場合は、稼働中の旧定義を上書きせず新バージョン（例：`order_payment_v2`）を追加し、同一コレクションと `definitionField` を共有します。

- 新規レコードは最新の定義名を `definitionField` に自動紐付けします。
- 進行中の既存レコードは紐付けられた旧定義のまま終了状態まで進みます。
- API や画面では `lifecycleDescriptionView()` または `lifecycleDescriptionViewAsync()` でレコードごとの適用バージョン定義を取得します。

### パラメーター設定ストアと冪等作成

期限や金額しきい値、審査担当者設定を運用中に変更しつつ **進行中レコードへの影響を防ぎたい場合** は、`parameterConfiguration`（および `triggers` 併用時の `dueAtField`）を宣言し `StoredLifecycleParameters` を接続します。

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});

// requestId 指定の作成は通信リトライ時にも重複レコードを作らない
const created = await runtime.create(
  'order_payment_v2',
  { amountCents: 19_900 },
  { actor: { id: userId }, requestId: idempotencyKey },
);
```

作成時にパラメーターのスナップショットが凍結され、`lifecycleCreationRequests` テーブルにより同一 `requestId` の重複作成を防止します。

## 管理者による進行中操作とリアルタイム連携

### ポリシー宣言、一時停止・再開、リセット再入

滞留した進行中レコードを権限ある管理者が介入できるよう、`management` ポリシーで 4 種の操作を許可できます。

- `suspend` / `resume`：進行の一時停止と再開。`onResume` フック内では `tx.fire()` の呼び出しが禁止されており、例外送出時は再開がロールバックされます。
- `reset` / `restartAt`：初期状態または指定の中間状態へ戻し、`onReenter` フックで関連状態の掃除や再初期化を行います。

運用上、次の 2 点に留意してください。

1. **`runtime.history()` は `$manage` 履歴を除外する**：通常の業務タイムラインには業務遷移のみ返ります。管理者介入の監査ログは `runtime.managementDetails(lifecycle, recordId).history` から取得します。
2. **行ロック用の空更新がリポジトリ変更イベントを発火する**：内部の `lockInstance` は行ロック取得のため業務列を変えない空 `UPDATE` を実行するため、`@nocobase/db` の `onRepositoryMutation` `updated` イベントが発火します（[イベントとライフサイクルフック](../database/events.md) を参照）。業務リスナーでは対象フィールドの実際の差分を確認してから処理してください。

### 変更イベントとクライアント Hook 組み込み

`LifecycleRuntime` はプロセス内のベストエフォートイベントとして `runtime.on('completed' | 'entered' | 'announce', listener)` と `runtime.onChange(filter, listener)` を提供します。`runtime.onChange()` を [リアルタイム通信](realtime.md) のトピックへ橋渡しすることで、ポーリングだけに頼らず画面を即時更新できます。

フロントエンドでは `@nocobase/lifecycle/react` を利用します。

- サーバー側プラグインで標準ルート（`GET <basePath>/<lifecycle>/lifecycle`、`GET .../:id`、`POST .../:id/fire`、`POST .../:id/effectRuns/:runId/{retry,continue,cancel}`）を公開します。
- クライアントでは `createLifecycleClient`、`useLifecycle`（既定ポーリング間隔 `refreshMs: 4_000` ms。リアルタイム連携時は調整可能）、`createLifecycleHook` でボタン状態とエラー表示を駆動します。
- 状態遷移図の表示には既定テンプレートの `#components/lifecycle-diagram` コンポーネント（`presentation="process"` および `configuration` 表示に対応。利用ガイドは [ライフサイクル管理](../../../manual/foundation/lifecycles.md)）を利用できます。

## Pro 版マルチフロー調停

親レコードが待機状態で複数の子ライフサイクルを並列起動し（例：注文が `fulfilling` に入った際に倉庫ピッキングと不正検知の子フローを同時起動）、子フローの結果集計に応じて親を自動進行させる場合は、Pro 版プラグイン **`@nocobase/app-plugin-lifecycle-coordination`**（`edition: "pro"`、`pluginPolicy: "preinstall-only"`）を使用します。

サーバー専用プラグインとして `lifecycleCoordinations` テーブルマイグレーションを同梱し、`LifecycleCoordinator`・`CoordinationConflict`・`COORDINATION_COLLECTION`・`createRepositoryCoordinationStorage` をエクスポートします。

- **待機状態と子レコードの紐付け**：親定義で `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)` を定義し、子定義には正確なバージョン名を指定します。子テーブルには JSON 列 `coordination` が必要で、最大ネスト深度は `16` です。
- **結論遷移の保護**：親の結論遷移は必ず `manual: false` で宣言し、登録直後に `coordinator.protect(parentLifecycle, ['allFulfilled', 'fulfillmentFailed'])` を呼び出します。`AsyncLocalStorage` による使い捨て許可トークンで、調停器以外からの直接発火を遮断します。
- **集計戦略と残余ブランチ処理**：`required` 完了数しきい値、または `coordinator.registerStrategy({ name, version, ... })` でバージョン管理されたカスタム集計戦略を利用できます。子フローの終了フックで `coordinator.complete()` を呼ぶとコミット後に親が確定され、未完の残余ブランチは `remaining: 'retain' | 'cancel'` に従います（キャンセル失敗時は `1s`〜`5m` バックオフで再試行）。
- **再入・復旧・デッドロック再試行**：親で `management.reset` または `restartAt` を有効にする場合、`waitingState.onReenter` を `management.onReenter` に組み込む必要があり、未設定だと `protect()` が起動時にエラーを投げます。ホストアプリは起動時と `onSweep` 内で `coordinator.recover()` を実行し、調停台帳に触れるトランザクションは `coordinator.transaction()` で包みます（楽観ロック競合・DB デッドロックを最大 `5` 回自動再試行）。

## 検証とテスト

`@nocobase/lifecycle/testing` はインメモリストア・仮想クロック・インプロセスディスパッチャーを備えており、DB やジョブワーカーを起動せずにガード・副作用リトライ・バックオフ時間・タイムアウトトリガーを検証できます。

```ts
import { describe, expect, it } from 'vitest';
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';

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

    // start() で作成検証と定義バージョン紐付けを含めて初期化
    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // 最初の 1 回だけ決済呼び出しを失敗させてバックオフ再試行を検証
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    // 仮想クロックを進めて期限到来分のリトライを実行
    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // タイムアウトトリガーの検証
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```
