---
title: データベース拡張
metaDescription: "NocoBase 3 ポータルの server/plugin.ts で名前付きデータベース接続と複数接続ディレクトリを宣言し、不変マイグレーション、nocobase-db-manifests、インストール初期化シードの規約と、ライフサイクル実行および共有テーブル所有権を解説します。"
---

ポータルは NocoBase 3 の標準サーバープラグインと同じマイグレーション、シード、複数接続ランタイムを再利用しつつ、名前付き接続宣言、1 回限りのインストール初期化シード、ライフサイクル実行タイミング、共有テーブル所有権について固有の規約を持ちます。一般的なスキーマ定義 API、クエリ構文、接続設定は[データベース拡張](../../plugins/extensions/database.md)と[データベース接続と方言](../../app/database/connections-and-dialects.md)を、サーバールートとサービス構成は[サーバー拡張](server.md)を、状態遷移の全体像は[ライフサイクルとホスト](../lifecycle-and-host.md)を参照してください。

## `server/plugin.ts` での名前付きデータベース接続の宣言

ポータルの `server/plugin.ts` で `defineServerPlugin` の `database.connections` を宣言し、データベースタスクの提供元をホストアプリへ登録します。

```ts
// server/plugin.ts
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

- `packageName` はデータベースタスクの所有パッケージを示し、`package.json` の `name` と一致させます。
- `baseDir` は相対ディレクトリ解決の絶対ルートです。ソース実行時はパッケージルート、ビルド後の `dist/server/plugin.js` では `dist/` を指します。
- モジュールのインポート副作用としてテーブル作成やデータ書き込みを行わず、すべてのスキーマ変更と初期化をマイグレーションおよびシードに任せます。

### `main: {}` が意図的な設計である理由

`database.connections` の `main: {}` は接続文字列でも認証情報のプレースホルダーでもなく、新しいデータベースのプロビジョニング要求でもありません。ホストアプリが所有する名前付き接続 `main` に対して、このポータルが `baseDir` からの相対パスで次の既定ディレクトリからタスクを提供することを宣言します。

```text
database/main/migrations/
database/main/seeds/
```

一般化して、任意の名前付き接続 `<conn>` に空オブジェクトを指定すると `database/<conn>/migrations/` と `database/<conn>/seeds/` が既定パスになります。接続定義、データベースドライバー、認証情報、タスク設定はすべてホストアプリ側で管理します（詳細は[データベース拡張](../../plugins/extensions/database.md)および[データベース接続と方言](../../app/database/connections-and-dialects.md)を参照）。既存のフラット構成や履歴パスを維持したい場合は、相対パスを明示できます。

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

既定のディレクトリ構成に揃える目的だけで実行済みマイグレーションやシードを移動したり改名したりしないでください。履歴とソースチェックサムの検証が壊れます。

### 追加の名前付き接続の宣言

ポータルのデータをホスト側で用意した別のデータベース接続（例：`warehouse`）に保存する場合は、`database.connections` にキーを追加します。

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

追加の名前付き接続を扱う際は次の点に注意してください。

- **先にホスト側で接続とドライバーを設定する**：接続キーを宣言してもデータベースは自動作成されません。ホストアプリ側で接続設定と方言ドライバーを事前に用意する必要があります。
- **起動時 `autoRun` または完全なタスクプランの実行**：ポータルインストール時には宣言されたすべての接続でマイグレーションとシードが実行されます。起動時に自動適用するには対象接続のマイグレーションとシードで `autoRun` を有効にし、無効にしている場合は必要な全接続を含む完全な DB タスクプランを明示実行します。
- **複数接続をまたぐトランザクションは不可**：異なる名前付き接続間に分散トランザクションはありません。いずれかのタスクが失敗した場合、ポータルは利用不可のまま各接続の実行履歴が保持され、原因修正後に安全に再試行できます（詳細は[ライフサイクルとホスト](../lifecycle-and-host.md)を参照）。

## マイグレーション、業務シード、`nocobase-db-manifests`

### 不変ルールとマニフェスト生成

ポータルのマイグレーションとシードも、通常プラグインと同じ不変制約とグローバル実行順ルールに従います（[データベースマイグレーション](../../app/database/migrations.md)と[シードとサンプルデータ](../../app/database/seeds.md)を参照）。

- **実行済みマイグレーションとシードは編集や削除をしない**：ポータルが無効化またはアンインストールされた状態でも、ソースファイルはパッケージ内に残す必要があります。将来のアップグレード、再インストール、起動時検証でタスク名とソース SHA-256 チェックサムが照合されます。
- **`build` スクリプトに `nocobase-db-manifests` を維持する**：生成された `package.json` のビルドスクリプトは TypeScript コンパイル直後に DB マニフェストを出力し、`dist/` 成果物でもソースのタスク識別子とチェックサムを保持します。削除しないでください。

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### インストール初期化シードと業務シードの役割分担

ジェネレーターは `database/main/seeds/portal_<id>_installation.ts` を生成し、`@nocobase/app-plugin-multi-portal/server` の `seedPortalInstallation` を呼び出します。

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **1 回限りの冪等な初期化**：`seedPortalInstallation(context, manifest, false)` は `portalInstallations` テーブルに対象行が存在しない場合のみ未インストール行（`installed: false`）を作成し、既存のインストール状態や有効状態は上書きしません。
- **起動ごとの強制インストールに書き換えない**：実行済みシードを改変してポータルをリセットしたり起動時に強制インストールしたりしないでください。スタンドアロン構成で新規データベース初期化時に一部ポータルをプリインストールしたい場合は、ホスト固有の初期化シードで制御します（[ライフサイクルとホスト](../lifecycle-and-host.md)を参照）。
- **必須業務シードとデモデータを分離する**：業務シードにはポータルの稼働に不可欠な安定した基準データだけを冪等な形で入れます。デモやテスト用のサンプルデータは無条件実行の本番シードに混ぜず、明示的なデモ初期化フローまたはテストフィクスチャーに置いてください。

## ポータルライフサイクルにおける DB 実行とテーブル所有権

### インストール、アップグレード、アンインストールの DB セマンティクス

ポータルのデータベースタスクはマルチポータルのライフサイクルロック配下で実行され、インストール状態に厳密に連動します（6 状態遷移モデルと再試行手順の詳細は[ライフサイクルとホスト](../lifecycle-and-host.md)を参照）。

| ライフサイクル段階 | データベース実行の動作 |
| --- | --- |
| **インストール** | `dependencies` に宣言された前提ポータルがすべてインストール済みであることを検証し、宣言済みの全名前付き接続に対して未実行マイグレーションとシードを適用してから `start(onStop)` を呼び出します |
| **アップグレード** | アプリ再起動時、すでに `installed` 状態のポータルに対して**のみ**追加分の増分マイグレーションとシードを実行します。未インストールのポータルはコード更新だけでは自動インストールされません |
| **アンインストール** | 常駐リソースを停止して `installed` を `false` にしますが、**業務データ、設定レコード、マイグレーションとシードの実行履歴はすべて保持**し、テーブル削除やスキーマ巻き戻しは行いません |
| **失敗と再試行** | いずれかの接続でタスクが失敗すると状態を `failed`（`errorStep: 'database'`）に記録しつつ各接続の完了履歴を保持します。接続やスクリプトを修正後、正規の再試行フローから続行します |

> [!WARNING]
> 内部の `portal*` テーブルを手動で書き換えたり、タスク履歴を削除したり、チェックサムを改ざんして失敗状態を回避しないでください。

### 共有テーブルの単一所有原則

同一ホストのデータベース上で複数ポータルが共通のマスタデータを利用する場合（例：注文ポータルが在庫ポータルの品目テーブルを参照する）は、スキーマ所有権を明確に保ちます。

- **共有テーブルの所有者は 1 つのポータルに限定する**：提供側ポータルが対象テーブルとそのマイグレーションを単独で所有します。利用側ポータルで同じテーブルのマイグレーションを重複作成したり、提供側の内部実装ファイルを直接インポートしたりしてはいけません。
- **公開サービス契約または API 経由で連携する**：利用側ポータルは提供側が公開する `ServiceToken` または認証と認可された HTTP API を通じてデータへアクセスし、`PortalProvider.register()` の `dependencies` に前提ポータル ID を宣言します（あわせて `package.json` の npm パッケージ依存も宣言します）。詳細は[サーバー拡張](server.md)と[ライフサイクルとホスト](../lifecycle-and-host.md)を参照してください。
- **同一 DB の共有は認可の省略を意味しない**：同じ名前付き接続を共有していても、すべてのデータ読み書きは `c.var.authz.policy(...)` と `repository.withPolicy(policy)` で呼び出し元の権限とデータ範囲を検証する必要があります。`dependencies` の宣言によってデータアクセス権が自動付与されることはありません。

マイグレーションと永続化を実装したら、テストデータベースに対して正逆マイグレーション、作成から参照までの永続化、権限外の拒否パスを検証してください（[テスト](../delivery/testing.md)を参照）。

## 関連ドキュメント

- `ServiceToken` と `dependencies` によるポータル間の共有テーブル連携：[サーバー拡張](server.md)
- ポータルの 6 状態ライフサイクル、失敗時リトライ、アンインストール時のデータ保持：[ライフサイクルとホスト](../lifecycle-and-host.md)
- テスト用データベースでのポータルマイグレーションと永続性検証：[テスト](../delivery/testing.md)
- 汎用データベースマイグレーションと `describeMigration()` テスト：[データベースマイグレーション](../../app/database/migrations.md)
