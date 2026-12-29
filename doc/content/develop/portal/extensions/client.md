---
title: Client extensions
metaDescription: Build NocoBase 3 portal client packages around defineClientPlugin, declare portal routes and navigation with definePortalRoutes, customize the frame with PortalLayout, call portal APIs via usePortalApi() with isolated caches and unified access recovery, and follow portal page conventions.
---

A portal mounts at its own root path `/portals/<key>` with `layout: 'none'`, so the host application's sidebar and header never appear inside a portal. On the client, `client/plugin.ts` exports the client plugin factory, `client/routes.ts` declares the portal's complete page and permission catalogue through `definePortalRoutes`, `client/layout.tsx` composes `PortalLayout`, and pages fetch portal business APIs with `usePortalApi()`. See [Portal structure](../start/portal-structure.md) for package layout, [Client extensions](../../plugins/extensions/client.md) for general client plugin slots, and [Server extensions](server.md) and [Permissions](../permissions-and-isolation.md) for server APIs and authorization.

## Portal client entry

Define the portal's client plugin factory in `client/plugin.ts` with `defineClientPlugin`, and re-export it as the default export from `client/index.ts`:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` must match `name` in `package.json` and drives both the portal's translation namespace and global route prefix.
- Beyond `locales` and `routes`, a portal can reuse general client plugin slots such as `serviceProviders`, `reactProviders`, client configuration helpers, and translation resources (see [Client extensions](../../plugins/extensions/client.md), [Configuration extensions](configuration.md), and [Internationalization extensions](i18n.md)). Portal pages always live inside `definePortalRoutes` rather than the host application's main sidebar.
- In the host application's `client/plugins.ts`, always register portal packages **after** `@nocobase/app-plugin-multi-portal/client` so Multi-portal's context and cross-tab sync providers initialize first.

## Declaring portal routes and navigation with `definePortalRoutes`

### Route signature and complete example

Import `definePortalRoutes` from `@nocobase/app-plugin-multi-portal/client/routes` (which also re-exports `pageAccess`, `actionAccess`, `portalAccess`, `portalAllPagesAccess`, and `portalSurface`) and call `definePortalRoutes({ manifest, layout?, routes })`:

- `manifest`: The portal package's `package.json`, supplying the portal ID, entry path (`/portals/<key>`), translation namespace, and display metadata.
- `layout` (optional): Lazy loader `() => import('./layout.js')` returning the portal's layout component; omit to use the default sidebar `PortalLayout`.
- `routes`: The portal's page route definitions.

`definePortalRoutes` automatically mounts the signed-in root route at `/portals/<key>` (`name: 'portal'`, `auth: 'required'`, `layout: 'none'`, root `authz: 'skip'`) wrapped by `PortalGate`. `PortalGate` verifies authentication, installation and enabled state, the portal master switch, and that the member can open at least one page before rendering the portal layout and matched child route.

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // Portal home page at /portals/inventory
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Omitting authz inherits the parent route's pageAccess('materials')
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Action-backed sub-page reuses a business action instead of adding a page checkbox
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // Optional parameter expands to /portals/inventory/stock/:warehouse and /portals/inventory/stock;
      // navigation links to the static URL
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // Shares pageAccess('stock') so both pages map to one checkbox in the role editor
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // Open to anyone who can enter this portal (still gated by the portal master switch)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

For page grant compilation rules, role editor behavior, and backend operation enforcement, see [Permissions](../permissions-and-isolation.md).

### Startup route validation rules

`definePortalRoutes` validates every route definition at registration time and fails startup immediately if any constraint is violated:

| Rule | Enforcement |
| --- | --- |
| **Unique route names** | Every `name` must be unique within the portal and match `/^[a-z0-9][a-z0-9._-]*$/i`. `'portal'` (`PORTAL_ROOT_ROUTE`) is reserved for the portal root route. |
| **Single leaf home page** | At most one top-level `path: ''` home page is allowed, and it cannot declare `children` (give sub-pages their own relative paths). |
| **Relative paths only** | Paths are relative to `/portals/<key>` (or the parent route). Leading `/`, path traversal (`.`, `..`, `%2e`), backslashes `\`, query strings `?` (except optional parameter segments `:param?`), hashes `#`, and wildcards `*` are rejected. |
| **Forbidden managed and legacy fields** | `auth`, `layout`, `parent`, and `components` are disallowed because `definePortalRoutes` manages them. Removed legacy fields `access` and `group` are also rejected—use `authz: pageAccess('<key>')` instead. |
| **Static URL for navigation** | Any route declaring `navigation` must have at least one static URL variant without parameters. Routes with optional segments (such as `stock/:warehouse?`) automatically expand into concrete variants, and navigation links to the static form. |

### Navigation generation and entry landing resolution

Portal pages never appear in the host application's main navigation menu; they render exclusively inside the portal's own frame:

- **Automatic portal navigation**: Routes declaring `navigation: { title, icon, order? }` automatically populate the portal's sidebar or top navigation, sorted by sibling `order` with titles translated in the portal's namespace. A route with an optional segment generates one link pointing to its static URL.
- **Permission-filtered links**: Before rendering links, `PortalLayout` evaluates the full ancestor check chain for each item and hides any page the signed-in member cannot open—including custom items passed via `sidebar` or `topNav`.
- **Entry landing resolution**: When a member opens a portal from **My portals** (`/portals`) or `<PortalSwitcher />`, `useMyPortals()` resolves the landing URL in order:
  1. Opens the portal home page (`/portals/<key>`) if permitted.
  2. Otherwise opens the first permitted static page (a page without required path parameters).
  3. If every permitted page requires path parameters (such as `:id`), opens `/portals/<key>` and renders a built-in guided landing view (`landing: true`) directing the member to open pages through record links.

> [!NOTE]
> Routes guarded solely by `authz: 'skip'` do not by themselves make a portal appear in **My portals**. In addition to holding the portal master switch, a member must be permitted to open at least one non-`skip` page.

## Shaping the layout with `PortalLayout`

### `PortalLayout` props

Import `PortalLayout` and its companion components from `@nocobase/app-plugin-multi-portal/client/layout` in `client/layout.tsx`:

| Prop | Type | Purpose |
| --- | --- | --- |
| `logo` | `ReactNode` | Portal brand shown at the top of the sidebar or start of the header. A collapsed sidebar preserves the leading `32px`, so place the mark first. |
| `navigation` | `'sidebar' \| 'top'` | Placement for links generated from route `navigation` definitions (`'sidebar'` by default; `'top'` renders links in the header). Ignored when `sidebar` or `topNav` is provided. |
| `sidebar` | `readonly PortalNavItem[]` | Custom sidebar links replacing generated links; each item is `{ path, title, icon?, end? }` with a pre-translated `title` and optional exact match `end`. Still filtered by route access. |
| `topNav` | `readonly PortalNavItem[]` | Custom links rendered in the header (without a sidebar); moves into the mobile drawer on phones. |
| `switcher` | `ReactNode` | Usually `<PortalSwitcher />`, placed below the logo in the sidebar or in the header when there is no sidebar. Omit for single-portal experiences. |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | Host application header actions: `true` (default) shows all, `include` or `exclude` filters by action ID, and `false` hides all. Respects the App's `headerActionOverrides` and page access rules. |
| `userMenu` | `ReactNode \| false` | Account menu at the end of the header; defaults to `<PortalUserMenu />`, accepts a custom node, or `false` to hide. |
| `children` | `ReactNode` | Replaces the main content area; defaults to `<PortalOutlet />`. Wrap `<PortalOutlet />` to style the container for every page in the portal. |

### Built-in responsive and runtime behaviors

`PortalLayout` and `PortalGate` provide these responsive and runtime behaviors out of the box:

- **Collapsible desktop sidebar**: Toggles between expanded (`w-64`) and icon-only (`w-16`) widths, persisting state per portal in `localStorage` (`nocobase:portal-sidebar:collapsed:<portalId>`) and syncing across browser tabs.
- **Mobile drawer (`<= 767px`)**: On phones, both sidebar and top-navigation layouts place the logo, switcher, and navigation links inside a left drawer that automatically closes after navigation.
- **Mobile header overflow**: When more than two header actions are visible on phones, overflow actions collapse into a More popover while the account menu remains last.
- **Host layout providers and asides**: Renders `AppLayoutProviders`, `PageBreadcrumbProvider`, and `<AppAsideOutlet />` beside `<main>`, so host asides (such as the in-app Agent panel) open natively inside portals; header actions go through `useHeaderActions` and honor App `headerActionOverrides`.
- **Automatic translation namespace and locale sync**: Both `PortalGate` and `PortalLayout` wrap their subtree in `<NamespaceScope ns={context.portal.namespace}>`, so `useTranslation()` inside `client/layout.tsx` and every portal page reads the portal's namespace directly (see [Internationalization extensions](i18n.md)); `useSyncServerLocale()` keeps server error messages aligned with the browser locale.
- **Unified availability and denial notices**: `PortalGate` renders a full-page `PortalNotice` (with sign-in, retry, or back-to-My-portals actions) when the session expires, access is denied, the portal is disabled or uninstalled, or no page is permitted; unauthorized child or index pages show a denial notice inside the layout.

### Common layout examples

A top-navigation portal for external customers without shared header actions or a switcher:

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

Centered, width-limited content across every page by wrapping `<PortalOutlet />`:

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

If only one page needs a narrower container, place that wrapper inside the individual page component instead of changing the shared layout.

### Auxiliary layout and portal exports

In addition to `PortalLayout` and `PortalOutlet`, Multi-portal exports these components and hooks:

| Export | Import subpath | Purpose |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page` (also re-exported from `/client/layout`) | Minimal page shell (`PageContainer` and `PageHeader`) that reads the portal's title and description from package metadata or its translation namespace. |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | Returns `{ portal, routes, Index?, landing? }` inside a portal, or `null` outside. |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | Resolves localized `{ title, description }` from package metadata or the portal's translation namespace. |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | Returns `{ portals, status, retry }` for building custom switchers or portal directories (`status`: `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`). |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | Returns `{ collapsed, mobile, closeNavigation }` inside `PortalLayout`'s sidebar, drawer, or header switcher slot (`null` outside). |
| `MyPortals`, `PortalCard`, `PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | Components rendering the `/portals` directory, individual portal cards, and tone-colored portal icons (`size?: 'xs' \| 'sm' \| 'md'`). |
| `PortalHeaderActions`, `PortalUserMenu`, `PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | Reusable building blocks for header actions, account menu, and portal switcher. |

## Calling portal APIs with `usePortalApi()`

### TanStack Query usage and cache isolation

Import `usePortalApi` from `@nocobase/app-plugin-multi-portal/client/layout` and use it directly with TanStack Query's `useQuery` and `useMutation` (for general client request conventions, see [API requests](../../app/client/api-requests.md)):

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

Key behaviors:

- **Automatic context inside portals, explicit manifest outside**: Inside a portal's `Layout` and pages, call `usePortalApi()` with no arguments. Outside a portal (such as in a main-app dashboard card), pass the portal's `package.json` manifest as `usePortalApi(manifest)`; calling `usePortalApi()` outside a portal without `manifest` throws.
- **Relative path resolution**: Both `api.request({ path })` and `api.stream({ path })` accept paths relative to `/api/portals/<key>`; `'materials'` and `'/materials'` both resolve to `/api/portals/<key>/materials`.
- **Per-portal, per-user cache isolation and cleanup**: `api.portalQueryKey(...parts)` returns `['portal', key, userId, ...parts]`, so different portals and different users never collide in TanStack Query. Because every entry shares the `['portal', key]` prefix, Multi-portal can invalidate or drop a portal's entire query scope at once on access failure, disablement, uninstallation, or teardown cleanup.
- **Why `usePortalApi().repository()` throws intentionally**: Generic collection CRUD (`/api/<collection>/...`) is not dispatched under `/api/portals/<key>`, so calling `usePortalApi().repository(...)` throws an error. Use `useApiClient().repository(name)` for generic collection endpoints governed by collection permissions (see [Repositories](../../app/database/repositories.md) and [Server extensions](server.md)).

### Access failure handling and recovery

Two helpers exported from `@nocobase/app-plugin-multi-portal/client/layout` distinguish dispatcher refusals from page-level business errors:

- `portalAccessFailureKind(error)`: Returns a failure kind only when `error` is an `ApiClientError` in domain `portalCenter` matching one of the three reserved dispatcher responses, and `undefined` otherwise:
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)`: Type guard returning `true` when `portalAccessFailureKind(error) !== undefined`.

Inside a portal, whenever a `usePortalApi()` call (`request` or `stream`) fails with a portal access failure for the current portal, `PortalGate` unmounts `PortalLayout`, renders the unified `PortalNotice`, and invalidates `['portals']` plus the portal's query scope while still rejecting the promise returned to the caller. The notice clears automatically—remounting the layout and refetching pages without a full browser reload—when any of these occurs:

1. The user's authorization revision changes (for example, an administrator restores access).
2. Another browser tab installs, enables, or uninstalls a portal (synced via `BroadcastChannel`).
3. The user clicks **Retry** on the notice screen.

All other errors—including validation `400`s, action-level `403`s, portal business errors like `INVENTORY_MATERIAL_NOT_FOUND`, and pass-through `401`s from other plugins—are left for the page to handle through `useToaster()` or inline feedback.

## Portal page conventions

Portal pages follow the same shadcn/ui component and UX conventions as application pages (see [Components and UI conventions](../../app/client/components.md) and [Plugin i18n](../../plugins/extensions/i18n.md)), with a few important differences in imports, query state, and URLs.

### Package-local `#imports` and styling

- **Components belong to the portal package**: Imports like `#components/*`, `#hooks/*`, and `#lib/*` resolve through the portal's own `package.json#imports` (and `publishConfig.imports`) into the portal's `client/` directory—never the host application's. Directory imports such as `#components/data-table` require exact entries in `imports`.
- **Never import private App shell or routing files**: Do not copy or import the host App's private shell components or `client/routing/` helpers (`back-button.tsx`, `breadcrumbs.tsx`). Declare shared client libraries in `peerDependencies`.
- **Theme tokens and Tailwind scanning**: Prefer host theme tokens (`bg-background`, `text-foreground`, `border-border`, `bg-sidebar`) and standard utility classes. When a portal introduces utility classes not already used by the host App, ensure Tailwind's content scanning includes `packages/app-portal-*`.

### Preserving list query parameters and back links

Portals do not maintain the host App's `useRouteSearches()` or `useAncestorSearch()` route-query memory. Instead, list state (search, filters, sort, pagination) travels in the URL via `location.search`:

- **Forward `location.search` across links**: Every link from a list to a record drawer, detail page, edit page, or print page—and every link back—should pass `{ pathname, search: location.search }` rather than a bare path string.
- **Render explicit back links**: `PortalLayout`'s header displays the innermost matched route title (`breadcrumb.title ?? navigation.title`) rather than breadcrumbs set with `usePageBreadcrumb`. Render an explicit back link above `PageHeader` on sub-pages:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

When a sub-page's logical parent is not its parent route (for example, a print route returning to a detail route), target the absolute portal path instead of `'..'`, preserving the same `search`.

### Absolute portal links and file download URLs

- **Absolute router links**: Never hard-code `/main` or a deployment base path. Prefix absolute router paths with `usePortal()?.portal.entry`:

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // e.g. '/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **File download and direct asset URLs**: Plain links that bypass `usePortalApi()` (such as attachment downloads or media URLs) should build their address with `resolveAppUrl` and `api${entry}/...` so they work under any deployment base path:

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## Related documentation

- Portal API routes, domain services, and cross-portal dependencies: [Server extensions](server.md)
- Portal 12-locale resource scoping and host translation checks: [Internationalization extensions](i18n.md)
- Portal access switches, role tabs, and data isolation rules: [Permissions and boundaries](../permissions-and-isolation.md)
- Shared shadcn component conventions and NocoBase UI Library: [Frontend components](../../app/client/components.md)
