---
title: ポータルの開発
metaDescription: ポータルの構成を確認し、definePortalRoutes でページ・権限・ナビゲーションを宣言し、レイアウトを調整して definePortalApiRoutes で定義した API をページから呼び出します。
deprecated: true
---

[クイックスタート](quickstart.md)で生成した在庫ポータル（`@nocobase/app-portal-inventory`、`/portals/inventory`）に、資材ページとその API を追加します。ポータルはアプリと一緒にビルド、デプロイするローカルパッケージです。画面は shadcn/ui の規約に従い、アプリの既存コンポーネントや NocoBase UI Library を優先して使います。

## ポータルのディレクトリ構成

ポータルのコードは `packages/app-portal-inventory/` にあります。以下ではツールの設定とビルド出力を省略しています。

```text
packages/app-portal-inventory/
├── package.json                 # パッケージ情報、ポータルの名前・説明・アイコン・パス
├── client/
│   ├── plugin.ts                # ページルートと言語リソースを登録
│   ├── routes.ts                # definePortalRoutes：ページ、権限、ナビゲーション
│   ├── layout.tsx               # PortalLayout：ロゴ、切り替えメニュー、ヘッダーボタン
│   ├── assets/logo.tsx          # 差し替え用の仮ロゴ
│   ├── pages/overview.tsx       # サンプル API を呼ぶホームページ
│   └── locales/index.ts         # ページの翻訳
├── server/
│   ├── plugin.ts                # API、サービス、データベースタスクを登録
│   ├── routes.ts                # definePortalApiRoutes：サンプルを含むポータル API
│   └── providers/
│       ├── index.ts             # サービスプロバイダーの一覧
│       └── portal-provider.ts   # ポータルを未インストール状態で登録
├── database/main/
│   ├── migrations/              # ポータルのスキーマ変更。初期状態は空
│   └── seeds/                   # インストール状態の初期レコード
└── tests/server/routes.test.ts  # サンプル API のサーバーテスト
```

開発で主に変更するのは次の 3 か所です。

- **ページ**。`client/routes.ts` にページ、アクセス権、メニュー項目を宣言し、コンポーネントは `client/pages/` に置きます。
- **外観**。`client/layout.tsx` でロゴ、ナビゲーションの位置、ヘッダーボタンを指定します。
- **API**。`server/routes.ts` に定義した API は `/api/portals/inventory` 配下に登録され、ページから `usePortalApi()` で呼び出せます。

`package.json` にポータル情報があり、生成済みの `server/providers/portal-provider.ts` がそれを使って登録します。通常このプロバイダーの変更は不要です。ホームページと、そこから呼ぶ `GET /api/portals/inventory/examples` を見比べてから、自分の業務機能に置き換えられます。

## ページルートを定義する

### definePortalRoutes でページを宣言する

`client/routes.ts` に、アプリの [defineAppRoutes](../../developing-apps/pages-routes-and-navigation.md) と同じ形式でページを宣言します。

```ts
import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { definePortalRoutes } from '@nocobase/app-plugin-multi-portal/client/routes';
import { ChartNoAxesCombined } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

const routes: AppClientRouteContribution = definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      navigation: { title: 'overview', icon: ChartNoAxesCombined },
      componentLoader: () => import('./pages/overview.js'),
    },
  ],
});
export default routes;
```

- `manifest` はポータルの `package.json` で、キー、名前、アイコンを提供します。
- `layout` はポータルのレイアウトを読み込みます。省略するとプラグイン既定の `PortalLayout` が使われます。
- `routes` の `name`、`path`、`children`、`componentLoader`、`navigation`、`breadcrumb` は `defineAppRoutes` と同じ意味です。

ポータルのページでは次の点が異なります。

- **パスはポータルからの相対指定です**。`''` はホームの `/portals/inventory`、`materials` は `/portals/inventory/materials` を表します。ポータルの接頭辞や `/main` などのアプリのベースパスは含めません。
- **`auth` の指定は不要です**。すべてのポータルページでログインが必要です。
- **ページの権限項目は自動生成されます**。`authz: { resource: { type: 'page', id } }` は不要です。[ページの権限](#ページの権限)を参照してください。

`definePortalRoutes` は `/portals/inventory` にルートを生成し、アプリのサイドバーやヘッダーの代わりに専用レイアウトを表示します。各ページはその子ルートとしてコンテンツ領域に表示されます。ページコンポーネントは内容だけを描画し、レイアウトやポータル・ページ権限のチェックを重ねて実装する必要はありません。

サーバーでの登録には `package.json` を使い、ページの一覧は渡しません。

```ts
// server/providers/portal-provider.ts
register({ ...portalFromPackage(manifest), defaultInstalled: false });
```

### 子ページとパスパラメーター

子ページは `children` に記述し、親からの相対パスを指定します。

```ts
{
  name: 'materials',
  path: 'materials',
  navigation: { title: 'materials', icon: Package },
  componentLoader: () => import('./pages/materials/list.js'),
  children: [
    {
      name: 'materialDetail',
      path: ':id',                        // /portals/inventory/materials/:id
      breadcrumb: { title: 'materialDetail' },
      componentLoader: () => import('./pages/materials/detail.js'),
    },
  ],
},
```

任意のパラメーターには `?` を付けます。例えば `stock/:warehouse?` で `stock/:warehouse` と `stock` の両方が登録されます。

`/` で始まるパス、`..`、`?query`、`#`、`*` を含むパス、重複したページ名、予約名 `portal` は起動時にエラーになります。

### ページの権限

ページから生成された権限項目は**ロールと権限 → マルチポータル**に表示されます。表示名は `navigation.title`、省略時は `breadcrumb.title` です。権限を調整するにはルートに次の項目を指定します。

| 指定 | ロール編集画面での効果 |
| --- | --- |
| 既定 | トップレベルのページごとに `name` をキーとする項目ができます。 |
| `group: 'stock'` | 同じ `group` のページは 1 項目にまとまり、一緒に許可されます。 |
| `children` 内の子ページ | 親の権限を継承します。`access: 'own'` で個別の項目になりますが、開くにはすべての上位ページの権限も必要です。 |
| `authz` | 既定のチェックを置き換え、権限設定には項目が出ません。`'skip'` はポータルに入れるメンバーにページを許可します。 |

次の例では最初の 2 ページが権限を共有し、編集ページは個別の権限を持ちます。

```ts
{ name: 'stock', path: 'stock/:warehouse?', group: 'stock', /* … */ },
{ name: 'stockHistory', path: 'stock-history', group: 'stock', /* … */ },
{ name: 'materialEdit', path: ':id/edit', access: 'own', /* materials の子ページ */ },
```

メンバーがページを開くには次の条件がそろっている必要があります。

1. ロールで対象ポータルへのアクセスが許可されている。
2. 少なくとも 1 ページを開ける。ポータルへのアクセスが有効でも開けるページがなければ、ポータルに入れず、マイポータルにも表示されません。
3. 目的のページが許可されているか、**すべてのページ**が選択されている。

権限は `name` または `group` をキーとしてロールに保存されます。公開後にキーを変えると元の選択が効かなくなります。改名する場合は以前のキーを `group` に残してください。ポータルの URL を変えても権限には影響しません。管理者の操作は[ポータルの権限](access.md)を参照してください。

## ページを追加する

在庫ポータルに **Materials** ページを追加します。

1. `client/pages/materials.tsx` を作り、ページコンポーネントをデフォルトエクスポートします。タイトルはレイアウトが表示するので、ページで繰り返す必要はありません。リストは[ページから API を呼び出す](#ページから-api-を呼び出す)で実装します。

   ```tsx
   import type { ReactElement } from 'react';

   export default function MaterialsPage(): ReactElement {
     return <section className='p-6'>{/* 資材の一覧 */}</section>;
   }
   ```

2. `client/routes.ts` の `routes` にルートを追加します。

   ```ts
   {
     name: 'materials',
     path: 'materials',
     navigation: { title: 'materials', icon: Package },
     componentLoader: () => import('./pages/materials.js'),
   },
   ```

3. `client/locales/index.ts` で各言語に `materials` の文言（英語なら `'Materials'`）を追加します。翻訳がない場合は英語で表示されます。

再起動後、ポータルのメニューから **Materials** を開きます。`/main/portals/inventory/materials` を直接開いたり再読み込みしたりしても表示されます。`/main` は実際のベースパスに置き換えてください。**ロールと権限 → マルチポータル**にもページが表示されます。

## ナビゲーションとレイアウト

### ルートからナビゲーションを生成する

`navigation` を指定したページはポータルメニューに入り、同階層はアプリと同じく `navigation.order` 順に並びます。詳細ページなど項目を出さないページでは `navigation` を省略します。権限のないページは自動的に非表示です。リンクはパラメーターなしのパスを使うため、`stock/:warehouse?` の項目は `stock` を開きます。ポータルのページはアプリのメニューには入りません。

既定のサイドバーはデスクトップでは折りたたみ可能で、モバイルではドロワーになります。ヘッダーに横並びのメニューを置くには `client/layout.tsx` で次のように指定します。

```tsx
<PortalLayout logo={<Logo title={title} />} navigation='top' />
```

独自のメニューを作るには `sidebar` または `topNav` に `{ path, title, icon?, end? }` の項目を渡します。`path` にはポータルのフルパス（例：`` `${portal.entry}/materials` ``）を指定します。

### PortalLayout を調整する

`client/layout.tsx` の `PortalLayout` で、このポータルの外観をアプリや他のポータルと独立して調整できます。

| プロパティ | 効果 |
| --- | --- |
| `logo` | ポータル固有のロゴ。サイドバーの上部、サイドバーがない場合はヘッダーに表示します。アプリのロゴは使いません。 |
| `navigation` | メニュー位置。`'sidebar'`（既定）はサイドバー、`'top'` はヘッダーの横ナビゲーションです。 |
| `sidebar`、`topNav` | ルートから自動生成されたメニューを独自の項目で置き換えます。 |
| `switcher` | 通常は `<PortalSwitcher />`。メンバーのポータルを一覧表示し、**マイポータルに戻る**を選べます。 |
| `headerActions` | 受信トレイや Agent などの共通ヘッダーボタン。省略時はすべて表示し、`{ include: [...] }`、`{ exclude: [...] }`、`false` で調整できます。 |
| `userMenu` | 既定ではアバター、言語切り替え、個人設定、ログアウトを含むメニュー。`false` で非表示になります。 |
| `children` | コンテンツ領域。既定では現在のページを表示します。 |

アプリで非表示にしたり差し替えたりしたボタンはポータルにも反映され、ページ権限で絞り込まれます。モバイルではボタンが 2 つを超えると**その他**にまとまり、アカウントメニューは常に最後に表示されます。

外部顧客向けのポータルでトップナビゲーションを使い、ヘッダーにはアカウントメニューだけを残す例です。

```tsx
<PortalLayout logo={<Logo title={title} />} navigation='top' headerActions={false} />
```

全ページで共通のコンテナを使うには、`children` で `PortalOutlet` を囲みます。特定のページだけに適用する場合は、そのページの中にコンテナを置きます。

```tsx
import { PortalOutlet } from '@nocobase/app-plugin-multi-portal/client/layout';

<PortalLayout logo={<Logo title={title} />} switcher={<PortalSwitcher />}>
  <div className='mx-auto w-full max-w-5xl'>
    <PortalOutlet />
  </div>
</PortalLayout>
```

ロゴに現在の言語のポータル名を表示するには `usePortalText(usePortal().portal)` を使います。新しい Tailwind クラスが反映されない場合は、アプリのスタイルスキャン対象に `packages/` 内のポータルが含まれているか確認してください。

## ポータル API を定義する

### エンドポイントのパスと名前

ポータル API は `server/routes.ts` に `definePortalApiRoutes` で定義します。生成済みの `server/plugin.ts` ではすでに `routes` に登録されています。在庫ポータルに資材一覧 API を追加する例です。

```ts
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };

const material = z.object({ sku: z.string(), name: z.string(), unit: z.string() });

export default definePortalApiRoutes({
  manifest,
  createRouter: () =>
    new Hono<PortalApiEnv>().get(
      '/materials', // 実際のパスは /api/portals/inventory/materials
      describeRoute({
        tags: ['Inventory'],
        operationId: 'inventoryListMaterials',
        summary: 'List materials',
        description: 'Requires the inventory.readMaterials action.',
        responses: { 200: listResponse(material), ...apiErrorResponses },
      }),
      apiValidator('query', z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) })),
      async (c) => {
        await c.var.authz.require(readMaterials);
        const { limit } = c.req.valid('query');
        // 業務サービスから資材を取得。c.var.portal は現在のポータル
        return c.json({ data, meta: { total } });
      },
    ),
});
```

API は `/api/portals/<key>` 配下に登録されます。`<key>` はポータルのページと同じです。この接頭辞をポータル専用の `/api` として扱い、アプリの API と同じ規約に従います。

- 接頭辞からの相対パスを使い、`/inventory/materials` ではなく `/materials` と記述します。パス区間はキャメルケース、リソース名は複数形です。固定パスは `:id` より先に登録します。
- 成功時は `{ data }`、一覧は `{ data, meta }` を返します。失敗時は `ApiError` を投げ、入力は `apiValidator` で検証します。
- 各 API を `describeRoute` で宣言し、`tags` にポータル名、`description` に必要な権限を書きます。
- `operationId` は `inventoryListMaterials` のようにキャメルケースのポータルキーで始め、アプリ全体で一意にします。同じポータル内で同一メソッドとパスの組み合わせは重複できません。

ルート宣言に不備があると、起動エラーにポータルのパッケージ名が表示されます。API ドキュメントには `/api/portals/inventory/…` のようにフルパスが載ります。API のパスはポータルキーに連動するので、公開後はキーを維持してください。

`/api/portals` はマルチポータル専用で、他のプラグインは配下に API を登録できません。マルチポータル自体の API は `/api/portalCenter` 配下にあります。

### アクセスのチェックとエラー

ポータル API にリクエストを渡す前に、次の順序で確認します。

| 順序 | 条件 | 満たさない場合 |
| --- | --- | --- |
| 1 | ログイン済み、または API キーで認証済み | `401`、`PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | ポータルが存在し、インストール済み | `404`、`PORTAL_NOT_AVAILABLE` |
| 3 | ポータルへのアクセス権があり、スコープ付き API キーなら対象ポータルを含む | `403`、`PORTAL_ACCESS_DENIED` |
| 4 | ポータルが有効でホストポリシーがアクセスを許可 | `403`、`PORTAL_ACCESS_DENIED` |

これらのエラーの `domain` はすべて `portalCenter` です。有効状態とホストポリシーは[マルチポータルサービスのメソッド](reference.md#マルチポータルサービスのメソッド)を参照してください。未定義の API は `404` と `ROUTE_NOT_FOUND` を返します。ページ権限はこのチェックに使いません。

チェック通過後も、API は業務操作の権限（上の例の `c.var.authz.require(readMaterials)`）とデータ範囲を確認します。ポータルへのアクセス権だけで業務操作は許可されません。

ポータル固有のエラーは `domain` を `portalCenter` にし、`INVENTORY_MATERIAL_NOT_FOUND` のように他のポータルやプラグインと重複しない理由コードを使います。他のプラグインから伝播したエラーは元のドメインと理由コードを保持します。

`/api/portals/<key>` 配下にないポータル専用 API では、`requirePortalAccess(context, portalId)` を呼んでアクセス権とインストール状態を確認してください。

### 業務操作をマルチポータルタブに表示する

業務リソースと操作は通常どおり `authz.resourceTypes.add` で登録します。**ロールと権限 → マルチポータル**の対象グループ内でページ権限の下に表示するには、サーバーとクライアントに次を追加します。

```ts
// サーバー：サービスプロバイダーの boot() 内
app.container
  .resolve(portalCenterServiceToken)
  .placeActions(manifest, [{ type: 'warehouse', id: 'warehouse.outbound' }]);
```

```ts
// client/plugin.ts
import { placePortalActions } from '@nocobase/app-plugin-multi-portal/client/routes';

serviceProviders: [
  placePortalActions(manifest, [{ type: 'warehouse', id: 'warehouse.outbound' }]),
],
```

ポータルへのアクセスを無効にすると、これらの操作も編集できなくなります。`{ type: 'warehouse', id: '*' }` のようにリソース全体への権限がある場合、対応する操作は選択済みとなり、付与元が表示されます。ここでは読み取り専用なので、付与元で変更してください。

このタブに配置したリソースは `authz.ui.place` でメインワークスペースに重ねて配置しないでください。ポータルやリソースが未登録の場合や、同じポータルに同一リソースを重複配置した場合は起動時にエラーになります。

## ページから API を呼び出す

ページで使う `usePortalApi()` は `useApiClient()` と同じ `request` と `stream` を提供します。パスは `/api/portals/<key>` からの相対指定で、`'materials'` と `'/materials'` はいずれも `/api/portals/inventory/materials` を呼び出します。データ取得には TanStack Query を直接使います。

```tsx
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';

interface Material {
  readonly sku: string;
  readonly name: string;
  readonly unit: string;
}

export default function MaterialsPage(): ReactElement {
  const api = usePortalApi();
  const materials = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: readonly Material[] }>({ path: 'materials', signal }),
  });
  return (
    <section className='p-6'>
      {materials.error ? (
        <p role='alert' className='text-sm text-destructive'>{materials.error.message}</p>
      ) : null}
      <ul className='divide-y rounded-xl border'>
        {materials.data?.data.map((item) => (
          <li key={item.sku} className='flex justify-between gap-4 p-4'>
            <span className='font-medium'>{item.name}</span>
            <span className='text-sm text-muted-foreground'>{item.sku} · {item.unit}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

- **キャッシュキー**。`api.portalQueryKey(...)` は `['portal', <key>, <ユーザー ID>, ...]` を生成します。ポータルやユーザーごとにキャッシュが分かれ、ポータルを離れると削除されます。
- **ポータル外からの呼び出し**。対象ポータルの `package.json` を `usePortalApi(manifest)` に渡します。
- **アクセス拒否**。セッション期限切れ、未インストール、アクセス権不足でマルチポータルが拒否した場合、`PortalLayout` が案内を表示します。権限変更、別タブでのインストール・アンインストール、または**再試行**の選択でページが再読み込みされます。他のプラグインから伝播した未認証エラーを含め、業務エラーはページ側で処理します。
- **リポジトリー操作**。`repository()` はエラーになります。テーブルの汎用操作は次の節を参照してください。

読み込み中、空の一覧、保存結果の表示も追加してください。ブラウザーからデータベースに直接接続しないでください。

## テーブルとデータベース接続

ポータルの `server/plugin.ts` には、アプリの `main` 接続を使う宣言が含まれています。

```ts
database: { connections: { main: {} } },
```

`main` はアプリで設定した接続名です。`{}` は規約どおり `database/main/migrations` と `database/main/seeds` を使う指定で、データベースを新規作成するものではありません。接続先、認証情報、ドライバーはアプリ側で設定します。

- **テーブル定義**。`database/main/migrations/` にマイグレーションを追加して資材テーブルなどを作ります。同じ接続の他ポータルとテーブル名が重複しないようにします。インストール時に実行され、インストール済みの場合はアプリ起動時または `pnpm nocobase db apply` で追加分が実行されます。
- **初期データ**。動作に必要な固定データは新しい seed に記述し、デモデータは含めません。生成済みのインストール状態の seed や、実行済みのマイグレーションと seed は変更しないでください。
- **汎用 CRUD**。テーブルの汎用操作にはフレームワークの `defineRepositoryApiRoutes` を使います。パスは `/api/<table>/…` で、ポータルの接頭辞やアクセスチェックは含まず、テーブル権限で制御します。
- **追加の接続**。アプリで接続とドライバーを設定し、ポータルで同名の接続を宣言します。例えば `warehouse: {}` は `database/warehouse/` 配下のマイグレーションと seed を使います。[データベース接続](../../framework/database/connections.md)を参照してください。インストールには全接続のタスク成功が必要です。データベース間のトランザクションはないため、失敗したら原因を修正し、残った履歴を使って再試行します。

各テーブルの作成とマイグレーションは 1 つのポータルが担当します。他のポータルがデータを利用する場合は公開サービスや API を呼び、サーバーでの登録時に依存関係を宣言します。

```ts
register({
  ...portalFromPackage(manifest),
  defaultInstalled: false,
  dependencies: ['@nocobase/app-portal-inventory'],
});
```

依存元をインストールする前に在庫ポータルをインストールします。依存元がインストール済みの間は在庫ポータルをアンインストールできません。依存関係はインストール順序を定めるもので、データへのアクセス権は別途必要です。

共通の実装方法は[データベースとマイグレーション](../../extension-development/database-and-migrations.md)、[サーバー API](../../extension-development/server-apis.md)、[認証・権限・データ範囲](../../developing-apps/authentication-and-permissions.md)を参照してください。

## 検証と配布

アプリのルートでポータルのチェックとアプリのビルドを実行します。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm openapi:check
pnpm build
```

生成済みの `tests/server/routes.test.ts` は、サンプル API について未ログインの 401、未インストールの 404、アクセス権なしの 403、許可時の 200 と、`findUndeclaredApiRoutes()` が空であることを確認します。新しい API にも同様のテストと、業務操作の権限不足で拒否されるケースを追加してください。

実際のアプリでも次の点を確認します。

- マイポータルと切り替えメニューから入り、メニュー、URL の直接入力、再読み込みでアクセスの結果が一致すること。
- 一部ページを許可したアカウント、ポータルのみ許可してページを許可していないアカウント、ポータルを許可していないアカウントでページと API を確認すること。非表示のメニューだけで判断せず、API 自体の権限も検証します。
- デスクトップ幅とモバイル幅でナビゲーション、切り替えメニュー、ヘッダーボタンを確認すること。

ポータルはアプリと一緒に配布します。デプロイアーカイブが必要なら `pnpm build --tar` を実行し、[アプリのバージョンをリリースする](../../deployment/publish-app-release.md)に従ってください。
