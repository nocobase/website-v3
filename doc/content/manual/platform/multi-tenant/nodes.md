---
title: Deployment nodes
metaDescription: "Operate local and remote deployment nodes in the NocoBase Multi-tenant Platform: monitor node states, maintenance mode, approval queues, instance management and making room, and attaching, maintaining, and troubleshooting remote nodes."
minimumEdition: enterprise
---

Every platform-hosted tenant runs on a **deployment node**. The platform includes a built-in `Local Host` node; when memory or disk grows tight or specific customers need dedicated servers, attach Linux remote nodes while keeping browser access on the unified platform domain.

Open **Operations monitor › Deployment nodes** to see every local and remote node's status, hosted instance count, live CPU/memory/disk usage, and database backup tool readiness:

![Operations monitor › Deployment nodes showing the four tabs (Deployment nodes, Instances, Alerts, Pending approvals), node status, live resource metrics, and backup tool checks](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## Node status, maintenance mode, and approvals

- **Four node states**: **Running** (accepts new tenants), **Maintenance** (stops new tenants without interrupting running ones), **Disconnected** (remote control link dropped—running apps stay reachable, but deploy/upgrade/restart are blocked), and **Unavailable** (entry unreachable, host offline, or credentials revoked—tenants are impacted).
- **Maintenance mode & node settings**: Click any node to view resource curves, remaining capacity, and top 5 local disk consumers, **Set as default node**, configure **Node variables** (inject shared env vars like `SMTP_HOST` across instances on that node; restart instances to apply), or click **Enter maintenance** before patching or daemon updates (silences alerts by default without interrupting running tenants).
- **Pending approvals**: When a node enables deployment approval, creates, upgrades, stops, and config changes queue under **Operations monitor › Pending approvals** for a second authorized operator to approve.

## Manage node instances

Under **Operations monitor › Instances**, filter all hosted instances (including standalone non-tenant instances) by node or state, sort by database or file size, and run **Logs** (sanitized, super admin only), **Trends**, **Start / Stop / Restart**, or **Resume / Cancel**. Stopping an instance frees node memory while preserving all data.

| Instance state | Meaning and next step |
| --- | --- |
| **Running** | Running actively or sleeping on demand (wakes automatically on traffic) |
| **Stopped** | Manually stopped or tenant disabled; click **Start** when needed |
| **Unknown** | Remote node control link dropped while app entry remains reachable; check `nocobase-daemon` and network |
| **Offline** | Unexpected failure, missed heartbeats, or unavailable node; inspect **Logs** or node details |

> **Making room when memory is low**: Capacity checks also reserve memory for sleeping instances and reject starts rather than evicting running customers. Starting or restarting an instance from **Instances** when memory is short opens a guided dialog to stop idle instances and retry immediately.

## Attach a remote node

Prepare a Linux server with **Node.js 24+** and `curl`, network reachability to the platform (firewall open on the node's app port), and tenant version packages matching the node's OS, CPU architecture, and Node.js version.

1. **Sign in using the platform's public domain** (never `localhost`) and click **Connect remote node**.
2. Enter node name, listen IP (default `0.0.0.0`), port (default `13001`), and **private / public address** (when both are set, the platform prefers private and falls back to public; proxies must forward `/__live` and WebSockets).
3. Generate the **10-minute one-time install command** and run it as a regular Linux user on the target server:

   ```bash
   curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- \
     --server https://tenants.example.com/main --token <connection-token> \
     --name lab-node-01 --listen 0.0.0.0 --port 13101 --internal-address http://192.168.0.5:13101
   ```

4. Return to the wizard to confirm probes pass, then choose **Take new tenants now** or **Stay in maintenance** (recommended while setting up autostart).

> Remote-node tenants are not yet backed up automatically; plan external backups and [record external backups](backups-and-alerts.md#record-external-backups) before upgrades.

## Maintain remote nodes

### Config, commands, and autostart

Configuration, credentials, and tenant data live alongside `~/.nocobase-daemon/config.yml` (back up and never delete; set `NOCOBASE_DAEMON_HOME` for a custom path). Common commands: `nocobase-daemon status` (supports `--json`), `logs`, `stop` / `start`, `update --check` / `update` (enter maintenance before stopping or upgrading, as tenants on the node restart).

The background process started during install does not start on reboot. In production, run `nocobase-daemon stop`, then supervise it via `/etc/systemd/system/nocobase-daemon.service` (example for user `nocobase`):

```ini
[Unit]
Description=NocoBase Daemon
After=network-online.target
Wants=network-online.target

[Service]
User=nocobase
ExecStart=/home/nocobase/.local/bin/nocobase-daemon start --foreground
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Enable with `sudo systemctl daemon-reload && sudo systemctl enable --now nocobase-daemon`. When upgrading under `systemd`, stop the service, run `nocobase-daemon update`, then start the service again.

### Reconnect, revoke credentials, and troubleshooting

From the **⋯** menu on node details, use **Reconnect** (keeps node ID and instances after IP/port changes or rebuilds) or **Revoke credential** (severs management immediately without stopping running tenants).

| Symptom | Fix |
| --- | --- |
| `This Daemon home belongs to a different Main` | Directory is bound to another platform; set a new `NOCOBASE_DAEMON_HOME` |
| App host unhealthy or stuck starting | Run `nocobase-daemon status` and `logs`; usually a port conflict |
| Node shows **Disconnected** after reboot | Configure `systemd` autostart as above |
| Node shows **Unavailable** or entry unreachable | Curl `<node-address>/__live` from the platform host (expects `{"status":"ok"}`), check firewall/proxy, then click **Re-check** |
