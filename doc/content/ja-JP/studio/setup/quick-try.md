---
title: ローカルでのクイック体験
metaDescription: Coding Agent または 1 行のコマンドで、手元の PC に NocoBase Studio コミュニティ版の試用環境を数分で立ち上げ、最初のタスクを体験します。
---

サーバーやドメインを用意することなく、手元の PC に NocoBase Studio コミュニティ版の試用環境を数分で立ち上げる手順です。自社サーバーへ本格デプロイする場合は、[本番環境へのデプロイ](install.md)を参照してください。

## インストールと起動

開始前に、手元の PC で **Docker**（Compose v2 対応）が起動しており、**Node.js 24+**、**Git**、**curl** がインストールされていることを確認してください。また、Claude Code、Codex、OpenCode、Pi のいずれかの Coding Agent にサインイン済みである必要があります（Windows の場合は WSL 内で実行してください）。

準備ができたら、次のいずれかの方法でインストール・起動します。

### Coding Agent を使って自動インストールする（推奨）

手元の PC で Coding Agent を開き、次のプロンプトを送信します。前提環境の確認からスクリプトの実行、起動確認まで自動で完了します。

```prompt
https://docs.nocobase.com/ja-JP/studio/setup/quick-try/ を読み、この PC の Docker、Node.js 24、Git、およびサインイン済みの Coding Agent を確認してください。そのうえで日本語向けのワンコマンドインストールを実行して Studio の起動を確認し、完了したらログイン URL、管理者メールアドレス、初期パスワードを教えてください。
```

### コマンドラインからインストールする

ターミナルでワンコマンドインストーラーを直接実行することもできます。

```bash
curl -fsSL https://get.nocobase.com/studio | sh -s -- --lang ja-JP
```

<span id="install-options"></span>

主なインストールオプションは次のとおりです。

| オプション | 機能 |
| --- | --- |
| `--lang <locale>` | インストーラーと Studio の既定言語を指定：`en-US`（既定）、`zh-CN`、`zh-TW`、`ja-JP`、`ko-KR`、`es-ES`、`fr-FR`、`de-DE`、`pt-BR`、`ru-RU`、`id-ID`、`vi-VN` |
| `--mirror <registry>` | Docker Hub の代わりに指定したミラーレジストリからイメージを取得（例：`registry.cn-shanghai.aliyuncs.com`） |
| `--npm-registry <url>` | 初期プロジェクト作成時に使用する npm レジストリを指定（例：`https://registry.npmmirror.com/`） |
| `--dry-run` | システムを変更せず、実行予定の処理のみをプレビュー表示 |
| `--uninstall` | コンテナー、ランナー、`nb-studio` を削除（`~/.nocobase-studio/` 内のデータは保持） |
| `--purge` | `--uninstall` と併用し、`~/.nocobase-studio/` ディレクトリを完全に削除 |

## ログインして最初のタスクを体験する

初回インストール時にランダムな管理者パスワードが生成されます。ターミナル（または Coding Agent）に表示されたアクセス URL、管理者メールアドレス、初期パスワードを控えておいてください。

1. ブラウザーで表示された URL を開きます（既定は `http://localhost:13000/main/`、**末尾の `/main/` を必ず含めてください**）。
2. 管理者メールアドレスと初期パスワードを入力して Studio にログインします。

![初期管理者アカウントで Studio にログインする画面](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

3. ログインすると初期セッションが開き、エージェントが作成した **My first project** 向けの計画と、「開始」ボタン付きの提案タスクカードが表示されます。これでローカル環境の準備は完了です。
4. 「開始」をクリックすると、コーディネーターエージェントが実装・自動チェック・独立レビューを取りまとめ、検収可能な状態で納品する一連の流れをそのまま体験できます。

> [!TIP] ログイン後は初期パスワードを変更してください
> 画面右上のアバターから「個人設定 › アカウントとセキュリティ」を開き、パスワードを変更できます。なお、Studio のパスワードを変更してもローカルの Gitea のログインパスワードには連動しません。

## インストールで構成される環境

ワンコマンドインストーラーは、`~/.nocobase-studio/` 配下にすぐ試せるローカル環境一式を自動構築します。

- **Studio 本体とデータベース**：Docker Compose で Studio コミュニティ版と PostgreSQL を起動します。
- **ローカル Git サーバー**（Gitea）：試用プロジェクトのリポジトリをホストします。既定では Studio と同じ初期管理者メールアドレス・初期パスワードを使用します。
- **ローカルランタイム**：現在の PC を個人用[ランタイム](../configure/runtimes.md)として登録し、ランナー `nocobase-runner` と CLI ツール `nb-studio` を自動導入します（ローカル試用ではメモリ逼迫を防ぐため、最大同時実行数を **2** 以下に抑えることを推奨します。詳細は[ハードウェアと容量計画](hardware.md)を参照してください）。
- **サンプルプロジェクトと初期セッション**：NocoBase アプリを含む **My first project** と、すぐに実行できる提案タスク付きの初期セッションがあらかじめ用意されます。

## 設定変更・アップグレード・アンインストール

| `~/.nocobase-studio/` 内のファイル | 用途 | 変更後の反映コマンド |
| --- | --- | --- |
| `config/config.yml` | Studio の基本設定（データベース、メール、ファイルストレージなど） | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | イメージ、ポート、既定言語、初期管理者、`SECRETS_KEYS`、`POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

インストーラーを再実行しても既存の変更は上書きされません。同名項目がある場合は `.env` の設定が `config.yml` より優先されます。`SECRETS_KEYS` を紛失すると保存済みの認証情報を復号できなくなるため、必ず安全に保管してください。

<span id="upgrade-stop-uninstall"></span>

アップグレードするには、ワンコマンドインストールをもう一度実行します。既存の設定は保持され、イメージが更新される前に `data/` が自動で `backups/` へバックアップされます。

```bash
# 停止と再起動
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# データを残してアンインストール（--purge を付けるとデータも完全削除）
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## よくあるトラブルシューティング

| 現象 | 確認・対処方法 |
| --- | --- |
| 依存ツールの不足でインストールが中断する | ターミナルの案内に従って不足ツールをインストールし、スクリプトを再実行してください。 |
| ランタイムでサインイン済みのコーディングツールが検出されない | 先にターミナルで対象ツールにサインインしてください。Claude Code でシェルの設定ファイルに `ANTHROPIC_*` 変数を書いている場合は `~/.claude/settings.json` の `env` へ移し、「エージェント管理 › ランタイム」で再検出を実行します。 |
| イメージの取得がタイムアウトする | Docker のプロキシ設定やネットワーク接続を確認するか、`--mirror` でミラーレジストリを指定してください。 |
| コンテナーが再起動を繰り返す | `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` を実行し、設定ミスやポート競合を確認してください。 |
| ログインページが開けない | URL に `/main/` が含まれていること、およびローカルのポート `13000` が他のプロセスに使用されていないことを確認してください。 |

最初のタスクを体験したら、続けて[マイセッション](../join/runner-agent.md)や[要件を起票する](../use/raise-a-request.md)をご覧ください。本格運用を始める際は、[本番環境へのデプロイ](install.md)へ進みます。
