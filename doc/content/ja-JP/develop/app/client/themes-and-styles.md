---
title: テーマとスタイル
metaDescription: "NocoBase 3 のフロントエンドテーマと Tailwind CSS v4 スタイル開発を解説します。テーマプリセットと実行時 CSS 変数の仕組み、セマンティックカラーとサーフェス階層、ブランド主色やカスタムプリセットの追加、useAppTheme による外観切り替えと契約テストまで網羅します。"
---

NocoBase 3 のフロントエンドスタイルは、Tailwind CSS v4 と実行時セマンティック CSS 変数で構成されています。色、余白、タイポグラフィ、行間、角丸、影をテーマ CSS に集約することで、業務ページ、shadcn プリミティブ、NocoBase UI Library ブロックのすべてが再ビルドなしでライト・ダークモードやプリセット切り替えに追従します。

> [!TIP]
> アプリ名、Logo、Favicon、透かし、既定の配色やプリセット、サイドバー形式の変更だけであればコード修正は不要です。管理画面からオンラインで設定できるほか（[ユーザーマニュアル › 外観](../../../manual/foundation/appearance.md)）、`config.yml` の `client.*` でも指定できます（項目一覧は [設定リファレンス](../../reference/configuration.md) を参照）。本ページではスタイル設計、テーマコードのカスタマイズ、実行時 API に焦点を当てます。

## テーマの仕組みと標準プリセット

`client/styles.css` がテーマプリセットの CSS 変数を Tailwind CSS v4 に接続します。

- **実行時切り替えの仕組み**：`AppThemeProvider` が `<html>` に `data-theme="<id>"` を設定し、`next-themes` が `.light` / `.dark` クラスと `color-scheme` を制御します。`@theme inline` によりセマンティックユーティリティが実行時変数へ直接マッピングされます（例：`bg-card` は `var(--card)`、`p-4` は `calc(var(--spacing) * 4)`）。
- **影の実行時アダプター**：Tailwind は標準で名前付きシャドウを静的値にコンパイルします。`client/styles.css` では `@theme` 内で `--shadow-2xs` から `--shadow-2xl` を `initial` にリセットし、`@utility shadow-*`（`@apply shadow-(--shadow-*)`）として再定義することで、実行時変数と `ring-*` との合成を両立しています。
- **プリセットのインポート順序**：`client/styles.css` では必ず `@import './theme/themes/default.css'` を先頭に記述してください。未適用時のフォールバックとなる素の `:root` と `:root.dark` を定義しているのは `default.css` だけです。

デフォルトテンプレートには、色・フォント・影が同一で密度と行間のみ異なる 2 つのプリセットが同梱されています。

| プリセット ID | 画面表示名 | 役割 | `--spacing` | 行間 |
| --- | --- | --- | --- | --- |
| `compact` | コンパクト（Compact） | `themePresets` 先頭。既定かつ組み込みフォールバック | `0.225rem` | Tailwind 標準よりやや詰め |
| `default` | ゆったり（Spacious） | 余白にゆとりのある代替プリセット | `0.25rem` | Tailwind 標準行間 |

`default` はブラウザ保存値や `config.yml` との互換性のため ID を維持していますが、画面ラベルは「既定」ではなく「ゆったり（Spacious）」としているため変更しないでください。また `compact.css` では `--spacing` と `--text-*--line-height` に加え、固定ピクセル前提の 2 要素に密度補正を入れています。`[data-slot='switch']` は `default` / `sm` サイズごとに `calc(var(--spacing) * ...)` でトラック幅と高さを再計算し、`[data-slot='chart']:has(.recharts-pie)` は局所的に `--spacing: 0.25rem` に戻して円グラフのリングが細くなりすぎるのを防ぎます。

## セマンティック変数を使ったスタイル設計

### セマンティックカラーとサーフェス階層

業務ページやコンポーネントでは、`bg-blue-600` や `text-gray-500` のような固定パレットや 16 進カラーを使わず、常にセマンティッククラスを使用します。

| 用途 | 推奨するセマンティッククラス・変数 | 避けるべき指定 |
| --- | --- | --- |
| ページ背景 | `bg-background` | `bg-white`、`bg-gray-50` |
| カード・パネル | `bg-card text-card-foreground` | `bg-white` |
| オーバーレイ（ダイアログ、ドロワー、メニュー） | `bg-popover text-popover-foreground` | 固定背景色 |
| 補助面・補足テキスト | `bg-muted`、`text-muted-foreground` | `bg-gray-100`、`text-gray-500` |
| 本文・プライマリアクション | `text-foreground`、`bg-primary text-primary-foreground`、`text-primary` | `text-black`、`bg-blue-600` |
| ホバー・強調項目 | `hover:bg-hover`、`bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| 破壊的操作・エラー | `text-destructive`、`bg-destructive/10`（ダークは `/20`） | `bg-red-500` |
| 枠線・入力枠・フォーカス | `border`（標準 `border-border`）、`border-input`、`ring-ring` | `border-gray-200` |
| チャート系列 | `fill-chart-1`〜`fill-chart-5`、`var(--chart-1)`〜`var(--chart-5)` | ハードコードされた色 |
| サイドバー | `bg-sidebar`、`text-sidebar-foreground`、`border-sidebar-border` | サイドバー内での `--card` 上書き |

次の 4 つの配色ルールを守ってください。

- **明るさではなく階層でサーフェスを選ぶ**：`bg-background`（ページ）→ `bg-card`（カード・パネル）→ `bg-popover`（ポップオーバー・ダイアログ）。サイドバーが `inset` スタイルのときはレイアウトがコンテンツ領域の `--background` を自動的に `var(--card)` へ再マッピングするため、セマンティッククラスを使えば `dark:` を手書きせず全モード・全レイアウトに追従します。
- **`--destructive-foreground` は存在しない**：破壊的ボタンやアラートは半透明の `bg-destructive/10`（ダークでは `/20`）の上に `text-destructive` を描画します。`--destructive` 自体が各サーフェス上で十分なコントラストを持つように調整してください。
- **区切り線と入力欄の枠線を使い分ける**：`--border` はカードやテーブルの区切り用に `--input` より淡く設定されています。フォーム入力欄では視認性を保つため `border-input` を維持してください。
- **ステータスバッジとチャート**：列挙ステータスは `#components/status-badge` の `<StatusBadge>`（`tone` は `'neutral'`、`'info'`、`'warning'`、`'success'`。内部で `--status-success*` や `--status-warning*` を参照）を使い、塗りつぶしの `<Badge>` で表現しないでください。Recharts の `ChartConfig` では `'var(--chart-1)'`〜`'var(--chart-5)'` を指定します（`--chart-1` は標準で `var(--primary)` に追従します）。

### 余白、文字サイズ、角丸、影、グローバルスタイル

- **テーマのスケールに沿う**：余白・サイズ・文字サイズ・角丸・影は標準の Tailwind クラス（`p-4`、`gap-3`、`h-8`、`text-sm`、`rounded-md`、`shadow-sm`）を使います。これにより `--spacing`、`--text-*`、`--radius`（`rounded-sm`〜`rounded-4xl` は `0.6x`〜`2.6x` で自動算出）、`--shadow-*` に連動します。`pnpm lint` の UI チェックは業務ページ内の固定色や任意ピクセル値（`text-[13px]`、`p-[7px]` など）を検出します。やむを得ず固定値を使う場合は直前の行に `// ui-component-exception: <reason>` を添えてください。
- **フォントと最大コンテンツ幅**：`body`、`h1`〜`h6`、`code`/`pre` には `--font-sans`、`--font-heading`、`--font-mono` がすでに適用されています。本文最大幅は `--app-content-max-width`（既定 `1440px`、`--spacing` の影響を受けない）で決まり、幅いっぱいに広げたいページはルート定義に `layout: 'fullWidth'` を指定します（[ページとメニュー](pages-and-menus.md) を参照）。
- **`client/styles.css` のグローバル規定を活かす**：クリック可能なコントロールのポインターカーソル（無効状態を除く）、統一された 2px のフォーカスリング（個別コントロールを `focus-visible:ring-*` で上書きしないでください）、テーブル見出しとホバー行の `--hover` 背景、コンパクトな Badge 寸法、スクロール時のみ現れる細いスクロールバー（`[data-scrolling]`）はすでに全体適用されています。横スクロールバーを常時表示したい幅広テーブルやボードには `.scroll-shown` クラスを付けてください。

## ブランド主色の変更とカスタムプリセット追加

### ブランド主色または既存プリセットの調整

既定の青色だけを自社のブランドカラーへ差し替えたい場合、新しいプリセットを増やす必要はありません。

1. **2 つの標準プリセットを同時に更新する**：`client/theme/themes/compact.css` と `client/theme/themes/default.css` のライト・ダーク双方で `--primary` と `--primary-foreground`（必要に応じて `--accent`、`--accent-foreground` も）を変更します。`--ring`、`--chart-1`、`--sidebar-primary`、`--sidebar-primary-foreground` は `var(--primary)` を参照しているため自動連動します。
2. **2 プリセット一致契約を守る**：`tests/client/theme-tokens.test.ts` は、`compact.css` と `default.css` がライト・ダーク双方で寸法変数（`--spacing`、`--radius`、`--text-*`）以外は**完全に一致**することを検証します。色・フォント・影・`--app-content-max-width` を変える場合は必ず両ファイルを揃えてください。フォントを変更する際は各プリセットルールに `--font-heading` を残し、対象言語のフォールバックフォントを含めます。
3. **モバイルブラウザ上部色と初期ローダー色を同期する**：主色を変えたら、`client/theme/theme-preferences.ts` の `THEME_COLORS`、`index.html` の `<meta name="theme-color">`、および `.app-bootstrap-loading` の初期カラーも合わせて更新し、初期描画時の色ずれを防ぎます。

### カスタムテーマプリセットを追加する

既存プリセットに加えて切り替え可能な独自テーマ（例：`brand`）を追加するには、次の 5 ステップを実行します。`package.json#imports` には **`#theme/*` エイリアスが存在しない** ため、`client/theme/` 配下は相対パスでインポートしてください。

1. **4 つの正確なセレクターで CSS ファイルを作成する**：ベースにしたい密度に応じて `compact.css` または `default.css` を `client/theme/themes/brand.css` にコピーします（ファイル名はプリセット ID と一致させ、小文字英数字とハイフンのみ使用）。`default.css` からコピーした場合は、**素の `:root` と `:root.dark` セレクターを必ず削除**してください。ライト側には 32 色のコアカラー・4 色のステータスカラー・フォント・文字サイズ・余白・角丸・影・`--app-content-max-width` のすべてを定義し、ダーク側には 32 色のコアカラーと 4 色のステータスカラーを定義します。以下の 4 セレクター（シングルクォート含む）はテストで文字列完全一致検証されるため、そのまま記述してください。

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* compact.css または default.css の全変数をコピーし、色や角丸を調整 */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... 残りのコアカラー、ステータスカラー、フォント、文字サイズ、余白、影、--app-content-max-width */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... ダークモード用の 32 コアカラーと 4 ステータスカラー */
}
```

2. **`client/styles.css` にインポートを追加する**：`default.css` と `compact.css` の後ろへ追記します。

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **`client/theme/theme-presets.ts` に登録する**：配列末尾へ追加し、`compact` は先頭のまま維持します（先頭要素はフォールバックとしてテンプレートテストが参照します）。この配列は UI の切り替えメニューとサーバー側 `server/config/client.ts` の双方が読み込み、`ThemePresetId` 型および `client.app.defaultTheme` の検証へ自動反映されます。

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **`client/locales/*.ts` に表示名を追加する**：`en-US.ts`、`zh-CN.ts`、その他必要なロケールファイルで `appearance.themes` を拡張します。既存のシステム外観文言を消さないよう、**必ずシステムグループをスプレッドしてから追記**してください（[多言語対応](i18n.md) を参照）。

```ts
// client/locales/en-US.ts
const enUS = {
  ...systemEnUS,
  ...fileUi,
  appearance: {
    ...systemEnUS.appearance,
    themes: {
      ...systemEnUS.appearance.themes,
      brand: 'Brand Green',
    },
  },
};
```

5. **組み込みメニューを活用し、必要に応じてブラウザ色を同期する**：登録するとアカウントメニューの「テーマ」サブメニューおよび「個人設定 › 設定」のプレビューカード（`.theme-preview[data-theme='brand']` を利用）に自動表示されるため、独自の切り替え UI は不要です。新プリセットを既定テーマにして主色が大きく変わる場合は、前述のとおり `THEME_COLORS` と `index.html` も更新します。

### カスタムプリセットを削除する

独自プリセットを削除するときは、`client/theme/theme-presets.ts` の登録、`client/styles.css` の `@import`、`client/theme/themes/<id>.css` ファイル、各ロケールの `appearance.themes.<id>` をまとめて削除します。`config.yml` や管理画面の外観設定にその ID が残っていれば更新してください。ユーザーブラウザに残存する古い ID は起動時に無視されて既定プリセットへ自動フォールバックするため、データ移行は不要です。組み込みの `compact` と `default` は削除・並べ替えをしないでください。

## 実行時の外観読み取りと切り替え

### useAppTheme の利用と優先順位

`AppThemeProvider` は `client/react-providers.ts` により `'root'` レイヤー（`name: 'theme'`）へマウントされます。コンポーネントからは `useAppTheme()` で読み取り・変更を行います。

```tsx
import { Button } from '#components/ui/button';
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <Button
      variant="outline"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} ({mode})
    </Button>
  );
}
```

- **`useTheme()` ではなく `useAppTheme()` を使う**：`client/theme/index.ts` は `next-themes` の `useTheme()` も再エクスポートしていますが、`useTheme().setTheme()` は現在ブラウザのローカル状態しか変えず、ログイン中アカウントへ保存されません。外観変更は必ず `useAppTheme()` 経由で行い、`localStorage` や `<html>` 属性を直接操作しないでください。
- **`AppThemeProvider` に `defaultTheme` prop を直接渡さない**：初期描画前の `initializeTheme()` は React の prop を参照できないため、マウント時にテーマがちらつきます。既定値は `config.yml` の `client.app.defaultColorScheme` / `client.app.defaultTheme` または「システム設定 › 外観」で指定してください。

配色モードとプリセットはそれぞれ独立して次の優先順位で解決されます。

| 優先順位 | 配色モード（`mode`） | テーマプリセット（`preset`） |
| --- | --- | --- |
| 1. ログイン中アカウント設定 | ユーザー設定 `theme.mode` | ユーザー設定 `theme.preset` |
| 2. ブラウザキャッシュ（未ログインまたは初期描画） | `localStorage` の有効値 | `localStorage` の登録済み ID |
| 3. アプリ既定設定 | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. 組み込みフォールバック | `system` | `themePresets` 先頭（`compact`） |

### 初期描画のちらつき防止、アカウント同期、タブ間分離

- **初期描画のちらつき防止**：`client/index.tsx` は React マウント前に `initializeTheme(resolveAppBase(), presetIds)` を同期実行し、デプロイパス別に分離されたキー（`nocobase:<scope>:theme:color-scheme` と `nocobase:<scope>:theme:preset`）から設定を読んで即座に `<html>` 属性と `<meta name="theme-color">` へ反映し、不正なキャッシュ値を除去します。
- **サインイン後の双方向アカウント同期**：`AppLayout` 内の `ThemeAccountSync` が `theme.mode` と `theme.preset` を `@nocobase/app-plugin-users/client/preferences`（`useUserPreferenceStore`）と双方向同期します。設定を保存していないアカウントは同じブラウザの前回ログイン者の選択を引き継がず、アプリ既定値へフォールバックします。
- **サインイン中のタブ間分離と保存失敗ロールバック**：サインイン中は、別タブで他アカウントが共有 `localStorage` を書き換えても現在タブの外観が乗っ取られないよう、`AppThemeProvider` が `StorageEvent` 同期を遮断します（未ログインのゲスト状態ではタブ間同期を維持）。オンライン保存に失敗した場合、`ThemeAccountSync` は `useToaster()` でエラーを表示し、保存前のモードとプリセットへ自動ロールバックします。

## 検証とトラブルシューティング

テーマ変数、プリセット、スタイルを変更したら次の 3 ステップで確認します。

1. **テーマとロケールの契約テストを実行する**：

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` は登録済み全プリセットの 32 コアカラーおよび非カラー変数の網羅性、4 セレクターの一致、`compact` と `default` の寸法以外の一致を検証し、実際に Tailwind で `client/styles.css` をコンパイルして全ユーティリティが実行時 `var(--...)` 変数を参照していることを確認します。`pnpm lint` は業務ページの固定色や任意ピクセル値を検出します。

2. **組み込みのインタラクティブ確認ページを使う**：`pnpm dev` を起動した状態で `<アプリのマウント URL>/tests/fixtures/theme-tokens.html`（例：`http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`）を開きます。サイドバー、テーマメニュー、ボタン、入力欄、オーバーレイ、カード、チャート配色、全角丸と影を 1 画面で確認できます。
3. **コントラストと表示密度を目視確認する**：アプリ上でライト / ダークと `compact` / `default`（および独自プリセット）を切り替え、本文と `--primary-foreground` の可読コントラスト、チャート系列と `--card` の `3:1` 以上のコントラスト、さらにスイッチ、ダイアログ、ステータスバッジ、モバイル幅での崩れがないか点検します。

## 関連ドキュメント

- shadcn Base UI 規約、グローバル React Provider、UI Library 連携：[フロントエンドコンポーネント](components.md)
- クライアント 2 系統設定と `server/config/client.ts` 上書き仕組み：[設定](configuration.md)
- `client/locales/` の保守とシステム文言グループの拡張：[多言語対応](i18n.md)
- `client.app.*` と `client.layout.*` の設定項目一覧：[設定リファレンス](../../reference/configuration.md)
- 管理画面からのアプリ名、Logo、透かし、既定外観、サイドバー形式設定：[ユーザーマニュアル › 外観](../../../manual/foundation/appearance.md)
