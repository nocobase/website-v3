---
title: 用本地 Agent 运维 Studio
metaDescription: 在日常使用的本地电脑上同时接入 NocoBase Studio 和各个运行环境，让本地 Coding Agent 统一完成新机部署、日常巡检、日志排查与问题修复。
---

在 NocoBase Studio 中，任务由云端或内网的运行环境（Runner）自动执行。随着接入的项目和运行环境增多，管理员日常最常遇到的问题是：

- 某个任务卡住或失败了，是在排队、触发了模型配额、代码/CI 报错，还是运行环境发生了 OOM 或资源触顶？
- 多台运行环境并行运行，怎么快速看清整体负载、磁盘水位、工具认证状态和异常日志？
- 需要调整 Runner 参数、清理工作区或优化服务器配置时，怎么避免在网页和多个终端之间来回切换、手工重复敲命令？

最省心的运维方式，不是去记一堆运维命令，而是**把你日常使用的本地电脑改造成 NocoBase Studio 的统一指挥台**：在这台电脑上同时接入 **NocoBase Studio** 和**各个运行环境**，然后把看日志、查问题、改配置、做验证全部交给**本地 Coding Agent**（如 Claude Code、Codex、Antigravity 等）去完成。

---

## 最简上手：三步搭好指挥台，剩下的全交给本地 Agent

你不需要自己背命令、手工装工具，更不需要逐台登录服务器敲配置或翻日志。只需三步，本地电脑就能接管从新机部署到日常排障的全部运维工作：

1. **接入 NocoBase Studio**：在 Studio 网页右上角**头像菜单**点击「**在 Agent 中使用 Studio**」，复制页面生成的接入指令发给本地 Coding Agent。Agent 会自动下载版本匹配的 `nb-studio` CLI、发起浏览器登录授权、核对身份并装好 `nb-studio-cli` Skill。
2. **连上所有运行环境服务器**：把各台服务器（包括刚准备好的新机器）的 SSH 地址、用户名、端口或私钥信息发给本地 Agent，让它帮你整理进 `~/.ssh/config`（命名为与 Studio 一致的短别名，如 `runner-1`、`runner-2`、`runner-3`）并逐台验证免密连通。
3. **开始一站式部署、巡检与排障**：连上所有服务器后，直接把本篇和[调优 Studio 运行环境与多 Agent 协同](optimize-studio-runtimes.md)发给本地 Agent——无论是在服务器上安装和登录各家编码 Agent、将服务器接入 Studio 运行环境、下发系统调优，还是日常巡检、看日志排查并直接修复问题，一句话交给 Agent 去干即可：

```prompt
我已经完成了 Studio 接入。请阅读这篇 NocoBase Studio 本地运维最佳实践，先帮我打通服务器连接并完成巡检：
1. 根据以下连接信息，帮我整理 ~/.ssh/config（使用与 Studio 同名的短别名，如 runner-1、runner-2、runner-3）并逐台测试免密 SSH 连通性：<填写你的服务器地址、用户和私钥路径>。
2. 如果其中有尚未初始化的新机器，后续我会把 Studio 的运行环境接入指令和需要安装的编码 Agent 列表交给你，由你远程完成安装、引导登录和接入。
3. 全部连通后，先做一次全集群只读体检，汇总各运行环境的在线状态、并发负载、系统资源、工具认证状态和近期异常日志。
注意：所有排查先以只读方式进行；涉及安装软件、重启服务、清理数据或修改系统配置的动作，先列出方案等我确认后再执行。
```

下面的章节既是这套方法的完整说明，也是给你的本地 Agent 照单执行的标准参考手册。

---

## 一、核心架构：一个本地入口，打通两条通路

本地 Coding Agent 之所以能从“回答问题”进化到“直接定位并解决问题”，关键在于它在同一对话上下文里同时拥有**控制面**与**数据面**两双眼睛：

```text
管理员
  │
  ▼
本地 Coding Agent（Claude Code / Codex / Antigravity 等）
  ├── 控制面：nb-studio CLI + nb-studio-cli Skill
  │     └──► NocoBase Studio 服务端（任务 / Agent / 运行环境状态 / 诊断日志导出）
  │                 ▲
  │                 │ 任务调度 / 心跳 / 状态上报
  │                 ▼
  └── 数据面：SSH 免密直连 / 私有组网
        └──► NocoBase Studio 运行环境集群
              ├── runner-1（Runner 日志 · Run 明细 · systemd · 系统指标）
              ├── runner-2（Runner 日志 · Run 明细 · systemd · 系统指标）
              └── runner-3（Runner 日志 · Run 明细 · systemd · 系统指标）
```

| 通路 | 实现方式 | 提供的能力 |
| --- | --- | --- |
| **控制面（Studio 全局视角）** | `nb-studio` CLI + 官方 `nb-studio-cli` Skill | 查询任务进展、Lead Agent 调度配置、所有运行环境的在线状态/并发槽位/工具认证/磁盘水位、导出合并诊断日志、清除配额或模型不可用标记、创建任务与回复评论 |
| **数据面（运行环境底层视角）** | SSH 免密登录 + 标准化 `~/.ssh/config`（可配合私有组网如 Tailscale/WireGuard） | 查看每台 Runner 的守护进程日志、单次 Run 明细日志、`journalctl` 内存与 OOM 记录、实时进程树与工作目录，并在确认后直接下发系统优化与修复 |

---

## 二、第一步：本地电脑接入 NocoBase Studio

### 1. 通过 Studio 页面一键接入（最简推荐）

接入 `nb-studio` 不需要手动查找安装包或手敲一串初始化命令：

1. 在 Studio 网页右上角打开**头像菜单 › 在 Agent 中使用 Studio**（本机需有 Node.js 24+）。
2. 复制页面生成的一键接入指令，直接发给你的本地 Coding Agent。
3. Agent 会自动从当前 Studio 下载版本匹配的 `nb-studio` CLI、启动登录流程；你在浏览器中核对验证码并点「批准」后，Agent 会自动完成 `whoami` 校验并安装官方 `nb-studio-cli` Skill。

关键优势与机制：

- **凭据安全存放**：登录态默认存入系统钥匙串（如 macOS Keychain），不落明文文件；CLI 严格按当前登录账号的权限执行。
- **动态命令发现**：`nb-studio` 的业务命令随服务端版本和个人权限动态提供。装好 `nb-studio-cli` Skill 后，Agent 会先用 `nb-studio --help` 和 `nb-studio docs <command>` 查明当前可用参数，再加 `--json` 读取结构化返回，不会凭空臆造命令。
- **多环境切换与日常更新**：如果本机同时接入测试和生产多个 Studio 实例，可以重复上述接入流程或使用 `profile` 切换与更新：

```bash
nb-studio profile list
nb-studio profile use <profile-name>
# 或在单条命令中显式指定，避免切错默认环境
nb-studio --profile <profile-name> runtime list --json

# 服务端升级后，同步更新本地 CLI 与 Skill
nb-studio update
```

### 2. 运维常用 `nb-studio` 命令速查

这些命令不需要你手敲，但了解它们能帮助你更准确地告诉 Agent 去查什么：

| 目标 | 对应命令 |
| --- | --- |
| 查看当前身份与可用/缺失权限 | `nb-studio whoami --json`、`nb-studio whoami --missing` |
| 查看全部运行环境状态、槽位、工具认证与磁盘 | `nb-studio runtime list --json` |
| 查看某台运行环境最近的执行记录 | `nb-studio runtime runs <runtime-id> --json` |
| 查看运行环境当前持有的工作与工作区诊断 | `nb-studio runtime work <runtime-id>`、`nb-studio runtime workspaces <runtime-id>` |
| 查看在线 Agent 分工与调度配置 | `nb-studio agent list --json`、`nb-studio project-manager get --json` |
| 恢复已解除限制的配额或模型标记 | `nb-studio runtime quota clear ...`、`nb-studio runtime model clear ...` |
| 导出 Studio 与 Runner 诊断日志包 | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| 本地合并诊断包为统一时间线 JSONL | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

---

## 三、第二步：本地打通所有运行环境的 SSH 访问

仅看 Studio 上报的状态，有时无法直接看到操作系统层的真相（例如内核 OOM、线程数触顶、孤儿进程占用内存、磁盘权限问题等）。让本地电脑能够免密 SSH 直连每台运行环境，Agent 就能一竿子插到底。

### 推荐配置原则

1. **命名与 Studio 完全一致**：在 `~/.ssh/config` 中为每台运行环境设置与 Studio「运行环境」页面完全一致的短别名（例如 `runner-1`、`runner-2`、`runner-3`）。Agent 从 Studio 日志看到某台 Runner 告警，直接 `ssh runner-2` 就能连上，无需人工对照 IP。
2. **统一私钥与长连接保活**：使用独立的 `ed25519` 密钥、`IdentitiesOnly yes` 和 `ServerAliveInterval 30`，避免批量巡检时因认证试错或连接空闲中断。
3. **内网机器优先私有组网**：部署在办公网或内网虚拟化宿主机上的 Runner，建议通过企业内网 VPN 或私有组网（如 Tailscale / WireGuard）访问，不把 SSH 端口直接暴露到公网。

参考 `~/.ssh/config` 示例：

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

## 四、四层日志全景图（告诉 Agent 去哪看什么）

把全部日志按层级归类，无论人看还是 Agent 查，都能在几秒内锁定对应日志文件：

| 层级 | 日志位置 / 获取方式 | 典型排查用途 |
| --- | --- | --- |
| **L1：全链路合并日志** | `nb-studio logs export` + `nb-studio logs timeline` | 将 Studio 服务端日志与指定 Runner 日志按时间线合并为 JSONL，跨端追踪某次请求或调度链路 |
| **L2：Runner 守护日志** | 远端 `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log`（或 `nocobase-runner logs`） | 排查心跳失败、领单超时、Worker 进程启停与退出码、定时自动 GC 与依赖缓存清理 |
| **L3：单次 Run 明细日志** | 远端 `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | 排查单次执行的仓库 checkout、分支/子模块、宿主工具凭据注入、Agent 进程报错 |
| **L4：系统与内核日志** | 远端 `journalctl --user -u nocobase-runner`、`dmesg` | 排查 cgroup 内存峰值与 Swap 峰值、内核 OOM killer 击杀记录、服务退出码与重启次数 |

---

## 五、直接让 Agent 干活：6 个高频实战场景

双通道打通后，从“新机器零基础上线”到“日常巡检与故障排障”，你几乎不需要自己动手敲命令，直接用自然语言指挥本地 Coding Agent 即可。

### 场景 1：新运行环境一站式部署（装编码 Agent、登录认证、接入 Studio）

新增一台运行环境时，只要本机能 SSH 连上这台服务器，安装各家编码 Agent、配合完成账号登录以及接入 NocoBase Studio 运行环境，全都可以直接交给本地 Coding Agent 完成：

```prompt
请帮我把新服务器 runner-3 配置成 NocoBase Studio 的共享运行环境：
1. 在 runner-3 上为运行用户安装我们需要的全流程编码 Agent（例如：<列出你团队使用的工具，如 Claude Code / Codex / Antigravity CLI / DeepSeek Harness / OpenCode 等>），并确认都在服务 PATH 内；
2. 逐个启动登录或凭据配置流程——需要我在浏览器点授权或提供一次性验证码/凭据时，给出链接和步骤引导我完成；
3. 使用以下 Studio 运行环境接入命令完成 nocobase-runner 安装、注册和后台服务启动（或者通过 nb-studio 生成注册令牌）：<粘贴 Studio「Agent 管理 › 运行环境 › 添加运行环境」中的安装命令>；
4. 对照《调优 Studio 运行环境与多 Agent 协同》完成系统与 systemd 调优，最后用 nb-studio runtime list 核验该机器已在线且所有工具均已认证。
```

### 场景 2：集群一键健康体检

```prompt
请同时通过 nb-studio 和 SSH 检查所有在线的共享运行环境（runner-1、runner-2、runner-3）：
1. Studio 侧：在线状态、并发槽位与活跃任务数、工具启用与认证状态、磁盘剩余；
2. 机器侧：CPU 负载、内存与 Swap/ZRAM 使用情况、磁盘水位、最近 24 小时 OOM 或服务重启记录；
3. 配置一致性：核对 systemd 内存限额、OOMPolicy、线程上限和 Node 堆参数是否一致。
用表格输出体检结果，并标出所有异常或配置漂移项。
```

### 场景 3：单任务卡住或失败，全链路定位根因

```prompt
任务 APP-123 长时间没有进展，请帮我查清楚原因：
1. 先用 nb-studio 读取任务详情、评论和关联的最近几条 Run，确认它落在了哪台 Runner 上；
2. 如有需要，导出该 Runner 今天的诊断日志并用 logs timeline 过滤；
3. 再 SSH 到对应 Runner 查看该 Run 的明细日志、工作目录状态和进程树。
告诉我根因是代码/CI 问题、模型配额限流，还是机器资源异常，并给出处理建议（先不要改动线上状态）。
```

### 场景 4：批量下发运行环境优化并逐台验证

结合[调优 Studio 运行环境与多 Agent 协同](optimize-studio-runtimes.md)，你可以直接把调优文档和机器清单一起交给本地 Agent：

```prompt
请对照《调优 Studio 运行环境与多 Agent 协同》中的标准配置，检查 runner-1、runner-2、runner-3 当前缺少哪些系统或 systemd 调优项。
先列出逐台差异和将要执行的变更清单；我确认后，再帮我逐台应用、重载配置并验证所有参数已实际生效。
```

### 场景 5：线上异常快速止血

- **磁盘空间告警**：让 Agent 先用 `nb-studio runtime workspaces <id>` 识别大目录和未推送工作区，再在目标机运行 `nocobase-runner gc` 预览清理范围，确认后执行 `nocobase-runner gc --ended --apply`。
- **残留测试/开发进程占内存**：让 Agent SSH 排查已结束工作目录遗留的 `vite` / `tsx` / 测试进程，精准清理单个进程树而不中断整台 Runner 上的其他任务。
- **配额或模型状态恢复**：确认执行机上对应编码工具的认证与额度恢复后，让 Agent 调用 `nb-studio runtime quota clear` 或 `nb-studio runtime model clear` 立即恢复调度。

### 场景 6：排障发现的问题，直接建单闭环

当本地 Agent 在日志中排查出项目代码、脚本或平台配置缺陷时，不需要切回浏览器手工录入，直接在同一个会话里完成流转：

```prompt
把刚才定位到的错误日志和复现条件脱敏整理后，用 nb-studio 在对应项目里创建一个缺陷任务（留在 Backlog 不要直接开始），方便后续由 Studio 的 Agent 团队接手修复。
```

运维排查 → 提取证据 → 建单交给 Studio 团队修复 → 发版与自动更新，全程在同一个本地 Agent 对话中闭环。

---

## 六、安全与操作纪律

把操作权交给本地 Coding Agent 后，建议始终遵守四条底线：

1. **只读先行，变更必确认**：查询状态、拉取日志、分析根因可以让 Agent 放手自动执行；凡涉及重启 `nocobase-runner.service`（会中断当前在跑任务）、执行 `gc --apply`、修改 `/etc/sysctl.d`、调整并发或吊销凭证的操作，务必先让 Agent 输出预览方案，人工确认后再执行。
2. **敏感信息严禁外泄**：运行环境的环境变量与配置文件可能包含模型认证凭据或 API Key。让 Agent 汇总配置或向 Studio 提交问题描述时，明确要求对所有 Token、Key、密码和私有地址做脱敏处理。
3. **操作前核对环境 Profile**：本机接入多个 Studio 时，养成先看 `nb-studio whoami` 或显式传 `--profile` 的习惯，防止把针对测试环境的动作打到生产环境。
4. **个人凭据不进共享机**：本地 `nb-studio` 使用的是你的个人账号权限，仅保留在受控的个人工作站中，切勿复制到共享运行环境。

---

打通本地统一指挥台后，你已经具备了让 Agent 接管一切运维动作的基础。接下来，在[调优 Studio 运行环境与多 Agent 协同](optimize-studio-runtimes.md)中，我们将给出让每台运行环境达到**吞吐最大、硬件最省、Token 最省、执行最快**的完整标准配置——同样可以直接整篇发给你的本地 Agent 一键落地。
