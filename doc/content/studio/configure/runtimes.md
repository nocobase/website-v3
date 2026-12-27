---
title: Runtimes
metaDescription: Connect and manage shared or personal Runner hosts, configure 22 coding tools, concurrency and quota limits, Git CLI checks, overload auto-pausing, environment variables, and scheduling rules.
---

A runtime (Runner host) is the machine where Agents actually run coding tools, use model sign-ins, and execute development, builds, and tests. Studio supports 22 coding tools across both team-managed shared runtimes and personal machines, keeping execution stable with concurrency caps, quota thresholds, and resource overload protection.

> [!WARNING]
> Run every shared or personal Runner inside a virtual machine or isolated environment. Agents run with full permissions on the host—a runtime is not a sandbox.

![The Runtimes list showing build-01 paused for new work due to high CPU load](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

For runner CLI usage (registration, logs, updates, and uninstall), see [nocobase-runner commands](../reference/runner.md). For Linux systemd, cgroup, and memory tuning on production hosts, see [Runtime tuning](runtime-tuning.md).

## Shared vs. personal runtimes

Runtimes have two scopes: **Shared** and **Personal**:

| Scope | Who can add | Eligible work | Variables and privacy |
| --- | --- | --- | --- |
| Shared | Members with runtime management permission | Runs tasks for any member, injecting that requester's variables and secrets | Receives shared variables; ideal for team-managed models and build capacity |
| Personal | Any signed-in member | Runs only task steps and Runner Agent sessions initiated on behalf of its owner | Variables marked **Shared runtimes only** are never sent to personal runtimes; if someone else wants a step on your task to use your personal runtime, you must confirm |

Only a runtime's **owner** can edit its name, concurrency limit, enabled tools, local policy, or scope (other users see a notice that only the owner can make changes).

When multiple runtimes provide the same coding tool and model, **Agents** merges them into one entry. To see which host actually ran a step, open the task's **Run history**.

## Install and connect a runtime

### Host prerequisites

| Requirement | Details |
| --- | --- |
| Hardware | Start dedicated Runner hosts at 16 vCPU, 32 GB RAM, and 200 GB+ disk (300 GB SSD recommended for production), budgeting 4 GB RAM per concurrent session. For a local trial, use concurrency 2 and 8 GB RAM. See [Hardware and capacity planning](../setup/hardware.md). |
| OS | macOS or Linux (use WSL on Windows). |
| Base tools | Node.js 24+, Git, and pnpm 11 (`npm install -g pnpm@11`) for NocoBase apps. |
| Coding tools | Install at least one supported coding tool, sign in under the OS user that runs the background service, and verify it responds normally. |
| Network and browser | Reachable access to Studio, your Git host, model endpoints, and package registries. Tasks requiring UI verification also need Chromium and its OS dependencies. |

### Add and install

1. Open **Agent Management › Runtimes** and click **Add runtime**.
2. Choose **Shared** or **Personal** scope and select the coding tools installed on the machine.
3. Set **Max concurrency** (defaults to 3; start at 1 on a brand-new host and raise it after verifying stability).
4. Click **Generate install command** and pick the host's operating system.

![Select shared scope, installed coding tools, and maximum concurrency](https://static-docs.nocobase.com/studio-en-runtime-connect-20261111-normal-2x.webp)

Install using either option on the target host:

- **Delegate to a local agent**: Copy the install prompt from the dialog and hand it to a coding agent on that machine.
- **Run manually**: Copy the shell command and run it under the OS user that is signed in to your coding tools.

The command downloads `nocobase-runner` and the `nb-studio` CLI from your Studio server, registers the host, and installs the background service. It embeds a short-lived one-time token—regenerate it if it expires, and never paste the full command into docs, screenshots, or public chat.

### Verify the connection

Return to **Runtimes** and wait for the host to turn **Online**. Open its details to check each tool's status:

| Tool status | Action |
| --- | --- |
| Signed in | Ready to accept work. |
| Sign-in required | Sign in to that tool on the host as the service user, then click **Recheck**. |
| Not installed | Install the tool and verify it is on the background service's `PATH`. |

Once tools show **Signed in**, go to [Configure the Agent team](agents.md) to enable the corresponding Agents.

![Online shared runtime with Claude Code and Codex signed in](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

## Supported coding tools

Studio supports connecting and switching across **22 coding tools** on the same runtime:

- Claude Code, Codex, OpenCode, Pi, Antigravity CLI, DeepSeek Harness
- GitHub Copilot, Cursor, Qwen Code, Kimi CLI, CodeBuddy Code, Qoder CLI
- Goose, Auggie, Factory Droid, Kilo Code, Cline, Amp
- Mistral Vibe, Command Code, Gemini CLI, TRAE CLI

The runtime owner can enable or disable individual tools anytime from the runtime details page. If a tool shows **Model unavailable**, expand the latest failure to inspect the error and run log. Once the account or model issue is fixed, the runtime owner clicks **Restore model**.

> [!TIP] Co-locate tools from two or more providers on the same runtime
> Avoid dedicating separate machines to separate tools. Installing the coding tools needed for coordination, implementation, and independent cross-review on the same Runner host lets every stage of a task reuse the same repository checkout, dependencies, and build artifacts—saving both wait time and compute. See [Co-locating multiple tools on one runtime](runtime-tuning.md#multi-tool-same-host).

## Concurrency and quota limits

### Concurrency limits

In runtime details, the owner sets the host-wide **Max concurrency** (default 3) and optional **Advanced: per-tool limits**. A per-tool cap prevents one subscription or local tool from consuming all slots even when the host still has spare capacity.

Before raising concurrency, verify available memory against [Hardware and capacity planning](../setup/hardware.md) (4 GB per concurrent session) alongside build overhead and model quotas. For Linux production slot sizing and OS tuning, see [Runtime tuning](runtime-tuning.md).

### Tool quotas and pause thresholds

Click a quota figure in the runtimes list—or open runtime details—to inspect usage and reset times for each coding tool.

Each tool row supports a **Pause threshold (%)**: when usage reaches that percentage, the runner stops claiming new work for that tool without interrupting running steps, and resumes automatically once the quota resets.

## Git platform CLI checks

Runtime details display **Git platform tools** readiness by checking whether the CLI matching each connected Git provider is installed and up to date on the host. If a CLI is missing or outdated, Studio prompts you to install or upgrade it.

Run the matching check command as the runner's OS service user—printing a version confirms the user can invoke it:

| Git platform | Official installation guide | Check command |
| --- | --- | --- |
| GitHub | [GitHub CLI](https://cli.github.com/) | `gh --version` |
| GitLab | [GitLab CLI](https://docs.gitlab.com/cli/) | `glab --version` |
| Gitea | [Gitea CLI](https://docs.gitea.com/cli/installation/) | `gt --version` |
| Gitee | [Gitee CLI](https://gitee.com/oschina/gitee-cli) | `gitee --version` |

You only need to install the matching CLI on the runner—do not sign in to Git manually on the machine. Studio injects credentials automatically for connected repositories (personal Git authorization first, then the team connection). Existing local Git credentials on the runner are used only for unconnected repositories or sessions without a project; see [Git credential order](git.md#git-credential-order).

<span id="resource-overload"></span>
<span id="set-resource-thresholds"></span>

## Overload auto-pausing

Open the **System resources** tab in runtime details to view live CPU usage, load average, available memory, and free space on the workspace disk (the orange marker on the disk bar indicates the minimum free reserve). Viewing this tab requires runtime view permission; upgrade older runners if they do not report metrics.

![System resources showing high CPU load and the automatic recovery conditions](https://static-docs.nocobase.com/studio-en-resources-20261220-c0677c94a7.webp)

When memory runs low, CPU saturates, or disk space drops below the reserve, the runner automatically pauses new task and build claims while letting active work finish. It resumes automatically once metrics return to safe levels.

Owners can toggle each check and adjust values under **System resources › Thresholds for new work**, verify the computed recovery conditions shown below, and click **Save thresholds** (**Restore defaults** resets all checks and falls back to the host's local `min-free-disk`):

| Check | Default pause condition | Default recovery condition |
| --- | --- | --- |
| Memory overload pause (enabled by default on Linux only) | Available memory < 2 GiB, or memory used ≥ 90% | Available memory ≥ 3.0 GiB and memory used ≤ 85% |
| CPU overload pause | 1-minute load per core ≥ 1.5 and CPU usage ≥ 85% (or CPU usage ≥ 90% across two consecutive reports when load is unavailable) | Load per core ≤ 1.0, or CPU usage ≤ 75% |
| Low disk pause | Workspace disk free space falls below minimum (configurable in GiB or %) | Free space rises back above minimum |

![Setting minimum available memory to 4 GiB and confirming recovery conditions before saving](https://static-docs.nocobase.com/studio-en-thresholds-20261220-3601cb3acd.webp)

When a task's original runtime is paused due to overload, the step queues for up to **90 seconds** before Studio routes it to another eligible runtime.

## Environment variables

Under **Local variables** in runtime details, Studio displays variable names only—values stay on the Runner host and are never uploaded to Studio.

To add, remove, or pass through host environment variables on the runner, use `nocobase-runner env set NAME` or `--pass-env NAME`. See [nocobase-runner environment variables](../reference/runner.md#environment-variables) for full syntax and precedence.

## Local policy and maintenance

Runtime details show the runner's active local policy (such as `min-free-disk`) as read-only; update those settings directly via CLI on the host.

### Workspace management

Use the **Workspaces** tab to filter task directories by status. Always confirm any changes you want to keep have been pushed to the remote repository before deleting a workspace manually.

<span id="inspect-and-maintain"></span>

### Day-to-day maintenance and removal

Check service status, start/stop, or update directly on the host (note that `stop` interrupts active runs):

```bash
nocobase-runner status
nocobase-runner stop
nocobase-runner start
nocobase-runner update
```

If a coding tool works in your interactive shell but shows **Not installed** in Studio, reinstall the background service from that shell so it captures the right environment and `PATH`:

```bash
nocobase-runner service install
```

When a runtime shows **Paused**, check the reason tag beside its status and inspect **System resources** for memory, CPU, and disk headroom.

To retire a runtime, revoke its credential in Studio before deleting the runtime entry (historical run records stay intact), then run `nocobase-runner uninstall` on the host to remove the service and binary. Always register replacement hosts with a fresh credential—never copy credentials from another machine.

<span id="runtime-selection"></span>

## Scheduling rules

Studio picks a runtime for each step in the following order:

- **Initial assignment**: When a task starts, Studio filters runtimes available to the task's development owner that support the required tool and model and have a free slot.
- **Personal preference**: Under **Account settings › Agent › Runtime preference**, choose **Automatic**, **Personal runtimes first**, or **Shared runtimes first**. Setting a preference typically makes the non-preferred runtime type wait 1 extra second before claiming work.
- **Automatic load balancing**: In **Automatic** mode, Studio scores candidate runtimes across free slots, remaining tool quota, available memory, free disk space, and idle CPU, favoring hosts with lighter load and more headroom.
- **Step affinity**: A task never runs on two runtimes simultaneously. Later steps prefer the original runtime to reuse its working directory and build cache. If the original runtime is full, low on memory, or CPU-overloaded, Studio waits up to **90 seconds** before switching hosts. If the original runtime is offline, low on disk, out of tool quota, or missing the required tool or model, another eligible runtime takes over immediately.
