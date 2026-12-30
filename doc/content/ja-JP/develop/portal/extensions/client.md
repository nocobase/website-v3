---
title: クライアント拡張
metaDescription: defineClientPlugin を中心に NocoBase 3 ポータルのクライアント入口を構成し、definePortalRoutes によるページとナビゲーション宣言、PortalLayout のカスタマイズ、usePortalApi() によるキャッシュ分離と統一アクセスエラー復帰、ポータルページ規約を解説します。
---

ポータルは独立したルート `/portals/<key>` に `layout: 'none'` でマウントされるため、ホストアプリのサイドバーやヘッダーは表示されません。クライアント側では `client/plugin.ts` で入口を登録し、`client/routes.ts` で `definePortalRoutes` を用いてページ、ナビゲーション、ページ権限を一元宣言し、`client/layout.tsx` で `PortalLayout` を組み立て、各ページから `usePortalApi()` でポータル API を呼び出します。パッケージ構成は[ポータル構造](../start/portal-structure.md)、共通クライアントプラグイン仕様は[クライアント拡張](../../plugins/extensions/client.md)、サーバー API と認可モデルは[サーバー拡張](server.md)と[権限と境界](../permissions-and-isolation.md)を参照してください。

## ポータルのクライアント入口

`client/plugin.ts` で標準の `defineClientPlugin` を用いてクライアントプラグインファクトリを定義し、`client/index.ts` から既定エクスポートします。

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` は `package.json` の `name` と一致させ、翻訳名前空間およびグローバルルートプレフィックスとして使用します。
- `locales` と `routes` に加え、`serviceProviders`、`reactProviders`、クライアント設定ヘルパー、翻訳リソースなど標準クライアントプラグインの拡張スロットをそのまま再利用できます（詳細は[クライアント拡張](../../plugins/extensions/client.md)、[設定拡張](configuration.md)、[多言語拡張](i18n.md)を参照）。ポータル内の業務ページは常に `definePortalRoutes` で登録し、ホストアプリのメインサイドバーには混在させません。
- ホストアプリの `client/plugins.ts` では、すべてのポータルパッケージを必ず `@nocobase/app-plugin-multi-portal/client` の**後ろ**に登録し、マルチポータルのコンテキストとタブ間同期プロバイダーが先に初期化されるようにします。

## `definePortalRoutes` によるポータルルートとナビゲーションの宣言

### ルートシグネチャと完全な例

`@nocobase/app-plugin-multi-portal/client/routes` から `definePortalRoutes` をインポートし（`pageAccess`、`actionAccess`、`portalAccess`、`portalAllPagesAccess`、`portalSurface` も同サブパスから再エクスポートされています）、`definePortalRoutes({ manifest, layout?, routes })` を呼び出します。

- `manifest`：ポータルパッケージの `package.json`。ポータル ID、入口パス `/portals/<key>`、翻訳名前空間、表示メタデータを解決します。
- `layout`（任意）：ポータル独自レイアウトの遅延ローダー `() => import('./layout.js')`。省略すると既定のサイドバー付き `PortalLayout` が使われます。
- `routes`：ポータル内のページルート定義配列。

`definePortalRoutes` は `/portals/<key>` にログイン必須のルート（`name: 'portal'`、`auth: 'required'`、`layout: 'none'`、ルート自身は `authz: 'skip'`）を自動登録し、`PortalGate` でラップします。`PortalGate` は認証状態、インストールと有効状態、ポータル総スイッチ、閲覧可能なページが 1 つ以上あるかを検証してからレイアウトと子ルートを描画します。

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // ポータルホームページ（/portals/inventory）
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // authz を省略すると親ルートの pageAccess('materials') を継承
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // アクション系子ページは業務操作権限を再利用し、余分なページチェックボックスを増やさない
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // 任意パラメータは /portals/inventory/stock/:warehouse と /portals/inventory/stock に展開され、ナビゲーションは静的 URL を指す
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // stock と同じ pageAccess('stock') を共有し、ロールエディタでは 1 つのチェックボックスに統合される
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // ポータルに入れる全メンバーに公開（ポータル総スイッチによる制御は引き続き有効）
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

ページ権限の展開ルール、ロールエディタでの表示、バックエンド業務操作との分離については[権限と境界](../permissions-and-isolation.md)を参照してください。

### 起動時のルート検証ルール

`definePortalRoutes` はルート登録時に以下の制約を検証し、違反があれば即座に例外を投げて起動を停止します。

| 検証項目 | ルール |
| --- | --- |
| **ルート名の一意性** | ポータル内で `name` は一意かつ `/^[a-z0-9][a-z0-9._-]*$/i` に一致する必要があります。`'portal'`（`PORTAL_ROOT_ROUTE`）はルート用に予約されています。 |
| **ホームページは 1 つかつ子なし** | トップレベルの `path: ''` は最大 1 件までで、`children` を持てません（子ページは独立した相対パスで定義します）。 |
| **相対パスのみ許可** | `path` は `/portals/<key>`（子ルートは親ルート）からの相対パスで記述します。先頭の `/`、ディレクトリトラバーサル（`.`、`..`、`%2e`）、バックスラッシュ `\`、クエリ `?`（任意パラメータ `:param?` を除く）、ハッシュ `#`、ワイルドカード `*` は禁止です。 |
| **管理対象および廃止フィールドの禁止** | `definePortalRoutes` が制御する `auth`、`layout`、`parent`、`components` は指定できません。廃止された旧フィールド `access` と `group` もエラーとなります（代わりに `authz: pageAccess('<key>')` を使用します）。 |
| **ナビゲーションには静的 URL が必須** | `navigation` を指定するルートは、パラメータなしの静的 URL 形式を 1 つ以上持つ必要があります。任意パラメータ付きルート（例：`stock/:warehouse?`）は複数バリアントへ展開され、静的 URL がナビゲーションに登録されます。 |

### ナビゲーション生成と入口の遷移ルール

ポータルページはホストアプリのメインメニューには表示されず、対象ポータルのレイアウト内にのみ描画されます。

- **ナビゲーションの自動構築**：`navigation: { title, icon, order? }` を宣言したルートは兄弟間で `order` 順に並べられ、ポータルの翻訳名前空間でタイトルを解決してサイドバーまたは上部ナビゲーションを生成します。任意パラメータ付きルートは静的 URL へのリンクを 1 件だけ生成します。
- **権限に応じた自動非表示**：`PortalLayout` は各リンクの祖先ルートを含めた権限チェックを評価し、ユーザーがアクセスできないリンクを自動的に非表示にします（`sidebar` や `topNav` で独自に指定した項目も同様にフィルタリングされます）。
- **入口の遷移先解決**：メンバーが **マイポータル**（`/portals`）または `<PortalSwitcher />` からポータルを開く際、`useMyPortals()` は次の優先順位で遷移先を決定します。
  1. ホームページ（`/portals/<key>`）の閲覧権限があればホームページを開きます。
  2. ホームページが開けない場合、閲覧権限のある最初の静的ページ（必須パラメータを含まないページ）を開きます。
  3. 閲覧可能なページがすべてパラメータ付き（`:id` など）の場合、`/portals/<key>` を開き、`PortalOutlet` がレコードリンクからの遷移を案内するガイド画面（`landing: true`）を表示します。

> [!NOTE]
> `authz: 'skip'` のページだけでは、ポータルは **マイポータル** 一覧に表示されません。ポータル総スイッチに加えて、`skip` 以外の権限チェックを通過するページが少なくとも 1 つ必要です。

## `PortalLayout` によるポータルフレームのカスタマイズ

### `PortalLayout` のプロパティ

`client/layout.tsx` で `@nocobase/app-plugin-multi-portal/client/layout` から `PortalLayout` と関連コンポーネントをインポートし、プロパティでフレーム構成を調整します。

| プロパティ | 型 | 用途 |
| --- | --- | --- |
| `logo` | `ReactNode` | サイドバー上部またはヘッダー先頭に表示するブランド要素。サイドバー折りたたみ時は先頭 `32px` のみ表示されるため、シンボルマークを先頭に配置します。 |
| `navigation` | `'sidebar' \| 'top'` | ルートの `navigation` から生成したリンクの配置場所（既定 `'sidebar'`、`'top'` でヘッダー表示）。`sidebar` または `topNav` を明示指定した場合は無視されます。 |
| `sidebar` | `readonly PortalNavItem[]` | 自動生成の代わりに表示するサイドバー項目。`{ path, title, icon?, end? }` 形式で、`title` は翻訳済みテキスト、`end` は完全一致指定です。ルート権限によるフィルタリングは引き続き適用されます。 |
| `topNav` | `readonly PortalNavItem[]` | サイドバーなしのヘッダー上部ナビゲーション項目。モバイル幅ではドロワーへ移動します。 |
| `switcher` | `ReactNode` | 通常 `<PortalSwitcher />` を指定し、サイドバーのロゴ下または上部ナビ時のヘッダーに配置します。単一ポータル用途では省略可能です。 |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | ホストアプリのヘッダーアクション表示制御。既定は `true`（すべて表示）、アクション ID の `include` や `exclude` で絞り込み、`false` で非表示にします。アプリの `headerActionOverrides` とページ権限に従います。 |
| `userMenu` | `ReactNode \| false` | ヘッダー右端のアカウントメニュー。既定は `<PortalUserMenu />`、独自ノードへの差し替えまたは `false` による非表示が可能です。 |
| `children` | `ReactNode` | メインコンテンツ領域の上書き（既定は `<PortalOutlet />`）。全ページ共通のコンテナを当てたい場合は `<PortalOutlet />` をラップします。 |

### 組み込みのレスポンシブ機能とランタイム動作

`PortalLayout` と `PortalGate` には次の機能が標準で組み込まれています。

- **デスクトップの折りたたみサイドバー**：展開（`w-64`）とアイコン表示（`w-16`）を切り替えられ、状態はポータル ID ごとに `localStorage`（キー `nocobase:portal-sidebar:collapsed:<portalId>`）へ保存されタブ間で同期されます。
- **モバイルドロワー（`<= 767px`）**：スマートフォン幅ではサイドバー型と上部ナビ型のどちらもロゴ、スイッチャー、ナビゲーションを左ドロワーに格納し、画面遷移後に自動で閉じます。
- **モバイルのヘッダーアクション集約**：スマートフォン幅で表示中のヘッダーアクションが 2 件を超えると、超過分は「その他」ポップオーバーに収まり、アカウントメニューが常に右端に残ります。
- **ホスト側ランタイム連携**：`AppLayoutProviders` と `PageBreadcrumbProvider` でラップし、`<main>` の横に `<AppAsideOutlet />` を配置しているため、アプリ内 Agent パネルなどのサイドパネルをポータル内でもそのまま開けます。ヘッダーアクションは `useHeaderActions` 経由で読み込まれ、`headerActionOverrides` がそのまま効きます。
- **翻訳名前空間の自動適用と言語同期**：`PortalGate` と `PortalLayout` が `<NamespaceScope ns={context.portal.namespace}>` を自動適用するため、`client/layout.tsx` や各ポータルページで `useTranslation()` を引数なしで呼ぶだけでポータル自身の名前空間を参照できます（詳細は[多言語拡張](i18n.md)を参照）。`useSyncServerLocale()` によるサーバー側ロケール同期も自動で行われます。
- **統一アクセスエラー画面**：セッション切れ、権限拒否、ポータル無効化や未インストール、アクセス可能ページなしの場合は `PortalGate` が全画面の `PortalNotice`（再ログイン、再試行、マイポータルへ戻る導線付き）を表示します。権限のない子ページやホームページではレイアウト内に拒否メッセージを表示します。

### よくあるレイアウト例

共有ヘッダーアクションやスイッチャーを省いた、外部顧客向けの上部ナビゲーション型ポータル：

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

`<PortalOutlet />` をラップしてポータル内すべてのページを中央揃えかつ最大幅制限する構成：

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

特定の 1 ページだけ幅を制限したい場合は、レイアウトではなく該当ページコンポーネント内でラップします。

### レイアウトとポータルの補助エクスポート

`PortalLayout` と `PortalOutlet` のほか、マルチポータルプラグインは次のコンポーネントとフックを提供します。

| エクスポート | インポートパス | 用途 |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page`（`/client/layout` からも再エクスポート） | `PageContainer` と `PageHeader` から成る最小ページシェル。ポータルのメタデータまたは翻訳名前空間からタイトルと説明を自動表示します。 |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | ポータル内では `{ portal, routes, Index?, landing? }`、ポータル外では `null` を返します。 |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | 現在のロケールに応じた `{ title, description }` をパッケージメタデータまたは名前空間から解決します。 |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | カスタムスイッチャーや入口一覧向けに `{ portals, status, retry }` を返します（`status` は `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`）。 |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | `PortalLayout` のサイドバー、ドロワー、ヘッダースイッチャー枠内で `{ collapsed, mobile, closeNavigation }` を返します（枠外では `null`）。 |
| `MyPortals`、`PortalCard`、`PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | `/portals` のマイポータル画面、各ポータルカード、カラー付きアイコン（`size?: 'xs' \| 'sm' \| 'md'`）を描画します。 |
| `PortalHeaderActions`、`PortalUserMenu`、`PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | ヘッダーアクション群、アカウントメニュー、ポータルスイッチャーの再利用可能コンポーネントです。 |

## `usePortalApi()` によるポータル API の呼び出し

### TanStack Query での呼び出しとキャッシュ分離

`@nocobase/app-plugin-multi-portal/client/layout` から `usePortalApi()` をインポートし、TanStack Query の `useQuery` や `useMutation` と組み合わせて呼び出します（一般的なフロントエンド通信規約は[API リクエスト](../../app/client/api-requests.md)を参照）。

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

主な仕様は次のとおりです。

- **ポータル内は引数なし、外部は `manifest` を明示**：ポータルの `Layout` およびページ内では `usePortalApi()` をそのまま呼ぶだけで現在のポータルに紐づきます。ポータル外（メインアプリのカードなど）から呼ぶ場合は `usePortalApi(manifest)` のように対象ポータルの `package.json` を渡します（未指定でポータル外から呼ぶと例外が発生します）。
- **相対パスの自動解決**：`api.request({ path })` と `api.stream({ path })` は `/api/portals/<key>` からの相対パスを受け取り、`'materials'` も `'/materials'` も `/api/portals/<key>/materials` として送信されます。
- **ポータルとユーザー別のキャッシュ分離および一括クリーンアップ**：`api.portalQueryKey(...parts)` は `['portal', key, userId, ...parts]` を返すため、異なるポータルや異なるログインユーザー同士でキャッシュが混ざりません。また同一ポータルの全クエリが `['portal', key]` プレフィックスを共有するため、アクセス失敗、無効化、アンインストール、アンマウントクリーンアップ時にポータル単位で一括無効化や削除ができます。
- **`usePortalApi().repository()` が例外を送出する理由**：汎用コレクション CRUD（`/api/<collection>/...`）は `/api/portals/<key>` 配下にディスパッチされないため、`usePortalApi().repository(...)` を呼ぶと意図的にエラーになります。コレクション権限で保護された汎用エンドポイントには `useApiClient().repository(name)` を使用してください（[リポジトリ](../../app/database/repositories.md)および[サーバー拡張](server.md)を参照）。

### アクセス失敗の検知とリカバリ

ディスパッチャ由来のポータル全体エラーと業務エラーを判別するため、`@nocobase/app-plugin-multi-portal/client/layout` から次の 2 つのヘルパーが提供されています。

- `portalAccessFailureKind(error)`：`error` が `ApiClientError` かつ `domain === 'portalCenter'` であり、ディスパッチャの 3 種の予約レスポンスに一致する場合のみ種別を返し、それ以外は `undefined` を返します。
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)`：`portalAccessFailureKind(error) !== undefined` を判定する型ガードです。

ポータル内で現在のポータルに対する `usePortalApi()`（`request` または `stream`）がこれら 3 種に該当するエラーを返すと、`PortalGate` が `PortalLayout` を閉じて全画面の統一通知（`PortalNotice`）へ切り替え、`['portals']` と当該ポータルのクエリキャッシュを無効化します（呼び出し元の Promise もそのまま reject されます）。次のいずれかが起きると画面は自動解除され、ブラウザーをリロードせずに再マウントおよび再取得されます。

1. ユーザーの認可リビジョンが更新された（管理者が権限を復元した場合など）。
2. 別タブでポータルのインストール、有効化、アンインストールが行われた（`BroadcastChannel` で同期）。
3. ユーザーが通知画面の **再試行** ボタンを押した。

その他のエラー（`400` 入力エラー、個別業務アクションの `403`、`INVENTORY_MATERIAL_NOT_FOUND` などの業務エラー、他プラグインから透過した `401` など）は全体通知に奪われず、各ページ側で `useToaster()` や画面内フィードバックとして処理します。

## ポータルページの実装規約

ポータル内の画面自体は通常のアプリページと同じ shadcn/ui コンポーネント規約に従います（[コンポーネントと UI 規約](../../app/client/components.md)および[プラグインの多言語対応](../../plugins/extensions/i18n.md)を参照）。ただし、コンポーネント参照、一覧クエリの引き継ぎ、URL 組み立てにはポータル固有の注意点があります。

### パッケージ内のコンポーネント参照とスタイリング

- **コンポーネントはポータルパッケージ自身が所有する**：`#components/*`、`#hooks/*`、`#lib/*` はホストアプリではなく、ポータル自身の `package.json#imports`（および公開用の `publishConfig.imports`）経由でポータルの `client/` 配下に解決されます。`#components/data-table` のようなディレクトリ参照には完全一致のエントリが必要です。
- **ホストの非公開シェルやルーティングを直接参照しない**：ホストアプリのプライベートレイアウトや `client/routing/` 配下（`back-button.tsx`、`breadcrumbs.tsx` など）はインポートやコピーをしません。共有クライアントライブラリは `peerDependencies` に宣言します。
- **テーマトークンと Tailwind スキャン**：ホストのテーマトークン（`bg-background`、`text-foreground`、`border-border`、`bg-sidebar` など）と標準ユーティリティを優先して使用します。ポータル固有のユーティリティクラスを追加する場合は、アプリの Tailwind スキャン対象に `packages/app-portal-*` が含まれていることを確認してください。

### 一覧のクエリパラメータ保持と戻りリンク

ポータルはホストアプリ側の `useRouteSearches()` や `useAncestorSearch()` 履歴ストアを持たず、一覧の検索、絞り込み、ソート、ページング状態は URL の `location.search` として引き継ぎます。

- **すべての画面遷移リンクで `location.search` を引き継ぐ**：一覧から詳細、ドロワー、編集、印刷画面へのリンク、子画面同士のリンク、一覧へ戻るリンクはすべて文字列パスではなく `{ pathname, search: location.search }` 形式で指定します。
- **子画面に戻りリンクを明示する**：`PortalLayout` のヘッダーは `usePageBreadcrumb` ではなく、一致したルート枝の最内層タイトル（`breadcrumb.title ?? navigation.title`）を表示します。詳細、編集、印刷ページでは `PageHeader` の上に明示的な戻りリンクを配置してください。

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

戻り先の論理的な親ページが親ルートと異なる場合（例：独立した印刷ルートから詳細ルートへ戻る場合）は、`'..'` の代わりにポータルの絶対パスを指定し、同じく `search` を引き継ぎます。

### ポータル内の絶対リンクとファイルダウンロード URL

- **ポータル内の絶対ルートリンク**：`/main` やデプロイのベースパスをハードコードせず、`usePortal()?.portal.entry` を先頭に付けて組み立てます。

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // 例：'/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **ファイルダウンロードや直接参照 URL**：`usePortalApi()` を通らないブラウザー直リンク（添付ファイルダウンロードなど）は `resolveAppUrl` で `api${entry}/...` を組み立て、任意のベースパス配下でも正しく解決されるようにします。

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## 関連ドキュメント

- ポータル業務 API、ドメインサービス、ポータル間依存関係：[サーバー拡張](server.md)
- ポータル 12 言語リソーススコープと翻訳整合性検証：[多言語拡張](i18n.md)
- ポータルアクセス制御、ロール設定、データ分離境界：[権限と境界](../permissions-and-isolation.md)
- ホストアプリ共通の shadcn コンポーネント規約と UI Library：[フロントエンドコンポーネント](../../app/client/components.md)
