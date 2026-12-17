---
title: Tune Studio runtimes for multi-agent work
metaDescription: Tune Linux and systemd for high-concurrency NocoBase Studio runtimes and co-locate all workflow agents on every host for faster runs, lower resource use, and fewer wasted tokens.
---

When a team runs NocoBase Studio at scale, runtime configuration directly determines throughput, task turnaround time, hardware efficiency, and token spend. Getting the best results comes down to two complementary practices:

- **OS and runner service tuning**: Lift hidden thread, memory, and Node.js heap limits, and pair cgroup memory guards with `OOMPolicy=continue` so a single runaway build never takes down the entire runtime.
- **Co-locating every workflow agent on each runtime**: Install all coding agents used across your workflow on every shared runtime so each issue completes planning, implementation, independent cross-review, and acceptance inside one working directory on one machine.

## Fastest path: hand this guide to your local agent

You do not need to edit config files host by host. Once your workstation is connected as described in [Operate Studio with a local agent](operate-studio-with-local-agent.md), send this page directly to your local coding agent. It can audit existing hosts or provision new ones—including installing coding tools, guiding sign-in, registering the runner, and applying every tuning setting below:

```prompt
Audit runner-1, runner-2, and runner-3 against this runtime tuning guide. Check each host's hardware, swap/ZRAM, kernel thread limits, systemd drop-in settings, workflow coding tools, and nocobase-runner status. List what is missing on each host first; after I confirm, apply the updates and verify that every setting is active.
```

## Hardware sizing and concurrency slots

### Isolation, host sizing, and disk recommendations

- **Isolate runtimes from Studio**: Run each runner on a dedicated Linux virtual machine (Ubuntu 24.04 LTS recommended) or container so builds and tests never compete with the Studio server. For baseline sizing, see [Hardware requirements](../studio/setup/hardware.md).
- **Avoid splitting hosts too small**: Because each runtime executes multiple agents across the full lifecycle of an issue—including installs, type-checking, builds, and browser tests—smaller VMs quickly bottleneck on RAM. Aim for **8–16 vCPU and 28–32 GB RAM** per shared runtime. Only split a large physical host (for example 64 GB RAM or more) when each resulting VM still keeps 28–32 GB RAM (leaving 6–8 GB for the hypervisor).
- **300 GB SSD is plenty**: With the shared bare-repo cache, hard-linked `.pnpm-store`, and built-in automatic garbage collection, a 300 GB SSD comfortably handles long-term high-concurrency operation—you rarely need larger disks.

### Recommended slots and cgroup memory ratios

As a conservative starting point, [Runner hardware and concurrent sessions](../studio/setup/hardware.md#runner-hardware-and-concurrent-sessions) recommends budgeting 4 GB of RAM per concurrent session. Because AI coding work alternates between I/O-bound model thinking and brief CPU/memory spikes during builds and tests, applying the cgroup guards, ZRAM, and thread limits in this guide lets each host sustain higher effective concurrency (`slots`):

| Host tier | Recommended `slots` | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | Typical use |
| --- | --- | --- | --- | --- | --- |
| 8 vCPU / 16 GB RAM | 4–6 | `11G` | `13G` | `6G` | Small team or personal high-frequency runtime |
| 8–10 vCPU / 28–32 GB RAM | 6–10 | `22G` | `25G` | `10G` | Standard shared runtime |
| 16 vCPU / 28–32 GB RAM | 10–12 | `22G` | `25G` | `10G` | High-throughput shared runtime |

- Always reserve at least **3–6 GB of RAM** outside `MemoryMax` for the OS, SSH, and core system daemons.
- Start new runtimes conservatively, watch `memory peak` in `journalctl` and CPU load under peak traffic, and step `slots` up gradually.

## OS and runner service tuning

Run `nocobase-runner.service` under a dedicated non-root user with `systemd --user`, and keep every override in separate drop-in files under `~/.config/systemd/user/nocobase-runner.service.d/*.conf`. Drop-ins survive runner auto-updates and `nocobase-runner service install`.

### Enable linger and resilient restarts

Keep the user systemd manager active even when no SSH session is open and after reboots:

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
```

Confirm both `State=active` and `Linger=yes`. Keep these unit settings in the main service definition:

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

- `StartLimitIntervalSec=0` and `Restart=always` prevent transient failures from hitting systemd's restart burst limit and leaving the runner stopped.
- `KillMode=mixed` terminates the main process cleanly before cleaning up remaining child processes.
- In `~/.nocobase-runner/settings.json`, keep `"autoUpdate": true` and `"agentTools": "runner"` so every host uses the runner's bundled Node.js and pnpm consistently.

### Protect the host with cgroup memory limits and `OOMPolicy=continue`

This is the single most important reliability setting on a high-concurrency runtime. When several tasks run `tsc`, Vite builds, or Playwright tests at the same time, one process can occasionally spike in memory:

- Without cgroup limits, a runaway process can exhaust host RAM and freeze SSH access to the VM.
- With `MemoryMax` alone, systemd's default `OOMPolicy=stop` tears down the **entire** `nocobase-runner.service` unit after one OOM kill—failing every other healthy run on the same host.

For a 28–32 GB machine (scale proportionally for other sizes), add two drop-ins:

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`:

```ini
[Service]
MemoryHigh=22G
MemoryMax=25G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`:

```ini
[Service]
OOMPolicy=continue
```

`MemoryHigh` applies gentle reclaim pressure before hitting the ceiling, `MemoryMax` guarantees the host stays reachable, and `OOMPolicy=continue` ensures the kernel kills only the offending child process while the runner daemon and all other active runs keep going.

### Add ZRAM, disk swap, and low swappiness

Pairing **high-priority ZRAM** with a **low-priority disk swapfile** absorbs short TypeScript, Node.js, and bundler memory spikes smoothly without disk thrashing:

1. Install `zram-tools` and configure `zstd` compressed swap in `/etc/default/zramswap`:

```ini
ALGO=zstd
PERCENT=50
PRIORITY=100
```

2. Create a 4–8 GB `/swapfile` at lower priority (such as `10` or `-2`) as a final safety net.
3. Lower swappiness in `/etc/sysctl.d/99-swappiness.conf` so active working sets stay in RAM until pressure builds:

```ini
vm.swappiness = 20
```

> [!NOTE] Check whether your VM image ships without swap
> Many cloud and minimal VM images start with `SWAP: 0B`. Without ZRAM or a swapfile enabled, `MemorySwapMax` has no backing space. Run `swapon --show` after setup to verify both `zram0` and `/swapfile` are active.

### Raise thread and process limits for high concurrency

Each concurrent slot spawns a whole process tree: `nb-r-worker`, the coding agent, pnpm, `tsx`, Vite, multiple `esbuild` workers, multi-threaded `tsc`, and test runners. Default Linux VM user process limits (often around 3,200) and systemd's default `TasksMax` can trigger `EAGAIN` or `pthread_create` failures at 8–12 concurrent slots.

Raise all three limits together:

1. Increase the kernel thread ceiling in `/etc/sysctl.d/99-nocobase-runner-threads.conf` and apply with `sudo sysctl --system`:

```ini
kernel.threads-max = 65536
```

2. Increase the runner's `LimitNPROC` in `~/.config/systemd/user/nocobase-runner.service.d/limit-nproc.conf`:

```ini
[Service]
LimitNPROC=8192
```

3. Increase the cgroup task ceiling:

```bash
systemctl --user set-property nocobase-runner.service TasksMax=4096
```

Also verify `LimitNOFILE=1048576` and `vm.max_map_count=1048576`. If a host frequently runs many `vite` or `tsx watch` servers in parallel, raise `fs.inotify.max_user_instances = 1024` and `fs.inotify.max_user_watches = 524288` in `/etc/sysctl.d/`.

### Increase the Node.js heap ceiling

Large TypeScript monorepos can hit Node.js's default ~4 GB heap limit during full type-checks or builds. Raise it in `~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`:

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

Because the outer cgroup `MemoryMax` and `OOMPolicy=continue` remain in force, heavy builds get headroom without risking host stability.

### Rely on shared caches and automatic GC

`nocobase-runner` manages local caching and disk cleanup automatically (see [Update and clean up](../studio/reference/runner.md#update-and-clean-up)):

- **Shared `.pnpm-store`**: Stored under `~/.nocobase-runner-work/.pnpm-store` and hard-linked across workspaces to save disk space and install time.
- **Shared bare repositories**: Cached under `~/.nocobase-runner/repos` so checkouts and submodules reuse local Git objects.
- **Scheduled garbage collection**: Removes completed task workspaces and prunes the shared pnpm store automatically; trims regenerable directories like `node_modules` after `artifact-ttl` (default `24h`) while keeping source checkouts; skips directories with unpushed commits. Set a higher disk safety floor if needed with `nocobase-runner config set min-free-disk 15G`.

### Reload and verify active limits

After creating the drop-in files, reload systemd and confirm every effective property:

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## Co-locate all workflow agents on every runtime for cross-review

OS tuning makes each host fast and reliable; the architectural multiplier for **quality, speed, hardware efficiency, and token cost** comes from combining two practices:

- **Role-based specialization with independent cross-review**: Match each workflow stage to the best-fitting model, and never let the model that wrote the code review its own changes.
- **Homogeneous runtimes with every workflow agent installed**: Regardless of which commercial or open-source tools and models your team chooses, install all of them on every shared runtime so an entire issue runs inside a single working directory on one host.

### Why splitting runtimes by agent hurts throughput

Splitting tools across dedicated hosts—for example, putting the planning/review agent on Host A, the coding agent on Host B, and another reviewer on Host C—forces every multi-step issue to hop across machines:

- Every hop pays a 2–5 minute cold-start penalty to re-checkout repositories, initialize submodules, run `pnpm install`, and rebuild artifacts or test environments.
- One issue ends up occupying 2–3 separate worktrees and `node_modules` trees across hosts, multiplying disk usage.
- If the dedicated host for one tool is busy or offline, the whole pipeline stalls or skips independent review.

### Speed, hardware, and token gains from single-host affinity

When every shared runtime has your full agent stack installed, Studio keeps all runs for an issue pinned to **the same machine and the same working directory** from start to finish:

| Dimension | Split hosts by agent | All workflow agents on every host |
| --- | --- | --- |
| **Turnaround speed** | Repeated environment cold starts on every handoff | Environment is prepared once; review, verification, and fixes start immediately on warm dependencies and build outputs |
| **Hardware efficiency** | Multiple copies of each workspace across hosts and scattered GC | One workspace per issue, significantly lower disk footprint, maximum `.pnpm-store` hit rate, and clean single-host GC |
| **Token efficiency** | Handoffs and cold environments cause repeated codebase exploration; using one expensive model everywhere inflates cost | Strong reasoning models focus on design and review while high-throughput models handle routine coding; warm sessions on the same host avoid re-reading the repo during follow-up fixes |
| **Quality and resilience** | One busy or offline specialty host blocks the flow | Every runtime is interchangeable, independent cross-review always runs locally, and rate limits or outages can fail over cleanly |

### Role separation and independent cross-review

Teams vary widely in budget, compliance requirements, and preferred providers. Pick the tools and models that fit your organization, define clear strengths under **Agent management** in Studio, and install the full set on every shared runtime:

| Stage | What matters most | Division of work |
| --- | --- | --- |
| **Coordination (Lead Agent)** | Reliable rule following, reading reviews and CI cleanly | Assign a primary coordinator and a distinct fallback tool/model for timeout failover |
| **Design, architecture, and hard debugging** | Deep reasoning and edge-case analysis | Route to your strongest reasoning model to write a brief approach before implementation |
| **Implementation and refactoring** | Steady engineering execution, throughput, and cost efficiency | Route to your primary coding agent; optionally designate a specialist agent for frontend UI and visual checks |
| **Independent cross-review and acceptance** | Fresh perspective free of author bias | **Never let the author model review its own code**—dispatch a different vendor or model to review and verify in the same workspace on the same host |

Two common stacks teams use (adapt freely to your environment):

- **Commercial multi-vendor stack**: Install **Claude Code, Codex, and Antigravity CLI (AGY)** on every runtime—for instance, using Codex for coordination and bulk implementation, Claude for frontend UI, complex design, and key reviews, and AGY for architecture, hard investigations, and independent cross-review and acceptance.
- **Open-source or hybrid stack**: Install **OpenCode or DeepSeek Harness** (backed by open-source models such as DeepSeek) alongside a separate strong reasoning tool on every runtime—letting cost-effective open-source models handle routine coding and tests while a distinct model performs architectural checks and independent cross-review in the same directory.

> [!TIP] Pair single-host workspaces with disciplined session reuse
> Reuse the implementer's warm session on the same host for follow-up review fixes and CI repairs so it does not re-read the codebase. Start a fresh session for the initial independent review or a new wave of requirements to prevent context bloat, and limit targeted re-reviews on incremental diffs to a couple of rounds before refreshing.

### Verify installations and sign-in on each host

- **One user, one PATH**: Install every coding CLI your team uses (`claude`, `codex`, `agy`, `opencode`, `dsh`, and so on) under the same system user that runs `nocobase-runner`, and confirm all binaries are on the service `PATH` (such as `~/.local/bin`).
- **Verify non-interactive auth**: Complete sign-in or credential setup under that user (store sensitive variables with `nocobase-runner env set` rather than committing them to repositories).
- **Confirm homogeneity in Studio**: Open **Agent management › Runtimes** and verify that every shared runtime reports all workflow tools as enabled and authenticated. See [Runtimes](../studio/configure/runtimes.md) for ongoing maintenance.

## New runtime launch checklist

Hand this checklist to your local coding agent whenever you add a runtime host:

- [ ] **Isolation and sizing**: Dedicated Linux VM (Ubuntu 24.04 LTS recommended), separate from Studio; 8–16 vCPU, 28–32 GB RAM, 300 GB SSD.
- [ ] **User and linger**: Dedicated non-root user with `sudo loginctl enable-linger "$USER"` enabled.
- [ ] **Layered memory buffer**: `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`), a 4–8 GB `/swapfile`, and `vm.swappiness=20`, verified with `swapon --show`.
- [ ] **Kernel thread and watcher limits**: `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) applied via `sudo sysctl --system`; raise `fs.inotify.max_user_instances` if running many dev watchers.
- [ ] **All workflow agents installed**: Every coding tool used across your workflow is installed, on the service `PATH`, and authenticated for non-interactive use.
- [ ] **Runner registered**: Registered with a one-time Studio token, with `"autoUpdate": true` and `"agentTools": "runner"` in `settings.json`.
- [ ] **Core systemd drop-ins**: `memory.conf` (leaving 3–6 GB for the OS), `oom.conf` (`OOMPolicy=continue`), `limit-nproc.conf` (`LimitNPROC=8192`), `node-heap.conf` (`NODE_OPTIONS=--max-old-space-size=8192`), and `TasksMax=4096`.
- [ ] **Reload and verify**: `systemctl --user show nocobase-runner.service` confirms every limit is active.
- [ ] **Studio capacity and tools**: Configured with the intended scope, all workflow tools enabled, and `slots` matched to host capacity.
- [ ] **End-to-end smoke test**: `nb-studio runtime list --json` shows the host online with all tools authenticated, and a test issue covering implementation plus independent cross-review completes in one working directory on that host.
