---
title: Studio のランタイムを最適化しマルチエージェントで協業する
metaDescription: Linux と systemd のチューニングに加え、各ランタイムに全工程のエージェントを同居させて独立クロスレビューと検収を同一マシンで完結させ、高スループット・省リソース・低トークン消費を実現します。
---

チームで NocoBase Studio を本格運用するようになると、ランタイム（Runner）群の設計とチューニングが、同時実行スループット、タスクの完了速度、ハードウェア効率、トークン消費量を大きく左右します。安定した最適状態を作る柱は 2 つあります。

- **OS と runner サービスのチューニング**：高並列時にボトルネックになりやすいスレッド数、メモリ、Node.js ヒープの上限を引き上げ、cgroup のメモリガードと `OOMPolicy=continue` で単一タスクの異常がマシン全体へ波及するのを防ぎます。
- **全工程のマルチエージェントを各ランタイムに同居させる**：チームのワークフローで使うすべてのコーディングエージェントを各共有ランタイムに揃えておき、調整・設計・実装・独立クロスレビュー・検収までを、1 つのタスクにつき同じマシンの同じ作業ディレクトリで完結させます。

## 最短で反映する：このガイドをローカルのエージェントに渡す

サーバーごとに手作業で設定ファイルを書き換える必要はありません。[ローカルのエージェントで Studio を運用する](operate-studio-with-local-agent.md)の手順で Studio と各マシンへつながっていれば、このページをそのままローカルのコーディングエージェントに渡すだけで、既存マシンの点検・反映はもちろん、新規マシンのツール導入・認証案内・runner 登録まで一括で進められます。

```prompt
このランタイム最適化ガイドに沿って、runner-1・runner-2・runner-3 の構成を点検してください。ハードウェア容量、Swap/ZRAM、カーネルのスレッド上限、systemd の drop-in 設定、全工程のコーディングツールと nocobase-runner の導入・認証状態を確認し、まずマシンごとの不足項目と変更案を一覧にしてください。確認後に順に反映して有効化まで検証してください。
```

## ハードウェア設計と同時実行枠の目安

### 分離方針・1 台あたりの構成・ディスク容量

- **Studio サーバーと分離する**：ビルドやテスト負荷が Studio 本体に影響しないよう、ランタイムは専用の Linux 仮想マシン（Ubuntu 24.04 LTS 推奨）またはコンテナで動かします。基本要件は[ハードウェア要件](../studio/setup/hardware.md)も参照してください。
- **1 台を細かく割りすぎない**：1 台のランタイム上で複数エージェントが同じタスクの全工程（依存関係の導入、型チェック、ビルド、ブラウザーテストなど）を並行処理するため、細かく分割してメモリを削るとかえって詰まりやすくなります。共有ランタイムは **8–16 vCPU、28–32 GB メモリ**を目安に確保してください。物理ホストが大容量（例：64 GB 以上）の場合も、分割後の各 VM が 28–32 GB を維持できる範囲（ホスト側へ 6–8 GB を残す）でのみ少数台に分割します。
- **ディスクは 300 GB SSD で十分**：共有ベアリポジトリキャッシュ、ハードリンクで共有される `.pnpm-store`、定期自動 GC が効くため、高並列運用でも 300 GB SSD で余裕を持って運用でき、通常はそれ以上大きくする必要はありません。

### スペック別の同時実行枠（`slots`）と cgroup メモリ配分

初期の安全な見積もりとしては、[Runner の推奨構成と同時セッション数](../studio/setup/hardware.md#runner-の推奨構成と同時セッション数)にある「1 同時セッションあたり 4 GB メモリ」が基準になります。一方で AI 開発タスクは「モデルの思考待ち（I/O 中心）」と「ビルド・テスト（CPU／メモリのスパイク）」が交互に発生するため、本ガイドの cgroup ガード、ZRAM、スレッド上限チューニングを入れれば、より高い実効並列数（`slots`）を安定して回せます。

| マシン構成の目安 | 推奨 `slots` | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | 想定用途 |
| --- | --- | --- | --- | --- | --- |
| 8 vCPU / 16 GB RAM | 4–6 | `11G` | `13G` | `6G` | 小規模チーム／個人の高頻度利用 |
| 8–10 vCPU / 28–32 GB RAM | 6–10 | `22G` | `25G` | `10G` | 標準的な共有ランタイム |
| 16 vCPU / 28–32 GB RAM | 10–12 | `22G` | `25G` | `10G` | 高スループット向けの主力共有ランタイム |

- OS、SSH、基本デーモン用に、`MemoryMax` の外側へ常に **3–6 GB の物理メモリ**を残してください。
- 新規ランタイムは控えめな `slots` から始め、ピーク時の `journalctl` に出る `memory peak` や CPU 負荷を見ながら段階的に引き上げます。

## OS と runner サービスのチューニング

各ランタイムでは専用の非 root ユーザーで `systemd --user` の `nocobase-runner.service` を動かし、カスタマイズはすべて独立した drop-in ファイル（`~/.config/systemd/user/nocobase-runner.service.d/*.conf`）に置きます。こうしておくと、runner の自動更新や `nocobase-runner service install` の再実行でも設定が上書きされません。

### Linger の有効化と自動復旧

SSH セッションがない状態や再起動後でも `nocobase-runner.service` が自動起動して常駐するようにします。

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
```

`State=active` と `Linger=yes` が表示されることを確認します。本体ユニットには次の設定を保ちます。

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

- `StartLimitIntervalSec=0` と `Restart=always` により、一時的な障害が連続しても再起動回数制限でサービスが停止したままになりません。
- `KillMode=mixed` により、停止・再起動時にメインプロセスを終了してから残存子プロセスツリーを片付けます。
- `~/.nocobase-runner/settings.json` は `"autoUpdate": true` と `"agentTools": "runner"` を推奨します（runner 同梱の Node.js と pnpm を使い、マシン間のバージョン差をなくせます）。

### cgroup メモリガードと `OOMPolicy=continue`（巻き添え停止の防止）

高並列ランタイムでもっとも重要な安定化設定です。複数タスクが同時に `tsc`、フロントエンドビルド、Playwright テストを走らせると、まれに 1 つのプロセスだけメモリが急増することがあります。

- cgroup 上限がないと、暴走プロセスがホストの全メモリを使い切り、SSH すら応答不能になります。
- `MemoryMax` だけを設定して `OOMPolicy=continue` を入れない場合、systemd の既定（`OOMPolicy=stop`）では 1 回の cgroup OOM で **`nocobase-runner.service` 全体が停止**し、同じマシン上で正常に動いていた他の実行まで一斉に失敗してしまいます。

28–32 GB メモリのマシンを例に（他スペックは上表に合わせて比例調整）、2 つの drop-in を追加します。

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`：

```ini
[Service]
MemoryHigh=22G
MemoryMax=25G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`：

```ini
[Service]
OOMPolicy=continue
```

`MemoryHigh` で上限前に穏やかに回収を促し、`MemoryMax` でホストの到達性を守り、`OOMPolicy=continue` によってカーネルが暴走した子プロセスだけを終了しても runner 本体と他の並行タスクが止まらないようにします。

### ZRAM・ディスク Swap・スワップ傾向の調整

TypeScript や Node.js、バンドラーの瞬間的なメモリスパイクを吸収するには、**高優先度の ZRAM ＋ 低優先度のディスク Swapfile** の組み合わせが効果的です。

1. `zram-tools` を導入し、`/etc/default/zramswap` で `zstd` 圧縮スワップを有効にします。

```ini
ALGO=zstd
PERCENT=50
PRIORITY=100
```

2. 最終的な安全弁として、4–8 GB の `/swapfile` を低い優先度（`10` や `-2` など）で用意します。
3. `/etc/sysctl.d/99-swappiness.conf` でスワップ傾向を抑え、アクティブな作業領域を物理メモリに留めます。

```ini
vm.swappiness = 20
```

> [!NOTE] VM イメージの初期状態で Swap が無効になっていないか確認する
> クラウドイメージや最小構成の VM テンプレートでは、初期状態で Swap が一切ない（`SWAP: 0B`）ことがあります。ZRAM や Swapfile が有効でないと `MemorySwapMax` は機能しません。設定後に必ず `swapon --show` で `zram0` と `/swapfile` が有効になっているか確認してください。

### 高並列向けのスレッド数・プロセス数上限を引き上げる

1 つの同時実行枠の裏側では、`nb-r-worker`、コーディングツール、pnpm、`tsx`、Vite、複数の `esbuild` ワーカー、マルチスレッドの `tsc`、テストランナーまで大きなプロセスツリーが動きます。Linux VM の既定ユーザープロセス上限（約 3,200 前後が多い）や systemd 既定の `TasksMax` のままだと、8–12 枠の並列実行で `EAGAIN` や `pthread_create` 失敗が起きやすくなります。

次の 3 点をまとめて引き上げます。

1. カーネル全体のスレッド上限を `/etc/sysctl.d/99-nocobase-runner-threads.conf` に記述し、`sudo sysctl --system` で反映します。

```ini
kernel.threads-max = 65536
```

2. runner サービスのプロセス／スレッド上限を `~/.config/systemd/user/nocobase-runner.service.d/limit-nproc.conf` に記述します。

```ini
[Service]
LimitNPROC=8192
```

3. cgroup のタスク上限を引き上げます。

```bash
systemctl --user set-property nocobase-runner.service TasksMax=4096
```

あわせて `LimitNOFILE=1048576` と `vm.max_map_count=1048576` も確認します。1 台で多数の `vite` や `tsx watch` を同時起動する場合は、`/etc/sysctl.d/` で `fs.inotify.max_user_instances = 1024` と `fs.inotify.max_user_watches = 524288` も引き上げておくと安全です。

### Node.js のヒープ上限を広げる

大規模な TypeScript モノレポの型チェックやビルドでは、Node.js の既定ヒープ上限（約 4 GB）に当たることがあります。`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf` で上限を広げます。

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

外側に cgroup の `MemoryMax` と `OOMPolicy=continue` があるため、重いビルドに余裕を持たせつつホスト全体の安定性も維持できます。

### 共有キャッシュと自動 GC を活かす

`nocobase-runner` にはキャッシュ共有とディスク回収の仕組みが組み込まれています（詳細は[更新とクリーンアップ](../studio/reference/runner.md#更新とクリーンアップ)を参照してください）。

- **共有 `.pnpm-store`**：`~/.nocobase-runner-work/.pnpm-store` に保存され、同じマシン上の各作業ディレクトリからハードリンクで再利用されます。
- **共有ベアリポジトリ**：`~/.nocobase-runner/repos` にキャッシュされ、チェックアウトやサブモジュール初期化時にローカルの Git オブジェクトを再利用します。
- **定期自動 GC**：終了したタスクの作業ディレクトリを削除して共有 pnpm ストアを整理します。一定時間（`artifact-ttl`、既定 `24h`）使われていないディレクトリはソースを残したまま `node_modules` などの再生成可能なディレクトリだけを片付け、未プッシュの変更があるディレクトリは保護します。必要に応じて `nocobase-runner config set min-free-disk 15G` で空き容量の下限を調整できます。

### 設定を再読み込みして有効化を確認する

drop-in ファイルの配置が終わったら、再読み込みして実効値を確認します。

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## 全工程のマルチエージェントを 1 台に同居させてクロスレビューする

OS チューニングは安定性と並列性の土台です。**品質・実行速度・ハードウェア効率・トークン削減**を同時に押し上げる設計上のポイントは、次の 2 つを組み合わせることです。

- **工程ごとの役割分担と独立クロスレビュー・検収**：各工程に合ったモデルを使い分け、コードを書いたモデル自身にはレビューさせない。
- **全工程のエージェントをすべてのランタイムに揃える**：商用ツールかオープンソースのモデル／ツールかを問わず、ワークフロー全体で使うエージェントを各共有ランタイムに一通り導入し、1 つのタスクを最初から最後まで同じマシンの同じ作業ディレクトリで完結させる。

### エージェントごとにマシンを分けるべきでない理由

設計・レビュー用をマシン A、実装用をマシン B、別のレビュー用をマシン C のように役割別でサーバーを分けると、複数工程を含むタスクがマシンのあいだを何度も行き来することになります。

- マシンをまたぐたびに、チェックアウト、サブモジュール初期化、`pnpm install`、ビルドやテスト環境の立ち上げが毎回やり直しになり、1 往復あたり 2–5 分のコールドスタートが発生します。
- 1 つのタスクの worktree と `node_modules` が 2–3 台に重複して残り、ディスク容量を無駄に消費します。
- 特定ツール専用のマシンが混雑・停止しただけで全体の進行が止まり、独立レビューを省かざるを得なくなります。

### 1 台同居で得られる速度・リソース・トークンの効果

すべての共有ランタイムにワークフロー全工程のエージェントを揃えておくと、Studio は 1 つのタスクの実行を**同じマシンの同じ作業ディレクトリ**に固定したまま最後まで進められます。

| 観点 | エージェント別にマシン分割 | 全工程を各ランタイムに同居（単一作業ディレクトリ完結） |
| --- | --- | --- |
| **実行速度** | 担当が切り替わるたびに環境をコールドスタート | 環境準備は最初の 1 回だけ。レビュー、検証、修正は温まった依存関係とビルド成果物の上ですぐに開始 |
| **ハードウェア効率** | 複数マシンに作業ディレクトリが重複し、GC も分散 | 1 タスク 1 ディレクトリに集約され、ディスク使用量を大きく削減。`.pnpm-store` のヒット率も最大化 |
| **トークン消費** | マシン移動や文脈断絶でリポジトリ再調査が増え、単一の高価モデル頼みだとコストが膨らむ | 強い推論モデルを設計・レビューに集中させ、実装は高スループットモデルへ配分。修正時は同じマシンの既存セッションを引き継いで再読み込みトークンを削減 |
| **品質と可用性** | 専用機の混雑・障害で工程が詰まる | クラスター内の全ランタイムが均質で代替可能。独立クロスレビューを常にローカル完結でき、レート制限時も柔軟に切り替えやすい |

### 工程別の役割分担と独立クロスレビューの原則

予算、セキュリティ要件、好みのプロバイダーは組織ごとに異なります。使うツールやモデルの組み合わせは自由に選びつつ、Studio の「エージェント管理」で得意分野を明確にし、選んだ一式をすべての共有ランタイムへ導入します。

| 工程 | 重視する特性 | 分担と品質の原則 |
| --- | --- | --- |
| **進行調整（Lead Agent）** | ワークフロー規約の遵守、レビュー結果や CI の正確な判断 | 主力の調整エージェントを指定し、タイムアウト時のフォールバックとして別ツール／別モデルを設定 |
| **設計・アーキテクチャ・難題調査** | 深い推論力、全体俯瞰、境界条件の洗い出し | もっとも推論力の高いモデルに短い方針案を書かせてから実装へ進む |
| **通常開発・複数パッケージ変更・リファクタリング** | 安定した実装力、高いスループット、コスト効率 | 主力の実装エージェントへ割り当て。フロントエンド UI や画面確認は視覚表現に強いエージェントを使い分け可能 |
| **独立クロスレビューと検収** | 実装者の思い込みから離れた客観視点 | **コードを書いたモデル自身にはレビューさせない**。別ベンダーまたは別役割のモデルが同じマシンの同じ作業ディレクトリで直接レビュー・検収を行う |

代表的な組み合わせ例（環境に合わせて自由に構成できます）：

- **商用ツールの組み合わせ例**：各ランタイムに **Claude Code、Codex、Antigravity CLI (AGY)** を導入し、たとえば Codex で調整と主力実装、Claude でフロントエンド UI・高度な設計・重要レビュー、AGY でアーキテクチャ設計・難題調査・独立クロスレビューと検収を担わせる構成。
- **オープンソース／ハイブリッド構成例**：各ランタイムに **OpenCode や DeepSeek Harness**（DeepSeek などのオープンソースモデルを利用）と、別の高推論モデルツールを同居させ、通常実装やテスト作成をコスト効率の高いオープンソースモデルに任せつつ、アーキテクチャ確認と独立クロスレビューを同一ディレクトリ上で別モデルに任せる構成。

> [!TIP] セッション再利用の使い分けでトークンをさらに節約する
> 同じ PR やブランチ上でレビュー指摘や CI 修正を続けて行う場合は、実装担当の既存セッションを引き継ぐとコードベースの再読み込みを防げます。初回の独立レビューや新しい大きな要件フェーズでは新規セッションに切り替えてコンテキスト肥大化を防ぎ、同一レビュー周期の差し戻し再確認だけは差分（diff）に絞って数回まで再利用すると、コストと品質のバランスが取れます。

### 各マシンでの導入・認証確認のポイント

- **同一ユーザー・同一 PATH に揃える**：`nocobase-runner` を動かすシステムユーザーで、チームが使う全ツール（`claude`、`codex`、`agy`、`opencode`、`dsh` など）をインストールし、サービスの `PATH`（`~/.local/bin` など）から実行できるようにします。
- **非対話実行の認証を確認する**：そのユーザーでログインや認証設定を済ませます（機密環境変数はリポジトリへ置かず `nocobase-runner env set` で管理します）。
- **Studio 画面で均質性を確認する**：「エージェント管理 › ランタイム」を開き、各共有ランタイムで全工程のツールが有効かつ認証済みになっていることを確認します。日常の保守手順は[ランタイム](../studio/configure/runtimes.md)を参照してください。

## 新規ランタイム投入チェックリスト

新しいランタイムを追加するときは、このチェックリストをそのままローカルのコーディングエージェントへ渡して確認・反映できます。

- [ ] **分離とハードウェア構成**：Studio 本体と分けた専用 Linux VM（Ubuntu 24.04 LTS 推奨）。8–16 vCPU、28–32 GB メモリ、300 GB SSD を目安にする。
- [ ] **実行ユーザーと Linger**：専用の非 root ユーザーを作成し、`sudo loginctl enable-linger "$USER"` を有効化済み。
- [ ] **階層化メモリバッファ**：`zramswap`（`ALGO=zstd`、`PERCENT=50`、`PRIORITY=100`）、4–8 GB の `/swapfile`、`vm.swappiness=20` を設定し、`swapon --show` で確認済み。
- [ ] **カーネルのスレッド・監視上限**：`/etc/sysctl.d/99-nocobase-runner-threads.conf`（`kernel.threads-max = 65536`）を `sudo sysctl --system` で反映済み。多数の開発ウォッチャーを動かす場合は `fs.inotify.max_user_instances` も引き上げ済み。
- [ ] **全工程のコーディングツールを導入済み**：ワークフローで使うすべてのツールがサービスの `PATH` にあり、非対話で認証済み。
- [ ] **runner の登録**：Studio のワンタイムトークンで登録済みで、`settings.json` に `"autoUpdate": true` と `"agentTools": "runner"` を設定済み。
- [ ] **主要な systemd drop-in**：`memory.conf`（OS 用に 3–6 GB を確保）、`oom.conf`（`OOMPolicy=continue`）、`limit-nproc.conf`（`LimitNPROC=8192`）、`node-heap.conf`（`NODE_OPTIONS=--max-old-space-size=8192`）、および `TasksMax=4096` を設定済み。
- [ ] **再読み込みと検証**：`systemctl --user show nocobase-runner.service` で全項目が反映されていることを確認済み。
- [ ] **Studio 側の範囲・ツール・枠数**：利用範囲を設定し、全工程のツールを有効化し、スペックに見合う `slots` を設定済み。
- [ ] **スモークテスト**：`nb-studio runtime list --json` でオンラインと全ツールの認証済みを確認し、実装と独立クロスレビューを含むテストタスクが 1 台の同じ作業ディレクトリで完結することを確認済み。
