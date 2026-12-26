---
title: ランタイムのチューニング
metaDescription: 本番 Linux Runner ホストのハードウェア設計と同時実行スロット設計、systemd・cgroup メモリ保護・ZRAM・スレッド上限の設定、および 1 台のランタイムへの複数ツール同居構成を解説します。
---

チームの本番運用では、ランタイム（Runner ホスト）の設計とチューニングが並列スループット、タスクの安定性、ハードウェア効率をそのまま左右します。チューニングの要点は次の 2 つです。

1. **OS およびランナーサービス層のチューニング**：スレッド数、ファイル記述子、Node.js ヒープ上限を引き上げ、cgroup のメモリガードレールと `OOMPolicy=continue` を組み合わせることで、1 つのタスクのメモリ暴走が同じホスト上の他の正常タスクを巻き込む事態を防ぎます。
2. **1 台のランタイムに複数ツールを同居させる**：調整・開発・独立クロスレビューで使う 2 社以上のコーディングツールとモデルを同じホストに同居させ、1 つのタスクが最初から最後まで同じコードディレクトリ・依存パッケージ・ビルドキャッシュを再利用できるようにします。これにより複数ホスト間の環境再構築をなくし、待ち時間とリソースを大幅に節約できます。

このガイドは独立した Linux 仮想マシンまたはサーバー上の共有ランタイムを対象としています。基本的な接続と UI 操作は[ランタイム](runtimes.md)、CLI コマンドは [nocobase-runner コマンド](../reference/runner.md)を参照してください。

## ローカルのエージェントにチューニングを任せる

各ランタイムへ手動で SSH ログインして設定ファイルを書き換える必要はありません。先に[ローカルのエージェントで Studio を運用する](../admin/local-agent-ops.md)に沿ってローカル運用コンソール（Studio 接続＋各 Runner ホストへの SSH 疎通）を整えたら、このページの URL をローカルの Coding Agent に渡し、読み取り専用の現状確認 → 変更案の提示 → 承認後の適用と検証まで任せてください。

```prompt
https://docs.nocobase.com/ja-JP/studio/configure/runtime-tuning/ を読み、次のランタイム（<runner-1、runner-2>）を診断してチューニングしてください。
1. 各ホストを読み取り専用で点検する：CPU、メモリ、ディスク、Swap / ZRAM、sysctl（vm.swappiness、vm.page-cluster、kernel.threads-max）、systemd drop-in（MemoryHigh、MemoryMax、MemorySwapMax、OOMPolicy、LimitNPROC、TasksMax、NODE_OPTIONS）、linger の状態、min-free-disk 設定、および利用するコーディングツール（<ツール一覧を記入>）・Git プラットフォーム CLI・nocobase-runner の導入とサインイン状態。
2. 未導入または未サインインのツールや、Studio 未登録のホストがあれば、先に導入・サインイン・登録を進める。
3. ドキュメントの配比ルールに従ってホストごとの最適化計画と書き込み内容を提示する。私の確認後に設定を適用・サービスリロードし、systemctl --user show、swapon --show、nb-studio runtime list で反映を検証してください。
```

以下では、手動確認やエージェント実行の基準となる各パラメータの根拠と推奨値を解説します。

## ハードウェア仕様と同時実行スロット

### ホスト分離と基本スペック

- **Studio サーバーとの分離**：並列コンパイルやテスト負荷が Studio 本体の Web 応答性を損なわないよう、ランタイムは独立した Linux VM（Ubuntu 24.04 LTS 推奨）または専用ホストに配置してください。
- **物理ホストの細分化を避ける**：共有ランタイム 1 台で複数セッションの並列実行とローカルビルド・型チェック・E2E テストをさばきます。本番の独立ランタイムは **16 vCPU / 32 GB メモリ / 200 GB 以上ディスク** からスタートしてください（詳細は[ハードウェアと容量計画](../setup/hardware.md)を参照）。64 GB 以上のメモリを持つ物理ホストを分割する場合も、1 VM あたり最低 16 vCPU / 32 GB メモリを確保し、ハイパーバイザー用に 6–8 GB を残します。
- **ディスク選定**：本番環境は **300 GB SSD** で長期的に安定稼働します。共有ベアリポジトリキャッシュ、ハードリンクによる `.pnpm-store` の再利用、組み込みの自動 GC により、通常はそれ以上の大容量ディスクは不要です。なお、ローカル試用環境は引き続き同時実行数 2 / メモリ 8 GB を目安にします。

### 同時実行スロットの目安

「エージェント管理 › ランタイム」で設定する「最大同時実行数」（内部および CLI では `slots`）は、1 台のランタイムで同時に稼働できるエージェント実行インスタンスの上限です。調整・実装・レビュー・セッションの 1 ターンごとに 1 スロットを消費し、終了時に解放されます。全スロットが使用中の場合、新しいステップはキューで待機するか他の空きランタイムへ振り分けられます。

開発タスクはモデルの応答待ちとローカルのビルド・テストを交互に繰り返すため、同時セッション 1 件あたり約 4 GB メモリを目安に次の構成を参考にしてください。

| ホストスペック | 推奨ディスク | 推奨スロット数（`slots`） | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | 適した用途 |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 GB RAM | 200–300 GB SSD | 6–8（負荷を観測しながら 10–12 まで調整可） | `24G` | `26G` | `10G` | 標準的な本番共有ランタイム |
| 16–32 vCPU / 64 GB RAM | 300 GB SSD | 12–14 | `50G` | `56G` | `16G` | 高並列の共有ランタイム（または 32 GB VM × 2 台へ分割） |

設計上のポイント：

- OS、SSH、基本デーモン用に最低 **4–6 GB の物理メモリ** を確保し、`MemoryMax` を物理メモリ上限いっぱいに設定しないでください。また「利用可能な物理メモリ − `MemoryMax`」が Studio のメモリ過負荷一時停止下限（既定 2 GiB）を上回るようにし、同じホストでローカルデータベース（PostgreSQL など）や常駐サービスを動かす場合はその分の余力も加算します。
- 新規ホストは控えめな同時実行数から始め、実運用ピーク時の `journalctl` の `memory peak` と CPU 負荷を観測しながら段階的に引き上げてください。

## OS と systemd のチューニング

`nocobase-runner.service` は専用の非 root ユーザーで `systemd --user` として実行し、チューニング設定はすべて drop-in ディレクトリ（`~/.config/systemd/user/nocobase-runner.service.d/*.conf`）に分離して配置します。これにより、ランナーの自動更新や `nocobase-runner service install` の再実行時にも設定が上書きされません。

### Linger の有効化と自動復旧設定

対話ログインがない状態や再起動後でもバックグラウンドサービスが自動で起動し続けるようにします。

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# 期待される出力：State=active / Linger=yes
```

メインのユニットファイルでは次の主要な再起動設定を維持します。

```ini
[Unit]
Description=NocoBase runner
After=network-online.target
StartLimitIntervalSec=0

[Service]
Restart=always
RestartSec=60
StandardOutput=null
StandardError=journal
KillMode=mixed
```

- `StartLimitIntervalSec=0` と `Restart=always` により、一時的な障害で systemd の再起動回数上限に達してサービスが停止したままになるのを防ぎます。
- `KillMode=mixed` により、停止・再起動時にまずメインプロセスを安全に終了し、残った子プロセスツリーを確実に掃除します。
- `~/.nocobase-runner/settings.json` は `"autoUpdate": true` と `"agentTools": "runner"` のまま維持し、ランナー管理の Node・pnpm ツールチェーンを全ホストで統一することを推奨します。

### cgroup メモリガードレールと OOM 分離

複数タスクが並行して TypeScript コンパイル（`tsc`）、Vite ビルド、Playwright によるブラウザー E2E テストを実行すると、特定のタスクで急激なメモリスパイクやリークが発生することがあります。

- **cgroup 上限がない場合**：暴走プロセスがホストのメモリを食い尽くし、SSH ログインすら不能になって VM 全体が応答停止します。
- **`MemoryMax` のみ設定し `OOMPolicy=continue` を省いた場合**：systemd の既定は `OOMPolicy=stop` のため、cgroup OOM が発動した瞬間に `nocobase-runner.service` 全体が停止し、同ホスト上の健全な並列タスクまですべて巻き込まれます。

32 GB メモリ構成の例として、次の 2 つの drop-in ファイルを作成します（他のメモリ容量では上表の比率に合わせて調整してください）。

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`：

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`：

```ini
# OOM 発生時はカーネルが選んだ暴走プロセスのみを終了し、ランナーサービス全体は止めない
[Service]
OOMPolicy=continue
```

- `MemoryHigh` はソフト上限で、到達時に早めのメモリ回収とスロットリングを促します。
- `MemoryMax` はハード上限で、OS の応答性と SSH 接続性を確実に保護します。
- `OOMPolicy=continue` により、カーネルが暴走した子プロセスだけを回収し、ランナーデーモンや他の並列タスクはそのまま動作を続けられます。

### ZRAM とディスク Swap によるバッファ

TypeScript・Node.js・Vite の瞬間的なビルドメモリスパイクを滑らかに吸収するため、高優先度の ZRAM と低優先度のディスク Swapfile を組み合わせます。

1. **`zram-tools` を有効化する**（`/etc/default/zramswap`）：

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   物理メモリの 50% を `zstd` 圧縮メモリ Swap として最高優先度（`100`）で割り当てます。ビルドや JS ランタイムのメモリページは圧縮効率が高く、短期スパイクを低遅延かつディスク I/O なしで吸収できます。

2. **4–8 GB のディスク `/swapfile` を追加する**：優先度を低め（`10` や `-2` など）に設定し、極端なピーク時の安全弁として即座のハード OOM を防ぎます。
3. **スワップ傾向と先読みを調整する**（`/etc/sysctl.d/99-swappiness.conf`）：

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` でアクティブなワーキングセットを極力物理メモリ上に保ちつつ逼迫時のみ滑らかに退避させ、`vm.page-cluster = 0` で複数ページ先読みを無効化して ZRAM のランダムアクセス時の無駄な展開コストを抑えます。

> [!NOTE]
> 多くのクラウドイメージや軽量 VM テンプレートでは Swap が無効（`SWAP: 0B`）になっています。ZRAM や Swap がない状態では `MemorySwapMax` は機能しません。新規ホスト構築後は `swapon --show` を実行し、`zram0` と `/swapfile` の両方が有効になっていることを確認してください。

### スレッド・プロセス・ファイル監視上限

1 つの同時実行スロットの裏では、`nb-r-worker`、Coding Agent、`pnpm`、`tsx`、`vite`、複数の `esbuild` ワーカー、マルチスレッドの `tsc`、テストプロセスからなる大きなプロセス・スレッドツリーが動きます。28–32 GB の VM イメージの中には、Linux の既定 `kernel.threads-max` が約 `6800` 程度に算出され、systemd の既定 15% 換算による `TasksMax` が約 `1022` で頭打ちになるものがあり、並列実行時に `fork` や `pthread_create` が `EAGAIN` で失敗する原因になります。

カーネル上限と systemd drop-in の両方をまとめて引き上げてください（`systemctl --user set-property` で `TasksMax` を個別設定すると、VM クローンや drop-in 同期時に見落としやすいため避けてください）。

1. カーネル全体のスレッド上限を `/etc/sysctl.d/99-nocobase-runner-threads.conf` に記述し、`sudo sysctl --system` で反映します。

   ```ini
   kernel.threads-max = 65536
   ```

2. `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf` でプロセス数と cgroup タスク上限を引き上げます。

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

あわせて次の基本値も確認してください。

- `LimitNOFILE=1048576`：大規模リポジトリの並列ファイル I/O に対応。
- `vm.max_map_count=1048576`：データベースやランタイムの大容量メモリマップに対応。
- 1 台で複数の `vite` や `tsx watch` を同時起動することが多い場合は、`/etc/sysctl.d/` に `fs.inotify.max_user_instances = 1024` と `fs.inotify.max_user_watches = 524288` を追加します。

### Node.js ヒープメモリ上限

大規模な TypeScript monorepo のフルビルドや型チェックでは、Node.js 既定の約 4 GB ヒープ上限に達しやすいため、drop-in で統一的に引き上げます。

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`：

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

外側の cgroup `MemoryMax` と `OOMPolicy=continue` による保護があるため、重いビルド処理に十分なヒープを与えつつホスト全体の安定性を保てます。

### リロードと反映確認

すべての drop-in ファイルを作成したら、systemd をリロードしてランナーを再起動し、実効値を確認します。

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## 依存キャッシュとディスク清掃

`nocobase-runner` にはキャッシュ再利用と自動ガベージコレクション（GC）が組み込まれており、適切に設定しておけばディスク残量を長期的に安定維持できます。

- **共有依存ストア**（`.pnpm-store`）：`~/.nocobase-runner-work/.pnpm-store` に配置され、同一ホストの全タスクがハードリンクでパッケージを再利用するため、ディスク使用量とインストール時間を大幅に削減します。
- **共有ベアリポジトリキャッシュ**（`repos`）：`~/.nocobase-runner/repos` に配置され、チェックアウトや Git サブモジュール初期化時にローカルのオブジェクトストアを再利用することで、リモートからの全履歴再取得を防ぎます。
- **定期自動 GC**：
  - タスク終了後、対応する `.task` および `.manager.task` ディレクトリを自動削除し、共有 `.pnpm-store` に `prune` を実行します。
  - `artifact-ttl`（既定 `24h`）を超えてアイドル状態の作業ディレクトリからは `node_modules`、`.next`、`.turbo` など再生成可能なディレクトリだけを自動削除し、ソースコード本体は保持します。
  - 未プッシュの変更が残っているディレクトリは自動で清掃対象から除外されるため、作業成果が誤って消えることはありません。
  - SSD 容量に合わせて `nocobase-runner config set min-free-disk 15G` のように最小確保容量を設定し、Studio 側の[過負荷時の自動一時停止](runtimes.md#resource-overload)と連動させてディスク枯渇を防いでください。

<span id="multi-tool-same-host"></span>

## 1 台のランタイムに複数ツールを同居させる

OS チューニングがホストの安定性と並列限界を支えるのに対し、日々の実行スピードを左右するのは **2 社以上のコーディングツールとモデルを同じランタイムに同居させる構成** です。調整・設計・実装・独立クロスレビューをすべて同じホスト上の同じ作業環境で完結させることで、チェックアウト済みのコード、依存パッケージ、ビルド成果物をそのまま再利用でき、ホスト切替による待ち時間とディスク・計算リソースの浪費をなくせます。

### エージェント単位でホストを分割しない理由

ツールやモデルごとにサーバーを分けると（例：ホスト A はレビュー専用、ホスト B は実装専用）、標準ワークフロー（調整 → 設計 → 実装 → 独立クロスレビュー → 修正 → テスト検収）の中で 1 つのタスクが何度もホスト間を行き来することになります。

::figure studio-runtime-co-location | エージェント単位でホストを分割する構成（ホスト横断リレー）と、1 台のランタイムに複数ツールを同居させる構成（単一ホスト・単一ディレクトリ完結）の比較

| 比較観点 | エージェント単位でホスト分割（ホスト横断リレー） | 1 台に複数ツールを同居（単一ディレクトリ完結） |
| --- | --- | --- |
| 実行速度 | ホストが変わるたびにコールドスタート（再チェックアウト、サブモジュール初期化、`pnpm install`、再ビルド）が発生し、1 往復ごとに数分の待ち時間が加算される | 環境初期化は初回 1 回のみ。後続のクロスレビュー・修正・テストが既存の依存とビルド成果物を即座に再利用 |
| ディスクとキャッシュ | 1 タスクが複数ホストに作業ディレクトリと `node_modules` を重複保持し、キャッシュヒット率が分散する | 1 タスク 1 作業ディレクトリで `.pnpm-store` の再利用効率が高く、終了時に単一ホストで綺麗に GC される |
| トークン消費 | ホスト移動とコンテキスト断絶により、エージェントがリポジトリ構造やビルドコマンドを繰り返し探索しがち | 工程別の役割分担とウォームセッションの再利用で、リポジトリ再読込の入力トークンを抑制 |
| 可用性 | 特定ロール専用ホストの停止や満杯でチーム全体のレビューや実装が詰まる | フリート内の全ランタイムが等価になり、どのノードでもクロスレビューまで一気通貫で完走可能 |

### 工程別の分担とクロスレビュー指針

商用・オープンソースのどのツールを組み合わせるかはチームの予算やコンプライアンス要件に応じて自由に選べます。重要なのは、[エージェントチームを設定する](agents.md)で工程ごとの役割を明確に定め、全ホストへ同じツール一式を導入しておくことです。

| 開発工程 | 重視する能力 | 分担の指針 |
| --- | --- | --- |
| タスク調整 | ワークフロー規約の厳守、レビュー指摘や CI 状態の正確な把握 | 安定性の高い主力モデルをコーディネーターエージェントに指定し、別ツール／別モデルを代替候補に設定 |
| 設計と難度の高い調査 | 高度な推論力、境界条件の網羅性 | 推論性能の高いモデルへ任せ、実装前に方針を固める |
| 通常の実装とリファクタリング | 安定したエンジニアリング実行力、長文脈処理とコストのバランス | 主力の実装エージェントへ任せる。UI 重視のタスクはフロントエンドの細部に強いモデルを指定 |
| 独立クロスレビューと検収 | 実装時の思い込みから切り離された第三者視点 | コードを書いたモデル自身にはレビューさせず、別ベンダーまたは別役割のモデルで同ホスト・同ディレクトリ上のコードをその場でレビュー |

構成例：

- **複数商用ツールの組み合わせ**：全ランタイムに Claude Code、Codex、Antigravity CLI を導入し、たとえば Codex に中大規模の実装と調整、Claude Code にフロントエンド実装と重要レビュー、Antigravity CLI にアーキテクチャ設計・難題調査・独立クロスレビューを割り当てます。
- **オープンソースまたはハイブリッド構成**：全ランタイムに OpenCode や DeepSeek Harness（オープンウェイトモデル接続）ともう 1 つの高推論ツールを同居させ、通常実装とテスト作成をオープンモデル、設計と同一ディレクトリ上のクロスレビューを別モデルが担います。

さらに次のセッション再利用ルールを徹底すると、トークン消費を一段と抑えられます。

- **同一実装者による連続修正**：同一 PR・ブランチ上でレビュー指摘や CI 失敗へ対応する際は、同じホスト・同じ作業ディレクトリでウォームセッションを再利用し、リポジトリの重複読み込みを避けます。
- **初回の独立レビューや新しい要件**：`--fresh-session` でクリーンなセッションから始め、コンテキスト肥大化や確証バイアスを防ぎます。
- **同一レビューサイクル内のブロッカー再確認**：差分（`old_sha..new_sha`）のみを対象に元のレビューセッションを再利用し、連続再利用は最大 2 回までにとどめます。

### 単一ホストでの複数ツール導入チェック

- **OS ユーザーと `PATH` の統一**：`nocobase-runner` を実行する同一の OS ユーザー配下にすべてのコーディングツール（`claude`、`codex`、`agy`、`opencode`、`dsh` など）を導入し、サービスの `PATH`（`~/.local/bin` など）に含まれていることを確認します。
- **非対話での認証完了**：そのサービスユーザーで各ツールのサインインまたは環境変数による認証を済ませます。機密の認証情報は `nocobase-runner env set` や管理下のホスト環境変数で注入し、コードリポジトリへは一切書き込みません。
- **Studio 側での均質性確認**：「エージェント管理 › ランタイム」を開き、すべての共有ランタイムで全工程に必要なツールが有効化され「サインイン済み」になっていることを確認します。

## 新規ランタイム立ち上げチェックリスト

ランタイムを増設する際は、このチェックリストをローカルの Coding Agent または運用担当者へ渡して順に検証してください。

- [ ] **分離とハードウェア仕様**：Studio 本体と分離された独立 Linux VM（Ubuntu 24.04 LTS 推奨）であり、最低 16 vCPU / 32 GB メモリ / 200 GB 以上ディスク（300 GB SSD 推奨）を満たしている。
- [ ] **実行ユーザーと Linger**：専用の非 root ユーザーを使用し、`sudo loginctl enable-linger "$USER"` 実行後に `State=active`・`Linger=yes` が確認できている。
- [ ] **多層メモリバッファ**：`zramswap`（`ALGO=zstd`、`PERCENT=50`、`PRIORITY=100`）、4–8 GB の `/swapfile`、`vm.swappiness=20`、`vm.page-cluster=0` を設定済みで、`swapon --show` で有効化を確認している。
- [ ] **カーネルスレッドと監視上限**：`/etc/sysctl.d/99-nocobase-runner-threads.conf`（`kernel.threads-max = 65536`）を書き込んで `sudo sysctl --system` を実行済み。必要に応じて `fs.inotify.max_user_instances` と `fs.inotify.max_user_watches` も引き上げている。
- [ ] **複数コーディングツールと Git CLI**：調整・開発・レビューに必要な全ツールと対応 Git CLI（`gh`、`glab`、`gt` など）を導入・非対話認証済みで、すべてサービスの `PATH` から参照できる。
- [ ] **登録と基本設定**：Studio のワンタイムトークンで登録済みで、`settings.json` は `"autoUpdate": true`・`"agentTools": "runner"` を維持。ディスク容量に応じて `nocobase-runner config set min-free-disk 15G` を設定済み（既定は `5G` のみ）。
- [ ] **4 つの systemd drop-in**：`memory.conf`（OS と Studio のメモリ一時停止下限に対して 4–6 GB 以上の余力を確保）、`oom.conf`（`OOMPolicy=continue`）、`tasks.conf`（`LimitNPROC=8192`・`TasksMax=4096`）、`node-heap.conf`（`NODE_OPTIONS=--max-old-space-size=8192`）を配置済み。
- [ ] **リロードと実効値確認**：`systemctl --user show nocobase-runner.service` で `OOMPolicy`、`MemoryHigh`、`MemoryMax`、`MemorySwapMax`、`TasksMax`、`LimitNPROC` がすべて反映されていることを確認済み。
- [ ] **Studio 側の設定**：利用範囲を「共有」にし、全工程のツールを有効化、ホストのメモリに見合った `slots` を設定済み。
- [ ] **エンドツーエンドの疎通確認**：`nb-studio runtime list --json` でオンラインかつ全対象ツールが `authenticated: true` であることを確認し、実装から独立クロスレビューまで含むテストタスクを 1 件完走させ、同一ホスト・同一作業ディレクトリ内で完了することを検証済み。
