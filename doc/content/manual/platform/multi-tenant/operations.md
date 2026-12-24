---
title: Nodes, monitoring & backups
metaDescription: "Operating the NocoBase Multi-tenant Platform at scale: local and remote deployment nodes, maintenance mode and approval queues, two-layer backups and external backup registration, root-cause grouped alerts and silences, health probes, and platform upgrades."
minimumEdition: enterprise
---

As hosted tenants grow, infrastructure engineers use **Operations monitor** and **System settings › Backup** to keep capacity healthy, data recoverable, and incidents quiet. **Operations monitor** organizes daily SRE work into four tabs: **Deployment nodes, Instances, Alerts, and Pending approvals**.

## Deployment nodes and remote node scaling

Open **Operations monitor › Deployment nodes** to see every local and remote node's status, hosted instance count, live CPU/memory/disk usage, and database backup tool readiness:

![Operations monitor › Deployment nodes showing the four tabs (Deployment nodes, Instances, Alerts, Pending approvals), node status, live resource metrics, and backup tool checks](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

### Adding remote nodes

When a single host runs short on memory or disk—or specific customers need isolated hardware—attach Linux remote nodes (with Node.js 24+ and `curl` installed and network reachability to the platform):

1. **Sign in using the platform's public domain** and click **Connect remote node**.
2. Enter the node name, application port, and **private / public address** (when both are supplied, the platform prefers the private address and falls back to public) to generate a **10-minute one-time install command**.
3. Run that command as a regular Linux user on the target server to install and start the node daemon. Return to the wizard to confirm probes pass, then choose **Take new tenants now** or **Stay in maintenance** (handy while installing database backup utilities first).

> [!NOTE] Remote node reminders
> - Tenant version packages must match the target remote node's OS, CPU architecture, and Node.js version.
> - Manage the production node daemon under a system service (such as `systemd`) so it starts automatically on reboot, and never delete the daemon's config or tenant data directory.

### Maintenance mode, reclaiming memory, and approvals

- **Maintenance mode**: Before OS patching or daemon updates, click **Enter maintenance**—the node stops accepting new tenants and automatically silences node alerts **without interrupting already-running tenants**. Exit maintenance to resume scheduling.
- **Capacity & top disk consumers**: Click any node to inspect historical resource curves, remaining capacity, and the top 5 tenants consuming local disk. If memory is tight when starting an instance, the console guides you to stop idle instances to make room.
- **Reconnect & revoke credentials**: Use **Reconnect** after IP changes or host rebuilds (keeping node ID and instances intact); click **Revoke credential** when decommissioning a host or suspecting credential leakage (disconnects management immediately while running tenants stay up).
- **Pending approvals**: When a node enables deployment approval, creates, upgrades, and config changes queue under **Operations monitor › Pending approvals** for a second authorized operator to approve.

## Two-layer backups and recovery

Backups split into two non-overlapping layers, both following the **platform timezone** under **System settings › Basic info**:

### 1. Platform backups

Protects the control plane's tenant inventory, licenses, accounts, and settings (excluding version packages and customer business data):

- Under **System settings › Backup**, enable **Daily automatic platform backup**, pick an off-peak time, retention window (`1–365` days), and private backup storage disk; trigger **Back up now** or download archives anytime.
- **Interrupted backup detection**: Running backups emit a heartbeat every minute; if a crash interrupts a run for over 30 minutes, the platform marks it interrupted, releases the lock, and raises an alert so you can retry immediately.
- **Offline restore**: To restore the platform, stop all platform processes and follow the page's offline verification and restore instructions before restarting.

### 2. Tenant backups and external backup registration

| Tenant type | Backup behavior | Operational notes |
| --- | --- | --- |
| **Hosted tenants on local or remote nodes** (SQLite / PostgreSQL / KingbaseES / MySQL) | Daily backups at 03:00 with 30-day retention by default, plus backups before upgrades and restores. Failed upgrades trigger automatic restore. | Install the database tools on the node unless you use SQLite. KingbaseES requires `sys_dump`, `sys_restore`, and `ksql`. Use **Backup & restore** to adjust the schedule and retention or restore a backup. |
| **Hosted tenants using other databases** | No automatic backup or automatic restore after a failed upgrade | Manage your own backups. Before each upgrade, select **Register external backup** under **Backup & restore**. |
| **Private deployment tenants** | Managed by the customer on their own servers | Not stored on the platform |

## Root-cause grouped alerts and silences

The platform inspects nodes, instances, resources, license sync, and backups every minute, surfacing issues under **Operations monitor › Alerts**. Related symptoms automatically group by **root cause**—a single offline node raises one grouped incident instead of flooding operators with dozens of individual tenant alerts:

![Operations monitor › Alerts showing root-cause grouped summaries and detailed alert list on the left, and recipients, escalation, default thresholds, and active silences on the right](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Core alert rules and default thresholds

| Category | Alert items | Default trigger |
| --- | --- | --- |
| **Tenants & instances** | Instance offline / Upgrade failed / License unsynced | Offline > 5 min / Immediate / Unsynced > 7 days |
| **Deployment nodes** | Control disconnected / Node unavailable / Resource limits | CPU > 85% (critical 95%), memory > 90% (critical 95%) for 5 min; disk > 85% or projected full within 14 days (critical 95%) |
| **Storage & backups** | Tenant DB too large / Low platform disk / Platform backup issue | Single tenant DB > 20 GB; platform free space < 15% (critical 5%); backup interrupted > 30 min or > 2 days without a successful backup |

- **Recipients, escalation, and silences**: Click **Edit** on the right to choose notification recipients (in-app + email), customize thresholds, and enable **escalation** (re-notifying an escalation owner when a critical alert goes unhandled past 30 minutes). Alongside automatic maintenance silences, create `1 / 4 / 24`-hour manual silences scoped to the platform, a node, or a single tenant. Customize alert wording under **System settings › Notifications**.

## External health probes and platform upgrades

### Two health endpoints (do not mix them)

Both endpoints require no login and return `200` when healthy or `503` when unhealthy:

- **Liveness probe** (`/main/api/healthz`): Checks only that the process is alive without querying dependencies—wire this to Docker or your process supervisor for automatic restarts.
- **Platform health check** (`/main/api/platformHealth`): Verifies database connectivity, writable storage, and that alert inspection ran within the last 5 minutes—wire this to cloud monitoring or uptime probes to **alert SREs** (never use it as a container restart probe).

### Upgrading the Multi-tenant Platform

1. Back up `storage/` and `config.yml` (trigger a fresh platform backup first).
2. Update the platform image tag in your Compose file and restart (platform database migrations run automatically on startup).
3. For remote nodes, enter maintenance one by one, update the node daemon, and exit maintenance.

> Upgrading the platform **never** upgrades customer tenant apps automatically; schedule tenant upgrades in batches under [Apps, portals & version releases](apps-and-releases.md).
