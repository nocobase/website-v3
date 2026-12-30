---
title: 初始数据与示例数据
metaDescription: 在 NocoBase 3 中编写必需基础 Seed、数据库示例 Seed 与 sampleDataToken 应用级示例数据，配置自动执行，运行 db apply 与 db sample，并编写幂等测试。
---

初始数据用于在新安装的应用中写入默认字典、内置角色与系统配置，或在开发与演示环境按需装载示例记录。它不负责建表、改表或版本升级期的结构演进，这类任务属于 [数据库迁移](migrations.md)。

## 怎么选：基础初始数据与示例数据

NocoBase 3 提供三种初始化方式，按数据用途和是否依赖业务服务来选择：

| 方式 | 编写位置 | 执行时机 | 适用场景 |
| --- | --- | --- | --- |
| **必需基础 Seed** | `database/<conn>/seeds/`，`defineSeed({ name, run })` | 随 `db apply` 或应用启动自动执行，生产与开发环境都会运行 | 系统正常运行必需的默认记录，例如状态字典、内置权限集、系统级默认配置 |
| **数据库示例 Seed** | `database/<conn>/seeds/`，`defineSeed({ name, sample: true, run })` | 默认跳过；仅在开启 `app.sampleData` 或运行 `pnpm nocobase db sample` 时执行 | 纯数据层演示样本（虚构客户、订单、明细），不依赖业务 Service |
| **应用级示例数据** | Provider 的 `register()` 或 `boot()` 向 `sampleDataToken` 注册 | 全部 Provider 启动就绪后运行，同样由 `app.sampleData` 或 `pnpm nocobase db sample` 触发 | 需要调用用户管理、认证、审批、文件等业务 Service 构造演示数据 |

> **不要在 `defineSeed()` 中写依赖业务服务的演示数据**
>
> `defineSeed()` 运行在数据库启动早期，此时上层业务 Provider 尚未就绪，`SeedContext.container` 也仅开放 `idGeneratorToken` 和 `secretsServiceToken` 两个基础设施 Token，直接解析业务 Service 会立即报错。创建带密码哈希的演示账号、分配角色范围或需要走业务编排逻辑的数据，一律通过 `sampleDataToken` 注册，切勿在 `defineSeed()` 中绕过服务手工拼接内部认证表。

## 编写基础初始数据（`defineSeed`）

### 目录位置与核心约定

数据库 Seed 放在受管理连接对应的 `database/<connection>/seeds/` 目录下，默认连接为 `main`：

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

编写前只需记住四条核心约定：

- **默认导出与命名一致**：每个文件必须使用 `export default defineSeed({ ... })`，且 `name` 必须与去掉扩展名后的文件名完全一致，同一连接下应用与全部插件的 `name` 全局唯一。辅助工具函数不要直接放在 `seeds/` 顶层目录。
- **先迁移、后按名称排序**：同一连接内始终先执行全部待运行迁移，再把应用和插件贡献的 Seed 合并后按 `name` 字典序执行，与插件注册顺序无关。
- **只追加，不回滚**：已发布的 Seed 不应原地修改或插队，也不提供 rollback / `down()` 机制；需要补充或纠正默认数据时，新增时间戳更晚的 Seed 文件。
- **单条独立事务**：`transaction` 默认为 `'auto'`，每条 Seed 在独立事务中执行，并与历史记录一同提交或回滚；某条失败会立即中止后续 Seed，修复后重跑会从失败处继续。仅大批量分片写入等特殊场景需显式设为 `transaction: false`（此时需自行保证失败重试安全）。

### 编写可重复执行的幂等数据

不要把「系统会根据 `__nocobase_seeds` 跳过已执行文件」当成逻辑本身幂等。如果历史表被重置或脚本重放，Seed 代码依然应该能安全重复执行。

建议先在迁移中为业务自然键建立唯一约束，再按数据是否允许管理员后续在界面修改选择写入方式：

- **允许管理员后续修改的默认记录**（例如状态名称、默认分类）：按业务键先查后插，已存在即跳过，避免覆盖线上自定义内容。
- **系统强约束的内置元数据或关联权限**：使用 `repository.upsertOne()` 按唯一业务键同步。

先查后插示例（跳过已存在记录）：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Draft' },
      { code: 'paid', title: 'Paid' },
      { code: 'cancelled', title: 'Cancelled' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

使用 `upsertOne()` 同步内置记录并直接写入关联关系，无需手动维护中间表：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Member',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Member' },
    });
  },
});
```

通过 `context.repository()` 写入的数据不会触发 [数据变更事件](events.md)，避免初始化结果受未启动或可选业务监听器的副作用影响。

### `SeedContext` 能力与限制

`defineSeed()` 的可选配置只有 `sample`（默认 `false`）和 `transaction`（默认 `'auto'`，可选 `true` / `false` / `'auto'`）。`run(context)` 收到的 `SeedContext` 提供以下能力：

| 属性 | 说明 |
| --- | --- |
| `repository(name)` | 默认推荐。绑定当前连接或事务，自动处理字段编解码、时间戳与关联写入，不触发数据变更事件 |
| `query` | 底层行级查询与写入，仅在操作未注册 Collection 的物理表时使用 |
| `connection` | 受限连接信息（`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()`），不暴露 `collections` |
| `config` | 只读应用配置快照，可通过 `config.get(key)` 读取 |
| `container` | 仅放行 `idGeneratorToken`（如显式生成 Snowflake 主键）与 `secretsServiceToken`；解析 `databaseManagerToken` 或业务 Service 会直接报错 |

`SeedContext` 刻意不提供建表改表工具 `builder`。如果目标表、列或唯一约束尚不存在，请先编写 [数据库迁移](migrations.md)。

## 编写可选示例数据

### 数据库示例 Seed（`sample: true`）

不需要调用业务服务的虚构样本（订单、客户、工单等）放在同一个 `database/<connection>/seeds/` 目录下，加上 `sample: true` 即可：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### 应用级示例数据（`sampleDataToken`）

需要创建演示账号、分配角色范围或调用其他插件业务 Service 时，从 `@nocobase/app-server/sample-data` 解析 `sampleDataToken`，在 `ServiceProvider` 的 `register()` 或 `boot()` 阶段注册任务：

```ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` 在应用内不允许重名，建议在 `name` 中带上模块或包前缀（如 `sales/demo-users`）。

### 示例数据的关键行为与避坑

- **默认关闭且不写历史**：`app.sampleData` 默认为关闭状态，此时 `sample: true` 与 `sampleDataToken` 都会直接跳过，且**不会**向 `__nocobase_seeds` 写入记录；日后开启开关或执行 `pnpm nocobase db sample` 时会自动补跑。
- **执行时机与防重复**：应用级示例任务在所有 Provider 完成 `ready()` 后运行，此时所有必需基础 Seed（含角色与权限集）和业务 Service 都已就绪。成功后会以 `sample-data:<name>` 记入默认连接的 `__nocobase_seeds` 表，后续启动自动跳过。
- **单条失败互不阻断**：应用级示例任务逐条隔离执行，某一条抛错只记录错误日志、不写历史表，不会中断应用启动或其他任务；修复后可通过 `pnpm nocobase db sample` 重试。
- **注意默认连接的 `seeds.autoRun` 前置条件**：只有默认连接允许自动执行 Seed（`seeds.autoRun` 为 `true`，默认值）时，系统才会为 `sampleDataToken` 绑定历史记录通道。如果把 `database.connections.main.seeds.autoRun` 设为 `false`，启动阶段和 `db sample` 都不会执行应用级示例任务。

## 运行命令与配置

### 常用 CLI 命令

```bash
# 预览并执行迁移与必需 Seed（默认不运行示例数据）
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# 开发环境启动时一并装载全部未执行的示例数据（含 sample: true 与 sampleDataToken）
APP_SAMPLE_DATA=true pnpm dev

# 在已有开发库上按需补跑所有未执行的示例数据（仅限源码开发环境）
pnpm nocobase db sample
pnpm nocobase db sample --all

# 仅因格式化或注释修改导致校验和变化时，对齐历史记录（不重跑代码）
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

各数据库命令对 Seed 与示例数据的处理如下：

| 命令 | 对必需 Seed 与示例数据的行为 |
| --- | --- |
| `pnpm nocobase db apply` | 在每个选定连接的迁移之后运行待执行必需 Seed（支持 `--dry-run`）。默认跳过 `sample: true`；开启 `APP_SAMPLE_DATA=true` 时会一并运行 `sample: true` 数据库 Seed，但不会启动应用，也不运行 `sampleDataToken` |
| `pnpm nocobase db sample` | **仅限源码开发环境**（在构建后的 `dist/` 部署目录执行会返回 `DEVELOPMENT_ONLY` 拒绝）。忽略 `app.sampleData` 开关，不跑普通必需 Seed，依次补跑选定连接的 `sample: true` 数据库 Seed，随后在后台初始化应用（不监听 HTTP 端口）补跑 `sampleDataToken` 任务；支持 `--connection <name>` 与 `--all` |
| `pnpm nocobase db rollback` / `redo` | `rollback` 不回退也不重跑 Seed；`redo` 重跑迁移后会顺带执行尚未记录的待运行 Seed |
| `pnpm nocobase db repair` | 将已执行文件 Seed 的历史校验和对齐到当前源码，不重新执行代码；不影响 `sampleDataToken` 写入的历史记录 |
| `pnpm nocobase db reset` | 清空受管理表结构（含 `__nocobase_seeds`）并重跑全部迁移与必需 Seed；如开启 `app.sampleData` 会一并运行 `sample: true` Seed |
| `pnpm nocobase db unlock` | 同时检查并释放选定连接的迁移锁与 Seed 锁（活跃锁需加 `--force`） |

### 应用配置

Seed 配置按连接写在 `config.yml`（或 `server/config/database.ts`）的 `database.connections.<name>.seeds` 下，示例数据开关通过 `app.sampleData` 或环境变量 `APP_SAMPLE_DATA=true` 控制（生产环境务必保持关闭）：

```yaml
# config.yml
app:
  # 仅在开发或演示环境开启；生产环境保持关闭
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

常用配置项如下：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `autoRun` | 默认连接 `true`，其余连接 `false` | 应用启动时是否自动执行该连接的 Seed |
| `directory` | `database/<connection>/seeds` | 自定义 Seed 目录路径（相对应用根目录解析）；与 `sources` 互斥 |
| `sources` | 未设置 | 显式声明多个 Seed 来源；与 `directory` 互斥 |
| `onChecksumMismatch` | `'warn'` | 已执行 Seed 的源码校验和发生变化时的策略，可选 `'warn'` 或 `'error'` |
| `tableName` | `'__nocobase_seeds'` | 自定义 Seed 历史表名 |
| `lockTableName` | `'__nocobase_seed_lock'` | 自定义 Seed 并发锁表名 |
| `packageName` | 应用 `package.json` 的 `name` | 记录在历史表中的来源包名 |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | 允许加载的文件扩展名列表 |

> 与迁移不同，Seed 允许历史表中保留当前未启用插件的历史记录（方便插件按需启停），因此没有 `onMissingSource` 配置；但如果显式配置了 `directory` 或 `sources` 且目标目录不存在，启动规划阶段会直接报错。

## 执行机制与测试

### 历史表、校验和与并发锁

- **独立历史表**：Seed 默认在 `__nocobase_seeds` 中记录来源包名、名称、校验和与执行时间；文件 Seed 记录文件名主体，应用级示例任务记录 `sample-data:<name>`。由于 Seed 不支持分批回滚，没有迁移的 `batch` 概念。
- **校验和与并发锁**：文件 Seed 的 `.manifest.json` 产物校验、`onChecksumMismatch` 策略、`db repair` 以及通过 `__nocobase_seed_lock` 防止并发重入的机制，均与 [数据库迁移](migrations.md) 一致。
- **程序化入口**：在自定义脚本或测试中，可通过 `database.createSeeder(options)`（或 `createSeeder()`）直接调用 `run()`、`runSamples()`、`history()`、`repair()`、`lock()`、`unlock()` 等方法，也可通过 `validateSeeds()` 在不连接数据库时静态校验 Seed 文件的导出与命名。

### 编写测试

使用 `@nocobase/app-testing/server` 的 `createDatabaseTest()` 即可验证四件核心事项：静态文件合法性、默认不跑 `sample: true`、换空历史表重放时逻辑本身幂等且不覆盖用户修改，以及按需执行 `runSamples()`：

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('order seeds', () => {
  test('validates seed files statically', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('writes defaults once and stays idempotent without history', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. 首次执行：只跑必需 Seed，跳过 sample: true
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // 模拟管理员在界面修改状态名称
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: '草稿中' } });

    // 2. 换空历史表重放：验证写入逻辑本身幂等且不覆盖自定义内容
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('草稿中');

    // 3. 按需运行示例 Seed
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

如果需要端到端测试依赖业务服务的 `sampleDataToken` 任务，可使用 `@nocobase/app-testing/server` 的 `createAppTest({ createServer, config: { app: { sampleData: true } } })` 启动隔离测试应用，再通过业务 Service 与 `seeder.history()` 断言业务数据与 `sample-data:<name>` 历史记录均已写入。

可通过 `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...` 切换不同数据库类型执行同一套测试，更多测试工具用法见 [测试](../testing.md)。

## 相关文档

- 管理表结构演进、产物校验和与迁移并发锁：[数据库迁移](migrations.md)
- 定义种子脚本所依赖的逻辑数据表、字段与关系：[数据表与字段](collections.md)
- 通过 Repository 接口执行幂等查询与写入：[使用 Repository 读写数据](repositories.md)
- 隔离测试环境与完整应用测试组织方式：[测试](../testing.md)
