---
title: 用本地 Agent 运维 Studio
metaDescription: 在日常使用的电脑上同时接入 NocoBase Studio 与全部运行环境，让本地 Coding Agent 统一完成新机部署、日志排查、集群体检和问题修复。
---

当团队接入多台运行环境（Runner）并行开发后，频繁在 Studio 网页与多个 SSH 终端之间切换既割裂又耗时。最省心的做法，是在管理员日常使用的电脑上同时打通 **NocoBase Studio** 和**全部运行环境服务器**，把新机初始化、日常巡检、日志排查和配置修复全部交给本地 Coding Agent（如 Claude Code、Codex、Antigravity 等）完成。

## 最简上手：把运维工作交给本地 Agent

不需要自己背命令、手工装工具，也不需要逐台登录服务器翻日志。按顺序完成下面三步，就可以直接把运维和排查交给本地 Agent。

### 在 Studio 中接入本地 Coding Agent

1. 在 Studio 网页右上角打开**头像菜单 › 在 Agent 中使用 Studio**（本机需安装 Node.js 24 或更高版本）。
2. 复制页面生成的一键接入指令，直接发给本地 Coding Agent。
3. Agent 会从当前 Studio 下载版本匹配的 `nb-studio` CLI 并发起登录；你在浏览器中核对验证码并点击批准后，Agent 会自动核验身份并安装官方 `nb-studio-cli` Skill。完整步骤见[在本地 Coding Agent 中使用 Studio](../studio/join/local-agent.md)。

### 打通所有运行环境的 SSH 访问

把各台运行环境服务器（包括待初始化的新机器）的 SSH 地址、用户名、端口或私钥路径告诉本地 Agent，让它统一整理进本机的 `~/.ssh/config`，并逐台测试免密连通。

给每台服务器起一个与 Studio「运行环境」页面**完全一致的短别名**（如 `runner-1`、`runner-2`、`runner-3`），后续 Agent 在 Studio 日志里看到哪台机器告警，就能直接 `ssh` 连上去查，无需人工对照 IP。

### 把排查和运维任务交给 Agent

Studio 与全部服务器打通后，直接把本篇和[调优 Studio 运行环境与多 Agent 协同](optimize-studio-runtimes.md)交给本地 Agent，用日常语言提出需求即可：

```prompt
请先确认 nb-studio 登录正常，并检查 runner-1、runner-2、runner-3 的 SSH 连通性。全部连通后，帮我做一次只读体检：汇总各运行环境的在线状态、负载、磁盘、工具认证和近期报错，先不要改线上配置。
```

## 本地接入的两条通路

本地 Coding Agent 之所以能真正排查并直接解决问题，在于它在同一个对话上下文里同时拥有控制面与数据面两条通路：

| 通路 | 接入方式 | 负责什么 |
| --- | --- | --- |
| **控制面（Studio 全局视角）** | `nb-studio` CLI + `nb-studio-cli` Skill | 查询任务、调度配置、全部运行环境的在线状态/并发槽位/工具认证/磁盘水位，导出合并日志，清除配额或模型不可用标记，建单与评论 |
| **数据面（运行环境底层视角）** | SSH 免密登录 + 标准化 `~/.ssh/config` | 查看每台运行环境的守护进程日志、单次执行日志、`journalctl` 内存峰值与 OOM 记录、实时进程树与工作目录，并在确认后远程安装工具、注册 Runner 与下发调优 |

### 通过 nb-studio 查看和管理 Studio

`nb-studio` 的业务命令由连接的 Studio 动态提供，登录凭据存放在系统钥匙串中，权限严格对齐你的个人账号。常用运维命令如下（完整列表见 [nb-studio 命令](../studio/reference/cli.md)）：

| 运维目标 | 对应命令 |
| --- | --- |
| 核对当前身份与权限 | `nb-studio whoami --json`、`nb-studio whoami --missing` |
| 盘点全部运行环境状态、槽位、工具认证与磁盘 | `nb-studio runtime list --json` |
| 查看某台运行环境最近的执行记录 | `nb-studio runtime runs <runtime-id> --json` |
| 查看运行环境持有的工作与工作区诊断 | `nb-studio runtime work <runtime-id>`、`nb-studio runtime workspaces <runtime-id>` |
| 查看在线 Agent 与 Lead Agent 调度配置 | `nb-studio agent list --json`、`nb-studio project-manager get --json` |
| 恢复已解除限制的配额或模型状态 | `nb-studio runtime quota clear ...`、`nb-studio runtime model clear ...` |
| 导出 Studio 与 Runner 诊断日志包 | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| 合并诊断包为本地 JSONL 时间线 | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

如果本机同时接入了测试和生产多个 Studio 实例，操作前先确认当前 Profile，或在命令中显式指定：

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### 通过 SSH 直达运行环境底层

在 `~/.ssh/config` 中统一使用专用密钥、开启连接保活，并保持别名与 Studio 中的运行环境名称一致。部署在内网宿主机上的运行环境，建议通过企业内网 VPN 或私有组网（如 Tailscale、WireGuard）访问，不把 SSH 端口直接暴露到公网。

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
```

## 四层日志分别在哪里看

排查问题时，Agent 会按需要组合查看下面四层日志（Runner 日志命令另见 [nocobase-runner 命令](../studio/reference/runner.md)）：

| 层级 | 日志位置或获取方式 | 典型排查用途 |
| --- | --- | --- |
| **全链路合并日志** | `nb-studio logs export` + `nb-studio logs timeline` | 合并 Studio 服务端与指定 Runner 日志，按请求 ID 还原跨端时间线 |
| **Runner 守护进程日志** | 远端 `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log`（或 `nocobase-runner logs`） | 查心跳超时、领单失败、Worker 启停与退出码、定时自动 GC 与依赖缓存清理 |
| **单次执行明细日志** | 远端 `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | 查仓库检出、分支与子模块、宿主工具凭据注入、编码工具具体报错 |
| **系统与内核日志** | 远端 `journalctl --user -u nocobase-runner`、`dmesg` | 查 cgroup 内存与 Swap 峰值、内核 OOM killer 击杀记录、服务退出码与重启次数 |

## 高频实战场景

### 从零部署并接入一台新运行环境

新服务器只要能 SSH 连通，安装编码工具、引导登录认证、接入 Studio 运行环境以及完成系统调优，全都可以交给本地 Agent 一步到位。从 Studio「Agent 管理 › 运行环境 › 添加运行环境」复制一次性接入命令（或让 Agent 通过 `nb-studio` 生成注册令牌），发给本地 Agent：

```prompt
请帮我把新服务器 runner-3 配置成 Studio 的共享运行环境：装好我们团队用的编码工具，需要登录授权时把链接和步骤发给我；再按我贴的接入命令把 nocobase-runner 装上并跑起服务，最后对照《调优 Studio 运行环境与多 Agent 协同》完成系统优化并检查在线状态。
```

### 全集群健康体检

把 Studio 上报状态和各台机器的底层资源拼在一张表里，一眼揪出磁盘告警、新机漏配 Swap、工具认证失效或配置漂移：

```prompt
帮我体检一下 runner-1、runner-2、runner-3：对照 Studio 里的在线状态、并发负载和工具认证，再连上机器看 CPU、内存、Swap/ZRAM、磁盘水位、最近 24 小时有没有 OOM 或重启，整理成表格给我看。
```

### 单任务卡住或失败的全链路排查

不再人工在网页和终端之间翻找 ID，直接把任务编号交给 Agent：

```prompt
帮我查一下任务 APP-123 为什么卡住了：看看它最近跑在哪台运行环境上，把 Studio 里的运行记录、诊断日志和那台机器上的明细日志、工作目录状态对照查一遍，告诉我根本原因和处理建议，先不要改动线上状态。
```

### 批量下发运行环境调优配置

直接把[调优 Studio 运行环境与多 Agent 协同](optimize-studio-runtimes.md)发给本地 Agent，让它先核对差异、经你确认后再批量落地并逐台验收：

```prompt
对照《调优 Studio 运行环境与多 Agent 协同》里的建议，检查 runner-1、runner-2、runner-3 目前少了哪些系统或服务调优项。先列出逐台差异和修改清单，等我确认后再应用并验证生效。
```

### 磁盘、残留进程与配额异常止血

遇到突发异常时，可以让本地 Agent 快速定位并精准止血：

- **磁盘空间告警**：先通过 `nb-studio runtime workspaces <id>` 查占用大户和未推送工作区，再在目标机运行 `nocobase-runner gc` 预览清理范围，确认后执行 `nocobase-runner gc --ended --apply`。
- **残留开发或测试进程占内存**：SSH 排查已结束工作目录遗留的 `vite`、`tsx` 或浏览器测试进程，单独清理该进程树，不中断同机其他任务。
- **配额或模型不可用恢复**：在运行环境确认编码工具的额度与认证恢复后，调用 `nb-studio runtime quota clear` 或 `nb-studio runtime model clear` 立即恢复调度。

### 把排查出的问题直接建单闭环

排查中发现项目脚本、配置或平台缺陷时，无需切回浏览器手工录入，在同一个对话里直接建单交给 Studio 的 Agent 团队跟进修复：

```prompt
把刚才定位到的报错日志和复现条件脱敏整理一下，在 Studio 对应项目里建一个缺陷任务，先留在 Backlog，不要直接开始。
```

## 安全与操作边界

> [!WARNING] 只读先行，变更前先确认
> 重启 `nocobase-runner.service` 会中断当前正在执行的任务，`nocobase-runner gc --apply` 会删除已结束工作的目录。凡涉及服务重启、系统内核参数修改、批量清理或吊销凭证的操作，务必让 Agent 先列出变更范围和命令清单，确认后再执行。

- **严格脱敏**：运行环境的环境变量和配置文件可能包含模型认证凭据或 API Key。整理排查报告或向 Studio 建单时，始终去除 Token、密钥、密码和私有地址。
- **操作前核对环境 Profile**：本机登录了多个 Studio 实例时，先用 `nb-studio whoami` 确认目标环境，或显式传 `--profile`。
- **个人凭据不进共享机**：本地 `nb-studio` 持有的是个人账号权限，仅在受控工作站使用，切勿复制到共享运行环境。

## 下一步

本地统一指挥台就绪后，阅读[调优 Studio 运行环境与多 Agent 协同](optimize-studio-runtimes.md)，把每台运行环境的并发稳定性、硬件利用率和多 Agent 协同效率调优到最佳状态——也可以直接把下一篇发给你的本地 Agent 执行。
