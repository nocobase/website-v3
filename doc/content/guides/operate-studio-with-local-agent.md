---
title: Operate Studio with a local agent
metaDescription: Connect your everyday computer to both NocoBase Studio and all runtime hosts so a local coding agent can handle onboarding, health checks, log analysis, and fixes from one console.
---

In NocoBase Studio, tasks execute automatically on cloud or on-premises runtimes (runners). As you add more projects and runtime hosts, administrators quickly run into the same day-to-day questions:

- A task is stuck or failing—is it queued, hitting a model quota, failing in code or CI, or running into an OOM kill or host resource ceiling?
- With several runtimes running in parallel, how do you get an instant view of overall load, disk headroom, tool sign-in status, and error logs?
- When you need to adjust runner settings, clean up workspaces, or tune servers, how do you avoid jumping back and forth between the browser and half a dozen SSH terminals running commands by hand?

The easiest way to operate Studio is not memorizing a long list of CLI commands—it is **turning the computer you already work on into a single operations console for NocoBase Studio**: connect it to both **NocoBase Studio** and **every runtime host**, then let your **local coding agent** (such as Claude Code, Codex, or Antigravity) handle log inspection, root-cause analysis, configuration updates, and verification.

---

## Quickest start: set up your console in three steps, then hand everything to your local agent

You do not need to memorize commands, install tools manually, or SSH into servers one by one to dig through logs. Three steps are all it takes to put your local computer in charge of everything from provisioning new hosts to daily troubleshooting:

1. **Connect to NocoBase Studio**: Open the **avatar menu** in the top-right corner of Studio, click **Use Studio in your agent**, and paste the generated setup instructions into your local coding agent. The agent automatically downloads the version-matched `nb-studio` CLI, starts browser sign-in, verifies your identity, and installs the `nb-studio-cli` skill.
2. **Connect to every runtime server**: Give your local agent the SSH address, username, port, and key details for each server (including fresh machines waiting to be set up). Have it organize them in `~/.ssh/config` using short aliases that match their Studio runtime names (such as `runner-1`, `runner-2`, `runner-3`) and verify passwordless SSH connectivity to every host.
3. **Start all-in-one provisioning, health checks, and troubleshooting**: Once every server is reachable, share this guide and [Tune Studio runtimes for multi-agent work](optimize-studio-runtimes.md) with your local agent. Whether you want to install and sign in coding agents on a new host, connect the host to Studio as a runtime, roll out OS tuning, or inspect logs and fix live issues, one request to the agent is enough:

```prompt
I have already connected this machine to Studio. Please read this NocoBase Studio local operations guide, set up SSH access to our servers, and run an initial check:
1. Using the connection details below, organize ~/.ssh/config with short aliases matching our Studio runtime names (such as runner-1, runner-2, runner-3) and test passwordless SSH to each host: <enter server addresses, usernames, and private key paths>.
2. For any fresh machines that are not initialized yet, I will follow up with Studio's runtime install command and the list of coding agents to install so you can install them remotely, guide me through sign-ins, and connect the runtimes.
3. Once all hosts are reachable, run a read-only fleet health check summarizing each runtime's online status, active concurrency, system resources, tool authentication status, and recent error logs.
Note: keep all checks read-only first; before installing packages, restarting services, deleting data, or changing system configs, show me the plan and wait for my confirmation.
```

The sections below serve both as a complete overview for you and as an actionable reference your local agent can follow directly.

---

## Core architecture: one local entry point, two full paths

What turns a local coding agent from a Q&A assistant into an operator that can actually diagnose and resolve incidents is having both the **control plane** and the **data plane** inside one conversation:

```text
Administrator
  │
  ▼
Local Coding Agent (Claude Code / Codex / Antigravity, etc.)
  ├── Control plane: nb-studio CLI + nb-studio-cli skill
  │     └──► NocoBase Studio Server (issues / agents / runtime status / log export)
  │                 ▲
  │                 │ scheduling / heartbeats / status reports
  │                 ▼
  └── Data plane: passwordless SSH / private overlay network
        └──► NocoBase Studio Runtime Fleet
              ├── runner-1 (runner logs · per-run logs · systemd · host metrics)
              ├── runner-2 (runner logs · per-run logs · systemd · host metrics)
              └── runner-3 (runner logs · per-run logs · systemd · host metrics)
```

| Path | How it works | What it enables |
| --- | --- | --- |
| **Control plane (Studio-wide view)** | `nb-studio` CLI + official `nb-studio-cli` skill | Inspect issue progress, Lead Agent routing, runtime online status, concurrency slots, tool authentication, and disk space; export merged diagnostics logs; clear quota or unavailable-model marks; create issues and post comments |
| **Data plane (host-level view)** | Passwordless SSH + standardized `~/.ssh/config` (paired with a private network such as Tailscale or WireGuard) | Inspect each runner's daemon logs, per-run logs, `journalctl` memory and OOM records, live process trees, and working directories; apply OS tuning and fixes directly after confirmation |

---

## Step 1: Connect your local computer to NocoBase Studio

### One-click setup from Studio (recommended)

You do not need to hunt for packages or type a sequence of bootstrap commands to set up `nb-studio`:

1. Open the **avatar menu › Use Studio in your agent** in the top-right corner of Studio (Node.js 24+ is required locally).
2. Copy the generated setup instructions and paste them directly to your local coding agent.
3. The agent downloads the matching `nb-studio` CLI from your Studio instance and launches sign-in. Once you check the code in your browser and click **Approve**, the agent runs `whoami` to verify your account and installs the official `nb-studio-cli` skill automatically.

Key benefits and mechanics:

- **Secure credential storage**: Your session is stored in the OS keychain (such as macOS Keychain) rather than plain-text files, and the CLI strictly inherits your own Studio account permissions.
- **Dynamic command discovery**: `nb-studio` commands come dynamically from your Studio server version and permissions. With the `nb-studio-cli` skill installed, your agent checks `nb-studio --help` and `nb-studio docs <command>` first and reads structured `--json` output instead of guessing flags.
- **Multiple environments and updates**: If your computer connects to both staging and production Studio servers, repeat the setup flow or switch profiles and update with:

```bash
nb-studio profile list
nb-studio profile use <profile-name>
# Or specify the profile per command to avoid changing your default
nb-studio --profile <profile-name> runtime list --json

# Keep the local CLI and skill in sync after Studio upgrades
nb-studio update
```

### Frequently used `nb-studio` operations commands

You do not have to run these manually, but knowing what is available helps you direct your agent with precision:

| Goal | Command |
| --- | --- |
| Check your identity and available/missing permissions | `nb-studio whoami --json`, `nb-studio whoami --missing` |
| List all runtimes, slots, tool authentication, and disk space | `nb-studio runtime list --json` |
| View recent runs on a runtime | `nb-studio runtime runs <runtime-id> --json` |
| Inspect active work and workspace diagnostics on a runtime | `nb-studio runtime work <runtime-id>`, `nb-studio runtime workspaces <runtime-id>` |
| Inspect online agents and Lead Agent routing configuration | `nb-studio agent list --json`, `nb-studio project-manager get --json` |
| Clear recovered quota or unavailable-model marks | `nb-studio runtime quota clear ...`, `nb-studio runtime model clear ...` |
| Export a combined Studio and runner diagnostics archive | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| Merge a diagnostics archive into one local JSONL timeline | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

---

## Step 2: Connect over SSH to every runtime host

Studio's UI status alone cannot always reveal OS-level causes such as kernel OOM kills, exhausted thread limits, orphaned processes eating RAM, or filesystem permission errors. Passwordless SSH from your workstation lets your local agent inspect the host directly in seconds.

### Configuration guidelines

1. **Match Studio's runtime names exactly**: Define short aliases in `~/.ssh/config` that match each runtime's name in Studio (for example `runner-1`, `runner-2`, `runner-3`). When an alert names a runtime, the agent can run `ssh runner-2` immediately without looking up IP addresses.
2. **Use a dedicated key and keepalives**: Configure a single `ed25519` key with `IdentitiesOnly yes` and `ServerAliveInterval 30` so fleet-wide checks never stall on key retries or idle disconnects.
3. **Prefer private networking for internal hosts**: For runtimes hosted on office or internal virtualization hosts, connect over your corporate VPN or a private mesh network (such as Tailscale or WireGuard) rather than exposing SSH directly to the public internet.

Example `~/.ssh/config`:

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

Host runner-3
    HostName <runner-3-host-or-ip>
    User <runner-user>
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
    ServerAliveInterval 30
    ServerAliveCountMax 6
```

---

## All four log layers at a glance (tell your agent where to look)

Organizing logs into four layers lets both people and agents jump straight to the right source in seconds:

| Layer | Location or command | Typical troubleshooting use |
| --- | --- | --- |
| **L1: End-to-end merged logs** | `nb-studio logs export` + `nb-studio logs timeline` | Merge Studio server logs and selected runner logs into a single chronological JSONL timeline to trace a request or dispatch across boundaries |
| **L2: Runner daemon logs** | Remote `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log` (or `nocobase-runner logs`) | Investigate heartbeat timeouts, claim failures, worker start/exit codes, scheduled GC, and pnpm store pruning |
| **L3: Per-run execution logs** | Remote `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | Investigate repository checkouts, branches and submodules, host tool credential wrapping, and coding agent errors |
| **L4: System and kernel logs** | Remote `journalctl --user -u nocobase-runner`, `dmesg` | Investigate cgroup memory and swap peaks, kernel OOM killer events, service exit codes, and restart counts |

---

## Let the agent do the work: 6 high-frequency operational workflows

With both paths connected, you rarely need to type operational commands by hand—from bringing up a brand-new server to daily checks and incident response, just direct your local coding agent in plain language.

### Scenario 1: Provision a new runtime end to end (install coding agents, sign in, connect to Studio)

As long as your workstation can SSH into a fresh server, installing your team's coding agents, walking through account sign-ins, and connecting the machine to NocoBase Studio can all be delegated to your local coding agent:

```prompt
Please set up the new server runner-3 as a shared NocoBase Studio runtime:
1. Under the runner system user on runner-3, install all coding agents used across our workflow (for example: <list your team's tools, such as Claude Code / Codex / Antigravity CLI / DeepSeek Harness / OpenCode>) and confirm they are all on the service PATH;
2. Start sign-in or credential setup for each tool—whenever browser approval, a one-time code, or a credential is required from me, send me the link and steps;
3. Install, register, and start nocobase-runner as a background service using this Studio runtime command (or generate a registration token via nb-studio): <paste the command from Studio "Agent management › Runtimes › Add runtime">;
4. Apply the OS and systemd tuning from "Tune Studio runtimes for multi-agent work", then verify with nb-studio runtime list that the host is online and every tool is authenticated.
```

### Scenario 2: One-command fleet health check

```prompt
Check all online shared runtimes (runner-1, runner-2, runner-3) using both nb-studio and SSH:
1. Studio side: online status, concurrency slots and active runs, enabled tools and authentication status, and free disk space;
2. Host side: CPU load, RAM and Swap/ZRAM usage, disk utilization, and any OOM kills or service restarts over the last 24 hours;
3. Configuration consistency: verify that systemd memory limits, OOMPolicy, thread limits, and Node heap settings match across hosts.
Summarize the results in a table and highlight any anomalies or configuration drift.
```

### Scenario 3: Trace a stuck or failed task end to end

```prompt
Issue APP-123 has not moved forward for a while—please find out why:
1. Use nb-studio to inspect the issue details, comments, and recent runs to identify which runtime handled it;
2. If helpful, export today's diagnostics logs for that runtime and filter them with logs timeline;
3. SSH into that runtime to inspect the per-run log, workspace state, and active process tree.
Tell me whether the root cause is code/CI, a model quota or rate limit, or a host resource issue, and recommend next steps (do not change anything live yet).
```

### Scenario 4: Roll out runtime optimizations across hosts and verify each one

Combine this console with [Tune Studio runtimes for multi-agent work](optimize-studio-runtimes.md) by handing both the guide and your host list to the local agent:

```prompt
Compare runner-1, runner-2, and runner-3 against the standard configuration in "Tune Studio runtimes for multi-agent work" and identify any missing OS or systemd settings.
List the per-host differences and planned changes first; once I confirm, apply them host by host, reload services, and verify every setting is active.
```

### Scenario 5: Fast incident mitigation

- **Disk space warning**: Have the agent run `nb-studio runtime workspaces <id>` to spot large directories and unpushed workspaces, preview cleanup on the host with `nocobase-runner gc`, and run `nocobase-runner gc --ended --apply` after confirmation.
- **Lingering dev or test processes consuming RAM**: Have the agent check over SSH for orphaned `vite`, `tsx`, or browser test processes belonging to finished workspaces and terminate only that process tree without interrupting other runs on the same host.
- **Recovered tool quotas or models**: Once tool authentication or quota resets on the host, have the agent run `nb-studio runtime quota clear` or `nb-studio runtime model clear` to resume dispatch immediately.

### Scenario 6: File tracked issues straight from troubleshooting

When your local agent uncovers a bug in project code, scripts, or platform configuration while reading logs, turn it into a tracked issue without leaving the conversation:

```prompt
Redact any sensitive details from the error logs and reproduction context we just found, then use nb-studio to create a bug issue in the appropriate project (leave it in Backlog without starting it) so Studio's agent team can pick it up and fix it.
```

Investigate → gather evidence → open an issue for Studio's agent team → ship and auto-update—the entire loop closes inside a single local agent conversation.

---

## Safety and operational discipline

When delegating operational work to a local coding agent, stick to four guardrails:

1. **Read-only first, always confirm mutations**: Let the agent run read-only status checks, log collection, and root-cause analysis freely. For anything with side effects—restarting `nocobase-runner.service` (which interrupts active runs), running `gc --apply`, editing `/etc/sysctl.d`, changing concurrency, or revoking credentials—always require a preview plan and explicit approval first.
2. **Never leak secrets**: Runtime environments and config files may contain model OAuth tokens or API keys. Whenever asking the agent to summarize host configs or file issues in Studio, explicitly require redacting all tokens, keys, passwords, and private addresses.
3. **Verify the active profile first**: If your computer is signed in to multiple Studio instances, check `nb-studio whoami` or pass `--profile` explicitly so staging actions never hit production.
4. **Keep personal credentials off shared runtimes**: Your local `nb-studio` session carries your personal account permissions—keep it on your controlled workstation and never copy it onto shared runtime machines.

---

With your local operations console ready, your agent can take over day-to-day operations end to end. Next, read [Tune Studio runtimes for multi-agent work](optimize-studio-runtimes.md) for the complete reference setup that maximizes throughput while minimizing hardware use, token spend, and turnaround time—and hand that guide straight to your local agent to roll out.
