---
title: Authentication
metaDescription: Review effective sign-in methods, self-registration policy, password recovery readiness, and session security in System settings, and manage personal passwords and signed-in devices in NocoBase 3.
---

The **Authentication** foundation is provided by `@nocobase/app-plugin-authentication` (built on Better Auth). It answers "who is making this request?"—handling sign-in methods, sessions, CLI device login, third-party SSO, and multi-factor authentication. What a signed-in caller may do is governed separately by [Roles & permissions](roles-and-permissions.md).

- **Administrator overview**: **System settings › Accounts & permissions › Authentication** (`/settings/authentication`, read-only view of effective configuration and sources)
- **Member self-service**: **Personal settings › Account › Account & security** (`/me/security`, available to every signed-in member)

## System settings: effective configuration and four tabs

Because authentication settings govern site-wide security, they live in application configuration (`config.yml`, environment variables, and `server/config/auth.ts`) and take effect on deployment or restart. **System settings › Authentication** shows every effective value, where it came from (`config.yml`, `env`, `Code`, or `Default`), and any gaps to fix—without ever exposing secrets or credentials:

![Reviewing attention warnings, enabled sign-in methods, configuration sources, and setup guides for OIDC, social accounts, two-factor auth, and passkeys under System settings › Authentication](/assets/manual/foundation/authentication-settings.png)

The top **attention banner** highlights common production omissions automatically (such as a missing `app.publicOrigin` preventing email reset links and OAuth callback URLs, or disabled password recovery). Below it are four tabs:

### 1. Sign-in methods

Displays every built-in and optional sign-in method along with built-in **How to enable** guides:

- **Enabled by default**:
  - **Password**: email or username with password (`emailAndPassword · username()`).
  - **Command line sign-in**: browser `/device` approval for the [Application CLI](../agent/app-cli.md) (`deviceAuthorization() · bearer()`).
  - **API keys**: programmatic `x-api-key` access for scripts and integrations (`apiKey()`, see [API keys](api-keys.md)).
- **Enable on demand**:
  - **Single sign-on (OIDC)**: connect Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID, and other enterprise identity providers via `genericOAuth()`.
  - **Social accounts**: enable Google, GitHub, Microsoft, and more via `socialProviders`.
  - **Two-factor authentication & Passkeys**: turn on official Better Auth plugins (`twoFactor()`, `passkey()`) with their schema migrations.
  - **LDAP & Enterprise Platform SSO**: optionally install `@nocobase/app-plugin-auth-ldap` for LDAP / Active Directory directories; in Enterprise [Multi-app](../platform/multi-app.md) deployments, use Platform identity provider and Platform SSO for unified login across main and child apps.

### 2. Registration

Controls how new accounts are created:

- **Self-registration**: enabled by default (`auth.emailAndPassword.disableSignUp`). For internal business apps, turning self-registration off hides the sign-up entry and makes the server reject direct registration requests—onboarding new members solely through invitations in [Users](users.md).
- **Email verification & auto sign-in**: require email verification when a system mail sender is configured.

### 3. Password & recovery

Shows active password length rules (default `8–128` characters), username rules, and the three prerequisites for **Forgot password (recovery by email)**—all three must be met before the sign-in page shows self-service password reset:

1. `auth.passwordReset.enabled` is enabled in configuration;
2. A working system mail sender (`mailers`) is configured;
3. `app.publicOrigin` is set so reset links can be constructed safely.

When email recovery is off, administrators reset forgotten passwords from [Users](users.md).

### 4. Sessions & security

Displays session lifetime, storage, and cookie settings:

- **Session lifetime**: defaults to `7 days`, extended automatically while active (at most once every `1 day`).
- **Storage & revocation**: stored in the database by default (or shared storage in clusters), allowing administrators to revoke all sessions for a user immediately from [Users](users.md).
- **Cookies & secrets**: cookies default to `HttpOnly` and `SameSite=Lax`. In production, configure persistent `secrets.keys` (shared across all instances in a cluster; changing the active key signs everyone out) and trusted origins for HTTPS deployments.

## Personal settings: Account & security

Every signed-in member can open **Personal settings › Account › Account & security** (`/me/security`) from the top-right account menu:

![Managing personal sign-in details, password changes, and active browser and CLI devices in Personal settings › Account & security](/assets/manual/foundation/account-security.png)

- **Sign-in details & password**: inspect username and email (contact an administrator to change them) and change your own password.
- **Signed-in devices**: view all active browser and Application CLI sessions, sign out a specific device, or click **Sign out of all other devices** in one step.
- **Linked accounts**: when OIDC or social sign-in is configured, members can link or unlink external identities here.

## Working with Agents

When changing authentication policy (such as switching to invite-only access, adding OIDC SSO, or enabling 2FA/passkeys), tell your local Agent the target behavior directly:

```prompt
Switch the app to invite-only access (disable self-registration) and configure Feishu OIDC single sign-on.
Keep password login, CLI device sign-in, and API keys intact, update the sign-in page buttons, and verify there are no remaining warnings under System settings › Authentication.
```

The Agent follows `nocobase-app-plugin-authentication` to update server and client configs in pairs, generate any required migrations, and preserve existing Better Auth plugins. After restarting, open **System settings › Authentication** to confirm statuses and resolve any attention alerts.

## Related guides

- Invite members, reset passwords, and revoke sessions centrally: [Users](users.md)
- Issue personal and system credentials for non-interactive callers: [API keys](api-keys.md)
- Sign in external coding agents via browser device approval: [Application CLI](../agent/app-cli.md)
- Developer authentication configuration and custom plugins: [Develop › Authentication](../../core/using-plugins/authentication/sign-in.md)
