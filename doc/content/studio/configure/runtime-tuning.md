---
title: Runtime tuning
metaDescription: Size hardware and concurrency slots for production Linux Runners, configure systemd, cgroup memory guardrails, ZRAM, and thread limits, and co-locate multiple coding tools on one host.
---

In production, how you tune your Runner hosts directly determines concurrency throughput, stability, and hardware efficiency. Tuning comes down to two things:

1. **OS and Runner service tuning**: Raise thread, file descriptor, and Node.js heap limits, and pair cgroup memory guardrails with `OOMPolicy=continue` so one runaway task never brings down every other run on the host.
2. **Co-locating multiple tools on one runtime**: Install the coding tools and models used for coordination, development, and independent cross-review on the same host so a task reuses one checkout, dependency tree, and build cache from start to finish instead of cold-starting on multiple machines.

This guide targets shared Runners on dedicated Linux VMs or servers. For basic setup and UI controls, see [Runtimes](runtimes.md); for CLI commands, see [nocobase-runner commands](../reference/runner.md).

## Automate tuning with a local coding agent

You do not need to SSH into every host and edit files by hand. Set up [Operate Studio with a local agent](../admin/local-agent-ops.md) first (connected to Studio and SSH-ready for your Runner hosts), then hand this guide to your local coding agent so it audits each host read-only, shows you the diff, and applies and verifies changes after your approval:

```prompt
Read https://docs.nocobase.com/studio/configure/runtime-tuning/ and audit/tune these runtimes (<runner-1, runner-2>):
1. Inspect read-only on each host: CPU, RAM, disk, Swap/ZRAM, sysctl settings (vm.swappiness, vm.page-cluster, kernel.threads-max), systemd drop-ins (MemoryHigh, MemoryMax, MemorySwapMax, OOMPolicy, LimitNPROC, TasksMax, NODE_OPTIONS), linger status, min-free-disk, plus installation and sign-in status for our coding tools (<list tools>), Git provider CLI, and nocobase-runner.
2. If any coding tool is missing or not signed in, or a host is not registered yet, walk me through installing, signing in, and registering it first.
3. Produce a per-host tuning plan and exact file contents based on the doc's sizing rules. Wait for my confirmation before applying changes, reloading services, and verifying with systemctl --user show, swapon --show, and nb-studio runtime list.
```

The sections below detail the rationale and reference parameters for manual checks or agent execution.

## Hardware sizing and concurrency slots

### Host isolation and baseline specs

- **Isolate Runners from Studio**: Deploy Runners on dedicated Linux VMs (Ubuntu 24.04 LTS recommended) or separate hosts so parallel builds and tests never impact Studio web responsiveness.
- **Avoid over-slicing hosts**: Each shared Runner handles multiple concurrent sessions plus local builds, type checks, and E2E tests. Start production Runners at **16 vCPU, 32 GB RAM, and 200 GB+ disk** (see [Hardware and capacity planning](../setup/hardware.md)). On physical hosts with 64 GB+ RAM, split VMs at 16 vCPU / 32 GB RAM minimum while leaving 6–8 GB for the hypervisor.
- **Disk sizing**: A **300 GB SSD** handles sustained production workloads comfortably thanks to shared bare Git caches, hard-linked `.pnpm-store` reuse, and built-in automatic GC. Local laptop trials still target concurrency 2 and 8 GB RAM.

### Concurrency slot sizing

**Max concurrency** in **Agent Management › Runtimes** (referred to as `slots` internally and in the CLI) caps how many Agent execution instances run at once on a host. Every step—coordination, implementation, review, or session turn—consumes 1 slot and frees it when done. When all slots are full, new steps wait in the queue or route to another idle host.

Because engineering runs alternate between waiting on model responses and running local builds or tests, budget roughly 4 GB RAM per concurrent session and use these baselines for `slots` and cgroup limits:

| Host spec | Recommended disk | Recommended `slots` | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | Use case |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 GB RAM | 200–300 GB SSD | 6–8 (up to 10–12 after monitoring load) | `24G` | `26G` | `10G` | Standard production shared Runner |
| 16–32 vCPU / 64 GB RAM | 300 GB SSD | 12–14 | `50G` | `56G` | `16G` | High-concurrency shared Runner (or split into two 32 GB VMs) |

Sizing guidelines:

- Reserve at least **4–6 GB of physical RAM** for the OS, SSH, and core daemons—never set `MemoryMax` right up to total host RAM. Also ensure `total usable RAM − MemoryMax` stays comfortably above Studio's memory pause floor (2 GiB by default), and leave extra headroom if the host also runs a local database (such as PostgreSQL) or other persistent services.
- Start a new host with conservative concurrency, watch peak memory in `journalctl` and CPU load under real traffic, and increase gradually.

## OS and systemd tuning

Run `nocobase-runner.service` under a dedicated non-root user via `systemd --user`, and keep all overrides inside drop-in files under `~/.config/systemd/user/nocobase-runner.service.d/*.conf`. Drop-ins survive runner auto-updates and `nocobase-runner service install`.

### Enable linger and self-healing restarts

Ensure the user service starts on boot and stays running without an interactive login session:

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# Expected output: State=active / Linger=yes
```

Keep these core restart directives in the main unit:

```ini
[Unit]
Description=NocoBase runner
After=network-online.target
StartLimitIntervalSec=0

[Service]
Restart=always
RestartSec=60
StandardOutput=null
StandardError=journal
KillMode=mixed
```

- `StartLimitIntervalSec=0` with `Restart=always` prevents transient failures from hitting systemd's restart burst limit and leaving the service dead.
- `KillMode=mixed` gracefully stops the main process first, then cleans up leftover child process trees.
- In `~/.nocobase-runner/settings.json`, keep `"autoUpdate": true` and `"agentTools": "runner"` so every host uses the runner-managed Node and pnpm toolchain consistently.

### cgroup memory guardrails and OOM isolation

When multiple tasks run TypeScript compilation (`tsc`), Vite bundling, or Playwright browser tests concurrently, a single runaway process can spike memory:

- **Without cgroup limits**: A leaking build can exhaust all host RAM, lock out SSH, and take down the entire VM.
- **With `MemoryMax` alone (without `OOMPolicy=continue`)**: systemd defaults to `OOMPolicy=stop`, killing the entire `nocobase-runner.service`—and every healthy parallel task on that host—when a cgroup OOM fires.

For a 32 GB Runner host, create two drop-in files (scale proportionally for other host sizes using the table above):

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`:

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`:

```ini
# On OOM, kill only the offending process instead of stopping the entire runner service
[Service]
OOMPolicy=continue
```

- `MemoryHigh` is the soft limit that triggers proactive memory reclamation and throttling.
- `MemoryMax` is the hard ceiling keeping the OS responsive and reachable over SSH.
- `OOMPolicy=continue` ensures the kernel terminates only the offending child process while the Runner daemon and all sibling tasks keep running.

### ZRAM and disk swap buffer

To absorb short-lived TypeScript, Node.js, and Vite memory spikes smoothly, combine high-priority ZRAM with a lower-priority disk swapfile:

1. **Enable `zram-tools`** (`/etc/default/zramswap`):

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   Allocating 50% of RAM as `zstd`-compressed swap at priority `100` compresses JS/build pages efficiently with minimal latency and zero disk I/O thrashing.

2. **Add a 4–8 GB disk `/swapfile`** at a lower priority (such as `10` or `-2`) as a safety net for extreme spikes before a hard OOM triggers.
3. **Tune swappiness and readahead** (`/etc/sysctl.d/99-swappiness.conf`):

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` keeps active working sets in RAM until memory pressure rises; `vm.page-cluster = 0` disables multi-page readahead, avoiding wasted decompression on random ZRAM reads.

> [!NOTE]
> Many cloud images and minimal VM templates ship with zero swap (`SWAP: 0B`), which renders `MemorySwapMax` ineffective. After provisioning a host, run `swapon --show` to confirm both `zram0` and `/swapfile` are active.

### Thread, process, and file watch limits

Each active slot spawns a full tree of processes and threads (`nb-r-worker`, the coding agent, `pnpm`, `tsx`, `vite`, multiple `esbuild` workers, multi-threaded `tsc`, and test processes). On some 28–32 GB VM images, Linux defaults `kernel.threads-max` to roughly `6800`, causing systemd's default 15% `TasksMax` to cap out around `1022`—triggering `fork` or `pthread_create` `EAGAIN` errors under concurrency.

Raise both the kernel ceiling and the service drop-in (avoid `systemctl --user set-property` for `TasksMax`, which is easy to miss when cloning VMs or syncing drop-in folders):

1. Raise the global kernel thread limit in `/etc/sysctl.d/99-nocobase-runner-threads.conf` and apply with `sudo sysctl --system`:

   ```ini
   kernel.threads-max = 65536
   ```

2. Raise both process and cgroup task limits in `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf`:

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

Also verify these standard baselines:

- `LimitNOFILE=1048576` for parallel file I/O in large repositories.
- `vm.max_map_count=1048576` for large memory mappings used by databases and runtimes.
- If a host frequently runs multiple `vite` or `tsx watch` instances concurrently, add `fs.inotify.max_user_instances = 1024` and `fs.inotify.max_user_watches = 524288` under `/etc/sysctl.d/`.

### Node.js heap limit

Large TypeScript monorepos often hit Node.js's default ~4 GB heap ceiling during full builds or type checks. Raise it via drop-in:

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`:

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

With the outer cgroup `MemoryMax` and `OOMPolicy=continue` in place, heavy build steps have room to succeed without jeopardizing host stability.

### Reload and verify

After writing all drop-ins, reload systemd, restart the runner, and verify the active values:

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## Dependency caching and disk cleanup

`nocobase-runner` ships with built-in cache reuse and garbage collection to keep disk usage flat over time:

- **Shared dependency store (`.pnpm-store`)**: Located at `~/.nocobase-runner-work/.pnpm-store`, hard-linking packages across all tasks on the host to slash both disk usage and install time.
- **Shared bare repository cache (`repos`)**: Located at `~/.nocobase-runner/repos`, serving local Git objects for checkouts and submodule initialization without repeatedly fetching full history.
- **Scheduled automatic GC**:
  - Automatically removes `.task` and `.manager.task` directories after tasks finish and prunes the shared `.pnpm-store`.
  - Strips regenerable directories (`node_modules`, `.next`, `.turbo`, etc.) from workspaces idle longer than `artifact-ttl` (24h default) while preserving source files.
  - Skips any workspace containing unpushed commits or edits so work is never lost.
  - Set a disk reserve matching your SSD size—for example `nocobase-runner config set min-free-disk 15G`—to pair with Studio's [overload auto-pausing](runtimes.md#resource-overload).

<span id="multi-tool-same-host"></span>

## Co-locating multiple tools on one runtime

OS tuning keeps each host stable; **co-locating two or more coding tools and models on every Runner host** makes day-to-day execution fast. When coordination, design, coding, and independent cross-review all run on the same host, every stage reuses the existing repository checkout, installed dependencies, and build artifacts—eliminating repeated environment cold starts and cutting both latency and resource waste.

### Why you should not split hosts by Agent

Splitting hosts by tool or model (for instance, host A for review tools and host B for coding tools) forces every task to bounce across machines through the standard workflow (coordination → design → implementation → independent cross-review → fixes → acceptance testing):

::figure studio-runtime-co-location | Split-by-agent cross-host handoffs vs. co-locating multiple tools in a single workspace on one runtime host

| Dimension | Split hosts by Agent (cross-host relay) | Co-located tools on one host (single workspace loop) |
| --- | --- | --- |
| Speed | Every host switch cold-starts: fresh checkout, submodule init, `pnpm install`, and rebuild—adding minutes per round. | Environment initializes once; reviews, fixes, and tests reuse existing dependencies and build outputs immediately. |
| Disk and cache | One task duplicates workspaces and `node_modules` across machines, fragmenting cache hit rates. | One workspace per task, high `.pnpm-store` reuse, and clean single-host GC after completion. |
| Token spend | Cross-host jumps and cold context force Agents to re-explore repo layout and build scripts. | Stage-appropriate routing plus warm session reuse minimizes repeated repo reads. |
| Availability | Losing or saturating a specialized host stalls every review or coding stage across the team. | Every Runner host is interchangeable and can run a task end to end, including cross-model review. |

### Stage routing and cross-review guidelines

Mix commercial or open-source tools to fit your budget and compliance policy. What matters is setting clear responsibilities under [Configure the Agent team](agents.md) and installing the full set on every host:

| Stage | What matters most | Routing guideline |
| --- | --- | --- |
| Coordination | Reliable workflow adherence, accurate reading of review feedback and CI status | Assign a dependable primary Lead Agent plus a second tool/model as fallback. |
| Design and deep debugging | Strong reasoning and edge-case coverage | Route to a high-reasoning model to lock down the plan before writing code. |
| Routine coding and refactoring | Steady engineering execution, long-context handling, good cost-to-speed ratio | Route to your main implementation Agent; assign UI-heavy tasks to a model strong in frontend detail. |
| Independent cross-review and acceptance | Fresh perspective free from implementation bias | Never let a model review its own code—have a different provider or model review in place in the same workspace. |

Example tool pairings:

- **Multi-commercial stack**: Install Claude Code, Codex, and Antigravity CLI on every host—for example, Codex for large-scale implementation and coordination, Claude Code for frontend work and critical reviews, and Antigravity CLI for architecture design, hard debugging, and independent cross-review.
- **Open-source or hybrid stack**: Pair OpenCode or DeepSeek Harness (running open-weights models) with a strong reasoning tool on every host—using open models for routine implementation and tests while the second model handles design and in-place cross-review.

Follow these session reuse habits to keep token usage lean:

- **Consecutive fixes by the same implementer**: Reuse the warm session in the same workspace when addressing review comments or CI failures on the same PR/branch.
- **First independent review or a new requirement**: Start clean with `--fresh-session` to prevent context bloat and confirmation bias.
- **Re-reviewing blockers in the same review cycle**: Reuse the original review session only for incremental diffs (`old_sha..new_sha`), capping reuse at 2 rounds.

### Verify multi-tool setup on each host

- **Shared OS user and `PATH`**: Install all coding tools (such as `claude`, `codex`, `agy`, `opencode`, `dsh`) under the same OS user that runs `nocobase-runner` and ensure they are on the service `PATH` (for example `~/.local/bin`).
- **Non-interactive authentication**: Sign in to each tool—or inject credentials via `nocobase-runner env set` or managed host env—under that service user. Never commit credentials to repositories.
- **Verify uniform setup in Studio**: Open **Agent Management › Runtimes** and confirm every shared host has all workflow tools enabled and showing **Signed in**.

## New runtime launch checklist

Hand this checklist to your local coding agent or ops engineer whenever provisioning a new Runner host:

- [ ] **Isolation and hardware**: Dedicated Linux VM (Ubuntu 24.04 LTS recommended), separate from Studio, with at least 16 vCPU, 32 GB RAM, and 200 GB+ disk (300 GB SSD recommended).
- [ ] **Service user and linger**: Dedicated non-root user with `sudo loginctl enable-linger "$USER"` verified (`State=active`, `Linger=yes`).
- [ ] **Tiered memory buffer**: `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`), 4–8 GB `/swapfile`, `vm.swappiness=20`, and `vm.page-cluster=0` active in `swapon --show`.
- [ ] **Kernel thread and watch limits**: `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) applied via `sudo sysctl --system`, plus raised `fs.inotify.max_user_instances` and `fs.inotify.max_user_watches` if needed.
- [ ] **All coding tools and Git CLIs**: Every tool required for coordination, coding, and review plus the matching Git CLI (`gh`, `glab`, `gt`, etc.) installed, authenticated non-interactively, and on the service `PATH`.
- [ ] **Registration and base config**: Registered with a fresh Studio token; `settings.json` has `"autoUpdate": true` and `"agentTools": "runner"`; `nocobase-runner config set min-free-disk 15G` configured (default is only `5G`).
- [ ] **Four systemd drop-ins**: `memory.conf` (leaving 4–6 GB headroom above Studio's memory pause floor), `oom.conf` (`OOMPolicy=continue`), `tasks.conf` (`LimitNPROC=8192`, `TasksMax=4096`), and `node-heap.conf` (`NODE_OPTIONS=--max-old-space-size=8192`).
- [ ] **Reloaded and verified**: `systemctl --user show nocobase-runner.service` confirms `OOMPolicy`, `MemoryHigh`, `MemoryMax`, `MemorySwapMax`, `TasksMax`, and `LimitNPROC` are active.
- [ ] **Studio settings**: Scope set to **Shared**, all workflow tools enabled, and `slots` matched to host RAM.
- [ ] **End-to-end smoke test**: `nb-studio runtime list --json` shows the host online with `authenticated: true` for every tool, and a test task completes both implementation and independent cross-review inside a single workspace on that host.
