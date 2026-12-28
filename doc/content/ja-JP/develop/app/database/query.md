---
title: Query による低レベルクエリ
metaDescription: "@nocobase/db QueryAdapter を用いて複数データベース間で移植可能な SQL クエリと書き込みを記述します：selectFrom、where 式、Join、集計とグループ化、全表書き込みガード、不変再利用とコンパイル確認、BIGINT と DECIMAL の精度規則。"
---

**Query**（`QueryAdapter`）は `@nocobase/db` のデータベース層クエリビルダーです。Kysely に近い API スタイルを備え、複数のデータベース間で移植可能な SQL クエリと書き込みを記述できます。通常の Collection レコードやリレーションの読み書きには [Repository によるデータ読み書き](repositories.md) を優先し、リレーション定義のない複雑な複数テーブル集計レポート、グループ化結果のページネーション、サブクエリ、マイグレーション内の一括データ補完が必要な場合に Query を使用します。

## 入口とレイヤー境界

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // 既定接続。名前付き接続は db.query('analytics')

await db.transaction(async (tx) => {
  // 注意：外側はメソッド db.query()、トランザクション内はプロパティ tx.query
  await tx.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Query を使用する前に、Repository との境界を必ず把握しておいてください。

- **Collection メタデータを読み取らない**：リレーション定義、Collection レベルの命名上書き（`collection.naming(...)`）、楽観的ロックフィールドを認識しません。
- **権限ポリシーを自動適用しない**：`withPolicy()` は提供されないため、テナント分離、閲覧範囲、フィールド絞り込みはすべて呼び出し側が `where` と `select` に明示的に記述する必要があります。
- **データ変更イベントを発火しない**：`query` 経由の書き込みでは [データ変更イベント](events.md) は発火しません。
- **Raw SQL の入口を提供しない**：特定のデータベース専用構文（PostgreSQL の同時インデックス作成など）が不可欠な場合のみ `await connection.client()` で下層クライアントを取得してください。この場合、データベース間の移植性は保証されません。

## データの検索

### フィールド選択と終端メソッド

`selectFrom(table)` はフィールド名配列、式コールバック、`selectAll()` をサポートし、重複排除には `distinct()` を使います。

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

主な終端メソッドは次のとおりです。

| 終端メソッド | 戻り値 |
| --- | --- |
| `execute()` | 一致する全行の配列 |
| `executeTakeFirst()` | 最初の 1 行または `undefined` |
| `executeTakeFirstOrThrow()` | 最初の 1 行（一致がない場合はエラーを送出） |
| `value(column)` | 最初の行における指定列の単一値 |
| `pluck(column)` | 一致する全行における指定列の値の配列 |
| `exists()` | `boolean` |

### 条件と式の構築

単純条件には**3 引数**の `where(lhs, op, rhs)` を使います。移植可能な演算子は `=`、`!=`、`<>`、`>`、`>=`、`<`、`<=`、`in`、`not in`、`is`、`is not`、`like`、`not like` です（Query は Knex ではないため、2 引数の `where(col, val)` や `orWhere`、`whereIn`、`whereNull` は使わないでください）。

複雑な論理結合、エスケープ付きあいまい検索、サブクエリはコールバック `where((eb) => ...)` で記述します。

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
        // escapedLike は ! をエスケープ文字とし、任意 1 文字ワイルドカードではなくリテラル vip_ 先頭に一致
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip!_%')),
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

`eb.between(col, start, end)`、`eb.not(...)`、`eb.parens(...)`、`whereRef(lhs, op, rhs)` も同様にデータベース間で移植可能です。

### 複数テーブルの結合

`innerJoin`、`leftJoin`、`rightJoin`、`crossJoin` をサポートし、結合列のペアを直接渡すほか、コールバックで複合結合条件を構築できます。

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

### 集計、グループ化、ソート、ページネーション

`select((eb) => [...])` と `eb.fn`（`count`、`countAll`、`sum`、`avg`、`min`、`max`。いずれも `.as(alias)` と `.distinct()` に対応）に、`groupBy`、`having`、`orderBy`、`limit`、`offset` を組み合わせて複雑な統計レポートを作成できます。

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

```ts
// insertInto().values() は単一オブジェクトとオブジェクト配列の両方に対応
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

- **戻り値と Upsert**：`insertInto`、`updateTable`、`deleteFrom` を実行すると、影響行数を含む結果オブジェクト（`insertedCount`、`updatedCount`、`deletedCount`）が返ります。Query は複数データベース共通の Upsert を提供しないため、Upsert が必要な場合は [Repository](repositories.md) の `upsertOne()` を使用してください。
- **全表書き込みガード**：`updateTable()` と `deleteFrom()` は `where` 条件がまったくない場合、テーブル全体の誤更新や誤削除を防ぐため実行を即座に拒否します。全行を対象とする意図が明確な場合のみ `.allowAllRows()` を明示的にチェーンしてください。
- **マイグレーション内の一括補完**：[データベースマイグレーション](migrations.md) を記述する際は、将来変化し得る Collection 定義への結合を避けるため、`up({ query })` で集合的な履歴データ補完を直接実行します。無条件の全表更新では同様に `.allowAllRows()` が必要です。

## クエリ再利用、コンパイルデバッグ、数値精度

### 不変再利用とコンパイル検査

Query ビルダーは不変（イミュータブル）なため、ベースクエリから一覧取得と件数取得を安全に派生できます（`clearSelect()`、`clearWhere()`、`clearJoins()`、`clearOrderBy()`、`clearLimit()`、`clearOffset()` をサポート）。`.compile()` を呼ぶと実際に生成される `{ sql, parameters }` を取得でき、トラブルシューティングやテストのアサーションに活用できます。

```ts
const base = db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc');

const rows = await base.limit(20).offset(0).execute();

const countQuery = base
  .clearSelect()
  .clearOrderBy()
  .select((eb) => [eb.fn.countAll().as('total')]);

const { sql, parameters } = countQuery.compile();
const totalRow = await countQuery.executeTakeFirst();
```

### 命名正規化と BIGINT / DECIMAL の精度

- **接続レベルの命名正規化**：Query は接続に対して相対的な論理識別子（`orders`、`orderNo` など）を受け取り、接続の `underscored` と `tablePrefix` を自動適用します。接続プレフィックスを手動で連結しないでください。なお、Collection レベルの局所的な `tablePrefix` 上書きは参照しません。
- **`BIGINT` は文字列で返却**：既定ドライバでは、`Number.MAX_SAFE_INTEGER` を超える場合の精度劣化を防ぐため、物理 `BIGINT` 列（エイリアスや結合列を含む）は一律に正確な文字列として返されます。SQLite の自動採番 `INTEGER` 列は Query 層では論理 `bigInt` と区別できないため、Collection の論理型に従ったデコードが必要な場合は Repository を使用してください。
- **`DECIMAL` は文字列で返却**：`DECIMAL` 列および集計結果は一律に文字列または `null` で返されます（末尾ゼロ形式の強制統一は行わないため、たとえば `'42.00'` と `'42'` は数値として等価です）。金額などを不用意に `Number()` で強制変換しないでください。

## 関連ドキュメント

- 通常の業務 CRUD、リレーション読み込み、権限ポリシー適用：[Repository によるデータ読み書き](repositories.md)
- データベースとトランザクション内で複数クエリを一括実行する：[トランザクション](transactions.md)
- データベース方言の差異、接続ドライバー、外部データベース参照：[データベース接続と方言](connections-and-dialects.md)、[外部データベースの接続](external-databases.md)
