---
title: Authentication
metaDescription: Learn which sign-in methods NocoBase supports (password, built-in 2FA, social sign-in, OIDC, Feishu/DingTalk/WeCom in Professional, passkeys, and LDAP), and how to manage them online, set session policies, and secure personal accounts.
---

**Authentication** verifies who is visiting your app. It supports passwords, built-in two-factor authentication (2FA), social sign-in, enterprise single sign-on (OIDC), sign-in with workplace platforms (Feishu / Lark, DingTalk, and WeCom, in Professional), passkeys, and LDAP, along with self-registration, password recovery by email, and session management across devices. What people can see and do after signing in is controlled by [Roles & permissions](roles-and-permissions.md), and member accounts are managed in [Users](users.md).

- **Admin entry**: **System settings › Authentication** (`/main/settings/authentication`)
- **Personal entry**: **Personal settings › Account & security** (`/main/me/security`)
- **Editions**: Password sign-in, two-factor authentication (2FA), social sign-in, single sign-on (OIDC), passkeys, LDAP, command line sign-in, and API keys are available in Community and above. Sign-in with **Feishu / Lark, DingTalk, and WeCom**, and notifications through the same apps, require Professional or above.

## Supported sign-in methods

| Category | Included methods | How to enable |
| --- | --- | --- |
| **On by default** | **Email & password** (email or username), **Command line sign-in** (approved at `/device` for the [app CLI](cli-and-mcp.md)), **[API keys](api-keys.md)** | Ready out of the box and can be turned on or off online (at least one method that works on its own must stay on) |
| **Built in, set up online** | **Two-factor authentication (2FA)** (authenticator app + one-time backup codes), **Social sign-in** (GitHub, Google, Microsoft, Apple, GitLab, Discord, Slack, WeChat, LINE), **Single sign-on (OIDC)** (Okta, Microsoft Entra ID, and others) | Turn on or add with **`+`** in the **Authenticators** tab; takes effect as soon as you save, no restart needed |
| **Preinstalled plugins** | **Passkeys** (preinstalled in Community), **Feishu / Lark**, **DingTalk**, **WeCom** (preinstalled in Professional and above) | Enable the plugin and restart, then set it up online in the **Authenticators** tab |
| **On demand** | **LDAP / Active Directory** (directory groups mapped to roles, connection test), **Re-authentication for sensitive actions** (SMS codes and a second confirmation) | Install the plugin when you need it and let your coding agent set it up |

## Manage authenticators online

**System settings › Authentication** has two tabs: **Authenticators** and **Sessions & security**. The **Authenticators** tab brings every sign-in method together, with the list on the left and settings on the right. Changes and switches take effect immediately and do not affect members who are already signed in.

![System settings › Authentication: 1 Authenticators and Sessions & security tabs, 2 authenticator list and add button, 3 settings panel with a live on/off toggle, 4 password, registration, and recovery tabs](https://static-docs.nocobase.com/v3/manual/foundation/authentication-two-pane-20261229-en.webp)

1. **Authenticators and Sessions & security tabs**: **Authenticators** manages every sign-in method; **Sessions & security** covers how long people stay signed in, where sessions are stored, and the sign-in rate limit.
2. **Authenticator list and `+` button**: The dot beside each item shows whether it is on. Click **`+`** above the list to add social sign-in, OIDC, passkeys, or a workplace platform. For a preinstalled plugin that is not enabled yet, the page shows a one-line command to copy. Authenticators you added can be deleted from the menu beside them (if a notification channel uses one, unlink it there first).
3. **Settings panel and live toggle**: The switch at the top takes effect immediately. So that nobody gets locked out, you cannot turn off or delete the last method that works on its own. For OIDC and workplace platforms, you can click **Test connection** before saving, and the page gives you the callback URL to copy.
4. **Email and password policy**: Select **Email & password** to adjust three tabs: **Sign-in & password** (username sign-in, password length), **Registration & invitations** (self-registration, sign-in right after registering, email verification), and **Password recovery** (recovery by email and the mailer to use). Settings locked by the deployment are read-only.

- **Turn on two-factor authentication (2FA)**: Select **Two-factor authentication** in the list and turn it on. Adjust **Name in the authenticator app** and **Trust devices for (days)** (`0–365`, default `30`) if needed; no restart required. It is not mandatory for everyone: members set it up themselves in **Account & security**. SSO, social, LDAP, and passkey sign-ins skip this step.
- **The sign-in page stays in sync**: Third-party authenticators and passkeys appear on the sign-in page once they are on. If another method is available and you turn off **Email & password**, the password form is hidden.

## Sign in with Feishu, DingTalk, or WeCom

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The Feishu / Lark, DingTalk, and WeCom plugins come preinstalled in Professional and Enterprise, but are not enabled by default.

### Enable and set up online

1. Run the command for your platform in the app directory (or click **`+`** in **System settings › Authentication** and copy the command for your coding agent):

```bash
pnpm nocobase plugin register feishu    # Feishu / Lark
pnpm nocobase plugin register dingtalk  # DingTalk
pnpm nocobase plugin register wecom     # WeCom
```

2. Restart the app.
3. Go back to **System settings › Authentication**, click **`+`**, and choose the platform. Enter the credentials and register the callback URL as the page explains. Once **Test connection** passes, click **Add and turn on**. It takes effect immediately.

![Setting up Feishu / Lark in System settings › Authentication: 1 connection test and on/off toggle, 2 callback URL, 3 platform and app credentials, 4 automatic sign-in inside the client](https://static-docs.nocobase.com/v3/manual/foundation/authentication-im-platform-20261229-en.webp)

### Permissions to request on each platform

**Feishu / Lark**

Open your app in the Feishu / Lark developer console, go to **Permissions & Scopes**, and enable the user and app permissions separately (the two types are independent). After any change, publish a new version and set who can use the app:

| Permission | Scope | Required | Purpose |
| --- | --- | --- | --- |
| Read the user's email address | `contact:user.email:readonly` | Yes | User permission; saves the real email address at sign-in |
| Read the user ID | `contact:user.employee_id:readonly` | When the user identifier is `user_id` | User permission; reads `user_id` |
| Send messages as the app | `im:message:send_as_bot` | For direct message notifications | App permission; the bot feature must also be on |
| Look up user IDs by phone number or email | `contact:user.id:readonly` | Optional | App permission; finds members who have not linked an account by phone number when sending notifications |

**DingTalk**

Open your app in the DingTalk developer console and enable these permissions on its permissions page. Also set the contacts scope and who can see the app, and publish a version after any change:

| Permission | Scope | Required | Purpose |
| --- | --- | --- | --- |
| Read personal contact information | `Contact.User.Read` | Yes | Gets the name, picture, and email address for browser sign-in |
| Read member information | `qyapi_get_member` | For micro app sign-in or notifications | Gets member details in the micro app and sends notifications to linked accounts |
| Personal information such as email | `fieldEmail` | Optional | Gets a new user's real email address for micro app sign-in |
| Look up members by phone number | `qyapi_get_member_by_mobile` | Optional | Finds members who have not linked an account by phone number when sending work notifications |
| Employee phone numbers | `fieldMobile` | Optional | Used with the permission above to match by phone number |

**WeCom**

In the WeCom admin console, open your custom app under **App Management › Apps** and complete these settings:

| Setting / permission | Required | Purpose |
| --- | --- | --- |
| Visible range | Yes | Limits which members and departments can sign in and receive app messages |
| Trusted IP addresses | Yes | Allows the outbound IP of your server (or proxy); without it, WeCom returns error `60020` |
| Sensitive fields (email, business email, picture) | Optional | Saves the real email address and picture after the member agrees when signing in inside the client |
| Permission to query contacts | Optional | Finds members who have not linked an account by verified phone number or email when sending notifications |

### General rules

- **Multiple apps and automatic sign-in**: You can add several authenticators for the same platform, but only one per platform can sign people in automatically inside the client.
- **New users and account linking**: Under **New users**, choose **Create a user** (default; DingTalk also needs a **CorpId**, so that only members of your organization can sign in) or **Only linked users may sign in**. Accounts are never merged by email address: existing members should sign in another way first, then link the account in **Account & security**. Changing an authenticator's name or core identity fields disconnects existing links.
- **Reuse credentials for notifications**: Once an authenticator is set up, you can add a Feishu direct message, DingTalk work notification, or WeCom message channel in [Notifications](notifications.md). It uses the authenticator's credentials, so you do not enter the secret again.

## Passkeys

Sign in with a fingerprint, your face, or a hardware security key instead of a password. Passkeys are off by default, so enable the plugin first:

1. Run this in the app directory:

```bash
pnpm nocobase plugin register auth-passkey
```

2. Restart the app.
3. In **System settings › Authentication**, click **`+`**, add **Passkey**, and turn it on.

![Setting up passkeys in System settings › Authentication: 1 passkey authenticator, 2 on/off toggle, 3 name shown by the browser](https://static-docs.nocobase.com/v3/manual/foundation/authentication-passkey-20261229-en.webp)

- Browsers support passkeys only over HTTPS or on `localhost` (not on IP addresses). Signing in with a passkey does not ask for a two-factor code.
- Once passkeys are on, members add, rename, or delete their own in **Personal settings › Account & security**. At least one other sign-in method must stay available; passkeys cannot be the only one.

The sign-in page shows every method that is on (with three or more third-party and passkey options, only their icons are shown):

![Sign-in page: 1 account and password form, 2 Feishu, DingTalk, and WeCom buttons, 3 passkey sign-in](https://static-docs.nocobase.com/v3/manual/foundation/authentication-login-20261229-en.webp)

## Session and security policies

Manage sessions and sign-in protection in **System settings › Authentication › Sessions & security**:

- **Sessions**: Adjust **Stay signed in for**, **Refresh interval**, **Stored in** (database or cache only), and **Cookie cache**.
- **Sign-in rate limit**: Turn request limiting on or off, and set the **Time window** and **Requests per window**.
- **Keys, cookies, and accounts that cannot sign in**: Check the status of signing keys, cookie security, and whether third-party tokens are encrypted, along with the number of **Disabled users** and **Service accounts**.
- **Re-authentication for sensitive actions**: With the verification plugin enabled, members can be asked to confirm their identity again before high-risk actions such as exporting sensitive data or disabling key accounts.

## Personal security and signed-in devices

Members manage their own security in **Personal settings › Account & security** (`/main/me/security`):

- **Profile and password**: Change the display name and password, with the option to sign out of other devices at the same time.
- **Linked accounts**: See which enterprise SSO, Feishu / DingTalk / WeCom, and social accounts are available, and link or unlink them (the only way to sign in cannot be unlinked).
- **Two-factor authentication and passkeys**: Shown once an admin turns on the authenticator. Members scan a QR code to set up an authenticator app and save or regenerate backup codes, or click **Add passkey** and follow the prompt for a fingerprint, face, screen lock, or security key.
- **Signed-in devices**: See every active browser and command line session, sign out of one, or use **Sign out of all other devices**.

![Personal settings › Account & security: 1 third-party account linking, 2 two-factor authentication, 3 passkey management, 4 signed-in devices](https://static-docs.nocobase.com/v3/manual/foundation/authentication-security-20261229-en.webp)

## Admin permissions

In [Roles & permissions](roles-and-permissions.md), access to the authentication page is separate from the **View** and **Configure** (sensitive) permissions for its settings. Both work only in a signed-in browser session; API keys are rejected.

## Ask your coding agent to set up authentication

```prompt
Enable the preinstalled Feishu and passkey plugins, then tell me what to set up next in the admin pages.
```

```prompt
Connect our company's Active Directory for sign-in, map the Sales-East group to the sales representative role, and keep password sign-in as a fallback.
```

## Related docs

- Manage member accounts, send invitations, and revoke sessions as an admin: [Users](users.md)
- Set up email delivery and Feishu, DingTalk, and WeCom notification channels: [Notifications](notifications.md)
- Issue credentials for scripts and integrations: [API keys](api-keys.md)
- Authentication configuration and extension guide for developers: [Develop › Authentication](../../develop/app/server/authentication.md)
