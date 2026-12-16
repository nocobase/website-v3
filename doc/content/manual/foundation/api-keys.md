---
title: API keys
metaDescription: Issue least-privilege personal API keys and long-lived system keys, review member keys, rotate or revoke secrets, and enforce lifetime and inactivity policies in NocoBase 3.
---

The **API keys** foundation is provided by the default-enabled `@nocobase/app-plugin-api-keys` plugin. It enables non-interactive callers—CI/CD pipelines, cron scripts, BI sync jobs, external integrations, and headless [Application CLI](../agent/app-cli.md) sessions—to authenticate using the `x-api-key` header.

- **Member personal keys**: **Personal settings › Integrations › API keys** (`/me/api-keys`)
- **System keys & governance**: **System settings › Accounts & permissions › API keys** (`/settings/api-keys`)

## Personal keys vs. system keys

NocoBase 3 separates personal keys from system keys so production integrations never break when an employee leaves, and teams never share personal credentials:

| Dimension | Personal keys | System keys |
| --- | --- | --- |
| **Where managed** | Personal settings › Integrations › API keys (`/me/api-keys`) | System settings › Accounts & permissions › API keys (`/settings/api-keys`) |
| **Effective authority** | Acts as the member: **member's current permissions ∩ key's selected scopes** | Standalone integration identity governed strictly by its own selected permissions—**never acts as the owner** |
| **When a person leaves** | Automatically stops working if the member is disabled or deleted, and shrinks if their roles narrow | Has an **Owner** for expiry reminders and notices; **keeps running even if the owner leaves or is disabled** |
| **Best suited for** | Personal scripts, scoped [Application CLI](../agent/app-cli.md) access for external Agents, temporary debugging | BI reporting syncs, ERP/CRM integrations, shared CI/CD and production automation |

## Personal keys: least-privilege credentials for members

Under **Personal settings › Integrations › API keys**, click **New key** to name the key, pick an expiry, and choose the exact operations it may invoke (using the **Read only** preset or per-module checkboxes and record scopes):

![Viewing a scoped personal API key with its masked prefix, expiry countdown, and Rotate and Revoke controls under Personal settings › Integrations › API keys](/assets/manual/foundation/api-keys-personal.png)

Key security rules to keep in mind:

- **Plaintext secret shown once**: the full secret is displayed only immediately after creation or rotation—store it in a secret manager or CI environment variable. Afterward, the UI displays only a masked prefix (such as `FnLKSA…`).
- **Immutable permissions & strict intersection**: a personal key's chosen permissions cannot be broadened after creation, never exceed the owner's live role permissions, and cannot invoke `humanOnly` actions.
- **Rotate or revoke anytime**: **Rotate** generates a fresh secret and invalidates the old value immediately while keeping the key's scope; **Revoke** permanently terminates the key.
- **Keys cannot manage keys**: creating, rotating, or revoking API keys always requires an interactive browser sign-in session.

## System keys: durable credentials for integrations

Administrators create integration keys under **System settings › Accounts & permissions › API keys** via **New system key**:

![Managing a read-only system API key for external integrations under System settings › Accounts & permissions › API keys, showing its owner, masked prefix, permission summary, status, and remaining lifetime](/assets/manual/foundation/api-keys-system.png)

System keys provide dedicated operational controls:

- **Owner contact**: receives expiry warnings and lifecycle notifications without tying the key's permissions or uptime to that person's account.
- **Granular operations & settings scopes**: pick exact business operations (for example, granting only `Support tickets › View` to a BI sync key) or system settings permissions, with `Sensitive` actions clearly flagged.
- **Lifecycle & auditability**: enable/disable keys without deleting them, rotate secrets while keeping the same identity and permissions, inspect event history, and diagnose effective access directly in [Roles & permissions › Permission check](roles-and-permissions.md#permission-check-and-configuration-health).

## Reviewing member keys and setting key rules

From the `…` menu in the top-right corner of **System settings › API keys**, administrators access two governance views:

### 1. Review member keys

Lists every personal key issued by members across the app, with quick filters for **All**, **Same as member**, and **Unused for 90 days**. Administrators can audit ownership, permission scope summaries, and last-used timestamps (never the plaintext secret) and immediately revoke overly broad or stale keys.

### 2. Key rules

Sets organization-wide policies for all newly created or rotated keys (existing keys keep their current expiry until rotated):

![Configuring organization-wide API key rules under System settings › API keys › Key rules, including scoped-key enforcement, maximum and default lifetimes, and automatic disablement for unused keys](/assets/manual/foundation/api-keys-rules.png)

- **Personal key permissions**: **Allow members to create keys with all their permissions** is off by default, requiring members to pick explicit scopes for every new key.
- **Longest & default personal key lifetime**: cap maximum validity (`30 / 90 / 180 / 365 days / No limit`) and set the default selection (`90 days` by default).
- **Disable keys unused for**: automatically disable personal and system keys left unused for `30 / 60 / 90 / 180 days`, notifying the owner one week beforehand.

## Usage examples

Pass the key in the `x-api-key` header (adjust the base path to match your deployment):

```bash
# Call a permission-checked business API directly
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/main/api/support-tickets

# Run Application CLI commands in headless CI
export NOCOBASE_APP_SERVER=https://your-app.example.com/main
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app support-tickets list --json
```

## Working with Agents

When asking a local Agent to add new business APIs intended for external scripts or system integrations, specify that those endpoints should allow scoped API keys under the module's row-level policies while keeping high-risk operations `humanOnly`. The Agent follows `nocobase-app-plugin-api-keys` and `nocobase-app-plugin-authorization` so the new business operations automatically appear in both the personal and system key selectors.

## Related guides

- Configure action permissions, row-level scopes, and diagnose API key access: [Roles & permissions](roles-and-permissions.md)
- Use scoped API keys with headless terminal automation: [Application CLI](../agent/app-cli.md)
- Developer setup and scoped-key route rules: [Develop › API keys](../../core/using-plugins/authentication/api-keys.md)
