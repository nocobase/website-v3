---
title: Backups & alerts
metaDescription: "Protect data and reliability in the NocoBase Multi-tenant Platform: configure platform backups and offline restore, manage local vs. remote tenant backups and database backup CLI tools, register external backups, and configure root-cause grouped alerts and silences."
minimumEdition: enterprise
---

Operators protect data durability and service health through **two-tier backups** and **root-cause grouped alerts**. All scheduled backups follow the **platform timezone** set under **System settings › Basic info** (switch away from UTC before production use so overnight jobs do not run during peak hours).

## Two-tier backups and restore

Backups are split into two independent tiers: **platform backups** cover tenant records, licenses, accounts, and platform settings (excluding release archives and tenant business data); **tenant backups** cover each hosted tenant's database and uploaded files.

### Platform backups and offline restore

1. In the platform's `config.yml`, list allowed private storage disks under `platformBackup.disks` (referencing names from `drive.disks`). Without this, no storage target appears in the UI.
2. Open **System settings › Backups**, enable **Daily automatic platform backup**, and set an off-peak time, retention (`1–365` days), and disk. You can trigger **Back up now** or download completed backups anytime.
3. **Interrupted backup detection**: Running backups emit a heartbeat every minute. If a crash or restart stalls a backup for over 30 minutes, the platform marks it interrupted, releases the lock, and raises an alert so you can re-run **Back up now**.
4. **Offline restore**: To restore platform data, stop the platform process first and follow the **Offline CLI restore** instructions on the backups page to verify and restore the backup before restarting.

### Local, remote, and self-hosted tenant backups

| Tenant type | Backup behavior | Operational notes |
| --- | --- | --- |
| **Local-node hosted** (SQLite / PostgreSQL / MySQL) | Daily automatic backup at `03:00` (30-day retention), plus automatic pre-upgrade and pre-restore backups and auto-restore on failed upgrades | Requires database CLI tools on the node; customize schedule, retention (`1–365` days), **Back up now**, or **Restore** per tenant under **Backups & restore** |
| **Remote-node / other database hosted** | Not backed up automatically; no automatic restore on failed upgrades | Schedule external backups on the node or database service and **register external backups** before every upgrade |
| **Self-hosted** | Backed up by the customer on their own servers | The platform never stores customer backups |

Restoring a tenant first takes an automatic safety backup of the current state, then reverts the app version, database, and uploaded files to the selected backup (changes written after that backup are lost, and the tenant displays a maintenance notice during restore).

### Prepare database backup tools

When a local node hosts PostgreSQL or MySQL tenants, install the matching database CLI tools on the node or automated backups will fail:

| Database | Required CLI tools on the node |
| --- | --- |
| PostgreSQL | `pg_dump`, `pg_restore`, `psql` |
| MySQL | `mysqldump`, `mysql` |

Both **Operations monitor › Deployment nodes** (Platform backup column) and the new-tenant database step detect and report missing tools automatically.

### Register external backups

For remote-node tenants or tenants using databases outside SQLite/PostgreSQL/MySQL, record your external backup before upgrading so pre-upgrade checks and teammates can verify recovery readiness:

1. Open the tenant's **Backups & restore** tab and click **Register external backup**.
2. Enter the backup timestamp and notes (what was backed up and where it is stored). Entries are logged in the tenant's **Activity logs**.

If no external backup has been registered since the last upgrade, both **Backups & restore** and the upgrade drawer display a warning.

## Monitoring alerts and silences

The platform checks all nodes, instances, resource usage, license sync, and platform backups every minute and centralizes results under **Operations monitor › Alerts**:

![Operations monitor › Alerts showing root-cause grouped summaries and detailed alert list on the left, and recipients, escalation, default thresholds, and active silences on the right](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Root-cause grouping and default thresholds

Alerts are automatically grouped by **root cause**—if a node becomes unavailable, offline alerts from dozens of tenants on that node collapse under one root-cause event instead of sending dozens of duplicate notifications. Alerts auto-resolve when conditions clear, or can be marked handled manually.

| Category | Metric | Default condition |
| --- | --- | --- |
| **Tenants & instances** | Instance offline | Offline for over 5 minutes |
| **Tenants & instances** | Upgrade failed | Immediate notification (optional delay configurable) |
| **Tenants & instances** | License not synced | Unsynced for over 7 days |
| **Deployment nodes** | Management disconnected | Remote node management link dropped (apps still reachable) |
| **Deployment nodes** | Node unavailable / unreachable | App host unhealthy, or entry unreachable for 3 minutes (marked unknown after 2 minutes without metrics) |
| **Deployment nodes** | CPU / Memory / Disk | CPU > 85% (critical 95%), Memory > 90% (critical 95%) for 5 minutes; Disk > 85% or projected full within 14 days (critical 95%) |
| **Storage & backups** | Tenant DB size | Single hosted tenant database > 20 GB (can be disabled) |
| **Storage & backups** | Platform storage | Remaining < 15% or projected full within 14 days (critical < 5%) |
| **Storage & backups** | Platform backup stalled / overdue | Running backup stalled > 30 minutes, or > 2 days without a successful backup |

### Recipients, escalation, and silences

Click **Edit** on the right card of **Alerts** to configure notification rules (requires alert-settings permission, included in the preset **SRE** role):

- **Recipients**: Select platform accounts to receive in-app notifications and (when email rules are configured) emails. Customize alert copy under **System settings › Notifications**. Without recipients, alerts are logged in the UI only.
- **Escalation**: Enable escalation to notify designated owners if a critical alert remains unhandled past the configured duration (default 30 minutes).
- **Maintenance & temporary silences**: Silenced alerts are still recorded as **Silenced** without sending notifications. Entering node maintenance silences that node and its tenants automatically by default; you can also create `1 / 4 / 24`-hour temporary silences scoped to the whole platform, a node, or a single tenant, and lift them early anytime.

### When alert monitoring stops

If the platform's own alert checker stops running for over **5 minutes**, a red warning banner appears at the top of **Overview** and **Operations monitor** for administrators. Check platform logs immediately, and monitor `/main/api/platformHealth` externally as a second layer of protection (see [Deployment & initial setup](deploy.md#liveness-vs-platform-health-probes)).

## Related docs

- External health probes and platform timezone: [Deployment & initial setup](deploy.md)
- Node maintenance mode and instance troubleshooting: [Deployment nodes](nodes.md)
- Pre-upgrade backup checks and 30-day rollback: [Releases & upgrades](releases.md)
