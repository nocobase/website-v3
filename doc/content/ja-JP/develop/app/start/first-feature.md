---
title: 最初の業務機能を解剖する
metaDescription: "受注（orders）モジュールを例に NocoBase 3 アプリのフルスタック構造を解説。DB マイグレーション、リソース権限とレコードスコープ、OpenAPI と cliRoute を備えたルート、トランザクション内通知、フロントエンド連携と静的検証まで。"
---

[最初の業務機能を開発する](../../../manual/start/first-feature.md) では、業務要件から**受注**（`orders`）モジュールを実装して画面で確認しました。本ページではアプリケーションのソースコードを開き、「データモデル、権限リソース、サーバー API と通知、フロントエンド UI、品質検証」の 5 層に分けて、`pnpm check` を通過する実装の組み立て方を解説します。

## 機能範囲とファイル構成

[プロジェクト構造](project-structure.md) の配置および登録ルールに沿って、受注機能は次のファイルに分かれます。

| 層 | 業務ファイル | 登録エントリ | 役割 |
| --- | --- | --- | --- |
| **DB マイグレーション** | `database/main/migrations/202612180001_create_orders.ts` | `pnpm nocobase db apply` が自動読み込み | `orders` テーブルのカラム、デフォルト値、一意制約、インデックスを宣言 |
| **共有権限識別子** | `shared/access.ts` | クライアント・サーバー双方から import | `pageAccess` と `actionAccess` 定数を一箇所で宣言 |
| **サーバープロバイダー** | `server/providers/orders.ts` | `server/providers/index.ts` | `boot()` で権限リソースと承認通知種別を登録 |
| **サーバールート** | `server/routes/orders.ts` | `server/routes/index.ts` | 認証・認可ガード、OpenAPI と `cliRoute` 宣言、トランザクション更新とコミット後通知 |
| **クライアントルートと画面** | `client/pages/orders/index.tsx` | `client/routes.ts` | サイドバー登録、権限に応じたボタン制御、API 呼び出し、Toast 通知 |
| **多言語とテスト** | `client/locales/{en-US,zh-CN}.ts`、`tests/server/orders.test.ts` | テンプレート自動読み込み、`pnpm test` | 画面・権限ラベルの翻訳と、非ルート権限アカウントでの結合テスト |

承認リクエスト 1 件の処理フローは次のとおりです。

```text
ブラウザで「承認」をクリック（client/pages/orders/index.tsx）
  -> POST /api/orders/:id/approve（server/routes/orders.ts）
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) で入力を検証
  -> c.var.authz.policy(ORDERS_APPROVE) で単一テーブルの RepositoryPolicy を取得
  -> db.transaction() 内で tx.repository('orders').withPolicy(policy) により条件付き更新
  -> tx.afterCommit() で notification.notify('orders.approved', ...) を非同期送信
```

## データモデルとマイグレーション

NocoBase 3 では、`database/<connection>/migrations/` 配下の不変マイグレーションがスキーマ定義の唯一の真実源であり、マイグレーションとは別の Model ファイルは管理しません。

```ts
// database/main/migrations/202612180001_create_orders.ts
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

設計上のポイントは次の 3 点です。

- **制約をデータベース側に持たせる**：`orderNo` の一意制約、`status` のデフォルト `'draft'`、`discount` のデフォルト `0` をマイグレーションで宣言し、並行書き込み時の不整合を防ぎます。
- **論理名と物理名の分離**：コードでは常にキャメルケースの論理名（`orderNo`、`ownerId`）を使い、物理カラム名へのマッピングは方言レイヤーに任せます。
- **行レベル権限用の所有者カラム**：担当営業のユーザー ID を `ownerId` に保持しておくことで、組み込みの `recordsIOwn` スコープをそのまま利用できます。

`pnpm nocobase db apply` を実行するとテーブルが作成され、`database/main/collections/` 配下のキャッシュも自動更新されます。詳細は [テーブル作成とマイグレーション](../database/migrations.md) を参照してください。

## リソース権限とレコードスコープの宣言

まず `shared/access.ts` にページ権限とアクション権限の識別子を定義し、クライアントとサーバーで共通利用します。

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

続いて `server/providers/orders.ts` の `boot()` で権限リソースとユーザー向け通知種別を登録し、`OrdersProvider` を `server/providers/index.ts` のエクスポート配列へ追加します。

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns はルート package.json の name と一致させ、client/locales/{en-US,zh-CN}.ts に翻訳を用意する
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
        view: { title: label('orders.actions.view'), defaultFor: ['sales.orders'], agentDefault: true },
        create: { title: label('orders.actions.create'), requires: ['view'] },
        edit: { title: label('orders.actions.edit'), requires: ['view'] },
        approve: {
          title: label('orders.actions.approve'),
          requires: ['view'],
          on: 'update',
          risk: 'sensitive',
        },
      },
    });

    if (this.app.container.has(notificationTemplateRegistryToken)) {
      const templates = this.app.container.resolve(notificationTemplateRegistryToken);
      templates.register({
        id: 'orders.approved',
        contributor: 'my-app',
        category: 'Orders',
        name: 'Order approval result',
        trigger: 'When a pending sales order is approved or returned',
        recipients: 'The sales owner of the order',
        businessRule: 'Sent after the order status update commits',
        locales: ['en-US', 'zh-CN'],
        languagePolicy: 'Uses each recipient preference, falling back to app default',
        variables: [
          { name: 'orderNo', description: 'Sales order number' },
          { name: 'decision', description: 'Approval decision (approved or draft)' },
        ],
        channels: { 'in-app': 'required', email: 'on' },
        content: ({ locale, data }) => {
          const orderNo = String(data.orderNo ?? '');
          const decision = String(data.decision ?? '');
          if (locale === 'zh-CN') {
            return {
              title: `订单 ${orderNo} 审批结果更新`,
              body: `订单 ${orderNo} 状态已变更为 ${decision}。`,
            };
          }
          return {
            title: `Order ${orderNo} ${decision}`,
            body: `Order ${orderNo} status changed to ${decision}.`,
          };
        },
        sample: { orderNo: 'SO-2026-0001', decision: 'approved' },
      });
    }
  }
}
```

権限リソース定義の主なルールは次のとおりです。

- **名前空間とアクション文言の整合**：`ns` はルート `package.json` の `name` と一致させ、`client/locales/en-US.ts` と `client/locales/zh-CN.ts` にキーを追加します。アクション名は `View`、`Create`、`Edit`、`Approve` のように短い動詞に保ちます。
- **行レベルスコープの自動連携**：`collection: 'orders'` を指定すると、**システム設定 › ロールと権限** で営業担当に `recordsIOwn`、営業マネージャーに `allRecords` を選択できるようになります。
- **センシティブ操作の隔離**：`approve` に `on: 'update'` と `risk: 'sensitive'` を宣言すると、ロール編集画面にセンシティブ表示が付き、一括テンプレートで誤って付与されません。

詳細は [認可](../server/authorization.md) および [通知](../server/notifications.md) を参照してください。

## サーバー API、OpenAPI、業務アクション

`server/routes/orders.ts` で `defineApiRoutes()` を使って `/api/orders` 配下のルートを定義し、`server/routes/index.ts` へ追加します。

### 保護された一覧と承認ルートの宣言

ルートごとに認証、認可、OpenAPI 記述、CLI マッピングを揃えます。特に `security` に `{ runToken: [] }` を含める場合、`...cliRoute({ action: '...' })` を併記しないと `pnpm nocobase openapi check` が失敗します。

```ts
// server/routes/orders.ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, isDatabaseError, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    customerName: z.string(),
    amount: z.union([z.number(), z.string()]),
    discount: z.union([z.number(), z.string()]),
    status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']),
    ownerId: z.string(),
    branch: z.string(),
    orderDate: z.string(),
  })
  .meta({ ref: 'Order' });

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

const ORDER_SECURITY = [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }];

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // 認証ミドルウェアはワイルドカード '*' ではなく対象パスのみに適用
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List sales orders',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const criteria = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q
              ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])]
              : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...criteria, limit: 100 }),
        repo.count(criteria),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );
```

- **認証モジュールは `@nocobase/app-plugin-authentication/server` から import**：サーバー側のエントリを明示します。
- **レスポンススキーマに `.meta({ ref: 'Order' })` を付与**：OpenAPI に再利用可能なコンポーネントスキーマとして出力されます。
- **サービスは初期化時に一度だけ解決**：`db`、`auth`、`authz`、`notification` をファクトリ内で解決し、`findMany()` と `count()` で同一の `policy` を共有します。

### トランザクション更新、競合検証、通知送信

承認アクションでは前提状態の検証、競合処理、コミット後通知を組み合わせます。`new ApiError(...)` には必須の `domain` を必ず渡し、条件付き `updateOne({ filter: { id, status: 'pending' } })` が競合により `RECORD_NOT_FOUND` を投げた場合は `404` ではなく `400 FAILED_PRECONDITION` へ変換します。

```ts
  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Approve or return a sales order',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/approve', command: 'orders approve' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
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
          throw new ApiError({
            status: 'NOT_FOUND',
            domain: 'orders',
            reason: 'ORDER_NOT_FOUND',
            message: 'Order not found.',
          });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            domain: 'orders',
            reason: 'ORDER_NOT_PENDING',
            message: 'Only pending orders can be approved.',
          });
        }

        let record: Record<string, unknown>;
        try {
          ({ record } = await repo.updateOne({
            filter: { id, status: 'pending' },
            values: { status: nextStatus },
          }));
        } catch (error) {
          if (isDatabaseError(error, 'RECORD_NOT_FOUND')) {
            throw new ApiError({
              status: 'FAILED_PRECONDITION',
              domain: 'orders',
              reason: 'ORDER_NOT_PENDING',
              message: 'Order status changed before approval completed.',
            });
          }
          throw error;
        }

        // ロールバック時の誤送信を防ぐため afterCommit で通知する
        tx.afterCommit(() =>
          notification.notify('orders.approved', {
            to: [String(current.ownerId)],
            data: { orderNo: String(current.orderNo), decision: nextStatus },
            target: { type: 'route', path: `/orders/${id}` },
            source: { type: 'sales.order', referenceId: id },
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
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

低レベルの `notification.send()` ではなく `notification.notify('orders.approved', ...)` を使うことで、登録済みテンプレート、受信者の言語、通知設定が自動的に適用され、`idempotencyKey` により重複送信も防げます。詳細は [HTTP ルートと API](../server/routes.md)、[Repository による読み書き](../database/repositories.md)、[トランザクションとポストフック](../database/transactions.md) を参照してください。

## クライアントのルート、ページ、権限連動 UI

ページをアプリシェルへ組み込み、権限と連動させる手順は次の 2 段階です。

### ルートとメニューエントリの登録

`client/routes.ts` の `defineAppRoutes([...])` に受注ルートを追加し、`shared/access.ts` の `ORDERS_PAGE` を指定します。

```ts
// client/routes.ts
import { ShoppingCart } from 'lucide-react';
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

- `path` にデプロイプレフィックス（`/main` など）は含めません。実行時に自動付与されます。
- `authz: ORDERS_PAGE` により、サイドバー項目がユーザー権限に応じて絞り込まれ、**ロールと権限 › ページアクセス** にも自動登録されます。

### API 呼び出し、ボタンの表示制御、フィードバック通知

`client/pages/orders/index.tsx` では `useApiClient()` でリクエストを送り、`useCan()` から `can` を取り出し、`useSubmission()` で二重送信を防ぎ、`useToaster()` で操作結果を通知します。

```tsx
import { useApiClient, useSubmission, useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

interface OrderRow {
  id: string;
  orderNo: string;
  customerName: string;
  status: string;
}

const api = useApiClient();
const toaster = useToaster();
const { can: canCreate } = useCan(ORDERS_CREATE);
const { can: canApprove } = useCan(ORDERS_APPROVE);

// ApiClient は api.request() を使用し、クエリ引数は query（params ではない）
async function fetchOrders(filters: { status?: string; branch?: string; q?: string }, signal?: AbortSignal) {
  return api.request<{ data: OrderRow[]; meta: { total: number } }>({
    path: 'orders',
    query: filters,
    signal,
  });
}

const approveSubmission = useSubmission(async (orderId: string) => {
  await api.request({
    method: 'POST',
    path: `orders/${orderId}/approve`,
    json: { decision: 'approved' },
  });
});

async function handleApprove(order: OrderRow) {
  try {
    await approveSubmission.run(order.id);
    toaster.show({ type: 'success', title: `受注 ${order.orderNo} を承認しました` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : '承認の送信に失敗しました',
    });
  }
}
```

よくある注意点は以下の 3 点です。

- **`ApiClient` に `.get()` や `.post()` は存在しません**：常に `api.request({ method, path, query, json, signal })` を使用し、パスは `/api` からの相対パスにします。
- **`useCan()` の戻り値は `{ can, isPending, error, retry }` オブジェクトです**：真偽値として直接評価せず、`const { can: canApprove } = useCan(ORDERS_APPROVE)` のように分割代入します。読み込み中やエラー時は安全側（`can: false`）に倒れます。
- **送信結果は必ず `useToaster()` で通知します**：独自バナーを新設したり、Toast に色付き枠線を付けたりしないでください。

詳細は [ページとメニュー](../client/pages-and-menus.md)、[クライアント認証と認可](../client/auth.md)、[API リクエスト](../client/api-requests.md) を参照してください。

## 静的チェックと自動テスト

実装が終わったら、翻訳、結合テスト、静的検証を順に仕上げます。

- **多言語リソース**：`client/locales/en-US.ts` と `client/locales/zh-CN.ts` に `navigation.orders` とリソース操作ラベルを追加し（`client/locales/system/` は編集しません）、`pnpm test tests/client/app-locale-coverage.test.ts` でキー網羅率を確認します。
- **サーバー結合テスト**：`tests/server/orders.test.ts` で `@nocobase/app-testing/server` の `createAppTest` を使い、ルート管理者ではなく**営業担当**と**営業マネージャー**の通常アカウントで 4 ケース（未認証 `401`、営業担当のレコード隔離と承認 `403`、マネージャーの承認と通知生成、二重承認時の `400 FAILED_PRECONDITION`）を検証します。
- **権限付与安全性テスト**：デフォルトテンプレート同梱の `tests/server/authorization-assignment-safety.test.ts` で新規リソースやプリセットの権限昇格リスクを検査します。
- **検証コマンド**：

```bash
pnpm nocobase db apply              # マイグレーション適用と collections メタデータ更新
pnpm nocobase authorization check   # ページ、リソース定義、ルートガードの整合性検証
pnpm nocobase openapi check         # describeRoute、スキーマ、cliRoute 契約の検証
pnpm lint                           # ESLint および scripts/lint-ui.mjs の UI 規約チェック
pnpm test tests/server/orders.test.ts
pnpm check                          # コミット前の全量ゲート
```

テストヘルパーやローカル開発サーバーの詳細は [テスト](../testing.md) を参照してください。各層の深掘りには [サービスとコンテナ](../server/services-and-container.md)、[HTTP ルートと API](../server/routes.md)、[アプリ専用 CLI](../cli/app-cli.md) が役立ちます。

## 次のステップ

- テーブル定義、リレーション、バージョン管理マイグレーションを学ぶ：[コレクションとフィールド](../database/collections.md)、[データベースマイグレーション](../database/migrations.md)
- ドメインサービス、カスタム HTTP ルート、認可ガードを設計する：[サービスとコンテナ](../server/services-and-container.md)、[ルート](../server/routes.md)、[認可](../server/authorization.md)
- フロントエンドページ、メニュー配置、型安全な API リクエストを書く：[ページとメニュー](../client/pages-and-menus.md)、[API リクエスト](../client/api-requests.md)
- 隔離データベースでの結合テストと Playwright E2E テストを整える：[テスト](../testing.md)
