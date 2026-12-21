---
title: Runtimes
metaDescription: Connect and manage nocobase-runner nodes under System settings › AI › Runtimes, covering personal vs shared scope, 22 coding tools, concurrency limits, quota pause ceilings, workspace disk protection, and upgrades.
---

Open **System settings › AI › Runtimes** (`/settings/runtimes`) to connect and monitor `nocobase-runner` nodes running on servers, VMs, or developer machines. Every **Coding Agent** run executes on one of these runtimes. If your team only uses **Chat Agents**, you can skip setting up runtimes.

![System settings › AI › Runtimes list showing shared and personal runtimes, online status, signed-in coding tools, active slots, and quota usage](/assets/manual/foundation/agents/runtimes-list.webp)

Search by name, machine, or owner, and filter by status (`Online`, `Offline`, `Upgrade required`), usage scope (`Shared`, `Personal`), or coding tool. Revoked runtimes are folded at the bottom until deleted.

## Personal vs shared runtimes

Every runtime has an explicit usage scope:

- **Personal**: Only accepts runs started by its owner and only receives the owner's variables. Any signed-in member can add a personal runtime under **Personal settings › Agent** (`/me/agent`) without admin permissions.
- **Shared**: Accepts runs from any team member and receives the variables and secrets needed for those runs. Only administrators with **Runtimes** Manage permission can register a shared runtime directly, or an owner can switch a personal runtime to shared after an explicit security confirmation.

> [!WARNING] A runtime is not a sandbox
> On both personal and shared runtimes, coding tools execute with the OS account's full local access. Run `nocobase-runner` inside a dedicated VM, container, or isolated host rather than a machine holding unrelated sensitive files or production databases.

## Adding and connecting a runtime

Click **Add runtime** (`/settings/runtimes/connect`) and complete the two-step setup.

### Scope, coding tools, and concurrency limits

1. **Choose usage scope**: Select **Personal** or **Shared** (non-managers are restricted to Personal).
2. **Select coding tools**: The foundation supports 22 coding tools (including Claude Code, Codex, OpenCode, Pi, Antigravity CLI, Cursor, Gemini CLI, GitHub Copilot, Qwen Code, Kimi CLI, and DeepSeek Harness). **Codex** and **Claude Code** are checked by default; only selected tools are detected and dispatched work.
3. **Set concurrency limits**: **Max concurrent runs** defaults to `3` (`1–64`). Expand the advanced section to cap concurrency per coding tool as well.

Click **Generate install command** to mint a **one-time registration token valid for 10 minutes**.

### Agent-assisted or manual installation

Step 2 provides `macOS`, `Linux`, and `Windows` (via WSL Ubuntu) instructions in two modes:

- **Let an agent set it up (recommended)**: Copy the prompt containing the one-time token and paste it into a coding agent on the target host. It verifies **Node.js 24+** and tool sign-in, registers the runner, installs the background service (`launchd` on macOS, `systemd` user unit on Linux), and confirms connectivity with `nocobase-runner status`.
- **Install it yourself**: Run the one-line install script in a terminal on the target machine, or install `@nocobase/agent-runner` via npm and run `nocobase-runner register` followed by `nocobase-runner service install`.

The dialog waits live for the first heartbeat and reports detected tools. If no tools are found, rerun `nocobase-runner service install` from a terminal where `which claude` / `which codex` succeeds so the service captures the right `PATH`.

## Managing connected runtimes

Click any runtime row to open the right-hand detail sheet with three tabs: **Overview**, **Workspaces**, and **Runs**.

![Runtime detail sheet Overview tab showing name, max concurrent runs, personal vs shared scope, tool sign-in states, quota pause ceilings, and per-tool concurrency](/assets/manual/foundation/agents/runtimes-detail.webp)

### Tool detection, concurrency, and quota pause ceilings

- **General settings**: Update the runtime's name, total concurrency (`1–64`), and Personal/Shared scope. Capacity changes take effect on the next heartbeat without restarting or killing active runs. Click **Detect again** to re-scan installed tools and available models immediately.
- **Tool switches and status**: Each row shows the tool version, on/off switch, and live state (`Signed in`, `Login required`, `Not installed`, `Off`, `Detection failed`). A tool that is not signed in receives no work until you sign in as the runner's OS user.
- **Quota tracking and Pause at**: Tools reporting usage windows show utilization percentages and reset times. Set a per-tool **Pause at** ceiling (`1–100%`) to stop claiming new runs before hitting hard limits. Quota marks clear automatically upon reset or manually via **Clear**.

### Workspaces and disk space protection

The **Workspaces** tab reports total workspace disk usage, free disk space, the minimum free-space threshold, and directories filtered by **Active**, **Retained**, or **Ended**:

- When free space drops below the threshold, the runtime displays **Low disk space** and pauses new claims while letting active runs finish.
- Ended directories with uncommitted changes, unpushed commits, or incomplete verification are retained with their reason shown so work is never silently discarded.

### Run history and read-only local policy

- **Runs**: Browse recent executions on this runtime with links to the underlying conversation or task, status, duration, and redacted failure summaries.
- **Local policy and machine variables (Overview footer, read-only)**: Displays allow-rules reported from `~/.nocobase-runner/policy.json` and variable names provided by the machine (values never leave the machine). Local policy is owned by the host and cannot be overwritten from the web UI.

## Upgrades, revocation, and ownership permissions

- **Updates and protocol upgrades**: Script-installed services update themselves automatically between runs. If a runner falls outside the app's supported protocol range, its status changes to **Upgrade required** and work pauses until you run `nocobase-runner update` or re-run the install script.
- **Revoke before deleting**: Live runtimes must be **Revoked** from the row menu first (invalidating their key and requeuing active claims) before they can be **Deleted** from the folded revoked section; past run records remain. Re-registering with the same owner, name, and hostname atomically revokes the previous registration.
- **Ownership rules**:
  - Viewing all runtimes requires **Runtimes** View permission.
  - Editing name, concurrency, sharing scope, and quota ceilings is **owner-only** (administrators can only step in if the owner account is missing, disabled, or deleted).
  - Administrators with **Runtimes** Manage permission can toggle tools and re-detect on **shared** runtimes, and can revoke any runtime or clear quota marks in an emergency.

## Related guides

- Enable reported coding tools and models as agents: [Agents management](agents.md)
- Price coding tools or mark subscription plans as unbilled: [Usage & prices](usage.md)
- Manage personal runtimes and scheduling preferences: [My conversations & side panel](chat.md)
