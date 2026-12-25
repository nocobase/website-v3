---
title: 初始数据与示例数据
metaDescription: NocoBase 3 初始数据与示例数据完整指南与参考：必需基础 Seed、数据库示例 Seed 与 sampleDataToken 应用级示例数据、defineSeed 与 SeedContext 契约、幂等写入模式、应用配置与 db sample 两阶段执行链路、历史表与并发锁、程序化 Seeder API 及测试。
---

初始化数据用于为新安装的应用写入默认字典、内置角色与配置，或在开发与演示环境中按需装载示例记录。与表结构演进不同，初始化数据不承担建表、改表或升级期历史数据回填职责，这类任务属于 [数据库迁移](migrations.md)。

---

## 三种初始化机制与选型边界

### 必需基础 Seed、数据库示例 Seed 与应用级示例数据对比

NocoBase 3 提供数据库层与应用层两套、共三种初始化机制，按数据用途与服务依赖层次选择：

| 机制 | 声明入口 | 执行时机 | 适用场景 |
| --- | --- | --- | --- |
| **必需基础 Seed** | `database/<conn>/seeds/`，`defineSeed({ name, run })` | 随 `db apply`、应用启动（当连接开启 `seeds.autoRun`）自动执行，生产与开发均运行 | 系统正常运行必需的稳定默认记录，例如状态字典、内置权限集、系统级默认配置 |
| **数据库示例 Seed** | `database/<conn>/seeds/`，`defineSeed({ name, sample: true, run })` | 默认跳过且不写历史；仅在开启 `app.sampleData`（`APP_SAMPLE_DATA=true`）或运行 `pnpm nocobase db sample` 时执行 | 纯数据层演示样本（虚构客户、订单、关联明细），不依赖业务服务 |
| **应用级示例数据** | Provider 的 `register()` 或 `boot()` 向 `sampleDataToken` 注册 | 全部 Provider 完成 `ready()` 后运行，同样由 `app.sampleData` 或 `pnpm nocobase db sample` 触发 | 需要调用用户管理、认证、审批、文件等业务 Service 构造演示数据时 |

### 为什么业务服务演示数据不能写在 defineSeed 中

`defineSeed()` 运行在数据库启动早期阶段（`DatabaseProvider.boot()`），此时上层业务 Provider 尚未启动就绪，而且应用层注入给 Seed 的 `SeedContext.container` 只放行两个基础设施 Token（`idGeneratorToken` 与 `secretsServiceToken`），直接解析 `userManagementServiceToken`、`databaseManagerToken` 或任何业务服务都会立刻抛错。

因此：

- 创建带密码哈希的演示账号、分配角色范围或需要走业务编排逻辑的示例数据，一律通过 `sampleDataToken` 注册应用级示例任务；
- 切勿在 `defineSeed()` 中手工拼接认证内部表绕过用户服务，也不要把虚构账号混入必需基础 Seed。

---

## 目录约定、defineSeed() 与 SeedContext

### 目录布局、加载校验与全局排序

数据库 Seed 放在受管理连接对应的 `database/<connection>/seeds/` 目录下，默认连接为 `main`：

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612010003_sample_orders.ts
    └── collections/
```

`loadSeeds()` 在加载目录时会执行以下强校验，不满足时在获取锁之前直接报错：

| 校验项 | 源码规则 | 说明 |
| --- | --- | --- |
| 默认扫描扩展名 | `.js`、`.mjs`、`.cjs`、`.ts`，自动忽略点文件与 `.d.ts` | 辅助函数不要直接放在 `seeds/` 顶层 |
| 默认导出标记 | 必须 `export default defineSeed({...})`，校验内部 Symbol 标记 | 导出普通对象会拒绝加载 |
| 文件名与 `name` 一致 | `name` 必须为非空字符串，且与去掉扩展名后的文件名完全一致 | 重命名文件须同步改 `name` |
| 全局唯一性 | 同一连接下应用与全部插件合并后的 `name` 不能重复 | 跨来源重名立即抛错 |
| 字段类型 | `run` 必须为函数；`sample` 只能为 `boolean` 或省略；`transaction` 只能为 `true`、`false`、`'auto'` 或省略 | 传入其他值报错 |

**全局执行顺序与不可变原则**：

- 同一连接上应用自身与插件贡献的 Seed 合并后，统一按 `a.name.localeCompare(b.name)` 排序执行，与插件注册顺序无关；`packageName` 仅用于历史表归属与警告展示。
- 同一连接内始终**先运行全部待执行 Migration，再运行待执行 Seed**。
- 已发布的 Seed 不可原地修改、不可插队，且**不提供 rollback、refresh、truncate 或 repeatable 模式**；需要追加或纠正默认数据时，新增时间戳更晚的 Seed 文件。
- **旧版目录兼容**：若默认连接未显式配置 `directory` 或 `sources` 且仅存在旧路径 `database/seeds/`，会自动兼容；若同时存在 `database/seeds/` 与 `database/<default>/seeds/`，规划阶段直接报错。

### defineSeed() 选项

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  sample: false,
  transaction: 'auto',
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

`SeedDefinition` 支持的全部选项如下：

| 选项 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | `string` | 是 | Seed 唯一标识，必须与去掉扩展名后的文件名一致 |
| `run` | `(ctx: SeedContext) => Promise<void>` | 是 | 数据初始化逻辑 |
| `sample` | `boolean` | 否（默认 `false`） | 设为 `true` 时标记为可选示例 Seed，仅在启用示例数据时运行 |
| `transaction` | `true \| false \| 'auto'` | 否（默认 `'auto'`） | 控制该 Seed 是否包裹在独立事务中执行 |

### SeedContext 属性、container 双 Token 白名单与事务语义

`run(context)` 收到的 `SeedContext` 提供以下受限能力：

| 属性 | 类型 | 用途与使用边界 |
| --- | --- | --- |
| `repository(name)` | `(collection: string) => Repository` | **默认推荐工具**，绑定当前 Seed 连接（或事务连接），自动处理逻辑名、关系写入、方言字段编解码与时间戳；写入**不触发** `onRepositoryMutation` 事件 |
| `query` | `QueryAdapter` | 底层行级查询与写入，用于 `repository` 无法表达的场景（如无 Collection 对应的物理表） |
| `connection` | `SeedConnection` | 与 `MigrationConnection` 同构的受限连接（`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()`），不暴露 `collections` |
| `config` | `DatabaseTaskConfig` | 只读应用配置快照（提供 `config.get(key)`） |
| `container` | `ServiceResolver` | 应用态**仅放行 `idGeneratorToken` 与 `secretsServiceToken`**，解析 `databaseManagerToken` 或任何业务服务都会抛出 `Service "..." is not allowed in migrations or seeds.` |

**没有 `builder`**：`SeedContext` 刻意不暴露 `CollectionBuilder`。如果目标表、列或唯一约束尚不存在，应先编写 [数据库迁移](migrations.md)。

**单 Seed 独立事务与失败语义**：

- `transaction: 'auto'`（默认）与 `transaction: true` 会为**每一条** Seed 开启独立事务（`connection.transaction(..., { collectionCache: 'isolated' })`），数据写入与 `__nocobase_seeds` 记录更新在同一个事务内提交或回滚。
- 某条 Seed 抛错时，其自身变更与历史记录一起回滚，并**立即中止后续 Seed**；修复故障后再次执行会从失败的这一条继续。
- 设为 `transaction: false` 时不使用事务包裹，失败时已写入的部分数据不会自动回滚且不写历史，代码必须自身具备重试幂等性。

---

## 编写幂等基础 Seed

### 仅不存在时插入 vs upsertOne 覆盖更新

不要把「Seeder 会根据 `__nocobase_seeds` 跳过已执行文件」当成写入逻辑本身幂等。如果历史表被清空、迁移合并或脚本重放，Seed 代码必须依然能安全重复执行。始终在表上为业务自然键建唯一约束，再按数据是否允许管理员在界面修改选择写入策略：

- **允许管理员后续修改的记录（例如状态显示名称、默认分组）**：按业务键先查后插，已存在时跳过，避免覆盖线上自定义内容（见上节 `orderStatuses` 示例）。
- **系统强约束的内置元数据或费率字典**：使用 `repository.upsertOne()` 按唯一业务键同步：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612020001_default_currencies',
  async run({ repository }) {
    const currencies = repository('currencies');
    for (const item of [
      { code: 'USD', symbol: '$', precision: 2 },
      { code: 'CNY', symbol: '¥', precision: 2 },
      { code: 'JPY', symbol: '¥', precision: 0 },
    ]) {
      await currencies.upsertOne({
        filter: { code: item.code },
        create: item,
        update: { symbol: item.symbol, precision: item.precision },
      });
    }
  },
});
```

### 使用 repository() 写入关联与嵌套数据

安装数据按 Collection 语义组织时，直接通过 `context.repository()` 的关联写入创建父子记录或连接多对多关系，无需手动维护中间表与方言编码：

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

与迁移一致，Seed 中通过 `context.repository()` 写入的记录不会触发 [数据变更事件](events.md)（底层经 `unobservedRepository` 静默包装），防止安装结果受未启动或可选业务监听器的副作用影响。

### 何时回退到 query 与非事务模式

- **使用 `query`**：仅在需要读取或写入没有注册 Collection 的内部物理表时使用（如读取系统辅助表决定初始配置），常规业务表优先使用 `repository()`。
- **使用 `idGeneratorToken`**：需要显式生成 Snowflake 主键时，从 `context.container.resolve(idGeneratorToken)` 获取。
- **使用 `transaction: false`**：仅在单条 Seed 需要写入大批量分片数据或执行目标数据库限制的长事务操作时使用，并确保按唯一键幂等。

---

## 示例数据与 sampleDataToken

### 数据库层示例 Seed（`sample: true`）

不需要调用业务服务的虚构记录（订单、客户、工单样本等）放在同一个 `database/<connection>/seeds/` 目录下，设置 `sample: true`：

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

当示例数据需要创建演示账号、分配角色范围或触发其他插件的业务服务时，从 `@nocobase/app-server/sample-data` 解析 `sampleDataToken`，在 `ServiceProvider` 的 `register()` 或 `boot()` 阶段注册任务：

```ts
import type { Application } from '@nocobase/app-server';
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
          // 此时必需基础 Seed 已运行完毕，对应的权限集 ID 已就绪
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> 插件注册 `sampleDataToken` 时，建议在 `name` 中带上包或模块前缀（如 `sales/demo-users`）。`sampleData.register()` 在整个应用内禁止重名，重复注册会立即抛错。

### 启动时机、账本前缀、失败隔离与 autoRun 前置条件

理解 `sampleDataToken` 的 5 条运行时规则，有助于排查「示例数据为什么没跑」：

1. **执行时机**：在 `Application.start()` 流程末尾，等所有 Provider 依次完成 `register()`、`boot()`、路由挂载、`start()` 与 `ready()` 之后才执行 `buildSampleData()`。因此回调中可安全调用任意已启用插件的业务 Service，且所有必需基础 Seed（含角色与权限集）都已写入完成。
2. **统一写入默认连接账本**：应用级示例任务执行成功后，通过 `sampleDataRecordName(name)` 以 **`sample-data:<name>`** 为名写入默认连接的 `__nocobase_seeds` 表（`status = 'executed'`，`checksum` 记为 `entry:<name>`，最长截断至 128 字符），后续启动自动跳过。
3. **关闭示例数据时不写历史**：`app.sampleData` 为关闭状态（默认）时，无论是 `sample: true` 数据库 Seed 还是 `sampleDataToken` 注册项，都会直接跳过并**保持 `__nocobase_seeds` 历史表不动**（不再写入新的 `skipped` 记录）；日后一旦开启 `APP_SAMPLE_DATA=true` 或执行 `pnpm nocobase db sample`，所有未执行项以及旧版历史留下的 `status = 'skipped'` 条目都会补跑并记录为 `'executed'`。
4. **单条失败隔离**：应用级示例任务在 `SampleDataService.run()` 中逐条 `try/catch`。某一条抛错**不会中断应用启动或阻塞其他注册项**，而是记录错误日志并留在 `failed` 列表中，不写历史表，允许修复后通过 `pnpm nocobase db sample` 重试。
5. **隐藏前置条件（默认连接 `seeds.autoRun`）**：`DatabaseProvider.boot()` 仅在**默认连接的 `seeds.autoRun` 允许自动执行**且启动 Seed 任务顺利完成（含无 `seeds/` 目录的跳过场景）时，才会调用 `sampleData.prepare(...)` 绑定账本。如果默认连接配置了 `database.connections.main.seeds.autoRun: false`，则 `sampleDataToken` 不会被准备，启动阶段与 `db sample` 都不会运行应用级示例任务。

---

## 应用配置与 CLI 命令参考

### `connections.<name>.seeds` 完整配置项与 `app.sampleData`

Seed 配置按连接声明在 `server/config/database.ts` 或 `config.yml` 的 `database.connections.<name>.seeds` 下。顶层的 `database.seeds` 已标注 `@deprecated`（仅兼容默认连接，新项目不应使用，且不可与连接级 `directory`/`sources` 冲突配置）。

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

`AppDatabaseSeedConfig` 支持的全部配置项如下：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `directory` | `string` | `database/<connection>/seeds` | Seed 目录路径（相对路径按应用根目录解析）；与 `sources` 互斥 |
| `sources` | `readonly SeedSource[]` | 未设置 | 显式声明多个应用 Seed 来源；与 `directory` 互斥 |
| `packageName` | `string` | 应用 `package.json` 的 `name` | 记录在 `__nocobase_seeds.package_name` 列中的包名 |
| `autoRun` | `boolean` | 默认连接 `true`，其余连接 `false` | 控制应用启动时 `DatabaseProvider.boot()` 是否自动执行该连接的 Seed |
| `tableName` | `string` | `'__nocobase_seeds'` | 自定义 Seed 历史表名 |
| `lockTableName` | `string` | `'__nocobase_seed_lock'` | 自定义 Seed 并发锁表名 |
| `extensions` | `readonly string[]` | `['.js', '.mjs', '.cjs', '.ts']` | 允许加载的文件扩展名列表 |
| `onChecksumMismatch` | `'warn' \| 'error'` | `'warn'` | 已执行 Seed 的源码文件校验和发生变化时的处理策略 |

> 与迁移不同，**Seed 没有 `onMissingSource` 策略**：历史表中其他未参与包的记录默认允许存在（支持插件按需启停）；但如果显式配置了 `directory` 或 `sources` 且目标目录不存在，规划阶段会直接报错，不会延迟到执行期判断。

示例数据开关可通过 `config.yml` 的 `app.sampleData: true` 或环境变量 `APP_SAMPLE_DATA=true` 开启（默认模板的 `server/config/app.ts` 已声明该环境变量映射）。生产环境务必保持关闭。

### CLI 命令中的 Seed 行为

| 命令 | 对必需 Seed 的行为 | 对示例数据（`sample: true` 与 `sampleDataToken`）的行为 |
| --- | --- | --- |
| `pnpm nocobase db apply` | 在每个选定连接的迁移之后按顺序运行待执行必需 Seed；支持 `--dry-run` 预览 | 当 `app.sampleData` 关闭（默认）时跳过 `sample: true` 数据库 Seed（记入 `skippedSamples`）；**开启 `APP_SAMPLE_DATA=true` 时会一并运行待执行的 `sample: true` 数据库 Seed**；不启动应用，不运行 `sampleDataToken` |
| `pnpm nocobase db sample` | 不运行普通必需 Seed | 仅限开发环境；补跑选定连接待执行的 `sample: true` 数据库 Seed，随后无端口启动应用并补跑所有待执行的 `sampleDataToken` 注册项 |
| `pnpm nocobase db rollback` | 不回退也不重跑 Seed（Seed 没有 `down()`） | 不操作示例数据 |
| `pnpm nocobase db redo` | 回退最近一批迁移后重跑迁移和待执行 Seed（已记录的 Seed 不会重跑） | 随 `app.sampleData` 设置决定是否执行待运行 `sample: true` 数据库 Seed |
| `pnpm nocobase db repair` | 将 `status = 'executed'` 且源码发生漂移的 Seed 校验和对齐到当前源码，不执行代码 | 仅对齐已执行过的 `sample: true` 文件校验和；忽略 `skipped` 记录与 `sampleDataToken` 写入的 `entry:*` 账本项 |
| `pnpm nocobase db reset` | 清空受管理 Schema（含 `__nocobase_seeds`）后重跑全部迁移与必需 Seed | 随 `app.sampleData` 设置决定是否运行 `sample: true` 数据库 Seed；重置后如需补跑应用级示例，启动时传 `APP_SAMPLE_DATA=true` 或执行 `pnpm nocobase db sample` |
| `pnpm nocobase db unlock` | 同时检查并释放选定连接的迁移锁与 Seed 锁（活跃锁需 `--force`） | 覆盖 `__nocobase_seed_lock` |

常用命令示例：

```bash
# 仅运行迁移与必需 Seed（确认 APP_SAMPLE_DATA 未开启）
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# 开发环境启动时一并加载全部待运行示例数据（含 sample: true 与 sampleDataToken）
APP_SAMPLE_DATA=true pnpm dev

# 在已有开发库上按需补跑所有尚未执行的示例 Seed 与应用级示例数据
pnpm nocobase db sample
pnpm nocobase db sample --all --json

# 对齐仅因格式化或注释改动导致的 Seed 校验和漂移
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

### `db sample` 两阶段执行链路、开发环境护栏与状态码

`pnpm nocobase db sample` 支持 `--connection <name>`、`--all`（两者互斥）与 `--json`，执行时严格遵循以下护栏与两阶段流程：

1. **开发环境护栏**：仅允许在源码开发目录运行。如果在构建后的部署目录（`dist/`）下执行，会直接抛出错误码 `DEVELOPMENT_ONLY` 拒绝执行。
2. **阶段一（数据库示例 Seed）**：调用 `runAppDatabaseTasks({ kind: 'seeds', operation: 'sample' })`，在选定受管理连接上通过 `Seeder.runSamples()` 执行所有尚未执行（含旧版 `skipped`）的 `sample: true` 文件，无视 `app.sampleData` 当前开关。若该阶段失败，直接中止并返回错误。
3. **阶段二（应用级示例数据）**：无 HTTP 监听端口地调用 `app.start()` 初始化全部 Provider 与业务服务，随后对 `sampleDataToken` 调用 `service.rerunSkipped()` 与 `service.run()` 执行所有尚未执行的注册项，完成后关闭应用。
4. **CLI 状态码**：若阶段二有部分 `sampleDataToken` 注册项失败，命令仍输出成功列表与失败警告，并将状态标记为 `partial-success`；若两个阶段均无任何新执行项，则状态为 `success-noop`。

---

## 历史表、校验和与并发锁机制

### `__nocobase_seeds` 表结构与旧版 `skipped` 兼容

Seed 使用独立于迁移的历史表 `__nocobase_seeds`（因为 Seed 不支持批次与回退，没有 `batch` 列，但多了 `status` 列）：

| 列名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | 自增整数 | 主键 | 递增序号 |
| `package_name` | `varchar(191)` | 非空 | 来源包名（应用名或插件包名） |
| `name` | `varchar(191)` | 非空、唯一 | 文件 Seed 为文件名主体；应用级示例为 `sample-data:<name>` |
| `checksum` | `varchar(128)` | 非空 | 文件 Seed 为 64 位 SHA-256；通过 `record()` 写入的非文件项为 `entry:<name>` |
| `executed_at` | `datetime` | 非空 | 执行记录时间 |
| `duration_ms` | 整数 | 可空 | 执行耗时（毫秒） |
| `status` | `varchar(16)` | 可空（默认 `'executed'`） | `'executed'` 表示已成功执行；`'skipped'` 仅用于兼容早期版本留下的跳过记录，兼容期旧行若为 `null` 按 `'executed'` 读取 |

当旧库中存在 `status = 'skipped'` 的示例 Seed 记录时，之后启用 `app.sampleData` 或运行 `db sample` 会重新执行该 Seed，并在同一事务中将原记录原地更新为 `status = 'executed'` 与最新校验和，不会产生重复历史行。

### `.manifest.json` 指纹、`onChecksumMismatch` 与 `db repair`

Seed 与迁移共用同一套 `.manifest.json`（`version: 1`）构建产物校验机制：

- 源码态（`.ts`）直接按文件内容计算 SHA-256；编译发布的插件包会校验每个 `.js`/`.mjs`/`.cjs` 末尾的 `// @nocobase/task-manifest v1` 标记与 `artifactChecksum`，并用 `sourceChecksum` 写入与比对历史表。
- 旧版未封包产物写入的历史哈希（`legacyChecksum`）匹配时会透明原地升级为 `sourceChecksum`。
- 仅对 `status = 'executed'` 的历史记录执行校验和比对。发现源码漂移时，`onChecksumMismatch: 'warn'`（默认）记录告警后继续，`'error'` 直接抛错中止；确认变更未改变语义后可用 `pnpm nocobase db repair` 通过 CAS 条件更新重写历史表校验和（不重新执行 Seed）。

### `__nocobase_seed_lock` 并发锁与程序化 Seeder API

Seed 执行期间通过默认锁表 `__nocobase_seed_lock`（结构与迁移锁完全一致）防止并发重入：等待超时默认 `30s`（退避 `50ms..500ms`），持锁每 `5s` 刷新心跳，异常崩溃超过 `30s` 自动接管，超时抛 `TaskLockBusyError`（`code: 'TASK_LOCK_BUSY'`，CLI 映射为 `DATABASE_LOCKED`）。

在工具脚本或自定义集成中，可通过 `database.createSeeder(options)` 或 `createSeeder({ database, ...options })` 直接驱动 Seeder：

```ts
import { createSeeder } from '@nocobase/db';

const seeder = createSeeder({
  database,
  connection: 'main',
  sources: [
    { packageName: 'my-app', directory: 'database/main/seeds' },
    { packageName: '@acme/plugin-billing', directory: billingSeedsDir },
  ],
  sample: { enabled: false },
  onChecksumMismatch: 'error',
});

const result = await seeder.run();
console.log(result.executed, result.skipped, result.skippedSamples, result.warnings);
```

`Seeder` 实例提供以下 7 个方法：

| 方法 | 返回值 | 行为说明 |
| --- | --- | --- |
| `run()` | `Promise<SeedRunResult>` | 持锁执行全部待运行必需 Seed；仅在 `sample.enabled === true` 时同时运行待运行 `sample: true` Seed，返回 `{ executed, skipped, skippedSamples, warnings }` |
| `runSamples()` | `Promise<SeedSampleRunResult>` | 持锁执行所有尚未成功（含旧版 `skipped`）的 `sample: true` Seed，无视 `sample.enabled`，返回 `{ executed }` |
| `record(entry)` | `Promise<void>` | 为非文件任务（如 `sampleDataToken`）写入或更新一条历史记录，不执行代码，`checksum` 自动记为 `entry:<name>` |
| `repair(options?)` | `Promise<SeedRepairResult>` | 对齐 `status = 'executed'` 记录的校验和；`options` 支持 `{ dryRun?: boolean }`，返回 `{ repaired, dryRun }` |
| `history()` | `Promise<SeedHistoryRecord[]>` | 按执行先后返回全部历史记录；只读，历史表不存在时返回 `[]` 且不建表 |
| `lock()` | `Promise<TaskLockState \| undefined>` | 读取当前 Seed 锁状态；只读，锁表不存在时返回 `undefined` 且不建表 |
| `unlock(options?)` | `Promise<TaskLockReleaseResult>` | 释放 Seed 锁；活跃锁需 `{ force: true }`，返回 `{ released, lock, reason }` |

配套静态工具函数：`loadSeeds(options)` 与 `validateSeeds(directoryOrOptions)` 可在不连接数据库的情况下校验全部 Seed 文件的导出、命名、唯一性与 `.manifest.json` 完整性；`CreateSeederOptions.taskFilter` 可在保留完整来源做校验和检查的前提下筛选本次要执行的待运行子集。

---

## Seed 与示例数据测试

### 使用 `createDatabaseTest()` 验证首次写入、重复运行、事务回滚与真幂等

应用与插件测试统一从 `@nocobase/app-testing/server` 导入 `createDatabaseTest()`（独立数据库包可从 `@nocobase/db-testing/vitest` 导入）。重点验证四件事：静态文件合法性、首次写入与重跑不覆盖自定义字段、独立历史表下的真业务幂等、以及 `sample: true` 的开关行为。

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

  test('writes required defaults once and stays idempotent without history', async ({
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

    // 模拟管理员在界面重命名状态标题
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: '草稿中' } });

    // 2. 再次执行：通过历史跳过
    const second = await seeder.run();
    expect(second.executed).toEqual([]);

    // 3. 换用空历史表重放：证明写入逻辑本身幂等且不覆盖自定义标题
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

    // 4. 按需运行示例 Seed
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

如需验证失败回滚，可在临时测试目录放入一条先写入一行再主动 `throw new Error('boom')` 的 Seed，断言 `seeder.run()` 抛错后目标表行数与 `seeder.history()` 均保持为空。

### 使用 `createAppTest()` 验证 `sampleDataToken` 应用级示例

应用级示例数据依赖完整的应用启动链路与业务 Service，应使用 `@nocobase/app-testing/server` 的 `createAppTest()`，在隔离测试库上开启 `app.sampleData: true` 验证端到端结果与账本记录：

```ts
import { createAppTest } from '@nocobase/app-testing/server';
import { sampleDataRecordName } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { describe, expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { sampleData: true },
  },
});

describe('sales sample data', () => {
  test('provisions demo user through Users service and records ledger entry', async ({
    app,
    database,
  }) => {
    const users = app.container.resolve(userManagementServiceToken);
    const page = await users.list({ search: 'alice@example.com' });
    expect(page.items.some((u) => u.email === 'alice@example.com')).toBe(true);

    const history = await database
      .createSeeder({ directory: 'database/main/seeds' })
      .history();
    const record = history.find(
      (item) => item.name === sampleDataRecordName('sales/demo-users'),
    );
    expect(record?.status).toBe('executed');
  });
});
```

通过 `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...` 可将同一套 Seed 与示例数据测试无缝切换到 PostgreSQL、MySQL 等目标方言执行。更多隔离测试配置见 [测试](../testing.md)。
