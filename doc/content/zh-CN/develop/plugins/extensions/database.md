---
title: 数据库扩展
metaDescription: 通过 defineServerPlugin 为 NocoBase 3 插件声明默认连接与命名连接迁移和 Seed，掌握跨插件全局排序与不可变约束、describeMigration 测试、Repository 暴露及 nocobase-db-manifests 交付边界。
---

插件通过 `defineServerPlugin({ baseDir, database })` 向宿主应用贡献数据库迁移（Migration）与初始数据（Seed），由宿主在启动或 `pnpm nocobase db apply` 时统一执行。建表 API、查询语法与迁移基础见[数据表与字段](../../app/database/collections.md)、[数据库迁移](../../app/database/migrations.md)、[初始数据与示例数据](../../app/database/seeds.md)和[数据仓储](../../app/database/repositories.md)；本页聚焦**插件独有的声明、多连接、校验清单与升级卸载边界**。

## 通过 `defineServerPlugin` 声明数据库资源

### 默认连接与命名多连接（`connections`）

新建插件时传入 `--with database` 会生成 `database/migrations/`、`database/seeds/`（`.ts.example` 草稿，完善后去掉 `.example` 后缀才会执行）及校验清单构建脚本。插件目录不包含 `main/` 层级，在 `server/plugin.ts` 中通过 `database` 声明：

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-notice-data',
  baseDir: path.resolve(import.meta.dirname, '..'),
  database: {
    // 顶层 migrations / seeds 贡献到应用的默认连接（database.default，不保证名为 main）
    migrations: './database/migrations',
    seeds: './database/seeds',
    // 如需针对宿主的特定命名连接提供任务，按连接名配置 connections
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- 顶层 `migrations` / `seeds` 始终汇入宿主 `database.default` 指向的默认连接；没有初始数据时可省略 `seeds`。
- 若插件面向宿主约定的命名连接，可通过 `database.connections` 按连接名声明（空对象条目默认指向 `database/<connection>/{migrations,seeds}`）。

### `baseDir` 源码态与编译态解析

`baseDir` 必须是绝对路径，资源路径必须以 `./` 开头且不可向上级目录跳转：
- 源码态运行 `server/plugin.ts` 时，`baseDir` 指向插件根目录，解析到 `database/migrations/` 与 `database/seeds/`；
- 编译态运行 `dist/server/plugin.js` 时，`baseDir` 指向 `dist/`，解析到 `dist/database/migrations/` 与 `dist/database/seeds/`，运行时**不会**在两份副本之间自动回退。

目录存在、声明配置、应用注册（`server/plugins.ts`）与执行任务（`db apply`）是四个独立环节；注册插件也不会自动开放 CRUD 接口或添加菜单。

## 编写不可变迁移与确定性 Seed

### 跨插件命名排序与不可变约束

```ts
// database/migrations/202611040020_notice_data_create_categories.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611040020_notice_data_create_categories',
  async up({ builder }) {
    await builder.createCollection('noticeCategories', (c) => {
      c.string('code', { length: 32 }).primary().notNull();
      c.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('noticeCategories');
  },
});

export default migration;
```

编写插件迁移必须遵守三条铁律：

- **全局唯一命名与排序**：同一连接下，应用与所有插件的迁移会合并并**按任务 `name` 全局排序**（不按插件注册顺序分组；`packageName` 仅记录来源，不参与排序与校验和）。因此文件名与导出 `name` 须一致且带时间戳与插件标识前缀。
- **已合入或已发布的迁移永久不可变**：迁移校验和基于源码文本 SHA-256。一旦合入主分支或随 beta / 正式版发布，禁止原地修改文件（连格式化和注释都不可改）；任何修正或结构演进都必须新增排序靠后的新迁移文件。
- **迁移必须自包含**：禁止在迁移中导入或遍历动态业务模型定义；使用 `CollectionBuilder` 或在必要时包裹 `connection.notifySchemaChange()` 执行原生 DDL。

### 必需 Seed 与可选示例数据（`sample` / `sampleDataToken`）

- **必需 Seed**：仅存放插件正常运行不可或缺的稳定初始记录（使用固定标识且重放幂等，绝不覆盖管理员已有修改，也不要在 `ServiceProvider` 启动时建表或反复写初始数据）。
- **可选示例数据**：演示数据放在单独声明 `sample: true` 的 Seed 中，关闭 `app.sampleData` 时跳过且不写历史，开启 `APP_SAMPLE_DATA=true` 或执行 `pnpm nocobase db sample` 时会在新旧开发库上补跑待执行项；若演示数据依赖其他插件服务，在 `ServiceProvider.boot()` 中通过 `sampleDataToken` 注册命名生成器（带插件标识），由宿主在就绪后统一调用。

## 在服务端查询与通过 HTTP 暴露 Repository

- **服务端查询**：从容器解析 `databaseManagerToken`（`@nocobase/db`），日常业务通过 `database.repository<T>(collection, connection?)` 走逻辑集合元数据与表前缀解析；底层 `database.query()` 不应用集合元数据。
- **HTTP 暴露（`defineRepositoryApiRoutes`）**：通过 `defineRepositoryApiRoutes({ repositories })` 将指定集合的命名动作暴露为 `POST /api/{name}/{action}`，并遵循以下边界：
  - 暴露 `name` 必须是 camelCase 集合名（`/^[a-z][a-zA-Z0-9]*$/`），**不要**使用插件命名空间（以免与自定义路由首段冲突）。
  - `defineRepositoryApiRoutes()` **不自带认证和授权**：必须按路径显式挂载 `authenticationToken` 与授权策略（`buildRepositoryPolicy()` 或 `authz.database.authorizeRepository`），未声明的策略节点默认拒绝，`findMany.maxLimit` 须显式设上限。

## 验证安装、升级与校验清单交付

### 使用 `describeMigration` 与 `createDatabaseTest` 测试

在 `tests/database/` 中使用 `@nocobase/app-testing/server` 针对真实数据库测试正反向迁移与升级路径：

```ts
import { fileURLToPath } from 'node:url';
import { describeMigration } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

describeMigration('202611040020_notice_data_create_categories', {
  sources: [
    {
      packageName: metadata.name,
      directory: fileURLToPath(
        new URL('../../database/migrations/', import.meta.url),
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').toHaveField('code', {
      type: 'string',
      nullable: false,
      length: 32,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').not.toExist();
  },
});
```

`describeMigration()` 会自动应用前置迁移、执行 `up()`、校验物理表与逻辑元数据、回退 `down()` 再重新应用；依赖其他插件集合时把前置插件的迁移目录一并加入 `sources`。测试 Seed、Repository 查询与 HTTP 暴露可使用同一入口的 `createDatabaseTest()`。

### `nocobase-db-manifests`、打包与卸载边界

- **保留 `nocobase-db-manifests` 构建步骤**：插件编译完 TypeScript 后自动在每个编译目录写入 `.manifest.json`（记录 `sourceChecksum` 与 `artifactChecksum`）并为 JS 打标，确保源码态与编译态共享同一任务校验和。禁止手改 `.manifest.json`；缺失或不匹配会直接阻断加载且不回退到源码。
- **发布包边界**：发布包必须包含 `dist/database/` 与其中的 `.manifest.json`，**切勿**将源码 `database/` 目录一并打包进 tarball 以免遮蔽 `dist/`。
- **卸载不自动删表**：`plugin unregister` / `remove` 不会删除已有数据库表与数据；`db rollback` 按宿主全局批次执行，可能波及其他插件，不能当作插件卸载命令。

## 相关文档

- 应用侧数据库体系：[数据表与字段](../../app/database/collections.md)、[数据库迁移](../../app/database/migrations.md)、[初始数据与示例数据](../../app/database/seeds.md)、[使用 Repository 读写数据](../../app/database/repositories.md)
- 插件服务端入口与路由权限：[服务端扩展](server.md)
- 插件结构、测试与发布：[插件结构](../start/plugin-structure.md)、[测试](../delivery/testing.md)、[构建与发布](../delivery/build-and-publish.md)
