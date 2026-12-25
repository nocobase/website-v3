---
title: コレクションとフィールド
metaDescription: "NocoBase 3 Collection Schema Builder 完全リファレンス：CollectionBuilder のトップレベル操作、Collection とテーブル変更の設定、19 種類のフィールド型とクロス DB 物理マッピング、フィールドチェーン修飾子、制約と部分インデックス、4 種類のリレーション、ビューとマテリアライズドビュー、8 種の方言機能マトリクス、実行時の構造検査とメタデータ保守。"
---

NocoBase 3 において **Collection** は業務データテーブルの論理モデルであり、`CollectionBuilder` はテーブル、フィールド、制約、インデックス、リレーション、ビューを宣言および進化させるための統一 Schema Builder です。永続的なスキーマ変更は [テーブル作成とマイグレーション](migrations.md) に記述し、マイグレーションコンテキストから提供される `builder` を通じて実行してください。

Knex.js の Schema Builder に慣れている方であれば、本ページを `CollectionBuilder` の完全な API リファレンスとして参照できますが、まず次の 3 つの重要な違いを押さえておいてください。

1. **論理名への統一**：すべてのテーブル名、フィールド名、制約対象、リレーションキー、構造化ビューには論理名（例：`orderItems`、`customerId`）を渡し、物理テーブル名と物理カラム名は命名戦略によって決定論的に導出されます。
2. **2 層モデル**（物理スキーマ + 補足メタデータ）：物理テーブル、カラム、主キー、一意制約、外部キー、インデックスはデータベース側を正とします。論理フィールド型（`enum`、`datetimeTz`、`json` など）、リレーション定義、楽観的ロック、`title`、`description` のようにデータベースだけでは完全に表現できない情報は補足メタデータに保存され、Builder が自動的に同期します。
3. **クロス DB 機能と安全なプレビュー**：すべての実行メソッドは `BuilderResult` を返し、`dryRun`、`previewSql`、`warnings`（方言のダウングレードやスキップの通知）、`impact`（破壊的影響レベル）、`strict` モードを標準で備えています。

---

## コアモデルと規約

### 物理スキーマ、補足メタデータ、解決パイプライン

実行時に Collection を解決する計算式は次のとおりです。

```text
物理スキーマ（SchemaInspector による検査）
  + 補足メタデータ（CollectionMetadataStore）
  + 接続および Collection の命名規則（underscored、tablePrefix）
  = 解決済み CollectionDefinition
```

- **物理テーブルの存在が唯一の根拠**：物理テーブルが存在しない場合、メタデータストアに同名ドキュメントが残っていても `connection.collections.get(name)` は `undefined` を返します。
- **責務の境界**：テーブル、カラム、制約、インデックス、ビュー構造を変更する場合は `builder` を使用します。物理構造を変更せずにアプリケーション層の `title`、`description`、楽観的ロック、フィールド論理型の補足、リレーションメタデータのみを更新する場合は `connection.collectionMetadata` を使用します。

### 論理名、物理名、自動命名規則

名前の変換は `DefaultNamingStrategy` によって決定論的に実行されます（既定は `underscored: true`、`tablePrefix: ''`）。

```text
normalized(name) = underscored ? snake_case(name) : name
物理テーブル名   = tablePrefix + normalized(collectionName)
物理カラム名     = normalized(fieldName)
自動インデックス名 = truncate63("idx_" + 物理テーブル名 + "_" + 物理カラム名リスト.join("_"))
自動外部キー名   = truncate63("fk_" + 物理テーブル名 + "_" + 物理カラム名リスト.join("_") + "_" + 参照先物理テーブル名)
```

- **63 文字での切り詰め**：自動生成されるインデックス名、主キーや一意制約名、外部キー名が 63 文字を超える場合、PostgreSQL などの識別子長制限に適合するよう切り詰められ、安定した FNV-1a Base36 ハッシュ接尾辞が付与されます。本番マイグレーションの重要なインデックスや制約では、引き続き `name` を明示指定することを推奨します。
- **物理名の上書き禁止**：Collection 定義では `tableName`、フィールド定義では `columnName`、Builder ではカスタム `namingStrategy` がいずれもサポートされていません。これらを渡すと即座にエラーが送出されます。
- **Collection 間参照と Query の境界**：外部キー、リレーション、構造化ビューは **参照先 Collection 自身の有効な命名規則** に従って物理名を解決します。一方、[Query による低レベルクエリ](query.md) は接続レベルの命名変換のみを適用し、Collection レベルの `naming` 上書きは参照しません。

### builder の取得と 3 つの記述スタイルの使い分け

データベースマイグレーションでは `MigrationContext` から `builder` を直接分割代入します。ツールスクリプトや統合テストでは、接続から `connection.builder`（または `database.builder(connectionName?)`）を取得します。

```ts
// 1. マイグレーション内（永続的なスキーマ変更に推奨）
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.increments('id');
      collection.string('orderNo', { length: 64 }).notNull().unique();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});

// 2. 実行時またはテスト内（DatabaseConnection 経由）
const builder = connection.builder;
```

`CollectionBuilder` は 3 種類の宣言形式をサポートしています。

| 記述スタイル | 入口 | 適した用途 |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | 手書きの TypeScript マイグレーションおよびテスト（本ページの既定スタイル、Knex に最も近い書き心地） |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | HTTP/CLI ペイロード、設定ファイル、動的に生成される定義オブジェクト |
| **Operation DSL** | `builder.apply(operations, options)` | シリアライズ、プロセス間転送、一括 dry-run プレビュー、監査が必要な変更計画 |

---

## CollectionBuilder のトップレベル操作

`CollectionBuilder` の変更系メソッドはすべて非同期で、統一的に `Promise<BuilderResult>` を返します。特記がない限り、最後の引数として省略可能な `BuilderExecOptions` を受け取ります。

### createCollection

```ts
builder.createCollection(
  name: string,
  input: CollectionDefinition | ((collection: CollectionDefinitionBuilder) => void),
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

データテーブルを作成し、定義内の補足メタデータを同期します。コールバック関数（Fluent DSL）またはプレーンオブジェクト（Object DSL）を受け取ります。

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('注文');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection
    .decimal('amount', { precision: 12, scale: 2 })
    .notNull()
    .defaultTo(0);
  collection
    .enum('status', { values: ['draft', 'paid', 'cancelled'] })
    .notNull()
    .defaultTo('draft');
  collection.boolean('isUrgent').notNull().defaultTo(false);
  collection.json('metadata').nullable();
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
  collection.datetimeTz('createdAt').notNull();

  collection.index(['status', 'createdAt'], {
    name: 'idx_orders_status_created_at',
  });
});
```

`{ ifNotExists: true }` を指定すると、対象の物理テーブルがすでに存在する場合にテーブル作成をスキップします。ただし、`ifNotExists` は **作成をスキップするだけで、既存テーブルの構造を新しい定義に自動同期することはありません**。

### createCollections

```ts
builder.createCollections(
  inputs: readonly Array<{ name: string; definition: CollectionDefinitionInput }>,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

配列の順序に従って複数の Collection をまとめてコンパイルおよび作成します。相互に関連するテーブル群の初期化に適しています。

```ts
await builder.createCollections([
  {
    name: 'customers',
    definition: (collection) => {
      collection.increments('id');
      collection.string('name', { length: 120 }).notNull();
    },
  },
  {
    name: 'orders',
    definition: (collection) => {
      collection.increments('id');
      collection.integer('customerId').unsigned().notNull();
      collection.foreignKey('customerId', {
        references: { collection: 'customers', fields: ['id'] },
        name: 'fk_orders_customer',
        onDelete: 'restrict',
      });
    },
  },
]);
```

`createCollections` は入力順どおりに厳密に実行され、自動トポロジカルソートは行いません。外部キーから参照される親テーブルを先に並べてください。

### alterCollection

```ts
builder.alterCollection(
  name: string,
  input: CollectionAlterDefinition | ((collection: CollectionAlterBuilder) => void),
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

既存の Collection に対して複数の変更（カラム追加、変更、削除、インデックスや制約の追加と削除、楽観的ロックの設定と解除）をまとめて実行します。

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode');
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
});
```

コールバック引数は `CollectionAlterBuilder` です。詳細は [テーブル変更専用メソッド](#テーブル変更専用メソッド) を参照してください。

### dropCollection

```ts
builder.dropCollection(
  name: string,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

物理テーブルを削除し、対応する補足メタデータドキュメントをクリーンアップします。破壊的な操作であるため、`BuilderResult.impact` には `destructive` が記録されます。

```ts
await builder.dropCollection('obsoleteOrders', { ifExists: true });
```

`{ ifExists: true }` を渡すと `DROP TABLE IF EXISTS` にコンパイルされ、対象テーブルが存在しない場合は安全にスキップされます。

### renameCollection

```ts
builder.renameCollection(
  oldName: string,
  newName: string,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

物理テーブルの名前を変更します。

```ts
await builder.renameCollection('legacyOrders', 'archivedOrders');
```

DDL を実行する前に、`renameCollection()` は 4 つの厳格なチェックを行い、1 つでも満たさない場合は実行を拒否して対応するエラーを送出します。

| 前提条件 | 満たさない場合の挙動とエラーコード |
| --- | --- |
| 変更元オブジェクトが存在し、通常のテーブルであること | ビューまたはマテリアライズドビューの場合は `COLLECTION_RENAME_UNSUPPORTED_KIND` を送出 |
| 変更先 Collection がまだ存在しないこと | 変更先がすでに存在する旨のエラーを送出 |
| 変更元テーブルを参照する外部依存がないこと | 他の Collection のリレーション `target`/`through`、外部キー参照先、構造化ビューの `from` が存在する場合、またはデータベース内に `asRaw` ビューが 1 つでも存在する場合（依存関係を静的に解析できないため）、依存パスを列挙して `COLLECTION_RENAME_HAS_DEPENDENCIES` を送出 |
| 変更元テーブルにアトミック移行できない補足メタデータが存在しないこと | 現在の実装では、`collectionMetadata` に `oldName` のドキュメント（リレーション、`title`、`enum`、`optimisticLock` など）が存在すると、設定された Metadata Store が物理 DDL とアトミックにリネームできないため `COLLECTION_RENAME_ATOMICITY_REQUIRED` を送出 |

### hasCollection と getCollection

```ts
builder.hasCollection(name: string): Promise<boolean>
builder.getCollection(name: string): Promise<CollectionDefinition | undefined>
```

- `hasCollection(name)`：論理名で Collection が現在存在するかどうかを確認します。
- `getCollection(name)`：現在の解決結果の **ディープコピースナップショット**（戻り値を変更してもデータベースやキャッシュには影響しません）を返し、存在しない場合は `undefined` を返します。

```ts
const current = await builder.getCollection('orders');
const legacyIndex = current?.indexes?.find(
  (idx) => idx.fields?.length === 1 && idx.fields[0] === 'status',
);
if (legacyIndex?.name) {
  await builder.dropIndex('orders', legacyIndex.name);
}
```

マイグレーション内での条件分岐は慎重に扱ってください。公開済みのマイグレーションは決定的かつ自己完結的に保ち、新旧のインストール履歴を吸収する必要がある場合（例：旧バージョンが自動生成したインデックス名を読み取って確実に削除する場合）にのみ `getCollection()` を使用します。

### 単一変更のショートカットメソッド

既存の Collection に対して単一の変更を行うだけの場合は、`alterCollection()` で包まずに次の 7 つのショートカットメソッドを直接呼び出せます。

```ts
// フィールド
builder.addField(collection: string, field: AnyFieldDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.alterField(collection: string, field: string, changes: FieldAlterInput, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropField(collection: string, field: string, options?: BuilderExecOptions): Promise<BuilderResult>

// インデックス
builder.addIndex(collection: string, index: IndexDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropIndex(collection: string, index: string, options?: BuilderExecOptions): Promise<BuilderResult>

// 制約
builder.addConstraint(collection: string, constraint: ConstraintDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropConstraint(collection: string, constraint: string, options?: BuilderExecOptions): Promise<BuilderResult>
```

例：

```ts
await builder.addField('orders', {
  name: 'remark',
  type: 'text',
  nullable: true,
  title: '備考',
});

await builder.alterField('orders', 'status', {
  values: ['draft', 'paid', 'shipped', 'cancelled'],
});

await builder.addIndex('orders', {
  fields: ['customerId', 'createdAt'],
  name: 'idx_orders_customer_created',
});

await builder.dropConstraint('orders', 'uk_orders_order_no');
```

### apply、実行オプション、戻り値

```ts
builder.apply(
  operations: CollectionOperation[],
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

`apply()` は構造化された `CollectionOperation` の配列を受け取ります（`createCollection`、`alterCollection`、`dropCollection`、`renameCollection`、`createViewCollection`、`replaceViewCollection`、`createMaterializedViewCollection`、`refreshMaterializedViewCollection`、`addField`、`alterField`、`dropField`、`addIndex`、`dropIndex`、`addConstraint`、`dropConstraint` の全 15 種類に対応）。すべてのトップレベルメソッドは内部で `apply()` に委譲しています。

典型的な利用パターンは「2 段階プレビュー + 厳格実行」です。

```ts
import type { CollectionOperation } from '@nocobase/db';

const operations = [
  {
    type: 'createCollection',
    name: 'invoices',
    definition: {
      fields: [
        { name: 'id', type: 'increments', primaryKey: true },
        { name: 'amount', type: 'decimal', precision: 12, scale: 2, nullable: false },
      ],
    },
  },
] satisfies CollectionOperation[];

// 1. SQL、警告、影響レベルのコンパイルとプレビューのみ実行（DB 変更およびメタデータ同期なし）
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// 2. 内容を確認した上で本実行し、方言機能のダウングレードがあれば UnsupportedCapabilityError を送出
await builder.apply(operations, { strict: true });
```

#### BuilderExecOptions

| オプション | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `dryRun` | `boolean` | `false` | コンパイルと機能計画のみを行い、DDL の実行もメタデータ同期も行いません。`strict: true` を併用してもエラーを送出しないため、先に `warnings` を確認できます |
| `previewSql` | `boolean` | `false` | 下位の Schema Adapter がコンパイルに対応している場合、生成された DDL 文の配列を `result.sql` に返します。通常は `dryRun` と組み合わせて使用します |
| `ifNotExists` | `boolean` | `undefined` | `createCollection` のみに作用し、対象の物理テーブルがすでに存在する場合は作成をスキップします |
| `ifExists` | `boolean` | `undefined` | `dropCollection` のみに作用し、対象の物理テーブルが存在しない場合は削除をスキップします |
| `strict` | `boolean` | `false` | 本実行（`!dryRun`）時に任意の capability warning が発生すると `UnsupportedCapabilityError` を送出します。破壊的操作の確認フラグでは **ない** ため、削除系操作は引き続き `impact` を確認してください |
| `transaction` | `boolean` | 予約 | 現在のところ実行時の意味はありません。下記のトランザクション境界の説明を参照してください |

#### BuilderResult

| フィールド | 型 | 説明 |
| --- | --- | --- |
| `operations` | `CollectionOperation[]` | 実行オプション適用後の元の論理操作一覧。監査ログの記録に適しています |
| `schemaOperations` | `SchemaOperation[]` | 命名変換と方言機能計画を経て実際に実行される物理操作一覧 |
| `sql` | `string[] \| undefined` | `previewSql: true` が有効かつ Adapter がコンパイルに対応している場合のみ設定されます。診断用出力であり、クロス DB の厳密な正とは見なさないでください |
| `warnings` | `BuilderWarning[]` | 方言機能のダウングレード、スキップ、無視に関する警告一覧。`code`、`message`、`path`、`capability`、`dialect`、`fallback`（`'downgrade' \| 'skip' \| 'ignore'`）、`severity`（`'warning' \| 'unsafe'`）を含みます |
| `impact` | `BuilderImpact[]` | 影響レベル一覧。`level` は `'safe' \| 'warning' \| 'destructive'`（`dropCollection` と `dropField` は `'destructive'`） |
| `metadata` | `MetadataChangeSet \| undefined` | 予約フィールド。現在の実装では値が設定されないため、メタデータ更新の有無の判定には使用しないでください |

### トランザクション境界、削除されたオプション、外部接続の制限

Builder を使用する際は、次の 4 つの制約を把握しておいてください。

- **`builder.transaction(fn)` はトランザクションを開始しない**：このメソッドは現在単なる素通りラッパー（`return fn(this)`）であり、`BuilderExecOptions.transaction` も未実装です。マイグレーション外で DDL とメタデータ書き込みをデータベーストランザクションに含めたい場合は、`connection.transaction(async (tx) => { await tx.builder.createCollection(...); })` を使用してください。
- **`syncMetadata` オプションは削除済み**：フィールド論理型、リレーション、楽観的ロックが常に物理構造と整合するよう、メタデータ同期は強制的に有効です。`syncMetadata`（`true` でも `false` でも）を渡すと DDL 実行前に即座にエラーとなります。読み取り専用プレビューには `dryRun: true` を使用してください。
- **読み取り専用 Metadata Store による保護**：操作が補足メタデータの書き込みを必要とするにもかかわらず、現在の接続に読み取り専用の Metadata Store が設定されている場合、DDL 実行前に `CollectionMetadataStoreReadOnlyError` が送出されます。
- **外部接続では DDL 実行を禁止**：`schemaManagement: 'external'` の接続で実際の Builder DDL を実行すると、`SchemaManagementNotAllowedError`（エラーコード `SCHEMA_MANAGEMENT_NOT_ALLOWED`）が送出されます。外部データベースの連携方法は [外部データベースの接続](external-databases.md) を参照してください。

---

## Collection レベルの設定とテーブル変更メソッド

`createCollection`、`alterCollection`、`createViewCollection` のコールバックでは、コールバックオブジェクトから Collection レベルの属性設定やテーブル変更専用操作を利用できます。

### Collection 属性の設定

`CollectionDefinitionBuilder` には、いずれもチェーン呼び出し可能な 5 つの Collection レベル設定メソッドがあります。

| メソッド | シグネチャ | 作用層 | 説明 |
| --- | --- | --- | --- |
| `naming` | `naming(options: { underscored?: boolean; tablePrefix?: string })` | 命名とメタデータ | 接続レベルの既定命名規則を上書きします。`{ tablePrefix: '' }` を渡すと接続レベルの接頭辞を解除できます |
| `dbSchema` | `dbSchema(schema: string)` | 物理 DDL | 対象データベーススキーマ（PostgreSQL、SQL Server、Oracle など）を指定します。スキーマ非対応の方言では無視され warning が出ます（`public` 以外は `unsafe`） |
| `title` | `title(title: string)` | 補足メタデータ | アプリケーションや UI 向けの表示タイトルを設定します。データベースコメントは変更しません |
| `description` | `description(description: string)` | 補足メタデータ | アプリケーション層の説明文を設定します |
| `optimisticLock` | `optimisticLock(field: string)` | 補足メタデータ | インクリメント方式の楽観的ロックを有効化します（戦略は `'increment'` 固定）。通常の `table` のみ対応し、指定フィールドは **非 NULL の `integer` または `bigInt`** として宣言済みである必要があります。条件を満たさない場合は `CollectionResolutionError`（`COLLECTION_OPTIMISTIC_LOCK_INVALID`）を送出します |

```ts
await builder.createCollection('auditSnapshots', (collection) => {
  collection
    .naming({ tablePrefix: 'archive_' })
    .dbSchema('public')
    .title('監査スナップショット')
    .description('日次アーカイブされる業務スナップショット');

  collection.increments('id');
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
});
```

### テーブル変更専用メソッド

`alterCollection()` のコールバック引数は `CollectionAlterBuilder`（`CollectionDefinitionBuilder` を継承）です。コールバック内でフィールドメソッド（`collection.string(...)` など）、リレーションメソッド、テーブルレベルの `index()`、`unique()`、`foreignKey()`、`primary()` を呼び出すと、すべて **新規追加** になります。既存項目を変更または削除する場合は、次の専用メソッドを使用します。

| メソッド | シグネチャ | 挙動と注意点 |
| --- | --- | --- |
| `alterField` | `alterField(name: string, changes: FieldAlterInput)` | フィールドの型、長さ、精度、NULL 許容、既定値、列挙値、または `title`/`description` を変更します。`char` の `title`/`description` のみを変更する場合や、`enum` で現在のカラム長を超えない範囲で妥当な `values` の追加や順序変更と `title`/`description` の変更のみを行う場合、物理 `ALTER COLUMN` は自動的にスキップされます |
| `dropField` | `dropField(name: string)` | 単一のフィールドまたはリレーションを削除します。物理カラムを所有しないリレーション（`hasOne`、`hasMany`、`belongsToMany`、または既存スカラー列を再利用している `belongsTo`）を削除する場合は **メタデータのみを消去し、`DROP COLUMN` は発行しません** |
| `dropFields` | `dropFields(...names: string[])` | 複数のフィールドまたはリレーションを一括削除します |
| `dropIndex` | `dropIndex(name: string)` | インデックス名を指定して物理インデックスを削除します |
| `dropConstraint` | `dropConstraint(name: string)` | 制約名を指定して主キー、一意制約、外部キー、チェック制約を削除します。部分一意インデックスやインデックスとして物理化された `unique` の場合、コンパイラが自動的に `DROP INDEX` へルーティングします |
| `clearOptimisticLock` | `clearOptimisticLock()` | その Collection の楽観的ロック設定を解除します（`optimisticLock` を `null` に設定） |

#### フィールド名の変更と NOT NULL 列へのアップグレード

`CollectionBuilder` には **独立した `renameField` メソッドがありません**。既存データを保持したままフィールド名を変更する場合は、マイグレーションで次の 3 段階パターンを採用します。

1. `alterCollection` で移行先の新しいフィールドを NULL 許容として追加します。
2. マイグレーションコンテキストの `query` を用いて、旧カラムのデータを新カラムへコピーします。
3. 非 NULL 制約が必要な場合は `alterField` で `nullable: false` に切り替え、最後に `dropField` で旧フィールドを削除します。

---

## フィールド型

`CollectionDefinitionBuilder` は **19 種類のスカラーフィールドショートカットメソッド** と統一オブジェクト入口の `field()` を提供します。特定データベースの物理型から逆算せず、業務上の意味に基づいて汎用型を選んでください。

### 汎用エントリと存在しないショートカット

#### `collection.field(definition)`

完全な `FieldDefinition` または `RelationFieldDefinition` オブジェクトを受け取り、同様に `FieldDefinitionBuilder` を返すため、そのままチェーン修飾を続けられます。

```ts
collection
  .field({ name: 'score', type: 'decimal', precision: 8, scale: 2 })
  .notNull()
  .defaultTo(0);
```

#### 存在しないショートカット（他 ORM の記法を推測しない）

| 存在しない記法 | NocoBase 3 の正しい記法 |
| --- | --- |
| `collection.timestamp()` | 時刻（瞬間）には `datetimeTz()`、ローカル日時には `datetime()` を使用 |
| `collection.timestamps()` | `createdAt`、`updatedAt` フィールドを明示的に宣言 |
| `collection.bigIncrements()` | `collection.bigInt('id').primary().autoIncrement()` を使用 |
| `collection.binary()` | `collection.blob()` を使用 |
| `collection.jsonb()` | `collection.json()` を使用（PostgreSQL 固定時のみ `collection.native('col', 'jsonb')`） |

### 数値型

#### `increments(name)`

```ts
collection.increments(name: string): FieldDefinitionBuilder
```

自動採番の整数主キーを作成します。`name` は **必須**（既定で `id` になることはありません）で、`options` 引数はありません。内部で `primaryKey: true` と `autoIncrement: true` が固定設定され、整数型の自動採番主キーとしてコンパイルされます。

```ts
collection.increments('id');
```

#### `integer(name, options?)` と `bigInt(name, options?)`

```ts
collection.integer(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.bigInt(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

- `integer`：32 ビット符号付き整数。件数、並び順、通常の外部キーに適しています。Repository 書き込み時は安全な整数 `number` が要求されます。
- `bigInt`：64 ビット大整数。Snowflake ID や広範囲の主キーと外部キーに適しています。Repository 書き込み時は整数文字列、安全な `number`、またはネイティブ `bigint` を受け付けます。
- **大整数自動採番主キー**：`collection.bigInt('id').primary().autoIncrement()` を呼び出すと、各 DB の大整数自動採番主キー（PostgreSQL の `bigserial`、MySQL の `bigint unsigned auto_increment`、Oracle の `number(20, 0) generated by default as identity` など）にコンパイルされます。SQLite では物理カラムは `integer autoincrement` のままですが、Resolver がメタデータに基づいて論理型 `bigInt` を保持します。

```ts
collection.bigInt('id').primary().autoIncrement();
collection.integer('sortOrder').notNull().defaultTo(0);
collection.bigInt('externalOrderId').nullable();
```

#### `decimal(name, options?)`

```ts
collection.decimal(
  name: string,
  options?: Partial<FieldDefinition> & { precision?: number; scale?: number },
): FieldDefinitionBuilder
```

正確な 10 進小数です。**金額、税率、財務数量には必ず `decimal` を使用し**、浮動小数点誤差を避けてください。`precision` と `scale` は常に明示的に渡すことを推奨します（省略時の既定値は下位ドライバーによって異なり、Knex は `(8, 2)`、Dameng は `(38, 10)` です）。

```ts
collection
  .decimal('amount', { precision: 12, scale: 2 })
  .notNull()
  .defaultTo(0);
```

#### `float(name, options?)` と `double(name, options?)`

```ts
collection.float(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.double(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

単精度および倍精度の近似浮動小数点数です。近似誤差を許容できる科学的計測値、座標、重み付けのみに使用し、金額や厳密等価比較を行う主キーには使用しないでください。

### テキスト型と列挙型

#### `string(name, options?)`

```ts
collection.string(
  name: string,
  options?: Partial<FieldDefinition> & { length?: number },
): FieldDefinitionBuilder
```

可変長の短い文字列で、`length` 省略時の既定値は `255` です。番号、コード、メールアドレス、名称などは業務上の上限として `length` を明示指定することを推奨します。

```ts
collection.string('email', { length: 255 }).notNull().unique();
collection.string('currency', { length: 16 }).notNull().defaultTo('CNY');
```

#### `char(name, options)`

```ts
collection.char(
  name: string,
  options: Partial<FieldDefinition> & { length: number },
): FieldDefinitionBuilder
```

固定長文字列です。**`length` は必須の正の整数** です。

```ts
collection.char('countryCode', { length: 2 }).notNull().defaultTo('CN');
```

主な制約とクロス DB の注意点：

- 既定値は NUL を含まず、文字数が `length` を超えない妥当な文字列である必要があります（孤立した UTF-16 サロゲート不可）。
- PostgreSQL、Oracle、SQL Server では読み取り時に末尾の空白パディングが保持される場合がある一方、MySQL では通常末尾空白が除去されます。SQLite にはネイティブの固定長パディングや切り詰め機能がないため、Repository が読み書き時に最大長を検証します。
- Oracle では空文字列が SQL の `NULL` として保存される場合があるため、クロス DB で末尾空白を区別する必要がある場合は `string()` を使用してください。

#### `text(name, options?)`

```ts
collection.text(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

長文テキスト本文（説明文、リッチテキスト、Markdown コンテンツなど）。

- MySQL / MariaDB で `TEXT` カラムにスカラー既定値を設定すると、ドライバーが MySQL 8.0.13+ / MariaDB 10.2.1+ 対応の式既定値 `DEFAULT ('...')` に自動コンパイルします。
- OceanBase は `TEXT` カラムの既定値に対応していないため、OceanBase 対応が必要な場合は `text()` での `defaultTo()` 呼び出しを避けてください。

#### `enum(name, options)`

```ts
collection.enum(
  name: string,
  options: Partial<FieldDefinition> & { values: readonly string[]; length?: number },
): FieldDefinitionBuilder
```

固定の文字列メンバー集合を持つ論理列挙フィールドを宣言します。物理的にはクロス DB 互換の文字列カラムとして保存し、メタデータで `type: 'enum'` と `values` を永続化します。Repository の読み書きやフィルタリング時には正確なリテラル一致で厳格に検証します（大文字小文字と末尾空白を区別）。

```ts
collection
  .enum('status', {
    values: ['draft', 'published', 'archived'],
    length: 32,
  })
  .notNull()
  .defaultTo('draft');
```

V1 `enum` の必須ルール：

- **メンバー制限**：`values` は `1` から `256` 個の重複しない非空文字列を含む必要があり、各メンバーの長さは 255 UTF-16 コード単位以内、NUL や孤立サロゲート不可です。
- **長さと既定値**：省略可能な `length` の範囲は `1..255`（省略時は `255`）で、すべてのメンバーを収容できる必要があります。`defaultTo()` の値は `values` 内の有効なメンバーである必要があります（NULL 許容カラムでは `null` も可）。`db.nativeType` の上書きは非対応です。
- **V1 の禁止用途**：主キー（`primary`）、一意制約カラム（`unique`）、自動採番カラム（`autoIncrement`）、リレーション結合キー（`sourceKey`、`targetKey`、`foreignKey`）としては使用できません。また Repository で列挙カラムを直接ソート、あいまい検索、`min`/`max` 集計することも非対応です（完全一致、`groupBy`、`count` には対応）。
- **メンバー進化ルール**：`alterField` で `values` を更新する場合、**許可されるのはメンバーの追加または順序変更のみ** で、既存メンバーの直接削除や名称変更は禁止されています。追加メンバーが現在のカラム `length` を超える場合は、同時に `length` を明示的に拡張してください。通常の `alterField` では `enum` と他型との直接変換はできないため、明示的なデータマイグレーションを作成してください。

### 真偽値型と日時型

#### `boolean(name, options?)`

```ts
collection.boolean(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

真偽値フィールドです。`.notNull().defaultTo(false)` との併用を推奨します。Repository は JavaScript の `true` / `false`（NULL 許容カラムでは `null`）のみを厳密に受け取り、`1`、`0`、`'true'` からの暗黙変換は行いません。

#### `date`、`time`、`datetime`、`datetimeTz`

```ts
collection.date(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.time(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.datetime(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.datetimeTz(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

4 種類の日時フィールドは意味が厳密に区別されており、Builder が作成する日時カラムは統一的に **ミリ秒精度**（`fractionalSecondsPrecision = 3`）を使用します。

| 型 | 業務上の意味 | 正規化出力形式 | 典型的な用途 |
| --- | --- | --- | --- |
| `date` | カレンダー日付のみ（時刻なし、タイムゾーンなし） | `YYYY-MM-DD` | 誕生日、請求日、出荷日 |
| `time` | 当日時刻のみ（日付なし、タイムゾーンなし） | `HH:mm:ss.SSS` | 営業時間、シフト開始時刻 |
| `datetime` | ローカルカレンダー日時（タイムゾーンなし） | `YYYY-MM-DDTHH:mm:ss.SSS` | 予約日時、イベントの現地開始日時 |
| `datetimeTz` | 正確な瞬間（UTC に統一正規化） | `YYYY-MM-DDTHH:mm:ss.SSSZ` | `createdAt`、`paidAt`、ログイベント時刻 |

クロス DB の主な境界：

- **Oracle の制限**：Oracle は `TIMESTAMP WITH TIME ZONE` カラムを主キーや一意制約カラムにすることを許可していません。`createCollection` で `datetimeTz` に主キーまたは一意制約を設定すると、DDL 実行前に即座にエラーが送出されます。
- **リレーション結合キーの制限**：V1 Repository では、4 種類の日時フィールドをリレーションの `sourceKey`、`targetKey`、関連 `foreignKey` に使用できません。
- **年の範囲**：V1 は `1000–9999` 年を受け付け、うるう秒や小数秒 4 桁以上は受け付けません。

### JSON、バイナリ、UUID、ネイティブ型

#### `json(name, options?)`

```ts
collection.json(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

構造化 JSON ドキュメントフィールドです。非リレーショナルな拡張属性や設定スナップショットに適しており、複数テーブル間のリレーションの代替にはしないでください。

- クロス DB の既定値：`defaultTo({ theme: 'light' })` のようにオブジェクトや配列を渡すことができ、解決時には JSON 値へ自動デコードされます（元の SQL 既定値式は `field.db.defaultExpression` に保持されます）。**OceanBase は JSON カラムの既定値に非対応** であり、コンパイル時に既定値をスキップして警告を出します。
- Oracle のテーブル変更に関する注意：`json` カラムを新規作成すると `VARCHAR2(4000) CHECK (col IS JSON)` が生成されます。このカラムを変更する際、ドライバーは `ORA-40664` を避けるために重複する `IS JSON` チェックを自動的に省略しつつ、既存のチェック制約を保持します。

#### `blob(name, options?)`

```ts
collection.blob(
  name: string,
  options?: Partial<FieldDefinition> & { length?: number },
): FieldDefinitionBuilder
```

小容量のバイナリデータ（下位の `binary` カラムに対応）。画像、添付ファイル、エクスポートアーカイブなどの大容量ファイルはデータベースへ直接保存せず、[ファイルストレージ](../server/file-storage.md) を利用してください。

#### `uuid(name, options?)`

```ts
collection.uuid(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

UUID 識別子フィールドです。分散主キーや外部べき等キーによく使用されます。

```ts
collection.uuid('id').primary().notNull();
```

#### `native(name, nativeType, options?)`

```ts
collection.native(
  name: string,
  nativeType: string,
  options?: Partial<FieldDefinition>,
): FieldDefinitionBuilder
```

対象データベースのネイティブ SQL 型を直接宣言します。対象方言が固定されており汎用型では表現できない場合にのみ使用してください。

```ts
// PostgreSQL 専用
collection.native('clientIp', 'inet').nullable();
collection.native('payload', 'jsonb').notNull();
```

`nativeTypes` 機能を持たない方言（SQLite など）では、`native()` は `UNSUPPORTED_NATIVE_TYPE` 警告を発生させ、自動的に `options.type`（未指定時は `text`）へダウングレードします。`strict: true` を有効にすると実行がブロックされます。

### クロスデータベース物理型対応表

次の表は、5 種のオープンソース方言と 3 種の商用方言において Builder が実際にコンパイルする物理カラム型をまとめたものです（KingbaseES は PostgreSQL に準拠、OceanBase は MySQL に準拠）。

| 論理型 | SQLite | PostgreSQL / KingbaseES<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> |
| --- | --- | --- | --- | --- | --- | --- |
| `increments` | `integer primary key autoincrement` | `serial primary key` | `int unsigned auto_increment primary key` | `int identity(1,1) primary key` | `integer generated by default as identity` | `integer identity(1,1) primary key` |
| `bigInt` + `autoIncrement` | `integer primary key autoincrement` | `bigserial` | `bigint unsigned auto_increment` | `bigint identity(1,1)` | `number(20, 0) generated by default as identity` | `bigint identity(1,1)` |
| `integer` | `integer` | `integer` | `int` | `int` | `number(10, 0)` | `integer` |
| `bigInt` | `bigint` | `bigint` | `bigint` | `bigint` | `number(18, 0)` | `bigint` |
| `decimal(p, s)` | `float` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` |
| `float` | `float` | `real` | `float(8, 2)` | `float` | `binary_float` | `binary_float` |
| `double` | `float` | `double precision` | `double` | `float` | `binary_double` | `binary_double` |
| `string(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n)` | `varchar(n)` |
| `char(n)` | `char(n)` | `char(n)` | `char(n)` | `nchar(n)` | `char(n char)` | `char(n)` |
| `text` | `text` | `text` | `text` | `nvarchar(max)` | `clob` | `clob` |
| `enum(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n char)` | `varchar(n)` |
| `boolean` | `boolean` | `boolean` | `boolean`（`tinyint(1)`） | `bit` | `number(1, 0)`（`0`/`1` チェック付き） | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)`（`is json` チェック付き） | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

---

## フィールドのチェーン修飾子

各スカラーフィールドのエントリメソッドはすべて `FieldDefinitionBuilder` を返し、以下の 13 個のチェーン修飾子をサポートします。

### 主キー、自動採番、符号なし

| メソッド | シグネチャ | 説明 |
| --- | --- | --- |
| `primary` | `primary(options?: { name?: string; deferrable?: Deferrable; db?: DialectOptions })` | 単一カラム主キーを宣言し、同時にテーブルレベルの主キー制約を登録します。複合主キーにはテーブルレベルの `collection.primary([...])` を使用してください |
| `autoIncrement` | `autoIncrement()` | カラムを自動採番としてマークします。`bigInt('id').primary().autoIncrement()` と組み合わせて大整数自動採番主キーを生成します |
| `unsigned` | `unsigned()` | 符号なし数値カラムをマークします。MySQL / OceanBase 互換が必要な場合、`increments()` 主キー（既定 `int unsigned`）を参照する整数外部キー列には必ず `.unsigned()` を付けてください。付けないと外部キー作成時に型不整合エラーになります |

### NULL 許容と既定値

| メソッド | シグネチャ | 説明 |
| --- | --- | --- |
| `notNull` | `notNull()` | `NOT NULL`（`nullable: false`）を設定します。すでにデータが入ったテーブルへ非 NULL 列を追加する場合は、まず NULL 許容で追加し、既存行を補完してから非 NULL へ変更してください |
| `nullable` | `nullable()` | 明示的に `NULL` を許可します（`nullable: true`） |
| `defaultTo` | `defaultTo(value: unknown)` | データベースの物理既定値を設定します（スカラー値に対応、`json()` ではオブジェクトと配列に対応、Dameng では真偽値既定値を自動的に `1`/`0` へ正規化します） |

### 一意性、インデックス、物理のみの外部キー

| メソッド | シグネチャ | 説明 |
| --- | --- | --- |
| `unique` | `unique(options?: Omit<UniqueConstraintDefinition, 'type' \| 'fields'>)` | カラムを一意としてマークし同名制約を登録します。`name`、`mode`、`deferrable`、`indexType`、`predicate` などの全オプションに対応します |
| `index` | `index(options?: Omit<IndexDefinition, 'fields'>)` | 単一カラム向けの検索インデックスを作成します。`name`、`type`、`predicate`、`order`、`db` に対応します |
| `references` | `references(ref: { collection: string; field?: string; fields?: string[] })` | **データベースの物理外部キー制約のみを作成し、Collection リレーションメタデータは生成しません**。`field` または `fields` の明示指定が必須で、リレーションフィールド（`RelationFieldBuilder`）上で呼び出すと即座にエラーとなります |

```ts
// Repository の include リレーションは不要で、物理外部キーのみ必要な場合に references() を使用
collection
  .integer('tenantId')
  .unsigned()
  .notNull()
  .references({ collection: 'tenants', field: 'id' });
```

### メタデータとデータベースオプション

| メソッド | シグネチャ | 作用層 | 説明 |
| --- | --- | --- | --- |
| `title` | `title(title: string)` | 補足メタデータ | アプリケーション層のフィールド表示タイトル。データベースコメントは書き込みません |
| `description` | `description(description: string)` | 補足メタデータ | アプリケーション層のフィールド説明 |
| `dbComment` | `dbComment(comment: string)` | 物理 DDL | データベースのカラムコメントを書き込みます（`db({ comment })` と同等）。コメント非対応の方言（SQLite など）ではスキップされ `UNSUPPORTED_COMMENT` 警告が出ます |
| `db` | `db(options: DbOptions)` | 物理 DDL | `{ schema?, comment?, nativeType?, [dialect]: unknown }` の方言拡張オプションをマージ書き込みします |

```ts
collection
  .string('orderNo', { length: 64 })
  .notNull()
  .unique({ name: 'uk_orders_order_no' })
  .title('注文番号')
  .description('グローバルで一意な業務注文番号')
  .dbComment('Unique order number');
```

---

## テーブルレベルの制約とインデックス

データ整合性には **制約**（`primary`、`unique`、`foreignKey`）、検索性能には **インデックス**（`index`）を使用します。本番マイグレーションの重要な制約やインデックスでは、将来のロールバック、削除、監査を容易にするため `name` を明示指定することを推奨します。

### 主キー制約

```ts
collection.primary(
  fields: string | string[],
  options?: {
    name?: string;
    deferrable?: boolean | 'immediate' | 'deferred';
    db?: DialectOptions;
  },
): this
```

単一カラム主キーまたは複合主キーを定義します。

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('productId').unsigned().notNull();
  collection.integer('quantity').notNull().defaultTo(1);

  collection.primary(['orderId', 'productId'], {
    name: 'pk_order_items_order_product',
  });
});
```

`deferrable` オプションのマッピング規則：`true` → `'deferred'`、`false` → `'not deferrable'`、または `'immediate'` / `'deferred'` を直接指定します。遅延制約に非対応の方言では通常制約へダウングレードし、`UNSUPPORTED_DEFERRABLE_CONSTRAINT` 警告を出します。

### 一意制約と部分一意インデックス

```ts
collection.unique(
  fields: string | string[],
  options?: {
    name?: string;
    mode?: 'auto' | 'constraint' | 'index';
    deferrable?: boolean | 'immediate' | 'deferred';
    indexType?: string;
    predicate?: FilterExpression;
    db?: DialectOptions;
  },
): this
```

| オプション | 説明 |
| --- | --- |
| `name` | 制約または一意インデックスの名称。省略時は命名戦略で自動導出 |
| `mode` | `'constraint'` はテーブルレベルの一意制約として強制作成、`'auto'` / `'index'` は下位アダプターの判断に委ねます |
| `deferrable` | 遅延検査を行うかどうか（PostgreSQL、KingbaseES、Oracle のみ対応） |
| `indexType` | ストレージエンジンのインデックス種別（下位の `storageEngineIndexType` に渡されます） |
| `predicate` | 部分一意インデックスのフィルタ条件（論理フィールド名 + 演算子式）。`partialIndexes: true` の方言（SQLite、PostgreSQL、KingbaseES、SQL Server）でのみ有効です。非対応方言（MySQL、Oracle など）では制約全体がスキップされ、`UNSUPPORTED_PARTIAL_UNIQUE_CONSTRAINT`（`severity: 'unsafe'`）警告が出ます |

例（標準の複合一意制約と部分一意インデックス）：

```ts
// 複合一意制約
collection.unique(['orderId', 'lineNo'], {
  name: 'uk_order_items_order_line',
});

// 部分一意インデックス：未削除レコードのみ email の一意性を保証（partialIndexes 機能が必要）
collection.unique(['email'], {
  name: 'uk_users_active_email',
  predicate: { deletedAt: { $is: null } },
});
```

`predicate` がサポートするフィルタ演算子は構造化ビューと共通で、直接等価 `{ status: 'active' }` に加え、`$eq`、`$ne`、`$gt`、`$gte`、`$lt`、`$lte`、`$notNull`、`$is`（`null` を渡すと `IS NULL` にコンパイル）を使用できます。

### 物理外部キー制約

```ts
collection.foreignKey(
  fields: string | string[],
  options: {
    references: {
      collection: string;
      fields: string[];
    };
    name?: string;
    onDelete?: 'cascade' | 'restrict' | 'set null' | 'set default' | 'no action';
    onUpdate?: 'cascade' | 'restrict' | 'set null' | 'set default' | 'no action';
    deferrable?: boolean | 'immediate' | 'deferred';
    db?: DialectOptions;
  },
): this
```

```ts
collection.foreignKey('orderId', {
  references: { collection: 'orders', fields: ['id'] },
  name: 'fk_order_items_order',
  onDelete: 'cascade',
  onUpdate: 'no action',
});
```

注意点：

- `references.fields` は **必須** で、フィールド数はローカルの `fields` と厳密に一致している必要があります。不一致の場合はコンパイル段階で即座にエラーになります。
- Collection 名とフィールド名はすべて論理名で記述します。コンパイラが参照先 Collection の有効な命名規則に従って物理テーブル名と物理カラム名を解決します。
- **方言ごとの参照アクションの違い**：
  - **Oracle**：外部キーの `ON UPDATE` は非対応（設定は暗黙に無視されます）。`ON DELETE` は `'cascade'` と `'set null'` のみを出力します。
  - **SQL Server と Dameng**：`RESTRICT` キーワードに非対応のため、ドライバーが `'restrict'` を自動的に `'NO ACTION'` へマッピングします。
  - **MySQL / OceanBase**：外部キー列と参照先主キー列の整数幅および `unsigned` 属性が一致している必要があります。

### チェック制約と現在の境界

`CheckConstraintDefinition`（`{ type: 'check', name?, expression, db? }`）は Object DSL や `builder.addConstraint()` で宣言できますが、**現在の `KnexSchemaAdapter` ではまだ SQL へコンパイルされません**。

- 実行時には `UNSUPPORTED_CHECK_CONSTRAINT`（`fallback: 'skip'`、`severity: 'unsafe'`）警告を出力して制約をスキップします。
- `strict: true` を有効にすると実行がブロックされます。

業務上の値域検証はアプリケーションサービス、Zod Schema、または `enum()` フィールドで行うことを優先してください。どうしてもデータベースレベルの `CHECK` 制約が必要な場合は、対象方言を明示したマイグレーション内で生 SQL を使って慎重に追加してください。

### 検索インデックスと部分インデックス

```ts
collection.index(
  fields: string | string[],
  options?: {
    name?: string;
    type?: string;
    predicate?: FilterExpression;
    order?: Record<string, 'asc' | 'desc'>;
    db?: DialectOptions;
  },
): this
```

```ts
// 複合インデックス
collection.index(['status', 'createdAt'], {
  name: 'idx_orders_status_created_at',
});

// 部分インデックス（未完了の注文のみインデックス化）
collection.index(['createdAt'], {
  name: 'idx_orders_open_created_at',
  predicate: { status: { $ne: 'closed' } },
});
```

インデックスのコンパイルと重複排除ルール：

- **部分インデックスのダウングレード**：部分一意制約とは異なり、通常の `index` の `predicate` は `partialIndexes` 非対応の方言（MySQL、Oracle など）では **テーブル全体の通常インデックスへダウングレード** され、`UNSUPPORTED_PARTIAL_INDEX`（`severity: 'warning'`）警告が出ます。
- **自動重複排除と競合検知**：コンパイラはまず同一テーブルの主キーおよび一意制約の名称を予約します。同名で定義が完全に一致するインデックスは自動的に重複排除されます（PostgreSQL が制約用に同名インデックスを自動作成する挙動との衝突を防止）。同名でありながらカラム、式、述語が異なる場合は、即座に名称競合エラーを送出します。

---

## リレーションフィールド

リレーションフィールドは Collection 間の業務的な関連を補足メタデータに登録し、[Repository によるデータ読み書き](repositories.md) の関連読み込み（`include`）、関連フィルタリング、ネストされた関連書き込みで利用されます。**すべてのリレーションキーには既定値がなく、フィールド名や主キーから自動推測されません**。必ずすべて明示的に宣言してください。

### 4 種類のリレーション挙動と必須キー一覧

| リレーション型 | 必須キー（すべて論理名） | ローカル列の作成 | 既定インデックス | 既定の物理外部キー | メタデータ書き込み |
| --- | --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey`、`targetKey` | 同名スカラー列が未宣言なら作成 | あり（`.index(false)` または `{ index: false }` で無効化可） | なし（`.constraints(true)` の明示が必要） | あり |
| `hasOne` | `sourceKey`、`foreignKey` | なし | なし | なし | あり |
| `hasMany` | `sourceKey`、`foreignKey` | なし | なし | なし | あり |
| `belongsToMany` | `sourceKey`、`targetKey`、`through`、`foreignKey`、`otherKey` | なし | なし | なし | あり |

各キーが属する論理スコープ：

| パラメータ | 所属する Collection |
| --- | --- |
| `target` | 参照先 Collection の論理名 |
| `through` | 多対多の中間テーブル Collection の論理名 |
| `belongsTo.foreignKey` | **現在** の Collection 上のローカル外部キーフィールド |
| `hasOne.foreignKey` / `hasMany.foreignKey` | **参照先** の Collection 上で現在の Collection を指し返すフィールド |
| `belongsToMany.foreignKey` | **中間テーブル** の Collection 上で参照元 Collection を指すフィールド |
| `belongsToMany.otherKey` | **中間テーブル** の Collection 上で参照先 Collection を指すフィールド |
| `sourceKey` | 現在（参照元）Collection 上の一致キーフィールド |
| `targetKey` | 参照先 Collection 上の一致キーフィールド |

### belongsTo

**推奨方法：先にスカラー外部キー列を明示的に宣言してから `belongsTo` で紐付ける** ことで、カラム型、長さ、NOT NULL、既定値、`unsigned` を完全に制御できます。

```ts
await builder.createCollection('orders', (collection) => {
  collection.increments('id');
  collection.integer('customerId').unsigned().notNull();

  collection
    .belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

スカラー列を事前に宣言せず `belongsTo` でローカル外部キー列を自動作成したい場合は、**`.foreignKeyType(...)` の明示的な呼び出しが必須** です（以前は既定で `bigInt` でしたが廃止されました）。既定では NULL 許容になります。

```ts
collection
  .belongsTo('customer', 'customers')
  .foreignKey('customerId')
  .targetKey('id')
  .foreignKeyType('integer')
  .unsigned()
  .notNull()
  .constraints(true);
```

### hasOne と hasMany

`hasOne` と `hasMany` は逆方向リレーションであり、リレーションメタデータのみを書き込み、現在のテーブルにカラムや制約は作成しません。`foreignKey` は **参照先テーブル** 上の論理フィールド名を指します。

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection
    .hasOne('profile', 'customerProfiles')
    .sourceKey('id')
    .foreignKey('customerId');

  collection
    .hasMany('orders', 'orders')
    .sourceKey('id')
    .foreignKey('customerId');
});
```

### belongsToMany

`belongsToMany` は中間テーブルを自動作成しません。先に中間テーブル用の Collection を明示的に作成し（関連キーの組み合わせに一意制約を設けることを推奨）、その上で多対多リレーションを宣言してください。

```ts
await builder.createCollection('orderTags', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('tagId').unsigned().notNull();
  collection.string('note', { length: 120 }).nullable();
  collection.unique(['orderId', 'tagId'], { name: 'uk_order_tags_pair' });
});

await builder.alterCollection('orders', (collection) => {
  collection
    .belongsToMany('tags', 'tags')
    .sourceKey('id')
    .targetKey('id')
    .through('orderTags')
    .foreignKey('orderId')
    .otherKey('tagId');
});
```

### リレーションチェーンメソッドのリファレンスと検証ルール

`RelationFieldBuilder` 専用のチェーンメソッド：

| メソッド | シグネチャ | 適用対象 | 説明 |
| --- | --- | --- | --- |
| `target` | `target(target: string)` | すべて | 参照先 Collection の論理名を設定または上書き |
| `sourceKey` | `sourceKey(key: string)` | `hasOne`、`hasMany`、`belongsToMany` | 参照元 Collection の論理キー |
| `targetKey` | `targetKey(key: string)` | `belongsTo`、`belongsToMany` | 参照先 Collection の論理キー |
| `foreignKey` | `foreignKey(key: string)` | すべて | 上記スコープ表を参照 |
| `foreignKeyType` | `foreignKeyType(type: FieldType)` | `belongsTo` | ローカル外部キー列を自動作成する際に必須のスカラー型 |
| `otherKey` | `otherKey(key: string)` | `belongsToMany` | 中間テーブル上で参照先 Collection を指すフィールド |
| `through` | `through(collection: string)` | `belongsToMany` | 中間テーブル Collection の論理名 |
| `constraints` | `constraints(value = true)` | `belongsTo` | `true` に設定すると物理外部キー制約を生成 |
| `onDelete` / `onUpdate` | `onDelete(action)` / `onUpdate(action)` | `belongsTo`（`constraints(true)` と併用） | 物理外部キーの参照アクション |

さらに、`notNull()`、`nullable()`、`defaultTo()`、`unsigned()`、`index()`、`unique()`、`title()`、`description()`、`dbComment()`、`db()` も継承しています（`belongsTo` の列自動作成や補足メタデータ用）。なお、リレーションフィールド上で `references()` を呼び出すと即座にエラーが送出されます。

**リレーションキー型の検証**（`connection.collections.validateRelations()`）：

- 結合する両端のキーは同一の型ファミリーに属している必要があります。数値ファミリー（`increments`、`integer`、`bigInt`、`float`、`double`、`decimal`）と文字列ファミリー（`string`、`char`、`text`、`uuid`）に分かれ、`native` 型はファミリーチェックをスキップします。
- V1 では `enum` や日時フィールド（`date`、`time`、`datetime`、`datetimeTz`）をリレーション結合キーにすることは禁止されています。

---

## ビューとマテリアライズドビュー

`CollectionBuilder` はデータベースのビューおよびマテリアライズドビューを解決可能な Collection としてマッピングできます（`kind` はそれぞれ `'view'`、`'materializedView'`）。

### 通常ビューの作成と置換

```ts
builder.createViewCollection(name: string, input: ViewCollectionInput, options?: BuilderExecOptions): Promise<BuilderResult>
builder.replaceViewCollection(name: string, input: ViewCollectionInput, options?: BuilderExecOptions): Promise<BuilderResult>
```

例：

```ts
await builder.createViewCollection('paidOrders', (view) => {
  view.title('支払い済み注文');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query
      .from('orders')
      .select('id', 'orderNo', 'amount')
      .where('status', '=', 'paid'),
  );
});

// ビュー定義を更新
await builder.replaceViewCollection('paidOrders', (view) => {
  view.integer('id');
  view.string('orderNo');
  view.as((query) =>
    query
      .from('orders')
      .select('id', 'orderNo')
      .where('amount', '>=', 100),
  );
});
```

### 構造化クエリと生 SQL

`ViewCollectionDefinitionBuilder` は `CollectionDefinitionBuilder` を継承し、さらに 3 つのビュー専用メソッドを提供します。

| メソッド | シグネチャ | 説明 |
| --- | --- | --- |
| `as` | `as(query: QueryViewDefinition \| ((q: ViewQueryBuilder) => ViewQueryBuilder))` | **推奨**。参照元 Collection の有効な命名規則に従って論理テーブル名とフィールド名を物理名へコンパイルします |
| `asRaw` | `asRaw(sql: string, bindings?: unknown[])` | 方言ネイティブの SQL とバインドパラメータを渡します。構造化 DSL で表現できない場合（複数テーブルの Join やウィンドウ関数など）かつ対象方言が確定している場合にのみ使用します |
| `refresh` | `refresh(options: { strategy?: 'manual' \| 'scheduled' })` | マテリアライズドビューの更新戦略メタデータを宣言します |

`ViewQueryBuilder` は意図的にシンプルに保たれており、単一ソースのクエリ向けに次の 3 メソッドのみをサポートします。

- `from(collection)`：参照元 Collection の論理名
- `select(...fields)`：射影する参照元の論理フィールド名
- `where(field, operator, value)`：`'='`、`'!='`、`'<>'`、`'>'`、`'>='`、`'<'`、`'<='` に対応（`QueryViewDefinition` オブジェクト形式の `filter` を直接渡す場合は `$notNull` と `{ $is: null }` も利用可能）

生 SQL ビューの使用例：

```ts
await builder.createViewCollection('customerOrderTotals', (view) => {
  view.integer('customerId');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.asRaw(
    'select customer_id, sum(amount) as total_amount from orders where status = ? group by customer_id',
    ['paid'],
  );
});
```

### マテリアライズドビューの作成と更新

```ts
builder.createMaterializedViewCollection(
  name: string,
  input: MaterializedViewCollectionInput,
  options?: BuilderExecOptions,
): Promise<BuilderResult>

builder.refreshMaterializedViewCollection(
  name: string,
  options?: BuilderExecOptions & { concurrently?: boolean },
): Promise<BuilderResult>
```

```ts
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw(
    'select sale_date, sum(amount) as total_amount from orders group by sale_date',
  );
});

// マテリアライズドビューを更新（PostgreSQL / KingbaseES で一意インデックスがある場合は concurrently: true を有効化可能）
await builder.refreshMaterializedViewCollection('dailySales', {
  concurrently: true,
});
```

### ビュー操作の制限事項

- **マテリアライズドビューの方言対応**：`materializedViews` と `refreshMaterializedViews` に対応を宣言しているのは PostgreSQL、KingbaseES、Oracle のみです。SQLite、MySQL、SQL Server、Dameng、OceanBase ではスキップされ、`UNSUPPORTED_MATERIALIZED_VIEW` または `UNSUPPORTED_REFRESH_MATERIALIZED_VIEW`（`severity: 'unsafe'`）警告が出ます。
- **リネーム非対応**：ビューまたはマテリアライズドビューに対して `renameCollection()` を呼ぶと、即座に `COLLECTION_RENAME_UNSUPPORTED_KIND` が送出されます。
- **Raw View が他テーブルのリネームに影響する**：データベース内に `asRaw` ビューが 1 つでも存在すると、SQL の依存関係を確実に解析できないため、`renameCollection()` は安全側に倒して他テーブルのリネームを拒否します。
- **ビューの削除**：`CollectionBuilder` には現在独立した `dropViewCollection()` がなく、`dropCollection()` は `DROP TABLE` にコンパイルされます。マイグレーションでビューやマテリアライズドビューを削除したい場合は、対象方言を明示した上でマイグレーションコンテキストの下位クライアントから `DROP VIEW` / `DROP MATERIALIZED VIEW` を実行し、対応するメタデータをクリーンアップしてください。
- **書き込み可否**：ビューの読み取り専用または書き込み可能の制御はデータベースエンジンと上位の権限ポリシーが担い、Collection メタデータには保存されません。

---

## クロスデータベース機能マトリクスとフォールバック制御

実行時には `connection.dialect` と `connection.capabilities` を通じて、現在の接続における 10 項目のスキーマ機能フラグを確認できます。

```ts
const connection = database.connection('main');
console.log(connection.dialect, connection.capabilities);
```

### 8 種の方言機能対応表

| 機能フラグ | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | KingbaseES<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | OceanBase<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | いいえ | はい | いいえ | はい | はい | いいえ | はい | いいえ |
| `views` | はい | はい | はい | はい | はい | はい | はい | はい |
| `replaceView` | はい | はい | はい | はい | はい | はい | はい | はい |
| `materializedViews` | いいえ | はい | いいえ | いいえ | はい | いいえ | はい | いいえ |
| `refreshMaterializedViews` | いいえ | はい | いいえ | いいえ | はい | いいえ | はい | いいえ |
| `foreignKeys` | はい | はい | はい | はい | はい | はい | はい | はい |
| `deferrableConstraints` | いいえ | はい | いいえ | いいえ | はい | いいえ | はい | いいえ |
| `partialIndexes` | はい | はい | いいえ | はい | いいえ | いいえ | はい | いいえ |
| `nativeTypes` | いいえ | はい | はい | はい | はい | はい | はい | はい |
| `comments` | いいえ | はい | はい | はい | はい | はい | はい | はい |

### Capability Warning と strict モード

Builder は既定で **warning-first** 戦略を採用しており、計画段階で方言機能に応じて非対応機能を処理し、詳細を `BuilderResult.warnings` に書き込みます。

| 警告コード | 対応機能 | 既定フォールバック（`fallback`） | 重要度（`severity`） | 実際の挙動 |
| --- | --- | --- | --- | --- |
| `UNSUPPORTED_COMMENT` | `comments` | `skip` | `warning` | 物理テーブルおよびカラムコメントを省略して続行 |
| `UNSUPPORTED_DEFERRABLE_CONSTRAINT` | `deferrableConstraints` | `downgrade` | `warning` | 遅延検査属性を外し、通常の制約を作成 |
| `UNSUPPORTED_PARTIAL_INDEX` | `partialIndexes` | `downgrade` | `warning` | `predicate` を外し、テーブル全体の通常インデックスを作成 |
| `UNSUPPORTED_NATIVE_TYPE` | `nativeTypes` | `downgrade` | `warning` | `nativeType` を外し、汎用型（既定 `text`）へダウングレード |
| `UNSUPPORTED_REPLACE_VIEW` | `replaceView` | `downgrade` | `warning` | 通常の `CREATE VIEW` へダウングレード |
| `UNSUPPORTED_SCHEMA` | `schemas` | `ignore` | `public` は `warning`、それ以外は `unsafe` | `db.schema` 設定を無視 |
| `UNSUPPORTED_PARTIAL_UNIQUE_CONSTRAINT` | `partialIndexes` | `skip` | `unsafe` | 安全なダウングレードがないため、その一意制約をスキップ |
| `UNSUPPORTED_FOREIGN_KEY` | `foreignKeys` | `skip` | `unsafe` | その外部キー制約をスキップ |
| `UNSUPPORTED_CHECK_CONSTRAINT` | `checkConstraints` | `skip` | `unsafe` | 現在の Adapter では未コンパイルのため、そのチェック制約をスキップ |
| `UNSUPPORTED_VIEW` | `views` | `skip` | `unsafe` | ビューの作成をスキップ |
| `UNSUPPORTED_MATERIALIZED_VIEW` | `materializedViews` | `skip` | `unsafe` | マテリアライズドビューの作成をスキップ |
| `UNSUPPORTED_REFRESH_MATERIALIZED_VIEW` | `refreshMaterializedViews` | `skip` | `unsafe` | マテリアライズドビューの更新をスキップ |

マイグレーション、CI、本番環境の変更では `{ strict: true }` を渡すことで、本実行時に任意の warning が発生した瞬間に `UnsupportedCapabilityError` を送出し、暗黙のダウングレードを防げます。先にすべての警告を確認してから実行判断を行いたい場合は、`{ dryRun: true, previewSql: true, strict: true }` でプレビューしてください。

---

## 実行時の読み取り、メタデータ保守、キャッシュコマンド

サーバー側の業務コードやツールでは、必要な層に応じて接続上の 3 つの読み取り専用またはメタデータ用ハンドルを使い分けます（いずれも DDL は実行しません）。

| ハンドル | 名前空間 | 物理構造の変更 | 主な役割 |
| --- | --- | --- | --- |
| `connection.collections` | 論理名 | いいえ | 物理構造とメタデータを統合した完全な `CollectionDefinition` の取得、キャッシュ管理、健全性診断 |
| `connection.collectionMetadata` | 論理名 | いいえ | 補足メタデータ（タイトル、説明、論理型補足、楽観的ロック、リレーション）の読み書き。楽観的並行性バージョン検査付き |
| `connection.schemaInspector` | 物理名 | いいえ | 下位データベースのスキーマ、テーブル、カラム、制約、インデックス、検査完全性の直接読み取り専用検査 |

マイグレーションおよび Seed コンテキスト内の制限付き `connection` は、履歴タスクの自己完結性を確保するため、意図的に `collections` と `collectionMetadata` を公開していません。

### connection.collections

コンテナから `databaseManagerToken` を解決するとアクセスできます（`database.collections(name?)` は `database.connection(name?).collections` と同等です）。

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const collections = db.connection('main').collections;

const orders = await collections.get('orders');
const diagnosis = await collections.diagnose();
```

全メソッドリファレンス：

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `get(name)` | `Promise<CollectionDefinition \| undefined>` | 論理名で完全な Collection を解決（ディープコピー）。物理テーブルが存在しない場合は `undefined` |
| `getResolution(name)` | `Promise<CollectionResolutionResult \| undefined>` | `{ collection, inspection, warnings }` をまとめて返し、物理検査の完全性や JSON 既定値パース警告を確認可能 |
| `getPhysical(name)` | `Promise<PhysicalCollectionSchema \| undefined>` | 論理名から対応する物理テーブルの `PhysicalCollectionSchema` を解決 |
| `list(options?)` | `Promise<CollectionSummaryPage>` | 完全なカラム構造を解決せずに軽量サマリー（`name`、`tableName`、`schema`、`kind`、`title`、`description`）をページネーション列挙 |
| `scan(options?)` | `AsyncIterable<CollectionDefinition>` | `pageSize` 単位で反復しながらすべての完全な `CollectionDefinition` をスキャン |
| `invalidate(name?)` | `void` | 単一またはすべての解決キャッシュを破棄（即座にデータベースへ問い合わせません） |
| `refresh(name)` | `Promise<CollectionDefinition \| undefined>` | 即座にキャッシュを無効化して再解決。`invalidate(name)` と `get(name)` の連続呼び出しと同等 |
| `validateRelations(name?)` | `Promise<void>` | 単一の到達可能リレーショングラフまたはデータベース全体のリレーション（参照先および中間テーブルの存在、キーの存在、型ファミリー互換、`enum` の除外）を検証し、失敗時は `CollectionRelationValidationError` を送出 |
| `diagnose()` | `Promise<CollectionDiagnosis>` | データベース全体で保存済みメタデータレコードと物理テーブルを読み取り専用で突合し、孤立メタデータ（`COLLECTION_TABLE_MISSING`、`orphaned: true`）やカラムと型のドリフト問題を検出 |

Builder、Migration、Metadata Service による更新が成功すると、接続レベルのキャッシュは自動的に無効化されます。外部ツールで直接データベース構造を変更した場合にのみ、手動で `refresh()` または `invalidate()` を呼び出してください。

### connection.collectionMetadata

物理テーブル構造を変更せずに補足メタデータを保守するためのインターフェースです。すべての書き込みメソッドは `{ expectedRevision }` による Compare-And-Swap 並行性制御に対応し（リビジョン不一致時は `CollectionMetadataConflictError` を送出）、影響を受ける Collection の解決キャッシュを自動的に無効化します。

| メソッド / プロパティ | 説明 |
| --- | --- |
| `capabilities` | 下位 Store の `writable` と並行性機能を参照 |
| `get(name)` | 保存されている `{ document, revision }` を取得 |
| `updateCollection(name, patch, options?)` | Collection レベルの `naming`、`title`、`description`、`optimisticLock` を部分更新（フィールドに `null` を渡すと消去） |
| `updateField(collection, field, patch, options?)` | フィールド補足メタデータの `type`、`values`、`title`、`description` を部分更新（`type: null` を渡すと物理検査型へ復元。書き込み前に物理カラムとの互換性を検証） |
| `removeField(collection, field, options?)` | 指定フィールドまたはリレーションの補足メタデータを削除 |
| `setRelation(collection, name, relation, options?)` | リレーションメタデータを 1 件追加または置換 |
| `removeRelation(collection, name, options?)` | リレーションメタデータを 1 件削除 |
| `replaceDocument(document, options?)` | 正規化済み `CollectionMetadataDocument` を検証して丸ごと置換（ドキュメントが空になった場合はレコードを自動削除） |
| `removeDocument(name, options?)` | Collection の補足メタデータドキュメント全体を削除 |

```ts
const metadata = db.connection('main').collectionMetadata;
const current = await metadata.get('orders');

await metadata.updateCollection(
  'orders',
  { title: '販売注文' },
  { expectedRevision: current?.revision ?? null },
);

// 外部または既存の整数カラムに真偽値セマンティクスを補足（DDL は実行されない）
await metadata.updateField('legacyFlags', 'enabled', { type: 'boolean' });
```

### connection.schemaInspector

**物理テーブル名と物理スキーマ** を直接指定して下位データベース構造を読み取り専用で検査します。補足メタデータの読み込みや命名変換は行いません。

| メソッド | 説明 |
| --- | --- |
| `listSchemas()` | 現在の接続から参照可能な物理スキーマと既定スキーマフラグを列挙 |
| `getPhysicalCollection({ tableName, schema? })` | 単一の物理テーブルまたはビューのカラム、主キー、一意制約、インデックス、外部キー、チェック制約、`inspection` 完全性レポートを取得 |
| `listPhysicalCollections(options?)` | `schemas`、`tableNamePrefixes`、`kinds`、`limit`、`cursor` で絞り込みながら物理オブジェクトのサマリーをページネーション列挙 |
| `scanPhysicalCollections(options?)` | すべての物理オブジェクトの完全構造をページネーションしながらストリームスキャン |

```ts
const inspector = db.connection('main').schemaInspector;
const physical = await inspector.getPhysicalCollection({
  schema: 'public',
  tableName: 'orders',
});

console.log(physical?.columns, physical?.inspection.aspects);
```

方言によって検査できる構造情報の範囲が異なるため、`physical.inspection.aspects` では `columns`、`primaryKey`、`uniqueConstraints`、`indexes`、`foreignKeys`、`checkConstraints`、`comments`、`viewDefinition` の各項目が `'complete'`、`'partial'`、`'unsupported'` のいずれの状態であるかが明示されます。`'unsupported'` を「データベースにその制約が存在しない」と誤認しないよう注意してください。

### collections ディレクトリキャッシュと CLI コマンド

管理対象接続で `pnpm nocobase db apply` によりスキーマを変更すると、`database/<connection>/collections/` 配下のキャッシュファイル（`collection.json`、`metadata.json`、`schema.json`、接続マニフェスト）が自動的に再生成されます。これらのファイルは自動生成物であるため、手動で編集しないでください。

よく使う検査および診断コマンド：

```bash
# ローカルの collections キャッシュが現在のデータベースと一致しているか検証
pnpm nocobase collections generate --connection main --check

# ローカルの collections キャッシュを再生成
pnpm nocobase collections generate --connection main

# Collection 解決、命名競合、孤立メタデータ、リレーション定義の問題を診断
pnpm nocobase collections doctor --connection main
```

## 次のステップ

- [テーブル作成とマイグレーション](migrations.md)：Collection の作成、変更、データ補完を追跡可能なマイグレーションタスクとして整理する
- [Repository によるデータ読み書き](repositories.md)：定義した Collection、列挙型、日時型、リレーションを使って業務 CRUD と権限フィルタを実行する
- [データベース接続と方言](connections-and-dialects.md)：8 種類のデータベースドライバー、接続パラメータ、バージョン互換要件を設定する
- [外部データベースの接続](external-databases.md)：既存の外部データベース向けに命名マッピングと手書きメタデータを設定する
