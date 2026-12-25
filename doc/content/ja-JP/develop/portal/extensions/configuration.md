---
title: 設定拡張
metaDescription: NocoBase 3 ポータルにおける package.json 静的メタデータ、AppConfig 実行時設定、業務テーブル、クライアントオプションの境界を整理し、副作用のない設定ファクトリと完全パッケージ名による自動配線、ライブ更新とアンインストール時の保持仕様を解説します。
---

ポータルはホストアプリの `AppConfig` 実行時設定基盤を共有し、標準プラグインとまったく同じ副作用のない設定ファクトリ、テンプレートファイル、`nocobase.appConfig` マニフェスト規約に従います。`replaces`、`defineConfigVariant`、防御的な設定ルート、書き込み可能設定の移行ルールは[設定拡張](../../plugins/extensions/configuration.md)、`defineAppConfig()`、`writable`、`apply`、`planLeafPatch` の基本は[カスタム設定](../../app/configuration.md)を参照してください。このページでは、ポータル固有の設定境界、自動配線、安全な読み取り、ライフサイクル上の保持セマンティクスを解説します。

## ポータルにおける設定の境界

ポータルへパラメーターを追加する前に、どの境界に属するかを明確に切り分けます。

| 設定の種類 | 配置場所と所有権 | 適した用途 |
| --- | --- | --- |
| **ポータル静的識別メタデータ** | `package.json` の `nocobase.title`、`nocobase.description`、`nocobase.portal` | ポータル名、説明、URL パスキー `key`、組み込みアイコン `icon`、トーン `tone`。起動時に `@nocobase/portal-metadata` で厳格検証（[ポータル構成](../start/portal-structure.md)を参照） |
| **サーバー実行時設定** | `server/config.ts` の `defineAppConfig()` ファクトリをホストの `server/config/<name>.ts` へ配線 | デプロイ環境パラメーター、外部連携シークレット、全体スイッチ、ライブ更新可能な閾値やポリシー |
| **ポータル業務テーブル** | `database/main/migrations/` で作成するテーブル | 複数レコードの業務ルール、倉庫マスタ、テンプレート、ロール別や業務エンティティ別のデータ（[データベース拡張](database.md)を参照） |
| **クライアントプラグインオプション** | クライアントプラグインファクトリへの引数 | ビルドまたは組み立て時のフロントエンド挙動スイッチ（`config.yml` には載せない） |

次の 2 つの制約を必ず守ってください。

- **変更可能なシークレットや閾値を `package.json` に書かない**：`nocobase.portal` は起動時に凍結される厳格な静的識別オブジェクトであり、未定義キーがあると `PortalManifestError` で起動失敗します。また `package.json` メタデータはクライアント側のルートマニフェストにも同梱されます。
- **ポータルのサービスやルートで `config.yml` や `process.env` を直接読まない**：環境変数のマッピングは `defineAppConfig({ env })` に宣言し、常に `AppConfig` 経由で統合済みの値を参照します。

## 副作用のない設定ファクトリと自動配線マニフェストのエクスポート

### `server/config.ts` と薄いテンプレートの作成

ポータル内に純粋な設定モジュール `server/config.ts` を配置します。このモジュールのインポート時にネットワーク接続、DB アクセス、`process.env` の直接参照を行ってはなりません。

```ts
// packages/app-portal-inventory/server/config.ts
import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface InventoryConfig {
  readonly defaultPageSize: number;
  readonly lowStockThreshold: number;
  readonly syncTimeoutMs: number;
  readonly webhookSecret?: string;
}

export function defineInventoryConfig(
  overrides: Partial<InventoryConfig> = {},
): AppConfigFactory<InventoryConfig> {
  return defineAppConfig<InventoryConfig>({
    defaults: {
      defaultPageSize: overrides.defaultPageSize ?? 20,
      lowStockThreshold: overrides.lowStockThreshold ?? 10,
      syncTimeoutMs: overrides.syncTimeoutMs ?? 15_000,
    },
    fields: {
      defaultPageSize: {
        type: 'number',
        description: 'Default item count per inventory page.',
        examples: [20, 50, 100],
      },
      lowStockThreshold: {
        type: 'number',
        description: 'Minimum quantity before raising a low-stock alert.',
        examples: [5, 10, 25],
      },
      syncTimeoutMs: {
        type: 'number',
        description: 'Maximum timeout in milliseconds for stock sync jobs.',
      },
      webhookSecret: {
        type: 'string',
        description: 'Shared secret for verifying warehouse webhook callbacks.',
      },
    },
    secret: ['webhookSecret'],
    writable: ['defaultPageSize', 'lowStockThreshold', 'webhookSecret'],
    apply: {
      defaultPageSize: 'live',
      lowStockThreshold: 'live',
      webhookSecret: 'live',
      syncTimeoutMs: 'restart',
    },
    public: ['defaultPageSize'],
    env: {
      INVENTORY_DEFAULT_PAGE_SIZE: envInteger('defaultPageSize'),
      INVENTORY_LOW_STOCK_THRESHOLD: envInteger('lowStockThreshold'),
      INVENTORY_SYNC_TIMEOUT_MS: envInteger('syncTimeoutMs'),
      INVENTORY_WEBHOOK_SECRET: envString('webhookSecret', {
        secret: true,
        required: false,
      }),
    },
    validate(value, context) {
      if (!Number.isInteger(value.defaultPageSize) || value.defaultPageSize < 1 || value.defaultPageSize > 100) {
        context.error('defaultPageSize', 'Expected an integer between 1 and 100.');
      }
      if (!Number.isInteger(value.lowStockThreshold) || value.lowStockThreshold < 0) {
        context.error('lowStockThreshold', 'Expected a non-negative integer.');
      }
      if (!Number.isInteger(value.syncTimeoutMs) || value.syncTimeoutMs < 1_000) {
        context.error('syncTimeoutMs', 'Expected at least 1000 ms.');
      }
    },
  });
}

export const inventoryConfig: AppConfigFactory<InventoryConfig> = defineInventoryConfig();
```

`server/index.ts` から `defineInventoryConfig`、`inventoryConfig`、`type InventoryConfig` を再エクスポートし、ポータル内に薄いテンプレートファイル `templates/server/config/inventory.ts` を追加します。

```ts
// packages/app-portal-inventory/templates/server/config/inventory.ts
import { inventoryConfig } from '@nocobase/app-portal-inventory/server';

export default inventoryConfig;
```

あわせて `tsconfig.templates.json`（`include: ["templates/**/*.ts"]`）を追加して `pnpm typecheck` に組み込むと、エクスポート変更による不整合を防げます。

### `package.json` と `server/plugin.ts` でのマニフェスト宣言

ポータルの `package.json` で `"templates"` を公開 `files` に含め、`nocobase` ブロックに `portal` と並べて `appConfig` を宣言します。

```json
{
  "name": "@nocobase/app-portal-inventory",
  "files": ["client", "server", "database", "dist", "templates", "README.md"],
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "ja-JP": "在庫管理"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    },
    "appConfig": {
      "namespace": "inventory",
      "configFile": "server/config/inventory.ts"
    }
  }
}
```

さらに `server/plugin.ts` に `requiredConfigSections` を宣言しておくと、ホスト側で手動編集によりセクションが欠落した場合も起動前に検出できます。

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['inventory'],
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `nocobase.appConfig.namespace` は camelCase のセクション名（例：`inventory`）とし、`config.yml` のトップレベルキーおよび `server/config/index.ts` のキー名と一致させます。
- `nocobase.appConfig.configFile` は `server/config/` 直下の kebab-case `.ts` ファイル（`server/config/index.ts` は不可）で、テンプレート元は `templates/<configFile>` に固定されます。

## 完全パッケージ名によるホストアプリへの自動配線

`plugin-registration.ts` は `isPluginPackageName` を通じて `app-plugin-*` と `app-portal-*` を同一パイプラインで処理するため、ポータルでも通常プラグインと同じ自動設定配線が動作します。

> [!IMPORTANT]
> `plugin register` および `plugin unregister` の実行時は、必ずポータルの**スコープ付き完全パッケージ名**（例：`@nocobase/app-portal-inventory`）を指定してください。短縮名は `@nocobase/app-plugin-*` へ展開されるためポータルパッケージに一致しません。

ホストアプリのルートから登録と検証を実行します。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --json
pnpm nocobase config env
```

- `plugin register` は `templates/server/config/inventory.ts` をホストの `server/config/inventory.ts` へコピーし、`server/config/index.ts` の `defaultAppConfigs({ ... })` にインポートとエントリを自動追加します。
- `pnpm nocobase plugin unregister @nocobase/app-portal-inventory` は、`server/config/inventory.ts` が未改変のテンプレートのままの場合のみ自動で削除し、ホスト側でカスタマイズされたファイルは保護します。

## ポータルのサーバーおよびクライアントでの安全な設定読み取り

### サーバールート、サービスでの読み取りと適用モード

NocoBase 3 では、設定アクセサーは `AppPluginApplication` の `app.config` としてサーバープラグインへ提供されます。

- **`definePortalApiRoutes` のルートハンドラー内でリクエストごとに読む**：`createRouter: (app) => ...` は `AppPluginApplication` を受け取ります。`writable` フィールドをルーター生成時のクロージャに固定せず、ハンドラー内で `app.config.get<InventoryConfig>('inventory')` を呼ぶことで、`apply: 'live'` の変更が即座に反映されます。

```ts
// packages/app-portal-inventory/server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';
import type { InventoryConfig } from './config.js';

const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);

    return new Hono<PortalApiEnv>().get(
      '/materials',
      authz.guard(MATERIALS.view),
      async (c) => {
        // apply: 'live' の更新を即時反映するためリクエストごとに読み取る
        const config = app.config.get<InventoryConfig>('inventory');
        const pageSize = config?.defaultPageSize ?? 20;
        const lowStockThreshold = config?.lowStockThreshold ?? 10;
        return c.json({
          data: [],
          meta: { pageSize, lowStockThreshold },
        });
      },
    );
  },
});

export default routes;
```

- **`ServiceProvider` とドメインサービスでフェーズと適用モードを守る**：
  - `ServiceProvider.register()` の中で `writable` セクションを読まないでください（`CONFIG_READ_BEFORE_STORE` が発生します）。`boot()`、ポータルの `start(onStop)`、または処理実行時に読み取り、必要に応じて `this.app.config` をドメインサービスへ渡します。
  - `apply: 'live'` の更新に追従する常駐リソースでは、ポータルの `start(onStop)` や `ServiceProvider.boot()` 内で `this.app.config.subscribe<InventoryConfig>('inventory', ...)` を登録し、`onStop` または `stop()` で解除します。
  - `apply: 'restart'` のフィールド（例：`syncTimeoutMs`）は起動時に読み取り、変更後はアプリ再起動で反映します。
- **クライアント公開設定**：`public` に列挙したキー（例：`defaultPageSize`）は、ポータルの `client/index.ts` で `declare module '@nocobase/app-client' { interface PublicAppConfig { inventory?: { readonly defaultPageSize?: number } } }` を宣言し、画面から `useClientApplication().config.public.get('inventory.defaultPageSize')` で参照します。機密値は決して `public` に含めないでください。

### ポータル無効化とアンインストール時の設定保持

ポータル管理画面からポータルを無効化またはアンインストールすると、常駐リソースが停止されてページと API へのアクセスが遮断されますが、**ポータルの設定セクションと保存済みの値は削除されません**。

- ホストの `server/config/inventory.ts`、`config.yml` の設定値、および実行時設定ストア `configEntries` に保存された `writable` 上書き値は、明示的に削除または移行するまで保持されます。
- ポータルを再有効化または再インストールすると以前の設定がそのまま復元されるため、環境設定やシークレットの再入力は不要です。
- 後続バージョンで `writable` パスを改名または廃止する場合は、`@nocobase/app-plugin-config/server/migration` を使って保存済みの上書き値と暗号化シークレットを安全に移行してください（[設定拡張](../../plugins/extensions/configuration.md)および[ライフサイクルとホスト統合](../lifecycle-and-host.md)を参照）。

## 関連ドキュメント

- プラグイン設定ファクトリ、`replaces`、`defineConfigVariant`、防御的設定ルート、書き込み可能設定の移行：[設定拡張](../../plugins/extensions/configuration.md)
- アプリ側でのカスタム設定宣言、読み取り、ライブ更新、CLI チェック：[カスタム設定](../../app/configuration.md)
- ポータルのサーバーエントリー、`ServiceProvider`、`definePortalApiRoutes`：[サーバー拡張](server.md)
- 複数レコードの業務ルールをポータルテーブルへ保存する境界：[データベース拡張](database.md)
