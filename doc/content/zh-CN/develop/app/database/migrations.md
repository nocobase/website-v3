---
title: 数据库迁移
metaDescription: 在 NocoBase 3 中编写和运行数据库迁移：目录结构与 defineMigration、安全改表与历史数据回填、CLI 运维命令与配置、校验和与并发锁机制，以及升降级闭环测试。
---

在 NocoBase 3 中，**Migration（数据库迁移）** 负责持久化的表结构演进与升级期历史数据回填。每一次结构变更对应一份不可变的迁移文件，按名称排序执行并写入历史表。

开始前可按分工查阅关联章节：

- 字段、索引、约束、关系与视图的完整声明语法，见 [数据表与字段](collections.md)。
- 安装期默认数据与开发环境示例数据，见 [初始数据与示例数据](seeds.md)。
- 迁移内批量回填使用的底层查询构造器，见 [Query 底层查询](query.md)。
- 多连接配置与外部只读库，见 [多数据库与外部数据库](external-databases.md)。

## 编写第一个迁移

### 目录位置与核心约定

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

> 目录名必须对应 `server/config/database.ts` 中配置的受管理连接名，新建目录不会自动注册连接。标记为 `schemaManagement: 'external'` 的外部连接不允许运行迁移（`--all` 会自动跳过）。请保留模板中的 `database/tsconfig.json`，确保迁移文件参与类型检查。

编写迁移只需牢记四条核心约定：

- **默认导出与命名一致**：每个文件必须使用 `export default defineMigration({ ... })`，`name` 必须与去掉扩展名后的文件名完全一致，且同一连接下应用与全部插件的 `name` 全局唯一。辅助工具函数不要直接放在 `migrations/` 顶层目录。
- **按名称全局排序**：同一连接上应用与所有启用插件的迁移会合并后按 `name` 字典序执行，**与插件注册顺序无关**。建议使用固定长度的时间戳前缀（如 `202612010001_<slug>`）确保顺序明确。
- **`down` 与 `irreversible: true` 二选一**：必须提供回退函数 `down(context)`，或者显式声明 `irreversible: true`；两者不能同时省略，也不能同时填写。
- **已执行文件不可修改**：迁移合入主干或在共享环境执行后，不要原地改动逻辑，也不要插队写入更早的时间戳；后续调整一律新增时间戳更晚的新迁移。

### `defineMigration()` 与选项

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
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

`defineMigration()` 支持的全部选项如下：

| 选项 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 迁移唯一标识，必须与去掉扩展名后的文件名完全一致 |
| `up` | 是 | 正向升级逻辑，签名 `(ctx: MigrationContext) => Promise<void>` |
| `down` | 与 `irreversible` 二选一 | 回退逻辑；声明了 `down` 时不得再设置 `irreversible: true` |
| `irreversible` | 与 `down` 二选一 | 涉及不可逆的数据删除或结构重组时设为 `true` 并省略 `down`，回退包含该迁移的批次时会报错阻断 |
| `transaction` | 否（默认 `'auto'`） | 可选 `true`、`false`、`'auto'`；执行数据库禁止放进事务的 DDL 时显式设为 `false` |
| `shouldRun` | 否 | 对待运行迁移做只读前置判断；返回 `false` 时跳过且不写入历史表 |

### `MigrationContext` 能力与限制

`up()`、`down()` 与 `shouldRun()` 收到的 `MigrationContext` 提供以下受限能力：

| 属性 | 说明 |
| --- | --- |
| `builder` | 所有建表、改表、删列、索引、约束、关系与视图变更的唯一入口 |
| `query` | 历史数据回填与批量转换的默认入口，按连接命名规则工作，不耦合未来 Collection 定义变化 |
| `repository(name)` | 绑定当前迁移连接的 Repository，不触发数据变更事件；仅在 `query` 无法表达时在 `up()` 中谨慎使用，不要在 `down()` 中依赖 |
| `connection` | 受限连接对象（`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()`），不暴露 `collections` |
| `config` | 只读应用配置快照，可通过 `config.get(key)` 读取 |
| `container` | 受限服务解析器，**仅放行两个基础设施 Token**：`idGeneratorToken`（生成分布式主键）与 `secretsServiceToken`（重新封装密文）；解析 `databaseManagerToken` 或任何业务 Service 会立即报错 |

## 常见改表与回填模式

### 增删改列与索引

后续迭代新增字段或索引时，新建迁移并调用 `builder.alterCollection()`：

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

### 新增非空列、数据回填与字段重命名

向已有数据的表新增必填列（`notNull()`）时，切勿直接添加无默认值的非空列，也**不要**在回填后再重复调用 `collection.string(...)`（那会再次生成 `ADD COLUMN` 并报重复列错误）。

标准三步法是：**先新增可空列，再用 `query` 回填历史行，最后调用 `builder.alterField()` 收紧为非空并补充默认值**：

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

- **字段重命名**：`CollectionBuilder` 没有独立的 `renameField` 方法。如需重命名列并保留历史数据，同样遵循「新增目标可空列，读取旧列写入新列，按需用 `alterField()` 切为非空，最后 `dropField()` 删除旧列」（全表无 `where` 更新需在 `query.updateTable()` 上显式调用 `.allowAllRows()`）。涉及无法还原的数据合并或删列时，设置 `irreversible: true` 并省略 `down()`。
- **生成分布式主键**：回填中需要生成 Snowflake ID 时，从 `container.resolve(idGeneratorToken)`（来自 `@nocobase/app-server/id-generator`）获取生成器。

### `query` 与 `repository()` 怎么选

| 维度 | `query`（默认推荐） | `repository(name)`（按需使用） |
| --- | --- | --- |
| 长期稳定性 | 仅依赖连接命名规则，不依赖未来 Collection 定义，升级链路更稳健 | 按运行时 Collection 定义解析字段与关系，未来表结构变化可能与旧迁移预期不一致 |
| 适用场景 | 历史数据回填、状态值转换、批量清理、跨表更新 | 跨数据库值编解码（如 `json`、`boolean`、日期时间）或关联关系写入 |
| `down()` 中使用 | 允许 | **不建议**（回退时当前 Collection 定义往往已偏离历史状态） |
| 数据变更事件 | 不触发 | **同样不触发**（迁移阶段业务监听器可能尚未启动，见 [数据变更事件](events.md)） |

### 非事务 DDL 与条件跳过（`shouldRun`）

部分数据库对事务内 DDL 有特殊限制：

- **PostgreSQL 禁止放进事务的语句**：例如 `CREATE INDEX CONCURRENTLY`、`ALTER TYPE ... ADD VALUE` 等，必须声明 `transaction: false`。
- **MySQL 与 Oracle 的隐式提交**：这两类数据库执行大多数 DDL 时会隐式提交当前事务，即使开启事务，中途失败后前序 DDL 也无法回滚。

编写 `transaction: false` 或多步 DDL 迁移时，应配合 `IF NOT EXISTS` 或 `builder.getCollection()` 探查当前状态，确保中断重跑安全：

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

如果某条迁移只在满足特定条件时才需要执行，可声明 `shouldRun(context)`：

- 仅针对尚未执行的迁移在开启 `up` 事务前求值，必须返回严格 `boolean`，且只能做只读判断（不要写表或改结构）。
- 返回 `false` 时会跳过该迁移，**不写入历史表也不递增批次号**，下次运行迁移时仍会重新求值。
- `--dry-run` 不会执行 `shouldRun()`（因此仍会显示在待执行清单里），`rollback` 也忽略 `shouldRun()`。

## 运行命令与配置

### 常用 CLI 命令

```bash
# 1. 发布前校验配置并预览待执行计划（--dry-run 完全只读，不加锁、不建表）
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. 正式执行默认连接或全部受管理连接的迁移与必需 Seed
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. 检查本地生成的 Collection 缓存与数据库是否一致
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

全部数据库运维命令如下（`--connection <name>` 与 `--all` 互斥）：

| 命令 | 作用 | 常用参数 |
| --- | --- | --- |
| `pnpm nocobase db apply` | 按顺序执行待运行迁移与必需 Seed；执行前会校验已配置连接的驱动依赖 | `--connection <name>`、`--all`、`--dry-run`、`--no-collections` |
| `pnpm nocobase db rollback` | 回退**最近一个批次（batch）** 的全部迁移，按逆序执行 `down()`（无 `--steps` 参数） | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db redo` | 回退最近一个迁移批次，再重新执行待运行迁移与 Seed | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db repair` | 按当前源码对齐已漂移的迁移与 Seed 历史校验和，**不执行迁移代码也不改表结构** | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db reset` | 清空所选受管理连接的全部托管表结构（含历史表），再从空库重跑所有迁移与 Seed | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db unlock` | 检查并释放迁移锁与 Seed 锁；默认仅释放过期锁，`--force` 可强制释放活跃锁 | `--connection <name>`、`--all`、`--force` |

> `rollback`、`redo`、`repair`、`reset` 四条命令在交互终端中会列出受影响连接与迁移清单并要求确认；在 CI 等非交互环境中未传 `--force` 会直接拒绝执行，防止误操作。

### 校验和漂移处理与回退边界

当已执行迁移的源码文件被改动，下一次运行迁移会报告校验和漂移，请按场景选择命令：

| 场景 | 推荐做法 | 实际效果 |
| --- | --- | --- |
| 仅格式化代码、改注释或调整类型导入，**表结构与数据语义完全未变** | `pnpm nocobase db repair` | 先用 `--dry-run` 核对清单，再将历史表校验和对齐为当前源码哈希，不执行 `up()` / `down()` |
| 在**尚未合并的开发分支**里修改了最新一批迁移逻辑，需要重新执行 | `pnpm nocobase db redo` | 先回退最近一个批次，再重新执行迁移与待运行 Seed（已记录的 Seed 不会重跑） |
| 迁移**已合入主干或在共享/生产环境执行**，需要继续调整结构 | 新增迁移文件 + `pnpm nocobase db apply` | 保持历史迁移不可变，通过新迁移向前演进 |

使用回退与重建命令时注意两条边界：

- **`db rollback` 按批次整体回退**：一次 `apply` 执行过的全部迁移（包括同一批次中的应用迁移与插件迁移）共享同一个 `batch` 号，回退时会按倒序整体执行 `down()`。只要批次内任一迁移缺少源码、标记 `irreversible: true` 或未定义 `down()`，整个回退会在执行任何 `down()` 前直接中止。回退不会重跑 Seed。
- **`db reset` 仅限开发与测试**：它直接清空托管表结构，不调用 `down()`；使用 `--all` 时如果后一个连接失败，前面已重置的连接不会回滚。

### 应用配置与开发/生产发布建议

迁移配置按连接写在 `config.yml`（或 `server/config/database.ts`）的 `database.connections.<name>.migrations` 下：

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # 生产多副本发布改由流水线显式执行 db apply 时，可关闭启动自动执行
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # 非默认受管理连接默认 false，按需开启
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

常用配置项如下：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `autoRun` | 默认连接 `true`，其余连接 `false` | 应用启动时是否自动执行该连接的迁移 |
| `directory` | `database/<connection>/migrations` | 自定义迁移目录路径（相对应用根目录解析）；与 `sources` 互斥 |
| `sources` | 未设置 | 显式声明多个迁移来源；与 `directory` 互斥 |
| `onChecksumMismatch` | `'warn'` | 已执行迁移源码校验和变化时的策略，可选 `'warn'` 或 `'error'` |
| `onMissingSource` | `'warn'` | 参与包中已执行迁移缺少源码文件时的策略，可选 `'warn'` 或 `'error'` |
| `tableName` | `'__nocobase_migrations'` | 自定义迁移历史表名 |
| `lockTableName` | `'__nocobase_migration_lock'` | 自定义迁移并发锁表名 |
| `packageName` | 应用 `package.json` 的 `name` | 记录在历史表中的来源包名 |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | 允许加载的文件扩展名列表 |

启动行为与发布建议：

- **执行顺序与插件合并**：启动时默认连接排最前，其余受管理连接按名称字母序依次执行；每个连接内先执行全部待运行迁移，再执行待运行 Seed，应用自身与插件贡献的迁移会自动合并。
- **开发态与 `collections/` 缓存**：本地开发保持默认连接 `autoRun: true` 即可开箱即用。通过 `pnpm dev` 启动或在源码目录运行 `db apply` / `rollback` / `redo` / `reset` 改变表结构后，会自动刷新 `database/<connection>/collections/` 缓存（可传 `--no-collections` 跳过）。
- **生产发布态**：多副本部署或需要审批变更的生产环境，建议将 `autoRun` 设为 `false`，在部署流水线的发布前置阶段显式执行 `pnpm nocobase db apply --dry-run` 与 `pnpm nocobase db apply`。生产构建产物目录（`dist/`）下永远不会写出 `collections/` 缓存文件。

## 执行机制与并发安全

### 历史表与单迁移事务

- **历史记录表**：每条迁移成功执行后，会在同一事务内写入默认历史表 `__nocobase_migrations`，记录来源包名、迁移名称、批次号 `batch`、64 位 SHA-256 校验和与执行耗时。每次新执行至少一条迁移时 `batch` 加 1。
- **单条独立事务**：`transaction` 为 `'auto'`（默认）或 `true` 时，每条迁移单独开启隔离事务，确保 DDL 与历史记录一同提交或回滚。若同一批次的第 2 条失败，第 1 条已提交的变更与历史继续保留，且引擎会自动失效 Schema 缓存，修复后重跑会从第 2 条继续。设为 `transaction: false` 时，中途失败不会自动回滚已执行语句。

### 校验和、构建产物与防降级拦截

源码态（`.ts`）直接按迁移文件内容计算 SHA-256 校验和；已编译发布的插件包会在产物目录生成 `.manifest.json`，加载前校验编译产物完整性，同时使用原始源码哈希与历史表比对，保证同一迁移在开发态与生产构建态下校验和一致。

| 异常场景 | `'warn'`（默认） | `'error'` | 不可绕过的硬拦截规则 |
| --- | --- | --- | --- |
| 源码校验和漂移（`onChecksumMismatch`） | 记录告警日志后继续 | 报错中止，提示确认后执行 `db repair` | `rollback` 在 `'error'` 下仅阻断目标回退批次的漂移 |
| 已执行迁移缺少源码（`onMissingSource`） | 保留历史并记录告警后继续 | 报错中止 | 1. 若历史记录的时间戳前缀**新于该包当前最新源码**，永远报 `The database is newer than the code` 阻断降级；2. `rollback` 目标批次只要缺少任意源码就必定报错 |

### 并发锁与排障

多实例同时启动或发布流水线并发时，引擎通过默认锁表 `__nocobase_migration_lock` 保证同一连接同一时刻只有一个迁移在运行：获取锁默认最多等待 30 秒，持锁期间定期刷新心跳；若原进程被强杀导致心跳超时（约 30 秒），下一次执行会自动接管过期锁。

需要人工排查锁状态或处理遗留锁时：

```bash
# 查看当前锁状态；若锁已过期会自动释放，若仍活跃则报告持锁者
pnpm nocobase db unlock --connection main

# 仅在确认原迁移进程已彻底结束后，才使用 --force 强制释放
pnpm nocobase db unlock --connection main --force
```

> 切勿在另一个迁移进程仍在执行时使用 `db unlock --force`，否则会导致两个进程同时修改同一数据库。

如需在自定义脚本或测试中以编程方式驱动迁移，可通过 `database.createMigrator(options)`（或 `createMigrator()`）调用 `latest()`、`upTo()`、`rollback()`、`repair()`、`history()`、`lock()`、`unlock()` 等方法，也可通过 `validateMigrations()` 在不连接数据库时静态校验目录中的迁移文件。

## 编写迁移测试

### 使用 `describeMigration()` 做升降级闭环测试

`@nocobase/app-testing/server` 提供的 `describeMigration(name, options)` 会在隔离测试库上自动完成 5 步闭环验证：

1. 执行排在 `name` 之前的所有前序迁移。
2. 记录当前所有物理表的逻辑 Schema 快照，并执行 `before()` 写入存量测试数据。
3. 执行目标迁移 `name`，校验元数据与物理表一致，并运行 `up()` 断言。
4. 自动回退该迁移，断言物理 Schema 快照与步骤 2 完全一致，并运行 `down()` 断言。
5. 再次执行目标迁移并重跑 `up()` 断言，确保重放稳定。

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

对于声明了 `irreversible: true` 的迁移，传入 `reversible: false` 即可跳过回退与二次重放；如需在自定义测试用例内部手动触发同一闭环流程，可调用 `await verifyMigration(name, options)`。

### 复杂场景与多数据库验证

- 需要验证多批次叠加回退、校验和修复或锁竞争时，可结合 `@nocobase/app-testing/server` 的 `createDatabaseTest()`、`expectCollection()` 与 `@nocobase/db` 的 `validateMigrations()` / `database.createMigrator()` 编写测试。
- `expectCollection(name)` 以逻辑模型断言物理表结构，自动屏蔽不同数据库的大小写与命名差异，支持 `toExist()`、`toHaveField()`、`toHaveIndex()`、`toHaveForeignKey()` 及 `.not` 反向断言。
- 迁移测试默认运行在 SQLite 上，无需外部服务；切换环境变量即可用同一套测试回归 PostgreSQL、MySQL 等目标数据库：

```bash
# 默认 SQLite 运行
pnpm test tests/database/migrations.test.ts

# 切换到目标数据库运行
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

更多测试夹具与隔离模式配置见 [测试](../testing.md)。

## 相关文档

- 定义逻辑数据表、字段类型、索引与关系：[数据表与字段](collections.md)
- 幂等初始化必需基础数据与按需启用的示例数据：[初始数据与示例数据](seeds.md)
- 数据库事务边界、唯一约束与并发锁协同：[事务](transactions.md)
- 隔离数据库测试夹具与多方言回归测试：[测试](../testing.md)
