---
title: Security & permissions
metaDescription: "Harden NocoBase Multi-tenant Platform console access and govern provider teams: configure 2FA, password rules, lockouts, idle timeouts, and IP allowlists, assign five preset roles with tenant-scope isolation, and audit 180-day logs."
minimumEdition: enterprise
---

System administrators harden console access through **Login & security** policies and enforce least-privilege team operations through **Accounts**, **Roles & permissions**, and **Logs**.

## Login and security policies

Open **System settings › Login & security** to configure unified account and session safeguards for the platform console (changes apply immediately to subsequent requests):

![Multi-tenant Platform System settings › Login & security showing 2FA status, password rules and expiry, lockout and idle session timeout, and IP allowlist](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

### Two-factor authentication and password rules

- **Two-factor authentication (TOTP)**: Team members enable TOTP in their personal settings; administrators can reset 2FA under **Accounts** if a member loses their device.
- **Password complexity & expiry**: Set minimum length and required character classes (uppercase, lowercase, digits, symbols). Setting an **expiry period** (days) forces users to change expired passwords on sign-in (`0` disables expiry).

### Lockout, idle timeout, and IP allowlist

- **Failed login lockout**: By default, **5 consecutive failed attempts** lock an account for **30 minutes** (tracked per account across username and email logins; administrators can unlock early under **Accounts**).
- **Idle session timeout**: Configure idle hours to automatically sign out inactive sessions across open browser tabs.
- **Console IP allowlist**: Leave empty for unrestricted access, or enter comma-separated IPv4/IPv6 addresses or CIDR blocks to restrict console logins to approved networks. Always include your current network address before saving to avoid locking yourself out.

## Team accounts and preset roles

Both provider staff and customer tenant admin accounts are managed under **Accounts**:

- Supports CSV bulk import and **temporary account expiry dates** (automatically disabled on expiry).
- Disabling a departing employee's account immediately revokes console access and SSO sign-in across all tenants.
- **Do not assign platform roles** to customer tenant admins—platform roles govern provider console access only and are not needed for signing in to a tenant.

Under **Roles & permissions**, five preset roles cover common provider teams and can be assigned directly or cloned and customized:

| Preset role | Typical team | Core permissions |
| --- | --- | --- |
| **Operations** | Customer success, sales ops | Provision tenants, adjust portals and user quotas, renew licenses, manage tenant admins |
| **Release** | Product / release managers | Upload and promote app versions, manage portal catalog and bundles, run tenant upgrades and rollbacks |
| **SRE** | Infrastructure & ops engineers | Manage deployment nodes and instances, handle alerts and approvals, run platform and tenant backups/restores |
| **Support** | Customer support | View assigned tenant details and run audited read-only troubleshooting |
| **Vendor support** | Temporary external specialists | Temporary read-only troubleshooting (pair with an account expiry date) |

## Tenant-scope access and per-user audit

Beyond feature and action permissions, every platform role can restrict **which tenants it can operate on**:

- **All tenants**: Access all customers (required to create new tenants).
- **Specific applications**: Manage tenants belonging only to selected product lines.
- **Specific tenants**: Manage only explicitly assigned customer accounts.

When a member holds multiple roles, open **Roles & permissions › Check user permissions** to inspect their combined effective actions and accessible tenant list.

## Login and operation audit logs

Under **Logs**, the platform retains **180 days** of console login history and critical operational events by default, including:

- Console sign-in successes, failures, lockouts, and sign-outs;
- Tenant provisioning, license edits, renewals (with contract numbers), disabling, deletion, and restoration;
- Version uploads, releases, tenant upgrades, retries, and rollbacks;
- Full entry and exit records for audited read-only troubleshooting;
- Node maintenance, instance start/stop/restart, backups/restores, and security policy changes.

Filter logs by time range, actor, action type, or tenant, and export records for compliance audits and billing reconciliation.

## Related docs

- Three-layer permission boundary: [Overview](overview.md#three-layer-permission-boundary)
- Prepare tenant admin accounts and run read-only support: [Tenant management](tenants.md)
- Configure branding and platform timezone: [Deployment & initial setup](deploy.md)
