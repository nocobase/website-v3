---
title: サービスとコンテナ
metaDescription: "NocoBase 3 サーバー側の業務サービスと依存性注入を基礎から実践まで解説します。4 つのコア概念、最初の業務サービスを追加して呼び出す 4 ステップ、頻出の組み込みトークン、ライフサイクルフックの注意点、権限ポリシー、トランザクション、複数入口からの再利用を整理します。"
---

業務ロジックを HTTP ルートへ直接書き込むと、アプリ CLI コマンド、バックグラウンドジョブ、結合テストから再利用できなくなります。また、モジュールスコープのグローバル変数としてサービスを保持すると、実行時に組み立てられるデータベース、ロガー、プラグインの依存関係を取得できず、複数アプリや並列テスト間での汚染を招き、終了時の順序立ったリソース解放も行えません。

純粋なユーティリティ関数やステートレスな計算（フォーマット整形や純粋な入力検証など）は通常の TypeScript の `export` でインポートすれば十分であり、コンテナに入れる**必要はありません**。ある業務処理がフレームワークやプラグインのサービスに依存する場合、ルート、CLI、バックグラウンドジョブをまたいで再利用したい場合、または起動・終了時の初期化や解放が必要な場合は、業務サービスとしてカプセル化し `@nocobase/service-provider` に管理させます。フレームワークは明示的な `ServiceToken` とデコレーター不要の設計を採用しており、各 `Application` が独立した遅延シングルトンコンテナ `ServiceContainer` を持ち、暗黙のリクエストスコープは存在しません。

> [!TIP]
> 本ページはサーバー側アプリ開発の実践に焦点を当てています。コンテナの 4 状態ステートマシン、パッケージ間のトークン同一性分裂の仕組み、全フェーズバリアや 3 ランタイムの起動順序を詳しく知るには、[依存性注入コンテナ](../../framework/dependency-injection.md) および [起動ライフサイクル](../../framework/startup-lifecycle.md) を参照してください。

## 4 つのコア概念

コードを書き始める前に、4 つの概念の役割分担を整理します。

| 概念 | 役割 | 代表的な書き方 |
| --- | --- | --- |
| **Service（業務サービス）** | 具体的な業務ロジックをカプセル化する通常の TypeScript クラス | `class OrderService { ... }` |
| **ServiceToken（サービストークン）** | サービスに付与する型付きの「引換券」。登録や取得時に完全な型を保持します | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer（サービスコンテナ）** | アプリ単位のシングルトン管理ロッカー。インスタンスと依存解決を統合管理します | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider（サービスプロバイダー）** | サービスをコンテナへ登録し、アプリの起動・終了ライフサイクルに接続します | `class OrdersProvider extends ServiceProvider<Application>` |

全体の流れは 4 ステップのみです。**Service と Token を定義する → Provider の `register()` でコンテナへ登録する → Provider を `server/providers/index.ts` に追加する → ルート、コマンド、ジョブから `resolve(token)` で呼び出す**。

## クイックスタート：最初の業務サービスを作成して呼び出す

まずは認可、トランザクション、OpenAPI アノテーションを重ねずに、最小限のコードでエンドツーエンドの業務サービスを動かします。

### ステップ 1：サービスクラスとトークンを作成する

`server/services/order-service.ts` を作成し、コンストラクタで長期依存（`DatabaseManager` など）を受け取り、同じモジュールから対応する `ServiceToken` をエクスポートします。

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### ステップ 2：ServiceProvider を作成してコンテナに登録する

`server/providers/orders.ts` を作成し、同期メソッド `register()` で `OrderService` を遅延シングルトンとして登録します（ファクトリ引数 `resolver` は読み取り専用ビューで、他のフレームワークや業務トークンを解決できます）。

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

各 Provider の `name` はアプリ内で一意でなければならず、重複すると登録時に即座に例外が発生します。サービス同士が依存し合う場合は、ファクトリ内で `resolver.resolve(otherServiceToken)` を呼び出すだけです。純粋な単体テストを書く場合は、コンテナを経由せず直接 `new OrderService(fakeDb)` を生成できます（詳細は [テスト](../testing.md) を参照してください）。

### ステップ 3：アプリの Provider 一覧に追加する

`server/providers/index.ts` に `OrdersProvider` を追加します（デフォルトテンプレートに含まれる Provider は残してください）。

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

起動時、プラグインが登録する Provider は常にアプリ自身の `serviceProviders` より先に処理されるため、アプリの Provider から公式プラグインがエクスポートするトークンを安全に解決できます。

### ステップ 4：HTTP ルートで解決してマウントする

`server/routes/orders.ts` を作成し、`app.container.resolve(orderServiceToken)` でサービスを取得します（本番ルートに必要な認証、認可、入力検証、OpenAPI 宣言については [ルート](routes.md) と [認可](authorization.md) を参照してください）。

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

続いて `server/routes/index.ts` のエクスポート配列に `orderRoutes` を追加すれば有効になります（アクセスパスは `/api/orders/:id/summary` です）。

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## よく使う組み込みサービストークンとライフサイクルの注意点

### 頻出のサーバー組み込みトークン

`ServiceProvider` のファクトリやライフサイクルフックでは、よく使う組み込みトークンを専用サブパスからインポートします（全量一覧は [サービストークン一覧](../../reference/service-tokens.md) を参照してください）。

| トークン | 推奨インポートサブパス | 用途 |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | データベース接続、Repository、トランザクション管理 |
| `loggingToken` | `@nocobase/app-server/logging` | モジュール単位の構造化ロガー（`getLogger('orders')`） |
| `cachingToken` | `@nocobase/app-server/caching` | アプリキャッシュ、カウンター、ブルームフィルター |
| `driveManagerToken` | `@nocobase/app-server/drive` | ローカル、S3、OSS などのファイルストレージドライバー |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | 非同期バックグラウンドジョブと定期ジョブの登録・スケジュール |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | 認証インスタンスとルートガードミドルウェア（`required()` / `optional()`） |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | サーバー認可ガードミドルウェアとデータポリシー評価 |

### ライフサイクルフックの選び方と避けるべき落とし穴

`register()` に加えて、`ServiceProvider` はフェーズバリアに従って `boot()` → *(HTTP ルートをマウント)* → `start()` → `ready()` の順に実行され、停止時や起動失敗時には**登録の逆順**で `shutdown()` が呼ばれます（完全な順序とコンテナ制約は [起動ライフサイクル](../../framework/startup-lifecycle.md) と [依存性注入コンテナ](../../framework/dependency-injection.md) を参照してください）。業務開発では次の 4 つの落とし穴を避けてください。

- **`register()` は厳密に同期実行とし、I/O や書き込み可能設定の早期読み取りを行わない**：ここでは `singleton()` / `instance()` のバインドのみを行います。データベース、完全な設定、イベント購読に依存する初期化はすべて `boot()` に置き、キュー消費者やスケジューラーなどの稼働系コンポーネントは `start()` に置きます。
- **ルートファクトリのトップレベルで `start()` 後にしか準備できないコンポーネントを呼ばない**：`defineApiRoutes` は `boot()` の後、`start()` の前に実行されます。ルートファクトリのトップレベルで業務サービスを解決することはできますが、`start()` で起動する機能はリクエストハンドラーの実行時に呼び出してください。
- **トークンはオブジェクト参照で照合され、シングルトンにリクエスト状態を保持しない**：常に単一モジュールから同一のトークンをインポートします（同じ名前で `createServiceToken('同名')` を二重呼び出ししないでください）。シングルトンはすべての並列リクエストで共有されるため、現在のユーザー、トランザクション `tx`、`RepositoryPolicy` は必ずメソッド引数で渡します。
- **`shutdown()` は冪等にし、`resolveIfCreated()` で自前リソースのみを解放する**：起動途中で失敗した場合、到達済みの Provider に対して逆順で `shutdown()` が呼ばれます。`resolve()` で未使用サービスの遅延生成を誘発したり、借用した共有フレームワークサービスを終了したりしないでください。

```ts
override async boot(): Promise<void> {
  // データベースやマウント済み設定ストアに依存する初期化は boot() に配置する
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## 本番運用と複数入口からの再利用

### サービス層と入口層の責務境界

**再利用可能なドメインルール**はサービス層に残し、**トランスポートやプロトコルの詳細**は入口層に留めます。

| 層 | 担当すること | 担当しないこと |
| --- | --- | --- |
| **入口層（ルート / CLI / バックグラウンドジョブ）** | 認証、リクエストパラメーターやコマンドオプションの解析、権限ポリシーの評価、HTTP ステータスコードや CLI 出力への変換 | テーブル横断の業務検証、トランザクションオーケストレーション、DB 書き込みロジックの直接組み立て |
| **業務サービス** | データの読み書き、ドメイン状態の検証、トランザクションと `afterCommit` の管理、業務上の意味を持つドメインエラーの送出 | Hono `Context` への依存、単一リクエスト状態のキャッシュ、HTTP `Response` の組み立て |

### 権限ポリシー、トランザクション、ドメインエラーの受け渡し

**呼び出しごとに変化するコンテキスト**（操作者 `actorId`、任意の権限ポリシー `policy` など）をメソッド引数としてサービスへ渡し、トランザクション内で `withPolicy()` と組み合わせて実行し、HTTP と疎結合なドメイン例外を送出します。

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
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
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

HTTP ルート側では `authenticationToken`（`auth`）と `authorizationToken`（`authz`）を解決し、現在のリクエストに対する `policy` を計算してサービスへ渡し、ドメイン例外を `@nocobase/app-server/router` の `ApiError` へ統一変換します（トランザクションとコミット後イベントの詳細は [トランザクション](../database/transactions.md) と [データ変更イベント](../database/events.md) を参照してください）。

```ts
// auth / authz はそれぞれコンテナから authenticationToken / authorizationToken で解決する
// ApiError は @nocobase/app-server/router からインポートする
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### CLI コマンドとバックグラウンドジョブでの再利用

- **アプリ CLI コマンド**（[アプリコマンドの作成](../cli/app-commands.md) を参照）：`this.withApp(async ({ app }) => ...)` を使って必要に応じてアプリを作成し、コールバック終了時または例外発生時に自動でクリーンアップします。軽量サービスや静的設定だけが必要な場合は `app.registerProviders()` で十分であり、データベース操作や完全なランタイムサービスが必要な場合は `await app.start()` を呼び出します。

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // システムレベルの運用コマンドでは policy を省略できる。特定ユーザーの権限で制約したい場合は RepositoryPolicy を明示的に構築して渡す
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **バックグラウンドジョブ**（[バックグラウンドジョブ](jobs.md) を参照）：バックグラウンドジョブには HTTP リクエストコンテキストがありません。通常は Provider の `boot()` で `jobExecutorServiceToken` を解決してジョブハンドラーを登録し、`start()` でエグゼキューターを起動します。特定ユーザーの権限下で処理を実行する必要がある場合は、`authz.for(identity)` を明示的に呼び出して `subjects` を渡してください（詳細は [認可](authorization.md) を参照）。

## 関連ドキュメント

- 低レベルコンテナのステートマシン、トークン同一性、テストダブル：[依存性注入コンテナ](../../framework/dependency-injection.md)
- `ServiceProvider` フェーズバリアと 3 ランタイムの起動と終了の順序：[起動ライフサイクル](../../framework/startup-lifecycle.md)
- フレームワークおよび公式プラグイントークンの全量検索：[サービストークン一覧](../../reference/service-tokens.md)
- クライアント側のサービス登録と状態購読：[クライアント › サービスとコンテナ](../client/services-and-container.md)
- HTTP ルート定義、入力検証、権限ガード：[ルート](routes.md)、[認可](authorization.md)
