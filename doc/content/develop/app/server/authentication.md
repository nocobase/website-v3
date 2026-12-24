---
title: Authentication
metaDescription: Integrate Better Auth sign-in, sessions, account administration, invitations, user scopes, preferences, LDAP, and verification codes in NocoBase 3 applications.
---

NocoBase 3 splits identity and member management across two core preinstalled plugins:

- **`@nocobase/app-plugin-authentication`** integrates Better Auth for sign-in methods, sessions, cookies, password recovery, SSO/OIDC extensions, and server authentication middleware. It answers who is calling; [Authorization and data access rules](authorization.md) determines what that caller may do.
- **`@nocobase/app-plugin-users`** provides member directory APIs, ejectable user administration pages, invitations, role-scope orchestration, reusable user-scope pickers, and per-user preferences.

For administrator UI documentation covering **System settings › Accounts & permissions › Authentication** and **Users**, see [Authentication](../../../manual/foundation/authentication.md) and [Users](../../../manual/foundation/users.md).

## Ownership boundaries

| Layer | Owned by plugins | Owned by the application |
| --- | --- | --- |
| Authentication | `user`, `session`, `account`, `verification` tables, `/api/auth/*`, `/api/authentication/*`, ejectable `/settings/authentication` and `/me/security` pages, headless hooks | `server/config/auth.ts`, `client/config/auth.ts`, guest routes (`/login`, `/register`, `/forgot-password`, `/reset-password`) in `client/pages/auth/`, secrets, custom migrations for extra Better Auth plugins |
| Users | `/api/users/*`, `/api/users/invitations/*`, `/api/users/me/preferences/*`, `/api/users/scopes/*`, ejectable `/settings/users` pages and `/invite/:token`, default `app` role scope | Role definitions and grants, custom `UserRoleScope` providers, extra user-profile tables keyed by `userId`, ejected page or route overrides |

## Authentication integration

### Configure server and client auth

The default template registers `@nocobase/app-plugin-authentication` on both Client and Server and defines configuration in `server/config/auth.ts` (using `defineAuthConfig`) and `client/config/auth.ts`. Always merge into existing `plugins` arrays rather than overwriting them.

| File or setting | Purpose |
| --- | --- |
| `server/config/auth.ts` | Compose Better Auth providers and plugins via `defineAuthConfig` |
| `client/config/auth.ts` | Register matching Better Auth client plugins |
| `auth.emailAndPassword.enabled` | Enable email and password sign-in |
| `auth.emailAndPassword.disableSignUp` | Disable self-registration for invitation-only applications |
| `auth.passwordReset` | Enable password recovery (`enabled`, public URL, and mailer or `sendResetPassword`) |
| `secrets.keys` / `SECRETS_KEYS` | Persistent keyring from which signing and session keys are derived |
| `users.initialAdmin` | Bootstrap administrator credentials before the first seed run (required with a non-placeholder password in production) |

When adding an official Better Auth plugin (such as `deviceAuthorization()` + `bearer()`, `twoFactor()`, or `passkey()`), add an application migration under `database/main/migrations/` for any tables or columns it requires. Never edit plugin migrations or let Better Auth alter tables directly.

### Protect routes and read the session

On the server, resolve `authenticationToken` from `@nocobase/app-plugin-authentication/server` and attach `auth.required()` (or `auth.optional()`) before authorization guards and input validation:

```ts
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';

const auth = container.resolve(authenticationToken);

router.get('/api/projects', auth.required(), async (c) => {
  const { user } = c.get('auth')!;
  return c.json({ actorId: user.id });
});
```

Mounting under `/api` does not authenticate requests by itself. Browser route guards (`auth: 'required'`, `'guest'`, `'optional'`) control navigation only; every protected API route must enforce `auth.required()` and business permissions independently.

On the client, consume session state and headless auth actions from `@nocobase/app-plugin-authentication/client`:

- `useAuthentication()` returns `{ client, session, isPending, refresh }`; `useAuthenticationClient()` returns the Better Auth client.
- `useSignUpAvailable()` and `usePasswordResetCapability()` drive visibility of registration and recovery UI.
- `@nocobase/app-plugin-authentication/client/actions` provides `usePasswordLogin`, `usePasswordRegistration`, `usePasswordResetRequest`, and `usePasswordReset`, normalizing error codes and localized messages.
- Pass `authentication({ signInButtons: ['github'], signInMethods: ['ldap'] })` in `client/plugins.ts` so **System settings › Authentication** accurately reflects the sign-in methods shown on your login page.

Other trusted server tokens exported from `@nocobase/app-plugin-authentication/server`:

- `userAdministrationServiceToken`: low-level account lifecycle operations (`create`, `disable`, `enable`, `resetPassword`, `revokeSessions`, `remove`, `findPeopleByIds`).
- `beforeUserRemovalToken`: register transactional cleanup hooks that run before account removal.
- `signInMethodsToken`: register custom plugin sign-in method rows into the Authentication settings status panel.
- `Auth.withTransaction(tx, work)` and `Auth.pluginApi(pluginId)`: run typed user/account operations inside a caller-owned transaction.

## User management integration

Register `@nocobase/app-plugin-users` after Authentication and Authorization in both `client/plugins.ts` and `server/plugins.ts`, and apply migrations. The plugin ships ejectable System settings pages at `/settings/users` (`USERS_ROUTE_ID`), `/settings/users/create`, `/settings/users/:userId/edit`, and the public `/invite/:token` page.

### Manage accounts, invitations, and preferences

| Capability | Client / HTTP API | Server contract |
| --- | --- | --- |
| Directory and account CRUD | `UsersClient` (`@nocobase/app-plugin-users/client`), `/api/users/*` | `userManagementServiceToken` (`@nocobase/app-plugin-users/server/tokens`) |
| Atomic profile + role save | `UsersClient.update(userId, { name?, email?, roleScopes? }, idempotencyKey)` / `PATCH /api/users/:userId` | Runs profile update and role-scope replacements in one transaction |
| Invitations | `POST /api/users/invitations`, `POST .../resend`, `DELETE .../revoke`, `/invite/:token` | `UserManagementService.invite(...)`, `defineUsersConfig()` (`invitations.mailer`) |
| Custom role scopes | `GET /api/users/options`, `PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken` (`UserRoleScope` with `assertCanAdminister`, `assertCanDelete`, `onDelete`) |
| Account lifecycle events | Best-effort post-commit listeners | `userAccountEventsToken.subscribe(listener)` (`disable`, `enable`, `delete`) |
| User preferences | `useUserPreference(key, { defaultValue })` (`/client/preferences`), `/api/users/me/preferences` | `userPreferencesServiceToken`, `resolveUserLocale(...)` for background jobs |

All `/api/users` routes require Authentication and Authorization on the `users` resource (`view`, `invite`, `create`, `edit`, `disable`, `enable`, `assignRole`, `resetPassword`, `revokeSessions`, `delete`). Account creation requires both `create` and `assignRole`. Writes accept an `Idempotency-Key` header (`<13-digit-ms>.<uuid-v4>`).

Account deletion (`DELETE /api/users/:userId?confirm=true`) requires an application role scope that implements both `assertCanDelete` and `onDelete`; deletion retains a disabled historical identity for attribution while reserving the email and username. Invitation emails use configured application `mailers` (or legacy `sendTransient()` without storing credentials in notification history) and always return a shareable `inviteUrl` to authorized inviters so failures can be distinguished from creation.

### Provision opt-in demo accounts

Create sample users and direct role assignments through `userManagementServiceToken` inside a `sampleDataToken` registration in a server ServiceProvider's `boot()` (normal seeds run in a restricted context before services boot):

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

### Choose people with User Scope

Whenever a feature lets users configure recipients, approvers, or assignees, store a JSON user-scope array (`[{ type, params }]`) instead of building a one-off picker:

- **Client**: render `<UserScopePicker value={scope} onChange={setScope} />` from `@nocobase/app-plugin-users/client`. Built-in types include `users` (specific members) and `role` (one or more roles). Register additional UI types through `userScopeTypesToken`.
- **Server**: resolve enabled user IDs at runtime via `userScopeServiceToken`:

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';

const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, { connection: transaction, subjectId: requesterId });
```

Plugins owning organizational data (such as departments) register matching scope resolvers via `userScopeServiceToken.register(...)` on the server and `userScopeTypesToken.add(...)` on the client.

## Related identity plugins

### LDAP and Active Directory (`@nocobase/app-plugin-auth-ldap`)

For corporate directory sign-in (Active Directory or OpenLDAP), register `@nocobase/app-plugin-auth-ldap`, add `defineLdapConfig()` to `server/config/index.ts`, and include `ldap(runtime)` in `server/config/auth.ts`:

- Binds `authLdapServiceToken` with `testConnection(username?)`, `onBeforeSignIn(check)`, and `onSignIn(listener)`.
- Maps directory group DNs to permission sets on sign-in (the plugin does not schedule full directory syncs).
- Client hooks `useLdapSignInMethod()` and `useLdapLogin()` wire the directory sign-in tab into `client/pages/auth/login.tsx`, and `/settings/authentication/ldap` exposes read-only diagnostics and connection tests.

### One-time verification codes and step-up (`@nocobase/app-plugin-verification`)

For SMS one-time codes, verified phone binding (`userPhones`), and high-risk step-up confirmation, install and register `@nocobase/app-plugin-verification` after Authentication and Notification Providers:

- Configure `defineVerificationConfig(...)` in `server/config/` with SMS channels and rate-limit rules (shared Redis cache required for multi-instance limits).
- Resolve `verificationServiceToken` to register custom scenes (`registerScene`), verify codes (`verify`), and enforce step-up tokens (`registerStepUpPurpose` + `consumeStepUp` reading `X-Verification-Token`).
- Verification codes travel exclusively via `sendTransient()` and never enter persistent notification snapshots.

## Scenarios and Coding Agent prompt

### Example: invitation-only workspace with role-scoped member administration

```text
Configure this application as invitation-only using @nocobase/app-plugin-authentication
and @nocobase/app-plugin-users. Preserve existing Better Auth extensions and secrets.
Disable self-registration on the server and hide sign-up entry points in client/pages/auth/.
Expose member invitations with assignable roles from UsersClient and display per-recipient
results (including shareable inviteUrl when email delivery is unavailable).
Verify direct self-registration denial, invitation acceptance for both new and existing
users, ordinary-member denial on /api/users, and immediate session revocation when an
account is disabled.
```

**Done when**: Direct sign-up requests are rejected on the server, invited members join with their assigned roles, and ordinary members receive `403` on management APIs.

## Constraints and verification

- **Keep client and server auth extensions synchronized**: preserve persistent `SECRETS_KEYS` and trusted origins across restarts and deployments.
- **Never write auth tables directly or store custom columns on `user`**: store application-specific user attributes in a separate table keyed by `userId` and eject `usersListUsers` / `usersGetUser` / `usersCreateUser` / `usersUpdateUser` if the management UI must edit them (see [Plugin eject and overrides](../../plugins/delivery/source-customization.md)).
- **Verify status codes and lifecycle invariants**: anonymous calls to protected endpoints return `401 AUTHENTICATION_REQUIRED`; authenticated calls without permission return `403`; disabling a user immediately invalidates HTTP sessions, API keys, and realtime connections.
- **Check invitations safely**: confirm per-recipient status before retrying, verify old tokens are invalidated on renewal, and never rely on a personal mailbox (see [Mail and mailbox sync](notifications.md)) for system invitation emails.

Related guides: [Authorization and data access rules](authorization.md), [API keys](authentication.md), [Managing plugins](../../plugins/delivery/build-and-publish.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../testing.md).
