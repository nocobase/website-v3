---
title: Pages and menus
metaDescription: "Declare NocoBase 3 client routes with defineAppRoutes, system and personal settings routes, defaultChild, route overlays with automatic DiscardScope, workspace sidebars, declarative menus, Personal Settings dialog mode, and plugin eject overrides."
---

NocoBase 3 uses declarative route definitions to describe URLs, lazy page loaders, presentation hosts, auth and authorization rules, workspace sidebars, and breadcrumbs, while keeping menu grouping and ordering in dedicated configuration files.

## Route registration and three surfaces

### defineAppRoutes, system settings, and personal settings

`@nocobase/app-client/plugins` (and `@nocobase/app-client`) exports three surface-specific helpers:

| Helper | Mount prefix | Surface and built-in categories |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | `/` | Main workspace routes; `options` accepts `{ layout?: 'none' | 'fullWidth'; disabled?: boolean }` |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`) | System settings; `SYSTEM_SETTINGS_CATEGORIES` (`account`, `ai` submenu by default, `messages`, `automation`, `data`, `application`, `system`, fallback `other`) |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`) | Personal settings; `PERSONAL_SETTINGS_CATEGORIES` (fallback `account`, `integrations`; legacy aliases `preferences`/`messages`/`other` map to `account`) |

Declare application routes in `client/routes.ts` and wire them in `client/runtime.ts`:

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### Default child routes and runtime exclusion

- **Built-in `defaultChild`**: pages or path-owning groups with children can set `defaultChild: '<childName>'`. Startup validation ensures the target is a static-path descendant page and automatically mounts `<Route index element={<Navigate replace to={route.defaultChild.path} />} />` without manual `matchPath` / `<Navigate>` code.
- **Disabling and excluding routes**: individual route contributions accept `{ disabled: true }`; the host runtime can also disable whole areas or IDs in `client/runtime.ts` via `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })`.
- **`client.systemSettings.enabled` caveat**: setting `client.systemSettings.enabled: false` in static `config.yaml` unmounts `/settings` in `AppRouter`, but `server/config/client.ts` does not mark it `writable`, so it cannot be changed via `nocobase config set`.

## Path parameters, nesting, and presentations

### Static paths, dynamic params, and query state

- Static segments (`orders/new`) and dynamic parameters (`orders/:id`) coexist cleanly; duplicate canonical paths or conflicting parameter names at the same level (`:id` vs `:orderId`) fail startup validation.
- Persist list filters, sorting, and pagination in URL search parameters using `useListLocation` and `useTableUrlState` in [API requests](api-requests.md). Check whether an optional target route is registered with `useHasRoute(routeId)`.

### Child pages, route dialogs, and route drawers

Child routes declare how they render over their parent via `presentation` (`AppClientRoutePresentation`):

| `presentation.kind` | Behavior and shell component |
| --- | --- |
| `'content'` | Renders inline inside the parent's `<Outlet />` |
| `'child-page'` | Covers the parent's main content area while preserving parent state; wrap the child with `<RouteChildPage>` (`#components/route-child-page`) |
| `'dialog'` | Opens a modal dialog over the parent (requires `presentation.title`, optional `namespace`); wrap the child with `<RouteDialog>` (`#components/route-overlay`) |
| `'drawer'` | Opens a side drawer over the parent (requires `presentation.title`, optional `namespace`); wrap the child with `<RouteDrawer>` |

`@nocobase/app-client/route-containers` shares `RouteOverlayContext`, `RouteOverlayHostContext`, and `RouteChildPageHostContext` so plugin and application overlays reuse one host panel.

### Returning to parent, automatic DiscardScope, and navigation guards

- **Returning with preserved filters**: use `<BackButton>` (`#components/back-button`) or `useAncestorSearch(pathname, publicKeys)` to return to the parent list with its search parameters intact.
- **Automatic unsaved-changes guard (`DiscardScope`)**: `<RouteDialog>`, `<RouteDrawer>`, and `<RouteChildPage>` **automatically wrap children in `DiscardScope`**. Pass `values` and `savedValues` to `<FeedbackForm>` (`#components/feedback-form`)—or pass an optional `dirty` prop on the overlay—to get consistent discard confirmation across backdrop clicks, `Esc`, browser back, and route transitions. **Do not add a second manual `AlertDialog` and `useNavigationGuard` inside a `RouteDialog`.**
- **Custom guard signature**: for non-form leave checks, pass `(attempt: NavigationAttempt) => boolean | Promise<boolean>` to `useNavigationGuard`, where `attempt` provides `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }`. Same-URL overlay depth changes triggered by mobile `useOverlayBackDismiss` automatically bypass page guards.

## Auth, permissions, and layout constraints

### Auth redirects, authz inheritance, and personal settings defaults

- **Automatic post-login redirect**: `auth` accepts `'required'` (default), `'guest'`, or `'optional'`. Unauthenticated visits to `auth: 'required'` routes redirect to `/login?redirect=<encodedPath>`, and `GuestAuthentication` returns the user to that validated in-app path after sign-in.
- **`authz` checks and OR arrays**: accepts `'skip'`, `'unrestricted'`, a single check (`pageAccess`, `actionAccess`), or a non-empty array of checks (OR semantics). Child routes inherit their nearest ancestor's `authz` when omitted.
- **Top-level defaults**:
  - Top-level `auth: 'required'` pages in `defineAppRoutes` and `defineSystemSettingsRoutes` default to `'unrestricted'` when `authz` is omitted (logging a dev warning).
  - **`definePersonalSettingsRoutes` exception**: omitting `authz` on `auth: 'required'` personal settings pages defaults to **`'skip'`** so every signed-in user can manage their own account.
  - `auth: 'guest'` and `'optional'` routes default to `'skip'`.

### Layout rules, permission recheck draft preservation, and load retries

- **`layout` matrix**: accepts `'fullWidth'` or `'none'` and requires `auth: 'required'`. `defineSystemSettingsRoutes()` allows **only `'fullWidth'`**; `definePersonalSettingsRoutes()` **forbids `layout`**; descendant routes cannot override an ancestor page's `layout`.
- **Draft-preserving permission rechecks**: when live permission invalidation triggers a recheck on a mounted page, `ClientRoute` hides the tree inside React 19 `<Activity mode="hidden">` while blocking navigation via `useNavigationGuard` and `beforeunload`. If still allowed, unsaved drafts survive intact; if revoked, the page unmounts to the denied view.
- **Two-stage chunk failure recovery**: lazy import failures show a **Retry** button first, then add a **Reload page** action if retrying still fails (bypassing stale browser module-map failures).

## Menu composition, workspace sidebars, and header extensions

### Declarative app and settings menus

Menu layout lives in `client/config/` using primitives from `@nocobase/app-client/menu` (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`):

- `client/config/app-menu.ts`: main navigation (`appMenu`) and per-workspace sidebars (`sidebarMenus`).
- `client/config/settings-menu.ts`: system settings (`systemSettingsMenu`, replacing deprecated `defineSettingsCategories()`) and personal settings (`personalSettingsMenu`).
- `client/config/header-menu.ts`: header actions (`headerActionsMenu`) and user menu (`userMenu`).

All six config exports accept either a **static entry array** or a **builder function `(context) => entries`**. Fold state persists across mobile drawer unmounts via `useMenuFolds` / `useSettingsFolds`, auto-expanding ancestors of the active item.

### Workspace sidebars and primary actions

Inside `defineAppRoutes()`, **both pages and pure groups can declare `sidebar`** (requires `auth: 'required'`, `layout !== 'none'`, and no ancestor `sidebar`):

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // Use routeId (bare name, <pkg>:<name>, or app:<name>) or in-place useAction
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- A pure group with `sidebar` collapses into a single main-menu link navigating to its first permitted child page.
- Bare keys in `sidebarMenus` match application routes only (`source === 'application'`); plugin sidebars must use `<packageName>:<routeName>`.
- `useSidebarReturn` tracks area history so the sidebar header's back link returns to the previous workspace.

### Header actions, user menu items, badges, and layout extensions

- **Header actions (`defineHeaderActions` / `defineHeaderActionOverrides`)**: supports `name`, `order`, `placement?: 'auto' | 'beforeAccount'`, `component`, `auth?: 'required' | 'optional'`, `routeId?`, `badge?`, and `visibility?: 'default' | 'optional'`. Below `768px`, regular actions keep at most 2 inline items (collapsing overflow into a More popover that sums overflow badge counts with highest urgency tone `danger > attention > default`), while `beforeAccount` stays inline.
- **User menu items (`defineUserMenuItems` / `defineUserMenuItemOverrides`)**: `component` receives `{ closeMenu }`; mount modal dialogs via `overlay?: ComponentType` so closing the dropdown does not unmount active dialogs.
- **Badges**: `AppLayout` renders main, workspace, and settings menus via `<ComposedNavigation>` and `<SettingsNavigation>` (`<NavigationMenu>` is used only for the pinned System settings footer button). Pass dynamic badges via `<ComposedNavigation badges={...} />` or `navigation.badge`; **page entries inside collapsible submenus also render `SubEntryBadge`**.
- **Layout extensions (`defineLayoutExtensions`)**: plugins contribute `{ name, provider?, aside? }` mounted in `AppLayoutProviders` and `<AppAsideOutlet>` beside `<main>` (for example, side AI panels).

### Personal Settings dialog mode and breadcrumbs

- **Personal Settings dialog mode**: setting `client.personalSettings.openMode: 'dialog'` (default `'page'`) in `config/config.yaml` makes `usePersonalSettingsNavigation()` open `/me/*` inside a modal dialog via `?personalSettings=<subpath>`, keeping the background page mounted and bypassing background leave guards.
- **Dynamic breadcrumbs**: `Breadcrumbs` automatically includes ancestor menu pages, prepends the settings area home level, and hides unauthorized ancestors. Append dynamic segments (such as an order number) with `usePageBreadcrumb(levels)` (levels are compared via `JSON.stringify`, so keep them JSON-serializable).

## Cross-package mounting and component overrides

### parent mounting rules and settings group kinds

- **`parent` targets**: can reference either a pure group or a **layout page declaring `children`**. In system/personal settings contributions, a bare `parent` targets a shared settings category (falling back to `'other'` / `'account'`).
- **Settings group metadata**: top-level settings categories set `category: true` (root only, optional `submenu?: boolean`); nested settings groups must specify `kind: 'module' | 'submenu'` (`kind: 'module'` renders child pages as URL-backed tabs via `SettingsModulePage` and supports `defaultOpen`).

### Plugin eject overrides and the presentation pitfall

Customize plugin pages via `pnpm nocobase plugin eject <plugin>`, which writes registrations into `client/overrides/index.ts` (already wired into `client/runtime.ts` through `applyClientRouteComponentOverrides`).

**Critical pitfall**: `applyClientRouteComponentOverrides()` **drops the original route's `presentation` by default**. When overriding a plugin `dialog`, `drawer`, or `child-page` route, **explicitly set `presentation: 'inherit'`** (or provide a custom `presentation` object), otherwise the page renders inline:

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // preserves dialog / drawer / child-page host
  },
]);
```

## Route configuration reference

| Field | Applies to | Default / rules |
| --- | --- | --- |
| `name` | Page / group | Required, unique within package; combined with package name to form `routeId` |
| `path` | Page / path-owning group | Static, relative, or `:param` segments; conflicting siblings rejected |
| `componentLoader` | Page | `() => import('./page.js')`; wrapped in `<NamespaceScope ns={route.packageName}>` |
| `defaultChild` | Page / path-owning group | Static-path descendant page name for automatic `index` redirect |
| `auth` | Page / group | `'required'` (default), `'guest'`, `'optional'`; immutable on descendants |
| `authz` | Page / group | `'skip'`, `'unrestricted'`, single check, or non-empty OR array; personal settings default `'skip'` |
| `layout` | Page / group | `'fullWidth' | 'none'`; requires `auth: 'required'`; system settings allow `'fullWidth'` only; personal settings forbid `layout` |
| `presentation` | Child page | `{ kind: 'content' | 'child-page' | 'dialog' | 'drawer', title?, namespace? }` |
| `sidebar` | App page / pure group | `true` or `{ primaryAction?, footerItems?, backLabel?, contentLoader? }`; cannot nest |
| `navigation` | Page / group | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | Cross-package mount | Target group or layout-page `routeId` (bare names target shared settings categories) |
| `category` / `kind` / `submenu` / `defaultOpen` | Settings pure group | Top-level categories use `category: true`; sub-groups require `kind: 'module' | 'submenu'` |

## Related documentation

- Build pages with shadcn conventions and NocoBase UI Library blocks: [Frontend components](components.md)
- Protect routes with `auth` and `authz` guards and inspect permissions in UI: [Authentication and authorization](auth.md)
- Translate navigation titles, breadcrumbs, and page copy: [Internationalization](i18n.md)
- User-facing overview of default layout regions and menu organization: [Manual › Pages and menus](../../../manual/foundation/pages-and-menus.md)
