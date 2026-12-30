---
title: Authentication and authorization
metaDescription: "Read session state, auth capability hooks, and headless actions in the NocoBase 3 client, declare route guards with pageAccess and actionAccess, control UI visibility with useCan, and extend role and API key editors."
---

Client authentication and authorization are provided by `@nocobase/app-plugin-authentication/client` and `@nocobase/app-plugin-authorization/client`. Frontend guards and conditional controls improve UX and prune menus, while every data read and mutation must still be enforced independently on the server—see [Server authentication](../server/authentication.md) and [Server authorization](../server/authorization.md).

## Session state, capabilities, and headless auth hooks

### useAuthentication, signedOut, and session identity

Read session state and trigger sign-out through hooks from `@nocobase/app-plugin-authentication/client`:

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // Returns "${userId}:${sessionId}" or null (a string key, not an object)
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // Always call signedOut() after confirmed logout—never refresh()
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Sign out ({session.user.name})
    </button>
  );
}
```

Three crucial behaviors:

1. **`signedOut()` vs `refresh()`**: `refresh()` clears `session` only on `401` or `data: null`. On `5xx`, `429`, or network failures, `refresh()` **keeps the existing `session`** and throws `SessionReadError`. After confirming sign-out, always call `signedOut()`.
2. **`useSessionIdentity()` returns a composite string**: formatted as `${session.user.id}:${session.session.id}` or `null`, suitable as a cache or React `key`, not a structured object.
3. **`adoptSession(token)`**: adopts a pending session token (paired with `pendingSessionToken`) during multi-step sign-in or device approval flows.

### Sign-up availability, password reset capability, and action hooks

Action hooks are exported from both `@nocobase/app-plugin-authentication/client` and `@nocobase/app-plugin-authentication/client/actions`:

```tsx
import {
  usePasswordResetCapability,
  usePasswordSignInAvailable,
  useSignUpAvailable,
} from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  usePasswordLogin,
} from '@nocobase/app-plugin-authentication/client/actions';

const passwordSignInAvailable = usePasswordSignInAvailable(); // boolean, follows the online toggle
const signUpAvailable = useSignUpAvailable(); // boolean from config.public
const resetCapability = usePasswordResetCapability(); // query object, NOT a boolean!
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // routes '@' to signIn.email, else signIn.username
const resolveAuthError = useAuthenticationErrorResolver();
```

- **Do not treat `usePasswordResetCapability()` as a boolean**: it queries `GET authentication/capabilities` (60-second per-`ApiClient` WeakMap cache) and returns `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }`. Always check `resetCapability.data?.passwordResetAvailable === true`.
- When password sign-in is turned off online, `usePasswordSignInAvailable()` returns `false`, and custom login pages should hide the password form accordingly. Read the state of the built-in two-factor challenge with `useTwoFactorChallenge()`. Additional action hooks include `usePasswordRegistration()`, `usePasswordResetRequest()`, and `usePasswordReset()`.

### Dynamic sign-in methods, authenticators, and plugin extensions

The default login page (`client/pages/auth/login.tsx`) uses `useAuthenticatorSignInMethods()` and `useAuthenticatorSignInButtons()` to fetch active server authenticators (`GET authentication/signIn`), surface OAuth callback `?error=...` toasts, and trigger in-app SSO (`inApp.match()` / `inApp.signIn()`).

- **When to pass `authentication({ signInButtons, signInMethods })`**: leave both omitted when using the dynamic login hooks so authenticators enabled in System settings appear automatically. Pass them only when an application hardcodes a fixed login page list.
- **Registering custom authenticators, placeholders, and Better Auth client plugins**: plugins register authenticator types into `clientAuthenticatorTypesToken` during `boot()` (`clientPlugin`, `signInForm`, `onSignInClick`, `inApp`, `accountSecurityPanel`, `settingsForm`) and augment `AuthClient` typing. For authenticator plugins that are preinstalled but not registered by default, such as passkeys and the Professional workplace plugins, `authenticatorPlaceholdersToken` can offer a one-line activation command to copy in the `+` menu of **System settings › Authentication**; once the server plugin is registered, the full form replaces it:

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

`<AuthenticatorSecurityPanels />` renders authenticator binding panels on Account & security, while `AuthenticationGuard`, `RequiredAuthentication`, and `GuestAuthentication` handle `/login?redirect=<encodedPath>` round-trip navigation.

## Frontend route guards and page permissions

### Six route categories and reserved paths

`pageAccess` and `actionAccess` are exported from **`@nocobase/app-client/plugins`** (not the `@nocobase/app-client` root). `definePortalRoutes` comes from the Enterprise plugin **`@nocobase/app-plugin-multi-portal/client/routes`**.

| Route category | Helper | `auth` | Recommended `authz` |
| --- | --- | --- | --- |
| Guest pages (login, register, reset) | `defineAppRoutes` | `'guest'` (required for reserved paths) | Omit (defaults to `'skip'`) |
| Public / semi-public pages (e.g. `/device`) | `defineAppRoutes` | `'optional'` | Omit (defaults to `'skip'`) |
| Main workspace pages | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| System settings pages | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| Personal settings pages (`/me/*`) | `definePersonalSettingsRoutes` | `'required'` | Omit (defaults to `'skip'`) |
| Portal pages (Enterprise) | `definePortalRoutes` | Fixed `'required'` (enforced by portal root; omitted on child pages) | Portal permission rules (`pageAccess('<key>')`, `actionAccess(...)`, or `'skip'`) |

Startup validation enforces three rules: reserved paths `/login`, `/register`, `/forgot-password`, and `/reset-password` require `auth: 'guest'`; child routes cannot change inherited `auth`; and the removed `access` field throws immediately.

### Action sub-routes, OR arrays, and fallback defaults

- Use `actionAccess('orders', 'create')` on action dialogs, drawers, or child pages, or pass a non-empty array `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]` for OR matching.
- Child routes inherit the nearest ancestor's `authz` when omitted. On top-level `auth: 'required'` routes, omitting `authz` defaults to `'unrestricted'` (with a dev warning) in `defineAppRoutes` and `defineSystemSettingsRoutes`, but defaults to **`'skip'`** in `definePersonalSettingsRoutes`.

### Session cache reset and realtime permission invalidation

- **Topological order and query reset**: `AuthorizationProvider` declares `after: ['@nocobase/app-plugin-authentication:authentication']`. Whenever `sessionKey` changes, it calls `authz.resetSession()` and remounts `<Fragment key={sessionKey}>`, resetting the innermost `RoutesQueryClientProvider` TanStack Query cache so no cross-account data leaks.
- **Realtime invalidation with draft preservation**: `AuthorizationServiceProvider` subscribes via [Realtime subscriptions](realtime.md) to `authorization:permissions-changed` and `authorization:permissions-changed:global`. During a live recheck, `ClientRoute` hides the mounted page inside React 19 `<Activity mode="hidden">` so unsaved form drafts survive if access remains allowed, and unmounts to the denied view only when access is revoked.

## Button visibility and row-level capabilities

### Using useCan, useRolePermission, and AuthorizationClient

Use hooks from `@nocobase/app-plugin-authorization/client` to guard interactive controls:

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Fail-closed: can is false while pending or errored; supports { enabled } and retry()
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Approve</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Refresh permissions
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` compares `check` with `JSON.stringify`, stays fail-closed, and returns `{ can, isPending, error, retry }`.
- `useAuthorizationRevision()` tracks snapshot revisions; non-React services resolve `authorizationClientToken` (`can`, `snapshot`, `revision`, `invalidate`, `onInvalidated`).

### Combining server-computed row-level capabilities

`useCan()` checks only coarse page or action grants, never record ownership, sharing rules, or state-machine constraints. Drive per-row buttons from server-returned capability flags (such as `record.permissions?.canEdit` or lifecycle `availableTransitions`) intersected with `useCan()`.

## Extending role and API key editors

### Page title mapping and settings menu ordering

- **`pageTitles` format and scope**: `authorization({ pageTitles })` in `client/plugins.ts` (backed by `client/pages/settings/page-permission-titles.ts`) takes `Readonly<Record<string, string>>` mapping **application route `name`s** (`route.source === 'application'` only—never plugin routes) to **application i18n translation keys** (not `{ en-US, zh-CN }` objects).
- **Menu ordering and lazy `loadSettingsMenuSlots()`**: `client/pages/settings/permission-catalog.ts` aligns editor sections with the sidebar via `permissionSettingsMenu(resolveSettingsMenu(...))`. Custom editors needing menu slots must lazy-load **`loadSettingsMenuSlots()`** from `@nocobase/app-plugin-authorization/client/settings`—`useSettingsMenuSlots` is not directly exported.
- `client/pages/settings/permission-workspace.ts` is `@deprecated` because server-side `authz.resources.define` now drives the role editor directly.

### Extending role tabs, data rules, and check subjects

`authorizationSettingsToken` (`@nocobase/app-plugin-authorization/client/settings`) exposes four registries:

| Registry | Purpose |
| --- | --- |
| `pageTabs` | Top-level permissions tabs (`roles`, `dataRules`, `permissionCheck`) |
| `ruleTabs` | Data rule tabs (default access, restriction rules, sharing rules) |
| `roleTabs` | Custom tabs inside the role and API key editors |
| `checkSubjects` | Subject pickers in Permission check (users, system API keys, personal API keys) |

**Required fields for `roleTabs` targeting `'apiKey'`**: when registering a tab with `targets: ['role', 'apiKey']`, you **must provide non-empty `resourceTypes` or `surfaces`** (plus optional `ownsResource`); otherwise `tabsFor(tabs, 'apiKey')` silently hides the tab from the API key editor. Tab components receive `AuthorizationRoleTabProps` (`value`, `onChange`, `ceiling`, `lapsed`, `unrestricted`, `onSummary`, `onRisky`).

### Integrating the client API keys plugin

The preinstalled `@nocobase/app-plugin-api-keys/client` plugin registers automatically via `ApiKeysServiceProvider`:

- Adds `'api-key'` (`apiKeyClient()`) to `clientAuthenticatorTypesToken`, enabling `authClient.apiKey.*`.
- Adds `'systemKey'` and `'personalKey'` to `authorizationSettingsToken.checkSubjects` for Permission check simulation.
- Mounts `/me/api-keys` and `/settings/api-keys` (`pageAccess('settings.apiKeys')`; creation uses `actionAccess('apiKeys', 'manage')`) and exports `API_KEY_ROUTES` and expiry helpers.

## Related documentation

- Server-side authentication guards, authenticators, API keys, and users: [Authentication](../server/authentication.md)
- Server-side permission declarations, route guards, and row-level data rules: [Authorization](../server/authorization.md)
- Wire `auth` and `authz` options on page routes and settings tabs: [Pages and menus](pages-and-menus.md)
- Handle `401` / `403` responses and API client errors consistently: [API requests](api-requests.md)
