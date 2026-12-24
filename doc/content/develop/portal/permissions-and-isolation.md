---
title: Permissions and isolation
metaDescription: "Build multi-portal permissions on NocoBase 3 unified authorization: portalAccess master switch, portalSurface isolation, definePortalRoutes page access, server data policies, and API key and Agent boundaries."
---

Multi-portal reuses the application's accounts, roles, and unified authorization engine. On top of the application's **page access × action permissions** model, each portal adds a single **master switch** and isolates its operations onto a dedicated authorization `surface`. See [Authorization](../app/server/authorization.md) and [Authentication and authorization](../app/client/auth.md) for the core model.

## Permission boundaries and the master switch

Portal access is governed across five layers:

| Boundary | Mechanism | Responsibility |
| --- | --- | --- |
| **Portal administration** | `pageAccess('settings.portals')` and `multiPortal.management` (`read`, `install`, `uninstall`) | Controls viewing, installing (`risk: 'sensitive'`), and uninstalling (`risk: 'high'`) portals under **System settings › Portals** |
| **Portal master switch** | `portalAccess(portalId)` | Hides the portal and blocks all pages and business operations when disabled—for people, API keys, and Agents alike |
| **Portal page access** | `pageAccess('<key>')` inside `definePortalRoutes` | Controls navigation and URL entry in the browser (inherently `humanOnly`; never held by keys or Agents) |
| **Portal operations** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | Controls portal UI buttons and backend endpoints |
| **Row-level data policy** | `c.var.authz.policy(action)` → `.withPolicy(policy)` | Enforces permitted records and fields even when multiple portals share a database or service |

When `portalCenterService.register(...)` registers a portal, Multi-portal automatically registers its authorization surface `portalSurface(portalId)` (`portal:<portalId>`) and enforces the master switch in four places—portal authors write no custom switch checks:

1. **Portal root route** (`/portals/<key>`): Rejects disabled portals, missing master switches, or callers with no accessible page inside the portal.
2. **My portals list** (`GET /api/portalCenter/myPortals`): Returns only installed, enabled portals for which the caller holds the master switch and at least one accessible page.
3. **API dispatcher** (`/api/portals/<key>/*`): Verifies authentication, installation/enabled state, and `portalAccess(portalId)` before reaching portal route handlers.
4. **Surface `beforeAuthorize` hook**: Checks entitlement, installation/enabled state, and `portalAccess(portalId)` before any action check on that surface—across HTTP routes, API keys, Agents, jobs, and `snapshot()`. A disabled portal is refused even to unrestricted administrators.

## Declaring shared constants and server resources

Declare the portal master switch, surface, and operations in `shared/access.ts` using `@nocobase/authorization/core` and `@nocobase/app-plugin-multi-portal/shared`:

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

Register the portal and its business resources in `Provider.boot()`, setting `surface: INVENTORY_SURFACE` and qualified portal page IDs (`portal:<portalId>/<key>`) in `usedOn`:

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

Under **Roles and permissions › Multi-portal**, the editor automatically renders a portal switcher, the portal master switch, and two sub-tabs: **Page access** (per-page entries plus **All pages**) and **Business operations** (matching the main app table). Turning off the master switch preserves existing selections while blocking access.

## Declaring portal routes

Declare client routes with `definePortalRoutes` and standard `pageAccess('<key>')` / `actionAccess(...)` checks—no legacy portal-only route syntax or wrapper components are needed:

```ts
import { pageAccess } from '@nocobase/authorization/core';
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

- `definePortalRoutes` compiles `pageAccess('<key>')` into `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`, supporting both per-page grants and **All pages**.
- Detail children omit `authz` to inherit parent access; action children reuse `actionAccess(...)`; pages accessible to anyone inside the portal may set `authz: 'skip'` (still gated by the master switch).
- Inside components, use `useCan(MATERIALS_CREATE)` for buttons and `usePortalApi()` to call `/api/portals/<key>/*`.

## Protecting portal APIs and isolating data

Hidden navigation never replaces server enforcement. Once the `/api/portals/<key>/*` dispatcher verifies authentication, installation, and the master switch, portal route handlers enforce operations and row scopes exactly like main-app routes:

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

Server endpoints never check `type: 'page'`. Portal administration routes (install, enable/disable, configuration) must use dedicated `surface: 'settings'` resources separate from portal business APIs.

## API keys and in-app Agents

- **No page permissions**: Page access (`page:*`) applies only to people in browsers; API key and Agent editors omit the portal **Page access** sub-tab automatically.
- **Master switch + action required**: Scoped API keys and in-app Agents calling portal APIs must hold both `portalAccess(portalId)` and the target operation grant, intersected with the holder or invoking person's permissions and row scopes.
- **Explicit risky grants**: `risk: 'sensitive'` and `risk: 'high'` operations are never preselected by templates or select-all. Portal installation and uninstallation are governed separately by `multiPortal.management` and are never implied by `portalAccess`.

## Verification checklist

Verify with an ordinary business role (never root):

1. With `portalAccess` disabled, the portal disappears from My portals and direct requests to `/portals/<key>` and `/api/portals/<key>/*` are refused; re-enabling restores previous page selections.
2. With `portalAccess` enabled but zero pages granted, opening `/portals/<key>` is refused.
3. With page access granted but no business action, the page opens while API requests return `403`; with action access only, APIs respect row policies while the page remains inaccessible.
4. After disabling or uninstalling the portal, every request—including from root and existing API keys—is immediately denied.
