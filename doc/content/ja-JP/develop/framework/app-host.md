---
title: App Host ホスティングアーキテクチャ
metaDescription: NocoBase 3 の単独および組み込みホスト契約（AppScope と AppInstance）、App Host のストレージ分離と Standalone/Managed モード、オンデマンド起動とメモリ予算制御、Docker アクティベーションバックエンド、Enterprise 向けリモートノードデーモンを解説します。
---

NocoBase 3 は、業務アプリ本体である `Application` をネットワークポートの待ち受けやプロセス管理から明確に分離しています。同一のビルド済み成果物をコード改変なしで単体プロセスとして起動できるほか、マルチアプリホスト `@nocobase/app-host` へのプロセス内組み込み、アプリ単位の Docker コンテナ実行、さらには App Daemon 経由のリモートサーバー群への展開まで統一的に扱えます。

このページでは、単独および組み込みホスト契約、App Host のストレージ分離と動作モード、オンデマンド起動とメモリ予算制御、Docker バックエンド、そして Enterprise 版のリモートノードデーモンを解説します。アプリ内部の起動手順は[起動ライフサイクル](startup-lifecycle.md)を、通常デプロイの実践手順は[デプロイ](../app/deployment.md)を参照してください。

## 単独ホストと組み込みホストの契約

HTTP や WebSocket の処理境界とライフサイクル管理を `AppInstance` と `AppScope` として抽象化することで、アプリ側の実装をポート待ち受けやホスティング形態から独立させています。

### AppInstance と AppScope の境界

標準テンプレートには、共通の `server/runtime.ts` と `server/app.ts` を利用する 2 つのサーバーエントリポイントが用意されています。

- **単独プロセスエントリ（`server/standalone.ts`）**：`@nocobase/app-server/node` の `defineStandaloneServer({ rootDir, appRuntime, createServer })` を呼び出します。単独実行用の `AppScope` を生成し、`createPublicBasePathAdapter()` によるベースパス適用（および任意のリスナーレベル `proxy` 転送）を組み込んだうえで Node の HTTP/WebSocket リスナーと終了シグナル監視を開始します。
- **組み込みホストエントリ（`server/embedded.ts`）**：標準ファクトリー `createServer(scope)` をエクスポートし、`resolveAppRuntime(appRuntime, scope)` → `createApp(runtime)` → `startApplicationInScope(scope, app)` の順に実行します。`startApplicationInScope()` は `scope.registerDisposer('application', onceAsync(() => app.shutdown()))` で終了処理をホストのスコープへ登録してから `app.start()` を呼び出します。

両契約は `@nocobase/app-server/runtime` で定義されています（App Host は型定義のみを参照し、`@nocobase/app-server` のランタイムモジュール自体は読み込みません）。

| 契約 | 所有者 | 主なメンバーと責務 |
| --- | --- | --- |
| `AppInstance` | アプリ（`Application` が直接実装） | `fetch`（`ApplicationFetchHandler`）、`config`（`AppConfigAccessor`）、任意の `websocket`（`@nocobase/app-websocket` を介して共有される `AppWebSocketHandler`） |
| `AppScope` | ホストから注入 | `id`、`basePath`、`mode`（`'embedded' \| 'standalone'`）、ライフサイクル制御（`signal`、`onBeforeDestroy()`、`registerDisposer(name, dispose)`）、`paths`、`env`、`configPath`、`managedConfig`、`logging`、`restartOrchestrator` |

スコープ破棄時、`AppScopeLifecycle` はまず `signal`（`AbortSignal`）を中断し、続いて `onBeforeDestroy` ハンドラーを実行した後、登録されたすべての disposer を**登録の逆順**で解放します。組み込みモードの `scope.env` は既定で空マップであり、作業ディレクトリの `.env` は自動読み込みされません。単一ノードのプロセス内 Host に限り `restartOrchestrator` が設定され、アプリ自身からホストへ再起動を要求できます。

### 狭いルート所有権とプレフィックス除去

App Host がアプリを検出するには `dist/server/embedded.js` が必須であり、ホスト側のルート所有権は意図的に 2 本へ絞られています。

```text
/<app>/assets/*  →  dist/client/assets/*   （任意の静的配信フォールバック。Nginx、CDN、オブジェクトストレージへ委譲可能）
/<app>/*         →  dist/server/embedded.js （/<app> プレフィックスを除去して組み込みアプリへ転送）
```

プレフィックス除去後、`/demo/api/info` は `/api/info` として、`ws://<host>/demo/ws` は `/ws` として組み込みアプリへ渡されます。`dist/client/index.html` はホストのフォールバック成果物では**ありません**。SPA の HTML、SSR、リダイレクト、認証コールバックはすべて `dist/server/embedded.js` が自前で処理します。Managed モードでは `HostDeploymentSpec.hostname` を指定することで、専用サブドメイン配下を `/` 基準で配信することもできます。

## App Host のストレージ分離と動作モード

`@nocobase/app-host` は、不変コード、永続データ、制御ログをディレクトリ単位で分離し、Standalone と Managed の 2 つの動作モードを提供します。

### 4 種類のディレクトリ分離とアーティファクト検証

App Host はライフサイクルの異なる 4 種類のディレクトリを分離管理します。

```text
storage/
  apps/artifacts/              不変の .tar.gz リリースアーカイブ（ローカル FS または S3 Drive）
  apps/revisions/<appId>/<sha256>/  コンテンツアドレス化された展開済み不変コード（最新 3 リビジョン保持）
  apps/volumes/<appId>/        永続設定（configs/）、書き込み可能な storage/、アプリログ、backups/
control/                       Managed モードの操作ジャーナル（operations/<scopeId>/）と永続化容量ポリシー
```

ストレージとアーカイブ処理には厳格な分離と安全制限が組み込まれています。

- **不変リビジョンと高速ロールバック**：Managed デプロイはアーカイブの SHA-256 を検証して `apps/revisions/<appId>/<sha256>` へ展開し、インストール済みマーカーと `<appId>/.active-revision` を原子的に記録します。稼働中のランタイムは起動元のリビジョンを保持し続けるため置換中のドレインに干渉せず、切り替え完了後は最新 3 リビジョンを残して古い展開キャッシュをバックグラウンドで削除します。
- **ボリュームとログの分離**：ホスト配下のアプリログは `storage/apps/volumes/<appId>/storage/logs/app.<UTC-date>.<part>.log` へ出力されます。プロセス内バックアップは `<appVolumesDir>/<appId>/backups/` に保存され、`storage/` の外へ置くことで過去バックアップの二重取り込みを防ぎます。
- **アーカイブ検証とタイムアウト**：展開前にエントリ一覧を検査し、シンボリックリンク、特殊ファイル、絶対パス、`..` 参照、予約パス `.nocobase-artifact.json` を拒否します。ハッシュ検証と展開は単一ワーカーで直列実行され、既定タイムアウトは 120 秒（`host.artifactWorker.timeoutMs`）です。リモート読み取りには 60 秒のアイドルタイムアウト（`host.artifactRead.idleTimeoutMs`）と 10 分の総タイムアウト（`host.artifactRead.timeoutMs`）があり、タイムアウト時は 1 回だけリトライします。

### Standalone モードと Managed モード

モードは起動時の `APP_HOST_MODE`（または設定 `host.mode`）で決定され、プロセス寿命のあいだ不変です。Managed モードの Host が制御面と切れても Standalone のローカル検出へフォールバックすることはありません。

- **Standalone モード（`APP_HOST_MODE=standalone`、既定）**：`appRevisionsDir` 配下のローカルアプリ（`<appId>/.active-revision` または直下の `<appId>/`）を検出し、初回リクエスト到着時に遅延起動します。
- **Managed モード（`APP_HOST_MODE=managed`）**：リリース管理などの制御面が `AppHostSupervisor` の認証済み Node IPC（`HostManagementService`）経由で操作するモードです。HTTP サーバーには最小限の Liveness と Readiness プローブのみを残し、管理エンドポイントは公開しません。子プロセスが異常終了すると Supervisor が指数バックオフで再起動し、最後に受理したデプロイセットを再生します。

Managed モードの主な制御面機能は次のとおりです。

| 制御面機能 | 仕組み |
| --- | --- |
| **`HostScope` によるスコープ分離** | デプロイセットとデプロイ仕様に `scope`（`id`、`backend?`、`backendConfig?`、`secret?`）を紐付け、スコープ単位でリビジョンを管理。他スコープのアプリ変更は `APP_OWNED_BY_OTHER_SCOPE` で拒否し、認証情報はアプリ定義へ一切混ぜない |
| **べき等な `operationId` とジャーナル** | 同一スコープ内のデプロイ、バックアップ、復元は `operationId` ごとに最大 1 回のみ実行し、`control/operations/<scopeId>/` に結果（`running`、`succeeded`、`failed`、`interrupted`）を 30 日間、スコープあたり最大 500 件保持 |
| **高速復元 `restoreDeploymentSet`** | 既にローカル展開済みのリビジョンを再ダウンロードや再展開せず登録。`capabilities.partialRestore` 対応環境で `partial: true` を指定すると、失敗エントリのみ `rejected` で返し正常アプリを保持 |
| **オンライン設定反映 `publishAppConfig`** | `capabilities.configPublish` が `2` の環境で利用可能。アプリ単位のキューで `preflight/` に書き出し `config.preview()` で事前検査（マスク済みの `CONFIG_INVALID` を返却）。`mode: 'live-only'`（再起動が必要な変更を `CONFIG_REQUIRES_RESTART` で拒否）と `mode: 'any'`（既定）を選択でき、直前 3 世代の `.bak.<revision>` を退避して `config-published.json` を更新。リロード失敗時は自動ロールバック（`CONFIG_PUBLISH_FAILED` / `CONFIG_ROLLBACK_FAILED`）。詳細は[設定読み込みの仕組み](configuration-loading.md) |
| **ホスト主導のバックアップと復元** | `createBackup`、`restoreBackup`、`deleteBackup`、`removeDeploymentKeepingBackups` がアプリ同梱の `@nocobase/app-cli` `backup` コマンド（`create`、`verify`、`inspect`、`restore`）を実行。復元時は稼働中に完全性、アーティファクト、および `configSha256` を検証し、`checkpoint: 'restored'` を記録して中断後の安全な再試行を実現。外部 DB を維持する構成向けに `filesOnly: true`（`--files-only`）も提供 |

## オンデマンド起動、ライフサイクル状態、メモリ予算制御

限られたサーバーメモリ上で利用頻度にばらつきのある多数アプリを安全に収容するため、App Host は起動、アイドル停止、休止、メモリ受け入れを単一の状態遷移で管理します。

### 4 つのライフサイクル状態とコールドスタート体験

登録済みアプリは次の 4 状態を持ち、リクエストと定期退避ループ（`evictionIntervalMs`、既定 60 秒）によって遷移します。

```text
  [dormant] ── 初回リクエスト（アーカイブ再展開） ──▶ [starting] ── 起動完了 ──▶ [running]
      ▲                                                ▲                           │
      │ dormantAfterMs 経過（Managed 専用）             │ 初回リクエスト             │ idleStopMs 経過
      └──────────────── [stopped] ◀────────────────────┴───────────────────────────┘
```

- **`running` / `starting`**：稼働中または起動処理中。処理中の HTTP リクエスト、開いたままの WebSocket 接続、`activation: 'eager'`、または `idleTtlMs: 0` が設定されたアプリはアイドル停止の対象外となります。
- **`stopped`**：メモリ上にランタイムはなく、展開済みリビジョンがディスクに残った状態。最終有効アクセスから `idleStopMs`（`resourcePolicy.idleTtlMs`、未指定時は Host 共通の 5 分）経過で遷移します。
- **`dormant`（Managed 専用）**：ランタイム停止に加えて `apps/revisions/<appId>/` 配下の展開済みコードをすべて削除し、定義、設定、データボリュームだけを保持します。`dormantAfterMs` で遷移し、最終アクセス時刻と休止状態を `.lifecycle.json` に永続化して Host 再起動後も引き継ぎます。休止アプリへの静的アセット要求はランタイムを起動せずファイル展開のみを行います。

コールドスタート時のユーザー体験と起動ストーム対策は次のとおりです。

- **画面遷移と API の待機分岐**：起動中のブラウザー画面遷移（`GET`/`HEAD`、`Accept: text/html`、`Sec-Fetch-Mode: navigate`）は `activationHoldMs`（既定 1.5 秒）待機した後、2 秒ごとに自動更新する 503 起動中ページを返します。API リクエストと WebSocket アップグレードは `activationWaitMs`（既定 60 秒）待機し、超過時に `Retry-After` 付き 503（`code: 'APP_STARTING'`）を返します。起動失敗時は 10 秒間エラーページまたは `APP_START_FAILED` を返して過剰な再試行を抑止します。
- **拒否リクエストによる起床防止（Rejected-wake guard）**：`401` や `403` を返したリクエストおよび WebSocket ハンドシェイクは最終アクセスを更新しません。アイドル停止後、過去の拒否と一致する `Authorization` または `X-API-Key` を持つバックグラウンド通信には、アプリを繰り返しコールドスタートさせずに `Retry-After` 付き 503 を返します。Host メモリ内に最大 1024 件の SHA-256 フィンガープリントのみを保持し（生クレデンシャル非保持、Cookie のみや認証情報なしフォームは対象外、再起動で消去）、認証キャッシュとしては使いません。

### メモリ予算による受け入れ、容量退避、グレースフルローテーション

プロセス内のコールドスタートは**直列実行**され、コード読み込み前に `host.memoryBudget` の各条件をリアルタイム計測します。

| 設定項目 | 既定値 | 役割 |
| --- | --- | --- |
| `targetRatio` | `0.7` | V8 ヒープ上限比率（`heapUsed + appMemoryMb <= heapLimit * targetRatio` を要求） |
| `appMemoryMb` | `320` | 1 回のコールドスタートに見込むメモリ余裕（MiB） |
| `reserveMb` | `0` | システムと主プロセス向けの追加予約（cgroup 対応の `process.availableMemory()` と Linux `MemAvailable` で `availableMemory >= appMemoryMb + reserveMb` を判定） |
| `rssBudgetMb` | `0` | 任意のプロセス RSS 上限（0 以外で `rss + appMemoryMb <= rssBudgetMb` を独立判定） |
| `startupTimeoutMs` | `120000` | コールドスタート 1 件のタイムアウト（ミリ秒） |
| `maxPendingStarts` | `32` | 実行中と待機中のコールドスタート合計上限 |
| `maxActiveApps` | 未設定 | 稼働中および起動中アプリ数の任意上限 |

各ガードは独立して評価され、受け入れ判定時に強制 GC は行いません。Managed ステータスは追加 1 アプリ分の余裕を `counters.startCapacity`（`availableMemoryBytes` および `reason`: `'maxActiveApps'`、`'memory'`、または `null`）として公開します。

容量上限に達した場合、Host は 2 段階で対処します。

1. **安全なアイドル退避（`host.evictIdleOnCapacity`、既定 `true`）**：最終アクセスが最も古く安全に停止できるアイドルアプリを優先退避します（直近 1 分以内のアクセス、処理中リクエスト、開いた WebSocket、起動中、常駐アプリは対象外）。安全候補がないか退避後も不足する場合は `Retry-After` 付き 503 `APP_CAPACITY_EXCEEDED` を返します。Managed モードでは `setCapacityPolicy({ evictIdleOnCapacity })` で実行時変更し `controlDir` に保存できます。
2. **グレースフルな Host ローテーション（`prepareRotation`）**：Node.js ではプロセス内で一度読み込んだ ESM/CJS モジュールを完全にアンロードできないため、アプリ停止を繰り返すとメモリ滞留が蓄積します。制御面はステータス集計（`activations`、`idleStops`、`dormancies`、`materializations`、`startupTimeouts`、および非稼働の読み込み済みリビジョン数）を 10 秒以上間隔で 3 回計測してメモリ圧迫と回収余地を確認したうえで、新規リビジョン読み込みを一時停止し `prepareRotation` を呼び出します。リスナーはあらゆる `await` より前に同期的にイングレスリースを取得し、待機上限後に `drainTimeoutMs`（例：30 秒）で処理中レスポンスを排出しつつ新規受付へ `Retry-After` 付き 503 を返し、再起動後は `rotationRecovery: true` を付けたスコープ部分復元でアプリを復旧します（1 時間あたり最大 2 回、15 分以上の間隔に制限）。

## Docker アクティベーションバックエンド

`@nocobase/app-host-docker` は `external-service` 種のアクティベーションバックエンド（名称 `docker`）を提供し、アプリごとに独立コンテナを起動しながら App Host のデプロイ、オンデマンド起動、アイドル停止、休止、バックアップの仕組みをそのまま継承します。

### 認証情報の分離、コンテナネットワーク、ゼロギャップ切り替え

Docker バックエンドはローカル Docker Engine の権限を扱うため、**信頼できないプロセス内アプリと同じ Host プロセスで併用することは禁止**されています（`trustedApps` で明示しない限り `createAppHost` が拒否します）。本番では専用実行ファイル `app-host-docker`（`@nocobase/app-host-docker/cli`）として独立した Host プロセスで起動します。

主な規約と分離設計は次のとおりです。

- **組み込み規約**：コンテナ名接頭辞 `nb-`、共有ネットワーク `nb-apps`、コンテナ側ポート `13000`、永続データボリューム `/app/storage`、設定ファイル配置先 `/app/config.yml`、未使用リリースイメージのアプリあたり保持数 `3`、停止およびドレイン猶予 30 秒。
- **最小権限の隔離**：コンテナに Docker ソケットは一切マウントせず、すべての Linux Capabilities を剥奪し `no-new-privileges` で起動します。渡す環境変数は `NODE_ENV` と必要な `APP_*` のみに限定され、スコープのレジストリ認証情報（`HostScope.secret.registryAuth`）がアプリ定義やディスクファイルに書き出されることはありません。
- **2 通りのコンテナ到達経路**：Host が Docker ホスト上で直接動く場合は各コンテナが `127.0.0.1` のランダムポートのみを公開し、Host 自体が同一 Engine 上のコンテナとして動く場合は `nb-apps` ネットワークへ参加してコンテナアドレスへ直接接続します。
- **先起動切り替えによるゼロギャップ置換（`replacement: 'start-first'`）**：
  1. CI で事前ビルド済みの対応プラットフォームイメージをダイジェスト指定でプル（`HostDeploymentSpec.images`、タグ `nb-<app>:d-<12桁ハッシュ>`）。ホスト上でビルドは一切行いません。
  2. 稼働中コンテナの隣に新コンテナを作成し、起動のたびに設定ファイルをコンテナ内へコピーします。
  3. コンテナ内の `<basePath>/api/healthz` ヘルスチェック（最大 180 秒、間隔 `pollIntervalMs: 1000`）と Host からの到達確認（`reachTimeoutMs: 15000`）を待機します。
  4. 準備完了と同時にレジストリの転送先を新コンテナへ切り替え、旧コンテナをドレイン後に停止および削除します。

### 統一イングレスとしての Host、コンテナ引き継ぎ、ワンオフバックアップ

専用のルーターコンテナは不要で、Docker Host 自身がストリーミング対応の HTTP および WebSocket イングレスプロキシとして動作します。

- **統一されたオンデマンドライフサイクル**：パス形式（`/<appId>/...`）とサブドメイン形式（`hostname`）の両方を Host がプロキシすることで、遅延起動、アイドル停止（コンテナを停止して保持し再起動を高速化）、休止（コンテナを削除しつつボリュームとイメージを保持）がプロセス内アプリと同様に機能します。
- **Host 再起動をまたぐコンテナ引き継ぎ**：Host 終了時はコンテナを稼働させたまま切り離し（`detach` と `unless-stopped`）、次の Host が決定的なコンテナ名から `inspect` によって健康なコンテナを再起動なしで引き継ぎます。
- **ワンオフコンテナバックアップ**：`createBackup`、`restoreBackup`、`deleteBackup` では対象リリースのイメージでワンオフコンテナを起動し、`/app/storage` と専用バックアップボリューム `nb-<app>-backups`（`/app/backups`）をマウントして `node dist/cli/index.js backup ...` を実行し、終了後にコンテナを削除します。削除処理はバックアップボリュームのみをマウントしネットワークなしで実行します。

## Enterprise 向けリモートノードデーモン

Enterprise 版のマルチノード構成では、`@nocobase/app-daemon` が各リモート Linux または macOS サーバー（Node.js 24 以上）上で 1 台の Managed プロセス内 App Host を管理し、Main から複数ホスト上の子アプリやテナントインスタンスを一元制御します。

### ノード管理、排他ボリュームロック、メトリクス報告

App Daemon は `~/.nocobase-daemon`（環境変数 `NOCOBASE_DAEMON_HOME` で変更可）に状態を保存します。

- **ワンタイムトークン登録とアドレス分離**：Main が発行するワンコマンドインストーラーがアーカイブの SHA-256 を検証して `config.yml` を生成し、使い捨てトークン（設定ファイルには非保存）で登録して 12 文字の Nano ID を取得します。ローカルの Host リスナー（`node.appHost.listen` / `port`）と Main から到達する `node.addresses.internal` やユーザー向けの `node.addresses.public` は分離設定でき、管理通信は `@nocobase/app-daemon-protocol` に基づく認証済み HTTPS/WSS 接続で行われます。
- **排他ボリュームロック**：Host 子プロセスは終了までストレージボリュームの排他ロックを保持します。クラッシュ後の再起動時は最大 30 秒間ロック解放を待ち（操作ログの再開は最大 45 秒）、解放されない場合は `HOST_START_FAILED` で起動を中断してストレージ破損を防ぎます。
- **メトリクス、ストレージ、バックアップの連携**：
  - **マシンリソース報告**：接続中、1 分ごとに管理 WebSocket 経由で `cpuPercent`、cgroup 対応の `memory.totalBytes` と `availableBytes`、`loadAverage`、および `node.appHost.directory` 所在ディスクの `disk` 使用量を送信します。
  - **インスタンスストレージ報告**：接続時と 5 分ごとに `volumes/<instanceId>/storage` 配下の通常ファイルの論理バイト数（シンボリックリンク除外、ローカル DB やアップロード、ログを含む）を集計送信します。
  - **インスタンスバックアップと容量ポリシー**：接続時に PATH 上の DB クライアントツール（PostgreSQL、MySQL、MariaDB）を検査して報告し、アーカイブ転送には Main オリジンと短期グラントを使用します。認可済み呼び出し元は `PUT /api/deployment/nodes/{id}/capacityPolicy` で `evictIdleOnCapacity` をオンライン変更できます。

### 制御された自動 Host リサイクルと定期自動アップデート

長期稼働ノードの運用を自動化しつつ安全性を担保するため、App Daemon は 2 つの制御フローを備えています。

- **制御された自動 Host リサイクル**：ノード単位のオプトイン機能（既定オフ）で、認証済み WebSocket アップグレード時のヘッダー `x-nocobase-daemon-recycle: 1` によってネゴシエーションします。非公開コマンド `setRecyclePolicy`、`recycleHost`、`recoverHost`、`confirmRecovery` はノード ID、Host 世代、ポリシーリビジョン、単調増加シーケンスに厳密に紐付きます。書き込み処理中や未確認のデプロイ結果がある間はローテーションを拒否し、ディスクへ受理済みのローテーションのみ管理切断中も完遂します。管理接続断だけでは稼働中テナントのサービスは停止しません。
- **定期自動アップデート（`nocobase-daemon update`）**：Main 接続時に新リリースを確認します。既定の `update.auto: cron` はノードのタイムゾーンで午前 2:00 以降にノード固有の 0〜59 分のジッターを加えて更新を実行します（`auto: off` および `auto: immediate` も選択可）。旧バージョンは保持され、新 Host の起動に失敗した場合は自動で旧バージョンへ戻し、次の新リリースまたは手動の `nocobase-daemon update` まで障害バージョンをスキップします。

## 関連ドキュメント

- クライアント、サーバー、CLI の起動順序とライフサイクルフック：[起動ライフサイクル](startup-lifecycle.md)
- 5 層設定モデル、`config.preview()`、ホットリロードの仕組み：[設定読み込みの仕組み](configuration-loading.md)
- リリースビルド、環境変数、単体およびコンテナデプロイ手順：[デプロイ](../app/deployment.md)
- コアパッケージと商用プラグインの一覧：[パッケージとプラグイン一覧](../reference/packages-and-plugins.md)
- マルチアプリ基盤のアーキテクチャと実行モード：[マルチアプリ構成](../../manual/platform/multi-app.md)
- Enterprise 版マルチテナント分離とリモートノード配置：[マルチテナント概要](../../manual/platform/multi-tenant/overview.md)
