---
title: クライアント多言語対応
metaDescription: NocoBase 3 のクライアント翻訳の構成、client/locales/system/ の読み取り専用ルール、アプリロケールファイルでのプラグイン文言上書き、locales/index.ts への言語登録、pnpm nocobase locales check による検証を解説します。
---

アプリの文言は `client/locales/` で整理し、既存の翻訳と言語切り替えの仕組みを再利用して、メニュー、フォーム、空の状態、エラーフィードバックを統一します。外観やテーマプリセットについては [テーマとスタイル](themes-and-styles.md)、サーバーが生成するメッセージや通知については [サーバー多言語対応](../server/localization.md) を参照してください。

## エージェントを使う場合

```text
プロジェクト機能の英語と中国語の文言をそろえてください。

client/locales/system/ は変更せず、すべての業務文言を client/locales/en-US.ts と client/locales/zh-CN.ts に配置してください。
メニュー、ボタン、フィールドのヒント、空の状態、成功とエラーのフィードバックを網羅し、翻訳キーが画面に見えないようにしてください。
数値と日付は現在の言語に合わせて書式化し、保存された値や業務上のタイムゾーンのルールは変えないでください。
既存の言語の切り替えを再利用し、ユーザーが保存した設定を保持し、新しいブラウザーのコンテキストで既定の動作を確認してください。
pnpm nocobase locales check、型チェック、app-locale-coverage テストを実行し、ブラウザーで両方の言語を確認して、検証できなかったことを報告してください。
```

## ロケールファイル構成と system ディレクトリの読み取り専用ルール

### 文言はアプリのロケールファイルに置く

| 場所 | 役割 |
| --- | --- |
| `client/locales/system/*.ts` | **読み取り専用のテンプレート文言**（シェル、`auth.*` サインイン画面、共有コンポーネント、ホームページ）。テンプレートアップグレード時に置き換えられる |
| `client/locales/en-US.ts` | アプリの英語文言。`system/en-US.ts` を展開し、業務グループと `overrides` を追加して `AppResource` 型をエクスポートする |
| `client/locales/zh-CN.ts` | `AppResource` 型を付けた中国語文言。キーの過不足があると TypeScript コンパイルで検出される |
| `client/locales/index.ts` | ブラウザーで利用できるロケール一覧（`LocaleLoaders`）。言語ごとに動的な `import()` を 1 つ定義する |
| `server/locales/` | サーバーが生成するテキスト（`AppServerResource`）と `server/locales/index.ts` のローダー |

`client/locales/system/` は直接編集せず、業務キーも追加しないでください。テンプレートのアップグレードでは `system/` が置き換えられるため、アプリ固有の文言と分離しておくことで安全にアップグレードできます。

`client/locales/en-US.ts` や `zh-CN.ts` に同名のトップレベルグループを書くと、システム側のグループと深いマージはされず丸ごと置き換わります。`navigation`、`actions`、`appearance` などの共有グループにキーを追加または言い換えるときは、先にシステム側のグループを展開してください。

```ts
// client/locales/en-US.ts (excerpt)
import type { LocaleResource } from '@nocobase/i18n';
import systemEnUS from './system/en-US.js';

const enUS = {
  ...systemEnUS,
  navigation: {
    ...systemEnUS.navigation,
    projects: 'Projects',
  },
  projects: {
    title: 'Projects',
    count_one: '{{count}} project',
    count_other: '{{count}} projects',
    create: {
      success: 'Created project "{{name}}"',
    },
  },
};

export type AppResource = LocaleResource<typeof enUS>;
export default enUS;
```

```ts
// client/locales/zh-CN.ts (excerpt)
import type { AppResource } from './en-US.js';
import systemZhCN from './system/zh-CN.js';

const zhCN: AppResource = {
  ...systemZhCN,
  navigation: {
    ...systemZhCN.navigation,
    projects: '项目',
  },
  projects: {
    title: '项目',
    count_one: '{{count}} 个项目',
    count_other: '{{count}} 个项目',
    create: {
      success: '已创建项目“{{name}}”',
    },
  },
};

export default zhCN;
```

React コンポーネント内では `@nocobase/i18n/client` の `useTranslation()` を使います（`react-i18next` や `i18next` から直接インポートしないでください）。

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export function ProjectCount({ count }: { count: number }) {
  const { t } = useTranslation();
  return <span>{t('projects.count', { count })}</span>;
}
```

文章を組み立てるときは断片を連結せず補間（`{{name}}`、`{{count}}`）を使い、件数に依存する文言にはすべてのロケールで構造をそろえるため `_one` と `_other` の両方を定義します。テーブル列、選択肢、Zod スキーマなどを `useMemo` で生成する場合は依存配列に `t` を含め、言語切り替え時にラベルが即座に更新されるようにします。

### パッケージを編集せずにプラグインの文言を上書きする

プラグインが描画するテキスト（メニュー名、設定タイトル、ボタンなど）はプラグイン独自の名前空間に属します。プロダクトに合わせて言い回しを変える場合は、`client/locales/system/` や `node_modules/` を編集せず、アプリのロケールファイル（`client/locales/en-US.ts`、`client/locales/zh-CN.ts` など）にプラグインのパッケージ名ごとの `overrides` を追加します。

```ts
// client/locales/zh-CN.ts (excerpt)
const zhCN: AppResource = {
  ...systemZhCN,
  // アプリの業務グループ...
  overrides: {
    '@nocobase/app-plugin-users': {
      nav: { users: '成员' },
    },
  },
};
```

`overrides` はすべての名前空間が登録されたあとに適用されるため、アプリの文言が常に優先されます。`en-US.ts` が `AppResource` を定義しているため、`en-US.ts` に `overrides` を追加したらほかのロケールファイルにも同じ構造をそろえて型チェックを通してください。上書き前に `node_modules/<package-name>/dist/client/locales/en-US.js` などで公開キーを確認します。

### データを書式化し、サーバーの文言を扱う

`@nocobase/i18n/client` の `useLocale()` で現在のロケールを取得し、`locale` に依存する `useMemo` の中で `Intl.NumberFormat`、`Intl.DateTimeFormat`、`Intl.Collator` を生成します。表示書式と業務タイムゾーンは別問題であり、言語切り替えで保存済みの日付を変更したり、日付のみの値をタイムゾーン付きのタイムスタンプにずらしたりしてはいけません。

API エラーはステータスコードと安定した `reason` をアプリの翻訳文言に対応付け、開発者向けの `error.message` をそのまま表示しないでください。サーバーが生成するエラー、メール、通知は `server/locales/` に置き、受信者のロケールで翻訳します。詳しくは [サーバー多言語対応](../server/localization.md) を参照してください。

## ロケールの登録と既定言語の設定

### locales/index.ts に言語を登録する

ブラウザーの言語ピッカーに表示される言語は、アプリ自身の `client/locales/index.ts` で決まります。プラグイン側に翻訳ファイルを追加しただけでは、アプリの言語選択肢には増えません。

新しい言語（例：`ja-JP`）を追加する手順は次のとおりです。

1. 既存のシステムロケールファイルをコピーして翻訳した `client/locales/system/ja-JP.ts` と、`./system/ja-JP.js` を展開する `client/locales/ja-JP.ts` を作成します。翻訳漏れを型チェックで検出できるよう `AppResource` を付けます（段階的に翻訳する場合は `@nocobase/i18n` の `PartialLocaleResource<typeof enUS>` を使えます）。
2. 表示中の言語だけをダウンロードするよう、`client/locales/index.ts` に動的ローダーを登録します。

```ts
// client/locales/index.ts
import type { LocaleLoaders } from '@nocobase/i18n';

const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'ja-JP': () => import('./ja-JP.js'),
};

export default locales;
```

3. サーバーが生成する文言もその言語に対応させたい場合は、`server/locales/ja-JP.ts`（`AppServerResource` 型）を追加し、`server/locales/index.ts` にローダーを登録します。
4. `client/components/date-picker.tsx` の `interfaceDateLocale` に対応する `date-fns` ロケールを割り当てます。未登録のままだとカレンダーの月名が英語のままになります。

### locales check でクライアントとサーバーの整合性を確認する

クライアント側またはサーバー側で言語を追加、削除したら、組み込み CLI チェックを実行します。

```bash
pnpm nocobase locales check
```

このコマンドは `client/locales/index.ts` と `server/locales/index.ts` に登録された言語一覧を比較し、片方にしか宣言されていない言語があれば終了コード 0 以外で終了します。クライアント専用の言語であっても画面の切り替え自体は動作します（サーバーは英語にフォールバックし、言語コントロールに案内が表示されます）が、`locales check` は不一致として報告します。なお、このチェックは言語一覧の一致を確認するものであり、各キーの翻訳網羅性は検証しません。

### 既定の言語と実行時の切り替えを設定する

起動時の既定ロケールは `config.yml` で設定します（`APP_DEFAULT_LOCALE` で上書きでき、**System settings › Appearance** からは再起動なしでライブ変更できます）。

```yaml
i18n:
  defaultLocale: zh-CN
```

起動時のロケール解決は次の順で行われます。

```text
訪問者が保存した localStorage の選択  →  i18n.defaultLocale  →  en-US
```

ブラウザーの `navigator.language` は意図的に参照されず、既定値もユーザー選択として `localStorage` に書き込まれないため、`defaultLocale` の変更は明示的に言語を選んでいない訪問者へすぐ反映されます。未翻訳キーは次の順でフォールバックします。

```text
使用中の言語  →  i18n.defaultLocale  →  en-US
```

`@nocobase/app-plugin-i18n` がアカウントメニューの言語スイッチャー（`client/layouts/components/language-switcher.tsx`）を提供します。現在の言語の読み取りには `useLocale()` を使い、独自 UI からプログラム的に言語を切り替えて保存する必要がある場合は、`useLocale().setLocale`（メモリ上の表示のみ変更）ではなく `@nocobase/app-plugin-i18n/client` の `useAppLocale()` を呼び出します。シェルをカスタマイズする場合も、サーバーセッションをブラウザー選択に同期する `client/layouts/app-layout.tsx` の `useSyncServerLocale()` は残してください。

## 翻訳を検証する

アプリのルートでロケール網羅性、言語一覧の整合性、型チェックを実行します。

```bash
pnpm exec vitest run tests/client/app-locale-coverage.test.ts
pnpm exec tsc -p tsconfig.json --noEmit
pnpm nocobase locales check
```

- `tsc` はロケールファイル間のキーの過不足（`AppResource` の構造不一致）を検出しますが、`t('...')` に渡したキーの存在自体は検証しません。
- `tests/client/app-locale-coverage.test.ts` は `client/` 内のリテラル `t('...')` 呼び出し、ルートタイトル、動的キーの接頭辞を走査し、未翻訳キーを検出します。
- ブラウザーで再読み込みせずにすべての対応言語を切り替え、メニュー、空の状態、検証メッセージ、`aria-label`、複数形の件数、日付ピッカー、上書きしたプラグイン文言を確認します。`defaultLocale` は既存ユーザーの設定を消さず、新しいプライベートウィンドウで検証してください。
