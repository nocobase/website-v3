---
title: フックと通知イベント
description: 承認の各タイミングでフックを使って検証、計算、業務データの読み書きを行う方法、組み込みの通知イベントとその変数、プラグインのコードでカスタム通知イベントを登録する方法を説明します。
---

## フック

フックは承認ディレクトリの `hooks/<タイミング>.ts` に書き、タイミングごとに 1 ファイルとし、`@nocobase/app-plugin-approvals/hooks` からインポートした `defineHook(...)` をデフォルトエクスポートします。フックは現在の操作のデータベーストランザクション内で実行され、失敗すると操作全体がロールバックされ、エラーが操作したユーザーに返されます。

> [!NOTE]
> コミュニティ版は、アプリのリポジトリと一緒に納品されたフックをインポートして実行しますが、フックを書くための機能はありません。イベントエディターはなく、コミュニティ版の Skill にもフックの書き方は含まれていません。エージェントにフックを書かせたり変更させたりするには、プロフェッショナル版の Skill（`nocobase-app-plugin-approvals-pro`）が必要です。外部データベースに書き込むフックもプロフェッショナル版だけで使えます。

次のフックは、経費精算が承認された後、財務の照合用に申請者の精算記録を 1 件書き込みます。

```ts
// hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

`expenseRecords` はアプリに既存の業務テーブルです。`id` は承認パッケージ内で一意かつ安定させます。`title`、`description` は文言のキーで、デザイナーの **Events** ビューに表示されます。`kind` は `validate`、`compute`、`write`、`function`、`custom` のいずれかです。`Values` とノードのキーの型は、チェックが `model.json` と `flow.json` から生成します。共通の関数は `lib/*.ts` に置きます。

### タイミング

| タイミング | 種類 | 実行されるとき |
| --- | --- | --- |
| `beforeStart` | ブロック | 送信と再申請で、このラウンドの内容を保存する前 |
| `afterStart` | 事後 | 送信と再申請で、このラウンドの内容を保存した後 |
| `node.<key>.afterEnter` | 事後 | ノードに到達し、ToDo が作成されたとき（CC ノードでは CC が送られたとき）。ラウンドごとに 1 回 |
| `node.<key>.beforeAct` | ブロック | 処理者が自分の ToDo を処理し、変更を書き込む前 |
| `node.<key>.afterAct` | 事後 | ToDo の処理が 1 件完了した後。自動承認、転送、追加署名、処理者の指定も含む |
| `node.<key>.afterLeave` | 事後 | ノードの結論が出たとき、または差し戻し、却下、取り下げ、終了で中断されたとき。ラウンドごとに 1 回 |
| `afterEnd` | 事後 | 承認申請が最終状態になったとき |

- `when` で絞り込みます。`afterLeave` と `afterEnd` は結果（`outcome`。例: `approved`、`rejected`）、`beforeAct` と `afterAct` は操作（`action`。例: `return`）で絞り込みます。承認申請全体が却下されたときに 1 回だけ実行したい場合は、`afterEnd` に `when: { outcome: ['rejected'] }` を指定します。
- **ブロック型**は、今回の操作を拒否したり（`ctx.reject({ field, message })`）、このステップで編集できないフィールドを計算して返したりできます。計算結果は後続の条件分岐で使えます。
- **事後型**は業務テーブルとの連動に使います。`ctx.db.repository(...)` で業務テーブルを読み書きする、`ctx.writeBack(...)` で承認申請の値を業務テーブルに書き戻す、`ctx.fn(...)` で登録済みの[サーバー側の関数](#サーバー側の関数を呼び出す)を呼び出す、といったことができます。
- フックはフローの進み方、処理者、承認申請のステータスを変更できません。条件分岐ノードにはフックがなく、CC ノードには `afterEnter` と `afterLeave` だけがあります。

### 業務データの読み書き

`pnpm nocobase approvals data options --json` で、フックが読み書きできる接続、業務テーブル、フィールドを確認できます。`ctx.db.repository(<テーブル>)` は `findOne`、`findMany`、`count`、`exists` を提供します。事後型のフックでは `createOne`、`updateMany`、`upsertOne`、`deleteMany` も使え、`{ increment }`、`{ decrement }` でアトミックな増減ができます。一括書き込みには絞り込み条件が必須で、200 行を超えて一致すると操作は失敗します。承認専用のテーブルは読み書きできません。

フックはサーバー側のサンドボックスで実行され、サーバーにアクセスしたりネットワークリクエストを送ったりはできません。ただし、システムレベルのデータベース権限で実行されるため、操作したユーザー自身がアクセスできないレコードも含め、承認専用テーブル以外の任意のテーブルを読み書きできます。そのため、フックを書くには「Manage approval flows」権限（`approvalFlows.flows/manage`）が必要で、この権限はシステム管理者にのみ付与します。

外部データベースへの書き込みはプロフェッショナル版が提供します。アウトボックスを経由し、対象データベースに受領記録テーブルを用意する必要があります。失敗した書き込みは、管理者が承認申請の詳細で再試行します。[データベースをまたぐ書き戻し](../../../manual/foundation/approvals/operations.md#データベースをまたぐ書き戻し)を参照してください。

### サーバー側の関数を呼び出す

アプリにある業務ロジックを再利用したい場合や、フックのサンドボックスではできない計算が必要な場合は、サーバー側の関数として登録し、フックから `ctx.fn(<名前>, <引数>)` で呼び出します。`defineApprovalFunction` は定義を返すだけです。サーバー側の Provider の `register()` で、`approvalFunctionsToken` に対応するサービスの `register()` も呼び出す必要があります。

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

`ExpensePolicyProvider` を `server/providers/index.ts` のリストに加え、送信前にこの関数を呼び出して、上限を超える申請を拒否します。

```ts
// approvals/expense-claim/hooks/beforeStart.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'beforeStart'>({
  id: 'check-limit',
  title: 'hook.limit.title',
  description: 'hook.limit.description',
  kind: 'validate',
  async run(ctx) {
    const { expenseType, amount } = ctx.values;
    if (!expenseType) return;
    const { limit } = await ctx.fn('expense.limitFor', { expenseType });
    if (Number(amount) > limit)
      ctx.reject({ field: 'amount', message: `The limit is ${limit}.` });
  },
});
```

`hook.limit.title` と `hook.limit.description` は `locales/` の言語ファイルに追加します。6000 ドルの出張費を送信すると拒否され、金額フィールドに `The limit is 5000.` と表示されます。4000 ドルなら送信できます。

- `name` は `<名前空間>.<名前>` の形式で、アプリ全体で一意です。同じ名前を 2 回登録するとエラーになります。`args` と `result` は zod で記述し、呼び出し時の検証とフック内の型の生成に使われます。
- ブロック型のフックから呼び出せるのは `readOnly: true` の関数だけです。データを書き込む関数は `readOnly: false` にし、`run` の第 1 引数から `transaction` を取り出して、承認と同じトランザクションで書き込みます。
- 登録は `register()` で行います。ビルドはこの段階までしか実行しないため、`boot()` で登録するとビルドが `HOOKS_UNKNOWN_FUNCTION` を報告します。
- `check --offline` はアプリを読み込まず、関数の戻り値の型がわからないため、戻り値を使うフックは `HOOKS_TYPE` になります。このような承認は、`--offline` を付けない `approvals check` か `approvals build` でチェックします。関数の引数や戻り値の型を変更したら再ビルドしてください。
- `approvals test` は実際の関数を実行しません。戻り値を `tests/fixtures/functions.json` に、たとえば `{ "expense.limitFor": { "result": { "limit": 5000 } } }` のように書き、呼び出しは `calls` アサーションで確認します。

### データアクセスのレビュー

比較しやすいよう、テーブル名はできるだけ固定にします。バージョンを使用する前の確認ダイアログ（プロフェッショナル版）には、現在のバージョンと比べてフックで追加・削減された接続、データテーブル、操作が一覧表示されます。名前が動的に決まるテーブルはアスタリスクで表示されるため、フックのコードを再確認する必要があり、実際の書き込みは監査記録で確かめます。テストケースの `writes` と `calls` のアサーションで、条件を満たす場合と満たさない場合の両方をカバーしてください。[テストケース](files.md#テストケース)を参照してください。

## 通知イベント

| イベント | 送信されるとき | 受信者 | ノードで上書き可能 |
| --- | --- | --- | --- |
| `todo` | 処理できる ToDo が発生したとき。順次承認で次の人の番になったとき、転送や処理者の指定の後も含む | タスクの処理者 | 承認、処理 |
| `urge` | 催促が記録されたとき（プロフェッショナル版） | 催促された処理者 | 承認、処理 |
| `unassigned` | 処理者が見つからず、管理者による指定に回されたとき（プロフェッショナル版の `onEmpty: "admin"`） | 承認申請の管理者 | 承認、処理 |
| `cc` | CC ノードが CC を送ったとき | CC 受信者 | CC |
| `approved` | 承認申請が承認されたとき | 申請者 | — |
| `rejected` | 承認申請が却下されたとき | 申請者 | — |
| `returned` | 承認申請が修正のため申請者に差し戻されたとき | 申請者 | — |
| `terminated` | 管理者が承認申請を終了したとき | 申請者 | — |

アプリのデフォルトの文面は **システム設定 › Notifications › Notification templates** の承認グループで言語ごとに設定し、以降は送信のたびにそれを読み込みます。進行中の承認申請も含みます。プロフェッショナル版では、`notifications.json` の `events` と `flow.json` のノードの `notifications` でアプリのデフォルトを上書きできます。ノードの名前変更や移動の際は、その文言のキーを保持してください。文面では `{{document.title}}`、`{{values.<フィールド>}}`、`{{node.name}}`、`{{action.comment}}` などの変数を使えますが、参照できるのは受信者が閲覧できるフィールドだけです。申請者が自分で取り下げた場合や申請を取り消した場合は、結果の通知は送られません。

## カスタム通知イベント

プラグインは独自の通知イベントを登録できます。たとえば「精算の期限超過」や、[カスタム操作](actions.md)が送る通知です。サーバー側 Provider の `boot()` で呼び出します。

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  // 名前空間付きのイベントキー（例: expense.overdue）、受信者の立場（組み込みイベントの 1 つを流用）、
  // 名前、多言語のデフォルトのタイトルと本文、変数の説明、任意のプレビュー用サンプル値
});
```

登録すると、このイベントはシステムの通知設定に表示されます。プロフェッショナル版のデザイナーと、この受信者の立場をサポートするノードにも表示されます。業務トランザクションのコミット後に `handle.notify({ documentId, taskId, factId, variables })` を呼び出して送信します。タスク向けのイベントではタスク ID を渡し、申請者向けのイベントでは `taskId` を省略します。同じイベントを再試行するときは同じ `factId` を使います。受信者、固定されたバージョン、文面の上書き、言語、閲覧できるフィールド、有効なチャネルは承認プラグインが決めます。`shutdown()` で `handle.unregister()` を呼び出します。
