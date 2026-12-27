---
title: ルート
metaDescription: "NocoBase 3 でカスタム業務 API、Repository データ API、Web ルートを実装する方法を解説します。リクエスト検証、executeIdempotentMutation による冪等書き込み、ApiError、グローバル制限、プラグインルートの安全な上書き、OpenAPI 3.1 と CLI の契約チェックを網羅します。"
---

NocoBase 3 のサーバー側 HTTP ルーティングは Hono を基盤としており、カスタム業務 API、宣言的な Repository データ API、ブラウザ向け Web ルートを統一されたマウントパイプラインに集約します。リクエスト ID、エラー変換、レート制限、タイムアウト、リクエストボディ保護、起動時の衝突チェック、OpenAPI 3.1 静的検証が自動で提供されます。

> [!TIP]
> 完全な HTTP プロトコル仕様とエラーコード一覧は [HTTP API 規約](../../reference/http-api.md) を、`/api` ルートの重複排除やインプレース上書きの内部パイプラインは [プラグインのアセンブリ仕組み](../../framework/plugin-assembly.md) を参照してください。フロントエンドのページとナビゲーションはクライアントルートに属するため、[ページとメニュー](../client/pages-and-menus.md) をご覧ください。

## ルート種別とマウント規約

### 3 種類のルートファクトリ

| ルートファクトリ（`@nocobase/app-server/router`） | マウント位置 | 適した用途 |
| --- | --- | --- |
| `defineApiRoutes(factory)` | 統一 `/api` サブルーター | カスタム業務 JSON API、ストリーム応答、テーブル横断オーケストレーション、冪等書き込み |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}`（`POST`） | Collection ベースの標準検索、集計、ストリーム読み取り、単一行書き込み |
| `defineRootRoutes(factory)` | ルートルーター `/`（`/api` の後、SPA フォールバックの前） | HTML ページ、リダイレクト、アプリマニフェスト（`/manifest.webmanifest` など）、ダウンロードリンク |

### マウント入口、ベースパス、予約プレフィックス

デフォルトテンプレートの `server/routes/index.ts` には、モバイルのホーム画面追加と Web Push 用の `manifest`（`/manifest.webmanifest`）がインラインで定義されています。新しいルートを追加したら、同じエクスポート配列の末尾へ追加するだけで有効になります。

```ts
// server/routes/index.ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderApiRoutes } from './orders.js';

// デフォルトテンプレートにインライン定義されている manifest ルートはそのまま残す
const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderApiRoutes,
];

export default routes;
```

フレームワークは `/api` ルーターに対し、`requestIdMiddleware()`、`noSniffMiddleware()`、`app.addApiMiddleware()` で登録された拡張ミドルウェア、グローバルリクエスト保護（レート制限 → タイムアウト → ボディ上限）、フォールバックの `404 ROUTE_NOT_FOUND`、統一エラーハンドリング（`toApiError`）を順に自動マウントします。パスを記述する際は次の 2 つの境界に注意してください。

- **常に `APP_BASE_PATH` を含まない相対パスを書く**：`/orders` や `/manifest.webmanifest` のように記述します。本番ランタイムのマウントアダプターが受信プレフィックスを自動で除去し、`301`、`302`、`303`、`307`、`308` の相対 `Location` ヘッダーを書き換えます。単体テストで `app.fetch()` を直接呼び出す場合はベースパスアダプターを通らない点に注意してください。
- **`/api` の予約プレフィックスを使用しない**：`/api/auth`、`/api/healthz`、`/api/swagger`、`/api/cli` はフレームワークの予約パスです。カスタムルートや Repository の公開名（`name`）には使用できません。

## カスタム API の作成

### リクエスト検証、権限ガード、標準レスポンス

保護されたカスタム API では、**認証 → 業務権限ガード → `describeRoute()` → `apiValidator()` → ハンドラー** という固定順序でミドルウェアを組み立てることを推奨します。

`apiValidator(target, schema, options?)` は `param`、`query`、`json`、`header`、`form`、`cookie` の 6 つのターゲットに対応し（任意で `{ media }` によるメディアタイプ指定が可能）、検証失敗時は `fieldViolations` 付きの `400 INVALID_ARGUMENT` を返します。また、OpenAPI ドキュメントへ `400` レスポンスを自動追加します（ドキュメント層では標準ヘッダーの `accept`、`authorization`、`content-type` を自動除外します）。

```ts
// server/routes/orders.ts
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

// ORDERS_VIEW はアプリの認可モジュールで宣言したリソース操作定数（詳細は「認可」を参照）
export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const db = app.container.resolve(databaseManagerToken);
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
      const repo = db.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  // 詳細 API では dataResponse(OrderSchema) と apiValidator('param', ...) を使い、未該当時は ApiError を送出する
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
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await db.repository('orders').withPolicy(policy).findOne({ filter: { id } });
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

- 通常の `z.object(...)` は OpenAPI 上で既定で追加フィールドを許容します。`additionalProperties: false` が必要な場合は `z.strictObject(...)` を使ってください。再利用するモデルは `.meta({ ref: 'Order' })` を付けて `components.schemas` に引き上げることができます。
- 詳細、一覧、空レスポンスにはそれぞれ `dataResponse()`、`listResponse()`、`emptyResponse()` を使用し、エラーレスポンスには `apiErrorResponses` または `apiErrorResponse(status, description)` を再利用します。複雑な業務ロジックは業務サービスへ切り出すことを推奨します（[サービスとコンテナ](services-and-container.md) を参照）。

### 冪等書き込みと executeIdempotentMutation

新規作成、承認、課金などネットワーク再送による二重実行を許さない書き込み API では、`executeIdempotentMutation()` と同一データベース接続上の `mutationReceipts` テーブルを組み合わせて単一トランザクションの冪等性を保証します。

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
  connection: db.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await db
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
    // on: 'create' ポリシーは既定で read: false のため、createOne() で作成結果を読み戻すには認可済みの read ポリシーを合成する
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    return tx
      .repository('orders')
      .withPolicy({ ...createPolicy, read: viewPolicy.read })
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

実行時の重要ポイントは以下のとおりです。

- **検証順序とキー形式**：最初に `authorize()` を実行し、その後に `<13桁ミリ秒タイムスタンプ>.<UUID v4>` 形式を検証します。形式不正は `400 INVALID_OPERATION_KEY`、24 時間超過は `400 OPERATION_EXPIRED`、サーバー時刻より 60 秒超進んでいる場合は `400 OPERATION_CLOCK_SKEW`、同一キーで入力ダイジェストが異なる場合は `409 OPERATION_CONFLICT` を返します。
- **初回実行時の JSON ラウンドトリップ**：`execute()` の戻り値は初回実行時にも `JSON.parse(JSON.stringify(data))` を通ります（たとえば `Date` は ISO 文字列へ変換されます）。これにより、初回レスポンスとリプレイレスポンスの形式が一致します。
- **自動クリーンアップ**：デフォルトテンプレートの `SubmissionProvider` が `repositoryIdempotencyToken` を登録しており、毎時自動で `pruneMutationReceipts()` を呼び出して期限切れレシートを削除します。

## Repository データ API の公開

### Collection 設定、ポリシーバインド、9 種類の操作

主に単一 Collection に対する標準データ操作を公開したい場合は、`defineRepositoryApiRoutes()` で `POST /api/{name}/{action}` を素早く公開できます。対応する 9 種類の操作は `findMany`、`findOne`、`count`、`exists`、`aggregate`、`groupBy`、`createOne`、`updateOne`、`deleteOne` です。

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes({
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

- **動的ポリシーと業務認可**：静的な `policy` に加え、`principal(context)` と `policy: (principal) => RepositoryPolicy` を渡す方式（`principal` が空の場合は `403 PRINCIPAL_REQUIRED`）、または認証ミドルウェアの後に `authz.database.authorizeRepository()` を配置してロールポリシーを動的注入する方式も選べます（詳細は [認可](authorization.md#汎用-repository-api-の認可) を参照）。ポリシー内では `ref()` を使用できません。
- **セキュリティとサイズ制約**：すべての Repository API は `Content-Type: application/json` を必須とし（違反時は `415 UNSUPPORTED_MEDIA_TYPE`）、組み込みの **1 MiB** リクエストボディ上限（`413 BODY_TOO_LARGE`）を適用します。リクエストボディへの `idempotencyKey` 指定は禁止されており（`Idempotency-Key` ヘッダーを使用）、`computedFields` は Collection のカラム定義に対して検証されます。

### ストリーム読み取り、レスポンスの差異、冪等レシート

- **既定ページ上限**：`findMany` の `maxLimit` の既定値は **`100`** です。リクエストで `limit` を省略した場合も `maxLimit` が適用されます。
- **NDJSON ストリーム読み取り**：`POST /api/{name}/findMany` に `Accept: application/x-ndjson` を送るとストリーム NDJSON レスポンスに切り替わり、`{"type":"record","data":...}` を 1 行ずつ出力し、終了フレーム `{"type":"end"}` またはエラーフレーム `{"type":"error","error":...}` で終端します。
- **`findOne` の HTTP とクライアントの戻り値の違い**：該当レコードがない場合、HTTP API はステータス `200` で `{ "data": null }` を返します。`@nocobase/api-client` の `api.repository('products').findOne(...)` 経由で呼び出すと、クライアント側で自動的に `null` が `undefined` に変換されます。
- **書き込み操作のレシート**：`repositoryIdempotencyToken` が有効な場合、書き込みレスポンスには常に `Idempotency-Replayed: true | false` ヘッダーが付与され、リプレイ時にはポリシーダイジェストと現在の閲覧権限の両方が再検証されます（権限超過時は `403 REPLAY_FORBIDDEN`）。テーブル全体ではない制限付き `read` ポリシーが適用された `deleteOne` は、`{ "data": { "deleted": true } }` を返します。

## Web ルートの作成

ブラウザ向けの HTML フラグメント、リダイレクト、保護されたファイルダウンロードは、`defineRootRoutes` でルートルーター `/` に登録します。

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    // hono/html で埋め込み値を自動エスケープし XSS を防止する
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

非公開ファイルをダウンロードさせる際は、必ず事前にサーバー側で認証と業務認可を実行し、`Cache-Control: private, no-store`、`X-Content-Type-Options: nosniff`、安全な `Content-Disposition` を設定してください。クライアントから渡されたパスをサーバーのファイルパスへ直接連結してはいけません。添付ファイル用途では [ファイルストレージ](file-storage.md) を優先して再利用します。

## エラー処理、グローバル制限、プラグインルートの上書き

### `ApiError` と統一エラー変換

サービス層またはルート層から `ApiError`（必須：`status`、`reason`、`domain`、`message`、任意：`httpStatus`、`localizedMessage`、`fieldViolations`、`metadata`）を送出すると、`/api` のエラーハンドラーが自動で統一構造と `requestId` を出力します。

- `recognizeApiError()` は `ApiError`、Hono の `HTTPException`、内部エラー以外の `@nocobase/db` の `RepositoryError`（`fieldViolations` と `metadata` を保持）、および 4xx の `status` を持つ例外（`AuthorizationDeniedError` など）を自動認識します。
- 認識されない未知の例外は `/api` の最上位でスタックトレースや内部詳細を漏らさない `500 INTERNAL_ERROR` に集約されます。

### ボディ上限、タイムアウト、レート制限の設定

デフォルトテンプレートの `server/config/api.ts` でグローバルな `/api` 保護項目が宣言されています（既定ではすべて無効、変更反映には再起動が必要です）。

```yaml
# config.yml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- 環境変数 `API_BODY_LIMIT` と `API_TIMEOUT` がそれぞれ `api.bodyLimit` と `api.timeout` を上書きします（`api.rateLimit` に組み込みの環境変数はありません）。
- **`bodyLimit`**：上限超過時は `413`（`status: 'INVALID_ARGUMENT'`、`reason: 'BODY_TOO_LARGE'`）を返します。
- **`timeout`**：タイムアウト時は `504` ではなく **`503 UNAVAILABLE`**（`reason: 'REQUEST_TIMEOUT'`）を返します。すでに送信開始したストリーム応答は中断されず、**バックグラウンドで実行中の非同期ハンドラーをキャンセルすることもできません**（時間のかかる処理は明示的にタイムアウトを検査するか、[バックグラウンドジョブ](jobs.md) へ委譲してください）。`/api/healthz` はタイムアウト制限の対象外です。
- **`rateLimit`**：クライアント IP ごとに**プロセス内固定ウィンドウのレート制限**を行います（最大 100,000 IP まで追跡、IP を取得できない場合はスキップ、`/api/healthz` は対象外）。上限超過時は `429 RESOURCE_EXHAUSTED`（`reason: 'RATE_LIMITED'`、`Retry-After` ヘッダー付き）を返します。マルチインスタンス構成ではノードごとに独立してカウントされるため、全体でのレート制限はゲートウェイ層で設定してください。

### プラグインルートの安全な上書き

起動時に `/api` 配下のすべてのマウント済みルートと転送ルートに対してパラメーター正規化後の衝突チェックが実行され、重複が見つかると即座に起動が中断されます（内部パイプラインは [プラグインのアセンブリ仕組み](../../framework/plugin-assembly.md) を参照）。公式プラグインの API エンドポイントをカスタマイズする場合は、まずイジェクトコマンドを使用します。

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

`server/overrides/_app/` 配下で上書きファイルを手動追加または削除した場合は、必ず `pnpm nocobase plugin eject --sync` を実行して `server/overrides/index.ts` を再生成してください。上書きルーターではミドルウェアを個別ルートにインライン指定する必要があり、`router.use()` や `router.all()` の使用は禁止されています。また、アプリ独自のルートや転送ルートの上書き、同一エンドポイントの重複上書きはできません。詳細は [ソースコードカスタマイズ](../../plugins/delivery/source-customization.md) を参照してください。

## OpenAPI ドキュメントと CLI 契約チェック

### `describeRoute`、セキュリティ宣言、Agent の受け入れ

`describeRoute()` は必ず `@nocobase/app-server/router` からインポートしてください。その `security` フィールドは**実行時の認証情報検証**にも関与します。

- `auth.required()` または `auth.optional()` の実行時、フレームワークは**対象エンドポイント自身**に付与された `describeRoute({ security })` のみを読み取り（`router.use(...)` に載せた記述は無効）、現在の認証情報（Agent の `runToken` など）がそのルートへアクセスできるか判定します。
- ルートレベルの `security` はグローバル既定宣言を上書きします。通常の業務 API では `@nocobase/app-plugin-authentication/server` がエクスポートする `credentialRouteSecurity`（`cookieAuth`、`bearerAuth`、`apiKeyAuth`、`runToken` を網羅）と `auth.required({ scopedKeys: true })` をセットで使用します。
- **`openapi check` の 2 つの必須ルール**：
  1. `{ runToken: [] }` を受け入れるすべてのルートは、`...cliRoute({ action: '<resource>/<action>' })`（または `requiresAny`）を同時に宣言しなければならず、未宣言だとチェックに失敗します。
  2. アプリ独自のすべての `GET` ルート（`hide: true` を設定したものを含む）は、`{ runToken: [] }` と `cliRoute` を開放するか、空でない `'x-agent-read-opt-out': '<理由>'` を記述する必要があります。

### Swagger ドキュメントと自動契約テスト

実行中は `/api/swagger`（対話ドキュメント）と `/api/swagger/docs`（JSON ドキュメント）でエンドポイント一覧を確認できます。権限によるドキュメント表示制御やカスタムフラグメントの追加が必要な場合は `apiDocsToken` を解決します。ルートやスキーマを変更した後は、静的検証とエクスポートを実行してください。

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

アプリテストでは `findApiDocumentProblems(app, { applicationOnly: true })` を直接呼び出すことで、未宣言ルート、Agent 読み取り許可、`runToken` アクション紐付け、`operationId` / `tags` / `summary` の欠落や重複、`$ref` の妥当性を一括チェックできます（テスト環境の構築は [テスト](../testing.md) を参照）。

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

## 関連ドキュメント

- 完全な HTTP プロトコルとエラーコード一覧：[HTTP API 規約](../../reference/http-api.md)
- サーバー認証ミドルウェア、ロールガード、データ範囲：[認可](authorization.md)
- 複雑な業務ロジックの切り出しと複数入口からの再利用：[サービスとコンテナ](services-and-container.md)
- `/api` ルート重複排除とインプレース上書きの内部パイプライン：[プラグインのアセンブリ仕組み](../../framework/plugin-assembly.md)
- プラグインのサーバー側ルートのイジェクトと上書き：[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md)
