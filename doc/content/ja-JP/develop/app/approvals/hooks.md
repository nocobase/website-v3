---
title: イベント
metaDescription: "承認イベントの実行タイミングと機能境界、業務データ読み書き用イベントの作成、外部 DB 書き戻しと外部呼び出し、イベント用サーバー関数登録と冪等処理。"
---

承認はデフォルトで自身の申請データのみを読み書きします。提出前の業務ルール検証、承認後の業務テーブル更新、外部システム同期が必要な場合は、承認パッケージ内にイベント（`hooks/<moment>.ts`）を定義します。

> [!NOTE]
> コミュニティ版では、アプリの主データベースを読み書きしたり同期サーバー関数を呼び出したりする基本イベントの作成と実行をサポートしており、フロー設計に読み取り専用の「イベント」ビューが表示されます。プロフェッショナル版ではさらに、オンラインエージェントによるイベント作成、外部 DB 書き戻し、非同期外部システム呼び出しが利用できます。

## 実行タイミングと機能境界

フックは承認のライフサイクル上の主要なタイミングに組み込まれ、**事前（インターセプト）** フック（保存前に検証や計算を行い、失敗時は操作をブロックしてエラーを表示）と **事後（ポスト）** フック（保存後に業務テーブルを読み書きしたり外部呼び出しを起動したりする）の 2 種類に分かれます。

| タイミング | 種別 | 実行されるとき |
| --- | --- | --- |
| 提出 / 再申請前 | 事前 | 業務ルールの検証、またはそのステップで編集不可のフィールドの自動計算 |
| 提出 / 再申請後 | 事後 | 申請の保存後に業務書き込みを実行（予算の確保など） |
| ノードに入った後 | 事後 | 承認・処理・CC ノードに到達し、タスクや CC が作成されたとき |
| タスク処理前 | 事前 | 処理者の操作が保存される前の検証や計算 |
| タスク処理後 | 事後 | タスク操作が完了した後（自動承認、転送、承認者追加、担当者指定を含む） |
| ノードを出た後 | 事後 | ノードが完了したとき、または差し戻し・却下・取り下げ・終了によって中断されたとき |
| 申請終了後 | 事後 | 申請が承認済み、却下、申請の取り消し、または管理者による終了で完了したとき |

フックには次の厳格な境界があります。

- **経路は変更できない**: フックからフローの経路、処理者、申請ステータスを変更することはできません。条件分岐ノードとサブフローノードにはフックを配置できません。並列承認ノードは自身の `node.<key>.afterEnter`（分岐の `afterEnter` より先に実行され、参加する分岐がない場合も含む）と `node.<key>.afterLeave`（`ctx.outcome`: `approved`、`rejected`、`returned`、`skipped`、`cancelled`）を実行しますが、`beforeAct` と `afterAct` は受け付けません（各分岐の承認ノードでは 4 つのステップフックすべてが利用できます）。
- **トランザクションの一貫性**: プライマリデータベースのフックは、承認操作と同じデータベーストランザクション内で実行され、1 回の操作に含まれるすべての同期フックで合計 3 秒のタイムアウト上限を共有します。いずれかが失敗またはタイムアウトすると、操作全体がロールバックされます。
- **セキュリティ境界**: フックはファイルシステムや任意のネットワークへアクセスできないサーバーサンドボックス内で動作しますが、承認以外の業務テーブルに対してシステムレベルのデータベース権限を持ちます（一括書き込みの上限は 200 行）。フックコードの作成やインポートには高リスク権限の **Edit approval code**（`approvalFlows.flows/code`）が必要なため、システム管理者のみに付与してください。

### 取り下げと取り消しが業務データに与える影響

提出時に予算や在庫を確保し、申請が通らなかった場合に解放するような連携をエージェントへ依頼するときは、**取り下げ** と **申請の取り消し** の違いを意識してください。

- **取り下げ**: 申請者が修正のために申請を手元へ戻す操作です。申請はまだ終了していないため、「申請終了後」フックは実行されません。再申請時には提出前後のフックが再び実行されるため、枠を二重確保しないようエージェントへ伝えてください。
- **申請の取り消し**: 申請者が申請を完全にやめる操作です。ここで初めて申請が終了し、「申請終了後」フックが 1 回実行されて確保済みの枠が解放されます（却下や管理者による終了でも同様です）。

## イベントの作成と業務データの読み書き

承認フックは、ファイルシステムやネットワークへのアクセスを持たない制限されたサーバーサンドボックス内で実行されます。プライマリデータベースのテーブルは `ctx.db.repository(...)` で直接読み書きでき、外部データベースへの書き戻しはプロフェッショナル版の `outbox` を使います。また、アプリ側にサーバー関数を登録して `ctx.fn` や `ctx.enqueue` から呼び出すこともできます。

フックは `approvals/<key>/hooks/<moment>.ts` に配置し、`@nocobase/app-plugin-approvals/hooks` の `defineHook(...)` をデフォルトエクスポートします。フックは実行中の承認操作と同じデータベーストランザクション内で動作するため、失敗すると操作全体がロールバックされます。

```ts
// approvals/expense-claim/hooks/afterEnd.ts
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

- **メタデータと型**: `id` は一意かつ安定させ、`title` と `description` には多言語キーを指定します。`kind` は `validate`、`compute`、`write`、`function`、`custom` のいずれかです。`Values` などの型は `model.json` と `flow.json` から自動生成されます。共通の純粋関数ヘルパーは `lib/*.ts` に配置してください。
- **実行タイミング**: 事前（インターセプト）フックは `beforeStart` と `node.<key>.beforeAct`（`ctx.reject({ field, message })` の呼び出しや編集不可フィールドの計算が可能）、事後（ポスト）フックは `afterStart`、`node.<key>.afterEnter`、`node.<key>.afterAct`、`node.<key>.afterLeave`、`afterEnd` です。`afterLeave` / `afterEnd` は `outcome` で、`beforeAct` / `afterAct` は `action` で絞り込めます。
- **取り下げと申請の取り消しの `outcome` 名称**: **取り下げ**（Withdraw）をクリックすると、現在ノードの `afterLeave` が `outcome: 'cancelled'` で実行され、`afterEnd` は実行されません（再申請時に `beforeStart` / `afterStart` が再実行されます）。**申請の取り消し**（Cancel request）をクリックすると申請が終了し、`afterEnd` が `outcome: 'withdrawn'` で 1 回実行されます。
- **データベースアクセス**: `ctx.db.repository(<table>)` は `findOne`、`findMany`、`count`、`exists` に対応し、事後フックではさらに `createOne`、`updateMany`、`upsertOne`、`deleteMany`（アトミックな `{ increment }` / `{ decrement }` を含む）および `ctx.writeBack(...)` が使えます。一括書き込みにはフィルターが必須で一致が 200 行を超えると失敗します。承認用テーブルにはアクセスできません。プロフェッショナル版の有効化ダイアログで `*` が表示されないよう、テーブル名は可能な限り静的に指定してください。プロフェッショナル版では `nocobase-app approvals data options --json` で利用可能な接続、テーブル、フィールドを確認できます。

## 外部データベースへの書き戻しと外部呼び出し

外部データベースへの書き戻しや外部システムの呼び出し（開発者が登録したサーバー関数を経由）を行うときは、障害発生時に業務上どのような振る舞いが必要かをエージェントへ明確に伝えます。

| 業務要件 | しくみ | 外部障害時の振る舞い | エディション |
| --- | --- | --- | --- |
| アプリのプライマリ DB テーブルを読み書きする | トランザクション内のリポジトリアクセス | 承認操作と一緒にロールバック | コミュニティ版 |
| 外部サービスが成功しないと承認を進められない | 同期サーバー関数 | 承認操作をブロックしてロールバックし、実行者にエラーを表示 | コミュニティ版 |
| 外部データベースへ書き込む、またはメッセージを失えない | 外部書き戻し / 非同期キュー | 承認は完了する。自動で 3 回再試行し、それでも失敗するとアクティビティに「External sync failed」を表示。復旧後に管理者が **Retry external sync** をクリックして再実行 | プロフェッショナル版 |
| 欠落が許容されるベストエフォートの外部通知 | 任意の非同期呼び出し | 承認は完了する。1 回のみ試行して失敗をログに記録し、再試行ボタンは表示しない | プロフェッショナル版 |

フックを含むバージョンを有効にする前は、プロフェッショナル版の確認ダイアログ（またはローカルエージェントの差分サマリー）で、追加・削除された接続、テーブル、操作を必ず確認してください。項目に `*`（動的なテーブル名）が含まれている場合は開発者にフックコードを確認してもらい、実際の書き込み内容は[監査ログ](../server/audit-logs.md)で確認します。

- **外部データベースへの書き戻し（プロフェッショナル版）**: 事後フックから `ctx.db.connection(...).outbox(...)` でコミット後に外部データソースへ書き戻せます。有効化前に次の 3 点を確認してください。(1) 各書き込み先データベースにレシートテーブル `approvalHookReceipts`（64 文字以上の文字列主キー `id` と整数型 `affectedRows`）を作成・登録しておくこと。(2) アプリの DB アカウントがレシートテーブルへの CRUD 権限と対象業務テーブルへの最小権限を持ち、アトミックなロールバックテストを通過すること。(3) 同時実行制御サービス（共有ロックバックエンド）、バックグラウンドジョブ、監査ログ送信が正常稼働していること。各書き込みは最大 3 回（1 秒、2 秒のバックオフ）まで再試行され、確認済みから 30 日を過ぎたレシートは最大 100 件ずつ削除されます。接続の宣言方法と付属ファイルについては、[外部接続ディレクトリ](definition.md#外部接続ディレクトリ)を参照してください。
- **フックからの登録済み関数呼び出し**: 同期呼び出しには `ctx.fn(...)`（コミュニティ版・プロフェッショナル版。失敗またはタイムアウト時は `HOOK_FAILED` でロールバックされ、`try/catch` では抑止不可）、コミット後の非同期配信には `ctx.enqueue(...)`（プロフェッショナル版の事後フックのみ。シークレットを含まないプレーン JSON 引数。3 回自動再試行し、その後は管理者が **Retry external sync** をクリックするか `nocobase-app approvals documents retry-external-sync <request ID> <retryId>` を実行。`{ optional: true }` は再試行ボタンなしで 1 回のみ試行）を使います。事前フックから呼び出せるのは `readOnly: true` の関数のみです。
- **タイムアウトとテストフィクスチャ**: 1 回の操作に含まれるすべての同期フック（`ctx.fn` を含む）は合計 **3 秒** の実行時間枠を共有し、外部 DB 読み取りの上限は 1 秒です（プロフェッショナル版）。`ctx.enqueue` はこの 3 秒枠の外で実行されます。`pnpm nocobase approvals test` では `tests/fixtures/functions.json`（例: `{ "finance.reserveBudget": { "result": null } }` または `{ "error": "Unavailable" }`）でサーバー関数をスタブ化し、`calls` と `writes` で呼び出しと書き込みを検証します。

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
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // Pro
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // Pro
  },
});
```

## イベント用のサーバー関数を登録する

`defineApprovalFunction` で関数を定義し、`ServiceProvider.register()` 内で `approvalFunctionsToken` に登録します。

- グローバルで一意な `<namespace>.<name>` キーを使い、`args` と `result` を Zod で宣言して実行時検証とビルド時のフック型生成に利用します。
- `delivery` には `'sync'`（デフォルト。`ctx.fn` 用）、`'async'`（プロフェッショナル版。事後フックの `ctx.enqueue` 用）、または `'both'`（`context.delivery` で判別）を設定します。
- 事前フックから呼び出せるのは `readOnly: true` の関数のみです。書き込みを行う関数は `readOnly: false` とし、コンテキスト引数の `transaction` を使って承認トランザクションに参加します。
- 登録は必ず **`register()`** 内で行い、`boot()` には書かないでください。ビルド時チェックは `register()` までしか実行しないため、`boot()` で登録すると `HOOKS_UNKNOWN_FUNCTION` になります。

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

このプロバイダーを `server/providers/index.ts` に追加すると、フックから `await ctx.fn('expense.limitFor', { expenseType })` を呼び出せます。関数のシグネチャを変更したらアプリを再ビルドしてください。

### 外部サービス連携と冪等性

外部 HTTP サービスを呼び出すときは、関数コンテキストの `idempotencyKey` と `signal` を転送します。

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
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
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **タイムアウトとキャンセル**: `timeoutMs` には 1〜3000 ms を指定でき、常に `signal` を転送してください。`delivery: 'async'` の関数はコミット後に実行されるため `db`、`transaction`、`setRefKey`、`afterCommit` は渡されません（必要な場合はコンテナから新しい DB 接続を取得します）。応答の遅いエンドポイントでは 5 分以内の `AbortSignal.timeout(...)` を合成してください。
- **冪等性**: 同一トランザクション内の重複を防ぐため `idempotencyKey` を外部サービスへ渡します。1 つのフック内で複数回 `ctx.fn` を呼ぶ場合は同じキーが共有されるため、ループでは行インデックスを含め、`afterStart` の再試行には業務キーも併用します。
- **エラーログ**: 送出するエラーに `status` を付与しておくと、レスポンス本文を記録せずに HTTP ステータスコードだけを失敗ログへ残せます。コミュニティ版の `ctx.fn` はベストエフォートのコミット後処理として `afterCommit(...)` を利用できますが、再試行は行われないため、欠落が許されない連携には使わないでください。
