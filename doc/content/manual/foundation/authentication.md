---
title: Authentication
metaDescription: Learn about the Authentication foundation in NocoBase 3. Review sign-in methods and adjust registration, password recovery, session, and security policies online in System settings, and change passwords and manage signed-in devices and linked accounts in Personal settings.
---

The **Authentication** foundation confirms who is making each request and manages how members sign in, self-registration, password recovery, and session security. It is provided by the default-enabled `@nocobase/app-plugin-authentication` plugin, built on Better Auth.

- **Administration surface**: **System settings › Accounts & permissions › Authentication** (`/settings/authentication`)
- **Member self-service**: **Personal settings › Account › Account & security** (`/me/security`)

## System settings

Under **System settings › Accounts & permissions › Authentication**, administrators can review sign-in methods and change settings directly on the **Registration**, **Password & recovery**, and **Sessions & security** tabs. Submit changes with **Save** in the save bar at the bottom; items set by environment variables or code, or locked by the deployment, are read-only and show where they come from. When something needs attention, a banner at the top of the page shows it; click **View** to go to the setting.

### Sign-in methods

The **Sign-in methods** tab lists every sign-in method in a table with its status (**On**, **Incomplete**, or **Not configured**), where its configuration comes from, and its actions.

![Viewing each sign-in method's status, setup guides, and the entries the sign-in page will show on the Sign-in methods tab under System settings › Accounts & permissions › Authentication](https://static-docs.nocobase.com/authentication-methods.webp)

- **On by default**: **Password** (email or username and a password), **Command line sign-in** (the [Application CLI](../agent/app-cli.md) signs in through approval at `/device` in the browser), and **API keys** (see [API keys](api-keys.md)).
- **Added when needed**: **Single sign-on (OIDC)**, **Social accounts**, **Two-factor authentication**, and **Passkeys** require changing code or configuration and redeploying (**Two-factor authentication** and **Passkeys** also need a database migration). When settings are missing, the row shows **Incomplete** and names what is missing. Click **How to enable** or **Add a provider** to open a guide that generates a prompt from your choices for a development Agent.
- **What the sign-in page shows**: the card below the table sums up the entries the sign-in page actually shows, including **Email or username and password**, **No account? Register**, **Forgot password**, and third-party sign-in buttons.

![The sign-in page showing password sign-in, Forgot password?, and Sign up, matching the What the sign-in page shows card on the Sign-in methods tab](https://static-docs.nocobase.com/authentication-sign-in-page.webp)

### Registration

![Configuring the self-registration switches, email verification, and the mailer for user invitations on the Registration tab under System settings › Accounts & permissions › Authentication](https://static-docs.nocobase.com/authentication-registration.webp)

- **Self-registration**: turn **People can register themselves**, **Signed in right after registering**, and **Email verification** on or off.
- **Invitations**: on the **Invitation links** row, click **Invite in Users** to send invitations; under **Invitation emails**, choose the mailer.

Verification, invitation, and password reset emails are all sent through the email channels configured in [Notifications](notifications.md). If none is configured, the page points you to **Add an email channel in Notifications**.

### Password & recovery

![Adjusting password length rules and configuring email password recovery and its mailer on the Password & recovery tab under System settings › Accounts & permissions › Authentication](https://static-docs.nocobase.com/authentication-password.webp)

- **Password rules**: set the **Minimum length** and **Maximum length** of passwords, and view the read-only **Username** format rule.
- **Forgot password (recovery by email)**: turn on **Recover by email** and choose a **Mailer**; members can then click **Forgot password?** on the sign-in page to reset their password by email.

### Sessions & security

![Configuring sessions and the sign-in rate limit, and viewing keys, cookies, and the number of accounts that cannot sign in, on the Sessions & security tab under System settings › Accounts & permissions › Authentication](https://static-docs.nocobase.com/authentication-session.webp)

- **Sessions**: adjust **Stay signed in for**, **Refresh interval**, **Stored in** (**Database** or **Cache only**), and **Cookie cache**.
- **Sign-in rate limit**: turn **Limit requests** on or off, and set the **Time window** and **Requests per window**.
- **Keys and cookies**: shows the current **Signing keys**, **Cookie** attributes, and whether **Third-party tokens** are encrypted, read-only.
- **Accounts that cannot sign in**: shows the actual number of **Disabled users** and **Service accounts**, or **None**; click the number of disabled users to see them filtered in the [Users](users.md) list.

## Personal settings

Members can open **Personal settings › Account › Account & security** (`/me/security`) to view their sign-in details, change their password, and manage signed-in devices and linked accounts:

![Viewing sign-in details, changing the password, and managing signed-in devices under Personal settings › Account › Account & security](https://static-docs.nocobase.com/authentication-account-security.webp)

- **Sign-in details**: the **Username** and **Email** of the current account.
- **Password**: click **Change password** to update your password, optionally selecting **Sign out of other devices**.
- **Signed-in devices**: the active browser and command-line sessions. Click **Sign out** to sign out one device, or **Sign out of all other devices** to end the rest.
- **Linked accounts**: once the app has single sign-on or social sign-in, **Link** or **Unlink** the corresponding accounts here.

## Permissions and security boundaries

In [Roles & permissions](roles-and-permissions.md), authentication administration maps to the **Authentication** (`authentication.settings`) resource on the **System settings** tab, and access to the page is controlled separately:

| Permission | Action | Description |
| --- | --- | --- |
| **Authentication** (page access) | Open the page | Lets members open the **System settings › Accounts & permissions › Authentication** page |
| **Authentication** (`authentication.settings`) | **Read** | View the sign-in methods, registration, password & recovery, and sessions & security settings (browser sessions only) |
| **Authentication** (`authentication.settings`) | **Configure** | Change the registration, password & recovery, and sessions & security settings (sensitive action, browser sessions only) |

**Authentication** confirms who is making a request; what a signed-in member can do with pages, actions, and rows is controlled by [Roles & permissions](roles-and-permissions.md), and member accounts are created, invited, disabled, and have their passwords reset in [Users](users.md).

## Working with Agents

When you need single sign-on, social accounts, two-factor authentication, or passkeys, describe what you want to your local Agent:

```prompt
Add Feishu single sign-on to this app. Only members already invited in Users should be able to link their Feishu account and use it; don't create new accounts automatically. Add a Feishu sign-in button to the sign-in page.
```

- **Set up a sign-in method from the guide**: you can also click **How to enable** or **Add a provider** on the **Sign-in methods** tab, choose the provider and the first sign-in policy, and copy the pre-filled prompt for a development Agent, which follows the `nocobase-app-plugin-authentication` Skill to set it up.
- **Customize built-in pages**: when you need to adjust the authentication settings page or the Account & security page, have the Agent eject and take over the page unit with `pnpm nocobase plugin eject authentication --list`.

## Related guides

- Manage member accounts, send invitations, and revoke sessions as an administrator: [Users](users.md)
- Configure the email channels the system sends mail through: [Notifications](notifications.md)
- Configure page, business operation, and row-level data permissions: [Roles & permissions](roles-and-permissions.md)
- Issue scoped credentials for scripts and external systems: [API keys](api-keys.md)
- Authentication configuration and extension guide for source developers: [Develop › Authentication](../../core/using-plugins/authentication/sign-in.md)
