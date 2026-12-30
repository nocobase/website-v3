---
title: 运行环境调优
metaDescription: 为生产环境 Linux 执行机规划硬件规格与并发槽位，配置 systemd、cgroup 内存保护、ZRAM 与线程上限，并在同一台执行机部署多家工具与模型。
---

在团队生产环境中，运行环境（Runner 执行机）的配置直接影响并发吞吐量、任务稳定性与硬件利用率。调优主要围绕两件事展开：

1. **系统层与 Runner 服务层调优**：放宽线程、文件句柄与 Node.js 堆上限，通过 cgroup 内存护栏与 `OOMPolicy=continue` 隔离单个任务的内存异常，防止单任务失控拖垮同机所有并行任务。
2. **在同一台执行机部署多家工具**：把调度、开发和独立交叉评审所需的两家或多家编码工具与模型部署在同一台执行机上，让单个任务全程复用同一套代码目录、依赖和构建产物，避免在每台机器上重复拉起环境，节省时间与资源。

本页适用于独立 Linux 虚拟机或服务器上的共享执行机。基础接入与界面配置见[运行环境](runtimes.md)，命令行参考见 [nocobase-runner 命令](../reference/runner.md)。

## 让本地 Agent 自动调优

无需手工登录每台执行机逐项修改配置。先按[用本地 Agent 运维 Studio](../admin/local-agent-ops.md)搭好本地运维入口（已接入 Studio 并能通过 SSH 连接目标执行机），再把本页内容交给本地 Coding Agent，由它先只读检查、输出变更清单、经你确认后逐台落地并校验：

```prompt
请阅读 NocoBase Studio 的「运行环境调优」文档，帮我检查并调优以下运行环境（<runner-1、runner-2>）：
1. 只读检查每台机器当前的 CPU、内存、磁盘、Swap/ZRAM、sysctl 参数（vm.swappiness、vm.page-cluster、kernel.threads-max）、systemd drop-in 参数（MemoryHigh、MemoryMax、MemorySwapMax、OOMPolicy、LimitNPROC、TasksMax、NODE_OPTIONS）、linger 状态、min-free-disk 配置，以及团队所需编码工具（<列出使用的工具>）、Git 平台 CLI 和 nocobase-runner 的安装与登录状态。
2. 如有未安装或未登录的编码工具，或尚未接入 Studio 的机器，先协助完成安装、登录与注册。
3. 对照文档配比规则给出逐台优化清单和待写入文件内容；等我确认后再应用配置、重载服务，并通过 systemctl --user show、swapon --show 和 nb-studio runtime list 验证各项指标生效。
```

下文逐项说明各项配置的工程依据与标准参数，可直接作为人工核对或 Agent 执行的基准。

## 硬件规格与并发槽位

### 主机隔离与单机规格

- **与 Studio 主服务隔离**：运行环境应部署在独立的 Linux 虚拟机（推荐 Ubuntu 24.04 LTS）或隔离主机上，避免并行编译和测试负载影响 Studio 主服务响应。
- **满足起步规格，避免把宿主机拆得过细**：每台共享执行机需要同时承载多个并发会话以及本地构建、类型检查与端到端测试。生产独立执行机建议从 **16 核 CPU、32 GB 内存、200 GB 以上磁盘起步**（详见[硬件与容量规划](../setup/hardware.md)）。如果物理宿主机拥有 64 GB 及以上内存，可按每台至少 16 核 / 32 GB 内存拆分虚拟机，同时为宿主机预留 6–8 GB 内存。
- **磁盘选型**：生产环境配置 **300 GB SSD** 即可满足长期稳定运行。得益于共享裸仓库缓存、共享 `.pnpm-store` 硬链接复用和内置自动 GC，通常无需采购更大容量磁盘。本机试用环境仍按并发 2、8 GB 内存评估。

### 并发槽位参考

在「Agent 管理 › 运行环境」中设置的「最大并发数」（内部和 CLI 字段记为 `slots`）表示一台执行机最多允许同时运行的 Agent 执行实例数。每启动一个执行步骤（调度、实现、评审或对话回合）占用 1 个槽位，执行结束后释放；槽位占满时，新步骤进入排队或调度到其他空闲执行机。

研发任务通常在模型响应等待与本地编译测试之间交替，按每个并发会话约 4 GB 内存规划，可参考以下配比设置并发槽位与 cgroup 限额：

| 单机规格 | 推荐磁盘 | 推荐并发槽位（`slots`） | `MemoryHigh` | `MemoryMax` | `MemorySwapMax` | 适用场景 |
| --- | --- | --- | --- | --- | --- | --- |
| 16 vCPU / 32 GB RAM | 200–300 GB SSD | 6–8（观察负载后可调至 10–12） | `24G` | `26G` | `10G` | 生产起步与主力共享执行机 |
| 16–32 vCPU / 64 GB RAM | 300 GB SSD | 12–14 | `50G` | `56G` | `16G` | 高并发共享执行机（或拆为两台 32 GB VM） |

设定原则：

- 为操作系统、SSH 和基础守护进程预留至少 **4–6 GB 物理内存**，`MemoryMax` 不要贴满整机内存；同时确保「整机可用内存 − `MemoryMax`」高于 Studio 的内存过载暂停下限（默认 2 GiB），若执行机上还运行本地数据库（如 PostgreSQL）或其他常驻服务，需额外留出余量。
- 新机上线可先从保守并发数起步，观察高峰期 `journalctl` 中的 `memory peak` 与 CPU 负载后再逐步调高。

## 系统层与 systemd 配置

建议以非 root 普通用户通过 `systemd --user` 运行 `nocobase-runner.service`，并将全部调优写入独立的 drop-in 目录（`~/.config/systemd/user/nocobase-runner.service.d/*.conf`）。这样在执行机自动升级或重新运行 `nocobase-runner service install` 时，调优配置不会被覆盖。

### 开启 Linger 与守护自愈

确保执行机在无交互登录会话或重启后自动拉起并常驻运行：

```bash
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" | grep -E 'State|Linger'
# 期望输出：State=active / Linger=yes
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

- `StartLimitIntervalSec=0` 与 `Restart=always`：避免偶发异常触发重启次数上限导致服务停止。
- `KillMode=mixed`：停止或重启时先优雅结束主进程，再清理残留子进程树。
- `~/.nocobase-runner/settings.json` 建议保持 `"autoUpdate": true` 与 `"agentTools": "runner"`，统一使用执行机自带的 Node 与 pnpm 工具链，避免各机器工具版本不一致。

### cgroup 内存护栏与 OOM 隔离

多任务并行执行编译（`tsc`）、前端打包（Vite）或浏览器端到端测试（Playwright）时，个别任务可能出现内存尖峰或泄漏：

- **不设 cgroup 限额**：失控进程可能耗尽整机内存，导致 SSH 无法登录、整台虚拟机失联。
- **只设 `MemoryMax` 但不设 `OOMPolicy=continue`**：systemd 默认策略为 `OOMPolicy=stop`，触发 cgroup OOM 时会停止整个 `nocobase-runner.service`，导致同机其他正常任务一并中断。

以 32 GB 内存执行机为例，写入两个 drop-in 文件（其他内存规格按上表比例调整）：

`~/.config/systemd/user/nocobase-runner.service.d/memory.conf`：

```ini
[Service]
MemoryHigh=24G
MemoryMax=26G
MemorySwapMax=10G
```

`~/.config/systemd/user/nocobase-runner.service.d/oom.conf`：

```ini
# OOM 时仅终止内核选中的失控进程，不停止整个 runner 服务
[Service]
OOMPolicy=continue
```

- `MemoryHigh` 为软限，触达后提前触发内存回收与限速。
- `MemoryMax` 为硬限，保障宿主机操作系统始终可登录、可运维。
- `OOMPolicy=continue` 确保单个失控子进程被内核回收时，Runner 守护进程与其他并行任务继续运行。

### ZRAM 与磁盘 Swap 缓冲

针对 TypeScript、Node.js 与 Vite 的短时编译内存波峰，建议组合使用高优先级 ZRAM 与低优先级磁盘 Swapfile：

1. **启用 `zram-tools`**（`/etc/default/zramswap`）：

   ```ini
   ALGO=zstd
   PERCENT=50
   PRIORITY=100
   ```

   将 50% 内存容量配置为 `zstd` 压缩内存交换区并设为最高优先级（`100`）。编译与 JS 运行时内存页压缩率高，短时波峰进入 ZRAM 的延迟低，几乎不会带来磁盘 I/O 抖动。

2. **配置 4–8 GB 磁盘 `/swapfile`**，设为较低优先级（如 `10` 或 `-2`），用于承接极端峰值，避免直接触发硬 OOM。
3. **调整换页倾向与预读**（`/etc/sysctl.d/99-swappiness.conf`）：

   ```ini
   vm.swappiness = 20
   vm.page-cluster = 0
   ```

   `vm.swappiness = 20` 让内核优先将活跃工作集保留在物理内存中，仅在内存紧张时平滑换出；`vm.page-cluster = 0` 禁用多页预读，适合 ZRAM 的随机读取特性，减少无谓的解压缩开销。

> [!NOTE]
> 许多云镜像或精简虚拟机模板默认未启用任何 Swap（`SWAP: 0B`）。未配置 ZRAM 或 Swap 时，`MemorySwapMax` 不会生效。新机上线请通过 `swapon --show` 确认 `zram0` 与 `/swapfile` 均已激活。

### 线程、进程与监听上限

每个并发槽位背后都是一整棵进程与线程树（`nb-r-worker`、编码 Agent、`pnpm`、`tsx`、`vite`、多个 `esbuild` worker、多线程 `tsc` 与测试进程）。在部分 28–32 GB 虚拟机镜像上，Linux 默认计算出的 `kernel.threads-max` 只有约 `6800`，导致 systemd 默认按 15% 折算的 `TasksMax` 仅约 `1022`——多任务并发时极易触发 `fork` 或 `pthread_create` 失败（`EAGAIN`）。

建议通过系统参数和单个 drop-in 文件一并放宽（不要用 `systemctl --user set-property` 单独设置 `TasksMax`，否则在克隆虚拟机或同步 drop-in 目录时容易遗漏）：

1. 提高内核全局线程上限 `/etc/sysctl.d/99-nocobase-runner-threads.conf`，并执行 `sudo sysctl --system` 生效：

   ```ini
   kernel.threads-max = 65536
   ```

2. 在 `~/.config/systemd/user/nocobase-runner.service.d/tasks.conf` 中同时放宽进程与 cgroup 任务上限：

   ```ini
   [Service]
   LimitNPROC=8192
   TasksMax=4096
   ```

同时确认以下常规参数已就绪：

- `LimitNOFILE=1048576`：满足大项目并发文件读写。
- `vm.max_map_count=1048576`：满足大内存映射与数据库、运行时需求。
- 若单机经常同时启动多个 `vite` 或 `tsx watch` 进程，在 `/etc/sysctl.d/` 中补充 `fs.inotify.max_user_instances = 1024` 与 `fs.inotify.max_user_watches = 524288`。

### Node.js 堆内存上限

大型 TypeScript monorepo 在构建或全量类型检查时，容易触及 Node.js 默认约 4 GB 的堆内存上限。通过 drop-in 统一放宽：

`~/.config/systemd/user/nocobase-runner.service.d/node-heap.conf`：

```ini
[Service]
Environment="NODE_OPTIONS=--max-old-space-size=8192"
```

在外层 cgroup `MemoryMax` 与 `OOMPolicy=continue` 保护下，单个重型构建进程有足够堆空间完成任务，同时不会影响整机稳定性。

### 重载与生效验证

全部 drop-in 写入完成后，执行以下命令重载并核对生效值：

```bash
systemctl --user daemon-reload
systemctl --user restart nocobase-runner.service
systemctl --user show nocobase-runner.service \
  -p OOMPolicy -p MemoryHigh -p MemoryMax -p MemorySwapMax \
  -p TasksMax -p LimitNPROC -p LimitNOFILE -p KillMode
```

## 依赖缓存与磁盘清理

`nocobase-runner` 内置了缓存复用与自动清理机制，合理配置后可长期维持稳定的磁盘余量：

- **共享依赖存储（`.pnpm-store`）**：位于 `~/.nocobase-runner-work/.pnpm-store`，同机所有任务通过硬链接复用依赖包，减少磁盘占用与安装耗时。
- **共享裸仓库缓存（`repos`）**：位于 `~/.nocobase-runner/repos`，任务检出代码及初始化 Git Submodule 时直接复用本地对象库，避免反复从远端拉取全量历史。
- **定时自动 GC**：
  - 任务结束后自动移除对应的 `.task` 与 `.manager.task` 目录，并对共享 `.pnpm-store` 执行 `prune`。
  - 闲置超过 `artifact-ttl`（默认 `24h`）的工作目录会自动清理 `node_modules`、`.next`、`.turbo` 等可再生目录，保留代码现场。
  - 含有未推送改动的目录会自动跳过清理，避免误删工作成果。
  - 可按磁盘容量执行 `nocobase-runner config set min-free-disk 15G` 设置磁盘保留下限，配合 Studio 侧的[过载自动暂停](runtimes.md#系统资源与过载暂停)防止磁盘写满。

## 在同一台执行机部署多家工具

系统调优解决单机稳定性与并发上限，而日常执行效率的关键在于**把两家或多家开发工具和模型部署在同一台执行机上**：让调度、方案设计、开发实现和独立交叉评审都使用同一台机器上的同一套环境，直接复用已检出的代码目录、依赖和构建产物，不需要在每台运行机上重复拉起一套环境，显著节省等待时间与磁盘、算力资源。

### 避免按 Agent 拆机

如果按工具或模型拆分服务器（例如机器 A 只装评审工具、机器 B 只装编码工具），同一个任务在标准研发流程（调度 → 方案设计 → 开发实现 → 独立交叉评审 → 修复整改 → 测试验收）中会在多台机器之间反复切换：

::figure studio-runtime-co-location | 按 Agent 拆机（跨机接力）与在同一台执行机部署多家工具（单机单工作目录闭环）的对比

| 对比维度 | 按 Agent 拆机（跨机接力） | 同机部署多家工具（单机单目录闭环） |
| --- | --- | --- |
| 执行速度 | 每次换机都需要冷启动：重新检出代码、初始化子模块、`pnpm install` 并重建产物，每轮增加数分钟等待 | 全程只初始化一次环境，后续交叉评审、修复与测试直接复用已有依赖和构建产物 |
| 磁盘与缓存 | 同一任务在多台机器各占一份工作目录与 `node_modules`，缓存命中率分散 | 单任务只占一份工作目录，单机 `.pnpm-store` 复用率高，任务结束后统一清理 |
| Token 消耗 | 跨机与上下文中断容易导致 Agent 重复摸索仓库结构和构建命令 | 按环节分工并结合热会话续跑，减少重复读取仓库产生的输入 Token |
| 可用性 | 某类专机离线或满载会阻塞整个评审或实现环节 | 集群内每台执行机能力对等，任一节点都可独立走完含交叉评审的完整流程 |

### 环节分工与交叉评审原则

具体选用的商业或开源编码工具可按团队预算与合规要求自由搭配，关键是在[Agent 团队配置](agents.md)中按环节清晰分工，并确保单机全量安装：

| 研发环节 | 能力要求 | 分工原则 |
| --- | --- | --- |
| 任务调度 | 稳定遵循流程规则、准确理解评审结论与 CI 状态 | 指定主力调度 Agent，并配置另一款工具或模型作为超时备选 |
| 方案设计与疑难排查 | 推理能力强、善于覆盖边界条件 | 交给强推理模型，先确认实现方案再改代码 |
| 常规开发与重构 | 工程执行稳定、长上下文处理能力与性价比均衡 | 交给主力实现 Agent；前端界面任务可指定擅长界面细节的模型 |
| 独立交叉评审与验收 | 独立视角，不受实现过程思维惯性影响 | 编写代码的模型不评审自己的代码，由不同厂商或不同定位的模型在同机同目录就地完成评审与验收 |

常见组合参考：

- **多商业工具组合**：每台执行机同时安装 Claude Code、Codex 与 Antigravity CLI，例如由 Codex 承担大中型工程实现与调度，Claude Code 负责界面开发与重要评审，Antigravity CLI 承担方案架构、疑难排查与独立交叉评审。
- **开源或混合工具组合**：每台执行机同时安装 OpenCode 或 DeepSeek Harness（接入开源模型）搭配另一款强推理工具，由开源模型承接常规开发与测试编写，另一模型在同机同目录完成架构设计与交叉评审。

配合以下会话复用习惯，可以进一步控制 Token 消耗：

- **同一实施者连续修复**：在同一 PR 或分支处理评审意见与 CI 失败时，在同机同工作目录复用热会话，避免重复读取仓库。
- **首次独立评审或新一轮需求**：使用 `--fresh-session` 开启干净会话，避免上下文膨胀与思维惯性。
- **同一评审周期的阻塞项复审**：仅针对增量改动（`old_sha..new_sha`）复用原评审会话，建议连续复用不超过 2 次。

### 单机多工具安装核验

- **统一系统用户与 PATH**：在运行 `nocobase-runner` 的同一个系统用户下安装全部编码工具（如 `claude`、`codex`、`agy`、`opencode`、`dsh`），确认全部位于后台服务的 `PATH` 内（如 `~/.local/bin`）。
- **逐一完成非交互登录**：在该系统用户下完成每个工具的登录或环境变量凭据配置，敏感凭据通过 `nocobase-runner env set` 或受控环境注入，不写入代码仓库。
- **在 Studio 核对同构状态**：进入「Agent 管理 › 运行环境」，确认每台共享执行机上全流程所需工具均已启用且状态为「已登录」。

## 新机上线核查清单

扩容新执行机时，可将以下清单交给本地 Coding Agent 或运维人员逐项核验：

- [ ] **环境隔离与规格**：独立 Linux 虚拟机（推荐 Ubuntu 24.04 LTS），不与 Studio 主服务混部；满足至少 16 vCPU、32 GB 内存、200 GB 以上磁盘（推荐 300 GB SSD）。
- [ ] **运行用户与 Linger**：使用独立非 root 用户，已执行 `sudo loginctl enable-linger "$USER"` 且 `State=active`、`Linger=yes`。
- [ ] **分层内存缓冲**：已配置 `zramswap`（`ALGO=zstd`、`PERCENT=50`、`PRIORITY=100`）、4–8 GB `/swapfile`、`vm.swappiness=20` 与 `vm.page-cluster=0`，`swapon --show` 确认已生效。
- [ ] **内核线程与监听上限**：已写入 `/etc/sysctl.d/99-nocobase-runner-threads.conf`（`kernel.threads-max = 65536`）并执行 `sudo sysctl --system`；按需调高 `fs.inotify.max_user_instances` 与 `fs.inotify.max_user_watches`。
- [ ] **多家编码工具与 Git CLI 装齐**：已安装并认证团队调度、开发与评审所需的全部编码工具，以及对应代码平台 CLI（如 `gh`、`glab`、`gt`），均在服务 `PATH` 内且可非交互运行。
- [ ] **注册与基础配置**：已通过 Studio 一次性凭证注册，`settings.json` 保持 `"autoUpdate": true` 与 `"agentTools": "runner"`；按磁盘容量执行 `nocobase-runner config set min-free-disk 15G`（默认仅 `5G`）。
- [ ] **4 项 systemd drop-in**：已写入 `memory.conf`（为系统与 Studio 内存暂停下限预留至少 4–6 GB）、`oom.conf`（`OOMPolicy=continue`）、`tasks.conf`（`LimitNPROC=8192` 与 `TasksMax=4096`）、`node-heap.conf`（`NODE_OPTIONS=--max-old-space-size=8192`）。
- [ ] **重载并核对参数**：已执行 `systemctl --user show nocobase-runner.service` 确认 `OOMPolicy`、`MemoryHigh`、`MemoryMax`、`MemorySwapMax`、`TasksMax` 与 `LimitNPROC` 全部生效。
- [ ] **Studio 侧配置**：已在 Studio 中将执行机设为「共享」，启用全流程全部工具，并按内存规格配置合适的 `slots`。
- [ ] **端到端冒烟验证**：通过 `nb-studio runtime list --json` 确认在线且所有目标工具 `authenticated: true`，并跑通一个包含实现与独立交叉评审的测试任务，确认全程在同一台执行机的同一工作目录内完成。
