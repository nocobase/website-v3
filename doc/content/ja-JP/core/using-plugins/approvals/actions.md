---
title: 承認操作
description: 申請者、処理者、追加署名者、CC 受信者、管理者ごとにサポートされている承認操作とその設定項目を確認し、プラグインのコードで承認にカスタム操作を追加する方法を説明します。
deprecated: true
---

## サポートされている操作

承認申請の詳細にどのボタンが表示されるかはサーバー側が決め、現在の立場と現在のステップで使える操作だけが表示されます。以下の設定項目は `flow.json` に書きます。プロフェッショナル版では、デザイナーの申請ノードと各ノードの設定でも変更できます。プロフェッショナル版と記した操作と設定項目は、コミュニティ版だけの場合は提供されません。`flow.json` にこれらの設定項目を書くと（`false` に設定した場合も含む）、コミュニティ版のチェックは `FEATURE_UNAVAILABLE` を報告します。

### 申請者

| 操作 | 使えるとき | 設定項目 | 意見 |
| --- | --- | --- | --- |
| 送信 | 申請者の範囲に含まれ、承認が有効 | 申請ノードの申請者（`start.initiators`） | — |
| 下書きの保存、下書きの削除 | 承認で下書きの保存が許可されている | `start.draft`。デフォルトで許可 | — |
| 取り下げ | 承認が進行中で、取り下げのルールを満たす | `settings.withdraw`: 最初のノードが処理される前（デフォルト）、フローが終わる前、不可。取り下げた承認申請は修正待ちになり、終わってはいない | 不要 |
| 催促（プロフェッショナル版） | 承認が進行中。同じ承認申請につき 1 時間に 1 回 | — | 不要 |
| 再申請 | 承認申請が取り下げられた、または申請者に差し戻された | 変更できるフィールドは「差し戻し後の修正」列のフィールド権限で決まる | 不要 |
| 申請の取り消し | 承認申請が取り下げられた、または申請者に差し戻された。取り消すと終了し、修正も送信もできなくなる | — | 不要 |
| コメント | この承認申請を閲覧できる | — | コメント内容は必須 |

### 処理者

| 操作 | ノード | 設定項目 | 意見 |
| --- | --- | --- | --- |
| 承認 | 承認 | `actions.approveNeedsComment` | デフォルトは任意 |
| 却下 | 承認 | `actions.reject`（デフォルトで許可）、`actions.rejectNeedsComment` | デフォルトは必須 |
| 処理完了 | 処理 | `actions.doneNeedsComment` | デフォルトは任意 |
| 差し戻し | 承認、処理 | `actions.return`: 申請者（デフォルト）、直前の処理ノード、通過済みの任意のノード、または不可 | 常に必須 |
| 担当者の変更（転送、プロフェッショナル版） | 承認、処理 | `actions.transfer`。デフォルトで許可。承認またはステップのユーザー範囲が設定されている場合はその範囲に制限 | 任意 |
| 承認者の追加（追加署名、プロフェッショナル版） | 承認、処理 | `actions.addSigner`: 不可（デフォルト）、追加署名者の処理後にそのまま次へ進む（`next`）、追加署名者が意見を出した後に自分に戻る（`back`）。ユーザー範囲に制限 | 任意 |
| コメント | 任意 | — | コメント内容は必須 |

承認ノードの承認方式は、複数人の場合にこのステップの結論をどう出すかを決めます。いずれか 1 人、全員、順次の全員承認は両方の版にあり、比率や人数による投票（`mode: "vote"`）はプロフェッショナル版が提供します。投票では、1 回の却下が反対 1 票として数えられます。

### 追加署名者（プロフェッショナル版）

| 追加署名の方式 | 追加署名者ができること | 意見 |
| --- | --- | --- |
| 追加署名者の処理後にそのまま次へ進む（`next`） | 処理者と同じように承認、却下、差し戻し、処理完了ができ、処理後は次のステップに進む | そのノードの処理者と同じ |
| 追加署名者が意見を出した後に自分に戻る（`back`） | 賛成または反対を示す。意見は依頼した人に戻り、承認申請が却下されることはない | 反対の場合は必須 |

### CC 受信者

CC 受信者は承認申請を閲覧し（フィールドは CC ノードのフィールド権限に従って表示されます）、コメントし、自分の CC を既読または未読にできます。CC ノードの対象は `to` で設定し、ロール、指定ユーザー、申請者のいずれかです。

### 管理者

| 操作 | 必要な権限 | 意見 |
| --- | --- | --- |
| 終了 | `approvalFlows.documents/manage`。承認申請が進行中または修正待ち（取り下げまたは差し戻し） | 理由は必須 |
| 管理者に許可されたカスタム操作 | `approvalFlows.documents/view` と `approvalFlows.documents/manage` | 操作の定義による |
| 担当者の割り当て直し（管理者、プロフェッショナル版） | `approvalFlows.documents/manage`。ユーザー範囲に従い、初回処理前の取り下げ可否を維持 | 任意 |
| 処理者の指定（プロフェッショナル版） | `approvalFlows.documents/manage`。ステップに処理者の指定待ちのタスクがある | 不要 |
| 催促（プロフェッショナル版） | `approvalFlows.documents/manage`。頻度制限を受けない | 不要 |
| 外部同期の再試行（プロフェッショナル版） | `approvalFlows.documents/manage`。フックが登録した外部書き込みまたは外部サービスの呼び出しが失敗した | 不要 |
| ToDo の引き継ぎ（プロフェッショナル版） | `approvalFlows.documents/view` と `handover` | 不要 |

処理者が見つからない場合の動作は `settings.onEmpty` で決まります。コミュニティ版には `fail`（今回の操作が失敗してロールバックされる）しかありません。プロフェッショナル版には `admin`（管理者による指定に回す。プロフェッショナル版のデフォルト）と `autoApprove`（自動承認）もあります。処理者が申請者本人の場合に通常どおり処理するか自動承認するかは `settings.onApplicant` で決まり、両方の版にあります。承認の統合（`settings.dedupe`、プロフェッショナル版）を有効にすると、同じユーザーは後続のステップで以前の意見を引き継いで自動承認されます。

## カスタム承認操作を追加する

組み込みの操作で足りない場合は、コードで独自の操作を登録できます。コミュニティ版とプロフェッショナル版の両方で使えます。経費精算を例にします。財務承認のとき、財務担当は承認申請全体を差し戻さずに、先に承認したマネージャーに確認したいとします。サンプルアプリ [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) はコミュニティ版のアプリで、npm で公開されている `@nocobase/app-plugin-approvals` だけに依存し、このために 2 つの操作を登録しています。

- **Request info**（補足説明の依頼、`expense.requestInfo`）: 財務承認で処理待ちの処理者が、タスクカードの **More** から、このラウンドで前のステップをすでに処理した人を選び、質問を書きます。
- **Answer request**（依頼に回答、`expense.answerInfo`）: 質問された人が承認申請のヘッダーから質問ごとに 1 回回答します。質問した人のタスクがまだ処理待ちであることが条件です。「Request info」とスイッチを共有します。

質問と回答は承認申請のアクティビティに表示され、承認申請を閲覧できる人全員に見えます。双方にアプリ内通知が 1 件ずつ届きます。この 2 つの操作は追加の閲覧権限を与えず、票として数えられず、処理者を変えず、承認の結論にも影響しません。

![2 ペイン構成の承認センターで財務担当がカスタム操作ダイアログから前の承認者を選び、質問を入力する画面](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225-ja.webp)

![部門マネージャーが回答すると、質問と回答が右側の履歴タイムラインに表示される](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225-ja.webp)

カスタム操作は 3 つの部分で構成されます。サーバー側で操作のロジックを登録し、クライアント側でボタンを登録し、承認のバージョンでノードに対して有効にします。サンプルアプリの実行手順は [README](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/README.MD) を参照してください。

### サーバー側で操作を登録する

アプリまたはプラグインのサーバー側 Provider の `boot()` で通知イベントと操作を登録します。以下はサンプルの [`server/providers/expense-feedback.ts`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/server/providers/expense-feedback.ts) からの抜粋で、「Request info」とその通知イベントだけを残しています。

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

// このラウンドで前のステップを処理し、まだ参加している人。自分と自動処理のタスクは除く
function earlierReviewers(context: ApprovalActionContext): string[] {
  const ids = context.tasks
    .filter(
      (task) =>
        task.kind !== 'cc' &&
        task.nodeKey !== context.node.key &&
        task.status !== 'pending' &&
        !task.auto &&
        task.assigneeId !== null &&
        task.assigneeId !== context.actorId &&
        context.participants.has(task.assigneeId),
    )
    .map((task) => task.assigneeId as string);
  return [...new Set(ids)];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
    // notify には登録済みの通知イベントを使う
    await registerApprovalNoticeEvent(this.app, {
      event: 'expense.infoRequested',
      context: 'cc',
      contributor: 'approvals-expense-claim',
      contributorLabel: 'Expense claims',
      name: 'Information requested',
      trigger: 'A finance reviewer asks you about a claim',
      recipients: 'The earlier reviewer who was asked',
      locales: ['en-US'],
      variables: [],
      defaults: () => ({
        title: '{{actor.nickname}} asks about “{{document.title}}”',
        body: '{{actor.nickname}} needs more information about {{approval.name}} “{{document.title}}”. Open it to answer: {{document.url}}',
      }),
    });

    registerApprovalAction(this.app, {
      key: 'expense.requestInfo',
      label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
      target: 'task',
      nodes: ['approve'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipientId: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      // 前の承認者だけを選択肢にする。空ならボタンは表示されない
      available: (context) =>
        earlierReviewers(context).map((userId) => ({ id: userId, userId })),
      execute: (context, input) => {
        if (!earlierReviewers(context).includes(input.recipientId))
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

「Answer request」も同じ書き方です。`switchKey: 'expense.requestInfo'` でスイッチを共有し、`target` は `document` です。`available` は `context.events` から、現在の人に送られ、まだ回答がなく、質問した人のタスクが処理待ちの質問を選択肢として返します。`execute` はもう一度確認し、質問した人に通知します。Provider を `server/providers/index.ts` のリストに追加すると、アプリの起動時に登録されます。

主な設定項目:

| 設定項目 | 説明 |
| --- | --- |
| `key` | 名前空間付きの一意なキー。例: `expense.requestInfo` |
| `label` | 言語ごとの名前。デザイナーのスイッチとボタンで使われる |
| `target` | `task`: 現在の人の処理待ちタスクが対象。`document`: 承認申請全体が対象 |
| `nodes` | 対象のノードの種類: `approve`、`handle` |
| `roles` | 使える人: `applicant`、`assignee`、`cc`、`admin`。`assignee` にはこのラウンドで処理済みの人も含まれる。`admin` は `approvalFlows.documents/view` と `manage` の両方を持つ人。`task` が対象の場合は、そのタスクの処理者であることも必要 |
| `statuses` | 使える承認申請の状態。例: `running` |
| `bumpRevision` | 操作で承認申請のリビジョン番号が変わるかどうか。変わる場合、呼び出し側は開いたときのリビジョン番号を渡す必要がある |
| `schema` | 入力の検証ルール |
| `available` | 省略可。使えるかどうか、または選択肢（質問できる人など）を返す。純粋関数にする |
| `execute` | 操作を実行し、アクティビティに書き込む公開フィールド `data` と、通知が必要な場合は `notify` を返す |
| `switchKey` | 省略可。別の登録済み操作とスイッチを共有する。例: 「Answer request」が「Request info」のスイッチを共有する |

`execute` では、読み取り専用のラウンド、タスク、参加者、それまでの拡張イベントと照らして入力をもう一度確認します。コールバックで外部への副作用を起こさないでください。事前チェックは実行後にロールバックされ、`approvals test` も同じコードを実行します。通知はトランザクションのコミット後に送られます。`notify.event` には登録済みの通知イベント（[カスタム通知イベント](hooks.md#カスタム通知イベント)を参照）を使い、まだ参加している人にだけ送られます。操作でタスクやフローの経路を変えることはできません。

登録関数は登録解除関数を返します。サンプルはアプリ自身の Provider で登録しており、登録はアプリのコンテナと一緒に破棄されるので、`shutdown()` では解除していません。`approvals test` はアプリを起動して終了したあとに登録済みの操作を読むため、先に解除するとテストが操作を見つけられなくなります。

### クライアント側でボタンを登録する

クライアントの起動時に、サーバー側と同じ `key` で `registerApprovalActionButton` を呼び出します。サンプルは [`client/approvals/expense-feedback.ts`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/client/approvals/expense-feedback.ts) で 2 つのボタンを登録し、`client/service-provider.ts` のクライアント Provider が `register()` でそれを呼び出します。

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { AnswerInfoForm, RequestInfoActivity, RequestInfoForm } from './expense-feedback-forms.js';

registerApprovalActionButton({
  key: 'expense.requestInfo',
  label: { 'en-US': 'Request info', 'zh-CN': '请求补充说明' },
  position: 'taskMore',
  form: RequestInfoForm,
  activity: RequestInfoActivity,
});
registerApprovalActionButton({
  key: 'expense.answerInfo',
  label: { 'en-US': 'Answer request', 'zh-CN': '回复补充说明' },
  position: 'header',
  form: AnswerInfoForm,
});
```

`position` は `task`（タスクカード上）、`taskMore`（タスクカードの More メニュー内）、`header`（詳細ページのヘッダー）のいずれかです。`form` を渡さない場合は既定のコメント入力欄が使われ、`comment` が送信されます。`available` が返す選択肢は自動では表示されません。質問する相手の選択などの入力が必要な場合は、カスタムの `form` コンポーネントを渡します。このコンポーネントは、閲覧できる承認申請、使える操作（`choices` を含む）、現在の入力、`onChange` を受け取ります。サンプルの [`expense-feedback-forms.tsx`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/client/approvals/expense-feedback-forms.tsx) は選択肢をラジオボタンの一覧で表示し、承認申請の各ステップのタスクから名前を取り出します。`activity` を使うと、この操作のアクティビティでの表示をカスタマイズできます。サンプルでは「Asked Mike Brown」と表示します。ページや API を上書きする必要はありません。

### 承認のバージョンで有効にする

登録したら、承認の `flow.json` で、対象のノードの `actions.extensions` で有効にし、ほかの操作の設定はそのまま残します。プロフェッショナル版では、アプリ CLI の `approvals options --json` で登録済みの操作（`actionExtensions`）を確認できます。サンプルの [`flow.json`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/approvals/expense-claim/flow.json) では財務承認で有効にしています。

```json
{
  "key": "fin",
  "type": "approve",
  "name": "node.fin",
  "assignee": { "type": "env" },
  "actions": {
    "return": ["applicant", "previous"],
    "extensions": { "expense.requestInfo": true }
  }
}
```

書かないか `false` にすると無効です。スイッチを共有する「Answer request」は個別に書く必要はありません。プロフェッショナル版のデザイナーでは、ノード設定の「Settings › Allowed actions」に同じスイッチが表示されます。変更後は新しいバージョンを納品し、人が使用を選びます。進行中の承認申請は元のバージョンのままで、新しい操作は表示されません。

オフラインチェック（`approvals check --offline`）はファイル構造だけを確認します。アプリに対して `approvals check` を実行すると、操作が登録されていること、ノードの種類が一致することが確認されます。アプリで登録されていない操作をバージョンが参照していると、チェックは `FEATURE_UNAVAILABLE` を報告します。バージョンで独自にキーを作らず、アプリの開発者に操作を登録してもらってください。

### カスタム操作をテストする

テストケースでは `executeAction` ステップで操作を呼び出します。`as` はテスト用ユーザーの別名で、`node` でその人の処理待ちタスクを選びます（`document` が対象の場合は省略）。入力では `{ "$user": "mike" }` でテスト用ユーザーを、`{ "$event": "request" }` で前のステップが `saveAs` で保存したアクティビティを参照できます。サンプルの [`request-info.test.json`](https://github.com/nocobase/docs-examples-v3/blob/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim/approvals/expense-claim/tests/route/request-info.test.json):

```json
{
  "title": "Finance asks the manager for more information",
  "steps": [
    { "action": "submit", "values": { "title": "Client dinner", "expenseType": "meals", "amount": 1240, "expenseDate": "2026-12-17" } },
    { "action": "approve", "as": "mike" },
    {
      "action": "executeAction",
      "as": "fiona",
      "node": "fin",
      "key": "expense.requestInfo",
      "input": { "recipientId": { "$user": "mike" }, "comment": "Which client attended?" },
      "saveAs": "request"
    },
    {
      "action": "executeAction",
      "as": "mike",
      "key": "expense.answerInfo",
      "input": { "requestId": { "$event": "request" }, "comment": "Northwind Traders, two people." }
    },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } },
    {
      "expect": "notices",
      "items": [
        { "type": "expense.infoRequested", "to": "mike" },
        { "type": "expense.infoAnswered", "to": "fiona" }
      ]
    }
  ]
}
```

承認のバージョンでカスタム操作を有効にしている場合、`approvals test` は登録済みの操作を読み込むためにアプリを起動します。先にアプリの設定（`pnpm nocobase config init`）を済ませてください。同じ `requestId` を繰り返すとリプレイをテストできます。事前チェックの結果は `{ "expect": "precheck", "event": "extension", ... }` で確認します。プロフェッショナル版では、`approvals simulate` の入力に `actionSteps` を加えると、一時データベースでこれらのステップを予行演習できます。テストケースの書き方の詳細は[承認ディレクトリのファイル](files.md#テストケース)を参照してください。

### API から呼び出す

承認申請の詳細の `actions.extensions` に、現在使えるカスタム操作が列挙されます。`POST /api/approvalFlows/documents/{id}/precheck` を呼び出して事前チェックします。`event` を `extension` にし、`key`、`input`、`task` が対象の場合のタスク ID、開いたときのリビジョン番号を渡します。本番の実行では `event` を一意の `requestId` に置き換えます。結果がはっきりしない場合は同じ内容で再試行します。リプレイでは現在の詳細が返され、`Idempotency-Replayed: true` レスポンスヘッダーが付きます。
