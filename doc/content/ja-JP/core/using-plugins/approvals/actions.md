---
title: 承認操作
description: 申請者、処理者、追加署名者、CC 受信者、管理者ごとにサポートされている承認操作とその設定項目を確認し、プラグインのコードで承認にカスタム操作を追加する方法を説明します。
---

## サポートされている操作

承認申請の詳細にどのボタンが表示されるかはサーバー側が決め、現在の立場と現在のステップで使える操作だけが表示されます。以下の設定項目は `flow.json` に書きます。プロフェッショナル版では、デザイナーの申請ノードと各ノードの設定でも変更できます。プロフェッショナル版と記した操作と設定項目は、コミュニティ版だけの場合は提供されません。`flow.json` にこれらの設定項目を書くと（`false` に設定した場合も含む）、コミュニティ版のチェックは `FEATURE_UNAVAILABLE` を報告します。

### 申請者

| 操作 | 使えるとき | 設定項目 | 意見 |
| --- | --- | --- | --- |
| 送信 | 申請者の範囲に含まれ、承認が有効 | 申請ノードの申請者（`start.initiators`） | — |
| 下書きの保存、下書きの削除 | 承認で下書きの保存が許可されている | `start.draft`。デフォルトで許可 | — |
| 取り下げ | 承認が進行中で、取り下げのルールを満たす | `settings.withdraw`: 最初のノードが処理される前（デフォルト）、フローが終わる前、不可 | 不要 |
| 催促（プロフェッショナル版） | 承認が進行中。同じ承認申請につき 1 時間に 1 回 | — | 不要 |
| 再申請 | 承認申請が申請者に差し戻された | 変更できるフィールドは「差し戻し後の修正」列のフィールド権限で決まる | 不要 |
| 申請の取り消し | 承認申請が申請者に差し戻された | — | 不要 |
| コメント | この承認申請を閲覧できる | — | コメント内容は必須 |

### 処理者

| 操作 | ノード | 設定項目 | 意見 |
| --- | --- | --- | --- |
| 承認 | 承認 | `actions.approveNeedsComment` | デフォルトは任意 |
| 却下 | 承認 | `actions.reject`（デフォルトで許可）、`actions.rejectNeedsComment` | デフォルトは必須 |
| 処理完了 | 処理 | `actions.doneNeedsComment` | デフォルトは任意 |
| 差し戻し | 承認、処理 | `actions.return`: 申請者（デフォルト）、直前の処理ノード、通過済みの任意のノード、または不可 | 常に必須 |
| 転送（プロフェッショナル版） | 承認、処理 | `actions.transfer`。デフォルトで許可 | 任意 |
| 追加署名（プロフェッショナル版） | 承認、処理 | `actions.addSigner`: 不可（デフォルト）、追加署名者の処理後にそのまま次へ進む（`next`）、追加署名者が意見を出した後に自分に戻る（`back`） | 任意 |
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
| 終了 | `approvalFlows.documents/manage`。承認申請が進行中または差し戻し後の修正中 | 理由は必須 |
| 管理者に許可されたカスタム操作 | `approvalFlows.documents/view` と `approvalFlows.documents/manage` | 操作の定義による |
| 転送（管理者、プロフェッショナル版） | `approvalFlows.documents/manage` | 任意 |
| 処理者の指定（プロフェッショナル版） | `approvalFlows.documents/manage`。ステップに処理者の指定待ちのタスクがある | 不要 |
| 催促（プロフェッショナル版） | `approvalFlows.documents/manage`。頻度制限を受けない | 不要 |
| 外部同期の再試行（プロフェッショナル版） | `approvalFlows.documents/manage`。フックが登録した外部書き込みが失敗した | 不要 |
| 担当者ごとの引き継ぎ（プロフェッショナル版） | `approvalFlows.documents/view` と `handover` | 不要 |

処理者が見つからない場合の動作は `settings.onEmpty` で決まります。コミュニティ版には `fail`（今回の操作が失敗してロールバックされる）しかありません。プロフェッショナル版には `admin`（管理者による指定に回す。プロフェッショナル版のデフォルト）と `autoApprove`（自動承認）もあります。処理者が申請者本人の場合に通常どおり処理するか自動承認するかは `settings.onApplicant` で決まり、両方の版にあります。承認の統合（`settings.dedupe`、プロフェッショナル版）を有効にすると、同じユーザーは後続のステップで以前の意見を引き継いで自動承認されます。

## カスタム承認操作を追加する

組み込みの操作で足りない場合は、プラグインのコードで独自の操作を登録できます。コミュニティ版とプロフェッショナル版の両方で使えます。経費精算を例にします。財務承認のとき、財務担当は承認申請全体を差し戻さずに、先に承認したマネージャーに確認したいとします。プロフェッショナル版のサンプルプラグイン `@nocobase/app-plugin-approval-flows-example` は、このために 2 つの操作を登録しています。

- **Ask for feedback**（意見を求める、`example.consult`）: 承認ノードまたは処理ノードで処理待ちの処理者が、このラウンドですでに処理した人または CC の参加者を選び、質問を書きます。
- **Reply to question**（質問に回答、`example.reply`）: 質問された人が承認申請のヘッダーから 1 回回答します。質問した人のタスクがまだ処理待ちであることが条件です。「Ask for feedback」とスイッチを共有します。

質問、回答、双方の名前は承認申請のアクティビティに表示され、承認申請を閲覧できる人全員に見えます。この 2 つの操作は追加の閲覧権限を与えず、票として数えられず、処理者を変えず、承認の結論にも影響しません。

![財務担当が Ask for feedback ダイアログでマネージャーを選び、質問を入力する](/assets/manual/foundation/approvals/custom-action-dialog.webp)

![マネージャーが回答すると、質問と回答が財務のステップのアクティビティに表示される](/assets/manual/foundation/approvals/custom-action-activity.webp)

カスタム操作は 3 つの部分で構成されます。サーバー側で操作のロジックを登録し、クライアント側でボタンを登録し、承認のバージョンでノードに対して有効にします。

### サーバー側で操作を登録する

プラグインのサーバー側 Provider の `boot()` で通知イベントと操作を登録し、`registerApprovalAction` が返す登録解除関数を保存して、`shutdown()` で呼び出します。以下のコードはサンプルプラグインの `server/consultation.ts` を簡略化したもので、「Ask for feedback」だけを残しています。「Reply to question」も同じ書き方で、`switchKey: 'example.consult'` でスイッチを共有し、`target` は `document`、`roles` は `['assignee', 'cc']` です。

```ts
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const askLabel = { 'en-US': 'Ask for feedback', 'zh-CN': '征询意见', 'ja-JP': '意見を求める' };

// 質問できる人：このラウンドですでに処理した承認者と処理者、および CC の参加者。自分と自動処理のタスクは除く
function recipients(ctx: ApprovalActionContext) {
  if (ctx.task?.kind !== 'main') return [];
  const people = new Set<string>();
  for (const t of ctx.tasks) {
    if (
      t.assigneeId &&
      t.assigneeId !== ctx.actorId &&
      ctx.participants.has(t.assigneeId) &&
      !t.auto &&
      (t.kind === 'cc' || ['approved', 'done', 'agreed', 'disagreed'].includes(t.status))
    )
      people.add(t.assigneeId);
  }
  return [...people].map((id) => ({ id, userId: id }));
}

export class ConsultActionsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@example/approval-consult';
  private unregister?: () => void;

  public override async boot(): Promise<void> {
    // 通知には登録済みの通知イベントを使う
    await registerApprovalNoticeEvent(this.app, {
      event: 'example.consult',
      context: 'todo',
      contributor: '@example/approval-consult',
      contributorLabel: 'Approval example',
      name: askLabel['en-US'],
      trigger: 'A reviewer asks for feedback',
      recipients: 'Selected participant',
      variables: [],
      locales: Object.keys(askLabel),
      defaults: (locale) => ({
        title: askLabel[locale as keyof typeof askLabel] + ' ({{document.title}})',
        body: '{{actor.nickname}}\n{{action.comment}}',
      }),
    });
    this.unregister = registerApprovalAction(this.app, {
      key: 'example.consult',
      label: askLabel,
      target: 'task',
      nodes: ['approve', 'handle'],
      roles: ['assignee'],
      statuses: ['running'],
      bumpRevision: false,
      schema: z.strictObject({
        recipient: z.string().min(1),
        comment: z.string().trim().min(1).max(2000),
      }),
      available: recipients,
      execute(ctx, { recipient, comment }) {
        if (!recipients(ctx).some((p) => p.id === recipient)) {
          throw new ApprovalFlowsError('INVALID_ASSIGNEE', 'Select a previous reviewer or copied participant.');
        }
        return {
          data: { recipient, comment },
          notify: { event: 'example.consult', userIds: [recipient], comment },
        };
      },
    });
  }

  public override async shutdown(): Promise<void> {
    this.unregister?.();
  }
}
```

主な設定項目:

| 設定項目 | 説明 |
| --- | --- |
| `key` | 名前空間付きの一意なキー。例: `example.consult` |
| `label` | 言語ごとの名前。デザイナーのスイッチとボタンの両方で使われる |
| `target` | `task`: 現在のユーザーの ToDo が対象。`document`: 承認申請全体が対象 |
| `nodes` | 適用するノードの種類: `approve`、`handle` |
| `roles` | 誰が使えるか: `applicant`、`assignee`、`cc`、`admin`。`admin` は `approvalFlows.documents/view` と `manage` の両方を持つユーザーを指す。`task` が対象の場合は、その ToDo の処理者であることも必要 |
| `statuses` | 承認申請がどの状態のときに使えるか。例: `running` |
| `bumpRevision` | 操作が承認申請のリビジョン番号を変えるかどうか。変える場合、呼び出し側は開いたときのリビジョン番号を渡す必要がある |
| `schema` | 入力の検証ルール |
| `available` | 任意。使えるかどうか、または選択肢（質問できる人など）を返す。純粋関数に保つ |
| `execute` | 操作を実行し、アクティビティに書き込む公開フィールド `data` を返す。通知が必要な場合は `notify` を返す |
| `switchKey` | 任意。登録済みの別の操作とスイッチを共有する。例: 「Reply to question」が「Ask for feedback」のスイッチを共有する |

`execute` では、読み取り専用のこのラウンド、タスク、参加者、以前の拡張イベントに照らして入力をもう一度確認します。コールバック内で外部への副作用を起こさないでください。事前チェックでは実行後にロールバックされ、テストでも同じコードが実行されます。通知はトランザクションのコミット後に送られます。`notify.event` には登録済みの通知イベントを使い（[カスタム通知イベント](hooks.md#カスタム通知イベント)を参照）、まだ参加しているユーザーにだけ送ります。操作でタスクやフローの進み方を変更することはできません。

### クライアント側でボタンを登録する

クライアント側プラグインの初期化時に `registerApprovalActionButton` を呼び出します。`key` はサーバー側と同じです。サンプルプラグインは「Ask for feedback」をタスクカードに、「Reply to question」を詳細ページのヘッダーに置き、2 つのボタンで相手（または回答する質問）を選んで本文を書くフォームを共有しています。

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';
import { ConsultationForm, Activity } from './consultation';

registerApprovalActionButton({
  key: 'example.consult',
  position: 'task',
  label: { 'en-US': 'Ask for feedback', 'zh-CN': '征询意见', 'ja-JP': '意見を求める' },
  form: ConsultationForm,
  activity: Activity,
});
registerApprovalActionButton({
  key: 'example.reply',
  position: 'header',
  label: { 'en-US': 'Reply to question', 'zh-CN': '答复征询', 'ja-JP': '質問に回答' },
  form: ConsultationForm,
  activity: Activity,
});
```

`position` は `task`（タスクカード上）、`taskMore`（タスクカードのその他の操作の中）、`header`（詳細のヘッダー）のいずれかです。`form` を渡さない場合はデフォルトの意見入力欄が使われ、`comment` が送信されます。質問の相手を選ぶなどの入力が必要な場合はカスタムの `form` コンポーネントを渡します。このコンポーネントは、閲覧可能な承認申請、使える操作、現在の入力、`onChange` を受け取ります。`activity` で、この操作のアクティビティでの表示をカスタマイズします。どちらの登録関数も登録解除関数を返し、ページや API を上書きする必要はありません。

### 承認のバージョンで有効にする

登録すると、操作は `approvals options --json` の `actionExtensions` に表示されます。承認の `flow.json` で、適用するノードの `actions.extensions` で有効にし、ほかの操作の設定はそのまま残します。

```json
{
  "key": "fin",
  "type": "approve",
  "actions": { "extensions": { "example.consult": true } }
}
```

書かないか `false` にすると無効になります。プロフェッショナル版のデザイナーでは、ノード設定の **Settings › What they can do** に同じスイッチが表示されます。変更後は新しいバージョンを配信し、人が使用を選択します。進行中の承認申請は元のバージョンのままなので、新しい操作は表示されません。

まずオフラインチェックでファイル構造を確認し、次にアプリ上で操作が登録済みであること、ノードの種類が一致することをチェックします。アプリに登録されていない操作をバージョンが参照しているとチェックがエラーを報告します。アプリ開発者に対応するプラグインを先にインストールしてもらい、承認のバージョンで勝手にキーを作らないでください。

### カスタム操作をテストする

テストケースで `executeAction` ステップを使って操作を呼び出します。`as` はテスト用ユーザーの別名で、`node` でそのユーザーの ToDo を選びます（`document` が対象の場合は省略）。入力では `{ "$user": "mike" }` でテスト用ユーザーを、`{ "$event": "question" }` で前のステップが `saveAs` で保存したアクティビティを参照できます。

```json
{
  "title": "Finance asks the manager for feedback",
  "steps": [
    { "action": "submit", "values": { "title": "Booth", "amount": 2400, "expenseType": "travel" } },
    { "action": "approve", "as": "mike" },
    {
      "action": "executeAction",
      "as": "fiona",
      "node": "fin",
      "key": "example.consult",
      "input": { "recipient": { "$user": "mike" }, "comment": "Does this include delivery?" },
      "saveAs": "question"
    },
    {
      "action": "executeAction",
      "as": "mike",
      "key": "example.reply",
      "input": { "replyTo": { "$event": "question" }, "comment": "Yes" }
    },
    { "expect": "notices", "items": [{ "type": "example.reply", "to": "fiona" }] }
  ]
}
```

同じ `requestId` を繰り返すとリプレイをテストできます。`{ "expect": "precheck", "event": "extension", ... }` で事前チェックの結果を確認します。プロフェッショナル版では、`approvals simulate` の入力に `actionSteps` を加え、一時データベースでこれらのステップを予行演習することもできます。テストケースの完全な書き方は[承認ディレクトリのファイル](files.md#テストケース)を参照してください。

### API から呼び出す

承認申請の詳細の `actions.extensions` に、現在使えるカスタム操作が列挙されます。`POST /api/approvalFlows/documents/{id}/precheck` を呼び出して事前チェックします。`event` を `extension` にし、`key`、`input`、`task` が対象の場合のタスク ID、開いたときのリビジョン番号を渡します。本番の実行では `event` を一意の `requestId` に置き換えます。結果がはっきりしない場合は同じ内容で再試行します。リプレイでは現在の詳細が返され、`Idempotency-Replayed: true` レスポンスヘッダーが付きます。
