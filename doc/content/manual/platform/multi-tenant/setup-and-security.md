---
title: Deployment, configuration & team access
metaDescription: "First steps to launch the NocoBase Multi-tenant Platform: capacity planning and HTTPS origin, initial setup (License, white-label branding, timezone, URL sync), login security policies, and preset provider roles with tenant scopes."
minimumEdition: enterprise
---

Before onboarding your first customer, system administrators complete three foundational steps: **deploy the platform behind a stable HTTPS origin**, **initialize license, white-label branding, timezone, and login security**, and **assign team roles with clear tenant scopes**.

## Capacity planning and initial launch

Prepare a Linux server with Docker and Docker Compose, and settle two critical prerequisites first:

- **Lock in a stable HTTPS public origin**: Tenant SSO callbacks, routing, and license sync all depend on the platform's public address (such as `https://tenants.example.com`). Configure your [reverse proxy and HTTPS](../../operations/deployment/reverse-proxy.md) (preserving full paths, cookies, and WebSocket) before creating your first tenant.
- **Size memory by hosted tenant count**: Every hosted tenant runs as an isolated application instance. The platform reserves roughly **320 MB per tenant** when admitting new starts (sleeping tenants wake on traffic, so plan for total hosted tenants plus headroom for the platform, OS, and co-located databases). Size disk space for version packages, tenant files, and 30 days of default daily backups.

  | Hosted tenants | Estimated tenant memory reserve |
  | --- | --- |
  | 10 | ~3.2 GB |
  | 50 | ~16 GB |
  | 100 | ~32 GB |

Initialize configuration and start the platform via Docker Compose following your delivery package instructions—always back up the configuration master key alongside the database.

## Initial setup: branding, timezone, and license

Open **System settings** to configure **Basic info, Login & security, Notifications, Backup, AI & models, API keys, License, and More settings**:

![Multi-tenant Platform System settings › Basic info showing platform URL sync, white-label brand name/logo/color, support contact, and platform timezone](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings.webp)

Complete these four checks before onboarding customers:

1. **Activate your License Key** (**License** tab): Enter the delivered License Key and confirm it shows active.
2. **Configure white-label branding & support email** (**Basic info** tab): Set the platform's full name, short name, logo (image upload or short mark), and accent color—these carry through to the console, browser titles, and each tenant's "Sign in with platform account" screen. Entering a **support email** enables automatic license-expiry alerts.
3. **Set the platform timezone** (**Basic info** tab): License expiry dates, test-tenant lifespans, renewal reminders, daily briefings, and all scheduled backups follow the platform timezone. Set it to your business timezone (for example `Asia/Shanghai` or `America/New_York`) so overnight backups never run at peak business hours.
4. **One-click platform URL sync**: If the platform's public address ever changes, Basic info automatically detects tenants still referencing the old address and provides **Update all** to repair SSO callbacks in one click.

## Login and security policies

Open **System settings › Login & security** to enforce organization-wide security controls for the provider console (changes take effect immediately on subsequent requests):

![Multi-tenant Platform System settings › Login & security showing 2FA status, password rules and expiry, lockout and idle session timeout, and IP allowlist](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-security.webp)

- **Two-factor authentication (TOTP)**: Members enable 2FA in Personal settings; administrators can reset lost devices from Accounts.
- **Password rules & expiry**: Require minimum length and character classes (uppercase, lowercase, digits, symbols). Setting a **validity period (days)** forces users to update expired passwords before resuming work (`0` disables expiry).
- **Lockout & idle timeout**: Defaults to locking an account for **30 minutes** after **5 consecutive failed logins** (across both username and email sign-in; admins can unlock early). Setting an **idle timeout (hours)** revokes inactive sessions across all browser tabs.
- **Console IP allowlist**: Leave blank to allow all addresses, or enter comma-separated IPv4/IPv6 addresses or CIDR ranges (always include your own current address).

## Team accounts and roles

Manage provider staff under **Accounts** (supporting CSV bulk import and temporary account expiry dates; disabling an offboarded member immediately revokes access to both the platform and all tenants), and assign responsibilities under **Roles & permissions**.

Five preset roles match typical provider teams out of the box and can be assigned directly or cloned:

| Preset role | Typical owner | Core scope |
| --- | --- | --- |
| **Operations** | Customer success / sales ops | Provision tenants, adjust portals and user limits, renew licenses, and manage tenant admins |
| **Release** | Product / release manager | Upload and release app versions, curate portal bundles, and run tenant upgrades/rollbacks |
| **SRE / Ops** | Infrastructure engineer | Manage deployment nodes, alerts, approval queues, and backups/restores |
| **Support** | Customer support | Inspect assigned tenants and enter audited read-only troubleshooting sessions |
| **Vendor support** | Temporary external support | Time-limited read-only troubleshooting (pair with account expiry) |

- **Operational tenant scope**: Beyond menu and action grants, every role defines **which tenants it can operate on**—**All tenants** (required to create new tenants), **Specific applications** (one product line only), or **Specific tenants** (only a support engineer's assigned accounts). Use **Permissions by user** to verify any member's effective combined permissions.
- **180-day audit trail**: **Logs** retains 180 days of sign-in and operational history (provisioning, renewals, license edits, upgrades, and troubleshooting sessions) with filtering and export.
