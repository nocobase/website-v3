---
title: アプリの作成と起動
metaDescription: Node.js 24+、pnpm、Git と任意の Coding Agent を用意し、数分で最初の NocoBase アプリを作成・起動します。
---

以下では、コミュニティ版の標準テンプレートと SQLite を使ってローカルに NocoBase アプリを起動します。PostgreSQL や MySQL など別のデータベースを使う場合は Coding Agent にそのまま伝えてください。プロフェッショナル版やエンタープライズ版を使う場合は、先に **NocoBase Customer Portal** にログインして商用ライセンスを取得してください。

## 環境要件

**Node.js 24+**、**pnpm 11.11+**、**Git**、およびサインイン済みの **Coding Agent** が必要です。コマンドはすべて Unix 系シェルで実行します。

### Windows（WSL）

Windows の PowerShell や cmd 上での直接開発には対応していません。管理者権限の PowerShell で WSL をインストールして再起動後、**Ubuntu** を開き、以降の環境構築・コマンド実行・Coding Agent 操作はすべて WSL 内で完結させてください。

```powershell
wsl --install
```

### Node.js・pnpm・Git

[nvm](https://github.com/nvm-sh/nvm) または [fnm](https://github.com/Schniz/fnm) で Node.js 24 を入れ、pnpm をインストールします。

```bash
nvm install 24
npm install -g pnpm@11.11
```

Git をインストールし（macOS は `git --version`、Linux / WSL は `sudo apt install git`）、署名を設定します。

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

### Coding Agent

Claude Code、Codex、OpenCode、Cursor など、普段使っている Coding Agent をそのまま利用できます。NocoBase は特定のツールやモデルに縛られず、各ツールがプロジェクト内の `AGENTS.md` と Skills を自動で読み込みます。

## 作成と起動

次のいずれかの方法でアプリを作成・起動します。

### Coding Agent を使う（推奨）

空のディレクトリで Coding Agent を開き、次のプロンプトを送ります（必要に応じて先に `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g` で作成用 Skill を導入することもできます）。

```prompt
https://docs.nocobase.com/ja-JP/manual/start/create-and-start/ を読み、このディレクトリにローカル開発用の NocoBase 3 アプリ（標準テンプレート・SQLite）を作成して起動してください。完了したらアクセス URL と初期ログイン情報を教えてください。
```

Agent が環境確認、プロジェクト作成、初期設定、起動までを行い、アクセス URL とログイン情報を返します。

### コマンドラインを使う

プロジェクトを置くディレクトリで順に実行します。

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` はこのコマンドにだけ適用され、pnpm が `minimumReleaseAge` の待機期間を待たずに、公開されたばかりの最新バージョンをインストールできるようにします。商用テンプレートを使う場合は `--template pro` または `--template enterprise` を指定してください。
- `config init` で `config.yml` と暗号化キーを生成し（Git 管理外）、`config check` で設定を検証したうえで `pnpm dev` で開発サーバーを起動します。

## 初回ログインと確認

ブラウザーで表示された URL（既定は `http://127.0.0.1:13000/main/`、**末尾の `/main/` を含めて入力**）を開き、初期管理者でログインします。

- ユーザー名：`nocobase`
- パスワード：`admin123`

![初回ログイン後の標準アプリホーム画面](https://static-docs.nocobase.com/v3/manual/start/home-v2.webp)

> [!TIP] 共有・公開前の注意
> チームへ共有する前やサーバーへデプロイする前に、個人設定から初期管理者パスワードを変更し、`config.yml` 内の `secrets.keys` を安全に保管してください。

**完了の目安**：初期管理者でログインでき、ホーム画面と左メニューが表示されること。

## 次のステップ

- アプリ画面の 4 つの領域を確認する：[アプリ画面を知る](app-interface.md)
- Coding Agent で最初の業務機能を作る：[最初の業務機能を開発する](first-feature.md)
