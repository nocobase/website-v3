---
title: "User management"
description: "Integrate user administration, invitations, role assignments and preferences."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-users` provides account administration, invitations and personal preferences. [Authentication](sign-in.md) owns identities, passwords and sessions; [Permission management](../authorization/permissions.md) and the application define roles and permitted operations.

The plugin includes **System settings › Accounts & permissions › Users** (`/settings/users`, with **New user**, the **Edit user** drawer, **Invite users** and a pending invitations list) and the public invitation acceptance page `/invite/:token`. To customize, take over pages or APIs with `eject`, or build your own UI on `UsersClient`.

## Scenarios and examples

### Example: invite a member

1. In **System settings › Accounts & permissions › Users**, click **Invite users** and enter an email and assignable roles.
2. Check each invitation result. An authorized inviter can copy the returned `inviteUrl`.
3. New users enter their name and password; existing users sign in with the invited email before accepting.
4. Verify the resulting roles and business access as that user.

Invitation emails use the application mailers, chosen at each invitation in this order: `users.invitations.mailer` → legacy `emailChannel` → `mailers.default` → implicit `system-email`. Sending them requires an HTTP/HTTPS `app.publicOrigin`. `users.invitations.mailer` can change at runtime: choose it under **Invitation emails** in **System settings › Accounts & permissions › Authentication › Registration**, or set `invitationMailer` through `PATCH /api/authentication/settings`. A delivery failure does not mean the invitation failed; check the response before sharing its link directly. Renewing an invitation invalidates its old link. System invitation emails use the application mailers and are independent of the [Mailboxes](../notifications/mail.md) foundation.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Turn on user management and member invitations in this app, reusing the built-in user management page. Limit assignable roles to what the business allows, and show the invitation result for each email address.
```

**Done when**: An invitee joins with the intended roles, while ordinary members cannot call management APIs.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| client/plugins.ts and server/plugins.ts | Register the Users plugin and reuse the built-in `/settings/users` and `/invite/:token` | Administrators manage members and invitations in System settings; invitees join through the invitation page |
| Server role-scope configuration | Integrate business role scopes and management authorization | Assignable roles reflect server rules |
| Optional customization (eject or UsersClient) | Eject the relevant units or call `UsersClient` to customize columns, forms or APIs | Extend pages and behavior while keeping authorization checks |

### Integration and entry points

Register the Client and Server plugins after Authentication and Authorization, and apply application migrations. See [Manage plugins](../../developing-apps/manage-plugins.md) for shared procedures.

The plugin registers **System settings › Accounts & permissions › Users** (`/settings/users`) and the invitation acceptance page `/invite/:token`. Page and API paths are relative to the application mount (at `/main`: `/main/settings/users` and `/main/invite/:token`). To customize pages or APIs, run `pnpm nocobase plugin eject users --list` to eject the relevant units, or build a custom UI with `UsersClient` from `@nocobase/app-plugin-users/client/user-client`; `inviteComponentLoader` can also replace the invitation acceptance page.

### Manage accounts

| Task | Available capability |
| --- | --- |
| Find users | Paginated search by name, username, email, status and role |
| Edit accounts | Create, edit, enable and disable accounts |
| Manage access | Assign roles, reset passwords and revoke sessions |
| Invite people | Create, resend, revoke and accept invitations |
| Save preferences | Store application-defined values such as theme and language |

Management APIs live at `/api/users`. Page access is `pageAccess('settings.users')`, and operations are bound to the `users` resource with ten actions: `view`, `invite`, `create`, `edit`, `delete`, `disable`, `enable`, `assignRole`, `resetPassword` and `revokeSessions` (the old name `assign-role` remains only as a compatibility alias). Creating a user with roles requires both `create` and `assignRole`; creating or resending invitations with roles requires `assignRole` across the whole directory. Delegated administrators can only assign or remove application roles they hold themselves, cannot change their own roles, and cannot manage unrestricted accounts or service accounts.

Read assignable role options through `UsersClient`. Server integrations use `userManagementServiceToken` and `userRoleScopeRegistryToken` from `/server/tokens`; the latter connects application-specific role scopes.

## AI development constraints and verification

### Plugin-specific development constraints

- Build role choices from assignable options; keep server checks for `create` and `assignRole`. Hiding options is insufficient.
- Keep per-address invitation outcomes and distinguish creation from email failure before retrying.
- Verify new and existing invitees, invalidated old links and disabled-account sessions. Deletion is not erasure of historical identity.

### Preferences and boundaries

`useUserPreference(key, { defaultValue })` from `/client/preferences` stores values such as `theme.mode`; the application implements their behavior.

Disabling, revoking sessions and deleting are distinct operations. Deletion needs explicit confirmation, retains a disabled identity for historical attribution, and keeps the email and username reserved. Application role scopes handle business cleanup. Verify denied management operations as an ordinary user, invitation acceptance and session behavior after disabling or revocation.

Related: [Authentication](sign-in.md), [API keys](api-keys.md), [Permission management](../authorization/permissions.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-users).
