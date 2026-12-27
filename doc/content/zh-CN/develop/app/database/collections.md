---
title: 数据表与字段
metaDescription: NocoBase 3 CollectionBuilder 参考指南：核心双层模型与自动命名规则、建表与改表操作、19 种字段类型与跨数据库物理映射、修饰符与约束索引、四种关系字段、视图与物化视图、跨数据库能力矩阵及本地缓存命令。
---

在 NocoBase 3 中，**Collection** 是业务数据表的逻辑模型，`CollectionBuilder` 是声明和演进数据表、字段、约束、索引、关系与视图的统一构造器。持久化表结构变更应写在 [数据库迁移](migrations.md) 中，通过迁移上下文的 `builder` 执行。

如果你熟悉 Knex.js 的 Schema Builder，使用 `CollectionBuilder` 前先记住三个关键差异：

1. **统一写逻辑名称**：所有表名、字段名、约束目标、关系键与结构化视图都传逻辑名（如 `orderItems`、`customerId`），由命名规则确定性推导物理表名与列名。
2. **双层模型（物理结构 + 补充元数据）**：物理表、列、主键、唯一约束、外键和索引以数据库为准；逻辑字段类型（如 `enum`、`datetimeTz`、`json`）、关系定义、乐观锁、`title` 与 `description` 等数据库无法完整表达的信息保存在补充元数据中，由 Builder 自动同步。
3. **跨库能力感知与预览**：所有变更方法都返回 `BuilderResult`，支持 `dryRun`、`previewSql`、`warnings`（能力降级或跳过提示）、`impact`（影响分级）和 `strict` 模式。

## 核心模型与命名约定

### 双层模型与命名规则

运行时解析 Collection 时，会将「底层物理表结构 + 补充元数据 + 连接/集合命名规则」合并为完整的逻辑定义：

- **物理表是存在性的唯一依据**：物理表不存在时，即使元数据中有残留记录，`collections.get(name)` 仍返回 `undefined`。
- **自动命名映射**（默认 `underscored: true`、`tablePrefix: ''`）：
  - 逻辑表名与字段名自动转为 `snake_case`，表名自动拼接连接或集合级 `tablePrefix`；
  - 自动生成的索引名（`idx_...`）和外键名（`fk_...`）超过 63 个字符时会自动截断并附加稳定哈希后缀；生产迁移中的重要索引与约束仍建议显式指定 `name`。
- **禁止物理名覆写**：不支持在定义里传 `tableName`、`columnName` 或自定义 `namingStrategy`，传入会直接报错。外键、关系和结构化视图会自动按**目标表的有效命名**解析物理名（注意 [Query 底层查询](query.md) 只走连接级命名，不读取集合级 `naming` 覆盖）。

### 获取 `builder` 与三种写法

在迁移中直接解构 `up({ builder })`；在工具脚本或集成测试中使用 `db.connection('main').builder`（或 `db.builder('main')`）。`CollectionBuilder` 支持三种声明形式：

| 写法 | 入口 | 适用场景 |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | 手写 TypeScript 迁移与测试（本篇默认写法） |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | 配置对象、接口载荷或动态生成的表定义 |
| **Operation DSL** | `builder.apply(operations, options)` | 需要序列化、批量 `dryRun` 预览与审计的变更计划 |

## 建表、改表与删表

`CollectionBuilder` 的变更方法均为异步，返回 `Promise<BuilderResult>`，最后一个参数支持可选执行选项：

| 方法 | 说明 |
| --- | --- |
| `createCollection(name, input, options?)` | 创建单张表并同步元数据；传 `{ ifNotExists: true }` 在表已存在时跳过（不会把旧表对齐到新定义） |
| `createCollections(items, options?)` | 按数组顺序一次性创建多张表；**不会自动拓扑排序**，被外键引用的主表须排在前面 |
| `alterCollection(name, input, options?)` | 对已有表集中执行加列、改列、删列、增删索引约束或修改乐观锁 |
| `dropCollection(name, options?)` | 删除物理表并清理元数据（`impact` 标记为 `destructive`）；可传 `{ ifExists: true }` |
| `renameCollection(oldName, newName, options?)` | 重命名普通表；不支持视图，且表存在外部引用或未原子迁移的补充元数据时会拒绝执行 |
| `hasCollection(name)` / `getCollection(name)` | 检查是否存在或读取当前完整定义快照（仅在需要兼容历史自动索引名等场景下谨慎使用） |
| 单点快捷方法 | 无需包 `alterCollection()`，直接调用 `addField`、`alterField`、`dropField`、`addIndex`、`dropIndex`、`addConstraint`、`dropConstraint` |
| `apply(operations, options?)` | 接收结构化 `CollectionOperation[]` 批量执行或预览，所有顶层方法内部都委托给它 |

### 建表与集合属性示例

回调对象支持 `naming({ underscored?, tablePrefix? })`、`dbSchema(schema)`、`title(text)`、`description(text)` 和 `optimisticLock(field)`（仅支持普通表，且指定字段必须是**非空 `integer` 或 `bigInt`**）：

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('订单');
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

### 改表专属方法

在 `alterCollection()` 回调中，调用字段、关系、`index()` / `unique()` / `foreignKey()` / `primary()` 均表示**新增**；修改或删除使用以下方法：

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // 单个字段可用 dropField('legacyCode')
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // 如需关闭乐观锁
});
```

- 删除不拥有物理列的关系（`hasOne`、`hasMany`、`belongsToMany` 或复用已有标量列的 `belongsTo`）时，`dropField` 只清理元数据，不执行 `DROP COLUMN`。
- `CollectionBuilder` **没有独立的 `renameField` 方法**；重命名字段或为存量表新增非空列的三步迁移模式，见 [数据库迁移](migrations.md)。

### 执行选项、预览与边界

```ts
// 先以 dryRun 预览 SQL、跨库警告与破坏性影响，不修改数据库
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// 确认无误后真实执行；strict: true 遇到任意跨库能力降级直接抛错
await builder.apply(operations, { strict: true });
```

- **常用选项**：`dryRun`（仅编译规划不改库，即使设 `strict: true` 也不抛错）、`previewSql`（返回生成的 DDL 语句数组）、`strict`（真实执行遇到能力降级或跳过时抛 `UnsupportedCapabilityError`；它不是删除确认开关，破坏性变更需检查 `result.impact`）、`ifNotExists` / `ifExists`。
- **事务边界**：`builder` 自身不开启事务；在迁移之外需要事务包裹 DDL 时，使用 `db.transaction(async (tx) => { await tx.builder.createCollection(...); })`。
- **外部连接限制**：对 `schemaManagement: 'external'` 连接执行真实 DDL 会直接抛出 `SchemaManagementNotAllowedError`，外部库接入见 [多数据库与外部数据库](external-databases.md)。

## 字段类型与修饰符

优先按业务语义选择通用字段类型，避免按其他 ORM 习惯猜测不存在的快捷方法。

### 不存在的快捷方法（防误猜）

| 不存在的写法 | NocoBase 3 正确写法 |
| --- | --- |
| `collection.timestamp()` | 精确时刻用 `datetimeTz()`，本地日历日期时间用 `datetime()` |
| `collection.timestamps()` | 显式声明 `createdAt`、`updatedAt` 字段 |
| `collection.bigIncrements()` | 使用 `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | 使用 `collection.blob()` |
| `collection.jsonb()` | 使用 `collection.json()`；仅绑定 PostgreSQL 时用 `collection.native('col', 'jsonb')` |

### 19 种标量字段速查

除了以下快捷方法，也可以用 `collection.field({ name, type, ... })` 对象入口并继续链式修饰：

| 分组 | 方法与签名 | 用途与要点 |
| --- | --- | --- |
| **自增与整数** | `increments(name)` | 自增整型主键；**`name` 必填**（不默认 `id`），固定设置主键与自增 |
| | `integer(name)` | 32 位有符号整数，适合计数、排序或普通外键 |
| | `bigInt(name)` | 64 位大整数，适合雪花 ID；配 `.primary().autoIncrement()` 生成大整数自增主键 |
| **小数** | `decimal(name, { precision?, scale? })` | 精确十进制小数；**金额、税率一律用它**，务必显式传 `precision` 与 `scale` |
| | `float(name)` / `double(name)` | 单/双精度近似浮点数，仅用于坐标、权重等允许误差的场景 |
| **文本与枚举** | `string(name, { length? })` | 变长短字符串，默认长度 `255` |
| | `char(name, { length })` | 定长字符串，**`length` 为必填正整数**；跨库尾部空格行为不同，普通文本优先用 `string()` |
| | `text(name)` | 长文本正文；OceanBase 不支持 `TEXT` 列默认值，跨库时避免对 `text()` 设 `defaultTo()` |
| | `enum(name, { values, length? })` | 固定字符串成员域的逻辑枚举，物理上以字符串列存储并在 Repository 层严格校验 |
| **布尔** | `boolean(name)` | 布尔值，建议 `.notNull().defaultTo(false)`；Repository 严格收 `true` / `false`，不做 `1`/`0` 隐式转换 |
| **日期与时间** | `date(name)` | 纯日历日期（无时间、无时区），返回 `YYYY-MM-DD` |
| | `time(name)` | 纯当日时间（无日期、无时区），返回 `HH:mm:ss.SSS` |
| | `datetime(name)` | 本地日历日期时间（无时区），返回 `YYYY-MM-DDTHH:mm:ss.SSS` |
| | `datetimeTz(name)` | 精确时刻（统一归一化到 UTC），返回 `YYYY-MM-DDTHH:mm:ss.SSSZ`，适合 `createdAt` 等 |
| **结构化与其他** | `json(name)` | 结构化 JSON 文档；支持传对象/数组作为 `defaultTo()`（OceanBase 不支持 JSON 默认值，会跳过并告警） |
| | `blob(name, { length? })` | 小型二进制数据；图片、附件等大文件请使用 [文件存储](../server/file-storage.md) |
| | `uuid(name)` | UUID 标识符，适合分布式主键或幂等标识 |
| | `native(name, nativeType, options?)` | 指定数据库原生 SQL 类型（如 PostgreSQL `inet`/`jsonb`）；不支持的数据库（如 SQLite）会告警并降级为通用类型（默认 `text`） |

使用高风险字段时重点留意三条规则：

- **`enum` 规则**：`values` 需包含 1 至 256 个互不重复的非空字符串，`defaultTo()` 必须是合法成员。当前版本**禁止将 `enum` 用作主键、唯一约束列、自增列或关系连接键**，也不支持在 Repository 中直接排序或 `min`/`max`。通过 `alterField` 演进时只允许新增成员或调整顺序，不能直接删除或重命名已有成员。
- **日期时间规则**：统一使用 3 位毫秒精度，年份范围 `1000–9999`。当前版本**不允许将四类时间字段用作关系连接键**；Oracle 不允许将 `datetimeTz` 设为主键或唯一约束列。
- **跨库外键匹配**：MySQL 与 OceanBase 下 `increments()` 生成 `int unsigned`，引用它的整型外键列务必加上 `.unsigned()`，否则建外键会报类型不兼容。

### 常用链式修饰符

每个标量字段入口方法均支持以下链式修饰符：

| 分组 | 修饰符 | 说明 |
| --- | --- | --- |
| **主键与数值** | `primary(options?)`、`autoIncrement()`、`unsigned()` | 声明单列主键、自增或无符号列（复合主键用表级 `collection.primary([...])`） |
| **空值与默认** | `notNull()`、`nullable()`、`defaultTo(value)` | 设置可空性与物理默认值；给存量表加非空列请走迁移三步法 |
| **唯一与索引** | `unique(options?)`、`index(options?)` | 创建单列唯一约束或查询索引，支持 `name`、`predicate` 等选项 |
| **纯物理外键** | `references({ collection, field \| fields })` | **仅创建数据库物理外键，不注册 Repository 关系**；在关系字段上调用会报错 |
| **元数据与底层** | `title(text)`、`description(text)`、`dbComment(text)`、`db(options)` | 前两项写应用层元数据，后两项写物理列注释或特定数据库扩展选项 |

### 跨数据库物理类型对照表

下表列出 Builder 在各开源数据库与商业数据库中实际编译出的物理列类型（人大金仓与 PostgreSQL 对齐，OceanBase 与 MySQL 对齐）：

| 逻辑类型 | SQLite | PostgreSQL / 人大金仓<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | SQL Server | Oracle | 达梦<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> |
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
| `boolean` | `boolean` | `boolean` | `boolean`（`tinyint(1)`） | `bit` | `number(1, 0)`（带 `0`/`1` 检查） | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)`（带 `is json` 检查） | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

## 表级约束与索引

数据完整性用**约束**（`primary`、`unique`、`foreignKey`），查询性能用**索引**（`index`）。生产迁移中的关键约束与索引建议显式指定 `name`，便于后续回滚与删除：

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // 复合主键
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // 物理外键
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // 部分唯一索引：仅对未删除行保证同订单内 sku 唯一
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // 联合查询索引
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

关键跨库边界：

- **部分唯一索引 vs 普通部分索引**：`predicate` 支持等值及 `$eq`、`$ne`、`$gt`、`$gte`、`$lt`、`$lte`、`$notNull`、`$is`。在不支持部分索引的数据库（如 MySQL、Oracle、达梦、OceanBase）上，**普通 `index` 的 `predicate` 会降级为全表普通索引**（warning），而**部分 `unique` 约束会直接跳过**（`unsafe` 警告），跨库项目请务必留意。
- **物理外键差异**：`references.fields` 必填且与本地 `fields` 数量一致。Oracle 不支持 `ON UPDATE`，`ON DELETE` 仅输出 `'cascade'` 与 `'set null'`；SQL Server 与达梦会自动将 `'restrict'` 映射为 `'NO ACTION'`。
- **延迟约束（`deferrable`）**：仅 PostgreSQL、人大金仓与 Oracle 支持，其余数据库降级为普通约束。
- **检查约束（`CHECK`）**：当前暂未编译为物理 SQL（执行时会跳过并发出 `unsafe` 警告），业务值域校验请放在服务层 Zod 或 `enum()` 中；确需物理 `CHECK` 约束时在明确目标数据库的迁移中用原生 SQL 添加。

## 关系字段

关系字段向补充元数据注册 Collection 间的业务关联，供 [Repository 读写](repositories.md) 的 `include`、关联过滤与嵌套关联写入使用。**所有关系键均无默认值，不会从字段名自动推断，必须全部显式声明。**

### 四种关系必填键与行为

| 关系类型 | 必填键（均为逻辑名） | 是否建本地列 | 默认建索引 | 默认建物理外键 |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey`（本表）、`targetKey`（目标表） | 若未先声明同名标量列则创建 | 是（`.index(false)` 可关） | 否（需 `.constraints(true)`） |
| `hasOne` | `sourceKey`（本表）、`foreignKey`（目标表） | 否 | 否 | 否 |
| `hasMany` | `sourceKey`（本表）、`foreignKey`（目标表） | 否 | 否 | 否 |
| `belongsToMany` | `sourceKey`（本表）、`targetKey`（目标表）、`through`（中间表）、`foreignKey`（中间表→本表）、`otherKey`（中间表→目标表） | 否 | 否 | 否 |

### 声明示例

- **`belongsTo`**：推荐先显式声明标量外键列再绑定关系，以便完整控制列类型、非空与 `unsigned`；如果由 `belongsTo` 自动建列，必须显式调用 `.foreignKeyType(...)`：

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

- **`hasOne` 与 `hasMany`**：只写关系元数据，不在当前表建列，其中 `foreignKey` 指的是目标表上的字段：

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`**：不会自动创建中间表，应先显式建中间表（建议对联合键加唯一约束），再声明多对多关系：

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

关系连接两端的字段必须同属数值族或同属字符串族（且禁止 `enum` 与日期时间字段），不要在关系字段上调用 `references()`。可通过 `db.connection('main').collections.validateRelations()` 校验全库关系完整性。

## 视图与物化视图

`CollectionBuilder` 支持将普通视图（`createViewCollection` / `replaceViewCollection`）与物化视图（`createMaterializedViewCollection` / `refreshMaterializedViewCollection`）映射为可解析的 Collection：

```ts
// 1. 普通视图：推荐用结构化查询 as()，自动按源表命名规则编译物理名
await builder.createViewCollection('paidOrders', (view) => {
  view.title('已支付订单');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. 物化视图（结构化 DSL 无法表达 Join / 聚合时，可在确定目标数据库后用 asRaw）
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// PostgreSQL / 人大金仓具备唯一索引时可并发刷新
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

视图使用边界：

- **物化视图支持范围**：仅 PostgreSQL、人大金仓与 Oracle 支持物化视图及刷新，其余数据库会跳过并产生 `unsafe` 警告。
- **不支持重命名与 `dropViewCollection`**：`renameCollection()` 拒绝视图；`dropCollection()` 编译为 `DROP TABLE`，如需在迁移中删除视图，请通过底层客户端执行 `DROP VIEW` / `DROP MATERIALIZED VIEW` 并清理元数据。
- **Raw View 限制**：只要库中存在 `asRaw` 视图，由于无法静态分析 SQL 依赖，`renameCollection()` 会保守拒绝重命名其他表。

## 跨数据库能力与本地缓存命令

### 各数据库能力对照表

运行时可通过 `db.connection('main').capabilities` 读取当前连接的 10 项 Schema 能力标志：

| 能力标志 | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | 达梦<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | 人大金仓<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | OceanBase<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | 否 | 是 | 否 | 是 | 是 | 否 | 是 | 否 |
| `views` | 是 | 是 | 是 | 是 | 是 | 是 | 是 | 是 |
| `replaceView` | 是 | 是 | 是 | 是 | 是 | 是 | 是 | 是 |
| `materializedViews` | 否 | 是 | 否 | 否 | 是 | 否 | 是 | 否 |
| `refreshMaterializedViews` | 否 | 是 | 否 | 否 | 是 | 否 | 是 | 否 |
| `foreignKeys` | 是 | 是 | 是 | 是 | 是 | 是 | 是 | 是 |
| `deferrableConstraints` | 否 | 是 | 否 | 否 | 是 | 否 | 是 | 否 |
| `partialIndexes` | 是 | 是 | 否 | 是 | 否 | 否 | 是 | 否 |
| `nativeTypes` | 否 | 是 | 是 | 是 | 是 | 是 | 是 | 是 |
| `comments` | 否 | 是 | 是 | 是 | 是 | 是 | 是 | 是 |

Builder 默认采用 **warning-first** 策略：遇到目标数据库不支持的特性时，将降级或跳过详情写入 `BuilderResult.warnings`（如注释、延迟约束、普通部分索引、`native` 类型会安全降级为 `warning`；而部分唯一约束、检查约束、物化视图等无法安全降级的项会跳过并标记为 `unsafe`）。在关键迁移或 CI 中传入 `{ strict: true }` 可在遇到任意警告时直接抛出 `UnsupportedCapabilityError` 阻断执行。

### 本地缓存命令与运行时句柄

受管理连接在执行 `pnpm nocobase db apply` 后，会自动刷新 `database/<connection>/collections/` 下的本地缓存文件（生成产物，不要手改）。日常检查与排障命令如下：

```bash
# 校验本地 collections 缓存是否与当前数据库一致
pnpm nocobase collections generate --connection main --check

# 重新生成本地 collections 缓存
pnpm nocobase collections generate --connection main

# 诊断 Collection 解析、命名冲突、孤立元数据与关系定义问题
pnpm nocobase collections doctor --connection main
```

在服务端代码中如需按程序方式读取或维护元数据（不执行 DDL），连接上提供三个分层句柄（迁移和 Seed 的受限连接不暴露前两个）：

- **`connection.collections`**：按逻辑名读取物理结构与元数据合并后的完整定义（`get()`、`list()`、`validateRelations()`、`diagnose()`）；外部工具直接改库后可用 `refresh()` 刷新缓存。
- **`connection.collectionMetadata`**：在不改动物理表结构的前提下读写补充元数据（如标题、说明、关系与逻辑类型补充，支持 `expectedRevision` 并发版本校验）。
- **`connection.schemaInspector`**：按物理表名和物理 Schema 直接只读探查底层数据库结构。

## 下一步

- [数据库迁移](migrations.md)：将 Collection 建表、改表与数据回填组织成可追溯的迁移任务
- [Repository 读写](repositories.md)：基于已定义的 Collection、枚举、时间与关系执行业务 CRUD 和权限过滤
- [数据库连接配置](connections-and-dialects.md)：配置各数据库驱动、连接参数与版本要求
- [多数据库与外部数据库](external-databases.md)：配置额外受管理库或为已有外部数据库编写命名映射与元数据
