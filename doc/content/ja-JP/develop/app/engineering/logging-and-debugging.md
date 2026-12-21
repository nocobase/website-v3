---
title: ログとデバッグ
metaDescription: "@nocobase/logging の構造化ログ（logging.level、APP_LOG_LEVEL、子ロガー、リクエストログ、マスキング）、pnpm dev のローカルデバッグモード（LAN 公開と 403 INVALID_ORIGIN 解決、PROXY_TARGET_URL、NOCOBASE_STRICT_STARTUP）、診断 CLI コマンド、安全なプロセス停止を解説します。"
---

NocoBase 3 アプリは Pino ベースの `@nocobase/logging` で構造化 JSON Lines ファイルログと読みやすいターミナル出力を提供し、`pnpm dev` の各種デバッグモードとオフライン診断 CLI コマンドによって効率的に原因調査を行えます。

## `@nocobase/logging` による構造化ログ

### ロガーの取得と子ロガーの派生

サーバーコードでは `@nocobase/app-server/logging` から `loggingToken` を解決し、`getLogger(source)` で名前付きソースロガーを取得します（`logger` フィールドに記録され、引数省略時は `'system'`）。リクエストやジョブごとの相関項目は `.child(...)` で付与します。

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { getRequestId } from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersProvider extends ServiceProvider {
  public readonly name = 'app/orders';

  public override async boot(): Promise<void> {
    const logging = this.app.container.resolve(loggingToken);
    const ordersLog = logging.getLogger('orders');

    ordersLog.info({ worker: 'orders' }, 'Orders provider initialized');

    // ハンドラーやジョブ内で相関 ID 付きの子ロガーを生成する例：
    // const reqLog = ordersLog.child({ requestId: getRequestId(context), orderId });
    // reqLog.info({ total }, 'Order approved');
  }
}
```

### レベル、ファイル出力、コンソール出力、ソース別ルーティングの設定

既定設定は `server/config/logging.ts` にあり、`config.yml` や環境変数で調整できます。

```yaml
logging:
  level: info
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  console:
    enabled: true
    pretty: false
    color: false
  loggers:
    request:
      file:
        name: request
    scheduler:
      level: debug
      file:
        name: scheduler
```

主な動作は次のとおりです。

- **ログレベルと即時反映**：組み込みレベルは `fatal`、`error`、`warn`、`info`、`debug`、`trace`、`silent`（既定 `info`）です。環境変数 `APP_LOG_LEVEL=debug` で上書きできます。`server/config/logging.ts` では `logging.level` が動的反映（`apply: { '*': 'restart', level: 'live' }`）に対応し、ファイルやコンソール設定の変更は再起動で反映されます。
- **永続 JSON Lines ファイル**：アプリは常に `storage/logs/` へ構造化 JSON Lines を書き出し、UTC 日付境界と `maxFileSizeMB` でローテーションします（1 レコード上限 `32 KiB`、ディレクトリ内の全 `.log` ファイルに対して `retentionDays` と `maxTotalSizeMB` を適用）。既定テンプレートでは `request` ソースを `request.<UTC日付>.<連番>.log` へ、その他を `app.<UTC日付>.<連番>.log` へ振り分けます。
- **コンソール出力**：既定で有効で、開発環境では `console.pretty: true`、本番環境では `false`（JSON）になります。色付けは `console.color`、`FORCE_COLOR`、`NO_COLOR` の順で評価されます。
- **ホスト制約と非推奨キー**：ホスト管理下のアプリはホスト側のログポリシーに従います（カスタム transport で迂回不可）。非推奨の `logging.default`、トップレベル `logging.pretty`、`logging.file.maxSizeMB` は使わず、それぞれ `getLogger(name)`、`console.pretty`、`file.maxTotalSizeMB` を使ってください。

詳細は [設定とシークレット管理](configuration-and-secrets.md) および [設定リファレンス](../../reference/configuration.md) を参照してください。

### HTTP リクエストログと機密フィールドのマスキング

`requestLoggingMiddleware` は `/api` と `/api/*`（`/api/healthz` を除く）の全リクエストを `request` ロガーへ記録し、レスポンスの `x-request-id` と一致する `requestId` を付与します。

- **開始ログとヘッダー**：リクエスト開始とヘッダー（および設定読み込みや AI 登録の診断ログ）は `DEBUG` レベルで出力されます。調査時は `APP_LOG_LEVEL=debug` または `logging.level: debug` に切り替えます。
- **完了サマリー**：`2xx`/`3xx` は `INFO`、`4xx` は `WARN`、`5xx` または未捕捉例外は `ERROR` で出力されます。`400` 以上の失敗では `INFO` レベルでも許可済みヘッダー（`x-role`、`x-locale`、`x-timezone`、`user-agent`、オリジンのみの `referer` など）と安全なクエリを記録します。
- **既定のマスキング**：`@nocobase/logging` は `password`、`password_confirmation`、`token`、`accessToken`、`refreshToken`、`apiKey`、`secret`、`authorization`、`Authorization`、`cookie`、`Cookie`（および `*.<key>`、`headers.*`、`req.headers.*`）を自動で `[REDACTED]` に置換し、エラーオブジェクト（`err`）や機密クエリおよびパス項目もサニタイズします。意図的に秘密情報を出力しないでください。独自の機密キーがある場合は `logging.redact` へ追加します。

## ローカルデバッグモード

### フルスタック監視モード（`pnpm dev`）

通常の `pnpm dev` は Hono サーバー（既定 `APP_SERVER_PORT=13000`）と Vite（既定 `5173` から探索）を起動し、Hono が Vite をプロキシします。空きポートは自動シフトするため、Vite の内部ポートや既定ポートを決め打ちせず、必ずコンソールに表示された `Local:` URL（`APP_BASE_PATH` 含む、既定 `/main`）を開いてください。

開発時の再起動挙動は次のとおりです。

- **`.env` と `.env.local` の変更**：既存プロセス終了後に開発実行全体を再起動します（明示的なシェル環境変数が優先）。
- **`config.yml` の変更**：ローカルのバックエンドサーバーのみ再起動します。
- **`package.json` とロックファイルの変更**：インストール完了後の静穏期間を待ってから 1 回だけ再起動します。
- **バックエンド再起動中の接続保持**：バックエンドがプライベートなループバックポートで再起動している間、公開入口ポートは最大 `30` 秒間新規接続を待機させ、クライアントの HMR を継続させます（処理中だった API リクエストや WebSocket は再送されません）。
- **単一インスタンスロック**：マイグレーションロック競合を防ぐため、同一アプリディレクトリで起動できる `pnpm dev` は既定 1 プロセスです。意図的に複数起動する場合のみ `NOCOBASE_DEV_ALLOW_MULTIPLE=true` を指定します。
- **ファイル監視と起動ログ**：ネイティブ監視上限に達した場合はポーリングへ自動切り替えします（明示指定は `CHOKIDAR_USEPOLLING=true`）。`dist/` は Vite の監視対象から除外したままにしてください。`pnpm dev` は重複バナーを抑止するため `APP_SERVER_START_LOG=false` を設定します。

### LAN デバッグと `403 INVALID_ORIGIN` の解決

`pnpm dev` は既定で `127.0.0.1` にのみバインドします。信頼できる LAN 上の他端末から確認する場合は、双方のホストとブラウザーの公開オリジンを明示します。

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.1.20:13000 \
pnpm dev
```

`192.168.1.20` と `13000` は実際の LAN IP と表示された `Local:` ポートに置き換え、HMR 用に Vite ポートも到達可能にしてください。

サインインや更新リクエストで **`403 INVALID_ORIGIN`** が出た場合は次を確認します。

1. `app.publicOrigin`（または `APP_PUBLIC_ORIGIN`）が、ブラウザーで開いている `プロトコル://ホスト:ポート` と完全一致しており、**ベースパスを含まない**こと（例：`http://192.168.1.20:13000` であり、`/main` は付けない）。
2. `.env` や `.env.local` に古い `APP_PUBLIC_ORIGIN` が残っていないこと（環境変数は `config.yml` を上書きします）。
3. `GET` ページや `/api/healthz` だけでなく、実際のブラウザー `Origin` ヘッダー付きサインイン `POST` で検証すること。オリジン検証を無効化せず、設定値を正しく合わせてください。

### リモートバックエンドプロキシモード（`PROXY_TARGET_URL`）

ローカルにサーバーやデータベースを立てず、稼働中のリモートバックエンドに対してフロントエンドだけをデバッグできます。

```bash
PROXY_TARGET_URL=https://backend.example.com/main pnpm dev
```

- `PROXY_TARGET_URL` にはリモート側のベースパスまで含め、`/api` は付けません。ローカルの `APP_BASE_PATH` とリモート側のパスは異なっていても構いません（例：`APP_BASE_PATH=/local PROXY_TARGET_URL=http://127.0.0.1:13000/crm pnpm dev`）。
- ローカルの Hono サーバーは起動せず Vite が入口になり（`APP_SERVER_PORT`、既定 `5173`）、同一オリジンの HTTP と WebSocket の `Origin` および `Referer` をリモート先に合わせて書き換えます。
- LAN へ公開する場合は `APP_VITE_DEV_HOST=0.0.0.0` のみを指定します。すべての操作と書き込みがリモート環境の実データと権限に作用する点に注意してください。

### 厳格起動モード（`NOCOBASE_STRICT_STARTUP=true`）

起動エラーの切り分けや決定論的な自動検証では `NOCOBASE_STRICT_STARTUP=true pnpm dev` を使います。`.env` や `config.yml` 変更時の自動再起動と 30 秒の接続保持プロキシが無効になり、起動時の異常が即座に表面化します。

## 診断 CLI コマンド

アプリルートから次のコマンドを実行すると、設定、ルート、権限、プラグイン構成を正確に確認できます。

| コマンド | 確認できる内容 |
| --- | --- |
| `pnpm nocobase config get <path> --explain` | コード既定値、デプロイ設定、設定ストア、環境変数の全レイヤーと最終適用値を表示（秘密情報はマスク） |
| `pnpm nocobase config manifest --section logging` | 指定セクションの宣言済みパス、型、許可された列挙値を表示 |
| `pnpm nocobase commands --json` | 組み込み、`app`、プラグイン各 CLI コマンドの引数、フラグ、開発専用区分を JSON 出力 |
| `pnpm nocobase openapi check` | 一時 SQLite 上でオフライン起動し、ルート宣言、スキーマ、`cliRoute` グループ、Agent の `runToken` / `'x-agent-read-opt-out'` 宣言を検査（`--all` でプラグインとフレームワークも対象、`--verbose` で詳細ログ表示） |
| `pnpm nocobase authorization check` | サーバーを起動せずにページ、アクション、リソース権限の宣言と翻訳の整合性を静的検査 |
| `pnpm nocobase plugin inspect <plugin> --json` | パッケージ導入状況、依存配置、Client/Server/CLI 登録順、同期済み Skills を読み取り専用で検査 |

よく使う診断コマンドの例：

```bash
pnpm nocobase config get logging.level app.publicOrigin --explain
pnpm nocobase plugin inspect agents --json
pnpm nocobase openapi check --verbose
pnpm nocobase authorization check
```

関連手順は [テストとチェック](testing-and-checks.md) および [CLI リファレンス](../../reference/cli.md) を参照してください。

## 開発プロセスを安全に停止する

- **フォアグラウンド実行**：`pnpm dev` を起動したターミナルで `Ctrl+C` を押します。
- **バックグラウンド実行**：起動時に控えた正確な PID のみに `SIGTERM` を送ります。ポート番号しか分からない場合は、リッスン中の PID と作業ディレクトリがこのプロジェクトに属することを確認してから `SIGTERM` を送ってください。所有者を特定できないプロセスには触れないでください。
- **広域パターン指定の強制終了を禁止**：`pkill -f`、`pgrep | kill`、`killall` のような名前やコマンドライン一致による停止は絶対に行わないでください。同一ホスト上で Runner や別タスクの開発サーバーが並行稼働している場合があり、グレースフルシャットダウン（`APP_SHUTDOWN_TIMEOUT_MS`）を待たずに強制終了するとデータベースマイグレーションロックが残る原因になります。
