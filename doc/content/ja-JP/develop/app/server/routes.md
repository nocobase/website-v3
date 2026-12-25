---
title: ルート
metaDescription: "NocoBase 3 での Web ルート、カスタム API、Repository データ API の実装方法：apiValidator による入力検証、executeIdempotentMutation の冪等書き込み、ApiError、グローバル制限、安全なプラグインルート上書き、OpenAPI 3.1 と CLI 検証。"
---

NocoBase 3 のサーバー HTTP ルーティングは Hono を基盤とし、ブラウザ向け Web ルート、カスタム業務 API、宣言的 Repository データ API を統一パイプラインへマウントします。リクエスト ID、統一エラー変換、グローバル制限、重複検知、OpenAPI 3.1 検証が自動で組み込まれます。HTTP 仕様とエラーコード一覧は [HTTP API リファレンス](../../reference/http-api.md) を参照してください。

## ルート種別とマウント経路

### Web ルート、カスタム API と Repository API

| ルート定義ヘルパー（`@nocobase/app-server/router`） | マウント位置 | 主な用途 |
| --- | --- | --- |
| `defineRootRoutes(factory)` | ルートルーター `/`（`/api` の後、SPA フォールバックの前） | HTML ページ、リダイレクト、アプリマニフェスト（`/manifest.webmanifest` など）、ファイルダウンロード |
| `defineApiRoutes(factory)` | 統一 `/api` サブルーター | カスタム業務 JSON API、ストリーム応答、複数テーブル連携、冪等書き込み |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}`（`POST`） | Collection に対する標準検索、集計、NDJSON ストリーム、単行書き込み |

フロントエンド画面とメニューナビゲーションはクライアントルートで定義します（[ページとメニュー](../client/pages-and-menus.md)）。

### デフォルトテンプレート構成、ベースパスと予約プレフィックス

デフォルトテンプレートの `server/routes/index.ts` はアプリ独自ルート配列をエクスポートし、ホーム画面追加と Web Push 用の `/manifest.webmanifest` を最初から含みます。ルート追加時はこの要素を残してください。

```ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderRoutes } from './orders.js';
import { manifest } from './manifest.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

`/api` サブルーター内では次の順序で組み込みパイプラインが動作します。

1. `requestIdMiddleware()`（`x-request-id` を付与し `c.get('requestId')` へ設定）と `noSniffMiddleware()`（`X-Content-Type-Options: nosniff`）
2. `app.addApiMiddleware(...)` で追加されたミドルウェア
3. グローバル制限：**`rateLimit` → `timeout` → `bodyLimit`** の順
4. 全 `defineApiRoutes()`／`defineRepositoryApiRoutes()` ルートおよび `/api/swagger*`、`/api/cli/manifest`、`/api/cli/llms.txt`
5. 起動時の重複パス検証（`assertNoDuplicateApiRoutes`）とプラグインルート上書き（`planApiRouteOverrides`）
6. `/api` フォールバック `404 ROUTE_NOT_FOUND` と統一エラーハンドラー（`toApiError`）

- **ベースパス（`APP_BASE_PATH`）**：ルート定義には配置プレフィックスを含めない相対パス（`/orders`、`/manifest.webmanifest` など）を書きます。マウント済みランタイム経由では受信プレフィックスが除去され、`301`/`302`/`303`/`307`/`308` の相対 `Location` ヘッダーにも自動付与されます（単体テストで `app.fetch()` を直接呼ぶ場合はベースパス変換を経由しない点に注意）。
- **`/api` の予約プレフィックス**：`/api/auth`、`/api/healthz`、`/api/swagger`、`/api/cli` はフレームワーク予約済みです。カスタムルートや Repository 公開名に使わないでください。

## Web ルートの実装

### HTML の返却とリダイレクト

`defineRootRoutes` で HTML を返す場合は `hono/html` を使い、埋め込み値を自動エスケープして XSS を防ぎます。

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

### 保護されたファイルストリームとダウンロード

非公開ファイルのダウンロードでは、必ずサーバー側で認証・業務認可を実施した上で `Cache-Control: private, no-store`、`X-Content-Type-Options: nosniff`、安全な `Content-Disposition` を返します。リクエスト入力からサーバーのファイルパスを組み立ててはいけません。業務添付ファイルには [ファイルストレージ](file-storage.md) を利用してください。

## カスタム API の実装

### リクエスト検証と標準レスポンス

保護対象ルートでは **認証 → 業務認可ガード → `describeRoute()` → `apiValidator()` → ハンドラー** の順でミドルウェアを並べます。

`apiValidator(target, schema, options?)` は `param`・`query`・`json`・`header`・`form`・`cookie` の 6 ターゲット（任意で `{ media }`）に対応し、検証失敗時は `fieldViolations` 付き `400 INVALID_ARGUMENT` を返し、OpenAPI へ `400` 応答を自動登録します（`accept`/`authorization`/`content-type` は文書化対象ヘッダーから自動除外）。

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
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const database = app.container.resolve(databaseManagerToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List orders',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = database.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Get an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: dataResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await database
        .repository('orders')
        .withPolicy(policy)
        .findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Order not found.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- 通常の `z.object(...)` は OpenAPI 上で追加プロパティを許容するオブジェクトとして出力されます。`additionalProperties: false` が必要な場合は `z.strictObject(...)` を使い、共通スキーマは `.meta({ ref: 'Order' })` で `components.schemas` に抽出します。
- 応答エンベロープには `dataResponse()`・`listResponse()`・`emptyResponse()` と `apiErrorResponses`／`apiErrorResponse(status, description)` を使用します。

### 冪等書き込みと executeIdempotentMutation

ネットワーク再送で二重実行してはならない書き込み API では、`executeIdempotentMutation()` を使い同一 DB トランザクション内の `mutationReceipts` テーブルで冪等性を保証します。

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: 'Idempotency-Key header is required.',
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await database
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'You can no longer view the created order.',
      });
    }
  },
  execute: async (tx) => {
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    return tx
      .repository('orders')
      .withPolicy(createPolicy)
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

実行時の重要仕様：

- **検証順とキー規則**：最初に `authorize()` を実行した後で `<13 桁ミリ秒タイムスタンプ>.<UUID v4>` 形式を検証します。形式不正は `400 INVALID_OPERATION_KEY`、24 時間超は `400 OPERATION_EXPIRED`、サーバー時刻より 60 秒超進んでいる場合は `400 OPERATION_CLOCK_SKEW`、同一キーで入力ダイジェストが異なる場合は `409 OPERATION_CONFLICT` を返します。
- **初回実行時の JSON ラウンドトリップ**：`execute()` の戻り値は初回でも `JSON.parse(JSON.stringify(data))` を通るため（`Date` は ISO 文字列化）、初回とリプレイで応答形式が一致します。
- **期限切れ領収書の自動削除**：デフォルトテンプレートの `SubmissionProvider` が `repositoryIdempotencyToken` を登録し、毎時 `pruneMutationReceipts()` を実行します。

## Repository データ API の公開

### Collection 設定、ポリシー適用と 9 種の操作

単一 Collection への標準操作を公開する場合は、`defineRepositoryApiRoutes()` で `POST /api/{name}/{action}` をマウントします。対応する 9 操作は `findMany`、`findOne`、`count`、`exists`、`aggregate`、`groupBy`、`createOne`、`updateOne`、`deleteOne` です。

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes<Application>({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **動的ポリシーと認可連携**：静的 `policy` のほか、`principal(context)` と `policy: (principal) => RepositoryPolicy`（未解決時は `403 PRINCIPAL_REQUIRED`）、または認証ミドルウェアと `authz.database.authorizeRepository()` を組み合わせられます（[認可](authorization.md#汎用-repository-api-の認可)）。ポリシー内で `ref()` は使用できません。
- **組み込み制約**：`Content-Type: application/json` 必須（違反時 `415 UNSUPPORTED_MEDIA_TYPE`）、組み込み **1 MiB** ボディ上限（`413 BODY_TOO_LARGE`）、ボディ内 `idempotencyKey` 禁止（`Idempotency-Key` ヘッダーを使用）、`computedFields` の列存在検証が適用されます。

### ストリーム読み取り、戻り値の違いと冪等領収書

- **既定ページ上限**：`findMany` の `maxLimit` 既定値は **`100`** で、リクエストの `limit` 省略時も `maxLimit` が適用されます。
- **NDJSON ストリーム**：`POST /api/{name}/findMany` に `Accept: application/x-ndjson` を指定すると、1 行ずつ `{"type":"record","data":...}`、終端 `{"type":"end"}` またはエラー `{"type":"error","error":...}` をストリーム出力します。
- **`findOne` の HTTP とクライアントの違い**：未該当時、HTTP レスポンスは `200` で `{ "data": null }` を返します。`@nocobase/api-client` の `api.repository('products').findOne(...)` は `null` を `undefined` に変換します。
- **書き込み領収書**：`repositoryIdempotencyToken` 有効時、書き込み応答には常に `Idempotency-Replayed: true | false` が付与され、リプレイ時はポリシーダイジェストと現在閲覧権限を再確認します（権限不足は `403 REPLAY_FORBIDDEN`）。条件付き `read` 下での `deleteOne` は `{ "data": { "deleted": true } }` を返します。

## エラー処理、グローバル制限とルート上書き

### ApiError と統一エラー変換

`status`・`reason`・`domain`・`message`（任意の `httpStatus`・`localizedMessage`・`fieldViolations`・`metadata`）を指定して `ApiError` を送出すると、`/api` エラーハンドラーが `requestId` 付きで統一フォーマット化します。

- `recognizeApiError()` は `ApiError`、Hono `HTTPException`、内部エラー以外の `@nocobase/db` `RepositoryError`（`fieldViolations`／`metadata` 保持）、数値 4xx `status` を持つ例外（`AuthorizationDeniedError` など）を自動認識します。
- 未認識の例外は `/api` 最上位で内部情報を隠した `500 INTERNAL_ERROR` に変換されます。

### ボディ上限、タイムアウトとレート制限設定

デフォルトテンプレートの `server/config/api.ts` は `defineApiConfig()` で `/api` 全体の保護設定を宣言します（既定はすべて無効、変更反映には再起動が必要）。

```yaml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- 環境変数 `API_BODY_LIMIT`・`API_TIMEOUT` で上書き可能です（`api.rateLimit` に組み込み環境変数はありません）。
- **`bodyLimit`**：超過時は `413`（`status: 'INVALID_ARGUMENT'`、`reason: 'BODY_TOO_LARGE'`）。
- **`timeout`**：超過時は `504` ではなく **`503 UNAVAILABLE`（`reason: 'REQUEST_TIMEOUT'`）** を返します。開始済みストリーム応答は中断せず、**実行中の非同期ハンドラーもキャンセルできません**（重い処理は [バックグラウンドジョブ](jobs.md) へ逃がしてください）。`/api/healthz` は対象外です。
- **`rateLimit`**：クライアント IP ごとの**プロセス内固定ウィンドウ制限**（最大 100,000 IP 追跡、IP 不明時はスキップ、`/api/healthz` 対象外）で、超過時は `429 RESOURCE_EXHAUSTED`（`reason: 'RATE_LIMITED'`、`Retry-After` ヘッダー付き）を返します。マルチインスタンス環境ではノード別カウントとなるため、全体制限はリバースプロキシやゲートウェイで行います。

### パス衝突検証とプラグインルートの安全な上書き

起動時に `/api` 配下の全マウント／転送ルートに対してメソッド＋正規化パスの重複検査が行われ（`/orders/:id` と `/orders/:orderId` は衝突、`ALL` は全メソッドと衝突）、重複があれば起動を中止します。

公式プラグインの API をカスタマイズする場合はイジェクト機能を使います。

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

`server/overrides/_app/` 配下を手動で追加・削除した場合は、必ず `pnpm nocobase plugin eject --sync` を実行して `server/overrides/index.ts` を再生成してください。上書きルートはミドルウェアを各ルートへインライン指定する必要があり、`router.use()` や `router.all()` の使用、アプリ独自ルートや転送ディスパッチャールートの上書き、同一ルートの二重上書きは起動エラーになります。詳細は [プラグインのイジェクトとソース上書き](../../plugins/delivery/source-customization.md) を参照してください。

## OpenAPI ドキュメントと CLI 検証

### describeRoute、セキュリティ宣言と Agent 受け入れ

`describeRoute()` は必ず `@nocobase/app-server/router` からインポートしてください。`security` は OpenAPI 3.1 出力だけでなく**実行時クレデンシャル検証**にも使われます。

- `auth.required()`／`auth.optional()` は**対象エンドポイント自身**の `describeRoute({ security })`（`router.use(...)` の記述は対象外）を読み取り、Agent `runToken` などの発行済みクレデンシャルを受け入れるか判定します。
- ルート単位の `security` はグローバル既定を上書きします。業務 API では `@nocobase/app-plugin-authentication/server` の `credentialRouteSecurity`（`cookieAuth`・`bearerAuth`・`apiKeyAuth`・`runToken` を含む）と `auth.required({ scopedKeys: true })` を併用してください。
- **`openapi check` の 2 つの必須ルール**：
  1. `{ runToken: [] }` を受け入れるすべてのルートは `...cliRoute({ action: '<resource>/<action>' })`（または `requiresAny`）の併用が必須です。
  2. アプリ独自のすべての `GET` ルート（`hide: true` を含む）は、`{ runToken: [] }`＋`cliRoute` を宣言するか、空でない `'x-agent-read-opt-out': '<理由>'` を明記する必要があります。

### Swagger ドキュメント、エクスポートと自動チェック

実行中のアプリでは `/api/swagger`（UI）と `/api/swagger/docs`（JSON）で仕様を確認できます。閲覧制御やカスタムフラグメント追加には `apiDocsToken`（`addAccess`・`addFragment`・`addApiRouter`・`invalidate`）を利用します。

ルートやスキーマの変更後に静的検証とエクスポートを実行します。

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

自動テストでは統合ヘルパー `findApiDocumentProblems(app, { applicationOnly: true })` を呼び出すだけで、未宣言ルート、Agent 読み取り準拠、`runToken` アクション紐付け、`operationId`/`tags`/`summary` 欠落・重複、CLI グループ整合性、スキーマ `$ref` 妥当性を一括検証できます。

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('passes OpenAPI and CLI contract checks', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## 検証とテスト

分離テスト環境で次を確認します（[テスト](../testing.md)）。

- **静的契約**：`pnpm nocobase openapi check` と `pnpm nocobase authorization check` がエラー 0 件で通ること。
- **アクセス境界**：未認証で `401`、権限不足で `403`、スコープ付き API キーと Agent `runToken` が許可済みルートのみ呼び出せること。
- **検証と冪等性**：不正入力で `400` と想定 `fieldViolations` が返り、同一 `Idempotency-Key`・同一入力の再送で `Idempotency-Replayed: true`、入力改変で `409 OPERATION_CONFLICT` になること。
- **Repository と制限**：HTTP `findOne` 未該当時の `{ data: null }`、NDJSON ストリーム、`bodyLimit`/`timeout`/`rateLimit` 超過時の `413`/`503`/`429` を確認します。
