---
title: Security & permissions
metaDescription: "Harden NocoBase Multi-tenant Platform console login security and govern provider teams with five preset roles, tenant-scope isolation, and 180-day audit logs."
minimumEdition: enterprise
---

System administrators enforce console-wide security under **System settings › Login & security** and manage provider team roles and audit trails under **Accounts**, **Roles & permissions**, and **Logs**.

## Login and security policies

Open **System settings › Login & security** to enforce organization-wide security controls for the provider console (changes take effect immediately on subsequent requests):

![Multi-tenant Platform System settings › Login & security showing 2FA status, password rules and expiry, lockout and idle session timeout, and IP allowlist](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

- **Two-factor authentication (TOTP)**: Members enable 2FA in Personal settings; administrators can reset lost devices from Accounts.
- **Password rules & expiry**: Require minimum length and character classes (uppercase, lowercase, digits, symbols). Setting a **validity period (days)** forces users to update expired passwords before resuming work (`0` disables expiry).
- **Lockout & idle timeout**: Defaults to locking an account for **30 minutes** after **5 consecutive failed logins** (across both username and email sign-in; admins can unlock early). Setting an **idle timeout (hours)** revokes inactive sessions across all browser tabs.
- **Console IP allowlist**: Leave blank to allow all addresses, or enter comma-separated IPv4/IPv6 addresses or CIDR ranges (always include your own current address).

## Team accounts and roles

Manage provider staff under **Accounts** (supporting CSV bulk import and temporary account expiry dates; disabling an offboarded member immediately revokes access to both the platform and all tenants; **leave platform roles empty** for customer tenant admin accounts), and assign responsibilities under **Roles & permissions**.

Five preset roles match typical provider teams and can be assigned directly or cloned:

| Preset role | Typical owner | Core scope |
| --- | --- | --- |
| **Operations** | Customer success / sales ops | Provision tenants, adjust portals and user limits, renew licenses, and manage tenant admins |
| **Release** | Product / release manager | Upload and release app versions, curate portal bundles, and run tenant upgrades/rollbacks |
| **SRE / Ops** | Infrastructure engineer | Manage deployment nodes, alerts, and backups/restores |
| **Support** | Customer support | Inspect assigned tenants and enter audited read-only troubleshooting sessions |
| **Vendor support** | Temporary external support | Time-limited read-only troubleshooting (pair with account expiry) |

- **Operational tenant scope**: Beyond menu and action grants, every role defines **which tenants it can operate on**—**All tenants** (required to create new tenants), **Specific applications** (one product line only), or **Specific tenants** (only a support engineer's assigned accounts). Use **Permissions by user** to verify any member's effective combined permissions.
- **180-day audit trail**: **Logs** retains 180 days of sign-in and operational history (provisioning, renewals, license edits, upgrades, and troubleshooting sessions) with filtering and export.

## Related documentation

- Return to the full multi-tenant architecture overview and 7-step guide map: [Multi-tenant](overview.md)
- Perform audited read-only troubleshooting and manage tenant lifecycles: [Tenant management](tenants.md)
- Manage backup schedules, restore drills, and grouped alert policies: [Backups & alerts](backups-and-alerts.md)
