---
title: 承認とフロー協調
metaDescription: "@nocobase/app-plugin-approvals によるリポジトリ管理型の承認フロー、Approvals Pro 拡張、@nocobase/app-plugin-lifecycle-coordination による親子プロセス協調を解説します。"
---

NocoBase 3 では、人による承認フローと親子プロセス協調を 3 つのパッケージで役割分担しています。

| パッケージ | エディション | 責務 |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | Community | リポジトリ管理型の承認定義（`approvals/<key>/`）、`/approvals` 承認センター画面、メイン DB フック、オフライン CLI 検証とテスト |
| `@nocobase/app-plugin-approvals-pro` | Professional と Enterprise | オンラインデザイナー、`pull`/`push`/`simulate` 同期、投票しきい値、承認者重複排除、個人代理承認（`/approvals/delegations`）、カスタムステップ UI（`steps/*.tsx`）、外部 `HookOutbox` を追加する増分拡張 |
| `@nocobase/app-plugin-lifecycle-coordination` | Professional と Enterprise | `@nocobase/lifecycle` 上の親子プロセス協調を行うサーバー専用プラグイン（`LifecycleCoordinator`）。条件付き並列分岐、しきい値と戦略、協調キャンセル、永続リカバリーを提供 |

> [!NOTE]
> 旧単体パッケージ `@nocobase/app-plugin-approval` と `@nocobase/app-plugin-task-center` は `deprecated` です。新規アプリでは導入せず、承認には `@nocobase/app-plugin-approvals`（必要に応じて `@nocobase/app-plugin-approvals-pro`）、複数レコードの親子フロー協調には `@nocobase/lifecycle` と `@nocobase/app-plugin-lifecycle-coordination` を使用してください。

## リポジトリ管理型の承認フロー（`@nocobase/app-plugin-approvals`）

> [!NOTE]
> この節では開発者に必要な組み込みポイントだけを概説します。承認ディレクトリの各ファイル、操作、フック、フォームページ、コマンドラインについては[承認プラグインのリファレンス](../../../core/using-plugins/approvals/index.md)を、利用者と管理者向けの説明は[承認マニュアル](../../../manual/foundation/approvals/overview.md)を参照してください。

### Community 版の有効化と構成

デフォルトテンプレートには `@nocobase/app-plugin-approvals` が事前導入されていますが未登録です。Server、Client、CLI へ登録し、`server/config/index.ts` に `defineApprovalsConfig()` を宣言して検証します。

```bash
pnpm nocobase plugin register approvals
pnpm nocobase config check
pnpm nocobase db apply
```

登録すると専用サイドバー付きの **承認センター**（`/approvals`）が組み込まれ、**承認を開始**、**承認待ち**（`/approvals/pending`）、**自分が申請**（`/approvals/mine`、下書きタブ付き）、**処理済み**、**CC**、**承認管理** を利用できます。サイドバー構成は `sidebarMenus['@nocobase/app-plugin-approvals:approvals']`、メインメニュー非表示は `appMenu` の `hide('@nocobase/app-plugin-approvals:approvals')`、ヘッダーボタン追加は `client/config/header-menu.ts` の `headerAction('approval-flows-todo')`、独自タスクボックス追加は `@nocobase/app-plugin-approvals/client` の `ApprovalTaskBoxView` を使います。

### 承認パッケージ構成とローカル CLI ワークフロー

各承認フローはリポジトリ内の `approvals/<key>/` に配置します。

| ファイルまたはディレクトリ | 用途 |
| --- | --- |
| `approval.json` | メタデータ、表示名、カテゴリ、要約フィールド |
| `flow.json` | 開始設定、ノード（`approve`、`handle`、`branch`、`cc`）、並列または順次承認（`mode: "all"` と `sequential: true`）、担当者（`env`、`users`、`role`、`applicant`）、アクション（`approve`、`reject`、`complete`、`applicant`/`previous`/`visited` への差し戻し、`withdraw`、`cancel`、`comment`） |
| `model.json` | フォームフィールドモデル（`relation` 参照を含む） |
| `permissions.json` | ノードごとのフィールド権限マトリクス |
| `env.json` | 環境別のユーザー割り当て（`start.users`、`nodes.<key>.users`） |
| `hooks/*.ts` | メイン DB に対するトランザクションフック（`defineHook`、`defineApprovalFunction`） |
| `locales/*.json` | 多言語の表示名とラベル |
| `tests/**/*.test.json` | CLI で実行するオフラインテスト定義 |

起動時インポートで候補バージョンを作成する前に、ローカルで検証とテストを実行します。

```bash
pnpm nocobase approvals options --json
pnpm nocobase approvals check approvals/<key> --offline --json
pnpm nocobase approvals test approvals/<key> --json
pnpm nocobase approvals versions list <key> --json
```

起動時インポートは **候補バージョン** のみを作成します。人間の管理者が **システム設定 › Approval management** で候補を確認し、**このバージョンを使用** で有効化して申請を受け付けます。Community 版は `onEmpty: "fail"` および全員並列または順次承認をサポートします。

## 商用増分拡張（`@nocobase/app-plugin-approvals-pro`）

オンライン編集、高度なルーティング、代理承認、外部 DB 連携が必要な場合は、まずデザイナーのコードエディターが使う `@codemirror/*` と `@lezer/highlight` パッケージをインストールし（一覧は[クイックスタート](../../../manual/foundation/approvals/quickstart.md#プラグインを登録する)を参照）、Server、Client、CLI に `approvals`、続けて `approvals-pro` を登録し、`server/config/index.ts` で Community の `defineApprovalsConfig()` の **代わりに** `@nocobase/app-plugin-approvals-pro/server` の `defineApprovalsProConfig()` を組み込みます。

- **オンラインデザイナーと CLI 同期**：オンラインで候補バージョンを作成および編集でき（`flows/manage` は承認トランザクション内でシステム権限の DB フックを記述できる高リスク権限のため、システム管理者のみに付与してください）、`nocobase approvals pull`、`push`（開発環境のみ）、`status`、`diff`、`simulate` で同期できます。
- **高度なルーティングと担当者指定**：投票しきい値（`mode: "vote"`、`passPercentage`/`passCount`）、承認者重複排除（`settings.dedupe`）、動的環境スコープ（`envScope` と `env.<name>.json`）、担当者不在ポリシー（`onEmpty: "admin" | "autoApprove"`）、承認者追加（`addSigner: "next" | "back"`）、転送（`actions.transfer`、`actions.delegate`）。
- **代理承認と引き継ぎ**：承認センターサイドバーに **代理承認**（`/approvals/delegations`、`?tab=mine`、`?tab=toMe`、`?tab=tasks`。旧 `/me/approval-delegations` と `/approvals/delegated` はここへリダイレクト）を追加し、一括引き継ぎ、未割当キュー、管理者介入を提供します。
- **カスタムステップ UI と外部 Outbox**：`@nocobase/approval-ui` の `ApprovalFields` と `ApprovalField` を使って `steps/*.tsx` を実装でき（`@nocobase/app-plugin-approvals-pro/vite` は `loadAppVitePlugins` で自動読み込み）、`connections/<name>/...` と `HookOutbox` 再試行（`retryExternalSync`）、`notifications.json`、オンライン承認 Agent（`approvals.agent: true`）を利用できます。

`approvals check` で `FEATURE_UNAVAILABLE` が出た場合は JSON Pointer を確認し、`cli/plugins.ts`（オフライン検証）と `server/plugins.ts`（オンライン検証）に `approvals-pro` を登録するか、Pro 専用設定を外してください。

## ライフサイクル協調（`@nocobase/app-plugin-lifecycle-coordination`）

`@nocobase/lifecycle`（[ワークフローとライフサイクル](../server/workflows-and-lifecycle.md)）で構築した親レコードが、それぞれ独自のライフサイクル、修正、承認、外部副作用を持つ **独立した子プロセス** を分岐し完了を待つ必要がある場合に `@nocobase/app-plugin-lifecycle-coordination` を使います。単一レコードの遷移は `@nocobase/lifecycle`、独立した非同期処理は[バックグラウンドタスクとキュー](../server/background-tasks-and-queues.md)を使用してください。

### `LifecycleCoordinator` の登録と構成

`server/plugins.ts` に `@nocobase/app-plugin-lifecycle-coordination/server` を登録してマイグレーションを適用します（`lifecycleCoordinations` 台帳テーブルを作成。Client と CLI プラグインは不要）。参加する各定義には安定した `key`、数値 `version`、`definitionField` を宣言し、子テーブルにはコーディネーター専用の `coordination` JSON カラムを用意します。

```ts
import {
  LifecycleCoordinator,
  createRepositoryCoordinationStorage,
} from '@nocobase/app-plugin-lifecycle-coordination/server';

const coordinator = new LifecycleCoordinator(
  runtime,
  createRepositoryCoordinationStorage(database, store),
);

// 親定義の待機状態（例：procurement.v1）：
coordinator.waitingState('waiting', 'reviews', ({ record }) => ({
  key: 'reviews',
  success: 'order',
  failure: 'reject',
  remaining: 'cancel',
  branches: (record.financeRequired ? ['legal', 'finance'] : ['legal']).map(
    (department) => ({
      key: department,
      lifecycle: `procurement.${department}.v1`,
      values: { department },
      outcomes: {
        succeeded: ['succeeded'],
        failed: ['failed'],
        cancelled: ['cancelled'],
      },
      cancelTransition: 'cancel',
    }),
  ),
}));

// runtime.register(parent) の後に確定遷移を保護：
coordinator.protect('procurement.v1', ['order', 'reject']);

// 子定義の業務終端状態で完了を報告：
{
  name: 'succeeded',
  final: true,
  onEnterState: (context) =>
    coordinator.complete(context, 'succeeded', { receipt: 'business-result' }),
}
```

![サンプルホスト画面における購買並列レビューの実行図と各分岐の進捗](/assets/core/lifecycle-coordination/coordination-execution.png)

主な実行メカニズム：

- **確定遷移の保護**：`success` と `failure` の遷移は `manual: false` で待機状態を離脱し、`coordinator.protect(...)` で保護することで外部からの強制確定を防ぎます。
- **しきい値とバージョン付き戦略**：`required` 省略時は全分岐成功、`required: 1` はいずれか 1 件成功、`required: K` は K 件以上成功で確定します。財務承認必須のような分岐識別ルールは `coordinator.registerStrategy({ name, version, decide })` でバージョン管理された純粋関数として登録します。
- **協調キャンセルとラウンド分離**：`remaining: 'retain'` は未完了の子を継続させ、`'cancel'` は `cancelTransition` を永続配信します（`cancellation: 'delivered'` は配信完了のみを表し、子が終端状態へ到達して初めて `outcome: 'cancelled'` になります）。取り下げ後の再申請は新しいラウンドとして分離され、最大 16 階層のネスト協調に対応します。
- **トランザクション境界、リカバリー、プロセス図**：子完了は子自身のトランザクションでコミットされ、親の確定はコミット後の別トランザクションで実行されます。競合しうる境界は `coordinator.transaction(tx => ...)` で楽観的リトライし、起動時とホスト Jobs の `onSweep` で `coordinator.recover()` を呼び出します。診断には `inspect(id)` と `resume(id)` を、ホスト UI の実行図には `waitingState()` の第 4 引数メタデータを使います。

## シナリオと Coding Agent プロンプト

### 例：購買申請の承認フローと法務/財務並列レビューの協調

```text
1. @nocobase/app-plugin-approvals（投票しきい値や代理承認が必要でライセンスがある場合は
   続けて @nocobase/app-plugin-approvals-pro）を登録し、対応する設定セクションを宣言してください。
   approvals/purchase-request/ に approval.json、flow.json、model.json、permissions.json、
   env.json、トランザクションフック、オフラインテストを作成し、approvals check --offline と
   approvals test を通してください。候補バージョンの有効化は人間の管理者に残してください。
2. 部門並列審査向けに @nocobase/app-plugin-lifecycle-coordination/server を登録し、
   LifecycleCoordinator の waitingState()、protect()、子終端 complete()、
   coordinator.transaction()、起動時と onSweep の coordinator.recover() を接続してください。
条件分岐、しきい値確定、取り下げ再申請のラウンド分離、協調キャンセル、障害復旧を検証してください。
```

## 開発上の制約と検証

- **非推奨パッケージを新規導入しない**：`@nocobase/app-plugin-approval` や `@nocobase/app-plugin-task-center` を新規アプリに導入しないでください。
- **`flows/manage` を厳格に制限する**：承認フックはシステムレベルの DB 権限で動作するため、システム管理者のみに付与し、候補バージョンの有効化は必ず人間の確認を経て行ってください。
- **協調器の境界を守る**：生の `complete()` や `lifecycleCoordinations`、子の `coordination` と `definitionField` への直接書き込みをクライアントへ公開しないでください。子の作成フック内で `complete()` を同期呼び出しせず、実行中ラウンドが完了するまで旧定義と旧戦略バージョンを保持してください。

関連ガイド：[ワークフローとライフサイクル](../server/workflows-and-lifecycle.md)、[バックグラウンドタスクとキュー](../server/background-tasks-and-queues.md)、[トランザクションと同時実行](../database/transactions-and-concurrency.md)、[プラグイン管理](plugin-management.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
