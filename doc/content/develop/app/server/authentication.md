---
title: Authentication
metaDescription: "Integrate four-tier route authentication guards, declarative hot-reloading auth.authenticators (including built-in two-factor authentication, the passkey plugin, and the Professional Feishu, DingTalk, and WeCom plugins), API keys and service accounts, user management and user scope pickers, plus LDAP, verification codes, and Enterprise platform SSO in NocoBase 3."
---

The default NocoBase 3 template splits authentication, API keys, and member management into three pre-installed, enabled core plugins that answer "who is making the request" and "which credential are they using". After sign-in, page entry, actions, and row-level data boundaries are handled by [Authorization](authorization.md).

> [!TIP]
> For administrator UI workflows configuring authentication methods and managing members, see [Authentication](../../../manual/foundation/authentication.md) and [Users](../../../manual/foundation/users.md). For reading sessions, calling sign-in action hooks, and configuring client route guards on the frontend, see [Authentication and authorization](../client/auth.md).

## Core plugins and responsibility boundaries

| Pre-installed plugin | Plugin owns | Application owns |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Better Auth runtime; `user`, `session`, `account`, `verification`, `deviceCode`, and `twoFactor` migrations; `/api/auth/*` and `/api/authentication/*`; ejectable `/settings/authentication` and `/me/security`; client session and sign-in hooks | `server/config/auth.ts`, `client/config/auth.ts`, guest pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/device`), `secrets.keys`, and migrations for additional Better Auth plugins |
| `@nocobase/app-plugin-api-keys` | `apikey` table migration, personal and system API key endpoints, `/settings/api-keys` and personal key panel, `requireSignInSession()`, and key service tokens | `server/config/api-keys.ts`, tuning expiration and idle-disable policies, and cleaning up associated keys when physically deleting users |
| `@nocobase/app-plugin-users` | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, ejectable `/settings/users` and `/invite/:token`, and default `app` role scope | `server/config/users.ts`, custom `UserRoleScope` (including deletion cleanup), business profile tables linked by `userId`, and demo accounts |

## Protecting routes and reading sessions

### Four-tier authentication guards

Mounting under `/api` does not authenticate requests automatically, and frontend route guards are only for navigation UX. Every protected server endpoint must explicitly mount the appropriate tier of authentication middleware:

| Guard combination | Allowed credential types | Rejection status code and use cases |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | Browser cookie, CLI Bearer, authorized scoped/system API keys, Agent `runToken` | Standard business APIs; omitting `scopedKeys` returns `403 SCOPED_KEY_FORBIDDEN` |
| `auth.required()` | Browser cookie, CLI Bearer, unscoped personal key (only when `allowSameAsMe` is enabled) | Rejects all scoped keys, all service-account keys, and Agent `runToken` (`403 SCOPED_KEY_FORBIDDEN`) |
| `auth.required()` + `requireSignInSession()` (`@nocobase/app-plugin-api-keys/server`) | Browser cookie, CLI Bearer | Rejects all API keys (including unscoped personal keys, returning `403 API_KEY_SESSION_FORBIDDEN`); suited for personal preferences and security settings endpoints |
| `auth.required()` + `requireBrowserSession(auth)` (`@nocobase/app-plugin-authentication/server/route-kit`) | Browser cookie sessions only | Rejects API keys, Bearer tokens, and issued credentials (`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`); suited for interactive browser protocol steps |

When an endpoint opens to scoped keys or the CLI via `auth.required({ scopedKeys: true })`, pair it with `authz.guard(...)` and declare `security: credentialRouteSecurity` and `cliRoute({ action })` in `describeRoute()` (missing credential scheme declarations return `403 CREDENTIAL_NOT_ACCEPTED`):

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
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
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const ORDERS_VIEW = actionAccess('orders', 'view');

const OrderSummarySchema = z.object({
  id: z.string(),
  viewerId: z.string(),
});

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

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
        200: listResponse(OrderSummarySchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      return c.json({
        data: [{ id: 'ord_001', viewerId: user.id }],
        meta: { page: 1, pageSize: 20, total: 1 },
      });
    },
  );

  return router;
});
```

### Runtime security boundaries and trusted server operations

Keep two runtime rules in mind when writing authentication-related routes or background jobs:

- **Cookie-write CSRF validation**: Both `auth.required()` and `auth.optional()` enforce `Origin` validation on every unsafe HTTP method carrying cookies (even before evaluating `skip`), returning `403 INVALID_CSRF_ORIGIN` on mismatch.
- **Live account status and dynamic action checks**: `Auth.getSession()` always bypasses cookie caching and checks `disabledAt` / `deletedAt` live; once an account is disabled, HTTP sessions, API keys, and realtime connections are invalidated immediately. To check an issued credential against a dynamic action, call `credentialHolds(auth, action)`.

`@nocobase/app-plugin-authentication/server` also exports these trusted server entrypoints:

- `userAdministrationServiceToken`: Low-level account lifecycle operations (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken`: Registers cleanup hooks executed within the same database transaction before low-level user deletion.
- `signInMethodsToken`: Lets plugins register additional sign-in method rows on the authentication settings page or hide default entries.
- `Auth.withTransaction(tx, work)`, `Auth.pluginApi(pluginId)`, and `Auth.signInUser(...)`: Perform typed account operations or trusted sign-in inside a caller-managed transaction.

Frontend session state, registration and password-reset capability checks, and headless sign-in action hooks live under `@nocobase/app-plugin-authentication/client` and `@nocobase/app-plugin-authentication/client/actions`; see [Authentication and authorization](../client/auth.md) for usage and common pitfalls.

## Configuring authentication methods and security boundaries

### Declarative auth.authenticators and live reload

The default template's `server/config/auth.ts` uses `defineAuthConfig()` to declare `defaults.authenticators` as plain data, while `client/config/auth.ts` remains an empty object `defineAppConfig((_runtime) => ({}))` because plugins register client authenticator capabilities automatically without maintaining a manual `plugins` array:

```ts
// server/config/auth.ts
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
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'], // The default template also merges nocobase.cli.auth.clientId from package.json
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

Core behaviors of declarative authenticators:

- **Built-in types and live reload**: Built-in support covers `username`, `two-factor` (TOTP two-factor authentication, ships with the `twoFactor` table migration, disabled by default, toggleable in **System settings › Authentication**), `device-authorization` (for CLI sign-in via `/device`, enabled by default with migrations included), `bearer`, `social` (`github`, `google`, `microsoft`, `apple`, `gitlab`, `discord`, `slack`, `wechat`, `line`), `oidc`, and `api-key` registered by `@nocobase/app-plugin-api-keys`. Changing `auth.authenticators.*` or toggling `auth.emailAndPassword.enabled` in `config.yml`, environment variables, or the two-pane **System settings › Authentication** page (**Authenticators** / **Sessions & security**) triggers `Auth.reconfigure()` live without restarting. Turning off or deleting the last method that can sign people in on its own is rejected with `400 AUTHENTICATION_LAST_SIGN_IN_METHOD`.
- **Precedence and fault isolation**: Code-level `auth.plugins` and `auth.socialProviders` always take precedence over declarative entries with the same ID. If a single declarative authenticator has invalid configuration, that broken entry is isolated and skipped without disrupting password sign-in.
- **Managed account linking**: Managed social and OIDC authenticators never auto-merge existing accounts solely by email during sign-in; linking is created only when an already signed-in user explicitly connects an account in `/me/security`.

### Key deployment configuration and multi-instance session caching

| Config path / environment variable | Purpose and caveats |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | Persistent key ring from which Better Auth derives versioned signing keys (`auth.secret` is only a legacy fallback); always persist in production so restarts do not invalidate all sessions |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | Full public origin (scheme and port, **no base path**), used for password-reset links, OAuth callbacks, and Origin validation |
| `auth.emailAndPassword.enabled` / `disableSignUp` | Controls email/password sign-in and whether self-registration is disabled (set `disableSignUp` to `true` for invite-only apps) |
| `auth.passwordReset.enabled` / `mailer` / `template` | Enables automatic password reset, selects a shared application mailer name (referencing the `mailers` section), and sets the template; custom send callbacks belong on `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | Initial administrator account configured before first Seed; must be configured explicitly in production with no placeholder password |

In multi-instance deployments, whenever [Cache](cache.md) is configured with a shared driver (such as Enterprise Redis where `caching.describe().sharing === 'shared'`), `AuthenticationProvider` automatically attaches `secondaryStorage` to Better Auth, and cookie prefixes are automatically isolated by application name, base path, and port. Never install Better Auth's `openAPI()` plugin on the server, as it exposes `/api/auth/reference` without authentication.

### Extending with custom authenticators, passkeys, and native Better Auth plugins

- **Recommended: register custom declarative authenticator types**: Plugins declare config variants via `defineAuthenticatorVariant()` (from `@nocobase/app-plugin-authentication/server`), register the server builder in `boot()` with `authenticatorTypesToken.register(...)`, and register the client adapter via `clientAuthenticatorTypesToken` to integrate seamlessly with live reload and the authentication settings page.
- **Passkey plugin (`@nocobase/app-plugin-auth-passkey`)**: Preinstalled in the default template but not registered (`pluginPolicy: "preinstall-only"`). Run `pnpm nocobase plugin register auth-passkey` to add it to `server/plugins.ts` and `client/plugins.ts`, restart, and confirm that the `202612290002_create_passkey` migration has run. You can then add a `type: 'passkey'` authenticator with `+` in **System settings › Authentication**, or configure `rpName`, `rpID`, and `origin` under `auth.authenticators.passkey` in `config.yml`. Only `rpName` can be changed on the page or through the API; `rpID` and `origin` are deployment settings. Passkeys do not count as the last standalone sign-in method, skip 2FA at sign-in, and cannot be accessed with API keys. You do not need to call `passkey()` in your app or write a migration.
- **Integrating native Better Auth plugins that are not built in**: Only when you need an official Better Auth extension that has no declarative plugin yet, configure it as a pair in `server/config/auth.ts` (`auth.plugins`) and `client/config/auth.ts`, and write explicit table or column migrations in `database/main/migrations/`. Never modify plugin-owned migrations or let Better Auth alter tables automatically (two-factor authentication is built in as `type: 'two-factor'`, and passkeys are provided by `@nocobase/app-plugin-auth-passkey`).

## API keys and service accounts

### Personal keys and service accounts

`@nocobase/app-plugin-api-keys` distinguishes two key classes and two account kinds:

- **Personal scoped keys**: Issued by human users in `/me/security` or the API keys page and sent in the `x-api-key` header; effective access is the intersection of the user's current roles and the scopes selected on the key.
- **System API keys and service accounts (`user.kind === 'service'`)**: Built for server-to-server integration and automation scripts, identified with `isServiceAccount(user)`. Service accounts cannot sign in interactively (attempts return `403 SERVICE_ACCOUNT_NO_LOGIN`), hold no password or OAuth links, authenticate solely via system API keys, and support only table-wide or explicit object-list data scopes.

### Policy configuration, security caveats, and cleanup

The default template's `server/config/api-keys.ts` calls `defineApiKeysConfig()` (from `@nocobase/app-plugin-api-keys/config`). Rules supporting live reload include:

| Setting | Default | Description |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | Whether to allow issuing unscoped personal keys with "same permissions as me" (keep `false` in production) |
| `apiKeys.personalMaxDays` | `0` (unlimited) | Maximum lifetime for personal keys (`1..365` days; both `0` and `null` in config mean unlimited, displayed as `null` in APIs and UI) |
| `apiKeys.personalDefaultDays` | `90` | Default lifetime when creating a personal key (must not exceed `personalMaxDays`) |
| `apiKeys.idleDisableDays` | `0` (off) | Days of inactivity before automatic disabling (`8..365` days; `0` or `null` disables the rule) |

Changes to route switches such as `systemApiKeyRoutes`, `keyAdministrationRoutes`, and `inboxChannel` require a restart.

> [!WARNING]
> **Do not lightly enable `allowSameAsMe: true`**: API keys authenticate through `x-api-key`, whereas CLI `/device` sessions use `Authorization: Bearer`. With unscoped personal keys enabled, such a key can call `GET /api/auth/list-sessions` to read raw session tokens and escalate to a full sign-in session via `Authorization: Bearer`.

Server code can resolve `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken`, and `idleApiKeysToken` from `@nocobase/app-plugin-api-keys/server`. Disabling a user immediately invalidates their API keys via live status checks; when physically deleting a user through low-level `userAdministrationService.remove()`, call `removeUserApiKeys(connection, userId, configIds)` inside `beforeUserRemovalToken` to clean up key records as well.

## User management, invitations, and user scopes

### Account maintenance, invitations, and boundaries

`@nocobase/app-plugin-users` is registered after Authentication, Authorization, and API Keys in `server/plugins.ts` and `client/plugins.ts`, shipping ejectable `/settings/users`, `/settings/users/create`, `/settings/users/:userId/edit`, and public `/invite/:token` pages.

| Capability | HTTP routes and access requirements | Server entrypoint |
| --- | --- | --- |
| Account directory and maintenance | `/api/users/*` (requires authentication and corresponding `users` resource permissions; `Idempotency-Key` **required** on writes) | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Atomic profile and role save | `PATCH /api/users/:userId` (`Idempotency-Key` required) | Updates profile and multi-scope roles within one transaction |
| Invitation create, resend, and revoke | `POST /api/users/invitations`, `POST /api/users/invitations/:invitationId/resend`, `DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Invitation lookup and accept | `POST /api/users/invitations/lookup` (public), `POST /api/users/invitations/accept` (`auth.optional()`) | Joins new or existing users by invitation token and assigns roles |
| Custom role scopes | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Account status events | Best-effort post-commit notification | `userAccountEventsToken.subscribe(listener)` with event types `'disabled' \| 'enabled' \| 'deleted'` |
| Personal preferences | `/api/users/me/preferences/*` (`auth.required()` + `requireSignInSession()`, no `users` permission required) | `userPreferencesServiceToken`, `resolveUserLocale(...)` |

Three key boundaries in practice:

- **Mandatory `Idempotency-Key`**: When `repositoryIdempotencyToken` is active in the default template, standard user write endpoints (create, edit, delete, disable, enable, replace roles, reset password, revoke sessions) reject requests missing `Idempotency-Key` with `400 OPERATION_KEY_REQUIRED`. Invitation and personal preference endpoints do not require this header.
- **Preconditions for deleting accounts**: The built-in default `app` role scope implements only `assertCanDelete`, not `onDelete` for business table cleanup. As a result, calling `DELETE /api/users/:userId?confirm=true` returns `400 USER_DELETION_NOT_CONFIGURED` until the application's role scope implements both. Admin deletion retains a disabled tombstone identity to preserve business foreign keys, and the original email and username cannot be reused.
- **Invitation resend and link return**: Invitation emails prefer shared application `mailers`; when calling `resend`, only the original inviter receives a shareable `inviteUrl`, and only when `invitation.data` is empty.

> [!IMPORTANT]
> **Never alter the schema of tables owned by authentication plugins directly**: Whenever your business logic needs extra member attributes (such as employee ID, job title, or approval preferences), create a separate business table linked via `userId`. To customize member management pages or endpoint behavior, eject the corresponding unit via [Source customization](../../plugins/delivery/source-customization.md).

### Initializing demo accounts in sample data

Demo accounts and direct role assignments should be registered onto `sampleDataToken` inside a server provider's `boot()` (regular Seeds run in a restricted database context and cannot invoke full business services):

```ts
// server/providers/demo-users.ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

export class DemoUsersProvider extends ServiceProvider<Application> {
  readonly name = 'demo-users';

  boot(): void {
    const container = this.app.container;

    container.resolve(sampleDataToken).register({
      name: 'sales/demo-users',
      packageName: 'my-app', // Package name from the application's package.json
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
  }
}
```

### User scope picker and personal preferences

When a business workflow needs configurable approvers, notification recipients, or collaborator rules, store the standard JSON array `[{ type, params }]` directly and reuse the user scope capabilities:

- **Server resolution and extension**: Resolve `userScopeServiceToken` from `@nocobase/app-plugin-users/server/tokens`, call `resolve()`, `validate()`, or `explain()` to compute effective member IDs, or call `register()` in organization plugins to add condition types (built-in: `users` and `role`):

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// Resolve a user scope inside a server service or route handler
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **Personal preferences and frontend pairing**: When background jobs send notifications or emails, read the recipient's preferred language via `resolveUserLocale(...)` exported from `@nocobase/app-plugin-users/server`. On the frontend, use `<UserScopePicker />` from `@nocobase/app-plugin-users/client` and `useUserPreference(key, { defaultValue })` from `@nocobase/app-plugin-users/client/preferences`.

## Optional and Enterprise authentication extensions

### Professional workplace sign-in and notifications (Feishu / DingTalk / WeCom)

The Professional and Enterprise app templates preinstall `@nocobase/app-plugin-feishu` (`type: 'feishu'`), `@nocobase/app-plugin-dingtalk` (`type: 'dingtalk'`), and `@nocobase/app-plugin-wecom` (`type: 'wecom'`). All three are `edition: "pro"` and `pluginPolicy: "preinstall-only"`. They create no tables, and until they are registered, `@nocobase/im-platform` shows their activation commands in the `+` menu of the authentication settings page.

- **Registration and configuration**: Run `pnpm nocobase plugin register feishu`, `dingtalk`, or `wecom` (this registers both the server and client entries) and restart. Then configure them online in **System settings › Authentication**, where changes apply live, or declare them under `auth.authenticators.<name>` in `config.yml` and inject secrets (`appSecret` / `clientSecret` / `secret`) from environment variables with `defineAuthConfig({ env: ... })`.
- **Multiple apps and in-app sign-in**: Each platform supports several authenticators (`multiple: true`), but only one per platform can sign people in automatically inside the client (`inApp.enabled: true` for Feishu and WeCom, `inApp.mode: 'oauth' | 'microapp'` for DingTalk). DingTalk requires `corpId` when `signUp: 'create'` or `inApp.mode: 'microapp'` is set.
- **Matching notification channels**: Each plugin also registers a notification channel of the same type (`type` of `notification.channels.<name>` is `feishu` / `dingtalk` / `wecom`, with the `authenticator` field naming the authenticator). The channel reuses the authenticator's credentials, and an authenticator cannot be deleted while a channel refers to it.

### LDAP and Active Directory

To connect OpenLDAP or Active Directory, register `@nocobase/app-plugin-auth-ldap`, add `defineLdapConfig()` in `server/config/ldap.ts`, and change `defaults` in `server/config/auth.ts` to a function so you can inject `ldap(runtime)`:

```ts
// server/config/auth.ts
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

- On the client, pass `authentication({ signInMethods: ['ldap'] })` in `client/plugins.ts` and wire `useLdapSignInMethod()` and `useLdapLogin()` into your login page.
- Plaintext `ldap://` is refused by default (use `ldaps://` or StartTLS unless `allowInsecureTransport: true` is set explicitly). Exposes `authLdapServiceToken` (`testConnection`, `onBeforeSignIn`, `onSignIn`) and supports mapping directory group DNs to permission sets on sign-in.

### Verification codes and step-up verification

For SMS verification codes, phone bindings (`userPhones`), and step-up verification on sensitive operations, register `@nocobase/app-plugin-verification` after the authentication, API keys, and notification plugins:

- Configure SMS channels and rate limits with `defineVerificationConfig(...)` (pair with a shared [Cache](cache.md) for counting in multi-instance deployments).
- Resolve `verificationServiceToken` to register business scenes (`registerScene`), verify codes (`verify`), or consume the `X-Verification-Token` header via `registerStepUpPurpose` and `consumeStepUp`.
- The plugin provides four APIs and client hooks, without built-in full UI pages or SMS sign-in / password-reset routes; verification codes are always dispatched via `sendTransient()` and never persisted to the database.

### Enterprise platform SSO and identity provider

In Enterprise multi-app deployments, the main application can enable `@nocobase/app-plugin-identity-provider` (`defineSsoConfig`, `identityAuthPlugins`) as an internal OIDC identity provider, while child applications enable `@nocobase/app-plugin-platform-sso` (`platformAuthOptions`, `signInMethodsToken.hideProvider`) to accept platform single sign-on cleanly. These handle unified main/child platform sign-in and are independent of the generic `oidc` declarative authenticator used for external IdPs.

## Related documentation

- Page and action permissions, four-layer data rules, and route authorization guards: [Authorization](authorization.md)
- Custom API routes, request validation, idempotent mutations, and OpenAPI contracts: [Routes](routes.md)
- Frontend session hooks, headless sign-in actions, and client route guards: [Authentication and authorization](../client/auth.md)
- Eject authentication or user management pages and endpoints for custom source code: [Source customization](../../plugins/delivery/source-customization.md)
- Admin UI setup for sign-in methods, API keys, and member accounts: [Manual › Authentication](../../../manual/foundation/authentication.md), [Manual › Users](../../../manual/foundation/users.md)
