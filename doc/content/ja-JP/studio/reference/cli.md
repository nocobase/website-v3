---
title: nb-studio コマンドリファレンス
metaDescription: nb-studio CLI のインストールとサインイン、複数環境プロファイルと CI 環境変数の構成、動的な業務コマンド、共通オプション、終了コード、ローカルスキルの同期を解説します。
---

`nb-studio` は、ローカルのコーディングエージェント、開発者のターミナル、自動化スクリプト、CI パイプラインから Studio の機能を呼び出すための公式 CLI です。業務コマンドは接続先の Studio サーバーから動的に配信されるため、サーバーバージョンや呼び出し元の権限に応じて自動的に追従します。ランナーの登録やサービス運用については、[nocobase-runner コマンドリファレンス](runner.md)を参照してください。

## インストールとサインイン

`nb-studio` の実行には、ローカル環境に **Node.js 24 以上**が必要です。最も手軽な導入方法は、Studio 画面右上のアバターメニューから「エージェントで Studio を使う」を開き、生成されたセットアップ指示をローカルのコーディングエージェントに渡してインストールと認可を自動実行させる方法です。詳細は[ローカルのコーディングエージェントで使う](../join/local-agent.md)および[ローカルのエージェントで Studio を運用する](../admin/local-agent-ops.md)を参照してください。

インストール後、ターミナルからデバイスコードを使ってブラウザー認証でサインインします（URL には通常 `/main` のアプリケーションパスを含めます）。

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **ブラウザーによるデバイス認可**：`nb-studio login` を実行するとワンタイム確認コードが表示され、Studio の `/device` 承認ページが開きます。コマンドを実行したままブラウザーでコードを確認して承認するとサインインが完了します。認証情報は既定で OS のキーチェーンに保存され、有効期限は 7 日間（通常利用中に自動延長）です。
- **ブラウザーのない環境**：`--no-browser` を指定すると承認 URL が標準出力に表示されるため、Studio にサインイン済みの別デバイスから開いて承認できます。既存の API キーを使う場合は、`--api-key-stdin` で標準入力から渡すことも可能です。
- **ログイン状態と権限の確認**：`nb-studio whoami` で接続先サーバー URL、ユーザー、プロファイル名、セッション有効期限、保有権限を確認できます。`403` 権限エラーを切り分けたいときは、`nb-studio whoami --missing` を実行すると不足権限ごとに利用不可のコマンド一覧を表示できます。
- **サインアウト**：`nb-studio logout` を実行すると、ローカルの認証情報を削除し、サーバー側のデバイスセッションを失効させます（手動で渡した API キーは Studio 画面から別途失効させてください）。

## 複数環境の構成

### 複数環境プロファイルの管理

複数の Studio インスタンスへサインインする場合、それぞれ独立したプロファイルとして保存できます（最初のプロファイルの既定名は `default` です）。

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

`--profile` フラグのほか、環境変数 `NB_STUDIO_PROFILE` でも実行ごとのプロファイルを指定できます。

### CI・自動化スクリプト向けの環境変数

CI パイプラインや無人実行スクリプトではブラウザーログインを行わず、環境変数で接続先サーバーと API キーを指定します。

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| 環境変数 | 説明 |
| --- | --- |
| `NB_STUDIO_SERVER` | Studio サーバーの URL（`/main` パスを含む） |
| `NB_STUDIO_API_KEY` | 非対話認証用の API キー。ローカル保存済みのプロファイルより優先されます。CI のシークレット管理には組織キーを登録してください（[API キー](../admin/api-keys.md)を参照） |
| `NB_STUDIO_HOME` | 任意。CLI の状態・設定・キャッシュの保存ディレクトリを指定（既定は `~/.nb-studio`） |

> [!NOTE]
> Jenkinsfile などの CI テンプレート例に登場する `NB_STUDIO_URL` はパイプラインスクリプト独自の変数名であり、`nb-studio` が直接参照する組み込み環境変数ではありません。CLI 自体へサーバー URL を渡す際は必ず `NB_STUDIO_SERVER` を使用してください。

<span id="common-commands"></span>

## よく使う業務コマンド

利用可能なコマンド体系は現在のログイン権限に応じてリアルタイムに取得されるため、いつでもターミナルから確認できます。

```bash
nb-studio docs                        # コマンド体系と利用可能なグループを確認
nb-studio docs issue comment add      # 個別コマンドの引数・必要権限・使用例を確認
nb-studio issue --help                # 指定グループ配下のサブコマンド一覧を表示
```

代表的な業務コマンドグループは以下のとおりです。

| コマンドグループ | 用途 |
| --- | --- |
| `issue`、`comment`、`attachment` | タスクの作成・検索、コメント投稿、添付ファイル管理 |
| `project`、`label` | プロジェクト、メンバー、ワークスペースラベル |
| `project-manager`、`agent`、`runtime` | ディスパッチ状態、エージェント設定、ランタイム |
| `skill`、`variable`、`run` | スキルライブラリ、実行変数、実行履歴 |
| `kb`、`memory` | ナレッジベースの読み書き、添付ファイルの登録提案（`kb offer`）、プロジェクトメモリ |
| `git`、`pr`、`commit` | コードリポジトリ、PR / MR、チェック状態 |
| `report` | デリバリー指標、ランナー分布、利用量統計 |
| `quality` | 品質テスト、レポート、コアシナリオ、指標（詳細は[品質管理](../quality/overview.md)を参照） |
| `app`、`deploy`、`preview`、`env`、`release`、`build` | アプリ管理、ビルド報告、PR プレビュー、リリース管理 |
| `conversation` | Runner エージェントのセッション管理 |
| `logs` | 診断ログのエクスポート（`logs export`）とローカルでのタイムライン統合（`logs timeline`）。詳細は[診断ログ](../admin/logs.md)を参照 |
| `user`、`access`、`api-key` | 付与された権限範囲内でのメンバー、ロール、API キー管理 |

### よくある自動化コマンドの例

タスクの PR プレビュー確認・再試行、CI からの成果物アップロードとデプロイ、シェル補完の有効化例です。

```bash
# 指定タスクのプレビューアプリの状態確認と再試行
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# エージェントビルドまたは CI 成果物アップロード方式でプレビューを公開
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# シェル補完を有効化（zsh の例）
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## 共通オプションと終了コード

### グローバル共通オプション

| オプション | 説明 |
| --- | --- |
| `--json` | スクリプトで解析しやすい単一の構造化 JSON（`ok`、`status`、`result` または `error`）を出力 |
| `--profile <name>` | このコマンド実行時のみ使用するプロファイルを上書き指定 |
| `-y`, `--yes` | 対話的な確認プロンプトをスキップ。確認を求める操作を CI などの非 TTY 環境で実行する場合は必須 |
| `--dry-run` | 実際の書き込みを行わずに変更内容をプレビュー。対象エンドポイントがドライラン未対応の場合は書き込みを送らずエラーを返します |
| `-q`, `--quiet` | 成功時の標準出力を抑制（`--json` と併用した場合は JSON を出力） |
| `--no-color` | ターミナルのカラー出力を無効化 |

### プロセス終了コード

CI スクリプトでは、終了コードと `--json` 出力内の `.error.code` を組み合わせてエラー分岐を正確に制御できます。

| 終了コード | 意味 |
| --- | --- |
| `0` | 正常終了 |
| `1` | 一般エラーまたは未分類のエラー |
| `2` | ネットワーク接続または通信エラー |
| `3` | 未ログイン、認証切れ、または権限不足 |
| `4` | 対象リソースが存在しない |
| `5` | 引数または入力のバリデーションエラー（必須項目の欠落、コーディングツール未検出など） |
| `6` | リソース競合またはロック待ち（同時更新ロックのタイムアウトなど） |

## CLI とスキルの更新

`nb-studio` は接続中の Studio インスタンスから適合する新バージョンを直接取得して整合性を検証し、登録済みの `nb-studio-cli` ローカルスキルもあわせて自動同期します。

```bash
nb-studio update --check   # サーバー上に新しいバージョンがあるか確認のみ実行
nb-studio update           # CLI を更新し登録済みローカルスキルを同期
```

### ローカルコーディングツール向けスキルの管理

`nb-studio skills` はオフラインで動作する静的コマンドです。サインイン不要で、ローカルの Claude Code や Codex に付属の `nb-studio-cli` スキルをインストール・検証できます。

```bash
nb-studio skills install                          # ローカルのツールを自動検出しスキルをインストールまたは更新
nb-studio skills install --tool all               # Claude Code と Codex の両方へインストール
nb-studio skills install --tool codex --dry-run   # ファイルを書き込まずにインストール計画をプレビュー
nb-studio skills status --json                    # インストール済みスキルと現在の CLI バージョンの一致を確認
```

- 既定のインストール先：Claude Code は `~/.claude/skills/nb-studio-cli`（`CLAUDE_CONFIG_DIR` に対応）、Codex は `~/.agents/skills/nb-studio-cli`。
- ランナーはリモートエージェントタスクの実行時にこのスキルを自動注入するため、タスク実行環境内からの `skills install` 実行は禁止されています（`skills status` は利用可能）。
- `nb-studio update` 以外の手段で CLI バイナリを差し替えた場合は、更新後に `nb-studio skills install` を手動実行してローカルスキルを同期してください。
