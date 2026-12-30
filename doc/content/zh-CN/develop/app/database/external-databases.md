---
title: 多数据库与外部数据库
metaDescription: 在 NocoBase 3 中配置多个数据库连接与接入已有外部数据库（external）：区分 managed 与 external 模式，通过 config.yml 与 connectionEnvironment() 添加命名连接，为外部库编写元数据与命名映射，并在业务代码和接口中显式选择连接。
---

一个 NocoBase 3 应用可以同时连接多个数据库：既可以额外挂载由本应用维护表结构的受管理数据库（`managed`），也可以接入由 CRM、ERP 等外部系统维护结构的已有数据库（`external`）。连接名称对应 `database/<连接名>/` 目录，仅参与数据库任务与集合组织，不是业务模块名或租户隔离规则。

## 两种连接模式：`managed` 与 `external`

每个连接通过 `schemaManagement` 声明表结构所有权：

| 模式 | 结构所有权 | 运行时与 CLI 行为 |
| --- | --- | --- |
| `managed`（默认） | 本应用拥有表结构 | 在 `database/<连接名>/migrations/` 与 `seeds/` 维护迁移和初始数据；每个物理库或 schema 只能对应一个受管理连接，重复指向同一目标会被拒绝 |
| `external` | 外部系统拥有表结构 | 框架读取已有物理表结构，叠加 `database/<连接名>/metadata/` 下的手写元数据；启动与 `db apply --all` 自动跳过该连接，显式执行迁移、Seed 或 Builder DDL 会报错 |

> [!IMPORTANT] `external` 不是只读权限开关
> `schemaManagement: 'external'` 只禁止应用修改物理表结构（DDL），不会阻止数据写入。如需限制外部库只读，请同时收紧数据库账号权限（仅授 `SELECT`）以及应用层的授权策略与接口操作范围。

## 添加命名连接

连接名只能包含字母、数字、下划线或连字符（如 `analytics`、`externalCrm`）。

### 1. 在 `config.yml` 中声明连接

新增连接可以直接写在 `config.yml` 的 `database.connections` 下（对应数据库驱动需已安装在应用生产 `dependencies` 中，见 [数据库连接配置](connections-and-dialects.md)）：

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # 场景 A：本应用额外管理的数据库（如统计库）
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # 密码通过环境变量 DB_ANALYTICS_PASSWORD 注入
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # 场景 B：接入由外部系统维护结构的已有数据库
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # 密码通过环境变量 DB_EXTERNAL_CRM_PASSWORD 注入
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. 在 `server/config/database.ts` 中绑定独立环境变量（按需）

默认的 `connectionEnvironment('main')` 只把 `DB_*` 环境变量绑定到 `main`。如果需要为新增连接提供独立的环境变量前缀（如 `DB_ANALYTICS_*`、`DB_EXTERNAL_CRM_*`），或在代码层预设连接默认值，编辑 `server/config/database.ts`：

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

配置多连接时牢记三条底线：

- **不要为了查询其他库而修改 `database.default`**：插件迁移、内置表以及未显式指定连接的默认读写都跟随 `database.default`。
- **两个 `managed` 连接不得指向同一物理库或 schema**：不同主机别名、软链接或修改迁移历史表名都无法隔离集合所有权；`external` 连接不受此限制。
- **修改配置后先体检**：执行 `pnpm nocobase config check` 验证所有新增连接的驱动与连通性。

## 场景一：接入已有外部数据库（`external`）

假设外部 CRM 库中已有两张物理表：

- `crm_customers`：`id`、`display_name`、`email`
- `crm_orders`：`id`、`order_no`、`customer_id`（关联 `crm_customers.id`）

接入按以下三步完成：

### 第 1 步：配置命名映射（`naming`）

在 `externalCrm` 连接上配置 `naming: { underscored: true, tablePrefix: 'crm_' }` 后，框架会自动把物理表 `crm_orders` 映射为逻辑集合 `orders`，把物理列 `customer_id` 映射为逻辑字段 `customerId`。后续元数据和 Repository 查询统一使用逻辑名。

### 第 2 步：编写手写元数据（`metadata/`）

应用运行时默认读取 `database/<连接名>/metadata/<逻辑集合名>.json` 来补充物理库中缺失的标题、说明与逻辑关联（也可通过连接级 `metadataStore` 改路径，但不得指向生成的 `collections/` 目录）。元数据文件**只描述已有结构，不会创建表、列或外键**，应提交到 Git。

新建 `database/externalCrm/metadata/customers.json`：

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM 客户",
  "fields": {
    "displayName": { "title": "客户名称" },
    "email": { "title": "联系邮箱" }
  }
}
```

新建 `database/externalCrm/metadata/orders.json`（`foreignKey` 与 `targetKey` 使用映射后的逻辑字段名）：

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM 订单",
  "fields": {
    "orderNo": { "title": "订单编号" }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "所属客户"
    }
  }
}
```

### 第 3 步：生成集合视图并在外部改表后刷新

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

该命令会融合外部库物理结构与手写元数据，输出到 `database/externalCrm/collections/`（不要手动编辑 `collections/` 下的生成文件）。

> [!TIP] 外部系统修改表结构后如何同步
> 当外部系统增删表或字段后，先按需同步 `database/externalCrm/metadata/*.json`，再重新执行 `pnpm nocobase collections generate --connection externalCrm`，最后重启运行中的应用以刷新内存缓存。缺少字段需由外部系统维护方处理，不能对 `external` 连接添加应用迁移。

## 场景二：维护额外受管理数据库（`managed`）

对于本应用管理的额外数据库（如 `analytics`），按连接名建立独立目录：

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

目录名必须与配置中的连接名一致，无任务的连接无需建空目录。编写迁移和 Seed 的语法与主库完全一致（见 [数据库迁移](migrations.md) 与 [初始数据与示例数据](seeds.md)），执行命令时通过 `--connection` 指定目标连接：

```bash
# 仅预览并执行 analytics 连接的迁移与 Seed（不影响 main）
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# 刷新该连接的集合视图校验
pnpm nocobase collections generate --connection analytics --check

# 按顺序执行所有受管理连接（先默认连接，再按连接名升序；自动跳过 external 连接，首次失败即停止）
pnpm nocobase db apply --all
```

应用启动时，默认连接（`main`）默认自动运行迁移和 Seed，其余连接默认 `autoRun: false`；手动运行 `db apply` 会忽略 `autoRun` 开关。

## 在业务代码与接口中显式选择连接

### 在服务端代码中查询

从应用容器解析 `databaseManagerToken`，通过 `db.connection('<连接名>')`（或简写 `db.repository('orders', 'externalCrm')`）显式指定连接，并绑定当前请求的授权策略 `RepositoryPolicy`：

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **始终显式传连接名**：省略连接名会回退到 `database.default`，在两个库存在同名表时极易查错库；切勿在请求处理函数中临时新建 `DatabaseManager` 或连接池。
- **关联查询权限校验**：`include('customer', ...)` 不会自动授予关联集合的读取权限，传入的 `policy` 必须同时覆盖订单字段和关联客户字段（详见 [Repository 读写](repositories.md)）。

### 在 HTTP 接口中显式暴露外部连接

添加连接或元数据不会自动暴露 HTTP 接口。如需对外开放标准查询接口，使用 `defineRepositoryApiRoutes()` 显式指定 `connection`、开放动作与只读策略（注意该函数本身不自带身份认证中间件，生产开放需配合认证与授权，完整用法见 [路由](../server/routes.md)）：

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## 跨连接边界

- **事务不跨连接**：事务只覆盖所在单个连接（例如 `db.connection('analytics').transaction(...)`）。在 `main` 的事务里同时写入 `analytics` 不具备跨库原子性，需要显式补偿或异步同步机制（详见 [事务](transactions.md)）。
- **不支持跨连接关联查询**：不要试图把分属两个连接的集合配置为关联关系直接 `include()`，应在业务服务中分别查询后再组合结果。
- **统一绑定业务授权**：无论 `managed` 还是 `external` 连接，暴露给前端或外部调用时都必须接入应用的身份认证与授权策略。

## 相关文档

- 主数据库驱动、连接参数与版本限制：[数据库连接配置](connections-and-dialects.md)
- 表结构定义、迁移与初始数据：[数据表与字段](collections.md)、[数据库迁移](migrations.md)、[初始数据与示例数据](seeds.md)
- Repository 读写、权限策略与事务：[使用 Repository 读写数据](repositories.md)、[事务](transactions.md)
- 暴露数据接口与服务端配置：[路由](../server/routes.md)、[服务端 › 配置](../server/configuration.md)
