---
title: アプリ設定とシークレット
metaDescription: NocoBase 3 の 5 層設定優先順位、実行時ストアと config.locked、バージョン付き secrets.keys、config set --from-env や config get --explain、server/config/index.ts へのカスタム設定セクション追加を解説します。
---

NocoBase 3 は、型付きのコード既定値（`client/config/` と `server/config/`）、デプロイ用 YAML（`config.yml`）、任意の実行時データベースストア（`@nocobase/app-plugin-config`）、明示マッピングされた環境変数、プロセス限定の実行時上書きを組み合わせて設定を解決します。このガイドでは、5 層の優先順位、シークレットとロック管理、CLI での診断と更新、およびカスタムセクション（`reports.pageSize`）の追加方法を説明します。

## 設定の置き場所と 5 層の優先順位

| 場所 | 役割 |
| --- | --- |
| `config.example.yml` | コミット用のサンプル。新しい環境で用意すべきキーとプレースホルダーを示す |
| `config.yml` | 環境ごとのデプロイ設定（既定ファイルまたは `APP_CONFIG_FILE` で指定）。認証情報を含むため Git には入れない |
| `client/config/` | クライアント既定値（`app.ts`、`api.ts`、`auth.ts`）とコードで構築するクライアントプラグイン |
| `server/config/` | サーバー各セクションの既定値、環境変数対応、書き込み規則、検証、`public` 公開フィールド |
| `client/config/index.ts` と `server/config/index.ts` | `defaultAppConfigs()` でセクション群を統合してランタイムへ渡す |
| `server/config.ts` | `AppConfig` を生成し `config.yml`（または `APP_CONFIG_FILE`）を読み込む |

`server/config.ts` がローダーで、`server/config/` に各セクション定義があります。既定テンプレートの `server/runtime.ts` と `client/runtime.ts` がすでに接続済みのため、通常は各セクションと `index.ts` を保守します。

### 5 層の上書き優先順位

サーバー設定は低い優先度から高い優先度へ次の 5 層でマージされます。

```text
1. defaults    （server/config/*.ts のコード既定値）
2. deployment  （config.yml または APP_CONFIG_FILE、カスタムデプロイプロバイダー）
3. store       （実行時設定ストア。例：@nocobase/app-plugin-config のデータベースストア）
4. env         （各セクションの env で明示的に対応付けた環境変数）
5. runtime     （起動前に config.overrideRuntimeValues() で指定するプロセス限定の上書き）
```

プレーンオブジェクトは再帰マージされ、配列とスカラー値は上位層で置き換わります。

- **明示マッピングされた環境変数のみ有効**：セクションの `env` に定義された環境変数だけが効きます（例：`APP_SERVER_PORT` → `server.port`、`APP_LOG_LEVEL` → `logging.level`）。任意の変数名が自動で設定パスになることはありません。
- **YAML 内の変数展開はなし**：`config.yml` の `${NAME}` はリテラル文字列として読まれ展開されません。`pnpm nocobase config check` でも警告が出ます。
- **ブートストラップセクション**：`bootstrap: true` のセクション（`server`、`database`、`secrets`、`snowflake`、`config`）や `writable` 未指定のパスは実行時ストアに保存できず、`config.yml` か環境変数で設定します。
- **環境変数による上書き（`lockedByEnv`）**：対応する環境変数が設定されている間は `config.yml` と `store` の両方を上書きし、設定は読み取り専用（`lockedByEnv`）になります。

## シークレット（`secrets.keys`）と安全な CLI 書き込み

### `secrets.keys` のマスターキー

既定テンプレートの `server/config/secrets.ts` は `defineSecretsConfig()` を使い、コード既定値を持ちません。

```ts
// server/config/secrets.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineSecretsConfig,
  type SecretsConfig,
} from '@nocobase/app-server/secrets';

// 先頭を現行キーとするマスターキー一覧は config.yml または SECRETS_KEYS から供給します。
const secrets: AppConfigFactory<SecretsConfig> = defineSecretsConfig();

export default secrets;
```

`secrets.keys`（または環境変数 `SECRETS_KEYS`）はバージョン付きマスターキー配列（`version:key` 形式、現行キーを先頭に配置）を保持し、データベースや実行時設定ストアの機密値暗号化（AES-256-GCM）とモジュールキー導出に使われます。

- 新規環境では `pnpm nocobase config init --dialect sqlite` を実行して `config.yml` と初期 `secrets.keys` を生成します。
- 設定ソース（`config.yml` または `SECRETS_KEYS`）がないと `pnpm dev` は起動せず、`secrets.keys` がないと `pnpm start` は即座に終了します（`pnpm build` はシークレット不要です）。
- アップグレード時も `secrets.keys` を維持し、複数インスタンス間では同一のキー一覧を共有します。キーをローテーションする際は、新しい `version:key` を先頭に追加しつつ古いキーも残して既存暗号文を復号できるようにします。

### `config set --from-env` でシークレットを安全に書き込む

パスワードやシークレットをコマンドライン引数や Git に直接書かず、`--from-env` で環境変数から書き込みます。

```bash
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD --json
```

機密項目へ既存の環境変数名を `--from-env` なしで渡すと、CLI が誤操作を防いで修正を促します（文字どおりその名前を値にしたい場合のみ `--literal` を付けます）。複数の機密値を含む一括変更は `secrets.keys` を用意したうえで `pnpm nocobase config set --stdin < patch.json` を使います。

読み取り時の `pnpm nocobase config get` は機密値を `[redacted]` で伏せ、パスワード内蔵の接続 URL や同一シークレットの別コピーも自動でマスクします。

## 実行時設定ストアと `config.locked`

`@nocobase/app-plugin-config` が登録され既定データベース接続がある場合、実行時設定ストアは既定で `database` が有効です（無効化は `config.store.type: none` または `APP_CONFIG_STORE=none`）。システム設定画面や `--target store` で変更した書き込み可能設定がストアへ保存され、各稼働インスタンスへ反映されます（共有ノーティファイアーがあれば即時、なければ既定 30 秒の `config.sync.pollIntervalMs` 間隔でポーリング）。

### `config.locked` で設定項目をロックする

運用担当者は `config.yml` の `config.locked` にドット区切りパスやパターンを指定して、設定 UI や `--target store` からの変更を禁止できます。

```yaml
config:
  store:
    type: database
  locked:
    - logging.level
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

CLI から配列を設定する場合は `--json-value` を使います。

```bash
pnpm nocobase config set --json-value 'config.locked=["logging.level","audit.retentionDays"]' --target file
```

ロック対象パスに既存のストア上書きが残っている場合は、先にロックを外してからストア値を更新またはリセットしてください。内部ストアテーブル（`configEntries`、`configMeta`、`configNodes`）を直接読み書きしてはいけません。

### 対象レイヤーの明示と `config get --explain` による診断

値を変更する前に `config get <path> --explain --json` で現在どの層が勝っているか、ストア書き込みが可能か、推奨ターゲットは何かを確認します。

```bash
pnpm nocobase config get logging.level --explain --json
```

`--explain --json` は有効な `source`（`defaults`、`deployment`、`store`、`env`、`runtime`）、`baseValue` と `baseSource`、上位層に隠されている場合の `storeValue` と `shadowedBy`、`status`（`default`、`customized`、`pendingRestart`、`lockedByEnv`、`readonly`）、`recommendedTarget`、`storeWritable`、`revisions.file`、`revisions.store` を返します。

目的に応じて対象レイヤーを明示します。

| 目的 | コマンド | 対象レイヤー |
| --- | --- | --- |
| 全インスタンス共通のデプロイ基準値を変更する | `pnpm nocobase config set key=value --target file` | `deployment`（`config.yml`） |
| 再デプロイなしで稼働中の書き込み可能設定を変える | `pnpm nocobase config set key=value --target store` | `store` |
| 実行時の変更をデプロイ基準値へ戻す | `pnpm nocobase config unset key --target store` | `store` |
| `config.yml` からキーまたはマップ全体を削除する | `pnpm nocobase config unset path --target file`（マップ全体は `--entry`） | `deployment` |
| カスタマイズ一覧と各インスタンスの状態を見る | `pnpm nocobase config list --status customized` と `pnpm nocobase config status --json` | 有効値とクラスター状態 |
| 環境間で実行時変更を移行する | `pnpm nocobase config store export --file overrides.json` と `config store import overrides.json` | `store` |

既定の `--target auto` は書き込み可能かつ未ロックの項目をストアへ、ブートストラップ項目を `config.yml` へ振り分けます（両方が混ざるバッチは `CONFIG_MIXED_TARGET` で失敗するため、分割するか `--target file` を明示します）。`set` と `unset` は `--dry-run`、`--if-revision <rev>`（`REVISION_CONFLICT` 防止）、`--fail-on-shadowed`（環境変数に隠される場合に終了コード `2` と `CONFIG_SHADOWED`）に対応しています。反映状況は `takesEffect`（`now`、`restart`、`restartAll`、`shadowed`、`unchanged`）で確認してください。

## クライアントとサーバーの設定構成

### `config.yml` で既存設定を変更する

データベース接続と `secrets.keys` を保持したまま `config.yml` にマージします。

```yaml
client:
  app:
    title: My Reports

i18n:
  defaultLocale: zh-CN

logging:
  level: info
```

`client.app.title` は `client/config/app.ts` の既定値（`NocoBase`）を上書きし、`i18n.defaultLocale` はユーザー個人設定がない場合の既定言語を指定し（[クライアント多言語化](../client/localization.md) を参照）、`logging.level` はサーバーのログレベルを決めます（[サポートユーティリティ](../../framework/support-utilities.md) を参照）。

### クライアント設定（`client/config/`）

既定テンプレートは `client/config/` に `app.ts`、`api.ts`、`auth.ts` の 3 セクションを持ち、`client/config/index.ts` の `defaultAppConfigs()` で統合します。

```ts
// client/config/app.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

const app: AppConfigFactory<{ title: string }> = defineAppConfig(() => ({
  title: 'NocoBase',
}));

export default app;
```

コード構築が必要なプラグインインスタンスやコールバックは TypeScript に残し、環境ごとに変わるシリアライズ可能な値は `config.yml` の `client:` で上書きします。クライアント ServiceProvider では `this.app.config.get<string>('app.title', 'NocoBase')`（React では `useClientApplication().config`）で `client.` 接頭辞なしに参照します。`client.api.baseURL` を外部 API 用に流用しないでください。

### サーバー設定（`server/config/index.ts`）

`server/config/` にはランタイムと各プラグインの設定セクション（`app.ts`、`api.ts`、`database.ts`、`secrets.ts`、`server.ts`、`session.ts`、`auth.ts`、`authorization.ts`、`api-keys.ts`、`users.ts`、`client.ts`、`i18n.ts`、`logging.ts`、`concurrency.ts`、`message-broker.ts`、`realtime.ts`、`jobs.ts`、`queue.ts`、`scheduler.ts`、`caching.ts`、`drive.ts`、`mailers.ts`、`mail.ts`、`notification.ts`、`push.ts`、`agents.ts`、`snowflake.ts`、`spa.ts`、および `defineAuditConfig()`）があり、`server/config/index.ts` の `defaultAppConfigs({ ... })` でまとめます。

専用ファクトリー（`defineApiConfig()`、`defineAppDatabaseConfig()`、`defineAuthConfig()`、`defineSecretsConfig()`）があるモジュールはそれを優先し、アプリ独自セクションには `@nocobase/app-server/config` の `defineAppConfig()` を使います。

| フィールド | 役割 |
| --- | --- |
| `defaults` | 静的既定値オブジェクト、またはランタイムのパスやコンテキストを受け取るファクトリー関数 |
| `env` | セクション内フィールドへの環境変数対応付け、型、説明 |
| `validate` | マージ後の最終値を検証し、`context.error()` でエラーを報告 |
| `public` | `config.public.get()` でブラウザーへ公開してよい末端パス |

ブラウザーはクライアント設定の `config.get('app.title')` と、サーバーの `public` 公開項目を読む `config.public.get('i18n.defaultLocale')` の 2 系統を使います。どちらもブラウザーへ送信されるため、データベースパスワード、セッションキー、メール認証情報は決して公開しないでください。

## カスタム設定セクションを追加する

検証付きの `reports.pageSize`（1 から 100 の整数、既定 `20`）を追加し、`REPORTS_PAGE_SIZE` とクライアント公開へ接続します。

### 定義して `server/config/index.ts` に登録する

`server/config/reports.ts` を作成します。

```ts
// server/config/reports.ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReportsConfig {
  pageSize: number;
}

const reports: AppConfigFactory<ReportsConfig> = defineAppConfig({
  defaults: { pageSize: 20 },
  env: {
    REPORTS_PAGE_SIZE: envInteger('pageSize', {
      description: 'Default report page size, from 1 to 100.',
    }),
  },
  public: ['pageSize'],
  validate(value, context) {
    const size = value.pageSize;
    if (
      typeof size !== 'number' ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 100
    ) {
      context.error('pageSize', 'Must be an integer from 1 to 100.');
    }
  },
});

export default reports;
```

既存のセクションを保ったまま `server/config/index.ts` に 3 か所追加します。

1. `import reports from './reports.js';` を追加する。
2. 明示的な `AppConfigFactory<{ ... }>` 型に `reports: ReturnType<typeof reports>;` を追加する。
3. `defaultAppConfigs({ ... })` の引数オブジェクトに `reports` を追加する。

`config.example.yml` に既定値を記載し、各環境では `config.yml` で上書きします。

```yaml
reports:
  pageSize: 30
```

### サーバーとクライアントで読み取る

サーバー側では `config.get<number>('reports.pageSize')` をサービスヘルパーで参照します（HTTP 境界でのリクエスト検証も引き続き必要です。[リクエスト検証とエラー処理](../server/validation-and-errors.md) を参照）。

```ts
// server/services/report-options.ts
import type { AppConfigAccessor } from '@nocobase/app-server/config';

export function resolveReportPageSize(
  config: AppConfigAccessor,
  requested?: number,
): number {
  const size = requested ?? config.get<number>('reports.pageSize');
  if (
    typeof size !== 'number' ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 100
  ) {
    throw new Error('Report page size must be an integer from 1 to 100.');
  }
  return size;
}
```

クライアント側では `PublicAppConfig` を型拡張して `config.public.get()` で読み取ります。

```ts
// client/types/public-config.d.ts
import '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    reports: { pageSize?: number };
  }
}
```

```ts
// client/hooks/use-report-page-size.ts
import { useClientApplication } from '@nocobase/app-client';

export function useReportPageSize(): number | undefined {
  return useClientApplication().config.public.get('reports.pageSize');
}
```

## 設定の検証と反映タイミング

起動前にスキーマ、環境変数マッピング、整合性をオフライン検証します。

```bash
pnpm nocobase config env
pnpm nocobase config manifest --section reports --json
pnpm nocobase config variables --json
pnpm nocobase config check --no-connect
```

開発環境でファイル書き込み、環境変数上書き、検証エラーを確認します。

```bash
pnpm nocobase config set reports.pageSize=30 --target file
pnpm nocobase config get reports.pageSize --explain --json
REPORTS_PAGE_SIZE=40 pnpm nocobase config check --no-connect --json
REPORTS_PAGE_SIZE=0 pnpm nocobase config check --no-connect --json
```

変更の反映方法はレイヤーと利用側によって異なります。

- **実行時ストア書き込み（`--target store`）**：即時反映（`takesEffect: "now"`）、または再起動要否を `restart` や `restartAll` で通知します。
- **`config.yml` や起動環境変数の編集**：`pnpm nocobase config check` を通してからアプリを再起動し、ブラウザーページを再読み込みします。
- **`client/config/` や `server/config/` の TypeScript 編集**：開発時は `pnpm dev` で反映し、本番では再ビルドしてリリースします。
- **初期化専用値とユーザー個人設定**：`users.initialAdmin` は空のユーザー表の初回初期化時のみ使われ、保存済みの言語やテーマの個人設定はアプリ既定値より優先されます。

詳細は [設定リファレンス](../../reference/configuration.md)、[CLI リファレンス](../../reference/cli.md)、[マルチインスタンスとクラスター対応](cluster-adaptation.md) を参照してください。テンプレート実装：[config.example.yml](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/config.example.yml)、[client/config/index.ts](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/client/config/index.ts)、[server/config/index.ts](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/server/config/index.ts)。
