---
title: ページ、ルート、メニュー
metaDescription: NocoBase 3 プラグインから業務ページ、システム設定と個人設定ページ、ワークスペース専用サイドバー、メニューバッジ、イジェクト可能な Client ページを提供する方法を解説します。
---

プラグインは `client/routes.ts` の静的ルート宣言を通じてブラウザーページを提供し、同じ宣言からアプリのナビゲーションメニューやパンくずリストが生成されます。`client/plugin.ts` がルートをまとめ、アプリがプラグインの Client ファクトリーを登録すると読み込まれます。

このページでは、まず複数ビューを持つヘルプセンタープラグイン（Guide と FAQ の子ページ）を構築し、続けて設定メニュー配置、独立したワークスペースサイドバー、ナビゲーションバッジ、ヘッダーアクション、ページ上書き、イジェクト可能なページルールを解説します。単一ページと API 連携は [最初のプラグインを書く](../start/write-your-first-plugin.md)、コンポーネントやフォームは [コンポーネント、スタイル、テーマトークン](components-and-tokens.md)、[UI コンポーネントとインタラクション](../../app/client/ui-components-and-interactions.md)、[データリクエストとフォーム](../../app/client/data-requests-and-forms.md) を参照してください。

## エージェントを使う場合

既存のアプリで必要な画面構成を説明します。

```text
サインイン後のメニューに Help center の項目を持つ help-center プラグインを作成してください。
Guide と FAQ の子ページを追加し、Guide を既定にしてください。
切り替え、再読み込み、ブラウザーの履歴操作でも選択ビューを保ち、英語と中国語に対応してください。
@nocobase/create-plugin を使い、テストとアプリへの登録まで完了してください。
```

以下では手動実装の手順を説明します。

## 複数ビューを持つプラグインページを作る

### 1. プラグインとページコンポーネントを用意する

コマンドはすべてアプリルートから実行します。ファイルパスは `packages/app-plugin-help-center/` からの相対パスです。

```bash
pnpm create @nocobase/plugin@beta help-center \
  --with client.routes --with client.locales

pnpm --filter @nocobase/app-plugin-help-center exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

ジェネレーターが `packages/` へプラグインを追加して `workspace:*` 依存を設定し、`shadcn add` が `PageContainer` と `PageHeader` をプラグインの `client/components/` に配置します。実行時にインポートする `react`、`react-router`、コンポーネントインストーラーが追加した `cn` などの Client 依存を `devDependencies` から `peerDependencies` へ移し（バージョンは維持）、アプリルートで `pnpm install` を実行します。生成済みの `client/plugin.ts` と `client/index.ts` はそのまま保持します。

### 2. ルート、ナビゲーション、アクセス制御を宣言する

`client/routes.ts` を置き換えます。

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'help',
      path: '/help',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title', order: 100 },
      breadcrumb: { title: 'title' },
      componentLoader: () => import('./pages/help/index.js'),
      children: [
        {
          name: 'helpGuide',
          path: 'guide',
          componentLoader: () => import('./pages/help/guide.js'),
        },
        {
          name: 'helpFaq',
          path: 'faq',
          componentLoader: () => import('./pages/help/faq.js'),
        },
      ],
    },
  ]),
];

export default routes;
```

| フィールド | 役割 |
| --- | --- |
| `name` | プラグイン内で安定かつ一意なルート名（全体では `<packageName>:<name>` として識別） |
| `path` | デプロイ接頭辞を除いたアプリ内パス（子ルートは `guide` のような相対パス） |
| `auth` | `'required'`（既定）、`'guest'`（サインイン済みユーザーをリダイレクト）、`'optional'`。子孫は継承し変更不可 |
| `authz` | `pageAccess('<id>')`、`actionAccess('<resource>', '<action>')`、`'skip'`、`'unrestricted'` で権限ガードを宣言 |
| `componentLoader` | 既定エクスポートが React コンポーネントであるモジュールを遅延読み込み（`.js` 拡張子を使用） |
| `navigation` | メニュー項目を追加。`title` はプラグイン名前空間の翻訳キー、`icon` は `className` を受け取るコンポーネント、`order` が小さいほど先頭に表示 |
| `breadcrumb` | `navigation` とは独立してパンくず項目を追加（パラメーター付きページ可。タブ、ダイアログ、ドロワーには設定しない） |
| `children` | 親ページの `<Outlet />` に描画される入れ子の子ルート |

`path` に `/main` などのデプロイ接頭辞を含めないでください。動的パラメーター（`:id`）やワイルドカードを持つパスは固定リンク先にならないため `navigation` を宣言できません。

保護が必要な業務ページでは `@nocobase/app-client/plugins`（共有コードでは `@nocobase/authorization/core`）から `pageAccess` と `actionAccess` をインポートし、各パスの最初の保護ページに `authz` を指定します。

```ts
authz: pageAccess('orders')
```

`[pageAccess('orders'), pageAccess('reports')]` のような配列はいずれかに一致すれば許可されます。`componentLoader` を持たないナビゲーショングループには `authz` を付けられません。拒否されたページはメニューから除外され `componentLoader` も実行されません。Client の `auth` と `authz` は画面遷移の制御のみであり、サーバー API の認証と認可の代わりにはなりません。詳細は [ルートと HTTP API](../server/routes-and-apis.md) を参照してください。

### 3. 親ページと子ページを実装する

`client/pages/help/index.tsx` を作成します。

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import {
  matchPath,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useResolvedPath,
} from 'react-router';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

export default function HelpPage(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const parentPath = useResolvedPath('.');
  const isParentEntry = matchPath(
    { path: parentPath.pathname, end: true },
    location.pathname,
  );

  if (isParentEntry) {
    return (
      <Navigate to={{ pathname: 'guide', search: location.search }} replace />
    );
  }

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      <nav aria-label={t('sections')} className='flex gap-4 border-b pb-3'>
        <NavLink
          to={{ pathname: 'guide', search: location.search }}
          className='text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground'
        >
          {t('guide.title')}
        </NavLink>
        <NavLink
          to={{ pathname: 'faq', search: location.search }}
          className='text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground'
        >
          {t('faq.title')}
        </NavLink>
      </nav>
      <Outlet />
    </PageContainer>
  );
}
```

ページ単位のタブは既定で子ルートとして設計します。`useResolvedPath('.')` と `matchPath({ path: parentPath.pathname, end: true }, location.pathname)` で親 URL ちょうどへのアクセスを判定し、`location.search` を保ったまま `replace` で既定タブへリダイレクトします。存在しない `index` フィールドを独自に足さず、明示的に開かれた子 URL を既定外や権限不足を理由にリダイレクトしないでください。タブごとに権限が異なる場合は、権限読み込み完了後に最初にアクセス可能なタブを選び、アクセス可能なタブがない場合は空状態や拒否表示を出します。

`client/pages/help/guide.tsx` と `client/pages/help/faq.tsx` を作成します。

```tsx
// client/pages/help/guide.tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export default function GuidePage(): ReactElement {
  const { t } = useTranslation();
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('guide.title')}</h2>
      <p className='text-sm text-muted-foreground'>{t('guide.content')}</p>
    </section>
  );
}
```

```tsx
// client/pages/help/faq.tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export default function FaqPage(): ReactElement {
  const { t } = useTranslation();
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('faq.title')}</h2>
      <p className='text-sm text-muted-foreground'>{t('faq.content')}</p>
    </section>
  );
}
```

子ビューは親の `PageContainer` 内に描画されるため、二重のコンテナや見出しを重ねません。URL 対応のルートダイアログやドロワーを使う場合は、オーバーレイ用コンポーネントをプラグインへコピーし、`RouteDialog` や `RouteDrawer` を返す親側ではなく、その内部で描画される子コンポーネントから `useRouteOverlay()` を呼び出してください。

### 4. 翻訳を追加し、テストして登録する

`client/locales/en-US.ts`、`client/locales/zh-CN.ts` をはじめ対応する 10 言語すべてに型安全な翻訳リソースを用意し（詳細は [クライアントサービスと多言語対応](services-and-i18n.md) を参照）、`client/locales/index.ts` では動的インポートを維持します。

`tests/client/routes.test.tsx` で実際のルート宣言とコンポーネント読み込みを検証します。

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import type { AppClientRouteDefinition } from '@nocobase/app-client/plugins';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';

import helpCenter from '../../client/index.js';
import routes from '../../client/routes.js';

async function renderRoute(
  definition: AppClientRouteDefinition,
): Promise<ReactElement> {
  const Component = definition.componentLoader
    ? (await definition.componentLoader()).default
    : undefined;
  const children = await Promise.all(
    (definition.children ?? []).map(renderRoute),
  );
  return (
    <Route
      key={definition.name}
      path={definition.path}
      element={Component ? <Component /> : undefined}
    >
      {children}
    </Route>
  );
}

function LocationProbe(): ReactElement {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid='location'>
        {location.pathname}
        {location.search}
      </output>
      <button onClick={() => void navigate(-1)}>Back</button>
    </>
  );
}

async function openPage(route: string, locale = 'zh-CN'): Promise<void> {
  const children = await Promise.all(
    routes.flatMap((contribution) => contribution.routes).map(renderRoute),
  );
  await renderWithApp(
    <>
      <Routes>{children}</Routes>
      <LocationProbe />
    </>,
    {
      plugins: [helpCenter()],
      namespace: '@nocobase/app-plugin-help-center',
      locale,
      route,
    },
  );
}

describe('help center navigation', () => {
  it.each(['/help', '/help/'])(
    'redirects only the parent %s and preserves query and history',
    async (parent) => {
      await openPage(`${parent}?from=menu`);
      expect(
        await screen.findByRole('heading', { name: '使用指南' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/help/guide?from=menu',
      );
      fireEvent.click(screen.getByRole('link', { name: '常见问题' }));
      expect(
        await screen.findByRole('heading', { name: '常见问题' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '常见问题' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      await waitFor(() =>
        expect(screen.getByTestId('location')).toHaveTextContent(
          '/help/guide?from=menu',
        ),
      );
    },
  );

  it('keeps a direct child URL and renders English', async () => {
    await openPage('/help/faq?from=link', 'en-US');
    expect(
      await screen.findByRole('heading', { name: 'FAQ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Help center' }),
    ).toBeInTheDocument();
  });
});
```

プラグイン検証と登録を実行し、起動中のアプリで動作を確認します。

```bash
pnpm --filter @nocobase/app-plugin-help-center format
pnpm --filter @nocobase/app-plugin-help-center check
pnpm nocobase plugin register @nocobase/app-plugin-help-center --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-help-center --no-install
pnpm dev
```

サイドバーからの遷移（`/main/help/guide`）、`/main/help?from=menu` のクエリー保持、`/main/help/faq` の直接再読み込み、履歴の戻る進む、言語切り替え、未サインイン時のリダイレクト、および `pnpm build` の成功を確認します。

## システム設定と個人設定メニューの配置

業務ページは `defineAppRoutes()` を使い、管理設定ページは `defineSystemSettingsRoutes()` で `/settings` 配下に、個人向けの自己設定ページは `definePersonalSettingsRoutes()` で `/me` 配下に登録します。`client/routes.ts` から複数の提供内容を配列で返せます。

### システム設定ルート

システム設定の `path` は `/settings` からの相対パスです（カテゴリー名は URL に含まれません）。トップレベルページは `SYSTEM_SETTINGS_CATEGORIES`（`account`、`ai`、`messages`、`automation`、`data`、`application`、`system`、`other`）を `parent` に指定します。

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { HardDrive } from 'lucide-react';

export default [
  defineAppRoutes([/* 業務ページ */]),
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.data,
      name: 'storageSettings',
      path: '/storage', // /settings/storage に解決
      authz: pageAccess('settings.fileStorage'),
      navigation: {
        title: 'settings.storage',
        description: 'settings.storageDescription',
        icon: HardDrive,
        order: 100,
      },
      breadcrumb: { title: 'settings.storage' },
      componentLoader: () => import('./pages/storage-settings.js'),
    },
  ]),
];
```

システム設定配置のルール：

- 組み込みカテゴリーは 100 刻みの順序（`account` 100、`ai` 200、`messages` 300、`automation` 400、`data` 500、`application` 600、`system` 700、`other` 900）を持ちます。通常カテゴリーは既定で項目をトップレベルに展開し、`ai` は既定で折りたたまれたサブメニューとして表示されます。
- 複数ビューを持つ設定モジュールはカテゴリー内で `kind: 'module'` グループとして宣言し、子ページを URL 対応のタブにします。折りたたみサブメニューは `kind: 'submenu'` を使います。独自カテゴリーを追加するプラグインは `parent`、`path`、`breadcrumb` を持たないルートグループに `category: true`（必要なら `submenu: true`）を設定します。
- `authz` を省いたシステム設定ページは無制限管理者のみがアクセスできます。必ず安定した `pageAccess(...)` を宣言し、サーバー API 側は `actionAccess(...)` で独立して保護してください（サーバー側でページ権限をチェックしません）。
- アプリは `config.yml` の `client.systemSettings`（`entry`: `sidebar` | `header` | `none`、`enabled`）で入口位置を制御し、`client/config/settings-menu.ts` や `client/config/app-menu.ts` で並び順やグルーピングをカスタマイズします。任意表示にしたいルートには `navigation.visibility: 'optional'` を指定しておくと、アプリが明示配置するまで既定メニューから隠れます。

### 個人設定ルート

サインイン中のユーザーが自身のプロフィール、API キー、連携アカウントを管理するページは `definePersonalSettingsRoutes()` で `/me` 配下に宣言し、`PERSONAL_SETTINGS_CATEGORIES`（`account` または `integrations`）へ分類します。

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // /me/mail-accounts に解決
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

個人設定ページで `authz` を省略するとすべてのサインイン済みユーザーに許可され（`auth: 'required'`、`authz: 'skip'`）、ロール権限ツリーには含まれません。対応するサーバー API は必ずセッション上の現在ユーザー自身のデータのみを読み書きしてください。管理面と個人面の両方がある機能はそれぞれのサーフェスにページを宣言します。設定 API と編集画面の設計は [プラグイン設定とシステム設定](../delivery/configuration-and-settings.md) を参照してください。

## ワークスペース専用サイドバー（`route.sidebar`）

承認、メール、ナレッジベースのように独自の左サイドバーを持つ業務モジュールでは、`defineAppRoutes()` のページまたはグループに `sidebar` を宣言できます。

- `sidebar: true` を指定すると、そのルート配下に入った際にシェルがメインメニューを子ルートから構築した独立サイドバー（上部に「戻る」付き）へ切り替えます。メインサイドバーには親ルートのみが表示され、子ルートはモジュール側のサイドバーに収まります。
- `AppClientRouteSidebar` オブジェクトを渡すと、`primaryAction`、`footerItems`、カスタム `backLabel`、またはメールフォルダーや会話履歴、ドキュメントツリーのようなデータ駆動ナビゲーションを遅延読み込みする `contentLoader` を追加できます。

```ts
import { defineAppRoutes, pageAccess } from '@nocobase/app-client/plugins';
import { Mail, PenSquare, Settings } from 'lucide-react';

export default defineAppRoutes([
  {
    name: 'mail',
    path: '/mail',
    auth: 'required',
    authz: pageAccess('mail'),
    navigation: { title: 'navigation.mail', icon: Mail },
    sidebar: {
      backLabel: 'navigation.back',
      primaryAction: { routeId: 'mailCompose', title: 'navigation.compose', icon: PenSquare },
      footerItems: [{ routeId: 'settingsMail', icon: Settings }],
      contentLoader: () => import('./sidebar/mail-sidebar.js'),
    },
    componentLoader: () => import('./pages/mail/layout.js'),
    children: [
      // ワークスペース内の子ルート
    ],
  },
]);
```

`route.sidebar` の制約とランタイム Hook：

- `sidebar` は `defineAppRoutes()` 上の `auth: 'required'` かつアプリシェルを使用するルート（`layout: 'none'` 以外）でのみ利用できます。子孫に別の `sidebar` をネストすることはできず、すでに独自サイドバーを持つシステム設定や個人設定ルートでも指定できません。
- `primaryAction` と `footerItems` の `routeId` には同一パッケージ内のルート名、他パッケージの `<packageName>:<name>`、アプリルートの `app:<name>` を指定でき、対象ページの `authz` を満たすユーザーにのみ表示されます。
- `contentLoader` が読み込むコンポーネントには `{ routeId, collapsed, closeMobile }`（`AppClientRouteSidebarContentProps`）が渡され、戻るリンク、主ボタン、フッター項目、折りたたみ状態、モバイルドロワーはシェルが維持します。
- ページ側では `@nocobase/app-client` の `useRouteSidebarActive()` を呼び出し、シェルが独立サイドバーを表示しているか確認します。`undefined` の場合（カスタムシェルや `sidebarMenus` で無効化された場合）はページ内ナビゲーションへフォールバックします。

## ナビゲーションバッジ、グループ、レイアウト、ヘッダーアクション

### メニューグループと他パッケージへの追加

- **メニューグループ**：`componentLoader` を置かず `name`、`navigation`、`children` を宣言します。`path` を省略すれば URL を変えずにメニューだけ束ねられ、`path` を指定すれば子ルートの接頭辞になります。
- **別パッケージのグループへの追加**：`defineAppRoutes()` のルートエントリは `parent: '<package-name>:<group-name>'`（同一パッケージならグループ名のみ）を指定して既存グループやレイアウトルートに子を追加できます。パスは接続先からの相対解決になりますが、翻訳名前空間は提供元プラグインのまま保たれます。`children` 内の要素に `parent` は指定できません。

### ナビゲーションバッジ

`navigation.badge` はメニュー項目の横に件数（未読件数や未処理タスク数など）を表示します。`{ count, tone?: 'default' | 'attention' }` または `undefined` を返す React Hook を渡します（`undefined` または `0` のときは非表示になります）。

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { useUnreadCount } from './hooks/use-unread-count.js';

export default defineAppRoutes([
  {
    name: 'inbox',
    path: '/inbox',
    authz: 'skip',
    navigation: {
      title: 'navigation.inbox',
      badge: () => {
        const unread = useUnreadCount();
        return unread ? { count: unread, tone: 'attention' } : undefined;
      },
    },
    componentLoader: () => import('./pages/inbox.js'),
  },
]);
```

バッジ Hook はサインイン中のセッション内で実行され、ユーザー切り替え時に自動で初期化されます。リアルタイムトピックや更新時のキャッシュ無効化で最新化されたクエリーから値を読み取り、描画のたびに直接リクエストを発行しないでください。

### レイアウトモードとヘッダーアクション

- **レイアウトモード**：`layout` を省略すると標準の最大幅レイアウトになります。ボードや図表など横幅いっぱいに広げたい業務ページやシステム設定ページでは `layout: 'fullWidth'` を、全画面表示や印刷ビュー（業務ルートのみ）ではサインインと `authz` を保ったままシェルを省く `layout: 'none'` を指定します。子ルートは親レイアウトを共有します。
- **ヘッダーアクション**：`defineClientPlugin()` の `headerActions: defineHeaderActions([...])` でアカウントメニュー左側にボタンを追加できます。一意な `name`、`order`、`component`、任意の `badge` や `visibility: 'optional'`、および対象ページの `routeId`（`<packageName>:<routeName>`）を指定すると、対象ページが除外または拒否された際にボタンも自動で隠れます。別プラグインへの任意ショートカットでは `routeId` を省略し、コンポーネント内で `useHasRoute('<packageName>:<routeName>')` を使って表示制御します。
- **上書きと除外**：安定した `<packageName>:<routeName>` ID をドキュメント化しておくと、アプリ側で `defineAppRuntime()` の `routeComponentOverrides`（パス、認証、権限、メニュー、子ルートを維持してコンポーネントだけ差し替え）や `excludedRouteIds` による除外が可能になります。任意ページへのリンクを描画する前には `useHasRoute()` で登録状態を確認します。

## イジェクト可能な Client ページのルール

アプリが `nocobase plugin eject` でページをコピーして独自編集できるようにする場合は、`package.json` の `nocobase.ejectable.client` にルート `name` をキーとして登録し、次のルールを守ります。

- **ページファイルは組み立て専用に保つ。** データ取得、フォーム状態、保存処理はエクスポートした Hook と再利用コンポーネントに分離し、ページファイルはそれらを組み合わせて既定エクスポートするだけにします。
- **パッケージ名インポートのみを使う。** イジェクト対象のページファイルに相対インポート（`./` や `../`）を含めず、プラグイン自身のコードは公開エントリ（例：`@nocobase/app-plugin-users/client`）から、汎用 UI は `#components/*`、`#hooks/*`、`#lib/*` からインポートします。
- **独自テキストを描画するページは名前空間を明示する。** アプリの `client/overrides/` へイジェクトされるとプラグイン既定のルート名前空間を継承しなくなるため、ページ自身が文言を描画する場合は `useTranslation('<package name>')` を完全なパッケージ名で呼び出します。コンポーネントの組み立てやリダイレクトのみを行うページでは `useTranslation` は不要です。
- **`validateEjectableManifest()` と `pnpm plugins:check` で検証する。** 登録したルート名や参照している公開エクスポートの変更は互換性を壊す変更になります。

詳細は [イジェクト可能なページと API ルート](../delivery/ejectable-units.md) を、アプリ側のルーティング構成は [ページ、ルート、ナビゲーション](../../app/client/pages-routes-and-navigation.md) を参照してください。
