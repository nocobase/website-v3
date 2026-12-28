---
title: Deployment nodes
metaDescription: "Operate local and remote deployment nodes in the NocoBase Multi-tenant Platform: monitor node states and maintenance mode, manage instances, migrate tenants across nodes, and attach, maintain, and troubleshoot remote nodes."
minimumEdition: enterprise
---

Every platform-hosted tenant runs on a **deployment node**. The platform includes a built-in `Local Host` node; when memory or disk grows tight or specific customers need dedicated servers, attach Linux remote nodes while keeping browser access on the unified platform domain.

Open **Operations monitor › Deployment nodes** to see every local and remote node's status, hosted instance count, live CPU/memory/disk usage, and database backup tool readiness:

![Operations monitor › Deployment nodes showing local, maintenance, and remote node statuses, hosted instance counts, live resource metrics, and backup tool checks](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## Node status and maintenance mode

- **Four node states**: **Running** (accepts new tenants), **Maintenance** (stops new tenants without interrupting running ones), **Disconnected** (remote control link dropped—running apps stay reachable, but deploy/upgrade/restart are blocked), and **Unavailable** (entry unreachable, host offline, or credentials revoked—tenants are impacted).
- **Maintenance mode & node settings**: Click any node to view resource curves, remaining capacity, and top 5 local disk consumers, **Set as default node**, configure **Node variables** (inject shared env vars like `SMTP_HOST` across instances on that node; restart instances to apply), or click **Enter maintenance** before patching or daemon updates (silences alerts by default without interrupting running tenants).

## Manage node instances

Under **Operations monitor › Instances**, filter all hosted instances (including standalone non-tenant instances) by node or state, sort by database or file size, and run **Logs** (sanitized, super admin only), **Trends**, **Start / Stop / Restart**, or **Resume / Cancel**. Stopping an instance frees node memory while preserving all data.

| Instance state | Meaning and next step |
| --- | --- |
| **Running** | Running actively or sleeping on demand (wakes automatically on traffic) |
| **Stopped** | Manually stopped or tenant disabled; click **Start** when needed |
| **Unknown** | Remote node control link dropped while app entry remains reachable; check `nocobase-daemon` and network |
| **Offline** | Unexpected failure, missed heartbeats, or unavailable node; inspect **Logs** or node details |

> **Making room when memory is low**: Capacity checks also reserve memory for sleeping instances and reject starts rather than evicting running customers. Starting or restarting an instance from **Instances** when memory is short opens a guided dialog to stop idle instances and retry immediately.

## Migrating tenants across nodes

When scaling out, retiring a server, or recovering from an unreachable remote node, open a hosted tenant's detail view and click **Migrate to another node**:

- **Online migration**: Pick a target node with matching architecture, sufficient free memory, and access to the tenant's external database. The tenant enters brief maintenance during the move; SQLite data moves with the app and files while external databases stay in place, and the old copy is cleaned up automatically after switchover (if uncopied local backups remain on the source node, download them first).
- **Offline recovery migration**: If a remote node is unreachable, select a complete backup synced to platform storage to restore and move a running tenant onto another healthy node (confirm the old copy is stopped and will not resume on its own; offline migrations do not offer one-click move-back).

## Attach a remote node

When single-host memory or disk grows tight, or specific customers need dedicated servers, add Linux remote nodes anytime (prepare a server with Node.js 24+, `curl`, and network reachability to the platform):

1. **Sign in using the platform's public domain** and click **Connect remote node**.
2. Enter the node name, app port, and **private / public address** (when both are set, the platform prefers private and falls back to public) to generate a **10-minute one-time install command**.
3. Run the install command as a regular Linux user on the target server to install and start the node daemon. Once the wizard confirms probes pass, choose **Take new tenants now** or **Stay in maintenance** (handy while setting up autostart).

> [!NOTE] Remote node considerations
> - Tenant version packages must match the remote node's OS, CPU architecture, and Node.js version to provision tenants on that node.
> - In production, supervise the node daemon under a system service (such as `systemd`) for autostart on reboot, and never delete the node's config or tenant data directory.
> - Remote-node tenants using SQLite, PostgreSQL, KingbaseES, or MySQL also receive automated platform backups synced back to platform storage by default (downloadable or usable for offline recovery if the node goes down); for other external databases, maintain external backups and [record external backups](backups-and-alerts.md#record-external-backups) before upgrades.

## Maintain remote nodes

Stopping or upgrading the node daemon restarts tenants hosted on that node—click **Enter maintenance** first, then exit maintenance afterward. From the **⋯** menu on node details, you can also run **Reconnect** (keeps node ID and instances after IP/port changes or rebuilds) or **Revoke credential** (severs management immediately without stopping running tenants).

| Symptom | Fix |
| --- | --- |
| `This Daemon home belongs to a different Main` | Directory is bound to another platform; set a new `NOCOBASE_DAEMON_HOME` |
| App host unhealthy or stuck starting | Inspect daemon status and logs on the node server; usually a port conflict |
| Node shows **Disconnected** after reboot | Autostart is not configured; supervise the node daemon with `systemd` or another init service |
| Node shows **Unavailable** or entry unreachable | Curl `<node-address>/__live` from the platform host (expects `{"status":"ok"}`), check firewall/proxy, then click **Re-check** |

## Related documentation

- Monitor node availability, resource thresholds, and maintenance silences: [Backups & alerts](backups-and-alerts.md)
- Provision, migrate, and manage customer instances on these nodes: [Tenant management](tenants.md)
- Platform upgrade flow and external health probe endpoints: [Deployment & initial setup](deploy.md)
