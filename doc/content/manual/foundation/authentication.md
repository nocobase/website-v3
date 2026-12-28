---
title: Authentication
metaDescription: Learn which sign-in methods NocoBase supports (password, Enterprise SSO, social login, 2FA, passkeys, CLI, API keys), plus registration, password recovery, session security, and device management.
---

**Authentication** verifies visitor identity and scales smoothly from built-in password sign-in to Enterprise SSO, social logins, two-factor authentication (2FA), and passkeys, alongside self-registration, email password reset, and multi-device session controls. Post-login access is governed by [Roles & permissions](roles-and-permissions.md), and account management by [Users](users.md).

- **Admin entry**: **System settings › Authentication** (`/main/settings/authentication`)
- **Personal entry**: **Personal settings › Account & security** (`/main/me/security`)

## Supported sign-in methods

| Category | Included methods | How to enable |
| --- | --- | --- |
| **Built-in** | **Email/username & password**, **CLI device login** (browser approval at `/device` for the [app CLI](cli-and-mcp.md)), **[API keys](api-keys.md)** | Ready out of the box |
| **On-demand** | **Enterprise SSO** (Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID, and other OIDC / SAML providers), **LDAP / Active Directory** (role mapping and built-in connection test), **Social login** (Google, GitHub, Microsoft), **Two-factor authentication (2FA)** (authenticator apps + one-time recovery codes), **Passkeys** (fingerprint, face, and hardware security keys) | Ask your coding agent to add config/code and redeploy (2FA and passkeys also run migrations) |

![System settings › Authentication: 1 methods and policy tabs, 2 built-in and on-demand methods, 3 active login page summary](https://static-docs.nocobase.com/v3/manual/foundation/authentication-methods-v2.webp)

1. **Methods & policy tabs**: Review sign-in status under **Sign-in methods**, and adjust **Registration**, **Password & recovery**, and **Sessions & security** online (items locked by environment variables or deployment config appear read-only).
2. **Built-in & on-demand methods**: Shows each method's status and source; click **How to enable** or **Add provider** to copy a pre-filled prompt for your coding agent.
3. **Active login page summary**: Previews exactly which forms and third-party login buttons appear on the sign-in screen before going live.

## Registration, password recovery, and session policies

- **Registration**: Toggle self-registration, auto sign-in after registration, and email verification, and pick the [Notifications](notifications.md) email channel used for invitations and verification.
- **Password & recovery**: Set minimum/maximum password length and enable **Reset password by email** with a chosen mailer.
- **Sessions & security**: Configure session lifetime, refresh interval, session storage (database or cache-only), and login rate limiting, and view disabled-user and service-account counts. Also supports **re-authentication for sensitive actions**, prompting users to verify identity again before exports, account deactivation, or high-risk security changes.

## Personal security and signed-in devices

Under **Personal settings › Account & security** (`/main/me/security`), members change their password (optionally signing out other devices), inspect and revoke active browser or CLI sessions, and link or unlink SSO/social accounts when enabled.

![Personal settings › Account & security showing password change and active signed-in devices](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-v2.webp)

## Admin permissions

Under [Roles & permissions](roles-and-permissions.md), authentication administration separates page access from `authentication.settings` **View** and **Configure** (sensitive); both require a browser login session and reject API keys.

## Ask your Coding Agent to wire up SSO or 2FA

```prompt
Add Feishu SSO sign-in to this app. Allow only members already invited in Users to link and sign in (do not auto-create accounts), and show a Feishu sign-in button on the login page.
```

## Related documentation

- Manage accounts, invitations, and admin session revocation: [Users](users.md)
- Configure email delivery for invitations and password resets: [Notifications](notifications.md)
- Issue scoped credentials for scripts and integrations: [API keys](api-keys.md)
- Configure page access, business actions, and row-level scopes after sign-in: [Roles and permissions](roles-and-permissions.md)
- Developer reference: [Develop › Authentication](../../develop/app/server/authentication.md)
