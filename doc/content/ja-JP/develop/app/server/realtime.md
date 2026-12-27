---
title: リアルタイム通信
metaDescription: "NocoBase 3 サーバーで @nocobase/realtime と realtimeServiceToken を段階的に活用する方法：2 ステップで動かすトピック宣言とトランザクションコミット後プッシュ、動的リソースの二段階認可とセッション切断、Nginx プロキシのキープアライブ、および config.yml 上限と Enterprise 版 Redis による複数インスタンス配信。"
---

バックエンドのデータが変化し、該当ページを開いているブラウザー画面をすみやかに更新したい場合は、`@nocobase/realtime` を通じて購読中の接続へ軽量な無効化シグナル（または置換可能なスナップショット）をプッシュし、フロントエンドから認可済み HTTP エンドポイント経由で最新データを再取得させます。

デフォルトテンプレートでは、`options.websocket` をカスタマイズしていない場合に `RealtimeProvider`（単一プロセス向けの組み込み `inMemory` ブローカーを内蔵）と `/ws` アップグレードエンドポイントが自動構成されます。**開発段階では設定不要で、`realtimeServiceToken` を解決するだけですぐに利用できます。**

> [!TIP]
> リアルタイム通信の責務境界は**サーバーからの単方向プッシュ、ベストエフォート、非永続**です。プッシュペイロードに機密項目や完全な業務集約体を含めないでください。データベーストランザクションと原子的に整合する永続ドメインイベントが必要な場合は [メッセージブローカー](message-broker.md)、非同期実行や定期スケジュールが必要な場合は [バックグラウンドジョブ](jobs.md) と [キュー](queues.md)、ブラウザー側の購読とデバウンス再取得の実装は [リアルタイム購読](../client/realtime.md) を参照してください。

## クイックスタート：2 ステップでプッシュのループを動かす

NocoBase 3 では、クライアントは未宣言のトピックを購読できず、クライアント側から `publish` を送信することも禁止されています（プロトコル層で `PUBLISH_FORBIDDEN` により拒否されます）。サーバー側は次の 2 ステップだけでプッシュのループを完成できます。

### ステップ 1：`ServiceProvider.boot()` でトピックを宣言する

`@nocobase/app-server/realtime` から `realtimeServiceToken` を解決し、アプリ起動時の `boot()` でトピックを宣言して、`shutdown()` でハンドルを閉じます。

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // ブロードキャストトピック：publish(payload) を返し、対象トピックの認可済み購読者全員へ配信
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // ユーザー指定トピック：認証済みプリンシパルが必須で、publishFor(userId, payload) を返す
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **命名と競合ルール**：トピック名は英小文字で始まり、最大 128 文字、使用できる文字は英小文字、数字、コロン `:`、ハイフン `-` のみです（`/^[a-z][a-z0-9:-]{0,127}$/`。大文字やアンダースコアを含むと `INVALID_TOPIC` が送出されます）。既存のトピックまたはトピックファミリーとパターンが重複すると `TOPIC_ALREADY_REGISTERED` が送出されます。
- **ハンドルのクローズ**：`close()` を呼び出すと定義が解除され、購読中の接続へ `unsubscribed` フレームが送信されます。その後そのハンドルから発行しようとすると `TOPIC_CLOSED` が送出されます。

### ステップ 2：データベーストランザクションのコミット後にシグナルを発行する

リアルタイム更新シグナルは、必ずデータベーストランザクションの**コミット後**に送信します。コミット前に送信すると、ブラウザーが直後に API を再取得した際に未コミットの古いデータを読んだり、ロールバック後に無駄な再取得を引き起こしたりします。

トランザクション接続の `tx.afterCommit(...)` コールバック内で発行し、内部でブローカー例外を捕捉して、補助的な通知の失敗がコミット済みの主業務へ影響しないようにします。

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

発行時は次の 3 つの境界を押さえておきます。

1. **`afterCommit` はトランザクション接続上でのみ使用する**：ルート接続に登録すると待機されず即座に実行されます。外側のトランザクションのコミット完了を待つ必要がある処理は、必ずトランザクション引数 `tx.afterCommit(...)` で登録してください（詳細は [トランザクション](../database/transactions.md) を参照）。
2. **同期的な厳密 JSON 検証と 64 KiB 上限**：`publish()` と `publishFor()` は最初の非同期境界に到達する前に同期的にペイロードを検証します（購読者が 0 件でも即座に拒否されます）。`undefined`、`NaN`、`Infinity`、`Date` インスタンス、循環参照、疎配列は禁止されており（違反時は `INVALID_PAYLOAD`）、1 フレームのエンコード上限は `65,536` バイト（`REALTIME_MAX_MESSAGE_BYTES`）です。必要に応じて `parsePayload` を渡し、ドメイン型の変換や検証を行えます。
3. **ローカル購読数で発行を省略しない**：`realtime.subscriptionCount(topic)` は**現在のプロセス内**の接続数だけを数えるため、マルチインスタンス構成で発行をスキップするかどうかの判断に使ってはいけません。

## 応用：動的リソース認可、配信統合、セッション切断

### リソース ID ごとの動的トピックと二段階認可（`defineTopicFamily`）

個別の業務レコードごとに独立したチャンネル（例：`orders:detail:ord-1001`）を用意したい場合は、`defineTopicFamily(pattern, options)` を使用します。

```ts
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

// パラメーターから具体的なトピック名を生成：'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// トランザクションコミット後に対象注文チャンネルへ無効化シグナルを発行
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **パターンと配信対象の制約**：`defineTopicFamily` は `audience: 'public'` のみに対応します。プレースホルダー `{paramName}` はコロン区切りの 1 セグメント全体を占める必要があり、先頭（第 0）セグメントには配置できません（`{domain}:list` や `orders:detail-{orderId}` はいずれも無効です）。実行時のパラメーター値は `/^[a-z0-9-]+$/` に一致する必要があります。
- **購読時と配信前の二段階認可**：`authorize` はクライアントの購読時だけでなく、**その購読へイベントを配信する直前にも毎回**実行されます（対応する HTTP 詳細エンドポイントと同一の権限ポリシーを共用してください）。`false` を返す、例外を送出する、またはタイムアウトした場合、サーバーはその配信を拒否し購読を自動で解除します。
- **必ず `signal` を下流へ伝播する**：`authorize` がタイムアウト（既定 5 秒）すると当該リクエストは即座に拒否されますが、背後の未完了 Promise は実際に終了するまでグローバル同時認可スロット（`maxConcurrentAuthorizations`）を占有し続けます。下流の問い合わせ処理は必ず引数の `signal` に応答してください。

### `delivery: 'all'` と `'latest'` の選び方

- **`delivery: 'all'`（既定）**：すべてのイベントを順番どおりに配信します。クライアントがペイロード内の個別レコード ID を使って対象だけをピンポイント更新する場合や、メッセージ自体がログや差分更新である場合は、既定の `'all'` を維持してください。
- **`delivery: 'latest'`**：ある購読の直前のメッセージがまだ送信完了していない場合、待機キュー内の古いペイロードを新しいペイロードで上書き統合し、低速接続のバックプレッシャーを和らげます。一覧全体の無効化シグナル（`{ changed: true }` など）や、単一リソースの完全な置換可能スナップショットにのみ使用してください。

### ユーザーまたはセッション接続の能動的な切断

業務処理からオンライン接続を即座に失効させたい場合は、`RealtimeService` のセッション制御メソッドを呼び出します。

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// 現在のプロセスにおける対象ユーザーの全接続を切断し、Enterprise 版 Redis モードでは他インスタンスへブロードキャスト
const localUserSockets = await realtime.disconnectUser(userId);

// 指定した sessionId に紐づくオンライン接続のみを切断
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- 認証およびユーザープラグインでは、アカウント無効化、ユーザー削除、パスワードリセットの経路で `disconnectUser` がすでに自動呼び出しされます。特定のログインセッション単位で強制ログアウトさせたい場合は、業務側から `disconnectSession(sessionId)` を明示的に呼び出します（または定期的なセッション再検証によるフォールバックに委ねます）。
- 該当する接続は WebSocket ステータスコード `1001` で閉じられ、戻り値は常に**現在のプロセス内**で実際に閉じた接続数となります。マルチインスタンスモードで制御ブロードキャストが失敗した場合は、ローカル切断の完了後に reject されますが、到達できなかったノードでも永続セッションの再検証によって接続が切断されます。

## 本番デプロイ、設定上限、Enterprise 版 Redis 拡張

### リバースプロキシ、同一オリジン検証、接続キープアライブ

既定のアップグレードエンドポイントは `/ws`（定数 `REALTIME_WEBSOCKET_PATH`）です。Nginx、Caddy、またはクラウドロードバランサーで `/ws` を中継する場合は、HTTP/1.1 を有効にし、アップグレードヘッダーと元のオリジンヘッダーを透過させる必要があります。これを怠ると `403` 拒否や接続の早期切断が発生します。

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

- **ハンドシェイクと同一オリジン保護**：通常の HTTP リクエストで `GET /ws` にアクセスすると `426 Upgrade Required` が返ります。ブラウザーが付与する `Origin` ヘッダーは、`Host` と `X-Forwarded-Proto` から解決されるオリジンと一致している必要があり、不一致の場合は即座に `403` を返します。
- **ネイティブハートビートと分散タイミングのセッション再検証**：トランスポート層は 30 秒ごとにネイティブの WebSocket `ping` を送信して失活接続を検知するため、アプリ層で独自ハートビートを組む必要はありません。認証済み接続は `sessionCheckIntervalMs`（既定 30 秒）のウィンドウ内でランダムに分散されたタイミングでサーバー側の永続セッションを再検証し、期限切れ、失効、または検証失敗時にはステータスコード `1008` で切断します。
- **資格情報の境界**：既定のプリンシパルリゾルバーはセッションを更新せず Cookie キャッシュも迂回し、API キーや Agent の `runToken` などの発行済み資格情報を明示的に除外します。これらの資格情報はブラウザーのリアルタイムセッション主体を持ちません。

### 設定と主な上限（`config.yml`）

デフォルトテンプレートでは `server/config/realtime.ts` に `defineRealtimeConfig()` が登録済みです（専用の組み込み環境変数はなく、アプリルート直下の `config.yml` で統一設定します。旧形式キー `realtime.adapter`、`realtime.redis`、`realtime.broker.namespace` は設定検証で即座にエラーとなります）。主なチューニング項目は次のとおりです。

| 設定パス | 既定値 | 説明 |
| --- | --- | --- |
| `realtime.namespace` | アプリ名（未設定時は `default`） | 同一クラスター上の複数アプリ間でブロードキャストチャンネルを分離する論理名前空間 |
| `realtime.broker.adapter` | `broker` 省略時は `'inMemory'` | ブローカーアダプター名。`broker` オブジェクトを明示宣言した場合は必須 |
| `realtime.broker.setupTimeoutMs` | `5000` | ブローカー初期接続のタイムアウト（ミリ秒） |
| `realtime.authorizationTimeoutMs` | `5000` | `authorize` コールバック 1 回あたりのタイムアウト（ミリ秒） |
| `realtime.sessionCheckIntervalMs` | `30000` | 認証済み接続が分散タイミングでセッション再検証を行うウィンドウ（ミリ秒） |
| `realtime.limits.maxConnections` | `10000` | 単一インスタンスあたりの最大同時 WebSocket 接続数 |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | 1 接続あたりの最大同時購読数（認可待ち購読を含む） |

その他の接続保護上限にも安全な既定値が設定済みです（1 フレーム上限 `65,536` バイトかつプロトコル上限超過不可、1 接続あたり配信待ちキュー `64` 件、1 接続あたり送信バッファ `1 MiB`、グローバル同時認可数 `256`、認可待ちキュー `2,048`、直近イベント重複排除ウィンドウ `10,000`）。必要に応じて `realtime.limits` 配下で引き締められます。

### マルチインスタンス構成：Enterprise 版 Redis による複数インスタンス配信への切り替え

> [!NOTE]
> インスタンス横断の Redis Pub/Sub ブロードキャストは Enterprise 版プラグイン `@nocobase/app-plugin-realtime-redis` が提供します。Community 版および Professional 版テンプレートには含まれておらず、Enterprise 版テンプレートでもプリインストール済みですが未有効化の状態です。使用前に各インスタンスの `server/plugins.ts` で明示的に登録してください。

ステップ 1：`server/plugins.ts` にプラグインを登録します。

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...その他のプラグイン
]);

export default serverPlugins;
```

ステップ 2：アプリルート直下の `config.yml` で `adapter: redis` を有効にします（YAML の文字列はリテラルとして扱われ、`${...}` は自動展開されません。パスワードは厳格なファイル権限、設定ストア、またはアプリ独自の環境変数マッピング経由で注入し、実際のパスワードをリポジトリへコミットしないでください）。

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

本番環境で Redis ブローカーを運用する際の 4 つの重要な制約は次のとおりです。

- **スタンドアロン Redis のみ対応**：`connection.sentinels` または `connection.cluster` を渡すと即座に `TypeError` が送出されます。
- **安全性パラメーターの上書き禁止および暗黙フォールバックなし**：プラグインは `lazyConnect: true`、`enableOfflineQueue: false`、`maxRetriesPerRequest: 0`、`autoResubscribe: false`、`autoResendUnfulfilledCommands: false` を強制します。矛盾する設定や接続失敗時は即座にエラーとなり、`inMemory` へ暗黙的にフォールバックすることはありません。
- **チャンネル分離とペイロード上限**：同一アプリの各インスタンスは単一の Pub/Sub チャンネル `nocobase:realtime:${namespace}` を共有し、エンベロープ上限は `128 KiB` です。Redis の `db` 番号では Pub/Sub が分離されないため、同一 Redis を共有する異なる環境では必ず別々の `realtime.namespace` を設定してください（あわせて Redis ACL とネットワーク分離も併用します）。
- **切断再接続と `resync` 復旧**：Redis の切断後に再接続および再購読が完了すると、サーバーはすべてのオンラインクライアントへ `{ type: 'resync' }` フレームを送信します。これを受信したクライアントは自ら切断してジッター付きで再接続し、購読を再認可したうえで `onReady` コールバック内で HTTP API から最新データを再取得し、切断中に取りこぼしたシグナルを補完します。

### トラブルシューティング、単体テスト、カスタム WebSocket パス

- **実行時診断とキュー排出**：`realtime.diagnostics()` を呼び出すと、ユーザーやペイロード内容を含まない接続数、購読数、同時認可スロット使用状況、統合数、配信数、および `brokerState` を取得できます。`realtime.flush()` を呼び出すと、現在のプロセスのローカル配信キューが空になるまで待機できます（ブラウザー側の受信確認は待ちません）。
- **純粋な単体テスト**：実ソケットサーバーを起動せず、`@nocobase/realtime/server` から `createRealtimeService({ namespace: 'test' })` を直接インポートして `setup()` を呼び出し、インメモリの `ws` スタブと組み合わせて `connect()`、`subscribe()`、`publish()`、`flush()` を実行するだけで、認可拒否、配信統合、`disconnectUser()` の終了コードを検証できます。
- **カスタム WebSocket パス**：`/ws` 以外に独立したプロトコルをマウントしたい場合は、`@nocobase/app-server/application` から `webSocketRegistryToken` を解決して完全一致パスを登録できます（`Origin` を持たない非ブラウザー接続で `Authorization` ヘッダーが欠けている場合は即座に `401` を返します）。既定の `RealtimeProvider`、`/ws` ルート、および `webSocketRegistryToken` がまとめて無効化されるのは、アプリが `Application` の `options.websocket` を明示的に渡して低レベルアップグレードを引き受けた場合のみです。

## 関連ドキュメント

- [リアルタイム購読](../client/realtime.md)：ブラウザー側の `useRealtimeRefresh`、`refreshRealtimeQueries`、および切断からの復旧
- [トランザクション](../database/transactions.md)：`tx.afterCommit` コミット後コールバックとトランザクション境界
- [メッセージブローカー](message-broker.md)：データベーストランザクションと原子的に結び付く永続ドメインイベントと冪等消費
- [バックグラウンドジョブ](jobs.md)：単発の非同期ジョブと定期タスクの実行
- [キュー](queues.md)：高スループットな負荷平準化とインスタンス横断のレート制限制御消費
- [設定](configuration.md)：`config.yml` 設定モデルとシークレット管理
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンのインポートパス早見表
- [クラスター構成概要](../../../manual/operations/cluster/overview.md)：Enterprise 版マルチインスタンスの準備状況チェックと共有インフラ
