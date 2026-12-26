---
title: ログ
metaDescription: "NocoBase 3 サーバーで @nocobase/logging と loggingToken を使って構造化ログを出力し、レベルのライブ更新・ファイルローテーションと権限・HTTP リクエストログ・Pino と sanitizeLog の 2 層マスキングを設定します。"
---

NocoBase 3 サーバーは Pino を基盤とする `@nocobase/logging` を採用し、`@nocobase/app-server/logging` の `LoggingProvider` によってコンテナシングルトン `loggingToken` として組み込まれます。構造化 JSON Lines ファイル出力、コンソール表示、HTTP リクエストログ、機密情報のマスキングを統一的に担います。

## コア構成と既定設定

### loggingToken の解決と子ロガーの派生

サービスプロバイダーやルートハンドラー、バックグラウンドジョブで `@nocobase/app-server/logging` から `loggingToken` を解決し、`getLogger(source)` で名前付きロガー（`logger` フィールドに記録。省略時は `'system'`）を取得して `.child(...)` で相関コンテキストを付与します。

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { getRequestId } from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersProvider extends ServiceProvider {
  public readonly name = 'app/orders';

  public override async boot(): Promise<void> {
    const logging = this.app.container.resolve(loggingToken);
    const ordersLog = logging.getLogger('orders');

    ordersLog.info({ stage: 'boot' }, 'Orders provider initialized');

    // リクエストやジョブ内では child() で相関 ID を付与：
    // const reqLog = ordersLog.child({ requestId: getRequestId(c), orderId });
    // reqLog.info({ amountCents }, 'Order paid');
  }
}
```

`LoggingProvider` は起動時に共通バインディング（`service: 'app'`、`appId: app.appName`、ホストポリシー由来のバインディング）を設定し、設定ストアに `logging.getLogger('config')` を接続し、`shutdown()` 時に出力ストリームをフラッシュ・クローズします。

### レベル、ファイルローテーション、コンソール出力、ライブ更新

既定テンプレートは `server/config/logging.ts` でログ設定と検証ルールを定義しています。

```yaml
logging:
  level: info
  console:
    enabled: true
    pretty: true # 既定では NODE_ENV !== 'production' のとき true
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  loggers:
    request:
      file:
        name: request
```

主な設定挙動は次のとおりです。

- **環境変数とライブ更新**：環境変数 `APP_LOG_LEVEL` が `logging.level` に対応します。`apply: { '*': 'restart', level: 'live' }` および `liveMode: 'subscribe'` により、`logging.level` の変更は **再起動なしで即時反映** されます（ホスト管理型マルチアプリで `runtimeLogging.level` が固定されている場合を除く）。`console.*` や `file.*` の変更は再起動が必要です。
- **有効なログレベル**：組み込みの `loggerLevels`（`fatal`・`error`・`warn`・`info`・`debug`・`trace`・`silent`）と、`logging.customLevels` に定義したカスタムレベルを受け付けます。
- **ファイル出力のオン・オフ**：スタンドアロン構成では `logging.file.enabled` は既定 `true` ですが、`false` への変更や `file.directory` の上書きが可能です（ホスト管理型 `runtimeLogging` のみ `storage/logs` とポリシーを強制します）。
- **ソース別ルーティングと CLI 出力先**：`logging.loggers.<source>` で `request` などの特定ソースを別ファイル名や別レベルに振り分けられます。CLI 実行時は `--json` 標準出力を汚さないよう `console.stream` が自動で `stderr` に切り替わります。
- **Pretty コンソールでの要約**：`console.pretty: true` の場合、`logger === 'request'` の `INFO` ログでは可読性のため `req`・`res`・`requestId` をコンソール表示から省略します（JSON Lines ファイルには全項目が残り、`DEBUG`・`WARN`・`ERROR` ではコンソールにも出力されます）。

### ファイル権限、容量上限、長文行の切り詰め

`@nocobase/logging` はログ保存時の安全性と容量保護を標準で備えています。

- **命名とパーミッション**：既定で `storage/logs/` に UTC 日付と 6 桁連番の `<name>.<YYYY-MM-DD>.<000000>.log` 形式で書き出します。ディレクトリは `0o700`、ファイルは `0o600` で作成され、**シンボリックリンクのログディレクトリは拒否** されます。
- **整数・上限チェック**：`file.retentionDays`・`file.maxFileSizeMB`・`file.maxTotalSizeMB` は正の安全な整数である必要があり、`maxFileSizeMB <= maxTotalSizeMB` が強制されます。
- **長大ログ行の圧縮**：シリアライズ後に `32 KiB` を超える行は `truncated: true` を付けて自動圧縮され、`requestId`・`logger`・`appId`・`workflowId` などの相関キーは保持されます。

## HTTP リクエストログと 2 層マスキング

### requestLoggingMiddleware の対象範囲とホワイトリスト

`@nocobase/app-server/logging` は `requestLoggingMiddleware` と `requestLogger(options)` を提供します。

- **対象範囲**：`/api` 以外のパスおよび `/api/healthz` は記録をスキップします。
- **安全パスと呼び出し元種別**：秘匿クエリを含み得る生 URL ではなくマッチしたルートパターン `safePath` を記録し、呼び出し元ヒント `caller`（`runner`・`agentRun`・`cli`・`mcp`・`apiKey`・`browser`・`anonymous`）、`res.status`、`res.contentLength`、`durationMs` を出力します。
- **パラメーターとヘッダーのホワイトリスト**：
  - `req.params` は検証拒否時にマスクされ、`req.query` は安全ルール（最大 20 キー、値 100 文字以内、ページング・短値・ID 規則）に一致するキーのみ残し、それ以外は破棄します。
  - `DEBUG` の開始ログとステータス `>= 400` の完了ログでのみ、許可ヘッダー（`x-role`・`x-hostname`・`x-timezone`・`x-locale`・`x-authenticator`・`x-data-source`・`x-request-source`・`referer`（オリジンのみ）・`user-agent`）を記録します。

### Pino 既定マスキングと無効化できない sanitizeLog

サーバーログは **独立した 2 層** で機密情報を保護します。

1. **第 1 層：Pino `defaultRedactPaths`**
   - トップレベルおよび 1 段ネスト `*.<field>` のワイルドカード対象は `password`、`password_confirmation`、`token`、`accessToken`、`refreshToken`、`apiKey`、`secret` の 7 項目です。
   - ヘッダーは `headers.*` のワイルドカードではなく **厳密なパス** のみ対象です：`headers.authorization`、`headers.Authorization`、`headers.cookie`、`headers.Cookie`、`req.headers.authorization`、`req.headers.Authorization`、`req.headers.cookie`、`req.headers.Cookie`。
2. **第 2 層：無効化できない `sanitizeLog()`**
   - `err` シリアライザーおよび `serializeJournalEntry()`（すべてのファイル・コンソール出力前）で必ず実行されます。
   - 秘密鍵パターンに一致するキー名、PEM 秘密鍵、`Bearer` / `Basic` トークン、URL 内認証情報、代表的なトークン接頭辞（`sk-`・`ghp_`・`github_pat_`・`glpat-`・`xox*-`・`npm_`・`fg*_`）を自動置換します。
   - `logging.redact: false` を設定しても第 1 層の Pino `redact` が無効になるだけで、**第 2 層の `sanitizeLog()` は常に有効** です。

## プログラム制御、カスタム Transport、検証テスト

`Logging` インスタンスと `@nocobase/logging` の追加 API：

- `logging.setLevel(level, loggerName?)`：実行時に全体または特定ソースのログレベルを変更。
- `logging.flush()` / `logging.close()`：バッファをフラッシュしストリームを終了。
- `createDiagnosticLogger()` と `readJournal()`（カーソル有効期限 5 分、1 回の読み取り上限 256 KiB）。
- **カスタム Pino `transport` の注意点**：`logging.transport` を指定すると `logging.file` と `logging.console` は無視され `stderr` に警告が出ます。ホスト管理型 `runtimeLogging` では `transport` 自体が除去されます。

単体テストでは `createSilentLoggingConfig()`、`createLogging()`、`sanitizeLog()` を使ってロガー出力とマスキングを検証します。

```ts
import { describe, expect, it } from 'vitest';
import { sanitizeLog } from '@nocobase/logging';

describe('log sanitization', () => {
  it('scrubs bearer tokens and secret prefixes unconditionally', () => {
    const sanitized = sanitizeLog({
      headers: { authorization: 'Bearer secret-token-123' },
      note: 'leaked key sk-live-abcdef123456',
    });

    const text = JSON.stringify(sanitized);
    expect(text).not.toContain('secret-token-123');
    expect(text).not.toContain('sk-live-abcdef123456');
  });
});
```
