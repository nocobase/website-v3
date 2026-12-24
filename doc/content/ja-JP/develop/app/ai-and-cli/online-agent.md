---
title: オンライン Agent 連携
metaDescription: "@nocobase/app-plugin-agents のオンライン Agent と業務機能を連携し、addChatAgents と chatRoles による Chat Agent 設定、agentsToken でのスコープと SDK ツール登録、安全なページおよびフォーム下書きコンテキスト連携、runToken と x-agent-read-opt-out の権限制御、ai/skills/ の配布を解説します。"
---

`@nocobase/app-plugin-agents` は、アプリ内にオンライン Agent（ヘッダーの `✦` サイドパネルと `/chat/:conversationId`）を組み込み、プロセス内で動く **Chat Agent** とランナー上で動く **Coding Agent** の双方を扱います。プラグインは会話永続化、モデル選択、実行制御、ストリーミング配信を担い、アプリ側は業務ツール、コンテキスト解決、業務 Skills、認可境界を所有します。

業務メンバー向けの操作手順と利用例は [オンライン Agent](../../../manual/foundation/business-agents.md) を参照してください。**システム設定 › AI** での管理設定やプラグイン登録は [Agent](../../../manual/foundation/business-agents.md) および [Agent とナレッジベース](../capabilities/agents-and-knowledge.md) を参照してください。

## Chat Agent を用意して利用ロールを制限する

チャットパネルのオンライン応答は、有効な **Chat Agent**（モデルサービスとチャットモデルの組み合わせごとに 1 件）経由でのみ返されます。モデルサービスを作成しても Chat Agent が存在しない場合、会話作成は `400 NO_CHAT_AGENT` になります。

スクリプト、シード、または API からモデルサービスを自動構成する場合は次のいずれかを行います。

- `POST /api/agents/services` または `PATCH /api/agents/services/:serviceName` に `addChatAgents: true` を渡し、追加されたチャットモデルごとに既定設定の Chat Agent を自動作成する。
- `POST /api/agents/chatAgents`（`agents.agents/manage` が必要）で明示的に作成する。

```json
{
  "modelService": "billing-models",
  "agents": [
    {
      "model": "gpt-4.1",
      "description": "Order and billing assistant",
      "chatRoles": ["support-agent", "support-lead"],
      "enabled": true
    }
  ]
}
```

特定の Agent と会話できるロールを制限するには `chatRoles` を設定します（選択可能なロール一覧は `GET /api/agents/chatRoles` で取得できます）。

- `chatRoles` が空の場合は、サインイン済みメンバー全員が利用できます。
- `chatRoles` を指定した場合、会話作成、送信、キュー投入、切り替え、既定設定はいずれも指定ロール保持者のみに許可され、対象外ユーザー（Agent 管理者を含む）は `403` を受け取ります（無制限の root のみ例外）。
- クライアントから特定の Chat Agent で会話を始めるには、`GET /api/agents/chatAgents` で取得した ID を `POST /api/agents/conversations` に `{ "agentId": "chat-<hash>" }` として渡します。サーバーコードからは `onlineAgent.realtime(actor, { agentId })` を呼び出します。

## `agentsToken` で業務スコープと SDK ツールを登録する

サーバーの `ServiceProvider.boot()` 内で `@nocobase/app-plugin-agents/server/tokens` から共有の `agentsToken` を解決し、`onlineAgent.configurator` を構成します。ルートやユーザーごとに別の `OnlineAgentService` を作らないでください。共有インスタンスが全入口の実行中ロック、停止、完了処理を一元管理します。

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import type {
  OnlineAgentService,
  OnlineAgentToolContext,
} from '@nocobase/app-plugin-agents/server/online-agent';
import type { ServiceResolver, ServiceToken } from '@nocobase/service-provider';
import { z } from 'zod';

type InvoiceService = {
  read(
    id: string,
    actor: OnlineAgentToolContext,
  ): Promise<{ id: string; total: number }>;
};

export function configureInvoiceAgent(
  resolver: ServiceResolver,
  invoiceToken: ServiceToken<InvoiceService>,
): OnlineAgentService {
  const online = resolver.resolve(agentsToken).onlineAgent;

  online.configurator.registerTool('read_invoice', {
    version: '1',
    definition: (services) => ({
      inputSchema: z.object({ id: z.string() }),
      execute: ({ id }, { context }) =>
        services.resolve(invoiceToken).read(id, context),
    }),
  });

  online.configurator.registerOnlineAgentScope('invoices', {
    agentId: 'online',
    tool: ['read_invoice'],
    maxSteps: 15,
    systemPromptTemplate: {
      variableSchema: z.object({ invoiceId: z.string() }),
      template: (ctx) =>
        `${ctx.systemPrompt}\nInvoice context: ${JSON.stringify(ctx.variable)}`,
    },
  });

  return online;
}
```

ツールとスコープの実装では次の原則を守ります。

- **`OnlineAgentToolContext` を本来の業務サービスへ渡す**：登録時に特定ユーザーを閉じ込めたり、モデルが出力したユーザー ID やセッション ID を信頼したりしてはいけません。各 `execute` 呼び出しには認証済みユーザー、認可主体、入口資格情報、`signal`、実行時 `sessionId` を持つ新しい `context` が渡されるため、それをそのまま業務サービスへ渡してオブジェクト、行、フィールド単位の権限チェックを維持します。
- **スコープは機能選択であり権限付与ではない**：設定は「グローバル層（`registerOnlineAgentGlobalScope`）→ 名前付きスコープ → 明示オプション」の順に解決されます。ネイティブ業務ツールは Runner スコープと共有されるグローバル層に置かず、`agentId: 'online'` を明示した業務スコープに登録してください。
- **損失のない JSON と安全な公開投影を返す**：`Date` や独自クラスは `execute` 内で素の JSON 値に変換します（非 JSON 値は拒否されます）。公開履歴に表示されるツールや `needsApproval` ツールには `public.input` と `public.output` 投影を定義し、内部データが公開履歴へ漏れないようにします。
- **リアルタイム会話とバックグラウンド構造化推論を使い分ける**：
  - リアルタイム会話は `online.realtime(actor, { scope: ['invoices'], context: { variable: { invoiceId } } })` で `send`、`receive`、`history`、`approve`、`resend`、`abort` を利用します。
  - 画面を介さない構造化推論は `online.background(actor)` を使います。`job.run(messages, draft07Schema)` は Zod ではなく Draft-07 JSON Schema を受け取り、最終出力をサーバー側で厳密検証（暗黙変換なし）して `job.get()` や `job.try({ wait })` で返します。

## ページ、レコード、フォーム下書きのコンテキストを安全に渡す

### サーバー側で認可解決する業務レコードコンテキスト

業務ページでは `@nocobase/app-plugin-agents/client` の `useAgentContext` と `AskAgentButton` で現在レコードをチャットパネルに結び付けるか、`@nocobase/app-plugin-agents/client/chat` の `useChatPanel().openScopedChat` で業務スコープ付き会話を開きます。

```tsx
import {
  AskAgentButton,
  useAgentContext,
} from '@nocobase/app-plugin-agents/client';

export function OrderHeader({ order }: { order: { id: string; number: string } }) {
  useAgentContext({
    items: [{ kind: 'order', id: order.id, label: order.number }],
  });

  return (
    <AskAgentButton
      prompt="Review this order and list next actions."
      context={{ kind: 'order', id: order.id }}
    />
  );
}
```

サーバー側では `agentsToken` に対応するリゾルバーを登録します。

- `conversations.contextKinds.register('order', ...)`：送信された `{ kind, id }` を**サインイン中ユーザーの実権限**でサーバー解決します。ページコンテキストによってデータ閲覧範囲が広がることはありません。
- `conversations.links.registerKind({ key: 'order', title, autoLinkFromContext: true, resolve })`：会話詳細に関連レコードへのリンクを表示します（クライアント側の `agents.associations.registerKind` と併用できます）。

### オープン UI コンテキスト、カスタムツールカード、ローカル下書き適用

データベースへ直接保存せずブラウザー上のフォーム下書きを AI に提案させる場合は、`@nocobase/app-plugin-agents/client/chat` と `@nocobase/app-plugin-agents/client` の 3 つの仕組みを組み合わせます。

- **明示的な UI スナップショット（`useChatUIContextSource` と `useChatSources().selectUI`）**：`PAGE_UI_CONTEXT_LIMITS` の制限内で `PageContext.ui`（`{ version: 1, items }`）を送信します。モデルへは信頼できないデータとして渡され、サーバー認可の根拠にはなりません。秘密情報を含めないでください。
- **カスタムツールカード（`agents.toolRenderers.add` または `AIToolRendererProvider`）**：正確な SDK ツール名ごとに提案カードや承認カードを描画します。独立カードが不要な場合は `label` と `summary` のみを登録すると実行ステップとして折りたたまれます。
- **ブラウザー下書き限定アダプター（`AIFormRegistryProvider` と `useAIForm`）**：`useAIForm` はフォームに紐づける ref コールバックを返し、許可されたフラット項目、同期的な `getRevision`、`getValues`/`setValues` を宣言します。適用操作はローカル下書きへの反映のみを行い（自動送信や保存 API 呼び出しは行わない）、リビジョン不一致や未宣言項目は拒否します。

チャット UI の調整は段階的に行います。まず `agents({ headerAction, panel, chatPath, icon })` オプション、次に `agents.slots`（`composerActions`、`messageActions`、`emptyState`）と `agents.toolRenderers.add`、さらに必要なら `agents.components.replace` または `pnpm nocobase plugin eject agents --list`（[プラグインソースの上書き](../capabilities/plugin-eject.md)）を使い、`agent-chat` をアプリへ複製しないでください。

## 読み取りと書き込みの認可境界を徹底する

ネイティブオンライン Agent セッションは既定でインメモリ仮想シェル（`bash`、`just-bash` ベースで `/tmp` のみ書き込み可能、`/skills` は読み取り専用、ホストファイルシステムや任意ネットワークへのアクセスなし）とスキルリーダー（`skill`）を有効にします。オンライン Agent がアプリ CLI を呼び出す際、リクエストには `x-nocobase-run-token` ヘッダーに実行資格情報（ネイティブサンドボックスは `fgo_`、Runner は `fgr_` 接頭辞）が付与され、OpenAPI の `runToken` セキュリティスキームで判定されます。

### `runToken` と `scopedKeys` で業務読み取りルートを開放する

組み込み Agent に業務一覧や詳細の `GET` ルートを読み取り専用で開放する場合は、`auth.required({ scopedKeys: true })` と既存の権限および行ポリシーを維持したまま、`describeRoute().security` に `{ runToken: [] }` を追加し、`cliRoute()` を宣言します。

```ts
import {
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

router.get(
  '/',
  auth.required({ scopedKeys: true }),
  authorization.middleware(),
  requireOrderRead,
  describeRoute({
    tags: ['Orders'],
    summary: 'List orders',
    operationId: 'listOrders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({ command: 'orders list', action: 'orders/read' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrdersHandler,
);
```

操作レベルの `security` はドキュメント既定値を置き換えるため、ブラウザーユーザーや API キーからも呼ぶルートには `{ cookieAuth: [] }` と `{ apiKeyAuth: [] }` を必ず併記してください。

### 機微な `GET` ルートを `'x-agent-read-opt-out'` で明示的に閉じる

組み込み Agent に公開しないアプリ固有の `GET` ルート（`hide: true` を付けたアプリ `GET` ルートを含む）は、`security` に `runToken` を入れず、`describeRoute()` に空でない `'x-agent-read-opt-out'` 理由を記述します。

```ts
describeRoute({
  tags: ['Payroll'],
  summary: 'Get employee salary breakdown',
  operationId: 'getEmployeeSalary',
  'x-agent-read-opt-out':
    'Restricted to interactive HR sessions; never exposed to Agent runs.',
  responses: { 200: dataResponse(SalarySchema), ...apiErrorResponses },
});
```

`'x-agent-read-opt-out'` は `pnpm nocobase openapi check`（`findApiRoutesMissingAgentAccess(app)`）がエンドポイントごとに検査するための設計記録マーカーであり、実行時の資格情報判定自体を変更するものではありません。

### 書き込みは既定で閉じ、高リスク操作を `humanOnly` で保護する

- **書き込みルートの既定保護**：作成、更新、削除、ステータス遷移などのルートには既定で `{ runToken: [] }` を含めません。`runToken` を持たないルートへの Agent 呼び出しは資格情報受付の段階で `403 CREDENTIAL_NOT_ACCEPTED` として遮断され、データは一切変更されません。
- **`humanOnly` による保護**：ロール付与、認証情報変更、重要伝票の最終クローズといった高リスクアクションを認可定義で `humanOnly` に指定すると、すべての API キーおよび Agent（Chat と Coding の双方）から実行できなくなります。
- **ナレッジベースの読み取り連携**：`@nocobase/app-plugin-knowledge` が有効な場合、ネイティブサンドボックスには呼び出し元の空間 ACL に従う `kb search` と `kb read <docId>` のみが開放され、編集や提案ルートおよび Runner トークンは閉じたまま維持されます。

詳細は [認証、権限、データスコープ](../server/auth-permissions-and-data-scopes.md) および [アプリ CLI クライアントの提供](app-cli.md) を参照してください。

## 業務 Skills を配布する

NocoBase 3 は標準の Agent Skills 形式（`name` と `description` の frontmatter を持つ `SKILL.md`、任意の `scripts/`、`references/`、`assets/`）に対応し、用途に応じて 2 つの配布層を使い分けられます。

### リポジトリ同梱の `ai/skills/`

新規アプリは `ai/skills/<bin>-cli/SKILL.md` を生成し、`package.json` に登録します。

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "skills": [
        "ai/skills/my-app-cli",
        "ai/skills/order-triage"
      ]
    }
  }
}
```

`nocobase.cli.skills` に列挙したスキルはアプリ CLI アーカイブに同梱され（`<bin> skills install` で導入）、さらにすべての Runner 実行へ自動配信されます。Git でバージョン管理したい業務用語、コマンド手順、安全な更新ルールに適しています。

### ランタイムスキルライブラリ（`agSkills`）

コード再デプロイなしで管理者が更新したい運用ルールは **システム設定 › AI › スキル（Skills）**（`agSkills`、ファイルは `agents.skills.disk` の Drive ディスクに保存）で管理します。`global/default`、登録済み業務スコープ、`workdir` に紐づけて実行時に順次上書き合成でき、サーバー側でネイティブオンライン Agent のスコープにも割り当てられます。

```ts
const agents = this.app.container.resolve(agentsToken);

agents.onlineAgent.configurator.registerOnlineAgentScope('order-review', async () => {
  const skill = (await agents.skills.list()).find(
    (item) => item.slug === 'order-review-policy',
  );
  if (!skill) {
    throw new Error('Create the order-review-policy Skill before using this scope.');
  }
  return {
    agentId: 'online',
    tool: ['bash', 'skill'],
    skill: [skill.id],
  };
});
```

ネイティブセッション内では `skill` ツールで選択済みスキル本文を読み込み、仮想シェルでは補助ファイルが `/skills/<slug>/` に読み取り専用でマウントされます。なお、ネイティブサンドボックスでは `scripts/` 内のファイルからホストプロセスを起動できません。

## 連携を検証する

1. **OpenAPI と Agent 読み取り宣言を静的チェックする**：

   ```bash
   pnpm nocobase openapi check
   ```

   すべてのアプリ固有 `GET` ルートに `{ runToken: [] }`（および `auth.required({ scopedKeys: true })`）または `'x-agent-read-opt-out'` が宣言されていることを確認します。

2. **Chat Agent と `chatRoles` を確認する**：`GET /api/agents/chatAgents` に作成した Chat Agent が表示され（`NO_CHAT_AGENT` が出ないこと）、許可ロールでは会話でき、対象外ロールでは `403` が返ることを確認します。
3. **複数ロールでデータ範囲と書き込み拒否を確認する**：行スコープの異なる 2 アカウントで `useAgentContext` と読み取り結果が画面一覧と一致すること、`runToken` のない書き込みルートが `403 CREDENTIAL_NOT_ACCEPTED` を返してデータを変えないこと、`humanOnly` アクションが全 Agent と API キーで拒否されることを確認します。
4. **フォーム下書きの安全性を確認する**：`AIFormRegistryProvider` と提案カードを使う場合、適用操作でローカルのブラウザー下書きだけが埋まり、自動送信やデータベース書き込みが起きないことを確認します。
