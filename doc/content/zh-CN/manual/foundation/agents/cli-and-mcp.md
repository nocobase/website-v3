---
title: 应用 CLI 与 MCP
metaDescription: 对比 NocoBase 3 应用 CLI 与 MCP Server 的适用场景，掌握在「系统设置 › AI › MCP」开启和管控 MCP 访问、从账号菜单接入外部 MCP 客户端以及使用应用 CLI 的权限与方法。
---

除了在应用界面里和在线 Agent 对话，团队成员还可以把当前运行中的 NocoBase 应用直接接到自己本机的 AI 工具里（如 Claude Code、Cursor、Codex、OpenCode、T3 Code 等）。底座提供两种互补的接入通道：**应用 CLI（Use app CLI）** 和 **MCP Server（Use MCP）**。

## App CLI 与 MCP 怎么选

两种方式共享应用同一套业务命令目录，并且都严格遵守当前账号的[角色与权限](../roles-and-permissions.md)与行级数据规则，标记为 `cliRoute(false)` 或 `humanOnly` 的敏感接口在两边都绝不会暴露。按日常场景选用即可：

| 对比维度 | 应用 CLI（`Use <App> in agent`） | MCP Server（`Use in MCP client`） |
| --- | --- | --- |
| **安装门槛** | 需在本机安装 CLI（要求 Node.js 24+，支持 macOS / Linux / Windows WSL） | **零本地安装**，在 MCP 客户端粘贴端点 URL 与 API 密钥即可 |
| **认证方式** | 浏览器设备登录（存系统钥匙串）、API 密钥或运行令牌 | **仅支持 API 密钥**（`X-API-Key` 或 `Bearer`，不接受浏览器 Cookie） |
| **文件与高级能力** | 支持文件上传下载、`--dry-run`、幂等键、`--json`、自带应用 Skill 与自更新 | 仅支持纯 JSON 数据读写（不含文件上传/下载），单页最多 50 条、响应截断 64 KiB |
| **管理员管控粒度** | 角色业务权限 `使用应用 CLI`（`humanOnly`）+ 接口级 `cliRoute` / `humanOnly` | 全局开关（默认关闭）、全局**只读模式**、按模块屏蔽（黑名单）+ 角色与密钥双重 `使用 MCP` 权限 |
| **更适合谁** | 终端批处理、CI 脚本、本机编码 Agent 深度操作以及带附件的业务流程 | 不想装命令行工具、希望快速接入 Cursor / Claude Code / Codex 查数或轻度办理业务 |

## 启用并管理 MCP 访问

打开 **系统设置 › AI › MCP**（`/settings/mcp`），管理员可以集中开关并细粒度管控外部 MCP 访问：

![系统设置 › AI › MCP 访问配置页，展示启用开关、只读模式、Streamable HTTP 端点地址、三个内置元工具说明以及按业务和系统分类的模块开放列表](/assets/manual/foundation/agents/mcp-settings.webp)

### 开启开关、只读模式与模块开放范围

- **启用 MCP 访问（Enable MCP access）**：默认关闭（关闭期间 `/api/mcp` 直接返回 `404`）。建议先在下方勾选好允许开放的模块，再打开总开关保存；修改通过配置存储立即对所有应用实例生效。
- **仅允许只读操作（Read-only operations only）**：开启后只向外部客户端暴露查询类动作，所有新建、修改、删除等写操作都会自动划掉并被服务端拒绝，非常适合初期试点或数据分析接入。
- **模块开放范围（Module access）**：列表自动分为 **业务模块**（默认展开）与 **系统与管理模块**（默认折叠），支持搜索与整组全选/取消。底层采用**屏蔽名单**机制——勾选表示开放，取消勾选表示屏蔽（显示 `Blocked`），新开发的业务模块默认开放。点击任意模块右侧的 **查看动作（View actions）** 可以逐条核对开放的动作及 `READ` / `WRITE` 标记。

> [!NOTE] 配置存储关闭时的只读说明
> 如果部署关闭了数据库配置存储（`config.store.type: none`），页面会转为只读展示，此时需在 `config.yml` 的 `agents.mcp` 下配置 `enabled`、`readOnly` 与 `excludedModules` 并重启生效。

### 外部调用的认证与过滤规则

MCP 端点（`<应用地址>/api/mcp`）采用无状态 Streamable HTTP 协议，通过三个内置元工具向外部 AI 客户端动态暴露能力：`list_modules`（列出可用模块）、`list_actions`（查看动作与参数结构）和 `invoke_action`（执行动作）。每次调用都经过多层校验：

1. **必须用 API 密钥且通过双重权限检查**：浏览器会话和 Agent 运行令牌无法调用 `/api/mcp`。使用作用域受限的个人或系统[API 密钥](../api-keys.md)时，**密钥所属角色与密钥自身作用域必须同时勾选「MCP 客户端 › 使用 MCP」（`agents.mcpClient/use`）**，并且具备目标动作权限。
2. **后台配置权限与使用权限分离**：查看 `/settings/mcp` 需要 `MCP` 查看权限，修改开关与模块需要 `MCP` 管理权限（仅限真人登录，API 密钥无法修改）；外部客户端连接不需要这两项后台权限。
3. **自动过滤与安全护栏**：`cliRoute(false)`、`humanOnly`、文件上传/下载与仅限浏览器 Cookie 的接口都不会出现在 MCP 目录中；分页大小上限强制限制为 `50`，单次响应超过 `64 KiB` 自动截断，且响应中的敏感字段会自动脱敏。

## 在 MCP 客户端中使用

MCP 开启后，拥有 **使用 MCP** 权限的成员点击右上角头像打开账号菜单，即可看到 **在 MCP 客户端中使用（Use in MCP client）**（管理员也可在 `/settings/mcp` 直接点击 **接入指引** 打开同一弹窗）：

![在 MCP 客户端中使用弹窗，按三步展示 MCP 端点复制、API 密钥准备入口以及 Claude Code、Cursor、Codex、OpenCode 与通用提示词五种客户端配置](/assets/manual/foundation/agents/mcp-connect-dialog.webp)

按弹窗内的三步即可完成连接：

1. **复制 MCP 端点地址**：例如 `https://your-app.example.com/api/mcp`。
2. **准备最小权限 API 密钥**：点击 **管理 API 密钥** 前往个人密钥页创建一个作用域密钥，仅勾选 **使用 MCP** 和实际需要的业务动作，避免直接交出全权密钥。
3. **按客户端复制配置**：弹窗内置 **Claude Code**（命令行与 `.mcp.json`）、**Cursor**（`.cursor/mcp.json`）、**Codex**（命令行与 `config.toml`）、**OpenCode**（`opencode.json`）以及可直接粘贴给任意 AI 工具的 **通用提示词**（提示词会要求客户端把密钥留在环境变量里，不回显明文密钥）。

如果 MCP 尚未开启，普通成员看不到该账号菜单项；管理员打开时会看到 **立即开启 MCP 访问** 快捷按钮。

## 在外部 Agent 中使用应用 CLI

当需要终端批处理、上传下载附件或希望把随包自带的业务 Skill 同步给本机编码 Agent 时，推荐使用应用 CLI：

1. **授予角色权限**：管理员在 **系统设置 › 角色与权限 › 业务操作** 中为目标角色勾选 **应用 CLI › 使用应用 CLI**（`agents.cli/use`，仅限真人会话）。
2. **从账号菜单获取安装引导**：拥有权限的成员点击右上角头像，选择 **在 agent 中使用 `<应用名>`**（`Use <App> in agent`）。系统会自动签发一个 **30 分钟有效、最多下载 3 次** 的临时下载令牌。
3. **一键交给外部 Agent 或手动安装**：
   - **发给 Agent 的提示词（Prompt for agent）**：复制五步提示词发给 Claude Code、Codex 或 T3 Code，自动完成 Node.js 24+ 检查、安装 CLI、同步内置 Skill、发起浏览器设备登录并验证 `whoami`。
   - **手动安装（Manual setup）**：按 macOS / Linux 或 Windows（WSL）复制安装脚本，交互场景用浏览器设备登录（令牌存入系统钥匙串），无头 CI 场景改用环境变量传入 API 密钥。

> [!TIP] 开发环境未打包时的提示
> 执行生产构建 `pnpm build` 时会自动打包通用版应用 CLI；在本地 `pnpm dev` 首次尚未打包时，普通成员看不到该入口，管理员点开弹窗后会直接看到 `pnpm nocobase cli build --universal` 与 `pnpm nocobase cli link` 命令。

应用 CLI 的完整命令用法、行级权限实测、结构化 `--json` 输出以及如何用本地 Agent 自定义 `cliRoute` 与 CLI Skill，详见[使用 Agent › 应用 CLI](../../agent/app-cli.md)。

## 相关文档

- 应用 CLI 完整使用教程与业务命令扩展：[应用 CLI](../../agent/app-cli.md)
- 创建按动作最小授权的个人或系统密钥：[API 密钥](../api-keys.md)
- 为角色开启「使用 MCP」与「使用应用 CLI」权限：[角色与权限](../roles-and-permissions.md)
- 了解 `agents.mcp` 与 `agents.dist` 配置文件参数：[应用配置](../../operations/configuration.md)
- 面向源码开发者的应用 CLI 定制指南：[开发 › 应用 CLI 客户端](../../../core/developing-apps/cli-client.md)
