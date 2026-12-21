---
title: "Pages, routes, and menus"
metaDescription: Contribute business pages, System and Personal settings pages, workspace sidebars, menu badges, and ejectable client pages from a NocoBase 3 plugin.
---

A plugin contributes browser pages through static route declarations in `client/routes.ts`, which also power the application's navigation menus and breadcrumbs. `client/plugin.ts` aggregates those routes, and the App loads them when it registers the plugin's Client factory.

This guide first builds a multi-view Help center plugin (with Guide and FAQ child pages), then covers settings menu placement, independent workspace sidebars, navigation badges, header actions, route overrides, and ejectable client page rules. For single-page API integration, see [Write your first plugin](../start/write-your-first-plugin.md). For component authoring and forms, see [Components, styles, and theme tokens](components-and-tokens.md), [UI components and interactions](../../app/client/ui-components-and-interactions.md), and [Data requests and forms](../../app/client/data-requests-and-forms.md).

## Use an agent

In an existing App, describe the required navigation behavior:

```text
Create a help-center plugin with a Help center entry in the signed-in menu.
Add Guide and FAQ child pages, with Guide as the default.
Keep the selected view when switching pages, refreshing, or using browser history.
Support English and Chinese. Use @nocobase/create-plugin, test it, and register it in the App.
```

The walkthrough below details the manual implementation.

## Build a multi-view plugin page

### 1. Prepare the plugin and page components

Run every command from the App root. File paths below are relative to `packages/app-plugin-help-center/`.

```bash
pnpm create @nocobase/plugin@beta help-center \
  --with client.routes --with client.locales

pnpm --filter @nocobase/app-plugin-help-center exec shadcn add \
  @nocobase/page-container @nocobase/page-header
```

The generator adds the plugin to `packages/` with a `workspace:*` dependency, and `shadcn add` installs `PageContainer` and `PageHeader` into the plugin's `client/components/`. Move runtime imports (`react`, `react-router`, and any client helper added by the component installer such as `cn`) from `devDependencies` to `peerDependencies`, preserving the generated versions, then run `pnpm install` from the App root. Keep the generated `client/plugin.ts` and `client/index.ts`.

### 2. Declare routes, navigation, and access guards

Replace `client/routes.ts`:

```ts
import {
  defineAppRoutes,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

const routes: readonly AppClientRouteContribution[] = [
  defineAppRoutes([
    {
      name: 'help',
      path: '/help',
      auth: 'required',
      authz: 'skip',
      navigation: { title: 'title', order: 100 },
      breadcrumb: { title: 'title' },
      componentLoader: () => import('./pages/help/index.js'),
      children: [
        {
          name: 'helpGuide',
          path: 'guide',
          componentLoader: () => import('./pages/help/guide.js'),
        },
        {
          name: 'helpFaq',
          path: 'faq',
          componentLoader: () => import('./pages/help/faq.js'),
        },
      ],
    },
  ]),
];

export default routes;
```

| Field | Role |
| --- | --- |
| `name` | Stable, unique route name within the plugin (forms `<packageName>:<name>` globally) |
| `path` | Application-internal path without deployment base prefix (children use relative paths like `guide`) |
| `auth` | `'required'` (default), `'guest'` (redirects signed-in users away), or `'optional'`; descendants inherit and cannot change it |
| `authz` | Stable page guard via `pageAccess('<id>')`, `actionAccess('<resource>', '<action>')`, `'skip'`, or `'unrestricted'` |
| `componentLoader` | Lazy dynamic import returning a module whose default export is a React component (uses `.js` specifier) |
| `navigation` | Adds a menu entry; `title` is a translation key in the plugin namespace, `icon` accepts `className`, lower `order` appears first |
| `breadcrumb` | Independently adds a breadcrumb trail entry (allowed on parameterized pages; omitted on tabs, dialogs, and drawers) |
| `children` | Nested routes rendered inside the parent page's `<Outlet />` |

Never include `/main` or another deployment prefix in `path`; the runtime restores it automatically. Dynamic (`:id`) and wildcard paths cannot declare `navigation` because menus require concrete destinations.

For protected business pages, import `pageAccess` and `actionAccess` from `@nocobase/app-client/plugins` (or `@nocobase/authorization/core` in shared code) and declare `authz` on the first protected page of every path:

```ts
authz: pageAccess('orders')
```

An array such as `[pageAccess('orders'), pageAccess('reports')]` accepts any matching check. Navigation groups without `componentLoader` cannot declare `authz`. If access is denied, the entry disappears from navigation and its `componentLoader` never executes. Client `auth` and `authz` govern browser navigation only and never replace Server API authentication and authorization; see [Routes and HTTP APIs](../server/routes-and-apis.md).

### 3. Implement parent and child pages

Create `client/pages/help/index.tsx`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import {
  matchPath,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useResolvedPath,
} from 'react-router';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

export default function HelpPage(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const parentPath = useResolvedPath('.');
  const isParentEntry = matchPath(
    { path: parentPath.pathname, end: true },
    location.pathname,
  );

  if (isParentEntry) {
    return (
      <Navigate to={{ pathname: 'guide', search: location.search }} replace />
    );
  }

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      <nav aria-label={t('sections')} className='flex gap-4 border-b pb-3'>
        <NavLink
          to={{ pathname: 'guide', search: location.search }}
          className='text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground'
        >
          {t('guide.title')}
        </NavLink>
        <NavLink
          to={{ pathname: 'faq', search: location.search }}
          className='text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground'
        >
          {t('faq.title')}
        </NavLink>
      </nav>
      <Outlet />
    </PageContainer>
  );
}
```

Use child routes for page-level Tabs by default. Identify the exact parent URL using `useResolvedPath('.')` and `matchPath({ path: parentPath.pathname, end: true }, location.pathname)`, then redirect with `replace` while preserving `location.search`. Never invent a route `index` field, and never redirect an explicit child URL merely because it is not the default or is denied. When child tabs have distinct permissions, wait until permission checks finish, pick the first accessible tab, and display an empty or denied state if none are accessible.

Create `client/pages/help/guide.tsx` and `client/pages/help/faq.tsx`:

```tsx
// client/pages/help/guide.tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export default function GuidePage(): ReactElement {
  const { t } = useTranslation();
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('guide.title')}</h2>
      <p className='text-sm text-muted-foreground'>{t('guide.content')}</p>
    </section>
  );
}
```

```tsx
// client/pages/help/faq.tsx
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

export default function FaqPage(): ReactElement {
  const { t } = useTranslation();
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('faq.title')}</h2>
      <p className='text-sm text-muted-foreground'>{t('faq.content')}</p>
    </section>
  );
}
```

Child views render inside the parent's `PageContainer`, so they omit a second container or top-level page header. For URL-addressable dialogs and drawers, copy the overlay components into the plugin and call `useRouteOverlay()` inside a descendant component rendered inside `RouteDialog` or `RouteDrawer`, never in the parent component that renders the wrapper.

### 4. Add translations, test, and register

Define typed locale resources in `client/locales/en-US.ts`, `client/locales/zh-CN.ts`, and all remaining supported languages (see [Client services and localization](services-and-i18n.md) for the complete 10-language convention), keeping dynamic imports in `client/locales/index.ts`.

Test the actual route declarations and component loaders in `tests/client/routes.test.tsx`:

```tsx
import { renderWithApp } from '@nocobase/app-testing/client';
import type { AppClientRouteDefinition } from '@nocobase/app-client/plugins';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';

import helpCenter from '../../client/index.js';
import routes from '../../client/routes.js';

async function renderRoute(
  definition: AppClientRouteDefinition,
): Promise<ReactElement> {
  const Component = definition.componentLoader
    ? (await definition.componentLoader()).default
    : undefined;
  const children = await Promise.all(
    (definition.children ?? []).map(renderRoute),
  );
  return (
    <Route
      key={definition.name}
      path={definition.path}
      element={Component ? <Component /> : undefined}
    >
      {children}
    </Route>
  );
}

function LocationProbe(): ReactElement {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid='location'>
        {location.pathname}
        {location.search}
      </output>
      <button onClick={() => void navigate(-1)}>Back</button>
    </>
  );
}

async function openPage(route: string, locale = 'zh-CN'): Promise<void> {
  const children = await Promise.all(
    routes.flatMap((contribution) => contribution.routes).map(renderRoute),
  );
  await renderWithApp(
    <>
      <Routes>{children}</Routes>
      <LocationProbe />
    </>,
    {
      plugins: [helpCenter()],
      namespace: '@nocobase/app-plugin-help-center',
      locale,
      route,
    },
  );
}

describe('help center navigation', () => {
  it.each(['/help', '/help/'])(
    'redirects only the parent %s and preserves query and history',
    async (parent) => {
      await openPage(`${parent}?from=menu`);
      expect(
        await screen.findByRole('heading', { name: '使用指南' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/help/guide?from=menu',
      );
      fireEvent.click(screen.getByRole('link', { name: '常见问题' }));
      expect(
        await screen.findByRole('heading', { name: '常见问题' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '常见问题' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      await waitFor(() =>
        expect(screen.getByTestId('location')).toHaveTextContent(
          '/help/guide?from=menu',
        ),
      );
    },
  );

  it('keeps a direct child URL and renders English', async () => {
    await openPage('/help/faq?from=link', 'en-US');
    expect(
      await screen.findByRole('heading', { name: 'FAQ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Help center' }),
    ).toBeInTheDocument();
  });
});
```

Run plugin checks, register the plugin, and verify in the running App:

```bash
pnpm --filter @nocobase/app-plugin-help-center format
pnpm --filter @nocobase/app-plugin-help-center check
pnpm nocobase plugin register @nocobase/app-plugin-help-center --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-help-center --no-install
pnpm dev
```

Verify that clicking Help center opens `/main/help/guide`, `/main/help?from=menu` preserves query parameters, refreshing `/main/help/faq` stays on FAQ, browser Back/Forward matches URLs, switching languages updates menus and copy, signed-out visits trigger sign-in, and `pnpm build` succeeds.

## System settings and personal settings placement

Keep everyday business pages in `defineAppRoutes()`. Administration pages belong under `/settings` through `defineSystemSettingsRoutes()`, and self-service account pages belong under `/me` through `definePersonalSettingsRoutes()`. A plugin can return multiple route contributions as an array from `client/routes.ts`.

### System settings routes

System settings paths are relative to `/settings` (the category never appears in the URL). A top-level page joins a built-in category via `parent` using `SYSTEM_SETTINGS_CATEGORIES` (`account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`):

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { HardDrive } from 'lucide-react';

export default [
  defineAppRoutes([/* business pages */]),
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.data,
      name: 'storageSettings',
      path: '/storage', // resolves to /settings/storage
      authz: pageAccess('settings.fileStorage'),
      navigation: {
        title: 'settings.storage',
        description: 'settings.storageDescription',
        icon: HardDrive,
        order: 100,
      },
      breadcrumb: { title: 'settings.storage' },
      componentLoader: () => import('./pages/storage-settings.js'),
    },
  ]),
];
```

Key placement rules for System settings:

- Built-in categories carry explicit orders 100 apart (`account` 100, `ai` 200, `messages` 300, `automation` 400, `data` 500, `application` 600, `system` 700, `other` 900). Regular categories flatten their entries to top level by default, while `ai` renders as a default-collapsed submenu.
- A multi-view settings module declares a group with `kind: 'module'` inside a category, whose child pages become URL-backed tabs; a submenu container declares `kind: 'submenu'`. A plugin with domain configuration can add a custom category by declaring a root group with `category: true` (and optionally `submenu: true`) without `parent`, `path`, or `breadcrumb`.
- Without an explicit `authz`, a System settings page admits only unrestricted administrators. Always give each settings page a dedicated `pageAccess(...)` guard and protect its Server API independently with `actionAccess(...)`; never check page grants on the Server.
- Applications control where the System settings entry sits via `config.yml` (`client.systemSettings.entry`: `sidebar` | `header` | `none`, and `client.systemSettings.enabled`), and customize menu grouping or order in `client/config/settings-menu.ts` (and `client/config/app-menu.ts` for the main sidebar). Mark optional pages with `navigation.visibility: 'optional'` so they remain hidden until an App places them explicitly.

### Personal settings routes

Pages where each signed-in user manages their own preferences, API keys, or connected accounts use `definePersonalSettingsRoutes()`, mounted under `/me` from the account menu and grouped under `PERSONAL_SETTINGS_CATEGORIES` (`account` or `integrations`):

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // resolves to /me/mail-accounts
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

Without its own `authz`, a personal settings page admits every signed-in user (`auth: 'required'`, `authz: 'skip'`) and stays out of the role permission tree; its API must read and write only the session user's own data. A feature with both administrative and personal surfaces declares one page on each surface. See [Plugin configuration and system settings](../delivery/configuration-and-settings.md) for settings API and editor patterns.

## Workspace sidebars (`route.sidebar`)

For a rich module that needs its own left navigation sidebar (similar to System settings, such as approvals, mail, or knowledge workspaces), declare `sidebar` on a page or group inside `defineAppRoutes()`.

- Set `sidebar: true` to replace the main menu with a sidebar built automatically from the route's `children`, with a Back button above it. In the main sidebar, only the parent route appears (its children stay inside the module sidebar).
- Pass an `AppClientRouteSidebar` object to add a `primaryAction`, `footerItems`, custom `backLabel`, or a lazy `contentLoader` for data-driven navigation (mail folders, conversation lists, or document trees):

```ts
import { defineAppRoutes, pageAccess } from '@nocobase/app-client/plugins';
import { Mail, PenSquare, Settings } from 'lucide-react';

export default defineAppRoutes([
  {
    name: 'mail',
    path: '/mail',
    auth: 'required',
    authz: pageAccess('mail'),
    navigation: { title: 'navigation.mail', icon: Mail },
    sidebar: {
      backLabel: 'navigation.back',
      primaryAction: { routeId: 'mailCompose', title: 'navigation.compose', icon: PenSquare },
      footerItems: [{ routeId: 'settingsMail', icon: Settings }],
      contentLoader: () => import('./sidebar/mail-sidebar.js'),
    },
    componentLoader: () => import('./pages/mail/layout.js'),
    children: [
      // child routes rendered inside the workspace
    ],
  },
]);
```

Constraints and runtime hooks for `route.sidebar`:

- `sidebar` is allowed only on `defineAppRoutes()` entries with `auth: 'required'` and the application shell (not `layout: 'none'`). A descendant cannot declare a second `sidebar`, and settings routes cannot declare `sidebar` because settings already have their own sidebar.
- In `primaryAction` and `footerItems`, `routeId` accepts a bare route name in the same package, `<packageName>:<name>` for another package, or `app:<name>` for an application route. The link appears only when the viewer's `authz` permits that target page.
- A `contentLoader` component receives `{ routeId, collapsed, closeMobile }` (`AppClientRouteSidebarContentProps`) while the shell retains Back, `primaryAction`, `footerItems`, collapse state, and mobile drawer handling.
- Inside a page, call `useRouteSidebarActive()` from `@nocobase/app-client` to detect whether the shell is displaying the module's independent sidebar; if it returns `undefined` (for example, in a custom shell or when disabled in `sidebarMenus`), render in-page fallback navigation.

## Navigation badges, groups, layout modes, and header actions

### Menu groups and cross-package attachment

- **Menu group**: declare `name`, `navigation`, and `children` without `componentLoader`. Omit `path` for a menu-only grouping, or specify `path` to prefix descendant URLs.
- **Appending to another package's group**: a root route in `defineAppRoutes()` may declare `parent: '<package-name>:<group-name>'` (or a bare group name in the same package) to attach under an existing group or layout route. Its path is relative to the target, while its package and translation namespace remain the contributing plugin's. Entries inside `children` cannot also set `parent`.

### Navigation badges

`navigation.badge` renders a count next to a menu entry (such as unread notifications or pending tasks). Provide a React hook returning `{ count, tone?: 'default' | 'attention' }` or `undefined` (`undefined` or `0` renders nothing):

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { useUnreadCount } from './hooks/use-unread-count.js';

export default defineAppRoutes([
  {
    name: 'inbox',
    path: '/inbox',
    authz: 'skip',
    navigation: {
      title: 'navigation.inbox',
      badge: () => {
        const unread = useUnreadCount();
        return unread ? { count: unread, tone: 'attention' } : undefined;
      },
    },
    componentLoader: () => import('./pages/inbox.js'),
  },
]);
```

The badge hook runs inside the signed-in session and resets automatically when the user changes. Read cached query data kept fresh by a realtime topic or mutation invalidation; never fire an unmanaged HTTP request directly in the hook body on every render.

### Layout modes and header actions

- **Layout modes**: omit `layout` for the standard max-width shell layout; set `layout: 'fullWidth'` on a signed-in App Route or System settings page for wide boards or diagrams; set `layout: 'none'` (App Routes only) for fullscreen or print views while preserving sign-in and `authz`. Children share their parent's layout.
- **Header actions**: contribute top-bar buttons left of the account menu through `headerActions: defineHeaderActions([...])` in `defineClientPlugin()`. Set a unique `name`, `order`, `component`, optional `badge`, optional `visibility: 'optional'`, and `routeId` (`<packageName>:<routeName>`) so excluding or denying the target page hides the shortcut automatically. For an optional shortcut to another plugin's page, omit `routeId` and guard rendering with `useHasRoute('<packageName>:<routeName>')`.
- **Overrides and exclusions**: document stable `<packageName>:<routeName>` IDs so Apps can replace a page via `routeComponentOverrides` (preserving route path, auth, authz, navigation, and children) or omit routes via `excludedRouteIds` in `defineAppRuntime()`. Check `useHasRoute()` before rendering links to optional plugin pages.

## Ejectable client pages

If applications may copy and customize a plugin's page via `nocobase plugin eject`, follow these rules for every page listed in `package.json` under `nocobase.ejectable.client` (keyed by its route `name`):

- **Keep the page file as composition.** Put data fetching, form state, and saving into exported hooks and reusable components; the page module only wires them together and default-exports the page.
- **Import by package name only.** An ejectable page file must contain no relative imports (`./` or `../`). Import plugin hooks and components through public package entries (such as `@nocobase/app-plugin-users/client`) and generic UI from `#components/*`, `#hooks/*`, and `#lib/*`.
- **Bind the plugin namespace explicitly when rendering own text.** Call `useTranslation('<package name>')` with the literal package name if the page renders text of its own, because once ejected into the App's `client/overrides/` it no longer inherits the plugin's default route namespace. Pages that only compose components or redirect need no `useTranslation` call.
- **Verify with `validateEjectableManifest()` and `pnpm plugins:check`.** Changing a listed route name or the public exports used by an ejectable page is a breaking contract change.

See [Ejectable pages and API routes](../delivery/ejectable-units.md) for full authoring and packaging rules, and [Pages, routes, and navigation](../../app/client/pages-routes-and-navigation.md) for application-level routing composition.
