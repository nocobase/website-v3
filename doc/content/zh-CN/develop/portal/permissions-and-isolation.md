---
title: 权限与隔离
metaDescription: 基于 NocoBase 3 统一权限架构开发多门户权限：使用 portalAccess 总开关、portalSurface 区域隔离、definePortalRoutes 页面权限、服务端数据策略以及 API 密钥与应用内 Agent 边界。
---

多门户复用应用的账号、角色与统一权限引擎，不需要另建一套身份系统。门户在应用的「页面权限 × 操作权限」二维模型外增加一层**门户总开关**，并把门户内的全部业务操作隔离到专属区域（`surface`）。统一权限核心机制见[服务端授权](../app/server/authorization.md)与[客户端认证与授权](../app/client/auth.md)。

## 门户权限分层与总开关

门户访问由五层边界依次把关：

| 边界 | 标识与机制 | 职责 |
| --- | --- | --- |
| **门户管理设置** | `pageAccess('settings.portals')` 与 `multiPortal.management`（`read` / `install` / `uninstall`） | 控制管理员在 **系统设置 › 多门户** 中查看、安装与卸载门户（`install` 为敏感操作、`uninstall` 为高危操作） |
| **门户总开关** | `portalAccess(portalId)` | 关闭后门户隐藏、页面打不开且所有业务操作被拒（对人、API 密钥与 Agent 均生效） |
| **门户页面权限** | `definePortalRoutes` 内声明 `pageAccess('<key>')` | 控制人在浏览器中能否看到门户导航与打开页面 URL（天然 `humanOnly`，密钥与 Agent 不持有） |
| **门户业务操作** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | 控制门户内的按钮显隐与接口调用 |
| **行级数据策略** | `c.var.authz.policy(action)` → `.withPolicy(policy)` | 按数据范围过滤记录与字段，即使多个门户共享同一数据库或服务也互不越界 |

在服务端调用 `portalCenterService.register(...)` 时，多门户插件会自动注册专属区域 `portalSurface(portalId)`（即 `portal:<portalId>`），并在 4 处自动校验总开关，门户开发者无需手写重复拦截：

1. **门户根路由**（`/portals/<key>`）：未启用或无总开关、或有总开关但无任何可打开页面时整站拦截；
2. **我的门户列表**（`GET /api/portalCenter/myPortals`）：只返回已安装、已启用、持有总开关且至少有一页可打开的门户；
3. **接口分发器**（`/api/portals/<key>/*`）：请求进入门户路由前统一校验登录、安装启用状态与总开关；
4. **区域前置钩子（`beforeAuthorize`）**：在任意入口（HTTP 路由、API 密钥、应用内 Agent、后台任务或权限快照）鉴权该区域下的操作前自动校验授权、安装启用与总开关。已停用的门户即使对超管（`unrestricted`）也会拒绝访问。

## 声明共享标识与服务端资源

在 `shared/access.ts` 中通过 `@nocobase/authorization/core` 与 `@nocobase/app-plugin-multi-portal/shared` 声明门户总开关、归属区域与业务操作：

```ts
import { actionAccess } from '@nocobase/authorization/core';
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS_VIEW = actionAccess('inventory.materials', 'view');
export const MATERIALS_CREATE = actionAccess('inventory.materials', 'create');
```

在服务端 `Provider.boot()` 中注册门户定义后，使用 `surface: INVENTORY_SURFACE` 声明业务资源（`usedOn` 填写完整门户页面 ID `portal:<portalId>/<key>`）：

```ts
portals.register({ ...portalFromPackage(manifest), defaultInstalled: false });

authz.resources.define({
  id: 'inventory.materials',
  surface: INVENTORY_SURFACE,
  title: { key: 'operations.materials', ns: PORTAL_ID },
  collection: 'invMaterials',
  recordAccess: ['allRecords', 'customFilter'],
  usedOn: [`portal:${PORTAL_ID}/materials`],
  actions: {
    view: { title: { key: 'actions.view', ns: PORTAL_ID }, agentDefault: true },
    create: { title: { key: 'actions.create', ns: PORTAL_ID }, requires: ['view'] },
  },
});
```

角色管理页面的 **多门户** 标签页会自动按门户渲染顶部总开关和两个子标签页：**页面访问**（逐页及「所有页面」）与 **业务操作**（与主应用同构的操作表）。关闭总开关时保留勾选记忆并整体拦截。

## 声明门户页面路由

在门户客户端路由中使用 `definePortalRoutes` 与标准 `pageAccess('<key>')` / `actionAccess(...)`，不再使用旧版自定义方言或独立边界组件：

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';
import { definePortalRoutes } from '@nocobase/app-plugin-multi-portal/client';
import { MATERIALS_CREATE } from '../shared/access.js';

export default definePortalRoutes([
  {
    name: 'materials',
    path: 'materials',
    authz: pageAccess('materials'),
    navigation: { title: 'nav.materials' },
    componentLoader: () => import('./pages/materials/index.js'),
    children: [
      {
        name: 'materialDetail',
        path: ':id',
        componentLoader: () => import('./pages/materials/detail.js'),
      },
      {
        name: 'materialCreate',
        path: 'create',
        authz: MATERIALS_CREATE,
        componentLoader: () => import('./pages/materials/create.js'),
      },
    ],
  },
]);
```

- `definePortalRoutes` 会将页面上的 `pageAccess('<key>')` 自动编译为 `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`，使其同时兼容逐页授权与「所有页面」开关。
- 详情子路由省略 `authz` 自动继承父页面权限；新建、编辑等动作型子路由直接复用 `actionAccess(...)`；无需单独授权的门户内页面可显式写 `authz: 'skip'`（仍受门户总开关约束）。
- 页面内通过 `useCan(MATERIALS_CREATE)` 控制按钮显隐，通过 `usePortalApi()` 调用 `/api/portals/<key>/*` 接口。

## 保护业务接口与数据隔离

隐藏页面和导航不能代替后端鉴权。门户接口挂载在 `/api/portals/<key>/*` 下，经分发器通过登录、安装与总开关校验后，路由内部与主应用完全一致——使用 `authz.guard(...)` 拦截操作权限，并通过 `c.var.authz.policy(...)` 绑定 Repository：

```ts
router.get(
  '/materials',
  authz.guard(MATERIALS_VIEW),
  async (c) => {
    const policy = await c.var.authz.policy(MATERIALS_VIEW);
    const repo = db.repository('invMaterials').withPolicy(policy);
    const [rows, total] = await Promise.all([repo.findMany({ limit: 100 }), repo.count()]);
    return c.json({ data: rows, meta: { total } });
  },
);
```

服务端接口绝不校验 `type: 'page'`；门户的后台管理接口（如安装、启停、配置）必须独立使用 `surface: 'settings'` 资源，不与门户业务接口混用。

## API 密钥与应用内 Agent 边界

- **永远不持有页面权限**：页面权限（`page:*`）仅对浏览器中的人有效，API 密钥与应用内 Agent 编辑器会自动隐藏门户下的「页面访问」子标签页。
- **需要总开关 + 操作权限**：作用域 API 密钥或应用内 Agent 调用门户业务接口时，必须同时具备该门户的总开关（`portalAccess(portalId)`）与对应操作权限，且受持有者 / 当前对话人的权限交集与行级数据范围约束。
- **风险操作显式授权**：`risk: 'sensitive'` 与 `risk: 'high'` 操作不会被模板或全选自动勾选，需按名显式授予；门户安装与卸载接口由 `multiPortal.management` 单独管控，开放门户总开关不会附带管理权限。

## 验证清单

使用持有普通业务角色的账号（而非 root 管理员）逐项验证：

1. 关闭门户总开关后，我的门户不展示该门户，直接访问 `/portals/<key>` 与 `/api/portals/<key>/*` 均被拦截；重新开启后原页面勾选自动恢复。
2. 开启总开关但未勾任何页面时，直接访问门户根路径被整站拦截。
3. 仅勾选页面访问未勾业务操作时，页面可打开但业务接口返回 `403`；仅授权业务操作未开页面时，接口受行级策略约束但无法打开页面。
4. 卸载或停用门户后，所有接口（包括超管和已签发的 API 密钥）立即被拒绝。
