---
title: アプリ CLI
metaDescription: NocoBase 3 のアプリ CLI（例：nocobase-app）と pnpm nocobase の違い、アカウントメニューから外部 Agent を接続する手順、動的コマンド検出、同梱 Skill、および権限・安全境界を解説します。
---

アプリ CLI は、各 NocoBase 3 アプリケーションに同梱して配布される専用コマンドラインツールです（既定のコマンド名は `nocobase-app`、プロジェクト作成時にアプリ名に合わせて自動カスタマイズされます）。チームメンバーや外部のコーディング Agent（Claude Code、Codex、T3 Code、Antigravity CLI など）が、稼働中のアプリに対して HTTP API 経由で業務操作を実行でき、アプリ本体のアカウント・ロール・行レベルデータ権限をそのまま継承します。3 層の Agent の全体像は[概要](overview.md)を参照してください。

## アプリ CLI と `pnpm nocobase` の違い

NocoBase 3 には役割の異なる 2 種類の CLI があります。

| 観点 | `pnpm nocobase`（開発・運用 CLI） | `<bin>` アプリ CLI（例：`nocobase-app`） |
| --- | --- | --- |
| **実行場所** | アプリのソースディレクトリまたはビルド成果物内 | 任意の端末、外部 Agent、CI／スクリプト環境 |
| **操作対象** | ローカルのソースコード、設定、プラグイン、DB マイグレーション、ビルド | **稼働中のアプリケーション**（HTTP API 経由） |
| **主な用途** | `dev`、`build`、マイグレーション、権限チェック、アプリ CLI のパッケージ化 | 業務データの検索・更新、ステータス確認、外部 Agent やスクリプトからの自動連携 |
| **認証と権限** | ローカルファイルシステムと DB 接続権限 | サインイン済みセッション、API キー、またはオンライン Agent 実行トークン（ロールと行レベル権限を適用） |

アプリ CLI のブランド設定はルート `package.json` の `nocobase.cli` に一元管理されます（コマンド名 `bin`、表示名 `displayName`、環境変数プレフィックス `envPrefix`、デバイス認証 `auth.clientId`、同梱 `skills`）。`create-app` で作成したプロジェクトでは、プロジェクト名から競合しないコマンド名と Skill スラッグが自動生成されるため、1 台のマシンで複数の NocoBase アプリを併用できます。

## アプリから外部 Agent を接続する（推奨）

アプリのソースコードを clone しなくても、稼働中のアプリ画面から専用 CLI・同梱 Skill・サインイン手順をまとめて取得し、ローカルの Claude Code、Codex、T3 Code を自分の権限のまま接続できます。

### 1. ロールに CLI 利用権限を付与する

**システム設定 › ロールと権限 › 業務操作** で、管理者は **`Application CLI` › `Use application CLI`**（権限 ID：`agents.cli/use`）を使って、どのロールにアプリ CLI のダウンロードと接続を許可するかを制御します。

- **システム管理者**には既定で付与されています。
- その他の業務ロール（下図の `Support agent` など）は既定で無効であり、管理者が有効にして保存すると利用可能になります。
- CLI 利用権限を有効にしても業務権限は拡大しません（`Support agent` は引き続き `Own assigned tickets` の行レベル範囲とチケットクローズ制限が適用されます）。

![システム設定 › ロールと権限 › 業務操作で Support agent ロールに Application CLI の Use application CLI 権限を付与し、サポートチケットの Own assigned tickets 範囲と機密操作ガードを維持している画面](/assets/manual/agent/app-cli-permission.png)

### 2. アカウントメニューからセットアップ画面を開く

権限を持つユーザーがサインインすると、右上のアバターメニューに **`Use <App> in agent`** が表示されます。

![右上のアカウントメニューを開き、Use NocoBase in agent を選択してアプリ CLI の接続ダイアログを起動する画面](/assets/manual/agent/app-cli-menu.png)

> [!TIP] ローカル開発時のヒント
> `pnpm build` を実行すると、汎用版 CLI（同梱 Skill を含む）が `dist/runners/` に自動生成され、そのまま配信可能になります（スキップする場合は `NOCOBASE_SKIP_CLI_BUILD=1`）。ローカルの `pnpm dev` で初回ビルド前にダイアログを開いた場合、管理者にはコピー可能な `pnpm nocobase cli build --universal` と `pnpm nocobase cli link` コマンドが表示されます。

### 3. 外部 Agent にプロンプトを渡して自動セットアップ（`Prompt for agent`）

ダイアログを開くと、一時ダウンロードトークン（有効期限 **30 分**、最大 **3 回**ダウンロード可能、**Regenerate token** で再発行可）が自動発行されます。既定の **Prompt for agent** タブからプロンプトをコピーし、Claude Code・Codex・T3 Code に貼り付けます。

![Use NocoBase in agent ダイアログの Prompt for agent タブ。Node.js 24+ の要件、30 分間有効な一時トークンの案内、および外部 Agent へそのまま貼り付けられる 5 ステップの接続プロンプトを表示](/assets/manual/agent/app-cli-dialog-agent.png)

外部 Agent は次の 5 ステップを自動で実行します。

1. **Node.js 24 以上**がインストールされているか確認（Windows は WSL 内で実行）；
2. 一時トークンを使って `<bin>` をインストール（トークンは機密情報として扱い、返信に再掲しない）；
3. `<bin> skills install` で同梱のアプリ CLI Skill をインストール；
4. `<bin> login --server <URL>` を実行し、ブラウザ承認用の確認リンクとデバイスコードを提示；
5. `<bin> whoami` と `<bin> --help` で接続と利用可能コマンドを確認。

### 4. 手動セットアップ・ブラウザログイン・CI 認証（`Manual setup`）

自分で端末からインストールする場合や、画面のない CI／自動化環境で使う場合は **Manual setup** タブに切り替えます（**macOS / Linux** と **Windows (WSL)** の切替に対応）。

![Use NocoBase in agent ダイアログの Manual setup タブ。CLI のインストール、ブラウザ認証または CI 用 API キー環境変数、同梱 Skills のインストール、接続確認コマンドを順に案内](/assets/manual/agent/app-cli-dialog-manual.png)

用途に応じて 2 つの認証方式を使い分けます。

- **ブラウザでのデバイス認証（ローカル端末・外部 Agent 向け）**：`nocobase-app login --server <URL>` を実行し、ブラウザの `/device` 画面でコードを確認します。セッショントークンは OS キーチェーン（macOS Keychain / Linux secret-service / Windows Credential Manager）に保存され、キーチェーンがない環境ではパーミッション `0600` の設定ファイルに保存されます。`--profile <名前>` で複数環境を切り替えられます。
- **API キー環境変数（ヘッドレスサーバー・CI 向け）**：**個人設定**または **システム設定 › API キー** で必要最小限のスコープを持つ API キーを発行し、環境変数で指定します。

  ```bash
  export NOCOBASE_APP_SERVER=https://your-app.example.com
  export NOCOBASE_APP_API_KEY=<your-api-key>
  nocobase-app whoami
  ```

- **同梱 Skill のインストールと確認**：`nocobase-app skills install` を実行すると、CLI に同梱された Skill（既定では `nocobase-app-cli`）がオフラインで `~/.claude/skills/` と `~/.agents/skills/` に配置されます（ログインやネットワーク不要）。同期状態は `nocobase-app skills status` でいつでも確認できます。

## 動的コマンド検出と日常操作（サポートチケットの例）

アプリ CLI には業務コマンドがハードコードされていません。サインイン後に `GET /api/cli/manifest` を取得し、サーバーが**呼び出し元の実アカウントとロール権限に応じて許可されたコマンドだけ**を動的に返します。

### 1. セッション確認とライブヘルプの参照

```bash
# 現在の認証情報、許可されたアクション、権限不足で非表示のコマンドを確認
nocobase-app whoami --json

# 組み込みコマンドとサーバーから動的検出された業務コマンドを表示
nocobase-app --help

# 業務グループや個別コマンドのフラグ・出力列・必要権限を確認
nocobase-app docs support-tickets
nocobase-app docs support-tickets list
```

カスタマーサポートチケットの例では、`nocobase-app docs support-tickets` には許可された 4 コマンドだけが表示され、人間専用のクローズ操作はコマンドツリーに現れません。

```text
nocobase-app support-tickets create            Create a support ticket
nocobase-app support-tickets get               Get a support ticket
nocobase-app support-tickets list              List support tickets
nocobase-app support-tickets update            Update support ticket triage notes or status
```

### 2. 同じコマンドでもロールごとの行レベル権限を適用

管理者は全チームのチケットを参照できますが、サポート担当者 `Maya Lin`（`support-agent`）は自分が担当するチケット（`Own assigned tickets`）だけを参照できます。

```bash
# 管理者として実行：全 5 件を表示
nocobase-app support-tickets list
```

```text
TICKETNO      SUBJECT                                           CUSTOMERNAME         PRIORITY  STATUS       ASSIGNEENAME
TK-2026-0005  Custom role cannot preview uploaded invoice PDFs  Contoso Retail       high      resolved     Maya Lin
TK-2026-0004  Bulk import job exceeds memory limit on 50k rows  Stark Manufacturing  urgent    in_progress  Liam Park
TK-2026-0003  CSV export truncates Japanese customer names      Globex Logistics     medium    open         Liam Park
TK-2026-0002  SSO SAML login redirects to blank callback page   Northwind Health     high      in_progress  Maya Lin
TK-2026-0001  Webhook delivery retries stall after 502 timeout  Acme Corp            urgent    open         Maya Lin
```

```bash
# Maya Lin（support-agent）として同じコマンドを実行：自分が担当する 3 件のみ表示
nocobase-app support-tickets list
```

```text
TICKETNO      SUBJECT                                           CUSTOMERNAME      PRIORITY  STATUS       ASSIGNEENAME
TK-2026-0005  Custom role cannot preview uploaded invoice PDFs  Contoso Retail    high      resolved     Maya Lin
TK-2026-0002  SSO SAML login redirects to blank callback page   Northwind Health  high      in_progress  Maya Lin
TK-2026-0001  Webhook delivery retries stall after 502 timeout  Acme Corp         urgent    open         Maya Lin
```

### 3. 構造化 `--json` 出力・安全な更新・自己アップデート

スクリプトや Agent から呼び出す際は `--json` を付けると統一フォーマットの `cli-envelope`（`schemaVersion`、`ok`、`command`、`status`、`result` / `error`、`warnings`）と標準終了コード（`0` 成功、`1` 実行／サーバーエラー、`2` 引数エラー）を受け取れます。

```bash
nocobase-app support-tickets get TK-2026-0001 --json
```

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "support-tickets get",
  "status": "success",
  "result": {
    "data": {
      "ticketNo": "TK-2026-0001",
      "subject": "Webhook delivery retries stall after 502 timeout",
      "customerName": "Acme Corp",
      "priority": "urgent",
      "status": "open",
      "assigneeName": "Maya Lin"
    }
  },
  "warnings": []
}
```

日常運用でよく使う補助機能：

- **べき等な書き込みとドライラン**：べき等対応ルートでは `--operation-key <key>` と `--dry-run` が利用でき、確認が必要なコマンドには自動化向けに `-y / --yes` を指定できます。
- **複数プロファイル管理**：`nocobase-app profile list`、`nocobase-app profile use <name>`、`--profile <name>` で開発・検証・本番環境を切り替えられます。
- **自己アップデート**：アプリの新バージョン公開後は `nocobase-app update` を実行するだけで、サインイン先サーバーから最新版 CLI を取得し、インストール済み Skill も自動同期されます。

## ローカル Agent で業務コマンドと同梱 Skill を拡張する

ローカル Agent で新しい業務モジュールを追加したら、CLI に公開する API・除外する機密操作・チーム固有の運用ルールを同梱 Skill に定義します。

### 1. 業務 API をアプリ CLI コマンドとして公開する

```prompt
サポートチケットの一覧・詳細・作成・更新 API に cliRoute メタデータを追加し、既定の表示列付きで support-tickets list/get/create/update として公開してください。チケットクローズ API は humanOnly のまま cliRoute(false) を明示し、アプリ CLI に表示されないようにしてください。
```

### 2. 同梱 CLI Skill を業務に合わせてカスタマイズする

`ai/skills/<bin>-cli/SKILL.md` はアプリ CLI パッケージに同梱され、`<bin> skills install` や `<bin> update` 実行時に外部 Agent へ自動反映されます。

```prompt
ai/skills/nocobase-app-cli/SKILL.md の Application-specific workflows セクションに、support-tickets の list/get/update の使い方と「チケットクローズは UI での人間専用操作であり、CLI や直接の API 呼び出しを試みない」という業務ルールを追記し、pnpm nocobase cli build --universal で再パッケージしてください。
```

## 権限と安全境界

- **画面・オンライン Agent と同一の権限基盤**：すべての CLI コマンドはアプリ標準の認証・認可ミドルウェアを通過し、ロール権限や行レベルルールを迂回しません。
- **`humanOnly` と `cliRoute(false)` の二重ガード**：人間専用または除外指定された操作は `/api/cli/manifest` に含まれず、直接呼び出してもサーバー側で拒否されます。
- **短期ダウンロードトークンの保護**：ダウンロードトークンは 30 分・最大 3 回で失効し、人間がサインインしたセッションからのみ発行できます（API キーや Agent 実行トークンからは発行不可）。
- **認証情報の分離**：対話ログインは OS キーチェーン、CI は最小権限スコープの API キー、オンライン Coding Agent は実行終了と同時に破棄される一時トークンを使用します。

## 次のステップ

- サポートチケットを分解し、エージェントが業務ロジックだけ書いて基盤を再利用する全体像を見る：[エージェントで基盤機能を再利用する](built-in-capabilities.md)
- アプリ内でオンライン Agent と業務を協働する：[オンライン Agent](online-agent.md)
- ソースコード層でテーブル・画面・API を構築する：[ローカル Agent でアプリを構築](local-agent.md)
- ロール権限と行レベルデータ範囲を設定する：[ロールと権限](../foundation/roles-and-permissions.md)
- CI や外部スクリプト向けに最小権限キーを発行する：[API キー](../foundation/api-keys.md)
