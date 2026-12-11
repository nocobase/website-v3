---
title: Manage deployment nodes and instances
metaDescription: In the operations monitor, view each deployment node's state and resources, handle node problems and nodes that run out of resources, set the default node, enter maintenance, configure node variables and manage tenant instances.
---

Platform-hosted tenant instances run on **deployment nodes**. The platform includes a local node, `Local Host`, which runs on the same server as the platform. When you need more resources, or want to put some customers on a separate server, [connect remote nodes](remote-nodes.md).

Nodes and instances are managed in the **Operations monitor**: the **Deployment nodes** tab shows and maintains the nodes, the **Instances** tab manages each tenant's instance, and the **Alerts** tab is described in [Configure alerts and notifications](alerts.md).

## View the nodes

Open the **Operations monitor**. The **Deployment nodes** tab lists every node.

![The Deployment nodes tab of the operations monitor: counts of nodes, nodes needing attention and hosted tenants at the top, each node's state and resources below.](/assets/core/multi-tenant/platform-ops-nodes.png)

- **Cards at the top**: the number of nodes (how many are running, in maintenance and remote), the nodes that need attention (unavailable, disconnected or with resource alerts), and the hosted tenants and instances.
- **The list**: each node's state, number of tenants, CPU, memory, disk and platform backup, with **Enter maintenance** at the end of the row. Resources are updated every minute; a remote node's resources are reported by `nocobase-daemon` on the node. You can filter by state and search by node name or address; with **Problems first** as the order, nodes that need attention come first.
- **The Platform backup column**: whether the platform can back up the tenants on the node. **Missing pg_dump** and the like mean tenants using PostgreSQL or MySQL need backup tools the node does not have yet; see [Prepare the backup tools](backups.md#prepare-the-backup-tools). **Not supported** marks a remote node, whose tenants you currently [back up yourself](backups.md#tenants-you-back-up-yourself).

### Node states

| State | When | Can new tenants use it |
| --- | --- | --- |
| Running | The node is healthy | Yes |
| In maintenance | Operations put the node in maintenance, or a remote node was connected without taking new tenants yet. Existing tenants keep running; no new tenants are accepted | No |
| Disconnected | The platform cannot reach the remote node's management connection. Its applications are still reachable, but nothing can be deployed, upgraded or restarted, and its resource data stops updating | No |
| Unavailable | The applications on the node cannot be reached, the remote node is offline, or its credential has been revoked. Every tenant on the node is affected; deal with it quickly | No |

Under the state, the list gives the reason and how long it has lasted, for example "Node offline · for 4 hours" or "Zhang Min · started 30 minutes ago". When a running node cannot start one more tenant, it also says here that memory is short or the limit is reached. Click the question mark next to the Status column title to see these explanations at any time.

## Node details

Click a node's name to open its details.

![The details of Local Host: resource trend, capacity, top 5 tenants by node disk and node information, with Enter maintenance at the top right.](/assets/core/multi-tenant/platform-node-detail.png)

| Section | Contents |
| --- | --- |
| Resource trend | How CPU, memory and disk change. **24 hours** has one point every 5 minutes; **7 days** has one point an hour for CPU and memory and one a day for disk. Collection starts when the platform starts |
| Capacity | Free memory, and whether another tenant can start; if not, why |
| Top 5 by node disk | The hosted tenants taking the most of this node's disk, ordered by SQLite database and files combined, with their growth over the last 30 days. A tenant whose database runs on another server is marked **External**, and that database is not counted. Click **View all** to open the **Instances** tab in the same order. Tenant storage is not measured on remote nodes yet |
| Node information | Node ID, type, address, application service state, listening address, data directory and last report time |

A remote node also has a **Remote connection** section; see [Check that the node works](remote-nodes.md#check-that-the-node-works).

The **Configuration** note in Node information tells you where to change the listening address, port and data directory: for the local node, in the platform's `config.yml` (`deployment.nodes.<node ID>`), then restart the platform; for a remote node, in `~/.nocobase-daemon/config.yml` on the node's server; see [Configuration file](remote-nodes.md#configuration-file). After changing it, click **Check again** to probe the node again immediately.

## Handle node problems

When a node has a problem, a card at the top of its details states the problem, how many tenants are affected and what to do, with the matching buttons such as **Check again** and **View affected tenants**.

| Problem | What to do |
| --- | --- |
| Unavailable · the platform cannot reach the applications on the node | From the platform server, open `/__live` on the node's entry; it returns `{"status":"ok"}` when healthy. If it cannot be reached, check that the node's firewall allows the application port; under WSL2 or Docker, publish the port. Then click **Check again**; the node returns to running after two successful checks in a row |
| Unavailable · node offline | Neither the management connection nor the applications can be reached, usually because the server is off, WSL has exited or `nocobase-daemon` is not running. Make sure the server is on, run `nocobase-daemon status` on it, and `nocobase-daemon start` if it is not running |
| Unavailable · credential revoked | The platform no longer manages the node. To use it again, click **Reconnect**; see [Reconnect or revoke the credential](remote-nodes.md#reconnect-or-revoke-the-credential) |
| Disconnected | The node's applications are still reachable. Run `nocobase-daemon status` on the node server, and `nocobase-daemon start` if it is not running; if it stays disconnected, check the network from the node to the platform address |
| Resource alerts | For example, clean up data or add disk space when the disk is nearly full. Thresholds and notifications are described in [Configure alerts and notifications](alerts.md) |

If fixing it needs downtime, [put the node in maintenance](#enter-and-exit-maintenance) first. While a node is offline or its credential is revoked, the resource trends stop updating and the details say since when no new data has arrived. For more remote-node problems, see [Troubleshooting](remote-nodes.md#troubleshooting).

## When a node runs out of resources

Every minute, the platform decides for each node whether another tenant can start on it. All three conditions must hold:

- The node is running.
- There is enough free memory to start one more tenant. Dormant tenant instances use no memory, but they start automatically when someone visits them, so the platform first reserves memory for each dormant tenant.
- The number of tenants on the node has not reached its running limit.

Otherwise, the node list and details state the reason, for example that free memory is not enough to start another tenant (with memory reserved for 3 dormant tenants). These operations are then refused straight away; the platform does not queue and wait, and does not take tenants in use offline to make room:

- creating a tenant, including a test tenant; the node shows as not selectable when creating one;
- resuming a suspended tenant (when its instance needs to start again);
- starting a stopped instance, or restarting a stopped or failed instance.

When an operation is refused, the dialog explains why, and people with access to the Operations monitor can click **View node**. You can:

1. choose another node with free memory for a new tenant;
2. suspend tenants that are no longer used to free memory, then try again;
3. add memory to the node.

For running out of resources during provisioning, see [When provisioning fails](create-tenants.md#when-provisioning-fails).

## Set the default node

Click **Set as default node** at the top right of a running node's details. It is then selected by default when creating a tenant, and can still be changed. While the default node is in maintenance, unavailable, disconnected or out of resources, new tenants select the **Recommended** node instead, the selectable node with the most free memory. When no default node is set, the recommendation is also based on free memory.

## Enter and exit maintenance

Before short maintenance such as restarting the server, patching or adding disk space, click **Enter maintenance** in the node details. You can enter a reason, such as "Replacing a disk, about 30 minutes". The node itself does not stop:

| Effect | During maintenance |
| --- | --- |
| New tenants | The node cannot be chosen when creating a tenant. **Allow new deployments** is also turned off for the node, so deployments submitted directly in deployment management do not go to it either |
| Existing tenants | Keep running, unaffected |
| Alerts | By default, alerts for the node and its tenants are silenced: still recorded and marked **Silenced**, but no notifications are sent. You can turn this off in the [alert settings](alerts.md#silence-alerts) |

The node stays in maintenance after it recovers. When everything is fine, click **Exit maintenance** to accept new tenants again.

## Node variables

**Advanced · node variables** at the bottom of the node details gives every instance on the node the same environment variable, for example a mail server `SMTP_HOST` shared by all tenants.

- A variable name starts with an uppercase letter and contains only uppercase letters, digits and underscores.
- With **Secret value** selected, the value is masked after saving and cannot be viewed again. Names that look like passwords, keys or tokens are always saved masked.
- When an instance sets a variable with the same name, the instance's value wins. Variables the platform writes into instances (tenant ID, instance ID, license, single sign-on and so on) cannot be set here.
- Changes take effect after the instances restart. The dialog says how many tenants are affected.

## Manage tenant instances

The **Instances** tab lists every tenant instance with its node, version, state, last heartbeat, storage use (database, file storage and 30-day growth) and latest operation.

![The Instances tab of the operations monitor: each tenant instance's node, version, status and last heartbeat.](/assets/core/multi-tenant/platform-ops-instances.png)

- **Filter by node and sort by storage** to find the tenants that use the most on a node. Click a tenant to see its database size, file storage and seven-day active users over the last 30 or 90 days.
- **Restart** reloads the instance; it cannot be reached for a short time, and other instances on the same node are not affected. **Start** is for stopped instances.
- **Recover** and **Cancel**: when the previous operation was interrupted, continue it from where it stopped, or cancel it and start again.
- **Logs**: the instance's recent logs, with sensitive information masked.

An instance in the **Dormant** state is not running and starts automatically when someone visits it. A note under the list such as "N more instances do not belong to a tenant" usually means instances created directly in deployment management, bypassing the platform; they also use node resources.
