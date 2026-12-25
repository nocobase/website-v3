---
title: リアルタイム通信
metaDescription: "NocoBase 3 サーバーで @nocobase/realtime、realtimeServiceToken、WebSocket アップグレードを使って軽量なリアルタイム無効化シグナルを配信し、Enterprise 版の Redis Pub/Sub と resync 復旧で複数インスタンスに拡張します。"
---

`@nocobase/realtime` は、開いているブラウザー画面に対して WebSocket 経由で軽量かつ一時的な無効化シグナルや置換可能なスナップショットを配信し、認可済み API からの最新データ再取得を促します。

データベーストランザクションと原子的に結び付いた永続ドメインイベントや冪等消費が必要な場合は [メッセージブローカー](message-broker.md) を使用します。単発のバックグラウンド処理や定期実行には [バックグラウンドジョブ](jobs.md) または [キュー](queues.md) を使用します。

## サーバー構成とメッセージ境界

`Application` 生成時にカスタムの `options.websocket` を省略すると、フレームワークは次の 3 点を自動構成します。

1. `RealtimeProvider` の登録（`realtimeServiceToken` と `realtimeBrokerRegistryToken` を提供し、既定の `inMemory` ブローカーを内蔵）。
2. 既定の WebSocket アップグレードルート `/ws` の登録（接続を `RealtimeService` に委譲）。
3. `webSocketRegistryToken`（`@nocobase/app-server/application`）の登録（他サービスやプラグインが任意パスに独自の WebSocket ハンドラーを追加可能）。

`Application` に独自の `options.websocket` を渡した場合、これら 3 点の自動構成はすべて無効になり、アプリ側がアップグレードとリアルタイム接続を制御します。

`@nocobase/realtime` の責務境界は **サーバーからの単方向プッシュ・ベストエフォート・非永続** です。

- クライアントが送信できるのは購読・購読解除の制御フレームのみで、クライアントからの `publish` は `PUBLISH_FORBIDDEN` で拒否されます。
- ペイロードには機密項目や巨大な集約データを含めず、レコード ID やバージョン番号などの軽量シグナルのみを配信し、実データは認可済み API で再取得します。
- `subscriptionCount(topic)` は **現在プロセス内のローカル購読数** のみを返すため、マルチインスタンス環境で発行を省略する判定には使えません。

## トピック宣言と権限チェック

`@nocobase/app-server/realtime` から `realtimeServiceToken` を解決し、サービス起動時に静的トピックまたはパラメーター付きトピックファミリーを宣言します。未宣言のトピックはクライアントから購読できません。

### defineTopic とトピック命名規則

すべてのトピック名は正規表現 `/^[a-z][a-z0-9:-]{0,127}$/` に一致する必要があります。英小文字で始まり最大 128 文字、使用できる文字は英小文字・数字・コロン `:`・ハイフン `-` のみです。大文字（キャメルケースの `orderDetails` など）やアンダースコアを含む場合は即座に `INVALID_TOPIC` が送出されます。

`defineTopic(topic, options)` は 2 種類の配信対象モードを提供します。

- `audience: 'public'`：ブロードキャスト型トピック。返されるハンドルは `publish(payload)` を持ち、認可済みの全購読者へ配信します。
- `audience: 'user'`：ユーザー指定型トピック。認証済みプリンシパルが必須で、`publishFor(userId, payload)` により対象 `userId` の接続のみに配信します。

```ts
import type { ServiceProvider } from '@nocobase/service-provider';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';

interface OrderListInvalidation {
  readonly orderId: string;
  readonly action: 'created' | 'updated' | 'paid';
}

interface InboxBadgePayload {
  readonly unreadCount: number;
}

export class OrdersRealtimeProvider implements ServiceProvider {
  public orderListTopic!: RealtimePublicTopic<OrderListInvalidation>;
  public inboxBadgeTopic!: RealtimeUserTopic<InboxBadgePayload>;

  public boot(container: { resolve: <T>(token: symbol) => T }): void {
    const realtime = container.resolve(realtimeServiceToken);

    this.orderListTopic = realtime.defineTopic<OrderListInvalidation, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    this.inboxBadgeTopic = realtime.defineTopic<InboxBadgePayload, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public shutdown(): void {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

### defineTopicFamily とリソース単位の認可

レコード ID などで動的に分かれるトピックには `defineTopicFamily(pattern, options)` を使用します。

- `defineTopicFamily` は **`audience: 'public'` のみ** 受け付け、`audience: 'user'` は指定できません。
- `{paramName}` プレースホルダーはコロン区切りの 1 セグメント全体を占める必要があり、先頭セグメントには置けません（`'orders:detail:{orderId}'` は有効、`'{domain}:list'` や `'orders:detail-{orderId}'` は無効）。
- 実行時のパラメーター値は `/^[a-z0-9-]+$/` に一致する必要があります。
- 既存トピックまたはファミリーとパターンが重複すると `TOPIC_ALREADY_REGISTERED` が送出されます。

リソース単位の認可は `authorize({ principal, topic, params, signal })` で定義します。このコールバックは **購読時だけでなく、保護対象イベントの各配信前にも毎回実行** され、`false` の返却・例外送出・タイムアウトが発生すると配信を拒否し、その購読を自動的に解除します。

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';

const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// 具体的なトピック名を生成：'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// 対象注文チャンネルへ無効化シグナルを配信
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

### 配信統合、ペイロード制約、ハンドル終了

トピック設計では次の 3 点の実行時仕様を押さえておく必要があります。

- **`delivery: 'all' | 'latest'`**：既定の `'all'` はすべてのイベントを順番に配信します。無効化通知や置換可能なスナップショットには `delivery: 'latest'` を指定すると、未配信のキューに新しいイベントが来た際に古いペイロードを最新で上書き統合でき、低速接続のバックプレッシャーを抑えられます。順序付きログや差分パッチには `'latest'` を指定しないでください。
- **同期的な厳密 JSON 検証**：`publish()` と `publishFor()` は購読者が 0 件であっても最初の `await` の前に同期検証を実行し、`undefined`・`NaN`・`Infinity`・`Date` 等のクラスインスタンス・循環参照・疎配列を即座に `INVALID_PAYLOAD` で拒否します。`parsePayload` がある場合は先に変換を実行します。1 フレームの上限はプロトコル定数 `REALTIME_MAX_MESSAGE_BYTES`（`65,536` バイト、64 KiB）です。
- **ハンドルのクローズ**：`topic.close()` または `family.close()` を呼ぶと定義が解除され、購読中クライアントへ `unsubscribed` を通知したうえで、そのハンドルからの以後の発行を恒久的に禁止します（再発行時は `TOPIC_CLOSED`）。

## コミット後の配信とセッション制御

### トランザクションコミット後に無効化シグナルを配信

リアルタイム更新通知は必ずデータベーストランザクションの **コミット後** に発行します。トランザクション内で発行すると、クライアントが即座に再取得しても未コミットの古いデータを読んだり、ロールバック後に不要な再読込が起きたりします。

トランザクション接続の `tx.afterCommit(...)` 内で発行し、ブローカー障害やタイムアウトによる reject をコールバック内で捕捉してください（`afterCommit()` がコミット後まで遅延するのはトランザクション接続のみであり、ルート接続では即時実行されます）。

```ts
import { databaseToken } from '@nocobase/app-server/database';

await database.transaction(async (tx) => {
  const updated = await tx.getRepository('orders').updateOne({
    filterByTk: orderId,
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderDetailFamily.publish(
        { orderId: String(updated.id) },
        { version: updated.version },
      );
      await orderListTopic.publish({
        orderId: String(updated.id),
        action: 'paid',
      });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

### ユーザー接続およびセッションの強制切断

ユーザーの無効化・削除・パスワードリセット・セッション失効時には、`RealtimeService` の制御メソッドでオンライン WebSocket を即座に切断します。

```ts
const realtime = container.resolve(realtimeServiceToken);

// 自プロセスの対象ユーザー接続を切断し、分散ブローカー経由で他インスタンスにも伝播
const localUserSockets = await realtime.disconnectUser(userId);

// 特定の sessionId に紐づく接続のみを切断
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- 組み込みの認証・ユーザー管理フローでは、アカウント無効化・削除・パスワードリセット時にこれらが自動実行されます。
- ローカルで一致した接続は WebSocket コード `1001` で切断され、戻り値は **現在プロセス** で切断した接続数です。Enterprise 版 Redis ブローカーでは制御メッセージが他インスタンスにもブロードキャストされます。
- `realtime.diagnostics()` で接続数・購読数・認可待機数・統合数・配信数と `brokerState` を確認でき、`realtime.flush()` で自プロセスのローカル配信キューの排出を待機できます（リモートブラウザーの受信確認は待ちません）。

## WebSocket アップグレード、プロキシ、ハートビート

### アップグレード経路、Origin 検証、リバースプロキシ設定

既定のリアルタイムエンドポイントは `/ws`（定数 `REALTIME_WEBSOCKET_PATH`）です。

- **通常 HTTP リクエストは 426 を返却**：アップグレードヘッダーなしの `GET /ws` に対しては `426 Upgrade Required` と `Upgrade: websocket` を返します。
- **同一オリジン検証**：ハンドシェイクに `Origin` ヘッダーがある場合、`Host` と `X-Forwarded-Proto` から組み立てたリクエストオリジンと照合し、不一致なら `403` を返します。
- **リバースプロキシの必須ヘッダー**：Nginx・Caddy・クラウドロードバランサー等で `/ws` を中継する場合、HTTP/1.1 アップグレードを有効にし、`Host`・`Upgrade`・`Connection`・`X-Forwarded-Proto` を必ず転送してください。

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

### ネイティブハートビート、セッション再検証、カスタム WebSocket パス

- **ネイティブ WebSocket ハートビート**：`@nocobase/app-websocket` が `30,000` ms 間隔（`heartbeatIntervalMs`）でネイティブ WebSocket `ping()` フレームを送信して死活監視するため、アプリ独自のハートビート実装は不要です。
- **プリンシパル解決と認証情報の境界**：既定の `realtimePrincipalResolverToken` は `auth.getSession(..., { disableRefresh: true, disableCookieCache: true })` を呼び出し、発行済み資格情報（`!session.credential`、例：Agent `runToken` や API キー）を明示的に除外します。
- **定期的なセッション再検証**：接続後は `sessionCheckIntervalMs`（既定 `30,000` ms）ごとに `validatePrincipal` で元の `userId` と `sessionId` の有効性を再確認し、失効していれば WebSocket コード `1008` で切断します。
- **カスタム WebSocket パス**：`/ws` 以外に独自プロトコルを設ける場合は、`@nocobase/app-server/application` から `webSocketRegistryToken` を解決してハンドラーを登録します。`Origin` ヘッダーを持たない非ブラウザー接続では、`Authorization` ヘッダーが欠如していると `401` で拒否されます。

## 設定、上限、Enterprise 版 Redis 拡張

### server/config/realtime.ts と接続上限

既定テンプレートでは `server/config/realtime.ts` に `defineRealtimeConfig()` を定義して設定を検証します（リアルタイム機能専用の環境変数はありません）。

```ts
import { defineRealtimeConfig } from '@nocobase/app-server/realtime';

export default defineRealtimeConfig();
```

主な設定項目と既定値は次のとおりです。

| 設定パス | 既定値 | 説明 |
| --- | --- | --- |
| `realtime.namespace` | アプリ名（`default`） | 複数アプリ間で配信チャンネルを分離する論理名前空間 |
| `realtime.broker.adapter` | `broker` 省略時は `'inMemory'` | ブローカーアダプター名（`broker` 指定時は必須） |
| `realtime.broker.setupTimeoutMs` | `5000` | ブローカー初期接続のタイムアウト（ms） |
| `realtime.authorizationTimeoutMs` | `5000` | `authorize` コールバック 1 回あたりのタイムアウト（ms） |
| `realtime.sessionCheckIntervalMs` | `30000` | 認証済みセッションの定期再検証間隔（ms） |
| `realtime.limits.maxConnections` | `10000` | インスタンスあたりの最大同時 WebSocket 接続数 |
| `realtime.limits.maxMessageBytes` | `65536` | 1 フレームあたりの最大バイト数（プロトコル上限 64 KiB 以内） |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | 1 接続あたりの最大購読数 |
| `realtime.limits.maxBufferedBytesPerConnection` | `1048576` | 1 接続あたりの送信バッファ上限（1 MiB） |
| `realtime.limits.maxPendingMessagesPerConnection` | `64` | 1 接続あたりの配信待ちキュー上限 |
| `realtime.limits.maxConcurrentAuthorizations` | `256` | 同時に実行できる `authorize` コールバック上限 |
| `realtime.limits.maxPendingAuthorizations` | `2048` | 認可スロット待ちキューの上限 |
| `realtime.limits.maxRecentEventIds` | `10000` | 重複排除に保持する直近イベント ID 数 |

設定と運用では次の 2 点に注意してください。

1. **旧形式のキーは拒否される**：トップレベルの `realtime.adapter`・`realtime.redis` および `realtime.broker.namespace` は設定検証エラーになります。`realtime.broker.*` と `realtime.namespace` を使用してください。
2. **タイムアウト後も認可スロットは解放されない**：`authorize` が `authorizationTimeoutMs` を超えると購読や配信は即座に拒否されますが、背後の Promise が完了するまで `maxConcurrentAuthorizations` のスロットは占有されたままになります。`authorize` 内では必ず `signal` を DB クエリや通信処理に渡して中断してください。

### Enterprise 版 Redis 跨インスタンス配信と resync 復旧

単一インスタンス運用では内蔵の `inMemory` ブローカーで動作します。複数インスタンスへ水平拡張するには、Enterprise 版プラグイン `@nocobase/app-plugin-realtime-redis`（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`）を使用します。

`server/plugins.ts` にプラグインを登録し、`config/config.yaml` でアダプターを切り替えます。

```ts
// server/plugins.ts
import realtimeRedisPlugin from '@nocobase/app-plugin-realtime-redis/server';

export default [
  // ...他のプラグイン
  realtimeRedisPlugin,
];
```

```yaml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: ${REDIS_PASSWORD}
      connectTimeout: 5000
      commandTimeout: 5000
```

Redis ブローカー利用時の制約は次のとおりです。

- **スタンドアロン Redis 専用**：`connection.sentinels` または `connection.cluster` を指定すると `TypeError` が送出されます。
- **安全性オプションの上書き禁止**：`lazyConnect: true`、`enableOfflineQueue: false`、`maxRetriesPerRequest: 0`、`autoResubscribe: false`、`autoResendUnfulfilledCommands: false` と矛盾する設定は起動エラーとなり、`inMemory` への暗黙フォールバックは行いません。
- **チャンネル分離とエンベロープ上限**：全インスタンスが単一の Pub/Sub チャンネル `nocobase:realtime:${namespace}` を共有します。Redis の `db` 番号は Pub/Sub チャンネルを分離しないため、同一 Redis を共有する環境間では必ず異なる `realtime.namespace` を設定してください。インスタンス間エンベロープ上限は `128 KiB` です。
- **再接続と `resync` 復旧**：Redis 切断後に再購読が完了するとブローカーが `onRecovery()` を発火し、サーバーは接続中クライアントへ `{ type: 'resync' }` を送信します。クライアントは再同期して `onReady` を再発火し、切断中の取りこぼしを補います。

## クライアント購読入口と検証テスト

フロントエンド画面では `@nocobase/app-client` の `useRealtimeRefresh` 等の Hook を使ってサーバー定義トピックを購読し、通知や `resync` 受信時にデータを再取得します。フロントエンド側の詳しい実装は [リアルタイム更新](../client/realtime.md) を参照してください。

サーバー単体テストでは実ソケットを起動せず、`@nocobase/realtime/server` の `createRealtimeService()` とインメモリトランスポートスタブだけでトピック命名・認可拒否・`delivery: 'latest'` 統合・`INVALID_PAYLOAD` 検証・`disconnectUser` の切断コードを検証できます。

```ts
import { describe, expect, it, vi } from 'vitest';
import { createRealtimeService } from '@nocobase/realtime/server';

describe('orders realtime topic', () => {
  it('enforces authorization and delivers latest payload', async () => {
    const realtime = createRealtimeService({ namespace: 'test' });
    await realtime.setup();

    const sent: string[] = [];
    const ws = {
      readyState: 1,
      send: (data: string) => sent.push(data),
      close: vi.fn(),
    };

    const topic = realtime.defineTopic<{ version: number }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
        authorize: ({ principal }) => principal?.userId === 'u-1',
      },
    );

    const conn = realtime.connect(ws, {
      principal: { userId: 'u-1', sessionId: 's-1' },
    });
    await realtime.subscribe(conn, 'orders:list');

    await topic.publish({ version: 1 });
    await realtime.flush();

    expect(sent.some((frame) => frame.includes('"version":1'))).toBe(true);
    expect(await realtime.disconnectUser('u-1')).toBe(1);
    expect(ws.close).toHaveBeenCalledWith(1001, expect.any(String));

    await realtime.close();
  });
});
```
