---
title: nocobase-runner CLI reference
metaDescription: Install and manage the nocobase-runner background service, inspect tools and models, configure environment variables and disk policies, view logs, and upgrade or uninstall runners.
---

`nocobase-runner` is the daemon running on each runtime machine. It receives tasks and sessions dispatched by Studio, invokes local coding tools, and streams status updates and logs back to the server. Use [nb-studio](cli.md) to manage projects and tasks; use `nocobase-runner` to maintain the runner itself.

Always run commands on the runner machine as the **same system user that runs the runner service**. Every command except streaming log commands supports `--json` for structured output, and you can inspect all flags via `nocobase-runner <subcommand> --help`.

## Installation and service management

### Registration and connecting multiple Studios

For initial setup, open **Agent management › Runtimes** in Studio and click **Add runtime** to generate the one-line install command. See [Runtimes](../configure/runtimes.md). A dedicated team runner should provide at least **16 vCPU / 32 GB RAM / 200 GB+ disk** (local trials can start at **concurrency 2 / 8 GB RAM**; see [Hardware and capacity planning](../setup/hardware.md)) and run inside an isolated VM or container, since the runner executes coding tools with the current system user's permissions.

To connect an existing runner to another Studio instance, or reconnect after revoking a credential, register with a fresh one-time token:

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| Flag | Description |
| --- | --- |
| `--server` | Studio URL including its application path (typically `/main`) |
| `--token` | One-time registration token from **Add runtime** in Studio |
| `--name` | Display name for the runner (defaults to the machine's hostname) |
| `--force` | Replace an active registration for the same Studio (not required for a revoked registration) |

A single runner can register with multiple Studio instances simultaneously; concurrency limits and tool allowlists are configured independently in each Studio's Runtimes page. If the runner is already active, stop and start it after adding a registration so it picks up the new connection.

### Starting, stopping, and background services

Manual lifecycle commands:

```bash
nocobase-runner start               # Start in the background (pass --foreground to run in the current terminal)
nocobase-runner status              # Show process state, connected Studios, concurrency settings, and active runs
nocobase-runner stop --timeout 60   # Stop gracefully (default timeout: 30s) and report back to Studio for rescheduling
```

For production machines, install the runner as a system user service (`launchd` on macOS, `systemd` user service on Linux; on Windows, run the Linux commands inside WSL Ubuntu):

```bash
nocobase-runner service install --dry-run   # Preview what service install will configure
nocobase-runner service install             # Install and start the background user service
nocobase-runner service uninstall           # Stop and remove the service definition (keeps the binary and data)
```

Pass `--label` to customize the service name. Installing the service captures the current shell's `PATH`, proxy settings, CA certificates, and any `--pass-env` variables. Whenever your terminal `PATH` or proxy changes—or if coding tools work in your shell but cannot be found by the background service—rerun `nocobase-runner service install` from a working terminal to refresh it.

## Tool detection and status

The runner does not install or sign in to coding tools such as Claude Code or Codex for you. When troubleshooting missing tools or models, check the following as the service's system user:

1. Run `nocobase-runner status` and confirm the target Studio connection is online, along with detected tools and concurrency quotas.
2. Verify that the coding tools and required Git platform CLIs (`gh`, `glab`, `gt`, `gitee`) are executable in the user's `PATH` and signed in.
3. If you updated tool paths or proxy settings, rerun `nocobase-runner service install` and recheck status.

### Switch between bundled and system Node.js/pnpm

By default, the runner provides its own bundled Node.js and pnpm to Agents. To use the versions installed on the machine's `PATH` instead:

```bash
nocobase-runner config set agent-tools system   # Use Node.js / pnpm from the host PATH
nocobase-runner config set agent-tools runner   # Restore the runner's bundled versions
```

Changes take effect for new tasks started afterward.

### Adjust reported model lists

Available models are normally auto-detected from each coding tool. To manually add or remove models reported to Studio (using `codex` as an example—substitute your tool name as needed):

| Command | Purpose |
| --- | --- |
| `nocobase-runner config models codex show` | Inspect manual overrides and the built-in fallback list |
| `nocobase-runner config models codex add '<model-id>'` | Add a model ID to the reported list |
| `nocobase-runner config models codex remove '<model-id>'` | Remove a model from the reported list |
| `nocobase-runner config models codex reset` | Clear all manual overrides for this tool |

Updates sync to Studio on the next heartbeat. Manually adding a model only changes the advertised list; the coding tool account must still have access to that model.

<span id="env-and-policy"></span>
<span id="environment-variables"></span>

## Environment variables and policies

### Configure runner-local task variables

Store sensitive or machine-specific variables locally on the runner for tasks that request them. Values never leave the runner—Studio receives only variable names, and `env list` hides plaintext values:

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

Omitting `--server` applies the change across all registered Studio connections on the machine. Pass secrets via standard input to keep them out of shell history:

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

To forward existing shell variables to the runner process, repeat `--pass-env NAME` on `start` or `service install`.

### Runner directory environment variables

| Environment variable | Description |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | Directory for runner state, registrations, caches, and logs (defaults to `~/.nocobase-runner`) |
| `NOCOBASE_RUNNER_WORK_ROOT` | Root directory for Agent checkouts and workspaces (defaults to `~/.nocobase-runner-work`, or `<HOME>-work` when `NOCOBASE_RUNNER_HOME` is customized) |

The state and work directories must not overlap. Keep the same directory environment variables across `service install` and all subsequent maintenance commands.

### Disk thresholds and automatic artifact cleanup

Configure local disk protection and regenerable dependency cleanup via `nocobase-runner config set <key> <value>` (changes apply immediately without restarting):

| Setting | Default | Description |
| --- | --- | --- |
| `min-free-disk` | `5G` | Minimum free disk space to maintain (accepts sizes like `20G`, percentages like `10%`, or `off`). New tasks pause if space remains below threshold after cleanup |
| `artifact-ttl` | `24h` | How long a workspace stays idle before regenerable dependencies and build directories are cleaned (accepts `30m`, `2d`, or `off`) |
| `artifact-patterns` | `node_modules,.next,.turbo` | Comma-separated directory names to clean on schedule; set to `default` to restore defaults |

When a disk threshold is configured for the runtime in Studio's UI (see [Runtime tuning](../configure/runtime-tuning.md)), Studio's setting takes precedence over local `min-free-disk`. Clicking **Restore defaults** in Studio re-enables the local setting.

## Logs and disk cleanup

### Inspect local runner logs

The main runner log defaults to `~/.nocobase-runner/logs/runner.log`. Inspect it in real time with:

| Command | Purpose |
| --- | --- |
| `nocobase-runner logs` | Show the last 100 lines of the runner log |
| `nocobase-runner logs --lines 200` | Show a custom number of lines |
| `nocobase-runner logs --follow` | Stream new log entries live |
| `nocobase-runner logs --run '<run-id>'` | View the full log for a single run (find `<run-id>` via `status`) |

When correlating runner activity with Studio server logs, export an automatically redacted diagnostic bundle from Studio instead; see [Diagnostic logs](../admin/logs.md).

### Manually clean up old workspaces

When disk space runs low or you want to reclaim old working directories, always preview before deleting:

```bash
nocobase-runner gc                    # Preview all workspaces and cleanup candidates
nocobase-runner gc --ended --apply    # Delete workspaces for work Studio marks as completed
```

Additional filters include `--older-than 14d` (by idle age) and `--subject '<task-key>'` (by task key). When multiple filters are combined, all conditions must match.

> [!WARNING] Manual cleanup permanently deletes workspaces
> Workspaces for completed work are deleted even if they contain uncommitted files or unpushed commits. Other workspaces with unpushed changes require `--force`. Active workspaces currently in use are never deleted. Review the preview output and push any changes you want to keep before running `--apply`.

## Upgrade and uninstall

### Upgrade the runner

Runners installed via the setup script enable automatic updates by default and upgrade to match the connected Studio server between tasks:

```bash
nocobase-runner update --check        # Check whether Studio offers a newer version
nocobase-runner update                # Update and restart immediately (pass --server if connected to multiple Studios)
nocobase-runner update --auto off     # Disable automatic updates (--auto on to re-enable; takes effect after restart)
```

Running `update` manually restarts the runner daemon and may interrupt active tasks; run it during an idle window when possible.

### Unregister and uninstall

To disconnect from a single Studio instance:

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` removes only local credentials and does not delete the runtime record in Studio—revoke and delete the unused runtime in Studio as well. If the runner still serves other Studio instances, run `nocobase-runner start` to resume.

Before uninstalling the runner completely, preview the cleanup scope with `--dry-run`:

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # Stop the service and remove the binary, keeping registrations, logs, and workspaces
nocobase-runner uninstall --purge     # Also remove config, caches, logs, and all Agent workspaces
```
