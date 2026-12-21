---
title: HTTP ルート、ミドルウェア、Repository ルート、API Client
metaDescription: NocoBase 3 の HTTP ルート宣言、ミドルウェア、入力検証と ApiError、Repository データ API、API Client の使い方を解説します。
---

HTTP のエンドポイントは、`@nocobase/app-server/router` を通じてルートの提供内容として NocoBase 3 アプリに入ります。ルートのファクトリーは起動時にサービスを解決し、ミドルウェアは横断的なリクエスト処理を担い、バリデーターと `ApiError` が境界を標準化します。また、`defineRepositoryApiRoutes()` はポリシーで保護されたコレクション操作を HTTP として公開し、API Client はブラウザーや単独スクリプトからの HTTP 呼び出しを一元化します。

## ルートとリクエストのコンテキスト

### API とルートの範囲

```ts
import { Hono } from 'hono';
import { defineApiRoutes } from '@nocobase/app-server/router';

export default defineApiRoutes(() => {
  const router = new Hono();
  router.get('/example/ping', (context) => context.json({ data: { ok: true } }));
  return router;
});
```

この宣言を、アプリの `server/routes/index.ts` の配列か、プラグインの `routes` に追加します。追加のベースパスがなければ、`/api/example/ping` で応答します。この公開の例は業務データを読み取りません。

`defineApiRoutes()` は API の接頭辞の下にマウントします。`defineRootRoutes()` は、ほかのプロトコルの境界のためにアプリのルートにマウントします。サブパスでのデプロイではアプリのベースパスが付きます。プラグインで、ホストやデプロイの接頭辞をハードコードしないでください。

### リクエストごとのコンテキスト

Hono の Context は、`req.param()`、`req.query()`、ボディへのアクセス、レスポンスのメソッドを提供します。パスとクエリーの値は最初は文字列で、宣言した型が外部からの入力を検証するわけではありません。

サービスは、ファクトリーの `app` のコンテナから解決します。認証の組み込みは、それぞれの取り決めに従ってリクエストの身元を設定します。すべての Hono のリクエストに `user` フィールドがあるとは考えないでください。

### 認可と公開

認証とデータのポリシーは明示的に組み込みます。フロントエンドのメニューを隠しても、エンドポイントは保護されません。`defineRepositoryApiRoutes()` は、名前を付けたコレクションを、明示的な操作と完全なポリシーで公開できます。すべてのテーブルを公開したり、スキーマを作成したりはしません。

API のメソッドとパスが重複すると、起動時のチェックで失敗します。別々の依存関係のコピーによるメタデータのレジストリーの混在を避けるため、OpenAPI の記述は `@nocobase/app-server/router` の `describeRoute` などのヘルパーで登録します。プラグイン側のルート定義については [プラグインのルートと API](../plugins/server/routes-and-apis.md) を参照してください。

## ミドルウェア

ミドルウェアは、身元の解析、制限、レスポンスのヘッダーなど、リクエストに横断的にかかわる動作を扱います。業務の流れはサービスに置いたまま、明示的なパスと順序で登録します。

### 宣言と組み込み

```ts
import { defineHttpMiddleware } from '@nocobase/app-server/router';

export const responseHeaders = defineHttpMiddleware({
  name: 'example.response-headers',
  register(router) {
    router.use('/api/*', async (context, next) => {
      await next();
      context.header('X-Content-Type-Options', 'nosniff');
    });
  },
});
```

アプリの組み立て時、起動とルートの登録の前に `app.addHttpMiddleware(responseHeaders)` を呼び出します。プラグインは、提供内容をまだ変更できる段階でミドルウェアを提供できます。

登録のコールバックはアプリのルートの Router を受け取るため、`/api/*` はアプリからの相対パスです。外部のベースパスはホストが合わせます。ルートのモジュール内で完結するロジックには、そのモジュールの Hono の Router で `use()` を使えます。

### 実行順序

`await next()` より前のコードは行きで、そのあとのコードは下流の処理のあとに実行されます。リクエストを拒否するには、次のハンドラーを呼び出さずに、レスポンスを返すか API エラーを投げます。

身元に依存する認可の前に、身元を確定させる必要があります。特にストリーミングのアップロードでは、リクエストのボディを 2 回消費しないでください。解析した値は、明示的なコンテキストの取り決めで共有します。

### 制限と失敗

一般的なボディの上限、タイムアウト、レート制限には `api` の設定を使います。プロセスごとの制限はデプロイ全体のカウンターではなく、プロキシの背後のクライアントのアドレスは実際のホスティングに依存します。

未知の失敗を成功のレスポンスで包まないでください。リクエストの識別子、所要時間、結果はログに記録しますが、Cookie、認可のヘッダー、機密のボディは記録しないでください。

パスの照合、途中での拒否、エラー、ミドルウェアの順序をテストします。[設定リファレンス](../reference/configuration.md) を参照してください。

## リクエストの検証とレスポンス

業務ロジックの前に外部からの入力を検証し、結果は固定のレスポンスで報告します。TypeScript が制約するのは開発時のコードで、実行時の入力ではありません。

### 入力の検証

```ts
import { Hono } from 'hono';
import { z } from 'zod';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';

const input = z.object({ title: z.string().trim().min(1).max(120) });
export default defineApiRoutes(() => {
  const router = new Hono();
  router.post('/example/normalize', apiValidator('json', input), (context) => {
    const value = context.req.valid('json');
    return context.json({ data: { title: value.title } });
  });
  return router;
});
```

この例はテキストを正規化するだけで、保存はしません。`apiValidator()` は Standard Schema に対応したバリデーターを受け付け、`context.req.valid()` は検証済みの入力を返します。ルートのパラメーター、クエリー文字列、フォームには、それぞれ適切な対象を使います。

範囲、長さ、許可するフィールド、業務上の状態の制約を定義します。構文が正しくても、身元、権限、整合性は確定しません。呼び出し側が指定した `ownerId` は現在のユーザーではありません。

### 成功レスポンスと ApiError

独自の API では、ページネーションの意味をドキュメントに記載したうえで、一貫して `{ data, meta }` を返せます。`ApiClient.request()` は `data` を取り出さず、ボディ全体を保ちます。

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: 'The requested order was not found.',
});
```

フレームワークは `ApiError` を、`error` を含む標準のレスポンスに変換します。`status` が HTTP の分類を決め、`domain` と `reason` が固定の機械向けの識別子になります。開発者向けの `message` で分岐しないでください。翻訳されたユーザー向けのテキストを用意し、必要に応じて `fieldViolations` でフィールドの問題を報告します。

### ストリームと中断

ストリーミングが始まると、レスポンスを通常の JSON のエラーに変えることはできません。ストリームの完了とエラーの意味を定め、キャンセル時にはリソースを解放します。タイムアウトのレスポンスも、コミット済みのデータベースの作業や外部へのリクエストを元に戻しません。

有効な入力、空の値、長さの境界、間違った型、権限のないアクセス、存在しないレコードをテストします。業務の完全な例は [リクエストの検証とエラー処理](../app/server/validation-and-errors.md) を参照してください。

## Repository のデータ API

`defineRepositoryApiRoutes()` は、選んだコレクションの Repository の操作に対して HTTP のエンドポイントを宣言します。クライアントは `api.repository(name)` を呼び出し、サーバーが照会の入力を解析し、ポリシーを適用し、Repository を呼び出して、標準の結果を返します。アプリとプラグインは同じ宣言を使います。

公開の入口は `@nocobase/app-server/router` で、現在のエクスポートの名前は `defineRepositoryApiRoutes` です。データベース側の意味については [データベースエンジンとクエリ構文](database-engine.md) を参照してください。

### Repository ルートを使うべきとき

| 要件 | 選択 |
| --- | --- |
| 1 つの Repository の操作で完結する一覧、詳細、フィールドの編集 | 明示的なアクセスポリシーを持つ Repository のエンドポイント |
| 保存された業務の状態を確認する、権限の範囲をまたぐ、副作用がある操作 | 独自のルートと業務サービス |
| サーバー内部でのデータアクセス | データベースの Repository を直接呼び出す |

個人のメモのタイトルを編集するのは、このアダプターに向いています。状態の確認、在庫の更新、後続のジョブを伴う注文の提出には、業務のエンドポイントが必要です。1 つのリソースで両方の方法を使い、操作ごとに選ぶこともできます。[ルートと API](../app/server/routes-and-apis.md) を参照してください。

### エンドポイントを宣言して登録する

この例では、公開のカテゴリーのカタログを意図的に匿名の閲覧者に公開し、`id` と `title` だけを返します。自動採番の数値の `id` と文字列の `title` を持つ既存の `categories` コレクションを前提にしています。スキーマとマイグレーションについては [データベースエンジンとクエリ構文](database-engine.md) を参照してください。

アプリでは `server/routes/public-categories.ts` として、プラグインでは同等のルートのモジュールとして、宣言を保存します。

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export default defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'publicCategories',
      collection: 'categories',
      actions: {
        findMany: { maxLimit: 50 },
        findOne: {},
        count: {},
      },
      policy: {
        read: { scope: true, fields: ['id', 'title'] },
        create: false,
        update: false,
        delete: false,
      },
    },
  ],
});
```

アプリでは、そのデフォルトエクスポートを `server/routes/index.ts` の既存のルートの配列に追加します。プラグインでは、`defineServerPlugin()` の `routes` 配列に追加してから、対象のアプリにプラグインを登録します。ほかのルートは残してください。宣言しても照会は実行されません。実行時に、提供内容がホストのコンテナから `databaseManagerToken` を解決します。

この例では意図的にカテゴリーのデータを公開しています。ユーザー、注文などの業務データのエンドポイントには、認証と業務上の認可が必要です。このヘルパーは、認証のミドルウェアをインストールしたり、テーブルを作成したり、宣言していないコレクションを公開したりはしません。

| オプション | 意味 |
| --- | --- |
| `name` | HTTP での公開名。`api.repository(name)` にも渡す |
| `collection` | 論理的なデータベースのコレクション。既定は `name` |
| `connection` | 設定済みの接続名。既定は既定の接続 |
| `actions` | 明示的な操作。それぞれにオプションのオブジェクトを付ける。`{}` はその操作の既定値を使う |
| `policy` | 必須の完全な Repository のポリシー。またはリクエストの主体からそれを導く関数 |

名前には、`salesOrders` のように小文字で始まるキャメルケースを使います。名前の重複、プラグインの名前空間との衝突、`auth`、`healthz`、`swagger` などの予約名は避けてください。`collection` は論理的なコレクションの名前で、物理的なテーブルの名前ではありません。

### 操作の有効化と件数制限

| 操作 | 用途 |
| --- | --- |
| `findMany`、`findOne` | 一覧と個々のレコード |
| `count`、`exists` | 件数と存在 |
| `createOne`、`updateOne`、`deleteOne` | 1 件のレコードの変更 |
| `aggregate`、`groupBy` | 集計とグループ化 |

ルートがあるのは `actions` に列挙した操作だけです。この例には、作成、更新、削除のルートはありません。`createMany`、`updateMany`、`deleteMany`、`upsertOne` は、データベースの Repository では対応していても、現在この HTTP のアダプターの対象外です。

`findMany.maxLimit` は既定の件数と最大の件数の両方を設定し、既定は `100` です。上限を超えると、件数を黙って切り詰めるのではなく `400` を返します。`limit: 0` のリクエストは、無制限の結果ではなく空の配列を返します。この上限が適用されるのは `findMany` だけです。集計の入力と計算の範囲には、別に上限を設けてください。

### クライアントと HTTP での呼び出しプロトコル

React のページは `useApiClient()` で設定済みのクライアントを取得し、通常の関数やサービスに渡します。

```ts
import type { ApiClient } from '@nocobase/app-client';

type Category = { id: number; title: string };

export async function loadCategories(api: ApiClient) {
  return await api.repository<Category>('publicCategories').findMany({
    select: (selection) => selection.fields('id', 'title'),
    limit: 20,
  });
}
```

`publicCategories` は公開名で、データベースのコレクションは `categories` のままです。この呼び出しは次のリクエストを送ります。アプリのベースパスの下にデプロイした場合は、そのパスが付きます。

```http
POST /api/publicCategories/findMany
Content-Type: application/json

{
  "select": {
    "kind": "select",
    "version": 1,
    "root": { "kind": "selection", "fields": ["id", "title"], "includes": [] }
  },
  "limit": 20
}
```

読み取りも含め、すべての操作で `POST /api/{name}/{action}` を使います。成功のレスポンスは `{ data: result }` を使います。

- リモートの Repository が `data` を取り出すため、`await findMany()` はレコードの配列を返します。通常の `api.request()` は、レスポンスのボディ全体を返します。
- `findOne()` の結果がない場合、HTTP では `{ data: null }` で、リモートのクライアントでは `undefined` になります。
- `createOne()` と `updateOne()` は変更の結果を返します。レコードには `.record` を使います。
- `deleteOne()` は、空の `204` のレスポンスではなく、JSON の削除の結果を返します。

リモートの照会は照会の入力のビルダーにも対応しており、クライアントが送信の前にシリアライズします。HTTP の JSON に関数は含められません。`findMany()` の非同期の反復は NDJSON のストリームを読み取ります。各照会は一度だけ消費し、await と反復を混ぜないでください。照会の入力とビルダーについては [データベースエンジンとクエリ構文](database-engine.md) を参照してください。

### ポリシー、身元、業務上の認可

`policy` では、`read`、`create`、`update`、`delete` の 4 つのエントリーをすべて宣言する必要があります。`false` はその種類の操作を拒否し、`true` はその機能をすべて許可し、ルールのオブジェクトは範囲、フィールド、リレーションを制限します。`actions` はルートが存在するかどうかを、`policy` は存在するルートで何ができるかを決めます。

ルールの `fields` は許可リストで、省略してもすべてのフィールドを意味するわけではありません。リレーションにも明示的なルールが必要です。読み取りのポリシーは、変更後に返されるレコードにも適用されます。呼び出し側が指定した `filter` でサーバーの `scope` を広げることはできず、リクエストのボディで `policy` や `scope` を指定することもできません。

個人のメモには、主体から導くポリシーを使えます。この例は、`id`、`title`、文字列のユーザー識別子 `ownerId` を持つ既存の `notes` コレクションを前提にしています。

```ts
import {
  defineRepositoryApiRoutes,
  type DefineRepositoryApiRoutesOptions,
} from '@nocobase/app-server/router';

type Principal = { userId: string };
type ResolvePrincipal = NonNullable<
  DefineRepositoryApiRoutesOptions<Principal>['principal']
>;

export function createNoteRoutes(resolvePrincipal: ResolvePrincipal) {
  return defineRepositoryApiRoutes<Principal>({
    principal: resolvePrincipal,
    repositories: [
      {
        name: 'myNotes',
        collection: 'notes',
        actions: { findMany: {}, createOne: {}, updateOne: {} },
        policy: ({ userId }) => ({
          read: { scope: { ownerId: userId }, fields: ['id', 'title'] },
          create: {
            scope: { ownerId: userId },
            fields: ['title'],
            defaults: { ownerId: userId },
          },
          update: { scope: { ownerId: userId }, fields: ['title'] },
          delete: false,
        }),
      },
    ],
  });
}
```

`createNoteRoutes(resolvePrincipal)` を呼び出し、返された提供内容を登録します。`resolvePrincipal` はアプリの認証の組み込みが提供するもので、ボディや検証されていないヘッダーではなく、検証済みのセッションや身元のコンテキストから `userId` を取得します。この関数自体はログインの検証を行いません。

動的なポリシーには、`principal` のリゾルバーが必要です。`null` や `undefined` を返すと、リクエストは `403` で拒否されます。この例では、読み取りと書き込みを現在のユーザーのメモに限定し、作成時の `ownerId` はサーバーが設定し、呼び出し側からは `title` だけを受け付けます。

管理者が設定するロール、業務操作、データ範囲には、認可プラグインの `authz.database.authorizeRepository()` を組み込みます。これは公開の操作を業務操作に対応付け、ルートのポリシーと交わるリクエストのポリシーを追加します。既存のフィールドや範囲のアクセスを広げることはできません。先に認証を実行し、保護するすべての操作を網羅してください。下にリンクしたプラグインの組み込みの完全な例を参照してください。

### 検証、エラー、OpenAPI ドキュメント

このアダプターは JSON を必須とし、リクエストのボディを 1 MiB に制限して、操作ごとに許可されるオプションを検証します。Repository は、フィールド、照会の AST、変更の構造を検証します。業務固有のテキストの上限、状態の確認、レコードをまたぐ制約は明示的に実装してください。複雑な操作には独自のハンドラーが必要です。

エラーは標準の `{ error: ... }` の包みを使います。無効な入力は通常 `400`、ポリシーの拒否は `403`、レコードがない場合は `404`、バージョンや 1 件のレコードの件数の競合は `409` を返します。JSON 以外の内容は `415`、大きすぎるボディは `413` を返します。処理には `status` と `reason` を確認します。

有効にした Repository のエンドポイントは、そのコレクションと操作から OpenAPI の記述を生成します。任意の `computedFields` は、追加の読み取り専用のレスポンスのフィールドを記述するだけで、フィールドを計算したりレスポンスを変えたりはしません。API ドキュメントは、リクエストごとの認可の代わりにはなりません。

## API Client

API Client は、アプリの HTTP のアドレス、認証情報、リクエストの形式をまとめて扱います。コンポーネントは、サーバーの URL を個別に組み立てるのではなく、設定済みのランタイムのクライアントを使うべきです。

### クライアントを取得して呼び出す

React のコンポーネントやフックでは `useApiClient()` を使います。通常のサービスには注入するか、`apiClientToken` を解決します。この例は、`{ data: [...] }` を返すサーバーの `/orders` エンドポイントを前提にしています。

```ts
import type { ApiClient } from '@nocobase/app-client';

type Order = { id: string; title: string };
export async function loadOrders(api: ApiClient, signal?: AbortSignal) {
  const response = await api.request<{ data: Order[] }>({
    method: 'GET',
    path: '/orders',
    query: { limit: 20 },
    signal,
  });
  return response.data;
}
```

`path` は設定された API のアドレスからの相対パスです。既定は GET と `credentials: include` です。オリジンをまたぐ Cookie と CORS は、引き続きブラウザーのポリシーに従います。

### リクエストとレスポンスの取り決め

| 必要なこと | インターフェース |
| --- | --- |
| クエリーのパラメーター | `query`。サポートされているスカラー値や配列の値を使う |
| JSON のボディ | `json` |
| FormData などのボディ | `body`。`json` とは同時に使えない |
| キャンセル | `signal` |
| 解析済みのレスポンス全体 | `request<T>()` |
| バイトストリーム | `stream()` |
| Repository のプロトコル | `repository(name)` |

ジェネリクスは期待するレスポンスを記述するだけで、実行時のデータは検証しません。`ApiClientError` を処理し、拒否、権限の失敗、キャンセル、再試行できるエラーを区別してください。

### リモートの Repository、状態、再試行

リモートの Repository は `api.repository(name)` で照会のビルダーを提供しますが、サーバーの `defineRepositoryApiRoutes()` でリソースと操作が明示的に公開されている必要があります。データベースの Repository とは別に実行され、認可はサーバーに残ります。データベースのサービス、認証情報、非公開の接続のモジュールを、ブラウザーのコードにインポートしないでください。

API Client はページのリクエストの状態を管理しません。古い結果が新しい検索を置き換えないよう、キャンセル、リクエストの識別、リクエストの状態を扱うライブラリーを使ってください。変更の再試行は、冪等性の意味がわかっている場合にだけ行います。タイムアウトは、実行されなかったことの証明にはなりません。

独立したスクリプトでは、`@nocobase/api-client` に直接依存し、`createApiClient({ baseURL })` を呼び出せます。アプリの型と入口は `@nocobase/app-client` からも再エクスポートされています。[API と HTTP の規約](../reference/api-and-http-conventions.md) を参照してください。

## インターフェースと実装

- [ルートとミドルウェアの宣言](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/routes.ts)
- [サーバールーターの概要](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/README.md)
- [ルーティングのライフサイクル](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/application/index.ts)
- [API の制限](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/api-limits.ts)
- [API エラーの取り決め](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/api-error.ts)
- [検証と OpenAPI](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/openapi/index.ts)
- [Repository のルートの宣言と実装](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/repository-routes.ts)
- [Repository のルートの取り決めのテスト](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/tests/repository-routes.test.ts)
- [API Client とリモートの Repository クライアント](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/api-client/README.md)
- [クライアントのフック](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/src/hooks.ts)
- [認可プラグインの組み込み](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/plugins/app-plugin-authorization/skills/nocobase-app-plugin-authorization/references/repository-routes.md)
