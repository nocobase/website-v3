---
title: カスタムフォームページ
minimumEdition: professional
metaDescription: "NocoBase 3 プロフェッショナル版のカスタムフォームページ：機能境界とフォールバック、ホスト側の準備、@nocobase/approval-ui コンポーネント、許可モジュールとコンパイル制限。"
---

プロフェッショナル版では、承認パッケージ内の `steps/start.tsx`（申請および再申請）や `steps/<node key>.tsx`（承認、処理、CC ステップ）を使って、ステップごとのレイアウトやコントロールをカスタマイズできます。カスタムフォームページのコードを作成またはインポートするには、高リスク権限の **Edit approval code**（`approvalFlows.flows/code`）が必要です。

## 機能境界とフォールバック

各承認ステップでは、フィールド権限に基づいて標準フォームが自動生成されます。申請フォームのフィールド順を変えたいだけであれば、カスタムフォームページは不要です。複数段組みレイアウト、カスタム入力コントロール、入力値に応じたリアルタイムヒントが必要なときは、デザイナーでノードの **Interface** タブを開き **Customize the interface with the Agent** をクリックするか、ローカルエージェントに作成を依頼します。

利用時は次の境界を押さえてください。

- **レイアウトと表示のみを担当**: 操作ボタン、コメント欄、送信処理、フィールド権限は引き続き承認機能が管理します。カスタムページからサーバー側のフィールド権限をバイパスしたり、業務テーブルへ直接書き込んだりすることはできません。
- **画面のヒントはサーバー検証の代わりにならない**: UI 上でリアルタイム計算した値は表示専用であり、申請データとしては保存されません。信頼できるサーバー側の計算や送信ブロックにはイベントを使います。
- **バージョンごとのコンパイルとプレビュー**: ページは承認バージョンごとにコンパイルされるため、送信済みの申請は常にそのバージョンのレイアウトを保持します。デザイナーではデスクトップ幅とモバイル幅のプレビューに加え、編集可能または必須フィールドの配置漏れも検出されます。
- **障害時の自動フォールバック**: カスタムページの読み込みや描画に失敗した場合、またはアプリのアップグレードで参照先のパッケージやコンポーネントが削除された場合でも、承認機能は自動的に標準フォームへ切り替えて承認管理で管理者へ通知するため、業務が止まることはありません。
- **既知の制限**: 関連フィールドやサブテーブル向けの専用カスタムページコントロールはまだ提供されておらず、画像やフォントなどの静的アセットの直接インポートにも未対応です。

## ホスト側の準備

プロフェッショナル版のカスタムフォームページは、`@nocobase/app-plugin-approvals-pro/vite` を使ってホストアプリと `@nocobase/approval-ui` を共有します。デフォルトテンプレートの `vite.config.ts` はすでに `loadAppVitePlugins()` を呼び出していますが、`vite.config.ts` をカスタマイズしている場合は `plugins` 内に残してください。

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// createAppViteConfig(async (environment) => ({ ... })) の中:
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

複数の承認で追加のサードパーティ npm パッケージや shadcn コンポーネントを共有する場合は、次のように設定します。

- **追加の npm パッケージを許可する**: アプリの `dependencies` にインストールし（デプロイ時は `devDependencies` が除外されます）、`config.yml` の `approvals.ui.packages`（または環境変数 `APPROVALS_UI_PACKAGES` にカンマ区切り）へ記載して再起動します。`react`、`react-dom`、`@nocobase/approval-ui`、およびホストのグローバルプロバイダーに依存するパッケージ（`sonner`、`next-themes` など）は記載しないでください。
- **ホスト側へ shadcn コンポーネントをインストールする**: アプリルートで `yes n | pnpm exec shadcn add <name>` を実行して再ビルドすると、ステップページから `#components/ui/<name>` としてインポートできます。ホストのコードを変更せず 1 つの承認だけでコンポーネントを使いたい場合は、パッケージ内の `components/ui/<name>.tsx` に配置します（稼働中アプリでは `nocobase-app approvals versions file put <key> <version> components/ui/<name>.tsx --revision <revision> --content-file ...` でアップロード可能）。

## ステップページの作成とコアコンポーネント

各ファイルは引数（props）を取らない React コンポーネントをデフォルトエクスポートし、`@nocobase/approval-ui` を使ってフィールドの配置と描画のみを担当します。

| エクスポート | 用途 |
| --- | --- |
| `<ApprovalFields names? className?>` | 指定フィールドを標準コントロールで描画（`names` 省略時は可視フィールドをすべて表示。非表示フィールドは自動スキップ） |
| `<ApprovalField name label? className? render?>` | 読み取り専用・非表示状態を尊重して単一フィールドを描画。カスタムコントロールを使う場合は `render` を渡す |
| `useField(name)` | `FieldState`（`name`、`title`、`value`、`permission`、`required`、`error`、`onChange`）を返す。非表示の場合は `null` |
| `useRecord()` | 現在のフォーム値（非表示フィールドを除く）。画面表示やヒント専用であり、サーバー側検証の代わりにはならない |
| `useTask()` | ステップのコンテキスト: `nodeKey`、`mode`（`start` / `resubmit` / `task` / `view`）、`task`、`document` |
| `useT()` | 多言語ヘルパー `t(key, vars?)`。パッケージの `locales/` を優先し、なければアプリの翻訳を参照 |

グループ化したレイアウトと条件付きヒントの例（`steps/start.tsx`）:

```tsx
import { ApprovalField, ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { TriangleAlert } from 'lucide-react';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  const overLimit = Number(values.amount ?? 0) > 5000;

  return (
    <div className='grid gap-4'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t('page.basics')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='expenseType' />
          <ApprovalField name='amount' />
        </CardContent>
      </Card>
      {overLimit ? (
        <p className='flex items-center gap-2 text-sm text-amber-700'>
          <TriangleAlert className='size-4 shrink-0' />
          {t('page.overLimit', { limit: 5000 })}
        </p>
      ) : null}
      <ApprovalFields names={['expenseDate', 'description']} />
    </div>
  );
}
```

`<ApprovalField render={...} />` を使うときは、ラベル、必須マーク、エラーメッセージを自分で描画し、`field.permission === 'read' || mode === 'view'` のときに入力を無効化してください。フィールドの値の型は標準フォームと共通で、`decimal` は文字列、日付は `YYYY-MM-DD`、日時は ISO 文字列、スイッチは真偽値、選択肢はオプション値です。共通レイアウトはパッケージ内の `components/` に配置できますが、デザイナーの未配置フィールド検査が正確に検出できるよう、書き込み可能な `<ApprovalField>` の呼び出しは `steps/<key>.tsx` に直接記述してください。

## 許可されるモジュールとコンパイル制限

| 許可されるインポート | 補足 |
| --- | --- |
| `@nocobase/approval-ui`、`react`、`react/jsx-runtime` | 承認フォームのコンポーネント・フックとホスト共有の React |
| `cn`、`class-variance-authority`、`lucide-react` | スタイリングユーティリティおよびツリーシェイク対象のアイコン |
| `@base-ui/react/<subpath>` | サブパスインポートのみ（ルート `@base-ui/react` は不可） |
| `#components/ui/<name>` | ホストの `client/components/ui/` またはパッケージ内の `components/ui/` の shadcn コンポーネント |
| `./`、`../` 相対パス | パッケージ内の `components/`、`lib/`、ほかの `steps/`、および `*.css`（`hooks/` は不可） |
| 追加のホスト npm パッケージ | アプリの `dependencies` にインストール済みで、`approvals.ui.packages` に記載されたもの |

- ページはバージョンごとにサーバー側でコンパイルされ、スタイルはフォームコンテナーにスコープされます（`body` 直下にマウントされるポータル要素ではホスト既存のクラスを使用してください）。また、送信時のバージョンに固定されます。
- 許可リストにない npm インポートは `UI_IMPORT`、`node:*` やアプリ内部モジュールのインポートは `UI_COMPILE` で失敗します。コンパイルエラーのあるバージョンは有効化できず、実行時エラーが発生した場合は自動的に標準フォームへフォールバックします。
- 関連フィールドやサブテーブル向けの専用カスタムページコントロールはまだ提供されておらず、画像やフォントなどの静的アセットインポートには未対応です。ステップページから書き込み API を直接呼び出さないでください。
