---
title: Agents とナレッジベース
metaDescription: NocoBase 3 アプリで @nocobase/app-plugin-agents（Chat Agent、Runner、スコープ、業務ツール、MCP Server）と @nocobase/app-plugin-knowledge（空間アクセス解決、バージョン、提案レビュー、検索）を組み込む方法を解説します。
---

NocoBase 3 では、AI アシスタントとチーム向けドキュメント管理を 2 つの事前導入済みオプションプラグインで提供します。

- **`@nocobase/app-plugin-agents`**：モデル API を使う Chat Agent、マシン上の Runner に接続する Coding Agent、業務 Skills、ツール登録、任意の MCP Server（`/api/mcp`）、利用量管理を提供します。
- **`@nocobase/app-plugin-knowledge`**：スコープ付きドキュメントスペース、フォルダー、バージョン管理された Markdown 記事、添付ファイル、差分レビュー付き変更提案、全文検索、任意のセマンティック検索を提供します。基本的なナレッジ管理は Agents やセマンティックモデルなしで利用できます。

**システム設定 › AI** や **ナレッジベース** の管理画面操作は[Agents](../../../manual/foundation/business-agents.md)および[ナレッジベース](../../../manual/foundation/knowledge.md)を参照してください。

## Agents の組み込み（`@nocobase/app-plugin-agents`）

### プラグイン登録と初期設定

Client、Server、CLI の各コンポジションルートへ登録し、マイグレーションとシードを適用します。

```bash
pnpm nocobase plugin register agents --dry-run
pnpm nocobase plugin register agents
pnpm nocobase db apply
```

登録すると、ヘッダーの `✦` ボタン、サイドチャットパネル、会話ページ、**システム設定 › AI**（Agent、モデルサービス、ランタイム、Skills、MCP、利用量）、アカウントメニューの **MCP クライアントで使用**、**個人設定 › Agent** が自動的に組み込まれます。`agent-chat` ブロックを複製したり管理ページを独自再実装したりせず、プラグインオプション、`agentsToken`、UI スロット、`routeComponentOverrides`、または `pnpm nocobase plugin eject agents --list` でカスタマイズしてください（[プラグインのイジェクトと上書き](plugin-eject.md)を参照）。

モデルサービスの API キーや変数を保存するには `secrets.keys` / `SECRETS_KEYS` の設定が必須です（未設定時は `503 SECRETS_KEY_MISSING`）。

### Chat Agent とマシン上の Coding Agent

| 実行モード | バックエンド | 組み込み時の要点 |
| --- | --- | --- |
| Chat Agent（`native`） | モデル API（`agentId: 'online'` または個別 Chat Agent） | チャットパネルは Chat Agent を通じてのみ応答します。API やスクリプトでモデルサービスを登録する場合は `POST /api/agents/chatAgents` または `addChatAgents: true` を併用し、`chatRoles` で利用可能ロールを制御します |
| マシン Coding Agent（`runner`） | 接続済みマシン上の Codex、Claude Code、選択した ACP カタログツール | `pnpm nocobase cli build --universal` と `pnpm nocobase cli build --runner --universal` で配布アーカイブを `storage/runners/dist` へ生成し、`server/config/agents.ts` の `cli.name` を `package.json` の `nocobase.cli.bin` と一致させます |

![業務ページの横に開いたチャットとモデルの応答](https://static-docs.nocobase.com/v3/core/agents/chat.png)

![マシン上の Agent が実行したコマンドと出力結果](https://static-docs.nocobase.com/v3/core/agents/runner-chat.png)

### サーバー拡張ポイント（`agentsToken`）

サーバー ServiceProvider の `boot()` で `@nocobase/app-plugin-agents/server/tokens` の `agentsToken` を解決し、業務サブジェクト（`subjects.register` の `context.assemble` はトランザクション内の DB 読み取り専用とし、外部取得は `prepare(run)` へ分離）、名前付きスコープ、SDK 業務ツール、CLI コマンド、レポートを登録します。

たとえば **Skills** に取り込んだ業務 Skill を `release-notes` スコープへ紐づけて専用会話を開けます。

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

const agents = this.app.container.resolve(agentsToken);

agents.onlineAgent.configurator.registerOnlineAgentScope(
  'release-notes',
  async () => {
    const skill = (await agents.skills.list()).find(
      (item) => item.slug === 'release-notes',
    );
    if (!skill) {
      throw new Error('Create the release-notes Skill before using this scope.');
    }
    return {
      agentId: 'online',
      tool: ['bash', 'skill'],
      skill: [skill.id],
      systemPromptTemplate:
        'Help write release notes from the supplied facts using the release-notes Skill. Never claim an unperformed check succeeded.',
    };
  },
);
```

このスコープを指定して `POST /api/agents/conversations` で会話を開始します。

```json
{
  "agentId": "online",
  "title": "Draft release notes",
  "config": { "scope": ["release-notes"] },
  "selectedModel": { "modelService": "deepseek", "model": "deepseek-flash" }
}
```

![Skill を読み込んで生成されたリリースノート案](https://static-docs.nocobase.com/v3/core/agents/skill-chat.png)

スコープはツールや Skill を選ぶ仕組みであり、業務権限をバイパスするものではありません。Agent が実行する業務ツールや CLI コマンドには、呼び出しユーザー権限、API キースコープ、Agent 許可操作の積集合が適用されます。

### MCP Server（`/api/mcp`）と添付サイズ上限

- **MCP Server**：既定では無効で、`agents.mcp` で有効化します。`/api/mcp` は `list_modules`、`list_actions`、`invoke_action` を通じてアプリ CLI コマンドを外部 AI クライアントへ公開し、呼び出し元の API キーをそのまま転送します。接続メンバーとスコープ付きキーには `agents.mcpClient/use` を付与し、公開しないルートには `cliRoute(false)` または `humanOnly` を設定します（[API キー](api-keys.md)を参照）。
- **チャット添付**：ファイルサイズ上限は保存先 Drive ディスクの `drive.disks.<name>.maxFileSizeMb`（既定 `20` MiB、クライアントは `useFileUploadLimit` で参照）に従います。ローカル DOCX テキスト抽出は埋め込み画像を除外し、OCR は行いません。

## ナレッジベースの組み込み（`@nocobase/app-plugin-knowledge`）

### 登録と `KnowledgeAccessResolver` のバインド

クライアントとサーバーの両方を登録（`pnpm nocobase plugin register knowledge`、または `pnpm nocobase plugin register agents knowledge`）してマイグレーションを適用します。

ナレッジベースは、`@nocobase/app-plugin-knowledge/server/tokens` の `knowledgeAccessToken` に `KnowledgeAccessResolver` をバインドするまでスペースを一切公開しません。リゾルバーで許可スペース（`scope` と `scopeId`）を列挙し、各ユーザーの権限レベルを返します。

| 権限レベル | 可能な操作 |
| --- | --- |
| `read` | 許可されたフォルダー、Markdown 記事、添付ファイルの閲覧 |
| `propose` | レビュー用の変更提案を作成 |
| `edit` | 記事の直接編集および対象提案の承認または却下 |
| `manage` | スペースおよびノード単位の権限管理 |

ノードは既定で親権限を継承し、個別設定も可能です。ページアクセス権だけでは全スペースにアクセスできず、スペース一覧、記事取得、提案、検索のすべてでリゾルバーの境界が適用されます。

### 画面埋め込み、バージョン管理、変更提案

- **標準ページと埋め込み**：`knowledge()` はイジェクト可能な `/knowledge`（`knowledge`）を標準登録し、`path` と `space` オプションを受け取ります。業務画面に組み込む場合は `knowledge({ routes: false })` を指定し、`@nocobase/app-plugin-knowledge/client/pages` の `KnowledgePage` または `KnowledgeView` を利用します。
- **楽観的バージョンと提案ワークフロー**：更新時は期待バージョンを送信して競合を検知します。`knowledge.proposals: false` を設定すると履歴を保持したまま提案機能を無効化できます。ユーザー代理の自動実行主体は直接編集や提案裁定を行えません。
- **ファイルアップロード**：[ファイルストレージとテンプレート印刷](files-and-print.md)と Drive が必要です。対応ファイルから検索用テキストを抽出し解析状態を公開します（スキャン画像に対する OCR はありません）。

### 全文検索と任意のセマンティック検索

標準のテキスト検索は AI モデルなしで Markdown 本文と抽出テキストを検索します。セマンティック検索を追加する場合は次の手順で組み込みます。

1. `server/config/` に `@nocobase/app-plugin-knowledge/config` の `defineKnowledgeConfig()` を組み込む。
2. インデックスインスタンス、埋め込みモデル（Agents の Embedding ゲートウェイを利用可能。ベクトルコレクションは共有しない）、ホスト Jobs を設定する。
3. インデックス管理者にスペース管理とは独立した `settings:kb.indexing` 権限を付与する。

セマンティックインデックスが無効または再構築中でも、テキスト検索はそのまま利用できます。

## シナリオと Coding Agent プロンプト

### 例：チーム分離型ナレッジベースと業務スコープ付き Agent

```text
@nocobase/app-plugin-agents と @nocobase/app-plugin-knowledge を登録し、
マイグレーションを適用してください。agent-chat や標準 AI 設定画面は複製しないでください。
1. knowledgeAccessToken に KnowledgeAccessResolver をバインドし、サインイン中ユーザーの
   チーム単位でスペースを分離して read、propose、edit、manage を判定してください。
2. セマンティックモデルや OCR を前提にせず、標準のテキスト検索を有効のままにしてください。
3. agentsToken に名前付き Online Agent スコープを登録し、承認済み業務 Skill と認可済み
   読み取り専用ツールを紐づけ、ユーザー権限と Agent 権限の積集合を守ってください。
未認証時の 401、他チームからのスペースおよび検索分離、提案レビューでの期待バージョン競合、
アカウント切替時のチャット分離を検証してください。
```

**完了条件**：権限のあるメンバーがチームスペースでの提案レビューとスコープ付き Agent チャットを利用でき、他チームや無権限ユーザーはページと API の双方で遮断されること。

## 開発上の制約と検証

- **ツール、MCP、スペースのすべてでコード認可を徹底する**：プロンプトや Skill は権限チェックとデータポリシーの代わりになりません。
- **Runner の作業ディレクトリはサーバー側で認可する**：Runner はファイルシステムサンドボックスではないため、チャット入力の任意パスを信頼しないでください。
- **実ランタイム状態を検証する**：Chat Agent の存在（`NO_CHAT_AGENT` 防止）、`SECRETS_KEYS` の設定、バージョン競合、解析失敗時の表示、アカウント切替後の会話分離を確認してください。

関連ガイド：[権限とデータアクセスルール](authorization-and-data-rules.md)、[API キー](api-keys.md)、[ファイルストレージとテンプレート印刷](files-and-print.md)、[プラグイン管理](plugin-management.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
