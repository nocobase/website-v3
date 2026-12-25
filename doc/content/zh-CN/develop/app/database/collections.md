---
title: 数据表与字段
metaDescription: NocoBase 3 Collection Schema Builder 完整参考手册：CollectionBuilder 顶层操作、集合与改表配置、19 种字段类型与跨库物理映射、字段链式修饰符、约束与部分索引、四种关系、视图与物化视图、8 种方言能力矩阵及运行时探查与元数据维护。
---

在 NocoBase 3 中，**Collection** 是业务数据表的逻辑模型，`CollectionBuilder` 是声明和演进数据表、字段、约束、索引、关系与视图的统一 Schema Builder。持久化表结构变更应写在 [数据库迁移](migrations.md) 中，通过迁移上下文提供的 `builder` 执行。

如果你熟悉 Knex.js 的 Schema Builder，可以把本篇当作 `CollectionBuilder` 的完整 API 参考手册，但请先记住三个关键差异：

1. **统一使用逻辑名称**：所有表名、字段名、约束目标、关系键与结构化视图都传逻辑名（如 `orderItems`、`customerId`），由命名策略确定性推导物理表名与列名。
2. **双层模型（物理 Schema + 补充元数据）**：物理表、列、主键、唯一约束、外键和索引以数据库为准；逻辑字段类型（如 `enum`、`datetimeTz`、`json`）、关系定义、乐观锁、`title` 与 `description` 等数据库无法完整表达的信息保存在补充元数据中，由 Builder 自动同步。
3. **跨库能力与安全预览**：所有执行方法都返回 `BuilderResult`，内置 `dryRun`、`previewSql`、`warnings`（方言降级/跳过提示）、`impact`（破坏性影响分级）和 `strict` 模式。

---

## 核心模型与约定

### 物理结构、补充元数据与解析链路

运行时解析一个 Collection 的公式为：

```text
物理 Schema（SchemaInspector 探查）
  + 补充元数据（CollectionMetadataStore）
  + 连接与集合命名规则（underscored、tablePrefix）
  = 解析后的 CollectionDefinition
```

- **物理表是存在性的唯一依据**：物理表不存在时，`connection.collections.get(name)` 返回 `undefined`，即使元数据存储中残留同名文档。
- **职责分界**：变更表、列、约束、索引或视图结构，使用 `builder`；只更新应用层 `title`、`description`、乐观锁、字段逻辑类型补充或关系元数据（不改物理结构），使用 `connection.collectionMetadata`。

### 逻辑名、物理名与自动命名规则

命名转换由 `DefaultNamingStrategy` 确定性执行（默认 `underscored: true`、`tablePrefix: ''`）：

```text
normalized(name) = underscored ? snake_case(name) : name
物理表名         = tablePrefix + normalized(collectionName)
物理列名         = normalized(fieldName)
自动索引名       = truncate63("idx_" + 物理表名 + "_" + 物理列名列表.join("_"))
自动外键名       = truncate63("fk_" + 物理表名 + "_" + 物理列名列表.join("_") + "_" + 目标物理表名)
```

- **63 字符截断**：自动生成的索引名、主/唯一约束名和外键名超过 63 个字符时，会截断并追加稳定的 FNV-1a Base36 哈希后缀，以适配 PostgreSQL 等标识符长度限制。生产迁移中的重要索引与约束仍建议显式指定 `name`。
- **禁止物理名覆写**：Collection 定义不支持 `tableName`，字段定义不支持 `columnName`，Builder 也不支持自定义 `namingStrategy`，传入这些属性会直接抛错。
- **跨 Collection 引用与 Query 边界**：外键、关系和结构化视图会按**目标 Collection 自身的有效命名**解析物理名；而 [Query 底层查询](query.md) 仅按连接级命名转换，不读取 Collection 级 `naming` 覆盖。

### 获取 builder 与三种写法选型

在数据库迁移中，直接从 `MigrationContext` 解构 `builder`；在工具脚本或集成测试中，从连接获取 `connection.builder`（或 `database.builder(connectionName?)`）：

```ts
// 1. 迁移中（推荐用于持久化 Schema 变更）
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

// 2. 运行时或测试中（通过 DatabaseConnection）
const builder = connection.builder;
```

`CollectionBuilder` 支持三种声明形式：

| 写法 | 入口 | 适用场景 |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | 手写 TypeScript 迁移与测试（本篇默认写法，最接近 Knex 体验） |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | HTTP/CLI 载荷、配置文件、动态生成的定义对象 |
| **Operation DSL** | `builder.apply(operations, options)` | 需要序列化、跨进程传输、批量 dry-run 预览与审计的变更计划 |

---

## CollectionBuilder 顶层操作

`CollectionBuilder` 的所有变更方法都是异步的，统一返回 `Promise<BuilderResult>`。除特别说明外，最后一个参数均支持可选的 `BuilderExecOptions`。

### createCollection

```ts
builder.createCollection(
  name: string,
  input: CollectionDefinition | ((collection: CollectionDefinitionBuilder) => void),
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

创建一张数据表并同步定义中的补充元数据。支持回调函数（Fluent DSL）或纯对象（Object DSL）：

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('订单');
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

支持通过 `{ ifNotExists: true }` 在目标物理表已存在时跳过建表。注意 `ifNotExists` **只跳过创建，不会把已有表结构自动对齐到新定义**。

### createCollections

```ts
builder.createCollections(
  inputs: readonly Array<{ name: string; definition: CollectionDefinitionInput }>,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

按数组顺序一次性编译并创建多个 Collection，适合初始化互相关联的一组表：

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

`createCollections` 严格按输入顺序执行，不会自动拓扑排序；被外键引用的主表需排在前面。

### alterCollection

```ts
builder.alterCollection(
  name: string,
  input: CollectionAlterDefinition | ((collection: CollectionAlterBuilder) => void),
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

对已有 Collection 集中执行多项变更（加列、改列、删列、增删索引与约束、设置或清除乐观锁）：

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode');
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
});
```

回调参数为 `CollectionAlterBuilder`，详见 [改表专属方法](#改表专属方法)。

### dropCollection

```ts
builder.dropCollection(
  name: string,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

删除物理表并清理对应的补充元数据文档。属于破坏性操作，`BuilderResult.impact` 会标记为 `destructive`：

```ts
await builder.dropCollection('obsoleteOrders', { ifExists: true });
```

传入 `{ ifExists: true }` 时编译为 `DROP TABLE IF EXISTS`，目标表不存在时安全跳过。

### renameCollection

```ts
builder.renameCollection(
  oldName: string,
  newName: string,
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

重命名物理表：

```ts
await builder.renameCollection('legacyOrders', 'archivedOrders');
```

执行 DDL 前，`renameCollection()` 会进行四项严格校验，任一不满足都会拒绝执行并抛出对应错误：

| 前置条件 | 不满足时的行为与错误码 |
| --- | --- |
| 源对象必须存在且为普通表 | 视图或物化视图抛出 `COLLECTION_RENAME_UNSUPPORTED_KIND` |
| 目标 Collection 尚未存在 | 抛出目标已存在错误 |
| 无外部依赖引用源表 | 存在任何其他 Collection 的关系 `target`/`through`、外键目标、结构化视图 `from`，或库中存在任意 `asRaw` 视图（无法静态分析依赖）时，抛出 `COLLECTION_RENAME_HAS_DEPENDENCIES` 并列出依赖路径 |
| 源表不能持有未原子迁移的补充元数据 | 当前实现中，若 `collectionMetadata` 存在 `oldName` 的文档（如关系、`title`、`enum`、`optimisticLock`），会抛出 `COLLECTION_RENAME_ATOMICITY_REQUIRED`（因为配置的 Metadata Store 无法与物理 DDL 原子重命名） |

### hasCollection 与 getCollection

```ts
builder.hasCollection(name: string): Promise<boolean>
builder.getCollection(name: string): Promise<CollectionDefinition | undefined>
```

- `hasCollection(name)`：按逻辑名检查 Collection 当前是否存在。
- `getCollection(name)`：返回当前解析结果的**深拷贝快照**（修改返回值不会影响数据库或缓存），不存在时返回 `undefined`。

```ts
const current = await builder.getCollection('orders');
const legacyIndex = current?.indexes?.find(
  (idx) => idx.fields?.length === 1 && idx.fields[0] === 'status',
);
if (legacyIndex?.name) {
  await builder.dropIndex('orders', legacyIndex.name);
}
```

迁移中请谨慎使用条件分支：已发布迁移应保持确定与自包含，仅在需要兼容新旧安装历史（例如读取旧版本生成的自动索引名再精准删除）时使用 `getCollection()`。

### 单点变更快捷方法

只需要对已有 Collection 做单个变更时，可直接调用以下 7 个快捷方法，无需包一层 `alterCollection()`：

```ts
// 字段
builder.addField(collection: string, field: AnyFieldDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.alterField(collection: string, field: string, changes: FieldAlterInput, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropField(collection: string, field: string, options?: BuilderExecOptions): Promise<BuilderResult>

// 索引
builder.addIndex(collection: string, index: IndexDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropIndex(collection: string, index: string, options?: BuilderExecOptions): Promise<BuilderResult>

// 约束
builder.addConstraint(collection: string, constraint: ConstraintDefinition, options?: BuilderExecOptions): Promise<BuilderResult>
builder.dropConstraint(collection: string, constraint: string, options?: BuilderExecOptions): Promise<BuilderResult>
```

示例：

```ts
await builder.addField('orders', {
  name: 'remark',
  type: 'text',
  nullable: true,
  title: '备注',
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

### apply、执行选项与返回值

```ts
builder.apply(
  operations: CollectionOperation[],
  options?: BuilderExecOptions,
): Promise<BuilderResult>
```

`apply()` 接收一组结构化的 `CollectionOperation` 数组（支持 `createCollection`、`alterCollection`、`dropCollection`、`renameCollection`、`createViewCollection`、`replaceViewCollection`、`createMaterializedViewCollection`、`refreshMaterializedViewCollection`、`addField`、`alterField`、`dropField`、`addIndex`、`dropIndex`、`addConstraint`、`dropConstraint` 共 15 种操作类型）。所有顶层方法内部都委托给 `apply()`。

典型用法为「两阶段预览 + 严格执行」：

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

// 1. 仅编译与预览 SQL、警告和影响等级，不改库也不同步元数据
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// 2. 确认无误后真实执行，遇到任意方言能力降级直接抛 UnsupportedCapabilityError
await builder.apply(operations, { strict: true });
```

#### BuilderExecOptions

| 选项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `dryRun` | `boolean` | `false` | 仅编译与规划能力，不执行 DDL，也不同步元数据；此时即使开启 `strict: true` 也不会抛错，方便先展示 `warnings` |
| `previewSql` | `boolean` | `false` | 当底层 Schema Adapter 支持编译时，在 `result.sql` 中返回生成的 DDL 语句数组，通常与 `dryRun` 组合使用 |
| `ifNotExists` | `boolean` | `undefined` | 仅作用于 `createCollection`：目标物理表已存在时跳过创建 |
| `ifExists` | `boolean` | `undefined` | 仅作用于 `dropCollection`：目标物理表不存在时跳过删除 |
| `strict` | `boolean` | `false` | 真实执行（`!dryRun`）遇到任意 capability warning 时抛出 `UnsupportedCapabilityError`。**不是**破坏性操作确认开关，删除类操作仍需检查 `impact` |
| `transaction` | `boolean` | 预留 | 当前无执行语义，详见下方事务边界说明 |

#### BuilderResult

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `operations` | `CollectionOperation[]` | 应用执行选项后的原始逻辑操作列表，适合记录审计日志 |
| `schemaOperations` | `SchemaOperation[]` | 经过命名转换与方言能力规划后实际执行的物理操作列表 |
| `sql` | `string[] \| undefined` | 仅在开启 `previewSql: true` 且 Adapter 支持编译时填充；作为诊断输出，不作为跨库真相来源 |
| `warnings` | `BuilderWarning[]` | 方言能力降级、跳过或忽略提示，含 `code`、`message`、`path`、`capability`、`dialect`、`fallback`（`'downgrade' \| 'skip' \| 'ignore'`）与 `severity`（`'warning' \| 'unsafe'`） |
| `impact` | `BuilderImpact[]` | 影响分级列表，`level` 为 `'safe' \| 'warning' \| 'destructive'`（`dropCollection`、`dropField` 为 `'destructive'`） |
| `metadata` | `MetadataChangeSet \| undefined` | 预留字段，当前实现不填充；不要依赖它判断元数据是否已更新 |

### 事务边界、已移除选项与外部连接限制

使用 Builder 时需明确以下四个约束：

- **`builder.transaction(fn)` 不开启事务**：该方法当前仅为直通包装 `return fn(this)`，`BuilderExecOptions.transaction` 亦未实现。在迁移之外需要把 DDL 与元数据写入放入数据库事务时，请使用 `connection.transaction(async (tx) => { await tx.builder.createCollection(...); })`。
- **`syncMetadata` 选项已移除**：元数据同步强制开启，确保字段逻辑类型、关系与乐观锁始终与物理结构一致。传入 `syncMetadata`（无论 `true` 或 `false`）都会在执行 DDL 前直接抛错；只读预览请改用 `dryRun: true`。
- **只读 Metadata Store 保护**：若操作需要写入补充元数据而当前连接配置了只读 Metadata Store，会在 DDL 执行前抛出 `CollectionMetadataStoreReadOnlyError`。
- **外部连接禁止 DDL**：在 `schemaManagement: 'external'` 的连接上执行真实 Builder DDL 时，会抛出 `SchemaManagementNotAllowedError`（错误码 `SCHEMA_MANAGEMENT_NOT_ALLOWED`）。外部库接入方式见 [接入外部数据库](external-databases.md)。

---

## 集合级配置与改表方法

在 `createCollection`、`alterCollection`、`createViewCollection` 的回调函数中，回调对象提供了集合级属性配置和改表专属操作。

### 集合属性配置

`CollectionDefinitionBuilder` 提供 5 个集合级配置方法，均可链式调用：

| 方法 | 签名 | 作用层级 | 说明 |
| --- | --- | --- | --- |
| `naming` | `naming(options: { underscored?: boolean; tablePrefix?: string })` | 命名与元数据 | 覆盖连接级默认命名规则；传 `{ tablePrefix: '' }` 可清除连接级前缀 |
| `dbSchema` | `dbSchema(schema: string)` | 物理 DDL | 指定目标数据库 Schema（如 PostgreSQL/MSSQL/Oracle）；不支持 Schema 的方言会忽略并产生 warning（非 `public` 为 `unsafe`） |
| `title` | `title(title: string)` | 补充元数据 | 设置面向应用与界面的展示标题，不修改数据库注释 |
| `description` | `description(description: string)` | 补充元数据 | 设置应用层说明文本 |
| `optimisticLock` | `optimisticLock(field: string)` | 补充元数据 | 启用递增版本乐观锁（策略固定为 `'increment'`）；仅支持普通 `table`，且指定字段必须已声明为**非空 `integer` 或 `bigInt`**，否则抛出 `CollectionResolutionError`（`COLLECTION_OPTIMISTIC_LOCK_INVALID`） |

```ts
await builder.createCollection('auditSnapshots', (collection) => {
  collection
    .naming({ tablePrefix: 'archive_' })
    .dbSchema('public')
    .title('审计快照')
    .description('按日归档的业务快照');

  collection.increments('id');
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
});
```

### 改表专属方法

`alterCollection()` 的回调对象类型为 `CollectionAlterBuilder`（继承 `CollectionDefinitionBuilder`）。在回调内调用字段方法（如 `collection.string(...)`）、关系方法、表级 `index()` / `unique()` / `foreignKey()` / `primary()` 均表示**新增**；需要修改或删除时使用以下专属方法：

| 方法 | 签名 | 行为与注意事项 |
| --- | --- | --- |
| `alterField` | `alterField(name: string, changes: FieldAlterInput)` | 修改字段类型、长度、精度、可空性、默认值、枚举成员或 `title`/`description`。若仅修改 `char` 的 `title`/`description`，或仅对 `enum` 合法扩充/重排 `values` 与改 `title`/`description` 且未超出当前列长度，会自动跳过物理 `ALTER COLUMN` |
| `dropField` | `dropField(name: string)` | 删除单个字段或关系。若删除的是不拥有物理列的关系（`hasOne`、`hasMany`、`belongsToMany` 或复用已有标量列的 `belongsTo`），**只清理元数据，不发 `DROP COLUMN`** |
| `dropFields` | `dropFields(...names: string[])` | 批量删除多个字段或关系 |
| `dropIndex` | `dropIndex(name: string)` | 按索引名删除物理索引 |
| `dropConstraint` | `dropConstraint(name: string)` | 按约束名删除主键、唯一、外键或检查约束。对于以部分唯一索引或索引形式落库的 `unique`，编译器会自动路由为 `DROP INDEX` |
| `clearOptimisticLock` | `clearOptimisticLock()` | 取消该 Collection 的乐观锁配置（将 `optimisticLock` 设为 `null`） |

#### 字段重命名与非空列升级

`CollectionBuilder` **没有独立的 `renameField` 方法**。需要重命名字段并保留历史数据时，在迁移中采用三步模式：

1. 使用 `alterCollection` 新增目标可空字段；
2. 使用迁移上下文的 `query` 把旧列数据拷贝到新列；
3. 如需非空约束，再用 `alterField` 切换为 `nullable: false`，最后调用 `dropField` 删除旧字段。

---

## 字段类型

`CollectionDefinitionBuilder` 提供了 **19 种标量字段快捷方法**和统一的 `field()` 对象入口。优先按业务语义选择通用类型，避免从特定数据库的物理类型反推。

### 通用入口与不存在的快捷方法

#### `collection.field(definition)`

接受完整的 `FieldDefinition` 或 `RelationFieldDefinition` 对象，同样返回 `FieldDefinitionBuilder`，可继续链式修饰：

```ts
collection
  .field({ name: 'score', type: 'decimal', precision: 8, scale: 2 })
  .notNull()
  .defaultTo(0);
```

#### 不存在的快捷方法（避免按其他 ORM 猜测）

| 不存在的写法 | NocoBase 3 正确写法 |
| --- | --- |
| `collection.timestamp()` | 时刻用 `datetimeTz()`，本地日历日期时间用 `datetime()` |
| `collection.timestamps()` | 显式声明 `createdAt`、`updatedAt` 字段 |
| `collection.bigIncrements()` | 使用 `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | 使用 `collection.blob()` |
| `collection.jsonb()` | 使用 `collection.json()`；仅绑定 PostgreSQL 时用 `collection.native('col', 'jsonb')` |

### 数值类型

#### `increments(name)`

```ts
collection.increments(name: string): FieldDefinitionBuilder
```

创建自增整型主键。`name` **必填**（不会默认命名为 `id`），无 `options` 参数；内部固定设置 `primaryKey: true` 与 `autoIncrement: true`，物理列编译为整型自增主键。

```ts
collection.increments('id');
```

#### `integer(name, options?)` 与 `bigInt(name, options?)`

```ts
collection.integer(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.bigInt(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

- `integer`：32 位有符号整数，适合计数、排序或普通外键；Repository 写入要求安全整数 `number`。
- `bigInt`：64 位大整数，适合雪花 ID 或大范围主键/外键；Repository 写入支持整数字符串、安全 `number` 或原生 `bigint`。
- **大整数自增主键**：调用 `collection.bigInt('id').primary().autoIncrement()` 会编译为各库的大整数自增主键（如 PostgreSQL `bigserial`、MySQL `bigint unsigned auto_increment`、Oracle `number(20, 0) generated by default as identity`）。在 SQLite 上物理列仍为 `integer autoincrement`，Resolver 会依据元数据保留逻辑 `bigInt`。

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

精确十进制小数，**金额、税率与财务数量一律使用 `decimal`**，避免浮点误差。建议始终显式传入 `precision` 和 `scale`（省略时默认随底层驱动变化，Knex 默认 `(8, 2)`，达梦默认 `(38, 10)`）：

```ts
collection
  .decimal('amount', { precision: 12, scale: 2 })
  .notNull()
  .defaultTo(0);
```

#### `float(name, options?)` 与 `double(name, options?)`

```ts
collection.float(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.double(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

单精度与双精度近似浮点数，仅用于允许近似误差的科学度量、坐标或权重值，不要用于金额或精确等值主键。

### 文本与枚举类型

#### `string(name, options?)`

```ts
collection.string(
  name: string,
  options?: Partial<FieldDefinition> & { length?: number },
): FieldDefinitionBuilder
```

变长短字符串，省略 `length` 时默认 `255`。编号、编码、邮箱、名称等建议显式指定业务上限 `length`：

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

定长字符串，**`length` 为必填正整数**。

```ts
collection.char('countryCode', { length: 2 }).notNull().defaultTo('CN');
```

关键约束与跨库注意项：

- 默认值必须为不含 NUL 且字符数不超过 `length` 的合法字符串（不能包含孤立 UTF-16 代理项）。
- PostgreSQL、Oracle、SQL Server 读取时可能保留尾部空格填充，MySQL 通常会去掉尾部空格；SQLite 无原生定长填充与截断，由 Repository 在读写时校验最大长度。
- Oracle 中空字符串可能存为 SQL `NULL`，跨库需要区分尾部空格的场景请改用 `string()`。

#### `text(name, options?)`

```ts
collection.text(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

长文本正文（如说明、富文本、Markdown 内容）。

- MySQL / MariaDB 对 `TEXT` 列设置标量默认值时，驱动会自动编译为 MySQL 8.0.13+ / MariaDB 10.2.1+ 支持的表达式默认值 `DEFAULT ('...')`。
- OceanBase 不支持为 `TEXT` 列设置默认值，跨 OceanBase 时建议避免在 `text()` 上调用 `defaultTo()`。

#### `enum(name, options)`

```ts
collection.enum(
  name: string,
  options: Partial<FieldDefinition> & { values: readonly string[]; length?: number },
): FieldDefinitionBuilder
```

声明具有固定字符串成员域的逻辑枚举字段，物理上以跨库字符串列存储，由元数据持久化 `type: 'enum'` 与 `values`，并在 Repository 读写和筛选时按精确字面量严格校验（区分大小写与尾部空格）：

```ts
collection
  .enum('status', {
    values: ['draft', 'published', 'archived'],
    length: 32,
  })
  .notNull()
  .defaultTo('draft');
```

V1 `enum` 强制规则：

- **成员限制**：`values` 必须包含 `1` 至 `256` 个互不重复的非空字符串，每个成员长度不超过 `255` 个 UTF-16 单元，不含 NUL 或孤立代理项。
- **长度与默认值**：可选 `length` 范围为 `1..255`（省略时默认 `255`），必须容纳所有成员；`defaultTo()` 的值必须是 `values` 中的合法成员（可空列也允许 `null`）。不支持 `db.nativeType` 覆盖。
- **V1 禁止用途**：不能作为主键（`primary`）、唯一约束列（`unique`）、自增列（`autoIncrement`）或关系连接键（`sourceKey`/`targetKey`/`foreignKey`），也不支持在 Repository 中直接按枚举列排序、模糊匹配或 `min`/`max`（支持精确等值、`groupBy` 和 `count`）。
- **成员演进规则**：通过 `alterField` 更新 `values` 时，**只允许新增成员或调整成员顺序**，不允许直接删除或重命名已有成员；若新增成员超过当前列 `length`，需同时显式扩宽 `length`；普通 `alterField` 不允许在 `enum` 与其他类型间直接互转，需显式编写数据迁移。

### 布尔与日期时间类型

#### `boolean(name, options?)`

```ts
collection.boolean(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

布尔值字段，建议配合 `.notNull().defaultTo(false)`。Repository 严格接收 JavaScript `true` / `false`（可空列接受 `null`），不会把 `1`/`0`/`'true'` 自动隐式转换。

#### `date`、`time`、`datetime` 与 `datetimeTz`

```ts
collection.date(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.time(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.datetime(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
collection.datetimeTz(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

四类时间字段语义严格区分，Builder 创建的时间列统一使用 **毫秒精度（`fractionalSecondsPrecision = 3`）**：

| 类型 | 业务语义 | 规范返回格式 | 典型用途 |
| --- | --- | --- | --- |
| `date` | 纯日历日期（无时间、无时区） | `YYYY-MM-DD` | 生日、账单日、发货日期 |
| `time` | 纯当日时间（无日期、无时区） | `HH:mm:ss.SSS` | 营业时间、班次开始时间 |
| `datetime` | 本地日历日期时间（无时区） | `YYYY-MM-DDTHH:mm:ss.SSS` | 预约时间、活动本地开场时间 |
| `datetimeTz` | 精确时刻（统一归一化到 UTC） | `YYYY-MM-DDTHH:mm:ss.SSSZ` | `createdAt`、`paidAt`、日志事件时间 |

跨库关键边界：

- **Oracle 限制**：Oracle 不允许 `TIMESTAMP WITH TIME ZONE` 列作为主键或唯一约束列，在 `createCollection` 中对 `datetimeTz` 设主键或唯一约束会在执行 DDL 前直接抛错。
- **关系连接键限制**：V1 Repository 不允许把四类时间字段作为关系的 `sourceKey`、`targetKey` 或关联 `foreignKey`。
- **年份范围**：V1 接受年份 `1000–9999`，不接受闰秒或超过 3 位小数秒。

### JSON、二进制、UUID 与原生类型

#### `json(name, options?)`

```ts
collection.json(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

结构化 JSON 文档字段，适合非关系型的扩展属性与配置快照，不要用 JSON 模拟多表关系。

- 跨库默认值：支持传入对象或数组作为 `defaultTo({ theme: 'light' })`，解析时会自动解码回 JSON 值（原始 SQL 默认表达式保留在 `field.db.defaultExpression`）。**OceanBase 不支持 JSON 列默认值**，会在编译时跳过默认值并发出警告。
- Oracle 改表说明：新建 `json` 列时会生成 `VARCHAR2(4000) CHECK (col IS JSON)`；修改该列时驱动会自动省略重复的 `IS JSON` 检查以避免 `ORA-40664`，原有检查约束仍保留。

#### `blob(name, options?)`

```ts
collection.blob(
  name: string,
  options?: Partial<FieldDefinition> & { length?: number },
): FieldDefinitionBuilder
```

小型二进制数据（对应底层 `binary` 列）。图片、附件、导出包等大文件请使用 [文件存储](../server/file-storage.md)，不要直接存入数据库。

#### `uuid(name, options?)`

```ts
collection.uuid(name: string, options?: Partial<FieldDefinition>): FieldDefinitionBuilder
```

UUID 标识符字段，常用于分布式主键或外部幂等标识：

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

直接声明目标数据库的原生 SQL 类型，仅在目标方言固定且通用类型无法表达时使用：

```ts
// 仅在 PostgreSQL 下使用
collection.native('clientIp', 'inet').nullable();
collection.native('payload', 'jsonb').notNull();
```

在不支持 `nativeTypes` 能力的方言（如 SQLite）上，`native()` 会触发 `UNSUPPORTED_NATIVE_TYPE` 警告，并自动降级为 `options.type`（未指定时降级为 `text`）；开启 `strict: true` 时会阻止执行。

### 跨数据库物理类型对照表

下表列出 Builder 在 5 个开源方言与 3 个商业方言中实际编译出的物理列类型（KingbaseES 与 PostgreSQL 对齐，OceanBase 与 MySQL 对齐）：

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

---

## 字段链式修饰符

每个标量字段入口方法都返回 `FieldDefinitionBuilder`，支持以下 13 个链式修饰符：

### 主键、自增与无符号

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `primary` | `primary(options?: { name?: string; deferrable?: Deferrable; db?: DialectOptions })` | 声明单列主键并同时注册表级主键约束；复合主键请改用表级 `collection.primary([...])` |
| `autoIncrement` | `autoIncrement()` | 标记该列为自增列；配合 `bigInt('id').primary().autoIncrement()` 生成大整数自增主键 |
| `unsigned` | `unsigned()` | 标记无符号数值列。跨 MySQL / OceanBase 时，引用 `increments()` 主键（默认 `int unsigned`）的整型外键列务必加上 `.unsigned()`，否则建外键会报类型不兼容 |

### 空值与默认值

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `notNull` | `notNull()` | 设为 `NOT NULL`（`nullable: false`）。给已有数据的表加非空列时，应先加可空列、回填数据再改非空 |
| `nullable` | `nullable()` | 显式允许 `NULL`（`nullable: true`） |
| `defaultTo` | `defaultTo(value: unknown)` | 设置数据库物理默认值（支持标量值；`json()` 支持对象/数组；达梦会将布尔默认值自动规范为 `1`/`0`） |

### 唯一、索引与纯物理外键

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `unique` | `unique(options?: Omit<UniqueConstraintDefinition, 'type' \| 'fields'>)` | 标记该列唯一并注册同名约束，支持 `name`、`mode`、`deferrable`、`indexType`、`predicate` 等完整选项 |
| `index` | `index(options?: Omit<IndexDefinition, 'fields'>)` | 为单列创建查询索引，支持 `name`、`type`、`predicate`、`order`、`db` |
| `references` | `references(ref: { collection: string; field?: string; fields?: string[] })` | **仅创建数据库物理外键约束，不生成 Collection 关系元数据**。必须显式传 `field` 或 `fields`；在关系字段（`RelationFieldBuilder`）上调用会直接抛错 |

```ts
// 仅需物理外键、不需要 Repository include 关系时使用 references()
collection
  .integer('tenantId')
  .unsigned()
  .notNull()
  .references({ collection: 'tenants', field: 'id' });
```

### 元数据与数据库选项

| 方法 | 签名 | 作用层级 | 说明 |
| --- | --- | --- | --- |
| `title` | `title(title: string)` | 补充元数据 | 应用层字段展示标题，不写数据库注释 |
| `description` | `description(description: string)` | 补充元数据 | 应用层字段说明 |
| `dbComment` | `dbComment(comment: string)` | 物理 DDL | 写入数据库列注释（等价于 `db({ comment })`）；不支持注释的方言（如 SQLite）会跳过并产生 `UNSUPPORTED_COMMENT` 警告 |
| `db` | `db(options: DbOptions)` | 物理 DDL | 合并写入 `{ schema?, comment?, nativeType?, [dialect]: unknown }` 方言扩展选项 |

```ts
collection
  .string('orderNo', { length: 64 })
  .notNull()
  .unique({ name: 'uk_orders_order_no' })
  .title('订单编号')
  .description('全局唯一业务单号')
  .dbComment('Unique order number');
```

---

## 表级约束与索引

数据完整性用**约束**（`primary`、`unique`、`foreignKey`），查询性能用**索引**（`index`）。生产迁移中的关键约束与索引建议显式传入 `name`，便于后续回滚、删除与审计。

### 主键约束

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

用于定义单列或复合主键：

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

`deferrable` 选项映射规则：`true` → `'deferred'`，`false` → `'not deferrable'`，或直接传 `'immediate'` / `'deferred'`。不支持延迟约束的方言会降级为普通约束并产生 `UNSUPPORTED_DEFERRABLE_CONSTRAINT` 警告。

### 唯一约束与部分唯一索引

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

| 选项 | 说明 |
| --- | --- |
| `name` | 约束或唯一索引名称；省略时由命名策略自动推导 |
| `mode` | `'constraint'` 强制以表级唯一约束创建；`'auto'` / `'index'` 由底层适配器决定 |
| `deferrable` | 是否延迟检查（仅 PostgreSQL / KingbaseES / Oracle 支持） |
| `indexType` | 存储引擎索引类型（传递给底层 `storageEngineIndexType`） |
| `predicate` | 部分唯一索引的过滤条件（逻辑字段名 + 运算符表达式）。仅在 `partialIndexes: true` 的方言（SQLite、PostgreSQL、KingbaseES、SQL Server）上生效；不支持的方言（如 MySQL、Oracle）会跳过整个约束并发出 `UNSUPPORTED_PARTIAL_UNIQUE_CONSTRAINT`（`severity: 'unsafe'`）警告 |

示例（标准联合唯一 + 部分唯一索引）：

```ts
// 联合唯一约束
collection.unique(['orderId', 'lineNo'], {
  name: 'uk_order_items_order_line',
});

// 部分唯一索引：仅对未删除记录保证 email 唯一（需 partialIndexes 能力）
collection.unique(['email'], {
  name: 'uk_users_active_email',
  predicate: { deletedAt: { $is: null } },
});
```

`predicate` 支持的过滤运算符与结构化视图一致：直接等值 `{ status: 'active' }`，以及 `$eq`、`$ne`、`$gt`、`$gte`、`$lt`、`$lte`、`$notNull`、`$is`（传 `null` 编译为 `IS NULL`）。

### 物理外键约束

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

注意事项：

- `references.fields` **必填**，且字段数量必须与本地 `fields` 严格一致，否则编译阶段立即抛错。
- 所有集合名和字段名都写逻辑名，编译器会按目标 Collection 的有效命名解析物理表名与列名。
- **跨方言引用动作差异**：
  - **Oracle**：不支持外键 `ON UPDATE`（配置会被静默忽略）；`ON DELETE` 仅输出 `'cascade'` 与 `'set null'`。
  - **SQL Server 与达梦**：不支持 `RESTRICT` 关键字，驱动自动将 `'restrict'` 映射为 `'NO ACTION'`。
  - **MySQL / OceanBase**：外键列与被引用主键列的整数宽度和 `unsigned` 属性必须一致。

### 检查约束与当前边界

`CheckConstraintDefinition`（`{ type: 'check', name?, expression, db? }`）可通过 Object DSL 或 `builder.addConstraint()` 声明，但 **当前 `KnexSchemaAdapter` 尚未将其编译为 SQL**：

- 执行时会生成 `UNSUPPORTED_CHECK_CONSTRAINT`（`fallback: 'skip'`、`severity: 'unsafe'`）警告并跳过该约束；
- 开启 `strict: true` 时会阻断执行。

业务值域校验优先放在应用服务、Zod Schema 或 `enum()` 字段中；如确实需要数据库级 `CHECK` 约束，请在明确目标方言的迁移中通过原生 SQL 谨慎添加。

### 查询索引与部分索引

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
// 联合索引
collection.index(['status', 'createdAt'], {
  name: 'idx_orders_status_created_at',
});

// 部分索引（仅索引未完成订单）
collection.index(['createdAt'], {
  name: 'idx_orders_open_created_at',
  predicate: { status: { $ne: 'closed' } },
});
```

索引编译与去重规则：

- **部分索引降级**：与部分唯一约束不同，普通 `index` 的 `predicate` 在不支持 `partialIndexes` 的方言（如 MySQL、Oracle）上会**降级为全表普通索引**并发出 `UNSUPPORTED_PARTIAL_INDEX`（`severity: 'warning'`）。
- **自动去重与冲突检测**：编译器会先保留同表主键与唯一约束的名称；如果同一名称的索引定义完全相同，会自动去重（防止与 PostgreSQL 自动为约束建同名索引冲突）；如果同名但列、表达式或谓词不同，会直接抛出名称冲突错误。

---

## 关系字段

关系字段向补充元数据注册 Collection 间的业务关联，供 [Repository 读写](repositories.md) 的关联查询（`include`）、关联过滤和嵌套关联写入使用。**所有关系键均无默认值，不会从字段名或主键自动推断**，必须全部显式声明。

### 四种关系行为与必填键矩阵

| 关系类型 | 必填键（均为逻辑名） | 是否创建本地列 | 默认建索引 | 默认建物理外键 | 写元数据 |
| --- | --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey`、`targetKey` | 若未先声明同名标量列则创建 | 是（传 `.index(false)` 或 `{ index: false }` 可关闭） | 否（需显式 `.constraints(true)`） | 是 |
| `hasOne` | `sourceKey`、`foreignKey` | 否 | 否 | 否 | 是 |
| `hasMany` | `sourceKey`、`foreignKey` | 否 | 否 | 否 | 是 |
| `belongsToMany` | `sourceKey`、`targetKey`、`through`、`foreignKey`、`otherKey` | 否 | 否 | 否 | 是 |

各键所属的逻辑作用域：

| 参数 | 所在 Collection |
| --- | --- |
| `target` | 目标 Collection 逻辑名 |
| `through` | 多对多中间表 Collection 逻辑名 |
| `belongsTo.foreignKey` | **当前** Collection 上的本地外键字段 |
| `hasOne.foreignKey` / `hasMany.foreignKey` | **目标** Collection 上指回当前 Collection 的字段 |
| `belongsToMany.foreignKey` | **中间表** Collection 上指向源 Collection 的字段 |
| `belongsToMany.otherKey` | **中间表** Collection 上指向目标 Collection 的字段 |
| `sourceKey` | 当前（源）Collection 上的匹配字段 |
| `targetKey` | 目标 Collection 上的匹配字段 |

### belongsTo

**推荐做法：先显式声明标量外键列，再用 `belongsTo` 绑定该列**，以便完整掌控列类型、长度、非空、默认值和 `unsigned`：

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

如果不提前声明标量列、希望由 `belongsTo` 自动创建本地外键列，**必须显式调用 `.foreignKeyType(...)`**（不再默认 `bigInt`），默认可空：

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

### hasOne 与 hasMany

`hasOne` 和 `hasMany` 是反向关系，只写关系元数据，不在当前表上建列或建约束；`foreignKey` 指的是**目标表**上的逻辑字段名：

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

`belongsToMany` 不会自动创建中间表。应先显式创建中间表 Collection（建议对关联键组合建立唯一约束），再声明多对多关系：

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

### 关系链式方法参考与校验规则

`RelationFieldBuilder` 专属链式方法：

| 方法 | 签名 | 适用关系 | 说明 |
| --- | --- | --- | --- |
| `target` | `target(target: string)` | 全部 | 设置或覆盖目标 Collection 逻辑名 |
| `sourceKey` | `sourceKey(key: string)` | `hasOne`、`hasMany`、`belongsToMany` | 源 Collection 逻辑键 |
| `targetKey` | `targetKey(key: string)` | `belongsTo`、`belongsToMany` | 目标 Collection 逻辑键 |
| `foreignKey` | `foreignKey(key: string)` | 全部 | 见上方作用域表 |
| `foreignKeyType` | `foreignKeyType(type: FieldType)` | `belongsTo` | 自动建本地外键列时必填的标量类型 |
| `otherKey` | `otherKey(key: string)` | `belongsToMany` | 中间表指向目标 Collection 的字段 |
| `through` | `through(collection: string)` | `belongsToMany` | 中间表 Collection 逻辑名 |
| `constraints` | `constraints(value = true)` | `belongsTo` | 设为 `true` 时生成物理外键约束 |
| `onDelete` / `onUpdate` | `onDelete(action)` / `onUpdate(action)` | `belongsTo`（配合 `constraints(true)`） | 物理外键级联动作 |

同时继承 `notNull()`、`nullable()`、`defaultTo()`、`unsigned()`、`index()`、`unique()`、`title()`、`description()`、`dbComment()`、`db()`（用于 `belongsTo` 自动建列或补充元数据）。注意：在关系字段上调用 `references()` 会直接抛错。

**关系键类型校验（`connection.collections.validateRelations()`）**：

- 连接两端键必须归属同一类型族：数值族（`increments`、`integer`、`bigInt`、`float`、`double`、`decimal`）与字符串族（`string`、`char`、`text`、`uuid`）；`native` 类型跳过家族检查。
- V1 禁止将 `enum` 或时间字段（`date`、`time`、`datetime`、`datetimeTz`）用作关系连接键。

---

## 视图与物化视图

`CollectionBuilder` 支持把数据库视图和物化视图映射为可解析的 Collection（`kind` 分别为 `'view'` 和 `'materializedView'`）。

### 创建与替换普通视图

```ts
builder.createViewCollection(name: string, input: ViewCollectionInput, options?: BuilderExecOptions): Promise<BuilderResult>
builder.replaceViewCollection(name: string, input: ViewCollectionInput, options?: BuilderExecOptions): Promise<BuilderResult>
```

示例：

```ts
await builder.createViewCollection('paidOrders', (view) => {
  view.title('已支付订单');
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

// 更新视图定义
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

### 结构化查询与原始 SQL

`ViewCollectionDefinitionBuilder` 继承 `CollectionDefinitionBuilder`，额外提供 3 个视图专属方法：

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `as` | `as(query: QueryViewDefinition \| ((q: ViewQueryBuilder) => ViewQueryBuilder))` | **推荐**。按源 Collection 的有效命名将逻辑表名与字段名编译为物理名称 |
| `asRaw` | `asRaw(sql: string, bindings?: unknown[])` | 传入方言原生 SQL 与绑定参数。仅在结构化 DSL 无法表达（如多表 Join、窗口函数）且目标方言确定时使用 |
| `refresh` | `refresh(options: { strategy?: 'manual' \| 'scheduled' })` | 声明物化视图刷新策略元数据 |

`ViewQueryBuilder` 当前刻意保持精简，仅支持单源查询的三个方法：

- `from(collection)`：源 Collection 逻辑名；
- `select(...fields)`：要投影的源逻辑字段名；
- `where(field, operator, value)`：支持 `'='`、`'!='`、`'<>'`、`'>'`、`'>='`、`'<'`、`'<='`（若直接传 `QueryViewDefinition` 对象形式的 `filter`，还可使用 `$notNull` 与 `{ $is: null }`）。

使用原始 SQL 视图示例：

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

### 创建与刷新物化视图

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

// 刷新物化视图（PostgreSQL/KingbaseES 具备唯一索引时可开启 concurrently: true）
await builder.refreshMaterializedViewCollection('dailySales', {
  concurrently: true,
});
```

### 视图操作限制

- **物化视图方言支持**：仅 PostgreSQL、人大金仓 KingbaseES 和 Oracle 声明支持 `materializedViews` 与 `refreshMaterializedViews`。SQLite、MySQL、SQL Server、达梦、OceanBase 会跳过并产生 `UNSUPPORTED_MATERIALIZED_VIEW` / `UNSUPPORTED_REFRESH_MATERIALIZED_VIEW`（`severity: 'unsafe'`）警告。
- **不支持重命名**：`renameCollection()` 对视图或物化视图会直接抛出 `COLLECTION_RENAME_UNSUPPORTED_KIND`。
- **Raw View 影响其他表重命名**：只要库中存在任意 `asRaw` 视图，因无法可靠分析 SQL 依赖，`renameCollection()` 会保守拒绝重命名其他表。
- **删除视图**：`CollectionBuilder` 当前没有独立的 `dropViewCollection()`，而 `dropCollection()` 编译为 `DROP TABLE`。如需在迁移中删除视图或物化视图，请使用迁移上下文的底层客户端在明确目标方言后执行 `DROP VIEW` / `DROP MATERIALIZED VIEW`，并清理对应元数据。
- **可写性**：视图的只读或可写能力由数据库引擎与上层权限策略控制，不保存在 Collection 元数据中。

---

## 跨数据库能力矩阵与降级控制

运行时可通过 `connection.dialect` 与 `connection.capabilities` 检查当前连接的 10 项 Schema 能力标志：

```ts
const connection = database.connection('main');
console.log(connection.dialect, connection.capabilities);
```

### 8 种方言能力对照表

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

### Capability Warning 与 strict 模式

Builder 默认采用 **warning-first** 策略：规划阶段按方言能力处理不支持的特性，把详情写入 `BuilderResult.warnings`。

| 警告码 | 对应能力 | 默认回退（`fallback`） | 严重级别（`severity`） | 实际行为 |
| --- | --- | --- | --- | --- |
| `UNSUPPORTED_COMMENT` | `comments` | `skip` | `warning` | 省略物理表/列注释继续执行 |
| `UNSUPPORTED_DEFERRABLE_CONSTRAINT` | `deferrableConstraints` | `downgrade` | `warning` | 去掉延迟检查属性，创建普通约束 |
| `UNSUPPORTED_PARTIAL_INDEX` | `partialIndexes` | `downgrade` | `warning` | 去掉 `predicate`，创建全表普通索引 |
| `UNSUPPORTED_NATIVE_TYPE` | `nativeTypes` | `downgrade` | `warning` | 去掉 `nativeType`，降级为通用类型（默认 `text`） |
| `UNSUPPORTED_REPLACE_VIEW` | `replaceView` | `downgrade` | `warning` | 降级为普通 `CREATE VIEW` |
| `UNSUPPORTED_SCHEMA` | `schemas` | `ignore` | `public` 为 `warning`，其他为 `unsafe` | 忽略 `db.schema` 配置 |
| `UNSUPPORTED_PARTIAL_UNIQUE_CONSTRAINT` | `partialIndexes` | `skip` | `unsafe` | 无安全降级，跳过该唯一约束 |
| `UNSUPPORTED_FOREIGN_KEY` | `foreignKeys` | `skip` | `unsafe` | 跳过该外键约束 |
| `UNSUPPORTED_CHECK_CONSTRAINT` | `checkConstraints` | `skip` | `unsafe` | 当前 Adapter 未编译，跳过该检查约束 |
| `UNSUPPORTED_VIEW` | `views` | `skip` | `unsafe` | 跳过创建视图 |
| `UNSUPPORTED_MATERIALIZED_VIEW` | `materializedViews` | `skip` | `unsafe` | 跳过创建物化视图 |
| `UNSUPPORTED_REFRESH_MATERIALIZED_VIEW` | `refreshMaterializedViews` | `skip` | `unsafe` | 跳过刷新物化视图 |

在迁移、CI 和生产变更中，传入 `{ strict: true }` 可确保真实执行遇到任何 warning 时直接抛出 `UnsupportedCapabilityError`，阻止静默降级。若需先查看全部警告再决定是否执行，请先用 `{ dryRun: true, previewSql: true, strict: true }` 预览。

---

## 运行时读取、元数据维护与缓存命令

在服务端业务代码或工具中，根据所需层次选择连接上的三个只读/元数据句柄（均不执行 DDL）：

| 句柄 | 名称语义 | 修改物理结构 | 核心定位 |
| --- | --- | --- | --- |
| `connection.collections` | 逻辑名 | 否 | 读取物理结构与元数据融合后的完整 `CollectionDefinition`、缓存管理与健康诊断 |
| `connection.collectionMetadata` | 逻辑名 | 否 | 读写补充元数据（标题、说明、逻辑类型补充、乐观锁、关系），带乐观并发版本校验 |
| `connection.schemaInspector` | 物理名 | 否 | 直接只读探查底层数据库 Schema、表、列、约束、索引与检查完整性 |

迁移与 Seed 上下文中的受限 `connection` 刻意不暴露 `collections` 和 `collectionMetadata`，确保历史任务自包含。

### connection.collections

从容器解析 `databaseManagerToken` 后即可访问（`database.collections(name?)` 等价于 `database.connection(name?).collections`）：

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const collections = db.connection('main').collections;

const orders = await collections.get('orders');
const diagnosis = await collections.diagnose();
```

完整方法参考：

| 方法 | 返回值 | 说明 |
| --- | --- | --- |
| `get(name)` | `Promise<CollectionDefinition \| undefined>` | 按逻辑名解析完整 Collection（深拷贝）；物理表不存在返回 `undefined` |
| `getResolution(name)` | `Promise<CollectionResolutionResult \| undefined>` | 同时返回 `{ collection, inspection, warnings }`，用于检查物理探查完整性或 JSON 默认值解析警告 |
| `getPhysical(name)` | `Promise<PhysicalCollectionSchema \| undefined>` | 按逻辑名解析对应物理表的 `PhysicalCollectionSchema` |
| `list(options?)` | `Promise<CollectionSummaryPage>` | 分页列举轻量摘要（`name`、`tableName`、`schema`、`kind`、`title`、`description`），不解析完整列结构 |
| `scan(options?)` | `AsyncIterable<CollectionDefinition>` | 按 `pageSize` 迭代扫描全部完整 `CollectionDefinition` |
| `invalidate(name?)` | `void` | 清除单个或全部解析缓存，不立即查询数据库 |
| `refresh(name)` | `Promise<CollectionDefinition \| undefined>` | 立即失效并重新解析，等价于 `invalidate(name)` 加 `get(name)` |
| `validateRelations(name?)` | `Promise<void>` | 校验单个可达关系图或全库关系（目标/中间表存在性、键存在性、类型族兼容、排除 `enum`），失败抛出 `CollectionRelationValidationError` |
| `diagnose()` | `Promise<CollectionDiagnosis>` | 只读比对全库已存储的元数据记录与物理表，检出孤立元数据（`COLLECTION_TABLE_MISSING`、`orphaned: true`）以及列/类型漂移问题 |

Builder、Migration 与 Metadata Service 成功更新后会自动失效连接级缓存；仅在外部工具直接修改数据库结构后才需要手动调用 `refresh()` 或 `invalidate()`。

### connection.collectionMetadata

用于在不改动物理表结构的前提下维护补充元数据，所有写入方法均通过 `{ expectedRevision }` 支持 Compare-And-Swap 并发控制（版本不匹配抛出 `CollectionMetadataConflictError`），并自动失效受影响 Collection 的解析缓存：

| 方法 / 属性 | 说明 |
| --- | --- |
| `capabilities` | 读取底层 Store 的 `writable` 与并发能力 |
| `get(name)` | 读取存储的 `{ document, revision }` |
| `updateCollection(name, patch, options?)` | 局部更新集合级 `naming`、`title`、`description`、`optimisticLock`（字段传 `null` 表示清除） |
| `updateField(collection, field, patch, options?)` | 局部更新字段补充元数据 `type`、`values`、`title`、`description`（传 `type: null` 可恢复为物理探查类型；写入前会校验与物理列的兼容性） |
| `removeField(collection, field, options?)` | 删除指定字段或关系的补充元数据 |
| `setRelation(collection, name, relation, options?)` | 新增或替换一条关系元数据 |
| `removeRelation(collection, name, options?)` | 删除一条关系元数据 |
| `replaceDocument(document, options?)` | 校验并整份替换规范化后的 `CollectionMetadataDocument`（文档为空时自动删除记录） |
| `removeDocument(name, options?)` | 删除整个 Collection 的补充元数据文档 |

```ts
const metadata = db.connection('main').collectionMetadata;
const current = await metadata.get('orders');

await metadata.updateCollection(
  'orders',
  { title: '销售订单' },
  { expectedRevision: current?.revision ?? null },
);

// 为外部或既有整型列补充布尔语义（不执行 DDL）
await metadata.updateField('legacyFlags', 'enabled', { type: 'boolean' });
```

### connection.schemaInspector

直接按**物理表名与物理 Schema** 只读探查底层数据库结构，不读取补充元数据也不做命名转换：

| 方法 | 说明 |
| --- | --- |
| `listSchemas()` | 列出当前连接可见的物理 Schema 及默认标记 |
| `getPhysicalCollection({ tableName, schema? })` | 读取单张物理表/视图的列、主键、唯一约束、索引、外键、检查约束与 `inspection` 完整性报告 |
| `listPhysicalCollections(options?)` | 按 `schemas`、`tableNamePrefixes`、`kinds`、`limit`、`cursor` 分页列举物理对象摘要 |
| `scanPhysicalCollections(options?)` | 分页流式扫描全部物理对象完整结构 |

```ts
const inspector = db.connection('main').schemaInspector;
const physical = await inspector.getPhysicalCollection({
  schema: 'public',
  tableName: 'orders',
});

console.log(physical?.columns, physical?.inspection.aspects);
```

不同方言能探查到的结构维度不同，`physical.inspection.aspects` 会明确标出 `columns`、`primaryKey`、`uniqueConstraints`、`indexes`、`foreignKeys`、`checkConstraints`、`comments`、`viewDefinition` 各自处于 `'complete'`、`'partial'` 还是 `'unsupported'` 状态。不要把 `'unsupported'` 误判为「数据库不存在该约束」。

### collections 目录缓存与 CLI 命令

受管理连接在执行 `pnpm nocobase db apply` 变更结构后，会自动刷新 `database/<connection>/collections/` 下的缓存文件（`collection.json`、`metadata.json`、`schema.json` 及连接清单）。这些文件属于生成产物，不要手动编辑。

常用检查与诊断命令：

```bash
# 校验本地 collections 缓存是否与当前数据库一致
pnpm nocobase collections generate --connection main --check

# 重新生成本地 collections 缓存
pnpm nocobase collections generate --connection main

# 诊断 Collection 解析、命名冲突、孤立元数据与关系定义问题
pnpm nocobase collections doctor --connection main
```

## 下一步

- [数据库迁移](migrations.md)：将 Collection 建表、改表与数据回填组织成可追溯的迁移任务
- [Repository 读写](repositories.md)：基于已定义的 Collection、枚举、时间与关系执行业务 CRUD 和权限过滤
- [数据库连接与方言](connections-and-dialects.md)：配置 8 种数据库驱动、连接参数与版本兼容要求
- [接入外部数据库](external-databases.md)：为已有外部数据库配置命名映射与手写元数据
