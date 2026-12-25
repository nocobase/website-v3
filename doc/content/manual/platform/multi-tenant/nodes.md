---
title: Deployment nodes
metaDescription: "Operate local and remote deployment nodes in the NocoBase Multi-tenant Platform: monitor node status, maintenance mode, and deployment approvals, manage node instances and free memory, and attach, maintain, and troubleshoot remote nodes."
minimumEdition: enterprise
---

Every platform-hosted tenant runs on a **deployment node**. The platform includes a built-in `Local Host` node on the same server; when you need more memory, disk space, or customer-level server isolation, attach Linux remote nodes while keeping browser access routed through the platform domain.

Nodes and instances are managed under **Operations monitor**, across four tabs: **Deployment nodes, Instances, Alerts, and Pending approvals**.

![Operations monitor › Deployment nodes showing the four tabs (Deployment nodes, Instances, Alerts, Pending approvals), node status, live resource metrics, and backup tool checks](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-nodes.webp)

## Node status, maintenance mode, and approvals

**Operations monitor › Deployment nodes** updates every minute with node status, hosted instance counts, live CPU / memory / disk metrics, and database backup tool checks:

| Node status | Meaning | Accepts new tenants |
| --- | --- | --- |
| **Running** | Healthy and reachable | Yes (when memory and instance limits allow) |
| **Maintenance** | Placed in maintenance manually or held on attach; existing tenants continue running | No |
| **Disconnected** | Management connection to the remote node dropped; running apps stay reachable, but deploy/upgrade/restart are blocked | No |
| **Unavailable** | App entry unreachable, node offline, or remote credentials revoked; tenants on the node are impacted | No |

### Maintenance mode and freeing capacity

Click any node to inspect 24-hour / 7-day resource charts, remaining capacity for starting new tenants, and the top 5 tenants by local disk usage (local files and SQLite only; not yet supported on remote nodes), plus key node controls:

- **Set as default node**: Pre-selected when provisioning new tenants; if unavailable, the wizard automatically recommends the running node with the most free memory.
- **Enter / exit maintenance**: Before OS patching, disk expansion, or daemon upgrades, click **Enter maintenance**. The node stops accepting new tenants and silences node/tenant alerts by default **without interrupting running tenants**. Click **Exit maintenance** when finished.
- **Node variables**: Under **Advanced · Node variables** at the bottom of node details, inject shared environment variables (such as `SMTP_HOST`) into all instances on that node. Sensitive values are masked; instance-level variables take precedence, and changes require restarting instances.
- **Capacity guards & making room**: Capacity checks also reserve memory for sleeping instances. When memory is insufficient, the platform rejects new starts instead of evicting active customers. When starting or restarting an instance from **Instances**, a guided dialog lets you stop idle instances to free memory and retry immediately.

### Pending deployment approvals

When **deployment approval** is enabled on a production node, create, upgrade, stop, and configuration changes targeting that node queue under **Operations monitor › Pending approvals** and require approval from **another** authorized operator (requesters cannot self-approve).

## Manage node instances

Switch to **Operations monitor › Instances** (or click an instance count on any node) to filter instances by node or status and sort by database size, file storage, or 30-day growth. Standalone instances not tied to a tenant are also listed and labeled so counts match node totals.

### Start, stop, restart, and logs

Each row's action column provides role-gated controls:

- **Logs**: Inspect sanitized runtime logs (super admin only); click **Deployment logs** under Last operation to inspect step-by-step deploy or upgrade logs.
- **Trends**: View 30/90-day database, file storage, and 7-day active user charts.
- **Start / Stop / Restart**: Manually **stopping** an instance frees node memory while preserving databases and files (the tenant stays enabled and can be started anytime); **restarting** briefly pauses only that tenant. For inactive customers, [disable the tenant](tenants.md#disable-restore-and-recycle-bin) instead so the license is also suspended.
- **Resume / Cancel**: Continue or cancel an interrupted deployment or upgrade.

### Stopped vs. abnormal states

| Instance state | Meaning and next step |
| --- | --- |
| **Running** | Actively running or sleeping on demand (wakes automatically on traffic) |
| **Stopped** | Manually stopped or tenant disabled; expected offline state—click **Start** when needed |
| **Unknown** | Remote node management connection dropped while the app entry remains reachable. Check `nocobase-daemon` and network connectivity on the remote node |
| **Offline** | Unexpectedly down: crashed process, missed heartbeats, or unavailable node. Check **Logs** or the host node status |

## Attach a remote node

### Prerequisites

- A Linux server with **Node.js 24+** and `curl`.
- The node can reach the platform URL (for installation, registration, and the management link), and the platform can reach the node's app port over its internal or public address (firewall open).
- Tenant release archives match the node's OS, CPU architecture, and Node.js major version.

> [!NOTE] Backup scope on remote nodes
> The platform does not yet run automatic backups or automatic restore on failure for remote-node tenants. Plan external backups before onboarding tenants onto a remote node and [register external backups](backups-and-alerts.md#register-external-backups) prior to upgrades.

### Run the install command and verify

1. **Sign in via the platform's public domain** (never `localhost` or `127.0.0.1`, because the install command embeds the browser's current platform URL) and click **Attach remote node** under **Operations monitor › Deployment nodes**.
2. Enter the node name, listen IP (default `0.0.0.0`), app port (default `13001`), and an **internal and/or public address** (at least one required; when both are set, the platform prefers internal and falls back to public. If behind a reverse proxy, forward app paths, `/__live`, and WebSockets).
3. Click **Next: Install** to generate a **one-time install command valid for 10 minutes**, and run it on the target server as the non-root Linux user that will run the daemon:

   ```bash
   curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- \
     --server https://tenants.example.com/main \
     --token <connection-token> \
     --name lab-node-01 \
     --listen 0.0.0.0 \
     --port 13101 \
     --internal-address http://192.168.0.5:13101
   ```

4. The script installs `nocobase-daemon`, writes config, registers the node, and starts it in the background. Add `~/.local/bin` to your `PATH` as printed.
5. Return to the wizard to confirm management connection, app host readiness, and entry reachability, then choose **Accept new tenants immediately** or **Keep in maintenance** (recommended while setting up `systemd` and verifying backups).

## Maintain remote nodes

### Config file, daemon commands, and autostart

Node configuration lives at `~/.nocobase-daemon/config.yml` alongside credentials, logs, and tenant data—back it up and never delete it. To use a custom path or attach one host to multiple platforms, set `NOCOBASE_DAEMON_HOME`.

Common daemon commands:

| Command | Purpose |
| --- | --- |
| `nocobase-daemon status` | Check daemon and app host readiness (add `--json` for monitoring scripts) |
| `nocobase-daemon logs` | Show recent daemon logs |
| `nocobase-daemon stop` / `start` | Stop or start in the background (stopping also stops tenants on the node—enter maintenance first) |
| `nocobase-daemon update --check` / `update` | Check for and install the latest daemon version served by the platform |

The background process started during install does **not** survive server reboots. For production, stop it with `nocobase-daemon stop` and supervise it in the foreground via `systemd` (example for user `nocobase` at `/etc/systemd/system/nocobase-daemon.service`):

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

Enable the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now nocobase-daemon
```

> When managed by `systemd`, upgrade `nocobase-daemon` by running `sudo systemctl stop nocobase-daemon`, then `nocobase-daemon update`, then `sudo systemctl start nocobase-daemon` so it stays under `systemd` control.

### Reconnect and revoke credentials

From the **⋯** menu on a remote node's detail page:

- **Reconnect**: Pre-fills existing settings and generates a fresh install command. Running it reconnects the node while keeping the same node ID and tenant assignments (useful for address/port changes, reinstalls, or recovery after revocation).
- **Revoke credentials**: Immediately severs the management connection and blocks deploy/upgrade/restart actions **without stopping running tenants**. Use when decommissioning a server or if credentials may be compromised.

### Common troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `This Daemon home belongs to a different Main` | The daemon directory is already bound to another platform; set a separate `NOCOBASE_DAEMON_HOME` |
| Stuck on "Starting app host" or app host unhealthy | Run `nocobase-daemon status` and `nocobase-daemon logs`; most commonly caused by a port conflict |
| Node shows **Disconnected** after server reboot | Daemon was not configured for autostart; supervise it with `systemd` |
| Node shows **Unavailable** or entry unreachable | Curl `<node-address>/__live` from the platform host (expects `{"status":"ok"}`); check firewall rules, listen IP, and proxy forwarding for `/__live` and WebSockets, then click **Re-check** (two consecutive successes restore Running) |
| Cannot select the node or version when creating a tenant | Hover the node status badge for the blocker (maintenance, disconnected, low memory); if a version is greyed out, verify its target OS/arch/Node.js matches the node |

## Related docs

- Deploy and upgrade the platform itself: [Deployment & initial setup](deploy.md)
- Backup tools, external backup registration, and alerts: [Backups & alerts](backups-and-alerts.md)
