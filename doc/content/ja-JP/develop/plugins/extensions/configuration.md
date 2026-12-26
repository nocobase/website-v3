---
title: 設定拡張
metaDescription: NocoBase 3 プラグインにおけるサーバー設定ファクトリ・クライアントオプション・DB テーブルの切り分け、nocobase.appConfig による自動配線と replaces、宿主動的変種の拡張、@nocobase/app-plugin-config/server/migration による安全な移行手順を解説します。
---

NocoBase 3 では、設定ファイルと最終組み立てエントリーは常にホストアプリが所有し、プラグインは副作用のない設定ファクトリ、マニフェスト宣言、独自の設定 API を通じて設定体系に参加します。`defineAppConfig()`・`writable`・`apply`・`planLeafPatch` などの基本は[カスタム設定](../../app/configuration.md)で解説しています。このページでは**プラグイン固有のパッケージ設計、自動配線、ホスト変種拡張、アップグレード移行規約**に絞って説明します。

## プラグインにおける 3 種類の設定境界

プラグインにパラメーターを追加する前に、どの境界に属するかを切り分けてください。

| 境界 | 所有とエントリー | 適した用途 |
| --- | --- | --- |
| **サーバー実行時設定（`AppConfig` セクション）** | プラグインが `defineAppConfig()` ファクトリをエクスポートし、ホストが `server/config/<name>.ts` で配線 | デプロイ環境パラメーター、資格情報、スイッチ、ライブ更新ポリシー、バックエンド切替 |
| **クライアントプラグインオプション** | `create<Name>ClientPlugin(options)` へ渡すコード引数 | フロントエンドの組み立て時カスタマイズ（項目非表示・既定遷移先など、`config.yml` には載せない） |
| **プラグイン独自 DB テーブル** | `database/migrations/` で作成するテーブル | 複数レコードを持つ業務エンティティ（ルール群、テンプレート、アカウント紐付け、チーム別設定） |

プラグインは `config.yml` を直接読み書きしたり `process.env` を直接参照したりしてはならず、ホストアプリで実行時 DB ストアが有効であることも前提にしてはいけません。

## 設定ファクトリのエクスポートと自動配線

プラグイン独自のセクションが必要な場合は、**純粋な設定ファクトリ＋`templates/server/config/*.ts`＋`nocobase.appConfig`** の組み合わせを使います。これにより `pnpm nocobase plugin register` / `unregister` がホストの `server/config/index.ts` を自動で配線・解除できます。

### 副作用のないファクトリとテンプレートの作成

独立した純粋モジュール（例：`server/config.ts`）を作成し、`./server` または `./config` から公開します。インポート時に接続開始・DB 参照・`process.env` 読み取りを行わないでください。

```ts
// server/config.ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReportsConfig {
  readonly defaultPageSize: number;
  readonly exportTimeoutMs: number;
}

export function defineReportsConfig(
  overrides: Partial<ReportsConfig> = {},
): AppConfigFactory<ReportsConfig> {
  return defineAppConfig<ReportsConfig>({
    defaults: {
      defaultPageSize: overrides.defaultPageSize ?? 50,
      exportTimeoutMs: overrides.exportTimeoutMs ?? 30_000,
    },
    fields: {
      defaultPageSize: {
        type: 'number',
        description: 'Default row count per report page.',
        examples: [20, 50, 100],
      },
      exportTimeoutMs: {
        type: 'number',
        description: 'Maximum export execution time in milliseconds.',
      },
    },
    writable: ['defaultPageSize'],
    apply: {
      defaultPageSize: 'live',
      exportTimeoutMs: 'restart',
    },
    public: ['defaultPageSize'],
    env: {
      REPORTS_DEFAULT_PAGE_SIZE: envInteger('defaultPageSize'),
      REPORTS_EXPORT_TIMEOUT_MS: envInteger('exportTimeoutMs'),
    },
    validate(value, context) {
      if (!Number.isInteger(value.defaultPageSize) || value.defaultPageSize < 1) {
        context.error('defaultPageSize', 'Expected a positive integer.');
      }
      if (!Number.isInteger(value.exportTimeoutMs) || value.exportTimeoutMs < 1_000) {
        context.error('exportTimeoutMs', 'Expected at least 1000 ms.');
      }
    },
  });
}

export const reportsConfig: AppConfigFactory<ReportsConfig> = defineReportsConfig();
```

続いて薄いテンプレートファイル `templates/server/config/reports.ts` を配置します。

```ts
// templates/server/config/reports.ts
import { reportsConfig } from '@acme/app-plugin-reports/server';

export default reportsConfig;
```

さらに `tsconfig.templates.json` を追加してプラグインの `typecheck` スクリプトへ組み込み、エクスポート変更による不整合を防ぎます。

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "noEmit": true },
  "include": ["templates/**/*.ts"]
}
```

### nocobase.appConfig・templates・replaces の設定

プラグインの `package.json` で `templates` を公開 `files` に含め、`nocobase.appConfig` を宣言します。

```json
{
  "name": "@acme/app-plugin-reports",
  "files": ["client", "server", "shared", "dist", "templates", "README.md"],
  "nocobase": {
    "appConfig": {
      "namespace": "reports",
      "configFile": "server/config/reports.ts"
    }
  }
}
```

主な規約は次のとおりです。

- `namespace` は camelCase のセクション名（`/^[a-z][A-Za-z0-9]*$/u`）とし、`config.yml` のトップキーおよび `server/config/index.ts` のキー名に一致させます。
- `configFile` は `server/config/` 直下の kebab-case `.ts` ファイル（`server/config/index.ts` 不可）で、テンプレート元は `templates/<configFile>` に固定されます。
- **別プラグインのセクション引き継ぎ（`replaces`）**：商用版や拡張プラグインがコミュニティ版プラグインの同一セクションを置き換える場合、`"replaces": "@acme/app-plugin-reports"` を指定すると `plugin register` 時に衝突なく所有権を移行します。
- **自動配線と自動解除**：`pnpm nocobase plugin register` はテンプレートを `server/config/<name>.ts` へコピーして `server/config/index.ts` の `defaultAppConfigs({ ... })` へ追加します。`unregister` はテンプレート未改変の場合のみ自動削除し、ユーザー編集済みファイルを保護します。

### requiredConfigSections による欠落チェック

`nocobase.appConfig` を設定していても、`defineServerPlugin()`（または `ServiceProvider` 静的プロパティ）に `requiredConfigSections` を併記してください。

```ts
import path from 'node:path';
import { defineServerPlugin } from '@nocobase/app-server/plugins';
import { ReportsProvider } from './provider.js';

export const reportsServerPlugin = defineServerPlugin({
  packageName: '@acme/app-plugin-reports',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['reports'],
  serviceProviders: [ReportsProvider],
});
```

ホストが手動で `server/config/index.ts` からセクションを削ってしまった場合も、`pnpm nocobase config check` が起動前に検出できます。既定テンプレート外の `requiredConfigSections` を宣言するプラグインは、`plugin register` で自動配線できるよう `nocobase.appConfig` と `templates/server/config/*.ts` を併せて同梱してください。

## サーバー読み取りとクライアント PublicAppConfig 規約

サーバープラグインでは `ServiceProvider.boot()` またはサービス層から `this.app.config.get<ReportsConfig>('reports')` を読み取ります。`register()` 内で `writable` セクションを読むと `CONFIG_READ_BEFORE_STORE` 警告が発生するため避けてください。

`defineAppConfig({ public: ['defaultPageSize'] })` でブラウザーへ値を公開する場合、クライアントエントリー（`client/index.ts`）に `PublicAppConfig` のモジュール拡張を同梱すると、ホスト側で追加設定なしに型補完が効きます。

```ts
// client/index.ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    reports?: {
      readonly defaultPageSize?: number;
    };
  }
}
```

クライアントプラグイン内では必ず `app.config.public.get('reports.defaultPageSize')` から参照し、サーバー値を `client.*` へ転記したり無認証エンドポイントから取得したりしないでください。

## プラグイン設定画面と防御的ルート設計

管理画面からオンライン編集させたい設定は、プラグイン自身が設定画面と保護された API を提供します。

### システム設定と個人設定の分離

責務に応じて正しいルート登録 API を選択します（[クライアント拡張](client.md)）。

- **アプリ全体の書き込み可能設定**：`defineSystemSettingsRoutes()` でシステム設定へ登録し、管理者権限で保護します。
- **個人ごとの設定**：`definePersonalSettingsRoutes()` で個人設定へ登録し、`AppConfig` ではなくユーザー設定（`userPreferences`）へ保存します。

### プラグインルートでの防御的な読み書き

ホストアプリは `config.store.type: none` や `@nocobase/app-plugin-config` 未登録の状態で動作することがあるため、設定ルートは次の防御実装を行ってください。

1. **読み取り時は任意メソッドの存在を確認**：`app.config.revisions?.().store`・`app.config.status?.()`・`app.config.items?.()` を参照し、`status?.store.name === 'none'` または `app.config.update` 不在時は 500 を返さず、現在の有効値と `storeEnabled: false`・`editable: false` を返して画面を読み取り専用表示にフォールバックさせます。
2. **書き込み時は `planLeafPatch` / `namedEntryConfig` + `toApiError` を使用**：
   - `planLeafPatch(app.config, 'reports', patch)` と `commitNamedEntryChanges(app.config, plan, { expectedRevision, actor, dryRun })` を使い、`[redacted]` スキップ・`null`／基準値の `unset` 変換・リビジョン競合チェックを共通化します。
   - 名前付きエントリ削除前に `findConfigReferences(app.config, group, name)` で他セクションからの参照を検査します。
   - 例外は `(await app.config.toApiError?.(error)) ?? error` へ変換し、`ConfigCapabilityProvider` 不在のテスト環境でも安全に動作させます。
3. **平文シークレットを返さない**：読み取りレスポンスはマスク済みの `app.config.items()` から組み立て、`layers({ redacted: false })` の結果をクライアントへ返さないでください。

## マルチバックエンドとホスト動的変種の拡張

### バックエンド選択パターン（default と backends）

複数のドライバーを切り替えられるプラグイン（ストレージ、キュー、外部プラットフォーム等）では、組み込みモジュールと同じ `default` + `backends` 構造を採用し、`ServiceProvider.register()` でレジストリトークンを公開して他プラグインからドライバー追加できるようにします。

```yaml
reports:
  default: local
  backends:
    local:
      driver: fs
      dir: storage/reports
    s3:
      driver: s3
      bucket: acme-reports
```

基本プラグインは自身が把握するドライバーのみを検証し、追加ドライバーは後述の変種宣言でフィールドと検証ロジックを拡張します。

### defineConfigVariant でホストの動的エントリを拡張する

他プラグインやフレームワークの動的名前付きエントリ群へ新しい変種を追加したい場合（例：`auth.authenticators.*` への Feishu ログイン追加、`notification.channels.*` への Feishu チャネル追加）、ホストセクションを改変せず `defineConfigVariant()` で変種を定義し、`defineServerPlugin({ configVariants: [...] })` に登録します。

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const feishuChannelVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'feishu',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    authenticator: {
      type: 'string',
      required: true,
      writable: true,
      // セクション横断参照：対応する認証器の削除前に findConfigReferences が依存を検出
      references: 'auth.authenticators',
      description: 'The Feishu authenticator whose app sends messages.',
    },
    appSecret: {
      type: 'string',
      secret: true,
      writable: true,
    },
  },
  validate(entry, context) {
    if (!entry.authenticator) {
      context.error('authenticator', 'Select an existing Feishu authenticator.');
    }
  },
});

export const feishuServerPlugin = defineServerPlugin({
  name: '@acme/app-plugin-feishu',
  configVariants: [feishuChannelVariant],
  serviceProviders: [/* ... */],
});
```

`resolveAppRuntime()` はセクション統合後に `registerPluginConfigVariants()` を自動実行します。変種内の `writable`・`secret`・`aliases`・`references`・`validate` は該当する識別値のエントリだけに局所適用され、ホストや他変種へ影響しません。

## 書き込み可能設定と既存シークレットのアップグレード移行

`writable` として公開した設定は、管理者が変更すると `configEntries` テーブルへ永続化されます。後続バージョンでパス名を変更・廃止する場合や、旧プラグインテーブルから設定ストアへ移設する場合は、`@nocobase/app-plugin-config/server/migration` のヘルパー関数をマイグレーション内で使用してください（インポート元は `/server` ではなく `/server/migration` です）。

これらの関数はトランザクション内で `configMeta.revision` をロックしながらストアテーブルを直接更新します。設定宣言の読み込みに依存せず、ストアテーブル未作成の環境では `'missing'` を返して安全にスキップします。

### 書き込み可能パスのリネームと削除

```ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '20260401000000-migrate-reports-config',
  async up(context) {
    // 1. パス名変更：暗号化エントリは旧パスで復号後、新パスを AAD として再暗号化
    //    移行先が既存なら既定でスキップ（'skipped'）。{ overwrite: true } で上書き可
    await renameConfigStoreEntry(
      context,
      'reports.pageSize',
      'reports.defaultPageSize',
    );

    // 2. 廃止パスの削除（暗号化エントリは復号せず直接削除）
    await removeConfigStoreEntry(context, 'reports.legacyMode');
  },
});
```

### プラグインテーブルからの初期投入（シークレット暗号化対応）

旧バージョンで独自テーブルに保持していた設定を実行時ストアへ移す場合は `seedConfigStoreEntries()` を使用します。

```ts
import { seedConfigStoreEntries } from '@nocobase/app-plugin-config/server/migration';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '20260402000000-seed-reports-config-store',
  async up(context) {
    const legacy = await loadLegacySettings(context);
    if (!legacy) return;

    await seedConfigStoreEntries(context, [
      {
        path: 'reports.defaultPageSize',
        value: legacy.pageSize,
        updatedBy: legacy.updatedBy,
      },
      {
        path: 'reports.webhookSecret',
        value: legacy.webhookSecret,
        // マイグレーション実行時は設定宣言がないため、機密パスには必ず secret: true を明示
        secret: true,
        updatedBy: legacy.updatedBy,
      },
    ]);
  },
});
```

`seedConfigStoreEntries()` 利用時の注意点：

- 機密パスには必ず `secret: true` を指定します。`secretsServiceToken` と `aad: [path]` で暗号化されて `sealedValue` へ保存され、`secrets.keys` 未設定時は `CONFIG_SECRET_REQUIRES_SEALED_STORE` で安全に失敗します。
- `value` に `null` や `undefined` は指定できません（上書き不要なパスは配列から省いてください）。
- 既定で冪等（既存パスは `'skipped'` となり管理者の保存値を上書きしない）であり、同一呼び出し内の重複 `path` は `CONFIG_PATH_INVALID` となります。

## 検証とテスト

プラグイン公開前に以下を検証してください。

1. **プラグイン検査とテンプレート型検査**：`pnpm --filter <pkg> check` を実行し、`typecheck` が `tsconfig.templates.json` をカバーしていることを確認する。
2. **ホスト結合確認**：検証アプリで `pnpm nocobase plugin register <pkg>` 後に次を実行する。

```bash
pnpm nocobase config check --strict
pnpm nocobase config manifest --json
pnpm nocobase config env
```

3. **フォールバックと移行の単体テスト**：Vitest で ① `config.store.type: none` 時の読み取り専用フォールバック、② `writable` ライブ更新と `subscribe` 発火、③ リネーム／シード移行における平文・暗号文処理と `revision` 更新を確認する。

## 関連ドキュメント

- アプリ側でのカスタム設定管理と保護設定ルート実装：[カスタム設定](../../app/configuration.md)
- 5 層エンジン・暗号化・リコンサイル・カスタムストア拡張：[設定読み込みの仕組み](../../framework/configuration-loading.md)
- 既定テンプレートの全セクション・環境変数・エラーコード：[設定リファレンス](../../reference/configuration.md)
- サーバー／データベース拡張：[サーバー拡張](server.md)、[データベース拡張](database.md)
