---
title: 数据库迁移
metaDescription: NocoBase 3 数据库迁移完整指南与参考：目录布局、defineMigration 与 MigrationContext、安全改表与历史数据回填、应用配置与多连接自动执行、全套 db CLI 命令、校验和与并发锁机制、程序化 Migrator API 及隔离测试。
---

在 NocoBase 3 中，**Migration（数据库迁移）** 负责维护持久化的表结构演进与升级期历史数据回填。每一次结构变更对应一份不可变的迁移文件，按名称排序执行并写入历史表。

开始前可按分工查阅关联章节：

- 字段、索引、约束、关系与视图的完整声明语法，见 [数据表与字段](collections.md)。
- 安装期默认数据与开发环境演示数据，见 [初始数据与示例数据](seeds.md)。
- 迁移内批量回填使用的跨方言查询构造器，见 [使用 Query 编写底层查询](query.md)。
- 多连接与外部只读库配置，见 [接入外部数据库](external-databases.md)。

---

## 目录约定、命名与加载规则

### 目录结构与多连接布局

应用迁移按受管理数据库连接分目录存放，默认连接为 `main`：

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # 执行迁移后自动生成的 Collection 缓存（已加入 .gitignore）
```

- **连接名约束**：目录名对应 `server/config/database.ts` 中配置的受管理连接名，只能包含字母、数字、下划线或连字符（`/^[a-zA-Z0-9_-]+$/`）。新建目录不会自动注册连接。
- **外部连接禁止迁移**：`schemaManagement: 'external'` 的连接属于外部系统维护，不支持迁移与 Seed。直接对外部连接执行迁移会抛出 `SchemaManagementNotAllowedError`；使用 `--all` 时外部连接会被标记跳过。
- **类型检查配置**：保留模板中的 `database/tsconfig.json`，确保迁移文件纳入服务端类型检查。

### 文件校验、互斥约束与全局排序

`loadMigrations()` 加载迁移目录时会执行以下强校验，任意一项不满足都会在打开事务前直接失败：

| 校验项 | 源码规则 | 常见错误 |
| --- | --- | --- |
| 默认扫描扩展名 | `.js`、`.mjs`、`.cjs`、`.ts`，自动忽略点文件（如 `.manifest.json`）与 `.d.ts` | 将辅助工具文件直接放在 `migrations/` 顶层 |
| 默认导出标记 | 必须 `export default defineMigration({...})`，加载器会校验内部 Symbol 标记 | 导出普通对象而非 `defineMigration()` 返回值 |
| 文件名与 `name` 一致 | `name` 必须为非空字符串，且与去掉扩展名后的文件名完全一致 | 重命名文件后忘记同步修改 `name` |
| 全局唯一性 | 同一连接下，应用与所有插件合并后的 `name` 不能重复 | 两个来源声明了同名的迁移文件 |
| `down` 与 `irreversible` 互斥 | 必须提供 `down(context)` **或**设置 `irreversible: true`，**两者不可同时省略，也不可同时存在** | 写了 `down()` 又加了 `irreversible: true` |
| `transaction` 取值 | 仅允许 `true`、`false`、`'auto'` 或省略 | 传入其他字符串或对象 |

**全局执行顺序**：同一连接上来自应用自身、命名连接贡献以及所有启用插件的迁移会在加载阶段合并，再按 `a.name.localeCompare(b.name)` 全局排序。**插件注册顺序不决定迁移执行顺序**，`packageName` 仅用于历史表归属、警告提示和缺源码降级判断。建议使用统一长度的时间戳前缀（如 `202612010001_<slug>`），保证跨来源排序确定。

### 不可变原则与旧目录兼容

- **已执行文件视为不可变**：一旦迁移合入主干或在共享环境执行，不要原地修改其逻辑，也不要向既有历史中间插入更早的时间戳；所有后续调整都应新增时间戳更晚的新迁移文件。
- **旧版目录布局兼容**：对于默认连接，若尚未显式配置 `directory` 或 `sources`，且磁盘仅存在旧版 `database/migrations/`，应用会自动兼容该路径。但如果**旧版 `database/migrations/` 与新版 `database/<default>/migrations/` 同时存在**，规划阶段会直接报错，要求显式配置目录或迁出旧目录。

---

## defineMigration() 与 MigrationContext

### 迁移定义选项

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  transaction: 'auto',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

`MigrationDefinition` 支持的全部字段如下：

| 选项 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | `string` | 是 | 迁移唯一标识，必须与去掉扩展名后的文件名完全一致 |
| `up` | `(ctx: MigrationContext) => Promise<void>` | 是 | 正向升级逻辑 |
| `down` | `(ctx: MigrationContext) => Promise<void>` | 与 `irreversible` 二选一 | 回退逻辑；声明了 `down` 时不得再设置 `irreversible: true` |
| `irreversible` | `boolean` | 与 `down` 二选一 | 不可逆的数据删除或结构重组时设为 `true` 并省略 `down`，回退到包含该迁移的批次时会报错阻断 |
| `transaction` | `true \| false \| 'auto'` | 否（默认 `'auto'`） | 控制该迁移是否包裹在单迁移事务中；需要运行数据库禁止放进事务的 DDL 时显式设为 `false` |
| `shouldRun` | `(ctx: MigrationContext) => boolean \| Promise<boolean>` | 否 | 仅对尚未执行的待运行迁移求值；返回 `false` 时跳过该迁移且不写入历史表 |

### MigrationContext 属性与边界

`up(context)`、`down(context)` 与 `shouldRun(context)` 收到的 `MigrationContext` 提供以下受限能力：

| 属性 | 类型 | 用途与使用边界 |
| --- | --- | --- |
| `builder` | `CollectionBuilder` | 所有建表、改表、删列、索引、约束、关系与视图变更的唯一入口 |
| `query` | `QueryAdapter` | 历史数据回填与批量转换的默认入口，按连接命名规则工作，不耦合未来 Collection 元数据 |
| `repository(name)` | `(collection: string) => Repository` | 绑定当前迁移连接的 Repository，写入**不触发** `onRepositoryMutation` 事件；仅在 `query` 无法胜任时在 `up()` 中谨慎使用，不在 `down()` 中依赖 |
| `connection` | `MigrationConnection` | 受限连接对象，包含 `name`、`driver`、`dialect`、`capabilities`、`client()` 与 `notifySchemaChange()`；不暴露 `collections` 与 `collectionMetadata` |
| `config` | `DatabaseTaskConfig` | 只读应用配置快照（仅提供 `config.get(key)`，遵循点分路径语义） |
| `container` | `ServiceResolver` | 受限服务解析器。应用态**仅允许解析白名单内的两个 Token**，其余服务一律拒绝 |
| `parameters` | `Readonly<Record<string, string>> \| undefined` | 迁移源声明的不可变目标参数（参与历史身份哈希） |
| `configuration` | `readonly Readonly<Record<string, unknown>>[] \| undefined` | 迁移源声明的运行时适用性配置（不参与历史身份） |

**应用级 `container` 双 Token 白名单**：应用层在执行迁移和 Seed 时会用 `createTaskServiceResolver` 包装服务容器，**只放行两个基础设施 Token**：

- `idGeneratorToken`（来自 `@nocobase/app-server/id-generator`）：在数据回填中生成分布式主键。
- `secretsServiceToken`（来自 `@nocobase/app-server/secrets`）：在字段迁移或表搬迁时重新封装带有旧位置附加数据的密文。

在迁移中调用 `container.resolve(databaseManagerToken)` 或解析任何业务服务都会直接抛出 `Service "..." is not allowed in migrations or seeds.`，防止迁移绕过当前事务连接或依赖尚未完成启动的业务服务。

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612020001_backfill_external_ids',
  async up({ container, query }) {
    const ids = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('externalId', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ externalId: String(ids.next()) })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### 事务隔离、Schema 缓存刷新与 shouldRun() 语义

**单迁移独立事务与缓存隔离**：

- **每条迁移独占一个事务**：无论是 `transaction: 'auto'`（默认）还是 `transaction: true`，引擎都会为**每一条**迁移单独开启 `connection.transaction(..., { collectionCache: 'isolated' })`，并把 `up()` 与 `__nocobase_migrations` 插入（或 `down()` 与历史删除）放在同一个事务里。同一批次有多条迁移时，若第 2 条失败，第 1 条已经提交的历史与结构变更保持生效，下次运行从第 2 条继续。
- **失败后的缓存失效**：事务回滚并释放连接池后，引擎会额外触发一次 `connection.notifySchemaChange()`，确保后续读到的 Collection 元数据与物理 Schema 不会残留半截状态。
- **`transaction: false` 的风险**：跳过 `connection.transaction()`，仅通过 `connection.notifySchemaChange()` 包裹执行。如果中途报错，前面已提交的 DDL/DML 不会自动回滚，也不会写入历史表，后续重跑会再次执行该文件，因此必须保证每一步幂等。

**`shouldRun(context)` 的精确行为**：

- **求值时机**：仅针对尚未记录在历史表中的待执行迁移，在**已持有迁移锁、尚未开启 `up` 事务前**调用。
- **返回值校验**：必须返回严格 `boolean`，返回非布尔值会直接抛错中止。
- **只读约束**：`shouldRun()` 应仅做只读判断（检查配置、表存在性、环境条件等），不要写入业务数据或修改表结构。
- **跳过语义**：返回 `false` 时，该迁移计入 `result.skipped`，**不写入 `__nocobase_migrations`，也不递增 `batch`**，下次运行迁移时会重新求值。
- **两个不求值场景**：`--dry-run` 仅对比源码与历史表，**不会执行 `shouldRun()`**（因此返回 `false` 的迁移在 `--dry-run` 列表中仍会显示为待执行）；`rollback()` 也**忽略 `shouldRun()`**，直接按历史记录执行 `down()`。

---

## 常见结构演进与数据回填模式

### 建表与增删改列

新增表后，后续迭代新增可空字段或索引时通过新迁移调用 `builder.alterCollection()` 或单点快捷方法（如 `builder.dropField()`、`builder.addIndex()`）：

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### 新增非空列与历史数据回填

向已有数据的表新增必填列（`notNull()`）时，切勿在表内已有存量行的情况下直接添加无默认值的非空列；也**不要**在回填后再重复调用 `collection.string(...)`（那会再次生成 `ADD COLUMN` 并触发重复列错误）。

标准三步模式是：**先新增可空列，再用 `query` 回填历史行，最后调用 `alterField` 收紧为非空并设置默认值**：

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. 先以可空列方式添加字段
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. 为历史记录回填默认值
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. 用 alterField 切换为非空并补充默认值（不要再次调用 collection.string）
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

**字段重命名迁移**：`CollectionBuilder` 没有独立的 `renameField` 方法。重命名列并保留历史数据时，同样遵循「新增目标可空列，分批读取旧列并写入新列，按需用 `alterField` 切为非空，最后 `dropField` 删除旧列」的流程（若要更新全表且不加 `where`，需在 `query.updateTable()` 上显式链式调用 `.allowAllRows()`）。涉及无法还原的数据合并或删列时，直接设置 `irreversible: true` 并省略 `down()`。

### query 与 repository() 的选择边界

| 维度 | `query`（默认推荐） | `repository(name)`（按需使用） |
| --- | --- | --- |
| 耦合风险 | 仅依赖连接级命名策略（`underscored`、`tablePrefix`），不依赖未来的 Collection 元数据，迁移长期自包含 | 按运行时的 Collection 定义解析字段与关系；未来表结构演进可能与旧迁移预期不一致 |
| 适用场景 | 绝大多数历史数据回填、状态值转换、批量清理、跨表集合更新 | 跨方言值编解码（如 `json`、`boolean`、日期时间）、Collection 级局部命名覆盖、关联关系写入 |
| `down()` 中使用 | 允许 | **不建议**：回退时当前 Collection 定义往往已经与历史状态偏离 |
| Repository 事件 | 不触发 `onRepositoryMutation` | **同样不触发** `onRepositoryMutation`（内部通过 `unobservedRepository` 静默包装） |

迁移运行在应用安装或升级阶段，此时业务监听器依赖的服务可能尚未启动，因此迁移中无论用 `query` 还是 `repository()` 都不会派发 [数据变更事件](events.md)。如果必须使用 `repository()`，建议在注释中写明为什么 `query` 无法表达该写入。

### 非事务 DDL 与幂等写法

部分数据库引擎对事务内 DDL 有严格限制：

- **PostgreSQL 禁止放进事务的语句**：例如 `CREATE INDEX CONCURRENTLY`、`ALTER TYPE ... ADD VALUE` 等，必须声明 `transaction: false`。
- **MySQL 与 Oracle 的隐式提交**：这两类方言执行大多数 DDL 语句时会隐式提交当前事务，即使 `transaction` 为 `'auto'` 或 `true`，DDL 失败后的前序 DDL 也无法回滚。

编写 `transaction: false` 或包含多步 DDL 的迁移时，先用 `builder.getCollection()` 探查当前状态再执行，保证中断后重跑安全：

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

---

## 应用配置与启动自动执行

### `connections.<name>.migrations` 完整配置项

迁移配置按连接声明在 `server/config/database.ts` 或 `config.yml` 的 `database.connections.<name>.migrations` 下。顶层的 `database.migrations` 已标注 `@deprecated`（仅作用于默认连接且会在过渡期保留，不要在新项目中继续使用，也不要与连接级 `directory`/`sources` 冲突配置）。

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        autoRun: false # 生产发布前若改由独立流水线执行 db apply，可关闭启动自动执行
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        autoRun: true # 非默认受管理连接默认 false，按需开启启动自动执行
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

`AppDatabaseMigrationConfig` 支持的全部配置项如下：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `directory` | `string` | `database/<connection>/migrations` | 迁移目录路径（相对路径按应用根目录解析）；与 `sources` 互斥 |
| `sources` | `readonly MigrationSource[]` | 未设置 | 显式声明多个应用迁移源；与 `directory` 互斥 |
| `packageName` | `string` | 应用 `package.json` 的 `name` | 记录在历史表 `package_name` 列中的应用标识 |
| `autoRun` | `boolean` | 默认连接 `true`，其余连接 `false` | 控制应用启动时 `DatabaseProvider.boot()` 是否自动执行该连接的迁移 |
| `tableName` | `string` | `'__nocobase_migrations'` | 自定义迁移历史表名 |
| `lockTableName` | `string` | `'__nocobase_migration_lock'` | 自定义迁移并发锁表名 |
| `extensions` | `readonly string[]` | `['.js', '.mjs', '.cjs', '.ts']` | 允许加载的文件扩展名列表 |
| `onChecksumMismatch` | `'warn' \| 'error'` | `'warn'` | 已执行迁移源码校验和发生变化时的处理策略 |
| `onMissingSource` | `'warn' \| 'error'` | `'warn'` | 参与包中已执行迁移缺少源码文件时的处理策略（不含降级拦截，见后文） |

> 显式配置了 `directory` 或 `sources` 时，如果目标目录在磁盘上不存在：当历史表中该包尚无任何执行记录时，系统将其视为配置错误并在接触数据库前直接报错；若历史表已有该包的执行记录，则交由 `onMissingSource` 策略处理。

### 启动执行顺序、多连接与插件贡献合并

应用启动时，`DatabaseProvider.boot()` 会按确定顺序规划并执行受管理任务：

1. **连接顺序**：默认连接（`database.default`，未设时取 `connections` 第一个键）排在最前，其余受管理连接按连接名字母序依次执行。
2. **连接内顺序**：每个连接严格先执行全部待运行迁移，再执行待运行 Seed。
3. **来源合并**：规划器会自动把应用自身迁移源、插件通过标准机制贡献的迁移源合并进同一份任务计划（插件默认归属默认连接，也可以显式绑定到应用已配置的命名受管理连接），不会因覆盖 `config.yml` 而静默丢弃插件迁移。
4. **告警输出**：自动启动阶段没有交互终端，所有被 `'warn'` 策略放行的校验和漂移与缺源码警告都会写入 `database` 子 Logger（`loggingToken`）。

对于单实例开发或小型部署，保持默认连接 `autoRun: true` 即可开箱即用；对于生产环境的多副本发布或需要灰度审批的变更，建议在 `config.yml` 中把 `autoRun` 设为 `false`，在部署流水线的发布前置阶段显式执行 `pnpm nocobase db apply --dry-run` 与 `pnpm nocobase db apply`。

### 开发态 collections 缓存刷新与生产 dist 行为

执行迁移改变表结构后，NocoBase 会按运行模式决定是否刷新 gitignore 忽略的 `database/<connection>/collections/` 缓存目录：

- **开发态（`pnpm dev` 与源码目录 CLI）**：`nocobase dev` 会为当前应用进程注入 `NOCOBASE_COLLECTIONS_REFRESH=<应用根目录>`，启动自动迁移改变表结构后自动刷新对应连接的 `collections/` 缓存；在源码目录运行 `db apply`、`db rollback`、`db redo`、`db reset` 时默认开启 `--collections`，也可传 `--no-collections` 跳过，或事后执行 `pnpm nocobase collections generate --connection main` 重建。
- **生产部署态（构建产物 `dist/`）**：无论是否传 `--collections`，在部署产物目录下**永远不会写出 `collections/` 缓存文件**，避免污染只读或版本化发布目录。

---

## CLI 运维命令参考

### 命令总览与参数矩阵

以下命令均在应用根目录执行，支持统一的 `--json` 机器可读输出；当命令未产生任何实际变更时，CLI 会将状态标记为 `success-noop`。

| 命令 | 作用 | 支持参数 |
| --- | --- | --- |
| `pnpm nocobase db apply` | 按启动同序执行待运行的迁移与必需 Seed；执行前先校验所有已配置连接的生产驱动依赖 | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--json` |
| `pnpm nocobase db rollback` | 回退**最近一个批次（batch）** 的全部迁移，按逆序执行 `down()` 并删除对应历史记录 | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db redo` | 先回退最近一个迁移批次，再重新执行待运行迁移与 Seed | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db repair` | 按当前源码重写已漂移的迁移与 Seed 历史校验和，**不执行任何迁移代码也不修改表结构** | `--connection <name>`、`--all`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db reset` | 删除所选受管理连接的全部托管 Schema 对象（含历史表），再从空库重跑所有迁移与 Seed | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db unlock` | 查看并释放迁移锁与 Seed 锁；默认仅释放已过期锁，`--force` 可强制释放仍在发送心跳的活跃锁 | `--connection <name>`、`--all`、`--force`、`--json` |

> 注意：`db rollback` **没有 `--steps` 参数**，固定以最近一个 `batch` 为最小回退单元；`--connection` 与 `--all` 互斥。如果只需要验证当前结构与元数据是否一致，搭配使用 `pnpm nocobase config check` 与 `pnpm nocobase collections doctor --connection main`。

常用运维命令组合：

```bash
# 1. 发布前校验配置、连接与待执行计划（不加锁、不建表、不写入）
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main --dry-run --json

# 2. 正式应用默认连接或全部受管理连接
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. 校验生成的 Collection 缓存一致性
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

### `--dry-run`、`--json` 与 CI 确认保护

- **`--dry-run` 完全只读**：`db apply`、`rollback`、`redo`、`repair`、`reset` 的 `--dry-run` 不会获取并发锁，也不会在空库上自动创建 `__nocobase_migrations` 或 `__nocobase_migration_lock` 表；在 `--json` 下返回 `dryRun: true` 与逐连接逐任务的 `plan` 数组（`action` 为 `'apply' | 'reset' | 'rollback' | 'repair' | 'skip'`）。
- **交互确认与 `--force`**：`rollback`、`redo`、`repair`、`reset` 四条变更/破坏性命令在交互终端中会列出受影响连接、迁移名称与所属包并要求确认（拒绝时返回错误码 `CANCELLED`）。在 CI 或非交互终端中未传 `--force` 会直接拒绝执行，返回错误码 `FORCE_REQUIRED`，并在 `error.details.plan` 中附带完整计划，便于自动化编排先审再放行。
- **常见 CLI 错误码**：并发持锁超时返回 `DATABASE_LOCKED`；迁移执行失败返回 `DATABASE_TASK_FAILED`（附带已完成/失败条目清单）。

### 校验和漂移处理：`db repair` 与 `db redo` 怎么选

当已执行迁移的源码文件被改动，下一次运行迁移会报告校验和漂移。应按场景二选一：

| 场景 | 推荐命令 | 实际行为 |
| --- | --- | --- |
| 仅格式化代码、修改注释、调整类型导入，**生成的表结构与数据语义完全未变** | `pnpm nocobase db repair` | 先用 `--dry-run` 确认漂移清单，再通过条件更新（CAS）把历史表 `checksum` 对齐为当前源码哈希；**不执行 `up()`/`down()`，不改任何业务表**。对缺失源码的历史记录不做删除 |
| 在**尚未合并的开发分支**里改写了最新一批迁移的建表或回填逻辑，需要让库重新按新逻辑执行 | `pnpm nocobase db redo` | 先回退最近一个批次，再重新执行迁移与待运行 Seed（已记录的 Seed 不会重跑） |
| 迁移**已经合入主干或在共享/生产环境执行**，现在需要追加结构调整 | 新增一份迁移文件 + `pnpm nocobase db apply` | 保持历史迁移不可变，通过新迁移向前演进 |

### 回退与重建的风险边界

- **`db rollback` 按批次整体回退**：历史表以 `batch` 为单位记录一次 `apply` 执行过的全部迁移。如果最近一个批次同时包含应用迁移与插件迁移，`rollback` 会按 `id` 倒序把它们**作为一个整体全部回退**，并在确认提示中列出每条迁移及其 `packageName`。回退期间若批次内任一迁移缺少源码、标记了 `irreversible: true` 或未定义 `down()`，整个回退会在执行任何 `down()` 之前直接报错中止。回退不会重跑 Seed。
- **`db reset` 不调用 `down()` 且无跨连接回滚**：`db reset` 会先清空所有选定受管理连接的托管 Schema 对象，再按连接顺序依次执行迁移与 Seed。若使用 `--all` 时后一个连接的重置或迁移失败，前面已经重置的连接不会回滚。仅限开发与测试环境使用。

---

## 历史表、校验和与并发锁机制

### `__nocobase_migrations` 表结构与 `.manifest.json` 指纹

每次成功执行迁移后，引擎在同一事务内将记录写入默认历史表 `__nocobase_migrations`：

| 列名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | 自增整数 | 主键 | 递增序号，回退同一批次时按 `id` 倒序执行 `down()` |
| `package_name` | `varchar(191)` | 非空 | 来源包名（应用名或插件包名） |
| `name` | `varchar(191)` | 非空、唯一 | 迁移完整标识（带 `parameters` 时包含 `_<sha256>` 后缀） |
| `batch` | 整数 | 非空 | 执行批次号，每次新执行至少一条迁移时加 `1` |
| `checksum` | `varchar(128)` | 非空 | 64 位 SHA-256 十六进制哈希 |
| `executed_at` | `datetime` | 非空 | 执行完成时间 |
| `duration_ms` | 整数 | 可空 | `up()` 耗时（毫秒） |

**源码态与编译发布包指纹（`.manifest.json`）**：

- **源码态（`.ts` / 未封包 JS）**：直接对迁移文件内容计算 SHA-256 作为 `checksum`。
- **已构建发布的插件包**：构建产物目录下会生成 `.manifest.json`（`version: 1`），并在每个编译后的 `.js`/`.mjs`/`.cjs` 文件末尾附加 `// @nocobase/task-manifest v1` 标记。加载器在导入模块前会逐文件校验 `artifactChecksum`（防产物被篡改或漏编译），而写入和比对历史表时使用 `sourceChecksum`（原始源码哈希），保证同一迁移在开发态与生产构建态下校验和一致。如果旧库中存的是历史未加 manifest 之前的产物哈希（`legacyChecksum`），校验通过后会在锁内自动原地升级为 `sourceChecksum`，不误报漂移。

### `onChecksumMismatch` 与 `onMissingSource`

| 场景 | `'warn'`（默认） | `'error'` | 例外与硬拦截规则 |
| --- | --- | --- | --- |
| 已执行迁移的源码校验和变化（`onChecksumMismatch`） | 写入 `result.warnings` 与 `database` 日志并继续 | 直接抛错中止，提示确认后运行 `nocobase db repair` | `rollback` 仅对**目标回退批次**的校验和漂移按 `'error'` 阻断，更早批次的漂移仅记录警告 |
| 参与包中已执行迁移缺少源码（`onMissingSource`） | 保留历史记录，写入 `result.warnings` 后继续 | 直接抛错中止 | **两条无视策略的硬拦截**：1）若历史记录的时间戳前缀（`name.split('_', 1)[0]`）**新于该包当前最新源码**，永远直接报 `The database is newer than the code` 阻断降级；2）`rollback` 目标批次只要缺少任意源码就必定报错 |

### `__nocobase_migration_lock` 并发锁、心跳接管与排障

多实例同时启动或人工命令与自动发布并发时，引擎通过默认锁表 `__nocobase_migration_lock`（固定单行 `id = 1`）保证同一连接上同一时刻只有一个迁移在运行：

- **锁结构与进程内隔离**：锁表记录 `locked_by`（`<pid>:<timestamp>:<random>`）、`locked_at` 与 `heartbeat_at`。进程内额外通过 `WeakMap` 按 `DatabaseConnection` 实例隔离锁归属，因此在同一进程中嵌入两个独立应用或并发测试各自连接 `main` 时不会互相报错，而指向同一物理库的两个连接仍通过锁表排队。
- **等待、心跳与自动接管**：
  - 获取锁默认等待 **`30s`**（`DEFAULT_TASK_LOCK_ACQUIRE_TIMEOUT_MS`，指数退避间隔 `50ms` 至 `500ms`）。
  - 持锁期间每 **`5s`** 刷新一次心跳（`TASK_LOCK_HEARTBEAT_INTERVAL_MS`）。
  - 进程若被 `SIGKILL`、容器强杀或主机宕机中断，心跳停止超过 **`30s`**（`TASK_LOCK_EXPIRY_MS`）后，下一次执行会自动接管过期锁（单次获取最多接管 3 次，并通过 `onStaleLock` 回调上报）。
- **锁冲突错误与人工排障**：等待超时或同进程重入时抛出 `TaskLockBusyError`（`code: 'TASK_LOCK_BUSY'`，跨包实例判断用 `isTaskLockBusyError(error)`）。若不想等待过期或需排查持锁者，可运行：

```bash
# 查看当前锁状态；若锁已过期会自动释放，若仍在发送心跳则仅报告持锁者
pnpm nocobase db unlock --connection main --json

# 确认原进程已彻底结束但心跳未超时时，才使用 --force 强制释放
pnpm nocobase db unlock --connection main --force
```

> 切勿在另一个迁移进程仍在执行时使用 `db unlock --force`，否则会让两个迁移同时修改同一数据库。

---

## 程序化 Migrator API 与参数化迁移源

### `createMigrator()` 选项与七个核心方法

在底层库开发、脚本或自定义测试中，可通过 `database.createMigrator(options)` 或 `createMigrator({ database, ...options })` 直接驱动迁移引擎：

```ts
import { createMigrator, isTaskLockBusyError } from '@nocobase/db';

const migrator = createMigrator({
  database,
  connection: 'main',
  sources: [
    { packageName: 'my-app', directory: 'database/main/migrations' },
    { packageName: '@acme/plugin-billing', directory: billingMigrationsDir },
  ],
  tableName: '__nocobase_migrations',
  lockTableName: '__nocobase_migration_lock',
  lockAcquireTimeoutMs: 30_000,
  onChecksumMismatch: 'error',
  onMissingSource: 'warn',
  onStaleLock: (takeover) => {
    console.warn('Took over stale migration lock:', takeover);
  },
});

try {
  const result = await migrator.latest();
  console.log(result.batch, result.executed, result.skipped, result.warnings);
} catch (error) {
  if (isTaskLockBusyError(error)) {
    console.error('Locked by:', error.lockedBy, 'expired:', error.expired);
  }
  throw error;
}
```

`Migrator` 实例提供以下 7 个方法：

| 方法 | 返回值 | 行为说明 |
| --- | --- | --- |
| `latest()` | `Promise<MigrationRunResult>` | 按排序执行全部待运行迁移，返回 `{ batch, executed, skipped, warnings }` |
| `upTo(name)` | `Promise<MigrationRunResult>` | 执行到指定迁移（含该迁移）为止的所有待运行迁移；找不到目标名时抛错 |
| `rollback(options?)` | `Promise<MigrationRollbackResult>` | 回退最近一个批次；`options` 仅支持 `{ dryRun?: boolean }`，返回 `{ batch, rolledBack, records, warnings, dryRun }` |
| `repair(options?)` | `Promise<MigrationRepairResult>` | 用 CAS 将历史表漂移校验和对齐到当前源码；`options` 支持 `{ dryRun?: boolean }`，返回 `{ repaired, dryRun }` |
| `history()` | `Promise<MigrationHistoryRecord[]>` | 按执行先后返回历史记录；**只读**，历史表不存在时返回 `[]` 且不建表 |
| `lock()` | `Promise<TaskLockState \| undefined>` | 读取当前锁状态（含 `expired`）；**只读**，锁表不存在时返回 `undefined` 且不建表 |
| `unlock(options?)` | `Promise<TaskLockReleaseResult>` | 释放锁行；未过期锁需 `{ force: true }`，返回 `{ released, lock, reason }` |

如需在自定义引导逻辑中复用同一套数据库任务租约，可使用 `@nocobase/db` 导出的 `withDatabaseTaskLock(connection, options, execute)`。

### `loadMigrations()`、`validateMigrations()` 与 `taskFilter`

- `loadMigrations(options)`：扫描、校验并排序迁移文件，返回 `LoadedMigration[]`，**不连接数据库也不执行任何迁移**。
- `validateMigrations(directoryOrOptions)`：`loadMigrations()` 的便捷别名，常用于 CI 静态校验或单测，在零数据库依赖下提前发现导出缺失、文件名不匹配、重名、`down`/`irreversible` 冲突或 `.manifest.json` 损坏。
- `taskFilter`：`CreateMigratorOptions.taskFilter` 允许在**保留全部来源用于历史校验**的前提下，筛选本次要执行的待运行迁移子集（适合框架级编排器分阶段应用迁移，而不触发缺源码警告）。

### `parameters` 身份隔离与 `configuration` 适用性配置

当基础设施插件需要把同一套迁移目录复用到同一连接上的多个目标表前缀或实例时，可在 `MigrationSource` 上声明两个额外字段：

- **`parameters: Readonly<Record<string, string>>`**（不可变目标参数）：所有值必须为字符串。加载器会按键名排序做 JSON 序列化并计算 SHA-256，拼接为 `<migration.name>_<sha256>` 作为写入历史表的最终 `name`，并在 `MigrationContext.parameters` 中原样透传。不同参数集合拥有互不冲突的历史记录。
- **`configuration: readonly Readonly<Record<string, unknown>>[]`**（运行时适用性配置）：透传到 `MigrationContext.configuration`，常配合 `shouldRun(context)` 决定某项基础设施表是否需要安装，**不参与**历史表身份拼接。

---

## 迁移测试

### 使用 `describeMigration()` 与 `verifyMigration()` 做完整升降级闭环测试

`@nocobase/app-testing/server`（及底层 `@nocobase/db-testing/vitest`）提供了专门的迁移闭环断言工具 `describeMigration(name, options)` 与 `verifyMigration(name, options)`。

对每一条目标迁移，它会在隔离的测试数据库上**自动完成 5 个阶段的闭环验证**：

1. 应用排在 `name` 之前的所有迁移（`upTo(previous)`）。
2. 拍摄当前所有物理表的逻辑 Schema 快照（字段类型、可空性、长度、主键、索引、外键），并执行 `before(ctx)` 写入前置存量数据。
3. 执行 `upTo(name)`，校验 Collection 元数据与物理表一致，并运行 `up(ctx)` 断言。
4. 若 `reversible !== false`，调用 `rollback()` 断言仅回退 `[name]`，校验元数据一致性，并断言**物理 Schema 快照与步骤 2 完全一致**，随后运行 `down(ctx)` 断言。
5. 再次执行 `upTo(name)`、校验元数据一致性并重新运行 `up(ctx)`，确保重放稳定。

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

对于声明了 `irreversible: true` 的迁移，在选项中传入 `reversible: false`，框架会跳过回退与二次重放步骤，仅验证前序迁移、升级与元数据一致性。需要在自定义测试块内部手动触发同一闭环流程时，直接调用 `await verifyMigration(name, options)`。

### 使用 `createDatabaseTest()`、`upTo()` 与 `expectCollection()` 测复杂场景

需要验证多批次叠加回退、校验和漂移修复、锁竞争或静态规则校验时，结合 `createDatabaseTest()`、`validateMigrations()` 与 `database.createMigrator()` 编写测试：

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateMigrations } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const test = createDatabaseTest();

describe('order migrations', () => {
  test('validates migration files statically', async () => {
    const loaded = await validateMigrations({
      directory: migrationsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('rolls back only the latest batch while preserving earlier rows', async ({
    database,
    connection,
    expectCollection,
  }) => {
    const migrator = database.createMigrator({
      directory: migrationsDir,
      packageName: 'my-app',
    });

    // 批次 1：建表并写入历史行
    await migrator.upTo('202612010001_create_order_statuses');
    await connection
      .repository('orderStatuses')
      .createOne({ values: { code: 'draft', title: 'Draft' } });

    // 批次 2：单独升级到后续迁移
    await migrator.latest();
    await expectCollection('orderStatuses').toHaveField('description', {
      type: 'text',
      nullable: true,
    });

    // 回退批次 2（不传 steps，自动按最近一个 batch 回退）
    const rolled = await migrator.rollback();
    expect(rolled.rolledBack).toEqual([
      '202612050001_add_order_status_description',
    ]);
    await expectCollection('orderStatuses').not.toHaveField('description');

    const kept = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(kept?.title).toBe('Draft');
  });
});
```

`expectCollection(name)` 以逻辑模型断言物理表结构，屏蔽不同数据库的标识符截断、大小写折叠与索引自动命名差异，提供 `toExist()`、`toHaveField(name, expected?)`、`toHaveIndex(fields, { unique? })`、`toHaveForeignKey(fields, collection, expected?)` 及其 `.not` 反向断言。`createDatabaseTest({ isolation })` 默认使用 `'schema'`（每条用例独立清空并重跑迁移，且对 `test.concurrent` 自动分配独立数据库）；只读套件可设为 `'none'` 共享文件级数据库以提速。

### 导入入口选择与多方言验证

- **应用与插件仓库**：默认模板已预装 `@nocobase/app-testing`，统一从 `@nocobase/app-testing/server` 导入 `describeMigration`、`verifyMigration`、`createDatabaseTest`、`expectCollection`（该入口全量重导出了 `@nocobase/db-testing/vitest`）。
- **独立数据库工具包**：仅依赖 `@nocobase/db` 时，从 `@nocobase/db-testing/vitest` 导入同名函数。
- **跨方言回归**：迁移测试默认在 SQLite 上运行，无需外部服务；切换环境变量即可用同一套测试验证生产目标数据库方言：

```bash
# 默认 SQLite 运行
pnpm test tests/database/migrations.test.ts

# 指定 PostgreSQL / MySQL 等目标方言运行
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

完整的应用测试目录约定、夹具配置与 CI 矩阵见 [测试](../testing.md)。
