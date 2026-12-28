---
title: 設定拡張
metaDescription: "NocoBase 3 ポータル固有の設定規約を解説。package.json#nocobase.portal の静的メタデータと実行時設定の境界、完全パッケージ名での登録、definePortalApiRoutes でのリクエストごとの読み取り、無効化・アンインストール時の設定保持仕様をまとめています。"
---

エンタープライズ版ポータルはホストアプリ上にマウントされる独立した業務ドメインであり、外部認証情報、タイムアウト閾値、機能スイッチなどの実行時設定を扱う必要があります。ポータルは標準プラグインとまったく同じ `AppConfig` 基盤を共有しており、設定ファクトリの実装、ゼロテンプレート登録、`sectionSettings()`、動的変種、設定ストア移行の仕組みは共通です（詳細は [プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md) および [サーバー設定](../../app/server/configuration.md) を参照してください）。

ただしポータルには、識別メタデータ、パッケージ登録方法、無効化・アンインストール時のライフサイクルの 3 点で通常プラグインと異なる固有規約があります。このページでは、プラグイン設定を理解したうえで押さえておくべきポータル特有の差分を解説します。

## 1. `nocobase.portal` の静的メタデータと実行時設定を切り分ける

ポータルには起動時に凍結される静的な識別メタデータの層があるため、実行時設定と混同しないでください。

| 設定の種類 | 配置場所と入口 | 適した用途 |
| --- | --- | --- |
| **ポータル静的識別メタデータ** | `package.json` の `nocobase.title`、`nocobase.description`、`nocobase.portal` | ポータル名、説明、URL キー `key`、アイコン `icon`、トーン `tone`（[ポータル構成](../start/portal-structure.md) を参照） |
| **実行時のサーバーおよびフロントエンド設定** | `defineServerPlugin({ config })`（フロントエンド参照項目には `public: true` を付与）および必要に応じた `defineClientPlugin({ config })` | デプロイパラメーター、外部認証情報、ライブ更新できる閾値、ブラウザー専用のコードフック |
| **ポータル業務テーブル** | `database/main/migrations/` | 複数レコードの業務ルール、テンプレート、ロール別に分離されたデータ（[データベース拡張](database.md) を参照） |

「システム設定 › ポータル」一覧に表示されるポータル名、説明、アイコン、トーンはいずれも `package.json` の静的識別メタデータに由来し、実行時 `AppConfig` から取得するものではありません。

![システム設定 › ポータル一覧：名称、説明、アイコン、トーンは package.json#nocobase.portal の静的メタデータに由来し、インストール状態や実行時設定とは分離されている](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

- **可変の実行時パラメーターやシークレットを `package.json` に書かない**：`nocobase.portal` は `@nocobase/portal-metadata` で厳格に検証されるため、未定義キーがあると `PortalManifestError` が発生します。またメタデータはクライアントのルートマニフェストにも同梱されます。
- **`config.yml` の直接読み書きや `process.env` の直接参照を行わない**：`defineAppConfig()` の `fields` で `env` を宣言し、実行時は `app.config` 経由で読み取ります。

## 2. ゼロテンプレート登録と完全パッケージ名での登録

ポータルの `server/plugin.ts` で、副作用のない設定ファクトリを `config` にそのまま渡します。ポータルパッケージ内に `templates/` ディレクトリを作ったり `nocobase.appConfig` を宣言したりする必要はありません（`package.json` にはポータル識別の `nocobase.portal` のみを残します）。

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> `plugin register` や `plugin unregister` を実行する際は、必ずポータルの**スコープ付き完全パッケージ名**（例：`@nocobase/app-portal-inventory`）を指定してください。短縮名は `@nocobase/app-plugin-*` へ自動展開されるため、ポータルパッケージを認識できません。

登録後は標準 CLI で設定を検証できます（ホストの `server/config/` と `client/config/` は変更不要で、上書きしたい場合のみ同名セクションファイルを手動作成します）。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. ポータルルートでの安全な読み取りと無効化・アンインストール時の保持

### `definePortalApiRoutes` 内でリクエストごとに読み取る

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` は `AppPluginApplication` を受け取ります。`writable` フィールドを `createRouter` 外側のクロージャにキャッシュせず、各リクエストハンドラー内で `app.config.get()` を呼び出してください。これにより `apply: 'live'` の変更が即座に反映されます（既定の `liveMode: 'read-on-use'` により手動購読は不要です）。

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // リクエストごとに読み取り、オンライン更新を即座に反映する
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

ポータルが常駐接続や定期実行クライアントを保持し、`start(onStop)` で設定をキャッシュする場合は、セクションで `liveMode: 'subscribe'` を明示宣言し、`app.config.subscribe()` で変更を監視して `onStop` で購読解除してください。

### 無効化およびアンインストール時に保存済み設定を削除しない

ポータル管理からポータルを無効化またはアンインストールすると、常駐リソースは停止され、すべてのページと API へのアクセスが遮断されますが、**ポータルの設定値は削除されません**。

![ポータルアンインストール確認ダイアログ：アンインストール時も業務データと実行時設定は保持され、再インストール時に自動で復元される](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- ホスト独自の上書きファイル、`config.yml` のセクション、管理者が `configEntries` テーブルへ保存した `writable` 上書き値はいずれもそのまま保持され、再有効化または再インストール時に自動で復元されます。
- 後続バージョンで書き込み可能パスを改名または廃止する場合は、標準プラグインと同じ `@nocobase/app-plugin-config/server/migration` のマイグレーションヘルパーで既存値と暗号化シークレットを移行してください（[プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md) および [ライフサイクルとホスト](../lifecycle-and-host.md) を参照）。

## 関連ドキュメント

- 両端ゼロテンプレート設定ファクトリ、上書きルール、動的変種、アップグレード移行：[プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md)
- アプリ側のサーバーおよびクライアント設定の基礎：[サーバー › 設定](../../app/server/configuration.md)、[クライアント › 設定](../../app/client/configuration.md)
- ポータルのサーバー入口とデータベース拡張：[サーバー拡張](server.md)、[データベース拡張](database.md)
