---
title: ローカルのエージェントで Studio を運用する
metaDescription: 普段使っている PC を NocoBase Studio とすべてのランタイムマシンに接続し、ローカルのコーディングエージェントから新規マシンの構築、ログ調査、定期点検、障害対応を一元化します。
---

複数のランタイム（Runner）を並行して運用するようになると、Studio のブラウザー画面と何枚もの SSH ターミナルを行き来するだけで調査に時間がかかります。もっとも手間が少ない方法は、普段の作業用 PC を **NocoBase Studio** と**すべてのランタイムマシン**の両方につなぎ、新規マシンの構築から日常のヘルスチェック、ログ調査、設定変更までをローカルのコーディングエージェント（Claude Code、Codex、Antigravity など）に任せることです。

## まずはここから：運用作業をローカルのエージェントに任せる

コマンドを暗記したり、サーバーごとに手作業でログを漁ったりする必要はありません。次の 3 ステップを順番に終えれば、そのままローカルのエージェントに運用を任せられます。

### Studio にローカルのコーディングエージェントを接続する

1. Studio 画面右上のアバターメニューから **Use Studio in your agent** を開きます（ローカル PC に Node.js 24 以降が必要です）。
2. 表示されたセットアップ手順をコピーして、そのままローカルのコーディングエージェントに渡します。
3. エージェントが接続先 Studio に一致するバージョンの `nb-studio` CLI をダウンロードし、サインインを開始します。ブラウザーでコードを確認して承認すると、アカウント確認と公式 `nb-studio-cli` スキルのインストールまで自動で完了します。詳しくは[ローカルのコーディングエージェントを使う](../studio/join/local-agent.md)を参照してください。

### すべてのランタイムマシンへ SSH で接続できるようにする

ランタイム用サーバー（これから構築する新規マシンも含む）のホスト名または IP、ユーザー名、ポート、秘密鍵のパスをローカルのエージェントに伝え、`~/.ssh/config` に整理してパスワードなしで SSH 接続できる状態にします。

各ホストの短縮エイリアスは **Studio の「ランタイム」画面の名前と一致させておく**（例：`runner-1`、`runner-2`、`runner-3`）のがポイントです。Studio のログにランタイム名が出たとき、エージェントが IP を聞き直さずそのまま `ssh` で中を調べられます。

### 点検や調査をエージェントに依頼する

Studio と全ランタイムへの接続が整ったら、このページと[Studio のランタイムを最適化しマルチエージェントで協業する](optimize-studio-runtimes.md)をローカルのエージェントに渡して、普段の言葉で依頼できます。

```prompt
nb-studio でサインインできているかと、runner-1・runner-2・runner-3 に SSH 接続できるかを確認してください。すべてつながったら、設定は変えずに読み取り専用でヘルスチェックを行い、Studio 側のオンライン状態、負荷、ディスク空き容量、ツールの認証状態、直近のエラーをまとめてください。
```

## 1 台の PC からつながる 2 つの経路

ローカルのコーディングエージェントが原因特定から修正まで一気にこなせるのは、同じ会話の中でコントロールプレーンと各マシンの実環境の両方を見られるためです。

| 経路 | 接続手段 | できること |
| --- | --- | --- |
| **コントロールプレーン（Studio 全体視点）** | `nb-studio` CLI ＋ `nb-studio-cli` スキル | タスク状況、コーディネーター設定、全ランタイムのオンライン状態・同時実行枠・ツール認証・ディスク残量の確認、診断ログの一括エクスポート、クォータ／モデル停止マークの解除、起票・コメント |
| **データプレーン（各ランタイムの OS 層）** | 公開鍵 SSH ＋ `~/.ssh/config` | runner デーモンログ、実行単位のログ、`journalctl` のメモリピークや OOM 記録、実行中プロセスツリーと作業ディレクトリの確認、承認後のツール導入・runner 登録・OS チューニング |

### `nb-studio` で Studio を確認・操作する

`nb-studio` の業務コマンドは接続先 Studio から動的に提供されます。サインイン情報は OS のキーチェーンに保存され、自分自身のアカウント権限の範囲で動作します。よく使う運用コマンドは次のとおりです（一覧は [nb-studio コマンド](../studio/reference/cli.md)を参照してください）。

| 目的 | コマンド |
| --- | --- |
| 現在のアカウントと権限を確認する | `nb-studio whoami --json`、`nb-studio whoami --missing` |
| 全ランタイムの状態・枠数・ツール認証・ディスクを確認する | `nb-studio runtime list --json` |
| 特定ランタイムの直近の実行履歴を確認する | `nb-studio runtime runs <runtime-id> --json` |
| 実行中の作業と作業ディレクトリの診断を見る | `nb-studio runtime work <runtime-id>`、`nb-studio runtime workspaces <runtime-id>` |
| オンラインのエージェントとコーディネーター設定を見る | `nb-studio agent list --json`、`nb-studio project-manager get --json` |
| 回復済みのクォータやモデル停止マークを解除する | `nb-studio runtime quota clear ...`、`nb-studio runtime model clear ...` |
| Studio とランタイムの診断ログをアーカイブ出力する | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| 診断アーカイブをローカルで時系列 JSONL に統合する | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

検証用と本番用など複数の Studio に接続している場合は、操作前にアクティブなプロファイルを確認するか `--profile` を明示してください。

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### SSH で各ランタイムの OS 層へ直接入る

`~/.ssh/config` では専用の秘密鍵とキープアライブを設定し、Studio 上のランタイム名と揃えたエイリアスを定義します。社内サーバーやプライベート環境上のランタイムには、SSH ポートをインターネットに直接公開せず、社内 VPN やプライベートオーバーレイネットワーク（Tailscale、WireGuard など）経由で接続してください。

```sshconfig
Host runner-1
    HostName <runner-1-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-2
    HostName <runner-2-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## 4 層のログをどこで見るか

障害調査では、症状に応じて次の 4 層のログを組み合わせて確認します（runner 側のコマンドは [nocobase-runner コマンド](../studio/reference/runner.md)も参照してください）。

| 層 | 保存場所または取得コマンド | 主な調査用途 |
| --- | --- | --- |
| **横断タイムラインログ** | `nb-studio logs export` ＋ `nb-studio logs timeline` | Studio サーバーと指定ランタイムのログを統合し、リクエスト ID 単位で時系列を追う |
| **Runner デーモンログ** | リモートの `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log`（または `nocobase-runner logs`） | ハートビート遅延、ジョブ取得エラー、ワーカーの起動・終了コード、定期 GC と pnpm ストア整理 |
| **実行単位の詳細ログ** | リモートの `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | リポジトリのチェックアウト、ブランチやサブモジュール、資格情報ラッパー、コーディングツールのエラー |
| **システム／カーネルログ** | リモートの `journalctl --user -u nocobase-runner`、`dmesg` | cgroup のメモリ・スワップのピーク値、OOM killer の記録、サービス終了コードと再起動回数 |

## よく使う運用シナリオ

### 新しいランタイムを一から構築して Studio に接続する

新しい Linux マシンへ SSH 接続できるようになっていれば、チームで使うコーディングツールの導入、ログイン認証の案内、`nocobase-runner` の登録、OS チューニングまでまとめてローカルのエージェントに任せられます。Studio の「エージェント管理 › ランタイム › ランタイムを追加」からインストールコマンドをコピー（または `nb-studio` で登録トークンを発行）して渡してください。

```prompt
新しいサーバー runner-3 を Studio の共有ランタイムとしてセットアップしてください。チームで使うコーディングツールをインストールし、ブラウザー認証が必要な場面では URL と手順を案内してください。そのあと下のコマンドで nocobase-runner を登録・起動し、「Studio のランタイムを最適化しマルチエージェントで協業する」に沿ってチューニングして、オンラインと全ツールの認証完了まで確認してください。
```

### クラスター全体のヘルスチェック

Studio 側の状態と各マシンのリソース状況を 1 枚の表にまとめると、ディスク逼迫、新規 VM のスワップ設定漏れ、認証切れ、設定のばらつきをすぐに見つけられます。

```prompt
runner-1・runner-2・runner-3 のヘルスチェックをお願いします。Studio 側のオンライン状態、使用中の枠数、ツール認証と、各マシンの CPU 負荷、メモリ、Swap/ZRAM、ディスク使用率、過去 24 時間の OOM やサービス再起動を突き合わせて 1 つの表にしてください。
```

### 止まった・失敗したタスクの横断調査

画面とターミナルを行き来して実行 ID を探す代わりに、タスク番号をそのまま渡します。

```prompt
タスク APP-123 が進まなくなっている原因を調べてください。Studio で直近の実行がどのランタイムに割り当てられたかを確認し、診断ログと該当マシンの実行ログ・作業ディレクトリを突き合わせて、根本原因と対処案を教えてください。まだ変更は加えないでください。
```

### ランタイムのチューニング設定を一括適用する

[Studio のランタイムを最適化しマルチエージェントで協業する](optimize-studio-runtimes.md)をローカルのエージェントに渡し、まず差分だけを洗い出させてから確認のうえ一括反映します。

```prompt
「Studio のランタイムを最適化しマルチエージェントで協業する」の内容と照らし合わせて、runner-1・runner-2・runner-3 で不足している OS や systemd の設定を一覧にしてください。私が確認してから順に反映し、設定が有効になったことまで検証してください。
```

### ディスク逼迫・残留プロセス・クォータ停止からの迅速復旧

- **ディスク空き容量の低下**：`nb-studio runtime workspaces <id>` で大きなディレクトリや未プッシュ作業を確認したうえで、対象マシンで `nocobase-runner gc` のプレビューを確認し、問題なければ `nocobase-runner gc --ended --apply` を実行させます。
- **完了済みタスクの残留プロセス**：終了した作業ディレクトリに紐づく `vite`、`tsx`、ブラウザーテストなどの孤立プロセスを SSH で特定し、runner 全体を再起動せず該当プロセスツリーだけを終了させます。
- **クォータ／モデル停止の解除**：ランタイム側でツールの利用枠や認証が回復したら、`nb-studio runtime quota clear` や `nb-studio runtime model clear` で即座に割り当てを再開させます。

### 調査で見つかった不具合をそのまま起票して完了までつなぐ

ログ調査の過程でスクリプトや設定、プラットフォーム側の不具合が見つかった場合も、同じ会話からそのまま Studio にタスクを作成できます。

```prompt
先ほど特定したエラーログと再現条件からトークンや鍵・内部アドレスを除いて整理し、Studio の該当プロジェクトに不具合タスクを作成してください。Backlog のままにして、まだ開始しないでください。
```

## 安全と操作の境界

> [!WARNING] まず読み取り専用で調査し、変更前に必ず確認する
> `nocobase-runner.service` を再起動すると実行中のタスクが中断され、`nocobase-runner gc --apply` は完了済み作業ディレクトリを削除します。サービス再起動、カーネル設定の変更、一括クリーンアップ、認証情報の失効を行う前は、必ずエージェントに変更内容とコマンド一覧を出させ、承認してから実行してください。

- **機密情報のマスキングを徹底する**：ランタイムの環境変数や設定ファイルにはモデルのトークンや API キーが含まれることがあります。調査結果や起票内容には資格情報、パスワード、プライベートアドレスを残さないでください。
- **操作前にプロファイルを確認する**：複数の Studio を扱う場合は、`nb-studio whoami` で接続先を確認するか `--profile` を明示します。
- **個人の認証情報を共有ランタイムに置かない**：ローカルの `nb-studio` は自分のアカウント権限で動作します。管理された手元の PC だけで使い、共有ランタイムへコピーしないでください。

## 次のステップ

ローカル運用環境が整ったら、[Studio のランタイムを最適化しマルチエージェントで協業する](optimize-studio-runtimes.md)を読み、あるいはそのままローカルのエージェントに渡して、各ランタイムの並列性能・安定性・トークン効率を引き上げましょう。
