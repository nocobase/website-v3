---
title: Agent 概要
metaDescription: NocoBase 3 標準の Agent 基盤の全体像：Chat Agent と Coding Agent の違い、System settings › AI の 6 画面、対話パネルと /chat、個人設定、アプリ CLI と MCP 連携を解説します。
---

NocoBase 3 アプリには標準で **Agent** 基盤（`@nocobase/app-plugin-agents`）が組み込まれています。独自のチャット画面やキー管理・集計基盤を一から作らなくても、アプリ内での AI 協働からモデル・コスト管理、外部 AI クライアントへの安全な API 公開までを一貫して運用できます。

## Agent 基盤の構成

Agent 基盤は 3 つの画面領域と 2 つの外部接続口で構成されます。

| 構成要素 | 入口 | 役割 |
| --- | --- | --- |
| **[Agent 管理](agents.md)** | System settings › AI › Agents（`/settings/agents`） | Chat Agent と Coding Agent の一元管理、チーム標準 Agent、利用ロール、操作権限の設定 |
| **[モデルサービス](models.md)** | System settings › AI › Model services（`/settings/models`） | LLM プロバイダー接続。Chat Agent の対話モデルに加え、ナレッジベース等の Embedding / Rerank モデルも提供 |
| **[ランタイム](runtimes.md)** | System settings › AI › Runtimes（`/settings/runtimes`） | サーバー・VM・開発機上の `nocobase-runner` を接続し、Coding Agent の実行環境を管理 |
| **[スキル](skills.md)** | System settings › AI › Skills（`/settings/skills`） | チームの業務ルールや手順書（Agent Skills）をバージョン管理し、グローバル既定として適用 |
| **[利用量と価格](usage.md)** | System settings › AI › Usage（`/settings/usage`） | Agent・メンバー・日付・モデル別のトークン消費と稼働時間を集計し、価格表から推定コストを算出 |
| **[マイ会話とサイドパネル](chat.md)** | ヘッダーの `✦` パネル、`/chat`、個人設定 `/me/agent` | ページ文脈付きの対話、ファイル添付、読み取り専用スナップショット共有、個人設定の管理 |
| **[アプリ CLI と MCP](cli-and-mcp.md)** | System settings › AI › MCP（`/settings/mcp`）とアカウントメニュー | Claude Code、Cursor、Codex、OpenCode などの外部ツールからアプリ CLI や MCP 経由で安全に利用 |

## Chat Agent と Coding Agent の違い

オンライン Agent には 2 種類あり、片方だけでも両方同時でも利用できます。

| 観点 | Chat Agent | Coding Agent |
| --- | --- | --- |
| **接続先** | [モデルサービス](models.md)の対話モデル | 接続済み[ランタイム](runtimes.md)が報告するコーディングツール（Claude Code、Codex など） |
| **実行場所** | アプリサーバー内で隔離サンドボックス実行（追加マシン不要） | 接続先ランタイムマシン上で作業ディレクトリとコマンドを実行 |
| **得意な用途** | 業務 Q&A、権限範囲内のデータ照会・操作、フォーム入力支援、Web 検索、構造化分析 | 複数ステップの開発・調査タスク、コードやログの解析、テスト実行、非同期ジョブ |
| **ライフサイクル** | 編集・無効化・削除が可能（削除後も履歴は閲覧可能） | 編集・無効化のみ（削除不可） |

## 最短セットアップ手順

まず使いたい用途に合わせて最短ルートで始められます。

- **アプリ内で今すぐチャットを始める**：[モデルサービス](models.md)でプロバイダーを追加して対話モデルを選択します（保存時に既定で **Chat Agent** が自動作成されます）。必要に応じて[Agent 管理](agents.md)で **Team default Agent** を指定し、ヘッダーの `✦` または `⌘J` / `Ctrl+J` で対話を開始します。
- **コード調査や複数ステップの自動処理を実行する**：[ランタイム](runtimes.md)でインストールコマンドを発行し、Codex や Claude Code にサインイン済みのマシンを接続してから、[Agent 管理](agents.md)で対応する **Coding Agent** を追加します。
- **外部 AI ツールから稼働中のアプリを操作する**：[アプリ CLI と MCP](cli-and-mcp.md)を参照し、インストール不要で使える **MCP アクセス** を有効化するか、端末・スクリプト向けの **Use application CLI** 権限を付与します。

## 画面入口と権限の境界

Agent 基盤は日常利用・閲覧・高リスク管理を明確に分離し、[ロールと権限](../roles-and-permissions.md)で一元管理します。

- **日常対話と個人設定**：ログイン済みメンバー全員が対話パネル、`/chat`、**Personal settings › Agent**（`/me/agent`）を利用できますが、選択できるのは許可された Agent のみです。Agent 管理権限を持っていても対話対象ロールの制限は回避できません（無制限の `root` 管理者のみ全 Agent と対話可能）。
- **管理 6 画面の独立権限**：**Agents**、**Model services**、**Runtimes**、**Skills**、**MCP**、**Usage** はそれぞれ独立したページ権限と「閲覧 / 管理」権限を持ち、担当ごとに委任できます。
- **人間セッション限定（`humanOnly`）**：Agent・モデルサービス・ランタイム・価格・MCP 設定の変更、およびアプリ CLI ダウンロードトークンの発行はブラウザログインした人間のみ実行でき、API キーでは操作できません。
- **業務データは常に呼び出し元の権限に従う**：チャット、アプリ CLI、MCP のいずれを経由しても、サーバーは呼び出し元のロール権限と行レベルデータルールを適用し、`humanOnly` 業務操作は自動除外します。

## 関連ドキュメント

- 業務画面への Ask Agent や AI フォーム支援の組み込み：[オンライン Agent](../../agent/online-agent.md)
- アプリ CLI の動的コマンド探索と拡張開発：[アプリ CLI](../../agent/app-cli.md)
- ページ・業務操作・行レベル権限の設定：[ロールと権限](../roles-and-permissions.md)
- MCP クライアントやスクリプト向けの最小権限キー発行：[API キー](../api-keys.md)
- 開発者向けプラグイン拡張リファレンス：[開発 › Agents プラグイン](../../../core/using-plugins/agents-and-knowledge/agents.md)
