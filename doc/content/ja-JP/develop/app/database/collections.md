---
title: コレクションとフィールド
metaDescription: "NocoBase 3 CollectionBuilder リファレンス：コアの 2 層モデルと自動命名規則、テーブルの作成と変更、19 種類のフィールド型とクロスデータベース物理マッピング、修飾子と制約およびインデックス、4 種類のリレーションフィールド、ビューとマテリアライズドビュー、クロスデータベース機能マトリクス、ローカルキャッシュコマンド。"
---

NocoBase 3 において、**Collection** は業務データテーブルの論理モデルであり、`CollectionBuilder` はデータテーブル、フィールド、制約、インデックス、リレーション、ビューを宣言および進化させる統一ビルダーです。永続的なテーブル構造の変更は [データベースマイグレーション](migrations.md) に記述し、マイグレーションコンテキストの `builder` を通じて実行してください。

Knex.js の Schema Builder に慣れている方は、`CollectionBuilder` を使う前に次の 3 つの重要な違いを押さえておいてください。

1. **論理名で統一して記述する**：すべてのテーブル名、フィールド名、制約対象、リレーションキー、構造化ビューには論理名（例：`orderItems`、`customerId`）を渡し、命名規則によって物理テーブル名と物理カラム名を決定論的に導出します。
2. **2 層モデル（物理構造 + 補足メタデータ）**：物理テーブル、カラム、主キー、一意制約、外部キー、インデックスはデータベースを正とします。論理フィールド型（`enum`、`datetimeTz`、`json` など）、リレーション定義、楽観的ロック、`title`、`description` などデータベースだけでは完全に表現できない情報は補足メタデータに保存され、Builder が自動的に同期します。
3. **クロスデータベース機能認識とプレビュー**：すべての変更メソッドは `BuilderResult` を返し、`dryRun`、`previewSql`、`warnings`（機能ダウングレードやスキップの通知）、`impact`（影響レベル分類）、`strict` モードに対応しています。

## コアモデルと命名規約

### 2 層モデルと命名規則

実行時に Collection を解決する際は、「下位の物理テーブル構造 + 補足メタデータ + 接続およびコレクションの命名規則」を統合して完全な論理定義を組み立てます。

- **物理テーブルの存在が唯一の根拠**：物理テーブルが存在しない場合、メタデータに記録が残っていても `collections.get(name)` は `undefined` を返します。
- **自動命名マッピング**（既定は `underscored: true`、`tablePrefix: ''`）：
  - 論理テーブル名とフィールド名は自動的に `snake_case` へ変換され、テーブル名には接続レベルまたはコレクションレベルの `tablePrefix` が自動付与されます。
  - 自動生成されるインデックス名（`idx_...`）と外部キー名（`fk_...`）が 63 文字を超える場合、自動的に切り詰められて安定したハッシュ接尾辞が付与されます。本番マイグレーションの重要なインデックスや制約では、引き続き `name` を明示指定することを推奨します。
- **物理名の上書き禁止**：定義内で `tableName`、`columnName`、またはカスタム `namingStrategy` を渡すことはサポートされておらず、渡すと即座にエラーになります。外部キー、リレーション、構造化ビューは **参照先テーブルの有効な命名規則** に従って物理名を自動解決します（[Query による低レベルクエリ](query.md) は接続レベルの命名規則のみを使用し、コレクションレベルの `naming` 上書きは参照しない点に注意してください）。

### `builder` の取得と 3 つの記述スタイル

マイグレーション内では `up({ builder })` を直接分割代入し、ユーティリティスクリプトや統合テストでは `db.connection('main').builder`（または `db.builder('main')`）を使用します。`CollectionBuilder` は 3 種類の宣言形式に対応しています。

| 記述スタイル | エントリ | 適した用途 |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | 手書きの TypeScript マイグレーションおよびテスト（本ページの既定スタイル） |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | 設定オブジェクト、API ペイロード、動的に生成されるテーブル定義 |
| **Operation DSL** | `builder.apply(operations, options)` | シリアライズ、一括 `dryRun` プレビュー、監査が必要な変更計画 |

## テーブルの作成、変更、削除

`CollectionBuilder` の変更メソッドはすべて非同期で `Promise<BuilderResult>` を返し、最後の引数で省略可能な実行オプションを受け取ります。

| メソッド | 説明 |
| --- | --- |
| `createCollection(name, input, options?)` | 単一のテーブルを作成してメタデータを同期します。`{ ifNotExists: true }` を渡すと既存テーブルがある場合にスキップします（既存テーブルを新定義へ自動同期はしません） |
| `createCollections(items, options?)` | 配列順に複数テーブルをまとめて作成します。**自動トポロジカルソートは行わない**ため、外部キーで参照される親テーブルを先に並べる必要があります |
| `alterCollection(name, input, options?)` | 既存テーブルに対して列の追加、変更、削除、インデックスや制約の追加と削除、楽観的ロックの変更をまとめて実行します |
| `dropCollection(name, options?)` | 物理テーブルを削除しメタデータをクリーンアップします（`impact` は `destructive` と記録されます）。`{ ifExists: true }` を指定できます |
| `renameCollection(oldName, newName, options?)` | 通常のテーブルをリネームします。ビューには非対応で、外部参照が存在する場合やアトミックに移行できない補足メタデータがある場合は実行を拒否します |
| `hasCollection(name)` / `getCollection(name)` | 存在確認または現在の完全定義スナップショットの取得を行います（過去の自動生成インデックス名への互換対応など、必要な場面でのみ慎重に使用してください） |
| 単一操作のショートカットメソッド | `alterCollection()` で包まずに `addField`、`alterField`、`dropField`、`addIndex`、`dropIndex`、`addConstraint`、`dropConstraint` を直接呼び出せます |
| `apply(operations, options?)` | 構造化された `CollectionOperation[]` を一括実行またはプレビューします。すべてのトップレベルメソッドは内部で `apply()` に委譲します |

### テーブル作成とコレクション属性の例

コールバックオブジェクトは `naming({ underscored?, tablePrefix? })`、`dbSchema(schema)`、`title(text)`、`description(text)`、`optimisticLock(field)`（通常のテーブルのみ対応し、指定フィールドは **非 NULL の `integer` または `bigInt`** である必要があります）をサポートしています。

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('注文');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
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

### テーブル変更専用メソッド

`alterCollection()` のコールバック内でフィールド、リレーション、`index()`、`unique()`、`foreignKey()`、`primary()` を呼び出すと、すべて **新規追加** として扱われます。既存項目の変更や削除には次のメソッドを使用します。

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // 単一フィールドの場合は dropField('legacyCode') も使用可能
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // 楽観的ロックを解除する場合
});
```

- 物理カラムを所有しないリレーション（`hasOne`、`hasMany`、`belongsToMany`、または既存スカラー列を再利用する `belongsTo`）を削除する場合、`dropField` はメタデータのみを削除し `DROP COLUMN` は実行しません。
- `CollectionBuilder` には **独立した `renameField` メソッドがありません**。フィールド名の変更や既存テーブルへの NOT NULL 列追加の 3 ステップマイグレーション手順は、[データベースマイグレーション](migrations.md) を参照してください。

### 実行オプション、プレビュー、制約境界

```ts
// まず dryRun で SQL、クロス DB 警告、破壊的影響を確認（データベースは変更しない）
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// 問題がないことを確認してから本実行（strict: true はクロス DB 機能のダウングレードがあれば即座にエラー送出）
await builder.apply(operations, { strict: true });
```

- **主なオプション**：`dryRun`（コンパイルと計画のみ実行して DB を変更しない。`strict: true` を指定してもエラーを送出しない）、`previewSql`（生成された DDL 文の配列を返す）、`strict`（本実行時に機能のダウングレードやスキップが発生すると `UnsupportedCapabilityError` を送出する。削除確認スイッチではないため、破壊的変更は `result.impact` を確認する必要がある）、`ifNotExists` / `ifExists`。
- **トランザクション境界**：`builder` 自体はトランザクションを開始しません。マイグレーション外で DDL をトランザクションで囲む場合は、`db.transaction(async (tx) => { await tx.builder.createCollection(...); })` を使用します。
- **外部接続の制限**：`schemaManagement: 'external'` の接続で実際の DDL を実行すると即座に `SchemaManagementNotAllowedError` が送出されます。外部データベース連携の詳細は [外部データベースの接続](external-databases.md) を参照してください。

## フィールド型と修飾子

他の ORM の習慣から存在しないショートカットメソッドを推測するのではなく、業務上の意味に沿って汎用フィールド型を選択してください。

### 存在しないショートカット（推測防止）

| 存在しない記法 | NocoBase 3 の正しい記法 |
| --- | --- |
| `collection.timestamp()` | 正確な瞬間は `datetimeTz()`、ローカルカレンダー日時は `datetime()` を使用 |
| `collection.timestamps()` | `createdAt`、`updatedAt` フィールドを明示的に宣言 |
| `collection.bigIncrements()` | `collection.bigInt('id').primary().autoIncrement()` を使用 |
| `collection.binary()` | `collection.blob()` を使用 |
| `collection.jsonb()` | `collection.json()` を使用（PostgreSQL 専用の場合のみ `collection.native('col', 'jsonb')`） |

### 19 種類のスカラーフィールド早見表

以下のショートカットメソッドのほか、`collection.field({ name, type, ... })` のオブジェクト形式からチェーン修飾を続けることもできます。

| グループ | メソッドとシグネチャ | 用途とポイント |
| --- | --- | --- |
| **自動採番と整数** | `increments(name)` | 自動採番整数主キー。**`name` は必須**（既定で `id` にならない）で、主キーと自動採番が固定設定されます |
| | `integer(name)` | 32 ビット符号付き整数。件数、並び順、通常の外部キーに適しています |
| | `bigInt(name)` | 64 ビット大整数。Snowflake ID に適しており、`.primary().autoIncrement()` と組み合わせると大整数自動採番主キーになります |
| **小数** | `decimal(name, { precision?, scale? })` | 正確な 10 進小数。**金額や税率には必ずこれを使用**し、`precision` と `scale` を明示指定してください |
| | `float(name)` / `double(name)` | 単精度または倍精度の近似浮動小数点数。座標や重み付けなど誤差を許容できる用途のみに使用します |
| **テキストと列挙** | `string(name, { length? })` | 可変長の短い文字列。既定長は `255` です |
| | `char(name, { length })` | 固定長文字列。**`length` は必須の正の整数**です。データベース間で末尾空白の扱いが異なるため、通常テキストは `string()` を優先してください |
| | `text(name)` | 長文テキスト本文。OceanBase は `TEXT` 列の既定値に非対応のため、クロス DB 対応時は `text()` への `defaultTo()` を避けてください |
| | `enum(name, { values, length? })` | 固定の文字列メンバー集合を持つ論理列挙型。物理的には文字列列として保存し、Repository 層で厳格に検証します |
| **真偽値** | `boolean(name)` | 真偽値。`.notNull().defaultTo(false)` を推奨します。Repository は `true` / `false` を厳密に受け取り、`1`/`0` の暗黙変換は行いません |
| **日付と時刻** | `date(name)` | カレンダー日付のみ（時刻なし、タイムゾーンなし）。`YYYY-MM-DD` を返します |
| | `time(name)` | 当日時刻のみ（日付なし、タイムゾーンなし）。`HH:mm:ss.SSS` を返します |
| | `datetime(name)` | ローカルカレンダー日時（タイムゾーンなし）。`YYYY-MM-DDTHH:mm:ss.SSS` を返します |
| | `datetimeTz(name)` | 正確な瞬間（UTC へ統一正規化）。`YYYY-MM-DDTHH:mm:ss.SSSZ` を返し、`createdAt` などに適しています |
| **構造化とその他** | `json(name)` | 構造化 JSON ドキュメント。`defaultTo()` にオブジェクトや配列を指定できます（OceanBase は JSON 既定値非対応のため警告付きでスキップされます） |
| | `blob(name, { length? })` | 小容量バイナリデータ。画像や添付ファイルなどの大容量ファイルは [ファイルストレージ](../server/file-storage.md) を利用してください |
| | `uuid(name)` | UUID 識別子。分散主キーやべき等キーに適しています |
| | `native(name, nativeType, options?)` | データベース固有のネイティブ SQL 型（PostgreSQL の `inet`/`jsonb` など）を指定します。非対応データベース（SQLite など）では警告を出して汎用型（既定 `text`）にダウングレードします |

リスクの高いフィールドを使用する際は、次の 3 つのルールに特に注意してください。

- **`enum` のルール**：`values` は 1 から 256 個の重複しない非空文字列である必要があり、`defaultTo()` は有効なメンバーでなければなりません。現在のバージョンでは **`enum` を主キー、一意制約列、自動採番列、リレーション結合キーとして使用することは禁止** されており、Repository での直接ソートや `min`/`max` も非対応です。`alterField` での進化はメンバー追加または順序変更のみ許可され、既存メンバーの直接削除や名称変更はできません。
- **日時のルール**：3 桁のミリ秒精度に統一されており、年の範囲は `1000–9999` です。現在のバージョンでは **4 種類の日時フィールドをリレーション結合キーに使用することはできません**。また、Oracle では `datetimeTz` を主キーまたは一意制約列にできません。
- **クロス DB の外部キー一致**：MySQL と OceanBase では `increments()` が `int unsigned` を生成します。これを参照する整数型の外部キー列には必ず `.unsigned()` を付けてください。付けないと外部キー作成時に型不整合エラーになります。

### 主なチェーン修飾子

すべてのスカラーフィールド入口メソッドは、次のチェーン修飾子に対応しています。

| グループ | 修飾子 | 説明 |
| --- | --- | --- |
| **主キーと数値** | `primary(options?)`、`autoIncrement()`、`unsigned()` | 単一列主キー、自動採番、符号なし列を宣言します（複合主キーはテーブルレベルの `collection.primary([...])` を使用） |
| **NULL 許容と既定値** | `notNull()`、`nullable()`、`defaultTo(value)` | NULL 許容と物理既定値を設定します。既存データがあるテーブルへの NOT NULL 列追加は 3 ステップマイグレーションで行います |
| **一意制約とインデックス** | `unique(options?)`、`index(options?)` | 単一列の一意制約または検索インデックスを作成します。`name` や `predicate` などのオプションに対応します |
| **物理のみの外部キー** | `references({ collection, field \| fields })` | **データベースの物理外部キーのみを作成し、Repository のリレーションは登録しません**。リレーションフィールド上で呼び出すとエラーになります |
| **メタデータと下位オプション** | `title(text)`、`description(text)`、`dbComment(text)`、`db(options)` | 前者 2 つはアプリ層メタデータを書き込み、後者 2 つは物理カラムコメントや特定データベース向けの拡張オプションを書き込みます |

### クロスデータベース物理型対応表

下表は、各オープンソースデータベースおよび商用データベースにおいて Builder が実際にコンパイルする物理カラム型を示しています（KingbaseES は PostgreSQL に準拠し、OceanBase は MySQL に準拠します）。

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

## テーブルレベルの制約とインデックス

データ整合性には **制約**（`primary`、`unique`、`foreignKey`）、クエリ性能には **インデックス**（`index`）を使用します。本番マイグレーションの重要な制約やインデックスでは、後からのロールバックや削除を確実に行えるよう `name` を明示指定することを推奨します。

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // 複合主キー
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // 物理外部キー
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // 部分一意インデックス：未削除行のみを対象に同一注文内の sku 一意性を保証
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // 複合検索インデックス
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

クロスデータベースの主な境界は次のとおりです。

- **部分一意インデックスと通常の部分インデックス**：`predicate` は等価条件および `$eq`、`$ne`、`$gt`、`$gte`、`$lt`、`$lte`、`$notNull`、`$is` に対応しています。部分インデックス非対応のデータベース（MySQL、Oracle、Dameng、OceanBase など）では、**通常の `index` の `predicate` は全行対象の通常インデックスへダウングレード**（`warning`）される一方、**部分 `unique` 制約はそのままスキップ**（`unsafe` 警告）されます。クロスデータベース対応プロジェクトでは特に留意してください。
- **物理外部キーの差異**：`references.fields` は必須であり、ローカルの `fields` と個数が一致する必要があります。Oracle は `ON UPDATE` に対応しておらず、`ON DELETE` も `'cascade'` と `'set null'` のみ出力されます。SQL Server と Dameng は `'restrict'` を自動的に `'NO ACTION'` へマッピングします。
- **遅延制約（`deferrable`）**：PostgreSQL、KingbaseES、Oracle のみ対応し、その他のデータベースでは通常の制約へダウングレードされます。
- **チェック制約（`CHECK`）**：現在のバージョンでは物理 SQL へコンパイルされません（実行時にスキップされ `unsafe` 警告が出ます）。業務上の値域チェックはサービス層の Zod や `enum()` に配置し、どうしても物理 `CHECK` 制約が必要な場合は対象データベースを確定したマイグレーション内で生 SQL により追加してください。

## リレーションフィールド

リレーションフィールドは、Collection 間の業務上の関連付けを補足メタデータに登録し、[Repository によるデータ読み書き](repositories.md) の `include`、リレーションフィルタリング、ネストされた関連書き込みで利用できるようにします。**すべてのリレーションキーには既定値がなくフィールド名からの自動推測も行われないため、すべて明示的に宣言する必要があります。**

### 4 種類のリレーションの必須キーと挙動

| リレーション種別 | 必須キー（すべて論理名） | 自テーブルに列を作成 | 既定でインデックスを作成 | 既定で物理外部キーを作成 |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey`（自テーブル）、`targetKey`（相手テーブル） | 同名のスカラー列が未宣言なら作成 | はい（`.index(false)` で無効化可） | いいえ（`.constraints(true)` で有効化） |
| `hasOne` | `sourceKey`（自テーブル）、`foreignKey`（相手テーブル） | いいえ | いいえ | いいえ |
| `hasMany` | `sourceKey`（自テーブル）、`foreignKey`（相手テーブル） | いいえ | いいえ | いいえ |
| `belongsToMany` | `sourceKey`（自テーブル）、`targetKey`（相手テーブル）、`through`（中間テーブル）、`foreignKey`（中間テーブル → 自テーブル）、`otherKey`（中間テーブル → 相手テーブル） | いいえ | いいえ | いいえ |

### 宣言例

- **`belongsTo`**：列の型、NULL 許容、`unsigned` を完全に制御できるよう、先にスカラー外部キー列を明示宣言してからリレーションを紐づける方法を推奨します。`belongsTo` に列を自動作成させる場合は、`.foreignKeyType(...)` を明示的に呼び出す必要があります。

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

- **`hasOne` と `hasMany`**：リレーションメタデータのみを書き込み、現在のテーブルには列を作成しません。ここでの `foreignKey` は相手テーブル上のフィールドを指します。

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`**：中間テーブルは自動作成されません。先に中間テーブルを明示的に作成し（複合キーへの一意制約設定を推奨）、その後で多対多リレーションを宣言します。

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

リレーションで結合する両端のフィールドは、同じ型ファミリー（両方とも数値系、または両方とも文字列系）に属している必要があり、`enum` と日時フィールドは使用できません。また、リレーションフィールド上で `references()` を呼び出さないでください。データベース全体のリレーション整合性は `db.connection('main').collections.validateRelations()` で検証できます。

## ビューとマテリアライズドビュー

`CollectionBuilder` は、通常ビュー（`createViewCollection` / `replaceViewCollection`）とマテリアライズドビュー（`createMaterializedViewCollection` / `refreshMaterializedViewCollection`）を解決可能な Collection としてマッピングできます。

```ts
// 1. 通常ビュー：構造化クエリ as() を推奨。元テーブルの命名規則に従って物理名を自動コンパイル
await builder.createViewCollection('paidOrders', (view) => {
  view.title('支払い済み注文');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. マテリアライズドビュー（構造化 DSL で Join や集計を表現できない場合、対象 DB 確定後に asRaw を使用）
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// PostgreSQL / KingbaseES で一意インデックスがある場合は並行更新が可能
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

ビュー利用時の境界は次のとおりです。

- **マテリアライズドビューの対応範囲**：マテリアライズドビューおよびその更新に対応しているのは PostgreSQL、KingbaseES、Oracle のみです。その他のデータベースではスキップされ `unsafe` 警告が発生します。
- **リネームおよび `dropViewCollection` 非対応**：`renameCollection()` はビューを拒否します。`dropCollection()` は `DROP TABLE` にコンパイルされるため、マイグレーションでビューを削除する場合は下位クライアントから `DROP VIEW` または `DROP MATERIALIZED VIEW` を実行し、メタデータをクリーンアップしてください。
- **Raw View の制限**：データベース内に `asRaw` ビューが存在する限り、SQL の依存関係を静的に解析できないため、`renameCollection()` は安全のため他テーブルのリネームも拒否します。

## クロスデータベース機能とローカルキャッシュコマンド

### 各データベースの機能対応表

実行時には `db.connection('main').capabilities` から現在の接続における 10 項目のスキーマ機能フラグを参照できます。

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

Builder は既定で **warning-first** 戦略を採用しており、対象データベースが非対応の機能に遭遇すると、ダウングレードやスキップの詳細を `BuilderResult.warnings` に書き込みます（コメント、遅延制約、通常の部分インデックス、`native` 型などは安全に `warning` としてダウングレードされ、部分一意制約、チェック制約、マテリアライズドビューなど安全にダウングレードできない項目はスキップされて `unsafe` として記録されます）。重要なマイグレーションや CI では `{ strict: true }` を渡すことで、警告が発生した時点で即座に `UnsupportedCapabilityError` を送出して実行をブロックできます。

### ローカルキャッシュコマンドと実行時ハンドル

管理対象接続で `pnpm nocobase db apply` を実行すると、`database/<connection>/collections/` 配下のローカルキャッシュファイルが自動更新されます（自動生成物であるため手動編集しないでください）。日常の検証とトラブルシューティングには次のコマンドを使用します。

```bash
# ローカルの collections キャッシュが現在のデータベースと一致するか検証
pnpm nocobase collections generate --connection main --check

# ローカルの collections キャッシュを再生成
pnpm nocobase collections generate --connection main

# Collection の解決、命名競合、孤立メタデータ、リレーション定義の問題を診断
pnpm nocobase collections doctor --connection main
```

サーバー側コードからプログラムでメタデータを読み取ったり保守したりする場合（DDL は実行しません）、接続上に 3 つの階層別ハンドルが用意されています（マイグレーションと Seed の制限付き接続では前 2 つは公開されません）。

- **`connection.collections`**：論理名で物理構造とメタデータを統合した完全定義を読み取ります（`get()`、`list()`、`validateRelations()`、`diagnose()`）。外部ツールで直接データベース構造を変更した後は `refresh()` でキャッシュを更新できます。
- **`connection.collectionMetadata`**：物理テーブル構造を変更せずに補足メタデータ（タイトル、説明、リレーション、論理型の補足など。`expectedRevision` による並行バージョンチェック対応）を読み書きします。
- **`connection.schemaInspector`**：物理テーブル名と物理スキーマを指定して、下位データベース構造を直接読み取り専用で検査します。

## 次のステップ

- [データベースマイグレーション](migrations.md)：Collection のテーブル作成、変更、データ補完を追跡可能なマイグレーションタスクとして整理する
- [Repository によるデータ読み書き](repositories.md)：定義済み Collection、列挙型、日時型、リレーションを使って業務 CRUD と権限フィルタリングを実行する
- [データベース接続と方言](connections-and-dialects.md)：各データベースドライバー、接続パラメータ、バージョン要件を設定する
- [外部データベースの接続](external-databases.md)：追加の管理対象データベースを設定する、または既存の外部データベース向けに命名マッピングとメタデータを作成する
