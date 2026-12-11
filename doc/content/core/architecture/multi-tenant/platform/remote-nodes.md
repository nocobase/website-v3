---
title: Connect remote nodes
metaDescription: Connect another server to the platform as a remote node from the operations monitor, choose whether it takes new tenants right away, check that it works, reconnect it or revoke its credential, and maintain nocobase-daemon on the node server.
---

Platform-hosted tenants run on the `Local Host` node, on the same server as the platform, by default. When you have more tenants, need more resources, or want to put some customers on a separate server, connect a remote node: install `nocobase-daemon` on another server, and once it registers with the platform you can provision tenants on that server. Tenants are still reached through the platform address, so customers never need to access the node directly.

The example below has the provider add a server named `lab-node-01`. Its internal address is `192.168.0.5` and its application service uses port `13101`. It is first connected without taking new tenants; after checking it, the provider opens it and provisions the new customer Fabrikam Lab on it.

## Before you start

- **A Linux server** with Node.js 24 or later (check with `node --version`) and `curl`.
- **The node can reach the platform address**, for example `https://tenants.example.com/main`. The node uses it to download the installer, register, and keep a management connection.
- **The platform can reach the node's application port**, through the node's internal or public address. Open this port in the node's firewall.
- **Version packages built for the node**: the operating system, CPU architecture and Node.js version must match the node's. See [Publish tenant application versions](publish-versions.md#prepare-the-version-package) for building.
- **A platform account that can connect nodes**, such as a super administrator or the preset **SRE** role.

When the platform uses HTTPS, the node verifies the platform's certificate. A platform that is only reachable over HTTP for now can still be connected, but the connection token and management traffic travel in plain text, so do this only on a trusted internal network.

> [!NOTE]
> The platform does not currently back up tenants on remote nodes. Plan how to back them up before connecting the node, and register an external backup on the platform before each upgrade; see [Tenants you back up yourself](backups.md#tenants-you-back-up-yourself).

## Connect the node

Sign in with the platform's real address (not `localhost` or `127.0.0.1`: the install command uses the platform address in your browser, and the node cannot reach the platform through those), open the **Deployment nodes** tab of the **Operations monitor**, and click **Connect remote node** at the top right.

The wizard has two steps: fill in the node configuration, then run the generated install command on the server.

### Fill in the node configuration

![Step 1: enter the node name, listening address, port and addresses.](/assets/core/multi-tenant/remote-node-wizard-prepare.png)

| Field | What to enter |
| --- | --- |
| Node name | The name shown in the platform, such as `lab-node-01` |
| Listen IP | The address the application service listens on. **0.0.0.0 · All interfaces** by default; to allow only a reverse proxy on the same machine, choose **A specific IP** and enter `127.0.0.1` |
| Port | The application service port, `13001` by default. Leave it empty to let the system choose, but use a fixed port when you enter an internal address |
| Internal address | The address the platform uses to reach the node on the internal network: `http://` or `https://` plus host and port, without a path, such as `http://192.168.0.5:13101` |
| Public address | The node's address on the internet, such as `https://apps.example.com` for a reverse proxy on the node |
| Allow an untrusted platform certificate | Only needed when the platform uses a self-signed certificate or is reached over HTTPS by IP address; the node then stops verifying the platform's certificate. Keep it off in production |

Enter at least one of the internal and public addresses; the wizard does not continue without one, since the platform reaches the node's tenants only through them and cannot provision tenants on a node without a reachable address. When both are set, the platform uses the internal address first and falls back to the public address when the internal one cannot be reached. When the node is reached through a reverse proxy, the proxy must forward the application paths, the health check path `/__live` and WebSocket.

These settings are written to `~/.nocobase-daemon/config.yml` on the node. To change them later on the node, see [Configuration file](#configuration-file).

### Run the install command on the server

Click **Next: install** and the wizard generates an install command. The command contains a one-time connection token that can be used once and is valid for 10 minutes; once it expires or is withdrawn, click **Generate a new command** and run the new one on the server. Closing the wizard withdraws a command that was not used.

Sign in to the node server as the user that will run `nocobase-daemon`, then paste and run the command. `nocobase-daemon` is installed in that user's home directory and does not need root. In the example the command looks like this, with `<connection token>` generated by the wizard:

```bash
curl -fsS --no-location https://tenants.example.com/main/api/deployment/daemon/dist/installScript | sh -s -- --server https://tenants.example.com/main --token <connection token> --name lab-node-01 --listen 0.0.0.0 --port 13101 --internal-address http://192.168.0.5:13101
```

The command checks the Node.js version, downloads `nocobase-daemon` from the platform and verifies its digest, installs it in `~/.local/share/nocobase-daemon`, writes the configuration, registers with the platform using the token, and starts it in the background. The last lines of output look like this:

```text
nocobase-daemon is installed: /home/nocobase/.local/bin/nocobase-daemon
Add /home/nocobase/.local/bin to your PATH to run nocobase-daemon from a shell: export PATH="/home/nocobase/.local/bin:$PATH"
Registered node tkkmh20pu9b0.
Daemon started.
```

Add `~/.local/bin` to your `PATH` as suggested so you can run the `nocobase-daemon` command directly.

### Choose whether to take new tenants right away

Back in the browser, the wizard detects the node and shows that `lab-node-01` registered, is waiting for its management connection and is starting its application service, then that it is connected, together with the state of its management connection, application service and addresses and the `nocobase-daemon` version. If the application service fails to start, the wizard asks you to run `nocobase-daemon logs` on the server to see why. If the platform cannot reach any of the node's entries, the wizard says "lab-node-01 is connected, but the platform cannot reach its entries, so no tenant can run here yet."; check the addresses, port and firewall as described in [Troubleshooting](#troubleshooting).

Once connected, **After connecting** offers two choices, with **Take new tenants now** selected by default:

- **Take new tenants now**: after you click **Done**, the node can be chosen when creating tenants.
- **Keep in maintenance**: after you click **Done**, the node shows as **In maintenance**, not enabled after connecting, and takes no new tenants; alerts are still sent. Use this to check the node, install backup tools or run load tests before opening it.

**View node** finishes the same way and opens the node's details.

In the example, the provider clears this option to check the node first.

**Done when**: the node appears in the Deployment nodes list with a **Remote** label; a node that takes new tenants is **Running**, and one that does not is **In maintenance**.

## Check that the node works

Click `lab-node-01` in the node list to open its details. A remote node's details have an extra **Remote connection** section compared with the local node.

Check these items in **Remote connection**:

| Item | Normal state | Meaning |
| --- | --- | --- |
| Management connection | Connected | `nocobase-daemon` keeps a connection with the platform. When it is lost, the node shows as disconnected: nothing can be deployed, upgraded or restarted on it, but applications already running on the node are not affected |
| Application service | Ready | The service that runs tenant applications on the node has started |
| Internal entry / public entry | Reachable | The platform can reach the node through this address. When an address is invalid or unreachable, the reason is shown next to it |
| New tenants | Takes new tenants | Shows that it does not take new tenants while in maintenance |
| nocobase-daemon version | Matches the platform | After the platform is upgraded, upgrade it on the node; see [Upgrade nocobase-daemon](#upgrade-nocobase-daemon) |

The node's CPU, memory and disk are reported by `nocobase-daemon` and show trends, capacity and alerts like the local node; see [Manage deployment nodes and instances](nodes.md#node-details).

When everything is fine, click **Exit maintenance**. The node then starts taking new tenants.

## Provision tenants on the remote node

When creating a tenant, choose `lab-node-01` in the **Deployment node** drop-down; for the other fields, see [Provision tenants](create-tenants.md). Remote nodes are marked "Not backed up by the platform" in the drop-down.

Only versions built for the chosen node's platform can be selected. After provisioning, the tenant's instance runs on `lab-node-01`, its address stays under the platform domain, and the platform forwards requests to the node.

## Reconnect or revoke the credential

The **⋯** menu at the top right of the node details has two actions:

- **Reconnect**: opens the connection wizard with the node's current settings and generates a new install command. After you run it on the node server, the node connects to the platform again; its node ID and the instances on it stay the same. Use it to resume after revoking the credential, after reinstalling on the same server, or to change the node's addresses and port.
- **Revoke credential**: the node disconnects from the platform immediately, and until it is reconnected nothing can be deployed, upgraded, restarted or reconfigured on it. The dialog says how many tenants are on the node, and you type the node name to confirm. Use it when a server is retired or the credential may have leaked.

Revoking the credential does not stop the applications on the node or remove the node from the platform: the tenants keep running. The node shows as unavailable because its credential has been revoked, and the top of its details offers **Reconnect**.

## Maintain the node server

`nocobase-daemon` is the background program installed on a remote node: it connects to the platform, reports resources and runs the tenant applications on the node. After connecting, change the node configuration, set up start at boot or upgrade it on the node server, as the user that installed it.

### Configuration file

The configuration file is `~/.nocobase-daemon/config.yml` in the running user's home directory by default. The same directory also holds the node credential, logs and the data of the tenant applications on the node; back it up and do not delete it.

To keep `~/.nocobase-daemon` somewhere else, set the environment variable `NOCOBASE_DAEMON_HOME` before running any `nocobase-daemon` command. One directory can be connected to only one platform; to connect the same server to another platform, use another `NOCOBASE_DAEMON_HOME` for it.

The example node's configuration file:

```yaml
schemaVersion: 1
server:
  url: https://tenants.example.com/main
  tls:
    allowUntrusted: false
node:
  name: lab-node-01
  appHost:
    type: in-process
    listen: 0.0.0.0
    port: 13101
    directory: hosts/default
  addresses:
    internal: http://192.168.0.5:13101
    public: null
```

| Setting | Description |
| --- | --- |
| `server.url` | The platform address, including the `/main` path. It must be the platform the node registered with |
| `server.tls.allowUntrusted` | Whether to skip verifying the platform's certificate; applies only to HTTPS. Keep it `false` in production |
| `node.name` | The node name shown in the platform. It is not the node ID; changing it does not change which instances belong to the node |
| `node.appHost.type` | Always `in-process` |
| `node.appHost.listen` | The listening address of the application service. When omitted, it listens only on `127.0.0.1` |
| `node.appHost.port` | The port of the application service. When omitted, the system chooses one, which may change on each start |
| `node.appHost.directory` | The run and data directory of the tenant applications, relative to `~/.nocobase-daemon`. Do not change it |
| `node.addresses.internal` | The internal address the platform uses to reach the node: `http://` or `https://` plus host and port, without a path. `null` means not set |
| `node.addresses.public` | The public address the platform uses to reach the node, in the same format |

### Restart after changing the configuration

After changing `config.yml`, restart `nocobase-daemon`:

```bash
nocobase-daemon stop
nocobase-daemon start
```

After the restart, the node reports the new configuration, the platform probes the addresses again, and the listening address and entry states in the node details update. The tenant applications on this node stop while it is stopped, so first [put the node into maintenance](nodes.md#enter-and-exit-maintenance) and do this in a maintenance window.

You can also click **⋯ → Reconnect** in the node details on the platform, change the addresses and port in the wizard, and run the newly generated command on the node.

### Common commands

| Command | What it does |
| --- | --- |
| `nocobase-daemon status` | Shows whether it is running and the application service state; normally prints `Daemon running. App Host ready on port 13101.` |
| `nocobase-daemon status --json` | Prints the status as JSON for monitoring scripts, such as `{"running":true,"hostReady":true,"port":13101}` |
| `nocobase-daemon logs` | Shows the latest part of the background log |
| `nocobase-daemon stop` | Stops `nocobase-daemon`; the tenant applications on the node stop with it |
| `nocobase-daemon start` | Starts it in the background |
| `nocobase-daemon start --foreground` | Runs it in the foreground, for process managers such as systemd |
| `nocobase-daemon update --check` | Checks whether the platform offers a new version |
| `nocobase-daemon update` | Upgrades to the new version the platform offers |

### Start at boot

The background process started by the install command does not start again after the server reboots. To start it at boot, first stop the background process with `nocobase-daemon stop`, then let systemd or a similar tool run it in the foreground. For the running user `nocobase`:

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

### Upgrade nocobase-daemon

New versions of `nocobase-daemon` are released with the platform. After [upgrading the platform](run.md#upgrade-the-platform), run on each remote node:

```bash
nocobase-daemon update --check
nocobase-daemon update
```

`update` downloads and verifies the new version from the platform, then switches to it and keeps the previous version. A running `nocobase-daemon` finishes its current work and restarts in the background, and the tenant applications on the node restart with it, so do this in a maintenance window. Afterwards, the nocobase-daemon version in the node details updates.

## Troubleshooting

Problems while connecting:

| Symptom | What to do |
| --- | --- |
| The wizard says the address points to the platform's own machine | You opened the platform through `localhost` or `127.0.0.1`. Sign in with a platform address the node can reach (a domain name or internal IP), then connect again |
| The wizard says the platform is reached over HTTP | The node will connect to the platform in plain text. Outside a trusted internal network, set up HTTPS for the platform |
| The wizard says the node cannot reach the platform through this address | When the HTTPS platform is opened by IP address, open it by domain name instead, or turn on **Allow an untrusted platform certificate** |
| The wizard says the command no longer works | Click **Generate a new command** and run the new command on the server |
| The install command asks for Node.js 24 | Install Node.js 24 or later on the node, make sure `node` is on the `PATH`, then run it again |
| Certificate verification fails during installation or registration | Give the platform a trusted certificate; only in test environments, turn on **Allow an untrusted platform certificate** |
| The wizard keeps waiting for the management connection and application service | Run `nocobase-daemon status` and `nocobase-daemon logs` on the node to see why; a port already in use is common |

Problems after connecting:

| Symptom | What to do |
| --- | --- |
| The node shows as disconnected | Run `nocobase-daemon status` on the node and, if it is not running, `nocobase-daemon start`; if it stays disconnected, check that the node can reach the platform address |
| The node shows as unavailable, or an entry is unreachable | Check the node's firewall, listening address and port, and whether the reverse proxy forwards the application paths, `/__live` and WebSocket, then click **Check again** in the node details |
| The application service shows as failed | If the port is in use, free it or change the port in the node's `config.yml` and restart `nocobase-daemon`. For other causes, check `nocobase-daemon logs` |
| The node cannot be chosen when creating a tenant | Hover over the state label next to the node in the drop-down to see why, such as maintenance, a lost connection or not enough memory. If no version can be chosen, check that the version's build target matches the node |
| `nocobase-daemon status` says it is not running | Run `nocobase-daemon start`, then check `nocobase-daemon logs` for why it stopped |
| Running the install command reports `This Daemon home belongs to a different Main` | This directory is already connected to another platform. Set a new `NOCOBASE_DAEMON_HOME` and run it again |
| The node shows as disconnected after the server reboots | A process started by the install command does not start at boot; let systemd run it as described in [Start at boot](#start-at-boot) |
