---
title: アプリを作成して起動する
metaDescription: Coding Agent またはコマンドラインで NocoBase 3 アプリを作成し、初期設定を行ってローカルで起動・サインインします。
---

## はじめる前に

- Node.js 24 以降、pnpm 11.11 以降、Git がインストール済みであること。エージェントに作成を任せる場合は、サインイン済みのローカル Coding Agent も 1 つ以上用意してください（詳しくは[環境とエージェントを準備する](prepare-environment.md)を参照）。
- Windows では先に WSL（Ubuntu）をインストールして開き、**以降のコマンド実行と Coding Agent の操作はすべて WSL 内で完結させてください**。Windows 側と WSL 側を混在させないでください。

以下の手順では、データベースサーバーを別途用意せずに済むようコミュニティ版テンプレートと SQLite で起動します。PostgreSQL や MySQL など別のデータベースを使う場合は[異なるデータベースでアプリを作成する](../../core/developing-apps/database-configuration.md)を、プロフェッショナル版やエンタープライズ版のテンプレートを使う場合は先に[商用パッケージの認証済みレジストリーを設定する](../../core/developing-apps/overview.md#商用パッケージの認証済みレジストリーを設定する)を参照してください。

## 作成と起動

以下のいずれかの方法でアプリを作成・起動し、[初回サインインと確認](#初回サインインと確認)へ進みます。

### Coding Agent を使う（推奨）

1. **アプリ作成用の Skill をインストールする**（初回のみ）

   ターミナルで次を実行し、案内に従って使用する Coding Agent を選びます。

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   Coding Agent をすでに開いている場合は、インストール後に再起動して反映させてください。

2. **プロンプトを送って作成・起動する**

   プロジェクトを置くディレクトリで Coding Agent を開き、次を送ります。

   ```prompt
   my-app ディレクトリに SQLite を使う NocoBase 3 アプリを作成してください。
   起動したらアクセス先 URL とログインアカウントを教えてください。
   ```

   エージェントが環境を確認し、プロジェクトの作成、設定の初期化、起動まで行い、アクセス先 URL と既定のログインアカウントを案内します。

### コマンドラインを使う

1. **プロジェクトを作成して依存パッケージをインストールする**

   プロジェクトを置くディレクトリで次を実行します。

   ```bash
   PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
   ```

   NocoBase 3 は現在 beta 版です。`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` は今回の実行に限り、公開されたばかりのバージョンをインストールできるようにするための指定です。プロフェッショナル版またはエンタープライズ版のテンプレートを使う場合は、`--template pro` または `--template enterprise` を追加してください。

2. **設定を初期化して起動する**

   ```bash
   cd my-app
   pnpm nocobase config init --dialect sqlite
   pnpm nocobase config check
   pnpm dev
   ```

   - `config init`：ローカル設定 `config.yml` とアプリ用キーを生成します。
   - `config check`：起動時と同じ規則で設定を確認し、問題があれば修正のヒントを表示します。
   - `pnpm dev`：開発サーバーを起動し、ターミナルに `Local:` のアドレスを出力します（このターミナルを閉じるとアプリが停止します）。

## 初回サインインと確認

ブラウザーでアプリのアドレス（例：`http://127.0.0.1:13000/main/`、**末尾の `/main/` を省略しないこと**）を開き、既定の管理者（ユーザー名 `nocobase`、パスワード `admin123`）でサインインします。

![初回サインイン後に表示されるデフォルトアプリのホーム画面](/assets/manual/start/home.webp)

サインイン後の注意点：

- チームで利用したり外部公開したりする前に、個人設定から既定の管理者パスワードを変更してください。
- `config.yml` にはデータベース接続設定と `secrets.keys` アプリ用キーが含まれ、`.gitignore` により Git にはコミットされません。安全に保管してください。ディレクトリ全体の構成は[プロジェクト構成](../../core/developing-apps/project-structure.md)を参照してください。

**完了の条件**：既定の管理者でサインインでき、アプリのホーム画面と左側のナビゲーションメニューが表示されること。

## 次のステップ

- デフォルトアプリの画面構成と組み込み機能を確認する：[アプリ画面の構成](app-interface.md)
- ローカルエージェントに自然言語で最初の業務機能を作らせる：[ローカルエージェントでアプリを構築する](../agent/local-agent.md)
