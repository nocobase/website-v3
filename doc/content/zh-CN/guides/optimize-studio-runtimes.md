---
title: 调优 Studio 运行环境与多 Agent 协同
metaDescription: 通过服务器系统层与 Runner 服务层的精细化调优，并在每台运行环境中部署全流程多 Agent 就地完成交叉评审与验收，让集群达到吞吐最大、资源最省、Token 最省、执行最快的最佳状态。
---

在 NocoBase Studio 的生产使用中，运行环境（Runner）集群的配置直接决定了团队的**并发吞吐量、任务交付速度、硬件利用率和 Token 消耗**。

要让运行环境集群同时进入**吞吐量最大、硬件资源最省、Token 消耗最低、单任务执行最快**的最佳状态，核心依赖两大支柱的协同：

1. **支柱一：服务器系统层与 Runner 服务层的精细化调优**——消除高并发下的隐形天花板（线程上限、内存抖动、Node 堆上限），并用 cgroup 护栏与 `OOMPolicy=continue` 隔离单任务异常，做到高负载下零连坐宕机。
2. **支柱二：全流程多 Agent 单机同驻 + 独立交叉评审与验收**——无论团队选用哪套商业或开源模型与编码工具组合（如 Claude Code、Codex、Antigravity CLI、DeepSeek Harness、OpenCode 等），都把任务全流程（调度、方案设计、开发实现、交叉评审、测试验收）所需的 Agent **全部安装在同一台运行环境里**，让每一个任务都在同一台机器的同一个工作目录内完成全程，彻底消除跨机切换损耗。

---

## 最简落地：直接把这篇文档发给你的本地 Agent

你不需要手工登录每台服务器逐行敲配置。配合[用本地 Agent 运维 Studio](operate-studio-with-local-agent.md)搭建好的本地环境（已接入 Studio 并能 SSH 连上目标服务器），**直接把本篇文档交给你的本地 Coding Agent**——无论是从零初始化一台新机器（安装各家编码 Agent、引导登录认证、接入 Studio 运行环境），还是对已有机器做系统调优与核验，全都可以直接让 Agent 去干：

```prompt
请阅读这篇 NocoBase Studio 运行环境最佳实践，帮我把以下运行环境（<runner-1、runner-2、runner-3>）部署并调优到最佳状态：
1. 先只读检查每台机器当前的 CPU/内存/磁盘、Swap/ZRAM、kernel.threads-max、systemd drop-in 参数（MemoryHigh/MemoryMax/MemorySwapMax、OOMPolicy、LimitNPROC、TasksMax、NODE_OPTIONS）、linger 状态，以及我们选用的全流程编码工具（如 <列出你团队使用的工具>）和 nocobase-runner 的安装与认证情况。
2. 如有未安装的编码工具、未完成的登录认证或尚未接入 Studio 的机器，先协助我完成安装、登录与运行环境注册（注册指令我会从 Studio 提供，或由你通过 nb-studio 生成）。
3. 按每台机器的实际内存和核数，对照本文档的配比规则，给出逐台优化清单与待修改的文件内容；等我确认后，逐台应用配置、重载生效，并通过 systemctl --user show、swapon --show 和 nb-studio runtime list 验证全部指标达标。
```

以下内容既解释了每一项配置背后的工程原理，也直接作为 Agent 执行与核验的标准规范。

---

## 一、运行环境硬件规划与并发槽位配比

### 1. 宿主机隔离、单机规格与磁盘建议

- **与 Studio 主服务隔离**：运行环境应部署在独立的 Linux 虚拟机（推荐 Ubuntu 24.04 LTS）或容器中，避免 AI 构建与测试负载影响 Studio 主服务稳定性。
- **单机不要拆得太碎，优先保证充裕内存与算力**：由于每台运行环境都需要同时承载全流程多个 Agent 并发处理同一个任务（含本地构建、类型检查与端到端测试），**并不是把宿主机拆得越细越好**。单机内存过小会严重限制并发数和单任务承载力，建议单台 Runner 优先保证 **8–16 vCPU、28–32 GB 内存**的充裕规格；只有当物理宿主机配置非常高（例如 64 GB 以上内存），且拆分后每台仍能保持 28–32 GB 充足内存时，才按需拆分为少量大规格 VM，以兼顾进程树隔离与维护影响面（同时为宿主机预留 6–8 GB 内存）。
- **磁盘配置 300 GB SSD 即可，基本不需要再大**：得益于共享裸仓库缓存（`~/.nocobase-runner/repos`）、共享 `.pnpm-store` 硬链接复用以及内置的定时自动 GC 清理机制，300 GB SSD 已经完全能够满足高并发 Runner 长期稳定运行，通常无需采购更大容量硬盘。

### 2. 推荐规格与并发槽位（`slots`）参考

AI 研发任务具有**“模型思考等待（I/O 密集）与本地编译测试（CPU/内存尖峰）交替”**的特征。合理设置 `slots` 既能把并发吞吐拉满，又能避免同时跑多个重型构建时把机器拖垮：

| 单机规格档位 | 推荐并发槽位 (`slots`) | cgroup `MemoryHigh` | cgroup `MemoryMax` | cgroup `MemorySwapMax` | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| **8 vCPU / 16 GB RAM** | 4–6 | `11G` | `13G` | `6G` | 轻量团队 / 个人高频开发 |
| **8–10 vCPU / 28–32 GB RAM** | 6–10 | `22G` | `25G` | `10G` | 标准共享 Runner（主力甜点规格） |
| **16 vCPU / 28–32 GB RAM** | 10–12 | `22G` | `25G` | `10G` | 高吞吐主力共享 Runner |

> **槽位设定原则**：
> - 为操作系统、SSH、基础网络守护进程预留至少 **3–6 GB 物理内存**作为安全余量（`MemoryMax` 不要贴满整机内存）。
> - 新机首次接入可先从保守值起步，观察高峰期 `journalctl` 中的 `memory peak` 和 CPU 负载，再逐步调优到甜点值。

---

## 二、支柱一：服务器系统层与 Runner 服务层最佳配置

每台运行环境建议以非 root 普通用户通过 `systemd --user` 运行 `nocobase-runner.service`，并将所有定制调优写入独立的 drop-in 目录（`~/.config/systemd/user/nocobase-runner.service.d/*.conf`），这样在 Runner 自动升级或重新执行 `nocobase-runner service install` 时，调优配置不会被覆盖。

### 1. 开启 Linger 与守护自愈

确保执行机在无交互登录会话或重启后自动拉起并常驻运行：

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# 期望看到：State=active / Linger=yes
```

主服务单元关键守护参数保持为：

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

- `StartLimitIntervalSec=0` + `Restart=always`：防止偶发抖动触碰重启次数上限导致服务彻底退出。
- `KillMode=mixed`：停止或重启时先优雅结束主进程，再清理残留子进程树。
- `~/.nocobase-runner/settings.json` 建议保持 `"autoUpdate": true` 与 `"agentTools": "runner"`（统一使用 Runner 自带的 Node/pnpm 工具链，消除各机工具版本漂移）。

### 2. cgroup 内存护栏 + `OOMPolicy=continue`（防雪崩第一铁律）

这是高并发 Runner **最核心的稳定性配置**。

多任务并行执行编译（`tsc`）、前端打包（Vite）或浏览器端到端测试（Playwright）时，偶尔会出现某一个任务内存失控：

- **不设 cgroup 限额**：失控进程会耗尽整机物理内存，导致 SSH 假死、整台 VM 失联。
- **只设 `MemoryMax` 但不设 `OOMPolicy=continue`**：systemd 默认策略为 `OOMPolicy=stop`，一旦触发 cgroup OOM，systemd 会**连坐停掉整个 `nocobase-runner.service`**，同一台机器上其余正在正常执行的全部任务一起失败。

**标准 drop-in 配置**（以 28–32 GB 内存机器为例，其他内存档位按上表等比调整）：

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`：

```ini
[Service]
MemoryHigh=22G
MemoryMax=25G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`：

```ini
# OOM 只杀被内核选中的失控进程，不连坐整个 unit。
# 避免单个任务内存异常导致整个 runner 服务重启、拖垮同机所有并行任务。
[Service]
OOMPolicy=continue
```

- `MemoryHigh` 是软限，触达后温和触发内存回收与降速；
- `MemoryMax` 是硬限，兜底保护宿主机 OS 始终可登录、可运维；
- `OOMPolicy=continue` 确保即便极端情况下内核击杀了某个失控子进程，Runner 守护进程和其他并行任务依然纹丝不动。

### 3. ZRAM（zstd）+ 磁盘 Swap + `vm.swappiness` 分层吸收内存尖峰

面对 TypeScript / Node.js / Vite 的短时编译内存波峰，**高优先级 ZRAM + 低优先级磁盘 Swapfile** 是性价比最高的缓冲组合：

1. **启用 `zram-tools`**（`/etc/default/zramswap`）：

```ini
ALGO=zstd
PERCENT=50
PRIORITY=100
```

将 50% 内存容量配置为 `zstd` 压缩内存交换区并赋予最高优先级（`100`）。代码编译与 JS 运行时内存页压缩比极高，瞬时尖峰进入 ZRAM 延迟极低、几乎无磁盘 I/O 抖动。

2. **配置 4–8 GB 磁盘 `/swapfile` 作为低优先级兜底**（例如优先级 `10` 或 `-2`），吸收极端峰值，防止直接撞硬 OOM。
3. **调优换页倾向**（`/etc/sysctl.d/99-swappiness.conf`）：

```ini
vm.swappiness = 20
```

让内核优先把活跃工作集留在物理内存里，仅在内存真正吃紧时才平滑换出。

> **重要提醒**：许多云镜像或精简 VM 模板默认没有开启任何 Swap（`SWAP: 0B`）。如果系统未配 ZRAM/Swap，`MemorySwapMax` 不会生效。新机上线务必通过 `swapon --show` 确认 `zram0` 与 `/swapfile` 均已激活。

### 4. 解除高并发线程与进程上限（根治 `EAGAIN` / `pthread_create` 失败）

每个并发槽位背后都不是单个进程，而是一整棵进程与线程树：`nb-r-worker` + Agent 进程 + `pnpm` + `tsx` + `vite` + 多个 `esbuild` worker + 多线程 `tsc` + 测试进程。Linux 虚拟机默认的用户进程/线程数上限（往往约 3000 出头）和 systemd 默认的 `TasksMax`（常为系统上限的 15%），在 8–12 并发槽位下极易触发 `fork` / `pthread_create` 失败（`EAGAIN`）。

**标准三件套配置**：

1. 提高内核全局线程上限 `/etc/sysctl.d/99-nocobase-runner-threads.conf`：

```ini
kernel.threads-max = 65536
```

执行 `sudo sysctl --system` 立即生效。

2. 提高 Runner 服务进程/线程数上限 `~/.config/systemd/user/nocobase-runner.service.d/limit-nproc.conf`：

```ini
[Service]
LimitNPROC=8192
```

3. 提高 cgroup 任务计数上限：

```bash
systemctl --user set-property nocobase-runner.service TasksMax=4096
```

同时确认常规系统上限已就绪：
- `LimitNOFILE=1048576`（大项目高并发文件读写）
- `vm.max_map_count=1048576`（支撑大内存映射与数据库/运行时）
- 如单机经常同时启动多个 `vite` / `tsx watch` 实例，建议在 `/etc/sysctl.d/` 中补充提高 `fs.inotify.max_user_instances = 1024` 与 `fs.inotify.max_user_watches = 524288`。

### 5. 放宽 Node.js 堆内存上限

大型 TypeScript monorepo 在构建或全量类型检查时容易触达 Node.js 默认约 4 GB 的堆上限而崩溃。通过 drop-in 统一设定：

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`：

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

在外层 cgroup `MemoryMax` 和 `OOMPolicy=continue` 的双重护栏下，单进程有足够空间完成重型编译，同时绝不会拖垮整机。

### 6. 依赖缓存复用与自动 GC 磁盘治理

NocoBase Runner 内置了高效的缓存与清理机制，合理配合即可长期保持磁盘清爽与依赖秒装：

- **共享依赖存储（`.pnpm-store`）**：位于 `~/.nocobase-runner-work/.pnpm-store`，同机所有任务通过硬链接复用依赖包，大幅减少磁盘占用和安装耗时。
- **共享裸仓库缓存（`repos`）**：位于 `~/.nocobase-runner/repos`，任务检出代码及初始化 Git Submodule 时直接复用本地对象库，避免反复从远端拉全量历史。
- **内置定时 GC**：
  - 任务结束后自动移除对应的 `.task` 与 `.manager.task` 目录，并自动 `prune` 共享 `.pnpm-store`；
  - 闲置超过 `artifact-ttl`（默认 `24h`）的工作目录会自动清理 `node_modules`、`.next`、`.turbo` 等可再生目录，同时保留代码现场；
  - 含有未推送改动的目录会自动跳过清理，避免误删成果；
  - 可按磁盘大小用 `nocobase-runner config set min-free-disk 15G` 设定安全红线，防止爆盘。

### 7. 重载与生效验证命令

全部 drop-in 写入完成后，执行以下命令重载并逐项校验：

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

---

## 三、支柱二：全流程多 Agent 单机同驻，就地完成交叉评审与验收

系统调优解决的是“跑得稳、并发高”；而真正决定**交付质量最高、任务执行最快、硬件资源最省、Token 消耗最低**的架构级最佳实践，是这两条原则的结合：

1. **多模型按长板分工 + 独立交叉评审与验收**：不要指望单一模型包打天下，更不要让写代码的模型自己评审自己的代码；
2. **全流程 Agent 单机同驻（同构运行环境）**：无论团队选型哪些商业或开源工具与模型，**把任务全流程涉及的所有 Agent 全部装齐在每一台运行环境上**，确保每个任务自始至终在**同一台机器的同一个工作目录**里走完全程，绝不跨机接力。

### 1. 为什么不要“按 Agent 拆机”？

常见误区是按工具或模型拆分服务器：机器 A 只装方案/评审用的 Agent、机器 B 只装主力编码 Agent、机器 C 只装另一个评审或测试 Agent。

在 NocoBase Studio 的标准多角色研发流程（调度 → 方案设计 → 开发实现 → 独立交叉评审 → 修复整改 → 测试验收）中，按 Agent 拆机会导致同一个任务在多台机器之间反复横跳，带来成倍的隐形损耗：

```text
反模式：按 Agent 拆机（跨机接力）
  机器 A（设计/评审 Agent）：检出代码 + 装依赖 + 写方案
    ──► 机器 B（实现 Agent）：再次检出 + 装依赖 + 编码 + 构建
      ──► 机器 C（交叉评审 Agent）：第三次检出 + 装依赖 + 构建 + 评审
        ──► 回到机器 B（实现 Agent）：同步分支 + 修复问题

最佳实践：每台 Runner 全流程同驻（单机单工作目录闭环）
  同一台 Runner · 同一个任务工作目录
    └──► Lead Agent 调度
          → 方案设计 / 架构评估
          → 功能开发实现
          → 不同模型独立交叉评审与验收
          → 热会话修复与回归验证
```

### 2. “全流程单机同驻 + 交叉评审验收”带来的四大收益

当每台共享 Runner 都装齐团队选用的全部编码工具与模型时，Studio 会将一个任务的完整生命周期锁定在**同一台机器的同一个工作目录**中执行，零跨机迁移：

| 收益维度 | 跨机接力模式 | 全流程单机同驻 · 单工作目录闭环 |
| --- | --- | --- |
| **执行速度最快** | 每次切换环节都要换机冷启动：重新 checkout、初始化子模块、`pnpm install`、重建构建产物与测试环境，动辄多耗 2–5 分钟/轮 | **全程只初始化 1 次环境**；后续交叉评审、验收测试与修复直接站在已就绪的依赖和构建产物上秒级启动 |
| **硬件资源最省** | 一个任务在 2–3 台机器各占一份 worktree 和 `node_modules`，磁盘与缓存成倍浪费，GC 容易残留孤儿目录 | **单任务只占 1 份工作目录**，磁盘占用直降 60%+，单机共享 `.pnpm-store` 命中率最大化，任务完结一次性清理 |
| **Token 消耗最低** | 换机或上下文割裂容易导致 Agent 反复摸索仓库结构和构建方式；单一贵模型硬扛全部环节成本高昂 | **按环节精准分工 + 热会话复用**：高性价比/开源模型承接主力编码，强推理模型聚焦方案设计、疑难排查与终审验收；同一实施者在同机同目录通过热会话续跑，免去反复读仓库的大量输入 Token |
| **质量与高可用** | 某类专机离线或满载就导致流程卡死，往往被迫跳过交叉评审 | **全集群同构对等**：任意一台 Runner 都能独立走完含交叉评审与验收在内的完整流程；单机内多模型天然互为备份，遇到限流或配额窗口可原地平滑切换或保现场续跑 |

### 3. 核心分工与交叉评审原则（不限工具与模型选型）

不同公司的预算、合规要求与技术栈不同，有的偏好纯商业模型组合，有的选择开源模型自托管，有的采用“开源主力 + 商业把关”的混合策略。**具体用哪几款工具并不固定，关键是在 Studio 的「Agent 管理」中按环节清晰分工，并保证单机全量安装**：

| 研发环节 | 能力诉求 | 分工与质量铁律 |
| --- | --- | --- |
| **任务调度（Lead Agent）** | 稳定遵循规则、能读懂评审结论与 CI 状态 | 指定主力调度 Agent，并配置另一款不同工具/模型作为超时自动备选 |
| **方案设计 / 架构评估 / 疑难排查** | 强推理、全局视野、边界条件把控 | 优先交给推理能力最强的模型，先产出简明方案再动手改代码 |
| **常规开发 / 跨包改动 / 重构** | 工程执行稳健、长上下文吞吐高、性价比好 | 交给主力实现 Agent；也可针对前端 UI / 交互验收指定擅长视觉与细节的 Agent |
| **独立交叉评审与测试验收** | 独立视角、不带实现偏见、敢挑问题 | **硬性铁律：写代码的模型绝不审自己的代码**，必须交由不同厂商或不同定位的模型在**同一台机器同一工作目录**就地完成评审与验收 |

**两种常见组合示例（仅供参考，团队可按需自由搭配）**：

- **示例 A（多商业工具组合）**：每台 Runner 同时安装 **Claude Code + Codex + Antigravity CLI (AGY)**——例如由 Codex 主力负责大中型工程实现与调度，Claude 负责前端 UI、强推理设计与重要评审，AGY 专注方案架构、疑难排查与独立交叉评审验收。
- **示例 B（开源 / 混合工具组合）**：每台 Runner 同时安装 **OpenCode / DeepSeek Harness（接入 DeepSeek 等开源模型）+ 另一款强推理模型工具**——例如由高性价比开源模型承接大量常规开发与测试脚本编写，再由另一模型/工具在同机同目录完成架构设计与独立交叉评审验收，兼顾成本控制与交付质量。

> **配合会话策略，进一步压缩 Token 消耗**：
> - **同一实施者连续修复**：在同一 PR/分支处理评审意见或 CI 失败时，在同机同工作目录复用热会话，避免重复读取代码库；
> - **首次独立评审 / 新一波大需求**：主动使用 `--fresh-session` 避免上下文膨胀与思维惯性；
> - **同一评审周期的阻塞项复审**：仅针对增量 diff（`old_sha..new_sha`）复用原评审会话（建议最多连续 2 次），在省 Token 与保证质量之间达到最优平衡。

### 4. 单机多工具安装与核验要点

- **统一系统用户与 PATH**：在运行 `nocobase-runner` 的同一个系统用户下安装你团队选用的全部编码工具（如 `claude`、`codex`、`agy`、`opencode`、`dsh` 等），确保都在服务 `PATH` 内（如 `~/.local/bin`）。
- **逐一验证非交互认证**：在该用户下完成每个工具的登录或环境变量凭据配置（敏感凭据建议用 `nocobase-runner env set` 或受控环境注入，严禁明文入库）。
- **在 Studio 页面核验同构状态**：进入「Agent 管理 › 运行环境」，确认每台共享 Runner 上全流程所需的工具均处于**已启用且已认证**状态。

---

## 四、新 Runner 上线标准核查清单（可直接交给 Agent 核对）

每当扩容一台新的运行环境时，把这份清单和目标机器别名交给本地 Coding Agent 逐项检查落地，即可在几分钟内复刻最佳状态：

- [ ] **1. 环境隔离与规格**：独立 Linux VM（推荐 Ubuntu 24.04 LTS），不与 Studio 主服务混部；推荐 8–16 vCPU、28–32 GB RAM、300 GB SSD（足够长期使用，基本不需要再大）。
- [ ] **2. 运行用户与 Linger**：独立非 root 用户，已执行 `sudo loginctl enable-linger "$USER"`。
- [ ] **3. 分层内存缓冲**：已配置 `zramswap`（`ALGO=zstd`、`PERCENT=50`、`PRIORITY=100`）+ 4–8 GB `/swapfile` + `vm.swappiness=20`，`swapon --show` 可见生效。
- [ ] **4. 内核线程与监听上限**：已写入 `/etc/sysctl.d/99-nocobase-runner-threads.conf`（`kernel.threads-max = 65536`）并 `sudo sysctl --system`；按需调高 `fs.inotify.max_user_instances`。
- [ ] **5. 全流程编码工具单机装齐**：已安装并认证团队全流程（调度、设计、实现、交叉评审与验收）所需的全部编码工具（如 Claude Code、Codex、AGY、DeepSeek Harness、OpenCode 等），均位于服务 `PATH` 内且可非交互运行。
- [ ] **6. 注册并配置 Runner**：已通过 Studio 一次性令牌注册，`settings.json` 保持 `"autoUpdate": true` 与 `"agentTools": "runner"`。
- [ ] **7. 4 个核心 systemd drop-in**：
  - `memory.conf`：按整机内存设置 `MemoryHigh` / `MemoryMax` / `MemorySwapMax`（给 OS 预留 3–6 GB）
  - `oom.conf`：`OOMPolicy=continue`
  - `limit-nproc.conf`：`LimitNPROC=8192`
  - `node-heap.conf`：`NODE_OPTIONS=--max-old-space-size=8192`
  - 已执行 `systemctl --user set-property nocobase-runner.service TasksMax=4096`
- [ ] **8. 重载并校验参数**：`systemctl --user show nocobase-runner.service` 确认所有属性已生效。
- [ ] **9. Studio 侧容量与工具**：将运行环境设为所需共享范围，启用全流程所需的全部工具，按规格设置合适的 `slots`。
- [ ] **10. 端到端冒烟验证**：在本地通过 `nb-studio runtime list --json` 确认在线且所有目标工具均 `authenticated: true`，跑通一个包含“实现 + 独立交叉评审与验收”的测试任务，确认全程在单机单工作目录内顺畅完成。
