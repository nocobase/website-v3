---
title: HTTP ルートと API
metaDescription: NocoBase 3 のサーバー Web ルート、OpenAPI 対応カスタム API、Repository データエンドポイントを登録し、apiValidator()、describeRoute()、executeIdempotentMutation、openapi check と export を活用します。
---

アプリは、HTML、リダイレクト、ファイルを直接返すことも、ページ、スクリプト、エージェント向けの JSON API を提供することもできます。Product Catalog の例でこれらの使い方を示します。アプリ全体は [サンプルのソースとセットアップ](#サンプルのソースとセットアップ) を参照してください。

## ルートの種類を選ぶ

### Web ルートと API ルート

| 要件 | 宣言 | パスの例 |
| --- | --- | --- |
| HTML ページ、リダイレクト、ファイルダウンロード、プロトコルコールバック | `defineRootRoutes()` | `/catalog` |
| 独自の照会、レコード作成、業務操作 | `defineApiRoutes()` | `/api/products` |
| 単一コレクションに対する標準 Repository 操作を HTTP で公開 | `defineRepositoryApiRoutes()` | `/api/publicCategories/findMany` |

`defineRootRoutes()` のルートはアプリのルートを意味し、ドメインのルートとは異なることがあります。Web ルートは独自のコンテンツタイプとステータスコードを返し、OpenAPI ドキュメントには載りません。API ルートは統一された検証、JSON の `{ data }` や `{ data, meta }` 形式、標準の `ApiError` レスポンス、OpenAPI 宣言を使います。どちらのルート種類も公開可否を決めるものではないため、用途に応じて認証と認可を明示的に設定します。

この例の公開カタログは公開済みの製品を表示します。カテゴリーは匿名読み取りを許可し、製品管理 API と CSV ダウンロードには認証と該当権限が必要です。

### サーバールートとクライアントページルート

ここで扱う Web ルートはサーバーで HTTP リクエストを処理し、HTML などのレスポンスを直接返します。React のページルートはクライアントのページ、レイアウト、ナビゲーションを構成します。[ページ、ルート、ナビゲーション](../client/pages-routes-and-navigation.md) を参照してください。サーバールートを追加してもサイドバー項目は増えません。

アプリの一覧、フォーム、ドロワーにはクライアントページルートから API を呼ぶ構成が適しています。単独の HTML ページ、旧 URL からのリダイレクト、Webhook、ファイルダウンロードにはサーバーの Web ルートを使います。

## ルートを宣言して登録する

### ルートファイルと登録入口

ルートは `server/routes/` で宣言し、`server/routes/index.ts` に追加します。ファイルを作成するだけでは公開されず、ルート宣言モジュールはインポート時にデータベース接続やファクトリー実行を行ってはいけません。

```ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import catalogWeb from './catalog-web.js';
import products from './products.js';
import categories from './categories.js';

const routes: readonly AppRouteContribution<Application>[] = [
  catalogWeb,
  products,
  categories,
];
export default routes;
```

他のルートを残したまま既存配列に追加します。既定テンプレートの `server/runtime.ts` はこの入口を接続済みのため、通常ランタイム編集は不要です。ルートファクトリーは起動時に実行され、ハンドラーはリクエストごとに実行されます。

出典：[ルートの登録](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/index.ts)。

### アプリのベースパス、URL 規約、API 接頭辞

個々のハンドラーに `/api` やデプロイのベースパスを含めないでください。アプリを `/shop` にマウントした場合は次のようになります。

| 宣言 | コード内のパス | リクエストのパス |
| --- | --- | --- |
| `defineRootRoutes()` | `/catalog` | `/shop/catalog` |
| `defineApiRoutes()` | `/products` | `/shop/api/products` |
| Repository の `publicCategories`、操作 `findMany` | アダプターが生成 | `/shop/api/publicCategories/findMany` |

`/api` ルートでは次の URL 規約に従います。

- パスのセグメントは `camelCase`、コレクション名は複数形の名詞にします（`/orders`、`/apiKeys`。`/api-keys` は不可）。
- 標準 HTTP メソッド（`GET` 一覧と詳細、`POST` 作成、`PATCH` 部分更新、`PUT` シングルトン置換、`DELETE` ボディなし削除）と、スラッシュ区切りのカスタム動詞メソッド（`POST /orders/:orderId/cancel`。`:cancel` は不可）を使います。`GET` は状態を変更してはいけません。
- `/swagger`、`/auth`、`/healthz` は生成 API ドキュメント、Better Auth、ヘルスチェック用の予約パスです。
- Hono は登録順に一致判定するため、固定セグメントをパラメーターセグメントより先に登録します（例：`/orders/archived` を `/orders/:orderId` より前）。
- `/shop` や `/main` をハードコードせず、サーバー生成 HTML では `app.publicBasePath` を、クライアントでは `useApiClient()` を使います。

## Web ルートを書く

### HTML ページを返す

`defineRootRoutes()` は Hono ルーターを返すファクトリーを受け取ります。`c.html()` で HTML を返し、`hono/html` のテンプレートリテラルで通常の文字列を自動エスケープします。外部データを HTML 文字列に連結しないでください。

次は `server/routes/catalog-web.ts` の中核パターンです（ナビゲーションとスタイルを省略）。

```ts
import { Hono } from 'hono';
import { html } from 'hono/html';
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { catalogServiceToken } from '../providers/catalog.js';
import { publicProductPolicy } from '../providers/catalog-service.js';

export default defineRootRoutes<Application>((app) => {
  const router = new Hono();
  const service = app.container.resolve(catalogServiceToken);

  router.get('/catalog', async (c) => {
    const { data } = await service.list(publicProductPolicy, {
      q: '', page: 1, pageSize: 50,
    });
    return c.html(html`<ul>${data.map((product) =>
      html`<li>${product.name}</li>`,
    )}</ul>`);
  });
  return router;
});
```

`publicProductPolicy` は `published: true` の製品と指定フィールドのみ読み取りを許可し、書き込みを拒否します。`<アプリの入口>/catalog` を開くと **Canvas Backpack** と **Desk Lamp** が表示され、未公開の **Travel Mug** は表示されません。

![サーバーでレンダリングしたカタログ。公開済みの 2 つの製品と、アプリ、API ドキュメント、CSV ダウンロードへのリンクが表示されます](https://static-docs.nocobase.com/v3/core/developing-apps/apis-and-services/catalog-web.png)

出典：[Web ルート](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/catalog-web.ts)、[公開の読み取りポリシーと照会のサービス](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/providers/catalog-service.ts)。

### 別のアドレスにリダイレクトする

同じ Web ルーターで `c.redirect()` を使います。

```ts
router.get('/old-catalog', (c) => c.redirect('/catalog', 302));
```

`/shop/old-catalog` へのリクエストは `Location: /shop/catalog` と `302` を返します。ランタイムは `/` で始まるアプリ内リダイレクトに自動でアプリのベースパスを付け、外部の絶対 URL はそのまま維持します。未検証のユーザー入力をリダイレクト先に使わず、`curl -i "$APP_URL/old-catalog"` で挙動を確認します。

### ファイルとダウンロードを返す

認証と認可ミドルウェアの後ろで、Web ルートからファイルダウンロードを返せます。

```ts
router.get('/catalog/export.csv', async (c) => {
  const policy = await productPolicy(c, 'view');
  const records = await service.repository(policy).findMany({
    limit: 500,
    sort: (s) => s.field('name').asc(),
  });
  // The example handles quotes, newlines and spreadsheet formula prefixes.
  const csv = toCsv(records);
  c.header('Content-Type', 'text/csv; charset=utf-8');
  c.header('Content-Disposition', 'attachment; filename="products.csv"');
  c.header('Cache-Control', 'private, no-store');
  return c.body(csv);
});
```

`toCsv` は [サンプルの CSV 変換関数](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/catalog-web.ts) です。匿名リクエストは `401`、閲覧権限のない認証済みリクエストは `403` になります。大量データのエクスポートでは上限を外さず、バッチ読み取りやストリーミングを使ってください。

## 独自の API を書く

カスタム API は `server/routes/` の `defineApiRoutes()` ファクトリーに記述します。サービス、認証、認可はファクトリー内で解決し、業務ロジックは `server/providers/` に分離します。

```ts
import { Hono } from 'hono';
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { catalogServiceToken } from '../providers/catalog.js';
import {
  catalogErrorHandler, type CatalogEnv,
} from './catalog-access.js';

export default defineApiRoutes<Application>((app) => {
  const router = new Hono<CatalogEnv>();
  const service = app.container.resolve(catalogServiceToken);
  router.onError(catalogErrorHandler);
  // ここにパス限定の認証、認可、各ハンドラーを登録します。
  return new Hono().route('/', router);
});
```

出典：[製品の API](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/products.ts)。

### `apiValidator()` で入力を検証し、一覧と詳細を返す

パスパラメーター、クエリー、ヘッダー、JSON ボディはすべて `@nocobase/app-server/router` の `apiValidator(target, schema)` で検証し、ハンドラーでは `c.req.valid(...)` のみから値を読み取ります（生の `c.req.json()` や `c.req.query()` は使いません）。`apiValidator()` は不正な入力をハンドラー実行前に `400 INVALID_ARGUMENT`（`reason: 'INVALID_INPUT'` と `fieldViolations`）で拒否し、同時に OpenAPI ドキュメントへ入力スキーマを反映します。

| 入力対象 | 推奨 Zod スキーマ | 未宣言フィールドの扱い |
| --- | --- | --- |
| `json` | `z.strictObject(...)` | 未宣言フィールド名付きで `400` を返す |
| `query` | `z.object(...)`（厳密検証時は `z.strictObject(...)`） | `z.object()` はプロキシやライブラリーの追加パラメーターを無視 |
| `param` | `z.object(...)` | 宣言されたパスセグメントごとに検証 |

```ts
const Query = z.object({
  q: z.string().max(100).default(''),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

router.get('/products',
  describeRoute({
    tags: ['Products'],
    summary: 'List products',
    operationId: 'listProducts',
    responses: { 200: listResponse(Product), ...apiErrorResponses },
  }),
  apiValidator('query', Query),
  async (c) => c.json(await service.list(
    await productPolicy(c, 'view'), c.req.valid('query'),
  )),
);
```

一覧の行取得と `meta.total` の集計には必ず同じ認可ポリシーとフィルターを適用し、権限外の件数が漏れないようにします。一覧や統計エンドポイントは行数にかかわらず一定回数のデータベースクエリーで完了させ（行ループ内クエリーや無制限 `Promise.all` を避ける）、`pageSize` に上限を設けます（既定 20、標準上限 100）。

Hono のパスパラメーター `:id` は OpenAPI では `{id}` として表示されます。

```ts
router.get('/products/:id',
  describeRoute({
    tags: ['Products'],
    summary: 'Get a product',
    operationId: 'getProduct',
    responses: { 200: dataResponse(Product), ...apiErrorResponses },
  }),
  apiValidator('param', z.object({ id: z.uuid() })),
  async (c) => c.json({ data: await service.get(
    await productPolicy(c, 'view'), c.req.valid('param').id,
  ) }),
);
```

単一レコードは `{ data }`、一覧は `{ data, meta }` で返します（生の配列は返しません）。ID は文字列（`z.string()` や `z.uuid()`）、日時は RFC 3339 文字列（`z.iso.datetime()`）、真偽値は `true` または `false` を使います。存在しない ID と範囲外の ID は同じ `404` を返します。

### レコード作成と `executeIdempotentMutation()` による冪等書き込み

JSON ボディには `z.strictObject(...)` を使い、スペルミスやサーバー管理フィールド（`published` など）を `400` で拒否します。

```ts
const Values = z.strictObject({
  name: z.string().trim().min(1).max(100),
  priceCents: z.number().int().min(0).max(100000000),
});
```

標準 Repository の書き込み API は自動で `Idempotency-Key`（`<13桁の Unix ミリ秒>.<UUID v4>`）を要求します。ネットワーク再試行による二重実行を防ぎたい独自の `POST`、`PATCH`、`DELETE` ルートでは、`@nocobase/app-server/router` の `executeIdempotentMutation()` で業務トランザクションをラップします。

```ts
import { executeIdempotentMutation } from '@nocobase/app-server/router';

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `user:${c.get('auth')!.user.id}`,
  operation: `products:publish:${id}`,
  input: {},
  authorize: async () => {
    await productPolicy(c, 'publish');
  },
  authorizeReplay: async (product) => {
    await service.get(await productPolicy(c, 'view'), product.id);
  },
  execute: async (transaction) => {
    const policy = await productPolicy(c, 'publish');
    return service.publish(policy, id, transaction);
  },
});

if (replayed) {
  c.header('Idempotency-Replayed', 'true');
}
return c.json({ data });
```

Swagger UI や `curl` で手動テストする際は、次のコマンドで新しい操作キーを生成できます。

```bash
node -e 'console.log(`${Date.now()}.${require("node:crypto").randomUUID()}`)'
```

初回実行では業務変更とレシートを 1 つのトランザクションでコミットします。同じキーと同じ入力での再試行は副作用を再実行せず `Idempotency-Replayed: true` 付きで元の結果を返し、同じキーで異なる入力を送ると `409 OPERATION_CONFLICT` になります。意図的な新規操作では新しいキーを使います（公開済み製品を新しいキーで再公開すると `409 PRODUCT_ALREADY_PUBLISHED` になります）。ヘッダーを付けるだけでは通常の独自ルートは冪等になりません。詳細は [トランザクションと並行制御](../database/transactions-and-concurrency.md) を参照してください。

出典：[Provider とトークン](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/providers/catalog.ts)、[製品のサービス](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/providers/catalog-service.ts)、[公開のルート](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/products.ts)。[サービスコンテナ](../../framework/service-container.md) と [リクエスト検証とエラー処理](validation-and-errors.md) も参照してください。

## Repository データ API を使う

### コレクションと公開操作を設定する

`defineRepositoryApiRoutes()` は単一コレクションの標準操作に適しており、テーブルや管理ページは生成しません。マイグレーションで `catalogCategories` を作成したうえで宣言します。

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export default defineRepositoryApiRoutes({
  repositories: [{
    name: 'publicCategories',
    collection: 'catalogCategories',
    actions: { findMany: { maxLimit: 50 }, findOne: {}, count: {} },
    policy: {
      read: { scope: true, fields: ['id', 'title'] },
      create: false, update: false, delete: false,
    },
  }],
});
```

`name` は camelCase の HTTP リソース名、`collection` はデータベースのコレクション名です。`actions` に列挙した操作のみ登録され、フィルターツリーをボディで渡すため読み取りを含めすべて `POST` になります（例：`POST /api/publicCategories/findMany`）。

`actions` が公開操作を、`policy` がレコード、フィールド、書き込み可否を制限します。ユーザーやロール別の動的認可が必要な場合は、認証後に `authz.database.authorizeRepository()` で業務アクションと結び付けてください。[認証、権限、行レベルデータ範囲](auth-permissions-and-data-scopes.md) と [HTTP とリポジトリルート](../../framework/http-and-repository-routes.md) を参照してください。

出典：[カテゴリーの API](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/categories.ts)、[マイグレーション](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/database/main/migrations/202610310001_create_catalog.ts)。

### API Client と HTTP で呼び出す

React ページで `useApiClient()` からクライアントを取得してヘルパー関数へ渡します。

```ts
import type { ApiClient } from '@nocobase/app-client';

type Category = { id: string; title: string };
export async function loadCategories(api: ApiClient) {
  return api.repository<Category>('publicCategories').findMany({ limit: 20 });
}
```

リモート Repository は `{ data }` を展開して配列を直接返します。生の HTTP 呼び出しではラッパーが残ります。

```bash
curl "$APP_URL/api/publicCategories/findMany" \
  -H 'Content-Type: application/json' \
  -d '{"limit":20}'
```

```json
{ "data": [
  { "id": "office", "title": "Office" },
  { "id": "travel", "title": "Travel" }
] }
```

明示的な並べ替えがない場合、配列順序には依存しないでください。`count()` は数値を、`findOne()` はレコードまたは `undefined` を返します。出典：[loadCategories](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/client/catalog-api.ts)。クライアント側は [データリクエストとフォーム](../client/data-requests-and-forms.md) を参照してください。

## ルート保護、エラー処理、パス衝突の回避

### 認証と業務認可を追加する

`/api` の配下にマウントしても自動認証は行われません。各モジュールは自身が所有するパスまたは独立サブルーターだけを保護し、他モジュールの登録順に依存したり、共有ルーターへグローバルな `router.use('*', ...)` を掛けたりしないでください。

```ts
const auth = app.container.resolve(authenticationToken);
const authz = app.container.resolve(authorizationToken);
for (const path of ['/products', '/products/*']) {
  router.use(path, auth.required({ scopedKeys: false }), authz.middleware());
}
```

認証と権限チェックは `describeRoute()` および `apiValidator()` より先に実行し、権限のない呼び出し元へ入力スキーマの詳細を漏らしたり副作用を起こしたりせずに `403` を返します。`scopedKeys`、`humanOnly`、組み込みエージェントの `runToken` ルールについては [認証、権限、行レベルデータ範囲](auth-permissions-and-data-scopes.md) を参照してください。

出典：[業務上の権限](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/catalog-resource.ts)、[リクエストの認可](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/catalog-access.ts)、[初期のロール](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/database/main/seeds/202610310001_catalog_roles.ts)。

### 無効な入力、業務エラー、リクエスト上限を扱う

エラー JSON を手書きせず、`@nocobase/app-server/router` の `ApiError` を投げて `apiErrorHandler()` に描画を委ねます。

```ts
new ApiError({
  status: 'NOT_FOUND',
  reason: 'PRODUCT_NOT_FOUND',
  domain: 'catalog',
  message: 'Product not found.',
});
```

| 状況 | レスポンス |
| --- | --- |
| 匿名での製品 API やダウンロードリクエスト | `401`（`UNAUTHENTICATED`） |
| サインイン済みだが必要な操作権限がない | `403`（`PERMISSION_DENIED`） |
| 無効な入力 | `400`（`INVALID_ARGUMENT`、`fieldViolations` 付き） |
| 製品が存在しない、または許可範囲外 | `404 PRODUCT_NOT_FOUND` |
| 公開済み製品を新しい操作キーで再公開 | `409 PRODUCT_ALREADY_PUBLISHED` |

呼び出し側は `message` の文言ではなくステータスと `reason` で分岐します。全体の保護上限として `config.yml` の `api` セクションに `bodyLimit`、`timeout`、`rateLimit` を設定でき、個別のアップロードルートでは Hono の `bodyLimit` で `413`（`BODY_TOO_LARGE`）を返せます。

### パス衝突を避け、プラグインルートを安全に上書きする

各 HTTP メソッドとパスには単一のハンドラーのみ登録します。重複する API ルート（`/orders/:id` と `/orders/:orderId` のようにパラメーター名だけ異なるものを含む）は起動時に失敗します。Web ルートは `/api`、静的アセット、クライアントページのパスと重ならないようにしてください。

フレームワークやプラグインのエンドポイントを置き換える場合、`server/routes/` に同じパスを再登録せず、プラグインの eject または `server/overrides/_app/` を使います。[プラグインの上書き (eject)](../capabilities/plugin-eject.md) を参照してください。

## OpenAPI ドキュメント、`describeRoute()`、CLI チェック

### `describeRoute()` と `operationId` の規約

手書きの `/api` ルートはすべて `@nocobase/app-server/router` からインポートした `describeRoute()` で宣言します（`hono-openapi` から直接インポートしてはいけません）。配置順は認証と認可ミドルウェアの後ろ、`apiValidator()` の前です。

- **`operationId`**：アプリ全体で一意な `camelCase` にします。アプリ独自ルートは接頭辞なし（`listProducts`、`getProduct`、`cancelOrder`）、プラグインルートはプラグイン名前空間付き（`schedulerListOccurrences`）、ディスパッチ名前空間配下のルートはホストキー始まり（`salesListOrders`）にします。
- **`tags` と `summary`**：PascalCase のリソース名またはプラグイン名（`['Products']`）と、英語の動詞句（`'List products'`）を使います。
- **`responses`**：`dataResponse(schema)`、`listResponse(itemSchema, metaSchema?)`、`204` 用の `emptyResponse()`、`apiErrorResponse(status, description?)`、認証と権限チェック付きルート用の `...apiErrorResponses`（`401`、`403`、`500`）を使います。入力検証の `400` は `apiValidator()` が自動付与するため手書きせず、`FAILED_PRECONDITION` など別理由の `400` のみ明記します。
- **`security` と `hide`**：公開 `/api` ルートは `security: []` を宣言し、その他のルートは既定の `cookieAuth` と `apiKeyAuth` を継承します（組み込みエージェントからの読み取りを許可する場合は `{ runToken: [] }` を追加）。`describeRoute({ hide: true })`（1 行の理由コメント付き）は、アプリシェルのアセット、ブラウザー専用の OAuth や Cookie ハンドシェイク、ドキュメントルート、WebSocket アップグレード、未設定プラグインの 503 フォールバックにのみ限定されます。
- **共有スキーマ**：`server/routes/schemas.ts` にまとめ、共有オブジェクトに `.meta({ ref: 'Product' })` を付けて名前付きコンポーネントにし、`const Product: z.ZodType<ProductView> = z.object(...)` のようにサービス戻り値型と結び付けて乖離を防ぎます。
- **アプリ CLI 連携**：OpenAPI 操作は自動的に `/api/cli/manifest` として CLI に公開されます。`describeRoute()` に `cliRoute(...)` を展開してコマンド名やフラグを調整したり、`cliRoute(false)` で非公開にしたりできます。[アプリ CLI クライアントの提供](../ai-and-cli/app-cli.md) を参照してください。

Repository データ API はコレクション、有効操作、ポリシーから OpenAPI 定義を自動生成します（レスポンス専用の計算フィールドは `computedFields` で文書化できます）。

### 対話型 Swagger UI、`openapi check`、`openapi export`

サインイン後に `<アプリの入口>/api/swagger/docs#/Products` を開くと対話型 UI で実行でき、`<アプリの入口>/api/swagger` ではセッション Cookie または `x-api-key` ヘッダーで JSON ドキュメントを取得できます。未認証リクエストは `401 API_DOCS_UNAUTHENTICATED` となり、ドキュメントは一般公開されません。

![対話型の API ドキュメントの Products グループには、一覧、作成、詳細、公開の操作があります](https://static-docs.nocobase.com/v3/core/developing-apps/apis-and-services/catalog-api.png)

ルートを追加または変更したら、CLI で OpenAPI 3.1 ドキュメントを検証および出力します。

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
```

- **`pnpm nocobase openapi check`**：一時的な SQLite データベースでアプリを起動し、すべての `/api` ルートに `describeRoute()` があるか、`$ref` スキーマ参照が正しいか、CLI コマンドのグルーピングが整合しているか、組み込みエージェントの読み取り宣言（`runToken` または `'x-agent-read-opt-out'`）が揃っているかを検査します。問題があれば修正案内付きで非ゼロ終了し、`pnpm check` にも含まれています。`--all` でプラグインとフレームワークのルートも検査でき、`--verbose` でアプリログを確認できます。
- **`pnpm nocobase openapi export`**：稼働中のサーバーや API キーなしでオフラインの OpenAPI JSON を出力します（標準出力または `--output <file>`）。稼働中サーバーの `/api/swagger` と比較する場合は、既定セッション Cookie 名が依存するため `APP_SERVER_PORT` と `APP_BASE_PATH` を合わせて実行してください。

自動テストでも `app.start()` の後に `@nocobase/app-server/router` の `findUndeclaredApiRoutes(app)` と `findApiDocumentSchemaProblems(document)` が空であることを検証できます。

## ルートと API を検証する

### レスポンス、アクセス制限、自動テストを確認する

1. 匿名で `/catalog` を開いて公開済み製品のみ表示されることを確認し、`/old-catalog` のリダイレクトがアプリのベースパス配下に留まることを確認します。
2. 匿名でカテゴリーの `findMany` を呼び出し、`internalNote` が含まれないことを確認します。
3. 管理権限でサインインし、Swagger UI で `Idempotency-Key` を付けて製品作成（`201`）、公開（`200`）、同じキーでのリプレイ（`Idempotency-Replayed: true`）、新しいキーでの再公開（`409`）を確認します。
4. CSV をダウンロードし、ファイル名、内容、権限範囲を確認します。
5. 一般ユーザーで、ロールなしは `403`、閲覧専用は作成と公開不可、制限されたデータ範囲が一覧、件数、詳細、ダウンロードすべてに一貫適用されること、無効入力でレコードが増えないこと、権限取り消しが即時反映されることを確認します。

サンプルの自動テストと OpenAPI チェックを実行します。

```bash
pnpm nocobase openapi check
pnpm exec vitest run tests/server/catalog.test.ts tests/database/catalog.test.ts tests/server/authorization-assignment-safety.test.ts
```

テストの構成と品質ゲートは [テストと品質チェック](../engineering/testing-and-checks.md) を参照してください。

## サンプルのソースとセットアップ

[Product Catalog の完全なソース](https://github.com/nocobase/docs-examples-v3/tree/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog) には、3 種類のルート、製品サービス、マイグレーション、英語サンプルデータ、権限設定、テストが含まれます（詳細は [README](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/README.md) を参照）。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 0639e6a2a6cba857bf967757083e9f8d7aa6b9fe
cd apps/product-catalog
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
APP_SAMPLE_DATA=true pnpm dev
```

初回起動前にローカルの `config.yml` の `users.initialAdmin` で初期管理者を設定し、起動時に表示されたアドレス配下の `/catalog` または `/api/swagger/docs` を開いてください。
