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

コーディングツールには、Codex、Claude Code、Antigravity、DeepSeek Harness、OpenCode などの一般的なコーディングエージェントを使います。いずれもリポジトリ内の `AGENTS.md` と同期された Skills を読み込み、同じプロンプトで動作します。前 4 つは OpenAI・Anthropic・Google・DeepSeek の公式ツールで、OpenCode は複数プロバイダーのモデルを自由に切り替えられます。各ツールの公式手順に従ってインストールし、サインインしてください。

## モデルを選ぶ

2026 年 12 月時点でのおすすめモデルと主な対応ツールは次のとおりです。

| モデルファミリー | おすすめモデル | 主なツール | 強みと使いどころ |
| --- | --- | --- | --- |
| **Claude** | **Claude Opus 5.5**（主力）。軽量な日常変更は Sonnet 5.5、高度な推論は Fable 5.2 | Claude Code / OpenCode | 見栄えのよい画面づくりと長時間のコーディング・総合力に強い。小さな修正は Sonnet 5.5 が速く経済的 |
| **GPT** | **GPT-6.2 Astra**（設計・難問調査・レビュー）、**GPT-6.2 Sol**（日常開発の主力） | Codex / OpenCode | 設計とエンジニアリングが堅実で、設計書が揃っていればシステム全体を構築できる。Sol は速度とコストのバランスがよい |
| **Gemini** | **Gemini 4 Neon**（日常開発の主力）、**Gemini 4 Carbon**（大規模設計・難問調査） | Antigravity / OpenCode | 長大なコンテキストと複数ファイルのリファクタリングに強い。日常開発は Neon、複雑な設計・調査は Carbon が向く |
| **DeepSeek** | **DeepSeek-V4.1-Flash**（主力）。選択肢として DeepSeek-V4-Pro | DeepSeek Harness / OpenCode / Claude Code 連携 | オープンソースで高速・低コスト。ネイティブ視覚理解と長時間コーディングに対応し、高頻度な反復やコスト重視の現場に向く |

設計書や新機能には、推論の強さを高めた強力なモデルを使います。文言やスタイルなどの小さな変更には、より速くて安価なモデルに切り替えます。

コードレビューでは、別ベンダーのモデルのほうが問題を見つけやすくなります。たとえば Codex が GPT-6.2 で機能を構築したら、Claude Code のセッションを開いて Opus 5.5 にレビューさせます。

```prompt
コミットされていない変更をレビューしてください。AGENTS.md の規約に照らして問題を探し、重要度順に一覧にしてください。コードは変更しないでください。
```

**完了の条件**：`node --version` に `v24` 以降、`pnpm --version` に 11.11 以降、`git config user.name` に自分の名前が表示され、コーディングエージェントをインストールしてサインイン済みであること。
