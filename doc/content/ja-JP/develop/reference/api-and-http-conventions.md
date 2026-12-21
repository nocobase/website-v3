---
title: API リファレンスと HTTP 規約
metaDescription: "NocoBase 3 の公開インポート入口、HTTP API の URL とエンベロープ規約、エラーコード対応、Zod 検証、OpenAPI の describeRoute 宣言、資格情報のスコープ制御、Idempotency-Key、主要ランタイム API をまとめたリファレンスです。"
---

このページでは、NocoBase 3 の HTTP API 設計規約と、サービスコンテナ、HTTP、設定、データベースに関する代表的な公開ランタイム API をまとめています。完全なシグネチャやオーバーロードはインストール済みの型定義を確認してください。仕組みの解説は [フレームワーク概要とランタイム](../framework/overview-and-runtime.md) と [データベースエンジン](../framework/database-engine.md)、アプリ開発の手順は [HTTP ルートと API](../app/server/routes-and-apis.md) と [リクエスト検証とエラー処理](../app/server/validation-and-errors.md) を参照してください。

## 公開インポート入口

| 入口 | 主なエクスポート | 用途 |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`, `defineClientPlugin`, `defineAppRoutes`, `useService`, `useApiClient`, `useSubmission` | クライアントの組み立て、ルート、サービス、リクエスト、重複送信防止 |
| `@nocobase/app-server` | `defineServerPlugin`, `defineServerPlugins` | サーバープラグイン宣言 |
| `@nocobase/app-server/router` | `defineApiRoutes`, `defineRepositoryApiRoutes`, `defineRootRoutes`, `defineHttpMiddleware`, `describeRoute`, `cliRoute`, `apiValidator`, `ApiError`, `apiErrorHandler`, `dataResponse`, `listResponse`, `emptyResponse`, `apiErrorResponse`, `apiErrorResponses`, `executeIdempotentMutation`, `apiDocsToken`, `cliToken` | HTTP エンドポイント、検証、エラー、OpenAPI 宣言、CLI ヒント、冪等な書き込み |
| `@nocobase/app-server/config` | `defineAppConfig`, `defaultAppConfigs`, `envString`, `envInteger`, `envBoolean`, `envStrings` | サーバー設定セクションと環境変数マッピング |
| `@nocobase/service-provider` | `ServiceProvider`, `ServiceContainer`, `createServiceToken` | クライアントおよびサーバーのサービスコンテナとライフサイクル |
| `@nocobase/api-client` | `createApiClient`, `ApiClientError` | 独立した Fetch ベースの HTTP およびリモート Repository クライアント |
| `@nocobase/db` | `createDatabaseManager`, `databaseManagerToken`, `isUniqueConstraintViolation`, `repositoryErrorStatuses` | データベース管理、Repository、エラー分類 |

ソースディレクトリと npm パッケージのエクスポート入口は異なる場合があります。必ず `package.json` に宣言された公開入口からインポートし、依存パッケージ内部の `src/` やビルド生成物を直接インポートしないでください。各パッケージの役割は [コアパッケージと公式プラグイン一覧](packages-and-plugins.md) を参照してください。

## HTTP API 設計と URL 規約

`/api` 配下のすべてのルート（アプリ所有かプラグイン所有かを問わず）は、Google の API 設計ガイドライン（[aip.dev](https://google.aip.dev)）に従い、カスタムメソッドのみコロンではなくスラッシュで区切ります（`/orders/{orderId}:cancel` ではなく `/orders/{orderId}/cancel`）。`defineRootRoutes()` で定義するルートは外部プロトコル（Webhook など）に従い、本規約の対象外です。

### URL 構造と名前空間

- **セグメントは `camelCase`。** `/apiKeys` や `/permissionSets` を使い、`/api-keys` や `/api_keys` は避けます。コレクションは複数形の名詞にします。
- **プラグインの名前空間:** プラグインのルートはパッケージ名から `app-plugin-` を除いた `camelCase` の名前空間で始め、主リソースとして自然な単数形または複数形を選びます（例: `/scheduler/schedules`、`/notificationInApp/...`）。主リソース名がプラグイン名と同じ場合は重複させません（`/users/users` ではなく `/users`、`/users/{userId}/disable`）。アプリ自身のルートには名前空間を付けません（`/orders`）。
- **ディスパッチャー配下のルート:** 他プラグインのディスパッチャー経由でマウントされるルートは、ホスト側の名前空間とエラードメインを引き継ぎます（例: `/authorization/defaultAccess`、`/authorization/sharingRules`、`/authorization/restrictionRules`）。ディスパッチャーを持つプラグインは最大 1 つの追加ディスパッチ名前空間 `/{dispatchNamespace}/{hostedKey}/...`（Multi-portal の `/portals/{portalKey}/...` など）を持て、各ルーターを `apiDocsToken.addApiRouter()` で登録します。
- **予約プレフィックス:** `/swagger`、`/auth`、`/healthz` はそれぞれ自動生成 API ドキュメント、Better Auth、ヘルスチェック用に予約されています。
- **登録順序と競合:** 固定セグメントはパスパラメーターより先に登録し（`/orders/:orderId` より先に `/orders/archived`）、固定セグメントと衝突するユーザー指定 ID は作成時に `400 INVALID_ARGUMENT` で拒否します。同一メソッドとパスの重複登録はアプリ起動時にエラーになります（パラメーター名の違いは区別されません）。`/` や `:` を含む ID はクライアント側で URL エンコードします。

### 標準メソッドとカスタムメソッド

| 操作 | メソッド | パス | 成功レスポンス |
| --- | --- | --- | --- |
| 一覧取得 | `GET` | `/orders` | `200 { data: [], meta }` |
| 単一取得 | `GET` | `/orders/{orderId}` | `200 { data }` |
| 作成 | `POST` | `/orders` | `201 { data }` |
| 部分更新 | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| シングルトン設定の置換 | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| 削除 | `DELETE` | `/orders/{orderId}` | `204`（ボディなし） |
| 単一リソースのカスタムメソッド | `POST` | `/orders/{orderId}/cancel` | `200 { data }`, `202` または `204` |
| コレクションのカスタムメソッド | `POST` | `/orders/archiveCompleted` | `200 { data }`, `202` または `204` |

- `GET` は決して状態を変更してはならず、期限切れレコードの削除やセッション Cookie の書き換えも行いません。クリーンアップは書き込み側または定期ジョブが担います。
- `DELETE` はボディを持たず、確認フラグはクエリパラメーターで渡します（例: `DELETE /users/5?confirm=true`）。非同期削除は `202` を返せます。
- カスタムメソッドは標準 CRUD で意味を表現できない操作（`deploy`、`enable`、`disable`、`send`、`cancel` など）に限定します。`camelCase` の動詞または動詞 + 名詞（`/markRead`、`/batchDelete`）を使い、標準動詞（`/getDetails`、`/listAll`）、前置詞（`/sendToUser`）、`Async` 接尾辞（`/deployAsync`）は避けます。対になる操作には対になる動詞（`enable` / `disable`）を選び、1 つの操作にはシステム全体で 1 つの URL を割り当てます。

### レスポンスエンベロープ、ページネーション、ソート、フィルタリング

成功時の JSON レスポンスはすべて `{ data }`、一覧レスポンスはすべて `{ data: [...], meta }` とします。生の配列やオブジェクトを直接返したり、`data` と同階層に業務ペイロードを並べたりしないでください。

- **ページネーション:** 一覧エンドポイントは次のいずれか一方を採用します。
  - **カーソル方式**（フィードや外部呼び出し向け）: クエリに `pageSize` と `pageToken` を受け取り、`meta` に `nextPageToken` を返します（最終ページでは省略）。
  - **ページ番号方式**（管理画面のテーブル向け）: クエリに `page` と `pageSize` を受け取り、`meta` に `page`、`pageSize`、`total` を返します。
  - `pageSize` の既定値は `20`、上限は `100` です（より大きい上限が必要な場合はソースに理由を記載します）。
  - 件数が限られる設定一覧（ロール、プロバイダー、テンプレート、カタログなど）はページングを省略できますが、少なくとも `meta.total` を含む `{ data, meta }` を返します。
- **検索、ソート、フィルタリング:** 検索には `q`、並び替えには `orderBy` を使います。同一フィールドの複数値フィルターは 1 回のリクエストで受け取り（例: `GET /orders?status=open,closed`、OR 評価）、許可値と件数上限を `apiValidator()` で検証します。
- **データ形式:** ID は常に文字列（Snowflake ID は `Number.MAX_SAFE_INTEGER` を超えます）、日時は RFC 3339 文字列（`2026-10-04T08:00:00.000Z`）、真偽値は JSON の `true` / `false`、フィールド名は `camelCase` とします。

### エラーエンベロープとステータス対応

エラー JSON を手書きせず、`@nocobase/app-server/router` から `ApiError` を送出します。ルート固有の `onError` ではドメイン固有のエラーだけを `ApiError` に変換し、それ以外はすべて `apiErrorHandler(error, context)` に委ねます。

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

失敗した `/api` レスポンスはすべて次の形式で返り、`requestId` はレスポンスヘッダー `x-request-id` と一致します。

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | 用途 |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | リクエスト形式不正またはフィールド不正（`fieldViolations: [{ field, description }]` を付与） |
| `FAILED_PRECONDITION` | `400` | リクエスト自体は妥当だが、リソースの状態が操作を許可しない |
| `UNAUTHENTICATED` | `401` | 有効なセッションまたは API キーがない |
| `PERMISSION_DENIED` | `403` | 認証済みだが権限がない |
| `NOT_FOUND` | `404` | 権限はあるが、URL で指定されたリソースが存在しない |
| `ALREADY_EXISTS` | `409` | 既存リソースとの重複作成（一意制約違反など） |
| `ABORTED` | `409` | 競合更新（バージョン不一致など） |
| `RESOURCE_EXHAUSTED` | `429` | レート制限またはクォータ超過 |
| `INTERNAL` | `500` | 予期しないサーバー内部エラー（意図的に送出しない） |
| `UNAVAILABLE` | `503` | 依存先の一時障害またはタイムアウト（再試行可能） |

- **ステータス例外:** `INVALID_ARGUMENT` に `httpStatus` を指定して上書きできるのは `413`（ルートまたは `api.bodyLimit` のボディサイズ超過）と `415`（未対応の `Content-Type`）の 2 つのみです。`422`（`400 INVALID_ARGUMENT` または `400 FAILED_PRECONDITION` を使用）や `502`（`503 UNAVAILABLE` を使用）は返しません。
- **エンベロープの各フィールド:** `reason` は `domain` 内で一意な `UPPER_SNAKE_CASE` の安定識別子です（クライアントは `message` ではなく `reason` で分岐します）。`domain` は原因を定義したプラグインの名前空間、アプリ名、またはフレームワークの `app` です。他プラグインから伝播するエラーは元の `domain` を保持します。必要に応じて翻訳済みの `localizedMessage`（`{ locale, message }`）、`fieldViolations`、機械可読な `metadata` を含めます。
- **検証順序:** 認証と認可のミドルウェアは、存在確認および `apiValidator()` より**前**に配置します。権限のない呼び出し元には `403` を返し、ID の存在や期待される入力スキーマを漏らしません。URL で指定したリソースが存在しない場合は `404 NOT_FOUND`、ボディやクエリが参照する外部リソースが存在しない場合は `400 INVALID_ARGUMENT` と `fieldViolations` を返します。
- **フレームワークの自動処理:** 未捕捉の例外は詳細を隠した `500 INTERNAL`（`INTERNAL_ERROR`）になります。未知の `/api` パスは `404 ROUTE_NOT_FOUND` を返します。`@nocobase/db` の Repository エラーは `repositoryErrorStatuses` に従って自動変換されるため（`400`、`403`、`404`、`409`、内部ポリシー異常は `500`）、そのまま伝播させます。

### API 制限と規約の例外

`config.yml` の `api` セクションで `/api` 全体の制限を設定できます（`api.bodyLimit` は `413 BODY_TOO_LARGE`、`api.timeout` は `503 REQUEST_TIMEOUT`、`api.rateLimit` は `Retry-After` 付きの `429 RATE_LIMITED`）。ルート単位のボディ上限には Hono の `bodyLimit` と `apiErrorHandler` を併用します。

次の `/api` ルートは独自のプロトコル形式を維持します。

- **Repository データエンドポイント**（`defineRepositoryApiRoutes`）: `POST /api/{name}/{action}`（`findMany`、`createOne` など）。フィルターツリーをボディで受け取るため常に `POST` とし、エラーは標準エンベロープを使用します。
- **ファイルアップロードエンドポイント**: `POST /api/{name}/uploadOne` および `POST /api/{name}/uploadMany` は `multipart/form-data` を受け取り、エラーは標準エンベロープを使用します。
- **Better Auth ルート**: `/api/auth/*` は Better Auth の仕様を維持します。
- **ヘルスチェック**: `GET /api/healthz` はロードバランサー用プローブ形式を維持します。
- **ストリーミングレスポンス**: `text/event-stream` と `application/x-ndjson` はストリーム開始後のフレーム形式を維持し、開始前のエラーは標準エラーエンベロープで返します。

## 入力検証、OpenAPI、CLI ヒント

パスパラメーター、クエリ、JSON ボディはすべて `@nocobase/app-server/router` の `apiValidator(target, schema)` と Zod で検証し、ハンドラーでは `context.req.valid(...)` のみを参照します（生の `context.req.json()` や `context.req.query()` は使わないでください）。

- JSON ボディ: `z.strictObject(...)` を使い、未知フィールドを `400 INVALID_INPUT` と `fieldViolations` で拒否します。
- クエリおよびパスパラメーター: `z.object(...)` を使います。
- `z.any()` は使わず、本当に自由形式の値に限り理由コメント付きで `z.unknown()` を使います。

手書きの `/api` ルートはすべて、`@nocobase/app-server/router` からインポートした `describeRoute()` で宣言します（`hono-openapi` から直接インポートするとメタデータレジストリが分離されます）。

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Cancel the order?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'The order is already cancelled (`ORDER_NOT_OPEN`).'),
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

- **`tags` / `summary` / `operationId`:** `tags` には PascalCase のプラグイン名またはリソース名を指定します。`operationId` はアプリ全体で一意な `camelCase` とし、プラグインは `<pluginNamespace><Verb><Resource>`（例: `schedulerListOccurrences`）、アプリ固有ルートは名前空間なし（例: `cancelOrder`）、ホスト型ディスパッチルートはホストキー始まり（例: `salesListOrders`）にします。
- **レスポンスヘルパー:** `dataResponse(schema)`、`listResponse(itemSchema, metaSchema?)`、`emptyResponse()`、`apiErrorResponse(status, description?)`、`apiErrorResponses`（`401`、`403`、`500`）を使用します。`apiValidator()` を付けたルートには入力検証の `400` が自動で追加されます。
- **非公開ルート（`describeRoute({ hide: true })`）:** アプリシェルの起動やロケール配信、ブラウザー専用の OAuth やセッションハンドシェイク、API ドキュメント自身、HTTP 以外のトランスポート（WebSocket アップグレード）、未設定時の `503` フォールバックに限り許可されます。
- **OpenAPI エンドポイントと検査:**
  - `GET <APP_BASE_PATH>/api/swagger` が OpenAPI 3.1 JSON ドキュメントを返します。
  - `GET <APP_BASE_PATH>/api/swagger/docs` が Swagger UI を提供します（`@nocobase/app-server` 同梱、外部 CDN なし）。
  - アクセスは `apiDocsToken` のチェックで保護されます（ログイン済みセッションまたは `x-api-key` ヘッダー）。未認証は `401 API_DOCS_UNAUTHENTICATED`、アクセスチェック未登録のアプリでは `404 ROUTE_NOT_FOUND` を返します。
  - `pnpm nocobase openapi check` でルート宣言、スキーマ、エージェント読み取り規約を検証でき、`pnpm nocobase openapi export --output openapi.json` でオフライン出力できます。
- **CLI ヒント（`cliRoute()`）:** `GET <APP_BASE_PATH>/api/cli/manifest` に公開する業務コマンドの定義を調整します（`command`、`args`、`flags`、`bodyFile`、`columns`、`confirm`、`action`、`requiresAll`、`requiresAny`、除外する場合は `cliRoute(false)`）。詳細は [アプリ CLI クライアント](../app/ai-and-cli/app-cli.md) を参照してください。

## 資格情報のスコープ制御（`scopedKeys`、`humanOnly`）と `Idempotency-Key`

### スコープ付きキー、エージェントの `runToken`、`humanOnly`

- **`auth.required({ scopedKeys: true })`:** 対象ルートに対してスコープ付き API キーと組み込みエージェントの `runToken` 資格情報を明示的に許可します。
- **組み込みエージェントの読み取り許可:** 組み込みエージェントから一覧や詳細を参照できるようにするアプリ所有の `GET` ルートでは、`auth.required({ scopedKeys: true })` を指定し、`describeRoute.security` に既存方式と `{ runToken: [] }` を併記します（操作レベルの `security` はドキュメント既定値を上書きするため）。

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  書き込み系エンドポイント（`POST`、`PATCH`、`PUT`、`DELETE`）は既定でエージェント資格情報に対して閉じたままとします（`403 CREDENTIAL_NOT_ACCEPTED`）。意図的にエージェントへ公開しないアプリ所有の `GET` ルート（非表示の `GET` を含む）には、`describeRoute()` に空でない `'x-agent-read-opt-out'` 理由を記載します。`pnpm nocobase openapi check` が全アプリ所有 `GET` ルートの宣言を検査します。
- **`humanOnly`:** `@nocobase/authorization` のアクション定義にローカライズ済みの `humanOnly` 理由を指定すると、すべての API キー（「自分と同じ」キーを含む）と組み込みエージェントが拒否され、人間のログインセッションが必須になります。アカウント作成、ロール割り当て、資格情報変更などの重要操作に使用してください。詳細は [認証、権限、データ範囲](../app/server/auth-permissions-and-data-scopes.md) を参照してください。

### `Idempotency-Key` と重複送信防止

既定テンプレートは `SubmissionProvider` を登録しており、標準 Repository の `createOne`、`updateOne`、`deleteOne` エンドポイントおよびユーザーやロール、既定アクセス設定などの管理系書き込みで `Idempotency-Key` ヘッダーを要求します。

- **ヘッダー形式:** `<13 桁の Unix ミリ秒>.<UUID v4>`。再試行ウィンドウは 24 時間、サーバー時刻より最大 1 分先まで許容されます。
- **クライアント側:** `@nocobase/app-client` の `useSubmission({ scope })` を使い、ボタンクリック、Enter 送信、再試行で同じ操作キーとリクエストの SHA-256 ダイジェストを共有します。複数ステップの書き込みでは `deriveSubmissionKey(groupKey, stepLabel)` を使用します。
- **サーバー側:** レシートは同一マネージド接続の内部テーブル `mutationReceipts` にトランザクション単位で保存されます。再送時は現在の認証、権限、結果の可視性を再検証したうえで元のレスポンスに `Idempotency-Replayed: true` を付けて返します。副作用を伴うカスタム HTTP ルートには `@nocobase/app-server/router` の `executeIdempotentMutation()` を使用します。
- **主な冪等性エラーコード:** `OPERATION_EXPIRED`（再試行期限切れ）、`OPERATION_CONFLICT`（同じキーで入力内容が変化）、`REPLAY_FORBIDDEN`（再送時に権限や可視性が変化）、`IDEMPOTENCY_UNAVAILABLE`（レシート機構が未統合）。

## サービスコンテナと依存性注入

クライアントとサーバーは同じサービスコンテナの概念を使い、それぞれのランタイムで独立したインスタンスを持ちます。

| API | 役割と戻り値 |
| --- | --- |
| `createServiceToken<T>(name)` | 型付きのサービス識別子を作成 |
| `container.instance(token, value)` | 既存インスタンスを登録（戻り値 `void`） |
| `container.singleton(token, factory)` | 同期ファクトリーを登録し、初回解決時に生成してキャッシュ |
| `container.resolve(token)` | サービスを取得。未登録または循環依存では例外を送出 |
| `container.has(token)` | トークンが登録済みか確認 |
| `container.resolveIfCreated(token)` | 生成済みインスタンスのみ取得（未生成なら `undefined`） |
| `ServiceProvider.register()` | サービスを同期登録 |
| `boot()`, `start()`, `ready()`, `shutdown()` | 非同期のプロバイダーライフサイクルフック |

```ts
import { createServiceToken, ServiceContainer } from '@nocobase/service-provider';

interface GreetingService {
  greet(name: string): string;
}

const greetingToken = createServiceToken<GreetingService>('example.greeting');
const services = new ServiceContainer();
services.singleton(greetingToken, () => ({
  greet: (name) => `Hello, ${name}`,
}));

const message = services.resolve(greetingToken).greet('NocoBase');
```

同じトークンを 1 つのコンテナへ二重登録はできません。同じ文字列で新しくトークンを作っても同一識別子にはならないため、利用側はプロバイダーがエクスポートしたトークンをインポートします。シングルトンファクトリーは同期関数とし、非同期初期化はライフサイクルフックで行います。

アプリ内では React コンポーネントから `useService(token)`、サーバー側では `app.container.resolve(token)` で解決します。React Provider はコンポーネントツリーのコンテキストを担い、`ServiceProvider` とは別物です。詳細は [サービスコンテナ](../framework/service-container.md) を参照してください。

## クライアントリクエスト

アプリの React コンポーネント内では `useApiClient()` で設定済みクライアントを取得します。独立した呼び出し元では `@nocobase/api-client` を直接依存に追加し、`createApiClient({ baseURL })` を使用します。

| API | 戻り値 / 制約 |
| --- | --- |
| `api.request<T>(options)` | パース済みレスポンスボディ全体を返す `Promise<T>` |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | 対応するサーバー Repository エンドポイント用リモートクライアント |
| `ApiClientError` | ステータス、`reason`、`domain`、`fieldViolations`、`requestId` を含む構造化 HTTP エラー |

リクエストオプションには `path`、`method`、`query`、`headers`、`signal`、`credentials` があります。JSON ボディには `json`、その他には `body` を使い、両方を同時指定しないでください。既定のメソッドは `GET`、既定の `credentials` は `include` です。

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` は `{ data, meta }` エンベロープをそのまま返し、TypeScript のジェネリクスによる実行時検証は行いません。リモート `repository()` の利用にはサーバー側で `defineRepositoryApiRoutes()` による明示的な公開が必要です。テーブルを作成しただけでは HTTP 公開されません。

## サーバー HTTP と設定の API

| API | 用途 |
| --- | --- |
| `defineApiRoutes(createRouter)` | `/api` 配下に Hono ルートを宣言 |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../framework/http-and-repository-routes.md) | 対象の Collection、操作、ポリシーを明示した Repository エンドポイントを宣言 |
| `defineRootRoutes(createRouter)` | アプリルート配下（`/api` 外）のルートを宣言 |
| `defineHttpMiddleware({ name, register })` | 名前付き HTTP ミドルウェアを登録 |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | サーバー設定セクション、メタデータ、ルールを定義 |
| `defaultAppConfigs({ section: factory })` | サーバー設定セクションを統合 |
| `config.get<T>(key)` | 有効な設定値を取得（未定義の場合は `undefined`） |
| `config.update(changes, options)` | 書き込み可能なランタイム設定をアクティブなストアへ保存 |
| `config.reload()` | 設定ソースを再読み込み |

詳細は [HTTP と Repository ルート](../framework/http-and-repository-routes.md)、[プラグインのサーバー API](../plugins/server/routes-and-apis.md)、[設定リファレンス](configuration.md) を参照してください。

## データベース管理と Repository 規約

アプリ内ではサーバーコンテナから `databaseManagerToken` を解決します。独立ツールやテストの場合に限り `DatabaseManager` を直接作成して破棄してください。

| API | 戻り値 / 用途 |
| --- | --- |
| `createDatabaseManager(config)` | データベースマネージャーを作成 |
| `db.connection(name?)` | 接続を取得（既定は `database.default`） |
| `db.connect(name?)` | 非同期で接続し接続オブジェクトを返す |
| `db.builder(name?)` | `CollectionBuilder` を取得（`db.builder()` はメソッド、`connection.builder` はプロパティ） |
| `db.query(name?)` | `QueryAdapter` を取得 |
| `db.collections(name?)` | Collection の検出と診断を取得 |
| `db.repository(collection, connection?)` | 論理 Collection に対する `Repository` を取得 |
| `db.transaction(callback, name?)` | トランザクション接続上でコールバックを実行し結果を返す |
| `db.destroy()` | データベースリソースを解放 |

### Repository の戻り値

| メソッド | 戻り値 / 主な挙動 |
| --- | --- |
| `findMany(options?)` | 遅延評価される `RepositoryQuery`。配列として `await` または非同期反復（混在および再消費不可） |
| `findOne(options)` | 1 件のレコードまたは `undefined`。条件の一意性は保証しない |
| `count(options?)`, `exists(options?)` | 件数取得または存在確認 |
| `createOne({ values, ... })` | 単一作成結果。`.record` を参照 |
| `updateOne({ filter, values, ... })` | 単一更新結果。対象不在や複数一致はエラー |
| `upsertOne({ filter, create, update, ... })` | 単一作成または更新結果。一意に特定できるフィルターが必要 |
| `deleteOne({ filter, ... })` | 単一削除結果。レコード返却が必要なら `select` を指定 |
| `createMany`, `updateMany`, `deleteMany` | 一括結果（件数および任意のレコード）。一括更新と削除にはフィルターまたは明示的な `all: true` が必要 |

トランザクション内では、コールバックに渡されるトランザクション接続から Repository を取得してください（`connection.repository(...)`）。外側の接続から得た Repository は自動的にはトランザクションに参加しません。また、Repository は現在の HTTP ユーザーを推測しないため、必ず認可からポリシーを生成して `.withPolicy(policy)` を適用してください。詳細は [データ照会と Repository](../app/database/querying-and-repositories.md) を参照してください。

## `@nocobase/db` の詳細リファレンス

- [Database API 目次](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/README.md)
- [公開エクスポート一覧](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/exports.md)
- [DatabaseManager](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/database-manager.md)
- [接続と方言の契約](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/connection.md)
- [マイグレーションとシード](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/migration-and-seed.md)
- [Collection、フィールド、リレーション、メタデータ](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/collection-and-schema.md)
- [クエリ（Query）](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/query.md)
- [Repository](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/repository.md)
- [権限ポリシー](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/permissions.md)
- [トランザクション](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/transactions.md)
- [エラーと値変換](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/errors-and-values.md)
- [データベースイベント](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/events.md)
- [テストツール](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/testing.md)
