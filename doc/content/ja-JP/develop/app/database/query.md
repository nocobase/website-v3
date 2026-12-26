---
title: Query による低レベルクエリ
metaDescription: "@nocobase/db QueryAdapter で 8 種の方言に移植可能な SQL クエリと書き込みを構築：selectFrom、ExpressionBuilder、Join、集計、全件更新ガード、upsertPhysicalRow、compile デバッグ、BIGINT/DECIMAL 精度。"
---

**Query**（`QueryAdapter`）は `@nocobase/db` が提供する Kysely 風のデータベース層クエリビルダーであり、サポート対象の全 8 方言で動作する移植可能なクエリと書き込みを記述できます。通常の業務 CRUD とリレーション操作は [Repository 読み書き](repositories.md) を優先し、未定義リレーションの複合レポート、グループ集計結果のページネーション、サブクエリ、マイグレーション内の一括データ補完などに Query を使います。

## 入口とレイヤー境界

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // 既定接続。名前付き接続は db.query('analytics')

await db.transaction(async (connection) => {
  // トランザクション内では connection.query プロパティを使用
  await connection.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Query を使う際は Repository との境界に注意してください。

- **Collection メタデータを参照しない**：リレーション、Collection 個別の命名上書き（`collection.naming(...)`）、楽観的ロックは適用されません。
- **権限ポリシーは自動適用されない**：`withPolicy()` がないため、テナント分離、閲覧範囲、列制限は呼び出し側が `where` と `select` に明示する必要があります。
- **変更イベントは発火しない**：`query` および `upsertPhysicalRow()` による書き込みでは `onRepositoryMutation` は呼ばれません。
- **Raw SQL API は提供しない**：方言固有構文が不可欠な場合のみ `await connection.client()` から下層クライアントを取得します（クロス DB 移植性は保証されません）。

## データの検索

### フィールド選択と終端メソッド

`selectFrom(table)` は列名配列、エイリアス式、`selectAll()`、`distinct()` をサポートします。

```ts
const rows = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount', 'createdAt'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .execute();
```

主な終端メソッド：

| メソッド | 戻り値 |
| --- | --- |
| `execute()` | 一致する全行の配列 |
| `executeTakeFirst()` | 最初の 1 行または `undefined` |
| `executeTakeFirstOrThrow()` | 最初の 1 行（該当なし時はエラー送出） |
| `value(column)` | 最初の行の指定列の値 |
| `pluck(column)` | 全一致行における指定列の値の配列 |
| `exists()` | `boolean` |

### 条件と式の構築

単純条件は**3 引数**の `where(lhs, op, rhs)` を使います。移植可能な演算子は `=`、`!=`、`<>`、`>`、`>=`、`<`、`<=`、`in`、`not in`、`is`、`is not`、`like`、`not like` です（Knex ではないため 2 引数 `where(col, val)` や `orWhere`/`whereIn`/`whereNull` は使えません）。

複合論理式、エスケープ付き `LIKE`、サブクエリは `where((eb) => ...)` で記述します。

```ts
const matched = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where((eb) =>
    eb.and([
      eb('status', 'in', ['paid', 'shipped']),
      eb.or([
        eb('amount', '>=', '500.00'),
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip-%')),
      ]),
      eb.exists(
        eb
          .selectFrom('orderItems')
          .select('id')
          .whereRef('orderItems.orderId', '=', 'orders.id'),
      ),
    ]),
  )
  .execute();
```

`eb.between(col, start, end)`、`eb.not(...)`、`eb.parens(...)`、`whereRef(lhs, op, rhs)` も方言間で移植可能です。

### テーブル結合

`innerJoin`、`leftJoin`、`rightJoin`、`crossJoin` が利用でき、列ペアまたはコールバックで複合結合条件を指定できます。

```ts
const report = await db
  .query()
  .selectFrom('orders')
  .innerJoin('customers', 'customers.id', 'orders.customerId')
  .select([
    'orders.id',
    'orders.orderNo',
    'orders.amount',
    'customers.name',
  ])
  .where('orders.paid', '=', true)
  .execute();
```

### 集計、グループ化、ソートとページネーション

`select((eb) => [...])` と `eb.fn`（`count`、`countAll`、`sum`、`avg`、`min`、`max`、いずれも `.as(alias)` と `.distinct()` に対応）に `groupBy`、`having`、`orderBy`、`limit`、`offset` を組み合わせます。

```ts
const stats = await db
  .query()
  .selectFrom('orders')
  .select((eb) => [
    'status',
    eb.fn.countAll().as('orderCount'),
    eb.fn.sum('amount').as('totalAmount'),
  ])
  .groupBy('status')
  .having((eb) => eb(eb.fn.countAll(), '>=', 5))
  .orderBy('orderCount', 'desc')
  .limit(10)
  .offset(0)
  .execute();
```

## データ書き込みと安全ガード

### 挿入、更新、削除

```ts
await db
  .query()
  .insertInto('orders')
  .values({ orderNo: 'SO-1001', amount: '99.50', status: 'draft', paid: false })
  .execute();

await db
  .query()
  .updateTable('orders')
  .set({ status: 'paid', paid: true })
  .where('orderNo', '=', 'SO-1001')
  .execute();

await db
  .query()
  .deleteFrom('orders')
  .where('status', '=', 'cancelled')
  .execute();
```

**全件書き込み防止ガード**：`updateTable()` と `deleteFrom()` は `where` 条件がない場合デフォルトで実行を拒否します。意図的に全行を対象とする場合のみ `.allowAllRows()` を明示してください。

### クロス DB 物理 Upsert

Collection として登録していない内部物理テーブル（ハートビートや同期カーソルなど）に対しては、`@nocobase/db` の `upsertPhysicalRow(connection, options)` で同時実行に安全なクロス方言 Upsert を行えます。

```ts
import { upsertPhysicalRow } from '@nocobase/db';

await upsertPhysicalRow(connection, {
  table: 'sync_cursors',
  key: { source: 'erp' },
  create: { cursor: '0', updated_at: new Date() },
  update: { cursor: nextCursor, updated_at: new Date() },
});
```

`table`、`key`、`create`、`update` には**正確な物理テーブル名・物理列名およびエンコード済み生値**を渡します（接続命名や Collection メタデータは適用されません）。`key` は主キーまたは一意制約に裏付けられた非 NULL 列である必要があり、`create`/`update` に含めてはいけません。

## 再利用、コンパイル確認、数値精度

### 不変ビルダーと compile()

クエリビルダーは不変であり、`clearSelect()`、`clearWhere()`、`clearOrderBy()`、`clearLimit()`、`clearOffset()` を使ってベースクエリから件数取得や一覧取得を安全に派生できます。`.compile()` を呼ぶと生成される `{ sql, parameters }` を確認できます。

### 命名正規化と BIGINT / DECIMAL 精度

- **接続レベルの命名正規化**：接続の `tablePrefix` を手動で付けず接続相対の識別子（`orders`、`orderNo`）を渡します。接続の `underscored` と `tablePrefix` は適用されますが、Collection 個別の上書きは参照しません。
- **`BIGINT` の文字列返却**：既定ドライバでは物理 `BIGINT` 列（エイリアスや結合列を含む）は精度劣化を防ぐため文字列で返ります。SQLite の自動採番 `INTEGER` 列は Query 層で論理 `bigInt` と区別できないため、論理型デコードが必要な場合は Repository を使います。
- **`DECIMAL` の文字列返却**：`DECIMAL` 列および集計結果は DB 形式を保った文字列または `null` で返ります（例：`'42.00'` と `'42'`）。金額を不用意に `Number()` へ変換しないでください。

## マイグレーションでの一括データ補完

[マイグレーション](migrations.md) 内のデータ移行では、将来の Collection 変化に依存しないよう `MigrationContext.query` による自己完結的な一括更新を優先します。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612080001_backfill_order_currency',
  async up({ query }) {
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();
  },
  irreversible: true,
});
```
