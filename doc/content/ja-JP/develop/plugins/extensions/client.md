---
title: クライアント拡張
metaDescription: defineClientPlugin を中心に NocoBase 3 プラグインのクライアント入口を構成し、3 系統ルート、ワークスペース専用サイドバー、ヘッダーアクション、ユーザーメニュー、レイアウト拡張、ルート上書き、プロバイダー、イジェクト可能画面の規約を解説します。
---

プラグインのブラウザー機能は `./client` エントリーから **`defineClientPlugin()`** ファクトリ関数として公開し、ホストアプリの `client/plugins.ts` から任意のオプション付きで呼び出します。基本的なルート・コンポーネント・コンテナ仕様は[ページとメニュー](../../app/client/pages-and-menus.md)および[クライアントサービスとコンテナ](../../app/client/services-and-container.md)を参照し、本ページでは **`defineClientPlugin()` の全スロットとプラグイン固有の契約**を解説します。

## `defineClientPlugin` 入口と提供スロット一覧

`defineServerPlugin()` と異なり、`defineClientPlugin<TOptions>()` は**登録ファクトリ関数** `AppClientPluginFactory<TOptions>` を返します。ほとんどのスロットは静的値または `(options) => ...` 関数の両方を受け付けます。

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| フィールド | `(options) =>` 対応 | 役割 |
| --- | --- | --- |
| `packageName` | いいえ | `package.json#name` と一致するスコープ付きパッケージ名（既定翻訳名前空間・グローバルルート ID `<packageName>:<name>`） |
| `routes` | はい | `defineAppRoutes()`・`defineSystemSettingsRoutes()`・`definePersonalSettingsRoutes()` によるルート定義 |
| `serviceProviders` | はい | `(app, { packageName, source, options })` を受け取るクライアント `ServiceProvider` コンストラクター配列 |
| `reactProviders` | はい | `root` / `application` 層の React Provider（`before` / `after` 順序制御に対応） |
| `locales` | いいえ | クライアント 12 言語の遅延読み込みマニフェスト。[多言語拡張](i18n.md)参照 |
| `headerActions` | はい | ヘッダー右上（アカウントメニューの左）に配置するアクションボタン |
| `userMenuItems` | はい | サインイン済みアカウントドロップダウンの項目（独立ダイアログ用 `overlay` 対応） |
| `layoutExtensions` | はい | サインイン後レイアウト全体を包む `provider` と本文右横の `aside` パネル（常駐アシスタント等） |
| `routeComponentOverrides` | はい | パス・認証・認可・メニュー・子ルートを保ったまま既存ルートの画面コンポーネントを差し替え |

> [!NOTE]
> `defineClientPlugin()` にクライアント用の `config` 項目はありません。UI 既定値はホストの `client/config/` が所有し、サーバー公開値は `app.config.public.get()` から読み取ります（[設定拡張](configuration.md)）。起動時に静的登録される Provider・ヘッダーアクション・レイアウト拡張は全ページで読み込まれるため、ラッパーは軽量に保ち重い画面は `React.lazy()` で遅延読み込みしてください。

## ルート提供：業務画面・システム設定・個人設定

### 3 系統の登録関数と `disabled` フラグ

`client/routes.ts` は配列で 3 領域を同時にエクスポートできます。

| ヘルパー関数 | マウント先 | 既定権限と用途 |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | アプリルート | 業務画面・モジュールワークスペース。`auth` と `authz`（例：`pageAccess('orders')`）を明示 |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | 管理設定。`parent: SYSTEM_SETTINGS_CATEGORIES.<cat>`（`account`・`ai`・`messages`・`automation`・`data`・`application`・`system`・`other`）で分類。`authz` 省略時は無制限管理者のみ |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | 個人セルフサービス画面（設定・個人キー）。`parent: PERSONAL_SETTINGS_CATEGORIES.<cat>`（`account` / `integrations`）で分類。既定で全サインインユーザー許可 |

プラグインオプションで標準ページを無効化できるようにする場合（例：`agents({ chatRoutes: false })`）は、配列から削るのではなく `{ disabled: true }` を渡します。これによりパスをアプリへ開放しつつ、対象ルート ID を参照する上書きやヘッダーボタンがエラーにならず自動的に無効化されます。

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // /settings/help として登録
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### パッケージ横断マウント・独立サイドバー・バッジ

- **パッケージ横断マウント（`parent`）**：`defineAppRoutes()` のルート項目に `parent: '<packageName>:<groupName>'` を指定すると他プラグインのナビゲーショングループ配下へ接続できます（翻訳名前空間は提供プラグイン側を維持）。特定アプリのみ表示したい入口には `navigation.visibility: 'optional'` を指定します。
- **ワークスペース独立サイドバー（`route.sidebar`）**：`defineAppRoutes()` 配下の `auth: 'required'` かつシェル付きルートのみ指定可能（ネスト不可・設定画面不可）。`primaryAction`・`footerItems`・遅延読み込み `contentLoader` に対応し、ページ側では `useRouteSidebarActive()` で有効状態を確認します。
- **ナビゲーションバッジ（`navigation.badge`）**：`{ count, tone?: 'default' | 'attention' }` または `undefined` を返す React Hook を渡します（`0` で非表示）。レンダリングごとの直接リクエストは避け、リアルタイム無効化やクエリキャッシュから参照してください。

## ヘッダーアクション・ユーザーメニュー・レイアウト拡張

### `headerActions` と `userMenuItems`

`name` はホストが非表示化・差し替えに使う安定契約のため、アプリと全プラグイン間で一意にしてください。

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // モバイルでもアカウントメニュー左に維持
    auth: 'required',           // 既定は 'required'。未サインインヘッダーに出す場合は 'optional'
    routeId: '@nocobase/app-plugin-notification:inbox', // 対象ルート除外・権限なし時は自動非表示
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // ドロップダウン外へ描画されるため、メニューが閉じてもダイアログが維持される
    overlay: SwitchWorkspaceDialog,
  },
]);
```

別の任意プラグイン画面へリンクする場合は `routeId` を固定せず、コンポーネント内で `useHasRoute('<packageName>:<routeName>')` を確認して描画します。

### `layoutExtensions` と `routeComponentOverrides`

- **`layoutExtensions`**：サインイン済みシェルを包む `provider` や本文右側の常駐 `aside` パネル（AI アシスタントドロワー等）を一意な `name` で登録します。
- **`routeComponentOverrides`**：商用拡張や組み合わせプラグインで既存画面を差し替えます（パス・認証・認可・子ルートは維持）。元ルートの表示形式（ダイアログ・ドロワー・子ページ等）を引き継ぐ場合は **`presentation: 'inherit'`** を必ず明示してください（省略時は継承されません）。

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## クライアント ServiceProvider・React Provider・コンポーネント公開

### `options` によるサービスと React コンテキスト制御

- **クライアント `ServiceProvider`**：コンストラクターは `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)` を受け取り、`context.options` に応じて `register()`・`boot()`・`shutdown()` でクライアントサービス Token を管理します。
- **`reactProviders`**：`name`・`component`・`layer`（`'root'` / `'application'`）および任意の `before` / `after` を宣言します。サービス状態の変化は自動再描画しないため、購読 Hook または Context で橋渡しします。

### プラグイン UI コンポーネント所有権とイジェクト可能画面

- **コンポーネント所有権と `#imports`**：プラグインへ導入した shadcn / NocoBase UI Library プリミティブはプラグインの `client/components/` に帰属し、`package.json#imports` と `publishConfig.imports`（`#components/*`・`#hooks/*`・`#lib/*`）で解決します。実行時クライアント依存（`react`・`react-router`・`@base-ui/react`・`cn`・`lucide-react` 等）は `peerDependencies` へ配置します。
- **イジェクト可能画面（`nocobase.ejectable.client`）**：`nocobase plugin eject` 対象ページは純粋な構成コンポーネントに保ち、相対インポート（`./`・`../`）を禁止し、独自テキストを描画するページでは必ず `useTranslation('<packageName>')` を明示します（[ソースコードカスタマイズ](../delivery/source-customization.md)）。

## 検証とテスト

`@nocobase/app-testing/client`（`renderWithApp`・`answerApi`）で実プラグイン登録・ルート遷移・権限による非表示・言語切替を検証します（[プラグインテスト](../delivery/testing.md)）。

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## 関連ドキュメント

- アプリ側のクライアント基礎：[ページとメニュー](../../app/client/pages-and-menus.md)、[クライアント › サービスとコンテナ](../../app/client/services-and-container.md)、[フロントエンドコンポーネント](../../app/client/components.md)
- プラグインの他拡張：[サーバー拡張](server.md)、[設定拡張](configuration.md)、[多言語拡張](i18n.md)
- イジェクトと全体構成：[ソースコードカスタマイズ](../delivery/source-customization.md)、[プラグイン構成](../start/plugin-structure.md)
