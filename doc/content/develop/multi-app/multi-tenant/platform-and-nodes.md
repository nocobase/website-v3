---
title: Running the platform and managing nodes
metaDescription: Deploy and upgrade the multi-tenant platform with Docker Compose, plan server resources, connect external monitoring, and manage deployment nodes and tenant instances in the Operations monitor.
---

Deploy the multi-tenant platform from its container image with Docker Compose, complete initial licensing and time zone setup, connect external health monitoring, and manage deployment nodes and hosted tenant instances in the **Operations monitor**.

## Deploy the platform

### Prepare for deployment

The multi-tenant platform is an Enterprise edition capability. [Contact us](https://www.nocobase.com/contact/) for the platform image and License Key.

Prepare:

- **A server with Docker and Docker Compose** that can reach the delivered image registry. For an offline installation, load the image first with `docker load -i <image archive>`. Platform-hosted tenant instances run on the same server; see [Plan server resources](#plan-server-resources) to estimate memory and disk.
- **The platform address**. Production use needs an HTTPS address such as `https://tenants.example.com`: when tenant administrators sign in to a tenant application with their platform account, they go through single sign-on (SSO, one sign-in shared by several applications), which requires HTTPS. To look around first, you can use `http://<server IP>:13000` for now.

Below, `<platform image>` stands for the delivered image name and tag; replace it with the actual value.

> [!NOTE]
> Settle the platform address before provisioning the first tenant and keep it unchanged after deployment. Tenant addresses, single sign-on, and license synchronization are all configured from it; changing it later means adjusting the existing tenant instances, application entries, and single sign-on configuration as well.

### Plan server resources

Platform-hosted tenants run on the same server as the platform until you connect [remote nodes](remote-nodes.md). Memory depends mainly on the number of hosted tenants rather than the number of users, because each tenant is a separate running tenant application.

- **Memory**: estimate about 320 MB per tenant. This is the amount the platform reserves when deciding whether another tenant can start; a tenant's actual use varies with its users, data, and activity. Dormant tenants use no memory until someone visits them, but the platform still reserves memory for them, so estimate with the total number of hosted tenants. On top of that, leave room for the platform, the operating system, and any database on the same server.

  | Hosted tenants | Memory reserved for tenants |
  | --- | --- |
  | 10 | About 3.2 GB |
  | 50 | About 16 GB |
  | 100 | About 32 GB |

- **Disk**: `storage/` holds the platform database, version packages, the data of tenants on SQLite, uploaded files, and backups. Tenant backups are taken daily and kept for 30 days by default, so they take far more space than the tenant data itself; leave plenty of room.
- **After going live**: check free memory, days of disk left, and capacity notes under **Deployment nodes** in the **Operations monitor**; see [Manage deployment nodes and instances](#manage-deployment-nodes-and-instances). When resources run short, the platform refuses to create or start tenants; add memory or disk to the server, or connect remote nodes to share the load.

### Create the deployment directory

Create a deployment directory on the server. The image runs as the user with UID `1000`, which needs write access to the deployment directory and `storage/`:

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

### Initialize the configuration and set the administrator password

Generate `config.yml` with the command in the image:

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform image> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml
```

Set the password of the first administrator:

```bash
read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD

docker run --rm \
  -e ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  <platform image> \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=ADMIN_PASSWORD

unset ADMIN_PASSWORD
```

The default administrator username is `nocobase`. The initial administrator is created only on the first start, while the user table is empty; changing the configuration later does not reset existing accounts.

Back up the secrets in `config.yml` together with the database and restrict access to the file. Keep using this configuration for restarts and upgrades; do not generate it again.

The example uses SQLite and keeps its data in `storage/`. For an external database such as PostgreSQL, pass the matching `--dialect` when generating the configuration, then fill in the connection details in `config.yml`.

### Create the Docker Compose file

Create `docker-compose.yml` in the deployment directory, replacing the image name and address with the actual values:

```yaml
services:
  platform:
    image: <platform image>
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: https://tenants.example.com
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
      - type: bind
        source: ./storage
        target: /app/storage
```

- `APP_PUBLIC_ORIGIN` is the protocol, domain, and port users use to reach the platform, without `/main`.
- `storage/` holds the platform database, uploaded version packages, and platform-hosted tenant instances; tenants that use SQLite keep their data here too. It must be persistent and backed up regularly.
- With HTTPS, have the reverse proxy forward requests to port `13000` on the server, keep the full path, and support WebSocket and cookies. When the proxy runs on the same server, you can change the port mapping to `127.0.0.1:13000:13000`.

### Check the configuration and start

In the deployment directory, run:

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

The first command checks the configuration and the database connection; the second starts the platform and waits for the health check to pass. The first start creates the tables and the administrator. If it times out or fails, read the log with `docker compose -p multi-tenant logs --tail=100 platform`.

Open `<address>/main/` and sign in with `nocobase` and the password you set. On the first sign-in the tenant list is empty; the system does not create sample tenants or accounts. The screenshot below shows the **Tenants** page after one tenant has been provisioned.

![The platform's Tenants page, with the Operations and Administration menu groups on the left.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenants.png)

The left menu has two groups, **Operations** and **Administration**:

| Menu | Used for |
| --- | --- |
| Platform overview | Today's briefing and to-dos, such as offline instances, failed provisioning, and tenants about to expire |
| Tenants | Provisioning, viewing, and managing tenants |
| Apps & versions | Uploading version packages, publishing versions, and upgrading tenants |
| Portal catalog | Viewing the portals registered from version packages, editing their display names and descriptions, and maintaining common portal combinations |
| Operations monitor | Deployment nodes, instances, and alerts |
| Accounts | Accounts of platform staff and tenant administrators |
| Roles & permissions | What platform staff can do and which tenants they can operate on |
| Logs | Sign-in and operation logs |
| System settings | Basic information (including the platform time zone), login and security, notifications, backup, AI and models, API keys, and license |

### Enter the License Key

The platform is licensed with the delivered License Key. Administrators enter it in **System settings → License**, where they can also see the license status and available new versions.

### Confirm the platform time zone

Open **System settings → Basic information** and confirm the platform time zone under **Time zone**, for example `Asia/Shanghai`. Daily platform and tenant backups run in this time zone. The platform time zone is first taken from the server; when the server uses UTC, the page asks you to confirm it, and you should change it to the local zone if the platform is mainly used elsewhere. See [Confirm the platform time zone](backups-alerts-and-ops.md#confirm-the-platform-time-zone).

### Confirm the deployment node is ready

Platform-hosted tenant instances run on **deployment nodes**. When the platform starts, it starts the default `Local Host` node, which runs in the same container as the platform and needs no extra port: browsers reach each tenant through the platform address.

Open the **Deployment nodes** tab of the **Operations monitor** and check that `Local Host` is **Running**. Click it to see its resources, capacity, and application service state; see [Manage deployment nodes and instances](#manage-deployment-nodes-and-instances). When you need more servers, [connect remote nodes](remote-nodes.md).

**Done when**: the administrator can sign in, the License Key is valid, the platform time zone is confirmed, and the `Local Host` node is running. Next, [publish a version](publish-versions.md).

### Connect external monitoring

The platform provides two health check addresses for different purposes:

| Address | What it checks | Who uses it | On failure |
| --- | --- | --- | --- |
| `/api/healthz` | Whether the process is still serving; dependencies are not checked | Docker, process managers | Restart the process |
| `/api/platformHealth` | Whether the platform can do its work: the database is available, platform storage is writable, and the alert check has run within 5 minutes | Load balancers, cloud monitoring, uptime checks | Notify operations; do not restart the process |

The address includes the platform path, for example `https://tenants.example.com/main/api/platformHealth`. No sign-in is needed: it answers 200 when healthy and 503 otherwise, and monitoring only needs the status code. Probe every 30 to 60 seconds and alert after 2 or 3 consecutive 503 responses. Do not use `/api/platformHealth` as Docker's liveness check: it also answers 503 when the database is briefly unavailable, and restarting the platform does not fix that.

For the platform's own operations alerts, see [Alerts and notifications](backups-alerts-and-ops.md#alerts-and-notifications).

### Upgrade the platform

When a new platform version is released, the provider supplies a new image tag. To upgrade:

1. Back up `storage/` and `config.yml` in the deployment directory. `storage/` contains the platform database, version packages, and every platform-hosted tenant instance, so back it up completely.
2. Change the image in `docker-compose.yml` to the new tag, then run in the deployment directory:

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. Sign in to the platform and check that the version number at the bottom left has changed, the `Local Host` node is running, and the tenants in the list are running.
4. If you have remote nodes, [upgrade nocobase-daemon](remote-nodes.md#upgrade-nocobase-daemon) on each of them.

Keep the existing `config.yml` and `storage/`; do not generate the configuration again. The new version upgrades the database automatically when it starts. Upgrading the platform does not upgrade tenant applications; see [Upgrade tenants](tenant-lifecycle.md#upgrade-tenants) for that.

## Manage deployment nodes and instances

Platform-hosted tenant instances run on **deployment nodes**. The platform includes a local node, `Local Host`, which runs on the same server as the platform. When you need more resources, or want to place some customers on a separate server, [connect remote nodes](remote-nodes.md).

Nodes and instances are managed in the **Operations monitor**: the **Deployment nodes** tab views and maintains nodes, the **Instances** tab manages each tenant's instance, and the **Alerts** tab is covered in [Alerts and notifications](backups-alerts-and-ops.md#alerts-and-notifications).

### View nodes and node states

Open the **Operations monitor**. The **Deployment nodes** tab lists every node.

![The Deployment nodes tab of the operations monitor: counts of nodes, nodes needing attention and hosted tenants at the top, each node's state and resources below.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-ops-nodes.png)

- **Top summary cards**: total nodes, nodes needing attention, and hosted tenants and instances.
- **Node list**: one row per node with state, instances, CPU, memory, and disk, refreshed every minute. Filter by state, search by name or address, or sort by **Problems first** to bring nodes needing attention to the top. **Enter maintenance** is at the end of each row.
- **Instances column**: the number is the total instances on the node; click it to view them. Below it are the running, stopped, status unknown (amber), and offline (red) counts; click **N status unknown** or **N offline** to see only those instances. **Status unknown** counts instances whose remote node lost its management connection while the application entry still answers: the entry answering does not prove each instance runs, and the node is not down either. Hover the count for this explanation and a link to the node's management connection alert, where the steps for `nocobase-daemon` are. Once the entry fails too, the instances count as offline. Instances not owned by any tenant (such as ones created directly in deployment management) are included in the total and noted separately.

**Node states**

| State | Meaning | Can new tenants use it |
| --- | --- | --- |
| Running | The node is healthy | Yes |
| In maintenance | Operations put the node in maintenance, or a remote node was connected without accepting new tenants yet. Existing tenants keep running; no new tenants are accepted | No |
| Disconnected | The platform cannot reach the remote node's management connection. Applications on the node remain reachable, but deployments, upgrades, and restarts are blocked and resource data stops updating | No |
| Unavailable | Applications on the node cannot be reached, the remote node is offline, or its credential was revoked. Every tenant on the node is affected; handle this promptly | No |

Below the state, the list shows the reason and duration, such as "Node offline (for 4 hours)" or "Zhang Min (started 30 minutes ago)". When a running node cannot start another tenant, it also notes here that memory is short or the limit is reached. Click the question mark beside the Status column title to check these explanations at any time.

### Node details

Click a node's name in the **Deployment nodes** list to open its details. At the top right you can **Set as default node**, **Enter maintenance**, or **Exit maintenance**; for remote nodes, the **⋯** menu also provides **Reconnect** and **Revoke credential**.

![The details of Local Host: resource trend and capacity, instances on this node, collapsible node disk usage, and node information, with Enter maintenance at the top right.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-node-detail.png)

**Resource trend and capacity**

- **Resource trend**: shows CPU, memory, and disk trends. **24 hours** plots one point every 5 minutes; **7 days** plots one point per hour for CPU and memory and one point per day for disk. Collection starts after the platform boots.
- **Capacity**: shows free memory and whether the node can start another tenant; if not, it explains why (such as insufficient memory or the running limit being reached).
- **Instances on this node**: sits directly below capacity and summarizes running, stopped, status unknown, and offline instance counts (clicking any count opens the filtered **Instances** tab). When offline instances exist, up to 3 are surfaced inline with an **Inspect** link; click **View all N instances** to open all instances on this node.

**Top 5 by node disk**

While disk usage is healthy (below 85% with no open disk alert), **Node disk usage** stays collapsed to a one-line summary; click **Show top 5** to expand it. When disk usage is tight or a disk alert is open, it expands automatically so you can spot which tenants take the most space.

![Node disk usage expanded automatically when disk is tight: top 5 hosted tenants ranked by local disk usage and 30-day growth.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-node-disk-top5.png)

The table counts only data stored on the node itself (uploaded files and, when SQLite is used, the SQLite database), ordered largest first. Tenants on a separate PostgreSQL or MySQL server carry an **External** badge and are excluded from the ranking because their database does not use the node's disk. Click **View all by disk** to open the **Instances** tab sorted the same way.

On remote nodes, this row shows only overall disk usage with **Per-tenant usage is not supported yet**; use **View all N instances** above to inspect the node's instances.

**Node information and configuration**

Use **Node information** to check the application service state, entry probe, data directory, and backup tools:

- **Platform backup** shows the PostgreSQL and MySQL tool checks for local and remote nodes. It shows **All tools present** or the first missing tool. Hover over the warning for the full list. A dash (—) means no result is available yet. Check KingbaseES tools separately. See [Tenant backups](backups-alerts-and-ops.md#tenant-backups).
- **Remote connection**: remote nodes include an extra **Remote connection** section to check the management connection, internal/public entry reachability, and `nocobase-daemon` version; see [Check that the node works](remote-nodes.md#check-that-the-node-works).

To change the listening address, port, or data directory, edit the configuration file noted under **Configuration**, apply the restart, then click **Check again** to re-probe immediately:

| Node type | Configuration file and path | How changes take effect |
| --- | --- | --- |
| Local node | `deployment.nodes.<node ID>` in the platform's `config.yml` | Save and restart the platform |
| Remote node | `~/.nocobase-daemon/config.yml` on the node server (see [Configuration file](remote-nodes.md#configuration-file)) | Save and restart `nocobase-daemon` |

### Node maintenance and settings

**Set the default node**

Click **Set as default node** at the top right of a running node's details. New tenants select it by default and can still pick another node. If the default node is in maintenance, unavailable, disconnected, or out of resources, new tenants fall back to the **Recommended** node (the selectable node with the most free memory). When no default node is set, the recommendation works the same way.

**Enter and exit maintenance**

Before brief maintenance such as a server reboot, patching, or disk expansion, click **Enter maintenance** in the node details and optionally enter a reason (for example, "Replacing a disk, about 30 minutes"). Entering maintenance does not stop the node itself:

| Area | During maintenance |
| --- | --- |
| New tenants | Cannot be selected when creating a tenant. **Allow new deployments** is also turned off so direct deployments in deployment management do not target this node |
| Existing tenants | Keep running without interruption |
| Alerts | Alerts for the node and its tenants are silenced by default: still recorded and marked **Silenced**, with no notifications sent. Turn this off in [Silence alerts](backups-alerts-and-ops.md#silence-alerts) if needed |

The node stays in maintenance after recovery. Once everything looks healthy, click **Exit maintenance** to accept new tenants again.

**Node variables**

**Advanced (node variables)** at the bottom of node details injects shared environment variables into every instance on the node, such as a shared mail server `SMTP_HOST`:

- Names must start with an uppercase letter and contain only uppercase letters, digits, and underscores.
- Selecting **Secret value** masks the value after saving so it cannot be viewed again. Names resembling passwords, keys, or tokens are always saved masked.
- If an instance defines the same variable, the instance's value takes precedence. Platform-managed variables (tenant ID, instance ID, license, SSO, and similar) cannot be set here.
- Changes take effect after instances restart; the dialog shows how many tenants are affected.

### Handle node problems

When a node has an issue, a card at the top of its details states the problem, affected tenant count, and recovery steps, with direct actions such as **Check again** and **View instances (N)**.

| Problem | What to do |
| --- | --- |
| Unavailable (the platform cannot reach the applications on the node) | From the platform server, request `/__live` on the node's entry; healthy nodes return `{"status":"ok"}`. If unreachable, check the node's firewall for the application port (or port publishing under WSL2/Docker). Then click **Check again**. Your checks and the automatic probe every minute count together: two successful checks in a row return the node to running right away, and any failed check starts the count over |
| Unavailable (node offline) | Neither the management connection nor the applications respond—usually the server is down, WSL exited, or `nocobase-daemon` stopped. Confirm the server is up, run `nocobase-daemon status`, and run `nocobase-daemon start` if stopped |
| Unavailable (credential revoked) | The platform no longer manages this node. Click **Reconnect** to resume using it; see [Reconnect or revoke the credential](remote-nodes.md#reconnect-or-revoke-the-credential) |
| Disconnected | Applications on the node remain reachable. Run `nocobase-daemon status` on the node server and `nocobase-daemon start` if stopped; if it stays disconnected, check network connectivity from the node to the platform URL |
| Resource alerts | Clean up data or add capacity when a disk is nearly full. See [Alerts and notifications](backups-alerts-and-ops.md#alerts-and-notifications) for thresholds and notifications |

If fixing an issue requires downtime, put the node in maintenance first (see [Node maintenance and settings](#node-maintenance-and-settings)). While a node is offline or has its credential revoked, resource trends stop updating and the details note since when no new data has arrived. See [Troubleshooting](remote-nodes.md#troubleshooting) for more remote-node issues.

### When a node runs out of resources

Every minute, the platform checks whether each node can start another tenant. All three conditions must be met:

- The node is running.
- Free memory is enough to start one more tenant (dormant instances use no memory while idle, but wake automatically on traffic, so the platform reserves memory for each dormant tenant first).
- The tenant count on the node has not reached its running limit.

Otherwise, the node list and details explain why (for example, free memory is not enough to start another tenant with memory reserved for 3 dormant tenants), and these actions are refused immediately—the platform neither queues them nor stops active tenants to free space:

- creating a tenant (including test tenants), where the node appears unavailable to select;
- resuming a suspended tenant when its instance must start again;
- starting a stopped instance, or restarting a stopped or failed instance.

The refusal dialog explains why, and users with Operations monitor access can click **View node**. When starting or restarting an instance from the **Instances** tab, you can stop other instances directly in the dialog; see [Make room when memory is short](#make-room-when-memory-is-short). Otherwise:

1. pick another node with available memory for new tenants;
2. stop unneeded instances or suspend unused tenants to free memory, then retry;
3. add memory to the node.

For resource shortages during provisioning, see [When provisioning fails](tenant-lifecycle.md#when-provisioning-fails).

### View, filter and operate instances

Use the **Instances** tab in the **Operations monitor** to browse, filter, and operate all hosted instances, investigate offline or failed instances, and free memory when a node is full.

![The Instances tab of the operations monitor, showing only Local Host's instances: node and state filters at the top, and the actions column fixed at the right of each row.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-ops-instances.png)

- **Filter by node**: click a node's instance count on the **Deployment nodes** tab, or click **View all N instances**, **View all by disk**, or **View instances (N)** in node details, to open the **Instances** tab filtered to that node. Use the node dropdown next to the state filter to switch to another node or **All nodes** (each option shows local/remote and its instance count). With a single node selected, **View node details** opens its details and closing them returns to that node's instances.
- **Filter by state**: the state tabs show counts for each state; instances currently being created or deleted appear only under **All**:

  | State | Included instances |
  | --- | --- |
  | Running | Running instances and dormant instances (dormant ones are not running and start automatically when visited) |
  | Stopped | Instances stopped manually |
  | Status unknown | Instances on a remote node whose management connection is lost while its application entry still answers. Each shows **Status unknown (before: Running)** with the state it reported before the connection was lost, or **Status unknown** when it never reported; hover it for the reason and a link to the management connection alert |
  | Offline | Instances that should run but do not: failed, missing heartbeats for too long, on an unavailable node, or state unconfirmed |

- **Storage sorting and instance labels**: the table displays tenant, version, state, storage usage (database, file storage, and 30-day growth), latest operation, and last heartbeat. Click the **Database**, **File storage**, or **30-day growth** column header to sort largest first. Under each tenant name are its production/test label and instance ID; instances owned by no tenant show **(No tenant)** so the list total matches the node's instance count.

**Instance actions**

The actions column stays pinned to the right of each row when scrolling horizontally:

- **Logs**: view recent instance logs with sensitive data masked.
- **Trend**: view 30-day or 90-day trends for database size, file storage, and 7-day active users. For tenants on remote nodes, **7-day active users** and the size of **PostgreSQL / MySQL** databases reachable by the platform are recorded normally; data stored on the node's own disk (uploaded files and, when used, SQLite databases) is not recorded yet and shows **Not recorded on remote nodes**.
- **Start / Restart**: restarting reloads the instance with brief downtime and does not affect other instances on the node; stopped instances show **Start** here.
- **Stop**: stop an instance manually to free memory; see [Stop an instance](#stop-an-instance).
- **Recover / Cancel**: resume an interrupted operation from where it stopped, or cancel it and start again.

Click **Deployment record** under the latest operation to inspect each step and any failure reason. **Logs** and **Deployment record** are visible only to super administrators. Starting, stopping, and restarting require the Operations monitor permission **Start, stop and restart instances**; see [Roles and permissions](backups-alerts-and-ops.md#roles-and-permissions).

### Stop an instance

After clicking **Stop** and confirming:

- users cannot access the instance until it is started again;
- its database and files are preserved and it stops consuming node memory;
- the tenant stays enabled and can be started again at any time here or from tenant details.

An instance cannot be stopped while an upgrade, backup, or restore is in progress. On nodes requiring approval, the stop runs once approved. Stopping a tenant's instance is recorded in the tenant's activity history and the platform log, and the latest operation shows **Stopped by** with the operator's name. For tenants no longer in use, [suspend the tenant](tenant-lifecycle.md#suspend-and-delete-tenants) instead so its license is also paused.

### Make room when memory is short

When a node lacks memory or has reached its running limit, clicking **Start** on a stopped instance or **Restart** on a failed instance in the **Instances** tab opens a dialog listing running instances on that node.

![The dialog "Node Local Host has too little memory to start": the instances running on the node, each with Stop, and the start button.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-ops-make-room.png)

1. Click **Stop** beside an unneeded instance, then **Confirm stop**. The row shows **Stopping…** (or **Waiting for approval** when approval is required) and disappears once stopped. Instances busy with another operation cannot be stopped.
2. Click **Start “tenant name”**. The platform re-checks node capacity before starting so newly stopped instances are counted.
3. If memory is still insufficient, the dialog reopens with an updated prompt so you can stop another instance and try again.

**Stopped versus failed**

| Aspect | Stopped | Failed or offline |
| --- | --- | --- |
| Cause | Stopped manually | Should be running but is not |
| Operations monitor | Grey **Stopped**, with who stopped it under latest operation | Red **Failed** or **Offline**, with the failure reason |
| Tenant details | Grey **Instance stopped**, with a banner noting it can be started anytime | Red **Instance offline**, counted under tenants needing attention and platform overview to-dos |
| Alerts | None | Sends an instance offline alert per [Alerts and notifications](backups-alerts-and-ops.md#alerts-and-notifications) |
| Upgrades | Version page shows **The instance was stopped; start it to upgrade** with **Start the instance** | Version page shows the instance is offline and can upgrade after recovery |
