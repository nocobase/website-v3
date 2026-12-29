---
title: Develop portals
metaDescription: Explore the portal package, declare pages, permissions and navigation with definePortalRoutes, customize the layout, and define and call portal endpoints with definePortalApiRoutes.
deprecated: true
---

Add a Materials page and its API to the Inventory portal from the [quick start](quickstart.md) (`@nocobase/app-portal-inventory` at `/portals/inventory`). A portal is a local package built and deployed with the application. Follow shadcn/ui conventions for pages and reuse existing application components and the NocoBase UI Library.

## Explore the portal package

The portal lives in `packages/app-portal-inventory/`. The tree omits tooling configuration and build output.

```text
packages/app-portal-inventory/
├── package.json                 # Package metadata, including portal name, description, icon and path
├── client/
│   ├── plugin.ts                # Registers page routes and locale resources
│   ├── routes.ts                # definePortalRoutes: pages, grants and navigation
│   ├── layout.tsx               # PortalLayout: logo, switcher and header actions
│   ├── assets/logo.tsx          # Placeholder logo to replace with your own artwork
│   ├── pages/overview.tsx       # Home page that calls the example API
│   └── locales/index.ts         # Page translations
├── server/
│   ├── plugin.ts                # Registers endpoints, services and database tasks
│   ├── routes.ts                # definePortalApiRoutes: portal endpoints, including the example
│   └── providers/
│       ├── index.ts             # Service provider list
│       └── portal-provider.ts   # Registers the portal as initially uninstalled
├── database/main/
│   ├── migrations/              # Portal schema migrations, initially empty
│   └── seeds/                   # Initial installation state record
└── tests/server/routes.test.ts  # Server tests for the example endpoint
```

Most changes fall into three areas:

- **Pages.** Declare pages, access and menu entries in `client/routes.ts`. Put page components under `client/pages/`.
- **Appearance.** `client/layout.tsx` controls the portal logo, navigation position and header actions.
- **APIs.** Define endpoints in `server/routes.ts`. Multi-portal mounts them under `/api/portals/inventory`, and pages call them with `usePortalApi()`.

`package.json` describes the portal. The generated `server/providers/portal-provider.ts` uses it to register the portal and rarely needs editing. The generated home page calls `GET /api/portals/inventory/examples`. Use that page and endpoint as a working pair before replacing them with your own functionality.

## Define page routes

### Declare pages with definePortalRoutes

Declare pages in `client/routes.ts` using the same route syntax as the application's [defineAppRoutes](../../developing-apps/pages-routes-and-navigation.md).

```ts
import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { definePortalRoutes } from '@nocobase/app-plugin-multi-portal/client/routes';
import { ChartNoAxesCombined } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

const routes: AppClientRouteContribution = definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      navigation: { title: 'overview', icon: ChartNoAxesCombined },
      componentLoader: () => import('./pages/overview.js'),
    },
  ],
});
export default routes;
```

- `manifest` is the portal's `package.json` and supplies its key, title and icon.
- `layout` loads the portal layout. If omitted, the plugin uses its default `PortalLayout`.
- In `routes`, `name`, `path`, `children`, `componentLoader`, `navigation` and `breadcrumb` work as in `defineAppRoutes`.

Observe these differences for portal pages:

- **Paths are relative to the portal.** `''` opens the home page at `/portals/inventory`, and `materials` opens `/portals/inventory/materials`. Omit both the portal prefix and any application base path such as `/main`.
- **Omit `auth`.** All portal pages require sign-in.
- **Page grants are generated automatically.** You can omit `authz: { resource: { type: 'page', id } }`. See [Page permissions](#page-permissions).

`definePortalRoutes` generates the root route `/portals/inventory` with the portal's own layout in place of the application's sidebar and header. Other pages render as children in its content area. Each page component renders only its content. The layout and the portal and page permission checks are already in place.

The server registers the portal from `package.json` without a page list.

```ts
// server/providers/portal-provider.ts
register({ ...portalFromPackage(manifest), defaultInstalled: false });
```

### Child pages and path parameters

Declare child pages in `children` with paths relative to the parent.

```ts
{
  name: 'materials',
  path: 'materials',
  navigation: { title: 'materials', icon: Package },
  componentLoader: () => import('./pages/materials/list.js'),
  children: [
    {
      name: 'materialDetail',
      path: ':id',                        // /portals/inventory/materials/:id
      breadcrumb: { title: 'materialDetail' },
      componentLoader: () => import('./pages/materials/detail.js'),
    },
  ],
},
```

Add `?` to make a parameter optional. For example, `stock/:warehouse?` registers both `stock/:warehouse` and `stock`.

Startup fails for a path starting with `/` or containing `..`, `?query`, `#` or `*`, a duplicate route name, or the reserved name `portal`.

### Page permissions

By default, pages contribute grants to **Roles and permissions → Portals**. Labels use `navigation.title` or, if absent, `breadcrumb.title`. Set the following fields on a route to adjust its grant.

| Declaration | Effect in the role editor |
| --- | --- |
| Default | Each top-level page has its own grant keyed by `name`. |
| `group: 'stock'` | Pages with the same `group` share one checkbox and are granted together. |
| Child in `children` | Inherits the parent grant. `access: 'own'` gives it a separate grant. Opening it still requires access to all ancestors. |
| `authz` | Replaces the default page check and omits the grant from the editor. `'skip'` allows anyone who can enter the portal to open the page. |

For example, the first two pages below share a grant, while the edit page has its own.

```ts
{ name: 'stock', path: 'stock/:warehouse?', group: 'stock', /* … */ },
{ name: 'stockHistory', path: 'stock-history', group: 'stock', /* … */ },
{ name: 'materialEdit', path: ':id/edit', access: 'own', /* Child of materials */ },
```

To open a portal page, a member needs all of the following:

1. A role grants access to this portal.
2. At least one page is accessible. A portal with no accessible page cannot be entered and is hidden from My portals even when portal access is on.
3. Access to this page, either individually or through **All pages**.

Roles store grants by `name` or `group`. Changing a published key invalidates the matching role selections. To rename a page, keep the old key as its `group`. Changing the portal URL does not invalidate grants. For administrator steps, see [Portal permissions](access.md).

## Add a page

Add a **Materials** page to the Inventory portal.

1. Create `client/pages/materials.tsx` and export the page component as the default. The layout displays the title, so omit a duplicate heading in the page. You will fill in the list in [Call portal APIs from a page](#call-portal-apis-from-a-page).

   ```tsx
   import type { ReactElement } from 'react';

   export default function MaterialsPage(): ReactElement {
     return <section className='p-6'>{/* Materials list */}</section>;
   }
   ```

2. Add the route to `routes` in `client/routes.ts`.

   ```ts
   {
     name: 'materials',
     path: 'materials',
     navigation: { title: 'materials', icon: Package },
     componentLoader: () => import('./pages/materials.js'),
   },
   ```

3. Add the `materials` label to each locale in `client/locales/index.ts`, for example `'Materials'` in English. Missing translations fall back to English.

Restart the application. Open **Materials** from the portal menu, then open `/main/portals/inventory/materials` directly and refresh. Replace `/main` if your base path differs. The page also appears in **Roles and permissions → Portals**.

## Navigation and portal layout

### Generate navigation from routes

Pages with `navigation` appear in the portal menu. Siblings are sorted by `navigation.order`, as in the application menu. Omit `navigation` for pages such as details that need no menu entry. Inaccessible items are hidden. Menu links use parameter-free paths: the entry for `stock/:warehouse?` opens `stock`. Portal pages stay out of the application's menu.

The default sidebar collapses on desktop and becomes a drawer on mobile. To use horizontal header navigation, configure `client/layout.tsx` as follows.

```tsx
<PortalLayout logo={<Logo title={title} />} navigation='top' />
```

For a custom menu, pass `sidebar` or `topNav`. Each item has the shape `{ path, title, icon?, end? }`. Use the full portal path, for example `` `${portal.entry}/materials` ``.

### Customize PortalLayout

`PortalLayout` in `client/layout.tsx` controls this portal's appearance independently of the application and other portals.

| Prop | Effect |
| --- | --- |
| `logo` | Portal logo at the top of the sidebar, or in the header when there is no sidebar. The application logo is separate. |
| `navigation` | Menu position: `'sidebar'` (default) or `'top'` for horizontal navigation in the header. |
| `sidebar`, `topNav` | Custom menus that replace the generated navigation. |
| `switcher` | Usually `<PortalSwitcher />`. Lists the member's portals and offers **Back to My portals**. |
| `headerActions` | Application header actions such as Inbox and Agent. Omit to share all, or pass `{ include: [...] }`, `{ exclude: [...] }` or `false`. |
| `userMenu` | Account menu with avatar, language selection, personal settings and sign-out by default. Pass `false` to hide it. |
| `children` | Content area. Defaults to the current page. |

Header actions reflect application-level overrides and are filtered by page permissions. If there are more than two actions on mobile, they move into **More**. The account menu stays last.

For a customer-facing portal, you might use top navigation and keep only the account menu in the header.

```tsx
<PortalLayout logo={<Logo title={title} />} navigation='top' headerActions={false} />
```

To wrap every page in the same container, render `PortalOutlet` inside your wrapper in `children`. For a single page, put the wrapper in that page instead.

```tsx
import { PortalOutlet } from '@nocobase/app-plugin-multi-portal/client/layout';

<PortalLayout logo={<Logo title={title} />} switcher={<PortalSwitcher />}>
  <div className='mx-auto w-full max-w-5xl'>
    <PortalOutlet />
  </div>
</PortalLayout>
```

To show the localized portal name in the logo, use `usePortalText(usePortal().portal)`. If new Tailwind classes have no effect, ensure the application's style scan includes the portal directory under `packages/`.

## Define portal APIs

### Endpoint paths and names

Define portal endpoints with `definePortalApiRoutes` in `server/routes.ts`. The generated `server/plugin.ts` already includes them in `routes`. Here is a materials list endpoint for Inventory.

```ts
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };

const material = z.object({ sku: z.string(), name: z.string(), unit: z.string() });

export default definePortalApiRoutes({
  manifest,
  createRouter: () =>
    new Hono<PortalApiEnv>().get(
      '/materials', // Mounted at /api/portals/inventory/materials
      describeRoute({
        tags: ['Inventory'],
        operationId: 'inventoryListMaterials',
        summary: 'List materials',
        description: 'Requires the inventory.readMaterials action.',
        responses: { 200: listResponse(material), ...apiErrorResponses },
      }),
      apiValidator('query', z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) })),
      async (c) => {
        await c.var.authz.require(readMaterials);
        const { limit } = c.req.valid('query');
        // Read materials through the business service. c.var.portal is the current portal.
        return c.json({ data, meta: { total } });
      },
    ),
});
```

Multi-portal mounts endpoints under `/api/portals/<key>`, using the same `<key>` as the portal pages. Within that prefix, follow application API conventions as though it were the portal's own `/api` root.

- Write a path relative to the prefix, for example `/materials` rather than `/inventory/materials`. Use camel case for path segments and plural nouns for resources. Register fixed paths before `:id` paths.
- Return `{ data }` on success and `{ data, meta }` for lists. Throw `ApiError` on failure and validate input with `apiValidator`.
- Declare each endpoint with `describeRoute`. Use the portal name in `tags` and identify the required permission in `description`.
- Prefix each `operationId` with the camel-case portal key, for example `inventoryListMaterials`. IDs must be unique across the application, and each method/path combination must be unique within the portal.

Invalid route declarations produce a startup error identifying the portal package. The API documentation lists the full path, such as `/api/portals/inventory/…`. Paths follow the portal key, so keep it stable after release.

`/api/portals` is reserved for multi-portal. Other plugins cannot register endpoints below it. The multi-portal plugin's own management endpoints are under `/api/portalCenter`.

### Access checks and errors

Multi-portal performs these checks in order before dispatching the request.

| Order | Requirement | On failure |
| --- | --- | --- |
| 1 | Signed in or authenticated with an API key | `401`, `PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | Portal exists and is installed | `404`, `PORTAL_NOT_AVAILABLE` |
| 3 | Caller has portal access. A scoped API key must include this portal. | `403`, `PORTAL_ACCESS_DENIED` |
| 4 | Portal is enabled and host policy permits access | `403`, `PORTAL_ACCESS_DENIED` |

These errors all use the `portalCenter` domain. See [Multi-portal service methods](reference.md#multi-portal-service-methods) for the enabled state and host policy. An undefined endpoint returns `404` and `ROUTE_NOT_FOUND`. Page grants do not participate in these checks.

After these checks, the endpoint must enforce the business action (such as `c.var.authz.require(readMaterials)` above) and the user's data scope. Portal access only grants entry.

For errors defined by a portal endpoint, use the `portalCenter` domain and a reason code unique across all portals and the plugin, such as `INVENTORY_MATERIAL_NOT_FOUND`. Preserve the original domain and reason code for errors propagated from other plugins.

For a portal-specific endpoint outside `/api/portals/<key>`, call `requirePortalAccess(context, portalId)` yourself to check portal access and installation.

### Show business actions on the Portals tab

Register business resources and actions with `authz.resourceTypes.add` as usual. To display them after page permissions in the portal's group under **Roles and permissions → Portals**, add the following server and client contributions.

```ts
// Server: inside the service provider's boot() method
app.container
  .resolve(portalCenterServiceToken)
  .placeActions(manifest, [{ type: 'warehouse', id: 'warehouse.outbound' }]);
```

```ts
// client/plugin.ts
import { placePortalActions } from '@nocobase/app-plugin-multi-portal/client/routes';

serviceProviders: [
  placePortalActions(manifest, [{ type: 'warehouse', id: 'warehouse.outbound' }]),
],
```

Disabling portal access also disables these controls. When a role has a grant for all records of a resource type, such as `{ type: 'warehouse', id: '*' }`, the action appears selected with its source. Change the grant where it originated. It is read-only here.

Do not also place these resources in the main workspace with `authz.ui.place`. Startup fails if the portal or resource is unregistered or a resource is placed twice in the same portal.

## Call portal APIs from a page

`usePortalApi()` exposes the same `request` and `stream` methods as `useApiClient()` with paths relative to `/api/portals/<key>`. Both `'materials'` and `'/materials'` request `/api/portals/inventory/materials`. Use TanStack Query directly for data fetching.

```tsx
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';

interface Material {
  readonly sku: string;
  readonly name: string;
  readonly unit: string;
}

export default function MaterialsPage(): ReactElement {
  const api = usePortalApi();
  const materials = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: readonly Material[] }>({ path: 'materials', signal }),
  });
  return (
    <section className='p-6'>
      {materials.error ? (
        <p role='alert' className='text-sm text-destructive'>{materials.error.message}</p>
      ) : null}
      <ul className='divide-y rounded-xl border'>
        {materials.data?.data.map((item) => (
          <li key={item.sku} className='flex justify-between gap-4 p-4'>
            <span className='font-medium'>{item.name}</span>
            <span className='text-sm text-muted-foreground'>{item.sku} · {item.unit}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

- **Cache keys.** `api.portalQueryKey(...)` produces `['portal', <key>, <user ID>, ...]`. Caches are separate per portal and user and are cleared when leaving the portal.
- **Outside a portal.** Pass its `package.json` to `usePortalApi(manifest)`.
- **Access failures.** `PortalLayout` handles multi-portal rejections for an expired session, missing installation or denied portal access. The page reloads on a permission change, installation or removal in another tab, or when the member selects **Retry**. Handle business errors in the page, including authentication errors propagated from other plugins.
- **Repository access.** `repository()` throws an error. For generic table operations, see the next section.

Add feedback for loading, an empty list and saving changes. Keep database connections on the server.

## Tables and database connections

The portal's `server/plugin.ts` already declares the application's `main` connection.

```ts
database: { connections: { main: {} } },
```

`main` names a connection configured by the application. `{}` selects the conventional `database/main/migrations` and `database/main/seeds` directories. It does not create a database. The application configures the database address, credentials and driver.

- **Schema.** Add a migration under `database/main/migrations/` for tables owned by the portal, such as materials. Use distinct table names across portals on a connection. Installation runs migrations. For installed portals, startup or `pnpm nocobase db apply` applies new migrations.
- **Initial data.** Put fixed data required for operation in a new seed. Keep demonstration data out of seeds. Do not change the generated installation-state seed or any executed migrations or seeds.
- **Generic CRUD.** Use the framework's `defineRepositoryApiRoutes` for generic table operations at `/api/<table>/…`. These paths have no portal prefix and use table permissions without the portal access check.
- **Additional connections.** Configure the connection and driver in the application, then declare the same name in the portal. For example, `warehouse: {}` uses migrations and seeds under `database/warehouse/`. See [Database connections](../../framework/database/connections.md). Installation requires every connection's tasks to succeed. There is no cross-database transaction. After failure, correct the cause and retry using the retained history.

Give each table one portal owner responsible for creation and migration. Other portals that need its data call the owner's public service or API and declare the dependency during server registration.

```ts
register({
  ...portalFromPackage(manifest),
  defaultInstalled: false,
  dependencies: ['@nocobase/app-portal-inventory'],
});
```

Install Inventory before installing a dependent portal. While a dependent is installed, Inventory cannot be uninstalled. Dependencies determine installation order and confer no data access.

For general patterns see [Database and migrations](../../extension-development/database-and-migrations.md), [Server APIs](../../extension-development/server-apis.md) and [Authentication, permissions and data scope](../../developing-apps/authentication-and-permissions.md).

## Verify and deliver the portal

From the application root, run the portal checks and build the application.

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm openapi:check
pnpm build
```

The generated `tests/server/routes.test.ts` covers the example endpoint: 401 when signed out, 404 when uninstalled, 403 without portal access and 200 with access. It also asserts that `findUndeclaredApiRoutes()` is empty. Test new endpoints the same way and add a case for a caller lacking the required business action.

Also check the behavior in the application:

- Enter from My portals and the switcher. Verify that menu navigation, direct URLs and refreshing produce the same access results.
- Test pages and endpoints with accounts that have access to selected pages, portal access with no accessible pages, and no portal access. Verify endpoint permissions directly as well as checking hidden menu items.
- Check navigation, the switcher and header actions at desktop and mobile widths.

Deploy portals with the application. Run `pnpm build --tar` for a deployment archive and follow [Publish an application release](../../deployment/publish-app-release.md).
