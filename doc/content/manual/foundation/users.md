---
title: Users
metaDescription: Manage member accounts, send invitations, assign roles, reset passwords, revoke active sessions, and disable accounts under System settings › Users.
---

**Users** manages member account lifecycles, invitations, role assignments, and session controls. Sign-in methods and session policies live in [Authentication](authentication.md), while page and data permissions are controlled in [Roles & permissions](roles-and-permissions.md).

- **Admin entry**: **System settings › Users** (`/main/settings/users`)
- **Invitation acceptance**: `/invite/:token` (supports both new sign-ups and existing accounts)

## Add members and assign roles

![System settings › Users listing member accounts, status, assigned roles, and New user / Invite actions](https://static-docs.nocobase.com/v3/manual/foundation/users-list-v2.webp)

Two ways to add members:

- **New user**: Create an account directly with name, username, email, initial password, and roles—ideal for initial setup or test accounts.
- **Invite users**: Generate invitations in bulk by email with assigned roles. When an email channel is configured, invitation emails go out automatically; otherwise the invitation is still created and authorized admins can copy the invite link directly (regenerating invalidates the previous link).

> [!TIP] Invitations do not require Mail
> Invitation emails use the system mailer configured in [Notifications](notifications.md); you do not need to enable the two-way [Mail](mail.md) plugin.

Profile updates and role assignments save atomically in one transaction, and admins can only assign roles within their authorized scope. New business roles are never attached automatically to all signed-in users.

## Account actions compared

| Action | Effect | When to use |
| --- | --- | --- |
| **Reset password** | Sets a new password directly | Member forgot their password and email reset is off |
| **Revoke sessions** | Signs the user out of all browsers and CLI devices immediately; they can sign in again | Suspected lost device or leaked token |
| **Disable** | Blocks sign-in and invalidates personal [API keys](api-keys.md); reversible anytime | Offboarding, contractor pause, or temporary freeze |
| **Delete** | Requires explicit confirmation; preserves historical record ownership and keeps email/username reserved (blocks deleting yourself or the last root admin) | Permanent account removal |

On first boot with an empty database, NocoBase creates the initial administrator from `users.initialAdmin` in `config.yml`; change the default password before going live.

## Ask your Coding Agent to reuse Users in business modules

```prompt
Add an "Assignee" field to support tickets that reuses system users and lists only active members in the Support agent and Support lead roles. Also add two sample accounts in those roles for acceptance testing.
```

To add extra columns such as Employee ID or hire date to the Users screen, ask your coding agent to eject only the Users UI unit so other built-in modules keep upgrading normally.

## Related docs

- Manage departments, titles, and reporting lines: [Organization](organization.md)
- Sync accounts and departments from LDAP / Active Directory: [User sync](user-sync.md)
- Configure page, action, and row-level permissions: [Roles & permissions](roles-and-permissions.md)
- Configure sign-in methods, self-registration, and device management: [Authentication](authentication.md)
- Developer reference: [Develop › Authentication](../../develop/app/server/authentication.md)
