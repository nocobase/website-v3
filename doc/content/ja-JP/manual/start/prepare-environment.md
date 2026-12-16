---
title: 環境とエージェントを準備する
metaDescription: Node.js 24、pnpm 11.11、Git（Windows の場合は WSL）をインストールし、コーディングツールとモデルを選びます。
---

Node.js 24 以降、pnpm 11.11 以降、Git が必要で、すべてのコマンドは Unix 系のターミナルで実行します。

## Windows の場合：先に WSL をインストールする

管理者として開いた PowerShell で次を実行し、促されたら再起動してから「Ubuntu」を開きます。以降は、すべてのツール、コマンド、アプリのディレクトリを WSL 内に置きます。[Microsoft の WSL インストールガイド](https://learn.microsoft.com/ja-jp/windows/wsl/install) を参照してください。

```powershell
wsl --install
```

## Node.js と pnpm をインストールする

[nvm の手順](https://github.com/nvm-sh/nvm#installing-and-updating) に従って nvm をインストールしてから、次を実行します。

```bash
nvm install 24
```

fnm を使う場合は、[fnm の手順](https://github.com/Schniz/fnm#installation) に従って fnm をインストールしてから、次を実行します。

```bash
fnm install 24
```

続いて pnpm をインストールします。

```bash
npm install -g pnpm@11.11
```

終わったら、新しいターミナルを開きます。

## Git をインストールする

macOS では `git --version` を実行し、表示に従ってコマンドライン・デベロッパー・ツールをインストールします。Linux と WSL では、パッケージマネージャーでインストールします。たとえば `sudo apt install git` です。続いて名前とメールアドレスを設定します。

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## コーディングツールを選ぶ

コーディングツールには、Codex、Claude Code、OpenCode などの一般的なコーディングエージェントを使います。どれでもプロンプトは同じように使えます。各ツールの公式の手順に従ってインストールし、サインインしてください。

## モデルを選ぶ

2026 年後半の時点でおすすめのモデルは、Claude と GPT の各ファミリーの最上位モデルと、オープンソースモデルでは DeepSeek です。

| モデル | 強み |
| --- | --- |
| Claude Opus | 見栄えのよいページを作り、総合的な能力が高い |
| GPT Astra/Sol | かなり完全なシステム設計書があれば、システム全体を構築できる |
| DeepSeek | 高速で低コスト。OpenCode で使うか、DeepSeek のドキュメントに従って Claude Code に接続します |

設計書や新機能には、推論の強さを高めた強力なモデルを使います。文言やスタイルなどの小さな変更には、より速くて安価なモデルに切り替えます。

コードレビューでは、別ベンダーのモデルのほうが問題を見つけやすくなります。たとえば Codex が GPT で機能を構築したら、Claude Code のセッションを開いて Opus にレビューさせます。

```prompt
コミットされていない変更をレビューしてください。AGENTS.md の規約に照らして問題を探し、重要度順に一覧にしてください。コードは変更しないでください。
```

**完了の条件**：`node --version` に `v24` 以降、`pnpm --version` に 11.11 以降、`git config user.name` に自分の名前が表示され、コーディングエージェントをインストールしてサインイン済みであること。
