---
title: 服务端扩展
metaDescription: 围绕 defineServerPlugin 组织 NocoBase 3 门户服务端入口，通过 PortalProvider 注册门户与业务权限资源，使用 definePortalApiRoutes 在 /api/portals/<key> 下声明受分发器保护的业务接口，并基于 ServiceToken 与生命周期依赖实现跨门户服务协作。
---

门户的服务端复用标准 NocoBase 3 服务端插件的容器、路由与异步引擎，但在门户中心注册、业务接口分发命名空间、授权区域以及跨门户服务协作上有明确约定。通用服务端插件能力见[服务端扩展](../../plugins/extensions/server.md)，路由与 HTTP 基础约定见[路由与接口](../../app/server/routes.md)和[HTTP API 规范](../../reference/http-api.md)；权限细节、数据库任务与客户端调用分别见[权限与边界](../permissions-and-isolation.md)、[数据库扩展](database.md)和[客户端扩展](client.md)。

## 门户服务端入口与注册

### `server/plugin.ts` 入口定义

门户的 `server/plugin.ts` 通过 `defineServerPlugin` 静态声明服务端贡献，并由 `server/index.ts` 默认导出：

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

- `packageName` 必须与 `package.json` 中的 `name` 一致，用作门户标识与资源归属包名。
- `baseDir` 始终使用 `path.resolve(import.meta.dirname, '..')`：源码态指向包根目录，编译态（`dist/server/plugin.js`）指向 `dist/`。
- 除门户注册与门户路由外，门户可直接复用标准服务端插件的全部机制，包括依赖注入容器、通过 `serviceProviders` 注册后台任务与队列消费者、`locales` 服务端语言清单以及配置段声明（详见[服务端扩展](../../plugins/extensions/server.md)、[数据库扩展](database.md)、[配置扩展](configuration.md)和[多语言扩展](i18n.md)）。
- 在宿主应用的 `server/plugins.ts` 中，门户必须排在 `@nocobase/app-plugin-multi-portal/server` 之后注册，否则启动时解析 `portalCenterServiceToken` 会直接失败。

### 在 `PortalProvider` 中注册门户与业务资源

在 `server/providers/portal-provider.ts` 中，`PortalProvider` 在 `register()` 阶段同步向门户中心注册门户定义，并在 `boot()` 阶段声明门户专属的业务权限资源：

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // 可选：dependencies: ['@nocobase/app-portal-shared'],
      // 可选：async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **`register()` 同步注册门户与授权区域**：调用 `portalCenterServiceToken.register(...)` 时，多门户插件会自动校验 `package.json` 元数据并同时注册该门户的授权区域 `portalSurface(PORTAL_ID)`（即 `portal:<portalId>`）。不要在 `register()` 中执行网络或数据库 I/O，也不要直接启动定时器或订阅。
- **`boot()` 声明业务资源**：将全部业务资源通过 `authz.resources.define(...)` 挂载到 `portalSurface(PORTAL_ID)` 上。之后无论是门户路由、API 密钥还是应用内 Agent 校验这些操作，都会自动叠加门户安装、启用状态、宿主授权与门户总开关校验（详见[权限与边界](../permissions-and-isolation.md)）。
- **`dependencies` 与 `start(onStop)`**：若门户依赖前置门户或需要管理常驻后台资源，可在 `register()` 传入的注册对象中声明 `dependencies` 与 `start(onStop)`，生命周期锁与清理时序详见[生命周期与宿主](../lifecycle-and-host.md)。

## `/api/portals/<key>` 业务接口

### `/api/portals/<key>` 分发命名空间

多门户插件独占 `/api/portals/*` 分发命名空间（`portalApiPrefix = '/api/portals'`），而多门户自身的管理接口（目录查询、安装卸载、启停切换、我的门户等）统一位于 `/api/portalCenter/*`：

- **禁止其他插件占用前缀**：应用启动时多门户会校验全部路由贡献，任何其他插件通过普通 `defineApiRoutes` 或根路由注册到 `/api/portals` 或 `/api/portals/*` 都会在启动期直接失败，并在错误信息中点名违规插件。
- **裸前缀不提供服务**：`/api/portals` 与 `/api/portals/<key>` 本身不匹配任何业务路由（返回 `404`），门户接口必须挂载在 `/api/portals/<key>/...` 下的具体子路径。
- **保持 `nocobase.portal.key` 稳定**：`package.json` 中的 `nocobase.portal.key` 同时决定页面入口 `/portals/<key>`、业务接口前缀 `/api/portals/<key>` 以及接口 `operationId` 的 camelCase 前缀。门户发布后修改该键值会同时移动所有业务 API 地址和已保存的页面链接，应长期保持不变。

### 用 `definePortalApiRoutes` 定义门户路由

在 `server/routes.ts` 中通过 `@nocobase/app-plugin-multi-portal/server/http` 导出的 `definePortalApiRoutes` 声明路由，并在 `server/plugin.ts` 中以 `routes: [routes]` 注册。路由路径相对于 `/api/portals/<key>` 编写，通过 `Hono<PortalApiEnv>()` 访问分发器注入的 `c.var.portal`（`PortalDefinition`）与 `c.var.authz`：

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // 最终挂载为 GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'List materials',
          description: 'Requires the inventory.materials view action.',
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // 按当前调用方（角色、API 密钥或 Agent）的数据规则计算行级与字段级策略
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### 启动期路由校验与 OpenAPI 契约

进入 `/api/portals/<key>` 之后，将其视作当前门户专属的 `/api` 根目录并遵循应用统一的[HTTP API 规范](../../reference/http-api.md)：

- **不再重复门户命名空间**：写 `/materials`，不要写成 `/inventory/materials`。
- **路径命名与排序**：路径段使用 camelCase、资源名使用复数，固定子路径声明在 `:id` 路径之前；单条记录的业务动作写为 `POST /materials/:id/approve`，非资源型计算接口写为 `/calculateStock`。
- **响应与校验封装**：成功返回 `{ data }`，列表返回 `{ data, meta }`，入参使用 `apiValidator`，失败抛出 `ApiError`。
- **OpenAPI 描述与 `operationId` 前缀**：每条业务路由都应使用 `describeRoute`，`tags` 填写门户名称，`description` 注明所需业务权限；`operationId` 必须以门户 `key` 的 camelCase 形式开头并紧跟首字母大写的动词（正则 `^<camelCaseKey>[A-Z][a-zA-Z0-9]*$`），例如 `inventory` 对应 `inventoryListMaterials`，`sales-crm` 对应 `salesCrmGetOrder`，且在全应用内唯一。
- **自动注册 OpenAPI 文档**：`definePortalApiRoutes` 会调用 `apiDocsToken.addApiRouter(...)` 将门户路由纳入 OpenAPI 与 Swagger 文档，可直接通过 `pnpm nocobase openapi check --all` 与测试辅助函数 `findUndeclaredApiRoutes(app)` 校验完整声明。

以下配置错误会在应用启动期立刻失败并指明门户包名：

1. 宿主未注册多门户服务端插件（缺少 `portalCenterServiceToken`）。
2. 两个门户声明了相同的路由键值 `key`，或不同键值转换后的 camelCase `operationId` 前缀冲突（例如 `sales-1` 与 `sales1`）。
3. 门户内存在挂载在裸前缀 `/api/portals/<key>` 上的端点。
4. 已声明且未隐藏的路由未按要求填写 `operationId` 前缀，或 `operationId` 与应用或其他插件的接口重复。
5. 同一门户内重复注册了相同 HTTP 方法与路径签名的路由（即使路径参数名不同）。

## 分发器前置校验与错误域

### 四步前置拦截顺序

在请求转发到门户自己的 Hono 路由之前，`/api/portals/:key/*` 分发器会依次执行四步前置校验，并保留编码后的路径参数与 `X-Request-Id` 请求头：

| 顺序 | 校验内容 | 失败响应（状态码、`domain`、`reason`） |
| --- | --- | --- |
| 1 | 身份认证（`authenticationToken.required({ scopedKeys: true })`，支持登录会话、作用域 API 密钥与 Agent 令牌） | `401`、`portalCenter`、`PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | 门户路由是否存在、门户定义是否匹配，以及门户是否已完成安装（`requireInstalled`） | `404`、`portalCenter`、`PORTAL_NOT_AVAILABLE` |
| 3 | 当前调用方是否持有门户总开关 `portalAccess(portal.id)`（受限 API 密钥同样必须在其作用域中包含该总开关） | `403`、`portalCenter`、`PORTAL_ACCESS_DENIED` |
| 4 | 门户是否处于启用状态（`installation.enabled !== false`）且宿主策略允许访问（`getPolicy(portal.id).entitled`） | `403`、`portalCenter`、`PORTAL_ACCESS_DENIED` |

通过分发器后，请求进入门户路由内部：

1. **先执行业务操作守卫**：`authz.guard(...)` 必须位于 `apiValidator(...)` 之前，避免无权限调用方通过参数校验错误探测接口结构。
2. **再应用行级与字段级数据策略**：在处理器中调用 `await c.var.authz.policy(...)` 并传给 `db.repository(...).withPolicy(policy)`。服务端路由绝不校验页面权限（`pageAccess` 仅对浏览器中的自然人有效）。

### 错误域与业务错误约定

- **分发器保留原因码**：在 `portalCenter` 错误域中，`PORTAL_AUTHENTICATION_REQUIRED`（`401`）、`PORTAL_ACCESS_DENIED`（`403`）和 `PORTAL_NOT_AVAILABLE`（`404`）由分发器保留，用于向前端传递门户级不可用信号。
- **门户自定义业务错误**：门户路由自身抛出的 `ApiError` 沿用宿主错误域 `domain: 'portalCenter'`，但 `reason` 必须带有当前门户的唯一前缀（例如 `INVENTORY_MATERIAL_NOT_FOUND`、`INVENTORY_STOCK_INSUFFICIENT`），不得与分发器保留原因码或其他门户冲突。
- **跨插件透传错误**：门户路由调用其他插件或外部集成服务抛出的错误保持其原有的 `domain` 与 `reason`（包括第三方服务透传出来的 `401` 错误），不会被前端误判为门户会话过期。

## 通用数据表接口与根路由边界

- **通用数据表接口（`defineRepositoryApiRoutes`）**：如果门户只需对标准 Collection 暴露通用增删改查，应沿用框架的 `defineRepositoryApiRoutes`（挂载在 `/api/<collection>/...`，详见[数据仓储](../../app/database/repositories.md)）。请注意这类接口受数据表自身权限控制，**不受门户总开关拦截**；凡需要纳入门户总开关与门户专属业务操作体系的端点，都应通过 `definePortalApiRoutes` 暴露在 `/api/portals/<key>` 下。
- **不要在根路由占用 `/portals/<key>`**：使用 `defineRootRoutes` 注册非 `/api` 路由时，切勿声明 `/portals/<key>` 或其子路径，该前缀完全归门户客户端页面所有。

## 门户服务与跨门户协作

### 用 `ServiceToken` 与 `ServiceProvider` 组织领域服务

当门户需要承载较复杂的业务逻辑或持久化读写时，不要把领域逻辑直接堆进路由处理器，而是按标准服务层结构拆分（容器与生命周期详见[服务与容器](../../app/server/services-and-container.md)）：

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # 导出服务端插件定义与公开 ServiceToken
    ├── plugin.ts                   # defineServerPlugin 入口
    ├── access.ts                   # PORTAL_ID 与业务操作检查常量
    ├── routes.ts                   # 门户业务 API（definePortalApiRoutes）
    ├── services/
    │   └── materials.ts            # 领域服务与仓储访问（不耦合 HTTP 上下文）
    └── providers/
        ├── index.ts                # 汇总导出全部 ServiceProvider 构造函数
        ├── portal-provider.ts      # 注册门户与业务权限资源
        └── materials.ts            # 注册业务服务与 ServiceToken
```

- 在 `server/services/` 中实现与 Hono 上下文解耦的领域服务，通过 `databaseManagerToken` 获取仓储，并将当前调用方的权限策略与事务对象按方法参数传入。
- 面向其他模块复用的服务在 `server/providers/` 或 `server/tokens.ts` 中定义原始 `ServiceToken` 并通过 `server/index.ts` 导出；在 `server/providers/index.ts` 中导出所有 `ServiceProvider` 构造函数数组。
- 常驻后台资源（定时器、订阅或长连接）统一交由门户注册时的 `start(onStop)` 管理，不在 `register()` 中产生运行期副作用（详见[生命周期与宿主](../lifecycle-and-host.md)）。

### 跨门户服务协作与生命周期依赖

多个门户运行在同一宿主进程内，常会共用同一份基础主数据（例如订单门户需要读取库存门户的物料目录）。跨门户协作必须同时守住数据所有权边界与权限边界：

- **遵守共享表单一归属原则**：每张共享表及其迁移只归属唯一一个提供方门户（详见[数据库扩展](database.md)）。消费方门户不得复制建表迁移，也不得直接导入提供方的内部私有源码文件。
- **通过公开契约消费**：消费方门户从提供方公开导出的原始 `ServiceToken` 解析服务端方法，或通过受认证和授权保护的 HTTP API 访问数据。
- **补全包级依赖声明**：如果消费方在运行时导入了提供方包导出的 `ServiceToken` 或共享类型，仍须在 `package.json` 的 `peerDependencies` 或 `dependencies` 中声明对该包的依赖。
- **共享进程不等于跳过授权**：即使两个门户同处一个进程、共用同一个数据库，共享服务和共享接口依然必须按当前调用方的身份、门户状态与数据范围执行完整鉴权。

在消费方门户的 `PortalProvider.register()` 中，通过 `dependencies` 声明所依赖的前置门户 ID（目标门户的完整包名）：

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

声明 `dependencies` 带来的生命周期约束如下：

| 生效范围 | 说明 |
| --- | --- |
| 安装顺序强制 | 安装消费方门户前，所有前置门户必须已处于 `installed` 状态，否则安装被拒绝 |
| 卸载安全保护 | 只要仍有已安装的消费方门户依赖某前置门户，系统会阻止卸载该前置门户，须先卸载依赖方 |
| 禁止循环依赖 | 门户之间不允许出现环状依赖，声明循环依赖会在生命周期校验阶段失败 |

请注意，`dependencies` **不会**替你完成以下事项：

- 不会自动授予调用方访问前置门户或其业务数据的权限；
- 不会自动为消费方配置数据库连接或共享迁移；
- 不会替代 `package.json` 中的 npm 包依赖声明。

关于使用 `createAppTest()` 为门户接口编写匿名、未安装、缺少总开关、缺少业务动作与正常访问测试，以及验证 `findUndeclaredApiRoutes(app)`，见[测试](../delivery/testing.md)。

## 相关文档

- 编写门户前端页面、导航菜单与 `usePortalApi()` 调用：[客户端扩展](client.md)
- 门户数据库迁移、生命周期执行语义与共享表单一归属原则：[数据库扩展](database.md)
- 门户总开关、记录权限边界与宿主生命周期状态机：[权限与边界](../permissions-and-isolation.md)、[生命周期与宿主](../lifecycle-and-host.md)
- 编写门户权限矩阵测试与未声明路由校验：[测试](../delivery/testing.md)
