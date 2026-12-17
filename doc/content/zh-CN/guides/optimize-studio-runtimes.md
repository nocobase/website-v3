---
title: 调优 Studio 运行环境与多 Agent 协同
metaDescription: 通过 Linux 系统与 systemd 精细调优，并在每台运行环境中部署全流程多 Agent 就地完成交叉评审与验收，实现高吞吐、低资源占用和更低 Token 消耗。
---

在团队规模化使用 NocoBase Studio 后，运行环境（Runner）集群的配置直接决定并发吞吐、单任务交付速度、硬件利用率和 Token 消耗。要让集群长期稳定在高吞吐、省资源、省 Token 的状态，核心依赖两方面配合：

- **服务器系统与 Runner 服务调优**：消除高并发下的线程、内存和 Node 堆瓶颈，用 cgroup 护栏配合 `OOMPolicy=continue` 隔离单个任务的异常，避免连坐宕机。
- **全流程多 Agent 单机同驻与交叉评审**：把任务全流程所需的多个 Agent 全部装在同一台运行环境里，让每个任务从调度、方案、实现到独立交叉评审与验收，全程留在同一台机器的同一个工作目录中完成。

## 最简落地：把这篇文档交给本地 Agent

不需要手动登录每台服务器逐行改配置。按[用本地 Agent 运维 Studio](operate-studio-with-local-agent.md)打通本地控制面与 SSH 后，直接把这篇文档交给本地 Coding Agent，无论是从零配置新服务器（装编码工具、登录认证、接入 Studio 运行环境），还是给已有机器补齐调优，都可以直接让 Agent 处理：

```prompt
请对照这篇运行环境调优指南，帮我检查 runner-1、runner-2、runner-3 的硬件配置、系统参数、systemd 调优项，以及全流程编码工具和 nocobase-runner 的安装认证情况。先列出每台机器缺少的项目和修改清单，等我确认后再逐台应用并验证生效。
```

## 硬件规划与并发槽位配比

### 隔离原则、单机规格与磁盘建议

- **与 Studio 主服务隔离**：运行环境应部署在独立的 Linux 虚拟机（推荐 Ubuntu 24.04 LTS）或容器中，避免 AI 构建和测试负载影响 Studio 服务端稳定性。起步硬件基线可同时参考[硬件需求](../studio/setup/hardware.md)。
- **不要把单机拆得太碎**：因为每台运行环境都需要同时承载全流程多个 Agent 并发处理同一个任务（包含依赖安装、类型检查、构建与端到端测试），单机内存过小会直接限制并发能力和单任务承载力。建议每台共享运行环境优先保证 **8–16 vCPU、28–32 GB 内存**；只有在物理宿主机资源非常充裕（如 64 GB 以上内存）、且拆分后每台仍能保持 28–32 GB 内存时，才按需拆分为少量大规格 VM 以兼顾隔离性（同时为宿主机预留 6–8 GB 内存）。
- **磁盘配置 300 GB SSD 足够使用**：得益于共享裸仓库缓存、共享 `.pnpm-store` 硬链接复用以及内置的定时自动 GC，300 GB SSD 足以支撑高并发运行环境长期稳定工作，基本不需要再大。

### 不同规格的并发槽位与内存配比

起步阶段可按[硬件需求](../studio/setup/hardware.md#runner-执行机的起步配置与并发会话数)中的保守基准（每并发会话预留 4 GB 内存）规划。由于 AI 任务在“模型思考等待（I/O 密集）”与“本地编译测试（CPU/内存尖峰）”之间交替进行，完成本文的 cgroup 护栏、ZRAM 和进程上限调优后，可以稳定支撑更高的有效并发槽位（`slots`）：

| 单机规格档位 | 推荐并发槽位（`slots`） | cgroup `MemoryHigh` | cgroup `MemoryMax` | cgroup `MemorySwapMax` | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 8 vCPU / 16 GB RAM | 4–6 | `11G` | `13G` | `6G` | 轻量团队或个人高频开发 |
| 8–10 vCPU / 28–32 GB RAM | 6–10 | `22G` | `25G` | `10G` | 标准共享运行环境 |
| 16 vCPU / 28–32 GB RAM | 10–12 | `22G` | `25G` | `10G` | 高吞吐主力共享运行环境 |

- 始终为操作系统、SSH 和基础守护进程预留至少 **3–6 GB 物理内存**（`MemoryMax` 不要贴满整机内存）。
- 新机器首次接入建议先用较保守的 `slots`，观察高峰期 `journalctl` 中的 `memory peak` 和 CPU 负载后再逐步调高。

## 系统与 Runner 服务调优

建议在每台运行环境中以独立非 root 用户通过 `systemd --user` 运行 `nocobase-runner.service`，并将所有定制参数写入独立的 drop-in 目录（`~/.config/systemd/user/nocobase-runner.service.d/*.conf`）。这样在 Runner 自动升级或重新执行 `nocobase-runner service install` 时，调优配置不会被覆盖。

### 开启 Linger 与守护自愈

确保无人 SSH 登录或服务器重启后，`nocobase-runner.service` 自动拉起并常驻运行：

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
```

期望输出 `State=active` 和 `Linger=yes`。主服务单元保持以下守护策略：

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

- `StartLimitIntervalSec=0` 与 `Restart=always` 避免偶发抖动触发重启次数上限导致服务退出。
- `KillMode=mixed` 在停止或重启服务时先优雅终止主进程，再清理残留子进程树。
- `~/.nocobase-runner/settings.json` 建议保持 `"autoUpdate": true` 与 `"agentTools": "runner"`（统一复用 Runner 自带的 Node/pnpm 工具链，减少跨机环境差异）。

### cgroup 内存护栏与 OOM 防连坐

这是高并发运行环境最关键的一组配置。多个任务同时执行 `tsc`、前端构建或浏览器测试时，偶发单个任务内存失控：

- 不设 cgroup 限额时，失控进程可能耗尽整机内存，导致 SSH 假死、整台机器失联。
- 只设 `MemoryMax` 但不设 `OOMPolicy=continue` 时，systemd 默认的 `OOMPolicy=stop` 会在 cgroup 触发 OOM 时停掉整个 `nocobase-runner.service`，连坐拖垮同机其余正常执行的任务。

以 28–32 GB 内存机器为例（其他档位按上表等比调整），新增两个 drop-in 文件：

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`：

```ini
[Service]
MemoryHigh=22G
MemoryMax=25G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`：

```ini
[Service]
OOMPolicy=continue
```

`MemoryHigh` 负责提前温和回收内存，`MemoryMax` 保护宿主机始终可登录可运维，`OOMPolicy=continue` 确保内核只精准击杀内存失控的单个子进程，Runner 服务和其他并行任务不受影响。

### ZRAM、磁盘 Swap 与换页策略

面对 TypeScript、Node.js 与前端打包的短时内存尖峰，**高优先级 ZRAM + 低优先级磁盘 Swapfile** 能大幅减少硬 OOM 且几乎没有磁盘抖动：

1. 安装 `zram-tools`，在 `/etc/default/zramswap` 中启用 `zstd` 压缩内存交换区：

```ini
ALGO=zstd
PERCENT=50
PRIORITY=100
```

2. 配置 4–8 GB 的磁盘 `/swapfile` 作为低优先级兜底（如优先级 `10` 或 `-2`）。
3. 在 `/etc/sysctl.d/99-swappiness.conf` 中调低换页倾向，优先把活跃工作集留在物理内存：

```ini
vm.swappiness = 20
```

> [!NOTE] 检查镜像默认是否关闭了 Swap
> 很多云镜像或虚拟机模板默认没有任何 Swap（`SWAP: 0B`）。如果系统未启用 ZRAM 或 Swapfile，`MemorySwapMax` 不会生效。配置完成后务必用 `swapon --show` 确认 `zram0` 与 `/swapfile` 均处于活跃状态。

### 解除高并发线程与进程上限

每个并发槽位背后都是一整棵进程与线程树（`nb-r-worker`、编码工具、pnpm、tsx、Vite、多个 esbuild worker、多线程 `tsc` 和测试进程）。Linux 虚拟机默认的用户进程/线程数上限（常在 3000 左右）和 systemd 默认的 `TasksMax` 在 8–12 并发槽位下极易触发 `EAGAIN` 或 `pthread_create` 失败。

统一补齐三项上限：

1. 提高内核全局线程上限 `/etc/sysctl.d/99-nocobase-runner-threads.conf`，并执行 `sudo sysctl --system` 生效：

```ini
kernel.threads-max = 65536
```

2. 提高 Runner 服务的进程/线程上限 `~/.config/systemd/user/nocobase-runner.service.d/limit-nproc.conf`：

```ini
[Service]
LimitNPROC=8192
```

3. 提高 cgroup 任务计数上限：

```bash
systemctl --user set-property nocobase-runner.service TasksMax=4096
```

同时确认 `LimitNOFILE=1048576`、`vm.max_map_count=1048576` 已就绪。如果单机经常同时启动多个 `vite` 或 `tsx watch` 实例，建议在 `/etc/sysctl.d/` 中补充调高 `fs.inotify.max_user_instances = 1024` 与 `fs.inotify.max_user_watches = 524288`。

### 放宽 Node.js 堆内存上限

大型 TypeScript monorepo 在全量类型检查或打包时容易触达 Node.js 默认约 4 GB 的堆上限。通过 `~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf` 统一放宽：

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

在外层 cgroup `MemoryMax` 与 `OOMPolicy=continue` 的双重护栏下，重型构建不会轻易崩溃，也不会拖垮整机。

### 共享依赖缓存与自动 GC

NocoBase Runner 内置了本地缓存复用与磁盘回收机制（详细配置见 [nocobase-runner 命令](../studio/reference/runner.md#更新与清理)）：

- **共享依赖存储（`.pnpm-store`）**：位于 `~/.nocobase-runner-work/.pnpm-store`，同机所有任务通过硬链接复用依赖包。
- **共享裸仓库缓存（`repos`）**：位于 `~/.nocobase-runner/repos`，检出代码与初始化子模块时直接复用本地对象库。
- **定时自动 GC**：任务结束后自动清理对应的工作目录并修剪共享 `.pnpm-store`；闲置超过 `artifact-ttl`（默认 `24h`）的目录先清理 `node_modules` 等可再生产物并保留代码现场；含未推送改动的目录会自动跳过保护。可按需执行 `nocobase-runner config set min-free-disk 15G` 设定磁盘安全红线。

### 重载配置与验证生效

写入所有 drop-in 后重载并核验生效属性：

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## 全流程多 Agent 单机同驻与交叉评审

系统调优解决的是“跑得稳、并发高”；而决定**交付质量最高、执行最快、硬件最省、Token 消耗最低**的架构关键，在于两条原则的结合：

- **多模型按环节分工 + 独立交叉评审与验收**：不同环节用最匹配的模型，且写代码的模型绝不评审自己的代码。
- **全流程 Agent 单机同驻**：无论团队选用哪套商业或开源模型与编码工具，都把完整流程涉及的所有 Agent 全部装齐在每一台运行环境里，让每个任务从头到尾留在同一台机器的同一个工作目录中完成。

### 为什么不要按 Agent 拆机

把不同工具拆到不同机器（例如机器 A 只装设计/评审用的 Agent，机器 B 只装开发实现用的 Agent，机器 C 只装另一个评审 Agent）是常见误区。在 Studio 的标准多角色流程（调度 → 方案设计 → 开发实现 → 独立交叉评审 → 修复整改 → 测试验收）中，按 Agent 拆机会导致同一个任务在多台机器间来回接力：

- 每次换机都要冷启动：重新检出代码、初始化子模块、执行 `pnpm install`、重建构建产物和测试环境，单轮多耗 2–5 分钟；
- 同一个任务在 2–3 台机器上各占一份 worktree 和 `node_modules`，磁盘成倍浪费；
- 某台专用机器满载或离线时，整条流水线被迫卡死或跳过独立评审。

### 单机同驻带来的速度、资源与 Token 收益

当每台共享运行环境都装齐团队全流程所需的全部 Agent 后，Studio 会将同一个任务的全部执行步骤锁定在**同一台机器的同一个工作目录**中，实现零跨机迁移：

| 收益维度 | 跨机接力模式 | 全流程单机同驻（单工作目录闭环） |
| --- | --- | --- |
| **任务执行速度** | 每次角色切换都叠加环境冷启动时间 | 全程只初始化一次环境；评审、测试与修复直接基于已就绪依赖和构建产物秒级启动 |
| **硬件资源占用** | 单任务在多机留存多份目录与依赖，GC 分散 | 单任务仅占一份工作目录，磁盘占用大幅下降，共享 `.pnpm-store` 命中率最高，任务结束一次性清理 |
| **Token 消耗** | 换机或上下文割裂易导致 Agent 反复探索仓库；单一贵模型硬扛全程成本高 | 按环节分工把强推理模型用在关键决策与评审；同一实施者在同机同目录通过热会话修复问题，省去反复读仓库的输入 Token |
| **质量与高可用** | 专机离线即阻塞，难以保证交叉评审 | 全集群节点同构对等，任意一台都能独立走完含交叉评审在内的完整流程，遇到限流可原地平滑容灾 |

### 按环节分工与独立交叉评审原则

不同团队的预算、合规要求和技术栈各不相同。具体工具和模型可以自由选型，核心是在 Studio「Agent 管理」中按环节明确分工，并保证单机全量安装：

| 研发环节 | 能力诉求 | 分工与质量原则 |
| --- | --- | --- |
| **任务调度（Lead Agent）** | 稳定遵循流程规则，准确解读评审意见与 CI 状态 | 指定主力调度 Agent，并配置另一款不同工具/模型作为超时自动备选 |
| **方案设计、架构与疑难排查** | 强推理能力、全局视角与边界把控 | 优先交给推理最强的模型，先产出简明方案再进入实现 |
| **常规开发、跨包改动与重构** | 工程执行稳健、长上下文吞吐高、性价比好 | 交给主力编码 Agent；前端页面、样式交互和截图验收可按需指定擅长视觉细节的 Agent |
| **独立交叉评审与验收** | 独立视角、避免实现者盲区 | **写代码的模型绝不评审自己的代码**，由不同厂商或不同定位的模型在同机同一工作目录就地完成评审与验收 |

常见组合示例（团队可按自身情况灵活搭配）：

- **多商业工具组合示例**：每台运行环境同时安装 **Claude Code、Codex、Antigravity CLI (AGY)**——例如由 Codex 承担主力工程实现与调度，Claude 承担前端 UI、复杂设计与重要评审，AGY 专注方案架构、疑难排查与独立交叉评审验收。
- **开源或混合组合示例**：每台运行环境同时安装 **OpenCode / DeepSeek Harness（接入 DeepSeek 等开源模型）+ 另一款强推理模型工具**——例如由高性价比开源模型承担常规开发与测试编写，再由另一模型在同机同一工作目录完成架构把关与独立交叉评审验收。

> [!TIP] 配合会话策略进一步节省 Token
> 同一实施者在同一个 PR/分支上连续处理评审意见或 CI 修复时，保持同机同目录复用热会话，避免重复读取代码库；首次独立评审或进入新一波大需求时开启新会话，防止上下文膨胀；同一评审周期的阻塞项复审仅针对增量 diff 复用原评审会话（最多连续 2 次），在省 Token 与保证质量之间取得平衡。

### 单机安装与认证核验要点

- **统一用户与 PATH**：在运行 `nocobase-runner` 的同一个系统用户下安装团队选用的全部编码工具（如 `claude`、`codex`、`agy`、`opencode`、`dsh` 等），确保全部位于服务 `PATH` 内（如 `~/.local/bin`）。
- **逐一验证非交互认证**：在该用户下完成登录或凭据配置（敏感变量用 `nocobase-runner env set` 管理，不写入代码仓库）。
- **在 Studio 页面核验同构状态**：打开「Agent 管理 › 运行环境」，确认每台共享运行环境上全流程所需的工具均显示已启用且已认证。维护操作另见[运行环境](../studio/configure/runtimes.md)。

## 新运行环境上线核查清单

每次扩容新运行环境时，可直接把这份清单交给本地 Coding Agent 逐项核对落地：

- [ ] **环境隔离与规格**：独立 Linux 虚拟机（推荐 Ubuntu 24.04 LTS），不与 Studio 主服务混部；优先保证 8–16 vCPU、28–32 GB RAM、300 GB SSD。
- [ ] **系统用户与 Linger**：独立非 root 用户，已执行 `sudo loginctl enable-linger "$USER"`。
- [ ] **分层内存缓冲**：已启用 `zramswap`（`ALGO=zstd`、`PERCENT=50`、`PRIORITY=100`）、4–8 GB `/swapfile` 与 `vm.swappiness=20`，`swapon --show` 可见生效。
- [ ] **内核线程与监听上限**：已写入 `/etc/sysctl.d/99-nocobase-runner-threads.conf`（`kernel.threads-max = 65536`）并 `sudo sysctl --system`；按需调高 `fs.inotify.max_user_instances`。
- [ ] **全流程编码工具装齐**：已安装并认证团队全流程所需的全部编码工具，均位于服务 `PATH` 内且可非交互运行。
- [ ] **注册 Runner**：已通过 Studio 一次性令牌完成注册，`settings.json` 保持 `"autoUpdate": true` 与 `"agentTools": "runner"`。
- [ ] **核心 systemd drop-in**：已配置 `memory.conf`（留足 3–6 GB 给 OS）、`oom.conf`（`OOMPolicy=continue`）、`limit-nproc.conf`（`LimitNPROC=8192`）、`node-heap.conf`（`NODE_OPTIONS=--max-old-space-size=8192`），并设置 `TasksMax=4096`。
- [ ] **重载并校验生效**：`systemctl --user show nocobase-runner.service` 确认所有属性已生效。
- [ ] **Studio 侧容量与工具**：设为所需共享范围，启用全流程全部工具，按硬件规格配置合适的 `slots`。
- [ ] **端到端冒烟验证**：通过 `nb-studio runtime list --json` 确认在线且所有工具已认证，跑通一个包含实现与独立交叉评审的测试任务，确认全程在同一台机器的同一个工作目录内完成。
