---
title: nocobase-daemon reference
metaDescription: The configuration file, settings, common commands, start at boot and upgrades of nocobase-daemon on remote nodes.
---

`nocobase-daemon` is the background service on a remote node: it registers with the platform, keeps the management connection, reports resources, and runs tenant applications on the node. For connecting a node, see [Connect remote nodes](remote-nodes.md); this page covers configuring and maintaining it on the node server afterwards.

Run the commands below on the node server as the user that installed it.

## Configuration file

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

## Common commands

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

## Start at boot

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

## Upgrade nocobase-daemon

New versions of `nocobase-daemon` are released with the platform. After [upgrading the platform](run.md#upgrade-the-platform), run on each remote node:

```bash
nocobase-daemon update --check
nocobase-daemon update
```

`update` downloads and verifies the new version from the platform, then switches to it and keeps the previous version. A running `nocobase-daemon` finishes its current work and restarts in the background, and the tenant applications on the node restart with it, so do this in a maintenance window. Afterwards, the nocobase-daemon version in the node details updates.

## Problems on the node

| Symptom | What to do |
| --- | --- |
| `nocobase-daemon status` says it is not running | Run `nocobase-daemon start`, then check `nocobase-daemon logs` for why it stopped |
| The application service fails to start | If the port is in use, free it or change the port in `config.yml` and restart. For other causes, check `nocobase-daemon logs` |
| Running the install command reports `This Daemon home belongs to a different Main` | This directory is already connected to another platform. Set a new `NOCOBASE_DAEMON_HOME` and run it again |
| The node shows as disconnected after the server reboots | A process started by the install command does not start at boot; let systemd run it as described in [Start at boot](#start-at-boot) |
