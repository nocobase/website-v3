---
title: リアルタイム通信とメッセージング
metaDescription: NocoBase 3 で @nocobase/realtime と useRealtimeRefresh によるリアルタイム画面更新を実装し、@nocobase/message-broker でトランザクションアウトボックス発行とインボックス冪等消費を行います。
---

NocoBase 3 では、アプリケーション開発における 2 種類のメッセージング用途を明確に分けています。

- **ブラウザーのライブ更新（`@nocobase/realtime`）**：開いているクライアントページが認可済み API で最新状態を再取得できるよう、WebSocket で軽量かつ一時的な無効化シグナルを通知します。
- **トランザクション業務イベント（`@nocobase/message-broker`）**：データベース書き込みと同じトランザクションで原子的にイベントを発行し（トランザクションアウトボックス）、独立した購読者が冪等に処理する（トランザクションインボックス）ための非同期メッセージ基盤です。

WebSocket アップグレード、リバースプロキシ要件、低レベルプロトコルアダプターについては [リアルタイム通信と WebSocket](../../framework/realtime-and-websocket.md) を参照してください。

## realtime、message-broker、jobs、queue の使い分け

| 要件 | 推奨ツール | 主なセマンティクス |
| --- | --- | --- |
| データ変更時に開いているブラウザー画面を更新する | `@nocobase/realtime` | WebSocket による一時的な無効化通知。切断中の再送はなく、クライアントは認可済み HTTP API で再取得 |
| データベースのトランザクションがコミットされた場合のみイベント発行する | `@nocobase/message-broker` | `publish(message, { transaction })` が同一トランザクションでアウトボックス表に記録し、リレーが最低 1 回配信 |
| 複数の独立した購読者が同じイベントを各自冪等に処理する | `@nocobase/message-broker` | 購読ごとに個別に完了処理。`inbox: true` がハンドラーのトランザクション内で `(subscription, messageId)` を記録 |
| 単一のバックグラウンド処理や定期実行を行う | `@nocobase/jobs` | 1 回の `JobExecutor.addJob()` で 1 つの Job クラスを実行。アウトボックスやジョブ ID 重複排除はなし |
| 遅延、優先度、レート制限、実行中ジョブのキャンセルが必要 | `@nocobase/queue` | キューの 1 ジョブが全ハンドラーを実行。遅延、優先度、レート制限、キャンセルに対応 |

ジョブやキューの詳細は [バックグラウンドタスクとキュー](background-tasks-and-queues.md) と [バックグラウンドキューとワーカー](../../framework/background-queues-and-workers.md) を参照してください。

## `@nocobase/realtime` でブラウザーをリアルタイム更新する

サーバー側では `@nocobase/app-server/realtime` の `realtimeServiceToken` を共有し、クライアント側では React コンポーネントがクライアントランタイムの接続を再利用します。

### トピック宣言と認可境界

サーバーの Provider の `boot()` で担当トピックを宣言し、返されたハンドルを保持して `shutdown()` で `handle.close()` を呼び出します。アプリやプラグイン間でトピック名が衝突しないように設計し、未宣言トピックは拒否される点に注意してください。

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import type { ServiceResolver } from '@nocobase/service-provider';

export function registerOrderInbox(container: ServiceResolver) {
  const realtime = container.resolve(realtimeServiceToken);
  return realtime.defineTopic<{ ids: string[]; changed: string[] }, 'user'>(
    'orders:inbox',
    { audience: 'user' },
  );
}
```

データの公開範囲に合わせて最小権限の受診対象を選びます。

- **`audience: 'user'`**：`topic.publishFor(userId, payload)` で指定ユーザーにのみ配信します。購読者の身元は WebSocket 接続の認証から決定され、クライアントが別ユーザーを選ぶことはできません。`userId` はリクエスト入力を信用せず、サーバーが認可した宛先から選びます。
- **`audience: 'public'`**：共有トピックです。`authenticated: true` でサインインを必須にできますが、サインインだけで任意の業務レコードが許可されるわけではありません。
- **`defineTopicFamily()` と `authorize()`**：プロジェクトや注文などリソース単位のトピックに HTTP と同じアクセスポリシーを適用します。購読時と配信時の両方で認可が評価されるため、権限が取り消された古い購読にも配信されません。

### コミット後にルートやサービスからシグナルを発行する

リアルタイム通知はトランザクションのコミット後（`connection.afterCommit()` や `await database.transaction(...)` の完了後）に発行します。発行に失敗してもコミット済みデータは元に戻らず、発行成功はブラウザー到達の確認応答ではありません。

1 つのドメイン変更につき、影響した ID と変更フィールド（トピック認可範囲内）を含む 1 つのシグナルだけを発行し、複数トピックへの重複発行を避けます。

```ts
// 推奨：ドメイントピックへ単一のシグナルを発行
await inbox.publishFor(ownerId, {
  ids: [order.id],
  changed: ['status'],
});
```

同じ変更を `orders`、`orderDetails`、`orderStats` へ同時に発行すると、複数購読しているページの API 読み取りが倍増します。ペイロードは有限で循環のない JSON データに限ります（関数、接続、`Date` インスタンスは不可）。

### クライアントで購読してページを更新する

React のページやコンポーネントでは、`@nocobase/app-client` の `useRealtimeRefresh` を使って認可済み API から最新状態を再取得します。

```tsx
import { useRealtimeRefresh } from '@nocobase/app-client';

export function OrderUpdates({
  refresh,
}: {
  refresh: (signal: AbortSignal) => Promise<void>;
}) {
  useRealtimeRefresh('orders:inbox', refresh, { delayMs: 100 });
  return null;
}
```

`useRealtimeRefresh` は購読完了時とイベント受信時に `refresh` を実行し、`delayMs` で連続イベントを束ね、`AbortSignal` を渡してアンマウント時に後片付けします。非アクティブな画面では `enabled: false` または `null` トピックを指定します。

生ペイロードや購読状態が必要な場合は `useRealtimeTopic()` を使います。低レベルの `watch()` はサーバーの確認応答後にのみ `subscribed` となり、再接続の確認応答時にも `onReady` が再実行されます。サインイン、サインアウト、身元変更時は再接続して前アカウントのキャッシュを消去してください。

### リアルタイム配信の境界とマルチインスタンス拡張

- **一時的な無効化通知**：切断中のイベントは再送されません。正式な状態はデータベースと HTTP API に保持します。
- **単一インスタンスと複数インスタンス**：既定の `inMemory` ブローカーは単一 Node.js プロセス内だけで動作します（同じ名前空間でもプロセス間は接続されません）。マルチインスタンス構成では共有名前空間の Redis Pub/Sub を提供する `@nocobase/app-plugin-realtime-redis` を導入してください（[マルチインスタンスとクラスター対応](../engineering/cluster-adaptation.md) を参照）。別インスタンスに購読者がいる可能性があるため、ローカル購読者数で発行を省略してはいけません。

`/ws` アップグレード処理、リバースプロキシのヘッダー設定、カスタムアダプターについては [リアルタイム通信と WebSocket](../../framework/realtime-and-websocket.md) を参照してください。

## `@nocobase/message-broker` で業務イベントを発行および消費する

非同期の後続処理をデータベーストランザクションと整合させたい場合や、複数のサブシステムが再試行と重複排除付きで独立して反応したい場合は `@nocobase/message-broker` を使います。

### アプリの前提構成と論理バインディング

既定テンプレートには次の構成が組み込まれています。

1. `server/app.ts` が `MessageBrokerServiceProvider` を登録し、`@nocobase/app-server/message-broker` の `messageBrokerServiceToken` を提供します。
2. `server/plugins.ts` が `@nocobase/app-plugin-message-broker/server` を登録し、アウトボックス（`messageBrokerOutbox`）およびインボックスのテーブル作成マイグレーションとアウトボックスリレーを提供します。未登録の場合、トランザクション発行や `inbox: true` はエラーになります。追加後は `pnpm nocobase db apply` を実行してください。
3. `server/config/message-broker.ts`（`server/config/index.ts` で統合）が `{ default, backends }` を定義し、開発とテスト向けにプロセス内 `inMemory` バックエンドを設定しています。

業務コードでは論理的なパブリッシャー名とサブスクリプション名だけを参照し、設定ファイルでバックエンドと物理リソースへ対応付けます。

```ts
// server/config/message-broker.ts（defineAppConfig({ defaults: () => (...) }) 内）
{
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents', maxAttempts: 5 },
      },
    },
  },
}
```

各サブスクリプションでは `maxAttempts`（初回を含む既定 3）、`retryDelay`（ミリ秒、既定 0）、`concurrency`（既定 1）、`ordered`（既定 `false`）を指定できます。本番バックエンド（商用の RabbitMQ プラグイン `@nocobase/app-plugin-message-broker-rabbitmq` など）では運用担当者が事前に物理リソースを作成する必要があり、起動時に存在確認が失敗すると起動が停止します。

### 業務トランザクション内で発行する（アウトボックス）

既定データベース接続のトランザクションを `{ transaction }` として渡すと、業務データとアウトボックス記録が原子的にコミットされます。

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

const broker = app.container.resolve(messageBrokerServiceToken);

await database.transaction(async (transaction) => {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer, total: order.total },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
});
```

トランザクションがロールバックされると注文もイベントも残りません。コミット時は `publish` が `{ deferred: true }` を返し、リレーがバックオフ付きで再試行配信します。保存ボディの上限は 64 KB です（大きいデータは参照 ID を発行します）。`{ transaction }` なしの直接 `publish(message)` は即時送信となるため、DB 変更との整合が不要な場合のみ使います。

### トランザクションインボックスで冪等に消費する

サーバー Provider の `boot()` でコンシューマーを登録し、返された登録解除関数を保持して `shutdown()` で待機します。

```ts
import type { DatabaseConnection } from '@nocobase/db';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';

public override boot(): Promise<void> {
  const broker = this.app.container.resolve(messageBrokerServiceToken);
  this.unregister = broker
    .subscription<OrderPlaced>('orderShipments', {
      schema: orderPlacedSchema,
      inbox: true,
    })
    .consume((message, context) =>
      shipments.create(message.body, context.transaction as DatabaseConnection),
    );
  return Promise.resolve();
}
```

`inbox: true` では、`(subscription, messageId)` を記録するトランザクション内でハンドラーが実行され（既定の保持期間は 7 日間）、記録済みの再送メッセージはハンドラーを再実行せずに確認応答されます。

- すべてのデータベース書き込みは `context.transaction` 経由で行い、業務行とインボックス記録の原子性を保ちます。
- 正常終了で確認応答、例外送出で `maxAttempts` まで再試行、あるいは `@nocobase/message-broker` の `retry({ delay })` や `reject(reason)` で明示制御します。スキーマ検証失敗（Zod などの Standard Schema）や再試行上限到達はバックエンドのデッドレター処理に送られます。
- HTTP 呼び出しやメール送信などの外部副作用はインボックスの保護対象外のため、`message.messageId` 等を外部の冪等キーとして渡します。
- 業務イベントごとに決定的な `messageId`（例：`order-status:<orderId>:<version>`）を設計し、再送では同じ ID、別バージョンでは別 ID となるようにします。状態スナップショットにはバージョンを含め、`ordered: true` は `orderedByKey` 対応バックエンドでのみ利用します。

### キューやジョブとの連携、マルチインスタンスでのリレー

ブローカーのハンドラーから長時間処理を `@nocobase/queue` へ渡す場合は、`message.messageId` から有効なジョブ ID（例：`` `ship-${Buffer.from(message.messageId).toString('base64url')}` ``）を生成して履歴残存中の重複投入を防ぎます。`@nocobase/jobs` の場合は `messageId` を用いて保存先テーブルの一意キーや状態チェックで重複排除します。

複数インスタンス構成では全インスタンスが並行ロック `message-broker:outbox` の下でアウトボックスリレーを動かします。Redis などの共有並行バックエンドを設定すると重複送信を抑えられ、プロセス内ロックのままでも安定した `messageId` とインボックスが重複を吸収します。[トランザクションと並行制御](../database/transactions-and-concurrency.md) を参照してください。

## 検証とトラブルシューティング

- **統合テスト**：`@nocobase/app-testing/server` の `createDatabaseTest`（`@nocobase/app-plugin-message-broker` のマイグレーションを含む）とテスト用 `inMemory` バックエンドで、ロールバック時に配信されないこと、ハンドラー途中失敗で部分書き込みが残らず再試行で成功すること、重複 `messageId` が 1 回のみ適用されること、`broker.describe()` が想定するバックエンド機能（`perMessageAck`、`delayedRetry`、`orderedByKey`、`deadLetter`）と `outbox: true`、`inbox: true` を返すことを検証します。固定の待機時間ではなく `vi.waitFor` でデータベース状態を待機してください。
- **よくある症状と確認箇所**：

| 症状 | 確認ポイント |
| --- | --- |
| トランザクション `publish` や `inbox: true` が `@nocobase/app-plugin-message-broker` 関連エラーで失敗する | `server/plugins.ts` に `@nocobase/app-plugin-message-broker/server` を登録し、`pnpm nocobase db apply` を実行したか確認 |
| コミット済みのアウトボックスメッセージが届かない | `messageBrokerOutbox` で `sentAt` が null の行を確認し、`attempts`、`lastError`、`nextAttemptAt` を調べる |
| メッセージの再試行が止まった | `maxAttempts` 到達や明示的 `reject()` を確認（テストでは `inMemory.deadLetters(subscription)` を参照） |
| ハンドラーの書き込みが 2 回実行される | `inbox: true` の有無、全書き込みが `context.transaction` 経由か、`messageId` がイベント単位で安定しているかを確認 |
| 別インスタンスのクライアントにリアルタイム通知が届かない | 共有名前空間の `@nocobase/app-plugin-realtime-redis` を設定する（`inMemory` は単一プロセス限定） |

## 関連リンク

- [リアルタイム通信と WebSocket](../../framework/realtime-and-websocket.md)
- [Realtime contracts and hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/realtime/README.md)
- [Host WebSocket integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/realtime/websocket.ts)
- [Host realtime service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/realtime/types.ts)
