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

## Instance configuration and logs

### Changing one tenant's instance configuration

To adjust the configuration of a single hosted tenant, such as its application title, email sending or file storage:

1. Find the tenant under **Operations monitor › Instances** and choose **Instance configuration** from the row's "⋮" menu. The same entry is on the **Instance & version** tab of the tenant.
2. Review the configuration in effect, then click **Edit configuration**.
3. Check the changes and how they take effect. Settings that support live updates apply as soon as you save. When the page says **Saving restarts the instance**, back up the tenant's data, tick the confirmation and click **Save and restart**.
4. Confirm the result in the deployment record that opens. If the deployment fails, the instance keeps its previous configuration.

Return with **Operations monitor** or **Tenant details** at the top of the page. The instance list keeps its node, state and sort.

- You need permission to manage application instances. Accounts with only Operations monitor permissions do not see the entry.
- Privately deployed tenants run on the customer's own servers, so the platform offers no instance configuration for them.

### Reading an instance's logs

Administrators can choose **Logs** from an instance's "⋮" menu, filter by level, source or keyword, and turn on **Follow new entries** to keep reading as lines arrive.

### Instances without a tenant

For an instance marked **(No tenant)**, choose **Instance details** from the "⋮" menu to configure, upgrade, back up, restore or delete it. A tenant's instance is managed with its tenant and cannot be deleted here.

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
| **Local node hosted tenants** (SQLite / PostgreSQL / MySQL) | Automated daily backup at `03:00` (30-day retention), plus automatic pre-upgrade and pre-restore backups | Requires matching database client tools on the node (`pg_dump` / `mysqldump`—missing tools are flagged right in the Deployment nodes table); customize schedule/retention or restore in one click under the tenant's **Backup & restore** tab |
| **Remote nodes / external databases** | Not backed up automatically by the platform, and failed upgrades do not auto-restore | Maintain backups externally and click **Record external backup** on the tenant's **Backup & restore** tab before upgrades |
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
