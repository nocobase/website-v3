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

To adjust a single hosted tenant, such as its application title, mail delivery or file storage, open the **Instance configuration** drawer from either place. Both show the same settings, and changes affect only this tenant:

- **Operations monitor › Instances**: find the tenant and choose **Instance configuration** from the row's "⋮" menu.
- **Tenants**: open the tenant's **Instance & version** tab and click **Instance configuration**.

![Operations monitor › Instances: choose Instance configuration from the "⋮" menu on the tenant's row](/assets/manual/platform/multi-tenant-instance-config-entry-monitor.webp)

![Tenant details › Instance & version: click Instance configuration on the Instance card](/assets/manual/platform/multi-tenant-instance-config-entry-tenant.webp)

Then change and save the settings:

1. Find the setting, click **Edit** or **Expand** on its right and enter the new value. You can change several settings at once; changed ones are marked **Unsaved**.

   ![Instance configuration drawer: Mail delivery expanded to enter a mail server, with the number of unsaved changes at the bottom](/assets/manual/platform/multi-tenant-instance-config-edit.webp)

2. Scroll to the bottom of the drawer to see how the changes take effect:
   - **Takes effect on saving, without a restart**: click **Save** and you are done.
   - **Saving restarts the instance**: the tenant's users cannot reach it for a while during the restart, so avoid busy hours.
3. If a restart is needed, back up the tenant's data first. For a tenant on the local node, click **Back up now** on the tenant's **Backup & restore** tab; for other cases, see [Tenant backups and external backup registration](#2-tenant-backups-and-external-backup-registration). Leaving the drawer discards unsaved changes, so back up before you start editing or in a new browser tab.
4. Click **Save**. If a restart is needed, a confirmation window opens: check the list under **Changes**, tick **I have backed up this instance's data** and click **Save and restart**.

   ![Confirmation before saving: it lists the changes, and Save and restart is available only after the backup box is ticked](/assets/manual/platform/multi-tenant-instance-config-confirm.webp)

5. Wait for the message that the configuration has taken effect. The drawer closes and returns you to the page you came from. If the node requires deployment approval, the change is submitted for approval and takes effect once approved.

The drawer has four groups:

| Group | Contents |
| --- | --- |
| **Common settings** | Appearance and language, mail delivery, file storage, sign-in and sessions, logs and API limits, plus notification channels when the application supports them |
| **Database** | The database connection. The database cannot be replaced after installation; an external database can take a new username and password |
| **Other settings** | Other options the application provides. Lists and other content without an input are edited in the full `config.yml`, as the drawer indicates |
| **Advanced** | Environment variables, multiple copies and the full `config.yml`, for technical staff |

- **Passwords and keys are not shown**: leave a saved password empty to keep it. In the full `config.yml`, leaving `[redacted]` in place also keeps the value.
- **Sign-in settings read “Current state cannot be shown”**: the platform cannot read the current values of **Email and password sign-in** and **Sign in after registering**; they stay as they are unless you choose a new value. **Email and password sign-in** only controls signing in with an email and password, so username sign-in, where the application offers it, is not affected. **Sign in after registering** is under **Other settings › auth**.
- **The application title is shown on the sign-in page**: the application decides whether the browser tab follows it.
- **Changing the file storage location does not move existing files**; migrate them yourself first.
- **The new configuration did not take effect**: when the instance cannot start with the new configuration, the saved configuration stays as it was and your input is kept. Correct it as indicated and save again.
- **The instance changed while you were editing**: the drawer loads the latest configuration and keeps your changes. Check them, then save again. If you edited the full `config.yml`, saving replaces what others changed, so click **Show changes** first.
- **No entry**: you need permission to manage application instances; accounts with only Operations monitor permissions do not see it. Privately deployed tenants run on the customer's own servers, so the platform offers no instance configuration for them.

### Reading an instance's logs

Administrators can choose **Logs** from an instance's "⋮" menu, filter by level, source or keyword, and turn on **Follow new entries** to keep reading as lines arrive.

### Instances without a tenant

For an instance marked **(No tenant)**, also use **Instance configuration** and **Logs** in the "⋮" menu to change its configuration and read its logs. To upgrade, back up, restore or delete it, choose **Instance details**, then click **Operations monitor** at the top of the page to return to the list. A tenant's instance is managed with its tenant and cannot be deleted here.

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
