---
title: Authentication and authorization
metaDescription: "Read session state and headless auth Hooks on the NocoBase 3 client, declare route permissions with pageAccess and actionAccess, toggle UI controls with useCan, and extend role editors."
---

Client authentication and authorization are provided by `@nocobase/app-plugin-authentication` and `@nocobase/app-plugin-authorization`, registered in `client/plugins.ts` with authentication before authorization. Client guards and button visibility only shape the UI—every backend endpoint must still enforce authentication and authorization independently. See [Authentication](../server/authentication.md) and [Authorization](../server/authorization.md).

## Session state and headless auth Hooks

Read the active session and auth capabilities from `@nocobase/app-plugin-authentication/client`:

```tsx
import {
  useAuthentication,
  useSignUpAvailable,
  usePasswordResetCapability,
} from '@nocobase/app-plugin-authentication/client';

const { session, isPending, refresh } = useAuthentication();
const signUpAvailable = useSignUpAvailable();
const passwordReset = usePasswordResetCapability();
```

| Export | Purpose |
| --- | --- |
| `useAuthentication()` | Returns `{ client, session, isPending, refresh }` |
| `useAuthenticationClient()` | Returns the Better Auth client instance |
| `useSessionIdentity()` | Reads the current session identity |
| `useSignUpAvailable()` | Checks whether self-registration is enabled on the server |
| `usePasswordResetCapability()` | Checks whether password reset is enabled |
| `usePasswordLogin` and action Hooks | Exported from `@nocobase/app-plugin-authentication/client/actions`; automatically map error codes and translations |

Keep sign-in and registration pages under `client/pages/auth/`. When adding social sign-in buttons or extra authenticators, declare them via `authentication({ signInButtons: [...], signInMethods: [...] })` in `client/plugins.ts` so **System settings › Authentication** reflects the active sign-in methods accurately.

## Client routes and page permissions

### Declaring six route categories

All frontend routes use two fields: `auth` (session state) and `authz` (authorization check). Import shared `pageAccess(pageId)` and `actionAccess(resourceId, action)` constants from `shared/access.ts` (originating from `@nocobase/authorization/core` and re-exported by `@nocobase/app-client/plugins`):

| Route category | Declaration |
| --- | --- |
| **Public or guest pages** (login, register) | `defineAppRoutes` with `auth: 'optional'` or `'guest'` and `authz: 'skip'` |
| **All signed-in users** (home, inbox) | `defineAppRoutes` with `auth: 'required'` and explicit `authz: 'skip'` |
| **Business module entry** | `defineAppRoutes` with `auth: 'required'` and one `authz: pageAccess('sales.orders')` |
| **System settings** | `defineSystemSettingsRoutes` with `authz: pageAccess('settings.users')` (or `'unrestricted'` for root diagnostics) |
| **Personal settings (`/me/*`)** | `definePersonalSettingsRoutes` requires sign-in and skips page grants by default |
| **Portal pages** | `definePortalRoutes` behind the portal master switch, then `pageAccess('<key>')` |

Give each business module or menu entry a single `pageAccess('<id>')` rather than splitting create/edit views into separate page switches.

### Action child routes and array OR

Detail child routes omit `authz` to inherit their parent's page permission. Action child routes (such as create dialogs, edit views, or approval pages) reuse the server's `actionAccess(...)` directly. At runtime, nested routes require **parent page AND child action**, blocking direct URL navigation without creating extra page checkboxes in the role editor:

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { ORDERS_APPROVE, ORDERS_PAGE } from '../shared/access.js';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    auth: 'required',
    authz: ORDERS_PAGE,
    navigation: { title: 'navigation.orders' },
    componentLoader: () => import('./pages/orders/index.js'),
    children: [
      {
        name: 'orderDetail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
      },
      {
        name: 'orderApprove',
        path: ':id/approve',
        authz: ORDERS_APPROVE,
        componentLoader: () => import('./pages/orders/approve.js'),
      },
    ],
  },
]);
```

Pass an array to `authz` when **any** listed check suffices (**OR**):

```ts
authz: [ORDERS_VIEW, ORDERS_APPROVE]
```

### Inheritance and fail-closed defaults

- **Nested inheritance**: A child route without `authz` inherits its nearest ancestor page's `authz`; declaring its own check combines with ancestor guards (`'skip'` never bypasses a parent guard).
- **Navigation groups**: Pure grouping nodes without `componentLoader` must not set `authz`; they hide automatically when no child page is accessible.
- **Fail-closed fallback**: Protected top-level routes in the main app, system settings, or portals that omit `authz` fall back to `'unrestricted'` (root-only) with a development warning. Always declare `authz` explicitly.

## Control visibility and row-level eligibility

### Using useCan and the authorization client

Check feature permissions inside components with `useCan()` from `@nocobase/app-plugin-authorization/client`, passing either a single check or an array (OR):

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE } from '../../shared/access.js';

export function ApproveOrderButton({
  canApproveRow,
  onApprove,
}: {
  canApproveRow: boolean;
  onApprove: () => void;
}) {
  const access = useCan(ORDERS_APPROVE);

  if (access.isPending) return null;
  if (access.error) {
    return <button onClick={() => void access.retry()}>Retry</button>;
  }
  if (!access.can) return null;

  return (
    <button disabled={!canApproveRow} onClick={onApprove}>
      Approve
    </button>
  );
}
```

- **Fail-closed**: `can` is `false` while `isPending` or when `error` is present, preventing unauthorized controls from flashing.
- **Unrestricted check**: Call `useCan('unrestricted')` to check whether the current session holds unrestricted access (such as root).
- **Outside React and refresh**: Use `useAuthorizationClient()` in components or resolve `authorizationClientToken` outside React to call `client.can(...)`. Call `client.invalidate()` after permission updates, or subscribe with `useAuthorizationRevision()`. Never store permission results in module-level globals across identity switches.

### Combining with server row eligibility

`useCan(ORDERS_APPROVE)` only indicates whether the caller holds the approval feature—not whether a specific order is in scope or in a valid state. Have list and detail endpoints return per-record flags (such as `canApprove: boolean`) computed from server policies and business state, instead of checking role names or filtering full datasets in the browser.

## Role editor catalog and extensions

### Page titles and menu ordering

The **Page access** and **System settings** lists in Roles and permissions are built automatically from the client route tree:

- **Unnamed routes**: For overlays or pages without navigation titles, supply localized labels through the plugin's `pageTitles` (or `client/pages/settings/page-permission-titles.ts` in the default template) without changing page IDs.
- **Custom settings menu order**: If the application rearranges settings with `systemSettingsMenu`, pass `permissionSettingsMenu(resolveSettingsMenu(...))` as `settingsMenu` in `pageCatalog` so editor ordering matches the live menu. Custom resource editors can read the same ordering via `useSettingsMenuSlots()`.

### Extending role and API key editor tabs

To add a dedicated tab (such as for a custom surface) or subject picker in **Roles and permissions** or **API keys**, resolve `authorizationSettingsToken` in a client `ServiceProvider`:

- **`roleTabs.add(...)`**: Register a tab with a unique `key`, localized title, lazy component, owned `surfaces` (for example `['portal:*']`), and `targets: ['role', 'apiKey']`. In the `apiKey` target, exclude page permissions and never preselect `sensitive` or `high` risk actions.
- **`checkSubjects.add(...)`**: Register additional subject pickers (such as teams or departments) for the **Permission check** inspector.

Keep tab edits inside the host form draft until Save so unrelated tabs are never overwritten.

## Next steps

- [Pages and menus](pages-and-menus.md): App shell layouts, navigation configuration, and route overlays
- [API requests](api-requests.md): Calling endpoints with `useApiClient()` and handling `401`/`403` errors
- [Authorization](../server/authorization.md): Server resource registration, route guards, and row-level policies
