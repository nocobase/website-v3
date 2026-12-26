---
title: 用本地 Agent 运维 Studio
metaDescription: 在管理员的本地电脑上同时连接 NocoBase Studio 与全部运行环境服务器，让本地 Coding Agent 统一完成新机上线、集群巡检、日志排查、参数调优与异常止血。
---

团队上线 NocoBase Studio 后，随着接入的项目和运行环境（Runner）增多，管理员日常常会遇到三类运维问题：

- 某个任务卡住或失败了，一时看不清是在排队、触发了模型限流、代码检查报错，还是执行机发生了 OOM 或资源触顶；
- 多台运行环境并行工作，难以快速核对整套集群的在线状态、并发负载、磁盘水位、工具登录状态与异常日志；
- 需要部署新执行机、清理磁盘工作区或调整服务器系统参数时，在 Studio 网页和多个 SSH 终端之间反复切换既费时又容易漏改。

最省心的运维方式不是死记运维命令，而是在日常使用的本地电脑上**同时连上 NocoBase Studio 和全部运行环境服务器**，把新机部署、集群巡检、日志排查、系统调优和故障止血全部交给本地 Coding Agent（Claude Code、Codex、OpenCode 等）来完成。

如果只是普通团队成员想留在本地终端查待办、建需求和跟进任务，见[在本地 Coding Agent 中使用](../join/local-agent.md)。

## 三步搭好本地运维入口

只需三步，本地 Coding Agent 就能接管从新机上线到日常排障的绝大多数运维工作：

1. **接入 NocoBase Studio**：在 Studio 网页右上角头像菜单点击「在 agent 中使用 Studio」，复制配置指令发给本地 Coding Agent，自动安装版本匹配的 `nb-studio` CLI、完成浏览器登录授权并装好官方 `nb-studio-cli` Skill。
2. **连上全部运行环境服务器**：把各台服务器（含刚准备好的新机器）的 SSH 地址、用户名、端口与私钥信息交给本地 Agent，让它整理进 `~/.ssh/config`（短别名与 Studio 中保持一致，如 `runner-1`、`runner-2`、`runner-3`）并逐台验证免密连通。
3. **交给本地 Agent 巡检与部署**：连通后，直接把本页与[运行环境调优](../configure/runtime-tuning.md)发给本地 Agent，让它先做只读巡检或按需部署新机：

```prompt
我已经完成 Studio 接入。请阅读 NocoBase Studio 的「用本地 Agent 运维 Studio」文档，帮我打通服务器连接并完成首次体检：
1. 按以下信息整理 ~/.ssh/config（别名与 Studio 运行环境名称一致，如 runner-1、runner-2、runner-3）并逐台测试免密 SSH 连通性：<填写服务器地址、用户和私钥路径>。
2. 如果其中有尚未初始化的新机器，后续我会提供运行环境接入指令和需要安装的编码工具列表，由你远程协助完成安装、引导登录和注册。
3. 全部连通后，做一次全集群只读体检，汇总各运行环境的在线状态、并发负载、系统资源、工具认证状态和近期异常日志。
注意：排查先以只读方式进行；涉及安装软件、重启服务、清理数据或修改系统配置时，先列出方案等我确认后再执行。
```

## 同时连接 Studio 与执行机

本地 Coding Agent 之所以能直接查清根因并协助修复，是因为它在同一个对话上下文里同时连着 Studio 服务端和每一台运行环境服务器：

::figure studio-local-ops-console | 本地 Coding Agent 通过 nb-studio CLI 连接 Studio 服务端，同时通过 SSH 直连全部运行环境服务器

| 连接对象 | 实现方式 | 能做的事 |
| --- | --- | --- |
| Studio 服务端 | `nb-studio` CLI 与官方 `nb-studio-cli` Skill | 查询任务进展、调度 Agent 与多 Agent 分工、各运行环境在线状态/并发槽位/工具登录/磁盘水位、导出合并诊断日志、清除配额或模型不可用标记、创建缺陷任务与回复评论 |
| 运行环境服务器 | SSH 免密登录与标准化 `~/.ssh/config`（内网配合 VPN、Tailscale 或 WireGuard） | 查看每台执行机的 Runner 守护日志、单次运行明细日志、`journalctl` 内存峰值与内核 OOM 记录、实时进程树与工作目录，并在人工确认后下发系统调优、清理残留进程或执行磁盘清理 |

## 接入 Studio

接入前确认本机已安装 **Node.js 24+**、**npm** 和至少一个本地 Coding Agent。

1. 登录 Studio，点击右上角头像菜单，选择「在 agent 中使用 Studio」。
2. 复制页面生成的一键配置指令，发给本地 Coding Agent。
3. Agent 会自动从当前 Studio 下载版本匹配的 `nb-studio` CLI 并拉起浏览器授权页面；核对验证码点击批准后，Agent 自动运行 `whoami` 校验身份并安装 `nb-studio-cli` Skill。

![复制 Studio 生成的配置指令，交给本地 Coding Agent](https://static-docs.nocobase.com/v3/studio/local-agent-connect-zh-20261225.webp)

- **凭据安全存放**：登录凭据默认保存在系统钥匙串中，不落明文文件；CLI 严格继承当前登录账号权限。
- **动态命令发现**：`nb-studio` 的业务命令随服务端版本与个人权限动态提供，装好 Skill 后 Agent 会先执行 `nb-studio --help` 与 `nb-studio docs <command>` 查明参数，再用 `--json` 读取结构化返回。
- **多环境切换与更新**：同时维护测试与生产多个 Studio 实例时，可用 `profile` 切换或在命令中显式指定，服务端升级后同步更新 CLI 与 Skill：

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio --profile <profile-name> runtime list --json
nb-studio update
```

### 运维常用 `nb-studio` 命令速查

这些命令不必手敲，了解它们有助于更准确地告诉 Agent 要查什么（完整字典见 [nb-studio 命令参考](../reference/cli.md)）：

| 运维目标 | 对应命令 |
| --- | --- |
| 查看当前身份与可用或缺失权限 | `nb-studio whoami --json`、`nb-studio whoami --missing` |
| 查看全部运行环境状态、槽位、工具登录与磁盘 | `nb-studio runtime list --json` |
| 查看指定运行环境最近的执行记录 | `nb-studio runtime runs <runtime-id> --json` |
| 查看运行环境当前持有的工作与工作区占用 | `nb-studio runtime work <runtime-id>`、`nb-studio runtime workspaces <runtime-id>` |
| 查看 Agent 分工与调度 Agent 配置 | `nb-studio agent list --json`、`nb-studio project-manager get --json` |
| 恢复已解除限制的配额或模型不可用标记 | `nb-studio runtime quota clear ...`、`nb-studio runtime model clear ...` |
| 导出 Studio 与指定执行机的诊断日志包 | `nb-studio logs export --out diag.tar.gz --days 1 --runner runner-1` |
| 合并诊断包为统一时间线 JSONL | `nb-studio logs timeline diag.tar.gz --request-id <request-id>` |

## 配置执行机 SSH 直连

仅看 Studio 上报的状态有时看不到操作系统层面的异常（如内核 OOM、线程上限触发 `EAGAIN`、残留开发进程占用内存或目录权限错误）。配置免密 SSH 直连后，本地 Agent 可以直接从 Studio 日志追到对应机器。

配置时建议遵守三条原则：

- **短别名与 Studio 一致**：在 `~/.ssh/config` 中为每台执行机设置与 Studio「运行环境」列表相同的名称（如 `runner-1`、`runner-2`、`runner-3`），Agent 看到告警机名即可直连，无需手工查 IP。
- **统一私钥与长连接保活**：使用独立 `ed25519` 私钥、`IdentitiesOnly yes` 和 `ServerAliveInterval 30`，避免巡检中断。
- **内网走私有组网**：部署在办公网或内网宿主机上的执行机，优先通过企业 VPN、Tailscale 或 WireGuard 连接，不将 SSH 端口直接暴露到公网。

参考 `~/.ssh/config` 配置：

```text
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

## 四层日志定位

把 Studio 与执行机的日志按层级归类后，无论是人工排查还是交由 Agent 检索，都能快速定位到对应文件：

| 层级 | 获取方式或日志路径 | 典型排查用途 |
| --- | --- | --- |
| L1 全链路合并日志 | `nb-studio logs export` + `nb-studio logs timeline` | 将 Studio 服务端日志与指定 Runner 日志按时间线合并为 JSONL，跨端追踪单次请求或任务调度链路（详见[诊断日志](logs.md)） |
| L2 Runner 守护日志 | 远端 `~/.nocobase-runner/logs/runner.YYYY-MM-DD.000000.log`（或 `nocobase-runner logs`） | 排查心跳失败、领单超时、Worker 启停退出码、定时自动 GC 与缓存清理 |
| L3 单次运行明细日志 | 远端 `~/.nocobase-runner/logs/runs/YYYY-MM-DD/<runId>.log` | 排查仓库检出、分支与子模块、宿主工具凭据注入以及单次 Agent 进程报错 |
| L4 系统与内核日志 | 远端 `journalctl --user -u nocobase-runner`、`dmesg` | 排查 cgroup 内存与 Swap 峰值、内核 OOM killer 击杀记录、服务退出码与重启次数 |

## 高频运维场景

Studio 与执行机 SSH 全部连通后，以下六个常见运维场景都可以直接用自然语言交给本地 Coding Agent 完成。

### 新运行环境一站式上线

```prompt
请帮我把新服务器 runner-3 配置成 NocoBase Studio 的共享运行环境：
1. 在 runner-3 上为运行用户安装我们需要的编码工具（<如 Claude Code、Codex、OpenCode、Antigravity CLI>），确认全部在后台服务 PATH 内；
2. 逐个启动登录或凭据配置流程——需要我打开浏览器授权或提供一次性验证码时，把链接和步骤发给我；
3. 使用以下接入命令完成 nocobase-runner 安装、注册和后台服务启动：<粘贴 Studio「Agent 管理 › 运行环境 › 添加运行环境」中的安装命令>；
4. 对照 https://docs.nocobase.com/zh-CN/studio/configure/runtime-tuning/ 完成系统与 systemd 调优（先列出变更清单等我确认），最后用 nb-studio runtime list 核验已在线且全部工具已登录。
```

### 全集群健康体检

```prompt
请同时通过 nb-studio 和 SSH 检查所有在线的共享运行环境（runner-1、runner-2、runner-3）：
1. Studio 侧：在线状态、并发槽位与活跃任务数、工具启用与登录状态、磁盘剩余；
2. 机器侧：CPU 负载、内存与 Swap/ZRAM 使用情况、磁盘水位、最近 24 小时 OOM 或服务重启记录；
3. 配置一致性：核对 systemd 内存限额、OOMPolicy、线程上限、TasksMax 和 NODE_OPTIONS 是否一致。
用表格输出体检结果并标出异常或配置漂移项，只读检查不要改线上配置。
```

### 单任务卡住或失败排查

```prompt
任务 PM-123 长时间没有进展，请帮我查清原因（先只读排查，不要改动线上状态）：
1. 用 nb-studio 读取任务详情、评论和关联的最近几条运行记录，确认它落在了哪台执行机；
2. 如有需要，导出该执行机今天的诊断日志并用 logs timeline 过滤；
3. SSH 到对应执行机查看该次运行的明细日志、工作目录状态和进程树。
告诉我根因是代码检查、模型限流还是机器资源异常，并给出处理建议。
```

### 批量下发运行环境调优

结合[运行环境调优](../configure/runtime-tuning.md)，可直接把标准参数与机器列表交给本地 Agent 逐台对齐：

```prompt
请对照 https://docs.nocobase.com/zh-CN/studio/configure/runtime-tuning/ 的标准配置，检查 runner-1、runner-2、runner-3 当前缺少哪些系统或 systemd 调优项。
先列出逐台差异和待修改的文件内容；我确认后，再逐台应用、重载服务并验证各项参数生效。
```

### 线上异常快速止血

- **磁盘空间告警**：让 Agent 先用 `nb-studio runtime workspaces <id>` 找出大目录与未推送工作区，再在目标机运行 `nocobase-runner gc` 预览清理范围，人工确认后执行 `nocobase-runner gc --ended --apply`。
- **残留测试或开发进程占内存**：让 Agent SSH 排查已结束工作目录遗留的 `vite`、`tsx` 或测试进程，精准清理单个进程树，不中断同机其他在跑任务。
- **配额或模型状态恢复**：确认执行机上编码工具的登录态与额度恢复后，让 Agent 调用 `nb-studio runtime quota clear` 或 `nb-studio runtime model clear` 立即恢复调度。

### 排障发现问题直接建单

排查中如果定位到项目代码、构建脚本或平台配置缺陷，无需切回浏览器手工录入，直接在同一个对话里建单闭环：

```prompt
把刚才定位到的错误日志和复现条件脱敏整理后，用 nb-studio 在对应项目创建一个缺陷任务（先留在待规划，不要直接开始），方便后续交给 Studio 的 Agent 团队修复。
```

## 安全与操作纪律

把集群查询和变更操作交给本地 Coding Agent 时，建议始终遵守四条规则：

1. **只读先行，变更必确认**：查状态、导日志、分析根因可直接执行；凡涉及重启 `nocobase-runner.service`（会中断在跑任务）、执行 `gc --apply`、修改 `/etc/sysctl.d`、调整并发上限或吊销密钥，务必先让 Agent 输出预览方案，人工确认后再执行。
2. **敏感信息脱敏**：执行机的环境变量与配置文件可能包含模型认证凭据或 API 密钥。汇总配置或向 Studio 建单时，明确要求对 Token、密钥、密码与内网私有地址做脱敏处理。
3. **操作前核对环境 Profile**：本机接入测试和生产多个 Studio 实例时，养成先执行 `nb-studio whoami` 或显式传 `--profile` 的习惯，防止把测试操作发到生产实例。
4. **个人凭据不进共享机**：本地 `nb-studio` 使用管理员个人账号权限，仅保留在受控的个人电脑中，切勿复制到共享运行环境。

本地运维入口搭好后，可继续按[准备首个项目](../setup/new-project.md)初始化团队项目，或在[运行环境调优](../configure/runtime-tuning.md)中为每台生产执行机落地完整的系统调优与多工具同机部署配置。
