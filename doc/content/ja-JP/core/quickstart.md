---
title: クイックスタート
metaDescription: "Coding Agent または CLI を使って NocoBase Core アプリを作成・起動し、数分でローカル開発を始めます。"
deprecated: true
---

Coding Agent または CLI を使って NocoBase Core アプリを作成し、ローカル環境で起動します。

## 環境を準備する

- Node.js 24 以降、pnpm 11（セットアップ手順は[開発環境を準備する](../manual/start/create-and-start.md)を参照）。
- Coding Agent にアプリの作成と開発を任せる場合は、インストールしてサインイン済みのローカル Coding Agent が 1 つ以上あること（Claude Code、Codex、Cursor など）。

> [!WARNING] Windows では必ず WSL を使用してください
> NocoBase 3 は Windows の PowerShell や cmd での直接インストール・開発には対応していません。まず[開発環境を準備する](../manual/start/create-and-start.md)に沿って WSL（Ubuntu）をインストールして開いてください。**以降のすべての手順——Node.js / pnpm のインストール、Skill のインストール、コマンド実行、Coding Agent の起動（Cursor などは WSL に接続した状態で開く）——は必ず WSL 内で完結させ**、Windows 側と WSL 側を混在させないでください。

以下の例では、データベースサーバーを別途用意せずに使える SQLite を利用します。PostgreSQL、MySQL、SQL Server、Oracle、または商用データベースを使う場合は[異なるデータベースでアプリを作成する](developing-apps/database-configuration.md)を参照してください。商用プラグインや商用ドライバーを導入する場合は、先に[商用パッケージの認証済みレジストリーを設定する](developing-apps/overview.md#商用パッケージの認証済みレジストリーを設定する)を済ませてください。

## アプリを作成して起動する

以下のいずれかの方法でアプリを作成して起動し、完了後に[サインインして開発を始める](#サインインして開発を始める)へ進みます。

### Coding Agent で作成する（推奨）

1. **アプリ作成用の Skill をインストールする**（初回のみ）

   ターミナルで次を実行し、案内に従って使用する Coding Agent を選びます（Windows では WSL ターミナルで実行してください）。

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   Coding Agent をすでに開いている場合は、インストール後に**再起動**して新しい Skill を反映させてください。

2. **Coding Agent を開いてプロンプトを送る**

   プロジェクトを置くディレクトリで Coding Agent を開き、次を送ります。

   ```prompt
   my-app ディレクトリに SQLite を使う NocoBase 3 アプリを作成してください。
   起動したらアクセス先 URL とログインアカウントを教えてください。
   ```

   Coding Agent が環境を確認し、`my-app` ディレクトリを作成して設定と起動まで行い、アクセス先 URL と既定のログインアカウントを案内します。

### CLI で手動作成する

1. **アプリを作成して依存パッケージをインストールする**

   プロジェクトを置くディレクトリで次を実行します（Windows では WSL ターミナルで実行してください）。`my-app` ディレクトリが自動で作成され、依存パッケージがインストールされます。

   ```bash
   PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
   ```

   NocoBase 3 は現在 beta 版です。`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` は今回の実行に限り、公開されたばかりのバージョンをインストールできるようにするための指定です。

2. **設定を初期化して起動する**

   ```bash
   cd my-app
   pnpm nocobase config init --dialect sqlite
   pnpm nocobase config check
   pnpm dev
   ```

   - `config init`：ローカル設定 `config.yml`（Git にはコミットしません）とアプリ用キーを生成します。
   - `config check`：起動時と同じ手順で設定を確認し、問題があれば修正のヒントを表示します。
   - `pnpm dev`：開発サーバーを起動し、ターミナルに `Local:` のアドレスを出力します。このターミナルを開いたままにしてください（閉じるとアプリが停止します）。

## サインインして開発を始める

1. **作成したアプリにサインインする**

   ブラウザーでアプリのアドレス（例：`http://127.0.0.1:13000/main/`、末尾の `/main/` まで含める）を開き、既定の管理者（ユーザー名 `nocobase`、パスワード `admin123`）でサインインします。サインインすると、標準機能と要件例が表示されたホーム画面が開きます。

2. **アプリディレクトリで Coding Agent から業務機能を開発する**

   作成した `my-app` ディレクトリで Coding Agent を開き、新しいセッションを開始してプロジェクト同梱の `AGENTS.md` と開発 Skill を読み込ませます（手動で起動した場合は、`pnpm dev` のターミナルを残したまま別のターミナルで Coding Agent を起動してください）。あとは自然言語で業務要件を伝えます（例）：

   ```prompt
   このアプリに顧客管理ページを追加してください。顧客の作成、編集、検索、ステータスでの絞り込みができるようにしてください。
   ```

   Coding Agent はまず設計案を提示して確認を求めたうえで、プロジェクト構成に沿って画面、API、データモデル、権限、テストを実装し、検証レポートを返します。

## 次のステップ

- 最初の業務機能開発、複数ロールでの権限確認、継続的な改善を通しで実践する：[Core で最初のアプリを開発する](../getting-started/develop-your-first-app.md)
- アプリの構成やコード配置、手動での開発方法を確認する：[アプリ開発の概要](developing-apps/overview.md)と[プロジェクト構成](developing-apps/project-structure.md)
- 30 以上の標準機能を確認する：[組み込み機能とプラグイン](using-plugins/overview.md)
- リリースやセルフホストデプロイの準備をする：[デプロイ方式を選ぶ](deployment/choose-a-deployment-method.md)
