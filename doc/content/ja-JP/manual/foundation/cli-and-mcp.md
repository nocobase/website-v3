---
title: CLI と MCP
metaDescription: "稼働中の NocoBase 3 アプリを Claude Code、Cursor、Codex、OpenCode や CI スクリプトへ安全に接続：アプリ CLI と MCP Server の比較、MCP スイッチ・読み取り専用モード・モジュール制御、動的アプリ CLI の導入と権限境界。"
---

ブラウザー内の[業務エージェント](business-agents.md)に加えて、稼働中の NocoBase 3 アプリをローカルの AI ツール（Claude Code、Cursor、Codex、OpenCode など）や自動化スクリプトへ直接接続できます。ローカルインストール不要の **MCP Server** と、ファイル送受信や同梱スキルに対応する **アプリ CLI** の 2 経路を備え、いずれも呼び出し元の[ロールと権限](roles-and-permissions.md)と行レベル範囲を厳格に強制し、`humanOnly` 指定や外部呼び出し制限付きの機密操作は公開しません。

- **MCP 管理画面**：**システム設定 › AI › MCP**（`/main/settings/mcp`）
- **メンバー接続入口**：右上アカウントメニューの **MCP クライアントで使用** または **エージェントで `<アプリ名>` を使用**

## MCP Server とアプリ CLI の選び方

| 比較項目 | MCP Server（`MCP クライアントで使用`） | アプリ CLI（`エージェントで <アプリ名> を使用`） |
| --- | --- | --- |
| **ローカル導入** | **インストール不要**。エンドポイント URL と API キーを貼るだけ | 端末へ専用 CLI を導入（Node.js 24+、macOS / Linux / Windows WSL） |
| **認証方式** | **API キーのみ**（`X-API-Key` または `Bearer`） | ブラウザーデバイスログイン（OS キーチェーン）、API キー、ランタイムトークン |
| **機能と上限** | 純 JSON の読み書き（ファイル送受信不可）、1 ページ最大 50 件、応答 `64 KiB` 上限 | ファイル送受信、`--json` 構造出力、`--dry-run`、冪等キー、同梱スキル、自己更新 |
| **管理者制御** | 全体スイッチ（既定オフ）、**読み取り専用モード**、モジュール除外 + ロールとキー双方の「MCP を使用」権限 | ロール権限「アプリ CLI を使用」+ ルート単位の `cliRoute` / `humanOnly` |
| **向いている用途** | Cursor・Claude Code・Codex からの素早いデータ照会や軽微な業務操作 | 端末バッチ処理、CI 自動化、ローカル Agent での深い操作、添付ファイルを含む業務 |

> [!TIP] アプリ CLI と `pnpm nocobase` の違い
> `pnpm nocobase` はソースリポジトリ内で使う **開発用 CLI**（`dev`、`build`、マイグレーション、設定検証）です。一方 `<bin>`（既定 `nocobase-app`、アプリ名に合わせて自動生成）は、メンバーや外部 Agent が **稼働中アプリ** の HTTP API を叩くための専用 CLI です。

## MCP アクセスの有効化と制御

**システム設定 › AI › MCP** で全体スイッチ、読み取り専用保護、公開モジュール範囲を一元管理します。

![システム設定 › AI › MCP アクセス設定画面：全体スイッチと読み取り専用モード、MCP エンドポイントと接続ガイド、モジュール開放とアクション確認を番号付きで表示](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp.webp)

1. **全体スイッチと読み取り専用モード**：既定は無効（無効時は `/main/api/mcp` が `404` を返却）のため、公開モジュールを選んでから有効化します。**読み取り専用操作のみ許可** をオンにすると書き込み系アクションがサーバー側で一括遮断され、試験導入やデータ分析連携に最適です。
2. **MCP エンドポイントと接続ガイド**：ステートレスな Streamable HTTP 上で 3 つのメタツール（`list_modules`、`list_actions`、`invoke_action`）を提供します。**接続ガイド**（またはアカウントメニュー）から **Claude Code、Cursor、Codex、OpenCode** 向け設定と汎用プロンプトをコピーできます。
3. **モジュール開放とアクション確認**：業務モジュールとシステムモジュールに分かれ、除外方式（新規業務モジュールは既定公開、チェックを外すと遮断）で制御します。各モジュールの **アクションを表示** から `READ` / `WRITE` を個別確認できます。

*(ランタイム設定ストアを `config.store.type: none` で無効化している場合は画面が読み取り専用となり、`config.yml` の `agents.mcp` で設定して再起動します。)*

### MCP の二重認証ガードレール

- ブラウザー Cookie やオンライン Agent トークンでは `/main/api/mcp` を呼び出せず、[API キー](api-keys.md)が必須です。
- スコープ付きキーを使う場合、**所有ロールとキー自身のスコープの双方で「MCP クライアント › MCP を使用」** を許可し、必要な業務操作のみ最小限に付与してください。

## アプリ CLI の導入と日常利用

### 1. 権限付与と外部 Agent へのワンクリック導入

1. **システム設定 › ロールと権限 › 業務操作** で対象ロールに **アプリ CLI › アプリ CLI を使用** を付与します（管理者は既定オン、他ロールは既定オフ）。
2. 権限のあるメンバーが右上アカウントメニューから **エージェントで `<アプリ名>` を使用** を開くと、**有効期間 30 分・最大 3 回ダウンロード** の一時トークンが発行されます（対話的なブラウザーセッション限定）。
3. **エージェント用プロンプト** を Claude Code や Codex に渡すだけで、Node.js 24+ 確認、`<bin>` 導入、`<bin> skills install` による同梱スキル同期、`/device` ブラウザー認証、`whoami` 検証まで自動完了します。CI などヘッドレス環境では **手動セットアップ** の API キー環境変数を使います。

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(本番ビルド `pnpm build` 時にユニバーサル CLI が自動同梱されます。ローカル `pnpm dev` 初回で未ビルドの場合は、管理者ダイアログに `pnpm nocobase cli build --universal` の案内が表示されます。)*

### 2. 動的コマンド探索と日常操作

アプリ CLI は業務コマンドをハードコードせず、接続先サーバーから現在のアカウントに許可されたコマンド定義を動的に取得します。

```bash
# 現在のログイン情報と許可済みアクションを確認
nocobase-app whoami --json

# 利用可能な業務コマンド一覧と詳細ヘルプを確認
nocobase-app --help
nocobase-app docs orders

# 業務データを照会（呼び出し元の行レベル権限で自動フィルタ、JSON 出力）
nocobase-app orders list --json

# 複数環境の切替 / アプリ更新後の CLI・同梱スキル自己更新
nocobase-app profile list
nocobase-app update
```

- **画面と同一の権限判定**：管理者と担当者が同じ `list` を実行しても、返却範囲はブラウザー画面と完全一致します。`humanOnly` 指定や外部呼び出し制限付きの操作は一覧に現れず、直接呼び出しても拒否されます。
- **自動化向けオプション**：`--json` の統一エンベロープと標準終了コード（`0` 成功、`1` 実行エラー、`2` 引数エラー）に加え、冪等キー `--operation-key <key>` や `--dry-run` をサポートします。

## 自然言語で Coding Agent に業務コマンドを公開させる

```prompt
受注モジュールの一覧・詳細・新規作成・メモ更新をアプリ CLI と MCP クライアントへ公開し、端末やローカル AI ツールから照会・記録できるようにしてください。
一方、「承認」「却下」「受注キャンセル」はブラウザー上での人間専用（humanOnly）に限定し、CLI や MCP からは絶対に呼び出せないようにしてください。
```

## 関連ドキュメント

- 最小権限の個人・システムキーを発行する：[API キー](api-keys.md)
- 「MCP を使用」「アプリ CLI を使用」権限を付与する：[ロールと権限](roles-and-permissions.md)
- アプリ内で Chat / Coding Agent と協働する：[業務エージェント](business-agents.md)
- `config.yml` の `agents.mcp` 設定：[アプリ設定](../operations/configuration.md)
- 開発者向けアプリ CLI カスタマイズ：[開発 › アプリ CLI クライアント](../../core/developing-apps/cli-client.md)
