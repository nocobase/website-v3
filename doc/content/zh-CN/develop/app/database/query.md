---
title: 使用 Query 编写底层查询
metaDescription: 使用 @nocobase/db QueryAdapter 编写跨数据库可移植查询与写入：selectFrom、where 表达式、Join、聚合分组、全表写护栏、upsertPhysicalRow、编译调试与 BIGINT/DECIMAL 精度规则。
---

**Query**（`QueryAdapter`）是 `@nocobase/db` 的数据库层查询构造器，API 风格接近 Kysely，用于编写跨 8 种方言的可移植 SQL 查询与写入。常规 Collection 记录与关联读写优先使用 [Repository 读写](repositories.md)；需要无关联定义的复杂多表报表、分组结果再分页、子查询或迁移中的批量数据回填时，使用 Query。

## 入口与层级边界

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // 默认连接；命名连接使用 db.query('analytics')

await db.transaction(async (connection) => {
  // 事务内使用属性 connection.query
  await connection.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

使用 Query 前务必清楚它与 Repository 的边界：

- **不读取 Collection 元数据**：不会识别关联关系、Collection 级命名覆盖（`collection.naming(...)`）或乐观锁字段。
- **不自动应用权限策略**：没有 `withPolicy()`，所有租户隔离、可见范围和字段裁剪必须由调用方在 `where` 和 `select` 中显式编写。
- **不触发数据变更事件**：通过 `query` 或 `upsertPhysicalRow()` 写入不会触发 `onRepositoryMutation`。
- **不提供 raw SQL 入口**：确实需要特定数据库专属语法时，通过 `await connection.client()` 获取底层客户端（不保证跨库可移植）。

## 查询数据

### 字段选择与终止方法

`selectFrom(table)` 支持字段名数组、别名表达式与 `selectAll()`，`distinct()` 用于去重：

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

常用终止方法：

| 终止方法 | 返回值 |
| --- | --- |
| `execute()` | 返回全部匹配行数组 |
| `executeTakeFirst()` | 返回第一行或 `undefined` |
| `executeTakeFirstOrThrow()` | 返回第一行，无匹配时抛错 |
| `value(column)` | 返回第一行中指定列的单值 |
| `pluck(column)` | 返回所有匹配行中指定列的值数组 |
| `exists()` | 返回 `boolean` |

### 条件与表达式构造

简单条件使用**三参数** `where(lhs, op, rhs)`，支持的可移植运算符为 `=`、`!=`、`<>`、`>`、`>=`、`<`、`<=`、`in`、`not in`、`is`、`is not`、`like`、`not like`（注意 Query 不是 Knex，**不要**使用二参 `where(col, val)` 或 `orWhere`/`whereIn`/`whereNull`）。

复杂条件、逻辑组合、转义模糊匹配与子查询通过回调 `where((eb) => ...)` 编写：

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

`eb.between(col, start, end)`、`eb.not(...)`、`eb.parens(...)` 与 `whereRef(lhs, op, rhs)` 同样跨方言可移植。

### 多表连接

支持 `innerJoin`、`leftJoin`、`rightJoin` 与 `crossJoin`，可直接传入连接列对或使用回调构造复合连接条件：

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

### 聚合、分组与排序分页

通过 `select((eb) => [...])` 搭配 `eb.fn`（`count`、`countAll`、`sum`、`avg`、`min`、`max`，均支持 `.as(alias)` 与 `.distinct()`），结合 `groupBy`、`having`、`orderBy`、`limit`、`offset` 完成复杂统计报表：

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

## 写入数据与安全护栏

### 插入、更新与删除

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

**全表写护栏**：`updateTable()` 和 `deleteFrom()` 在没有任何 `where` 条件时会直接拒绝执行，防止误改或误删整表。仅在业务明确要求操作全表时才显式链式调用 `.allowAllRows()`。

### 跨库物理 Upsert

对于不注册为 Collection 的内部物理存储表（例如心跳表、同步游标表），可使用 `@nocobase/db` 导出的 `upsertPhysicalRow(connection, options)` 完成跨方言并发安全的原子 Upsert：

```ts
import { upsertPhysicalRow } from '@nocobase/db';

await upsertPhysicalRow(connection, {
  table: 'sync_cursors',
  key: { source: 'erp' },
  create: { cursor: '0', updated_at: new Date() },
  update: { cursor: nextCursor, updated_at: new Date() },
});
```

`table`、`key`、`create` 与 `update` 均为**精确物理表名、物理列名与已编码原始值**，不走连接命名转换或 Collection 元数据；`key` 必须非空且对应主键或唯一约束，不得重复出现在 `create`/`update` 中。

## 复用、编译调试与数值精度

### 不可变构造与编译检查

Query 构造器是不可变的，可安全复用基础查询并结合 `clearSelect()`、`clearWhere()`、`clearOrderBy()`、`clearLimit()`、`clearOffset()` 派生计数或明细查询；调用 `.compile()` 可查看实际生成的 `{ sql, parameters }` 用于排错与单测断言。

### 命名归一化与 BIGINT / DECIMAL 精度

- **连接级命名归一化**：Query 接受相对于连接的逻辑标识符（如 `orders`、`orderNo`），自动应用连接的 `underscored` 与 `tablePrefix`，不要手动拼接连接前缀；但不会读取 Collection 级的局部 `tablePrefix` 覆盖。
- **BIGINT 返回字符串**：默认驱动下，物理 `BIGINT` 列（含别名与连接列）统一返回精确字符串，避免超过 `Number.MAX_SAFE_INTEGER` 时丢精度。SQLite 的自增 `INTEGER` 列在 Query 层无法区分逻辑 `bigInt`，需要按 Collection 逻辑类型解码时改用 Repository。
- **DECIMAL 返回字符串**：`DECIMAL` 列及聚合结果统一返回字符串或 `null`（不强行统一末尾零格式，例如 `'42.00'` 与 `'42'` 数值相等），不要盲目用 `Number()` 强转金额。

## 在迁移中批量回填数据

在 [数据库迁移](migrations.md) 中，优先使用 `MigrationContext.query` 执行自包含的集合式回填，避免迁移耦合未来可能演进的 Collection 定义：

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
