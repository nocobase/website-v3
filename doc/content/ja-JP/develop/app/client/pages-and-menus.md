---
title: ページとメニュー
metaDescription: "NocoBase 3 クライアントで defineAppRoutes、システム／個人設定ルート、defaultChild、自動 DiscardScope 付きルートオーバーレイ、ワークスペースサイドバー、宣言的メニュー構成、個人設定ダイアログモード、プラグインイジェクト上書きを解説します。"
---

NocoBase 3 クライアントでは、宣言的なルート定義で URL・遅延読み込みコンポーネント・表示コンテナ・認証と認可・ワークスペースサイドバー・パンくずリストを記述し、メニューのグループ化や並び順は専用の設定ファイルで分離管理します。

## ルート宣言と 3 つの領域

### defineAppRoutes、システム設定、個人設定ルート

`@nocobase/app-client/plugins`（および `@nocobase/app-client`）は 3 種類の領域ヘルパーを提供します。

| ヘルパー | マウント接頭辞 | 対象領域と組み込みカテゴリー |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | `/` | メインワークスペース。`options` で `{ layout?: 'none' | 'fullWidth'; disabled?: boolean }` を指定可能 |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings`（`SYSTEM_SETTINGS_ROUTE_PATH`） | システム設定。`SYSTEM_SETTINGS_CATEGORIES`（`account`・既定サブメニューの `ai`・`messages`・`automation`・`data`・`application`・`system`・フォールバック `other`） |
| `definePersonalSettingsRoutes(routes, options?)` | `/me`（`PERSONAL_SETTINGS_ROUTE_PATH`） | 個人設定。`PERSONAL_SETTINGS_CATEGORIES`（フォールバック `account`・`integrations`。旧別名 `preferences`/`messages`/`other` は `account` へ集約） |

アプリのルートは `client/routes.ts` に記述し、`client/runtime.ts` へ接続します。

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### 既定の子ページと実行時の無効化・除外

- **組み込み `defaultChild`**：子ルートを持つページやパス付きグループに `defaultChild: '<childName>'` を指定すると、起動時に静的パスの子孫ページであることを検証したうえで `<Route index element={<Navigate replace to={route.defaultChild.path} />} />` を自動生成します。手動の `matchPath` / `<Navigate>` 実装は不要です。
- **無効化と除外**：ルート定義側で `{ disabled: true }` を渡せるほか、`client/runtime.ts` の `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })` で単位や領域ごと除外できます。
- **`client.systemSettings.enabled` の注意点**：静的 `config.yaml` で `client.systemSettings.enabled: false` とすると `AppRouter` がシステム設定ルートをマウントしなくなります（`/settings` は未検出）。`server/config/client.ts` では `writable` 未指定のため `nocobase config set` では変更できません。

## パスパラメーター、ネスト、表示方式

### 静的パス、動的パラメーター、クエリパラメーター

- 同一階層で静的パス（`orders/new`）と動的パラメーター（`orders/:id`）を共存できます。正規化パス重複やパラメーター名だけ異なる競合（`:id` と `:orderId`）は起動検証で拒否されます。
- 一覧の絞り込み・並び替え・ページングは [API リクエスト](api-requests.md) の `useListLocation` / `useTableUrlState` で URL クエリへ永続化します。任意ルートの有無判定には `useHasRoute(routeId)` を使用します。

### 親画面を覆う子ページ、ルートダイアログ、ルートドロワー

子ルートは `presentation`（`AppClientRoutePresentation`）で親画面に対する表示形式を指定します。

| `presentation.kind` | 動作と対応シェルコンポーネント |
| --- | --- |
| `'content'` | 親ルートの `<Outlet />` 内に通常描画 |
| `'child-page'` | 親ルート状態を保ったまま親のメイン領域を覆って表示（子側で `#components/route-child-page` の `<RouteChildPage>` を使用） |
| `'dialog'` | 親画面上にモーダルダイアログを表示（`presentation.title` 必須、任意で `namespace`。子側で `#components/route-overlay` の `<RouteDialog>` を使用） |
| `'drawer'` | 親画面右側からドロワーを表示（`presentation.title` 必須、任意で `namespace`。子側で `<RouteDrawer>` を使用） |

`@nocobase/app-client/route-containers` が `RouteOverlayContext`・`RouteOverlayHostContext`・`RouteChildPageHostContext` を共有しており、プラグインとアプリ双方のオーバーレイが同一ホストを利用します。

### 親ページへの復帰、自動 DiscardScope、離脱ガード

- **クエリを保って親へ戻る**：`#components/back-button` の `<BackButton>`（または `useAncestorSearch(pathname, publicKeys)`）を使うと、親一覧の検索条件やページ番号を維持したまま戻れます。
- **未保存変更の自動保護（`DiscardScope`）**：`<RouteDialog>`・`<RouteDrawer>`・`<RouteChildPage>` は **自動的に `DiscardScope` で子要素を包みます**。`#components/feedback-form` の `<FeedbackForm values={...} savedValues={...}>`（および必要に応じてオーバーレイの `dirty` プロパティ）を使うだけで、背景クリック・`Esc`・ブラウザー戻る・ページ遷移すべてに統一の破棄確認が働きます。**`RouteDialog` 内で二重に `AlertDialog` と `useNavigationGuard` を手書きしないでください。**
- **カスタム離脱ガード**：フォーム以外の用途で `useNavigationGuard(guard)` を使う場合、コールバックは `(attempt: NavigationAttempt) => boolean | Promise<boolean>` を受け取ります（`attempt` は `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }`）。モバイルの `useOverlayBackDismiss` による同一 URL オーバーレイ操作は自動的にページガードをバイパスします。

## 認証、権限、レイアウト制約

### auth リダイレクト、authz 継承、個人設定の既定ルール

- **ログイン後の自動復帰**：`auth` は `'required'`（既定）・`'guest'`・`'optional'` を取ります。未ログインで `auth: 'required'` の深リンクにアクセスすると `RequiredAuthentication` が `/login?redirect=<encodedPath>` へ遷移し、ログイン後に `GuestAuthentication` が検証済みアプリ内パスへ自動で戻します。
- **`authz` の単体・配列 OR・継承**：`'skip'`・`'unrestricted'`・単一チェック（`pageAccess` / `actionAccess`）・非空チェック配列（OR 条件）を受け付けます。子ルートで省略すると直近の親から継承します。
- **ルート直下の既定フォールバック**：
  - `defineAppRoutes` と `defineSystemSettingsRoutes` の `auth: 'required'` ルートページで `authz` を省略すると `'unrestricted'` になります（開発時に警告）。
  - **`definePersonalSettingsRoutes` の例外**：個人設定では `auth: 'required'` でも `authz` 省略時の既定値は **`'skip'`** です。
  - `auth: 'guest'` と `'optional'` は `'skip'` です。

### layout 制約、権限再検証時の下書き保持、読み込みリトライ

- **`layout` の許可ルール**：`'fullWidth'` または `'none'` は `auth: 'required'` でのみ有効です。`defineSystemSettingsRoutes()` は **`'fullWidth'` のみ許可**、`definePersonalSettingsRoutes()` は **`layout` 自体を禁止**、子孫ルートは祖先ページの `layout` を変更できません。
- **権限再検証時の下書き保護**：リアルタイム通知でマウント中ページの権限を再検証する間、`ClientRoute` は React 19 の `<Activity mode="hidden">` で画面を一時的に隠しつつ `useNavigationGuard` と `beforeunload` で誤離脱を防ぎます。権限が維持されれば入力中の下書きごと復元され、剥奪時のみアクセス拒否画面へ切り替わります。
- **2 段階の読み込みエラー復旧**：チャンク読み込み失敗時は最初に「再試行」ボタンを提示し、再試行も失敗した場合はブラウザーのモジュールマップキャッシュを回避する「ページを再読み込み」ボタンを追加表示します。

## メニュー構成、独立サイドバー、ヘッダー拡張

### アプリメニューと設定メニューの宣言的設定

`@nocobase/app-client/menu` のプリミティブ（`item`・`submenu`・`group`・`divider`・`hide`・`remaining`）を使い、`client/config/` でメニュー構成を管理します。

- `client/config/app-menu.ts`：メインメニュー（`appMenu`）とワークスペース別サイドバー（`sidebarMenus`）。
- `client/config/settings-menu.ts`：システム設定（`systemSettingsMenu`。非推奨の `defineSettingsCategories()` の後継）と個人設定（`personalSettingsMenu`）。
- `client/config/header-menu.ts`：ヘッダーアクション（`headerActionsMenu`）とユーザーメニュー（`userMenu`）。

これら 6 つの設定エクスポートはいずれも **静的配列** と **ビルダー関数 `(context) => entries`** の両方に対応します。開閉状態は `useMenuFolds` / `useSettingsFolds` がモバイルドロワーのアンマウントを跨いで保持し、選択中項目の祖先を自動展開します。

### ルート単位の独立ワークスペースサイドバーとアクションボタン

`defineAppRoutes()` では **ページだけでなく純グループにも `sidebar` を宣言できます**（`auth: 'required'`、`layout !== 'none'`、祖先に `sidebar` がないことが条件）。

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // routeId（素の名前 / <pkg>:<name> / app:<name>）またはその場実行の useAction を指定
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- 純グループに `sidebar` を付けると、メインメニュー上では 1 つの項目に畳まれ、クリック時に最初の閲覧可能な子ページへ遷移します。
- `sidebarMenus` の裸のキーは `source === 'application'` のアプリルートのみ一致し、プラグインのサイドバーには `<packageName>:<routeName>` を指定します。
- `useSidebarReturn` が領域遷移スタックを管理し、戻るボタンで直前のワークスペースへ復帰します。

### ヘッダーアクション、ユーザーメニュー、バッジ、レイアウト拡張

- **ヘッダーアクション（`defineHeaderActions` / `defineHeaderActionOverrides`）**：`name`・`order`・`placement?: 'auto' | 'beforeAccount'`・`component`・`auth?: 'required' | 'optional'`・`routeId?`・`badge?`・`visibility?: 'default' | 'optional'` を指定します。`< 768px` のモバイル幅では通常アクションを最大 2 件までインライン表示し（超過分は 1 件＋その他ポップオーバーに集約し、バッジ数を合算して緊急度 `danger > attention > default` を採用）、`beforeAccount` は常にインライン表示されます。
- **ユーザーメニュー項目（`defineUserMenuItems` / `defineUserMenuItemOverrides`）**：`component` は `{ closeMenu }` を受け取ります。メニュークリックでダイアログを開く場合は、メニュー閉鎖時にアンマウントされないよう `overlay?: ComponentType` に配置してください。
- **バッジ**：`AppLayout` はメイン・ワークスペース・設定メニューを `<ComposedNavigation>` と `<SettingsNavigation>` で描画します（`<NavigationMenu>` は下部の固定システム設定ボタン専用）。動的バッジは `<ComposedNavigation badges={...} />` または `navigation.badge` で渡し、**折りたたみサブメニュー内のページ項目にも `SubEntryBadge` が表示されます**。
- **レイアウト拡張（`defineLayoutExtensions`）**：プラグインは `{ name, provider?, aside? }` によりログイン後シェルへコンテキスト（`AppLayoutProviders`）や `<main>` 横の常駐サイドパネル（`AppAsideOutlet`）を追加できます。

### 個人設定ダイアログモードとパンくずリスト

- **個人設定ダイアログモード**：`config/config.yaml` で `client.personalSettings.openMode: 'dialog'`（既定 `'page'`）にすると、`usePersonalSettingsNavigation()` 経由の `/me/*` が背景ページをマウントしたままモーダルダイアログ（`?personalSettings=<subpath>`）で開き、背景ページの離脱ガードも発火しません。
- **動的パンくずリスト**：`Breadcrumbs` は祖先メニューページを自動収集し、設定エリアの先頭階層を補完しつつ権限のない祖先を除外します。注文番号などの動的項目を追加するには `usePageBreadcrumb(levels)` を呼びます（内部で `JSON.stringify` 比較を行うため JSON シリアライズ可能な値を渡してください）。

## パッケージ横断マウントとコンポーネント上書き

### parent マウント規則と設定グループ種別

- **`parent` の指定先**：純グループだけでなく **`children` を宣言したレイアウトページ** も親として指定できます。設定ルート定義で裸の `parent` を指定した場合は共有カテゴリー（未一致時は `'other'` / `'account'`）へマウントされます。
- **設定グループのメタデータ**：トップレベルカテゴリーには `category: true`（ルート専用、`submenu?: boolean` 可）を付け、配下の設定グループには必ず `kind: 'module' | 'submenu'` を指定します（`kind: 'module'` は `SettingsModulePage` により URL 同期タブとして描画され、`defaultOpen` をサポート）。

### プラグインイジェクト上書きと presentation 脱落の罠

プラグイン画面のカスタマイズには `pnpm nocobase plugin eject <plugin>` を使い、`client/overrides/index.ts`（`client/runtime.ts` の `applyClientRouteComponentOverrides` に接続済み）で管理します。

**重要な罠**：`applyClientRouteComponentOverrides()` はコンポーネント差し替え時、**既定で元ルートの `presentation` を取り除きます**。元のプラグインルートが `dialog`・`drawer`・`child-page` であった場合、上書き定義に **`presentation: 'inherit'`**（または明示的な `presentation` オブジェクト）を付けないと通常ページとしてインライン描画されてしまいます。

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // 元の dialog / drawer / child-page ホストを維持
  },
]);
```

## ルート設定リファレンス

| フィールド | 適用対象 | 既定値・ルール |
| --- | --- | --- |
| `name` | ページ / グループ | 必須・パッケージ内一意。パッケージ名と結合して `routeId` を構成 |
| `path` | ページ / パス付きグループ | 静的・相対・`:param` セグメント。同階層の競合はエラー |
| `componentLoader` | ページ | `() => import('./page.js')`。自動で `<NamespaceScope ns={route.packageName}>` を付与 |
| `defaultChild` | ページ / パス付きグループ | 静的パスの子孫ページ名。`index` リダイレクトを自動生成 |
| `auth` | ページ / グループ | `'required'`（既定）・`'guest'`・`'optional'`。子孫で変更不可 |
| `authz` | ページ / グループ | `'skip'`・`'unrestricted'`・単一チェック・非空 OR 配列。個人設定の既定は `'skip'` |
| `layout` | ページ / グループ | `'fullWidth' | 'none'`。`auth: 'required'` 必須。システム設定は `'fullWidth'` のみ、個人設定は禁止 |
| `presentation` | 子ページ | `{ kind: 'content' | 'child-page' | 'dialog' | 'drawer', title?, namespace? }` |
| `sidebar` | アプリページ / 純グループ | `true` または `{ primaryAction?, footerItems?, backLabel?, contentLoader? }`。入れ子不可 |
| `navigation` | ページ / グループ | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | パッケージ横断マウント | 対象グループまたはレイアウトページの `routeId`（設定領域の裸名は共有カテゴリー） |
| `category` / `kind` / `submenu` / `defaultOpen` | 設定領域の純グループ | トップカテゴリーは `category: true`、配下グループは `kind: 'module' | 'submenu'` 必須 |

## 関連ドキュメント

- shadcn 規約と NocoBase UI Library ブロックを使ったページ構築：[フロントエンドコンポーネント](components.md)
- ページの `auth` / `authz` ガード設定と UI での権限判定：[認証と認可](auth.md)
- ナビゲーションタイトル、パンくず、画面文言の多言語化：[多言語対応](i18n.md)
- 管理者や利用者向けの既定レイアウトとメニュー構成ガイド：[マニュアル › ページとメニュー](../../../manual/foundation/pages-and-menus.md)
