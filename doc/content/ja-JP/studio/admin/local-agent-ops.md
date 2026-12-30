---
title: ローカルのエージェントで Studio を運用する
metaDescription: 管理者の手元の PC から NocoBase Studio とすべてのランタイムサーバーへ同時に接続し、新規構築・フリート点検・ログ調査・パラメータ調整・障害の一次対応をローカルの Coding Agent に一元化します。
---

チームで NocoBase Studio の運用が軌道に乗り、プロジェクトやランタイム（Runner ホスト）が増えてくると、管理者には次の 3 つの運用課題が立ちはだかります。

- タスクが停滞・失敗した際に、キュー待機なのか、モデルのレート制限なのか、コードチェックのエラーなのか、あるいは Runner ホスト側の OOM やリソース逼迫なのかが一目で判別しにくい。
- 複数台のランタイムが並行稼働していると、オンライン状態・同時実行負荷・ディスク残量・ツールのサインイン状態・エラーログを横断して確認する手間が大きい。
- 新規 Runner ホストの構築、作業ディレクトリの整理、OS パラメータの調整を行うたびに Studio の画面と複数の SSH ターミナルを行き来する必要があり、時間もかかり設定漏れも起きやすい。

もっとも確実で負担の少ない運用方法は、運用コマンドを丸暗記することではなく、普段使っている手元の PC から **NocoBase Studio とすべてのランタイムサーバーへ同時に接続** し、新規構築・定期点検・ログ調査・システムチューニング・障害時の応急処置をローカルの Coding Agent（Claude Code、Codex、OpenCode など）に任せることです。

なお、一般のメンバーがローカルのターミナルから自分のタスク確認・要件起票・進捗追跡を行いたい場合は、[ローカルの Coding Agent から Studio を使う](../join/local-agent.md)を参照してください。

## 3 ステップでローカル運用コンソールを整える

次の 3 ステップだけで、新機材の立ち上げから日常の障害切り分けまで、運用作業の大半をローカルの Coding Agent に委任できます。

1. **NocoBase Studio に接続する**：Studio 画面右上のアバターメニューから「エージェントで Studio を使う」を開き、表示されたセットアップ手順をローカルの Coding Agent へ送信します。バージョン整合の取れた `nb-studio` CLI の導入、ブラウザーでの認証、公式 `nb-studio-cli` スキルのインストールまで自動で完了します。
2. **すべてのランタイムサーバーへ SSH 接続する**：各ランタイムサーバー（初期化前の新規ホストも含む）の SSH アドレス・ユーザー名・ポート・秘密鍵パスをローカルのエージェントへ渡し、`~/.ssh/config` に Studio のランタイム名と同じ短いエイリアス（`runner-1`、`runner-2`、`runner-3` など）で整理させてパスワードなしの疎通を確認します。
3. **ローカルのエージェントへ点検や構築を依頼する**：疎通できたら、このページと[ランタイムのチューニング](../configure/runtime-tuning.md)をローカルのエージェントへ渡し、まずは読み取り専用の全体点検や新規ホストの構築を任せます。

```prompt
Studio への接続は完了しました。https://docs.nocobase.com/ja-JP/studio/admin/local-agent-ops/ を読み、ランタイムサーバーへの SSH 接続を整えて初回ヘルスチェックを実行してください。
1. 次の情報をもとに ~/.ssh/config を整理し（Studio のランタイム名と一致する runner-1、runner-2、runner-3 などのエイリアスを使用）、各ホストへパスワードなしで SSH 接続できることを確認する：<サーバーアドレス・ユーザー名・秘密鍵パスを記入>。
2. 未初期化の新規ホストが含まれている場合は、あとで私が渡すランタイム導入コマンドとツール一覧を使って、リモートでインストール・サインイン案内・登録まで進める。
3. 全ホストへ疎通できたら、フリート全体を読み取り専用で点検し、各ランタイムのオンライン状態、同時実行負荷、システムリソース、ツールの認証状態、直近のエラーログを一覧でまとめる。
注意：最初は必ず読み取り専用で調査してください。パッケージのインストール、サービス再起動、データ削除、システム設定変更を行う前には、必ず実行計画を提示して私の確認を取ってください。
```

## Studio と Runner ホストを同時に接続する仕組み

ローカルの Coding Agent が症状から根本原因の特定・修復支援まで一気に進められるのは、同じ会話コンテキストの中で Studio サーバーと各ランタイムサーバーの両方へアクセスできるためです。

::figure studio-local-ops-console | ローカルの Coding Agent が nb-studio CLI で Studio サーバーへ、SSH で全ランタイムサーバーへ直接接続する構成

| 接続先 | 接続手段 | できること |
| --- | --- | --- |
| Studio サーバー | `nb-studio` CLI ＋ 公式 `nb-studio-cli` スキル | タスク進捗、コーディネーターエージェントと各実行エージェントの分担、各ランタイムのオンライン状態・空きスロット・ツール認証・ディスク残量の照会、統合診断ログのエクスポート、クォータ／モデル利用不可フラグの解除、不具合タスクの起票、コメント投稿 |
| ランタイムサーバー | 標準化した `~/.ssh/config` によるパスワードなし SSH（社内ネットワークは VPN・Tailscale・WireGuard 経由） | 各 Runner ホストのデーモンログ、実行ごとの詳細ログ、`journalctl` のメモリピークやカーネル OOM 記録、リアルタイムのプロセスツリーや作業ディレクトリの確認。承認後の OS チューニング適用、残留プロセスの停止、ディスク清掃 |

## Studio への接続

作業前に、手元の PC に **Node.js 24+**、**npm**、および 1 つ以上のローカル Coding Agent がインストールされていることを確認してください。

1. Studio にログインし、右上のアバターメニューから「エージェントで Studio を使う」を選択します。
2. 画面に表示されたワンラインのセットアップ指示をコピーし、ローカルの Coding Agent に貼り付けて送信します。
3. エージェントが現在の Studio からバージョン一致の `nb-studio` CLI をダウンロードし、ブラウザーの認証画面を開きます。確認コードを照合して承認すると、エージェントが自動で `whoami` を実行して本人確認を行い、`nb-studio-cli` スキルをインストールします。

![Studio が生成したセットアップ指示をコピーし、ローカルの Coding Agent へ渡す画面](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

- **認証情報の安全な保管**：ログイン認証情報は平文ファイルではなく OS のキーチェーンに保存され、CLI は現在ログイン中のアカウント権限を厳格に継承します。
- **動的なコマンド検出**：`nb-studio` のコマンド群はサーバーのバージョンや自分の権限に応じて動的に提供されます。スキル導入後は、エージェントが `nb-studio --help` や `nb-studio docs <command>` で仕様を確認しつつ、`--json` で構造化出力を読み取ります。
- **複数環境の切り替えと更新**：検証環境と本番環境など複数の Studio インスタンスを併用している場合は、`profile` を切り替えるか `--profile` で明示指定できます。Studio 本体をアップグレードした後は `nb-studio update` で CLI とスキルを同期してください。

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### 運用でよく使う `nb-studio` コマンド早見表

これらを手打ちする必要はありませんが、何ができるかを知っておくとエージェントへ的確に指示できます（全コマンドの仕様は [nb-studio CLI リファレンス](../reference/cli.md)を参照してください）。

| 運用目的 | 対応コマンド |
| --- | --- |
| 現在のアカウントと付与済み／不足権限を確認する | `nb-studio whoami --json`、`nb-studio whoami --missing` |
| 全ランタイムの状態・スロット・ツール認証・ディスク残量を一覧表示する | `nb-studio runtime list --json` |
| 指定ランタイムの直近の実行履歴を確認する | `nb-studio runtime runs <runtime-id> --json` |
| 指定ランタイムが実行中の作業と作業ディレクトリの容量を確認する | `nb-studio runtime work <runtime-id>`、`nb-studio runtime workspaces <runtime-id>` |
| エージェントの分担とコーディネーターエージェントの設定を確認する | `nb-studio agent list --json`、`nb-studio project-manager get --json` |
| 制限が回復したクォータやモデル利用不可フラグを解除する | `nb-studio runtime quota clear ...`、`nb-studio runtime model clear ...` |
| Studio と指定 Runner の診断ログアーカイブをエクスポートする | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| 診断アーカイブを単一タイムラインの JSONL に統合する | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

## Runner ホストへの直接 SSH 接続を設定する

Studio 上のステータス表示だけでは、カーネルの OOM Kill、スレッド上限による `EAGAIN` エラー、残留開発プロセスによるメモリ占有、ディレクトリ権限エラーといった OS レベルの異常は見えません。パスワードなし SSH を用意しておけば、ローカルのエージェントが Studio のログから該当ホストへそのまま降りて原因を追えます。

SSH を設定する際は、次の 3 つのルールを守ってください。

- **短いエイリアスを Studio と統一する**：`~/.ssh/config` のホスト名を Studio の「エージェント管理 › ランタイム」と完全一致させておきます（`runner-1`、`runner-2`、`runner-3` など）。アラートに出たホスト名を見て、IP を調べることなく即座に接続できます。
- **専用の秘密鍵とキープアライブを使う**：専用の `ed25519` 鍵、`IdentitiesOnly yes`、`ServerAliveInterval 30` を設定し、点検中のセッション切断を防ぎます。
- **社内ネットワークはプライベート経由にする**：オフィスや社内ネットワーク上の Runner ホストには企業 VPN、Tailscale、または WireGuard 経由で接続し、SSH ポートを直接インターネットへ公開しないでください。

`~/.ssh/config` の設定例：

```text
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

Host runner-3
    HostName <runner-3-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## 4 層のログによる原因特定

Studio と Runner ホストのログを 4 つの層に分けて整理しておくと、人による調査でもエージェントによる検索でも、該当ファイルへ素早くたどり着けます。

| 層 | 取得方法・ログパス | 主な調査用途 |
| --- | --- | --- |
| L1 統合タイムラインログ | `nb-studio logs export` ＋ `nb-studio logs timeline` | Studio サーバーと指定 Runner のログを時系列の JSONL に統合し、1 つのリクエストやタスク引き継ぎをホスト横断で追跡（詳細は[診断ログ](logs.md)を参照） |
| L2 Runner デーモンログ | リモートの `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log`（または `nocobase-runner logs`） | ハートビート失敗、ジョブ取得タイムアウト、ワーカーの終了コード、定期 GC・キャッシュ清掃の確認 |
| L3 実行ごとの詳細ログ | リモートの `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | リポジトリのチェックアウト、ブランチやサブモジュール、ツール認証情報の注入、個別エージェントプロセスのエラー確認 |
| L4 OS・カーネルログ | リモートの `journalctl --user -u nocobase-runner`、`dmesg` | cgroup のメモリ・Swap ピーク、カーネル OOM Killer による強制終了記録、サービスの終了コードと再起動回数 |

<span id="common-operations"></span>

## よくある運用シナリオ

Studio と各 Runner ホストへの SSH 接続が整ったら、次の 6 つの定常・障害対応タスクをすべて自然言語でローカルの Coding Agent に依頼できます。

### 新規共有ランタイムの一括立ち上げ

```prompt
新しいサーバー runner-3 を NocoBase Studio の共有ランタイムとして構成してください。
1. runner-3 の実行ユーザー向けに、チームで使うコーディングツール（<例：Claude Code、Codex、OpenCode、Antigravity CLI>）をインストールし、すべてバックグラウンドサービスの PATH に通っていることを確認する。
2. 各ツールのサインインまたは認証情報の設定を順に進める。ブラウザー承認やワンタイムコード入力が必要な箇所では、URL と手順を私に案内してください。
3. 次の導入コマンドで nocobase-runner のインストール・登録・バックグラウンドサービス起動を行う：<Studio の「エージェント管理 › ランタイム › ランタイムを追加」で生成したコマンドを貼り付け>。
4. https://docs.nocobase.com/ja-JP/studio/configure/runtime-tuning/ に従って OS と systemd のチューニングを実施する（まず変更一覧を提示して私の承認を取ってください）。最後に nb-studio runtime list でオンライン化と全ツールのサインイン完了を確認する。
```

### フリート全体のヘルスチェック

```prompt
nb-studio と SSH の両方を使って、稼働中の共有ランタイム（runner-1、runner-2、runner-3）を一斉点検してください。
1. Studio 側：オンライン状態、同時実行スロット数と稼働中タスク数、ツールの有効化・サインイン状態、ディスク残量。
2. ホスト側：CPU 負荷、メモリおよび Swap / ZRAM 使用状況、ディスク使用率、直近 24 時間の OOM またはサービス再起動履歴。
3. 設定の一貫性：systemd のメモリ制限、OOMPolicy、スレッド上限、TasksMax、NODE_OPTIONS が全ホストで一致しているか。
結果を表形式でまとめ、異常や設定ドリフトを強調表示してください。読み取り専用で実行し、本番設定は変更しないでください。
```

### 停滞・失敗したタスクの原因調査

```prompt
タスク PM-123 が長時間進捗していません。本番状態を変更せず、読み取り専用で原因を調査してください。
1. nb-studio でタスク詳細・コメント・直近の実行履歴を確認し、どのランタイムで実行されたかを特定する。
2. 必要に応じて該当ランタイムの本日の診断ログをエクスポートし、logs timeline で絞り込む。
3. 該当ランタイムへ SSH 接続し、その実行の詳細ログ・作業ディレクトリの状態・稼働中のプロセスツリーを確認する。
根本原因がコードチェック、モデルのレート制限、ホストのリソース異常のいずれかを特定し、推奨対応を教えてください。
```

### ランタイムチューニングの一括展開

[ランタイムのチューニング](../configure/runtime-tuning.md)と組み合わせて、標準パラメータを複数ホストへ一括で揃えられます。

```prompt
https://docs.nocobase.com/ja-JP/studio/configure/runtime-tuning/ の標準設定と照らし合わせ、runner-1、runner-2、runner-3 で不足している OS または systemd のチューニング項目を確認してください。
まずホストごとの差分と書き込み予定のファイル内容を提示し、私の確認後に順次適用・サービスリロード・各パラメータの反映確認まで行ってください。
```

### 障害時の迅速な一次対応

- **ディスク逼迫アラート**：エージェントに `nb-studio runtime workspaces <id>` で大容量ディレクトリや未プッシュの作業ディレクトリを洗い出させたうえで、対象ホストで `nocobase-runner gc` による削除プレビューを確認し、承認後に `nocobase-runner gc --ended --apply` を実行します。
- **残留テスト／開発プロセスによるメモリ占有**：エージェントに SSH で終了済み作業ディレクトリに紐づく `vite`・`tsx`・テストランナーなどの残留プロセスを特定させ、同じホストで動いている他のタスクを止めずに該当プロセスツリーだけを安全に停止します。
- **クォータ／モデル停止状態の復帰**：対象ホストでコーディングツールのログイン状態や利用枠が回復したことを確認したら、エージェントに `nb-studio runtime quota clear` や `nb-studio runtime model clear` を実行させ、即座にスケジューリングを再開します。

### 調査で見つかった不具合をその場で起票する

調査の過程でプロジェクトのコード、ビルドスクリプト、プラットフォーム設定の不具合が見つかった場合、ブラウザーへ戻って手入力する必要はありません。同じ会話からそのまま起票して修正サイクルに乗せられます。

```prompt
先ほど特定したエラーログと再現手順から機密情報をマスクして整理し、nb-studio を使って該当プロジェクトに不具合タスクを起票してください（まずは計画待ちのままにして、すぐには開始しないでください）。
```

## セキュリティと運用の規律

フリートの照会や変更をローカルの Coding Agent に委ねる際は、常に次の 4 つのルールを徹底してください。

1. **読み取りを先に、変更は必ず承認制に**：ステータス確認、ログのエクスポート、原因分析はそのまま実行して構いません。一方、`nocobase-runner.service` の再起動（稼働中タスクを中断します）、`gc --apply`、`/etc/sysctl.d` の編集、同時実行数の変更、認証情報の失効といった変更操作は、必ず事前にプレビューを出力させて人の承認を得てから実行してください。
2. **機密情報のマスキング**：Runner ホストの環境変数や設定ファイルにはモデルの認証トークンや API キーが含まれることがあります。構成をまとめたり Studio へタスクを起票したりする際は、トークン・シークレット・パスワード・社内プライベートアドレスを必ずマスクするよう明示してください。
3. **操作前にプロファイルを確認する**：検証用と本番用の複数 Studio インスタンスを 1 台の PC から操作する場合は、コマンド実行前に `nb-studio whoami` を確認するか `--profile` を明示指定する習慣をつけ、検証操作の本番誤爆を防いでください。
4. **個人認証情報を共有ホストへ持ち込まない**：ローカルの `nb-studio` は管理者の個人アカウント権限を保持しています。管理された個人 PC 内に限定して利用し、共有ランタイムホストへコピーしないでください。

ローカル運用コンソールの準備ができたら、次は[最初のプロジェクトを準備する](../setup/new-project.md)へ進んでチーム向けの初期セットアップを完了させるか、[ランタイムのチューニング](../configure/runtime-tuning.md)で本番 Runner ホストの堅牢化と複数ツールの同居構成を進めてください。
