---
title: リアルタイム購読
metaDescription: "NocoBase 3 クライアントで useRealtimeRefresh、refreshRealtimeQueries、useRealtimeReadiness、useRealtimeTopic、realtimeClientToken を用いてサーバーの WebSocket 無効化通知を購読し、バースト統合・初期読込競合防止・バックグラウンド切断・resync 復旧を実装します。"
---

NocoBase 3 クライアントのリアルタイム更新は、**サーバーからの単方向・軽量な無効化シグナル配信と認可済み HTTP API での再取得** を基本モデルとします。クライアント側に `publish()` はなく、データ更新はすべて [API リクエスト](api-requests.md) 経由で行い、サーバーが `tx.afterCommit(...)` 後にイベントを発行します（[サーバーリアルタイム通信](../server/realtime.md)）。

## クライアント構成と接続ライフサイクル

### 自動組み込み、遅延接続、セッション切替時の再接続

`CoreClientServiceProvider` がコンテナシングルトン `realtimeClientToken`（`@nocobase/app-client`）を自動登録するため、ページ側で WebSocket を手動生成する必要はありません。

- **URL 自動導出**：`config.get('api.realtimeURL')` を優先し、未指定時は `api.baseURL`（または `resolveAppUrl('/api')`）から同一オリジンの `/ws` を導出します（`http:` -> `ws:`、`https:` -> `wss:`）。
- **遅延接続と自動クローズ**：購読者が 0 件（`topics.size === 0`）の間は WebSocket を開かず、最後の購読が終了すると自動で `close()` します。`app.shutdown()` 時も `resolveIfCreated(realtimeClientToken)?.close()` が自動実行されます。
- **認証セッション同期**：`AuthenticationProvider` が `[session?.user.id, session?.session.id]` を監視し、サインイン・サインアウト・アカウント切替・パスワード変更に伴うセッション更新時に、`realtimeClientToken` が生成済みかつ `realtime.active` の場合のみ `realtime.reconnect()` を呼びます。初期画面表示は WebSocket 接続完了を待たず HTTP で即時マウントされます。

### 権限のリアルタイム失効とグローバル通信状態バー

既定テンプレートとコアプラグインには 2 つの標準連携が組み込まれています。

- **権限のリアルタイム無効化**：`AuthorizationServiceProvider` が起動時に `watchReadiness()` で `authorization:permissions-changed` と `authorization:permissions-changed:global` を購読し、イベント受信時や復旧時に `authz.invalidate()` を呼び出します。
- **グローバルネットワーク状態バー**：ログイン済みレイアウトの `<NetworkStatusBar />`（`SessionPreparation` の `<NetworkStatusRegion>` で有効化）が `navigator.onLine` と `useRealtimeConnectionState()` を監視し、オフラインや `'connecting' | 'reconnecting'` が `3,000` ms（`NETWORK_STATUS_DELAY_MS`）以上続くと、手動再試行ボタン（`realtime.reconnect()`）付きの非ブロッキングバナーを表示します。

## useRealtimeRefresh による画面再取得

### TanStack Query と refreshRealtimeQueries の連携

画面の自動再取得には `useRealtimeRefresh(topic, refresh, options?)` を使用します。TanStack Query と組み合わせる際は、素の `queryClient.invalidateQueries()` ではなく `@nocobase/app-client` の **`refreshRealtimeQueries(queryClient, filters, signal)`** を使ってください。

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: ({ signal }) =>
      api.repository<Order>('orders').findMany({ sort: ['-createdAt'], signal }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          Retry live updates
        </button>
      )}
      {/* ordersQuery.data を描画 */}
    </div>
  );
}
```

`refreshRealtimeQueries()` は 2 つの重要な問題を解決します。

1. **実行中クエリとの競合防止**：旧 HTTP 取得の進行中に無効化イベントが届いた場合、他オブザーバーの取得を壊さず進行中の `query.promise` 完了（`signal` による中断に対応）を待ってから再無効化・再取得し、古い応答による上書きを防ぎます。
2. **`401` / `403` での即時キャッシュ消去**：再取得で `ApiClientError` の `401` または `403` が返ると、即座に `query.setState({ data: undefined, dataUpdatedAt: 0 })` でキャッシュを消去して例外を再送出します。

### useListData 連携と Promise 返却の制約

`refresh(signal)` は内部で `callbacksRef` に保持されるため、インライン関数を渡しても再購読は発生しません。ただし次の 2 点に留意してください。

- **直列化とリトライには `Promise` 返却が必要**：`useListData().reload` のような `void` 返却の同期トリガーを渡しても再取得自体は起動できますが、`refresh(signal)` がリクエスト `Promise`（`refreshRealtimeQueries(...)` や `api.request({ ..., signal })`）を返さない限り、進行中追跡・重複抑止・失敗リトライは機能しません。
- **初回 `onReady` でキャリブレーション更新が走る**：購読直後にサーバーから初回の `subscribed` 応答を受け取ると、`useRealtimeRefresh` は初期 HTTP 読込と購読確立の隙間を埋めるために `scheduled.retry()` を 1 回実行します。初回二重取得を避けたい場合は後述の `useRealtimeReadiness` で初回クエリをゲートします。

### イベント統合、バックグラウンドタブ停止、一時障害リトライ

`useRealtimeRefresh` の主要オプション：

| オプション | 既定値 | 動作 |
| --- | --- | --- |
| `enabled` | `true` | `false` または `topic` が空（`null` / `undefined`）のとき一時停止・購読解除 |
| `delayMs` | `100` | バーストイベントをまとめる遅延（ms） |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | `0.5..1.0x` ジッター付き指数バックオフ再試行 |
| `shouldRetry` | `isTransientRefreshError` | ネットワーク障害・非 `ApiClientError`・`<400`・`>=500`・`408`・`429` を再試行し、`401`・`403`・`404` 等の 4xx は即停止 |
| `refreshIntervalMs` | 無効 | 任意の定期補正ポーリング間隔 |
| `onError` / `onStateChange` / `onSubscriptionError` / `onSubscriptionStateChange` | — | 再取得と購読の状態コールバック |

戻り値 `{ status, stale, failures, error, lastSuccessfulRefresh, retry }` の `status` は `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'` であり、`retry()` は購読と再取得の双方を再試行します。非表示タブではイベント受信時にダーティ印のみ付け、可視復帰（`visibilitychange`）またはオンライン復帰（`online`）時にまとめて 1 回再取得します。

## useRealtimeReadiness による初期読込競合の解消

初回 HTTP 取得と購読確立の間の取りこぼしを防ぎたい画面では、`useRealtimeReadiness(topics, onRecovery?)` で初回クエリを制御します。

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] });
  }, [queryClient]);

  // 購読 ACK を待機。1 秒（FALLBACK_MS）超過や切断時は HTTP を即開放し、後の復旧で refresh を呼ぶ
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: ({ signal }) => api.repository<Order>('orders').findMany({ signal }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

`useRealtimeReadiness` は初期表示を永遠にブロックしません。`1,000` ms（`FALLBACK_MS`）以内に ACK が届かない場合や、`realtime.state` が `'reconnecting' | 'closed'` の場合、あるいはトピックエラー発生時は即座に `true` を返して HTTP 表示を優先し、後で購読が確立・復旧した際に `onRecovery()` を呼び出します。空配列を渡すと即座に `true` を返します。

## 低レベル購読、接続状態、非 React シナリオ

### useRealtimeTopic と useRealtimeConnectionState

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**：サーバーイベント `{ type: 'event', eventId?, topic, payload, publishedAt }` を直接受信します。`{ enabled?, onReady?, onError?, onStateChange? }` に対応し、インラインコールバックで再購読しません。
- **`useRealtimeConnectionState()`**：`useSyncExternalStore` 経由でグローバル接続状態 `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` を返します。

### createRealtimeRefresh、watchReadiness、realtimeClientToken

React 外（`ServiceProvider` や複数トピックの調停モジュール）ではフレームワーク非依存のプリミティブを利用します。

- コンテナから `realtimeClientToken` を解決して `RealtimeClient`（`connected`・`active`・`state`・`ready`・`watch`・`subscribe`・`onOpen`・`onReady`・`onStateChange`・`onError`・`reconnect`・`close`）を操作します。
- `createRealtimeRefresh(refresh, options?)` で統合・可視性制御・指数バックオフ再試行スケジューラーを構築します。
- `watchReadiness(realtime, topics, options?)` で複数トピックの準備完了バリアと復旧コールバックを調停します。

同一トピックに複数ウォッチャーが登録されてもサーバー購読は 1 本に多重化されます。既に `subscribed` または `error` 状態のトピックへ後から参加したウォッチャーには、`queueMicrotask` で `onReady` または `onStateChange('error')` / `onError` が通知されます。

## 設定項目、実行時の注意点、検証テスト

1. **クライアント設定**：`api.realtimeURL`（独自 WebSocket URL）および `api.realtimeHiddenDisconnectMs`（非表示タブの自動切断猶予。既定 `600,000` ms＝10 分、`0` で無効）を設定できます。表示中は `30` 秒ごとに `ping`（`10` 秒 `pong` タイムアウト）を送り、非表示中は `ping` を止めて猶予超過後に `'idle'` 切断、可視復帰やオンライン復帰で自動再接続します。
2. **同期的なトピック名検証**：`watch()` と `subscribe()` は同期的に `validateRealtimeTopic`（`/^[a-z][a-z0-9:-]{0,127}$/`）を検証し、大文字やアンダースコアを含む場合は即座に `RealtimeProtocolError('INVALID_TOPIC')` を送出します。
3. **一時的エラーと恒久エラーの区別**：自動リトライ（既定 5 回、1〜30 秒ジッター付き）は `SUBSCRIPTION_TIMEOUT`（10 秒）・`AUTHORIZATION_TIMEOUT`・`AUTHORIZATION_BUSY`・`REALTIME_ERROR`・`SERVICE_CLOSED` のみ対象です。`FORBIDDEN`・`UNKNOWN_TOPIC`・`TOPIC_CLOSED`・`UNAUTHENTICATED` は `'error'` に留まり、`subscription.retry()` または再接続まで再試行しません。
4. **サーバー `resync` による復旧**：Enterprise 版 Redis ブローカー復旧などで `{ type: 'resync' }` を受信すると、ソケットを破棄して再接続し、全トピックを再購読して `onReady` を再発火します。
5. **単体テスト**：Vitest ではテスト用アプリの `realtimeClientToken` の `watch` をモックするか、`@nocobase/realtime/client` の `createRealtimeClient` とモック WebSocket を組み合わせて、イベント統合・`401/403` キャッシュ消去・`useRealtimeReadiness` の 1 秒フォールバックを検証します。
