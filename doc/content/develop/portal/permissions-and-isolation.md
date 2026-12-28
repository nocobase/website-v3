---
title: Permissions and boundaries
metaDescription: Implement portal access control on NocoBase 3 unified authorization using the five-layer model, automatic portalAccess master switch enforcement, definePortalRoutes page grants, portalSurface resources and row policies, API key and Agent limits, and isolation boundaries.
---

Multi-portal builds directly on the application's accounts, roles, and unified authorization engine—no separate identity system is required. On top of the application's **page access × business operations** model, each portal adds a single **master switch** and isolates all of its business operations onto a dedicated authorization `surface`. For core authorization concepts, see [Authorization](../app/server/authorization.md) and [Authentication and authorization](../app/client/auth.md); for endpoint wiring, see [Server extensions](extensions/server.md).

## Five-layer access model and the master switch

Portal access is enforced across five distinct layers:

| Layer | Identifier and mechanism | Responsibility |
| --- | --- | --- |
| **Portal administration** | `pageAccess('settings.portals')` and `multiPortal.management` (`read`, `install`, `uninstall`) | Controls viewing, installing (`risk: 'sensitive'`), enabling/disabling, and uninstalling (`risk: 'high'`) portals under **System settings › Portals** |
| **Portal master switch** | `portalAccess(portalId)` | When off, hides the portal and blocks every page and business operation—for people, API keys, and Agents alike |
| **Client page access** | `pageAccess('<key>')` inside `definePortalRoutes`, or `portalAllPagesAccess(portalId)` granted to a role | Controls browser navigation and URL access (human-only; never held by API keys or Agents) |
| **Business operations** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | Controls server endpoints and client action visibility inside the portal |
| **Row-level data policy** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | Restricts permitted records and fields even when multiple portals share a service or database |

When `portalCenterService.register(...)` registers a portal on the server, Multi-portal automatically registers its authorization surface `portalSurface(portalId)` (`portal:<portalId>`) and enforces the master switch and availability checks in four places—portal developers write no manual switch checks:

1. **Portal root route** (`/portals/<key>`): `PortalGate` blocks access whenever the portal is not installed or enabled, the caller lacks the master switch, or the caller cannot open at least one page.
2. **My portals list** (`GET /api/portalCenter/myPortals`): The server returns only installed, enabled, entitled portals for which the caller holds the master switch, and the browser further filters to portals with at least one permitted page.
3. **API dispatcher** (`/api/portals/<key>/*`): Verifies authentication, installation, the master switch, enabled state, and host entitlement before forwarding to portal route handlers.
4. **Surface `beforeAuthorize` hook**: Runs before any action check on `portalSurface(portalId)` from any entry point—HTTP routes inside or outside `/api/portals/<key>`, API keys, in-app Agents, background jobs, or `snapshot()`—checking host entitlement, installation, enabled state, and `portalAccess(portalId)`. When a portal is disabled, uninstalled, or unentitled, access is rejected even for unrestricted administrators (`root`).

## Declaring client page grants

Import `definePortalRoutes`, `pageAccess`, and `actionAccess` from `@nocobase/app-plugin-multi-portal/client/routes` in `client/routes.ts` and pass `{ manifest, layout?, routes }`:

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
          // Omitting authz inherits the parent route's pageAccess('materials')
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Action-backed sub-page reuses a business action without adding a page checkbox
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // Shares the 'materials' page key so both pages use a single role checkbox
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // Open to anyone who can enter the portal (still gated by the portal master switch)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Compilation and inheritance rules:

- **Per-page and All pages compilation**: `definePortalRoutes` compiles `pageAccess('<key>')` into `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`, where `portalAllPagesAccess(portalId)` is `pageAccess('portal:<portalId>/*')`. Roles can therefore grant individual pages or toggle **All pages** (which automatically covers pages added in future versions).
- **Shared page keys**: Multiple pages declaring the same `pageAccess('<key>')` collapse into one checkbox in the role editor.
- **Action-backed pages**: Create and edit dialogs or sub-pages reuse `actionAccess('<resource>', '<action>')` directly instead of inventing separate page grants.
- **Inheritance and top-level default**: A child route without `authz` inherits its parent's checks (every ancestor on the route branch must pass). A top-level route without `authz` defaults to `pageAccess('<name>')`.
- **Open pages and OR arrays**: `authz: 'skip'` opens the page to anyone allowed into the portal (still gated by the master switch, shown checked and locked in the role editor when listed in navigation). An array `[checkA, checkB]` opens the page when any single check passes.

> [!WARNING]
> Treat published `pageAccess('<key>')` keys as stable identifiers. Renaming a page key drops grants that existing roles already hold for that page.

Inside page components, use `useCan(MATERIALS.create)` to control button visibility while relying on server endpoints for real enforcement.

## Declaring server business resources and data policies

### Shared access constants and resource registration

Define the portal master switch, authorization surface, and business actions once in `shared/access.ts` so both client and server import the same identifiers:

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

In `server/providers/portal-provider.ts` during `boot()`, register the portal (which creates `portalSurface(PORTAL_ID)` automatically) and define business resources on that surface. Pass qualified portal page IDs (`portal:<portalId>/<key>`) in `usedOn` so the role editor can flag gaps where an operation is enabled without its page:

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

### Route guards and row-level data policies

Inside `server/routes.ts`, after the dispatcher completes portal-level checks, guard each endpoint with `authz.guard(...)` and bind `c.var.authz.policy(...)` to the repository:

```ts
// server/routes.ts (excerpt)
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

Server endpoints never check `type: 'page'`. Administrative endpoints for managing a portal's lifecycle or system settings must be declared on `surface: 'settings'`, separate from the portal's business operations surface.

### Automatic rendering in Roles and permissions

Once registered, **Roles and permissions › Portals** automatically displays a portal selector, the portal master switch, and two sub-tabs—**Page access** and **Business operations**—with no client registration required for business operations (for administrator usage, see the [Multi-portal manual](../../manual/platform/multi-portal.md)):

- **Preserved selections when switched off**: Turning the master switch off immediately blocks access while keeping page and operation selections greyed out and intact so re-enabling restores them.
- **Per-action record scopes**: Business operations render in the same table layout as the main application. Each action keeps its own record scope limited to the keys listed in `recordAccess` and supported by its collection; stored custom filters remain intact, and multi-scope operations whose scopes diverge render read-only and save unchanged so no single control widens another table's access.
- **Non-running portal status isolation**: Portals that are not currently running (disabled, uninstalled, installing, upgrading, uninstalling, or failed) appear in the selector with their name and lifecycle state only—without exposing pages or resources (`GET /api/portalCenter/module-options` returns name and status only to both role and API key editors). Existing grants are preserved, and lapsed grants reported by the host remain listed at the bottom for removal.

## Scoped API keys, in-app Agents, and endpoints outside the prefix

Non-human callers follow strict portal authorization boundaries:

- **Scoped API keys**: The API key editor exposes only the portal master switch and **Business operations**—never page grants and never `multiPortal.management` under the unified policy. Every request evaluates the real-time intersection with the issuer's current grants; per-resource record scope either follows the issuer or explicitly selects up to `100` records from those the issuer can see.
- **In-app Agents**: Agents never hold page grants and never inherit `surface: 'settings'` actions. In custom mode they default to actions marked `agentDefault: true`, and every tool call still runs through the portal surface's `beforeAuthorize` hook requiring portal availability and the master switch.
- **Sensitive and high-risk actions**: Actions marked `risk: 'sensitive'` or `risk: 'high'` are excluded from select-all controls and must be granted explicitly. Portal installation and uninstallation (`multiPortal.management`) are completely separate from `portalAccess`.
- **Endpoints and Agent tools outside `/api/portals/<key>`**: Any route or Agent tool checking an action defined on `portalSurface(portalId)` automatically inherits entitlement, installation/enabled state, and master switch checks via the surface's `beforeAuthorize` hook—no extra portal middleware is required. To let scoped API keys call an endpoint outside `/api/portals/<key>`, explicitly configure `authenticationToken.required({ scopedKeys: true })`; otherwise scoped keys are rejected with `403 SCOPED_KEY_FORBIDDEN`.

## Runtime isolation and architectural security boundaries

Portals run inside a single NocoBase application process, sharing the runtime, authentication system, roles, and (by default) the main database connection (see [When to write a portal](start/when-to-write.md) for architecture selection):

- **In-app data isolation**: Enforce row and field isolation through `c.var.authz.policy(...)` and `.withPolicy(policy)`, and configure a dedicated database connection when schema or credential separation is needed (see [Database extensions](extensions/database.md) and [Lifecycle and host](lifecycle-and-host.md)).
- **Hard isolation requirements**: When requirements call for process isolation, separate user directories, independent deployments, or strict tenant isolation, use [Multi-app](../../manual/platform/multi-app.md) or [Multi-tenant](../../manual/platform/multi-tenant/overview.md) instead of Multi-portal.

Before shipping, verify with an ordinary business role (never `root`):

1. With `portalAccess` off, the portal disappears from **My portals**, and direct access to `/portals/<key>` and `/api/portals/<key>/*` is denied; turning it back on restores previous page and operation selections.
2. With `portalAccess` on and zero pages granted, opening `/portals/<key>` is denied.
3. With page access only, the page opens while API requests return `403`; with business actions only, the page cannot open while API requests still obey row-level policies.
4. After disabling or uninstalling the portal, every request—including from unrestricted administrators and existing API keys—is immediately rejected.

## Related documentation

- Enforce portal guards and record policies in API routes and services: [Server extensions](extensions/server.md), [Client extensions](extensions/client.md)
- Portal installation state machine, enable/disable behavior, and host integration: [Lifecycle and host](lifecycle-and-host.md)
- Choose between Multi-portal, Multi-app, and Multi-tenant isolation boundaries: [When to write a portal](start/when-to-write.md), [Manual › Multi-portal](../../manual/platform/multi-portal.md)
