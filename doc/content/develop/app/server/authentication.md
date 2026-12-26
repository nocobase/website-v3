---
title: Authentication
metaDescription: "Integrate declarative hot-reloading auth.authenticators, four-tier route guards, API keys and service accounts, user management, user scopes, LDAP, verification, and Enterprise platform SSO in NocoBase 3."
---

The default NocoBase 3 template splits authentication, API keys, and member management into three pre-installed core plugins that answer who the caller is and which credential they used. What an authenticated caller can access is governed by [Authorization](authorization.md).

For administrator UI workflows, see [Authentication](../../../manual/foundation/authentication.md) and [Users](../../../manual/foundation/users.md).

## Core plugins and responsibilities

| Pre-installed plugin | Plugin owns | Application owns |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Better Auth runtime, `user`/`session`/`account`/`verification`/`deviceCode` migrations, `/api/auth/*` and `/api/authentication/*`, ejectable `/settings/authentication` and `/me/security`, client session and sign-in hooks | `server/config/auth.ts`, `client/config/auth.ts`, guest pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/device`), `secrets.keys`, migrations for extra Better Auth plugins |
| `@nocobase/app-plugin-api-keys` | `apikey` table migration, personal and system API key routes, `/settings/api-keys` and personal key panel, `requireSignInSession()`, key service tokens | `server/config/api-keys.ts`, expiration/idle policy tuning, cleaning up keys during user removal |
| `@nocobase/app-plugin-users` | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, ejectable `/settings/users` and `/invite/:token`, default `app` role scope | `server/config/users.ts`, custom `UserRoleScope` (including `onDelete`), profile tables linked by `userId`, demo accounts |

## Configuring authentication and hot-reloading authenticators

### Declarative auth.authenticators and built-in types

`server/config/auth.ts` uses `defineAuthConfig()` with plain-data `defaults.authenticators`, while `client/config/auth.ts` stays an empty `defineAppConfig(() => ({}))` because plugins register client authenticators automatically—there is no pre-existing `plugins` array to preserve:

```ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Name of an application mailer.',
    },
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'],
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
```

Key declarative authenticator behaviors:

- **Built-in types and live reload**: Supports `username`, `device-authorization` (CLI `/device` sign-in, enabled and migrated out of the box), `bearer`, `social` (`github`, `google`, `microsoft`, `apple`, `gitlab`, `discord`, `slack`, `wechat`, `line`), `oidc`, and `api-key` (from `@nocobase/app-plugin-api-keys`). Updating `auth.authenticators.*` via `config.yml`, environment variables, or **System settings -> Authentication** calls `Auth.reconfigure()` live without restarting.
- **Precedence and fault isolation**: Code-defined `auth.plugins` and `auth.socialProviders` take precedence over declarative entries with the same ID. Broken isolated authenticators are skipped without taking down password sign-in.
- **Explicit account linking**: Managed social and OIDC authenticators never auto-link accounts by email during sign-in; linking happens only when a signed-in user connects an account in `/me/security`.

### Secrets, password reset, and multi-instance session storage

| Config path / env var | Purpose and caveats |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | Persistent key ring from which Better Auth derives versioned signing secrets (`auth.secret` is a legacy fallback); must persist across restarts in production |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | Public origin (`scheme://host[:port]`, **no base path**); used for password-reset links, OAuth callbacks, and Origin validation |
| `auth.emailAndPassword.enabled` / `disableSignUp` | Enables email/password sign-in and disables self-registration for invite-only apps |
| `auth.passwordReset.enabled` / `mailer` / `template` | Enables password reset and selects an application mailer from `mailers`; custom callbacks belong on `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | Initial administrator account seeded on first setup; required with a non-placeholder password in production |

In multi-instance deployments, whenever [Cache](cache.md) uses a shared driver (such as Enterprise Redis where `caching.describe().sharing === 'shared'`), `AuthenticationProvider` attaches Better Auth `secondaryStorage` automatically and derives a collision-safe cookie prefix from app name, base path, and port. Never register Better Auth's `openAPI()` plugin, which exposes `/api/auth/reference` without authentication.

### Custom authenticators and Better Auth plugins

- **Recommended — declarative authenticator types**: Declare config variants with `defineAuthenticatorVariant()` (`@nocobase/app-plugin-authentication/server`), register the server builder in `boot()` via `authenticatorTypesToken.register(...)`, and register the client adapter via `clientAuthenticatorTypesToken` so live reload and settings UI work automatically.
- **Raw Better Auth plugins**: When adding official Better Auth plugins such as `twoFactor()` or `passkey()`, pair server `auth.plugins` and client `client/config/auth.ts`, and write explicit migrations in `database/main/migrations/` rather than altering plugin migrations or letting Better Auth mutate tables.

## Protecting routes and reading sessions

### Four-tier authentication guards and CSRF boundaries

Mounting under `/api` does not authenticate requests, and client route guards only control navigation. Attach the appropriate server guard to every protected endpoint:

| Guard combination | Accepted credentials | Rejection behavior and use cases |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `describeRoute({ security: credentialRouteSecurity, ...cliRoute({ action }) })` | Browser cookie, CLI Bearer, scoped/system API keys, Agent `runToken` | Standard business APIs; missing `scopedKeys: true` returns `403 SCOPED_KEY_FORBIDDEN`, missing scheme in `describeRoute` returns `403 CREDENTIAL_NOT_ACCEPTED` |
| `auth.required()` | Browser cookie, CLI Bearer, unscoped personal key (only if `allowSameAsMe` is enabled) | Rejects scoped keys, all service-account keys, and Agent `runToken` (`403 SCOPED_KEY_FORBIDDEN`) |
| `auth.required()` + `requireSignInSession()` (`@nocobase/app-plugin-api-keys/server`) | Browser cookie, CLI Bearer | Rejects all API keys including unscoped personal keys (`403 API_KEY_SESSION_FORBIDDEN`); use for personal preferences and security endpoints |
| `auth.required()` + `requireBrowserSession(auth)` (`@nocobase/app-plugin-authentication/server/route-kit`) | Browser cookie sessions only | Rejects API keys, Bearer tokens, and issued credentials (`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`); use for interactive browser protocol steps |

```ts
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import { ORDERS_VIEW } from '../../shared/access.js';

const auth = container.resolve(authenticationToken);
const authz = container.resolve(authorizationToken);

router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: credentialRouteSecurity,
    ...cliRoute({ action: 'orders/view' }),
    responses: {
      200: dataResponse(z.array(z.object({ id: z.string() }))),
      ...apiErrorResponses,
    },
  }),
  async (c) => {
    const { user } = c.get('auth')!;
    return c.json({ data: [{ id: user.id }] });
  },
);
```

Two important runtime behaviors:

- **Cookie-write CSRF check**: Both `auth.required()` and `auth.optional()` verify `Origin` on unsafe cookie-authenticated requests (even before `skip()`), returning `403 INVALID_CSRF_ORIGIN` on mismatch.
- **Live account checks**: `Auth.getSession()` always disables cookie caching and checks `disabledAt` / `deletedAt` live, immediately invalidating sessions, API keys, and realtime connections when an account is disabled. For dynamic credential checks, call `credentialHolds(auth, action)`.

### Trusted server tokens and transactional operations

`@nocobase/app-plugin-authentication/server` exports trusted server primitives:

- `userAdministrationServiceToken`: low-level account operations (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken`: registers transactional cleanup hooks executed before user deletion.
- `signInMethodsToken`: lets plugins add sign-in method status rows or hide default entries in authentication settings.
- `Auth.withTransaction(tx, work)`, `Auth.pluginApi(pluginId)`, and `Auth.signInUser(...)`: typed account operations inside a caller's transaction.

### Client session state and sign-in hooks

Import client hooks from `@nocobase/app-plugin-authentication/client` (see [Client auth](../client/auth.md) for route guards):

- `useAuthentication()` returns `{ client, session, isPending, refresh, signedOut, adoptSession }`. Call `signedOut()` on `401` or sign-out to clear local state immediately (`refresh()` intentionally retains the previous session on `5xx` or network errors).
- `useSessionIdentity()` returns the lightweight current identity; `useAuthenticatorSignInMethods()` and `useAuthenticatorSignInButtons()` automatically reflect hot-reloaded authenticators (only manual code plugins such as LDAP require passing `authentication({ signInMethods: ['ldap'] })` in `client/plugins.ts`).
- `useSignUpAvailable()` and `usePasswordResetCapability()` control registration and password-reset UI; `@nocobase/app-plugin-authentication/client/actions` provides `usePasswordLogin`, `usePasswordRegistration`, `usePasswordResetRequest`, and `usePasswordReset`.

## API keys and service accounts

### Personal keys, system keys, and service accounts

`@nocobase/app-plugin-api-keys` separates two key classes and two user kinds:

- **Scoped personal keys**: Created by human users in `/me/security` or API keys settings and sent in the `x-api-key` header; effective access is the intersection of the user's roles and the key's selected scope.
- **System API keys and service accounts (`user.kind === 'service'`)**: Built for server-to-server integrations and automation, identified via `isServiceAccount(user)`. Service accounts cannot sign in interactively (`403 SERVICE_ACCOUNT_NO_LOGIN`), hold no passwords or OAuth links, authenticate solely via system keys, and support only all-record or explicit-object scopes.

### Key policy configuration, security caveats, and revocation

`server/config/api-keys.ts` calls `defineApiKeysConfig()` (`@nocobase/app-plugin-api-keys/config`). Live-editable rules include:

| Setting | Default | Description |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | Allows issuing unscoped "same as me" personal keys (keep `false` in production) |
| `apiKeys.personalMaxDays` | `0` (unlimited) | Maximum lifetime for personal keys (`1..365` days) |
| `apiKeys.personalDefaultDays` | `90` | Default expiration window for new personal keys |
| `apiKeys.idleDisableDays` | `0` (off) | Automatically disables unused keys after `8..365` idle days |

Route toggles (`systemApiKeyRoutes`, `keyAdministrationRoutes`, `inboxChannel`) require a restart.

> [!WARNING]
> **Avoid enabling `allowSameAsMe: true`**: API keys authenticate via `x-api-key`, whereas CLI `/device` sessions use `Authorization: Bearer`. An unscoped personal key can call `GET /api/auth/list-sessions` to retrieve raw session tokens and escalate to a full `Bearer` sign-in session.

Server code can resolve `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken`, and `idleApiKeysToken` from `@nocobase/app-plugin-api-keys/server`. Disabling a user blocks their keys immediately; when permanently deleting a user, call `removeUserApiKeys(connection, userId, configIds)` inside a `beforeUserRemovalToken` hook.

## User management, invitations, and user scopes

### Account maintenance, invitations, and account events

Register `@nocobase/app-plugin-users` after Authentication, Authorization, and API Keys. It ships ejectable `/settings/users`, `/settings/users/create`, `/settings/users/:userId/edit`, and public `/invite/:token` pages.

| Capability | HTTP routes and auth requirements | Server entry |
| --- | --- | --- |
| Directory and lifecycle | `/api/users/*` (authenticated + `users` resource permissions; `Idempotency-Key` **required** on mutations) | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Atomic profile and role update | `PATCH /api/users/:userId` (`Idempotency-Key` required) | Updates profile and multi-scope roles in one transaction |
| Invitations (create, resend, revoke) | `POST /api/users/invitations`, `POST /api/users/invitations/:invitationId/resend`, `DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Invitation lookup and accept | `POST /api/users/invitations/lookup` (public), `POST /api/users/invitations/accept` (`auth.optional()`) | Joins new or existing users with assigned roles |
| Custom role scopes | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Account lifecycle events | Best-effort post-commit notification | `userAccountEventsToken.subscribe(listener)` with `'disabled' \| 'enabled' \| 'deleted'` |
| Personal preferences | `/api/users/me/preferences/*` (`auth.required()` + `requireSignInSession()`, no `users` permission) | `userPreferencesServiceToken`, `resolveUserLocale(...)` |

Three practical boundaries:

- **Mandatory `Idempotency-Key`**: With `repositoryIdempotencyToken` active (default template), standard user mutations (create, update, delete, disable, enable, replace role scope, reset password, revoke sessions) reject missing `Idempotency-Key` headers with `400 OPERATION_KEY_REQUIRED`. Invitation and preference routes do not require it.
- **User deletion requires `onDelete`**: The built-in `app` role scope implements `assertCanDelete` but not `onDelete`, so `DELETE /api/users/:userId?confirm=true` returns `400 USER_DELETION_NOT_CONFIGURED` until an app scope implements both. Deletion preserves a disabled tombstone identity and reserves the email/username.
- **Invitation resend**: Invitation emails prefer shared application `mailers`; `resend` returns a shareable `inviteUrl` only to the original inviter when `invitation.data` is empty.

### Seeding demo accounts in sample data

Register demo accounts inside a provider's `boot()` via `sampleDataToken` so they can call `userManagementServiceToken` (standard Seeds run in a restricted database context without business services):

```ts
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { sampleDataToken } from '@nocobase/app-server/sample-data';

container.resolve(sampleDataToken).register({
  name: 'sales/demo',
  packageName: metadata.name,
  async run() {
    const users = container.resolve(userManagementServiceToken);
    await users.create({
      name: 'Alice Chen',
      username: 'alice',
      email: 'alice@example.com',
      password: 'demo12345',
      roleScopes: { app: ['sales-engineer'] },
    });
  },
});
```

### User scope picker and personal preferences

Store approver, recipient, or collaborator rules as standard `[{ type, params }]` JSON arrays and reuse the built-in picker and resolver:

- **Client**: Render `<UserScopePicker value={scope} onChange={setScope} />` from `@nocobase/app-plugin-users/client` (built-in `users` and `role`; extend via `userScopeTypesToken.add(...)`).
- **Server**: Resolve `userScopeServiceToken` (`@nocobase/app-plugin-users/server`) for `resolve()`, `validate()`, `explain()`, and `register()`:

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';

const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, { connection: transaction, subjectId: requesterId });
```

Read and write user preferences in React with `useUserPreference(key, { defaultValue })` from `@nocobase/app-plugin-users/client/preferences`, and resolve recipient locales in background jobs with `resolveUserLocale(...)`.

## Optional authentication extensions

### LDAP and Active Directory

Install `@nocobase/app-plugin-auth-ldap`, add `defineLdapConfig()` in `server/config/ldap.ts`, and switch `defaults` in `server/config/auth.ts` to a function to include `ldap(runtime)`:

```ts
import { defineAuthConfig } from '@nocobase/app-plugin-authentication/server';
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

export default defineAuthConfig({
  defaults: (runtime) => ({
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      bearer: { type: 'bearer', enabled: true },
    },
    plugins: [ldap(runtime)],
  }),
});
```

- Pass `authentication({ signInMethods: ['ldap'] })` in `client/plugins.ts` and integrate `useLdapSignInMethod()` / `useLdapLogin()` on the login page.
- Plain `ldap://` is refused unless `allowInsecureTransport: true` is set explicitly. Exposes `authLdapServiceToken` (`testConnection`, `onBeforeSignIn`, `onSignIn`) and maps directory group DNs to permission sets on sign-in.

### Verification codes and step-up checks

Register `@nocobase/app-plugin-verification` after Authentication, API Keys, and Notification Providers for SMS verification codes, phone bindings (`userPhones`), and sensitive-action step-up verification:

- Configure SMS channels and rate limits with `defineVerificationConfig(...)` (use shared [Cache](cache.md) in multi-instance deployments).
- Resolve `verificationServiceToken` to call `registerScene`, `verify`, `registerStepUpPurpose`, and `consumeStepUp` (consuming `X-Verification-Token`).
- Ships four API routes and client hooks with no built-in UI pages or SMS sign-in/reset routes; codes are always dispatched via `sendTransient()` without persistence.

### Enterprise platform SSO and identity provider

In Enterprise multi-app deployments, the main application can enable `@nocobase/app-plugin-identity-provider` (`defineSsoConfig`, `identityAuthPlugins`) as an internal OIDC identity provider while child applications enable `@nocobase/app-plugin-platform-sso` (`platformAuthOptions`, `signInMethodsToken.hideProvider`). These handle platform-wide main/child SSO and are independent of generic third-party `oidc` declarative authenticators.

## Verification and testing

Verify against an isolated test database (see [Testing](../testing.md)):

- **Four-tier guards and status codes**: anonymous requests return `401 AUTHENTICATION_REQUIRED`; scoped keys without `scopedKeys: true` return `403 SCOPED_KEY_FORBIDDEN`; API keys on `requireSignInSession()` return `403 API_KEY_SESSION_FORBIDDEN`; cross-origin cookie writes return `403 INVALID_CSRF_ORIGIN`.
- **Account revocation**: disabling or removing a user immediately invalidates HTTP sessions, API keys, and realtime connections, and emits `'disabled'`, `'enabled'`, or `'deleted'` on `userAccountEventsToken`.
- **Invitations, idempotency, and live reload**: verify `DELETE /api/users/invitations/:invitationId` revokes invitations, missing `Idempotency-Key` on user writes returns `400 OPERATION_KEY_REQUIRED`, and `auth.authenticators` changes take effect without restarting.
- **Do not modify auth tables directly**: store extra user attributes in separate tables referencing `userId`, and customize user-management endpoints via [Plugin ejection and source customization](../../plugins/delivery/source-customization.md).
