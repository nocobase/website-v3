---
title: Operate Studio with a local agent
metaDescription: Connect your workstation to NocoBase Studio and every runtime host so a local coding agent can onboard machines, inspect logs, run health checks, and fix issues from one place.
---

Once a team runs several NocoBase Studio runtimes in parallel, jumping back and forth between the Studio web UI and a handful of SSH terminals slows down every investigation. A much simpler setup is to turn the computer you already work on into a single operations console: connect it to **NocoBase Studio** and to **every runtime host**, then let your local coding agent (Claude Code, Codex, Antigravity, or another tool) handle provisioning, health checks, log analysis, and fixes.

## Start here: hand operations to your local agent

You do not need to memorize commands, configure servers by hand, or dig through logs one host at a time. Follow these three steps in order, then delegate day-to-day operations to your local agent.

### Connect your local coding agent to Studio

1. Open the avatar menu in the top-right corner of Studio and choose **Use Studio in your agent** (Node.js 24 or later is required on your computer).
2. Copy the generated setup instructions and paste them into your local coding agent.
3. The agent downloads the matching `nb-studio` CLI from your Studio instance and starts sign-in. Approve the code in your browser, and the agent verifies your account and installs the official `nb-studio-cli` skill. See [Use a local Coding Agent](../studio/join/local-agent.md) for details.

### Connect over SSH to every runtime host

Give your local agent the SSH hostnames or IP addresses, usernames, ports, and key paths for your runtime machines (including brand-new hosts waiting to be set up). Have it organize them in `~/.ssh/config` and verify passwordless SSH access to each machine.

Give each host a short SSH alias that **matches its runtime name in Studio** (for example `runner-1`, `runner-2`, `runner-3`). When Studio logs mention a runtime, the agent can SSH straight into that host without you translating IP addresses.

### Delegate checks and operations to the agent

With both Studio and your runtime hosts connected, share this guide and [Tune Studio runtimes for multi-agent work](optimize-studio-runtimes.md) with your local agent and ask in plain language:

```prompt
Check that nb-studio is signed in and that SSH works for runner-1, runner-2, and runner-3. Once everything is reachable, run a read-only health check across all three runtimes—cover Studio status, load, disk usage, tool sign-in, and recent errors—without changing anything yet.
```

## Two paths from one workstation

A local coding agent can diagnose and fix real issues because it sees both the control plane and the underlying machines in a single session:

| Path | How it connects | What it covers |
| --- | --- | --- |
| **Control plane (Studio view)** | `nb-studio` CLI + `nb-studio-cli` skill | Inspect issues, lead-agent routing, runtime online status, concurrency slots, tool authentication, and disk metrics; export merged logs; clear quota or model marks; create issues and post comments |
| **Data plane (runtime hosts)** | Passwordless SSH + `~/.ssh/config` | Read runner daemon logs, per-run logs, `journalctl` memory peaks and OOM events, live process trees, and working directories; install tools, register runners, and apply system tuning after approval |

### Inspect and manage Studio with `nb-studio`

`nb-studio` loads its commands dynamically from the connected Studio server, stores your session in the system keychain, and runs with your own account permissions. Common operations commands include (see [nb-studio commands](../studio/reference/cli.md) for the full reference):

| Goal | Command |
| --- | --- |
| Verify identity and permissions | `nb-studio whoami --json`, `nb-studio whoami --missing` |
| List all runtimes, slots, tool auth, and disk space | `nb-studio runtime list --json` |
| Inspect recent runs on a runtime | `nb-studio runtime runs <runtime-id> --json` |
| Check active work and workspace diagnostics | `nb-studio runtime work <runtime-id>`, `nb-studio runtime workspaces <runtime-id>` |
| Inspect online agents and lead-agent settings | `nb-studio agent list --json`, `nb-studio project-manager get --json` |
| Clear recovered quota or unavailable-model marks | `nb-studio runtime quota clear ...`, `nb-studio runtime model clear ...` |
| Export a Studio and runner diagnostics bundle | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| Merge a bundle into one local JSONL timeline | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

When your computer connects to both staging and production Studio instances, confirm the active profile or pass `--profile` explicitly before running commands:

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### Reach every runtime host over SSH

Use a dedicated SSH key, keepalive intervals, and aliases matching Studio's runtime names in `~/.ssh/config`. For runtimes hosted on internal servers, connect over your corporate VPN or a private overlay network (such as Tailscale or WireGuard) instead of exposing SSH directly to the public internet.

```sshconfig
Host runner-1
    HostName <runner-1-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6

Host runner-2
    HostName <runner-2-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

## Where to find all four log layers

During troubleshooting, your local agent combines four layers of logs depending on where the symptom appears (see also [nocobase-runner commands](../studio/reference/runner.md)):

| Layer | Location or command | What it tells you |
| --- | --- | --- |
| **Merged cross-service timeline** | `nb-studio logs export` + `nb-studio logs timeline` | Combines Studio server logs and selected runner logs into one chronological JSONL timeline by request ID |
| **Runner daemon log** | Remote `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log` (or `nocobase-runner logs`) | Heartbeat timeouts, claim errors, worker start/exit codes, scheduled garbage collection, and pnpm store pruning |
| **Per-run execution log** | Remote `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | Repository checkouts, branches and submodules, host CLI credential wrapping, and coding-tool errors |
| **System and kernel logs** | Remote `journalctl --user -u nocobase-runner`, `dmesg` | cgroup memory and swap peaks, kernel OOM killer events, service exit codes, and restart counts |

## Common workflows to delegate

### Set up and connect a new runtime from scratch

Once your workstation can SSH into a fresh Linux host, the local agent can handle the entire onboarding flow—installing your team's coding tools, walking you through tool sign-ins, registering `nocobase-runner`, and applying system tuning. Copy the one-line install command from **Agent management › Runtimes › Add runtime** in Studio (or have the agent create a registration token with `nb-studio`), then hand it to your local agent:

```prompt
Set up runner-3 as a shared Studio runtime: install our team's coding tools and send me the sign-in links or prompts whenever browser authorization is needed. Then register and start nocobase-runner using the install command below, apply the tuning checklist from "Tune Studio runtimes for multi-agent work", and verify that it comes online with every tool authenticated.
```

### Run a fleet-wide health check

Combine Studio's reported status with live host metrics in one summary table to spot disk pressure, missing swap on a new VM, expired tool logins, or configuration drift:

```prompt
Run a health check on runner-1, runner-2, and runner-3. Compare Studio's online status, active slots, and tool sign-in state with each host's CPU load, memory, swap/ZRAM, disk usage, and any OOM kills or restarts in the last 24 hours. Present the results in a single table.
```

### Trace a stuck or failing issue end to end

Instead of hunting through UI tabs and terminals for run IDs, give the agent the issue key directly:

```prompt
Find out why APP-123 is stuck. Check which runtime picked up its latest runs in Studio, inspect the diagnostics logs along with the run log and workspace state on that host, and tell me the root cause and recommended fix without making changes yet.
```

### Roll out runtime tuning across hosts

Share [Tune Studio runtimes for multi-agent work](optimize-studio-runtimes.md) with your local agent so it audits drift first and rolls out approved changes consistently:

```prompt
Compare runner-1, runner-2, and runner-3 against "Tune Studio runtimes for multi-agent work" and list any missing OS or systemd settings per host. Wait for my confirmation before applying changes, then reload the services and verify every value took effect.
```

### Recover quickly from disk, orphan-process, or quota incidents

- **Low disk space**: Have the agent check `nb-studio runtime workspaces <id>` for large or unpushed directories, preview cleanup with `nocobase-runner gc`, and run `nocobase-runner gc --ended --apply` once confirmed.
- **Lingering dev or test processes**: Have the agent inspect processes tied to finished workspaces (such as orphaned `vite`, `tsx`, or browser test processes) and terminate only that process tree without restarting the runner.
- **Recovered tool quotas or models**: Once limits reset or sign-in is restored on the host, have the agent run `nb-studio runtime quota clear` or `nb-studio runtime model clear` so scheduling resumes immediately.

### Turn operational findings into tracked issues

When log analysis uncovers a bug in project scripts, configuration, or platform behavior, close the loop in the same conversation:

```prompt
Summarize the error logs and reproduction details we just found—with any tokens, keys, or private addresses removed—and create a bug issue in the right Studio project. Leave it in Backlog without starting it.
```

## Safety and operational guardrails

> [!WARNING] Inspect read-only first, confirm before mutating
> Restarting `nocobase-runner.service` interrupts active runs, and `nocobase-runner gc --apply` deletes completed workspaces. Before any service restart, kernel parameter change, cleanup, or credential revocation, have the agent show the exact diff and commands and wait for your approval.

- **Redact secrets everywhere**: Runtime environments and configs may hold model tokens or API keys. Strip all credentials, passwords, and private addresses before pasting findings into issues or reports.
- **Check the active profile**: If you manage multiple Studio servers, verify `nb-studio whoami` or pass `--profile` explicitly before making changes.
- **Keep personal credentials off shared runtimes**: Your local `nb-studio` login carries your personal permissions—keep it on your controlled workstation rather than copying it onto shared runtime machines.

## Next steps

With your local operations console in place, read [Tune Studio runtimes for multi-agent work](optimize-studio-runtimes.md)—or send it directly to your local agent—to maximize concurrency, stability, and token efficiency across your runtime hosts.
