---
title: アプリ CLI と MCP
metaDescription: NocoBase 3 のアプリ CLI と MCP サーバーの選び方を比較し、System settings › AI › MCP での有効化と制御、外部 MCP クライアント接続、アカウントメニューからのアプリ CLI 導入手順を解説します。
---

アプリ画面内のオンライン Agent に加えて、稼働中の NocoBase アプリを手元の外部 AI ツール（Claude Code、Cursor、Codex、OpenCode、T3 Code など）から直接操作することもできます。Agent 基盤には補完関係にある 2 つの接続口、**アプリ CLI（Use app CLI）** と **MCP サーバー（Use MCP）** が備わっています。

## App CLI と MCP の使い分け

どちらも同じアプリ業務コマンド一覧を共有し、[ロールと権限](../roles-and-permissions.md)と行レベルデータルールをそのまま適用します。`cliRoute(false)` または `humanOnly` の操作はどちらにも公開されません。用途に合わせて選んでください。

| 比較項目 | アプリ CLI（`Use <App> in agent`） | MCP サーバー（`Use in MCP client`） |
| --- | --- | --- |
| **導入手順** | ローカルに CLI をインストール（Node.js 24+、macOS / Linux / Windows WSL） | **ローカル導入不要**。エンドポイント URL と API キーを MCP クライアントへ設定するだけ |
| **認証方式** | ブラウザデバイスログイン（OS キーチェーン保存）、API キー、実行トークン | **API キー専用**（`X-API-Key` または `Bearer`；ブラウザ Cookie 不可） |
| **ファイル・制限** | ファイル送受信、`--dry-run`、冪等キー、`--json`、同梱 Skill、自己更新に対応 | JSON のみ（ファイル送受信なし）；ページ上限 50 件、応答 64 KiB で切り詰め |
| **管理側の制御** | ロール権限 `Use application CLI`（`humanOnly`）＋ルート単位の `cliRoute` / `humanOnly` | 全体スイッチ（既定オフ）、全体 **Read-only** モード、モジュール単位の拒否リスト、二重の `Use MCP` 権限 |
| **向いている用途** | 端末自動化、CI スクリプト、ローカルコーディング Agent での深い操作、添付ファイルを伴う業務 | CLI を入れずに Cursor / Claude Code / Codex / OpenCode からすぐ照会・軽作業を行いたい場合 |

## MCP アクセスを有効化・管理する

**System settings › AI › MCP**（`/settings/mcp`）で外部 MCP クライアントからのアクセスを一元制御します。

![System settings › AI › MCP アクセス設定画面。有効スイッチ、読み取り専用スイッチ、Streamable HTTP エンドポイント、3 つのメタツール、READ/WRITE バッジ付きモジュール一覧を表示](/assets/manual/foundation/agents/mcp-settings.webp)

### スイッチ・読み取り専用モード・モジュール開放範囲

- **Enable MCP access**：既定ではオフ（オフの間 `/api/mcp` は `404` を返します）。先に下部のモジュール範囲を確認してからオンにして保存します。変更は設定ストアを通じて全インスタンスへ即時反映されます。
- **Read-only operations only**：オンにすると書き込み・状態変更系の操作をすべて非表示かつ拒否し、参照系のみを許可します。初期導入や分析用途に適しています。
- **Module access**：**Business modules**（既定展開）と **System & administration modules**（既定折りたたみ）に分かれ、検索やグループ一括選択ができます。内部的には**拒否リスト（除外方式）**で動作し、チェックを外すと `Blocked` になり、新しく追加した業務モジュールは既定で開放されます。各モジュールの **View actions** を開くと `READ` / `WRITE` バッジ付きで個別アクションを確認できます。

> [!NOTE] 設定ストアが無効な環境では読み取り専用
> ランタイム設定ストアを無効化（`config.store.type: none`）している環境では画面が読み取り専用となり、`config.yml` の `agents.mcp`（`enabled`、`readOnly`、`excludedModules`）で管理します。

### 外部呼び出しの認証とフィルタリング規則

`/api/mcp` エンドポイントはステートレスな **Streamable HTTP** に対応し、`list_modules`・`list_actions`・`invoke_action` の 3 つのメタツールを公開します。

1. **API キー必須・二重の `Use MCP` 権限チェック**：ブラウザセッションや Agent 実行トークンでは `/api/mcp` を呼べません。スコープ付き[API キー](../api-keys.md)を使う場合、**ユーザー自身のロールと API キーのスコープの両方に「MCP clients › Use MCP」（`agents.mcpClient/use`）が必要**で、さらに実行対象アクションの権限も検証されます。
2. **管理権限と利用権限の分離**：`/settings/mcp` の閲覧には `MCP` 閲覧権限、変更には `MCP` 管理権限（`humanOnly`、API キー不可）が必要ですが、外部 MCP クライアント接続にはこれら管理権限は不要です。
3. **自動フィルタと出力保護**：`cliRoute(false)`、`humanOnly`、ファイル送受信、Cookie 専用ルートは公開されません。ページサイズは最大 `50` 件に制限され、`64 KiB` を超える応答は切り詰められ、機密値は自動マスクされます。

## MCP クライアントから接続する

MCP が有効になると、**Use MCP** 権限を持つメンバーのアカウントメニューに **Use in MCP client** が表示されます（管理者は `/settings/mcp` の **Setup guide** からも同じダイアログを開けます）。

![Use in MCP client ダイアログ。エンドポイントコピー、API キー作成リンク、Claude Code・Cursor・Codex・OpenCode・Generic prompt の 5 タブ構成を表示](/assets/manual/foundation/agents/mcp-connect-dialog.webp)

ダイアログの 3 ステップに沿って接続します。

1. **MCP エンドポイントをコピー**：例 `https://your-app.example.com/api/mcp`。
2. **最小権限の API キーを用意**：**Manage API keys** から個人キーを作成し、**Use MCP** と必要な業務アクションだけを付与します。
3. **クライアント設定を貼り付け**：**Claude Code**（コマンドと `.mcp.json`）、**Cursor**（`.cursor/mcp.json`）、**Codex**（コマンドと `config.toml`）、**OpenCode**（`opencode.json`）、および任意の AI ツール向け **Generic prompt**（キーを環境変数に保ち平文出力しない指示付き）の 5 タブから選んで設定します。

MCP が無効の間、一般メンバーにはこのメニュー項目が表示されず、管理者が開くと **Enable MCP access now** ボタンが表示されます。

## 外部 Agent からアプリ CLI を使う

端末スクリプト、ファイルの送受信、同梱業務 Skill の自動同期が必要な場合はアプリ CLI を利用します。

1. **ロール権限を付与**：**System settings › Roles & permissions › Business operations** で対象ロールに **Application CLI › Use application CLI**（`agents.cli/use`、人間セッション限定）を許可します。
2. **アカウントメニューから導入ガイドを開く**：権限のあるメンバーが右上アイコンから **Use `<App>` in agent** を選ぶと、**30 分間・最大 3 回ダウンロード可能**な一時トークンが自動発行されます。
3. **Agent 用プロンプトまたは手動で導入**：
   - **Prompt for agent**：5 ステップのプロンプトを Claude Code、Codex、T3 Code に渡すと、Node.js 24+ 確認、CLI 導入、同梱 Skill 同期、ブラウザデバイスログイン、`whoami` 疎通確認まで進みます。
   - **Manual setup**：macOS / Linux と Windows（WSL）を切り替えて手動導入でき、対話利用はブラウザデバイスログイン（キーチェーン保存）、CI 環境は API キー環境変数で認証します。

> [!TIP] 開発環境で未ビルドの場合
> `pnpm build` 時にユニバーサル版アプリ CLI が自動生成されます。ローカル `pnpm dev` の初回など未ビルド状態では一般メンバーにメニューは出ず、管理者が開くと `pnpm nocobase cli build --universal` と `pnpm nocobase cli link` が案内されます。

コマンドの詳しい使い方、行レベル権限の実測、`--json` 出力、独自 `cliRoute` や CLI Skill のカスタマイズ方法は[エージェントを使う › アプリ CLI](../../agent/app-cli.md)を参照してください。

## 関連ドキュメント

- アプリ CLI の実践ガイドと業務コマンド拡張：[アプリ CLI](../../agent/app-cli.md)
- 最小権限の個人／システム API キー作成：[API キー](../api-keys.md)
- Use MCP・Use application CLI 権限の割り当て：[ロールと権限](../roles-and-permissions.md)
- `agents.mcp`・`agents.dist` の設定ファイル参照：[アプリ設定](../../operations/configuration.md)
- 開発者向けアプリ CLI カスタマイズガイド：[開発 › CLI クライアント](../../../core/developing-apps/cli-client.md)
