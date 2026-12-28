---
title: Backups & alerts
metaDescription: "Protect data and reliability in the NocoBase Multi-tenant Platform: platform backups and offline restore, automated tenant backups with remote copy-back, database backup tools, external backup registration, and root-cause grouped alerts and silences."
minimumEdition: enterprise
---

Operators protect data durability and service health through **two-layer backups** and **root-cause grouped alerts**. All scheduled backups follow the **platform timezone** set under **System settings › Basic info**.

## Two-layer backups and recovery

Backups split into two non-overlapping layers: **platform backups** protect the control plane's tenant inventory, licenses, accounts, and settings (excluding version packages and customer business data); **tenant backups** protect each hosted tenant's database and uploaded files.

### Platform backups

- List allowed private backup disks under `platformBackup.disks` in `config.yml` (referencing `drive.disks`), then enable **Daily automatic platform backup** under **System settings › Backup** with an off-peak time, retention (`1–365` days), and disk; trigger **Back up now** or download archives anytime.
- **Interrupted backup detection**: Running backups emit a heartbeat every minute; if a crash interrupts a run for over 30 minutes, the platform marks it interrupted, releases the lock, and raises an alert so you can retry immediately.
- **Offline restore**: To restore the platform, stop all platform processes and follow the page's **Offline CLI restore** instructions to verify and restore before restarting.

### Tenant backups and backup tools

| Tenant type | Backup behavior | Operational notes |
| --- | --- | --- |
| **Platform-backed hosted tenants** (SQLite, PostgreSQL, KingbaseES, or MySQL on local or remote nodes) | Automated daily backup at `03:00` (30-day retention), plus automatic pre-upgrade and pre-restore backups and auto-restore on failed upgrades | Requires matching database CLI tools on the node (below); remote-node backups sync back to platform storage by default for download or offline recovery; customize schedule, retention (`1–365` days), **Back up now**, or **Restore** (takes a safety backup first) under **Backup & restore** |
| **Other external-database hosted tenants** (SQL Server, Oracle, Dameng, OceanBase, etc.) | Not backed up automatically by the platform, and failed upgrades do not auto-restore | Maintain backups externally on the database side and **record external backups** before upgrades |
| **Private deployment tenants** | Managed by the customer on their own servers | Not stored on the platform |

When a deployment node (local or remote) hosts PostgreSQL, KingbaseES, or MySQL tenants, install the matching CLI tools on the node (missing tools are flagged in the **Deployment nodes** table):
- **PostgreSQL / KingbaseES**: `pg_dump`, `pg_restore`, `psql`
- **MySQL**: `mysqldump`, `mysql`

### Record external backups

For hosted tenants using other external databases (such as SQL Server, Oracle, Dameng, or OceanBase), open **Backup & restore** after completing an external backup and click **Record external backup** with the timestamp and notes (logged in Activity log). Missing records since the last upgrade are flagged on the page and in pre-upgrade checks.

## Root-cause grouped alerts and silences

The platform inspects nodes, instances, resources, license sync, and backups every minute, surfacing issues under **Operations monitor › Alerts**. Related symptoms automatically group by **root cause**—a single offline node raises one grouped incident instead of sending dozens of duplicate tenant alerts:

![Operations monitor › Alerts showing root-cause grouped summaries and detailed alert list on the left, and recipients, escalation, default thresholds, and active silences on the right](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Core alert rules and default thresholds

| Category | Alert items | Default trigger |
| --- | --- | --- |
| **Tenants & instances** | Instance offline / Upgrade failed / License unsynced | Offline > 5 min / Immediate / Unsynced > 7 days |
| **Deployment nodes** | Control disconnected / Node unavailable / Resource limits | CPU > 85% (critical 95%), memory > 90% (critical 95%) for 5 min; disk > 85% or projected full within 14 days (critical 95%) |
| **Storage & backups** | Tenant DB too large / Low platform disk / Platform backup issue | Single tenant DB > 20 GB; platform free space < 15% (critical 5%); backup interrupted > 30 min or > 2 days without a successful backup |

- **Recipients, escalation, and silences**: Click **Edit** on the right to choose notification recipients (in-app + email), customize thresholds, and enable **escalation** (re-notifying an escalation owner when a critical alert goes unhandled past 30 minutes). Alongside automatic maintenance silences, create `1 / 4 / 24`-hour manual silences scoped to the platform, a node, or a single tenant. Customize alert wording under **System settings › Notifications**.
- **When alert inspection stops**: If the alert checker stops for over 5 minutes, a red warning banner appears on Overview and Operations monitor for admins; inspect platform logs and pair with external `/main/api/platformHealth` monitoring (see [Deployment & initial setup](deploy.md#two-health-endpoints-do-not-mix-them)).

## Related documentation

- Assign SRE and operator roles for backups, restores, and alert management: [Security & permissions](security-and-permissions.md)
- Configure external probes (`/main/api/platformHealth`) and platform upgrades: [Deployment & initial setup](deploy.md)
- Use node maintenance mode to silence alerts during host updates: [Deployment nodes](nodes.md)
