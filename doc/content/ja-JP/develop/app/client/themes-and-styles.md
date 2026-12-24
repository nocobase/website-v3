---
title: テーマとスタイル
metaDescription: NocoBase 3 のセマンティックトークンによるスタイリング、compact と default プリセットの違い、client/theme/theme-presets.ts への独自プリセット登録、ブランドと外観の既定設定を解説します。
---

業務の画面は、アプリの既存の shadcn コンポーネントとセマンティックなテーマのトークンで作ります。色、間隔、フォント、角の丸みはテーマのファイルで変更し、一覧、フォーム、ダイアログがまとめて追従するようにします。NocoBase UI Library のコンポーネントと業務ブロックも、同じコンポーネントの慣習に従います。

製品カタログの例は、既定のテンプレート `1.0.0-beta.85` を使います。製品の一覧、編集のダイアログ、3 つのプリセットが含まれます。製品の編集はメモリに残り、再読み込みでリセットされます。見た目の設定は、テンプレートのブラウザーのストレージの仕組みを使います。各機能を試す前に [サンプルを実行](#サンプルのソースとセットアップ) できます。

## カラーモードとテーマのプリセット

見た目には、独立した 2 つの設定があります。

- **カラーモード**：`light`、`dark`、`system` のいずれかで、ライトとダークのどちらのルールを使うかを選びます。`system` はオペレーティングシステムに従います。
- **テーマのプリセット**：パレット、フォント、密度、角の丸み、影。各プリセットはライトとダークの両方のモードに対応します。プリセットを選んでも、カラーモードは変わりません。

既定のテンプレートには 2 つのプリセットが含まれます。色（32 のコアトークンと 4 つのステータストークン）、フォント、影、`--app-content-max-width`（`1440px`）は共通で、密度だけが異なります。

| プリセット ID | 表示名 | 役割 | `--spacing` | `--radius` | 行の高さ |
| --- | --- | --- | --- | --- | --- |
| `compact` | Compact | `themePresets` の先頭：既定かつフォールバック | `0.225rem` | `0.5rem` | Tailwind 既定より引き締めた設定 |
| `default` | Spacious | ゆとりのある代替プリセット。`default.css` が単独の `:root` と `:root.dark` のフォールバックも担う | `0.25rem` | `0.5rem` | Tailwind 既定 |

`default` は履歴上残っているプリセット ID であり、既定を自動選択する指示ではないため、ラベルは **Spacious** になっています。以下の例では独自の `brand` プリセットも登録しています。

これらのファイルはアプリのテンプレートに属し、アプリで管理できます。

| ファイル | 役割 |
| --- | --- |
| `client/theme/themes/*.css` | プリセットごとのライト、ダーク、`.theme-preview` の CSS 変数ルール |
| `client/styles.css` | プリセットのインポート（`default.css` を先頭）と Tailwind のトークン接続 |
| `client/theme/theme-presets.ts` | プリセット一覧（`id` と `labelKey`）。クライアント UI と `server/config/client.ts` の双方から参照される |
| `client/theme/theme-provider.tsx`、`theme-context.ts`、`theme-account.tsx` | `AppThemeProvider`、`useAppTheme()`、アカウント設定の永続化とタブ間同期を担う `ThemeAccountSync` |
| `client/theme/theme-settings.tsx`、`client/pages/me/appearance.tsx` | アカウントメニューの **Theme** サブメニューと **Personal settings › Preferences** のプレビューカード |
| `client/theme/theme-preferences.ts` | ストレージキー、設定既定値の解決、起動時に呼ばれる `initializeTheme()` |

`AppThemeProvider` は、すでにアプリのルートに登録されています。業務のコンポーネントはその状態を使うだけで、別の Provider も `shadcn init` や `shadcn apply` の実行も必要ありません。

## テーマのトークンでコンポーネントを作る

### 色と操作の状態

クラスは固定の色ではなく、目的で選びます。カタログのパネルは `bg-card text-card-foreground` を使い、補足のテキストには `text-muted-foreground` を使います。

```tsx
// client/pages/products/index.tsx: panel markup inside the component
<section className='overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-sm'>
  <div className='flex flex-col gap-2 border-b border-border p-6'>
    <h2 className='font-heading text-lg font-semibold'>{t('products.inventory')}</h2>
    <p className='text-sm text-muted-foreground'>{t('products.editHint')}</p>
  </div>
  <DataTable columns={columns} data={products} pagination={false} getRowId={(product) => product.id} />
</section>
```

`DataTable` はアプリの既存のテーブルコンポーネントで、`columns` と `products` はこのページで定義しています。インポート、列の定義、データについては [製品ページのソース](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/index.tsx) を参照してください。

面と前景のクラスは組で選びます。

| 目的 | クラス |
| --- | --- |
| ページ | `bg-background text-foreground` |
| カードとパネル | `bg-card text-card-foreground` |
| 浮いている面 | `bg-popover text-popover-foreground` |
| 主要な操作 | `bg-primary text-primary-foreground` |
| 補足のテキスト | `text-muted-foreground` |
| 区切り線とエラーのテキスト | `border-border`、`text-destructive` |

ホバー、フォーカス、無効の状態をすでに扱っている既存のボタン、入力欄、ダイアログを再利用します。列挙ステータスには `#components/status-badge` の `StatusBadge` を使い、`--status-success`、`--status-success-background`、`--status-warning`、`--status-warning-background` や `--primary`、`--muted` のトークンに従います。検証に失敗したときは、色だけに頼らず、`aria-invalid` を設定してエラーメッセージを表示します。[編集フォームのソース](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/edit.tsx) を参照してください。

**Light → Compact** を選び、パネル、テーブル、ステータスのバッジを確認します。続いて **Dark** を選ぶと、同じコンポーネントがダークのトークンを使います。

![Compact プリセットでの製品一覧とセマンティックな色](https://static-docs.nocobase.com/v3/core/themes-and-styles/compact-light.png)

### 間隔、角の丸み、フォント

寸法にもテーマのユーティリティを使います。上の例では、`p-6` は `--spacing` を、`rounded-lg` は `--radius` を、`shadow-sm` は `--shadow-sm` を読み取ります。見出しには `font-heading`、本文には `font-sans`、コードや SKU には `font-mono` を使います。

```tsx
// client/pages/products/index.tsx: contents of the SKU column
<code className='text-sm text-muted-foreground'>{row.original.sku}</code>
```

`text-sm` は、フォントサイズのトークンと行の高さのトークンの両方を使います。合わない固定の高さのままフォントサイズを変えると、入力欄やボタンのテキストが切れることがあるため、密度を調整するときはこれらの操作を確認してください。

**Spacious** を選ぶと、色はそのままでテーブルとパネルの間隔が広がります。**Brand** では、セリフ体の見出しと大きな角の丸みも示しています。[独自プリセットを登録する](#独自プリセットを登録する) を参照してください。

![Spacious プリセットでの製品一覧](https://static-docs.nocobase.com/v3/core/themes-and-styles/default-light.png)

## テーマのプリセットをカスタマイズする

### 既存のプリセットを変更する

その CSS ファイルを直接編集します。この例では、`compact.css` の `--spacing` をテンプレートの `0.225rem` から `0.21rem` に変えています。

```css
/* client/theme/themes/compact.css: a token in the existing rule */
:root[data-theme='compact'],
.theme-preview[data-theme='compact'] {
  /* Retain the other tokens. */
  --spacing: 0.21rem;
}
```

**Compact** を選ぶと、[Compact のスクリーンショット](#色と操作の状態) のように、製品のパネル、ボタン、テーブルが詰まります。`.theme-preview` は、見た目の選択のサムネイルにも同じトークンを適用します。

テンプレートの Compact と Spacious のプリセットは、色、フォント、影を共有し、密度だけが異なります。`tests/client/theme-tokens.test.ts` が `compact.css` と `default.css` の色、フォント、影の一致を検証するため、共通のパレットやフォントを更新するときは両方のファイルを変更します。別の見た目を並べて残したい場合は、別のプリセットを追加します。ブラウザーやアカウントの設定と構成が ID を参照しているため、既存の ID は変えないでください。

[Compact プリセットのソースを見る](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/themes/compact.css)

### 独自プリセットを登録する

完全なプリセット（`compact.css` または `default.css`）を `client/theme/themes/brand.css` にコピーし、そのセレクターの ID を `brand` に変えます。32 の色トークン、ステータストークン、色以外のトークンをすべて残してから、必要な値を調整します。下の抜粋は一部の変更を示しています。残りのトークンは [Brand プリセットの全体](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/themes/brand.css) に含まれています。

```css
/* client/theme/themes/brand.css: excerpt */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Retain the remaining tokens from the complete preset. */
  --font-heading: var(--font-serif);
  --spacing: 0.25rem;
  --radius: 0.75rem;
  --primary: #0f766e;
  --primary-foreground: rgb(255 255 255);
  --accent: #f0fdfa;
  --accent-foreground: #115e59;
  --ring: var(--primary);
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  /* Retain the full set of dark color tokens. */
  --primary: #5eead4;
  --primary-foreground: #042f2e;
  --accent: #134e4a;
  --accent-foreground: #99f6e4;
  --ring: var(--primary);
}
```

値は HEX、RGB、OKLCH などの完全な CSS の色で、追加の `hsl()` で包みません。背景と前景は一緒に調整し、ライト、ダーク、`.theme-preview` のセレクター（`--font-heading: var(--font-sans)` や `--sidebar: var(--card)` などのエイリアス宣言を含む）を網羅します。新しいプリセットに単独の `:root` や `:root.dark` のルールを含めないでください。それらを持てるのは `default.css` だけです。

続いて、プリセットを 3 か所に接続します。

1. `client/styles.css` で、既存のプリセットのあとにインポートします。`default.css` は先頭のままにします。

   ```css
   @import './theme/themes/default.css';
   @import './theme/themes/compact.css';
   @import './theme/themes/brand.css';
   ```

2. `client/theme/theme-presets.ts` に追加します。`compact` は先頭（組み込みフォールバック）のままにします。

   ```ts
   // client/theme/theme-presets.ts
   export const themePresets = [
     { id: 'compact', labelKey: 'appearance.themes.compact' },
     { id: 'default', labelKey: 'appearance.themes.default' },
     { id: 'brand', labelKey: 'appearance.themes.brand' },
   ] as const;

   export type ThemePresetId = (typeof themePresets)[number]['id'];
   ```

3. 既存の翻訳を残したまま、アプリのロケールファイルを拡張します（`client/locales/system/` は編集しません）。英語のエントリーを下に示します。ほかのロケールでも同じように `appearance.themes` を拡張します。[クライアント多言語対応](localization.md) を参照してください。

   ```ts
   // client/locales/en-US.ts: a field in the enUS object
   appearance: {
     ...systemEnUS.appearance,
     themes: { ...systemEnUS.appearance.themes, brand: 'Brand' },
   },
   ```

`client/theme/theme-presets.ts` に登録すると、シェルや設定ページのコンポーネントを変更しなくても、すべての組み込み外観 UI に自動で表示されます。

- **System settings › Appearance**（`/settings/appearance`）：`server/config/client.ts` が `themePresets` を直接読み込んで `client.app.defaultTheme` の列挙候補を生成するため、管理者はサムネイルプレビュー付きで既定プリセットを選べます。
- **Personal settings › Preferences**（`/me/preferences`）：`themePresets` の各項目を独立した `.theme-preview` カードとして描画します。
- **Account menu › Theme**：登録順で全プリセットを一覧表示します。

[スタイルシートの入口](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/styles.css)、[プリセットの一覧](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/theme-presets.ts)、[ロケールのソース](https://github.com/nocobase/docs-examples-v3/tree/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/locales) に、実装の全体があります。

**Brand** を選んでから **Light** と **Dark** を選ぶと、主要な色、見出しのフォント、角の丸みが一緒に変わる様子が見られます。

![ライトモードの Brand プリセット](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-light.png)

![ダークモードの Brand プリセット](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-dark.png)

## 実行時に見た目を読み取って変更する

### useAppTheme でアカウント同期付きのカラーモードとプリセットを切り替える

現在のテンプレートでは、`client/theme/index.ts` から `useAppTheme()` をインポートします。`mode`（`'light' | 'dark' | 'system'`）、`resolvedMode`（`'light' | 'dark'`）、`preset`、`setMode()`、`setPreset()` を返し、変更すると即座に画面と初回描画用キャッシュへ反映され、`ThemeAccountSync` を通じてサインイン中アカウントの設定（`/api/users/me/preferences` の `theme.mode` と `theme.preset`）にも保存されます。

```tsx
import { useAppTheme } from '../../theme/index.js';
import { themePresets } from '../../theme/theme-presets.js';
import { Button } from '#components/ui/button';

// AppThemeProvider 配下のコンポーネント内
const { mode, resolvedMode, preset, setMode, setPreset } = useAppTheme();

{(['light', 'dark', 'system'] as const).map((nextMode) => (
  <Button
    key={nextMode}
    variant={mode === nextMode ? 'default' : 'outline'}
    aria-pressed={mode === nextMode}
    onClick={() => setMode(nextMode)}
  >
    {t(`appearance.${nextMode}`)}
  </Button>
))}

{themePresets.map(({ id, labelKey }) => (
  <Button
    key={id}
    variant={preset === id ? 'default' : 'outline'}
    aria-pressed={preset === id}
    onClick={() => setPreset(id)}
  >
    {t(labelKey)}
  </Button>
))}
```

`system` モードで実際に適用されているライトかダークかを判定するには、`mode === 'dark'` ではなく `resolvedMode`（ブラウザー側の状態だけ読む場合は `next-themes` の `useTheme().resolvedTheme` も可）を使います。`next-themes` の `useTheme().setTheme()` は現在のブラウザーだけを更新しアカウントには保存しないため、ユーザー操作用の切り替えには `useAppTheme()` を使ってください。

業務のコンポーネントで、ストレージキー（`nocobase:<scope>:theme:color-scheme`、`nocobase:<scope>:theme:preset`）や `<html>` の属性を直接操作したり、見た目の選択の 2 つ目のコピーをローカル状態に持ったりしないでください。

![システムモードで、ライトの見た目が適用されている状態](https://static-docs.nocobase.com/v3/core/themes-and-styles/system-light.png)

![Brand とそのダークのサムネイルが表示された見た目のパネル](https://static-docs.nocobase.com/v3/core/themes-and-styles/appearance-preview.png)

[サンプルアプリの外観切り替えコンポーネントを見る](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/pages/products/appearance-controls.tsx)

## ブランドと見た目の既定値を設定する

### 既定の外観とブランド資産を設定する

アプリの既定外観とブランド情報は、`app-brand.tsx`、`sidebar-footer.tsx`、`index.html` を直接編集するのではなく、**System settings › Appearance**、CLI、または `config.yml` の `client.app` と `client.layout` で設定します。

```bash
pnpm nocobase config set client.app.defaultColorScheme=dark client.app.defaultTheme=brand --json
```

```yaml
client:
  app:
    title: Acme Workspace
    defaultColorScheme: dark # light | dark | system
    defaultTheme: brand      # client/theme/theme-presets.ts に登録した ID
    logo:
      light: /logo-light.svg
      dark: /logo-dark.svg
      mark: /mark.svg
      markDark: /mark-dark.svg
    favicon: /favicon.svg
    watermark: ''            # 画像パスまたは URL。'' で非表示、省略時は既定の NocoBase 背景図形
  layout:
    sidebarVariant: sidebar  # sidebar | floating | inset
    sidebarFooter: default   # default | compact | false | { title, subtitle?, href? }（Professional と Enterprise）
```

`client.app.logo` には単一のパスまたは URL のほか、`{ light, dark, mark, markDark }` オブジェクトを指定できます（`light` と `dark` は展開時のサイドバー、`mark` と `markDark` は折りたたみサイドバーやサインイン画面向けで、未指定時は `light` 方向へフォールバックします）。サーバーは `title`、`favicon`、マーク URL（`og:image`、`twitter:image`）を初期 HTML に埋め込むため、クライアントの JavaScript が動く前からブラウザーのタブや共有リンクにブランドが表示されます。

`client.app.defaultColorScheme` や `client.app.defaultTheme` の代わりに `AppThemeProvider` へ `defaultTheme` プロパティを直接渡さないでください。起動時の `initializeTheme()` と React のマウント時で異なる既定値が使われるおそれがあります。

新しいプライベートウィンドウで製品のページを開きます。**Dark** と **Brand** が選択されているはずです。これはユーザーの明示的な設定を保存せずに、既定値を適用するものです。

![設定したダークの Brand の既定値を使う新しいブラウザー](https://static-docs.nocobase.com/v3/core/themes-and-styles/configured-defaults.png)

この例の初期設定に戻します。

```bash
pnpm nocobase config set client.app.defaultColorScheme=system client.app.defaultTheme=compact --json
```

[サンプルの設定を見る](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/config.example.yml)

### アカウント設定、ブラウザーキャッシュ、既定値の優先順位

カラーモードとプリセットはそれぞれ独立して解決されます。

- サインイン済みユーザーでは、`ThemeAccountSync` がアカウントに保存された設定（`theme.mode`、`theme.preset`）を優先し、未設定なら `config.yml` の既定値（`client.app.defaultColorScheme`、`client.app.defaultTheme`）、さらに組み込みのフォールバック（`system` と `themePresets` 先頭の `compact`）を使います。ブラウザーの `localStorage` はアプリのマウントパス（`resolveAppBase()`）単位で分離され、初回描画のキャッシュとして働きます。
- サインアウト状態やアカウント同期のない単独サンプルでは、ブラウザー保存値、`config.yml`、組み込みフォールバックの順に解決します。
- 無効なモードや未登録のプリセット ID は無視されます。既定値はユーザーの明示選択としてストレージに書き込まれないため、`config.yml` や **System settings › Appearance** の変更は未選択ユーザーにすぐ反映されます。

[設定の解決のソースを見る](https://github.com/nocobase/docs-examples-v3/blob/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles/client/theme/theme-preferences.ts)

## 使われているテーマを確認する

プリセットを編集したら、ライトモード、ダークモード、狭いレイアウトで、実際のページを確認します。本文、補足のテキスト、主要なボタン、キーボードのフォーカス、ダイアログには特に注意してください。前景と背景のコントラストは一緒に確認します。CSS のビルドが成功しても、読みやすさは確認できません。

**Arc desk lamp** を選び、製品名を消して、価格に `-1` を入力し、**Save** を選びます。ダイアログは入力を保ち、2 つのエラーを表示して、名前のフィールドにフォーカスを移すはずです。修正して保存すると一覧が更新され、再読み込みするとデモのデータに戻ります。Escape でキャンセルすると、ダイアログを開いた製品のリンクにフォーカスが戻ります。

![ライトの Brand プリセットでの検証エラーとフォーカス](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-error-light.png)

![ダークの Brand プリセットでの検証エラーとフォーカス](https://static-docs.nocobase.com/v3/core/themes-and-styles/brand-error-dark.png)

狭い画面では、見た目の操作が縦に並びます。幅の広いテーブルは、ページ全体を広げるのではなく、自分の領域の中でスクロールします。

サンプルのアプリのルートで、テーマとページのテストと型チェックを実行します。

```bash
pnpm exec vitest run tests/client/theme-tokens.test.ts tests/client/theme-preferences.test.ts tests/client/client-theme.test.tsx tests/client/app-locale-coverage.test.ts tests/client/products.test.tsx
pnpm exec tsc -p tsconfig.json --noEmit
```

これらのテストは、トークンの網羅性、設定のフォールバック、切り替え、フォームの操作を網羅しています。サンプルの README には、ブラウザーのテストのコマンドが記載されています。スクリーンショットと自動のアサーションに加えて、目視での読みやすさの確認も必要です。

## サンプルのソースとセットアップ

[サンプルの全体と README](https://github.com/nocobase/docs-examples-v3/tree/d2a4fc7ef80558996299c2475abeefe049aa6874/apps/themes-and-styles) には、Node.js 24 以降と pnpm 11 が必要です。依存関係は、コミットされた `pnpm-lock.yaml` で固定されています。別のディレクトリでソースを取得します。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout d2a4fc7ef80558996299c2475abeefe049aa6874
cd apps/themes-and-styles
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite --json
pnpm nocobase config check --json
pnpm dev
```

起動時に表示されるアプリの URL に `products` を付けます。`/main/` にマウントされたアプリでは、デモは `/main/products` にあります。デモのページにはサインインは不要です。SQLite はこの単独の例を実行するために使っており、テーマは特定のデータベースや外部のサービスに依存しません。既存のアプリでは、初期化し直さずに既存の設定を使ってください。

README では、各使い方をソースファイルに対応付け、ブラウザーでのチェックを示し、検証の範囲を記録しています。カタログは固定の英語のデモデータを使い、製品の API は呼び出しません。
