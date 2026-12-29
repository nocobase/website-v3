---
title: 設定拡張
metaDescription: "NocoBase 3 プラグイン設定の全体像を習得します。3 つの境界で適切な入口を選び、defineServerPlugin({ config }) と defineClientPlugin({ config }) でゼロテンプレート設定を宣言し、ホストのオンデマンド上書き、replaces による引き継ぎ、動的変種、設定ストアのアップグレード移行まで解説します。"
---

再利用可能なプラグインを開発する際、よくあるジレンマに直面します。プラグインのコードからは各ホストアプリの外部認証情報、タイムアウト閾値、UI カスタマイズ要件を事前に知ることはできません。一方で、プラグインがホストの `config.yml` を直接読み書きするべきではなく、プラグインを導入するたびにホストへ大量の設定ファイルを手動管理させるのも適切ではありません。

そこで NocoBase 3 では、プラグイン設定を「**プラグインが既定宣言を内蔵し、ホストは必要時のみ上書きする**」という両端対称のゼロテンプレート方式で設計しています。

- プラグインは `defineServerPlugin({ config })` の中でサーバー設定セクションをそのまま宣言し（ブラウザー専用のコードフックが必要な場合のみ `defineClientPlugin({ config })` にも対称に宣言）、**ホストリポジトリへテンプレートファイルをコピーする必要はありません**。
- ホストは `server/plugins.ts` と `client/plugins.ts` にプラグインを登録するだけで即座に利用でき、`config check`、`config env`、`config manifest` にも自動で組み込まれます。
- ホストが既定値の変更、ルール調整、フロントエンドコールバック差し替えを必要とする場合に限り、自身の `server/config/` または `client/config/` に同名セクションを作って上書きします。

アプリ側の `defineAppConfig()`、`writable`、`sectionSettings()`、クライアント 2 系統の基礎については [サーバー設定](../../app/server/configuration.md) および [クライアント設定](../../app/client/configuration.md) を参照してください。以下では公式の中立サンプルプラグイン **`@nocobase/app-plugin-config-example`（セクション名 `example`）** を使い、動作する両端の設定拡張、ゼロテンプレート導入、動的変種、商用版の引き継ぎ、アップグレード移行を順を追って解説します。

## 3 つの境界で正しい入口を選ぶ

プラグインにパラメーターやカスタマイズ機能を追加する前に、重複しない 3 つの境界で配置先を決めます。

| 要件の種類 | 唯一の配置先 | ホストの変更方法と実行時の読み取り |
| --- | --- | --- |
| **運用者や管理者が変更する設定**（`config.yml`、環境変数、`secret`、検証、オンライン保存が必要。バックエンドとフロントエンドのどちらで使うかを問わない） | `defineServerPlugin({ config })`（フロントエンドで読む項目には `public: true` を付与） | ホストは `config.yml` / `.env` / 設定画面で変更、または必要に応じて `server/config/<name>.ts` で上書き。サーバーは `app.config.get()`、クライアントは `app.config.public.get()` で読み取る |
| **ブラウザー専用の実行時既定値やシリアライズ不可のフック**（コールバック関数、クラスインスタンス、クライアントプラグイン配列） | `defineClientPlugin({ config })`（任意、不要なら省略） | ホストは必要に応じて `client/config/<name>.ts` で上書き。クライアントは `app.config.get()` で読み取る |
| **組み立て時の構造スイッチ**（プラグインが登録するルートやプロバイダーを制御） | `defineClientPlugin<TOptions>()` の `options` 引数 | ホストは `client/plugins.ts` の `configExample({ ... })` に記述 |

（複数の業務レコードを保存し、ページング検索や部門・ロール別分離を行いたい場合は、`database/migrations/` に業務テーブルを作成してください。`AppConfig` の対象外です。）

3 つの厳守事項：

- **`config.yml` の直接読み書きや `process.env` の直接参照を行わない**：環境変数はサーバー側 `defineAppConfig()` の `fields` で `env` を宣言し、実行時は常に `app.config` から読み取ります。
- **シークレットを `public` に入れない**：機密情報はサーバー専用に留めます。同一フィールドへの `public: true` と `secret: true` の併用は TypeScript の型チェックと起動時検証の双方で阻止されます。
- **実行時データベース設定ストアが常に有効だと仮定しない**：ホストは `config.store.type: none` で運用される場合があります。

## ステップ 1：サーバープラグインにゼロテンプレート設定を内蔵する

### 副作用のない設定ファクトリを書く

設定ファクトリは独立ファイル `server/config.ts` に配置し、`./config` と `./server` からエクスポートします。このファイルをインポートしただけで接続開始、DB アクセス、`process.env` の直接参照を行ってはなりません。

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // 静的デプロイパラメーター。変更には再起動が必要で管理画面からは編集不可
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // 自動でマスクおよび暗号化保存され、env も secret: true と任意指定を継承
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### `defineServerPlugin({ config })` に組み込む

`server/plugin.ts` でプラグイン内蔵のセクション（および内蔵の動的変種 `configVariants`）をそのまま宣言します。`templates/` や `tsconfig.templates.json` の作成、`package.json` への追加マニフェスト記述は一切不要です。

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // ホストがプラグインを登録すると自動有効化され、config check / env / manifest で自動認識
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- サーバー側 `ServiceProvider` は `register()` で書き込み可能セクションを読んではなりません（`CONFIG_READ_BEFORE_STORE` が発生します）。`boot()` または利用時に `this.app.config.get<ExampleConfig>('example')` で読み取ります。`liveMode` の既定値は `'read-on-use'` のため購読コードは不要です。メモリ上の常駐接続やキャッシュを能動的に再構築する必要がある場合のみ、`liveMode: 'subscribe'` を明示して `boot()` で購読、`shutdown()` で解除します。
- `requiredConfigSections` は**他のプラグインやフレームワークが所有する既存セクションに依存する場合**（例：拡張プラグインが `example` や `notification` セクションに依存する場合）に使います。プラグイン自身が `config` で持つセクションは自動登録されます。

## ステップ 2：クライアントでの読み取りとフロントエンド専用コード設定

### サーバー公開設定を読み取る（`app.config.public`）

プラグインのクライアントモジュールで `PublicAppConfig` を拡張し、`client/plugin.ts` から読み込むことで、ホストや下流プラグインにも完全な型補完を提供できます。

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### 必要に応じてブラウザー専用コードフックを宣言する（`defineClientPlugin({ config })`）

プラグインにブラウザー専用のコールバックフックやクライアントプラグイン配列が不要なら、この手順は省略できます。ホスト側で上書きできるフロントエンド既定値やコールバックを提供したい場合は、対称に `defineClientPlugin({ config })` へ組み込みます。

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

`client/plugin.ts` で `config` に既定設定を登録し、設定画面を「システム設定 › アプリケーション」カテゴリ配下に配置します。

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // ゼロテンプレートの既定設定。ホストの client/config/index.ts とサーバー client.* より低優先度
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## ステップ 3：ゼロテンプレート導入の検証、ホスト上書き、商用版による引き継ぎ

### ホストへのゼロテンプレート導入と動作画面

ホストアプリではプラグインを登録するだけで完了します（ホストの `server/config/` や `client/config/` に **`example.ts` テンプレートファイルを追加する必要はありません**）。

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

アプリを起動して「システム設定 › 設定サンプル」を開くと、読み取り専用の静的パラメーター、オンラインライブ更新、`[redacted]` シークレットのローテーション、既定プロバイダー参照、右側のリアルタイムプレビューをすぐに確認できます。

![システム設定 › 設定サンプル（基本設定）：ホストに設定テンプレートを一切作らずそのまま動作し、左側でサーバーの読み取り専用およびライブ更新パラメーター、右側でサーバー公開設定とクライアント設定フックのプレビューを表示する画面](/assets/develop/configuration/plugin-example-basic-zh.png)

この状態で `pnpm nocobase config manifest --section example` を実行すると、プラグインの全フィールド、公開チャネル、シークレット、動的変種が自動認識されていることを確認できます。

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

`pnpm nocobase config env` にも、プラグインが宣言したすべての環境変数が自動で並びます。

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### ホストのオンデマンド上書きとマージ優先順位

ホストが実際に既定値、ルール、フロントエンドフックをカスタマイズしたい場合のみ、該当ディレクトリに同名セクションファイルを作成して `index.ts` に登録します。

- **クライアントコードフックの上書き（ホスト `client/config/example.ts`）**：`defineExampleClientConfig(() => ({ formatTitle: (item) => \`[\${item.id}] \${item.title}\` }))` をエクスポートすれば、上書きしていない項目はプラグイン既定値がそのまま保持されます。
- **サーバーセクションの上書き（ホスト `server/config/example.ts`）**：
  - `.rules` を持たない軽量ファクトリ `defineAppConfig(() => ({ pageSize: 50 }))` をエクスポートした場合は、既定値のみがディープ上書きされ、プラグイン側の `fields`、`env`、`public`、`secret`、`writable`、`validate` はすべて保持されます。
  - `.rules` を含む完全ファクトリ `defineExampleConfig({ ... })` をエクスポートした場合は、ホストがセクションのルールとバリデーターを完全に引き継ぎます（検証が二重実行されることはありません）。

マージ優先順位（低から高）：
- **サーバー**：`プラグイン config < ホスト server/config/ < config.yml < データベースオンラインストア < 環境変数 < 単一プロセス内メモリ上書き`
- **クライアント**：`プラグイン config < ホスト client/config/ < サーバー client.*（シェル宣言済み項目）`

### 競合防止と商用版の引き継ぎ（`replaces`）

2 つの通常プラグインが同じセクション名を宣言すると起動時にエラーになります。派生プラグインや商用版プラグインがベースプラグインの同名セクションを引き継ぎたい場合（商用フィールドや検証ルールの追加など）は、`defineServerPlugin({ config })`（クライアント側は対称に `defineClientPlugin({ config })`）で `replaces` を明示宣言するだけで、ホストファイルを編集せずに引き継げます。

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

ベースプラグインと拡張プラグインの登録順にかかわらず引き継ぎ側が確実に優先され、拡張プラグインをアンインストールすると自動でベースプラグインのセクションへ戻ります。ホスト独自の上書きは常に最優先です。

## プラグイン設定画面と API の制約

プラグインが管理画面からオンライン編集を提供する場合は、[サーバー設定](../../app/server/configuration.md) の `sectionSettings()` を再利用し（マスキング、`config.store.type: none` 時の読み取り専用フォールバック、フィールド許可リスト、`[redacted]` のスキップ、楽観ロック検証、`ApiError` 変換を自動化）、次の 3 つの境界を守ってください。

- **システム設定と個人設定の区別**：アプリ全体の書き込み可能設定は `defineSystemSettingsRoutes()` でシステム設定へ登録し（[クライアント拡張](client.md) を参照）、サーバー側 `boot()` で `authz.resources.define()` により権限を定義します。個人設定は `definePersonalSettingsRoutes()` を使い、`AppConfig` ではなくユーザー設定に保存します。
- **フィードバックと監査**：フロントエンドの操作結果は常に `useToaster()` で通知します（失敗時は `errorToastOptions(error)` を併用）。書き込みルートには `describeAudit(false)`（`@nocobase/audit`）を付けて設定サービス自体のマスク済み監査ログとの重複を避け、読み取りルートには必要に応じて `describeRoute()` で `'x-agent-read-opt-out'` を宣言します。
- **平文シークレットを絶対に漏らさない**：レスポンスデータは必ずマスク済みの `settings.read()` または `config.items()` から生成し、`layers({ redacted: false })` をクライアントへ返さないでください。

## 動的名前付きエントリとプラグイン横断の変種拡張

### プラグイン内の動的エントリ群とクロスフィールド参照保護

同種または異種の名前付きエントリを複数管理するプラグイン（`@nocobase/app-plugin-config-example` の `example.providers.*` で `local` と `http` の 2 変種をサポートする例など）では、`dynamicEntries`、`variants`、`defineConfigVariant()`、`references` を組み合わせて宣言し、ルートで `namedEntryConfig()` と `findConfigReferences()` を使います。

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'must be an http:// or https:// URL.');
      }
    },
  },
);
```

`defineExampleConfig()` で `dynamicEntries`、`variants`、`defaultProvider.references: 'example.providers'` を有効にすると、管理者は「名前付きプロバイダー」タブでオンライン追加、変種フォームの切替、参照保護付きの削除を行えます。

![システム設定 › 設定サンプル（名前付きプロバイダー）：local（primary）と http（remote、シークレット設定済み）の異種プロバイダーをオンライン作成し、findConfigReferences() により使用中の既定プロバイダーの誤削除を防ぐ画面](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> 実際の組み込み製品プラグインでも、「システム設定 › メール」のマルチプロバイダー管理などが同じ `dynamicEntries` と `variants` の仕組みで実装されています。
>
> ![組み込みマルチ変種の実例：システム設定 › メールでも同じ動的グループと変種検証で複数メールサービスを管理](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

### プラグイン横断でホストの動的グループを拡張する（`configVariants`）

フレームワークや他プラグインが持つ動的グループ（`example.providers.*`、`auth.authenticators.*`、`notification.channels.*` など）へ新しい変種を追加したいときは、ホストの設定セクションを複製せず、変種をエクスポートして `defineServerPlugin({ configVariants })` に登録します。

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` は環境変数の読み込みと設定ストア接続の前に、すべてのプラグインの `configVariants` を自動で統合します。認証方式を追加する場合は `@nocobase/app-plugin-authentication/server` の `defineAuthenticatorVariant()` をそのまま利用できます。

## 書き込み可能設定とシークレットのアップグレード移行

管理者がオンラインで保存した書き込み可能値は、`configEntries` テーブルへ完全パス（例：`example.pageSize`）で永続化されます。後続バージョンで書き込み可能パスを改名・削除する場合や、旧業務テーブルの既存設定を実行時ストアへ移す場合は、`@nocobase/app-plugin-config/server/migration` のマイグレーションヘルパーを使います（`@nocobase/app-plugin-config` を `peerDependencies` に宣言してください）。

**マイグレーションの既定トランザクションは必ず維持し（`transaction: false` を設定しない）、**データ変更と `configMeta.revision` をアトミックにコミットしてください。テーブル未作成の新規データベースでは安全に `'missing'` が返ります。

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. 旧パスを改名（暗号化値は旧パスで復号してから新パスで再暗号化。新パスに既存値がある場合は 'skipped' を返す）
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. 廃止されたパスを削除
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. 旧業務テーブルから既存設定を移行する場合、機密パスには必ず secret: true を明示
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- 平文パスを直接シークレットパスへ改名しないでください（起動時に `CONFIG_STORE_UNSEALABLE` が発生します）。`seedConfigStoreEntries()` は空値（`null` / `undefined`）を無視し、既定で冪等（既存キーがあればスキップ、`{ overwrite: true }` 指定時のみ上書き）に動作します。また `secrets.keys` が未準備の状態で `secret: true` を処理すると `CONFIG_SECRET_REQUIRES_SEALED_STORE` で移行を中断します。

## 検証チェックリスト

プラグインの公開前に、次の 3 種類のテストを網羅しておくことを推奨します。

1. **サーバーのゼロテンプレートとストアテスト**：ホスト側にテンプレートがない状態で `config check` / `manifest` / `env` が自動機能すること、「環境変数 > 実行時ストア > 設定ファイル > 既定値」の優先順位、`publicValues()` にシークレットが含まれないこと、`config.store.type: none` における `sectionSettings()` の読み取り専用フォールバック、マルチ変種と `findConfigReferences()` の削除保護、設定ストア移行を確認します。
2. **クライアントのマージと型安全テスト**：`プラグイン config < ホスト client/config/ < サーバー client.*` の優先順位、`formatTitle` フックの上書き、`ClientAppConfig` のパス補完、`app.config.public` の分離を確認します。
3. **競合と引き継ぎテスト**：`replaces` なしで同名セクションが衝突した際に起動エラーになること、`replaces` 宣言時は登録順にかかわらず正しく引き継げること、ホストの `server/config/` が常に最優先の上書き権を持つことを確認します。

## 関連ドキュメント

- アプリ側のサーバーおよびクライアント設定ガイド：[サーバー › 設定](../../app/server/configuration.md)、[クライアント › 設定](../../app/client/configuration.md)
- プラグインのサーバーおよびクライアント拡張入口：[サーバー拡張](server.md)、[クライアント拡張](client.md)
- 5 層読み込みモデル、リコンサイルエンジン、組み込み設定セクション一覧：[設定読み込みの仕組み](../../framework/configuration-loading.md)、[設定リファレンス](../../reference/configuration.md)
- ポータル固有の設定境界とアンインストール時の保持仕様：[ポータル開発 › 設定拡張](../../portal/extensions/configuration.md)
