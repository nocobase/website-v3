---
title: Client extensions
metaDescription: Build NocoBase 3 client plugins around defineClientPlugin, covering business/settings routes, workspace sidebars, header actions, user menu items, layout extensions, route component overrides, client providers, and ejectable pages.
---

A plugin exposes its browser capabilities through `./client` using **`defineClientPlugin()`**, which returns a factory called by the host App in `client/plugins.ts`. Core routing, component, and container concepts are covered in [Pages and menus](../../app/client/pages-and-menus.md) and [Client services and container](../../app/client/services-and-container.md); this guide focuses on **every `defineClientPlugin()` slot and plugin-specific cross-package boundaries**.

## `defineClientPlugin` overview and contribution slots

Unlike `defineServerPlugin()`, `defineClientPlugin<TOptions>()` returns a **registration factory** `AppClientPluginFactory<TOptions>`. Almost every slot accepts either a static value or an `(options) => ...` resolver:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| Field | Accepts `(options) =>` | Purpose |
| --- | --- | --- |
| `packageName` | No | Scoped package name matching `package.json#name`; sets default i18n namespace and global route IDs (`<packageName>:<name>`) |
| `routes` | Yes | Route contributions from `defineAppRoutes()`, `defineSystemSettingsRoutes()`, and `definePersonalSettingsRoutes()` |
| `serviceProviders` | Yes | Client `ServiceProvider` constructors receiving `(app, { packageName, source, options })` |
| `reactProviders` | Yes | `root` or `application` layer React Providers with optional `before` / `after` ordering |
| `locales` | No | Lazy 12-locale client manifest; see [Internationalization extensions](i18n.md) |
| `headerActions` | Yes | Action buttons in the top-right header area left of the account menu |
| `userMenuItems` | Yes | Entries inside the signed-in account dropdown (with optional detached `overlay`) |
| `layoutExtensions` | Yes | Signed-in shell wrapper `provider` and right-side `aside` panel (e.g., persistent assistant panel) |
| `routeComponentOverrides` | Yes | Replaces an existing route's component while keeping its path, auth, authz, menu, and child routes |

> [!NOTE]
> There is no client `config` contribution on `defineClientPlugin()`: app UI defaults live in the host's `client/config/`, and server-published settings are read via `app.config.public.get()` (see [Configuration extensions](configuration.md)). Anything registered statically at startup (providers, header actions, layout extensions) loads on every page—keep wrappers lightweight and lazy-load heavy UI with `React.lazy()`.

## Route contributions: business, system settings, and personal settings

### Three route areas and the `disabled` flag

`client/routes.ts` may export an array combining all three surfaces:

| Helper | Mount prefix | Default access and use case |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | App root | Business pages and workspaces; declare explicit `auth` and `authz` (e.g., `pageAccess('orders')`) |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | Admin settings; assign `parent: SYSTEM_SETTINGS_CATEGORIES.<cat>` (`account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`); omitting `authz` restricts to unrestricted admins |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | Self-service user pages (preferences, personal keys); assign `parent: PERSONAL_SETTINGS_CATEGORIES.<cat>` (`account` or `integrations`); defaults to all signed-in users |

When a plugin option turns off built-in pages (such as `agents({ chatRoutes: false })`), pass `{ disabled: true }` instead of omitting the contribution—this frees the paths for the App while letting overrides, header actions, and user menu items targeting those route IDs drop cleanly without throwing.

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // Resolves to /settings/help
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### Cross-package mounting, workspace sidebars, and badges

- **Cross-package mounting (`parent`)**: root entries in `defineAppRoutes()` may specify `parent: '<packageName>:<groupName>'` to attach under another plugin's navigation group or layout route; paths resolve relative to the target while translations stay in the contributing plugin's namespace. Set `navigation.visibility: 'optional'` for entries that stay hidden until the host explicitly places them in `client/config/app-menu.ts` or `settings-menu.ts`.
- **Workspace sidebar (`route.sidebar`)**: allowed only on `auth: 'required'` shelled routes in `defineAppRoutes()` (cannot be nested or used in settings). Supports `primaryAction`, `footerItems`, and a lazy `contentLoader` for data-driven navigation; inside pages, call `useRouteSidebarActive()` to fall back when custom shells disable the sidebar.
- **Navigation badges (`navigation.badge`)**: accepts a React Hook returning `{ count, tone?: 'default' | 'attention' }` or `undefined` (`0` hides the badge). Read from query caches invalidated by realtime topics or mutations rather than firing network calls per render.

## Header actions, user menu items, and layout extensions

### `headerActions` and `userMenuItems`

Every `name` must be globally unique across the App and all plugins because the host hides or replaces entries by `name`:

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // Keeps action next to account menu even on mobile
    auth: 'required',           // Default 'required'; set 'optional' for signed-out headers
    routeId: '@nocobase/app-plugin-notification:inbox', // Hides automatically if route is excluded or unauthorized
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // Mounted outside the dropdown so dialogs survive menu dismissal
    overlay: SwitchWorkspaceDialog,
  },
]);
```

When linking to another optional plugin's page, omit `routeId` and guard rendering inside the component with `useHasRoute('<packageName>:<routeName>')`.

### `layoutExtensions` and `routeComponentOverrides`

- **`layoutExtensions`**: wraps the signed-in shell with a shared `provider` and/or renders a persistent `aside` panel alongside main content (such as an AI assistant drawer), identified by a unique `name`.
- **`routeComponentOverrides`**: lets extension or commercial plugins swap an existing route's component while preserving its path, auth, permissions, and child routes. Always pass **`presentation: 'inherit'`** when keeping the original route's container presentation (dialog, drawer, child page)—omitting `presentation` does not inherit automatically:

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## Client ServiceProviders, React Providers, and component exports

### Driving services and React contexts with `options`

- **Client `ServiceProvider`**: constructor signature is `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)`, giving access to `context.options` across `register()`, `boot()`, and `shutdown()`.
- **`reactProviders`**: declare `name`, `component`, `layer` (`'root'` or `'application'`), and optional `before` / `after` ordering. Service mutations do not re-render React automatically; bridge updates through subscriptions or Context.

### Plugin UI component ownership and ejectable pages

- **Component ownership and `#imports`**: shadcn / NocoBase UI Library primitives installed into a plugin belong to that plugin under `client/components/`, resolved through `package.json#imports` and `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`). Keep runtime client value imports (`react`, `react-router`, `@base-ui/react`, `cn`, `lucide-react`) in `peerDependencies`. Component-only packages can export public subpaths without a `./client` plugin entry, though plugin-owned translations still require registering a locales entry.
- **Ejectable pages (`nocobase.ejectable.client`)**: pages registered for `nocobase plugin eject` must stay pure composition modules, contain zero relative imports (`./` or `../`), and explicitly call `useTranslation('<packageName>')` whenever the page itself renders translated copy (see [Source customization](../delivery/source-customization.md)).

## Verification and testing

Use `@nocobase/app-testing/client` (`renderWithApp`, `answerApi`) to verify real plugin registration, route navigation, permission hiding, and locale switching (see [Plugin testing](../delivery/testing.md)):

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## Related documentation

- Core client guides: [Pages and menus](../../app/client/pages-and-menus.md), [Client › Services and container](../../app/client/services-and-container.md), [Frontend components](../../app/client/components.md)
- Companion plugin extensions: [Server extensions](server.md), [Configuration extensions](configuration.md), [Internationalization extensions](i18n.md)
- Ejectable pages and layout: [Source customization](../delivery/source-customization.md), [Plugin structure](../start/plugin-structure.md)
