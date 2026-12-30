---
title: データベース拡張
metaDescription: defineServerPlugin による既定接続および名前付き接続のマイグレーション・シード宣言、プラグイン横断の名前順と不変規約、describeMigration テスト、Repository 公開、nocobase-db-manifests 配布境界を解説します。
---

プラグインは `defineServerPlugin({ baseDir, database })` を通じてマイグレーションとシードを提供し、ホストアプリが起動時または `pnpm nocobase db apply` で一括適用します。基本的なスキーマ定義・クエリ・マイグレーション API は[コレクションとフィールド](../../app/database/collections.md)・[データベースマイグレーション](../../app/database/migrations.md)・[初期データとサンプルデータ](../../app/database/seeds.md)・[リポジトリ](../../app/database/repositories.md)を参照し、本ページでは**プラグイン固有の宣言、複数接続、チェックサムマニフェスト、アップグレード／アンインストール境界**を解説します。

## `defineServerPlugin` でのデータベースリソース宣言

### 既定接続と名前付き接続（`connections`）

`--with database` でひな形を生成すると `database/migrations/`・`database/seeds/`（`.ts.example` 下書きは `.ts` へ改名して有効化）とマニフェスト生成スクリプトが用意されます。プラグインには `main/` 階層を置かず、`server/plugin.ts` で次のように宣言します。

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-notice-data',
  baseDir: path.resolve(import.meta.dirname, '..'),
  database: {
    // トップレベルの migrations / seeds はアプリの既定接続（database.default。名前が main とは限らない）へ適用
    migrations: './database/migrations',
    seeds: './database/seeds',
    // 特定の名前の接続を対象とする場合は connections で指定
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- トップレベルの `migrations` / `seeds` は常に `database.default` へ統合されます。初期データ不要なら `seeds` は省略可能です。
- 名前付き接続を対象にする場合は `database.connections` で接続名ごとに指定します（空エントリは `baseDir` 配下の `database/<connection>/{migrations,seeds}` を指します）。

### `baseDir` のソース時・ビルド後解決

`baseDir` は絶対パス、リソースパスは `./` 始まりかつ親ディレクトリ参照不可です。
- ソース実行（`server/plugin.ts`）ではプラグインルート配下の `database/migrations/`・`database/seeds/` を参照します。
- ビルド後実行（`dist/server/plugin.js`）では `dist/` 配下の `dist/database/migrations/`・`dist/database/seeds/` を参照し、両者間の自動フォールバックはありません。

ディレクトリ存在・宣言・App 登録（`server/plugins.ts`）・適用（`db apply`）はそれぞれ独立しており、DB 宣言だけで CRUD API やメニューは自動生成されません。

## 不変マイグレーションと決定論的シードの作成

### プラグイン横断の名前順と不変規約

```ts
// database/migrations/202611040020_notice_data_create_categories.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611040020_notice_data_create_categories',
  async up({ builder }) {
    await builder.createCollection('noticeCategories', (c) => {
      c.string('code', { length: 32 }).primary().notNull();
      c.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('noticeCategories');
  },
});

export default migration;
```

プラグインマイグレーションでは次の 3 原則を厳守してください。

- **グローバル一意な命名と順序**：同一接続上でアプリと全プラグインのタスクが統合され、**タスク `name` 昇順でグローバルに実行**されます（登録順ではなく、`packageName` は由来記録のみで順序や識別子に入りません）。ファイル名とエクスポート `name` を一致させ、タイムスタンプとプラグイン識別子を含めます。
- **マージ・公開済みマイグレーションは変更禁止**：履歴チェックサムはソーステキストの SHA-256 です。マージやベータ含むリリース後のファイルは整形やコメントも含め一切変更せず、後続タイムスタンプの新規マイグレーションで修正します。
- **自己完結させる**：動的に変化するモデル定義をインポートせず、`CollectionBuilder`（または必要時に `connection.notifySchemaChange()` で包んだネイティブ DDL）で明示記述します。

### 必須シードと任意のサンプルデータ（`sample` / `sampleDataToken`）

- **必須シード**：動作に不可欠な固定初期レコードのみを冪等投入します（管理者の編集を上書きせず、`ServiceProvider` 起動時にテーブル作成やシードを行わない）。
- **任意サンプルデータ**：デモ用データは `sample: true` シードへ分離し、初回起動および `app.sampleData` で制御します。他プラグインサービスを呼ぶ必要がある場合は `ServiceProvider.boot()` でプラグイン名付きジェネレーターを `sampleDataToken` へ登録します。

## サーバー内クエリと Repository の HTTP 公開

- **サーバー内クエリ**：`databaseManagerToken`（`@nocobase/db`）を解決し、論理コレクション定義とプレフィックスが適用される `database.repository<T>(collection, connection?)` を使います（`database.query()` はメタデータを介しません）。
- **HTTP 公開（`defineRepositoryApiRoutes`）**：許可アクションを `POST /api/{name}/{action}` として公開します。
  - `name` は camelCase コレクション名（`/^[a-z][a-zA-Z0-9]*$/`）とし、プラグイン名前空間は使わないでください。
  - `defineRepositoryApiRoutes()` は**認証・認可を自動付与しません**。必ず `authenticationToken` とサーバー側ポリシー（`buildRepositoryPolicy()` または `authz.database.authorizeRepository`）を適用し、`findMany.maxLimit` に上限を設定してください。

## インストール・アップグレード検証とマニフェスト配布

### `describeMigration` と `createDatabaseTest` によるテスト

`tests/database/` で `@nocobase/app-testing/server` を使い、実データベースに対して適用・ロールバック・再適用を検証します。

```ts
import { fileURLToPath } from 'node:url';
import { describeMigration } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

describeMigration('202611040020_notice_data_create_categories', {
  sources: [
    {
      packageName: metadata.name,
      directory: fileURLToPath(
        new URL('../../database/migrations/', import.meta.url),
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').toHaveField('code', {
      type: 'string',
      nullable: false,
      length: 32,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').not.toExist();
  },
});
```

他プラグインのコレクションに依存する場合は前提マイグレーションディレクトリも `sources` に追加します。シードや Repository 結合テストには同じエントリーの `createDatabaseTest()` を使います。

### `nocobase-db-manifests`・パッケージング・アンインストール境界

- **`nocobase-db-manifests` を維持**：TypeScript ビルド後に各出力ディレクトリへ `.manifest.json`（`sourceChecksum`・`artifactChecksum`）とマーカーを出力し、ソースとビルド済み JS で同一チェックサムを共有します。手動編集は厳禁で、不整合時はソースへフォールバックせず失敗します。
- **配布パッケージ境界**：公開アーカイブには `dist/database/` と `.manifest.json` を含め、`dist/` を覆い得る生の `database/` ソースは含めないでください。
- **アンインストールでテーブルは消えない**：`plugin unregister` / `remove` は既存スキーマやデータを削除しません。`db rollback` はアプリ全体のバッチ単位で動くためアンインストール手段としては使えません。

## 関連ドキュメント

- アプリ側のデータベース基盤：[コレクションとフィールド](../../app/database/collections.md)、[データベースマイグレーション](../../app/database/migrations.md)、[初期データとサンプルデータ](../../app/database/seeds.md)、[Repository によるデータ読み書き](../../app/database/repositories.md)
- サーバー入口とルート認可：[サーバー拡張](server.md)
- 構成、テスト、公開：[プラグイン構成](../start/plugin-structure.md)、[テスト](../delivery/testing.md)、[ビルドと公開](../delivery/build-and-publish.md)
