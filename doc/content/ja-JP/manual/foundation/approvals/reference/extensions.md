---
title: 拡張開発
metaDescription: "NocoBase 3 承認のアプリ・プラグイン拡張開発：承認センター入口の調整とコンポーネント再利用、カスタム承認操作、カスタム通知イベント、カスタムフローノード、プログラムからの申請制御。"
---

承認パッケージファイル、業務データフック、カスタムフォームページに加えて、アプリや独立プラグインから承認センターの入口調整、カスタム承認操作、カスタム通知イベント、カスタムフローノードの登録、およびプログラムからの承認申請の開始・終了を実装できます。

## 承認センターの入口をカスタマイズしコンポーネントを再利用する

デフォルトでは、承認センター（`/approvals`）が未処理件数バッジ付きでメインメニューに表示されます。

- メインメニューの項目を隠すには、`client/config/app-menu.ts` で `hide('@nocobase/app-plugin-approvals:approvals')` を指定します。
- ヘッダーに未処理件数バッジ付きボタンを表示するには、`client/config/header-menu.ts` に `headerAction('approval-flows-todo')` を追加します。
- 組み込みの承認ページやルートを上書きせず、カスタムページ内で `@nocobase/app-plugin-approvals/client` の `ApprovalTaskBoxView` と `useTaskCounts` を再利用できます。

## カスタム承認操作

組み込み操作だけでは足りない場合（たとえば、財務が申請を差し戻さずに前の承認者へ質問したい場合など）は、サーバー操作の登録、クライアントボタンの登録、承認バージョンでの有効化という 3 ステップで拡張できます（コミュニティ版・プロフェッショナル版の両方に対応）。実行可能なサンプルアプリは [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) を参照してください。

![2 ペイン構成のワークスペースで、財務担当者がカスタム操作ダイアログから前の承認者を選び質問を入力している画面](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-dialog-20261225.webp)

![マネージャーが回答した後、そのやり取りが右側のアクティビティタイムラインに表示されている画面](https://static-docs.nocobase.com/v3/manual/foundation/approvals/custom-action-activity-20261225.webp)

### サーバー側で操作を登録する

サーバープロバイダーの `boot()` 内で `registerApprovalAction` を呼び出します（通知イベントが必要な場合は先に `registerApprovalNoticeEvent` で登録します）。

```ts
// server/providers/expense-feedback.ts（サンプルアプリより抜粋）
import type { Application } from '@nocobase/app-server/application';
import {
  ApprovalFlowsError,
  registerApprovalAction,
  registerApprovalNoticeEvent,
  type ApprovalActionContext,
} from '@nocobase/app-plugin-approvals/server';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

function earlierReviewers(context: ApprovalActionContext): string[] {
  return [
    ...new Set(
      context.tasks
        .filter(
          (t) =>
            t.kind !== 'cc' &&
            t.nodeKey !== context.node.key &&
            t.status !== 'pending' &&
            !t.auto &&
            t.assigneeId &&
            t.assigneeId !== context.actorId &&
            context.participants.has(t.assigneeId),
        )
        .map((t) => t.assigneeId as string),
    ),
  ];
}

export default class ExpenseFeedbackProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-feedback';

  override async boot(): Promise<void> {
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
      available: (ctx) => earlierReviewers(ctx).map((userId) => ({ id: userId, userId })),
      execute: (ctx, input) => {
        if (!earlierReviewers(ctx).includes(input.recipientId)) {
          throw new ApprovalFlowsError('INVALID_ARGUMENT', 'Ask someone who reviewed an earlier step.');
        }
        return {
          data: { recipientId: input.recipientId, comment: input.comment },
          notify: { event: 'expense.infoRequested', userIds: [input.recipientId], comment: input.comment },
        };
      },
    });
  }
}
```

| オプション | 説明 |
| --- | --- |
| `key` / `label` | 名前空間付きの一意なキーと多言語ラベル |
| `target` | `task`（現在ユーザーのタスク）または `document`（申請全体） |
| `nodes` / `roles` / `statuses` | 対象のノード種別（`approve` / `handle`）、立場（`applicant` / `assignee` / `cc` / `admin`）、申請ステータス |
| `bumpRevision` | 実行時に申請のリビジョンを進めるかどうか（`true` の場合、呼び出し側は開いているリビジョンを渡す必要がある） |
| `schema` | 操作入力を検証する Zod スキーマ |
| `available` | 利用可否や選択肢一覧を返す任意の純粋関数。選択肢が空の場合はボタンが非表示になる |
| `execute` | 入力を再検証し、タイムラインに公開する `data` と任意の `notify` を返す。タスクや経路を変更したり外部副作用を起こしたりしてはならない（事前チェック時はロールバックされる） |
| `switchKey` | 対になる操作とノードの有効スイッチを共有するための任意キー（例: 回答操作が質問操作のスイッチを共有する） |

> [!NOTE]
> アプリのプロバイダーから登録した場合、`shutdown()` で登録解除しないでください。登録はアプリコンテナとともに解放され、早期に解除すると `approvals test` が登録済み操作を検出できなくなります。

### クライアント側でボタンを登録する

クライアントの `register()` 内で、サーバー側と同じ `key` を指定して `registerApprovalActionButton` を呼び出します。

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

`position` には `task`、`taskMore`、`header` を指定できます。`form` を省略すると標準のコメント入力が使われます。`available` の選択肢を表示する場合はカスタム `form` を、タイムライン表示をカスタマイズする場合は `activity` を指定します。

### 承認バージョンで有効にしてテストする

`flow.json` の対象ノードにある `actions.extensions` で操作を有効にします（プロフェッショナル版デザイナーの「許可する操作」からも設定できます。`switchKey` を使う対の操作には個別エントリは不要です）。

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

`pnpm nocobase approvals check`（`--offline` なし）を実行すると、操作が登録済みで該当ノード種別に対して有効か検証されます（未登録の操作は検証に失敗します）。`tests/*.test.json` では `executeAction` でカスタム操作をテストできます（`{ "$user": "mike" }` で担当者、`{ "$event": "request" }` で保存済みイベントを参照）。`pnpm nocobase approvals test` は拡張を読み込むためにアプリを起動するため、先に `pnpm nocobase config init` を実行してください。

### HTTP API から呼び出す

申請詳細レスポンスの `actions.extensions` に、利用可能なカスタム操作が一覧表示されます。

- **事前チェック**: `POST /api/approvalFlows/documents/{id}/precheck` に `event: "extension"`、`key`、`input`、タスク ID（`task` 対象時）、現在のリビジョンを送信します。
- **実行**: `event` の代わりに一意な冪等キー `requestId` を指定します。同じ `requestId` を再送すると、`Idempotency-Replayed: true` ヘッダー付きで現在の詳細が返されます。

## カスタム通知イベント

期限超過リマインダーやカスタム操作の通知など、承認用のカスタム通知イベントは `boot()` 内で登録します。

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  event: 'expense.overdue',
  context: 'todo', // 組み込みイベントの受信者ロールの扱いを継承
  contributor: 'expense-plugin',
  contributorLabel: 'Expense',
  name: 'Claim overdue',
  trigger: 'A claim exceeds its review SLA',
  recipients: 'Current reviewer',
  locales: ['en-US'],
  variables: [],
  defaults: () => ({
    title: 'Overdue: {{document.title}}',
    body: 'Please review {{document.title}}: {{document.url}}',
  }),
});
```

登録されたイベントは、システムの通知テンプレート設定やプロフェッショナル版のデザイナーに自動で表示されます。業務トランザクションのコミット後に `handle.notify({ documentId, taskId, factId, variables })` を呼び出してください（タスク単位イベントには `taskId` を渡し、申請者向けイベントでは省略します。再試行時は同じ `factId` を再利用します）。受信者、バージョンに固定された上書き設定、ロケール、可視フィールド、配信チャネルは承認プラグインが解決します。終了時は `shutdown()` で `handle.unregister()` を呼び出してください。

## カスタムフローノード

組み込みの `approve`、`handle`、`branch`、`cc` に加え、外部コンプライアンスチェックやネストされたサブフローなどのカスタムノード種別（プラグインステップ）を登録できます。承認をインポートする前にサーバー側とクライアント側の両方で同じ `type` を登録し、そのノードを使用するバージョンが存在する間は両方の登録を維持してください。

### ノードの設定形式

`flow.json` では、プラグインステップも標準の `key`、`name`、任意の `description` を持ち、プラグイン固有の設定を `config` に格納します。ノード種別が `envUsers` を宣言している場合を除き、`permissions.json` の列や `env.json` のエントリは追加しないでください。

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### サーバー側での登録と実行再開

プラグインのサーバー `ServiceProvider.register()`（承認プラグインのサービス登録後）で、`@nocobase/app-plugin-approvals/server/tokens` から `approvalExtensionsToken` を解決し、`registry.nodeTypes.set(type, definition)` を呼び出します。待機中ノードの再開は、`approvalEngineToken` の `kernel.resumeNode(...)` を通じて行います。

```ts
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';

// 1. Provider.register() でアプリごとに 1 回ノード種別を登録する
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return { description: String(team), outcome: 'verified', values: { score: 90 } };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

// 2. 外部処理が完了したら非同期ステップを再開する（再試行時は同じ requestId を使用）
const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

主な規約は次のとおりです。

- **検証と後続の条件式**: `config` は JSON Schema の `schema` と任意の `check(config, context)`（`context.flow` と `context.documentModel` を読み取り専用で参照可能）で検証します。`outcomes` と `resultFields(config)` を公開すると、後続の分岐で `steps.vendor.outcome == "verified"` や `steps.vendor.values.score >= 80` のように参照できます。
- **同期結果と非同期結果**: `enter` と `leave` 内のデータベース書き込みはすべて引数で渡されるトランザクション `db` を使い、外部処理は `afterCommit` またはアウトボックスで実行します。同期ノードは `enter` から最終結果を直接返し、待機ノードは `{ kind: 'wait' }` を返して後から `kernel.resumeNode` で完了させます。結果には `complete`、`reject`、`return`、`cancel`（申請を `withdrawn` で終了）を指定できます。正常完了時は `leave(..., 'completed')`、取り下げや終了時は `leave(..., 'cancelled')` が呼ばれます。
- **信頼されたフィールド書き戻し（`save`）**: `complete` の結果に `save: { ... }` を含めると、同じトランザクション内で申請フィールドとタイトルを更新できます。`save` は**信頼された書き込み**として扱われ、フィールド書き込み権限や添付ファイル所有者チェックをバイパスするため、認可と更新パッチの組み立ては必ずサーバー側で厳格に行ってください。
- **閲覧者ごとの可視範囲と多言語化された理由**: `view(run, viewer)` では閲覧者に許可されたデータのみを返します（クライアントには `node.pluginView` として公開されます）。生の `comment` よりも構造化された `cause` ファクトを使うことで、`view` や `describe(run, { userId, locale })` が制限情報を漏らさずに受信者別の文言を出し分けられます。
- **環境ユーザーと取り下げ判定**: `envUsers: { requiredWhen: { ... } }` を宣言すると、`env.json` の `nodes.<key>.users` に環境別のユーザーを保存できます（解決済み ID が `compile` に渡されます）。外部処理を取り下げルール上の「最初の処理」として数えたい場合は、`hasProcessed(db, nodeRun)` を実装します。
- **未登録種別とテスト**: 未登録のノード種別を参照するバージョンは有効化できず、進行中の申請が欠落した種別に到達すると一時停止します。パッケージテストでは `{"action": "resumeNode", "node": "vendor", "result": ...}` で再開をシミュレートします。

### クライアント側での登録と UI スロットの拡張

`@nocobase/app-plugin-approvals/client` から `ApprovalClientNodeType`、`ApprovalSlotContext`、`useApprovalSlots` をインポートし、`ApprovalSlotContext.Provider` で既存スロットへ合成します。

```tsx
import {
  ApprovalSlotContext,
  useApprovalSlots,
  type ApprovalClientNodeType,
} from '@nocobase/app-plugin-approvals/client';
import { BadgeCheck } from 'lucide-react';

const verificationNode: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) => String(node.pluginView ?? node.description ?? 'Vendor verification'),
};

export function VerificationSlotsProvider({ children }: { children: React.ReactNode }) {
  const base = useApprovalSlots();
  return (
    <ApprovalSlotContext.Provider
      value={{
        ...base,
        nodeTypes: [...base.nodeTypes, verificationNode],
      }}
    >
      {children}
    </ApprovalSlotContext.Provider>
  );
}
```

- タイムラインのトーン、バッジ、管理者向け操作まで完全に制御したい場合は、`activity` の代わりに `timelineRow({ document, event, last, view, node })` を実装します。差し戻し理由を表示するには `returnReason(node)` を実装します。
- `envUsers` を宣言するステップでは、ノード一覧や未設定ユーザー検査で条件を認識できるよう `people(config)` も実装してください。
- `ApprovalSlotContext` では `nodeTypes` のほかに、`documentBanners`、`documentBadges`、`confirmations`、`adminQueues`、`deleteDialog` も拡張できます。

## プログラムから承認申請を開始・終了する

信頼されたサーバーコードからは、`approvalEngineToken` の `kernel` を使って申請の開始・終了やプラグイン作成下書きの破棄を行えます。呼び出し元の認証・認可を先に行ったうえで、安定した冪等な `requestId` と安全な表示用 `source` を指定してください。

```ts
const { kernel } = app.container.resolve(approvalEngineToken);

const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});

await kernel.terminateDocument({
  documentId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

- 即座に提出する場合は `submit: true` を渡します。`skipEnabled`、`skipInitiator`、`skipDraft`、`trustedValues` はサーバー専用フラグです（HTTP クライアントから設定させてはいけません）。古い定義での作成を防ぐには `versionId` と `revision` を、同一トランザクション内でプラグイン側の紐づけを保存するには `onCreated(db, documentId)` を渡します。
- プラグインが作成した下書きを破棄する場合は `kernel.deleteDraft({ documentId, source, onDelete })` を呼び出し、コミット前にプラグイン側レコードをアトミックに削除します。

### 削除保護と終了状態の監視

参照中の承認の削除を禁止したり、終了状態に反応したりする場合は、`approvalExtensionsToken` 上で `registry.beforeDeleteFlow.add(async (db, key) => ...)` と `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => ...)` を登録します（`onDocumentEnd` ハンドラーは冪等に実装してください）。
