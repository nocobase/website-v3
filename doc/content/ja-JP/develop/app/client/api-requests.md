---
title: API リクエスト
metaDescription: "NocoBase 3 クライアントで useApiClient による業務・ストリーム・Repository API 呼び出し、TanStack Query・テンプレート useListData・resolveListState による URL 同期一覧、useSubmission・FeedbackForm・useToaster・createUuid・copyText の安全なフォーム送信を解説します。"
---

NocoBase 3 クライアントは `@nocobase/api-client`・内蔵 TanStack Query・URL 同期一覧フック・冪等レシート付き送信コントローラーを備えており、データ取得・ビュー間更新・重複送信防止・エラー表示を一貫した契約で実装できます。

## API Client によるリクエスト送信

### 業務 API、ストリーム応答、Repository API の呼び出し

コンポーネントでは `@nocobase/app-client` の `useApiClient()` でシングルトン `apiClientToken` を取得します。既定で `baseURL`（`config.get('api.baseURL') ?? resolveAppUrl('/api')`）と `credentials: 'include'` が設定され、リクエストごとに `Accept-Language: i18n.getLocale()` が自動付与されます。

`ApiClient` は 3 種類の呼び出し口を提供します。

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. カスタム HTTP ルート（既定 GET・Accept: application/json。json 指定時は Content-Type を自動設定）
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. ストリーム応答（既定 Accept: text/event-stream。非 2xx・204・body 欠如時は ApiClientError）
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. Repository API（POST /<collection>/<action>、response.data を自動アンラップ）
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany の戻り値 RemoteRepositoryQuery は PromiseLike<Order[]> かつ NDJSON AsyncIterable<Order>
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// NDJSON ストリーム反復（Accept: application/x-ndjson）。同一クエリで await と for await の混在や二重反復は QUERY_ALREADY_CONSUMED
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// 書き込みは idempotencyKey（Idempotency-Key ヘッダー）と ifVersion 楽観ロックに対応
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Priority shipment' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` は 9 アクション（`findMany`・`findOne`・`aggregate`・`groupBy`・`count`・`exists`・`createOne`・`updateOne`・`deleteOne`）に対応し、`@nocobase/repository-input` のビルダー群（`buildFilter`・`buildSelect`・`buildSort`・`buildAggregate`・`buildCreateValues`・`buildUpdateValues`）と組み合わせられます。

### ApiClientError、Toast 通知、URL 解決ヘルパー

- **`ApiClientError`**：非 2xx 応答で送出され、`status`・`payload`・`reason`（`payload.error.reason`）・`domain`・`requestId`（`x-request-id` または `payload.error.requestId`）・`retryAfter`（`retry-after`）を保持します。
- **標準 Toast フィードバック**：`useToaster()` が提供するメソッドは **`show(options)` と `close(id)` のみ**（`toaster.success()` や `toaster.error()` は存在しません）。エラー時は `errorToastOptions(error)` で `requestId` を自動引き継ぎます。

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// 成功時
toaster.show({ type: 'success', title: t('orders.saved') });

// エラー時
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **URL 解決**：`@nocobase/app-client` から `resolveAppBase()`（`<script id="nocobase-runtime-config">` の `app.basePath`）・`resolveAppUrl(path)`・`resolveAssetUrl(path)`（CDN 静的アセット対応）を利用できます。

## データ取得、一覧状態、URL 同期

### TanStack Query とテンプレート useListData のビュー間更新

`<AppClientProviders>` はルート最内層に `<QueryClientProvider>` を自動マウントし、`APP_QUERY_DEFAULTS`（`{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`）を適用しつつセッション切替時にキャッシュを自動初期化します。`useQuery` は [リアルタイム購読](realtime.md) の `refreshRealtimeQueries` と組み合わせて使えます。

既定テンプレートは `#hooks/use-list-data` と `#hooks/use-data-changes` も備えており、手動の `<Outlet context={{ reload }} />` なしで **ビュー間の自動同期** を行えます。

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// 一覧と詳細で共通 scopes を宣言
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// 保存成功後に変更を通知：単一 scope ビューは results で即時置換、重複ビューは merge または reload（非アクティブ画面は復帰時に遅延更新）
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` は `401`・`403`・`404` 応答時にキャッシュ済み `data` を自動で消去します。

### resolveListState による一覧状態の網羅マッピング

`@nocobase/app-client` の `resolveListState(snapshot, rowCount, filtered)` は一覧状態を 8 種類（`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`）へ正規化し、`listStateShowsData(state)` および `#components/list-feedback` の `<ListFeedback>` と連携します。

**スナップショット形状の違いに注意**：`resolveListState` が受け取る `ListSnapshot` は `{ data?, error?, isPending?, isFetching?, isPlaceholderData? }` です。TanStack Query の結果はそのまま渡せますが、テンプレートの `useListData`（`{ data, loading, error }` を返す）を使う場合は **`isPending` を明示マッピング** してください。

```ts
import { resolveListState } from '@nocobase/app-client';

// TanStack Query の場合
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// テンプレート useListData の場合
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### 絞り込み・ページング・並び替えの URL 永続化

既定テンプレートの `#hooks/use-list-location`（`useRouteSearches()` による `{ params, setParams, active }`）と `#hooks/use-table-url-state` を使用します。

- `useTableUrlState` は `TABLE_URL_KEYS`（`['page', 'pageSize', 'sort', 'order', 'orderBy']`）を管理し、`sortFormat: 'sort-order' | 'orderBy'` と `defaultSorting` に対応します。
- 最終ページの末尾行削除などでページ番号が範囲外になると検索条件を保ったまま自動補正します（ループ防止のため同一コンテキスト最大 2 回まで、超過時は `ListRecoveryError`）。
- 子ページからは `useAncestorSearch(pathname, publicKeys)` で親一覧のクエリを復元して戻れます。

## 安全なフォーム送信とインタラクションフィードバック

### useSubmission と Idempotency-Key による重複送信防止

書き込みフォームには `@nocobase/app-client` の `useSubmission({ scope, timeoutMs? })`（既定 `30_000` ms）を使用します。HTTP 互換の `createOperationKey()` と `@noble/hashes/sha2.js` による SHA-256 フィンガープリントで `{ key, digest }` のみを `sessionStorage` に保持します（フォーム本文は保存しません）。

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // クライアント側バリデーションは必ず submission.run() の前に実行する
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

サーバー側既定テンプレート `server/providers/submission.ts` は `repositoryIdempotencyToken`（`required: true`）を有効化し、1 時間ごとに期限切れレシートを掃除します。複数ステップ書き込みには `deriveSubmissionKey(key, label)` でステップ別キーを派生できます。

### リカバリー仕様、下書き保持、結果確定

`useSubmission` では次の 3 点を守ってください。

1. **バリデーションは `run()` の前に行う**：`execute` が正常終了（`return undefined` を含む）すると即座に `pending` と `sessionStorage` レシートが消去されます。`execute` 内で検証失敗時に早期 `return` すると、結果不明状態からの再試行中に元の冪等キーを失う原因になります。
2. **`recovering` と 4xx クリア例外**：コールバック第 4 引数 `recovering: boolean` がリカバリー再送中を示します。`ApiClientError` 発生時に `pending` が自動クリアされるのは **`!recovering` かつ `400 <= status < 500` かつ `reason` が `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']` 以外** の場合だけです。タイムアウト（`SubmissionTimeoutError`）・5xx・通信断・リカバリー中の 4xx では `pending` と下書きを保持し、再試行または `submission.acknowledgeOutcome('committed' | 'not-committed')` での確定を待ちます。
3. **競合保護**：未確定の `pending` が残ったまま入力を変更して送信すると `PendingSubmissionError` が送出されます。

### FeedbackForm と usePendingFeedback の利用

- **`<FeedbackForm>`（`#components/feedback-form`）**：`FormFeedback` と `formFeedbackErrors` を統合し、`error.payload.error.fieldViolations` を変更されていない対象フィールドへ自動マッピング、DOM 順で先頭のエラー項目へフォーカス（`field.reveal?.()` 呼び出し）、`values` / `savedValues` による `RouteOverlay` 破棄確認連携、送信中の `nocobase:form-submit` 通知を行います。
- **`usePendingFeedback(busy, identity?)` と `<PendingButton>`**：ちらつき防止のため `300ms` 後にスピナー表示、`10,000ms` 超過で `longWaiting: true` を立て、`busy` または `identity` の変化時に同期リセットします。

## HTTP・LAN 環境対応のブラウザーユーティリティ

ブラウザー標準の `crypto.randomUUID()` と `navigator.clipboard.writeText()` はセキュアコンテキスト（HTTPS / `localhost`）専用であり、LAN IP の HTTP 環境では失敗します。`@nocobase/app-client` の互換ヘルパーを使用してください。

### createUuid による UUID 生成

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // crypto.getRandomValues ベースで HTTP 環境でも動作
```

### copyText による安全なテキストコピー

`copyText(text, { container? })` は `navigator.clipboard.writeText` を優先し、HTTP 環境ではアクティブなダイアログ（または `container`）内の隠し `<textarea>` と `document.execCommand('copy')` へ同期フォールバックしてフォーカスと選択範囲を復元します。

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## 検証とテスト

結合・単体テストでは次の 4 点を検証してください。

1. **URL 状態の往復**：検索・並び替え・ページングが URL に保存され、詳細遷移後の戻りで復元されること、最終ページの末尾削除でページ番号が補正されること。
2. **一覧状態マッピング**：`401`・`403`・`500`・空データ・絞り込み 0 件が `resolveListState` で期待状態になり、`401/403` で旧データが消去されること。
3. **冪等送信とリカバリー**：`503 REQUEST_TIMEOUT` や応答欠損を模擬し、`pending` と下書き保持・同一 `Idempotency-Key` 再送・成功時の `sessionStorage` 削除を確認すること。
4. **HTTP 環境フォールバック**：非セキュアコンテキストで `createUuid()` と `copyText()` が機能し、`toaster.show(...)` で通知されること。

## 関連ドキュメント

- サーバー側カスタムルート、Zod 検証、`executeIdempotentMutation` の実装：[ルート](../server/routes.md)
- 統一レスポンス形式、エラーコード、ページネーション、`Idempotency-Key` 規約：[HTTP API 規約](../../reference/http-api.md)
- リアルタイムトピック通知で TanStack Query キャッシュを自動更新する：[リアルタイム購読](realtime.md)
- API 呼び出し前後のセッション状態管理と権限判定：[認証と認可](auth.md)
