---
title: 数据库引擎与查询语法
metaDescription: 了解 @nocobase/db 与 @nocobase/repository-input 的连接方言、CollectionBuilder、关联关系、Repository 读写、过滤分页、聚合统计、事务、迁移与初始数据机制。
---

`@nocobase/db` 提供逻辑数据模型、数据读写、结构演进与事务。方言包负责连接具体数据库，应用运行时负责配置、资源发现和生命周期。`@nocobase/repository-input` 则为前后端提供可移植的查询输入构造器。

## 架构与核心入口

### 从哪个入口开始

| 入口 | 面向的问题 |
| --- | --- |
| DatabaseManager / Connection | 默认连接、命名连接、资源释放与事务 |
| CollectionBuilder | 表、字段、关系元数据、索引与结构变更 |
| Repository | 按逻辑模型读写、关联、字段编解码与策略 |
| Query | 面向表的查询、集合式回填和特殊报表 |
| Collections / SchemaInspector | 逻辑模型解析与物理结构检查 |
| Migrator / Seeder | 可追踪的结构历史与初始数据 |

业务代码通常从 `Repository` 开始。Migration 中用 `CollectionBuilder` 演进结构、用 `Query` 做集合式回填。底层驱动提供的能力不自动成为各个方言都支持的公共能力。

### 在应用中取得数据库

```ts
import { databaseManagerToken } from '@nocobase/db';

// Inside a server route factory or ServiceProvider:
const database = app.container.resolve(databaseManagerToken);
const orders = database.repository('orders');
```

应用已配置数据库时复用现有宿主服务。独立脚本和测试可以自行创建管理器，结束时必须销毁。

### 应用与插件的接入边界

应用提供连接配置，并在 `database/<connection>/migrations/` 与 `seeds/` 中维护自己的资源。插件通常在 `database/migrations/` 与 `seeds/` 中提供资源，通过 `server/plugin.ts` 声明资源路径，再由宿主发现和执行。两者都使用 `defineMigration()`、`defineSeed()` 及其 context；资源放在哪个目录，不改变数据库操作的语义。

业务服务复用宿主 `DatabaseManager`，按需显式选择命名连接。插件不要在请求中创建连接，也不要在自己的关闭逻辑中销毁共享管理器。多连接之间的查询和事务边界需要明确设计，不能假定一个事务覆盖所有数据库。数据库操作在服务端执行，客户端通过 API 访问。

落地步骤见[迁移与初始数据](../app/database/migrations-and-seeds.md)、[多数据库与已有数据库](../app/database/multiple-and-existing-databases.md)和[插件数据库资源与迁移](../plugins/server/database-and-migrations.md)。

### 逻辑模型、权限与约定

Collection 由物理数据库结构和补充元数据共同解析。逻辑名可能与物理表列名不同；`Repository` 使用逻辑名；`Query` 按物理表列名工作，不读取 Collection 的字段映射或表前缀，编写回填时应明确目标名称。关系、标题和其他元数据不能代替物理约束。生成的 `database/<connection>/collections/` 是模型快照，结构变更仍写 Migration。

数据库服务不自动推断 HTTP 用户。数据策略从授权结果产生，再绑定到 Repository；查询筛选只能缩小请求范围，不能代替权限控制。

本页示例使用包含 `id`、`orderNo`、`title`、`status`、`amount` 和 `customerId` 的 `orders` 集合，以及 `customers`、`customerProfiles`、`tags`、`orderTags` 和 `orderStatuses`。查询片段假设模型已经存在，且调用发生在完成授权的服务端代码中。精确签名见 [API 与 HTTP 约定](../reference/api-and-http-conventions.md)，数据库版本与方言条件见[数据库配置与兼容性](../app/database/database-configuration-and-compatibility.md)。

## 连接与数据库方言

连接将逻辑数据库能力绑定到具体数据库和命名空间。一个管理器可以包含多个连接，每个连接有自己的方言、事务和模型解析。

### 独立创建连接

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

内存 SQLite 适合隔离测试，关闭后数据消失。正式应用从现有容器取得管理器，不应在每次请求中创建连接池。

核心管理器不自动扫描方言包。独立代码显式提供方言工厂，或在 `drivers` 注册工厂后使用声明式配置。应用运行时会按配置异步加载已安装的官方方言，再创建管理器。

### 应用配置与多连接

应用使用 `database.default` 和 `database.connections.<name>`，数据库资源按 `database/<name>/` 组织。`db.connection('analytics')`、`db.repository('events', 'analytics')` 选择命名连接；省略时使用默认连接。

连接不是跨库事务协调器。一个事务只覆盖其回调连接，不会同时提交另一个连接的操作。

### 受管理与外部数据库

`schemaManagement: managed` 允许框架管理结构。外部库用 `external` 限制框架 DDL 与迁移，另行维护补充元数据；应用可使用 `database/<connection>/metadata/`。它不使数据读写自动只读，仍受数据库账号与业务策略约束。

### 方言差异与排查

SQLite 文件、网络数据库的 host/port、Oracle `serviceName`、TLS 参数和原生依赖都按方言配置。先检查安装包、连接字段和环境变量覆盖，再检查数据库可达性；不要通过切换方言来尝试“修复”已有数据。

`config check --no-connect` 只检查配置；连接检查不执行迁移。详见[配置项参考](../reference/configuration.md)、[数据库配置与兼容性](../app/database/database-configuration-and-compatibility.md)和[多数据库与已有数据库](../app/database/multiple-and-existing-databases.md)。

## 数据表、字段、索引与约束

`CollectionBuilder` 把逻辑集合定义转换为数据库结构，并同步模型所需的元数据。应用和插件都在迁移的 `up({ builder })`、`down({ builder })` 中使用它；以下代码片段均放在这些回调中。

### 创建 Collection

用回调声明一张订单表：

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

执行迁移后，`orders` 包含显式声明的六个字段、订单号唯一约束和状态索引。框架不会自动附加 `id`、`createdAt` 或 `updatedAt`；`increments()` 明确创建自增主键，普通字段不会仅因名为 `id` 就成为主键。上例的 `createdAt` 没有默认值，创建订单时需要提供。

`createCollection()` 也接受定义对象。下面创建独立的状态字典，不是向已有订单表追加字段：

```ts
await builder.createCollection('orderStatuses', {
  fields: [
    { name: 'code', type: 'string', length: 32, primaryKey: true, nullable: false },
    { name: 'title', type: 'string', length: 100, nullable: false },
  ],
});
```

对象包含 `fields`、`indexes`、`constraints` 等属性，不能直接把字段数组作为第二个参数。两种形式都应在迁移中写出固定定义，不导入持续变化的业务模型。需要一次创建多个集合时，`createCollections([{ name, definition }])` 接受相同的定义形式。

### 声明字段与默认值

字段选项和链式方法可以表达相同规则，例如 `c.string('title', { nullable: false })` 与 `c.string('title').notNull()`。同一文件保持一种主要风格即可。

| 数据 | 声明示例 | 使用边界 |
| --- | --- | --- |
| 短文本 | `c.string('title', { length: 120 })` | 接口仍需校验空白内容和长度 |
| 长文本 | `c.text('note')` | 不用短字符串长度表达长文本限制 |
| 布尔值 | `c.boolean('active').notNull().defaultTo(true)` | 明确是否允许空值 |
| 整数 | `c.integer('quantity').notNull().defaultTo(1)` | 非空不代表大于零 |
| 精确金额 | `c.decimal('amount', { precision: 12, scale: 2 })` | 读写时保留小数精度 |
| 大整数 | `c.bigInt('externalId')` | 超出 JavaScript 安全整数范围时使用十进制字符串 |
| 日历日期与时间 | `c.date('dueDate')`、`c.time('opensAt')`、`c.datetime('scheduledAt')` | 与表示绝对时间点的字段区分 |
| 时间点 | `c.datetimeTz('paidAt')` | 使用 UTC 时间语义 |
| 结构化数据 | `c.json('settings')` | 使用 Repository 处理方言编解码 |
| 固定枚举 | `c.enum('state', { values: ['draft', 'paid'] })` | 成员变化也需要迁移，约束能力取决于方言 |

其他类型包括 `char`、`float`、`double`、`blob`、`uuid` 和 `native`。`char` 需要长度，`native` 需要原生类型名称并限制可移植性。

默认值用于插入时未提供该字段的情况；它不等于后续修改默认值会自动更新旧记录。已有数据如何补齐应由迁移明确处理。非空、唯一等数据库约束也不能替代接口输入校验或访问权限检查。

### 定义主键、索引与约束

`primary()`、`unique()`、`index()` 接受单个字段名或字段数组。例如 `c.unique(['customerId', 'orderNo'])` 表示组合唯一，与分别限制两个字段唯一不同。多对多中间表也可用 `c.primary(['orderId', 'tagId'])` 定义组合主键。

已有集合使用 `addIndex()`、`addConstraint()`。以下代码要求 `customers.id` 已存在、类型与 `orders.customerId` 匹配，并且已有非空客户编号都有效：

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

索引支持查询，外键保证引用存在；`onDelete: 'restrict'` 拒绝删除仍被订单引用的客户。反向操作使用相同名称：`dropConstraint('orders', 'fk_orders_customer')` 和 `dropIndex('orders', 'idx_orders_customer')`。显式索引或约束名称按原样使用，不自动转换大小写。不要为同一外键重复建立索引或约束。

### 修改已有结构

已经合入或发布的迁移保持不变。在后续迁移中显式增加、修改或删除结构：

```ts
await builder.alterCollection('orders', (c) => {
  c.text('note').nullable();
});
```

按明确业务规则回填 `note`，并确认没有空值后，才能收紧约束：

```ts
await builder.alterField('orders', 'note', { type: 'text', nullable: false });
```

修改字段时显式保留原有类型、长度或精度等属性，并在目标数据库验证结果。

单个字段也可使用 `addField(collection, field)`；删除用 `dropField()`，删除集合用 `dropCollection()`。删除字段会失去其数据，删除集合会失去全部记录。`renameCollection(oldName, newName)` 支持表集合，但存在关系、外键或视图依赖时可能拒绝执行，需要先处理依赖；不要用删除重建模拟重命名。

### 逻辑命名、元数据与预览变更

Builder 参数使用逻辑集合名和字段名，例如 `orderItems`、`customerId`。物理表名与列名由 `underscored`、`tablePrefix` 等命名配置决定，不手动拼接前缀，也不向 Builder 填入 `tableName` 或 `columnName` 映射。

模型由物理结构和补充元数据共同解析得到。Builder 会同步它们；不能通过关闭元数据同步或编辑 `database/<connection>/collections/` 中的生成文件来修改模型。检查缓存的方法见[迁移与初始数据](../app/database/migrations-and-seeds.md)。由外部系统维护的数据库使用[外部连接](../app/database/multiple-and-existing-databases.md)，不能在其上执行 Builder DDL。

Builder 的预览可以检查具体操作和方言警告：

```ts
const result = await builder.addField(
  'orders',
  { name: 'note', type: 'text', nullable: true },
  { dryRun: true, previewSql: true },
);
console.log(result.sql, result.warnings, result.impact);
```

`dryRun: true` 不执行结构变更或同步元数据；`previewSql: true` 在适配器支持时返回 SQL，本身不阻止执行。`warnings` 说明能力限制，`impact` 提示潜在数据影响；预览不保证真实执行成功。该操作级预览与只列出待执行文件的 `db apply --dry-run` 不同。

真实执行时，`strict: true` 会让能力警告成为错误；它不是删除确认开关。`ifNotExists`、`ifExists` 只跳过支持的创建或删除操作，不会校正已有对象的结构。Builder 的 `transaction` 选项尚不提供事务管理，`builder.transaction()` 也不建立真实事务；迁移事务由执行器管理。

## 关系与关联

关联让 Repository 按逻辑模型读取和写入相关记录。以下示例在迁移的 `up({ builder })` 中执行，使用包含自增 `id` 和可空整数 `customerId` 的 `orders`。

### 关联字段与数据库约束

订单的 `customerId` 是保存客户编号的物理字段，`customer` 是告诉 Repository 如何读取客户的关联字段，数据库外键则保证非空编号指向真实客户。这三者的职责不同。关联声明不会授予访问客户的权限。

所有关联必须显式指定键，不会根据 `id` 或关联名称推断：

| 关联 | 必需选项 |
| --- | --- |
| `belongsTo` | `foreignKey`、`targetKey` |
| `hasOne`、`hasMany` | `sourceKey`、`foreignKey` |
| `belongsToMany` | `sourceKey`、`targetKey`、`through`、`foreignKey`、`otherKey` |

键使用逻辑字段名，类型应与被引用字段匹配，包括方言相关的 unsigned 属性。创建关联前也要检查旧记录能否满足约束。

### 多对一、一对一与一对多关联

先创建客户，再为订单增加关联。此时订单的 `customerId` 应为空；若已有旧客户编号，应先导入对应客户并验证引用：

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

`foreignKey('customerId')` 复用订单已有字段，`targetKey('id')` 指向客户主键。执行后可以通过 Repository 的 `include('customer', ...)` 读取客户。

`belongsTo` 也能创建本地外键列，但必须显式给出 `foreignKeyType`。例如 `c.belongsTo('customer', 'customers', { foreignKeyType: 'integer', unsigned: true })` 再指定两端键；已有标量字段时不需要这个选项。优先单独声明标量字段，便于明确空值、默认值和类型。

客户的订单列表是反向关联，外键仍在订单表中：

```ts
await builder.alterCollection('customers', (c) => {
  c.hasMany('orders', 'orders')
    .sourceKey('id')
    .foreignKey('customerId');
});
```

`hasMany` 只增加关系元数据，不创建第二个外键字段。若一个客户最多有一份扩展资料，使用 `hasOne`，并在资料表的客户编号上加唯一约束：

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

`hasOne` 本身不保证数据库里只有一条资料；上例的 `unique()` 才能拒绝重复客户编号。该唯一约束已提供索引，关联设置 `index: false` 避免再创建默认索引。这里删除客户会同时删除其资料，是此示例明确选择的业务规则。

### 多对多关联与中间表

订单可以有多个标签，同一标签也可用于多个订单。先创建标签和中间表，再声明关联：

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

`foreignKey` 是中间表指向订单的字段，`otherKey` 是指向标签的字段。组合主键防止同一订单重复关联同一标签。关联不会自动创建 `orderTags`；若中间表还需要顺序等业务字段，在建表时显式声明。删除订单或标签时，上例只级联删除对应的中间记录，不删除另一端的业务记录。

### 索引、删除与更新规则

`belongsTo` 默认补充外键索引，`index: false` 可关闭。若已有显式命名的索引，特别是后续用 `addField()` 单独添加关联时，设置 `index: false` 可避免重复创建。

只有 `constraints: true` 或 `.constraints(true)` 才会自动建立外键。已经通过 `foreignKey()` 或 `addConstraint()` 创建外键时，关联使用 `constraints: false`；这不会删除已有的数据库约束。`hasOne`、`hasMany` 和 `belongsToMany` 不会替你补齐另一张表的约束。

`onDelete`、`onUpdate` 支持 `restrict`、`cascade`、`set null`、`set default`、`no action`，具体能力取决于数据库。`set null` 要求字段可空，`set default` 还要求默认值满足引用规则。不要依赖不同数据库的默认删除策略。

回退时按依赖顺序移除关联、约束、索引和新增字段，再删除被引用的集合。删除一个复用已有标量字段的关联，不等于删除该字段及所有显式创建的索引、约束。测试应检查真实结构、非法引用、重复关联和删除后的记录，而不仅检查 Repository 能读取关系。

## Repository 与数据操作

Repository 按 Collection 的逻辑字段和关系读写数据，处理字段编解码、查询输入和绑定的策略。取得 Repository 不会创建表，也不会替调用方完成身份认证。

本节介绍服务端直接访问数据库。需要让前端调用时，通过 `defineRepositoryApiRoutes()` 声明 Repository 数据接口，再用 `api.repository(name)` 访问，见 [HTTP 路由、中间件、Repository 路由与 API Client](http-and-repository-routes.md)；数据库操作不会自动变成 HTTP 接口。

### 单条写入

以下片段要求 `SO-001` 尚未存在；面向用户的接口需先绑定授权策略：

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

`createOne()`、`updateOne()` 和 `upsertOne()` 返回变更结果，从 `.record` 取记录，不能把整个结果当成业务行。金额使用精确字符串，避免浮点误差。

### 读取与写入契约

| 方法 | 行为 |
| --- | --- |
| `findMany()` | 惰性查询；await 得到数组，也可异步迭代 |
| `findOne()` | 一条记录或 `undefined`，不证明筛选唯一 |
| `count()` / `exists()` | 统计或判断存在 |
| `updateOne()` / `deleteOne()` | 必须定位恰好一条，否则失败 |
| `upsertOne()` | 唯一筛选，分别给出 create 与 update |
| 批量 create、update、delete | 返回计数，按 select 返回记录 |

同一个 `findMany()` 对象不要混合 await 与异步迭代或重复迭代。批量更新和删除必须提供筛选或明确 `all: true`；批量写入值不支持所有单条嵌套关系操作。

### 字段选择、权限与 Query

用 `select` 只返回调用方需要的字段。不设置 select 通常读取全部标量，不能因此泄漏密码或内部字段。通过 `withPolicy()` 绑定服务端授权得到的行、字段与关系策略；写入返回的读取同样受策略约束。Repository 不根据客户端提交的过滤器授予权限；外部查询条件仍需验证字段、数量和查询复杂度。

复杂集合式回填或 Repository 不能表达的表查询可使用 `Query`。它不具有 Repository 的全部模型映射与策略语义，因此需要显式处理命名和授权边界。

## 过滤、排序与分页

Repository 用 `filter` 选记录、`sort` 定顺序，再应用分页。列表、计数和导出应基于同一授权范围，避免显示越权数量或产生无效页码。

### 有界的列表查询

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

该例复用已授权 Repository 和筛选条件。业务接口还需限制搜索词长度；大偏移分页需要评估成本。列表与总数是两次查询，并不天然来自同一个快照。

### 输入形式

简单标量等值可写 `{ status: 'draft' }`；复杂条件使用 Filter Builder 或 JSON AST。`{ amount: { gte: 100 } }` 不是当前等值简写语法。空筛选直接省略，不传空对象。

逻辑组合使用 `f.and([...])` / `f.or([...])`。字符串、数值、日期、JSON 各有对应操作符，不要将日期字符串当作普通字符比较来模拟时区语义。

### 游标分页与一致性

`cursor` 表示排序值的排他边界，不要求边界记录仍存在。必须显式提供排序；轴只能使用直接标量字段，元数据需明确非空，并包含完整主键或唯一约束作为决胜项。游标键必须与最终排序轴完全一致，不能和 `offset` 同用。

`direction: 'backward'` 获取边界之前最近的一页，返回仍按原 sort 顺序排列。首屏不指定 `direction`；有 `cursor` 才指定方向。返回没有自动 `pageInfo` 或 `nextCursor` 包装。

分页不保证跨请求快照，排序字段修改仍可能造成记录移动。必要时采用适当事务隔离或业务快照。查询顺序要稳定，并按筛选与排序设计索引。

## 关联查询

关联查询通过已声明的关系读取相关记录，避免调用方手工拼接物理表名。每一级关联都需要对应元数据，数据策略也必须允许相关读取。

### 选择根字段与关联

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

根列表最多 20 个客户，每个客户返回最多 10 条草稿订单。关系局部 `filter` 只影响 orders 内容，不会移除没有匹配订单的客户；筛选客户本身需要根级关系条件。

### 返回形状与局部选项

| 关系 | 无匹配记录 | 有匹配记录 |
| --- | --- | --- |
| `belongsTo` / `hasOne` | `null` | 对象 |
| `hasMany` / `belongsToMany` | `[]` | 数组 |

不传 `select` 时默认读取标量字段，不自动展开关系。`fields()` 无参数明确选择零个根字段；省略 `fields` 则仍选择默认标量。重复 include 同一关系会被拒绝。

to-many 关系支持局部排序、limit 和游标；to-one 不支持这些分页或聚合选项。关系 Builder 是不可变的，必须返回链式调用结果，不能只调用方法后丢弃返回值。通过 `combine()` 可在同一关系下分别返回记录、计数和求和，分支使用各自条件与分页。不要以为记录分支的 limit 同时限制另一个统计分支。

### 性能与安全

关系按分支批量加载，但局部 limit 不保证数据库只读取每个父记录的限定行数。多层和大集合关系需评估查询次数、内存与返回体大小。明确选择字段并绑定策略。关联不是绕过目标记录权限的通道；多个查询分支也不天然处于同一个快照。

## 聚合与统计

聚合在数据库端计算计数、求和、平均值和极值，适合总览和报表。统计也会暴露信息，应使用与明细相同的权限范围。

### 根级与分组统计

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

`aggregate()` 返回别名到数值的对象，不带 record 包装。`groupBy()` 返回包含分组字段和聚合别名的数组。先由 `filter` 选源记录，再分组，再由 `having` 过滤分组结果。

### 数值、空集与分组约束

| 运算 | 结果语义 |
| --- | --- |
| `count()` | 统计行，空集为数字 0 |
| `count(field)` | 忽略该字段的 SQL NULL |
| `sum()` / `avg()` | 整数与 DECIMAL 保留精度字符串；浮点字段返回 number |
| `min()` / `max()` | 保留字段对应逻辑类型 |
| 空集的 `sum` / `avg` / `min` / `max` | `null` |

不要对金额或大整数结果统一使用 `Number()`，否则可能丢精度。展示格式和计算语义应分开；平均值的舍入位置由业务明确决定。

`by` 必须非空且不重复；聚合别名不能覆盖分组字段。`having` 和 `sort` 面向分组字段或聚合别名，不能引用任意未分组字段。当前 Repository `groupBy` 不提供 `select`、`limit`、`offset` 或 `cursor`。需要复杂报表时评估 `Query` 或独立汇总表，并保留授权范围。

to-many 关系可通过 Select 返回 `count`、`sum` 或 `combine` 分支。记录页和总量统计可以使用不同局部选项，需明确总量究竟统计哪一范围。测试空集、NULL、精确金额、不同状态和越权记录。

## 查询输入与构造器

`@nocobase/repository-input` 提供可在前后端使用的查询输入契约。构造器将代码表达转换为可序列化数据，数据库执行和授权仍在服务端完成。

### 构造输入

```ts
import { buildFilter, buildSelect, buildSort } from '@nocobase/repository-input';

export const orderQuery = {
  filter: buildFilter((f) => f.string('status').eq('paid')),
  select: buildSelect((s) => s.fields('id', 'orderNo', 'amount')),
  sort: buildSort((s) => s.field('id').asc()),
};
const json = JSON.stringify(orderQuery);
```

`buildFilter`、`buildSelect`、`buildSort`、`buildAggregate` 接受对应 AST 或同步回调，返回独立的 JSON 快照。Filter 还支持简单等值对象。构造输入不连接数据库，也不验证调用方是否有权读取字段。

| 方式 | 适用位置 |
| --- | --- |
| 等值简写 | 简单标量条件 |
| Builder 回调 | 开发代码中的可读组合 |
| JSON AST | 保存、传输、动态生成 |

函数不能直接通过 JSON 传输，先用 build 工具物化。异步回调、循环对象、非法数字和不支持位置的函数会被拒绝；日期转 ISO 字符串，bigint 转十进制字符串。数值 Filter 的原生 bigint 仍不是合法 JSON 值。

### 变量、写入输入与服务端验证

`context` 为查询变量提供值，不是事务连接或权限对象。服务端决定哪些变量来自可信身份，哪些来自经校验的用户输入。

`buildCreateValues` 和 `buildUpdateValues` 物化写入构造器；完整远程 Repository 请求可使用 API Client 导出的 `build*Options`。不要使用供框架内部共享实现的 `internal/*` 入口。

保存的查询仍要核对 Collection、字段类型、关系深度、分页范围和授权策略。不能因为输入由官方 Builder 生成就允许任意数据访问。精确数值需要匹配字段能力，例如大整数和 DECIMAL 使用字符串保留精度。测试可以比较 Builder 与 AST 的执行结果，但仅比较 JSON 形状不能验证数据库语义。详见 [HTTP 路由、中间件、Repository 路由与 API Client](http-and-repository-routes.md)。

## 事务

事务让同一个数据库连接上的一组操作共同提交或回滚。业务服务负责定义事务范围，Repository、Query 和 Builder 必须使用回调提供的事务连接。

### 传播事务连接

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

片段演示提交后通知，不包含订单状态与权限检查；实际服务应在事务边界中加入必要策略及并发约束。

不要在回调中重新使用外层 `db.repository()` 或提前取得的 Repository，它们不会自动加入事务。回调返回后事务连接结束，也不能交给后续后台任务使用。

### 提交后与回滚后回调

`afterCommit()` 适合发布失效通知或安排任务，回滚时其回调会被丢弃。嵌套事务成功时回调并入外层，等最外层提交才执行；嵌套回滚只清理自己的提交回调。

事务 Promise 等待提交后的回调执行，但回调抛错不会改变已提交结果，也不会因此使事务 reject。错误交给连接配置中的 `onTransactionCallbackError`，未配置时产生警告。需要可靠投递时，应另行持久化待发送记录，不能只依赖进程内回调。

`afterRollback()` 用于回滚后的记录与清理。事务外登记 `afterCommit` 会立即开始执行且调用方不等待；不要据此假设所有场景都具有同一等待语义。

### 并发与方言

事务不自动阻止所有业务竞争。按业务使用唯一约束、条件更新、版本检查或锁。嵌套事务的 savepoint、DDL 事务和隔离级别需要按方言验证。

`builder.transaction()` 当前不负责开启真正的数据库事务；应使用管理器或连接的 `transaction`。一个连接事务也不覆盖其他连接或邮件、HTTP 等外部系统。

验证成功提交、第二步失败、提交后回调失败和并发写入；只断言函数抛错不足以证明数据已回滚。应用层的使用与验证见[事务与并发控制](../app/database/transactions-and-concurrency.md)。

## 数据库迁移

Migration 记录一次固定的结构或历史数据变更。应用与插件使用同一个 `defineMigration()` API；文件位置和资源接入分别见[迁移与初始数据](../app/database/migrations-and-seeds.md)和[插件数据库资源与迁移](../plugins/server/database-and-migrations.md)。

### 定义迁移

以下迁移给已存在的 `orders` 添加备注字段，保存为 `202611040010_add_order_note.ts`：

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

`defineMigration()` 标记并返回定义，不会立即执行。加载器要求文件默认导出它的返回值，`name` 必须与去掉扩展名的文件名一致。不能仅导出 `up`、`down` 函数或普通对象。

| 选项 | 用途 |
| --- | --- |
| `name` | 在同一连接全部迁移来源中唯一的名称，也是排序依据 |
| `up(context)` | 应用本次变更，必须提供 |
| `down(context)` | 反向操作；删除字段或表时也会删除其中数据 |
| `irreversible` | 无法可靠撤销时设为 `true`，不能同时定义 `down` |
| `transaction` | `true`、`false` 或默认的 `'auto'` |
| `shouldRun(context)` | 执行待处理迁移前判断是否适用，返回布尔值 |

必须提供 `down()` 或声明 `irreversible: true`。迁移应自包含，写出确定的字段、索引和约束；不要导入随应用变化的模型、服务或共享结构定义。

### 使用 Migration Context

`up()`、`down()` 和 `shouldRun()` 接收 `MigrationContext`，按用途解构需要的成员：

| 成员 | 用途与边界 |
| --- | --- |
| `builder` | 修改结构和模型元数据 |
| `query` | 数据读取和批量修正，通常是迁移数据操作的首选 |
| `repository(name)` | 需要 Collection 字段编解码、集合级命名覆盖或关联写入时使用 |
| `connection` | 当前连接的 `name`、`driver`、`dialect`、`capabilities` 和底层 `client()` |
| `config` | 只读配置读取器，提供 `get()` |
| `container` | 执行方提供的受限服务解析器 |
| `configuration`、`parameters` | 来源提供的可选适用性配置和固定目标参数 |

`connection` 不是完整的运行时连接，不提供 `repository()`、`builder`、`transaction()` 或事务回调。直接使用 Context 顶层工具，由执行器绑定当前任务连接和事务。不能从外部 DatabaseManager 获取另一个 Repository 来写入，否则会离开任务事务。

迁移中的 `repository()` 解析执行时的模型，只在 Query 无法正确处理的场景使用，并在代码注释中说明原因。不要在 `down()` 中依赖它，也不要逐条读取整表再用 Repository 回填。迁移和 Seed 的 Context Repository 写入不会触发运行时 Repository 变更事件，不能依靠业务监听器补全记录。

### 回填与转换历史数据

随升级修正旧值应写成新迁移。下面只修改旧拼写，不覆盖其他状态：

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

执行后 `DRAFT` 被转换为 `draft`，其他记录不变。原先就为 `draft` 的记录与被转换的记录无法区分，因此此例明确不可逆。若必须支持恢复，应在设计变更时保存足够的原值，不能用相反的批量更新假装恢复。

`Query` 使用连接命名策略，但不处理 Collection 特有的字段编解码和关联写入。普通条件更新直接使用 Query；涉及这些语义时才换用 Context Repository。`updateTable()`、`deleteFrom()` 要求条件，确实需要全表操作时才显式调用 `allowAllRows()`。

新增必填字段时，先增加可空字段，用明确规则补齐已有记录并检查结果，再设为非空。空库通常没有历史记录要转换，仍应得到相同的最终结构。不要让迁移依赖同一次执行里尚未运行的 Seed。

### 读取配置、受限服务与条件执行

`config.get<T>(key)` 读取执行方提供的配置，键不存在时返回 `undefined`；泛型不会进行运行时校验：

```ts
const username = config.get<string>('users.initialAdmin.username');
```

应用启动和数据库命令会传入应用配置快照；独立数据库执行器没有显式配置时使用空读取器。配置不构成迁移的历史身份，后来的回退读取的是当时配置，所以不要根据可变配置生成表结构或其逆操作。

应用层 `container` 目前只允许 `idGeneratorToken`，可用于需要生成新标识的数据操作：

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

// Inside a callback that receives container:
const id = container.resolve(idGeneratorToken).generateString();
```

它不是完整应用容器，不能解析 `DatabaseManager` 或任意业务服务。独立执行器必须由调用者提供所需服务。生成 ID 也不能替代 Seed 用于识别已有记录的稳定业务键。

迁移仅适用于可选集合时，可在 `shouldRun()` 中检查前提：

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

条件在迁移锁内、该任务事务开始前执行，应只做检查。返回 `false` 不写成功历史，下次执行仍会判断；返回 `true` 后执行 `up()`。条件抛错或返回非布尔值会导致失败。成功迁移以后按历史跳过，不再重新判断条件。

不要用条件跳过本应存在的必需结构来掩盖安装错误。`db apply --dry-run` 不执行此回调，因此计划中出现的迁移不保证最终会运行。只有需要将同一迁移来源应用于不同固定目标时，才使用来源的 `parameters`；不同参数集形成不同历史身份，`configuration` 不参与身份计算。普通应用和插件迁移无需配置这两项。

### 执行顺序、回退、校验和与验证

同一连接的应用与插件迁移被合并、检查重名，再按名称排序。插件注册顺序不是迁移顺序。执行器只运行没有成功历史的迁移，本次执行的迁移记入同一个新批次；各任务有自己的事务，不是整个批次共用一个事务。

当前 `transaction: 'auto'` 和 `true` 都调用连接事务，`up()` 的操作与成功历史在该事务内处理。`false` 不创建任务事务，失败可能留下部分修改而没有成功记录。即使启用了事务，也不能假设所有方言的 DDL 都可回滚。

发生错误后执行停止；此前已经完成的迁移保留。再次执行会跳过成功记录并重试未完成部分。迁移锁防止遵守同一锁协议的执行器并发执行，它不提供跨连接原子性，也不替代业务唯一约束。目标连接和命令选项见[命令行参考](../reference/cli.md)。

`db rollback` 处理最新整个批次，按实际执行的逆序调用 `down()` 并移除对应迁移历史。该批次可能同时包含应用与插件的迁移。执行前会检查整个批次是否可回退，任何不可逆迁移都会阻止开始回退。在允许回退的隔离数据库中先预览：

```bash
pnpm nocobase db rollback --dry-run
```

确认范围后再执行不带 `--dry-run` 的命令。交互终端会询问确认；非交互执行需要明确的 `--force`。回退过程也按单个任务处理事务，并非整个批次原子回退。

Seed 没有 `down()`，迁移回退也不删除 Seed 历史。`db redo` 回退后再应用待执行迁移与 Seed，因此重建了表也不意味着已执行 Seed 会重新安装记录。`db reset` 则删除受管理结构和历史后从空库安装，不调用 `down()`，只能用于明确可丢弃的数据。不要用它替代升级验证或备份恢复。

迁移一旦合入或发布，内容、名称和文件名都保持不变，格式和注释的修改也会改变校验和。后续修正新增一个排序更晚的迁移。已执行文件变化默认产生警告；配置 `onChecksumMismatch: 'error'` 可拒绝继续。`db repair` 只使历史校验和与当前文件一致，不运行迁移、不修复结构，也不会让任务重新执行。只有确认数据库已符合当前文件语义时才考虑它。未合并迁移的开发调试可使用 `db redo`，已发布变更仍必须新增迁移。

标准构建在编译迁移和 Seed 后生成 `.manifest.json`，用于保留源文件校验和并校验编译产物。保留现有构建步骤及清单，缺失或不匹配时重新构建，不手改历史或清单。插件交付说明见[插件数据库资源与迁移](../plugins/server/database-and-migrations.md)。

应用和插件从 `@nocobase/app-testing/server` 导入 `describeMigration()`，提供真实迁移来源。在 `before` 准备旧数据，`up` 检查变更后结构与记录，`down` 检查回退后的数据；不可逆迁移设置 `reversible: false`。辅助工具会检查物理结构与元数据的一致性，并对可逆迁移验证回退与重新应用；业务断言仍需自己编写。见[测试与检查](../app/engineering/testing-and-checks.md)。

## 初始数据（Seed）

Seed 安装应用或插件所需的初始记录，例如默认状态、分类。建表和升级中的历史数据回填属于迁移，用户日常创建的订单等记录由业务服务处理。

### 定义 Seed 与使用 Seed Context

将以下 Seed 保存为 `202611040010_default_order_statuses.ts`，由应用或插件的 Seed 目录加载：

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

`defineSeed()` 只定义任务，`run(context)` 在执行器运行任务时调用。文件必须默认导出该定义，`name` 与文件名一致，并在同一连接全部 Seed 来源中唯一。可选项是 `transaction` 和 `sample`，没有 `down()`、`shouldRun()` 或重复执行模式。Seed 依赖的结构必须先由迁移建立。

`run()` 接收 `SeedContext`：

| 成员 | 用途 |
| --- | --- |
| `repository(name)` | 安装 Collection 记录，处理字段编解码和关联写入 |
| `query` | Repository 不适合表达的操作，例如读取没有 Collection 的物理表 |
| `connection` | 当前连接的名称、方言、能力及底层 `client()` |
| `config` | 通过 `get()` 读取初始化配置 |
| `container` | 执行方允许提供的服务 |

Seed 没有 `builder`，新表或字段应先写迁移。`repository()` 和 `query` 已绑定任务连接，事务开启时也绑定该事务。不要从外部管理器获取另一个 Repository 写入。`connection` 是受限接口（不提供 `connection.repository()` 或自行开启任务事务），`config`、`container` 与 `MigrationContext` 有相同的应用层边界；Context Repository 不触发运行时变更事件。

### 幂等性与初始化配置

先确定哪些字段允许初始化逻辑管理。开头的例子只补缺失记录，保留用户修改。如果应用明确要求恢复某个系统状态的固定名称，可使用：

```ts
await context.repository('orderStatuses').upsertOne({
  filter: { code: 'draft' },
  create: { code: 'draft', title: 'Draft' },
  update: { title: 'Draft' },
});
```

`create` 用于不存在的记录，`update` 用于已存在的记录。这个例子会把现有名称改回 `Draft`，不能用于需要保留管理员自定义名称的场景。后续版本要更新默认数据时新增 Seed，不修改已有成功文件。

成功历史让普通启动跳过 Seed；业务幂等则让相同输入再次写入时不产生重复记录，两者不能互相替代。稳定业务键应有数据库唯一约束。先查再插入不能消除并发竞争，冲突时应让任务失败，检查后重试，不静默吞掉其他错误。

需要可配置的初始值时，在 `run(context)` 中读取并校验：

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

`orders.initialDraftTitle` 是此示例的应用自有配置键；需要使用时，在应用的[配置与密钥](../app/engineering/configuration-and-secrets.md)中声明。`config.get<T>()` 的类型参数不会验证实际值。初始化成功后修改配置不会重跑该 Seed，也不会重置用户已修改的记录。

### 必需数据与可选示例数据

默认业务状态属于运行所需数据；用于体验的虚构订单应显式标记 `sample: true`（例如 `202611040011_sample_order.ts`）：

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

普通 Seed 不会因为记录看起来像示例而自动跳过。应用仅在连接首次安装且 `app.sampleData` 为 `true` 时自动执行 sample Seed（执行前没有迁移和 Seed 历史，或刚完成受管理结构重置）。否则会记录为 `skipped`，以后仅打开配置也不会自动运行。直接使用底层 Seeder 的调用者通过 `sample.enabled` 控制此行为。

在开发应用目录中，可补载被跳过的示例数据：

```bash
pnpm nocobase db sample
```

该命令处理被跳过的 sample Seed，也处理已注册的示例数据服务；部署产物会拒绝执行。示例数据若必须调用其他插件的业务服务，应使用 `sampleDataToken` 在应用就绪后生成，不能把业务服务塞进 Seed Context。接入方式见[插件数据库资源与迁移](../plugins/server/database-and-migrations.md)。

### 执行历史、事务、重试与验证

同一连接的 Seed 按名称排序，在应用数据库执行计划中位于迁移之后。默认 `transaction: 'auto'` 与 `true` 为每个 Seed 开启事务，写入和成功历史一起提交；抛错时回滚该事务，下次运行可重试。已经完成的其他 Seed 不会被一起撤销。

`transaction: false` 会留下部分失败写入的可能性，应仅在明确需要时使用，并设计恢复方式。`run()` 正常返回，包括提前 `return`，都会记为成功；如果缺少必需配置或前置数据，应报错，不要先返回再期待下次自动尝试。

Seed 没有回退入口，迁移回退不清除 Seed 历史。修改成功文件只会产生校验和差异，不会自动重新执行。

使用隔离的真实数据库，检查空库安装、已有业务键、保留用户修改以及失败后重试。区分两个测试：重复调用 Seeder 应按历史跳过；在受控测试中再次执行同一 `run()` 逻辑，应验证其业务幂等行为。失败用例应在写入后主动抛错，检查记录和成功历史都未保留，并在解除失败条件后验证可以成功执行。sample Seed 分别检查开启、关闭以及后续补载。见[测试与检查](../app/engineering/testing-and-checks.md)。

## 接口与实现

- [Database concepts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/overview.md)
- [Database API](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/README.md)
- [Manager creation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/database/create-database-manager.md)
- [Connection configuration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/database/types.ts)
- [字段类型与选项](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/types.ts)
- [CollectionBuilder 实现](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/builder/builder.ts)
- [关联键要求](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/relation-contract.ts)
- [结构编译实现](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/collection/compiler/compiler.ts)
- [Repository methods](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/repository.md)
- [Policy behavior](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/permissions.md)
- [Filtering](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/filter.md)
- [Pagination 与关联分页](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/pagination.md)
- [Selection and relations](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/select.md)
- [Aggregate](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/methods/aggregate.md)
- [GroupBy](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/repository/methods/group-by.md)
- [Portable input builders](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/repository-input/README.md)
- [Repository input contracts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/signatures/inputs.md)
- [Transaction propagation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/zh-CN/database/transactions.md)
- [Transaction API](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/transactions.md)
- [MigrationSource 接口](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/migration/types.ts)
- [迁移执行器实现](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/migration/migrator.ts)
- [迁移行为测试](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db-testkit/tests/integration/migration/migrator.test.ts)
- [Seed 接口](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/seed/types.ts)
- [Seed 执行器实现](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db/src/seed/seeder.ts)
- [Seed 行为测试](https://github.com/nocobase/nocobase/blob/d04061ee252afbcc2f42cf1d69ab8888e72d604a/packages/libs/db-testkit/tests/integration/seed/seeder.test.ts)
