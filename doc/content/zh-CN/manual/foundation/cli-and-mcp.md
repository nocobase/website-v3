---
title: CLI 与 MCP
metaDescription: "把运行中的 NocoBase 3 应用安全开放给 Claude Code、Cursor、Codex、OpenCode 与 CI 脚本：对比应用 CLI 与 MCP Server，掌握 MCP 开关、只读模式与模块管控，以及应用 CLI 安装、动态命令发现和权限边界。"
---

除了在浏览器里使用内置的[业务 Agent](business-agents.md)，团队还可以把运行中的 NocoBase 3 应用直接接入本机 AI 工具（Claude Code、Cursor、Codex、OpenCode 等）或自动化脚本。应用提供两种互补通道：**MCP Server**（零安装快速接入）和 **应用 CLI**（终端批处理、带文件传输与自带业务 Skill），两者均严格执行当前账号的[角色与权限](roles-and-permissions.md)与行级数据规则，标记为仅限人工确认（`humanOnly`）或禁止外部调用的敏感接口不会暴露。

- **MCP 后台管理**：**系统设置 › AI › MCP**（`/main/settings/mcp`）
- **成员接入入口**：点击右上角头像，在账号菜单中选择 **在 MCP 客户端中使用** 或 **在 agent 中使用 `<应用名>`**

## 应用 CLI 与 MCP 怎么选

| 对比维度 | MCP Server（`在 MCP 客户端中使用`） | 应用 CLI（`在 agent 中使用 <应用名>`） |
| --- | --- | --- |
| **本地安装** | **零安装**，在客户端填端点 URL 与 API 密钥即可 | 需在本机安装专属 CLI（Node.js 24+，支持 macOS / Linux / Windows WSL） |
| **认证方式** | **仅支持 API 密钥**（`X-API-Key` 或 `Bearer`） | 浏览器设备登录（存系统钥匙串）、API 密钥或 Agent 运行令牌 |
| **能力与边界** | 纯 JSON 读写（不含文件上传/下载），单页上限 50 条、响应截断 `64 KiB` | 支持文件上传下载、`--json` 结构化输出、`--dry-run`、幂等键、自带应用 Skill 与自更新 |
| **管理员管控** | 全局开关（默认关闭）、**全局只读模式**、按模块屏蔽 + 角色与密钥双重「使用 MCP」权限 | 角色业务权限「使用应用 CLI」+ 接口级 `cliRoute` / `humanOnly` |
| **更适合场景** | 快速在 Cursor / Claude Code / Codex 里查数或轻度办理业务 | 终端批处理、CI 自动化、本机编码 Agent 深度操作以及含附件的业务流程 |

> [!TIP] 分清应用 CLI 与项目开发 CLI
> `pnpm nocobase` 是源码目录下的**项目开发 CLI**（用于 `dev`、`build`、数据库迁移、配置检查）；而 `<bin>`（默认 `nocobase-app`，随项目名自动定制避免多应用冲突）是分发给成员和外部 Agent 通过 HTTP API 操作**运行中应用**的专属工具。

## 启用并管控 MCP 访问

在 **系统设置 › AI › MCP** 中，管理员可以集中控制 MCP 开关、只读保护和开放模块范围：

![系统设置 › AI › MCP 访问配置页，标注总开关与只读模式、Streamable HTTP 端点与接入指引以及按模块开放与动作核对](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp-zh.webp)

1. **总开关与只读模式**：MCP 默认关闭（关闭时 `/main/api/mcp` 返回 `404`），建议先勾好允许的模块再打开总开关；开启 **仅允许只读操作** 后，所有写动作自动屏蔽，适合初期试点或数据分析接入。
2. **Streamable HTTP 端点与接入指引**：端点通过三个内置元工具（`list_modules`、`list_actions`、`invoke_action`）动态暴露业务能力。点击 **接入指引**（或成员从右上角账号菜单进入）可复制端点地址，并直接获取 **Claude Code、Cursor、Codex、OpenCode** 配置片段与通用接入提示词。
3. **按模块开放与动作核对**：列表按业务模块与系统模块分组，采用屏蔽名单机制（新开发的业务模块默认开放，取消勾选即屏蔽）；点击任一模块旁的 **查看动作** 可逐条核对 `READ` / `WRITE` 标记。

*(若部署关闭了运行时配置库 `config.store.type: none`，页面转为只读，改为在 `config.yml` 的 `agents.mcp` 下配置并重启生效。)*

### MCP 双重认证护栏

- 浏览器会话和在线 Agent 运行令牌不能直接调用 `/main/api/mcp`，必须使用[API 密钥](api-keys.md)。
- 签发受限密钥时，**密钥所属角色与密钥自身作用域必须同时勾选「MCP 客户端 › 使用 MCP」**，并仅勾选实际需要的业务动作，避免交出全权密钥。

## 安装与使用应用 CLI

### 1. 授权与一键接入外部 Agent

1. 管理员在 **系统设置 › 角色与权限 › 业务操作** 中为目标角色勾选 **应用 CLI › 使用应用 CLI**（管理员默认拥有，其他角色默认关闭）。
2. 有权成员点击右上角头像 › **在 agent 中使用 `<应用名>`**，系统会签发一个 **30 分钟有效、最多下载 3 次** 的临时下载令牌（仅限真人浏览器签发）。
3. 复制 **发给 Agent 的提示词** 交给本机 Claude Code、Codex 或 Cursor，Agent 会自动检查 Node.js 24+、安装 `<bin>`、执行 `<bin> skills install` 同步随包业务 Skill、发起浏览器 `/device` 设备登录并验证 `whoami`。需要无界面 CI 脚本运行时，可切到 **手动安装** 改用环境变量传入最小权限 API 密钥：

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(生产构建 `pnpm build` 会自动打包通用版 CLI；本地 `pnpm dev` 首次尚未打包时，管理员在弹窗中会看到 `pnpm nocobase cli build --universal` 命令提示。)*

### 2. 动态命令发现、行级权限与日常用法

应用 CLI 不硬编码业务命令，而是实时向运行中的应用拉取当前身份可见的命令清单：

```bash
# 查看当前登录身份与已授权动作
nocobase-app whoami --json

# 发现当前账号可用的业务分组与命令帮助
nocobase-app --help
nocobase-app docs orders

# 查询业务数据（自动按当前账号的行级规则过滤，支持 --json 结构化输出）
nocobase-app orders list --json

# 切换多环境配置 / 应用发版后一键自更新 CLI 与随包 Skill
nocobase-app profile list
nocobase-app update
```

- **权限完全一致**：管理员与普通专员运行同一条 `list` 命令，返回的数据范围与浏览器页面完全一致；标记为仅限人工确认（`humanOnly`）或禁止外部调用的敏感动作不会出现在命令树中，直接请求接口也会被拒绝。
- **脚本安全选项**：支持 `--json` 统一信封格式和标准退出码（`0` 成功、`1` 运行错误、`2` 参数错误）；支持幂等键的写命令可用 `--operation-key <key>` 防重放，也可用 `--dry-run` 试运行。

## 用自然语言让 Coding Agent 扩展业务命令

新增业务模块后，直接告诉 Coding Agent 哪些业务操作应开放给外部 CLI/MCP、哪些必须留给人工确认：

```prompt
请把销售订单的查询、详情、新建和更新备注开放给应用 CLI 与 MCP 客户端使用，方便团队用终端或本机 AI 工具查单；
但「审批通过」「驳回」和「作废订单」必须限制为仅限人工在界面确认，绝不允许通过 CLI 或 MCP 调用。
```

## 相关文档

- 创建按动作最小授权的个人或系统密钥：[API 密钥](api-keys.md)
- 为角色开启「使用 MCP」与「使用应用 CLI」权限：[角色与权限](roles-and-permissions.md)
- 在应用内直接与 Chat / Coding Agent 协作：[业务 Agent](business-agents.md)
- 了解 `agents.mcp` 配置文件参数：[应用配置](../operations/configuration.md)
- 面向开发者的应用 CLI 定制参考：[开发 › 应用 CLI 客户端](../../core/developing-apps/cli-client.md)
