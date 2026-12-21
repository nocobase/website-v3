---
title: カスタムフォームページ
minimumEdition: professional
description: "steps/*.tsx で承認のステップのフォームページを書く方法: 必要になる場面、@nocobase/approval-ui のコンポーネント、よく使う書き方、インポートできるモジュール、コンパイルとプレビューと制限、経費精算の完全な例。"
---

各ステップのフォームはデフォルトでフィールド権限から自動生成され、コードは不要です。カスタムフォームページはプロフェッショナル版が提供します。デフォルトのフォームで足りない場合は、そのステップのフォームページを書きます。フォームページは React コンポーネントで、フィールドの配置と表示方法だけを担当します。フォームの状態、操作ボタン、承認の意見、送信は引き続き承認プラグインが処理し、どのフィールドを閲覧・入力できるかは引き続きフィールド権限で決まります。

ページはエージェントに書かせることも（デザイナーで **Customize the interface with the Agent** をクリックするか、アプリリポジトリでコーディングエージェントに変更させます。[エージェントでフローを作成・調整する](../../../manual/foundation/approvals/design-with-agent.md)を参照）、開発者がアプリリポジトリの承認ディレクトリで直接書くこともできます。ページのコードを書いて保存するには「Manage approval flows」権限（`approvalFlows.flows` の `manage`）が必要です。デザイナー内のコードは閲覧のみで、直接編集はできません。

## 準備

フォームページは実行中のアプリがコンパイルし、フォームページとホストページは同じ `@nocobase/approval-ui` を共有する必要があります。これはプロフェッショナル版プラグインが提供する Vite プラグイン（`@nocobase/app-plugin-approvals-pro/vite`）が担います。

NocoBase 3 のテンプレートで作成したアプリでは手動の設定は不要です。テンプレートの `vite.config.ts` が `loadAppVitePlugins()` を呼び出し、`client/plugins.ts` に登録済みのプラグインの Vite プラグインを自動で読み込むため、[プロフェッショナル版プラグインを登録](../../../manual/foundation/approvals/quickstart.md#プラグインを登録する)すれば有効になります。

アプリの `vite.config.ts` が変更されていて `loadAppVitePlugins()` を呼び出していない場合は、テンプレートと同じ書き方で `plugins` 配列に戻します。

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// createAppViteConfig(async (environment) => ({ ... })) が返す設定の中で
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
  // ...アプリに既存のほかのプラグイン
],
```

読み込まれていない場合は起動ログに通知され、各ステップはデフォルトのフォームに切り替わります。

## 書くべき場面

次のような場合はフォームページを書くのが適しています。

- フィールドをグループ化する、横に並べる、説明文を加える
- あるフィールドのコントロールを変える。たとえばボタングループや、単位や桁区切り付きの金額入力
- 入力済みの内容から計算したヒントを表示する。たとえば合計、日数、上限超過の警告
- 同じステップで、申請、差し戻し後の修正、処理、閲覧のときに異なる内容を表示する

申請フォームのフィールドの順序を変えるだけなら、`approval.json` で `startFormOrder` を設定すれば済み、ページを書く必要はありません。

| ファイル | 使われる場所 |
| --- | --- |
| `steps/start.tsx` | 申請フォーム。申請者に差し戻された後の「差し戻し後の修正」にも使われる |
| `steps/<ノードのキー>.tsx` | `flow.json` でそのキーを持つ承認、処理、CC ノード。ToDo と承認の詳細に使われる |
| 対応するファイルがないステップ | デフォルトのフォームを使う |

ノードのキーは安定した識別子です。キーを変えることはノードを削除して新たに追加することと同じなので、対応する `steps/<key>.tsx` も一緒に名前を変更する必要があります。

## 基本的な約束事

`steps/<key>.tsx` は **props を受け取らない** React コンポーネントをデフォルトエクスポートします。

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

export default function Step() {
  return <ApprovalFields />;
}
```

| 担当 | 役割 |
| --- | --- |
| 承認プラグインのページ | フォームの状態、フィールド権限、承認／差し戻し／却下などのボタン、承認の意見、送信、ページの読み込み。エラー時はデフォルトのフォームに切り替える |
| `steps/<key>.tsx` | フィールドのレイアウトと表示 |
| サーバー | ページをコンパイルしてインポートをチェックする。送信時にフィールド権限で再検証し、このステップで書き込めるフィールドだけを書き込む |

- ページは送信関数を受け取らず、ボタンや意見欄を自分で描画する必要もありません。
- ページはセキュリティの境界ではありません。ページでフィールドを隠しても権限がないことにはならず、読み取り専用のフィールドに入力欄を描画しても書き込めません。
- フィールド権限で入力が許可されていても、ページに配置していないフィールドは処理者が入力できません。必須フィールドは特に必ずページに置いてください。デザイナーはこのステップの **Interface** で「フィールド権限では…の入力が許可されていますが、ページにないため入力できません」と通知します。ページがデータテーブルにないフィールドを使っている場合も通知します。

## @nocobase/approval-ui のコンポーネント

ページのデータはすべて承認プラグインから提供され、コンポーネントが自分で API をリクエストすることはありません。

| エクスポート | 用途 |
| --- | --- |
| `<ApprovalFields names? className?>` | 一連のフィールドをデフォルトのコントロールで表示する。`names` を渡さない場合は閲覧可能なすべてのフィールドを表示し、渡した場合は指定した順序で表示する。非表示のフィールドは自動的にスキップされる |
| `<ApprovalField name label? className? render?>` | 1 つのフィールドを表示する。権限に従ってデフォルトのコントロールを描画し、読み取り専用のものは読み取り専用で表示し、非表示のものは描画しない。`label` でタイトルを上書きし、`render` で独自のコントロールを描画する |
| `useField(name)` | 1 つのフィールドの状態（`FieldState`）。このステップで非表示の場合は `null` を返す |
| `useRecord()` | 現在のフォームの値。読み取り専用のフィールドも含み、入力に合わせてリアルタイムに変わる |
| `useTask()` | 現在のステップ: `nodeKey`、`mode`、現在のユーザーの ToDo `task`（ない場合は `null`）、承認申請の情報 `document`（`status`、`title`、`initiator`、`version`） |
| `useT()` | ページの文言を取得する関数 `t(key, vars?)`。まず承認パッケージの `locales/<言語>.json` の文言を読み、見つからなければアプリの文言を使い、それでもなければキーをそのまま返す |

`FieldState` の内容:

```ts
interface FieldState {
  name: string;
  title: string; // 現在の言語で取得済みのフィールド名
  value: unknown;
  permission: 'read' | 'edit' | 'req';
  required: boolean; // permission が 'req' のとき true
  error?: string; // 必須項目が未入力、またはサーバーが拒否したときのメッセージ
  onChange(value: unknown): void; // フィールドが書き込み不可のときは何もしない
}
```

`useTask().mode` の値:

| mode | 場面 |
| --- | --- |
| `start` | 承認を申請する |
| `resubmit` | 差し戻された後、申請者が修正して再申請する |
| `task` | 処理者が自分の ToDo を開く |
| `view` | 承認申請を閲覧する: 処理済み、CC、管理者による閲覧 |

これらのコンポーネントと hook は、`steps/*.tsx` とそこからインポートされるファイルの中で、承認ページが描画するときにだけ使えます。ほかの場所で呼び出すと「@nocobase/approval-ui is used outside an approval page」というエラーになります。

## よく使う書き方

### デフォルトのフォームから始める

最も簡単な出発点は、このステップの現在のフィールドを `ApprovalFields` に列挙することです。順序を入れ替えたりフィールドを削除したりすれば、このステップのフィールドの順序と表示範囲を調整できます。

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

export default function Step() {
  return <ApprovalFields names={['title', 'category', 'amount', 'reason']} />;
}
```

### グループ化と横並び

```tsx
import { ApprovalField, ApprovalFields } from '@nocobase/approval-ui';

export default function Start() {
  return (
    <div className='grid gap-6'>
      <section className='grid gap-3'>
        <h3 className='text-sm font-medium text-muted-foreground'>Basics</h3>
        <div className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='category' />
          <ApprovalField name='amount' />
        </div>
      </section>
      <section className='grid gap-3'>
        <h3 className='text-sm font-medium text-muted-foreground'>Details</h3>
        <ApprovalFields names={['reason', 'remark']} />
      </section>
    </div>
  );
}
```

- スタイルには Tailwind のクラスを使い、コンパイル時には使われたクラスだけが生成されます。テーマ変数（`text-muted-foreground`、`bg-primary` など）とダークモードはアプリの設定を引き継ぎます。
- スマートフォンでも同じページが表示されるため、狭い画面を優先して書きます。デフォルトは 1 列にし、`sm:` 以上で横に並べます。

### shadcn コンポーネントで外枠を作る

```tsx
import { ApprovalFields } from '@nocobase/approval-ui';

import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';

export default function Start() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Expense details</CardTitle>
      </CardHeader>
      <CardContent>
        <ApprovalFields names={['amount', 'invoiceNo', 'reason']} />
      </CardContent>
    </Card>
  );
}
```

`#components/ui/card` はアプリにある shadcn コンポーネントです。どれが使えるか、アプリにないものをどう追加するかは[shadcn コンポーネントを使う](#shadcn-コンポーネントを使う)を参照してください。

### コントロールを変える

`render` は `FieldState` を受け取り、独自のコントロールを描画して `onChange` で値を書き込みます。

```tsx
import { ApprovalField, useTask } from '@nocobase/approval-ui';
import { cn } from 'cn';

const LEVELS = [
  { value: 'low', label: 'Normal' },
  { value: 'normal', label: 'Soon' },
  { value: 'high', label: 'Urgent' },
];

export default function Start() {
  const { mode } = useTask();
  return (
    <ApprovalField
      name='urgency'
      render={(field) => {
        const locked = field.permission === 'read' || mode === 'view';
        return (
          <fieldset className='grid gap-1.5'>
            <legend className='text-sm font-medium'>
              {field.title}
              {field.required ? <span className='text-destructive'> *</span> : null}
            </legend>
            <div className='flex flex-wrap gap-2'>
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  type='button'
                  disabled={locked}
                  aria-pressed={field.value === level.value}
                  className={cn(
                    'rounded-md border px-3 py-1 text-sm',
                    field.value === level.value && 'border-primary bg-primary/10 text-primary',
                  )}
                  onClick={() => field.onChange(level.value)}
                >
                  {level.label}
                </button>
              ))}
            </div>
            {field.error ? <p className='text-sm text-destructive'>{field.error}</p> : null}
          </fieldset>
        );
      }}
    />
  );
}
```

- 独自のコントロールを描画する場合、タイトル、必須マーク、エラーメッセージもすべて自分で表示します。
- フィールドが書き込み不可のとき `onChange` は何もしませんが、コントロールが自動で無効状態になるわけではありません。`permission === 'read'` と `mode === 'view'` で判断します。`render` を使わないデフォルトのコントロールは自分で処理します。
- 値の型はデフォルトのフォームと同じです。`decimal` は文字列（精度を保持）、日付は `YYYY-MM-DD` 形式の文字列、日時は ISO 形式の文字列、スイッチはブール値、選択肢は選択肢の値です。

### 計算したヒントを表示する

```tsx
import { ApprovalFields, useRecord } from '@nocobase/approval-ui';

const days = (from: unknown, to: unknown): number | null => {
  if (typeof from !== 'string' || typeof to !== 'string' || !from || !to) return null;
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
};

export default function Start() {
  const values = useRecord();
  const total = days(values.startDate, values.endDate);
  return (
    <div className='grid gap-3'>
      <ApprovalFields names={['startDate', 'endDate', 'reason']} />
      {total !== null && total > 0 ? (
        <p className='text-sm text-muted-foreground'>{total} day(s) in total</p>
      ) : null}
    </div>
  );
}
```

- `useRecord()` は表示専用です。ページで計算した値は承認申請に書き戻されず、検証にも使えません。サーバー側で計算したり送信を止めたりするには、`beforeStart` または `node.<key>.beforeAct` の[フック](hooks.md)を使います。
- このステップで非表示のフィールドは `useRecord()` に含まれません。

### 場面によって表示を変える

```tsx
import { ApprovalField, ApprovalFields, useT, useTask } from '@nocobase/approval-ui';

export default function Start() {
  const { mode } = useTask();
  const t = useT();
  return (
    <div className='grid gap-3'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <ApprovalFields names={['title', 'amount']} />
      {mode === 'start' || mode === 'resubmit' ? <ApprovalField name='attachments' /> : null}
    </div>
  );
}
```

`page.returned` は承認パッケージの各言語の `locales/<言語>.json` に書きます。承認ノードのページでは、`useTask().task` で現在のユーザーに ToDo があるかを判断し、`document.status` で承認申請のステータスを表示できます。

### 複数のステップで 1 つのページを共有する

- 承認パッケージ内のファイルは相対パスでインポートします。例: `../components/amount-summary`、`../lib/format`。`components/` にはこの承認専用のコンポーネント、`lib/` には純粋関数を置きます。`lib/*.ts` はフックからも使えるため、React を書かないでください。
- 複数のステップで同じレイアウトを使う場合は、レイアウトを `components/` に書き、各 `steps/<key>.tsx` ではそれをエクスポートするだけにします: `export { default } from '../components/review-layout';`。同じディレクトリのステップ同士でもエクスポートできます。例: `steps/gm.tsx` に `export { default } from './mgr';` と書きます。
- デザイナーが「このステップで入力できるフィールドがページにあるか」をチェックするときは、`steps/<key>.tsx` 自体だけを読みます。入力できるフィールドはできるだけステップファイルに `<ApprovalField name='…'>` として書き、独自のコントロールは `components/` に置いて `render` の中で使います（`render={(field) => <MoneyInput field={field} />}`）。`<ApprovalField>` 全体をコンポーネントの中に隠すと、デザイナーが「ページにない」と誤って通知します。読み取り専用のステップは影響を受けません。

### アイコンとスタイルのユーティリティ

```tsx
import { ApprovalField } from '@nocobase/approval-ui';
import { cva } from 'class-variance-authority';
import { Info } from 'lucide-react';

const note = cva('flex items-start gap-2 rounded-md p-3 text-sm', {
  variants: {
    tone: { info: 'bg-muted text-muted-foreground', warn: 'bg-amber-50 text-amber-900' },
  },
});

export default function Start() {
  return (
    <div className='grid gap-3'>
      <p className={note({ tone: 'info' })}>
        <Info className='mt-0.5 size-4 shrink-0' />
        Claims over 5,000 also need the general manager's approval.
      </p>
      <ApprovalField name='amount' />
    </div>
  );
}
```

## インポートできるモジュール

| インポート | 説明 |
| --- | --- |
| `@nocobase/approval-ui` | 上記のコンポーネントと hook |
| `react`、`react/jsx-runtime` | アプリと同じ React を共有する |
| `cn`、`class-variance-authority` | アプリで共有しているスタイルのユーティリティ |
| `@base-ui/react/<サブパス>` | サブパスでインポートする。ルートのエントリー `@base-ui/react` はインポートできない |
| `lucide-react` | 常に使える。使ったアイコンだけがページにバンドルされる |
| `approvals.ui.packages` のパッケージ | アプリが `config.yml` に登録した npm パッケージ。[npm パッケージを追加する](#npm-パッケージを追加する)を参照 |
| `#components/ui/<name>` | アプリにインストール済みの shadcn コンポーネント、または承認パッケージの `components/ui/` に含まれる shadcn コンポーネント。`#components/` 配下のほかのディレクトリは公開されていない |
| `./`、`../` で始まる承認パッケージのファイル | `components/`、`lib/`、ほかの `steps/`、`*.css`。フックのファイルはページのコンパイルに含まれない |

それ以外のインポートはすべてコンパイルに失敗します。登録されていない npm パッケージは `UI_IMPORT`、`node:*` やアプリの内部モジュールなどは `UI_COMPILE` が報告されます。

### npm パッケージを追加する

経費精算の金額を `react-number-format` で桁区切り表示する例です。アプリの開発者がアプリ側で行い、承認プラグインを変更する必要はありません。

1. アプリにインストールし、`dependencies` に入れます（デプロイパッケージには `devDependencies` がインストールされず、本番環境でページをコンパイルするときにこのパッケージが必要になるため）。

   ```bash
   pnpm add react-number-format
   ```

2. アプリの `config.yml` に登録します。

   ```yaml
   approvals:
     ui:
       packages:
         - dayjs
         - react-number-format
   ```

   環境変数 `APPROVALS_UI_PACKAGES=dayjs,react-number-format` を使うこともできます。この変数を設定すると、`config.yml` のリストは丸ごと置き換えられます。

3. アプリを再起動します。開発中は `pnpm dev` を再起動するだけでよく、フロントエンドを再ビルドする必要はありません。起動時にリストがチェックされます。インストールされていないパッケージは警告が記録され、それを使うページはデフォルトのフォームに切り替わります。サブパスで書いたもの（`dayjs/plugin/utc` など。`dayjs` と書くべき）や、アプリと共有しなければならないパッケージ（`react`、`react-dom`、`@nocobase/approval-ui`）はエラーとなり、アプリは起動しません。

4. ページで直接インポートします。サブパス（`dayjs/plugin/utc` など）もインポートできます。

   ```tsx
   import { ApprovalField } from '@nocobase/approval-ui';
   import { NumericFormat } from 'react-number-format';

   export default function Start() {
     return (
       <ApprovalField
         name='amount'
         render={(field) => (
           <label className='grid gap-1.5 text-sm'>
             {field.title}
             <NumericFormat
               className='h-9 rounded-md border px-3'
               thousandSeparator
               prefix='$'
               decimalScale={2}
               value={(field.value as string) ?? ''}
               onValueChange={(v) => field.onChange(v.value)}
             />
           </label>
         )}
       />
     );
   }
   ```

5. デプロイ時は通常どおりビルドし、デプロイ環境の `config.yml` または環境変数に同じリストを書きます。

その後:

- パッケージのバージョンを上げて再起動すると、ページは新しいバージョンで再コンパイルされます。
- まだ使われているパッケージをリストから削除すると、それを使う有効なバージョンは起動時のチェックで **Interface broken** とされ、デフォルトのフォームに切り替わります。承認管理で管理者に通知され、承認は通常どおり進みます。
- パッケージ内の React もアプリのものが使われるため、React コンポーネントを含むパッケージは通常そのまま登録できます。アプリと同じインスタンスを共有する必要があるパッケージ（アプリの Provider、テーマ、グローバル状態を読むもの。`next-themes`、`sonner` など）はこの方法では追加できません。

### shadcn コンポーネントを使う

`<name>` は shadcn のコンポーネント名（小文字とハイフン。`card`、`radio-group` など）で、エクスポート名は shadcn のドキュメントと同じです。

```tsx
import { Badge } from '#components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
```

アプリの `client/components/ui/` にあるコンポーネントはすべて直接インポートできます。デフォルトのテンプレートには `alert`、`alert-dialog`、`badge`、`breadcrumb`、`button`、`card`、`checkbox`、`collapsible`、`combobox`、`context-menu`、`dialog`、`dropdown-menu`、`empty`、`field`、`input`、`input-group`、`kbd`、`label`、`popover`、`radio-group`、`select`、`separator`、`sheet`、`sidebar`、`skeleton`、`spinner`、`switch`、`table`、`tabs`、`textarea`、`toast`、`tooltip` が含まれています。実際にアプリにあるものが基準です。

アプリにないコンポーネントを追加する方法は 2 つあります。

| 方法 | 向いている場合 | 反映 |
| --- | --- | --- |
| アプリにインストールする | アプリ自体でも使う、または複数の承認で使う | アプリのビルドとデプロイとともに反映され、すべての承認で使える |
| 承認パッケージに入れる | この承認だけで使い、アプリのコードを変更したくない | 承認のバージョンとともに保存・有効化され、アプリを再ビルドする必要はない |

**アプリにインストールする**: アプリのルートディレクトリで実行します。

```bash
# アプリにインストール済みのコンポーネントを確認する
pnpm exec shadcn info --json

# コンポーネントを追加する。yes n は「既存のファイルを上書きするか」にすべて「いいえ」と答え、テンプレートで変更済みのコンポーネントを保持する
yes n | pnpm exec shadcn add progress
```

一度に複数のコンポーネントを追加でき、依存するコンポーネントも一緒にインストールされます。コンポーネントが必要とする npm パッケージは CLI が一緒にインストールしてアプリのフロントエンドにバンドルするため、ページでは `#components/ui/<name>` で使え、`approvals.ui.packages` に追加する必要はありません。開発中は `pnpm dev` が新しいコンポーネントを自動で認識します。本番環境ではアプリを再ビルドしてデプロイする必要があります。

**承認パッケージに入れる**: コンポーネントのソースを承認パッケージの `components/ui/<name>.tsx` として保存し、それが依存していてアプリにないほかのコンポーネントも一緒に入れます。アプリリポジトリでは直接ファイルを追加します。実行中のアプリに対しては、アプリ CLI で編集可能なバージョンに書き込めます。

```bash
approvals versions file put <key> <バージョン番号> components/ui/progress.tsx --revision <revision> --content-file progress.tsx
```

`--revision` はこのバージョンの現在の revision で、`approvals versions list <key>` で確認できます。その間に他のユーザーがバージョンを変更していた場合は `DRAFT_CHANGED` が返されるので、読み込み直してから書き込みます。

コンポーネントのソースは、アプリのルートディレクトリで `pnpm exec shadcn view progress` を実行すると取得できます（出力の `files[].content`）。コンポーネントが使う npm パッケージもページからインポートできるものでなければならず、そうでない場合は `UI_IMPORT` が報告されます。

コンパイル時は、まずアプリにインストール済みのコンポーネントを探し、次に承認パッケージに含まれるものを探します。後からアプリにも同名のコンポーネントをインストールすると自動的にアプリのものが使われるようになり、パッケージ内のコピーは削除できます。見た目の調整には、まずコンポーネントに `className` を渡すことを優先してください。

## コンパイル、プレビュー、エラー

- **コンパイル**: サーバーがバージョンのすべてのページをまとめてコンパイルし、各 `steps/<key>.tsx` が 1 つのエントリーになります。アプリのビルドとは別に行われます。スタイルはページ内部にだけ適用され、アプリのほかの部分には影響しません。ページがオーバーレイ（`body` にマウントされる Popover、Dialog など）に描画する内容はページのコンテナの外にあるため、アプリに既存のクラスを使います。
- **プレビュー**: デザイナーでこのステップの画面を開きます。申請と差し戻し後の修正は **Form fields** タブ、ほかのステップは **Flow design** のノード設定の **Interface** タブです。パソコンとスマートフォンの幅を切り替えたり、サンプルデータを入力したりできます。プレビューには保存済みのバージョンのコンパイル結果と現在のフィールド権限が使われます。
- **チェック**: ページのコンパイル失敗は `UI_COMPILE`、登録されていないパッケージのインポートは `UI_IMPORT` が報告され、どちらもファイルと行番号が付きます。アプリリポジトリでは `pnpm nocobase approvals check approvals/<key>`、実行中のアプリでは `approvals check <key> <バージョン番号>` でチェックします。この種のエラーがあるバージョンは有効にできません。
- **実行時のエラー**: ページの読み込みに失敗した場合や描画でエラーが起きた場合は、デフォルトのフォームに切り替えて通知し、承認は通常どおり進み、ボタンと意見欄は影響を受けません。そのため、プレビューではカスタムレイアウトが実際に表示されていることを確認してください。
- **バージョン**: ページはバージョンとともに管理されます。承認申請は常に申請時に固定されたバージョンのページを使い、新しいバージョンを有効にしても影響するのはその後に申請される承認申請だけです。
- **アプリのアップグレード**: アプリを再ビルドすると、起動時に有効なバージョンが再チェックされます。ページが使うコンポーネントがなくなり、再コンパイルしても失敗するバージョンは **Interface broken** とされ、デフォルトのフォームに切り替わり、承認管理で管理者に通知されます。

## 既知の制限

- `FieldState` には「ここで書き込めるか」を示すフラグがありません。独自のコントロールを描画する場合は、`permission === 'read'` と `useTask().mode === 'view'` で無効状態を判断します。
- 関連フィールドとサブテーブルには専用のページ用コントロールがありません。
- 画像やフォントなどのリソースファイルはインポートできません。
- ページで API を呼び出してデータを書き込まないでください。ページは現在のユーザーの身分で動作し、その書き込みは承認フローを通りません。

## 完全な例: 経費精算の承認

経費精算の承認のフローは、部門長（`mgr`）→ 金額が 5000 を超える場合は社長（`gm`）→ 財務の全員承認（`fin`）です。フィールドは `title`、`expenseType`、`amount`、`occurredOn`、`description`、`financeNote` です。複数のステップでレイアウトを共有する例を示すため、[クイックスタート](../../../manual/foundation/approvals/quickstart.md)の経費精算の承認に社長のステップを加えており、金額の基準も異なります。フォームページはプロフェッショナル版の機能なので、コミュニティ版の[サンプルアプリ](https://github.com/nocobase/docs-examples-v3/tree/15566c541867c015ed1d24ad805983caf76b686f/apps/approvals-expense-claim)にはこれらのファイルは含まれていません。

```text
approvals/expense-claim/
  steps/start.tsx               申請と差し戻し後の修正
  steps/mgr.tsx, steps/gm.tsx   共有レイアウトをエクスポートするだけ
  steps/fin.tsx                 財務がメモを入力する
  components/review-layout.tsx  部門長と社長が共有するレイアウト
  components/amount-hint.tsx    上限超過のヒント
  lib/limits.ts                 純粋関数
```

`steps/start.tsx`:

```tsx
import { ApprovalField, useRecord, useT, useTask } from '@nocobase/approval-ui';

import { AmountHint } from '../components/amount-hint';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  return (
    <div className='grid gap-6'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200'>
          {t('page.returned')}
        </p>
      ) : null}
      <div className='grid gap-3 sm:grid-cols-2'>
        <ApprovalField name='title' className='sm:col-span-2' />
        <ApprovalField name='expenseType' />
        <ApprovalField name='occurredOn' />
        <ApprovalField name='amount' />
      </div>
      <AmountHint amount={values.amount} />
      <ApprovalField name='description' />
    </div>
  );
}
```

`components/amount-hint.tsx`:

```tsx
import { useT } from '@nocobase/approval-ui';
import { TriangleAlert } from 'lucide-react';

import { GM_LIMIT, overLimit } from '../lib/limits';

export function AmountHint({ amount }: { amount: unknown }) {
  const t = useT();
  if (!overLimit(amount)) return null;
  return (
    <p className='flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400'>
      <TriangleAlert className='size-4 shrink-0' />
      {t('page.overLimit', { limit: GM_LIMIT })}
    </p>
  );
}
```

`lib/limits.ts`: ページが使い、フックからも使えるため、両者が同じ基準で金額を判断できます。

```ts
export const GM_LIMIT = 5000;

export const overLimit = (amount: unknown): boolean => Number(amount ?? 0) > GM_LIMIT;
```

`steps/mgr.tsx` と `steps/gm.tsx` はどちらも 1 行だけです。

```tsx
export { default } from '../components/review-layout';
```

`components/review-layout.tsx`:

```tsx
import { ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';

import { AmountHint } from './amount-hint';

export default function ReviewLayout() {
  const { task } = useTask();
  const values = useRecord();
  const t = useT();
  return (
    <div className='grid gap-6'>
      {task ? (
        <p className='rounded-md bg-muted p-3 text-sm text-muted-foreground'>{t('page.reviewHint')}</p>
      ) : null}
      <div className='grid gap-3 sm:grid-cols-2'>
        <ApprovalFields names={['title', 'expenseType', 'amount', 'occurredOn']} />
      </div>
      <AmountHint amount={values.amount} />
      <ApprovalFields names={['description', 'financeNote']} />
    </div>
  );
}
```

`steps/fin.tsx`:

```tsx
import { ApprovalField, ApprovalFields, useT, useTask } from '@nocobase/approval-ui';

export default function Fin() {
  const { task } = useTask();
  const t = useT();
  return (
    <div className='grid gap-6'>
      <ApprovalFields names={['title', 'expenseType', 'amount', 'occurredOn', 'description']} />
      <ApprovalField name='financeNote' label={task ? t('page.financeNoteLabel') : undefined} />
    </div>
  );
}
```

`page.returned`、`page.overLimit`、`page.reviewHint`、`page.financeNoteLabel` は `locales/en-US.json` などの言語ファイルに書きます。例: `"page.overLimit": "Over {{limit}}: the general manager also approves this claim."`。

フィールド権限では、`financeNote` は `mgr` 列で `hide`、`fin` 列で `edit` で、ほかのフィールドは承認ノードではすべて `read` です。そのため、部門長のページに `financeNote` が列挙されていても、部門長には表示されません。ページをどう配置しても、このことは変わりません。
