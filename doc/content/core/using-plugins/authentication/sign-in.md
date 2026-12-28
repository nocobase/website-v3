---
title: "Authentication"
description: "Configure application sign-in, sessions, registration and password recovery."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-authentication` integrates Better Auth with the application: identities, sessions, a browser client and server middleware. It establishes who is calling; [Permission management](../authorization/permissions.md) determines what that caller may do.

The plugin registers **System settings › Accounts & permissions › Authentication** (`/settings/authentication`) and **Personal settings › Account › Account & security** (`/me/security`). The application owns sign-in, sign-up and password recovery pages; Authorization determines business access.

## Scenarios and examples

### Example: invitation-only membership

1. Turn off **People can register themselves** in **System settings › Accounts & permissions › Authentication › Registration** (application configuration can also turn it off).
2. Keep the application registration UI consistent with that setting.
3. Invite members through [User management](users.md).
4. Verify pages and APIs as a guest, a member and a disabled user.

Built-in password recovery email uses the application mailers (`mailers`), chosen at each send in this order: `auth.passwordReset.mailer` → inline `auth.email` → legacy `emailChannel` (deprecated) → `mailers.default`. Enable `auth.passwordReset.enabled`, configure the public application address (`app.publicOrigin`) and an available mailer, then use `usePasswordResetCapability()` for the entry point; applications can instead supply their own `sendResetPassword` callback. When code supplies no send callback, email verification uses the same mailer as password recovery. Turning on **Recover by email** or **Email verification** in settings is rejected without a mailer or `app.publicOrigin`; when no mailer exists yet, the page links to `/settings/notifications?add=email` to add an email channel. Configure trusted origins for cross-origin deployments rather than bypassing origin checks.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Make this app invitation-only: turn off self-registration and hide its entry points, keeping the existing sign-in methods and session configuration. If password recovery needs to be on, first confirm the public address and mailer are configured, then show the recovery entry.
```

**Done when**: Direct self-registration is denied; invited users can still sign in with their intended access.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| client/config/auth.ts and server/config/auth.ts | Preserve matching extensions and configure registration/recovery | Enabled methods match visible entry points |
| Application auth pages | Reuse template pages and capability-aware controls | Unavailable registration or recovery actions are not offered |
| Protected routes and APIs | Authenticate, then authorize business operations | Guests are handled correctly, including direct API calls |

### Integration and configuration

The default template registers both runtimes and composes authentication in `client/config/auth.ts` and `server/config/auth.ts`. Preserve existing extensions when editing configuration instead of replacing the whole `plugins` array with an example.

| Setting or file | Purpose |
| --- | --- |
| `server/config/auth.ts` | Compose sign-in methods and extensions with `defineAuthConfig` |
| `client/config/auth.ts` | Register matching client extensions |
| `authentication({ signInButtons, signInMethods })` | Declare the third-party buttons and plugin sign-in entries rendered on the sign-in page, consistent with the **Sign-in methods** tab |
| `auth.emailAndPassword.enabled` | Enable email/password sign-in |
| `auth.emailAndPassword.disableSignUp` | Disable self-registration |
| `secrets.keys` / `SECRETS_KEYS` | Persistent keys from which authentication keys are derived |
| `auth.passwordReset.enabled` / `auth.passwordReset.mailer` | Enable email password recovery and choose its mailer (environment variable `AUTH_PASSWORD_RESET_MAILER`; `emailChannel` is deprecated and `auth.email` is kept for compatibility only) |

Plugin migrations maintain authentication tables. Sign-in, sign-up and recovery pages belong to the application source; when using existing template pages, check their routes and the sign-in methods actually enabled.

**System settings › Accounts & permissions › Authentication** has four tabs: **Sign-in methods** (a table of each method's status and `incompleteProviders` gaps), **Registration**, **Password & recovery** and **Sessions & security**. The last three are editable online. Items fixed by environment variables, code or `config.locked`, and all items when configuration storage is off, are shown read-only with their source. Backend APIs:

- `GET /api/authentication/settings`: requires `read` on `authentication.settings`; returns the effective settings, each item's `editable` flag, available mailers, `security.blockedAccounts` and `incompleteProviders`.
- `PATCH /api/authentication/settings`: requires `read` and `configure`; submit only changed fields together with the configuration `revision` (a concurrent conflict returns `409 CONFIG_REVISION_CONFLICT`). Pass `null` for `passwordResetMailer` or `invitationMailer` to restore the default choice.

### Use authentication

From `/client`, `useAuthentication()` provides session and loading state, and `useAuthenticationClient()` provides the authentication client. Protected routes declare `auth: 'required'`.

On the server, resolve `authenticationToken` from `/server` and protect APIs with the service's `required()` middleware. Check business permissions afterward. Hiding navigation does not protect an API.

## AI development constraints and verification

### Plugin-specific development constraints

- Change client and server extensions together and preserve persistent keys and trusted origins.
- Test direct registration requests when disabling sign-up, and actual email delivery and links for recovery and email verification, not just the buttons.
- Check session restoration, sign-out and disabled identities; keep authorization after authentication.

### Common issues

- **No sign-in page:** inspect the application's routes and template pages.
- **Sessions fail after a restart:** check persistent keys across instances and session storage.
- **Sign-in works but access is denied:** inspect business permissions.
- **Scripts need API access:** use [API keys](api-keys.md).

For installation and migrations, see [Manage plugins](../../developing-apps/manage-plugins.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-authentication).
