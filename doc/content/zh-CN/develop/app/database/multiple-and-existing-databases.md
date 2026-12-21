---
title: 多数据库连接与接入已有数据库
metaDescription: 在 NocoBase 3 中配置多个受管理连接与 external 外部数据库连接，按连接组织迁移与手写元数据，在业务服务中显式选择连接，并遵守跨连接事务与权限边界。
---

一个应用可以同时使用多个数据库连接，既可以包含由应用管理结构的受管理连接（`managed`），也可以接入由 CRM、ERP 等外部系统维护结构的已有数据库（`external`）。连接名称对应 `database/<连接名>/`，不是业务模块名或租户自动隔离规则。

## 受管理连接与外部连接的区别

每个连接通过 `schemaManagement` 声明表结构所有权：

| 模式 | 结构所有权与运行时行为 |
| --- | --- |
| `managed` | 应用拥有表结构。迁移和 Seed 位于 `database/<连接名>/migrations/` 与 `seeds/`。每个物理库或 schema 只能对应一个受管理连接，重复指向同一目标会在执行任务前被拒绝。 |
| `external` | 外部系统拥有表结构。框架读取已有物理结构并叠加 `database/<连接名>/metadata/` 下的手写元数据。应用启动和 `--all` 会跳过迁移与 Seed；显式对外部连接执行迁移、Seed 或 Builder DDL 会报错。 |

`external` 定义的是结构管理边界，不是只读权限开关。实际记录能否读写仍取决于数据库账号权限与应用授权。

## 配置多个数据库连接

在 `server/config/database.ts` 中保留现有配置，并添加命名连接（例如受管理连接 `analytics` 和外部连接 `externalCrm`）。参与数据库任务的连接名只能包含字母、数字、下划线或连字符：

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
      analytics: {
        dialect: 'sqlite',
        filename: paths.storage('analytics.sqlite'),
        schemaManagement: 'managed',
        migrations: { autoRun: false },
        seeds: { autoRun: false },
      },
      externalCrm: {
        dialect: 'sqlite',
        filename: paths.storage('external-crm.sqlite'),
        schemaManagement: 'external',
        naming: { underscored: true, tablePrefix: 'crm_' },
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

配置时需要注意以下规则：

- **独立目标**：使用不同的文件或数据库实例，避免两个受管理连接指向同一物理库或 schema。主机别名、符号链接或更换历史表名都无法隔离集合元数据与结构所有权；外部连接不受重复所有权校验限制。
- **环境变量前缀**：`connectionEnvironment('main')` 仅将 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL` 和 `DB_FILENAME` 绑定到 `main`。新增连接应声明独立前缀（如 `connectionEnvironment('analytics', 'DB_ANALYTICS')`）并合并到同一个 `env` 对象中。部署配置（`config.yml`）和环境变量会覆盖代码默认值，执行命令前应核对最终生效目标。见[应用配置与密钥](../engineering/configuration-and-secrets.md)。
- **驱动自动加载**：官方方言包（`@nocobase/db-*`）安装到应用 `dependencies` 并在配置中指定 `dialect` 后，应用会在 `resolveDatabaseConfig()` 阶段按需自动加载，无需显式注册 `drivers`。自定义方言仍需在 `drivers` 中显式注册。见[数据库配置与版本兼容](database-configuration-and-compatibility.md)。
- **默认连接作用**：不要为了查询 `analytics` 或 `externalCrm` 而修改 `database.default`。插件迁移、插件 Seed 以及未显式指定连接的默认读写都跟随 `database.default`。

## 为受管理连接组织迁移与 Seed

按连接名称维护迁移和 Seed 目录：

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

创建目录本身不会注册连接，目录名必须与 `server/config/database.ts` 中的配置一致；没有应用自有任务的连接无需创建空目录。每个受管理连接维护各自的表结构、记录和执行历史。

创建 `database/analytics/migrations/202611040003_create_analytics_events.ts`：

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202611040003_create_analytics_events',
  async up({ builder }) {
    await builder.createCollection('events', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('name', { length: 120 }).notNull();
      collection.datetime('createdAt').notNull();
      collection.index('createdAt');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('events');
  },
});
```

需要初始数据时，把 Seed 放入 `database/analytics/seeds/`；详见[建表迁移与初始化数据](migrations-and-seeds.md)。

### 对指定连接执行变更

```bash
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics
pnpm nocobase collections generate --connection analytics --check
```

应用启动时，默认连接默认自动运行迁移和 Seed，其他连接默认 `autoRun: false`。当多个连接开启自动执行时，启动顺序为先执行默认连接，再按连接名升序执行其他连接，同一连接内先执行迁移再执行 Seed。

手动命令忽略 `autoRun`。`--all` 与 `--connection` 互斥；`pnpm nocobase db apply --all --json` 会按启动顺序处理全部受管理连接、跳过外部连接，并在首次失败时停止（不会回滚前面已完成的连接）。完整选项见[命令行参考](../../reference/cli.md)。

## 接入已有数据库

当物理结构由其他系统维护时，先与数据库维护方确认表名、字段、主键和业务含义。假设外部 CRM 数据库中已有以下物理对象：

- `crm_customers`：`id`、`display_name`、`email`
- `crm_orders`：`id`、`order_no`、`customer_id`（关联 `crm_customers.id`）

元数据文件只用于描述这些对象，不能创建物理表。

### 配置命名映射与手写元数据

在 `externalCrm` 上设置 `naming: { underscored: true, tablePrefix: 'crm_' }` 后，物理表 `crm_orders` 映射为逻辑集合 `orders`，列 `customer_id` 映射为逻辑字段 `customerId`。元数据和 Repository 统一使用这些逻辑名。

应用运行时默认为外部连接读取 `database/<连接名>/metadata/<集合名>.json`。如需更改目录，可配置连接级 `metadataStore` 或全局 `database.metadataStore`，但不得指向自动生成的 `collections/` 目录。独立使用 `@nocobase/db` 的脚本需要显式配置 metadata store，见[数据库引擎](../../framework/database-engine.md)。

创建 `database/externalCrm/metadata/customers.json`：

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM customers",
  "fields": {
    "displayName": {
      "title": "Display name"
    },
    "email": {
      "title": "Email address"
    }
  }
}
```

创建 `database/externalCrm/metadata/orders.json`：

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM orders",
  "fields": {
    "orderNo": {
      "title": "Order number"
    }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Customer"
    }
  }
}
```

标题和字段说明用于补充物理结构中缺失的信息；`customer` 关联仅描述已有字段的关联关系，不会创建列、外键或修复历史数据，`foreignKey` 与 `targetKey` 必须与逻辑字段名一致。这些手写 JSON 文件应提交到版本库，不要编辑自动生成的 `collections/` 文件来保存配置。

### 刷新 Collection 信息

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

生成结果位于 `database/externalCrm/collections/`，融合了物理结构与手写元数据。修改元数据或外部系统调整表结构后，应重新生成并检查逻辑集合名、字段和关联，同时重新加载运行中的应用以刷新缓存。缺少字段时需由外部系统维护方处理，不能对外部连接添加应用迁移。

## 在业务服务中显式选择连接

从应用容器解析 `DatabaseManager`，结合当前操作的授权策略 `RepositoryPolicy`，显式指定非默认连接：

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function listAnalyticsEvents(
  database: DatabaseManager,
  policy: RepositoryPolicy,
) {
  return database.connection('analytics').repository('events')
    .withPolicy(policy)
    .findMany({
      select: (s) => s.fields('id', 'name', 'createdAt'),
      sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
      limit: 20,
    });
}
```

查询包含关联的外部连接数据也遵循相同模式，要求策略同时允许查询订单字段及 `customer` 关联字段：

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export async function listCrmOrders(
  database: DatabaseManager,
  policy: RepositoryPolicy,
) {
  return database.connection('externalCrm').repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) => s.fields('id', 'orderNo')
        .include('customer', (customer) => customer.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

`database.repository('events', 'analytics')` 同样可显式选择连接。省略连接名时会回落到 `database.default`，在两个连接存在同名表时尤其容易出错。不要在每次请求中创建新的数据库管理器或连接池。

如果仅需只读访问外部库，应同时收紧数据库账号权限与应用开放操作。`include()` 不授予关联读取权限；若订单与客户需要不同的业务范围，应分别绑定策略查询，见[查询与仓储操作](querying-and-repositories.md)。新增连接或元数据不会自动暴露 HTTP 接口，如需暴露接口，按[HTTP 路由与接口](../server/routes-and-apis.md)显式声明 `connection: 'externalCrm'`、允许的操作与权限策略。

## 跨连接边界

- **事务范围**：事务仅覆盖所在连接。在 `main` 事务中同时写入 `main` 与 `analytics` 并不具备原子性，需设计显式补偿或异步同步机制，详见[事务与并发控制](transactions-and-concurrency.md)。
- **禁止跨连接关联**：不要把跨两个连接的数据组合当成普通 Collection 关联查询，应按连接分别查询后在业务服务中组合结果。
- **统一权限校验**：新增受管理连接和外部连接同样必须绑定业务授权策略。

## 验证

- 确认只执行 `analytics` 迁移时 `main` 保持不变，且在两个连接存在同名表时，显式查询仍命中正确目标。
- 针对外部连接，使用真实账号验证逻辑名与物理名映射、字段与关联查询、空关联与外部删除记录处理，以及预期的写入限制。
- 确认框架拒绝在外部连接上运行 Builder DDL、迁移和 Seed，且业务代码未通过底层客户端绕过结构管理边界。
- 使用 `pnpm nocobase config check` 检查连接配置，并在上线前用实际部署数据库方言验证数据类型、主键、权限与迁移。
