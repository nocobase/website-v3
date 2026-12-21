---
title: データベースエンジンとクエリ構文
metaDescription: "@nocobase/db と @nocobase/repository-input の接続、ダイアレクト、CollectionBuilder、リレーション、Repository、絞り込み、ページネーション、集計、トランザクション、マイグレーション、シードを解説します。"
---

`@nocobase/db` は、論理モデル、データアクセス、スキーマの進化、トランザクションを提供します。ダイアレクトのパッケージが特定のデータベースに接続し、アプリのランタイムが設定、リソースの発見、ライフサイクルを担います。`@nocobase/repository-input` は、クライアントとサーバーで共有できる移植可能な照会の入力ビルダーを提供します。

## アーキテクチャと入口

### 入口を選ぶ

| 入口 | 役割 |
| --- | --- |
| DatabaseManager / Connection | 名前付きおよび既定の接続、破棄、トランザクション |
| CollectionBuilder | テーブル、フィールド、リレーションのメタデータ、インデックス、スキーマの変更 |
| Repository | 論理モデルへのアクセス、リレーション、コーデック、ポリシー |
| Query | テーブル指向の照会、集合単位の埋め戻し、専用のレポート |
| Collections / SchemaInspector | 論理的な解決と物理的な調査 |
| Migrator / Seeder | 追跡されるスキーマの履歴と初期データ |

業務コードは通常 `Repository` から始めます。マイグレーションでは、スキーマには `CollectionBuilder` を、集合単位の埋め戻しには `Query` を使います。ドライバー固有の機能が、自動的に移植可能な公開 API になるわけではありません。

### アプリのデータベースを使う

```ts
import { databaseManagerToken } from '@nocobase/db';

// Inside a server route factory or ServiceProvider:
const database = app.container.resolve(databaseManagerToken);
const orders = database.repository('orders');
```

設定済みのホストのサービスを再利用します。独立したスクリプトやテストではマネージャーを作成できますが、終わったら破棄する必要があります。

### アプリとプラグインの組み込みの境界

アプリは接続を設定し、リソースを `database/<connection>/migrations/` と `seeds/` に置きます。プラグインは通常 `database/migrations/` と `seeds/` を提供し、`server/plugin.ts` でリソースのパスを宣言して、ホストが発見して実行できるようにします。どちらも `defineMigration()`、`defineSeed()` とそのコンテキストを使い、リソースの場所によってデータベースの意味が変わることはありません。

業務サービスはホストの `DatabaseManager` を再利用し、必要に応じて名前付きの接続を明示的に選びます。プラグインは、リクエストごとに接続を作成したり、自分の終了時に共有のマネージャーを破棄したりしてはいけません。接続をまたぐ照会とトランザクションの境界は、明示的に設計してください。トランザクションが自動ですべてのデータベースにまたがることはありません。データベースの操作はサーバーで実行され、クライアントは API を使います。

実装の手順については、[マイグレーションとシード](../app/database/migrations-and-seeds.md)、[複数データベースと既存データベース](../app/database/multiple-and-existing-databases.md)、[プラグインのデータベースリソースとマイグレーション](../plugins/server/database-and-migrations.md) を参照してください。

### 論理モデル、権限、前提

コレクションは、物理的なスキーマと補足のメタデータを組み合わせます。論理名は物理名と異なることがあります。`Repository` は論理的な対応を理解します。`Query` は物理的なテーブル名と列名を扱い、コレクションのフィールドの対応やテーブルの接頭辞は読まないため、埋め戻しでは対象を明示的に指定する必要があります。リレーションのメタデータとタイトルは、物理的な制約の代わりにはなりません。生成された `database/<connection>/collections/` のファイルはスナップショットで、スキーマの変更は引き続きマイグレーションで行います。

データベースのサービスは HTTP の身元を推測しません。認可から得たポリシーを Repository に結び付けてください。ユーザーのフィルターは、アクセス制御の代わりにはなりません。

このページの例では、`id`、`orderNo`、`title`、`status`、`amount`、`customerId` を持つ `orders` コレクションと、`customers`、`customerProfiles`、`tags`、`orderTags`、`orderStatuses` を使います。照会の例は、既存のモデルと、呼び出し元が認可を済ませたサーバー側のコードを前提にしています。シグネチャーについては [API と HTTP の規約](../reference/api-and-http-conventions.md) を、ダイアレクトの条件については [データベース設定と互換性](../app/database/database-configuration-and-compatibility.md) を参照してください。

## 接続とデータベースのダイアレクト

接続は、論理的なデータベースの機能を、データベースと名前空間に結び付けます。1 つのマネージャーが、それぞれ独立したダイアレクト、トランザクション、モデルの解決を持つ複数の接続を所有できます。

### 独立した接続

```ts
import { createDatabaseManager } from '@nocobase/db';
import sqlite from '@nocobase/db-sqlite';

const db = createDatabaseManager({
  default: 'main',
  connections: { main: sqlite({ filename: ':memory:' }) },
});
try {
  await db.connect();
  const connection = db.connection('main');
  console.log(connection.dialect);
} finally {
  await db.destroy();
}
```

メモリ上の SQLite は分離したテストに向いており、閉じると消えます。本番のアプリでは、リクエストごとにプールを作成するのではなく、既存のマネージャーを解決します。

コアのマネージャーはダイアレクトのパッケージをスキャンしません。独立した利用側は、ファクトリーまたは `drivers` のレジストリーを提供します。アプリのランタイムは、マネージャーを作成する前に、設定されたインストール済みの公式のダイアレクトを非同期で読み込みます。

### アプリの設定と複数の接続

`database.default` と `database.connections.<name>` を使い、リソースは `database/<name>/` の下に置きます。`db.connection('analytics')` と `db.repository('events', 'analytics')` は名前付きの接続を選び、省略すると既定の接続を使います。

接続は分散トランザクションのコーディネーターではありません。その接続のトランザクションが、別の接続の作業をアトミックにコミットすることはありません。

### 管理対象のデータベースと外部のデータベース

`schemaManagement: managed` は、フレームワークによるスキーマの管理を許可します。`external` はフレームワークの DDL とマイグレーションを制限し、補足のメタデータを必要とします。アプリは `database/<connection>/metadata/` を管理できます。これはデータの操作を読み取り専用にするものではなく、アクセスは引き続きデータベースの認証情報と業務のポリシーで制御されます。

### ダイアレクトの違いと診断

SQLite のファイル名、ネットワークのアドレス、Oracle の `serviceName`、TLS、ネイティブの依存関係は、選んだダイアレクトに合わせて設定します。接続性を確認する前に、インストールされたドライバー、フィールド、環境変数の優先順位を確認してください。ダイアレクトを変えても、既存のデータが修復されたり移行されたりはしません。

`config check --no-connect` は設定だけを確認し、接続のチェックでもマイグレーションは実行されません。[設定リファレンス](../reference/configuration.md)、[データベース設定と互換性](../app/database/database-configuration-and-compatibility.md)、[複数データベースと既存データベース](../app/database/multiple-and-existing-databases.md) を参照してください。

## テーブル、フィールド、インデックス、制約

`CollectionBuilder` は、論理的なコレクションの定義をデータベースのスキーマに変換し、モデルに必要なメタデータを同期します。アプリとプラグインは、マイグレーションのコールバック `up({ builder })` と `down({ builder })` の中でこれを使います。以下のコード片は、それらのコールバックの中に置きます。

### コレクションを作成する

コールバックで注文のテーブルを宣言します。

```ts
await builder.createCollection('orders', (c) => {
  c.increments('id');
  c.string('orderNo', { length: 64 }).notNull().unique();
  c.string('status', { length: 32 }).notNull().defaultTo('draft');
  c.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  c.integer('customerId').unsigned().nullable();
  c.datetimeTz('createdAt').notNull();
  c.index(['status', 'id']);
});
```

マイグレーションを適用すると、`orders` には宣言した 6 つのフィールド、一意の注文番号、ステータスのインデックスができます。フレームワークが暗黙に `id`、`createdAt`、`updatedAt` のフィールドを追加することはありません。`increments()` は自動採番の主キーを明示的に作成します。通常のフィールドに `id` という名前を付けても主キーにはなりません。この例の `createdAt` には既定値がないため、注文の作成時に指定します。

`createCollection()` は定義のオブジェクトも受け付けます。これは注文のテーブルにフィールドを追加するのではなく、別のステータス辞書を作成します。

```ts
await builder.createCollection('orderStatuses', {
  fields: [
    { name: 'code', type: 'string', length: 32, primaryKey: true, nullable: false },
    { name: 'title', type: 'string', length: 100, nullable: false },
  ],
});
```

オブジェクトには `fields`、`indexes`、`constraints` などのプロパティが含まれます。フィールドの配列だけを 2 つ目の引数にすることはできません。変化していく業務モデルをインポートするのではなく、どちらかの形式で固定の定義をマイグレーションの中に書きます。複数のコレクションをまとめて作成するには、`createCollections([{ name, definition }])` が同じ定義の形式を受け付けます。

### フィールドと既定値を宣言する

オプションとメソッドチェーンで、同じルールを表せます。`c.string('title', { nullable: false })` と `c.string('title').notNull()` は同等です。1 つのファイルでは、主に 1 つの書き方を使ってください。

| データ | 宣言 | 境界 |
| --- | --- | --- |
| 短いテキスト | `c.string('title', { length: 120 })` | 空の内容と長さは、引き続きエンドポイントで検証する |
| 長いテキスト | `c.text('note')` | 長いテキストの上限を、短い文字列の長さで表さない |
| 真偽値 | `c.boolean('active').notNull().defaultTo(true)` | NULL を許可するかどうかを決める |
| 整数 | `c.integer('quantity').notNull().defaultTo(1)` | NULL でないことは正の値であることを意味しない |
| 正確な金額 | `c.decimal('amount', { precision: 12, scale: 2 })` | 読み書きで小数の精度を保つ |
| 大きな整数 | `c.bigInt('externalId')` | JavaScript の安全な整数の範囲を超える場合は 10 進数の文字列を使う |
| 暦の値 | `c.date('dueDate')`、`c.time('opensAt')`、`c.datetime('scheduledAt')` | 絶対的な時刻と区別する |
| 時刻 | `c.datetimeTz('paidAt')` | UTC の意味を使う |
| 構造化データ | `c.json('settings')` | ダイアレクトごとのエンコードは Repository に任せる |
| 固定の列挙 | `c.enum('state', { values: ['draft', 'paid'] })` | メンバーの変更にはマイグレーションが必要。制約の対応はダイアレクトによる |

そのほかの型には `char`、`float`、`double`、`blob`、`uuid`、`native` があります。`char` には長さが、`native` にはネイティブの型名が必要で、移植性が制限されます。

既定値は、挿入時に省略されたフィールドを補います。既定値を変えても、既存のレコードが自動で更新されるわけではありません。埋め戻しはマイグレーションで明示的に定義してください。NULL 不可や一意性などのデータベースの制約は、エンドポイントの検証やアクセスのチェックの代わりにはなりません。

### キー、インデックス、制約を定義する

`primary()`、`unique()`、`index()` は、1 つのフィールド名または配列を受け付けます。たとえば `c.unique(['customerId', 'orderNo'])` は、各フィールドではなくその組み合わせを一意にします。中間テーブルでは、`c.primary(['orderId', 'tagId'])` で複合主キーにできます。

既存のコレクションには `addIndex()` と `addConstraint()` を使います。この例には、`orders.customerId` と互換性のある既存の `customers.id` と、既存の NULL でない顧客 ID がすべて有効な参照であることが必要です。

```ts
await builder.addIndex('orders', {
  name: 'idx_orders_customer',
  fields: ['customerId'],
});
await builder.addConstraint('orders', {
  type: 'foreignKey',
  name: 'fk_orders_customer',
  fields: ['customerId'],
  references: { collection: 'customers', fields: ['id'] },
  onDelete: 'restrict',
});
```

インデックスは照会を支え、外部キーは有効な参照を強制します。`onDelete: 'restrict'` は、注文がまだ参照している顧客の削除を拒否します。これらの操作は、同じ名前で元に戻します：`dropConstraint('orders', 'fk_orders_customer')` と `dropIndex('orders', 'idx_orders_customer')`。明示的なインデックスと制約の名前は、大文字小文字の変換なしにそのまま使われます。同じ外部キーに対して、インデックスや制約を重複して作成しないでください。

### 既存のスキーマを変更する

マージ済みまたはリリース済みのマイグレーションは変更しません。明示的な構造の操作を含む、あとのマイグレーションを追加します。

```ts
await builder.alterCollection('orders', (c) => {
  c.text('note').nullable();
});
```

明示的な業務ルールで `note` を埋め戻し、制約を厳しくする前に NULL が残っていないことを確認します。

```ts
await builder.alterField('orders', 'note', { type: 'text', nullable: false });
```

フィールドを変更するときは、該当する型、長さ、精度を明示的に保ち、対象のデータベースで結果を確認してください。

1 つのフィールドには `addField(collection, field)` も使えます。フィールドは `dropField()` で、コレクションは `dropCollection()` で削除します。これらの操作では、影響を受けるデータが失われます。`renameCollection(oldName, newName)` はテーブルのコレクションに対応していますが、先に処理が必要なリレーション、外部キー、ビューの依存関係があると拒否されることがあります。テーブルを削除して作り直すことで名前の変更の代わりにしないでください。

### 論理的な命名、メタデータ、変更のプレビュー

Builder の引数は、`orderItems` や `customerId` のような論理名です。`underscored` や `tablePrefix` を含む命名の設定が、物理名を決めます。接頭辞を自分で組み立てたり、`tableName` や `columnName` の対応を Builder に渡したりしないでください。

物理的なスキーマと補足のメタデータが一緒になってモデルを解決します。Builder はそれらを同期します。メタデータの同期を無効にしたり、`database/<connection>/collections/` 以下の生成されたファイルを編集したりしても、スキーマの変更の代わりにはなりません。キャッシュの確認については [マイグレーションとシード](../app/database/migrations-and-seeds.md) を参照してください。別のシステムが所有するスキーマには [外部の接続](../app/database/multiple-and-existing-databases.md) を使い、Builder の DDL は拒否されます。

Builder のプレビューは、個々の操作とダイアレクトの警告を報告します。

```ts
const result = await builder.addField(
  'orders',
  { name: 'note', type: 'text', nullable: true },
  { dryRun: true, previewSql: true },
);
console.log(result.sql, result.warnings, result.impact);
```

`dryRun: true` は、スキーマの変更もメタデータの同期も実行しません。`previewSql: true` は、アダプターが対応していれば SQL を返しますが、それ自体は実行を止めません。`warnings` は機能の制限を、`impact` はデータへの潜在的な影響を記述します。プレビューが成功を保証するわけではありません。この操作のプレビューは、保留中のタスクのファイルを一覧表示するだけの `db apply --dry-run` とは異なります。

実行時、`strict: true` は機能の警告をエラーにします。削除の確認のオプションではありません。`ifNotExists` と `ifExists` は、対応している作成や削除の操作をスキップしますが、既存のオブジェクトの形を修正することはありません。Builder の `transaction` オプションは、まだトランザクションを管理せず、`builder.transaction()` もトランザクションを開始しません。タスクのトランザクションはマイグレーションのランナーが管理します。

## リレーションと関連

リレーションを使うと、Repository は論理モデルを通じて関連するレコードを読み書きできます。これらの例は、自動採番の `id` と NULL 許容の整数 `customerId` を持つ `orders` を使い、マイグレーションの `up({ builder })` のコールバックで実行します。

### リレーションのフィールドとデータベースの制約

注文の `customerId` は、その顧客の ID を保存する物理的なフィールドです。`customer` はリレーションのフィールドで、その顧客をどう読み取るかを Repository に伝えます。データベースの外部キーは、NULL でない ID が実際の顧客を参照することを保証します。これらはそれぞれ役割が異なり、リレーションを宣言しても顧客へのアクセスは付与されません。

どのリレーションにも明示的なキーが必要で、`id` やリレーションの名前から推測されることはありません。

| リレーション | 必須のオプション |
| --- | --- |
| `belongsTo` | `foreignKey`、`targetKey` |
| `hasOne`、`hasMany` | `sourceKey`、`foreignKey` |
| `belongsToMany` | `sourceKey`、`targetKey`、`through`、`foreignKey`、`otherKey` |

論理的なフィールド名と、ダイアレクト固有の unsigned 属性を含めた互換性のあるキーの型を使います。リレーションを作成する前に、既存のレコードが制約を満たしているかを確認してください。

### 多対一、一対一、一対多のリレーション

顧客を作成してから、注文のリレーションを追加します。この時点で、既存の注文の `customerId` は NULL であるはずです。過去の ID が入っている場合は、先に対応する顧客をインポートして参照を検証します。

```ts
await builder.createCollection('customers', (c) => {
  c.increments('id');
  c.string('name', { length: 120 }).notNull();
});
await builder.alterCollection('orders', (c) => {
  c.belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

`foreignKey('customerId')` は注文のフィールドを再利用し、`targetKey('id')` は顧客の主キーを指します。これで Repository は `include('customer', ...)` で顧客を読み取れます。

`belongsTo` はローカルに外部キーの列を作成することもできますが、明示的な `foreignKeyType` が必要です。たとえば `c.belongsTo('customer', 'customers', { foreignKeyType: 'integer', unsigned: true })` を使い、両方のキーを指定します。既存のスカラーのフィールドには、このオプションは不要です。NULL 許容、既定値、型を明示できるよう、スカラーのフィールドは別に宣言することを優先してください。

顧客の注文の一覧は逆方向のリレーションで、外部キーは注文側に残ります。

```ts
await builder.alterCollection('customers', (c) => {
  c.hasMany('orders', 'orders')
    .sourceKey('id')
    .foreignKey('customerId');
});
```

`hasMany` はリレーションのメタデータを追加するだけで、別の外部キーのフィールドは作成しません。顧客ごとにプロフィールを最大 1 つにするには、`hasOne` を使い、プロフィールの顧客 ID を一意にします。

```ts
await builder.createCollection('customerProfiles', (c) => {
  c.increments('id');
  c.integer('customerId').unsigned().notNull().unique();
  c.text('notes');
  c.belongsTo('customer', 'customers', { index: false })
    .foreignKey('customerId').targetKey('id')
    .constraints(true).onDelete('cascade');
});
await builder.alterCollection('customers', (c) => {
  c.hasOne('profile', 'customerProfiles')
    .sourceKey('id').foreignKey('customerId');
});
```

`hasOne` だけでは、データベースでプロフィールが 1 つであることは強制されません。`unique()` が顧客 ID の重複を拒否します。これはすでにインデックスを提供しているため、リレーションでは別の既定のインデックスを作らないよう `index: false` を設定しています。ここでは顧客を削除するとそのプロフィールも削除されますが、これはこの例での明示的な業務上の選択です。

### 多対多のリレーションと中間テーブル

1 つの注文に複数のタグを付けられ、各タグも複数の注文に付けられます。リレーションを宣言する前に、タグと中間テーブルを作成します。

```ts
await builder.createCollection('tags', (c) => {
  c.increments('id');
  c.string('name', { length: 64 }).notNull().unique();
});
await builder.createCollection('orderTags', (c) => {
  c.integer('orderId').unsigned().notNull();
  c.integer('tagId').unsigned().notNull();
  c.primary(['orderId', 'tagId']);
  c.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    onDelete: 'cascade',
  });
  c.foreignKey('tagId', {
    references: { collection: 'tags', fields: ['id'] },
    onDelete: 'cascade',
  });
});
await builder.alterCollection('orders', (c) => {
  c.belongsToMany('tags', 'tags')
    .sourceKey('id').targetKey('id')
    .through('orderTags').foreignKey('orderId').otherKey('tagId');
});
```

`foreignKey` は注文を指す中間テーブルのフィールドで、`otherKey` はタグを指します。複合主キーが、注文とタグの組の重複を防ぎます。リレーションが `orderTags` を自動で作成することはありません。並び順など、中間テーブルの追加のフィールドは明示的に宣言します。この例では、注文やタグを削除すると、その中間の行は連鎖して削除されますが、反対側の業務レコードは削除されません。

### インデックス、削除と更新のルール

`belongsTo` は既定で外部キーのインデックスを追加し、`index: false` でこれを無効にします。名前付きのインデックスがすでにある場合、特に `addField()` で別にリレーションを追加する場合は、インデックスの重複を避けるため `index: false` を設定します。

自動の外部キーを作成するのは、`constraints: true` または `.constraints(true)` だけです。`foreignKey()` や `addConstraint()` ですでに作成している場合は、リレーションで `constraints: false` を使います。これで既存のデータベースの制約が削除されることはありません。`hasOne`、`hasMany`、`belongsToMany` が、相手のテーブルの制約を代わりに用意することはありません。

`onDelete` と `onUpdate` は、データベースの機能に応じて `restrict`、`cascade`、`set null`、`set default`、`no action` を受け付けます。`set null` には NULL 許容のフィールドが、`set default` には参照を満たす既定値も必要です。データベースによって削除の既定の動作が同じだとは考えないでください。

ロールバックでは、参照されるコレクションを削除する前に、依存関係の順にリレーション、制約、インデックス、追加したフィールドを削除します。スカラーのフィールドを再利用するリレーションを削除しても、そのフィールドや、明示的に作成したすべてのインデックスと制約は削除されません。テストでは、Repository がリレーションを読み取れることの確認にとどまらず、実際のスキーマ、無効な参照、重複した関連、削除後のレコードを確認してください。

## Repository とデータの操作

Repository は、コレクションの論理的なフィールドとリレーションを読み書きし、コーデック、照会の取り決め、結び付けたポリシーを適用します。取得しても、テーブルが作成されたり、呼び出し元が認証されたりはしません。

このセクションでは、サーバー側からのデータベースへの直接のアクセスを扱います。クライアントから呼び出すには、`defineRepositoryApiRoutes()` で Repository のデータ API を宣言し、`api.repository(name)` を使います。[HTTP ルート、ミドルウェア、Repository ルート、API Client](http-and-repository-routes.md) を参照してください。データベースの操作が自動で HTTP のエンドポイントになることはありません。

### 1 件のレコードの書き込み

この例は `SO-001` が存在しないことを前提にしています。ユーザー向けの呼び出し側は、先に認可から得たポリシーを結び付ける必要があります。

```ts
import type { DatabaseManager } from '@nocobase/db';

export async function createOrder(database: DatabaseManager) {
  const orders = database.repository('orders');
  const result = await orders.createOne({
    values: { orderNo: 'SO-001', title: 'First order', amount: '19.90' },
  });
  return result.record;
}
```

`createOne()`、`updateOne()`、`upsertOne()` は変更の結果を返します。結果を行として扱わず、`.record` を読み取ってください。正確な小数の文字列を使うと、金額の浮動小数点の誤差を避けられます。

### 読み書きの取り決め

| メソッド | 動作 |
| --- | --- |
| `findMany()` | 遅延評価の照会。配列を await するか、非同期で反復する |
| `findOne()` | レコードまたは `undefined`。一意であることは保証しない |
| `count()` / `exists()` | 件数または存在 |
| `updateOne()` / `deleteOne()` | 対象がちょうど 1 件であることが必要 |
| `upsertOne()` | 一意のセレクターと、作成と更新で別々の入力 |
| 一括の作成、更新、削除 | 件数と、必要に応じて選んだレコード |

await と反復を混ぜたり、同じ照会を何度も反復したりしないでください。一括の更新と削除には、フィルターまたは明示的な `all: true` が必要です。一括の値は、1 件のレコードでのネストしたリレーションの操作のすべてに対応しているわけではありません。

### 選択、認可、Query の使い分け

必要なフィールドだけを選びます。選択を省略すると通常すべてのスカラーが読み取られますが、それで機密のフィールドを公開してはいけません。サーバーが導いた行、フィールド、リレーションのポリシーは `withPolicy()` で適用します。変更後に返す読み取りも、ポリシーに従います。呼び出し側が指定したフィルターは、アクセスを付与しません。外部からの照会の入力では、フィールド、上限、複雑さを検証してください。

`Query` は、集合単位の埋め戻しや、Repository では表現できないテーブルの照会に使います。Query は Repository の対応付けやポリシーの意味をすべて引き継ぐわけではないため、命名と認可は明示的に扱ってください。

## 絞り込み、並べ替え、ページネーション

Repository はレコードを絞り込み、並べ替えてから、ページに分けます。一覧、件数、エクスポートで同じ認可の範囲を共有し、合計が漏れたり、存在しないページが生じたりしないようにします。

### 上限のある一覧の照会

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function searchOrders(db: DatabaseManager, policy: RepositoryPolicy,
  input: { q: string; page: number; pageSize: number }) {
  const { q, page, pageSize } = input;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize)
    || pageSize < 1 || pageSize > 100) throw new Error('Invalid pagination');
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset)) throw new Error('Invalid offset');
  const orders = db.repository('orders').withPolicy(policy);
  const filter = q ? ((f: import('@nocobase/db').FilterBuilder) =>
    f.string('title').includes(q)) : undefined;
  const data = await orders.findMany({
    filter, select: (s) => s.fields('id', 'title', 'status'),
    sort: (s) => s.field('id').asc(), limit: pageSize, offset,
  });
  const total = await orders.count({ filter });
  return { data, total };
}
```

ここでは、認可済みの Repository とフィルターを再利用しています。検索文字列の長さにも上限を設け、大きなオフセットのコストを評価してください。一覧と件数は別々の照会で、自動で 1 つのスナップショットになるわけではありません。

### 入力の形式

スカラー値の等価には `{ status: 'draft' }` を、複雑な条件には Filter Builder または JSON AST を使います。`{ amount: { gte: 100 } }` のようなネストした演算子のオブジェクトは、等価の省略形ではありません。使わないフィルターには、空のオブジェクトを渡さずに省略します。

ノードは `f.and([...])` と `f.or([...])` で組み合わせます。文字列、数値、日付、JSON にはそれぞれ別の演算子があります。文字列の比較で、タイムゾーンを考慮した日付の意味を表すことはできません。

### カーソルによるページネーションと整合性

カーソルは並べ替えの値の排他的な境界で、そのレコードがまだ存在している必要はありません。NULL を許可しないメタデータを持つ明示的なスカラーの並べ替えと、同順位を決めるための完全な主キーまたは一意キーを用意します。カーソルのキーは最終的な並べ替えの軸と完全に一致している必要があり、`offset` とは組み合わせられません。

`direction: 'backward'` は、元の並べ替えの順序を保ったまま、境界の直前のページを選びます。最初のページでは `direction` を省略します。`direction` を明示する場合はカーソルが必要です。結果には、`pageInfo` や `nextCursor` の包みは自動では付きません。

ページネーションはリクエストをまたいだスナップショットを提供せず、並べ替えの値が変わるとレコードが移動することがあります。必要な場合は、適切な分離レベルや業務上のスナップショットを使ってください。並べ替えは安定させ、フィルターと並べ替えに合わせてインデックスを設計します。

## 関連の照会

関連の照会は、物理的なテーブル名を手で組み立てるのではなく、宣言されたメタデータを通じて関連するレコードを読み取ります。各リレーションには、メタデータと、選択したデータを読み取る権限が必要です。

### ルートとリレーションの選択

```ts
const customers = await db.repository('customers').findMany({
  select: (s) => s.fields('id', 'name').include('orders', (orders) =>
    orders.fields('id', 'title', 'amount')
      .filter({ status: 'draft' })
      .sort((s) => s.field('id').asc())
      .limit(10)),
  sort: (s) => s.field('id').asc(),
  limit: 20,
});
```

ルートは最大 20 人の顧客を返し、それぞれに最大 10 件の下書きの注文が付きます。リレーションのローカルなフィルターは注文を変えるだけで、ルートの顧客の集合は変えません。リレーションで顧客を絞り込むには、ルートのリレーションの条件が必要です。

### 結果の形とローカルな条件

| リレーション | 一致なし | 一致あり |
| --- | --- | --- |
| `belongsTo` / `hasOne` | `null` | オブジェクト |
| `hasMany` / `belongsToMany` | `[]` | 配列 |

`select` がない場合、スカラーのフィールドは読み取られますが、リレーションは展開されません。空の `fields()` は、ルートのスカラーを明示的に何も選ばないことを意味し、`fields` を省略すると既定のスカラーが残ります。同じリレーションを重複して include すると失敗します。

対多のリレーションは、ローカルな並べ替え、件数の上限、カーソルに対応しています。対一はページネーションや集計に対応していません。リレーションのビルダーはイミュータブルです。チェーンの結果を捨てずに返してください。`combine()` は、独立したレコード、件数、合計の分岐を返します。レコードの分岐の上限が、別の統計の分岐を自動で制限することはありません。

### コストとアクセス

リレーションは分岐ごとにまとめて読み込まれますが、ローカルな上限があっても、データベースが親ごとにその件数だけを読み取るとは限りません。深いリレーションや大きなリレーションでは、照会の回数、メモリ、ペイロードのサイズを評価してください。フィールドを選び、ポリシーを明示的に結び付けてください。リレーションが対象のアクセスルールを回避することはなく、複数の分岐が自動で同じスナップショットを共有するわけでもありません。

## 集計と統計

集計は、件数、合計、平均、最大値や最小値をデータベースで計算します。統計からも情報が漏れることがあるため、詳細のレコードと同じアクセスの範囲を適用します。

### 全体の集計とグループ化した集計

```ts
const totals = await db.repository('orders').aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({ count: a.count(), total: a.sum('amount') }),
});

const byStatus = await db.repository('orders').groupBy({
  by: ['status'],
  aggregate: (a) => ({ count: a.count(), total: a.sum('amount') }),
  having: (f) => f.number('count').gte(2),
  sort: (s) => s.field('status').asc(),
});
```

`aggregate()` は、レコードの包みなしで、エイリアスと値のオブジェクトを返します。`groupBy()` は、グループ化したフィールドとエイリアスを返します。まず元のレコードを絞り込み、グループ化してから、グループ化した結果に `having` を適用します。

### 数値、空の集合、グループ化の制約

| 操作 | 意味 |
| --- | --- |
| `count()` | 行の数。空の集合では数値の 0 |
| `count(field)` | SQL の NULL を無視する |
| `sum()` / `avg()` | 整数や DECIMAL のフィールドでは精度を保つ文字列。浮動小数点では数値 |
| `min()` / `max()` | フィールドの論理的な結果の型を保つ |
| 空の集合での `sum` / `avg` / `min` / `max` | `null` |

金額や大きな整数を一律に `Number()` で変換しないでください。表示の書式と計算を分け、丸めをどこで行うかを決めてください。

`by` は空でなく一意である必要があり、集計のエイリアスがグループ化したフィールドと同じ名前になってはいけません。`having` と並べ替えは、グループのフィールドかエイリアスに対して行い、グループ化していない任意のフィールドには使えません。Repository の `groupBy` には、現在 `select`、`limit`、`offset`、カーソルがありません。複雑なレポートでは、認可を保ったまま、`Query` や専用の集計テーブルを検討してください。

対多の Select の分岐は、`count`、`sum`、`combine` に対応しています。レコードのページと合計の分岐では別々のローカルのオプションを使えるため、数える範囲を明示的に定めてください。空の集合、NULL、正確な小数、ステータスのグループ、アクセスできないレコードをテストします。

## 照会の入力とビルダー

`@nocobase/repository-input` は、クライアントとサーバーのための移植可能な照会の取り決めを提供します。ビルダーはコードの式をシリアライズ可能なデータに変換し、実行と認可は引き続きサーバーの責任です。

### 入力を組み立てる

```ts
import { buildFilter, buildSelect, buildSort } from '@nocobase/repository-input';

export const orderQuery = {
  filter: buildFilter((f) => f.string('status').eq('paid')),
  select: buildSelect((s) => s.fields('id', 'orderNo', 'amount')),
  sort: buildSort((s) => s.field('id').asc()),
};
const json = JSON.stringify(orderQuery);
```

`buildFilter`、`buildSelect`、`buildSort`、`buildAggregate` は AST または同期のコールバックを受け取り、切り離された JSON のスナップショットを返します。Filter はスカラー値の等価の省略形も受け付けます。入力を組み立てても、データベースに接続したり、フィールドへのアクセスを付与したりはしません。

| 形式 | 用途 |
| --- | --- |
| 等価の省略形 | 単純なスカラー値の条件 |
| ビルダーのコールバック | 読みやすいプログラムでの組み立て |
| JSON AST | 保存、送信、動的な組み立て |

JSON で送信する前に、コールバックを具体化します。非同期のコールバック、循環、無効な数値、サポートされない位置の関数は失敗します。日付は ISO 文字列に、bigint は 10 進数の文字列になります。ネイティブの bigint は、Filter の JSON のリテラルとしては引き続き無効です。

### 変数、変更入力、サーバーでの検証

`context` は照会の変数を提供するもので、トランザクションのハンドルや権限ではありません。どの変数を信頼できる身元から導き、どの変数を検証済みのユーザーの入力から取るかは、サーバーが決めます。

`buildCreateValues` と `buildUpdateValues` は、変更の入力を具体化します。API Client の `build*Options` ヘルパーは、完全なリモートのリクエストを生成します。フレームワーク内部の `internal/*` の入口は避けてください。

保存された照会は、コレクション、フィールドの型、リレーションの深さ、上限、ポリシーに照らして検証します。公式のビルダーが任意のアクセスを認可するわけではありません。BIGINT や DECIMAL のフィールドで必要な場合は、文字列で正確な数値を保ちます。テストでは、ビルダーと AST の実行結果を比較します。JSON の形だけでは、データベースでの意味は確認できません。[HTTP ルート、ミドルウェア、Repository ルート、API Client](http-and-repository-routes.md) を参照してください。

## トランザクション

トランザクションは、1 つの接続上の操作をまとめてコミットまたはロールバックします。その範囲は業務サービスが定め、Repository、Query、Builder の作業はコールバックの接続を使う必要があります。

### 接続を伝播させる

```ts
import type { DatabaseManager } from '@nocobase/db';

export async function markPaid(db: DatabaseManager, orderNo: string,
  notify: (orderNo: string) => Promise<void>) {
  return db.transaction(async (connection) => {
    const result = await connection.repository('orders').updateOne({
      filter: { orderNo }, values: { status: 'paid' },
    });
    connection.afterCommit(() => notify(orderNo));
    return result.record;
  });
}
```

これはコミット後の通知を示すもので、注文の認可や状態の確認を完全に行うものではありません。実際の業務の境界の中で、ポリシーと並行性の制約を追加してください。

コールバックの中で、外側のマネージャーの Repository や、以前に取得したハンドルを使わないでください。それらは自動ではトランザクションに参加しません。コールバックの接続を、完了後も続く作業に渡すこともできません。

### コミットとロールバックのコールバック

無効化やスケジュールには `afterCommit()` を使います。ロールバックすると、これらのコールバックは破棄されます。成功したネストしたトランザクションはコールバックを外側のトランザクションに統合し、ネストしたトランザクションがロールバックすると自分のコミットのコールバックを破棄します。

トランザクションの Promise はコミット後のコールバックを待ちますが、それらが失敗してもコミットは取り消されず、そのトランザクションも reject されません。エラーは接続の `onTransactionCallbackError` に送られ、設定されていなければ警告になります。確実な配信には、別に保存した保留中の作業が必要です。プロセス内のコールバックだけでは不十分です。

`afterRollback()` は、ロールバック後の記録や後片付けを行います。トランザクションの外では `afterCommit` はすぐに始まり、完了を待たないため、待機の意味が異なります。

### 並行性とダイアレクト

トランザクションで業務上のすべての競合がなくなるわけではありません。必要に応じて、一意制約、条件付きの更新、バージョン、ロックを使います。セーブポイント、トランザクション内の DDL、分離レベルは、ダイアレクトごとに検証してください。

`builder.transaction()` は、現在データベースのトランザクションを開始しません。マネージャーか接続を使ってください。接続のトランザクションは、ほかの接続や、外部のメールや HTTP のシステムも対象外です。

正常なコミット、それより前の書き込み後の失敗、コールバックの失敗、並行した変更をテストします。例外が起きただけでは、ロールバックの証明にはなりません。アプリでの使い方と検証については [トランザクションと並行性](../app/database/transactions-and-concurrency.md) を参照してください。

## データベースのマイグレーション

マイグレーションは、固定のスキーマや過去のデータの変更を記録します。アプリとプラグインは、同じ `defineMigration()` の API を使います。ファイルの場所と組み込みについては、[マイグレーションとシード](../app/database/migrations-and-seeds.md) と [プラグインのデータベースリソースとマイグレーション](../plugins/server/database-and-migrations.md) を参照してください。

### マイグレーションを定義する

既存の `orders` コレクションにメモを追加するこのマイグレーションを、`202611040010_add_order_note.ts` として保存します。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040010_add_order_note',
  async up({ builder }) {
    await builder.alterCollection('orders', (c) => {
      c.text('note').nullable();
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'note');
  },
});
```

`defineMigration()` は定義に印を付けて返すだけで、実行はしません。ローダーは、その戻り値をデフォルトエクスポートとし、`name` が拡張子を除いたファイル名と一致することを求めます。名前付きの `up` や `down` を別々にエクスポートしたものや、プレーンなオブジェクトは受け付けません。

| オプション | 役割 |
| --- | --- |
| `name` | その接続のマイグレーションの取得元の中で一意。順序を決める |
| `up(context)` | 変更の必須の実装 |
| `down(context)` | 逆の操作。フィールドやテーブルを削除すると、そのデータも失われる |
| `irreversible` | 確実に元に戻す方法がない場合は `true` にする。`down` とは共存できない |
| `transaction` | `true`、`false`、または既定の `'auto'` |
| `shouldRun(context)` | 保留中のマイグレーションの実行前に、適用するかどうかを判定する真偽値のチェック |

`down()` か `irreversible: true` のどちらかを用意します。変化していくモデル、サービス、共有のスキーマの定義をインポートするのではなく、決まったフィールド、インデックス、制約で、マイグレーションを自己完結に保ちます。

### マイグレーションのコンテキストを使う

`up()`、`down()`、`shouldRun()` は `MigrationContext` を受け取ります。タスクに必要なメンバーを分割代入します。

| メンバー | 役割と境界 |
| --- | --- |
| `builder` | スキーマとモデルのメタデータの変更 |
| `query` | 行の読み取りと集合単位の修正。通常のマイグレーションでのデータのツール |
| `repository(name)` | コレクションのコーデック、コレクションの命名の上書き、リレーションの書き込み |
| `connection` | 接続の `name`、`driver`、`dialect`、`capabilities` と、低レベルの `client()` |
| `config` | `get()` による読み取り専用の設定 |
| `container` | タスクの所有者が提供する、制限されたサービスのリゾルバー |
| `configuration`、`parameters` | 取得元からの、任意の適用条件の設定と固定の対象のパラメーター |

`connection` は完全な実行時の接続ではありません。`repository()`、`builder`、`transaction()`、トランザクションのコールバックはありません。ランナーがタスクの接続とトランザクションに結び付けられるよう、コンテキストのトップレベルのツールを使います。外部の DatabaseManager から Repository を取得すると、そのトランザクションの外で書き込むことがあります。

マイグレーションの `repository()` は、実行時点のモデルを解決します。Query では正しく表現できない操作にだけ使い、その理由をコードのコメントで説明してください。`down()` でそれに依存したり、テーブル全体を Repository で 1 行ずつ読んで更新したりしないでください。マイグレーションとシードでのコンテキストの Repository の書き込みは、実行時の Repository の変更のイベントを発行しません。インストールが、業務のリスナーによるレコードの補完に依存してはいけません。

### 過去のデータを埋め戻して変換する

古い値は新しいマイグレーションで修正します。これは古い綴りだけを変え、ほかのステータスは保ちます。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040011_normalize_order_status',
  irreversible: true,
  async up({ query }) {
    await query.updateTable('orders')
      .set({ status: 'draft' })
      .where('status', '=', 'DRAFT')
      .execute();
  },
});
```

実行後、`DRAFT` は `draft` になり、ほかのレコードは変わりません。すでに `draft` だったレコードと変換されたレコードは区別できないため、この例は明示的に元に戻せないものとしています。元に戻す必要がある場合は、反対の一括更新で元に戻せるふりをするのではなく、変更の設計時に元のデータを十分に残しておきます。

`Query` は接続の命名を使いますが、コレクション固有のコーデックやリレーションの書き込みは使いません。通常の条件付きの更新には Query を、それらの意味が必要な場合にだけコンテキストの Repository を使います。`updateTable()` と `deleteFrom()` には条件が必要です。意図したテーブル全体の操作にだけ、明示的な `allowAllRows()` を使います。

新しい必須のフィールドでは、まず NULL 許容で追加し、明示的なルールで既存のレコードを埋め戻し、結果を確認してから NULL 不可にします。空のデータベースには変換すべき過去の行がありませんが、同じスキーマに到達すべきです。同じ実行の中でまだ実行されていないシードに依存しないでください。

### 設定、許可されたサービス、条件付きの実行

`config.get<T>(key)` はランナーが提供した設定を読み取り、キーがない場合は `undefined` を返します。ジェネリクスは実行時に検証しません。

```ts
const username = config.get<string>('users.initialAdmin.username');
```

アプリの起動とデータベースのコマンドは設定のスナップショットを提供します。単独のデータベースのランナーは、設定しない限り空のリーダーを既定にします。設定はマイグレーションの識別情報の一部ではなく、ロールバックはそのあとの時点で利用できる設定を受け取ります。変更可能な設定からスキーマやその逆の操作を導かないでください。

アプリレベルの `container` が現在許可しているのは、新しい識別子が必要なデータ操作のための `idGeneratorToken` だけです。

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

// Inside a callback that receives container:
const id = container.resolve(idGeneratorToken).generateString();
```

これはアプリの完全なコンテナではなく、`DatabaseManager` や任意の業務サービスは解決できません。単独の呼び出し側は、必要なサービスを提供する必要があります。生成した ID は、シードが既存のレコードを認識するための固定の業務キーの代わりにもなりません。

任意のコレクションにだけ適用するマイグレーションには `shouldRun()` を使います。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040012_normalize_optional_order_status',
  irreversible: true,
  async shouldRun({ builder }) {
    return builder.hasCollection('orders');
  },
  async up({ query }) {
    await query.updateTable('orders')
      .set({ status: 'draft' })
      .where('status', '=', 'DRAFT')
      .execute();
  },
});
```

条件は、タスクのトランザクションが始まる前に、マイグレーションのロックの下で実行され、状態を確認するだけにすべきです。`false` を返すと成功の履歴は記録されず、あとの実行で再び確認されます。`true` を返すと `up()` を実行できます。例外を投げたり、真偽値以外を返したりすると、実行は失敗します。一度成功すると、条件を再確認せずに履歴によってスキップされます。

必須のスキーマがないことを隠すために条件を使わないでください。`db apply --dry-run` は条件を呼び出さないため、プレビューに表示されたマイグレーションが実行されないこともあります。取得元の `parameters` は、同じマイグレーションの取得元を異なる固定の対象に適用する場合にだけ使います。パラメーターのセットが異なれば履歴の識別情報も異なります。`configuration` は識別情報に影響しません。通常のアプリやプラグインのマイグレーションには、どちらも必要ありません。

### 実行順序、ロールバック、チェックサム、検証

1 つの接続のアプリとプラグインのマイグレーションはまとめられ、名前の重複を確認されて、名前の順に並べられます。プラグインの登録順はマイグレーションの順序ではありません。実行されるのは成功の履歴がないマイグレーションだけで、1 回の実行で適用されたものは新しいバッチ番号を共有します。各タスクはそれぞれ独自のトランザクションを持ち、バッチ全体で 1 つのトランザクションではありません。

現在、`transaction: 'auto'` と `true` はどちらも接続のトランザクションに入り、`up()` とその成功の履歴の書き込みはその中で行われます。`false` ではタスクのトランザクションは作られず、失敗すると成功の記録なしに作業の一部が残ることがあります。トランザクションを有効にしても、すべてのダイアレクトが DDL をロールバックできるわけではありません。

失敗すると実行は止まり、それより前に完了したマイグレーションは残ります。あとの実行ではそれらをスキップし、未完了の作業を再試行します。マイグレーションのロックは、同じロックのプロトコルを使うランナーを直列化しますが、接続をまたいだアトミック性も、業務上の一意性も提供しません。接続の選択とフラグについては [CLI リファレンス](../reference/cli.md) を参照してください。

`db rollback` は最新のバッチ全体を扱い、実行と逆の順序で `down()` を呼び出して、そのマイグレーションの履歴を削除します。バッチにはアプリとプラグインのマイグレーションが含まれることがあります。ランナーは開始前にバッチ全体を検証し、元に戻せないマイグレーションが 1 つでもあると、ロールバックは始まりません。ロールバックしてもかまわない分離したデータベースでプレビューします。

```bash
pnpm nocobase db rollback --dry-run
```

範囲を確認したら、`--dry-run` なしで実行します。対話型のターミナルでは確認を求められ、非対話型の実行では明示的な `--force` が必要です。ロールバックも、1 つのアトミックなバッチのトランザクションではなく、タスクごとのトランザクションを使います。

シードには `down()` がなく、マイグレーションのロールバックでもシードの履歴はクリアされません。`db redo` はロールバックしてから保留中のマイグレーションとシードを適用するため、テーブルを作り直しても、成功したシードがそのレコードを再インストールするとは限りません。`db reset` は、`down()` を呼び出さずに管理対象のスキーマと履歴を削除し、空の状態からインストールします。意図して捨ててよいデータにだけ使い、アップグレードのテストやバックアップの復元には使わないでください。

マージまたはリリースしたら、マイグレーションの内容、名前、ファイル名は保ちます。フォーマットやコメントの編集でもチェックサムは変わります。その後の修正には、あとの順序になるマイグレーションを追加します。実行済みのファイルが変わると、既定では警告が出ます。`onChecksumMismatch: 'error'` にすると実行を拒否できます。`db repair` は記録されたチェックサムを現在のファイルに合わせるだけで、マイグレーションを実行したり、スキーマを修正したり、タスクを再び保留中にしたりはしません。データベースがすでに現在のソースの意味と一致していることを確認してから、検討してください。マージ前のマイグレーションの開発中は `db redo` を使います。リリース済みの変更には、引き続き新しいマイグレーションが必要です。

標準のビルドでは、マイグレーションとシードをコンパイルしたあとに `.manifest.json` が生成され、出力された成果物を検証しながらソースのチェックサムを保ちます。既存のビルドの手順とマニフェストは残してください。成果物がない場合や一致しない場合は、履歴やマニフェストを手で編集するのではなく、ビルドし直します。プラグインについては [プラグインのデータベースリソースとマイグレーション](../plugins/server/database-and-migrations.md) を参照してください。

アプリとプラグインは `@nocobase/app-testing/server` から `describeMigration()` をインポートし、実際のマイグレーションの取得元を渡して検証します。`before` で過去のデータを用意し、`up` で変更されたスキーマとレコードを確認し、`down` で元に戻したあとのデータを確認します。元に戻せないマイグレーションには `reversible: false` を設定します。このヘルパーは、物理的なスキーマとメタデータの整合性と、元に戻せるマイグレーションのロールバックと再適用を確認します。業務上のアサーションは自分で書いてください。[テストとチェック](../app/engineering/testing-and-checks.md) を参照してください。

## シードデータ

シードは、既定のステータスやカテゴリーなど、アプリやプラグインに必要な初期レコードをインストールします。スキーマの変更とアップグレード時の埋め戻しはマイグレーションに、ユーザーが作成した注文などの日常のレコードは業務サービスに属します。

### シードを定義してコンテキストを使う

アプリまたはプラグインのシードのディレクトリに `202611040010_default_order_statuses.ts` として保存します。

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202611040010_default_order_statuses',
  async run(context) {
    const statuses = context.repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Draft' },
      { code: 'paid', title: 'Paid' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

`defineSeed()` はタスクを定義し、ランナーが実行時に `run(context)` を呼び出します。定義はデフォルトエクスポートし、`name` はファイル名と一致させ、その接続のすべてのシードの取得元の中で一意にします。任意の設定は `transaction` と `sample` です。`down()`、`shouldRun()`、繰り返し実行のモードはありません。必要なスキーマは、先にマイグレーションで作成しておく必要があります。

`run()` は `SeedContext` を受け取ります。

| メンバー | 用途 |
| --- | --- |
| `repository(name)` | フィールドのコーデックとリレーションの書き込みを使って、コレクションのレコードをインストールする |
| `query` | コレクションのない物理的なテーブルの読み取りなど、Repository ではうまく表現できない操作 |
| `connection` | 接続名、ダイアレクト、機能、低レベルの `client()` |
| `config` | `get()` で初期化の設定を読み取る |
| `container` | ランナーが許可したサービス |

シードには `builder` がありません。新しいテーブルやフィールドは、先にマイグレーションで追加します。`repository()` と `query` はタスクの接続と、有効な場合はそのトランザクションに結び付いています。外部のマネージャーから別の Repository を取得して書き込まないでください。`connection` は制限されており（`connection.repository()` やタスクのトランザクション開始はできません）、`config` と `container` には `MigrationContext` と同じアプリレベルの境界があります。コンテキストの Repository での書き込みは、実行時の変更のイベントを発行しません。

### 冪等性と初期化の設定

初期化がどのフィールドを担うかを決めます。最初の例は足りないレコードを補うだけで、ユーザーの編集は保ちます。システムのステータスの固定のタイトルを元に戻すことをアプリが明示的に求める場合は、次を使います。

```ts
await context.repository('orderStatuses').upsertOne({
  filter: { code: 'draft' },
  create: { code: 'draft', title: 'Draft' },
  update: { title: 'Draft' },
});
```

`create` はレコードがない場合を、`update` は既存のレコードを扱います。これは既存のタイトルを `Draft` に戻すため、管理者がカスタマイズできる名前には向いていません。あとのバージョンでのデータの変更には、成功したファイルを編集するのではなく、新しいシードを追加します。

成功の履歴があれば、通常の起動ではシードはスキップされます。業務上の冪等性は、繰り返しの入力で重複したレコードが作られるのを防ぎます。どちらももう一方の代わりにはなりません。固定の業務キーは、データベースの一意性で支えます。挿入の前に確認しても、並行した競合はなくなりません。関係のないエラーを握りつぶすのではなく、競合でタスクを失敗させ、調査してから再試行してください。

設定できる既定値は、`run(context)` の中で読み取って検証します。

```ts
const title = context.config.get<unknown>('orders.initialDraftTitle') ?? 'Draft';
if (typeof title !== 'string' || title.trim().length === 0 || title.length > 100) {
  throw new Error('orders.initialDraftTitle must be a non-empty string of up to 100 characters.');
}
const statuses = context.repository('orderStatuses');
if (!(await statuses.findOne({ filter: { code: 'draft' } }))) {
  await statuses.createOne({ values: { code: 'draft', title } });
}
```

`orders.initialDraftTitle` は、アプリが所有するキーの例です。必要に応じてアプリの [設定とシークレット](../app/engineering/configuration-and-secrets.md) で宣言します。`config.get<T>()` の型パラメーターは、値を検証しません。初期化後に設定を変えても、シードが再実行されたり、ユーザーの編集がリセットされたりはしません。

### 必須のデータと任意のサンプル

既定の業務のステータスは必須のデータです。試すための架空の注文には `sample: true` を付けます（例：`202611040011_sample_order.ts`）。

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202611040011_sample_order',
  sample: true,
  async run(context) {
    const orders = context.repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SAMPLE-001' } })) return;
    await orders.createOne({
      values: {
        orderNo: 'SAMPLE-001',
        status: 'draft',
        amount: '12.50',
        customerId: null,
        createdAt: new Date('2026-10-01T00:00:00Z'),
      },
    });
  },
});
```

通常のシードは、そのレコードがサンプルのように見えるだけではスキップされません。アプリがサンプルのシードを自動で実行するのは、`app.sampleData: true` で接続を新規にインストールするときだけです（実行前にマイグレーションもシードの履歴もなかった場合か、管理対象のスキーマのリセットでそれを作り直したばかりの場合）。それ以外では `skipped` として記録され、あとで設定を有効にしても自動では実行されません。低レベルの Seeder を直接呼び出す場合は、`sample.enabled` で制御します。

開発中のアプリのディレクトリで、スキップされたサンプルを読み込むには次を実行します。

```bash
pnpm nocobase db sample
```

このコマンドは、スキップされたサンプルのシードと、登録されたサンプルデータのサービスを処理します。デプロイの成果物では拒否されます。ほかのプラグインの業務サービスが必要なサンプルは、それらのサービスをシードのコンテキストで公開しようとするのではなく、アプリの準備ができてから `sampleDataToken` を使って生成すべきです。[プラグインのデータベースリソースとマイグレーション](../plugins/server/database-and-migrations.md) を参照してください。

### 履歴、トランザクション、再試行、検証

1 つの接続のシードは、アプリのデータベースの計画でマイグレーションのあとに、名前の順に実行されます。既定の `transaction: 'auto'` と `true` は、シードごとにトランザクションを開始し、書き込みを成功の履歴とともにコミットします。例外を投げるとそのトランザクションがロールバックされ、あとの実行で再試行できます。それより前に完了したシードは一緒に元に戻りません。

`transaction: false` では、失敗した書き込みの一部が残ることがあります。必要な場合にだけ使い、復旧の方法を定めてください。`run()` から正常に戻ると、途中の `return` も含め、成功として記録されます。必須の設定や前提条件が足りない場合は、戻ってあとで自動で再試行されることを期待するのではなく、例外を投げてください。

シードにはロールバックの入口がなく、マイグレーションのロールバックでもシードの履歴はクリアされません。成功したファイルを編集するとチェックサムがずれますが、再び実行されることはありません。

分離した実際のデータベースで、空の状態からのインストール、既存の業務キー、ユーザーの編集の保持、再試行を確認します。2 つのテストを区別してください。Seeder をもう一度呼び出すと履歴によってスキップされるはずです。制御したテストで同じ `run()` のロジックをわざともう一度実行すると、その業務上の冪等性を確認できます。失敗の網羅では、書き込み後に例外を投げ、レコードも成功の履歴も残っていないことを確認してから、失敗の条件を取り除いて実行が成功することを確認します。サンプルについては有効、無効、あとから読み込んだ場合をテストします。[テストとチェック](../app/engineering/testing-and-checks.md) を参照してください。

## インターフェースと実装

- [データベースの概念](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/overview.md)
- [データベースの API](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/README.md)
- [マネージャーの作成](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/database/create-database-manager.md)
- [接続の設定](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/database/types.ts)
- [フィールドの型とオプション](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/types.ts)
- [CollectionBuilder の実装](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/builder/builder.ts)
- [リレーションのキーの取り決め](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/relation-contract.ts)
- [スキーマのコンパイラー](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/compiler/compiler.ts)
- [Repository のメソッド](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/repository.md)
- [ポリシーの動作](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/permissions.md)
- [絞り込み](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/filter.md)
- [ページネーションとリレーションのページネーション](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/pagination.md)
- [選択とリレーション](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/select.md)
- [Aggregate](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/methods/aggregate.md)
- [GroupBy](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/methods/group-by.md)
- [移植可能な入力のビルダー](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/repository-input/README.md)
- [Repository の入力の取り決め](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/signatures/inputs.md)
- [トランザクションの伝播](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/database/transactions.md)
- [トランザクションの API](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/transactions.md)
- [MigrationSource インターフェース](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/migration/types.ts)
- [マイグレーションのランナー実装](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/migration/migrator.ts)
- [マイグレーションの動作のテスト](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db-testkit/tests/integration/migration/migrator.test.ts)
- [シードのインターフェース](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/seed/types.ts)
- [シードのランナー実装](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/seed/seeder.ts)
- [シードの動作のテスト](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db-testkit/tests/integration/seed/seeder.test.ts)
