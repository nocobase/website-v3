---
title: フロントエンドコンポーネント
metaDescription: "NocoBase 3 の shadcn Base UI 規約と pnpm lint UI チェックに従い、PageHeader・DataTable・StatusBadge・FeedbackForm・PendingButton・RouteDialog を再利用し、useToaster と非ルート閉鎖ガード、NocoBase UI Library ソース保守を解説します。"
---

NocoBase 3 のフロントエンドは **shadcn Base UI（`base-nova`）** モデルを採用しています。基本コンポーネントのソースはアプリの `client/components/ui/` に配置され、ページコードと一緒にビルドされます。

## shadcn Base UI 規約と UI Lint チェック

### Base UI の規約、セマンティックトークン、アイコン規約

既定テンプレートの `components.json` は `style: "base-nova"`、`iconLibrary: "lucide"` を採用し、Radix UI ではなく `@base-ui/react` 上に構築されています。

- **`asChild` ではなく `render` を使用**：`Button` を `<Link>` などの非 `<button>` 要素として描画する場合は `render` と `nativeButton={false}` を併用します。

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  New order
</Button>
```

- **ユーティリティとアイコン**：`cn` は `'cn'` パッケージからインポートし（`client/lib/utils.ts` は shadcn CLI 互換用）、アイコンは `lucide-react` に統一します。列挙ステータス表示には塗りつぶし主色の `<Badge variant="default">` ではなく `#components/status-badge` の `<StatusBadge>` を使用します。
- **セマンティックトークン**：パレット色名や 16 進カラー直書きを避け、`bg-background`・`text-muted-foreground`・`border-border`・`bg-hover` などのセマンティックトークンのみを使用します（[テーマとスタイル](themes-and-styles.md)）。

### pnpm lint による自動 UI 規約チェック

`pnpm lint` は `scripts/lint-ui.mjs` を実行し、`client/pages/` 配下の業務ページ（テンプレート標準の `auth`・`home`・`me`・`settings` を除く）を自動検査します。

- 生の `<button>`・`<input>`・`<select>`・`<textarea>`・`<dialog>` を禁止し、`#components/ui/*` の使用を強制します。
- `<input type="date">` および HTML 標準バリデーション属性（`required`・`min`・`max`・`pattern`）を禁止し、組み立てた `DatePicker` と `FeedbackForm` の使用を強制します。
- ハードコード色、`lucide-react` 以外のアイコン、`StatusBadge` の代わりに `Badge` を使う記述、`DataTable` を使わないレコード一覧を検出します。
- **`FeedbackForm` と `values` / `savedValues` の破棄ガード規則は免除不可** です。免除可能なルールのみ正当な理由がある場合に `// ui-component-exception: <reason>` を記述できます。

## アプリ組み込みコンポーネントの再利用

### ページ枠と一覧コンポーネント（PageHeader、DataTable）

`#components/*` 配下に主要なページ枠・一覧コンポーネントが揃っています。

| コンポーネント | インポートパス | 主な機能 |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`、`#components/page-header` | 標準幅・タイトル・説明・アクション・`eyebrow`（`< 640px` で自動非表示） |
| `BackButton` / `RecordLink` | `#components/back-button`、`#components/record-link` | 親一覧のクエリを保持した戻るボタンとレコードリンク |
| `DataTable` 一式 | `#components/data-table` | `DataTable`・`DataTableColumnHeader`・`DataTablePagination`・`DataTableViewOptions`・`DataTableSortMenu`・`DataTableSearch`・`DataTableFilter`・`DataTableConditionFilter` を公開。`search` / `searchBox`・`filters` / `filterCount`（モバイル自動シート）・`conditions`・`summary`・`views?: DataTableViews`（列幅変更・固定・密度・スマホカード自動切替）・`renderCard`・`listState`・`loadingIdentity`・`sortableColumns` に対応 |
| `RowActions` / `ListFeedback` | `#components/row-actions`、`#components/list-feedback` | 行アクションメニューと `resolveListState` 連携の読み込み・空・エラー表示 |

検索欄や条件絞り込みは `toolbar` に `<Input>` を直接置かず、`searchBox`・`filters`・`conditions` プロパティに渡します。

```tsx
import { DataTable, DataTableConditionFilter } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

<PageContainer>
  <PageHeader title={t('orders.title')} actions={headerActions} />
  <DataTable
    columns={columns}
    data={rows}
    listState={listState}
    sortableColumns={tableState.sortableColumns}
    searchBox={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
    conditions={<DataTableConditionFilter {...conditionProps} />}
  />
</PageContainer>;
```

### フォーム、ステータスバッジ、フィードバックコンポーネント

| コンポーネント | インポートパス | 主な機能 |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | 列挙状態ラベル（`tone?: 'neutral' | 'info' | 'warning' | 'success'`、`size?: 'sm'`） |
| `FeedbackForm` | `#components/feedback-form` | サーバー `fieldViolations` 連携、DOM 順フォーカス、`values` / `savedValues` による自動破棄確認 |
| `PendingButton` | `#components/pending-button` | `usePendingFeedback`（300ms 遅延＋10 秒待機ツールチップ）と CSS Grid による幅固定 |
| 専用コンポーネント | `#components/*` | `Loading`・`TaskProgress`・`FlowDiagram`・`LifecycleDiagram`・`SetupReadiness`・`AttachmentList` |

## アプリ全体のフィードバックと操作プリミティブ

### useToaster による操作結果の通知

送信アクションの結果はすべて `@nocobase/app-client` の `useToaster()`（React 外では `resolveToaster(services)` / `toasterToken`）から通知し、`client/react-providers.ts` の単一 `<Toaster />`（ビューポート `z-index: 100`）で描画します。

- 独自のメッセージコンポーネントを作ったり、トーストに色付き枠線やアクセントバーを付けたりしないでください（状態は標準アイコンのみで表現）。
- `Toaster` が公開するのは `show(options: ToastOptions): string` と `close(id: string): void` のみです（`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`）。エラー時は `errorToastOptions(error)` で `requestId` を自動付与します。
- **実行時仕様**：`action` のないプレーンテキスト `error` トーストは `priority: 'high'`、JSX や `action` 付きは `priority: 'low'` になります。`duration: 0` と `type: 'loading'` は自動で閉じません。同一 `id` は旧 `onClose` を呼ばずに上書き更新され、`<Toaster />` マウント前の呼び出しは破棄されます。

### FormFeedback、usePendingFeedback、非ルート閉鎖ガード

- **`FormFeedback` と `formFeedbackErrors`**：React Hook Form と併用する場合は `shouldFocusError: false` を指定し、DOM 順フォーカスと `<details>` 展開を `FormFeedback` に委ねます。
- **`usePendingFeedback(busy, identity?)`**：表示専用 Hook（二重送信ロックは持たない）。`300ms` 経過で `visible: true`、`10,000ms` 経過で `longWaiting: true` になります。
- **非ルートモーダルの未保存ガード**：ルートを使わず `useState` で開閉するダイアログ（またはプラグイン独自モーダル）には、`@nocobase/app-client` の `useUnsavedChangesGuard(dirty?)`・`useUnsavedChanges(dirty)`（`markSaved` を返却）・`useGuardedClose(guard, onClose)` を使用します。

### モバイル戻る閉鎖スタックとアバター頭文字ヘルパー

- **`useOverlayBackDismiss`**：テンプレートの `dialog.tsx`・`alert-dialog.tsx`・`sheet.tsx`・`drawer.tsx` に内蔵され、`< 768px` 環境でブラウザーの戻る操作により非ルートモーダルだけを閉じられます。ルート制御オーバーレイでは `backDismiss={false}` を指定します。
- **`getAvatarInitials(name, { cjk?, fallback? })`**：CJK 氏名は末尾 2 文字、欧文氏名は先頭 2 語の頭文字を抽出します（空時は `fallback` または `'?'`）。

## ルートオーバーレイと未保存変更の保護

### RouteDialog、RouteDrawer、RouteChildPage の契約

`presentation: { kind: 'dialog' | 'drawer' | 'child-page' }` の子ルートでは、単一の安定した `<RouteDialog>`、`<RouteDrawer>`、`<RouteChildPage>` ルートを返し、必要に応じて `useRouteOverlay()` を参照します。グローバル React Context の注入やレイアウトサイドパネルについては、下記の [グローバル React Provider](#グローバル-react-provider) および [ページとメニュー](pages-and-menus.md) のレイアウト拡張を参照してください。

### 自動 DiscardScope と FeedbackForm による差分判定

`<RouteDialog>`・`<RouteDrawer>`・`<RouteChildPage>` は **自動的に `DiscardScope` で子要素をラップ** します。`<FeedbackForm>` に `values` と `savedValues` を渡す（またはオーバーレイに任意の `dirty?: boolean | (() => boolean)` を追加する）だけで、背景クリック・`Esc`・戻る操作・遷移のすべてに統一の破棄確認が適用されます。

```tsx
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-overlay';

export default function EditOrderDialog() {
  return (
    <RouteDialog>
      <FeedbackForm
        values={draft}
        savedValues={initialValues}
        onSubmit={handleSubmit}
      >
        {/* フォーム項目 */}
        <PendingButton type="submit" pending={submission.submitting}>
          Save
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**`<RouteDialog>` 内に独自の `AlertDialog`・`useNavigationGuard`・`beforeClose` を二重実装しないでください**。組み込み `DiscardScope` と競合し、確認ダイアログが 2 回連続表示されます。

## グローバル React Provider

アプリ全体のコンポーネントツリーの外側を共有 React Context やグローバルオーバーレイホスト、ErrorBoundary などでラップしたい場合は、`client/react-providers.ts` で `defineClientReactProviders()` を使って宣言します（ページ横断の非 React 業務サービスや起動・終了リソースは `client/service-provider.ts` で管理します。詳細は [サービスとコンテナ](services-and-container.md) を参照してください）。

カスタムのラッパーコンポーネントを追加する際は、デフォルトテンプレート組み込みの `theme`（`'root'` レイヤー）と `toaster`（`'application'` レイヤー）を必ず残してください。

```ts
// client/react-providers.ts
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

import { Toaster } from '#components/ui/toast';

import { WorkspaceUiProvider } from './providers/workspace-ui-provider.js';
import { AppThemeProvider } from './theme/theme-provider.js';

export const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    { name: 'theme', layer: 'root', component: AppThemeProvider },
    // テンプレート唯一の Toast ホスト。ページ側で 2 つ目の Toaster をマウントしないでください
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` が描画するコンポーネントツリーは外側から内側へ `<BrowserRouter>` → `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` → テンプレート固定層（`AppI18nProvider`、`AppSidebarPreferenceProvider`）→ レイヤー順の `reactProviders`（`'root'` → `'application'` → `'extension'`）→ **`<RoutesQueryClientProvider>`** → `<AppRouter>` の順に固定されています。`client/react-providers.ts` を記述する際は次の 3 つの制約を守ってください。

- **レイヤー分離**：アプリコードが宣言できるのは `layer: 'root'`（グローバルテーマやエラー境界など）と `layer: 'application'`（既定レイヤー、`toaster` や業務 UI コンテキスト）のみです。`'extension'` はクライアントプラグイン専用（認証・認可 Provider など）であり、レイヤー違反は起動時に例外になります。
- **同一レイヤー内のトポロジカルソート**：`before` と `after` で同一レイヤー内のネスト順を指定できます。対象は完全なパッケージ修飾 ID（`<packageName>:<name>`）で記述し、別レイヤー参照や循環依存は起動時エラーになります（並べ替え規則の詳細は [プラグインのアセンブリ仕組み](../../framework/plugin-assembly.md) を参照）。
- **ルーターとコンテナの Hooks は使えるが、ページの Query キャッシュは参照不可**：`<BrowserRouter>` と `<ClientApplicationContext.Provider>` が外側にあるため、React Provider 内で `useService()`、翻訳 Hooks、React Router Hooks は安全に利用できます。一方、`<RoutesQueryClientProvider>` はすべての `reactProviders` の最内層に配置される（さらにセッション切替時に再マウントされてクリアされる）ため、React Provider 内部からルートページの TanStack Query キャッシュを読み取ることはできません。ルート横断のデータ共有にはクライアントサービスかルート内コンポーネントを使用してください。

## NocoBase UI Library の利用とコンポーネント保守

### Registry 設定、ブロック追加、devDependencies 管理

`components.json` には `@nocobase` レジストリ（`https://ui.nocobase.com/r/{name}.json`）が設定済みです。既存カスタマイズの上書きを防ぐため `yes n |` を付けて追加し、クライアント専用依存は `devDependencies` へ移動します（`dependencies` にはサーバー依存と `^` 指定の `@nocobase/i18n` のみ残します）。

```bash
# 既存ファイルを上書きせずに shadcn プリミティブや @nocobase ブロックを追加
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

日付入力には `calendar` を追加して `react-day-picker` を `devDependencies` に移し、`<input type="date">` ではなく `DatePicker` として組み立てます。

### 上書き禁止の 7 つのカスタム基本コンポーネントとアップグレード

`client/components/ui/` の次の **7 ファイル** には NocoBase 固有の統合が含まれているため、`shadcn add` で **絶対に上書きしないでください**。

1. `dialog.tsx`（`useOverlayBackDismiss`・`backDismiss`・`forceRender` 背景・`useTranslation`）
2. `alert-dialog.tsx`（`useOverlayBackDismiss`・`backDismiss`・`forceRender`）
3. `sheet.tsx`（`useOverlayBackDismiss`・`backDismiss`・`forceRender`・`useTranslation`）
4. `drawer.tsx`（`vaul` ではなく `@base-ui/react/drawer` ベース、`useOverlayBackDismiss`・`useTranslation`）
5. `spinner.tsx`（`BrandSpinner` を再エクスポート）
6. `toast.tsx`（Base UI Toast マネージャー・`BrandSpinner`・`useTranslation`）
7. **`sidebar.tsx`**（個人設定ダイアログモードで必須の `SidebarExpandedScope` を公開）

上流更新を取り込む際は `pnpm exec shadcn diff <name>` で差分を確認し、手動マージのうえ `pnpm lint` と `pnpm test` で検証してください。

## 関連ドキュメント

- セマンティックテーマトークン、ライト/ダーク対応、密度プリセット：[テーマとスタイル](themes-and-styles.md)
- ページルート、レイアウト、ダイアログやドロワー表示、メニュー登録：[ページとメニュー](pages-and-menus.md)
- コンポーネント文言、トースト通知、空状態の多言語対応：[多言語対応](i18n.md)
- NocoBase UI コンポーネントライブラリの概要と利用ガイド：[マニュアル › UI コンポーネントライブラリ](../../../manual/foundation/ui-components.md)
