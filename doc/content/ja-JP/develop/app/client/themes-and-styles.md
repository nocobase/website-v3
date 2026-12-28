---
title: テーマとスタイル
metaDescription: "NocoBase 3 のセマンティックテーマトークンと Tailwind CSS v4 で UI をスタイリングし、compact と default プリセットの差分と密度補正、カスタムプリセット登録、useAppTheme によるアカウント同期、ブランド Logo フォールバックとレイアウト設定を解説します。"
---

NocoBase 3 のスタイリングは Tailwind CSS v4 と実行時セマンティック CSS 変数を基盤としています。色・余白・タイポグラフィ・角丸・影をテーマ CSS で一元管理することで、業務画面・shadcn プリミティブ・NocoBase UI Library ブロックが一貫してプリセットとライト／ダーク切替に追従します。

## ライト／ダークモードとテーマプリセット体系

### セマンティックトークン一覧と Tailwind v4 の影マッピング

`client/styles.css` では `@import './theme/themes/default.css'` を **必ず先頭** に読み込み、続けて `compact.css` や独自プリセットを読み込みます。また `@theme` で `--shadow-*: initial` にリセットしたうえで `@utility shadow-*` を `shadow-(--shadow-*)` へマッピングし、影を実行時 CSS 変数として保ちます。

各プリセットが定義するトークン構成は次のとおりです。

| スコープ | 数 | 内容 |
| --- | --- | --- |
| ライトブロック（計 79） | コア色 32 ＋ ステータス 4 ＋ 認証ブランド 3 ＋ 寸法・文字・影 40 | コア色 32（`bg-hover` に展開される `--hover` を含む）、ステータス色 4（`--status-success`・`--status-success-background`・`--status-warning`・`--status-warning-background`）、認証ブランド色 3（`--auth-brand-background`・`--auth-brand-highlight`・`--auth-brand-muted`）、フォントスタック 4、`--spacing`、`--text-*` 26、`--shadow-*` 7、`--app-content-max-width: 1440px`、`--radius: 0.5rem` |
| ダークブロック（計 36） | コア色 32 ＋ ステータス 4 | `--hover` を含む全 32 コア色と 4 ステータス色のダーク上書き |
| グローバルレイアウト（`styles.css`） | シェル補助変数 | `--app-header-height: calc(var(--spacing) * 16)` および `.theme-preview` 用スケール変数（`--preview-pad`・`--preview-gap`・`--preview-row`） |

### compact と default プリセットの差とコンポーネント密度補正

既定テンプレートは `compact`（既定のコンパクト密度）と `default`（標準密度）の 2 プリセットを備えます。

- **基本密度**：`default.css` は `--spacing: 0.25rem`、`compact.css` は `--spacing: 0.225rem` です。
- **コンポーネント単位の補正**：`compact.css` では `[data-slot='switch']` と `[data-slot='chart']:has(.recharts-pie)` に対して `--spacing: 0.25rem` を復元し、スイッチや円グラフの崩れを防いでいます。
- **テスト契約**：`tests/client/theme-tokens.test.ts` はプリセット間で `--spacing`・`--radius`・`--text-*` の差分を許容し（`compact` の `--spacing` が `default` より小さいことを検証）、非寸法の色・フォントトークンは完全一致を要求します。

## テーマ変数を使ったコンポーネント記述

### 色、ホバー、ステータスバッジ、インタラクション

業務画面では Tailwind パレット色（`bg-blue-600` など）や 16 進カラーを直書きせずセマンティッククラスのみを使用します（`pnpm lint` が自動検査します）。

- **背景・文字・枠線**：`bg-background`・`bg-card`・`bg-muted`・`text-foreground`・`text-muted-foreground`・`border-border`。
- **ホバー**：テーブル行やメニュー項目、クリック可能カードには `hover:bg-hover`（`--hover`）を使用します。
- **ステータス表示**：列挙状態は `#components/status-badge` の `<StatusBadge tone="neutral | info | warning | success" />` を用い、塗りつぶし主色の `<Badge>` は避けます。

### 余白、角丸、文字、スクロールバー規約

- 余白・角丸・文字サイズは任意ピクセル（`p-[13px]` 等）ではなく標準スケール（`p-4`・`gap-3`・`rounded-md`・`text-sm`）を使い、プリセット切替に追従させます。
- `client/styles.css` は既定で自動非表示スクロールバー（`[data-scrolling]`）を適用します。横スクロールを常時表示したいテーブルやコード領域には `.scroll-shown` クラスを付与します。

## テーマプリセットのカスタマイズと追加

### 既存プリセットの変更と theme-tokens テスト契約

`client/theme/themes/default.css` や `compact.css` を変更したら `pnpm test` を実行し、`tests/client/theme-tokens.test.ts` が通ることを確認します。登録済み全プリセットの 32 コア色・共有トークン・`.theme-preview` セレクターと、Tailwind 出力の `var(--...)` 展開が検証されます。

### カスタムプリセット登録とモバイル theme-color

独自プリセット（例：`brand`）を追加する手順は次のとおりです（`package.json#imports` に **`#theme/*` エイリアスは存在しない** ため、相対パスでインポートします）。

1. `client/theme/themes/brand.css` に `[data-theme='brand']`・`.dark[data-theme='brand']`・`.theme-preview[data-theme='brand']` の必須変数を定義します。
2. `client/styles.css` の `default.css` より後に `@import './theme/themes/brand.css'` を追加します。
3. `client/theme/theme-presets.ts` にプリセットを登録します（クライアント UI とサーバーの `server/config/client.ts` 双方が参照します）。

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. `client/locales/en-US.ts`・`client/locales/zh-CN.ts`・`client/locales/ja-JP.ts` に `appearance.themes.brand` を追加します。
5. **モバイルブラウザーのツールバー色**：`client/theme/theme-preferences.ts` の `applyThemeColor()` は `<meta name="theme-color">` に `#002ad1`（ライト）／`#070707`（ダーク）を固定設定しているため、ブランド色相を変える場合は合わせて更新します。

## 実行時の外観参照と切り替え

### useAppTheme とアカウント設定同期

`AppThemeProvider` は `client/react-providers.ts` により `'root'` 層（`name: 'theme'`）にマウントされます。コンポーネントからは `useAppTheme()` を呼び出します。

```tsx
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} / {mode}
    </button>
  );
}
```

- **初期描画のちらつき防止**：`client/index.tsx` が React マウント前に `initializeTheme(base, presets)` を同期実行し、`localStorage`（`nocobase:<encodedBase>:theme:color-scheme` / `preset`）または既定値を即時反映します。
- **サインイン後のアカウント同期**：`AppLayout` の `ThemeAccountSync` が `@nocobase/app-plugin-users/client/preferences`（`useUserPreferenceStore`）の `theme.mode` と `theme.preset` と同期します。

### タブ間分離と保存失敗時のロールバック

- **サインイン中のタブ間分離**：同一ブラウザーの別タブで別アカウントにログインしても外観が乗っ取られないよう、サインイン中は `AppThemeProvider` が `localStorage` の `StorageEvent` 同期を抑止します（未ログイン時のみタブ間同期）。
- **保存失敗時のロールバック**：サーバー保存に失敗した場合、`ThemeAccountSync` は `useToaster()` でエラートーストを表示し直前のモードとプリセットへ戻します。

## ブランドとレイアウト外観の設定

### タイトル、Logo 複数バリアントのフォールバック連鎖、透かし規則

`config/config.yaml` の `client.app` セクションで設定します。

```yaml
client:
  app:
    title: Acme Commerce
    defaultColorScheme: system # light | dark | system
    defaultTheme: compact
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
      mark: /assets/mark.svg
      markDark: /assets/mark-dark.svg
    favicon: /assets/favicon.png
    watermark: "" # '' で非表示、省略時は既定の幾何学透かし。パス・https URL・data:image/・旧 boolean 対応
```

ブランド解決の正確なルール：

- **Logo フォールバック連鎖**：`base = light ?? mark ?? dark ?? markDark`、`light = base`、`dark = dark ?? base`、`mark = mark ?? base`、そして **`markDark` は `markDark -> mark -> dark -> light`** の順でフォールバックします。カスタム Logo を 1 つでも設定すると `customLogo: true` となり、認証画面の NocoBase 紹介パネルが非表示になります。
- **サーバー HTML 注入と `og:image`**：`runtime-html.ts` が `<title>` と `<link rel="icon">`（`apple-touch-icon` / `mask-icon` は維持）を書き換え、`og:image` / `twitter:image` には **`mark -> light -> dark -> markDark`** 順を使用します。インライン `data:image/` は `favicon` とクライアント Logo のみ許可され、**`og:image` / `twitter:image` では拒否** されます。ルート相対パスが絶対 URL に変換されるのは `app.publicOrigin` 設定時のみです。

### サイドバー形式、フッター設定、公開設定の境界

- **サイドバー形式**：`client.layout.sidebarVariant` は `'sidebar'`・`'floating'`・`'inset'` を指定できます（`'inset'` ではコンテンツ背景変数が再マップされます）。
- **サイドバーフッターとエディション制限**：`client.layout.sidebarFooter` は `'default'`・`'compact'`・`false`・`{ title, subtitle?, href? }` に対応しますが、**オブジェクト形式は Pro / Enterprise 版限定** です（コミュニティ版は暗黙に `'default'` へフォールバック）。
- **設定空間の区別**：`client.app.*` と `client.layout.*` は `app.config.get(...)` で読むクライアント設定であり、サーバー公開設定の `app.config.public.get(...)` とは分離されています（[サービスとコンテナ](services-and-container.md)）。

## テーマ表示の検証

変更後は次の 3 点を確認します。

1. `pnpm test` で `tests/client/theme-tokens.test.ts` が通ること。
2. `pnpm lint` で業務画面に直書きカラーや任意寸法がないこと。
3. ブラウザーでライト／ダークおよび `compact`／`default`（と独自プリセット）を切り替え、テーブルホバー・スイッチ・ダイアログ・ステータスバッジ・ログイン画面の視認性を確認すること。

## 関連ドキュメント

- shadcn コンポーネント規約、保護対象コンポーネント、UI Library 連携：[フロントエンドコンポーネント](components.md)
- サーバーから配信される `client.app.*` ブランドと既定テーマ設定の取得：[設定](configuration.md)
- サイドバー形式、ページレイアウト、ナビゲーション構造の設定：[ページとメニュー](pages-and-menus.md)
- 管理画面でのロゴ、透かし、既定テーマ、サイドバースタイルの変更：[マニュアル › 外観](../../../manual/foundation/appearance.md)
