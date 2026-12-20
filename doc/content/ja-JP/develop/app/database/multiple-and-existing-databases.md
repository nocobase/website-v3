---
title: マルチ DB 接続と既存 DB 連携
metaDescription: NocoBase 3 で複数の管理対象接続と external 既存データベース接続を設定し、接続ごとのマイグレーションや手書きメタデータの整理、明示的な接続選択、接続間境界を扱います。
---

1 つのアプリで複数のデータベース接続を併用し、アプリ自身がスキーマを所有する管理対象（`managed`）接続と、CRM や ERP など外部システムが所有する既存データベース（`external`）接続を組み合わせられます。接続名は `database/<connection>/` に対応するもので、モジュールやテナントの自動分離を意味しません。

## 管理対象接続と外部接続の違い

各接続は `schemaManagement` でスキーマの所有権を宣言します。

| モード | スキーマの所有権と実行時の挙動 |
| --- | --- |
| `managed` | アプリがスキーマを管理します。マイグレーションとシードは `database/<connection>/migrations/` と `seeds/` に置きます。1 つの物理データベースまたはスキーマに対し管理対象接続は 1 つだけ設定でき、重複する管理対象先はタスク実行前に拒否されます。 |
| `external` | 別のシステムがスキーマを所有します。フレームワークは既存構造を読み取り、`database/<connection>/metadata/` の手書きメタデータを重ねます。起動時と `--all` はマイグレーションとシードをスキップし、外部接続を明示してマイグレーション、シード、Builder DDL を実行するとエラーになります。 |

`external` はスキーマ所有権の境界であり、読み取り専用の権限スイッチではありません。レコードの読み書き可否は引き続きデータベースの認証情報とアプリの認可に依存します。

## 複数のデータベース接続を設定する

`server/config/database.ts` の既存設定を保ったまま、管理対象接続 `analytics` や外部接続 `externalCrm` などの名前付き接続を追加します。データベースタスクで使う接続名には、英数字、アンダースコア、ハイフンのみ使用できます。

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
      analytics: {
        dialect: 'sqlite',
        filename: paths.storage('analytics.sqlite'),
        schemaManagement: 'managed',
        migrations: { autoRun: false },
        seeds: { autoRun: false },
      },
      externalCrm: {
        dialect: 'sqlite',
        filename: paths.storage('external-crm.sqlite'),
        schemaManagement: 'external',
        naming: { underscored: true, tablePrefix: 'crm_' },
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

設定時は次の点に注意してください。

- **接続先の分離**：2 つの管理対象接続が同じ物理データベースやスキーマを指さないよう、別々のファイルやサーバーを指定します。ホスト名の別名、シンボリックリンク、履歴テーブル名の変更だけではコレクションメタデータやスキーマ所有権は分離されません。外部接続は重複所有チェックの対象外です。
- **環境変数プレフィックス**：`connectionEnvironment('main')` は `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL`、`DB_FILENAME` を `main` のみに結び付けます。追加接続には独自のプレフィックス（例：`connectionEnvironment('analytics', 'DB_ANALYTICS')`）を宣言し、同じ `env` マップに統合します。デプロイ時の YAML（`config.yml`）や環境変数が既定値を上書きするため、コマンド実行前に解決後の接続先を確認してください。[アプリ設定とシークレット](../engineering/configuration-and-secrets.md) を参照してください。
- **ドライバーの自動読み込み**：公式ダイアレクトパッケージ（`@nocobase/db-*`）を `dependencies` にインストールして `dialect` を設定すると、`resolveDatabaseConfig()` で自動的に読み込まれるため、`drivers` への明示登録は不要です。カスタムダイアレクトのみ `drivers` に明示登録します。[データベース設定と互換性](database-configuration-and-compatibility.md) を参照してください。
- **既定接続の役割**：`analytics` や `externalCrm` を使う目的で `database.default` を変更しないでください。プラグインのマイグレーションやシード、接続名を省略した既定の読み書きはすべて `database.default` に従います。

## 管理対象接続ごとにマイグレーションとシードを整理する

管理対象接続ごとのディレクトリ配下にマイグレーションとシードを配置します。

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

ディレクトリを作成するだけでは接続は登録されません。ディレクトリ名は `server/config/database.ts` の設定と一致させる必要があり、独自タスクがない接続には空ディレクトリは不要です。各管理対象接続は独立したスキーマ、レコード、実行履歴を持ちます。

`database/analytics/migrations/202611040003_create_analytics_events.ts` を作成します。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040003_create_analytics_events',
  async up({ builder }) {
    await builder.createCollection('events', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('name', { length: 120 }).notNull();
      collection.datetime('createdAt').notNull();
      collection.index('createdAt');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('events');
  },
});
```

`events` に初期レコードが必要な場合は `database/analytics/seeds/` にシードを置きます。[マイグレーションとシードデータ](migrations-and-seeds.md) を参照してください。

### 明示した接続に変更を適用する

```bash
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics
pnpm nocobase collections generate --connection analytics --check
```

起動時は、無効化されていない限り既定接続のマイグレーションとシードが自動実行されますが、既定以外の接続は既定で `autoRun: false` です。複数接続で自動実行を有効にした場合、既定接続を最初に実行し、残りの接続を名前昇順で処理します（各接続内ではマイグレーションがシードより先です）。

手動コマンドは `autoRun` を無視します。`--all` と `--connection` は同時に指定できません。`pnpm nocobase db apply --all --json` は起動順序に従って全管理対象接続を実行し、外部接続をスキップし、最初の失敗で停止します（先行接続の変更はロールバックされません）。[CLI リファレンス](../../reference/cli.md) を参照してください。

## 既存のデータベースを接続する

外部システムが物理スキーマを所有している場合は、あらかじめテーブル、列、主キー、業務上の意味を所有者と確認します。例として次の物理テーブルが既に存在するものとします。

- `crm_customers`：`id`、`display_name`、`email`
- `crm_orders`：`id`、`order_no`、`customer_id`（`crm_customers.id` を参照）

メタデータファイルはこれらを記述するものであり、物理テーブルを作成することはできません。

### 命名マッピングと手書きメタデータを設定する

`externalCrm` に `naming: { underscored: true, tablePrefix: 'crm_' }` を設定すると、物理テーブル `crm_orders` は論理コレクション `orders` に、列 `customer_id` は論理フィールド `customerId` に対応します。メタデータと Repository では常にこの論理名を使います。

アプリのランタイムでは、外部接続のメタデータは既定で `database/<connection>/metadata/<name>.json` から読み込まれます。別のディレクトリを使う場合は接続レベルの `metadataStore` または共通の `database.metadataStore` を指定できますが、自動生成される `collections/` ディレクトリは指定できません。単独の `@nocobase/db` スクリプトではメタデータストアを明示設定する必要があります。[データベースエンジン](../../framework/database-engine.md) を参照してください。

`database/externalCrm/metadata/customers.json` を作成します。

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM customers",
  "fields": {
    "displayName": {
      "title": "Display name"
    },
    "email": {
      "title": "Email address"
    }
  }
}
```

`database/externalCrm/metadata/orders.json` を作成します。

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM orders",
  "fields": {
    "orderNo": {
      "title": "Order number"
    }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Customer"
    }
  }
}
```

タイトルや説明は物理スキーマにない業務情報を補います。`customer` リレーションは既存の列関係を記述するだけで、列や外部キーを作成したり過去レコードを修復したりしません。`foreignKey` と `targetKey` は論理フィールド名に合わせます。これらの手書き JSON ファイルはソース管理にコミットし、生成済みの `collections/` 配下を編集して設定を保持しないでください。

### コレクション情報を更新する

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

`database/externalCrm/collections/` 配下に生成される成果物は、物理スキーマと手書きメタデータを合成したものです。メタデータ編集や外部スキーマ変更のたびに再生成し、論理名、フィールド、リレーションを確認して、実行中のアプリも再読み込みしてください。不足している列は外部接続にマイグレーションを追加するのではなく、外部スキーマの所有者と解決します。

## 業務サービスで接続を明示的に選ぶ

コンテナから解決した `DatabaseManager` と、認可結果から得た `RepositoryPolicy` をサービス関数に渡し、既定以外の接続は必ず明示します。

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function listAnalyticsEvents(
  database: DatabaseManager,
  policy: RepositoryPolicy,
) {
  return database.connection('analytics').repository('events')
    .withPolicy(policy)
    .findMany({
      select: (s) => s.fields('id', 'name', 'createdAt'),
      sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
      limit: 20,
    });
}
```

外部接続でリレーションを含めて照会する場合も同様で、注文の選択フィールドと `customer` リレーションのフィールドの両方を許可するポリシーを渡します。

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function listCrmOrders(
  database: DatabaseManager,
  policy: RepositoryPolicy,
) {
  return database.connection('externalCrm').repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) => s.fields('id', 'orderNo')
        .include('customer', (customer) => customer.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

`database.repository('events', 'analytics')` でも接続を明示できます。省略すると `database.default` が使われるため、複数接続に同名テーブルがある場合は特に注意してください。リクエストごとに `DatabaseManager` や接続プールを新規作成しないでください。

読み取り専用の外部アクセスにする場合は、データベース認証情報とアプリが公開する操作の両方を制限します。`include()` はリレーションへの権限を付与しません。注文と顧客で別の業務スコープが必要な場合は別々のポリシーで照会してください。[データクエリとリポジトリ](querying-and-repositories.md) を参照してください。接続やメタデータを追加しただけでは HTTP エンドポイントは公開されません。HTTP 経由で公開する場合は [HTTP ルートと API](../server/routes-and-apis.md) に従い、`connection: 'externalCrm'`、許可操作、ポリシーを明示的に宣言してください。

## 接続をまたぐ場合の境界

- **トランザクションの範囲**：トランザクションは実行対象の接続だけに適用されます。`main` のトランザクション内で `analytics` にも書き込んでもアトミックにはならないため、補償処理や非同期同期を明示的に設計してください。[トランザクションと並行制御](transactions-and-concurrency.md) を参照してください。
- **接続間のリレーション不可**：2 つの接続をまたぐ結合を通常のコレクションリレーションとして定義しないでください。各接続を個別に照会し、業務サービス側で結果を合成します。
- **一貫した認可**：追加の管理対象接続や外部接続でも、必ず業務ポリシーによる認可を適用します。

## 確認する

- `analytics` のマイグレーションが `main` を変更しないこと、同名テーブルがあっても明示的な照会が意図した接続から取得することを確認します。
- 外部接続では、物理名と論理名の対応、フィールドとリレーションの照会、リレーション先欠損や外部削除時の挙動、実際の認証情報での書き込み制限を確認します。
- 外部接続で Builder DDL、マイグレーション、シードが拒否されることを確認し、低レベルクライアントでスキーマ所有権を回避しないでください。
- `pnpm nocobase config check` で接続設定を確認し、本番デプロイ前に実際のダイアレクトで型、主キー、権限、マイグレーションを検証してください。
