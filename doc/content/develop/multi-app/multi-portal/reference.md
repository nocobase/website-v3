---
title: Portal development reference
metaDescription: Look up portal manifest fields, generator options, plugin exports, HTTP endpoints and error codes.
---

## Portal manifest

Declare portal metadata in the `nocobase` field of the portal package's `package.json`. The application validates it at startup.

| Field | Description |
| --- | --- |
| `name` | Package name, such as `@nocobase/app-portal-inventory`. It supplies the portal ID, translation namespace and authorization scope. |
| `nocobase.title` | Nonempty title, as a string or locale map, for example `{ "en-US": "Inventory", "zh-CN": "库存" }`. |
| `nocobase.description` | Description in the same format as the title. May be empty. |
| `nocobase.portal.key` | Optional final segment of `/portals/<key>`. Defaults to the unscoped package name without its `app-portal-` prefix. |
| `nocobase.portal.icon` | One of `FlaskConical`, `ShieldAlert`, `Monitor`, `ClipboardCheck`, `Leaf`, `Package`, `Warehouse`, `Bot`, `LayoutGrid`, `ShoppingCart`, `Users` or `Boxes`. |
| `nocobase.portal.tone` | Color tone, an integer from 1 to 5 selecting the theme's `--chart-<tone>`. |

- `key` must be unique within the application, start with a lowercase letter and contain at most 40 lowercase letters, digits and single hyphens. Keep it stable after release to preserve saved links. Changing it does not change existing grants.
- Titles and descriptions use the current language, then English. The title falls back to the package name. A description missing in both languages is omitted.
- Portal management, My portals, the switcher and the role editor all use these localized fields.

## Generator options

Run `pnpm create @nocobase/portal@beta <name> [options]` from the application root. `<name>` determines the package name `@nocobase/app-portal-<name>`.

| Option | Description |
| --- | --- |
| `--title <locale=text>` | Title. Repeat once per language. Bare text is English. If omitted, the generator derives an English title from `<name>`. |
| `--description <locale=text>` | Description, in the same format as the title. May be empty. |
| `--key <key>` | Final segment of the portal URL. Follows the manifest's `key` rules. |
| `--icon <name>` | Icon. Defaults to `LayoutGrid`. |
| `--tone <1-5>` | Color tone. Defaults to `1`. |
| `--dry-run --json` | Preview without writing files. The final manifest fields appear in `result.nocobase`. |
| `--no-install` | Generate source only and print the remaining commands without installing dependencies. |

- Supported locales: `en-US`, `zh-CN`, `zh-TW`, `ja-JP`, `de-DE`, `es-ES`, `fr-FR`, `pt-BR`, `vi-VN` and `id-ID`.
- The first `=` separates the locale from its text. To include `=` in English text, use `en-US=A=B`.
- Titles must be nonempty single-line text. Duplicate locales for one option, unsupported locales, duplicate keys and invalid arguments fail before any files are written.
- The generator leaves existing directories intact and does not start services or change the database.

## client/routes

Import from `@nocobase/app-plugin-multi-portal/client/routes`.

| Export | Description |
| --- | --- |
| `definePortalRoutes({ manifest, layout?, routes })` | Declares portal pages. Pass the result as the client plugin's `routes` contribution. See the arguments and route fields below. |
| `placePortalActions(manifest, resources)` | Places business resources on the role's **Portals** tab. Add it to the client plugin's `serviceProviders`. The server counterpart is `placeActions`. |

### definePortalRoutes

| Argument | Description |
| --- | --- |
| `manifest` | The portal package's `package.json`. |
| `layout` | Lazy layout loader, for example `() => import('./layout.js')`. Defaults to the plugin's `PortalLayout`. |
| `routes` | Portal page routes. |

The generated root route is `/portals/<key>`. Pages are children of that route. For entry and page access requirements, see [Page permissions](develop-a-portal.md#page-permissions).

### Route fields

| Field | Description |
| --- | --- |
| `name` | Unique page name within the portal, using letters, numbers, `.`, `_` and `-`. `portal` is reserved. Also the default grant key. |
| `path` | Path relative to the portal for top-level pages and to the parent for children. Only one page can use `''` (the home page), and it cannot have children. |
| `componentLoader` | Lazy loader for a module whose default export is the page component. |
| `navigation` | `{ title, icon?, order? }` adds a page to the portal's menu. `title` is a translation key, `icon` a `lucide-react` component, and `order` sorts siblings. Portal pages are excluded from the application menu. |
| `breadcrumb.title` | Translation key for the header title. Also labels the page grant when `navigation.title` is absent. |
| `group` | Grant key shared by pages with the same `group`. |
| `access: 'own'` | Gives a child an independent grant. By default it inherits the parent's. |
| `authz` | Replaces the default check and removes the page's checkbox in the role editor. `'skip'` allows anyone who can enter the portal to open it. |
| `presentation` | Page presentation, as in `defineAppRoutes`. |
| `children` | Array of child pages. |

- `name`, `path`, `componentLoader`, `navigation`, `breadcrumb`, `presentation` and `children` behave as in `defineAppRoutes`. Portal pages require sign-in and cannot declare `auth`.
- Paths cannot start with `/` or contain `..`, `?query`, `#` or `*`. Pages cannot declare `parent`, `layout` or `auth`.
- Menu links use parameter-free paths. For example, the `stock/:warehouse?` menu item opens `stock`.
- Mark optional parameters with `?`. For example, `stock/:warehouse?` registers both `stock/:warehouse` and `stock`. When only one value is supplied for several optional parameters, it binds to the leftmost parameter.
- A child page requires access to every ancestor as well as its own grant.
- Changing `name` or `group` after release invalidates matching grants. `module` is deprecated. Use `group` with the same value to preserve existing grants.

## client/layout

Import from `@nocobase/app-plugin-multi-portal/client/layout`.

### PortalLayout props

| Prop | Description |
| --- | --- |
| `logo` | Portal logo, displayed above the sidebar or in the header if there is no sidebar. |
| `navigation` | Menu position. `'sidebar'` (default) collapses on desktop and becomes a drawer on mobile. `'top'` uses horizontal header navigation. Items come from route `navigation`. |
| `sidebar` | Custom sidebar items `{ path, title, icon?, end? }` to replace the generated menu. |
| `topNav` | Custom horizontal header navigation. Items use the same shape as `sidebar`. |
| `switcher` | Portal switcher, usually `<PortalSwitcher />`. |
| `headerActions` | Application header actions. Omit to share all, or pass `{ include: [...] }`, `{ exclude: [...] }` or `false`. |
| `userMenu` | Account menu. Defaults to `PortalUserMenu`. Pass a custom node or `false` to hide it. |
| `children` | Content area. Defaults to the current page. Use `<PortalOutlet />` to wrap all pages. |

For custom items, `path` is the full portal path without the application base path, `title` is translated text, and `icon` is a `lucide-react` component. Set `end` to highlight only an exact URL match. Items for inaccessible pages are hidden automatically.

### Components

| Export | Description |
| --- | --- |
| `PortalLayout` | Portal layout. See the props above. |
| `PortalOutlet` | Current page. Use inside `PortalLayout`'s `children` to wrap the content area. |
| `PortalSwitcher` | Lists the member's portals, marks the current one and offers **Back to My portals**. |
| `PortalUserMenu` | Avatar menu with language selection, personal settings and sign-out. |
| `PortalHeaderActions` | Application header actions filtered by page permission. |
| `MyPortals` | My portals page, including loading, empty, denied and error states. |
| `PortalCard`, `PortalIcon` | Portal card and icon. |

### Hooks and functions

| Export | Description |
| --- | --- |
| `usePortal()` | Current portal, its pages and the member's grants. |
| `usePortalText(portal)` | Localized portal title and description. |
| `useMyPortals()` | Returns `{ portals, status, retry }` for portals where the member can open a page. `status` is `loading`, `ready`, `denied` or `error`. `retry` is available only for recoverable failures. Each portal has `isCurrent` and an `href` pointing to the home page if permitted, otherwise to the first accessible page without required parameters. |
| `usePortalApi(manifest?)` | Portal client exposing `request`, `stream` and `portalQueryKey(...parts)`. Paths are relative to `/api/portals/<key>`. Outside the portal, supply the portal's `package.json`. `repository()` is unsupported. |
| `isPortalAccessFailure(error)` | Whether the portal API's entry checks rejected the request. |
| `portalAccessFailureKind(error)` | Kind of rejection: expired session, missing portal access or uninstalled portal. |

`portalQueryKey(...parts)` returns `['portal', <key>, <user ID>, ...parts]`. See [Call portal APIs from a page](develop-a-portal.md#call-portal-apis-from-a-page).

## shared, server and server/http

All import paths below start with `@nocobase/app-plugin-multi-portal/`.

| Export | Import from | Description |
| --- | --- | --- |
| `portalFromPackage(manifest)`  |  `shared` | Validates the portal's `package.json` and returns the descriptor used for registration and seeding. |
| `portalCenterServiceToken`  |  `server` | Token for resolving the multi-portal service with `app.container.resolve()`. See its methods below. |
| `seedPortalInstallation(context, manifest, false)`  |  `server` | Writes the installation state record from the portal's initial seed. |
| `definePortalApiRoutes({ manifest, createRouter })`  |  `server/http` | Defines portal endpoints. Add the result to the server plugin's `routes`. See [Define portal APIs](develop-a-portal.md#define-portal-apis) for path and naming rules. |
| `PortalApiEnv`  |  `server/http` | Hono environment type. Handlers use `c.var.portal` for the current portal and `c.var.authz` to check business permissions. |

### Multi-portal service methods

| Method | Description |
| --- | --- |
| `register({ ...portal, defaultInstalled, dependencies? })` | Register a portal in the provider's `register()`. `portal` comes from `portalFromPackage(manifest)`. `dependencies` lists portal package names to install first. |
| `placeActions(manifest, resources)` | Place business resources `[{ type, id }]` on the role's **Portals** tab. Call in the provider's `boot()`. |
| `requirePortalAccess(context, portalId)` | Check portal access and installation for portal-specific endpoints outside `/api/portals/<key>`. |
| `registerPolicy(policy)` | Register a host policy in an application that hosts or integrates portals. See the policy result fields below. |
| `ensureInstalled(portalId)` | Install on the server. Returns immediately if installed. On failure, inspect `status` and `errorStep`, fix the cause and call again to resume from the execution history. |
| `setEnabled` | Enable or disable the portal on the server, like the `accessState` endpoint. |

A host portal policy returns the following fields.

| Field | Description |
| --- | --- |
| `entitled` | Controls visibility in Portal management and the role and API-key editors, and whether members can enter. Setting it to `false` closes access while retaining grants. |
| `canInstall` | Allows a new installation. Defaults to `entitled`. |
| `canManage` | Allows installing, enabling, disabling and changing portal settings in the UI. Defaults to `entitled`. |

Without a policy, management and installation retain their default behavior. For host integration details, see `docs/integration.md` in the multi-portal plugin.

## HTTP APIs

### Portal endpoints

Each portal defines its own endpoints under `/api/portals/<key>/…` with `definePortalApiRoutes`. Before dispatch, multi-portal checks authentication, installation, portal access, and finally that the portal is enabled and host policy allows access. See [Error codes](#error-codes). Page grants do not participate.

`/api/portals` is reserved for multi-portal. Other plugins cannot register endpoints under it.

### Multi-portal endpoints

| Endpoint | Description |
| --- | --- |
| `GET /api/portalCenter/myPortals` | Lists installed, enabled portals for which the current member has portal access (`portalsListMyPortals`). Does not filter by page or return `href`. Use `useMyPortals()` for member-facing lists. |
| `PUT /api/portalCenter/portals/{id}/accessState` | Enable or disable a portal with body `{ enabled, revision }` and an `Idempotency-Key` header. Requires the portal installation permission and records the acting user. |
| Other management endpoints | Require the corresponding view, install or uninstall permission. See the application's API documentation for request formats. |

`{id}` is the portal package name encoded with `encodeURIComponent`. Management endpoints require a user session and reject API keys.

## Error codes

| Status | `domain` / reason code | Meaning |
| --- | --- | --- |
| `401`  |  `portalCenter` / `PORTAL_AUTHENTICATION_REQUIRED` | Unauthenticated or session expired. |
| `404`  |  `portalCenter` / `PORTAL_NOT_AVAILABLE` | Portal is missing or uninstalled. |
| `403`  |  `portalCenter` / `PORTAL_ACCESS_DENIED` | Portal access denied, API key scope excludes the portal, portal disabled, or host policy denies access. |
| `404`  |  `app` / `ROUTE_NOT_FOUND` | The portal has no such endpoint. |

For portal-specific errors use the `portalCenter` domain and a reason code unique across multi-portal and all portals, for example `INVENTORY_MATERIAL_NOT_FOUND`.
