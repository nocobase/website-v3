---
title: 外部データベースの接続
metaDescription: "NocoBase 3 で複数のデータベース接続を構成し、既存の外部データベース（external）へ接続するガイド：managed と external モードの違い、config.yml と connectionEnvironment() による名前付き接続の追加、外部 DB 向けのメタデータと命名マッピングの作成、業務コードおよび API での明示的な接続選択。"
---

1 つの NocoBase 3 アプリは同時に複数のデータベースへ接続できます。本アプリがテーブル構造を管理する追加の管理対象データベース（`managed`）を接続できるほか、CRM や ERP などの外部システムが構造を保守している既存データベース（`external`）も接続できます。接続名は `database/<接続名>/` ディレクトリに対応し、データベースタスクとコレクションの整理にのみ使用され、業務モジュール名やテナント分離ルールを意味するものではありません。

## 2 つの接続モード：`managed` と `external`

各接続は `schemaManagement` でテーブル構造の所有権を宣言します。

| モード | 構造の所有権 | 実行時および CLI の挙動 |
| --- | --- | --- |
| `managed`（既定） | 本アプリがテーブル構造を所有 | `database/<接続名>/migrations/` と `seeds/` でマイグレーションと初期データを管理します。1 つの物理データベースまたはスキーマに対応できる管理対象接続は 1 つだけで、同一対象への重複指定は拒否されます |
| `external` | 外部システムがテーブル構造を所有 | フレームワークが既存の物理テーブル構造を読み取り、`database/<接続名>/metadata/` の手書きメタデータを重ねます。起動時および `db apply --all` では自動的にスキップされ、マイグレーション、Seed、Builder DDL を明示実行するとエラーになります |

> [!IMPORTANT] `external` は読み取り専用の権限スイッチではありません
> `schemaManagement: 'external'` が禁止するのはアプリによる物理テーブル構造の変更（DDL）のみであり、データの書き込み自体は止めません。外部データベースを読み取り専用に制限したい場合は、データベースアカウントの権限（`SELECT` のみ付与）とアプリ層の認可ポリシーおよび公開 API 操作範囲の両方を引き締めてください。

## 名前付き接続を追加する

接続名に使用できるのは英数字、アンダースコア、ハイフンのみです（例：`analytics`、`externalCrm`）。

### 1. `config.yml` で接続を宣言する

追加する接続は `config.yml` の `database.connections` 配下へ直接記述できます（対応するデータベースドライバーはアプリの本番 `dependencies` にインストール済みである必要があります。[データベース接続と方言](connections-and-dialects.md) を参照してください）。

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # シナリオ A：本アプリが追加で管理するデータベース（統計用 DB など）
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # パスワードは環境変数 DB_ANALYTICS_PASSWORD で注入
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # シナリオ B：外部システムが構造を保守する既存データベースへ接続
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # パスワードは環境変数 DB_EXTERNAL_CRM_PASSWORD で注入
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. `server/config/database.ts` で独立した環境変数をバインドする（必要に応じて）

既定の `connectionEnvironment('main')` は `DB_*` 環境変数を `main` にのみバインドします。追加接続ごとに独立した環境変数接頭辞（`DB_ANALYTICS_*`、`DB_EXTERNAL_CRM_*` など）を割り当てたい場合や、コード側で接続の既定値を用意したい場合は、`server/config/database.ts` を編集します。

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

複数接続を設定する際は、次の 3 つの基本原則を守ってください。

- **別データベースを参照するためだけに `database.default` を変更しない**：プラグインのマイグレーション、組み込みテーブル、接続名を明示しない既定の読み書きはすべて `database.default` に従います。
- **2 つの `managed` 接続を同一の物理データベースまたはスキーマへ向けない**：別ホスト名エイリアス、シンボリックリンク、マイグレーション履歴テーブル名の変更だけではコレクション所有権を分離できません。`external` 接続はこの制限の対象外です。
- **設定変更後はまず検証を実行する**：`pnpm nocobase config check` を実行し、追加したすべての接続についてドライバーと疎通を確認します。

## シナリオ 1：既存の外部データベース（`external`）に接続する

外部 CRM データベースに次の 2 つの物理テーブルがすでに存在すると仮定します。

- `crm_customers`：`id`、`display_name`、`email`
- `crm_orders`：`id`、`order_no`、`customer_id`（`crm_customers.id` に関連）

接続は次の 3 ステップで完了します。

### ステップ 1：命名マッピング（`naming`）を設定する

`externalCrm` 接続に `naming: { underscored: true, tablePrefix: 'crm_' }` を設定すると、物理テーブル `crm_orders` は論理コレクション `orders` へ、物理カラム `customer_id` は論理フィールド `customerId` へ自動マッピングされます。以降のメタデータと Repository クエリではすべてこの論理名を使用します。

### ステップ 2：手書きメタデータ（`metadata/`）を作成する

アプリ実行時は既定で `database/<接続名>/metadata/<論理コレクション名>.json` を読み込み、物理データベースに不足しているタイトル、説明、論理リレーションを補完します（接続レベルの `metadataStore` でパスを変更することも可能ですが、自動生成される `collections/` ディレクトリは指定できません）。メタデータファイルは **既存構造を記述するだけで、テーブル、列、外部キーを作成することはありません**。Git にコミットして管理してください。

`database/externalCrm/metadata/customers.json` を新規作成します。

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM 顧客",
  "fields": {
    "displayName": { "title": "顧客名" },
    "email": { "title": "メールアドレス" }
  }
}
```

`database/externalCrm/metadata/orders.json` を新規作成します（`foreignKey` と `targetKey` にはマッピング後の論理フィールド名を指定します）。

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM 注文",
  "fields": {
    "orderNo": { "title": "注文番号" }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "顧客"
    }
  }
}
```

### ステップ 3：コレクションビューを生成し、外部のテーブル変更後に再同期する

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

このコマンドは外部データベースの物理構造と手書きメタデータを統合し、`database/externalCrm/collections/` へ出力します（`collections/` 配下の生成ファイルを手動編集しないでください）。

> [!TIP] 外部システムがテーブル構造を変更した後の同期手順
> 外部システム側でテーブルやフィールドが追加または削除されたら、必要に応じて `database/externalCrm/metadata/*.json` を更新し、`pnpm nocobase collections generate --connection externalCrm` を再実行したうえで、稼働中のアプリを再起動してメモリキャッシュを更新してください。不足フィールドの追加は外部システムの管理者側で対応し、`external` 接続にアプリのマイグレーションを追加しないでください。

## シナリオ 2：追加の管理対象データベース（`managed`）を運用する

本アプリが管理する追加データベース（`analytics` など）では、接続名に合わせて独立したディレクトリを作成します。

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

ディレクトリ名は設定上の接続名と一致している必要があり、タスクを持たない接続には空ディレクトリを用意する必要はありません。マイグレーションと Seed の書き方はメインデータベースと完全に同じです（[データベースマイグレーション](migrations.md) と [初期データとサンプルデータ](seeds.md) を参照）。コマンド実行時は `--connection` で対象接続を指定します。

```bash
# analytics 接続のみのマイグレーションと Seed をプレビューおよび実行（main には影響しない）
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# 当該接続のコレクションビュー整合性を検証
pnpm nocobase collections generate --connection analytics --check

# すべての管理対象接続を順に実行（既定接続が先、残りは接続名昇順。external 接続は自動スキップし初回失敗で停止）
pnpm nocobase db apply --all
```

アプリ起動時、既定接続（`main`）は既定でマイグレーションと Seed を自動実行し、その他の接続は既定で `autoRun: false` です。手動で `db apply` を実行した場合は `autoRun` 設定を無視します。

## 業務コードと API で接続を明示的に選択する

### サーバー側コードでのクエリ

アプリコンテナから `databaseManagerToken` を解決し、`db.connection('<接続名>')`（または短縮形の `db.repository('orders', 'externalCrm')`）で接続を明示指定したうえで、現在リクエストの認可ポリシー `RepositoryPolicy` をバインドします。

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **常に接続名を明示する**：接続名を省略すると `database.default` へフォールバックし、2 つのデータベースに同名テーブルがある場合に誤った接続を参照しやすくなります。リクエストハンドラー内で一時的な `DatabaseManager` や接続プールを新規作成しないでください。
- **リレーションクエリの権限検証**：`include('customer', ...)` は関連先コレクションの読み取り権限を自動付与しません。渡す `policy` には注文フィールドと関連する顧客フィールドの両方を許可する設定を含める必要があります（詳細は [Repository によるデータ読み書き](repositories.md) を参照）。

### HTTP API で外部接続を明示的に公開する

接続やメタデータを追加しただけでは HTTP API は自動公開されません。標準のクエリ API を外部へ公開する場合は、`defineRepositoryApiRoutes()` を使って `connection`、許可するアクション、読み取り専用ポリシーを明示的に指定します（この関数自体は認証ミドルウェアを含まないため、本番公開時は必ず認証と認可を組み合わせてください。詳しい使い方は [ルート](../server/routes.md) を参照してください）。

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## 接続をまたぐ場合の境界

- **トランザクションは接続をまたがない**：トランザクションが覆うのはその単一接続のみです（例：`db.connection('analytics').transaction(...)`）。`main` のトランザクション内で同時に `analytics` へ書き込んでもデータベース間の原子性は得られないため、明示的な補償処理や非同期同期機構を用意してください（詳細は [トランザクション](transactions.md) を参照）。
- **接続をまたぐリレーションクエリは非対応**：異なる 2 つの接続に属するコレクション同士をリレーション設定して直接 `include()` しようとしないでください。業務サービス側でそれぞれクエリを実行し、結果を組み合わせてください。
- **業務認可を一貫して適用する**：`managed` 接続でも `external` 接続でも、フロントエンドや外部呼び出しへ公開する場合は必ずアプリの認証と認可ポリシーを組み込んでください。

## 関連ドキュメント

- メインデータベースのドライバー、接続パラメータ、バージョン制限：[データベース接続と方言](connections-and-dialects.md)
- テーブル構造定義、マイグレーション、初期データ：[コレクションとフィールド](collections.md)、[データベースマイグレーション](migrations.md)、[初期データとサンプルデータ](seeds.md)
- Repository 読み書き、権限ポリシー、トランザクション：[Repository によるデータ読み書き](repositories.md)、[トランザクション](transactions.md)
- データ API の公開とサーバー設定：[ルート](../server/routes.md)、[サーバー › 設定](../server/configuration.md)
