---
title: ルートと HTTP API
metaDescription: NocoBase 3 プラグインで defineApiRoutes、キャメルケースパス、apiValidator、describeRoute と operationId 命名規約、scopedKeys と humanOnly 境界、ルーターテストを実装します。
---

プラグインの HTTP ルートはリクエストを受け付け、認証と認可、入力検証を行ったうえでドメインサービスへ処理を渡します。コレクションの標準 CRUD エンドポイントには [`defineRepositoryApiRoutes()`](../../framework/http-and-repository-routes.md) を使ってプラグインの `routes` へ追加します。このページでは独自の業務エンドポイント（お知らせテキストのプレビュー API）を実装したあと、HTTP API、OpenAPI、`scopedKeys` や `humanOnly`、イジェクト対象ルートのルールを整理します。

## エージェントを使う場合

```text
このアプリに、お知らせテキストのプレビュー API を持つ notice-api プラグインを作成してください。
リクエストで渡された文字列だけを処理し、業務データを読まず保存もしないため公開にしてかまいません。
文字数検証、標準レスポンスとエラー、API ドキュメント、テストを整えて登録してください。
```

## カスタムプラグイン API を構築する

### 1. プラグインとプレビューサービスを用意する

コマンドはアプリルートから実行します。ファイルパスは `packages/app-plugin-notice-api/` からの相対パスです。

```bash
pnpm create @nocobase/plugin@beta notice-api --with server.routes --with server.service-providers
```

アプリにインストール済みの互換バージョンで `zod` をプラグインの `dependencies` に追加し、アプリルートで `pnpm install` を実行します。`hono` とランタイム peer はひな形が設定します。生成された Provider 集約、Server 宣言、公開エントリは保持してください。

`server/tokens.ts` に契約と Token を、`server/services/notice-api.ts` に実装を置きます。

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreview {
  readonly text: string;
  readonly length: number;
}

export interface NoticeApiService {
  preview(text: string): NoticePreview;
}

export const noticeApiServiceToken: ServiceToken<NoticeApiService> =
  createServiceToken<NoticeApiService>(
    '@nocobase/app-plugin-notice-api/service',
  );
```

```ts
// server/services/notice-api.ts
import type { NoticeApiService, NoticePreview } from '../tokens.js';

export class DefaultNoticeApiService implements NoticeApiService {
  public preview(text: string): NoticePreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

生成された Provider が `noticeApiServiceToken` を `DefaultNoticeApiService` へ結び付けます。サービスは Hono コンテキストから独立させて保ちます。詳細は [ビジネスサービス、ServiceProvider、権限宣言](services-and-permissions.md) と [サービスコンテナと ServiceProvider](../../framework/service-container.md) を参照してください。

### 2. Zod スキーマとルート提供を宣言する

`isolatedDeclarations` ビルドと `apiValidator()` の型推論を両立できるよう、明示的な型注釈を付けて `server/routes/schemas.ts` を作成します。

```ts
import { z } from 'zod';
import type { NoticePreview } from '../tokens.js';

export const PreviewQuery: z.ZodObject<{ text: z.ZodString }> = z.object({
  text: z.string().trim().min(1).max(200),
});

export const PreviewSchema: z.ZodType<NoticePreview> = z.object({
  text: z.string(),
  length: z.number().int().nonnegative(),
});
```

`server/routes/index.ts` を置き換えます。

```ts
import {
  apiErrorHandler,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';

import { noticeApiServiceToken } from '../tokens.js';
import { PreviewQuery, PreviewSchema } from './schemas.js';

export interface NoticeRoutesApplication {
  readonly container: ServiceContainer;
}

export const apiRoutes: AppApiRouteContribution<NoticeRoutesApplication> =
  defineApiRoutes((app) => {
    const service = app.container.resolve(noticeApiServiceToken);
    const router = new Hono();
    router.onError(apiErrorHandler);

    router.get(
      '/noticeApi/preview',
      describeRoute({
        tags: ['NoticeApi'],
        summary: 'Preview notice text',
        operationId: 'noticeApiPreviewText',
        security: [],
        responses: {
          200: dataResponse(PreviewSchema),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('query', PreviewQuery),
      (context) => {
        const { text } = context.req.valid('query');
        return context.json({ data: service.preview(text) });
      },
    );

    return router;
  });

const routes: readonly AppApiRouteContribution<NoticeRoutesApplication>[] = [
  apiRoutes,
];
export default routes;
```

| ヘルパー | 役割 |
| --- | --- |
| `defineApiRoutes()` | アプリの `/api` 接頭辞配下にマウントするルートを提供 |
| `defineRootRoutes()` | `/api` 外のトップレベルルートを提供（外部 Webhook など） |
| `describeRoute()` | `/api/swagger/docs` 向けの OpenAPI 3.1 メタデータと `operationId` を宣言 |
| `apiValidator()` | パス、クエリー、ヘッダー、JSON 入力を検証し、OpenAPI に入力と `400` 応答を自動登録して型付き `context.req.valid(...)` を提供 |
| `dataResponse()` | API ドキュメント上で `{ data }` を記述（`listResponse()`、`emptyResponse()` と併用） |
| `apiErrorHandler` | 単体ルーターテスト時にも標準エラー形式を出力 |

ソースパスに `/api` やデプロイ接頭辞（`/main`）を重ねないでください。既定の `/main` 接頭辞では `/noticeApi/preview` は `/main/api/noticeApi/preview` に配置され、Client の `useApiClient()` からは `path: 'noticeApi/preview'` で呼び出します。

### 3. 本番ルート提供をテストして登録する

テスト専用の登録ヘルパーは作らず、`tests/server/routes.test.ts` から `apiRoutes.createRouter(...)` を直接呼び出します。

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import { NoticeApiProvider } from '../../server/providers/notice-api.js';
import { apiRoutes } from '../../server/routes/index.js';

async function createRouter() {
  const container = new ServiceContainer();
  new NoticeApiProvider({ container }).register();
  return apiRoutes.createRouter({ container });
}

describe('notice preview API', () => {
  it('previews public text without persisting it', async () => {
    const router = await createRouter();
    const response = await router.request(
      '/noticeApi/preview?text=%20Hello%20',
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { text: 'Hello', length: 5 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Notice Tools', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(document.paths?.['/api/noticeApi/preview']?.get).toBeDefined();
  });

  it.each(['', '?text=', `?text=${'a'.repeat(201)}`])(
    'rejects invalid input %s',
    async (query) => {
      const router = await createRouter();
      const response = await router.request(`/noticeApi/preview${query}`);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { reason: 'INVALID_INPUT' },
      });
    },
  );
});
```

整形、検証、登録を実行し、起動中のアプリでエンドポイントと `/main/api/swagger/docs` を確認します。

```bash
pnpm --filter @nocobase/app-plugin-notice-api format
pnpm --filter @nocobase/app-plugin-notice-api check
pnpm nocobase plugin register @nocobase/app-plugin-notice-api --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-api --no-install
pnpm build
```

## HTTP API 設計ルール

`defineApiRoutes()` で提供するすべてのルートは NocoBase の HTTP API ルールに従います（`defineRootRoutes()` は対象プロトコルに従います）。

### パス、メソッド、レスポンス、エラー

- **パス**：すべてのセグメントを camelCase にします（`/apiKeys` を使い `/api-keys` や `/api_keys` は不可）。パスはプラグイン名前空間（`app-plugin-` を除いた camelCase、例：`/scheduler/schedules`、主リソース名が同じなら `/users/{userId}/disable` のように繰り返さない）で始めます。`/auth`、`/healthz`、`/swagger` は予約済みです。固定セグメントは必ず動的パラメーターより先に登録し（`/orders/archived` を `/orders/:orderId` より前）、固定セグメントと同名のユーザー指定 ID は作成時に `400 INVALID_ARGUMENT` で拒否します。
- **メソッド**：一覧 `GET`（`200 { data, meta }`）、単一取得 `GET`（`200 { data }`）、作成 `POST`（`201 { data }`）、部分更新 `PATCH`（`200 { data }`）、単一設定の置換 `PUT`（`200 { data }`）、削除 `DELETE` ボディなし（`204`、非同期時は `202`）、カスタム操作 `POST /{resource}/{id}/{verb}`（`200 { data }`、`202`、`204`）。`GET` は状態変更、期限切れ行の削除、セッション書き換えを行ってはいけません。
- **レスポンス**：単一項目は `{ data }`、一覧は `{ data: [...], meta }` で返します（`page`/`pageSize` または `pageSize`/`pageToken` でページング、`pageSize` は既定 `20` 上限 `100`、有界の設定一覧でも `{ data, meta: { total } }` を返す）。ID は文字列、日時は RFC 3339（`z.iso.datetime()`）、フィールド名は camelCase を使います。
- **エラー**：`@nocobase/app-server/router` の `ApiError` を投げ、標準 `status`（`INVALID_ARGUMENT`、`FAILED_PRECONDITION`、`UNAUTHENTICATED`、`PERMISSION_DENIED`、`NOT_FOUND`、`ALREADY_EXISTS`、`ABORTED`、`RESOURCE_EXHAUSTED`、`UNAVAILABLE`）、プラグイン `domain` 内で一意かつ安定した UPPER_SNAKE_CASE の `reason`、任意の `localizedMessage`、`fieldViolations`、`metadata` を設定します。過大なボディや非対応メディアタイプは `INVALID_ARGUMENT` に `httpStatus: 413` / `415` を付けます。エラー JSON を手で組み立てず、Repository エラーも独自変換せず `apiErrorHandler` に委ねます。詳細は [リクエスト検証とエラー処理](../../app/server/validation-and-errors.md) を参照してください。

### `apiValidator()` による入力検証

すべての `param`、`query`、`header`、`json` 入力を `@nocobase/app-server/router` の `apiValidator(target, schema)` で検証し、ハンドラー内では `context.req.valid(...)` のみから値を読み取ります。

- JSON ボディには `z.strictObject(...)` を使って未知フィールドを拒否（`400 INVALID_ARGUMENT`、`reason: 'INVALID_INPUT'`、`fieldViolations` 付き）し、`query` と `param` には `z.object(...)` を使います。
- `z.any()` は禁止です。自由形式のペイロードのみコメント付きで `z.unknown()` を使います。
- `apiValidator()` は OpenAPI に入力定義と `400` 応答を自動反映するため、従来の `parseApiInput()` を置き換えます。
- アップロードなどサイズ制限が必要なエンドポイントでは `hono/body-limit` の `bodyLimit` を適用し、超過時に `ApiError`（`status: 'INVALID_ARGUMENT'`、`reason: 'BODY_TOO_LARGE'`、`httpStatus: 413`）を返します。

### `describeRoute()` と `operationId` による OpenAPI 宣言

アプリは全 `/api` ルートから OpenAPI 3.1 ドキュメントを生成し、`<APP_BASE_PATH>/api/swagger`（JSON）と `<APP_BASE_PATH>/api/swagger/docs`（Swagger UI）で公開します。`describeRoute`、`apiValidator`、レスポンスヘルパーは必ず `@nocobase/app-server/router` からインポートし、`hono-openapi` へ直接依存しないでください（`pnpm peers:check` で失敗します）。

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  authentication.required({ scopedKeys: true }),
  authz.guard(actionAccess('orders', 'cancel')),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'ordersCancelOrder',
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses, // 401、403、500。400 は apiValidator が自動追加
      '400': apiErrorResponse(400, 'Order is already cancelled (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

各ルートで次の規則を守ります。

- **`operationId` 命名規約**：アプリ全体で一意な `<namespace><Verb><Resource>` の camelCase にします（例：`ordersCancelOrder`、`schedulerListOccurrences`、`usersListUsers`）。OpenAPI、CLI、MCP の生成だけでなく、イジェクト対応エンドポイントを `package.json` の `nocobase.ejectable.server` に登録する際のキーとしても必須です。
- **ミドルウェア順序**：認証と権限ミドルウェアを最初に置き、続けて `describeRoute()`、`apiValidator()`、ハンドラーの順に並べます。
- **レスポンスとスキーマ**：`dataResponse()`、`listResponse()`、`emptyResponse()`（`204`）、`apiErrorResponses`（`401`、`403`、`500`）、`apiErrorResponse()` を使います。共有スキーマには `.meta({ ref: '<PluginName><Thing>' })` を付け、レスポンススキーマは `z.ZodType<ViewType>` でサービス戻り値型と結び付けます。
- **公開ルートと非表示ルート**：認証不要なルートにのみ `security: []` を付けます。`describeRoute({ hide: true })`（理由コメント付き）はフレームワーク資産、ブラウザー向け OAuth コールバック、ドキュメントルート、WebSocket アップグレード、未設定時の `503` フォールバックのみ許可され、管理設定ルートは文書化します。
- **CLI と MCP のグループ化**：同一タグ内のコマンド接頭辞を `...cliRoute({ command: 'order cancel' })` で統一するか、`...cliRoute(false)` で除外します。
- **実行時ディスパッチャー**：リクエスト時にサブルーターへ振り分ける場合は、`container.resolve(apiDocsToken).addApiRouter({ owner, prefix, scope, router })` で登録してドキュメントから欠落しないようにします。

## セキュリティ境界、`scopedKeys`、`humanOnly`

マウント先はセキュリティ保証ではありません。`/api` は自動認証を行わず、Client ページの `auth` や `authz` も Server ルートを保護しません。各提供ルートは対象パスまたは独立した子ルーター上で自身のミドルウェアを設定してテストし、他プラグインへ波及する `router.use('*', ...)` は避けます。

### 認証、認可、検査の順序

1. `peerDependencies` に宣言した `@nocobase/app-plugin-authentication` の `authenticationToken` で認証を行います。
2. `apiValidator()` より前に `authz.guard(actionAccess(...))` を配置し、権限のない呼び出し元へ入力検証や存在確認、書き込みやファイル保存の前に `403` を返します。
3. ハンドラーやサービス内でデータポリシー（`ctx.policy(...)` / `ctx.policies(...)`）を適用します。詳細は [ビジネスサービス、ServiceProvider、権限宣言](services-and-permissions.md) と [認証、権限、データスコープ](../../app/server/auth-permissions-and-data-scopes.md) を参照してください。
4. 公開 Webhook やコールバックでは、署名、タイムスタンプ、リプレイ防止、ボディサイズ制限、冪等性を明示的に検証し、欠落、不正、正当、重複配信をテストします。

### スコープ付き API キー（`scopedKeys`）と `humanOnly` 操作

- **スコープ付き API キーの許可（`scopedKeys: true`）**：オブジェクトや操作範囲を絞った API キーは、`authentication.required({ scopedKeys: true })` を明示したエンドポイントでのみ受け付けます。自動化やエージェントから安全に呼べる業務エンドポイントで適切に有効化します。
- **`humanOnly` エンドポイントの保護**：ロール付与、パスワードリセット、認証プロバイダー管理、重要セキュリティ設定の変更などは認可リソース定義に `humanOnly`（ローカライズされた理由付き）を設定し、**決して** `scopedKeys: true` を有効にしないでください。対話的なブラウザーセッションのみを許す操作には `requireSignInSession()` を使います。

### イジェクト可能な Server ルート

アプリが `nocobase plugin eject` でエンドポイントをコピーして変更できるようにする場合は、次のルールを守ります。

- **1 エンドポイント 1 ファイル**：`server/routes/` 配下の各ファイルで `defineApiRoutes(({ container }) => ...)` を既定エクスポートし、`/api` 以下の完全パスとすべてのミドルウェアをインラインで宣言します（認証と権限を先頭に置き、`router.use()` とワイルドカードは使わない。ルーター単位の `router.onError(apiErrorHandler)` は可）。
- **`server/routes/index.ts` はマウント順にファイルを集約するだけ**にします（固定セグメントを `/:id` より前に配置）。
- **パッケージ名インポートのみを使う**：相対インポートを使わず、ヘルパーやスキーマは公開サブパス（例：`@my/plugin/server/route-kit`）からインポートします。アプリが `.extend()` できるようスキーマは `z.ZodObject` として公開し、`package.json` の `nocobase.ejectable.server` に `operationId` をキーとして登録します。

詳細は [イジェクト可能なページと API ルート](../delivery/ejectable-units.md)、[バックグラウンドジョブとサーバー多言語対応](background-jobs-and-i18n.md)、[テストと検証](../delivery/testing-and-verification.md) を参照してください。
