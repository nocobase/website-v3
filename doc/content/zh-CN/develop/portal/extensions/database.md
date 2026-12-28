---
title: 数据库扩展
metaDescription: "在 NocoBase 3 门户的 server/plugin.ts 中声明命名数据库连接与多连接目录，遵循不可变迁移、nocobase-db-manifests 构建清单与安装初始化 Seed 规范，并掌握门户安装、升级、卸载期间的数据库执行语义与共享表单一归属原则。"
---

门户复用标准 NocoBase 3 服务端插件的数据库迁移、Seed 与多连接机制，但在命名连接声明、一次性安装初始化 Seed、生命周期执行时机以及共享表所有权上有门户专属约定。通用建表 API、查询语法与连接配置见[数据库扩展](../../plugins/extensions/database.md)和[数据库连接与方言](../../app/database/connections-and-dialects.md)；服务端路由与服务装配见[服务端扩展](server.md)，完整安装状态机见[生命周期与宿主](../lifecycle-and-host.md)。

## 在 `server/plugin.ts` 中声明命名数据库连接

门户在 `server/plugin.ts` 中通过 `defineServerPlugin` 的 `database.connections` 向宿主应用声明数据库任务来源：

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` 标识数据库任务的归属包，必须与 `package.json` 中的 `name` 一致。
- `baseDir` 是相对目录解析的绝对根目录：源码态指向门户包根目录，编译态（`dist/server/plugin.js`）指向 `dist/`。
- 不要在模块顶层导入时执行建表或写入数据，所有结构演进与初始化均应交给迁移和 Seed 任务。

### 为什么 `main: {}` 是刻意设计

`database.connections` 中的 `main: {}` **不是**连接字符串，**不是**待填写的凭据占位符，也**不会**替应用创建新数据库。它声明的是「本门户向宿主已有的命名连接 `main` 贡献数据库任务」，空对象表示采用相对于 `baseDir` 的约定目录：

```text
database/main/migrations/
database/main/seeds/
```

更一般地，任意命名连接 `<conn>` 的空对象条目默认指向 `database/<conn>/migrations/` 与 `database/<conn>/seeds/`。连接定义、数据库驱动、凭据与任务开关全部由宿主应用统一管理（参见[数据库扩展](../../plugins/extensions/database.md)和[数据库连接与方言](../../app/database/connections-and-dialects.md)）。如果需要保留既有的平面目录或历史路径，可以在连接条目中显式指定相对路径：

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

不要为了改用默认目录而移动或重命名已经执行过的迁移和 Seed 文件，否则会破坏历史记录与源码校验和。

### 声明额外的命名连接

当门户需要把业务数据写入宿主配置的独立数据库（例如名为 `warehouse` 的命名连接）时，在 `database.connections` 中增加对应键即可：

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

接入额外命名连接时须遵守以下约束：

- **先由宿主配置连接与驱动**：声明连接键不会自动创建数据库；宿主应用必须已在配置中定义该命名连接并安装对应方言驱动。
- **启动 `autoRun` 或完整任务计划**：门户安装时会校验并执行所有声明连接上的迁移与 Seed。若希望随应用启动自动执行，须为该连接开启迁移与 Seed 的 `autoRun`；否则应通过覆盖全部必需连接的完整数据库任务计划显式运行。
- **不支持跨库事务**：不同命名连接之间没有分布式事务。若某个连接的任务失败，门户保持不可用并保留各连接的执行历史，修复配置或任务错误后可从中断处安全重试（详见[生命周期与宿主](../lifecycle-and-host.md)）。

## 迁移、业务 Seed 与 `nocobase-db-manifests`

### 不可变约束与校验清单构建

门户的迁移与 Seed 遵循与应用插件相同的不可变规则和全局排序规则（详见[数据库迁移](../../app/database/migrations.md)和[初始数据与示例数据](../../app/database/seeds.md)）：

- **绝不修改或删除已执行的迁移与 Seed**：哪怕门户当前已被停用或卸载，源文件也必须完整保留在门户包内。后续升级、重新安装和启动校验都需要重新比对这些文件的任务名与源码 SHA-256 校验和。
- **保留 `nocobase-db-manifests` 构建步骤**：脚手架生成的 `package.json` 构建脚本会在 TypeScript 编译后生成数据库清单，使编译后的 `dist/` 产物继续携带源文件的任务标识与校验和，请勿删除：

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### 安装初始化 Seed 与业务 Seed 的分工

脚手架会为新门户生成 `database/main/seeds/portal_<id>_installation.ts`，调用 `@nocobase/app-plugin-multi-portal/server` 导出的 `seedPortalInstallation`：

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **一次性幂等初始化**：`seedPortalInstallation(context, manifest, false)` 仅在 `portalInstallations` 表中尚无该门户记录时插入一条默认未安装（`installed: false`）的初始行；如果记录已存在，绝不会覆盖当前的安装状态或启停配置。
- **不要改成强制启动安装**：不要编辑已执行过的安装初始化 Seed 来重置门户或强制每次启动都重新安装。如果独立宿主需要在全新数据库首次初始化时预装若干门户，应在宿主自有的初始化 Seed 中控制（详见[生命周期与宿主](../lifecycle-and-host.md)）。
- **区分必需业务 Seed 与演示数据**：业务 Seed 只放门户运行所必需的稳定字典或基础配置记录，且必须保证重放幂等；演示或测试样例数据不应写入无条件执行的生产 Seed，而应放入显式示例初始化流程或测试夹具。

## 门户生命周期中的数据库执行与表归属

### 安装、升级与卸载的数据库语义

门户的数据库任务受多门户生命周期锁保护并与门户安装状态严格联动（完整六态状态机与失败重试机制见[生命周期与宿主](../lifecycle-and-host.md)）：

| 生命周期阶段 | 数据库执行行为 |
| --- | --- |
| **安装** | 先校验前置门户依赖均已安装，再对本门户声明的全部命名连接依次执行待运行的迁移与 Seed，全部完成后才调用 `start(onStop)` |
| **重启升级** | 应用重启时，仅对已处于 `installed` 状态的门户应用新增的增量迁移与 Seed；未安装的门户不会因为代码更新而被自动安装 |
| **卸载** | 停止常驻运行资源并将 `installed` 置为 `false`，但**完整保留所有业务数据、配置记录与迁移和 Seed 执行历史**，不会删表也不会回滚表结构 |
| **失败与重试** | 任一连接执行失败会将状态记为 `failed`（`errorStep` 为 `'database'`），同时保留各连接已成功任务的执行记录；修复连接或脚本后通过受支持的重试流程继续推进 |

> [!WARNING]
> 绝不要手工修改内部 `portal*` 数据表，也不要删除任务历史或伪造校验和来绕过失败状态。

### 共享表的单一归属原则

多个门户共享同一宿主数据库并访问同一份主数据（例如订单门户读取库存门户维护的物料表）时，必须严格遵守表归属边界：

- **一张共享表只归属一个门户**：由提供方门户独占该表的建表迁移与后续结构演进。消费方门户不得复制建表迁移，也不得直接导入提供方的内部私有源码文件。
- **通过服务契约或接口协作**：消费方门户通过提供方公开导出的 `ServiceToken` 或受认证与授权保护的 HTTP API 读写共享数据，并在 `PortalProvider.register()` 中声明前置门户 `dependencies`（以及 `package.json` 中的 npm 包依赖），详见[服务端扩展](server.md)和[生命周期与宿主](../lifecycle-and-host.md)。
- **共享数据库不等于绕过权限**：即使两个门户共用同一个命名连接，任何数据读取与写入都必须通过 `c.var.authz.policy(...)` 与 `repository.withPolicy(policy)` 遵守调用方的权限和数据范围，声明 `dependencies` 也不会自动授予数据访问权限。

完成迁移与持久化实现后，请在真实测试数据库中验证正反向迁移、创建读取闭环以及越权拒访路径（详见[测试](../delivery/testing.md)）。

## 相关文档

- 通过 `ServiceToken` 与前置门户 `dependencies` 跨门户协作读取共享表：[服务端扩展](server.md)
- 门户六态生命周期状态机、失败重试与卸载数据保留语义：[生命周期与宿主](../lifecycle-and-host.md)
- 在真实测试库验证门户正反向迁移与数据权限边界：[测试](../delivery/testing.md)
- 通用的数据库迁移写法与 `describeMigration()` 闭环测试：[数据库迁移](../../app/database/migrations.md)
