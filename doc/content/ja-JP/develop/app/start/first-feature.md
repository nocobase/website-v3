---
title: 最初の業務機能を解剖する
metaDescription: 販売注文（orders）モジュールを通して NocoBase 3 のフルスタック実装を解説します。マイグレーション、統一認可と行レベル範囲、サーバー API とアプリ内通知、画面とボタン制御、テストまで一連の構造を把握できます。
---

[最初の業務機能を開発する](../../../manual/start/first-feature.md)では、自然言語で Coding Agent に**販売注文**（`orders`）モジュールを実装させ、データテーブル・ロール権限・アプリ内通知を画面上で検証しました。本ページではその背後にあるコードを開き、「データ → 認可 → サーバー API と通知 → フロントエンド → テスト」の順に全体の仕組みを分解します。

## 全体構成とファイル配置

[プロジェクト構成](project-structure.md)の登録ルールに従い、販売注文モジュールは次の 6 箇所に配置され、明示的なエントリからアプリに組み込まれます。

| レイヤー | 業務ファイル | 登録エントリ | 役割 |
| --- | --- | --- | --- |
| **データベース** | `database/main/migrations/202612180001_create_orders.ts` | `pnpm nocobase db apply` で自動読み込み | `orders` テーブル、デフォルト値、一意制約、インデックスを定義 |
| **共有権限識別子** | `shared/access.ts` | クライアント・サーバー双方からインポート | `pageAccess` と `actionAccess` 定数を一元定義 |
| **権限リソース** | `server/providers/orders.ts` | `server/providers/index.ts` | `authz.resources.define` で操作・行範囲・リスク区分を登録 |
| **サーバー API** | `server/routes/orders.ts` | `server/routes/index.ts` | ガード検証、入力チェック、データポリシー適用、コミット後の通知送信 |
| **フロントエンド画面** | `client/pages/orders/index.tsx` | `client/routes.ts` | メニュー登録、API 呼び出し、`useCan` によるボタン表示制御 |
| **多言語・テスト** | `client/locales/{en-US,zh-CN}.ts`、`tests/server/orders.test.ts` | テンプレート自動読み込み / `pnpm test` | UI 文言の管理、実データベースを使った権限範囲と通知の検証 |

承認リクエスト 1 件の実行フローは次のとおりです。

```text
ブラウザで「承認」をクリック（client/pages/orders）
  → POST /api/orders/:id/approve（server/routes/orders.ts）
  → auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  → apiValidator('json', ApproveBody) で入力を検証
  → c.var.authz.policy(ORDERS_APPROVE) で単一テーブルの RepositoryPolicy を生成
  → db.transaction() 内で tx.repository('orders').withPolicy(policy) により更新
  → tx.afterCommit() で notificationServiceToken からアプリ内通知を送信
```

## テーブルと制約

**システム設定 › データベース** で確認した `orders` テーブルは `database/main/migrations/202612180001_create_orders.ts` で定義されています。NocoBase 3 ではスキーマを常に不変マイグレーションの `builder` で宣言し、マイグレーションと別のモデルファイルは持ちません。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('orderNo', { length: 32 }).notNull();
      collection.string('customerName', { length: 120 }).notNull();
      collection.decimal('amount', { precision: 12, scale: 2 }).notNull();
      collection.decimal('discount', { precision: 5, scale: 2 }).notNull().defaultTo(0);
      collection.string('status', { length: 24 }).notNull().defaultTo('draft');
      collection.string('ownerId', { length: 64 }).notNull();
      collection.string('branch', { length: 64 }).notNull();
      collection.date('orderDate').notNull();
      collection.unique('orderNo');
      collection.index(['status', 'branch']);
      collection.index('ownerId');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});
```

ポイントは 3 つあります。

- **制約をデータベースに持たせる**：`orderNo` の一意制約、`status` のデフォルト `'draft'`、`discount` のデフォルト `0` をマイグレーションで宣言し、並行書き込みでの不整合を防ぎます。
- **論理名と物理名の分離**：コード上は一貫してキャメルケースの論理名（`orderNo`、`ownerId`）を使い、物理カラム名への変換は方言アダプタに任せます。
- **行レベル権限向けの所有者フィールド**：担当営業のユーザー ID を `ownerId` に保存することで、組み込みの `recordsIOwn` スコープをカスタムリゾルバなしで再利用できます。

`pnpm nocobase db apply` を実行すると物理テーブルが作成され、`database/main/collections/orders/` の参照キャッシュが自動更新されます。詳細は[テーブル作成とマイグレーション](../database/migrations.md)を参照してください。

## 権限リソースとデータ範囲

まず `shared/access.ts` にページ権限と操作権限の定数を定義し、クライアントとサーバーで共有します。

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

次に `server/providers/orders.ts` の `boot()` で `authz.resources.define(...)` を呼び出し、単一の定義元として登録します。**システム設定 › ロールと権限 › 業務操作** に並ぶカード、行範囲オプション、機密操作バッジはすべてこの定義から生成されます。

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'my-app' });

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app.orders';

  override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: 'orders',
      title: label('orders.title'),
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: { title: label('orders.view'), defaultFor: ['sales.orders'], agentDefault: true },
        create: { title: label('orders.create'), requires: ['view'] },
        edit: { title: label('orders.edit'), requires: ['view'] },
        approve: {
          title: label('orders.approve'),
          requires: ['view'],
          on: 'update',
          risk: 'sensitive',
        },
      },
    });
  }
}
```

`OrdersProvider` を `server/providers/index.ts` の配列に追加すると、次の仕組みが有効になります。

- **行レベル範囲の自動連携**：`collection: 'orders'` を紐づけることで、ロール名をコードに書かずに管理画面から営業担当へ `recordsIOwn`、営業マネージャーへ `allRecords` を設定できます。
- **機密操作の分離**：承認操作 `approve` に `on: 'update'` と `risk: 'sensitive'` を指定することで、一括選択やテンプレートから除外されます。
- **ページと操作の補助リンク**：`usedOn` と `defaultFor` によりページ付与時に基本的な閲覧操作を提案しつつ、裏側ではページ権限と操作権限を厳密に分離します。

詳細は[認可](../server/authorization.md)を参照してください。

## サーバー API と通知フロー

`server/routes/orders.ts` で `defineApiRoutes()` を使って `/api/orders` 配下のルートを定義し、`server/routes/index.ts` に追加します。一覧取得と承認通知の骨格は次のとおりです。

```ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // 認証ミドルウェアはこのモジュールのパスに限定し '*' は使わない
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List sales orders',
      security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
      responses: { 200: listResponse(z.record(z.string(), z.unknown())), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const filter = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])] : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...filter, limit: 100 }),
        repo.count(filter),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );

  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Approve or return a sales order',
      responses: { 200: dataResponse(z.record(z.string(), z.unknown())), ...apiErrorResponses },
    }),
    apiValidator('json', ApproveBody),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_APPROVE);
      const id = c.req.param('id');
      const { decision: nextStatus } = c.req.valid('json');

      const updated = await db.transaction(async (tx) => {
        const repo = tx.repository('orders').withPolicy(policy);
        const current = await repo.findOne({ filter: { id } });
        if (!current) {
          throw new ApiError({ status: 'NOT_FOUND', reason: 'ORDER_NOT_FOUND', message: 'Order not found.' });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'ORDER_NOT_PENDING',
            message: 'Only pending orders can be approved.',
          });
        }
        const { record } = await repo.updateOne({
          filter: { id, status: 'pending' },
          values: { status: nextStatus },
        });

        // ロールバック時の誤送信を防ぐため afterCommit で通知を送る
        tx.afterCommit(() =>
          notification.send({
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
            source: { type: 'sales.order', referenceId: id },
            messages: {
              inbox: {
                to: String(current.ownerId),
                title: `Order ${current.orderNo} ${nextStatus}`,
                body: `Order ${current.orderNo} status changed to ${nextStatus}.`,
                target: { type: 'route', path: `/orders/${id}` },
              },
            },
          }),
        );
        return record;
      });

      return c.json({ data: updated });
    },
  );

  return router;
});
```

この実装には NocoBase 3 サーバー開発の基本原則が 4 つ含まれています。

1. **サービスはファクトリ初期化時に 1 回解決する**：`db`、`auth`、`authz`、`notification` をリクエストごとではなくルートファクトリ内で取得します。
2. **入力検証の前に認可ガードを置く**：`authz.guard(...)` を `describeRoute()` と `apiValidator()` より先に配置し、無権限リクエストを即座に `403` で弾きます。一覧と `count()` には同じ `withPolicy(policy)` を適用します。
3. **更新条件に前提状態を含める**：`updateOne` の `filter` に `status: 'pending'` を入れ、並行実行による二重承認を防ぎます。
4. **副作用は `afterCommit` へ逃がす**：`notificationServiceToken` 経由で `inbox` チャネルへ送信し、`idempotencyKey` で重複送信を防ぎ、デプロイプレフィックスなしの `target.path` を渡します。

詳細は[ルート](../server/routes.md)、[Repository によるデータ読み書き](../database/repositories.md)、[トランザクション](../database/transactions.md)、[通知](../server/notifications.md)を参照してください。

## フロントエンド画面・メニューと権限表示

フロントエンドの組み込みは 2 ステップです。

まず `client/routes.ts` の `defineAppRoutes([...])` に `shared/access.ts` の `ORDERS_PAGE` を使ってルートを追加します。

```ts
import { ORDERS_PAGE } from '../shared/access.js';

{
  name: 'orders',
  path: '/orders',
  auth: 'required',
  authz: ORDERS_PAGE,
  navigation: { title: 'navigation.orders', icon: ShoppingCart },
  componentLoader: () => import('./pages/orders/index.js'),
}
```

- `navigation` でサイドバーのタイトルとアイコンを宣言します。
- `authz: ORDERS_PAGE` によりメニューの自動出し分けと **ロールと権限 › ページアクセス** への登録が行われます。
- `path` に `/main` のようなデプロイプレフィックスは書きません。

次に `client/pages/orders/index.tsx` で `useApiClient()` から API を呼び出し、`useCan()` でボタンの表示を制御します。

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

const api = useApiClient();
const canCreate = useCan(ORDERS_CREATE);
const canApprove = useCan(ORDERS_APPROVE);

// パスは /api からの相対指定（/main/api をハードコードしない）
const list = await api.get<{ data: OrderRow[]; meta: { total: number } }>('orders', {
  params: { status, branch, q },
});
await api.post(`orders/${order.id}/approve`, { decision: 'approved' });
```

`useCan()` は読み込み中や失敗時に `can: false`（フェイルクローズ）を返すため、営業担当に承認ボタンが一瞬表示されることもありません。UI 制御は体験のための仕組みであり、実際の保護はサーバーの `authz.guard()` と `withPolicy()` が担います。詳細は[ページとメニュー](../client/pages-and-menus.md)、[認証と認可](../client/auth.md)、[API リクエスト](../client/api-requests.md)を参照してください。

## 多言語と検証テスト

- **多言語文言**：メニュー名（`navigation.orders`）、リソース操作名、ステータス表示は `client/locales/en-US.ts` と `client/locales/zh-CN.ts` に記述します（`client/locales/system/` は編集しません）。
- **テスト観点**：`tests/server/orders.test.ts` で実データベースと通常の**営業担当**・**営業マネージャー**アカウント（root 以外）を使い、未ログインの `401`、営業担当の自分の注文のみ表示と承認 `403`、営業マネージャーの承認とアプリ内通知生成、承認済み注文の再承認 `400 FAILED_PRECONDITION` を検証します。
- **検証コマンド**：
  ```bash
  pnpm nocobase db apply              # マイグレーション適用と collections キャッシュ更新
  pnpm nocobase authorization check   # ページ・リソース・ガード宣言の静的チェック
  pnpm nocobase openapi check         # describeRoute とスキーマ契約の検証
  pnpm test tests/server/orders.test.ts
  pnpm check                          # コミット前の全ゲートチェック
  ```

テストユーティリティの詳細は[テスト](../testing.md)を参照してください。

## 次のステップ

全体の流れを押さえたら、各レイヤーのガイドへ進みます。

- データベース：[テーブル作成とマイグレーション](../database/migrations.md) · [Repository によるデータ読み書き](../database/repositories.md)
- サーバー：[サービスとコンテナ](../server/services-and-container.md) · [ルート](../server/routes.md) · [認可](../server/authorization.md)
- クライアント：[ページとメニュー](../client/pages-and-menus.md) · [認証と認可](../client/auth.md) · [API リクエスト](../client/api-requests.md)
