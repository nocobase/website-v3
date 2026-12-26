---
title: 設定項目リファレンス
metaDescription: Studio の config.yml 構成と環境変数による上書きルールを網羅的に解説。アプリ・データベース、認証・メール・Web Push、ストレージ・ホスト環境、HTML 添付サンドボックスプレビュー、定期メンテナンスジョブをカバーします。
---

Studio は、デプロイディレクトリの `config.yml` と任意の環境変数を通じて、公開 URL、データベース接続、暗号化鍵、通知とプッシュ配信、ファイルストレージ、HTML 添付ファイルのサンドボックスプレビュー、およびバックグラウンドのメンテナンスポリシーを一元制御します。本ページは本番デプロイおよび運用トラブルシューティングのためのリファレンスです。

## 設定ファイルと環境変数

Docker デプロイでは、既定でホスト側のデプロイディレクトリにある `config.yml` をコンテナ内の `/app/config.yml` にマウントします。Studio イメージから最新の設定テンプレートを抽出する手順は[Studio をデプロイする](../setup/install.md)を参照してください。

- **既存セクションへマージする**：設定項目を追加する際は、同じファイル内にトップレベルキーを重複宣言せず、既存のトップレベルブロック配下へマージしてください。
- **変数展開は行われない**：`config.yml` 内の値はリテラル文字列として解釈され、`${NAME}` のような構文は展開されません。機密性の高い認証情報は保護された環境変数で注入するか、`config.yml` の読み取り権限を厳格に制限してください。
- **変更の反映方法**：設定を変更した後は、Studio コンテナを再作成して反映します（Docker Compose の例）。

```bash
docker compose up -d --force-recreate studio
```

### 環境変数による上書きマッピング

デプロイ基盤から注入された対応済みの環境変数は、`config.yml` の該当フィールドを上書きします。環境変数マッピングが存在しない項目は引き続き `config.yml` に記述します。なお、Docker Compose の `.env` は Compose ファイル内の変数置換にのみ使われるため、コンテナへ渡すには `services.studio.environment` または `env_file` で明示的に指定してください。

| 環境変数 | 対応する `config.yml` フィールドまたは用途 |
| --- | --- |
| `APP_CONFIG_FILE` | 設定ファイルのパス（イメージ既定：`/app/config.yml`） |
| `APP_BASE_PATH` | アプリケーションのマウントパス（イメージ既定：`/main`） |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | リッスンアドレスとポート（イメージ既定：`0.0.0.0` / `13000`） |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`（形式例：`2:<new-key>,1:<old-key>`） |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | `database.connections.main.*` メインデータベース接続設定 |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## アプリケーションとデータベース

### 公開 URL・UI・リクエスト保護

| フィールド | 説明 |
| --- | --- |
| `app.publicOrigin` | ブラウザーからアクセスする外部オリジン。`/main` は含めません（例：`https://studio.example.com`）。コールバック、メールリンク、Web Push、HTML プレビューの埋め込みポリシーに使用されます |
| `app.sampleData` | 初回初期化時にサンプルデータを投入するかどうか。クリーンな本番デプロイでは `false` に設定します |
| `client.app.title` | 画面に表示されるアプリケーション名。`client` 配下の設定はすべてブラウザーへ送信されるため、機密情報は絶対に記述しないでください |
| `client.app.defaultColorScheme` / `defaultTheme` | ブラウザー側に保存された個人設定がない場合の既定配色（`light` / `dark` / `system`）とテーマプリセット |
| `i18n.defaultLocale` | 既定の画面言語（例：`ja-JP`、`zh-CN`）。未設定時は英語が既定になります |
| `api.bodyLimit` | API リクエストボディの上限（例：`60mb`）。既定は無効ですが、個別ルートでより小さい上限が適用される場合があります |
| `api.timeout` | API レスポンスのタイムアウト（例：`30s`）。既定は無効で、開始済みのストリーミング応答は中断されません |
| `api.rateLimit` | レート制限（`max` と `window`。例：`1m` あたり最大 `600` 回。`/api/healthz` は対象外）。プロセスおよびクライアント IP 単位でカウントされるため、リバースプロキシ配下では共有 IP を考慮して上限を見積もってください |
| `snowflake.workerId` | 複数の Studio インスタンスを並列稼働させる際に各インスタンスへ割り当てる一意の整数 ID（既定は `0`） |

### データベース接続

Studio の本番環境では **PostgreSQL** を推奨します（サーバー側の JIT 無効化を推奨。設定方法は[Studio をデプロイする](../setup/install.md)を参照）。ローカルでの手軽な試用にはテンプレート既定の **SQLite** を使用できます。このほか **KingbaseES**（PostgreSQL 互換モード `DB_MODE=pg` が必須で Oracle モードは非対応、`dialect: kingbase`）、**Oracle**（`dialect: oracle` と `serviceName`）、**SQL Server**（`dialect: mssql`）にも対応しています。

| フィールド | 説明 |
| --- | --- |
| `database.default` | 既定の接続名（通常は `main`） |
| `database.connections.main.dialect` | データベース種別：`postgres`、`sqlite`、`kingbase`、`oracle`、`mssql` |
| `database.connections.main` | データベース種別に応じた接続パラメーター（`host`、`port`、`database`、`schema`、`username`、`password`、`ssl`） |
| `database.connections.main.schemaManagement` | Studio のメインデータベースでは `managed` 固定です |
| `database.connections.main.migrations.autoRun` | `true` に設定し、起動時にデータベースマイグレーションを自動実行します |
| `database.connections.main.seeds.autoRun` | `true` に設定し、起動時に初期化シード処理を自動実行します |

### マスター暗号化鍵とローテーション

| フィールド | 説明 |
| --- | --- |
| `secrets.keys` | バージョン降順に並べた `{ version, key }` のリスト。先頭要素が新規暗号化とセッション派生に使う現行マスター鍵、2 番目以降の旧鍵が既存データの復号に使われます |

64 文字の 16 進数鍵は `openssl rand -hex 32` で生成できます。暗号化保存された Git 認証情報、実行変数、プッシュ購読を復旧不能にしないため、`secrets.keys` リスト全体を必ずバックアップしてください。

**鍵のローテーション手順**：より大きいバージョン番号を持つ新しい鍵を `secrets.keys` の先頭に追加し、旧鍵を後ろに残した状態で `pnpm nocobase secrets rotate` を実行して既存暗号文を再暗号化し、完了後に旧鍵を削除します。なお、現行マスター鍵を切り替えると稼働中のログインセッションはすべて失効し、メンバーは再サインインが必要になります。

## 認証・メール・プッシュ通知

| フィールド | 説明 |
| --- | --- |
| `users.initialAdmin` | 初期管理者の `username`、`email`、`password`。ユーザーテーブルが空のときのみ適用され、後から変更しても既存アカウントはリセットされません |
| `users.invitations.mailer` | 招待メールに使用するメーラー名。省略時は `mailers.default` を使用 |
| `auth.emailAndPassword` | `enabled: true` でメール・パスワード認証を有効化。チーム運用では `disableSignUp: true`（セルフサインアップ無効）と `autoSignIn: false` を推奨 |
| `auth.passwordReset` | `enabled: true` でパスワード再設定を有効化（`mailer` でメーラー個別指定可）。`app.publicOrigin` と有効な `mailers` の設定が必要 |
| `auth.session.storeSessionInDatabase` | `true` に設定し、ログインセッションをデータベースに永続化 |
| `mailers.default` / `mailers.<name>` | SMTP（`provider: smtp`、`host`、`port`、`secure`、`auth.user`、`auth.pass`、`from`）または Resend（`provider: resend`、`apiKey`、`from`）を設定 |
| `notification.channels` | 通知チャネルを宣言。組み込みアプリ内チャネル `type: in-app` に加え、`type: email`、`feishu-webhook`、`dingtalk-webhook` に対応。`mailers` の設定だけではメール通知チャネルは自動作成されません |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | Web Push 用の 32 バイト P-256 VAPID 秘密鍵、運用連絡先（`mailto:` または `https://`）、任意の HTTP / HTTPS / SOCKS5 プロキシ |

SMTP、Resend、Web Push のそのまま使える設定例と動作確認手順は[通知設定](../admin/notifications.md)を参照してください。

<span id="file-storage-and-hosted-environments"></span>

## ファイルストレージとホスト環境

### ファイルと成果物のストレージ

| フィールド | 説明 |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | ファイルアップロードの既定ディスク（既定：`local`）とドライバー設定（`fs`、`s3`、`oss` に対応） |
| `drive.disks.<name>.maxFileSizeMb` | ディスクごとの単一ファイルアップロード上限（正の整数、単位 MiB、既定 `20`）。タスク、コメント、会話の添付ファイルに適用 |
| `agents.skills.disk` | スキルライブラリファイルの保存先ディスク（既定は `drive.default`）。ディスクを切り替える前に `skills/blobs/` を手動コピーしてください |
| `releases.artifact` | リリースビルド成果物の保存先（既定は `/app/storage/releases/artifacts`、`drive.default` とは独立）。プライベートな `fs` または `s3` ディスクを参照可能 |
| `releases.maxArtifactSizeMB` | 単一リリースビルド成果物のサイズ上限（単位 MiB、既定 `256`） |

各ストレージドライバーの詳細な設定例とオブジェクトストレージ移行時の注意点は[ストレージ設定](storage.md)を参照してください。

<span id="previews-and-release-artifacts"></span>

### プレビューとホスト環境

| フィールド | 説明 |
| --- | --- |
| `releases.host.enabled` | ローカルホスト型のプレビューサービスを有効化 |
| `releases.host.memoryBudget` | 受け入れとコールドスタートのメモリ予算：`targetRatio`（既定 `0.85`）、`appMemoryMb`（既定 `320`）、`reserveMb`（既定 `0`）。`restartHeapRatio` は能動的なリサイクルしきい値（既定 `0.7`） |
| `releases.host.artifactRead` | ビルドパッケージ読み取りタイムアウト：`idleTimeoutMs`（既定 `60000` ms）、`timeoutMs`（既定 `600000` ms） |
| `releases.host.artifactWorker.timeoutMs` | アーカイブ検証・展開ワーカーのタイムアウト（既定 `120000` ms） |
| `releases.host.maxActiveApps` | 同時稼働アプリ数の任意の上限（引き続きメモリ予算の制約を受けます） |
| `releases.host.launchPrefix` | プレビュープロセス起動時のコマンドプレフィックス。Studio の設定ファイルを読めない隔離 OS ユーザーへの切り替えなどに使用 |
| `releases.docker` | `enabled: true` で Docker ホストモードを有効化。固定の公開ポートやコンテナ隔離が必要なテスト環境に適しています |
| `studio.releases.previewPublicUrl` | プレビューアプリ専用のアクセスドメインテンプレート（例：`https://studio-preview.example.com/{appId}/`） |
| `studio.releases.previewEnvironment` | `false` に設定すると、初期化時に既定のプレビュー環境を自動作成しません |

ホスト型プレビューと Docker 環境の運用プラクティスは[ホスト環境](../admin/environments.md)を参照してください。

<span id="html-file-previews"></span>

## HTML 添付ファイルのサンドボックスプレビュー

タスク、コメント、会話、ナレッジベースにアップロードされた `.html` / `.htm` ファイルは、ブラウザー上で「ページ」と「ソース」の 2 つのビューでプレビューできます（10 MB を超えるファイルはダウンロードのみ対応）。

- **専用ドメイン未設定時の既定フォールバック**：`studio.htmlPreview.origin` が未設定の場合、Studio は HTML を**静的ページモード**で描画します。ページ内のスクリプトはすべて無効化され、インラインスタイルと `data:` / `blob:` メディアのみ許可され、リンク遷移もブロックされます。
- **スクリプトを実行するための専用サンドボックスドメイン設定**：プロトタイプやインタラクティブな HTML レポート内のインラインスクリプトを安全に実行しつつ、Studio 本体のログイン Cookie・ローカルストレージ・API 権限を完全に隔離するには、`app.publicOrigin` とは異なるホスト名の専用プレビュードメインを割り当てます（`https://preview.studio-usercontent.com` のような別ルートドメインを推奨します。同一ルートドメインの別サブドメインも利用できますが、親ドメイン全体で共有される Cookie がないことを確認してください）。

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # 環境変数 STUDIO_HTML_PREVIEW_ORIGIN に対応
    ticketTtlSeconds: 300                            # プレビューチケットの有効期間（秒、既定 300）
    allowExternalResources: false                    # 環境変数 STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL に対応
```

| フィールド | 既定値 | 説明 |
| --- | --- | --- |
| `studio.htmlPreview.origin` | 空（静的フォールバック） | 専用サンドボックスプレビューのオリジン（スキーム、ホスト名、任意のポートのみ）。ホスト名は `app.publicOrigin` と異なっている必要があります |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | ワンタイム署名付きプレビューチケットの有効秒数。「新しいタブで開く」や「リンクをコピー」で共有されるのは Studio 本体のファイル URL であり、開くたびに閲覧者の権限に基づいてチケットが再発行されます |
| `studio.htmlPreview.allowExternalResources` | `false` | `true` にすると、サンドボックスページから `https:` 経由で外部 CDN のスクリプト、スタイルシート、画像、フォント、音声・動画の読み込みを許可します。`http:` リソース、API 通信（`fetch` / XHR / WebSocket）、フォーム送信は引き続き厳格に遮断されます |

### リバースプロキシの要件

専用プレビュードメインは同一の Studio サーバープロセスへ振り向け、次の 2 つのルールを満たすようにプロキシを構成してください。

1. **元の `Host` リクエストヘッダーを保持する**：Studio が入口層でホスト名によりプレビュー通信とメインサイト通信を判別できるようにします。
2. **ルートパスおよびすべてのパスを転送する**：プレビュー URL は `/main` プレフィックスなしのルートパス `GET /preview/<ticket>` 固定です。このホスト名に対して Studio は **`GET /preview/<ticket>` のみに応答**し、その他の全パスおよび WebSocket アップグレード要求には 404 を返し、Cookie も一切発行しません。

Nginx の設定例（Studio が `127.0.0.1:13000` でリッスンしている場合）：

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## 定期メンテナンスとバックグラウンドサービス

### エージェント実行・ディスパッチ・Git 上書き設定

| フィールド | 説明 |
| --- | --- |
| `studio.agents.queuedExpiryHours` | タスクのキュー待機タイムアウト時間（既定 `24` 時間。`0` で無期限待機） |
| `studio.agents.managerIdleMinutes` | コーディネーターエージェントのアイドル自動復旧しきい値（既定 `15` 分。`0` で自動復旧を無効化） |
| `studio.agents.managerIdleSweepMinutes` | コーディネーターエージェントのアイドル巡回間隔（既定 `5` 分。正の数である必要があります） |
| `agents.runs.retentionDays` | 終了済み実行のプロセスイベントおよびプロンプトスナップショットの保持日数（既定 `14` 日。`0` で無期限保持） |
| `agents.conversations.archivedRetentionDays` | アーカイブ済みセッションの保持日数（既定 `30` 日。`0` で無期限保持） |
| `studio.git.apiBaseUrls` | セルフホスト Git プラットフォームの REST API ベース URL をホスト名単位で上書き。既定パスで動作する場合は設定不要 |

### 定期ジョブ・リアルタイムイベント・ログ

- **内部定期ジョブ**（`jobs`）：未設定時は単一プロセスのインメモリバックエンド（`memory`）が使われ、起動・停止時に `storage/jobs` と同期されます。複数インスタンス構成では Redis バックエンドへ切り替えてください（`jobs.default: redis` とし、`jobs.backends.redis` に `adapter: redis`、接続設定、`namespace` を明示。Redis 側は AOF / RDB 永続化を有効にし、`maxmemory-policy` を `noeviction` に設定する必要があります）。
- **リアルタイムイベント配信**（`realtime`）：単一インスタンスでは既定でプロセス内ブロードキャストが使われます。複数インスタンス構成では `realtime.broker`（`adapter: redis`）を構成し、全インスタンスで同一の `namespace` を共有してください。
- **サーバーログ**（`logging`）：ログのディスク出力と診断エクスポートの範囲を制御します。`logging.level`（既定 `info`）、`logging.file`（`enabled: true`、`retentionDays: 7`、`maxFileSizeMB: 10`、`maxTotalSizeMB: 500`）、`logging.loggers.request.file.name`（既定 `request`）、`logging.console`（`enabled`、`pretty`）を含みます。ログのエクスポートとマスク仕様は[診断ログ](../admin/logs.md)を参照してください。
