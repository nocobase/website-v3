---
title: nb-studio 命令参考
metaDescription: 安装、登录并使用 nb-studio CLI，配置多环境 Profile 与 CI 环境变量，查询动态业务命令、通用参数、退出码与本地技能同步。
---

`nb-studio` 是 Studio 的官方命令行工具，供本地 Coding Agent、开发者终端、脚本和 CI 流水线调用 Studio 能力。业务命令由所连接的 Studio 服务端动态下发，自动随服务端版本和当前调用身份的权限变化。执行机的注册与服务运维命令见[nocobase-runner 命令参考](runner.md)。

## 安装与登录

`nb-studio` 依赖本机已安装的 **Node.js 24 及以上版本**。推荐在 Studio 界面点击右上角头像菜单中的「在 agent 中使用 Studio」，直接把生成的配置指令交给本地 Coding Agent 自动完成安装与授权，详见[在本地 Coding Agent 中使用](../join/local-agent.md)与[用本地 Agent 运维 Studio](../admin/local-agent-ops.md)。

安装完成后，在终端通过设备码完成浏览器登录（地址包含应用路径，通常为 `/main`）：

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **浏览器设备授权**：执行 `nb-studio login` 后，命令会输出一次性验证码并打开 Studio 的 `/device` 批准页。保持命令运行，在浏览器核对验证码并点击批准即可完成登录。登录态默认保存于系统凭据库，有效期 7 天并在日常使用中自动续期。
- **无浏览器环境**：加 `--no-browser` 参数打印批准地址，在其他已登录 Studio 的设备上打开该地址确认；或通过 `--api-key-stdin` 直接从标准输入传入已有 API 密钥。
- **核对身份与权限**：`nb-studio whoami` 显示当前服务端地址、用户、Profile 名称、会话过期时间及持有权限；`nb-studio whoami --missing` 按缺失权限列出当前不可用的命令，便于排查 403 权限不足问题。
- **退出登录**：运行 `nb-studio logout` 清理本地凭据并注销服务端对应的设备登录会话（手动传入的 API 密钥需在 Studio 界面单独吊销）。

## 多环境配置

### 多环境 Profile 管理

每次登录不同的 Studio 实例都可以保存为独立的 Profile（首个默认为 `default`）：

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

除 `--profile` 参数外，也可通过 `NB_STUDIO_PROFILE` 环境变量指定本次命令使用的 Profile。

### CI 与自动化脚本环境变量

CI 流水线和无人值守脚本无需浏览器登录，直接通过环境变量指定服务端和 API 密钥：

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| 环境变量 | 说明 |
| --- | --- |
| `NB_STUDIO_SERVER` | Studio 服务端访问地址（含 `/main` 路径） |
| `NB_STUDIO_API_KEY` | 用于非交互认证的 API 密钥，优先级高于本机已保存的 Profile；建议在 CI 密钥库中使用组织密钥，见[API 密钥](../admin/api-keys.md) |
| `NB_STUDIO_HOME` | 可选，指定 CLI 状态、配置与缓存目录，默认 `~/.nb-studio` |

> [!NOTE]
> 在 Jenkinsfile 等 CI 模板示例中出现的 `NB_STUDIO_URL` 属于流水线脚本自定义变量名，并非 `nb-studio` 内置读取的环境变量；传递给 CLI 自身时请使用 `NB_STUDIO_SERVER`。

<span id="常用业务命令分类"></span>

## 常用业务命令

业务命令清单按当前登录身份实时获取，可随时在终端自查：

```bash
nb-studio docs                        # 查看命令体系与可用分组
nb-studio docs issue comment add      # 查看单条命令的参数、权限与示例
nb-studio issue --help                # 查看某分组下的子命令
```

常见业务命令分组如下：

| 命令分组 | 用途 |
| --- | --- |
| `issue`、`comment`、`attachment` | 任务创建、查询、评论与附件管理 |
| `project`、`label` | 项目、成员与工作区标签 |
| `project-manager`、`agent`、`runtime` | 调度状态、Agent 配置与运行环境 |
| `skill`、`variable`、`run` | 技能库、运行变量与执行记录 |
| `kb`、`memory` | 知识库文档读写、附件入库建议（`kb offer`）与项目记忆 |
| `git`、`pr`、`commit` | 代码仓库、PR/MR 与检查状态 |
| `report` | 任务交付指标、执行机分布与用量统计 |
| `quality` | 质量测试、报告、核心场景与指标，详见[质量管理](../quality/overview.md) |
| `app`、`deploy`、`preview`、`env`、`release`、`build` | 应用管理、构建上报、PR 预览与版本发布 |
| `conversation` | Runner Agent 会话管理 |
| `logs` | 诊断日志导出（`logs export`）与本地时间线合并（`logs timeline`），详见[诊断日志](../admin/logs.md) |
| `user`、`access`、`api-key` | 授权范围内的成员、角色与密钥管理 |

### 常见自动化用法示例

查看或重试任务 PR 预览、在 CI 中上报构建并部署：

```bash
# 查询并重试指定任务的预览应用
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# 仓库采用 Agent 构建或 CI 上传产物时发布预览
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# 启用 Shell 自动补全（以 zsh 为例）
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## 通用参数与退出码

### 全局通用参数

| 参数 | 说明 |
| --- | --- |
| `--json` | 输出单条结构化 JSON（包含 `ok`、`status`、`result` 或 `error`），便于脚本解析 |
| `--profile <name>` | 临时指定执行本次命令所使用的 Profile |
| `-y`, `--yes` | 跳过交互确认提示；在 CI 等非终端环境中遇到需要确认的操作时必须显式传入 |
| `--dry-run` | 仅预览变更不实际写入；若目标接口不支持预览，会直接返回错误且不发送写请求 |
| `-q`, `--quiet` | 成功时静默输出（与 `--json` 同用时仍输出 JSON） |
| `--no-color` | 关闭终端颜色输出 |

### 进程退出码

CI 脚本可结合退出码与 `--json` 中的 `.error.code` 精确处理失败分支：

| 退出码 | 含义 |
| --- | --- |
| `0` | 执行成功 |
| `1` | 通用或未分类错误 |
| `2` | 网络连接或传输错误 |
| `3` | 未登录、认证失效或权限不足 |
| `4` | 目标资源不存在 |
| `5` | 参数或输入校验失败（如缺少必填项、未检测到编码工具） |
| `6` | 资源冲突或锁忙（如并发更新锁超时） |

## 更新 CLI 与技能

`nb-studio` 直接从当前登录的 Studio 实例拉取匹配的新版本并校验完整性，同时自动同步已注册的 `nb-studio-cli` 本地技能：

```bash
nb-studio update --check   # 仅检查服务端是否有新版本
nb-studio update           # 更新 CLI 并同步已注册的本地技能
```

### 管理本地编码工具技能

`nb-studio skills` 为离线静态命令，无需登录即可为本机的 Claude Code 或 Codex 安装和检查配套的 `nb-studio-cli` 技能：

```bash
nb-studio skills install                          # 自动检测本机工具并安装或更新技能
nb-studio skills install --tool all               # 同时为 Claude Code 和 Codex 安装
nb-studio skills install --tool codex --dry-run   # 预览安装计划但不写入文件
nb-studio skills status --json                    # 检查已安装技能与当前 CLI 是否一致
```

- 默认安装位置：Claude Code 为 `~/.claude/skills/nb-studio-cli`（支持 `CLAUDE_CONFIG_DIR`），Codex 为 `~/.agents/skills/nb-studio-cli`。
- 执行机在运行远程 Agent 任务时会自动注入该技能，因此任务运行环境内部禁止执行 `skills install`（仍可运行 `skills status`）。
- 如果通过 `nb-studio update` 之外的方式替换了 CLI 文件，升级后请手动执行一次 `nb-studio skills install` 同步本地技能。
