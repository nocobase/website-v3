---
title: Users
metaDescription: Manage user accounts, invitations, role assignments, password resets, account deactivation, and active session revocation using NocoBase 3's built-in Users foundation.
---

The **Users** foundation is provided by the default-enabled `@nocobase/app-plugin-users` plugin. It manages member accounts, onboarding invitations, role assignments, and session revocation. Sign-in methods and session mechanics are handled by [Authentication](authentication.md), while page access, actions, and row-level data visibility are governed by [Roles & permissions](roles-and-permissions.md).

- **Administration surface**: **System settings › Accounts & permissions › Users** (`/settings/users`)
- **Invitee entry page**: public acceptance route `/invite/:token` (supports both new-account registration and existing-account acceptance)

## User directory and onboarding

Under **System settings › Accounts & permissions › Users**, administrators can search members by name, username, or email, filter by account status (`Enabled` / `Disabled`) and assigned roles, and sort by name, email, or creation date:

![Viewing team members, account status, assigned roles, and the Invite users and New user actions in System settings › Accounts & permissions › Users](/assets/manual/foundation/users-list.png)

Two onboarding options appear in the top-right corner:

- **New user**: create an account directly with name, username, email, initial password, and allowed roles—ideal for internal provisioning or role-testing accounts.
- **Invite users**: invite one or more email addresses with pre-assigned roles. When a system mail sender is configured, invitation emails are delivered automatically; even if email delivery is not configured or fails, the invitation record is still created and authorized administrators can copy the returned `inviteUrl` to share directly. Regenerating a link immediately invalidates the previous link.

> [!TIP] Invitations do not require the Mail integration plugin
> System invitation emails use [Notifications](notifications.md) and the global mail sender configuration—you do not need to enable the two-way [Mail](mail.md) plugin.

## Editing profiles and assigning roles

Select a member row or its row menu to open the **Edit user** drawer, where you can update profile details and assign business roles (for example, assigning `Support agent` to `Maya Lin`):

![Editing Maya Lin's profile and assigning the Support agent role in the Edit user drawer](/assets/manual/foundation/users-edit.png)

- **Atomic save**: updating profile details and role assignments in the same drawer is validated and committed in a single server transaction, preventing partial updates.
- **Role-scope enforcement**: the role selector only offers roles the administrator is authorized to assign; creating a user with roles requires both `create` and `assignRole` permissions.
- **Explicit role assignment**: new business roles are assigned explicitly to intended members rather than implicitly widening access for every signed-in user.

## Reset password, revoke sessions, disable, and delete

The row action menu provides four distinct account controls:

| Action | Effect | When to use |
| --- | --- | --- |
| **Reset password** | Sets a new password directly when self-service email recovery is disabled | Help a locked-out member regain access |
| **Revoke sessions** | Immediately signs the member out of all browsers and Application CLI devices while allowing future sign-in | Respond to a lost laptop or suspected token leak |
| **Disable** | Blocks future sign-ins and invalidates the member's personal [API keys](api-keys.md); reversible at any time | Offboarding, temporary suspension, or contractor pause |
| **Delete** | Requires explicit confirmation; preserves disabled identity history so audit ownership stays intact and the original email/username remain reserved | Permanently retire an account (guarded against self-deletion or removing the last critical role holder) |

## Initial administrator and personal preferences

- **Initial administrator**: when initializing an empty database, the app creates the first administrator from `users.initialAdmin` in `config.yml` (or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD`). Editing the config later does not overwrite an existing admin's password—always change the default password before exposing the app to production.
- **Personal preferences**: language, theme, and other per-user UI preferences saved under **Personal settings › Preferences** are stored by the Users foundation and can also be reused by business modules.

## Working with Agents

When asking a local Agent to build features involving people (such as ticket assignees or approvers) or customize the user directory, it follows the `nocobase-app-plugin-users` Skill automatically:

- **People pickers in business forms**: ask the Agent to reuse the built-in user scope picker and candidate resolution service (for example, limiting ticket assignees to `Support agent` and `Support lead` members) instead of building a separate staff table.
- **Sample accounts for acceptance testing**: ask the Agent to seed realistic role accounts through `userManagementServiceToken` so you can sign in as each role to verify UI and data isolation.
- **Customizing the Users page**: if you need custom columns or fields in the Users drawer, have the Agent inspect `pnpm nocobase plugin eject users --list` and eject the target unit into your Git-tracked source rather than editing `node_modules`.

## Related guides

- Configure page access, business operations, and row-level scopes: [Roles & permissions](roles-and-permissions.md)
- Manage sign-in methods, self-registration, and signed-in devices: [Authentication](authentication.md)
- Developer contracts and API reference: [Develop › Users](../../core/using-plugins/authentication/users.md)
