---
title: ログ
metaDescription: "NocoBase 3 サーバーで @nocobase/logging と loggingToken を段階的に使いこなすガイドです。名前付きロガーと子ロガーの取得、requestId の相関、2 層の機密情報マスキング、logging.level のオンラインライブ調整、config.yml のファイルローテーションとカスタム Pino transport まで解説します。"
---

NocoBase 3 サーバーは Pino をベースに `@nocobase/logging` を提供し、`LoggingProvider` によってコンテナシングルトン `loggingToken` として組み込みます。構造化 JSON Lines ファイルログ、ターミナル出力、HTTP アクセスログ、機密フィールドのマスキングを統一的に担います。

既定テンプレートでは `server/app.ts` に `LoggingProvider` と `requestLoggingMiddleware` が登録済みで、`server/config/logging.ts` にローリングファイルとコンソール出力があらかじめ設定されています。**開発段階では追加設定不要で、`loggingToken` を解決するだけですぐに構造化ログを出力できます。**

> [!TIP]
> 本ページは開発と運用の障害調査に使う**アプリケーション実行ログ**を対象としています。セキュリティ監査、操作者の責任追跡、データ変更履歴の証跡には [監査ログ](audit-logs.md) を使用してください。カスタム設定セクションとライブ更新の仕組みは [設定](configuration.md) を参照してください。

## クイックスタート：構造化ログの出力とリクエストの相関

### 1. 名前付きロガーの取得と子ロガーの派生

`logging.getLogger(source)` を呼び出すと、名前付き Pino `Logger` が取得およびキャッシュされます（`logger: source` が自動付与され、引数省略時は `'system'` になります）。Pino の規約に従い、**構造化フィールドのオブジェクトを第 1 引数、短い固定メッセージを第 2 引数**に渡し、例外オブジェクトはスタック抽出とマスキングが自動適用されるよう `err` キーに入れます。

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // 1 回の業務操作ごとに子ロガーを派生し、各ログでの重複指定を防ぐ
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Processing order payment');

  try {
    // 決済処理と注文ステータス更新を実行
    log.info({ status: 'paid' }, 'Order payment completed');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Order payment failed');
    throw err;
  }
}
```

### 2. HTTP ルートでの `requestId` 引き継ぎ

フレームワークは `Logger` インスタンスを Hono の `c.var` には格納しません。カスタムルートではコンテナから `loggingToken` を解決して名前付き `Logger` を取得し、`@nocobase/app-server/router` からエクスポートされる `getRequestId(c)` で現在のリクエスト ID を取り出すことで、業務ログとフレームワーク自動記録の HTTP アクセスログを紐付けられます。

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

本番 API における認証、認可、パラメーター検証の完全な実装は [ルート](routes.md) を参照してください。`ServiceProvider` のコンストラクター経由で `Logger` を注入する方法は [サービスとコンテナ](services-and-container.md) を参照してください。

## コアの仕組みと安全境界

### ログレベルと 1 行あたりのサイズ上限

組み込みレベルは重要度の高い順に `fatal`、`error`、`warn`、`info`（既定）、`debug`、`trace`、`silent`（無効）です。`logging.customLevels` でカスタムレベルも拡張できます。

- **動的値をメッセージ文字列へ連結しない**：ID、ステータス、所要時間などは検索や集計がしやすいよう構造化フィールドのオブジェクトに入れます。基本フィールド（`time`、`level`、`logger`、`service`、`appId`）はフレームワークが自動付与します。
- **1 行 `32 KiB` 超過時の保護**：組み込みのファイル出力およびコンソール出力では、シリアライズ後に `32 KiB` を超えるレコードを自動圧縮し `truncated: true` を付与します（コアメタ情報、要約済みエラースタック、主要な相関フィールドのみ保持）。リクエスト本文全体や巨大な配列をそのままログ出力しないでください。

### 自動 HTTP アクセスログと `requestId`

フレームワークは `/api` ルーターに `requestIdMiddleware()` を自動マウントし、既定テンプレートでは `server/app.ts` のルートルーターに `requestLoggingMiddleware` を登録しています（記録対象は `/api` および `/api/*` のみ）。

- **`requestId` の透過引き継ぎ**：リクエストヘッダーに有効な `x-request-id` が含まれていればそれを継承し、なければ UUID を自動生成します。この値はアクセスログへの記録に加え、`x-request-id` レスポンスヘッダーへ返却され、`ApiError` エラーレスポンスの `error.requestId` にも付与されます。
- **ステータスコード別の自動レベル分類**：`/api` および `/api/*` リクエストを自動記録します（API 以外のパスと `/api/healthz` は除外、ソース名は `'request'`）。開始ログは `debug`、`< 400` は `info`、`400..499` は `warn`、`>= 500` または例外送出時は `error` として記録されます。
- **パスとパラメーターの保護**：`req.path` にはトークンを含み得る生 URL ではなく Hono のルートテンプレート（例：`/api/orders/:id`）のみを記録します。ルートパラメーターとクエリパラメーターはホワイトリストと機密名検証を通過させ、許可されない `req.params` は `'[REDACTED]'` へ置換、許可されない `req.query` は破棄されます。制御されたホワイトリスト内のリクエストヘッダーのみ、`debug` または `>= 400` の場合に記録されます。

### 2 層の自動機密情報マスキング

サーバーログでは認証情報の誤出力による漏えいを防ぐため、既定で独立した 2 層のマスキングが有効です。

1. **第 1 層：Pino `redact`**（組み込み既定パス 26 件）：トップレベルおよび 1 階層ネストの `password`、`password_confirmation`、`token`、`accessToken`、`refreshToken`、`apiKey`、`secret` に加え、トップレベルとリクエストヘッダーの `authorization` / `cookie`（小文字と大文字の両方）を対象とします。カスタム `redact` を指定した場合は組み込みパスと自動マージされ、既定ルールは上書きされません。
2. **第 2 層：組み込み出力と `err` シリアライザーでの強制マスキング（`sanitizeLog()`）**：組み込みのファイル出力、コンソール出力、エラーシリアライズの境界で必ず実行され、`logging.redact: false` を指定しても有効なまま保たれます。機密キー名を再帰的に除去し（`inputTokens`、`maxTokens`、`tokensUsed` などの使用量カウント系キーは許可）、PEM 秘密鍵、`Bearer` / `Basic` トークン、URL 認証情報、一般的な API トークン接頭辞を自動マスクします。

> [!WARNING]
> カスタム Pino `transport` を設定すると、ログは組み込みのファイル出力およびコンソール出力経路を通らなくなります（第 1 層の Pino `redact` と `err` シリアライザーのマスキングのみ残ります）。カスタム `transport` 使用時は決して `logging.redact: false` にせず、下流のログ収集基盤側でも適切にマスキングしてください。

## 本番設定とオンライン調整

### `config.yml` 設定と既定テンプレートの違い

既定テンプレートの `server/config/logging.ts` には、`level: 'info'`、ローリングファイルログ（`storage/logs`、接頭辞 `app`、保持 7 日間、1 ファイル 10 MB、合計容量 500 MB）、および `request` アクセスログの別ファイル接頭辞への分離が事前設定されています。また、`console.pretty` はコード上で `NODE_ENV !== 'production'` に応じて自動的に切り替わります。

> [!NOTE]
> テンプレート同梱の `config.example.yml` は本番デプロイ向けのため、`console.pretty: false` が明示されています。ローカル開発時にそのまま `config.yml` へコピーするとコンソールも JSON 行出力になります。読みやすい形式に戻すには `console.pretty` を `true` に変更するか、該当項目を削除してください。

本番環境では必要に応じて `config.yml` で設定を上書きし、高頻度モジュールのログファイルを分離します。

```yaml
# config.yml 本番上書きの例
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| 設定項目 | 既定値 | 反映方式 | 説明 |
| --- | --- | --- | --- |
| `level` | `'info'` | オンラインライブ反映（`live`） | 環境変数 `APP_LOG_LEVEL` からマッピング |
| `console.enabled` / `pretty` | `true` / 開発環境は `true` | 再起動が必要 | `pretty: true` 時、`request` の `INFO` ログはコンソール表示の詳細を自動で簡略化（ファイルログは完全なまま保持） |
| `console.color` | 自動（`FORCE_COLOR` > `NO_COLOR` > `isTTY`） | 再起動が必要 | `console.pretty: true` の場合のみ有効 |
| `file.enabled` | `true` | 再起動が必要 | 全体で `false` にすると、個別ソースの `loggers.<source>.file.enabled: true` で再有効化できません |
| `file.directory` / `name` | `storage/logs` / `'app'` | 再起動が必要 | ホスト管理型マルチアプリ環境ではディレクトリが `storage/logs` に固定されます。`name` は `[a-zA-Z0-9_-]+` のみ許可 |
| `file.retentionDays` | `7` | 再起動が必要 | 過去ログファイルの保持日数（正の整数） |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | 再起動が必要 | 単一ファイル上限とディレクトリ総容量上限（前者は後者以下（`<=`）である必要があります） |
| `loggers.<source>` | 既定では `request` のみ分離 | 再起動が必要 | ソース名単位で `level`、`enabled`、`base`、`redact`、`file` を上書き（子ソースの `file` は `enabled`、`name`、`directory` のみ指定可。複数ソースで同一の `file.name` を共有可能） |

- **CLI 出力の分離**：アプリ CLI からコマンドを実行すると、`--json` 標準出力を汚さないようコンソールログは自動的に `stderr` へ切り替わります。
- **非推奨フィールド**：旧来の `logging.default`、`logging.pretty`、`logging.file.maxSizeMB` は非推奨となり警告が出力されます。それぞれ `getLogger(name)`、`logging.console.pretty`、`logging.file.maxTotalSizeMB` を使用してください。

### オンラインでの一時的なログレベル調整

オンラインライブ更新に対応しているのは `logging.level` のみです（変更後、既存のロガーおよび今後作成される有効なロガーへ即座に反映されます）。本番障害の調査時は、設定 CLI から一時的に `debug` を有効化できます（コマンド詳細は [CLI リファレンス](../../reference/cli.md) を参照）。

```bash
# 現在の有効ソースを確認し、APP_LOG_LEVEL やホストポリシーによる上書きがないか確認
pnpm nocobase config get logging.level --explain --json

# 一時的に debug へ引き上げ（再起動不要で即時反映）
pnpm nocobase config set logging.level=debug --target store

# 調査完了後に上書きを解除し、基準レベルへ戻す
pnpm nocobase config unset logging.level --target store
```

環境変数 `APP_LOG_LEVEL` が設定されている場合や、ホスト管理型マルチアプリのホストからログポリシーが配信されている場合、実行時ストアでの変更はより優先度の高いソースによって覆い隠されます。

## 応用：ファイルローテーション、カスタム Transport、プログラム制御

### 組み込みファイルローテーションとプログラム制御

- **組み込みローリングアーカイブ**：ファイルは `<name>.<YYYY-MM-DD>.<000000>.log` 形式で命名され、再起動時は当日の最新ファイルへ自動で追記を再開します。書き込み前にサイズを検証して上限超過や途中切れを防ぎ、`retentionDays` または `maxTotalSizeMB` を超えた古いファイルは更新時刻順に非同期削除されます（現在アクティブなファイルは常に保持されます）。
- **プログラムからのレベル変更と単体テスト**：実行時に `logging.setLevel(level, loggerName?)` で動的にレベルを変更できます（アプリ停止時は `LoggingProvider.shutdown()` がファイルストリームを自動フラッシュおよびクローズします）。単体テストでは `@nocobase/logging` からエクスポートされる `createSilentLoggingConfig()` を使うとテスト出力を静かに保てます（[テスト](../testing.md) を参照）。

### カスタム Pino transport

OpenTelemetry や Loki などの外部収集先へログを転送する場合は、`logging.transport` または `logging.loggers.<source>.transport` に標準の Pino transport を設定します（`destination` / `file` では `{logger}` プレースホルダーを使用できます）。

```yaml
# config.yml カスタム Pino transport の例（スタンドアロン構成でのみ有効）
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

カスタム `transport` を使用する際は次の 3 つの制約に注意してください。

- 当該ロガーの組み込み `file` 出力および `console` 出力を引き継ぎ、それらを無視します。
- 基盤ストリームはクローズ可能（`end()` と `once()` を実装）である必要があります。
- **ホスト管理型マルチアプリ環境ではホストポリシーによって自動除去**され、組み込み出力へフォールバックします。

## 関連ドキュメント

- [監査ログ](audit-logs.md)：業務書き込み操作のコンプライアンス証跡、マスキングと切り詰め、Enterprise 版データベース監査
- [設定](configuration.md)：設定ファイルの優先順位、環境変数マッピング、オンラインライブ更新
- [設定リファレンス](../../reference/configuration.md)：`logging` および全設定セクションの一覧
- [ルート](routes.md)：`getRequestId`、`ApiError`、カスタム業務 API の実装方法
- [サービスとコンテナ](services-and-container.md)：業務サービスへの `Logger` 注入と `ServiceProvider` ライフサイクル
- [サービストークン一覧](../../reference/service-tokens.md)：`loggingToken` をはじめとするコアサービストークンのインポートパス
- [テスト](../testing.md)：分離テスト環境とサーバー単体テストの構成方法
