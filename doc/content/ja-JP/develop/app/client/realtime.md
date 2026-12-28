---
title: リアルタイム購読
metaDescription: "NocoBase 3 クライアントで useRealtimeRefresh、refreshRealtimeQueries、useRealtimeReadiness、useRealtimeTopic、realtimeClientToken を段階的に活用します：ページのリアルタイム更新、初期読込競合の解消、非 React サービスでの再利用、クライアント設定、バックグラウンド休止、resync 復旧。"
---

NocoBase 3 クライアントのリアルタイム購読は、**サーバーからの単方向で軽量な無効化シグナル配信と、認可済み HTTP API 経由での正規データ再取得**というモデルに従います。クライアント側には `publish()` メソッドはありません。アプリコンテナには遅延接続のグローバルシングルトン `realtimeClientToken` が既定で登録されており、認証状態切替時の再接続、権限のリアルタイム失効、オフライン通知バーが標準搭載されているため、ページ側で WebSocket を手動管理する必要はありません。

> [!TIP]
> 業務データの書き込みとスナップショット取得はすべて [API リクエスト](api-requests.md) 経由で行います。サーバー側でトピックを宣言し、リソース単位の再認可を行ってトランザクション確定後にシグナルを発行する方法は [リアルタイム通信](../server/realtime.md) を参照してください。

## クイックスタート：`useRealtimeRefresh` で画面ビューを更新する

ほとんどの業務ページでリアルタイム更新を導入するには、`@nocobase/app-client` の `useRealtimeRefresh` と `refreshRealtimeQueries` を組み合わせるだけです。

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
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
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
          リアルタイム更新を再試行
        </button>
      )}
      {/* ordersQuery.data を描画 */}
    </div>
  );
}
```

### 利用時の 3 つの基本ルール

1. **TanStack Query と組み合わせる際は素の `invalidateQueries` ではなく必ず `refreshRealtimeQueries` を使う**：古い HTTP リクエストの通信中に無効化イベントが届いた場合、`refreshRealtimeQueries()` は他のオブザーバーを乱暴にキャンセルせず進行中の `query.promise` 完了（自身の `signal` には応答）を待ってから正確に再取得し、古い応答で新しい状態が上書きされるのを防ぎます。再取得で `ApiClientError` の `401` または `403` が返った場合は、即座に機密キャッシュを消去して例外を再送出します。
2. **`refresh(signal)` は実際の通信 `Promise` を返し、例外を握りつぶさない**：インラインコールバックは内部の `callbacksRef` で安定保持されるため再購読は起きませんが、`Promise` を返さない同期トリガー（既定テンプレートの `useListData().reload` など）を渡したり、コールバック内で例外を `catch` して `undefined` にしたりすると、スケジューラーによる直列化、失敗状態の追跡、自動リトライが機能しなくなります。
3. **初回 `onReady` による自動キャリブレーション**：`useRealtimeRefresh` をマウントした後、サーバーから初回の `subscribed` 確認フレームを受信すると、初期 HTTP 取得と購読確定の隙間を埋めるために 1 回キャリブレーション更新が走ります。初回の二重リクエストを完全に避けたい場合は、後述の `useRealtimeReadiness` を使用してください。

### デバウンス統合、バックグラウンド一時停止、リトライ設定

`useRealtimeRefresh(topic, refresh, options?)` は次の主なオプションをサポートします。

| オプション | 既定値 | 説明 |
| --- | --- | --- |
| `enabled` | `true` | `false` または空の `topic`（`null` / `undefined`）を渡すと一時停止し購読を解除 |
| `delayMs` | `100` | 短時間に集中したイベントをまとめるデバウンス窓（ミリ秒） |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | 一時的な更新失敗時の指数バックオフリトライ（`0.5..1.0x` のランダムジッター付き） |
| `shouldRetry` | `isTransientRefreshError` | 既定ではネットワークエラー、非 `ApiClientError`、`<400`、`>=500`、`408`、`429` をリトライし、`401`、`403`、`404` などその他の 4xx は即座に停止 |
| `refreshIntervalMs` | 無効 | 任意の低頻度定期キャリブレーション間隔（業務の復旧要件に応じて有効化） |
| `onError` / `onStateChange` | — | 更新例外とスケジューラー状態変化のコールバック |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | 購読認可失敗と購読状態変化のコールバック（更新失敗とは独立） |

戻り値 `{ status, stale, failures, error, lastSuccessfulRefresh, retry }` の `status` は `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'` のいずれかを取り、`retry()` を呼ぶと下層の購読と更新スケジューラーの双方を再試行します。ページがバックグラウンドタブへ移っている間は、届いたイベントでダーティ状態のみを記録して HTTP リクエストを発行せず、フォアグラウンド復帰（`visibilitychange`）時には非表示期間中に保留イベントやリトライ可能な失敗があった場合のみまとめて再取得します。ネットワーク復旧（`online`）時は能動的に 1 回検証を行います。`'failed'` 状態に入った後は、新たに通常イベントが届いても自動で失敗状態は解除されず、`retry()` の呼び出し、トピックの再 `onReady`、または一時エラーに対するフォアグラウンド復帰／オンライン復帰時のリトライによって回復します。

## 必要に応じた応用：初期読込競合、生イベント受信、非 React シナリオ

### `useRealtimeReadiness` で初期読込競合を解消する

権限管理やチケット取得キューなどリアルタイム性が極めて重要な画面では、`useRealtimeReadiness(topics, onRecovery?)` で初回 HTTP スナップショットをゲートし、全トピックの購読準備が完了してから初回クエリを発行します。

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
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error('Failed to refresh orders.', error);
    });
  }, [queryClient]);

  // 購読確認を待機。1 秒（FALLBACK_MS）超過や接続異常時は HTTP 取得を即解放し、復旧後に refresh を実行
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **初回表示を永遠にブロックしない**：`1,000` ms（`FALLBACK_MS`）以内に確認が届かない場合、接続が `'reconnecting' | 'closed'` の場合、またはいずれかのトピックで購読エラーが発生した場合は、`useRealtimeReadiness` が即座に `true` を返して HTTP の初回表示を進め、後から購読が確立または復旧したタイミングで `onRecovery()` を呼び出して取りこぼしを補完します。空配列を渡した場合は即座に `true` を返します。
- **例外処理とバースト対策**：`useRealtimeTopic` から `refreshRealtimeQueries()` を直接起動する場合は、上記の `.catch(...)` のように必ず rejection を捕捉してください。イベントが短時間に集中しデバウンス統合や一時エラーリトライが必要な画面では、後述の `createRealtimeRefresh` と組み合わせて制御します。

### 生イベントと接続状態を直接受け取る

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**：サーバーの生イベント `{ type: 'event', eventId?, topic, payload, publishedAt }` を直接受信します。ペイロードに応じた局所状態更新やインタラクション通知に適しており、`{ enabled?, onReady?, onError?, onStateChange? }` に対応してインラインコールバックでも安定動作します。
- **`useRealtimeConnectionState()`**：`useSyncExternalStore` を使ってグローバルな接続状態 `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` を購読します。

### 非 React モジュールと複数オブザーバーの共有

React コンポーネントツリーの外側（クライアント側の `ServiceProvider`、アプリ内受信箱サービス、複数トピックを一元調整するモジュールなど）では、`@nocobase/app-client` がエクスポートするフレームワーク非依存プリミティブを直接使用します。

- コンテナから `realtimeClientToken` を解決して `RealtimeClient`（`watch(topic, options)`、`subscribe(topic, listener)`、`reconnect()`、`close()` および状態監視メソッドを提供）を取得します。
- `createRealtimeRefresh(refresh, options?)` でイベント統合、可視性対応、指数バックオフリトライを再利用し、`watchReadiness(realtime, topics, options?)` で複数トピックの準備完了バリアを調整します。ホスト停止時は必ず双方のクリーンアップハンドルを解放してください。
- **単一購読の共有**：複数のコンポーネントやサービスが同一トピックを同時に購読しても、クライアント側で**サーバーへの 1 本の購読**を自動共有します。既に準備完了またはエラー状態にあるトピックへ後から参加したオブザーバーには、`queueMicrotask` 経由で非同期に `onReady` または `onStateChange('error')` / `onError` が通知されます。

## 組み込みの接続管理、設定、トラブルシューティング

### 自動組み込みと標準のグローバル機能

- **遅延接続と自動解放**：`CoreClientServiceProvider` が登録する `realtimeClientToken` は、既定で `api.realtimeURL` または `api.baseURL` から同一オリジンの `/ws` アドレスを導出します（`http:` は `ws:`、`https:` は `wss:` に変換）。購読が 1 件もない間は WebSocket 接続を開かず、最後の購読が閉じられると自動で接続を解放し、`app.shutdown()` 時にも後始末を行います。
- **認証切替時の自動再接続**：`AuthenticationProvider` が `[session?.user.id, session?.session.id]` を監視しており、サインイン、サインアウト、アカウント切替、パスワード再設定によるセッション更新時に、リアルタイムクライアントが生成済みかつアクティブな購読を持つ場合は自動で `realtime.reconnect()` を呼び出します。ページの初期描画が WebSocket ハンドシェイクを待ってブロックされることはありません。
- **組み込みの権限失効とオフライン通知バー**：`AuthorizationServiceProvider` は起動時に `watchReadiness()` で権限変更トピックを購読し、変更や再接続復旧時に権限キャッシュを即座に更新します。ログイン済みレイアウトの `<NetworkStatusBar />` は、オフラインまたは `'connecting' | 'reconnecting'` が `3,000` ms（`NETWORK_STATUS_DELAY_MS`）を超えて続いた場合に非ブロッキングの上部バーを表示し、接続不安定時には手動再試行ボタン（`realtime.reconnect()` を実行）を提供します。

### クライアント設定、バックグラウンド休止、エラーコード境界

1. **クライアント設定項目**：`config.yml` の `client.api` 配下で `realtimeURL`（カスタム WebSocket エンドポイント）と `realtimeHiddenDisconnectMs`（バックグラウンドタブが連続して非表示になった後に休止切断するまでの時間。既定 `600,000` ms＝10 分、`0` で無効）を実行時設定でき、サーバーがページ配信時に即時注入するためフロントエンドの再ビルドは不要です。ソースコード側の既定値を変更したい場合は `client/config/api.ts` を編集します（ソース変更後はフロントエンドアセットの再ビルドが必要です）。
2. **フォアグラウンド維持とバックグラウンド休止**：ページがフォアグラウンドにある間、クライアントは 30 秒ごとにアプリ層 `ping` を送信します（10 秒の `pong` タイムアウトで再接続）。バックグラウンドへ移るとブラウザー主導の `ping` を止め（サーバー側のネイティブハートビートで維持）、連続非表示時間が `realtimeHiddenDisconnectMs` に達すると能動的に切断して `'idle'` となり、フォアグラウンド復帰や再オンライン時に自動で再接続して `onReady` を発火します。
3. **同期的なトピック名検証**：`watch()` と `subscribe()` はトピック名を正規表現 `/^[a-z][a-z0-9:-]{0,127}$/` で同期検証します。大文字やアンダースコアを含めると**同期的に `RealtimeProtocolError('INVALID_TOPIC')` を送出**します。
4. **一時エラーと恒久エラーの区別**：自動の指数バックオフリトライ（既定 5 回、1 秒〜30 秒ジッター付き）が行われるのは `SUBSCRIPTION_TIMEOUT`（既定 10 秒）、`AUTHORIZATION_TIMEOUT`、`AUTHORIZATION_BUSY`、`REALTIME_ERROR`、`SERVICE_CLOSED` のみです。`FORBIDDEN`、`TOPIC_NOT_FOUND`、`TOPIC_CLOSED`、`AUTHENTICATION_REQUIRED` は恒久エラーであり、明示的に `retry()` を呼ぶかセッション切替による再接続が起きるまで `'error'` 状態に留まります。
5. **サーバー `resync` 復旧と単体テスト**：サーバーから `{ type: 'resync' }` フレームを受信すると（Enterprise 版の Redis ブローカー切断復旧時など）、クライアントは古い接続を破棄してジッター付きで再接続し、全トピックを再確認して `onReady` によるキャリブレーション再取得を実行します。Vitest のテストでは、テストアプリコンテナから `realtimeClientToken` を解決して `watch` をスタブ化するか、`@nocobase/realtime/client` の `createRealtimeClient` とモック WebSocket を組み合わせてデバウンス統合、401/403 キャッシュ消去、1 秒フォールバック挙動を検証できます。

## 関連ドキュメント

- [リアルタイム通信](../server/realtime.md)：サーバー側トピック宣言、リソース単位の再認可、トランザクション確定後の配信、Enterprise 版 Redis スケーリング
- [API リクエスト](api-requests.md)：`useApiClient`、Repository リクエスト、TanStack Query、フォーム送信
- [サービスとコンテナ](services-and-container.md)：クライアント `ServiceProvider`、コンテナトークン解決、起動／停止ライフサイクル
- [設定](configuration.md)：`client/config/` の既定値と `config.yml` 内 `client` セクションの境界
- [認証と認可](auth.md)：フロントエンドのセッション状態監視と権限のリアルタイム更新
- [サービストークン一覧](../../reference/service-tokens.md)：クライアントおよびサーバーの主要トークンのインポートパス早見表
