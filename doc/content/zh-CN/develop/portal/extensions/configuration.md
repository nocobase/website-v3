---
title: 配置扩展
metaDescription: 在 NocoBase 3 门户中划清 package.json 静态元数据、AppConfig 运行配置、业务数据表与客户端选项的边界，通过无副作用配置工厂、templates/server/config 模板与完整包名 plugin register 完成自动接线，并遵循热更新与卸载保留语义。
---

门户与宿主应用共享同一套 `AppConfig` 配置体系，复用与标准插件完全一致的无副作用配置工厂、模板文件与 `nocobase.appConfig` 清单契约。关于 `replaces`、`defineConfigVariant`、防御式设置接口与可写配置迁移规则见[配置扩展](../../plugins/extensions/configuration.md)，`defineAppConfig()`、`writable`、`apply` 与 `planLeafPatch` 的完整基础用法见[自定义配置](../../app/configuration.md)；本页聚焦门户包在配置边界、自动接线、安全读取与生命周期保留上的专属约定。

## 门户中的配置边界

在门户中引入参数之前，先区分它属于哪一类边界：

| 配置类型 | 存放位置与入口 | 适用场景 |
| --- | --- | --- |
| **门户静态身份元数据** | `package.json` 中的 `nocobase.title`、`nocobase.description` 与 `nocobase.portal` | 门户名称、简介、URL 路径键 `key`、内置图标 `icon` 与色调 `tone`，由 `@nocobase/portal-metadata` 在启动期严格校验（见[门户结构](../start/portal-structure.md)） |
| **服务端运行配置** | `server/config.ts` 中的 `defineAppConfig()` 工厂，宿主挂载到 `server/config/<name>.ts` | 部署环境参数、外部集成凭据、全局开关、可热更新阈值与策略 |
| **门户业务数据表** | `database/main/migrations/` 中创建的业务表 | 多记录领域规则、仓库参数、模板、按角色或业务对象维护的数据（见[数据库扩展](database.md)） |
| **客户端插件选项** | 客户端插件工厂参数 | 编译期或装配期的前端组合开关，不进入 `config.yml` |

严格遵守两条红线：

- **禁止把可变运行期密钥或阈值写入 `package.json`**：`nocobase.portal` 是启动期冻结的严格身份对象，任何未声明键都会直接导致 `PortalManifestError`，且 `package.json` 元数据会随客户端路由清单打包。
- **禁止在门户服务或路由中直接读取 `config.yml` 或 `process.env`**：所有环境变量映射都应通过 `defineAppConfig({ env })` 声明，并统一通过 `AppConfig` 读取。

## 导出无副作用配置工厂与自动接线清单

### 编写 `server/config.ts` 与薄模板

在门户中创建纯配置模块 `server/config.ts`，导入该模块不得触发网络连接、数据库访问或直接读取 `process.env`：

```ts
// packages/app-portal-inventory/server/config.ts
import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface InventoryConfig {
  readonly defaultPageSize: number;
  readonly lowStockThreshold: number;
  readonly syncTimeoutMs: number;
  readonly webhookSecret?: string;
}

export function defineInventoryConfig(
  overrides: Partial<InventoryConfig> = {},
): AppConfigFactory<InventoryConfig> {
  return defineAppConfig<InventoryConfig>({
    defaults: {
      defaultPageSize: overrides.defaultPageSize ?? 20,
      lowStockThreshold: overrides.lowStockThreshold ?? 10,
      syncTimeoutMs: overrides.syncTimeoutMs ?? 15_000,
    },
    fields: {
      defaultPageSize: {
        type: 'number',
        description: 'Default item count per inventory page.',
        examples: [20, 50, 100],
      },
      lowStockThreshold: {
        type: 'number',
        description: 'Minimum quantity before raising a low-stock alert.',
        examples: [5, 10, 25],
      },
      syncTimeoutMs: {
        type: 'number',
        description: 'Maximum timeout in milliseconds for stock sync jobs.',
      },
      webhookSecret: {
        type: 'string',
        description: 'Shared secret for verifying warehouse webhook callbacks.',
      },
    },
    secret: ['webhookSecret'],
    writable: ['defaultPageSize', 'lowStockThreshold', 'webhookSecret'],
    apply: {
      defaultPageSize: 'live',
      lowStockThreshold: 'live',
      webhookSecret: 'live',
      syncTimeoutMs: 'restart',
    },
    public: ['defaultPageSize'],
    env: {
      INVENTORY_DEFAULT_PAGE_SIZE: envInteger('defaultPageSize'),
      INVENTORY_LOW_STOCK_THRESHOLD: envInteger('lowStockThreshold'),
      INVENTORY_SYNC_TIMEOUT_MS: envInteger('syncTimeoutMs'),
      INVENTORY_WEBHOOK_SECRET: envString('webhookSecret', {
        secret: true,
        required: false,
      }),
    },
    validate(value, context) {
      if (!Number.isInteger(value.defaultPageSize) || value.defaultPageSize < 1 || value.defaultPageSize > 100) {
        context.error('defaultPageSize', 'Expected an integer between 1 and 100.');
      }
      if (!Number.isInteger(value.lowStockThreshold) || value.lowStockThreshold < 0) {
        context.error('lowStockThreshold', 'Expected a non-negative integer.');
      }
      if (!Number.isInteger(value.syncTimeoutMs) || value.syncTimeoutMs < 1_000) {
        context.error('syncTimeoutMs', 'Expected at least 1000 ms.');
      }
    },
  });
}

export const inventoryConfig: AppConfigFactory<InventoryConfig> = defineInventoryConfig();
```

在 `server/index.ts` 中重导出 `defineInventoryConfig`、`inventoryConfig` 与 `type InventoryConfig`，并在门户内新建薄模板 `templates/server/config/inventory.ts`：

```ts
// packages/app-portal-inventory/templates/server/config/inventory.ts
import { inventoryConfig } from '@nocobase/app-portal-inventory/server';

export default inventoryConfig;
```

同时建议增加 `tsconfig.templates.json`（`include: ["templates/**/*.ts"]`）并纳入 `pnpm typecheck`，防止模板与导出签名失配。

### 在 `package.json` 与 `server/plugin.ts` 中声明清单

在门户 `package.json` 中把 `"templates"` 加入发布 `files`，并在 `nocobase` 块中同时保留门户身份 `portal` 与配置段声明 `appConfig`：

```json
{
  "name": "@nocobase/app-portal-inventory",
  "files": ["client", "server", "database", "dist", "templates", "README.md"],
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    },
    "appConfig": {
      "namespace": "inventory",
      "configFile": "server/config/inventory.ts"
    }
  }
}
```

并在 `server/plugin.ts` 中通过 `requiredConfigSections` 声明兜底校验，确保宿主手动删漏配置段时能在启动前报错：

```ts
// packages/app-portal-inventory/server/plugin.ts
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
  requiredConfigSections: ['inventory'],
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

- `nocobase.appConfig.namespace` 必须是 camelCase 分区名（如 `inventory`），对应 `config.yml` 顶层键与 `server/config/index.ts` 中的属性名。
- `nocobase.appConfig.configFile` 必须是 `server/config/` 直属的 kebab-case `.ts` 文件（不能是 `server/config/index.ts`），源模板固定位于 `templates/<configFile>`。

## 使用完整包名自动接线到宿主应用

`plugin-registration.ts` 借助 `isPluginPackageName` 同时识别 `app-plugin-*` 与 `app-portal-*`，因此门户包沿用与标准插件完全相同的自动配置接线流水线。

> [!IMPORTANT]
> 执行 `plugin register` 或 `plugin unregister` 时必须传入门户的**完整带作用域包名**（例如 `@nocobase/app-portal-inventory`）。短名称会自动展开为 `@nocobase/app-plugin-*`，无法识别门户包。

在宿主应用根目录执行注册与校验：

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --json
pnpm nocobase config env
```

- `plugin register` 会把 `templates/server/config/inventory.ts` 写入宿主应用的 `server/config/inventory.ts`，并自动向 `server/config/index.ts` 的 `defaultAppConfigs({ ... })` 追加导入与分区条目。
- 执行 `pnpm nocobase plugin unregister @nocobase/app-portal-inventory` 时，若宿主的 `server/config/inventory.ts` 未被人工修改，CLI 会自动移除该文件及对应条目；若已被宿主定制，则保留文件避免覆盖用户配置。

## 在门户服务端与客户端安全读取配置

### 服务端路由与服务中的读取及生效模式

在 NocoBase 3 中，配置访问器通过宿主应用实例 `app.config` 暴露给服务端插件：

- **在 `definePortalApiRoutes` 路由中按请求读取**：`createRouter: (app) => ...` 接收 `AppPluginApplication`。请在路由处理器内部调用 `app.config.get<InventoryConfig>('inventory')`，不要在 `createRouter` 外层闭包中提前缓存 `writable` 字段值，以确保 `apply: 'live'` 生效项在线修改后立即生效：

```ts
// packages/app-portal-inventory/server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';
import type { InventoryConfig } from './config.js';

const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);

    return new Hono<PortalApiEnv>().get(
      '/materials',
      authz.guard(MATERIALS.view),
      async (c) => {
        // 按请求读取，保证 apply: 'live' 更新立即生效
        const config = app.config.get<InventoryConfig>('inventory');
        const pageSize = config?.defaultPageSize ?? 20;
        const lowStockThreshold = config?.lowStockThreshold ?? 10;
        return c.json({
          data: [],
          meta: { pageSize, lowStockThreshold },
        });
      },
    );
  },
});

export default routes;
```

- **在 `ServiceProvider` 与领域服务中遵守阶段与生效模式**：
  - 切勿在 `ServiceProvider.register()` 中读取 `writable` 配置段（会触发 `CONFIG_READ_BEFORE_STORE`）；在 `boot()`、门户的 `start(onStop)` 或业务方法调用期读取。可将 `this.app.config` 作为依赖传入领域服务构造函数。
  - 对于声明为 `apply: 'live'` 的运行期依赖（例如动态重建客户端或更新阈值），可在门户 `start(onStop)` 或 `ServiceProvider.boot()` 中通过 `this.app.config.subscribe<InventoryConfig>('inventory', ...)` 监听变更，并在 `onStop` 或 `stop()` 中注销监听。
  - 对于声明为 `apply: 'restart'` 的字段（如 `syncTimeoutMs`），在启动阶段读取，变更后需重启应用生效。
- **客户端公开配置**：对于列入 `public` 白名单的字段（如 `defaultPageSize`），在门户 `client/index.ts` 中扩展 `declare module '@nocobase/app-client' { interface PublicAppConfig { inventory?: { readonly defaultPageSize?: number } } }`，页面中通过 `useClientApplication().config.public.get('inventory.defaultPageSize')` 读取。切勿在 `public` 中暴露敏感凭据。

### 门户停用与卸载时的配置保留语义

通过门户管理停用或卸载门户时，系统会停止门户常驻资源并拦截全部页面与接口访问，但**不会删除该门户的配置分区与已保存值**：

- 宿主应用中的 `server/config/inventory.ts`、`config.yml` 配置段以及运行时配置存储 `configEntries` 中由管理员保存的 `writable` 覆盖值都会完整保留，直到被显式移除或迁移。
- 重新启用或重新安装门户时，原有配置自动恢复生效，避免重复录入环境参数或凭据。
- 若后续门户版本重命名或废弃了某个 `writable` 配置路径，务必使用 `@nocobase/app-plugin-config/server/migration` 编写数据库迁移处理存量覆盖值与密文（详见[配置扩展](../../plugins/extensions/configuration.md)与[生命周期与宿主](../lifecycle-and-host.md)）。

## 相关文档

- 插件配置工厂、`replaces`、`defineConfigVariant`、防御式设置路由与可写配置迁移：[配置扩展](../../plugins/extensions/configuration.md)
- 应用侧自定义配置声明、读取、可写热更新与校验命令：[自定义配置](../../app/configuration.md)
- 门户服务端入口、`ServiceProvider` 与 `definePortalApiRoutes`：[服务端扩展](server.md)
- 多记录业务规则持久化与迁移边界：[数据库扩展](database.md)
