---
title: Manage deployment nodes and instances
metaDescription: In the operations monitor, view each deployment node's state, resources and capacity, set the default node, enter maintenance, configure node variables, manage tenant instances, and handle nodes that run out of resources and deployment operations that need approval.
---

Platform-hosted tenant instances run on **deployment nodes**. The platform includes a local node, `Local Host`, which runs on the same server as the platform. When you need more resources, or want to put some customers on a separate server, [connect remote nodes](remote-nodes.md). Nodes and instances are viewed and managed in the **Operations monitor**.

## Operations monitor

The **Operations monitor** shows how things are running and what needs attention:

| Tab | Contents | Details |
| --- | --- | --- |
| Deployment nodes | Each node's state, resources and capacity; entering maintenance, setting the default node and connecting remote nodes | [The node list](#the-node-list), [Connect remote nodes](remote-nodes.md) |
| Instances | The state and storage use of every tenant instance, where you can view logs, restart, start and recover | [Instances](#instances) |
| Alerts | Alerts about instances, nodes, resources, licenses and backups, plus alert settings and silences | [Configure alerts and notifications](alerts.md) |
| Pending approvals | Deployment operations waiting for approval on nodes that require it; shown only when there are some | [Approve deployment operations](#approve-deployment-operations) |

## The node list

Open the **Operations monitor**. The **Deployment nodes** tab lists every node.

![The Deployment nodes tab of the operations monitor: counts of nodes, nodes needing attention and hosted tenants at the top, each node's state and resources below.](/assets/core/multi-tenant/platform-ops-nodes.png)

The three cards at the top count the nodes (how many are running, in maintenance and remote), the nodes that need attention (unavailable, disconnected or with resource alerts), and the hosted tenants and instances. You can filter the list by state and search by node name or address; with **Problems first** as the order, nodes that need attention come first.

Each node shows its state, number of tenants, CPU, memory, disk and whether platform backups are available; you can **Enter maintenance** directly at the end of the row. Resources are updated every minute. A remote node's resources are reported by `nocobase-daemon` on the node; while it is disconnected, the last reading and its time are shown.

### Node states

Click the question mark next to the state at any time to read the explanation.

| State | Meaning | Can new tenants use it |
| --- | --- | --- |
| Running | The node is healthy | Yes |
| Disconnected | The platform cannot reach the remote node's management connection. Its applications are still reachable, but nothing can be deployed, upgraded or restarted, and its resource data stops updating | No |
| Unavailable | The applications on the node cannot be reached, the remote node is offline, or its credential has been revoked. Every tenant on it is affected; deal with it quickly. Once the applications can be reached again, it returns to running after two successful checks in a row; after the credential is revoked, [reconnect](remote-nodes.md#reconnect-or-revoke-the-credential) the node | No |
| In maintenance | Set manually by operations, or a remote node connected without taking new tenants yet. Existing tenants keep running; no new tenants are accepted | No |

The list states the reason under each state. For an unavailable node, it says whether the applications cannot be reached, the node is offline or its credential has been revoked, and for how long. For a disconnected node, it says how long the connection has been down, and for a node in maintenance, who started it and when. When a running node cannot start one more tenant, it says whether memory is short or the limit is reached.

### The platform backup column

The **Platform backup** column says whether the platform can back up the tenants on the node:

- **Tools ready**: the local node has the database command-line tools that backups need.
- **Missing pg_dump** and similar: tenants on PostgreSQL or MySQL need the matching tools on the node, otherwise their platform backups fail. PostgreSQL needs `pg_dump`, `pg_restore` and `psql`; MySQL needs `mysqldump` and `mysql`.
- **Not supported**: a remote node. The platform does not currently back up tenants on remote nodes; back them up yourself and register the backups; see [Tenants you back up yourself](backups.md#tenants-you-back-up-yourself).

## Node details

Click a node's name to open its details.

![The details of Local Host: resource trend, capacity, top 5 tenants by storage and node information, with Enter maintenance at the top right.](/assets/core/multi-tenant/platform-node-detail.png)

| Section | Contents |
| --- | --- |
| Resource trend | How CPU, memory and disk change. **24 hours** has one point every 5 minutes; **7 days** has one point an hour for CPU and memory and one a day for disk. Collection starts when the platform starts |
| Capacity | Free memory, and whether another tenant can start; if not, why |
| Top 5 by storage | The hosted tenants with the most database and file storage combined, and their growth over the last 30 days. Click **View all** to open the **Instances** tab sorted by storage |
| Node information | Node ID, type, address, application service state, listening address, data directory and last report time |

When a node has a problem, a card at the top of its details states the problem, how many tenants are affected and what to do, with the matching actions:

- **Offline, or applications cannot be reached**: steps to check `nocobase-daemon` or the entry address on the node server, with **Recheck** and **View affected tenants**.
- **Credential revoked**: click **Reconnect** to manage the node again.
- **Disconnected**: the commands to check and start `nocobase-daemon`.
- **Short of memory or at the limit**: disable tenants no longer used, add memory, or create new tenants on another node.
- **Resource alerts**: for example, clean up data or add disk space when the disk is nearly full.

While a node is offline or its credential is revoked, the resource trends say since when no new data has arrived.

The **Configuration** note in Node information tells you where to change the listening address, port and data directory: for the local node, in the platform's `config.yml` (`deployment.nodes.<node ID>`), then restart the platform; for a remote node, in `~/.nocobase-daemon/config.yml` on the node's server; see [Configuration file](remote-nodes.md#configuration-file). After changing it, click **Check again** to probe the node again immediately.

### Whether another tenant can start

Every minute, the platform decides for each node whether another tenant can start on it. All three conditions must hold:

- The node is running, not in maintenance, unavailable or disconnected.
- There is enough free memory to start one more tenant. Dormant tenant instances use no memory, but they start automatically when someone visits them, so the platform first reserves memory for each dormant tenant.
- The number of tenants on the node has not reached its running limit.

Otherwise, the **Capacity** card states the reason, for example that free memory is not enough to start another tenant (with memory reserved for 3 dormant tenants). When creating a tenant, the node shows as not selectable.

## Set the default node

Click **Set as default node** at the top right of a running node's details. It is then selected by default when creating a tenant, and can still be changed. While the default node is in maintenance, unavailable, disconnected or short of memory, new tenants select the **Recommended** node instead, the selectable node with the most free memory. When no default node is set, the recommendation is also based on free memory.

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

## Instances

The **Instances** tab lists every tenant instance with its node, version, state, last heartbeat, storage use (database, file storage and 30-day growth) and latest operation.

![The Instances tab of the operations monitor: each tenant instance's node, version, status and last heartbeat.](/assets/core/multi-tenant/platform-ops-instances.png)

- **Filter by node and sort by storage** to find the tenants that use the most on a node. Click a tenant to see its database size, file storage and seven-day active users over the last 30 or 90 days.
- **Restart** reloads the instance; it cannot be reached for a short time, and other instances on the same node are not affected. **Start** is for stopped instances.
- **Recover** and **Cancel**: when the previous operation was interrupted, continue it from where it stopped, or cancel it and start again.
- **Logs**: the instance's recent logs, with sensitive information masked.

An instance in the **Dormant** state is not running and starts automatically when someone visits it. A note under the list such as "N more instances do not belong to a tenant" usually means instances created directly in deployment management, bypassing the platform; they also use node resources.

## When a node runs out of resources

When a node cannot start another tenant, these operations are refused straight away. The platform does not queue and wait, and does not take tenants in use offline to make room:

- creating a tenant, including a test tenant;
- resuming a suspended tenant (when its instance needs to start again);
- starting a stopped instance, or restarting a stopped or failed instance.

When an operation is refused, the dialog explains why and what to do, and people with access to the Operations monitor can click **View node**. You can:

1. choose another node with free memory for a new tenant;
2. suspend tenants that are no longer used to free memory, then try again;
3. add memory to the node;
4. if the node is in maintenance, unavailable or disconnected, wait until it recovers or leaves maintenance, then try again.

For running out of resources during provisioning, see [When provisioning fails](create-tenants.md#when-provisioning-fails).

## Approve deployment operations

When a node requires approval (its node information shows that deployments need approval), installing, upgrading, starting, stopping, restarting, backing up and restoring on that node must be approved by another person with permission to approve deployment operations. While operations are waiting, a **Pending approvals** tab appears in the **Operations monitor**, where you approve or reject them.

- You cannot approve an operation you started, but you can withdraw it.
- When rejecting, enter a reason; the person who started the operation is notified. The dialog explains what rejecting does, for example rejecting an upgrade restarts the instance on its current version.
- People who can approve are notified when a new operation is waiting.
