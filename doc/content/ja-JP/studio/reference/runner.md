---
title: nocobase-runner コマンドリファレンス
metaDescription: nocobase-runner のインストールとバックグラウンドサービス管理、ツール・モデル検出、環境変数とディスクポリシー設定、ログ確認、アップグレードとアンインストールを解説します。
---

`nocobase-runner` はランタイムマシン上で稼働するランナーデーモンです。Studio から配信されるタスクやセッションを受信し、マシン上のコーディングツールを実行して、進捗とログをサーバーへリアルタイムに送り返します。プロジェクトやタスクの操作には [nb-studio コマンドリファレンス](cli.md)を、ランナー自体の保守には本ページのコマンドを使用します。

ランナーマシン上でコマンドを実行する際は、必ず**ランナーサービスを実行している同一の OS ユーザー**で実行してください。ログを継続ストリーム出力するコマンドを除き、すべてのコマンドで `--json` による構造化出力に対応しており、`nocobase-runner <サブコマンド> --help` で全オプションを確認できます。

## インストールとサービス管理

### 登録と複数 Studio への接続

初回の導入は、Studio の「エージェント管理 › ランタイム」で「ランタイムを追加」をクリックして生成されるワンライナーのインストールコマンドを使う方法を推奨します。手順は[ランタイム](../configure/runtimes.md)を参照してください。チーム専用の独立ランナーには最低 **16 vCPU / 32 GB メモリ / 200 GB 以上のディスク**を推奨します（ローカル試用は **並列数 2 / メモリ 8 GB** から開始できます。詳細は[ハードウェアとキャパシティ計画](../setup/hardware.md)を参照）。ランナーは実行 OS ユーザーの権限でコーディングツールを呼び出すため、独立した VM または隔離されたコンテナ上で稼働させてください。

既存のランナーを別の Studio インスタンスにも接続する場合や、認証情報を失効させた後に再登録する場合は、新しく発行したワンタイム登録トークンで登録します。

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| オプション | 説明 |
| --- | --- |
| `--server` | Studio のアクセス URL（通常 `/main` を含むアプリケーションパス） |
| `--token` | Studio の「ランタイムを追加」から取得したワンタイム登録トークン |
| `--name` | ランナーの表示名（既定はマシンのホスト名） |
| `--force` | 同一 Studio に対する既存の有効な登録を強制上書き（失効済みの登録では不要） |

1 台のランナーを複数の Studio インスタンスへ同時登録することも可能です。並列数や利用許可ツールのホワイトリストは、各 Studio のランタイム画面で個別に設定します。ランナーがすでに稼働している状態で新しい登録を追加した場合は、一度停止して再起動することで新しい接続が読み込まれます。

### フォアグラウンド / バックグラウンド起動とシステムサービス

手動での起動・停止および状態確認コマンドは以下のとおりです。

```bash
nocobase-runner start               # バックグラウンド起動（--foreground を付けると現在のターミナルで実行）
nocobase-runner status              # プロセス状態、接続先 Studio、並列数設定、実行履歴を確認
nocobase-runner stop --timeout 60   # グレースフル停止（既定タイムアウト 30 秒。Studio へ再ディスパッチを通知）
```

本番環境では、OS のユーザーサービスとして常駐させることを推奨します（macOS は `launchd`、Linux は `systemd` ユーザーサービス。Windows は WSL Ubuntu 上で Linux コマンドを実行してください）。

```bash
nocobase-runner service install --dry-run   # サービス登録内容をプレビュー
nocobase-runner service install             # バックグラウンドのユーザーサービスを登録して起動
nocobase-runner service uninstall           # サービスを停止して定義を削除（バイナリとデータは保持）
```

`--label` でサービス名を指定できます。バックグラウンドサービスは、インストール実行時のターミナルの `PATH`、プロキシ設定、CA 証明書、および `--pass-env` で渡した環境変数をそのまま固定保持します。ターミナルの `PATH` やプロキシを変更した場合や、「ターミナルではツールが見つかるのにバックグラウンドサービスからは見つからない」という現象が出た場合は、正常に動作するターミナルから `nocobase-runner service install` を再実行して設定を更新してください。

## ツール検出とステータス

ランナー自体は Claude Code や Codex などのコーディングツールのインストールやサインインを代行しません。ツールが認識されない、またはモデルが表示されない場合は、サービス実行用の OS ユーザーで次の順に確認します。

1. ターミナルで `nocobase-runner status` を実行し、対象の Studio 接続がオンラインであること、検出されたツール、並列数クォータを確認します。
2. コーディングツールおよび対応する Git プラットフォーム CLI（`gh`、`glab`、`gt`、`gitee`）が、そのユーザーの `PATH` から実行可能かつサインイン済みであることを確認します。
3. ツールのパスやプロキシ設定を変更した場合は、`nocobase-runner service install` を再実行してステータスを再確認します。

### 同梱ツールチェーンとシステムツールチェーンの切り替え

ランナーは既定で同梱の Node.js と pnpm をエージェントへ提供します。マシン側の `PATH` にインストールされたシステム版を使いたい場合は、次のように切り替えます。

```bash
nocobase-runner config set agent-tools system   # ホストの PATH にある Node.js / pnpm を使用
nocobase-runner config set agent-tools runner   # ランナー同梱バージョンに戻す
```

変更はそれ以降に開始される新しいタスクから適用されます。

### 報告するモデル一覧の調整

利用可能なモデルは通常、各コーディングツールから自動検出されます。Studio へ報告するモデル一覧を手動で追加・削除したい場合は、以下のコマンドを使用します（`codex` の部分は実際のツール名に置き換えてください）。

| コマンド | 用途 |
| --- | --- |
| `nocobase-runner config models codex show` | 現在の手動設定と組み込みフォールバック一覧を表示 |
| `nocobase-runner config models codex add '<model-id>'` | 報告一覧にモデル ID を手動追加 |
| `nocobase-runner config models codex remove '<model-id>'` | 報告一覧から指定モデルを削除 |
| `nocobase-runner config models codex reset` | 対象ツールの手動調整をすべてリセット |

変更内容は次回のハートビートで Studio へ同期されます。手動追加は報告リストの表示のみに影響するため、実際の呼び出しには対象コーディングツールのアカウントがそのモデルへのアクセス権を持っている必要があります。

<span id="env-and-policy"></span>
<span id="environment-variables"></span>

## 環境変数とポリシー

### タスク用のローカル変数を設定する

機密情報やマシン固有の変数をランナーのローカルに保存し、その変数を要求するタスク実行時のみ渡すことができます。変数の値はランナー内に留まり、Studio サーバーには変数名のみが共有されます（`env list` でも平文の値は表示されません）。

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

`--server` を省略すると、そのマシンに登録されているすべての Studio 接続へ適用されます。機密値はシェル履歴に残らないよう、標準入力から渡すことを推奨します。

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

現在のターミナルに設定されている環境変数をサービスへ引き継ぎたい場合は、`start` または `service install` 実行時に `--pass-env NAME` を必要な数だけ指定します。

### ランナーディレクトリの環境変数

| 環境変数 | 説明 |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | ランナーの状態、登録情報、キャッシュ、ログの保存先（既定は `~/.nocobase-runner`） |
| `NOCOBASE_RUNNER_WORK_ROOT` | エージェントのチェックアウトおよび作業ディレクトリのルート（既定は `~/.nocobase-runner-work`、`NOCOBASE_RUNNER_HOME` を変更した場合は `<HOME>-work`） |

状態ディレクトリと作業ディレクトリは重複させてはいけません。`service install` およびその後のすべての保守コマンドでは、同一のディレクトリ環境変数を維持してください。

### ディスクしきい値と依存関係の自動クリーンアップポリシー

`nocobase-runner config set <key> <value>` により、ローカルのディスク保護と再生成可能な依存ディレクトリの自動クリーンアップを設定できます（再起動不要で即座に反映されます）。

| 設定キー | 既定値 | 説明 |
| --- | --- | --- |
| `min-free-disk` | `5G` | 確保すべき最小空きディスク容量（`20G`、`10%`、`off` を指定可能）。クリーンアップ後も下回る場合は新規タスクの受け入れを一時停止します |
| `artifact-ttl` | `24h` | 作業ディレクトリがこの期間アイドル状態になった後、再生成可能な依存関係やビルドディレクトリを削除（`30m`、`2d`、`off` を指定可能） |
| `artifact-patterns` | `node_modules,.next,.turbo` | 定期クリーンアップの対象ディレクトリ名（カンマ区切り）。`default` を指定すると既定値に戻ります |

Studio 画面側でランタイムのリソースしきい値を設定した場合（[ランタイムチューニング](../configure/runtime-tuning.md)を参照）、Studio 側のディスクしきい値設定がローカルの `min-free-disk` より優先されます。Studio 側で「既定に戻す」をクリックすると、再びローカル設定が有効になります。

## ログとディスクのクリーンアップ

### ローカル実行ログを確認する

ランナーのメインログは既定で `~/.nocobase-runner/logs/runner.log` に出力されます。以下のコマンドでリアルタイムに確認できます。

| コマンド | 用途 |
| --- | --- |
| `nocobase-runner logs` | ランナーログの末尾 100 行を表示 |
| `nocobase-runner logs --lines 200` | 指定した行数を表示 |
| `nocobase-runner logs --follow` | 最新のログ出力をリアルタイムに追跡 |
| `nocobase-runner logs --run '<run-id>'` | 単一タスク実行の完全なログを表示（`run-id` は `status` で確認可能） |

Studio サーバー側のログと突き合わせて障害を切り分けたい場合は、Studio の管理画面から自動マスク済みの診断パッケージをエクスポートする方法を推奨します。詳細は[診断ログ](../admin/logs.md)を参照してください。

### 古い作業ディレクトリを手動で削除する

ディスク残量が逼迫したときや過去の作業ディレクトリを回収したいときは、必ず先にプレビューしてから削除を実行してください。

```bash
nocobase-runner gc                    # 全作業ディレクトリと削除候補をプレビュー
nocobase-runner gc --ended --apply    # Studio が完了と判定した作業ディレクトリを削除
```

このほか `--older-than 14d`（アイドル経過時間）や `--subject '<task-key>'`（タスク番号）による絞り込みも可能です。複数条件を同時に指定した場合はすべてを満たすディレクトリが対象になります。

> [!WARNING] 手動クリーンアップは作業ディレクトリを直接削除します
> 完了済みワークのディレクトリは、未コミットのファイルや未プッシュのコミットが残っていても削除されます。その他のディレクトリに未プッシュの変更がある場合は `--force` を付けない限り削除されません。現在実行中のディレクトリは削除対象外です。`--apply` を実行する前にプレビュー結果を確認し、残したいコードは必ずプッシュしておいてください。

## アップグレードとアンインストール

### ランナーをアップグレードする

インストールスクリプトで導入したランナーは既定で自動更新が有効になっており、タスクの合間に接続先 Studio サーバーと一致するバージョンへ自動更新されます。

```bash
nocobase-runner update --check        # Studio 側に新しいバージョンがあるか確認
nocobase-runner update                # 即座に更新して再起動（複数 Studio 接続時は --server で取得元を指定）
nocobase-runner update --auto off     # 自動更新を無効化（--auto on で再有効化、再起動後に反映）
```

手動で `update` を実行するとランナープロセスが再起動され、実行中のタスクが中断される場合があります。可能な限りアイドル時間帯に実行してください。

### 接続解除とアンインストール

特定の Studio インスタンスとの接続のみを解除する場合は、次のコマンドを実行します。

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` はローカルの認証情報のみを削除し、Studio 画面側のランタイムレコードは削除しません。不要になったランタイムは Studio 側でも失効・削除してください。他の Studio インスタンスへの接続が残っている場合は、解除後に `nocobase-runner start` でサービスを再開します。

ランナー全体をアンインストールする際は、事前に `--dry-run` で削除対象を確認することを推奨します。

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # サービスを停止してバイナリを削除（登録情報・ログ・作業ディレクトリは保持）
nocobase-runner uninstall --purge     # 設定、キャッシュ、ログ、全エージェント作業ディレクトリも一括削除
```
