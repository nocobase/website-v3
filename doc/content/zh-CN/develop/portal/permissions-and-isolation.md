---
title: 权限与边界
metaDescription: 基于 NocoBase 3 统一权限架构开发门户权限与安全边界：五层访问模型、portalAccess 总开关自动校验、definePortalRoutes 页面授权、portalSurface 业务资源与行级数据策略、API 密钥与 Agent 约束及多门户隔离边界。
---

多门户直接复用应用的账号、角色与统一权限引擎，无需另建一套身份认证体系。在应用原有的「页面权限 × 操作权限」二维模型之外，每个门户增加一层**门户总开关**，并将门户内的全部业务操作隔离到专属的授权区域（`surface`）。统一授权引擎与数据规则详见[授权](../app/server/authorization.md)与[认证与授权](../app/client/auth.md)，业务接口接入见[服务端扩展](extensions/server.md)。

## 五层权限模型与门户总开关

门户访问由五层边界依次把关，职责互不替代：

| 边界 | 标识与机制 | 职责 |
| --- | --- | --- |
| **门户管理设置** | `pageAccess('settings.portals')` 与 `multiPortal.management`（`read`、`install`、`uninstall`） | 控制管理员在 **系统设置 › 门户** 中查看、安装（`risk: 'sensitive'`）、停用与卸载（`risk: 'high'`）门户 |
| **门户总开关** | `portalAccess(portalId)` | 关闭后门户隐藏、所有页面不可进入且全部业务操作被拒（对自然人、API 密钥与 Agent 同时生效） |
| **客户端页面权限** | `definePortalRoutes` 内声明 `pageAccess('<key>')` 或由角色授予 `portalAllPagesAccess(portalId)` | 控制自然人在浏览器中能否看到门户导航并打开页面 URL（仅人持有，API 密钥与 Agent 永不持有） |
| **门户业务操作** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | 控制服务端业务接口执行与界面操作按钮显隐 |
| **行级数据策略** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | 按数据范围过滤可访问的记录与字段，即使多个门户共享服务或数据库也不会越界 |

服务端调用 `portalCenterService.register(...)` 注册门户时，多门户插件会自动注册该门户的授权区域 `portalSurface(portalId)`（即 `portal:<portalId>`），并在 4 处自动执行总开关与门户可用性校验，门户开发者无需重复编写拦截逻辑：

1. **门户根路由**（`/portals/<key>`）：由 `PortalGate` 检查门户是否已安装启用、成员是否持有总开关以及是否至少有一页可打开，否则整站拦截。
2. **我的门户列表**（`GET /api/portalCenter/myPortals`）：服务端只返回已安装、已启用、获宿主策略授权且调用方持有总开关的门户，浏览器端再过滤出至少包含一个可打开页面的门户。
3. **业务接口分发器**（`/api/portals/<key>/*`）：在请求进入门户路由前统一校验登录态、安装状态、总开关、启用状态与宿主授权。
4. **区域前置钩子**（`beforeAuthorize`）：在任意入口（`/api/portals/<key>` 内外 HTTP 路由、API 密钥、应用内 Agent、后台任务或权限快照 `snapshot()`）校验该区域下的任何操作前，自动检查宿主授权、安装状态、启用状态与 `portalAccess(portalId)`。当门户被停用、未安装或失去授权时，即使是不受限的系统管理员（`root`）也会被拒绝访问。

## 声明客户端页面权限

在 `client/routes.ts` 中从 `@nocobase/app-plugin-multi-portal/client/routes` 导入 `definePortalRoutes`、`pageAccess` 与 `actionAccess`，通过对象签名 `{ manifest, layout?, routes }` 声明页面权限：

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import { AlertTriangle, Boxes, LayoutDashboard, LifeBuoy } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // 省略 authz 自动继承父路由的 pageAccess('materials')
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // 动作型子页面复用业务操作权限，不产生单独页面勾选项
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // 与主页面共用 'materials' 页面键，合并为角色编辑器中的同一个复选框
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // 任意可进入该门户的成员均可打开（仍需门户总开关）
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

页面授权编译与继承规则：

- **自动编译为单页或全部页面**：`definePortalRoutes` 会把 `pageAccess('<key>')` 编译为 `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`，其中 `portalAllPagesAccess(portalId)` 对应 `pageAccess('portal:<portalId>/*')`。这样角色既可以按页勾选，也可以通过 **全部页面** 一次性开放该门户的当前及后续新增页面。
- **共享页面键**：多个页面声明相同的 `pageAccess('<key>')` 时，在角色编辑器中合并为一个复选框，一次授权同时开放。
- **动作型页面复用操作权限**：新建、编辑等执行单一业务动作的弹窗或子页面直接写 `authz: actionAccess('<resource>', '<action>')`，无需再建页面键。
- **继承与默认兜底**：子路由省略 `authz` 时继承父路由的校验（访问嵌套页时整条祖先链都必须通过）；顶层路由省略 `authz` 时自动按 `pageAccess('<name>')` 保护。
- **开放页与多条件或校验**：`authz: 'skip'` 向所有能进入该门户的成员开放（仍受门户总开关约束，若出现在导航中会在角色编辑器显示为已勾选且锁定）；传入数组 `[checkA, checkB]` 时满足任意一项即可打开。

> [!WARNING]
> 请勿随意修改已发布页面的 `pageAccess('<key>')` 键值。重命名页面键会导致现有角色已经保存的对应页面授权失效，需要管理员重新勾选。

页面组件内部使用 `useCan(MATERIALS.create)` 控制按钮与入口显隐，真正的数据与操作保护始终由服务端接口完成。

## 声明服务端业务资源与数据策略

### 共享权限常量与资源注册

先在 `shared/access.ts` 中集中声明门户总开关、授权区域和业务操作，供客户端组件与服务端路由共同引用：

```ts
// shared/access.ts
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import { actionAccess } from '@nocobase/authorization/core';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS = {
  view: actionAccess('inventory.materials', 'view'),
  create: actionAccess('inventory.materials', 'create'),
  update: actionAccess('inventory.materials', 'update'),
} as const;
```

在服务端 `server/providers/portal-provider.ts` 的 `boot()` 中先注册门户（自动注册 `portalSurface(PORTAL_ID)`），再通过 `authz.resources.define(...)` 将业务资源挂到该区域下（`usedOn` 填写完整门户页面 ID `portal:<portalId>/<key>`，用于角色编辑器提示「已开操作但未开页面」的关联关系）：

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { INVENTORY_SURFACE, PORTAL_ID } from '../../shared/access.js';

export class PortalProvider extends ServiceProvider {
  override async boot(): Promise<void> {
    const portals = this.container.resolve(portalCenterServiceToken);
    const authz = this.container.resolve(authorizationToken);

    portals.register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
    });

    authz.resources.define({
      id: 'inventory.materials',
      surface: INVENTORY_SURFACE,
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

### 路由守卫与行级数据策略

在 `server/routes.ts` 中，分发器已完成门户级检查，路由处理器像主应用一样使用 `authz.guard(...)` 与 `c.var.authz.policy(...)` 保护操作与数据范围：

```ts
// server/routes.ts（片段）
router.get('/materials', authz.guard(MATERIALS.view), async (c) => {
  const policy = await c.var.authz.policy(MATERIALS.view);
  const repository = db
    .repository<MaterialRow>('invMaterials')
    .withPolicy(policy);
  const [data, total] = await Promise.all([
    repository.findMany({ limit: 50 }),
    repository.count({}),
  ]);
  return c.json({ data, meta: { total } });
});
```

服务端接口绝不能校验 `type: 'page'`；如果门户需要提供后台管理类配置接口（例如启停、全局参数设置），必须定义为独立的 `surface: 'settings'` 资源，不要混入门户业务操作区域。

### 角色与权限编辑器中的自动呈现

完成上述注册后，**角色与权限 › 多门户** 标签页会自动按门户渲染顶部切换栏、门户总开关以及 **页面访问**、**业务操作** 两个子标签页，业务操作无需在客户端做任何额外注册（管理员操作说明见[多门户使用手册](../../manual/platform/multi-portal.md)）：

- **关闭总开关保留记忆**：将门户总开关关闭后，该门户下已勾选的页面与业务操作会置灰保留并立即失效，重新开启总开关时自动恢复原勾选状态。
- **独立动作数据范围**：业务操作沿用与主应用一致的表格形态，每个动作独立维护记录范围并只提供资源声明与数据表支持的数据范围键；已有自定义筛选条件保留展示，涉及多个记录范围且范围不一致的操作以只读方式展示并按原样保存，防止误放宽其他表权限。
- **非运行中门户的状态隔离**：处于已停用、未安装、安装中、升级中、卸载中或失败状态的门户仅在切换器中展示名称与生命周期状态，不会暴露其页面或业务资源（`GET /api/portalCenter/module-options` 对角色编辑器与 API 密钥编辑器同样只返回名称和状态），原有授权记录保留，宿主标记为失效的授权列在底部供管理员清理。

## 作用域 API 密钥、应用内 Agent 与前缀外接口

不同非自然人调用方在门户中的权限边界如下：

- **作用域 API 密钥**：编辑器只提供门户总开关与 **业务操作**，永不授予页面权限，也绝不授予 `multiPortal.management` 管理权限。密钥每次请求都会与签发人当前权限实时取交集；每个业务资源的数据范围可跟随签发人，或从签发人可见记录中显式选择最多 `100` 条记录。
- **应用内 Agent**：不会持有页面权限，也不会继承任何 `surface: 'settings'` 动作。在自定义权限模式下默认勾选标记了 `agentDefault: true` 的动作；所有工具调用同样经过门户区域的 `beforeAuthorize` 钩子，必须满足门户可用且具备门户总开关。
- **敏感与高危操作**：标记了 `risk: 'sensitive'` 或 `risk: 'high'` 的业务动作不会被「全部操作」自动选中，必须显式授予；`multiPortal.management` 的安装与卸载权限与 `portalAccess` 完全分离。
- **位于 `/api/portals/<key>` 之外的接口与 Agent 工具**：只要接口或 Agent 工具校验的是声明在 `portalSurface(portalId)` 上的业务操作，区域前置钩子会自动执行宿主授权、安装启用状态与门户总开关检查，无需重复添加门户中间件。如果此类前缀外接口需要允许受限作用域 API 密钥访问，必须在认证中间件中显式启用 `authenticationToken.required({ scopedKeys: true })`，否则作用域密钥会被拒绝并返回 `403 SCOPED_KEY_FORBIDDEN`。

## 运行时隔离与架构安全边界

多门户运行在同一个 NocoBase 应用进程内，共享运行时、身份认证、角色体系以及默认主数据库连接（更多架构对比见[何时编写门户](start/when-to-write.md)）：

- **应用内数据隔离**：通过 `c.var.authz.policy(...)` 与 `.withPolicy(policy)` 强制行级与字段级隔离；需要独立的表空间或数据库凭据时，为门户配置独立数据库连接（见[数据库扩展](extensions/database.md)与[生命周期与宿主](lifecycle-and-host.md)）。
- **强隔离场景选型**：如果业务要求进程级隔离、独立账号体系、独立部署或严格租户隔离，应选用[多应用](../../manual/platform/multi-app.md)或[多租户](../../manual/platform/multi-tenant/overview.md)，而不要用多门户替代。

交付前请使用普通业务角色账号（而非 `root` 管理员）逐项验证：

1. 关闭 `portalAccess` 后，门户从 **我的门户** 消失，直接访问 `/portals/<key>` 与 `/api/portals/<key>/*` 均被拒绝；重新开启后原页面与操作勾选自动恢复。
2. 开启 `portalAccess` 但未勾选任何页面时，访问 `/portals/<key>` 被整站拒绝。
3. 仅勾选页面未勾业务操作时，页面可打开但业务接口返回 `403`；仅授业务操作未开页面时，页面打不开，直接调用接口仍受行级数据策略约束。
4. 停用或卸载门户后，所有访问（包括系统管理员与已签发的 API 密钥）立即被拒绝。

## 相关文档

- 在门户服务端路由与领域服务中落实权限守卫与数据策略：[服务端扩展](extensions/server.md)、[客户端扩展](extensions/client.md)
- 门户安装/停用/卸载状态机与宿主控制面集成：[生命周期与宿主](lifecycle-and-host.md)
- 对比多门户、多应用与多租户的隔离边界与适用场景：[何时开发门户](start/when-to-write.md)、[使用手册 › 多门户](../../manual/platform/multi-portal.md)
