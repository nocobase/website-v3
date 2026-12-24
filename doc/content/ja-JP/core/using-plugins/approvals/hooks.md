---
title: フックと通知イベント
description: 承認の各タイミングでフックを使って検証、計算、業務データの読み書きを行う方法、組み込みの通知イベントとその変数、プラグインのコードでカスタム通知イベントを登録する方法を説明します。
---

## フック

フックは承認ディレクトリの `hooks/<タイミング>.ts` に書き、タイミングごとに 1 ファイルとし、`@nocobase/app-plugin-approvals/hooks` からインポートした `defineHook(...)` をデフォルトエクスポートします。フックは現在の操作のデータベーストランザクション内で実行され、失敗すると操作全体がロールバックされ、エラーが操作したユーザーに返されます。

> [!NOTE]
> コミュニティ版は、アプリのリポジトリと一緒に納品されたフックをインポートして実行しますが、フックを書くための機能はありません。イベントエディターはなく、コミュニティ版の Skill にもフックの書き方は含まれていません。エージェントにフックを書かせたり変更させたりするには、プロフェッショナル版の Skill（`nocobase-app-plugin-approvals-pro`）が必要です。外部データベースへの書き込みと、コミット後の外部サービスの呼び出し（`ctx.enqueue`）もプロフェッショナル版だけで使えます。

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
| `afterEnd` | 事後 | 承認申請が終わったとき。承認、却下、申請の取り消し、終了のいずれか |

- `when` で絞り込みます。`afterLeave` と `afterEnd` は結果（`outcome`。例: `approved`、`rejected`）、`beforeAct` と `afterAct` は操作（`action`。例: `return`）で絞り込みます。承認申請全体が却下されたときに 1 回だけ実行したい場合は、`afterEnd` に `when: { outcome: ['rejected'] }` を指定します。
- 申請者が取り下げても承認申請は終わらず、修正待ちになります。現在のノードの `afterLeave` が `cancelled` で実行され、`afterEnd` は実行されません。再申請すると `beforeStart` と `afterStart` がもう一度実行されます。「Cancel request」で申請を取り消したときに初めて終わり、`afterEnd` が `withdrawn` で 1 回実行されます。申請時に確保した予算や在庫は、`afterEnd` で `rejected`、`withdrawn`、`terminated` のときに解放してください。`afterStart` は複数回実行されることがあるため、二重に確保しないようにします。
- **ブロック型**は、今回の操作を拒否したり（`ctx.reject({ field, message })`）、このステップで編集できないフィールドを計算して返したりできます。計算結果は後続の条件分岐で使えます。
- **事後型**は業務テーブルとの連動に使います。`ctx.db.repository(...)` で業務テーブルを読み書きする、`ctx.writeBack(...)` で承認申請の値を業務テーブルに書き戻す、`ctx.fn(...)` で登録済みの[サーバー側の関数](#サーバー側の関数を呼び出す)を呼び出す、といったことができます。ほかのシステムに通知したり呼び出したりする場合は、[外部サービスを呼び出す](#外部サービスを呼び出す)を参照してください。
- フックはフローの進み方、処理者、承認申請のステータスを変更できません。条件分岐ノードにはフックがなく、CC ノードには `afterEnter` と `afterLeave` だけがあります。

### 業務データの読み書き

フックが読み書きできる接続、業務テーブル、フィールドは、プロフェッショナル版ではアプリ CLI の `approvals data options --json` で、コミュニティ版ではアプリのテーブル定義で確認します。`ctx.db.repository(<テーブル>)` は `findOne`、`findMany`、`count`、`exists` を提供します。事後型のフックでは `createOne`、`updateMany`、`upsertOne`、`deleteMany` も使え、`{ increment }`、`{ decrement }` でアトミックな増減ができます。一括書き込みには絞り込み条件が必須で、200 行を超えて一致すると操作は失敗します。承認専用のテーブルは読み書きできません。

フックはサーバー側のサンドボックスで実行され、サーバーにアクセスしたりネットワークリクエストを送ったりはできません。ただし、システムレベルのデータベース権限で実行されるため、操作したユーザー自身がアクセスできないレコードも含め、承認専用テーブル以外の任意のテーブルを読み書きできます。そのため、フックを書くには「Manage approval flows」権限（`approvalFlows.flows/manage`）が必要で、この権限はシステム管理者にのみ付与します。

外部データベースへの書き込みは[データベースをまたぐ書き戻し](#データベースをまたぐ書き戻し)を、外部サービスの API の呼び出しは[外部サービスを呼び出す](#外部サービスを呼び出す)を参照してください。

### データベースをまたぐ書き戻し

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

フックは承認の終了時などに外部データベース（外部データソース）へデータを書き込めます。この機能はプロフェッショナル版が提供し、コミュニティ版のフックはアプリのメインデータベースにのみ書き込みます。この種の書き込みは承認のトランザクションのコミット後に実行されるため、次の前提条件を満たしてから有効にしてください。満たしていない場合は有効にしないでください。

#### 前提条件

1. 書き込み先の各データベースに、受領記録テーブル `approvalHookReceipts` を事前に作成して登録します。文字列の主キー `id`（64 文字以上を格納可能）と、整数フィールド `affectedRows` を持たせます。
2. アプリのアカウントには、受領記録テーブルに対する読み取り、挿入、更新、削除の権限と、業務テーブルに対する必要最小限の権限を与えます。ロールバックテストで、受領記録と業務の書き込みが同じトランザクションでコミットされることを確認します。
3. 並行処理サービスを有効にし、複数インスタンスの場合は同じロックバックエンドを共有します。アプリのバックグラウンドジョブが正常に実行され、監査の出力が正常であることを確認します。
4. フックのコードと照らし合わせて接続、テーブル、操作、フィールド、絞り込み条件を確認し、有効化の前に確認ダイアログでデータアクセスを確認します。

#### 自動再試行と手動再試行

各書き込みは最大 3 回試行されます。最初の再試行は 1 秒待ち、以降は毎回待ち時間が倍になります。それでも失敗した場合、承認申請の詳細のアクティビティに **External sync failed** と接続名が表示されます。管理者は `approvals documents events list <承認申請 ID> --json` で対象テーブルと同期番号（`retryId`）を確認できます。

1. まず対象データベースの接続と権限を復旧します。
2. 「View all approvals」と「Manage approvals」の両方の権限を持つ管理者が、元の承認申請で **Retry external sync** をクリックすると、新たに 3 回試行できます。再試行されるのはこの承認申請で失敗した同期だけです。書き戻しタスクを手作業で作り直したり、受領記録を削除したりしないでください。
3. リクエストが拒否された場合やロック待ちがタイムアウトした場合は、再読み込みしてから再試行します。受け付けられたという表示は再試行が始まったことを示すだけなので、元の同期番号で対象データベースの受領記録、影響行数、業務レコードを確認し、アクティビティに完了と表示されることを確かめます。

管理者は `approvals documents events list` で自動再試行のイベント `hook_outbox_retry` を確認できます。監査を有効にしている場合、手動再試行は `approvalFlows.retryExternalSync` として記録され、操作者、同期番号、結果が記載されます。

#### 受領記録のクリーンアップ

同期が成功してから 30 日経つと、受領記録はバックグラウンドでバッチごとにクリーンアップされます。1 回あたり最大 100 件で、未確認の受領記録は残されます。確認時は、クリーンアップの警告と対象データベースの削除権限をチェックします。同期の状態を手作業で変更しないでください。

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

### 外部サービスを呼び出す

#### 呼び出し方を選ぶ

まずデータの書き込み先を決め、次に外部サービスが使えないときに承認を進めてよいかを決めます。要件に書かれていない場合は、「このサービスが止まったら、承認も止めますか、進めますか。進める場合、メッセージは失われてもよいですか」と確認します。

| 業務の要件 | 書き方 | 失敗したとき | エディション |
| --- | --- | --- | --- |
| アプリのメインデータベースの業務テーブルに書き込む | `ctx.db.repository(...)` | 承認と一緒にロールバックされる | コミュニティ版 |
| 外部データベースに書き込む | `ctx.db.connection(...).outbox(...)`。[データベースをまたぐ書き戻し](#データベースをまたぐ書き戻し)を参照 | 承認はコミット済みで、自動で再試行される | プロフェッショナル版 |
| 外部サービスが成功しないと承認を進められない | `ctx.fn(...)` | 今回の操作がロールバックされ、操作したユーザーにエラーが表示される | コミュニティ版 |
| 承認は先に進めてよいが、メッセージは失えない | `ctx.enqueue(...)` | 承認はコミット済みで、自動で再試行され、その後は人が再試行する | プロフェッショナル版 |
| メッセージは失われてもよい | `ctx.enqueue(..., { optional: true })` | 承認はコミット済みで、失敗の記録だけが残る | プロフェッショナル版 |

承認を先に進めてよい場合は `ctx.enqueue` を優先します。遅いサービスが操作したユーザーを待たせることがなく、フックの実行時間も消費しません。

コミュニティ版では、`ctx.enqueue` があるとチェックが `FEATURE_UNAVAILABLE` を報告し、承認パッケージはインポートされません。コミュニティ版の `ctx.fn` の関数では、`run` の第 1 引数の `afterCommit(...)` でコミット後の処理を登録できます。ただし再試行されず、アプリの終了時に失われることがあるため、失えないメッセージの送信には使わないでください。

#### 関数を登録して呼び出す

`delivery` で、関数がどの呼び出しに対応するかを宣言します。`'sync'`（デフォルト、`ctx.fn` のみ）、`'async'`（`ctx.enqueue` のみ）、`'both'` のいずれかです。次の Provider は、予算の確保、経費の記録、チャットへの投稿を行う 3 つの関数を登録します。

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claim = z.object({ documentId: z.string(), amount: z.number() });

async function post(
  path: string,
  body: unknown,
  key: string,
  signal: AbortSignal,
): Promise<null> {
  const response = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok)
    throw Object.assign(new Error('The service refused the request.'), {
      status: response.status,
    });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claim,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record the claim',
        delivery: 'async',
        readOnly: false,
        args: claim,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post(
            '/claims',
            args,
            idempotencyKey,
            AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
          ),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'chat.announce',
        title: 'Announce in the group chat',
        delivery: 'async',
        readOnly: false,
        timeoutMs: 3000,
        args: z.object({ text: z.string() }),
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/messages', args, idempotencyKey, signal),
      }),
    );
  }
}
```

`FinanceServiceProvider` を `server/providers/index.ts` のリストに追加し、`FINANCE_URL` にサービスのアドレスを設定してから、経費精算が承認されたときに呼び出します。

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = {
      documentId: ctx.document.id,
      amount: Number(ctx.values.amount),
    };
    // 予算を確保できなければ、承認は成立しない。
    await ctx.fn('finance.reserveBudget', claim);
    // 記録は遅れてもよいが、失われてはいけない。
    await ctx.enqueue('finance.recordClaim', claim);
    // このメッセージは失われてもかまわない。
    await ctx.enqueue(
      'chat.announce',
      { text: `${ctx.values.title}: approved` },
      { optional: true },
    );
  },
});
```

`hook.settle.title` と `hook.settle.description` は `locales/` の言語ファイルに追加します。コミュニティ版では 2 か所の `ctx.enqueue` を削除します。

- `ctx.enqueue` は事後型のフックでだけ使えます。承認のトランザクション内で呼び出しを登録し、コミット後に送信します。トランザクションがロールバックされると、登録も取り消されます。
- 引数に使えるのは通常の JSON の値だけです。`undefined`、`NaN`、循環参照は使えません。秘密情報も入れないでください。引数が正しくない場合や登録に失敗した場合は、`optional: true` を付けていても今回の操作がロールバックされます。
- コミット後に実行される関数では `db`、`transaction`、`setRefKey`、`afterCommit` を使えません。データベースを使うときは `container` から新しい接続を取得します。`'both'` の関数は、第 1 引数の `delivery` でどちらの呼び出しかを区別します。

テストは実際のサービスにアクセスしません。各関数の戻り値を `tests/fixtures/functions.json` に書きます。

```json
{
  "finance.reserveBudget": { "result": null },
  "finance.recordClaim": { "result": null },
  "chat.announce": { "result": null }
}
```

呼び出しの順序と引数は `calls` アサーションで確認します。

```json
{
  "title": "An approved claim is settled",
  "steps": [
    {
      "action": "submit",
      "values": {
        "title": "Client dinner",
        "expenseType": "meals",
        "amount": 320,
        "expenseDate": "2026-12-18"
      }
    },
    { "action": "approve", "as": "mike" },
    {
      "expect": "calls",
      "calls": [
        { "name": "finance.reserveBudget", "args": { "amount": 320 } },
        { "name": "finance.recordClaim", "args": { "amount": 320 } },
        { "name": "chat.announce", "args": { "text": "Client dinner: approved" } }
      ]
    }
  ]
}
```

サービスが使えない場合をテストするには、戻り値を `{ "error": "Unavailable" }` に置き換え、`approve` のステップに `"expectError": { "reason": "HOOK_FAILED" }` を追加します。自動再試行と重複の処理は、実行中のアプリで確認します。

#### タイムアウト

| 範囲 | 制限 |
| --- | --- |
| 1 回の承認操作で実行されるすべてのフック | `ctx.fn` の呼び出しも含めて合計 3 秒。承認や差し戻しなどの操作では、複数のフックが実行されることがある |
| 関数の `timeoutMs` | 1 から 3000 までの整数（ミリ秒）。`ctx.fn` では残りの 3 秒は延長されない。`ctx.enqueue` では 1 回の試行ごとの制限になる |
| フックによる外部データベースの読み取り（プロフェッショナル版） | 1 回につき 1 秒 |

`signal` をリクエストに渡すと、タイムアウト時にリクエストが実際に中止されます。コミット後に実行される関数は、この 3 秒を消費しません。`timeoutMs` を設定しない場合、デフォルトのタイムアウトはありません。3 秒を超える時間が必要なサービスでは、上の `finance.recordClaim` のように自分で設定してください。5 分を超えると配信が中断したとみなされ、もう一度送信されることがあるため、5 分未満にします。

#### 失敗と再試行

**`ctx.fn` が失敗またはタイムアウトした場合**: 今回の操作は `HOOK_FAILED` でロールバックされ、操作したユーザーに「The approval's business logic failed. Please try again.」と表示されます。ToDo は残ります。フックで `try/catch` を使ってエラーを捕捉しても、承認は進みません。失敗してもよい呼び出しには `ctx.enqueue` を使います。承認がロールバックされても、外部サービスで完了した処理は取り消されません。

**`ctx.enqueue` が失敗した場合**（プロフェッショナル版）: 承認は通常どおり完了します。

- 1 回の呼び出しにつき最大 3 回試行されます。最初の再試行は 1 秒、2 回目は 2 秒待ちます。
- 3 回とも失敗すると、承認申請のアクティビティに「External sync failed」と関数名が表示されます。サービスの復旧後、「View all approvals」と「Manage approvals」の両方の権限を持つ人が **Retry external sync** をクリックするか、`approvals documents retry-external-sync <承認申請 ID> <同期番号>` を実行します。同期番号は `approvals documents events list <承認申請 ID> --json` の `retryId` です。手動で再試行するたびに、新たに 3 回試行できます。エージェントは再試行できません。
- `optional: true` を付けた呼び出しは 1 回だけ試行されます。失敗すると同じく「External sync failed」と表示されますが、再試行ボタンはなく、対応も不要です。

![承認申請のアクティビティ。3 回失敗した finance.recordClaim には「Retry external sync」があり、失われてもよい chat.announce には失敗の記録だけが残っている](https://static-docs.nocobase.com/v3/manual/foundation/approvals/external-sync-failed.webp)

失敗のログに記録されるのは、関数名、何回目の試行か、HTTP ステータス、一般的なネットワークエラーコードだけで、サービスの応答内容は記録されません。HTTP ステータスは、スローするエラーに `status` がある場合にだけ記録されます。

#### 重複処理を防ぐ

処理は完了したのに応答が途中で失われた場合など、外部サービスが同じメッセージを複数回受け取ることがあります。`idempotencyKey` をリクエストと一緒に送ります。受け取る側は、このキーと業務の結果を同じトランザクションで保存し、同じキーを受け取ったら前回の結果をそのまま返す必要があります。

- **`ctx.enqueue`**: 呼び出しごとに固有のキーを持ち、自動再試行でも手動再試行でも変わりません。
- **`ctx.fn`**: 処理者が同じ ToDo をもう一度操作しても、キーは変わりません。同じフック内の複数の `ctx.fn` は 1 つのキーを共有します。行ごとに呼び出す場合は、引数に行番号を含め、受け取る側で「キーと行番号」によって重複を判定します。
- **申請時の `ctx.fn`**: `afterStart` で失敗すると、新しい承認申請は保存されておらず、次に申請したときにキーが変わることがあります。この場合は、請求書番号などの業務番号で重複を判定します。

### データアクセスのレビュー

比較しやすいよう、テーブル名はできるだけ固定にします。バージョンを使用する前の確認ダイアログ（プロフェッショナル版）には、現在のバージョンと比べてフックで追加・削減された接続、データテーブル、操作が一覧表示されます。名前が動的に決まるテーブルはアスタリスクで表示されるため、フックのコードを再確認する必要があり、実際の書き込みは監査記録で確かめます。テストケースの `writes` と `calls` のアサーションで、条件を満たす場合と満たさない場合の両方をカバーしてください。[テストケース](files.md#テストケース)を参照してください。

## 通知イベント

| イベント | 送信されるとき | 受信者 | ノードで上書き可能 |
| --- | --- | --- | --- |
| `todo` | 処理できる ToDo が発生したとき。順次承認で次の人の番になったとき、転送や処理者の指定の後も含む | タスクの処理者 | 承認、処理 |
| `urge` | 催促が記録されたとき（プロフェッショナル版） | 催促された処理者 | 承認、処理 |
| `unassigned` | 処理者が見つからず、管理者による指定に回されたとき（プロフェッショナル版の `onEmpty: "admin"`） | 承認管理者 | 承認、処理 |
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
