---
title: サービスとコンテナ
metaDescription: "NocoBase 3 サーバー側で ServiceToken・ServiceContainer・ServiceProvider によりステートレスな業務サービスを設計し、正確な起動・終了順序、HTTP／CLI／ジョブからの呼び出し、権限ポリシー・トランザクション・業務エラー境界を整理します。"
---

サーバー側の業務サービスは、検証・データ読み書き・トランザクション制御・ドメインルールをカプセル化し、HTTP ルート、アプリ CLI コマンド、バックグラウンドジョブから共通の実装を再利用できるようにします。NocoBase 3 では `@nocobase/service-provider` の軽量コンテナとライフサイクルレジストリを使って、フレームワーク機能・プラグイン・アプリ独自サービスを組み立てます。

## サービスの責務とコンテナ契約

### サービス設計の境界と依存性注入

**再利用可能な業務ルール**をサービスに置き、**トランスポート固有の処理**を入口層に残します。

| 層 | 担当すること | 担当しないこと |
| --- | --- | --- |
| **入口層（ルート／CLI／ジョブ）** | 認証、リクエストやフラグの解析、権限ポリシーの解決、HTTP ステータスや CLI 出力の整形 | テーブル横断の不変条件、トランザクション制御、DB 直接操作 |
| **業務サービス** | データ読み書き、ドメイン状態遷移、トランザクションと `afterCommit`、型付き業務エラーの送出 | Hono `Context` 依存、インスタンス上のリクエスト状態保持、HTTP `Response` 生成 |

長期的な依存（`DatabaseManager` や `Logging` など）はコンストラクタで注入し、呼び出しごとに変わる値（操作者、`RepositoryPolicy`、外側トランザクション接続など）はメソッド引数で渡します。

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly database: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy: RepositoryPolicy,
  ) {
    return this.database.transaction(async (tx) => {
      const orders = tx.repository('orders').withPolicy(policy);
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError('ORDER_NOT_FOUND', 'Order not found.');
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Only draft orders can be confirmed.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

### ServiceToken とコンテナメソッド

`createServiceToken<T>(name)` で型付きトークンを定義します。

```ts
import { createServiceToken } from '@nocobase/service-provider';
import type { OrderService } from './order-service.js';

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

`ServiceContainer` が提供する 5 つのメソッド：

| メソッド | 説明 |
| --- | --- |
| `instance(token, value)` | 生成済みの値やインスタンスを直接登録（遅延生成なし） |
| `singleton(token, factory)` | 遅延シングルトンファクトリを登録（**同期関数のみ**。初回 `resolve` で生成・キャッシュ） |
| `has(token)` | 指定トークンが登録済みかどうかを返す |
| `resolve(token)` | サービスを解決。未登録または循環依存時は例外を送出 |
| `resolveIfCreated(token)` | 生成済みシングルトン（または `instance`）のみを返し、未生成なら生成せず `undefined` を返す |

コンテナの重要な制約：

- **オブジェクト参照による照合**：内部 `Map` は `name` 文字列ではなく `token` オブジェクト参照で照合します。複数モジュールで同じトークン定数をインポートしてください（同名で二重生成しない）。
- **上書き不可・リクエストスコープなし**：同一トークンの再登録は例外になります。`transient` やリクエスト単位スコープはなく、リクエスト固有値はメソッド引数で渡します。
- **循環依存と失敗のキャッシュ**：循環依存は解決チェーン付きで例外になります。`singleton` ファクトリが例外を投げた場合、そのバインディングは失敗状態となり以後の `resolve` でも同じ例外を再送出します。

## Provider 登録とアプリ構成

### ServiceProvider の作成

`ServiceProvider<Application>` を継承し、同期の `register()` でサービス登録、非同期フックで初期化と解放を行います。

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService } from '../services/order-service.js';
import { orderServiceToken } from '../services/tokens.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (container) => new OrderService(container.resolve(databaseManagerToken)),
    );
  }

  override async boot(): Promise<void> {
    // DB や設定ストアに依存する初期化は boot() に置く
  }

  override async shutdown(): Promise<void> {
    // 終了時に未使用サービスを遅延生成しないよう resolveIfCreated を使う
    const service = this.app.container.resolveIfCreated(orderServiceToken);
    if (!service) return;
  }
}
```

- 各 Provider の `name` はアプリ内で一意である必要があります（重複すると `addServiceProvider()` が例外を送出）。
- `app.addServiceProvider(ProviderClass, ...args)` でコンストラクタ引数を渡せ、静的プロパティ `requiredConfigSections` で必須設定セクションを宣言できます。
- デフォルト WebSocket 構成で `/ws` 以外のカスタム WebSocket パスを登録する場合は、`@nocobase/app-server/application` の `webSocketRegistryToken` を解決します。

### デフォルトテンプレートの構成と読み込み順

デフォルトアプリテンプレートはサーバー構成を 3 ファイルに分けています。

1. **`server/app.ts`**：`createAppFromRuntime(runtime)` で `Application` を構築します。コンストラクタが設定・ルーター・メール送信・既定リアルタイム Provider を自動登録し、`app.ts` が 12 個のフレームワーク Provider（DB、多言語、ログ、キャッシュ、ID 生成、シークレット、セッション、ドライブ、キュー、ジョブ、メッセージブローカー、ランタイムモジュール）、HTTP ミドルウェア、`/api/healthz`、`app.addRuntimeContributions(runtime)`、SPA フォールバックルート、`AuditProvider` の順に組み込みます。
2. **`server/runtime.ts`**：`defineAppRuntime(...)` で設定・プラグイン・Provider・ルート・ルート上書き・サーバーロケールを束ねます。
3. **`server/providers/index.ts`**：アプリ独自の Provider 一覧をエクスポートします。既定の `SubmissionProvider`・`ConversationSharingProvider`・`TestDataProvider` を残したまま業務 Provider を追加します。

```ts
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import TestDataProvider from './test-data.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

`addRuntimeContributions()` はプラグインの Provider をアプリ独自 `serviceProviders` より先に登録するため、アプリの `boot()`・`start()` からプラグイン提供トークンを安全に解決できます。

## アプリのライフサイクルとリソース解放

### 起動フェーズ順序とルートマウントのタイミング

`await app.start()`（または初回 `app.fetch()`／WebSocket アップグレード時の遅延起動）は、次の順序で実行されます。

1. **設定事前検証とストレージロック**：設定ストア非依存ルールを検証し（違反時は `AppConfigInvalidError`）、`drive` または `database` セクションがあればアプリストレージロックを取得します。
2. **`register()`**：全 Provider の同期 `register()` を実行し、サービス登録とリアルタイム `/ws` ルート登録を行います。この段階では DB やネットワーク I/O を行いません。
3. **DB 先行起動と設定ストア接続**：最初に `DatabaseProvider.boot()` を実行し、直後に DB 設定ストア接続（全設定検証）と `registerLocales()` を行った後で、残り全 Provider の `boot()` を実行します。
4. **HTTP ルート登録（`registerRoutes()`）**：全 `boot()` 完了後、**`start()` より前**に実行されます。ルートファクトリは `register()`／`boot()` で準備したサービスを解決できますが、`start()` で初期化するリソース（キュー `setup()` や並行ロックマネージャーなど）は未起動のため、リクエストハンドラー内で利用します。
5. **`start()`**：バックグラウンドジョブ・キューワーカー・スケジューラー・並行ロックバックエンドなど稼働系コンポーネントを起動します。
6. **`ready()`**：全サービス起動完了後のフック（並行ロックマネージャーの初回取得など）。
7. **サンプルデータ生成（`buildSampleData()`）**：全 Provider が `ready()` になった後に `sampleDataToken` 登録済みビルダーを実行します。

内部の詳細は [起動ライフサイクル](../../framework/startup-lifecycle.md) と [依存性注入](../../framework/dependency-injection.md) を参照してください。

### グレースフルシャットダウンと失敗ロールバック

- **逆順終了**：`app.shutdown()` は `register()` 以降に到達した全 Provider（`register()` や `boot()` だけ完了したものを含む）の `shutdown()` を登録の逆順に実行します。
- **起動失敗時の自動ロールバック**：`boot()`・`start()`・`ready()` で例外が発生すると、到達済みの全 Provider へ自動的に逆順 `shutdown()` が走ります（終了処理でも失敗した場合は `AggregateError`）。`register()` の失敗では `shutdown()` は呼ばれません。
- **冪等な解放**：未使用シングルトンを終了時に生成しないよう、`shutdown()` では必ず `container.resolveIfCreated(token)` を使います。

## 各入口からのサービス呼び出し

### HTTP ルートからの呼び出し

HTTP ルートは認証・認可・入力検証・サービス呼び出し・業務エラーから `ApiError` への変換を担当します（詳細は [ルート](routes.md) と [認可](authorization.md)）。

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_CONFIRM } from '../../shared/access.js';
import { OrderServiceError } from '../services/order-service.js';
import { orderServiceToken } from '../services/tokens.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.post(
    '/orders/:id/confirm',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_CONFIRM),
    describeRoute({
      tags: ['Orders'],
      operationId: 'confirmOrder',
      summary: 'Confirm an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/confirm' }),
      responses: {
        200: dataResponse(z.object({ id: z.string(), status: z.string() })),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      const policy = await c.var.authz.policy(ORDERS_CONFIRM);
      try {
        const result = await orders.confirmOrder(
          c.req.param('id'),
          user.id,
          policy,
        );
        return c.json({ data: result });
      } catch (error) {
        if (error instanceof OrderServiceError) {
          throw new ApiError({
            status:
              error.code === 'ORDER_NOT_FOUND'
                ? 'NOT_FOUND'
                : 'FAILED_PRECONDITION',
            reason: error.code,
            domain: 'orders',
            message: error.message,
          });
        }
        throw error;
      }
    },
  );

  return router;
});
```

### アプリコマンドからの呼び出し

アプリ CLI コマンド（[アプリコマンド](../cli/app-commands.md)）では `this.withApp()` を使用し、完了または例外時に自動で `shutdown()` が実行されるようにします。

- DB やワーカーを起動せず登録済み設定・軽量サービスだけ参照したい場合は `app.registerProviders()` を呼びます。
- DB 操作や起動済みランタイムサービスが必要な場合は `await app.start()` を呼びます。

```ts
await this.withApp(async (app) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  await orders.confirmOrder(orderId, 'cli-operator', fullSystemPolicy);
});
```

### バックグラウンドジョブからの呼び出し

HTTP リクエストを持たないバックグラウンドジョブでは、Provider の `boot()`／`start()` で解決した業務サービスを `jobExecutorServiceToken`（[バックグラウンドジョブ](jobs.md)）のジョブクラスやスケジュールハンドラーへ注入します。特定ユーザーの権限下で処理する場合は、`authz.for(identity)` に `subjects` を明示して評価してください（[認可](authorization.md)）。

## 権限ポリシー、トランザクションと業務エラー

- **権限ポリシーの明示受け渡し**：ユーザー向けサービスメソッドは入口で計算した `RepositoryPolicy`（またはスロットマップ）を受け取り、`tx.repository(name).withPolicy(policy)` で実行することで行・列権限の迂回を防ぎます。
- **トランザクションとコミット後処理**：複数書き込みは `database.transaction(async (tx) => ...)` にまとめ、コールバック内は必ず `tx` を使います。コミット後のリアルタイム通知やキャッシュ無効化は `tx.afterCommit(...)` へ登録します（トランザクション終了後の呼び出しは例外になります）。詳細は [トランザクション](../database/transactions.md) と [データ変更イベント](../database/events.md) を参照してください。
- **業務エラーとトランスポートの分離**：サービス層は HTTP レスポンスを作らず安定したエラーコード付きドメイン例外を送出し、HTTP ルートでは `ApiError`、CLI では終了コード、ジョブでは再試行判定へ変換します。

## 検証とテスト

実コンテナまたは分離テスト DB で以下を確認します（テスト構成は [テスト](../testing.md)）。

- **コンテナとライフサイクル**：重複登録の拒否、`boot()` 失敗時の逆順 `shutdown()`、`resolve()` 未呼び出しのまま `shutdown()` しても遅延生成が起きないこと。
- **ルート登録タイミング**：`app.fetch()` を実行し、ルートファクトリが `start()` 依存リソースを登録時に誤参照していないこと。
- **業務境界**：許可ポリシー・拒否スコープ・不正状態遷移・エラー時ロールバックを確認します。
