---
title: 配置扩展
metaDescription: "了解 NocoBase 3 门户在配置体系上的专属约定：package.json#nocobase.portal 静态元数据与运行期配置边界、使用完整包名注册门户、definePortalApiRoutes 按请求读取以及停用卸载时的配置保留语义。"
---

企业版门户作为挂载在宿主应用中的独立业务域，同样需要管理外部凭据、超时阈值、模块开关等运行期配置。门户与标准插件共享同一套 `AppConfig` 基础设施，配置工厂编写、零模板挂载、`sectionSettings()`、动态变体与配置存储迁移完全一致（详见 [开发插件 › 配置扩展](../../plugins/extensions/configuration.md) 与 [服务端配置](../../app/server/configuration.md)）。

不过，门户在身份元数据、包注册方式以及停用卸载生命周期上与普通插件略有不同。本页聚焦这三项门户专属约定，帮助你在掌握插件配置后快速补齐差异。

## 1. 划清 `nocobase.portal` 静态元数据与运行期配置

门户多了一层启动期冻结的静态身份元数据，切勿与运行期配置混淆：

| 配置类型 | 归属与入口 | 适用场景 |
| --- | --- | --- |
| **门户静态身份元数据** | `package.json` 的 `nocobase.title`、`nocobase.description`、`nocobase.portal` | 门户名称、简介、URL 键 `key`、图标 `icon` 与色调 `tone`（见 [门户结构](../start/portal-structure.md)） |
| **运行期服务端与前端配置** | `defineServerPlugin({ config })`（前端读标 `public: true`）与按需 `defineClientPlugin({ config })` | 部署参数、外部凭据、可热更新阈值与纯前端代码钩子 |
| **门户业务数据表** | `database/main/migrations/` | 多记录业务规则、模板与按角色隔离的数据（见 [数据库扩展](database.md)） |

在「系统设置 › 门户」列表中展示的门户名称、简介、图标与色调均来自 `package.json` 的静态身份元数据，而不是运行期 `AppConfig`：

![系统设置 › 门户列表：名称、说明、图标与色调来自 package.json#nocobase.portal 静态元数据，安装状态与运行期配置彼此解耦](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings-zh.webp)

- **禁止把可变运行期参数或密钥写入 `package.json`**：`nocobase.portal` 经 `@nocobase/portal-metadata` 严格校验，未知键会直接触发 `PortalManifestError`，且元数据会随客户端路由清单打包。
- **禁止直接读写 `config.yml` 或散落读取 `process.env`**：统一通过 `defineAppConfig()` 的 `fields` 声明 `env` 并由 `app.config` 读取。

## 2. 零模板挂载与完整包名注册

在门户 `server/plugin.ts` 中直接通过 `config` 挂载无副作用配置工厂，无需在门户包内建 `templates/` 或声明 `nocobase.appConfig`（`package.json` 只需保留门户身份 `nocobase.portal`）：

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> 执行 `plugin register` 或 `plugin unregister` 时必须传入门户的**完整带作用域包名**（例如 `@nocobase/app-portal-inventory`）。短名称会自动展开为 `@nocobase/app-plugin-*`，无法识别门户包。

注册后即可通过标准 CLI 校验配置（宿主 `server/config/` 与 `client/config/` 保持零改动，仅在宿主需要覆写时手动建同名分区文件）：

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. 门户路由安全读取与停用卸载保留语义

### 在 `definePortalApiRoutes` 中按请求读取

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` 接收 `AppPluginApplication`。请在每次请求的处理器内部调用 `app.config.get()`，不要在 `createRouter` 外层闭包中提前缓存 `writable` 字段，确保 `apply: 'live'` 修改后立即生效（默认 `liveMode: 'read-on-use'`，无需手动订阅）：

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // 按请求现读，保证在线更新实时生效
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

若门户维护长连接或定时客户端并在 `start(onStop)` 中缓存配置，在分区显式声明 `liveMode: 'subscribe'`，通过 `app.config.subscribe()` 监听变更并在 `onStop` 中退订。

### 停用与卸载时不删除已保存配置

通过门户管理停用或卸载门户时，系统会停止常驻资源并拦截全部页面与接口访问，但**不会删除该门户的配置值**：

![卸载门户确认框：卸载门户时保留业务数据与运行时配置，重新安装后自动恢复](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- 宿主自定义的覆写文件、`config.yml` 分区以及 `configEntries` 表中由管理员保存的 `writable` 覆盖值都会完整保留；重新启用或重新安装时自动恢复生效。
- 后续版本重命名或移除可写路径时，沿用插件标准的 `@nocobase/app-plugin-config/server/migration` 迁移助手处理存量值与密文（见 [开发插件 › 配置扩展](../../plugins/extensions/configuration.md) 与 [生命周期与宿主](../lifecycle-and-host.md)）。

## 相关文档

- 双端零模板配置工厂、覆盖规则、动态变体与升级迁移：[开发插件 › 配置扩展](../../plugins/extensions/configuration.md)
- 应用侧服务端与客户端配置基础：[服务端 › 配置](../../app/server/configuration.md)、[客户端 › 配置](../../app/client/configuration.md)
- 门户服务端入口与数据库扩展：[服务端扩展](server.md)、[数据库扩展](database.md)
