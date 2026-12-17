---
title: Tune Studio runtimes for multi-agent work
metaDescription: Fine-tune Linux and systemd on every runtime host and co-locate all workflow agents on each machine for independent cross-review, maximum throughput, lower hardware use, and minimal token spend.
---

In production NocoBase Studio deployments, how you configure your runtime (runner) fleet directly determines **concurrent throughput, task turnaround speed, hardware utilization, and token consumption**.

Bringing a runtime fleet to its sweet spot—**maximum throughput, minimal hardware footprint, lowest token spend, and fastest per-task completion**—relies on two pillars working together:

1. **Pillar 1: Fine-tuned Linux OS and runner service configuration**—removing hidden concurrency ceilings (thread limits, memory thrashing, Node.js heap caps) and pairing cgroup memory guards with `OOMPolicy=continue` so a single misbehaving task never takes down the whole host.
2. **Pillar 2: All workflow agents co-located on every runtime + independent cross-review and acceptance**—no matter which commercial or open-source models and coding tools your team prefers (such as Claude Code, Codex, Antigravity CLI, DeepSeek Harness, or OpenCode), install **every agent needed across the full lifecycle** (coordination, design, implementation, cross-review, and acceptance) **on every runtime**, so each task runs start to finish inside one working directory on one machine with zero cross-host switching overhead.

---

## Quickest rollout: hand this guide straight to your local agent

You do not need to SSH into every server and edit configs line by line. Using the workstation setup from [Operate Studio with a local agent](operate-studio-with-local-agent.md) (connected to Studio and able to SSH into your target hosts), **send this entire page to your local coding agent**. Whether provisioning a fresh server from scratch (installing coding agents, guiding sign-in, registering the runtime) or tuning existing machines and verifying compliance, let the agent handle it:

```prompt
Please read this NocoBase Studio runtime best-practice guide and provision/tune the following runtimes (<runner-1, runner-2, runner-3>) to optimal state:
1. First perform a read-only audit of each host's CPU/RAM/disk, Swap/ZRAM, kernel.threads-max, systemd drop-ins (MemoryHigh/MemoryMax/MemorySwapMax, OOMPolicy, LimitNPROC, TasksMax, NODE_OPTIONS), linger status, and the installation and auth status of our workflow coding tools (such as <list your team's tools>) and nocobase-runner.
2. For any missing coding tools, incomplete logins, or hosts not yet connected to Studio, help me install, authenticate, and register them first (I will provide the Studio registration command, or you can generate a token via nb-studio).
3. Match each host's actual RAM and CPU count against the sizing table in this guide, present a per-host change list and exact file contents, and once I confirm, apply the changes host by host, reload services, and verify everything via systemctl --user show, swapon --show, and nb-studio runtime list.
```

The sections below explain the engineering rationale behind each setting and serve directly as the standard specification your agent can apply and verify.

---

## Hardware sizing and concurrency slot planning

### Host isolation, VM sizing, and disk recommendations

- **Isolate runtimes from the Studio server**: Deploy runtimes on dedicated Linux virtual machines (Ubuntu 24.04 LTS recommended) or containers so AI builds and test suites never interfere with Studio itself.
- **Do not slice machines too thin—prioritize ample RAM and CPU per host**: Because each runtime runs multiple workflow agents concurrently on the same task (including local builds, type-checking, and end-to-end tests), **splitting a physical host into ever-smaller VMs is counterproductive**. Too little RAM per host severely restricts concurrency and single-task headroom. Aim for **8–16 vCPU and 28–32 GB RAM** per shared runtime. Only split a large physical host (for example 64 GB RAM or more) into a small number of large VMs when each VM still retains 28–32 GB of RAM (leaving 6–8 GB for the hypervisor) to isolate process trees and maintenance windows.
- **300 GB SSD is plenty—you rarely need larger**: Thanks to the shared bare-repository cache (`~/.nocobase-runner/repos`), hard-linked `.pnpm-store` reuse, and built-in scheduled garbage collection, a 300 GB SSD comfortably supports long-term high-concurrency operation without overspending on storage.

### Recommended host tiers and concurrency slots (`slots`)

**What is a concurrency slot (`slots`)?** Under **Agent management › Runtimes** in Studio, each runtime has a **maximum concurrency** setting (reported as `slots` in the CLI and runner config). It caps **how many runs (active agent executions) that host can execute at the same time**. Each active step—such as a coordination turn, coding run, code review, or conversation turn—occupies 1 slot and frees it as soon as the run finishes. When all slots on a host are busy, incoming runs either queue or get routed by Studio to another eligible runtime with open slots.

AI development workloads alternate between **model thinking waits (I/O-bound) and local builds or test runs (CPU and memory spikes)**, so concurrent runs rarely hit heavy compilation at the exact same second. Choosing the right `slots` count maximizes concurrency during model waits without triggering heavy contention when several builds overlap:

| Host tier | Recommended `slots` | cgroup `MemoryHigh` | cgroup `MemoryMax` | cgroup `MemorySwapMax` | Typical use |
| --- | --- | --- | --- | --- | --- |
| **8 vCPU / 16 GB RAM** | 4–6 | `11G` | `13G` | `6G` | Small teams / high-frequency personal runtime |
| **8–10 vCPU / 28–32 GB RAM** | 6–10 | `22G` | `25G` | `10G` | Standard shared runtime (sweet spot) |
| **16 vCPU / 28–32 GB RAM** | 10–12 | `22G` | `25G` | `10G` | High-throughput primary shared runtime |

> **Slot sizing guidelines**:
> - Always reserve at least **3–6 GB of physical RAM** outside `MemoryMax` for the OS, SSH, and base networking daemons—never set `MemoryMax` to 100% of host RAM.
> - Start a new runtime with a conservative slot count, observe `memory peak` in `journalctl` and CPU load under peak traffic, and step up gradually to the sweet spot.

---

## Pillar 1: OS and runner service configuration

Run `nocobase-runner.service` under a dedicated non-root user via `systemd --user`, and place every tuning override in separate drop-in files under `~/.config/systemd/user/nocobase-runner.service.d/*.conf`. That way, runner auto-updates or re-running `nocobase-runner service install` never overwrite your tuning.

### 1. Enable linger and resilient auto-restart

Make sure the runner starts automatically on boot and stays alive with no interactive SSH session open:

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# Expected output: State=active / Linger=yes
```

Keep these core supervision directives in the main service unit:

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

- `StartLimitIntervalSec=0` + `Restart=always`: prevents transient bursts of errors from hitting systemd's restart limit and leaving the runner down permanently.
- `KillMode=mixed`: gracefully stops the main process first, then cleans up any remaining child processes.
- In `~/.nocobase-runner/settings.json`, keep `"autoUpdate": true` and `"agentTools": "runner"` so every host uses the runner's bundled Node.js/pnpm toolchain without version drift.

### 2. cgroup memory guards + `OOMPolicy=continue` (rule #1 against cascading failures)

This is the **single most critical stability setting** for a high-concurrency runner.

When multiple tasks run TypeScript compilation (`tsc`), frontend bundling (Vite), or Playwright browser tests in parallel, one task will occasionally spike in memory:

- **Without cgroup limits**: the runaway process consumes all host RAM, freezing SSH and knocking the entire VM offline.
- **With `MemoryMax` but without `OOMPolicy=continue`**: systemd defaults to `OOMPolicy=stop`, so a single cgroup OOM kill causes systemd to **tear down the entire `nocobase-runner.service`**, failing every other healthy run on the same machine at once.

**Standard drop-in configuration** (for a 28–32 GB host; scale proportionally for other tiers):

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`:

```ini
[Service]
MemoryHigh=22G
MemoryMax=25G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`:

```ini
# Kill only the offending process selected by the kernel instead of stopping the whole unit.
# Without this, one cgroup OOM kill stops the entire runner and fails all concurrent runs.
[Service]
OOMPolicy=continue
```

- `MemoryHigh` is the soft limit that gently triggers memory reclaim and throttling before hard OOM;
- `MemoryMax` is the hard ceiling keeping the host OS reachable and manageable at all times;
- `OOMPolicy=continue` ensures that even if the kernel terminates one runaway child process, the runner daemon and all sibling tasks keep running untouched.

### 3. ZRAM (`zstd`) + disk swap + `vm.swappiness` to absorb memory spikes

For short TypeScript, Node.js, and Vite memory spikes, **high-priority ZRAM + a low-priority disk swapfile** offers the best balance of speed and headroom:

1. **Enable `zram-tools`** (`/etc/default/zramswap`):

```ini
ALGO=zstd
PERCENT=50
PRIORITY=100
```

Allocating 50% of RAM capacity as a `zstd`-compressed swap device at priority `100` works exceptionally well—TypeScript and JS runtime pages compress tightly, absorbing spikes with near-zero disk I/O jitter.

2. **Add a 4–8 GB disk `/swapfile` at lower priority** (such as `10` or `-2`) as a safety net for extreme spikes before hitting hard OOM.
3. **Tune swappiness** (`/etc/sysctl.d/99-swappiness.conf`):

```ini
vm.swappiness = 20
```

This keeps active working sets in physical RAM and swaps out gently only under genuine memory pressure.

> **Important reminder**: Many cloud images and minimal VM templates ship with no swap enabled (`SWAP: 0B`). Without ZRAM or a swapfile configured, `MemorySwapMax` cannot take effect. Always run `swapon --show` on a new host to verify both `zram0` and `/swapfile` are active.

### 4. Lift thread and process limits for high concurrency (eliminate `EAGAIN` / `pthread_create` errors)

Every concurrent slot runs an entire tree of processes and threads: `nb-r-worker`, the coding agent, `pnpm`, `tsx`, `vite`, multiple `esbuild` workers, multi-threaded `tsc`, and test runners. Default Linux VM user process limits (often around 3,200) and systemd's default `TasksMax` (typically 15% of the kernel ceiling) quickly trigger `fork` or `pthread_create` failures (`EAGAIN`) at 8–12 concurrent slots.

**Standard three-part configuration**:

1. Raise the kernel global thread limit in `/etc/sysctl.d/99-nocobase-runner-threads.conf`:

```ini
kernel.threads-max = 65536
```

Apply immediately with `sudo sysctl --system`.

2. Raise the runner service process/thread ceiling in `~/.config/systemd/user/nocobase-runner.service.d/limit-nproc.conf`:

```ini
[Service]
LimitNPROC=8192
```

3. Raise the cgroup task count ceiling:

```bash
systemctl --user set-property nocobase-runner.service TasksMax=4096
```

Also verify standard host ceilings:
- `LimitNOFILE=1048576` (heavy concurrent file reads/writes in large repos)
- `vm.max_map_count=1048576` (large memory mappings for V8 and databases)
- If a host regularly runs many concurrent `vite` or `tsx watch` servers, also raise `fs.inotify.max_user_instances = 1024` and `fs.inotify.max_user_watches = 524288` in `/etc/sysctl.d/`.

### 5. Raise the Node.js heap limit

Large TypeScript monorepos frequently hit Node.js's default ~4 GB heap ceiling during full builds or type-checks. Configure a dedicated drop-in:

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`:

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

Combined with the outer cgroup `MemoryMax` and `OOMPolicy=continue`, heavy builds get enough headroom to finish cleanly without risking the host.

### 6. Shared dependency caches and automatic GC

NocoBase Runner ships with built-in caching and cleanup mechanisms that keep installs fast and disks tidy:

- **Shared pnpm store (`.pnpm-store`)**: Located at `~/.nocobase-runner-work/.pnpm-store` and hard-linked across all workspaces on the host, slashing both disk usage and install time.
- **Shared bare-repository cache (`repos`)**: Located at `~/.nocobase-runner/repos`, letting checkouts and Git submodules reuse local Git objects instead of fetching full histories repeatedly.
- **Built-in scheduled GC**:
  - Automatically removes `.task` and `.manager.task` directories after a task ends and prunes the shared `.pnpm-store`;
  - After `artifact-ttl` (default `24h`) of inactivity, cleans regenerable directories such as `node_modules`, `.next`, and `.turbo` while preserving source checkouts;
  - Automatically skips directories that hold unpushed changes so work is never lost;
  - Tune the disk safety floor with `nocobase-runner config set min-free-disk 15G` to prevent filling the volume.

### 7. Reload and verify effective settings

After writing all drop-in files, reload systemd and verify every active limit:

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

---

## Pillar 2: Co-locate all workflow agents on every runtime for local cross-review and acceptance

OS tuning makes each host fast and rock-solid; the architectural breakthrough for **top delivery quality, fastest execution, lowest hardware overhead, and minimal token spend** comes from combining two principles:

1. **Role-based specialization + independent cross-review and acceptance**: Do not expect one model to excel at every step, and never let the model that wrote the code review its own changes.
2. **All workflow agents co-located on every runtime (homogeneous fleet)**: Whatever commercial or open-source tools and models your team selects, **install every agent used across the full workflow on every runtime**, ensuring each task runs end to end in **one working directory on one machine** with zero cross-host relays.

### 1. Why you should never split machines by agent

A common anti-pattern is dedicating machines by tool or model: Host A only has the planning/review agent, Host B only has the coding agent, and Host C only has another review or QA agent.

In NocoBase Studio's standard multi-role workflow (coordination → design → implementation → independent cross-review → fixes → verification), splitting hosts by agent forces every issue to bounce across machines, multiplying hidden waste:

::figure studio-runtime-co-location | Splitting hosts by agent (cross-host relay) vs. co-locating all workflow agents on every runner (single-workspace loop).

### 2. Four major gains from single-host co-location and local cross-review

When every shared runner carries your team's full set of coding tools and models, Studio pins an issue's entire lifecycle to **one host and one working directory**, eliminating cross-host hops:

| Gain | Cross-host relay | All workflow agents on every host · single-workspace loop |
| --- | --- | --- |
| **Fastest execution** | Every role switch triggers a cold start on another host: re-checkout, submodule init, `pnpm install`, rebuilding artifacts and test environments—costing 2–5 extra minutes per round | **Environment prepared once for the entire task**; cross-review, verification, and fixes start in seconds on warm dependencies and build outputs |
| **Lowest hardware footprint** | One issue leaves 2–3 separate worktrees and `node_modules` copies across hosts, multiplying disk usage and leaving orphaned dirs behind | **Only one workspace per issue**, cutting disk usage by 60%+, maximizing `.pnpm-store` cache hits, and cleaning up cleanly on one host when done |
| **Lowest token spend** | Switching hosts or losing context makes agents re-explore repo structure and build commands; using one expensive model everywhere drives up cost | **Right model for each stage + warm-session reuse**: cost-effective or open-source models handle bulk coding while strong reasoning models handle design, debugging, and final review; follow-up fixes reuse warm sessions on the same host without re-reading the repo |
| **Higher quality and availability** | If a specialty host goes offline or fills up, the pipeline stalls or skips cross-review | **Homogeneous, interchangeable fleet**: any runner can complete any issue including independent cross-review; multiple models on the same host provide built-in resilience during rate limits or quota windows |

### 3. Role division and cross-review principles (provider-agnostic)

Every company has different budgets, compliance needs, and tool preferences—some run pure commercial stacks, some self-host open-source models, and some combine open-source workhorses with commercial reviewers. **The specific tools are up to you; what matters is defining clear strengths under Studio's Agent management and installing the full set on every runtime**:

| Workflow stage | Key capability | Division of work & quality rule |
| --- | --- | --- |
| **Coordination (Lead Agent)** | Reliable rule following, interpreting reviews and CI accurately | Assign a primary coordinator plus a different tool/model as automatic timeout fallback |
| **Design / architecture / hard debugging** | Deep reasoning, broad context, edge-case rigor | Route to your strongest reasoning model to produce a concise approach before coding |
| **Routine coding / cross-package work / refactoring** | Solid engineering execution, high throughput, good unit economics | Route to your primary coding agent; optionally designate a visual/UI specialist for frontend pages and screenshot checks |
| **Independent cross-review and acceptance** | Fresh, unbiased scrutiny willing to catch defects | **Hard rule: never let the coding model review its own code**—dispatch a different vendor or model to review and verify right inside **the same workspace on the same host** |

**Two common stack examples (adapt freely to your needs)**:

- **Example A (multi-vendor commercial stack)**: Install **Claude Code + Codex + Antigravity CLI (AGY)** on every runner—for example, Codex as primary for coordination and large implementations, Claude for frontend UI, strong-reasoning design, and key reviews, and AGY dedicated to architecture, hard investigations, and independent cross-review and acceptance.
- **Example B (open-source or hybrid stack)**: Install **OpenCode / DeepSeek Harness (backed by open-source models such as DeepSeek) + a separate strong reasoning tool** on every runner—letting cost-effective open-source models carry bulk feature coding and tests while another model performs architectural oversight and independent cross-review in the exact same directory.

> **Pair with smart session policies to cut token spend even further**:
> - **Consecutive fixes by the same implementer**: Reuse the warm session in the same workspace on the same host when addressing review findings or CI failures so the agent does not re-read the codebase.
> - **Initial independent review / new wave of major requirements**: Start a `--fresh-session` to avoid context bloat and author inertia.
> - **Targeted re-review within the same review cycle**: Reuse the original reviewer's session against the incremental diff (`old_sha..new_sha`) for up to 2 consecutive rounds, balancing token savings with review rigor.

### 4. Host-level installation and verification tips

- **Single system user and clean `PATH`**: Install all coding tools your team uses (`claude`, `codex`, `agy`, `opencode`, `dsh`, etc.) under the same system user that runs `nocobase-runner`, ensuring every binary is on the service `PATH` (such as `~/.local/bin`).
- **Verify non-interactive authentication**: Complete login or credential setup for each tool under that user (manage sensitive keys with `nocobase-runner env set` or controlled environment injection—never commit secrets to Git).
- **Verify homogeneity in Studio**: Open **Agent management › Runtimes** and confirm that every shared runner shows all workflow tools as **enabled and authenticated**.

---

## New runner launch checklist (hand directly to your local agent)

Whenever you add a new runtime host, pass this checklist and the host's SSH alias to your local coding agent to replicate your optimal configuration in minutes:

- [ ] **1. Isolation and hardware**: Dedicated Linux VM (Ubuntu 24.04 LTS recommended), isolated from Studio; 8–16 vCPU, 28–32 GB RAM, 300 GB SSD (plenty for long-term use; rarely needs larger).
- [ ] **2. Dedicated user and linger**: Dedicated non-root user with `sudo loginctl enable-linger "$USER"` enabled.
- [ ] **3. Layered memory buffer**: `zramswap` (`ALGO=zstd`, `PERCENT=50`, `PRIORITY=100`) + 4–8 GB `/swapfile` + `vm.swappiness=20`, confirmed active via `swapon --show`.
- [ ] **4. Kernel thread and watcher limits**: `/etc/sysctl.d/99-nocobase-runner-threads.conf` (`kernel.threads-max = 65536`) applied via `sudo sysctl --system`; raise `fs.inotify.max_user_instances` as needed.
- [ ] **5. Full workflow agent stack installed**: Every coding tool needed across your workflow (coordination, design, implementation, cross-review, acceptance—such as Claude Code, Codex, AGY, DeepSeek Harness, OpenCode, etc.) is installed, on the service `PATH`, and authenticated for non-interactive use.
- [ ] **6. Runner registered and configured**: Registered with a one-time Studio token, keeping `"autoUpdate": true` and `"agentTools": "runner"` in `settings.json`.
- [ ] **7. Four core systemd drop-ins**:
  - `memory.conf`: `MemoryHigh` / `MemoryMax` / `MemorySwapMax` sized to host RAM (leaving 3–6 GB for the OS)
  - `oom.conf`: `OOMPolicy=continue`
  - `limit-nproc.conf`: `LimitNPROC=8192`
  - `node-heap.conf`: `NODE_OPTIONS=--max-old-space-size=8192`
  - Plus `systemctl --user set-property nocobase-runner.service TasksMax=4096`
- [ ] **8. Reload and verify limits**: Confirm every effective property with `systemctl --user show nocobase-runner.service`.
- [ ] **9. Studio scope, tools, and slots**: Set the desired sharing scope, enable all workflow tools, and set `slots` to match host capacity.
- [ ] **10. End-to-end smoke test**: Confirm via `nb-studio runtime list --json` that the host is online with all target tools `authenticated: true`, and run a test issue covering implementation plus independent cross-review and acceptance to verify everything finishes cleanly inside one working directory on that host.
