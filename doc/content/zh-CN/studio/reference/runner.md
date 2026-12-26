---
title: nocobase-runner 命令参考
metaDescription: 管理 nocobase-runner 执行机的安装与后台服务、工具检测与状态、环境变量与本机策略、日志与磁盘清理，以及升级与卸载。
---

`nocobase-runner` 是部署在运行环境机器上的执行机守护程序，负责接收 Studio 下发的任务与会话、调用本机编码工具执行并将状态和日志回传服务端。管理业务项目与任务使用 [nb-studio 命令参考](cli.md)，维护执行机本身使用本页命令。

在执行机上操作时，请始终使用**运行服务的同一系统用户**执行命令；除持续流式输出日志的命令外，均支持追加 `--json` 获取结构化结果，并可通过 `nocobase-runner <子命令> --help` 查看完整参数。

## 安装与服务管理

### 注册与多 Studio 连接

首次接入推荐从 Studio「Agent 管理 › 运行环境」点击「添加运行环境」生成安装命令，详见[运行环境](../configure/runtimes.md)。团队独立执行机建议至少满足 **16 核 CPU / 32 GB 内存 / 200 GB 磁盘**（本机试用可按并发 2 / 8 GB 内存起步，详见[硬件与容量规划](../setup/hardware.md)），并部署在独立虚拟机或隔离容器中，因为执行机会以当前系统用户的权限调用编码工具。

当已有执行机需要接入新的 Studio 实例，或在凭证吊销后重新注册时，使用新生成的一次性注册凭证：

```bash
nocobase-runner register --server https://studio.example.com/main --token '<registration-token>'
```

| 参数 | 说明 |
| --- | --- |
| `--server` | Studio 访问地址，包含应用路径（通常为 `/main`） |
| `--token` | 从 Studio「添加运行环境」获取的一次性注册凭证 |
| `--name` | 执行机显示名称，默认使用本机主机名 |
| `--force` | 强制替换同一 Studio 的现有有效注册；已吊销的注册无需此参数 |

同一台执行机可以同时注册多个 Studio 实例，各自的并发数和工具白名单在对应 Studio 的运行环境页面独立配置。若执行机已在运行，新增注册后需停止再重启以加载新连接。

### 前台/后台启停与系统服务

手动启停与查看状态：

```bash
nocobase-runner start               # 后台启动（加 --foreground 可在前台终端运行）
nocobase-runner status              # 查看进程状态、已连接 Studio、并发配置与运行记录
nocobase-runner stop --timeout 60   # 优雅停止（默认等待 30 秒，并向 Studio 报告交回调度）
```

生产环境推荐安装为系统用户服务（macOS 使用 `launchd`，Linux 使用 `systemd` 用户服务；Windows 需在 WSL Ubuntu 中执行 Linux 命令）：

```bash
nocobase-runner service install --dry-run   # 预览服务安装内容
nocobase-runner service install             # 安装并启动后台用户服务
nocobase-runner service uninstall           # 停止并移除服务定义（保留程序与数据）
```

可用 `--label` 指定服务名称。后台服务会固化安装时终端的 `PATH`、代理设置、CA 证书及 `--pass-env` 传入的变量值；当终端 PATH 或代理发生变化，或出现「终端能找到工具但后台服务找不到」时，在配置正常的终端重新运行 `nocobase-runner service install` 即可刷新。

## 工具检测与状态

执行机本身不替代 Claude Code、Codex 等编码工具的安装与登录。排查工具不可用或模型缺失时，请以运行服务的系统用户依次检查：

1. 在终端运行 `nocobase-runner status`，确认目标 Studio 连接显示在线，核对已识别的工具与并发配额。
2. 确认编码工具及对应 Git 平台 CLI（`gh`、`glab`、`gt`、`gitee`）在当前用户 `PATH` 中可执行且已完成登录。
3. 如修改了工具路径或代理，重新运行 `nocobase-runner service install` 并检查状态。

### 切换内置与系统工具链

执行机默认向 Agent 提供自带的 Node.js 与 pnpm。如需改为使用机器 `PATH` 中安装的系统版本：

```bash
nocobase-runner config set agent-tools system   # 使用本机 PATH 中的 Node.js / pnpm
nocobase-runner config set agent-tools runner   # 恢复使用执行机自带版本
```

修改仅对之后启动的新任务生效。

### 调整上报模型列表

编码工具可用模型通常自动检测。如需手动增删上报给 Studio 的模型列表（以下以 `codex` 为例，按需替换为实际工具名）：

| 命令 | 用途 |
| --- | --- |
| `nocobase-runner config models codex show` | 查看当前手动调整与内置备用列表 |
| `nocobase-runner config models codex add '<model-id>'` | 手动补充模型 ID |
| `nocobase-runner config models codex remove '<model-id>'` | 从上报列表中移除指定模型 |
| `nocobase-runner config models codex reset` | 清除该工具的所有手动调整 |

调整会在下一次心跳同步到 Studio。手动添加仅影响上报列表，实际调用仍要求对应编码工具账号具备该模型访问权限。

## 环境变量与策略

### 为任务配置本机变量

将敏感或环境相关变量保存在执行机本地，供请求该变量的任务运行使用（变量值仅留在本机，Studio 服务端只接收变量名称，且 `env list` 不会打印明文）：

```bash
nocobase-runner env set API_BASE_URL https://api.example.com --server https://studio.example.com/main
nocobase-runner env list --server https://studio.example.com/main
nocobase-runner env unset API_BASE_URL --server https://studio.example.com/main
```

省略 `--server` 时作用于本机所有已注册的 Studio 连接。敏感值建议通过标准输入传入，避免留在命令历史中：

```bash
printf '%s' "$SERVICE_API_KEY" | nocobase-runner env set SERVICE_API_KEY --server https://studio.example.com/main
```

如需将当前终端已有的环境变量透传给服务，可在 `start` 或 `service install` 时重复使用 `--pass-env NAME`。

### 执行机目录环境变量

| 环境变量 | 说明 |
| --- | --- |
| `NOCOBASE_RUNNER_HOME` | 状态、注册信息、缓存与日志目录，默认 `~/.nocobase-runner` |
| `NOCOBASE_RUNNER_WORK_ROOT` | Agent 检出与工作目录根目录，默认 `~/.nocobase-runner-work`（自定义 HOME 时默认为 `<HOME>-work`） |

状态目录与工作目录不可重叠；安装后台服务和后续维护命令需保持一致的目录环境变量。

### 磁盘阈值与依赖自动清理策略

执行机支持通过 `nocobase-runner config set <key> <value>` 配置本机磁盘保护与依赖产物清理策略（修改后立即生效，无需重启）：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `min-free-disk` | `5G` | 保留的最小可用磁盘空间，支持 `20G`、`10%` 或 `off`；清理后仍不足时暂停接单 |
| `artifact-ttl` | `24h` | 工作目录闲置超过该时长后清理可再生成的依赖与构建目录，支持 `30m`、`2d` 或 `off` |
| `artifact-patterns` | `node_modules,.next,.turbo` | 定时清理匹配的目录名列表，逗号分隔；设为 `default` 恢复默认 |

在 Studio 界面为运行环境调整系统资源阈值后（详见[运行环境调优](../configure/runtime-tuning.md)），Studio 的磁盘阈值设置优先于本机 `min-free-disk`；在界面点击「恢复默认」后重新生效本机配置。

## 日志与磁盘清理

### 查看本机执行日志

默认执行机主日志位于 `~/.nocobase-runner/logs/runner.log`，可通过以下命令实时排查：

| 命令 | 用途 |
| --- | --- |
| `nocobase-runner logs` | 查看最近 100 行执行机日志 |
| `nocobase-runner logs --lines 200` | 查看指定行数 |
| `nocobase-runner logs --follow` | 持续跟踪最新日志输出 |
| `nocobase-runner logs --run '<run-id>'` | 查看单次任务运行的完整日志（`run-id` 可从 `status` 获取） |

需要同时结合 Studio 服务端日志进行跨端排错时，推荐直接在 Studio 界面导出自动脱敏后的诊断包，见[诊断日志](../admin/logs.md)。

### 手动清理旧工作目录

当执行机磁盘告警或需要主动回收历史工作目录时，先预览再执行清理：

```bash
nocobase-runner gc                    # 预览所有工作目录与待清理项
nocobase-runner gc --ended --apply    # 删除 Studio 判定已结束的工作目录
```

常用筛选参数还包括 `--older-than 14d`（按闲置时长）与 `--subject '<task-key>'`（按任务编号），多条件同时传入时需全部满足。

> [!WARNING] 手动清理会直接删除工作目录
> 已结束工作的目录即使存在未提交文件或未推送提交也会被删除；其他目录包含未推送改动时需加 `--force` 才会删除。正在执行的目录不会被清理。执行 `--apply` 前请确认预览结果并推送需要保留的代码。

## 升级与卸载

### 升级执行机

通过安装脚本部署的执行机默认开启自动更新，会在任务间隙自动升级到当前 Studio 服务端匹配的版本：

```bash
nocobase-runner update --check        # 检查 Studio 是否有新版本
nocobase-runner update                # 立即更新并重启（多 Studio 连接时加 --server 指定来源）
nocobase-runner update --auto off     # 关闭自动更新（--auto on 重新开启，重启后生效）
```

手动执行 `update` 会重启执行机进程，可能中断当前正在运行的任务，建议在空闲时段操作。

### 注销连接与卸载程序

仅断开某一个 Studio 实例：

```bash
nocobase-runner stop
nocobase-runner unregister --server https://studio.example.com/main
```

`unregister` 仅清除本机凭据，不会删除 Studio 界面中的运行环境记录；不再使用时请同步在 Studio 中吊销并移除该运行环境。如果本机仍连接了其他 Studio，注销完成后执行 `nocobase-runner start` 恢复服务。

卸载整台执行机前建议先使用 `--dry-run` 预览清理范围：

```bash
nocobase-runner uninstall --dry-run
nocobase-runner uninstall             # 停止服务并移除程序，保留注册、日志和工作目录
nocobase-runner uninstall --purge     # 一并删除配置、缓存、日志与所有 Agent 工作目录
```
