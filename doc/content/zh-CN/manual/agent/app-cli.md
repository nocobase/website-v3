---
title: 应用 CLI
metaDescription: 了解 NocoBase 3 应用 CLI（如 nocobase-app）与 pnpm nocobase 的区别，掌握从账号菜单一键接入外部 Agent、动态命令发现、内置 Skill 安装及权限安全边界。
---

应用 CLI 是随每个 NocoBase 3 应用一起分发的专属命令行工具（默认命令名为 `nocobase-app`，创建应用时可按应用名自动定制）。它让团队成员和外部编码 Agent（Claude Code、Codex、T3 Code、Antigravity CLI 等）在终端里直接通过 HTTP API 操作运行中的应用，同时完整复用应用内置的账号、角色与行级数据权限；三层 Agent 的整体分工见[概览](overview.md)。

## 应用 CLI 与 `pnpm nocobase` 的区别

在 NocoBase 3 里有两套用途完全不同的 CLI：

| 维度 | `pnpm nocobase`（项目开发 CLI） | `<bin>` 应用 CLI（如 `nocobase-app`） |
| --- | --- | --- |
| **运行位置** | 应用源码目录或发布产物目录内 | 任意电脑的终端、外部 Agent 或 CI/脚本环境 |
| **操作对象** | 本地代码、配置文件、插件、数据库迁移与构建 | **运行中的应用**（经 HTTP API 访问） |
| **典型用途** | `dev`、`build`、数据库迁移、权限检查、打包应用 CLI | 查询与更新业务数据、查看运行状态、供外部 Agent 与脚本调用 |
| **身份与权限** | 本机文件系统与数据库连接权限 | 当前登录账号的浏览器会话、API 密钥或在线 Agent 运行令牌，受角色与行级规则约束 |

应用 CLI 的品牌信息集中在项目根目录 `package.json` 的 `nocobase.cli` 字段（单一真源），包括命令名 `bin`、展示名 `displayName`、环境变量前缀 `envPrefix`、设备登录 `auth.clientId` 以及随包分发的 `skills` 目录。使用 `create-app` 创建项目时，脚手架会根据项目名称自动生成不冲突的命令名与 Skill 名称，方便同一台电脑同时接入多个 NocoBase 应用。

## 从应用接入外部 Agent（推荐）

业务成员或开发者不需要 clone 应用源码，只需直接从运行中的应用获取专属 CLI、内置 Skill 与登录引导，即可让本机的 Claude Code、Codex 或 T3 Code 以自己的真实权限操作应用。

### 1. 为角色开启 CLI 使用权限

在 **系统设置 › 角色与权限 › 业务操作** 中，管理员可以通过 **`Application CLI` › `Use application CLI`**（权限 ID：`agents.cli/use`）控制哪些角色可以从界面获取并安装应用 CLI：

- **系统管理员**默认拥有该权限；
- 其他业务角色（例如下图的 `Support agent`）默认关闭，管理员按需勾选保存后即可开放；
- 即使开启了 CLI 使用权限，该角色在 CLI 中的业务操作与数据范围仍与界面完全一致（例如下图中 `Support agent` 仍受 `Own assigned tickets` 行级范围约束，且无法关闭工单）。

![在系统设置 › 角色与权限 › 业务操作中为 Support agent 角色开启 Application CLI 的 Use application CLI 权限，同时保留支持工单的 Own assigned tickets 行级范围与敏感操作限制](/assets/manual/agent/app-cli-permission.png)

### 2. 从账号菜单打开安装向导

拥有权限的成员登录后，点击右上角头像打开账号菜单，即可看到 **`Use <App> in agent`**（中文界面为「在 agent 中使用 `<App>`」）入口：

![点击右上角头像打开账号菜单，选择 Use NocoBase in agent 进入专属应用 CLI 安装与接入向导](/assets/manual/agent/app-cli-menu.png)

> [!TIP] 开发环境提示
> 执行 `pnpm build` 时，应用会自动将通用版 CLI（含内置 Skill）打包到 `dist/runners/` 目录供在线分发（如需跳过可设置 `NOCOBASE_SKIP_CLI_BUILD=1`）。在本地 `pnpm dev` 首次尚未打包时，管理员打开该弹窗会直接看到可复制的 `pnpm nocobase cli build --universal` 与 `pnpm nocobase cli link` 命令。

### 3. 发给外部 Agent 一键安装与登录（推荐）

打开弹窗后，系统会自动签发一个短期下载令牌（有效期 **30 分钟**，最多下载 **3 次**，可随时点击 **Regenerate token** 重新生成）。默认停留在 **Prompt for agent** 标签页，直接复制提示词发给 Claude Code、Codex 或 T3 Code 即可：

![Use NocoBase in agent 弹窗的 Prompt for agent 标签页，展示 Node.js 24+ 要求、30 分钟临时下载令牌提示与可直接粘贴给外部编码 Agent 的五步接入提示词](/assets/manual/agent/app-cli-dialog-agent.png)

外部 Agent 收到这段提示词后会自动完成五步接入：

1. 检查本机已安装 **Node.js 24 或更高版本**（Windows 环境在 WSL 中执行）；
2. 使用临时下载令牌拉取安装脚本并安装 `<bin>`（提示词会明确要求 Agent 将令牌视为密钥，不在回复中复述）；
3. 执行 `<bin> skills install` 安装随 CLI 打包的应用 Skill；
4. 执行 `<bin> login --server <应用地址>` 并将浏览器验证链接与设备码交回给你在浏览器中点击确认；
5. 执行 `<bin> whoami` 与 `<bin> --help` 确认已连通并列出当前账号可用命令。

### 4. 手动安装、登录与 CI 认证

如果希望自己在终端完成安装，或将应用 CLI 接入无界面的 CI/自动化脚本，可以切换到 **Manual setup** 标签页（支持切换 **macOS / Linux** 与 **Windows (WSL)** 命令）：

![Use NocoBase in agent 弹窗的 Manual setup 标签页，按步骤展示安装 CLI、浏览器设备登录与 CI API 密钥环境变量、安装内置 Skills 及连通性验证命令](/assets/manual/agent/app-cli-dialog-manual.png)

两种认证方式按场景选用：

- **交互式浏览器设备登录（本机终端 / 外部 Agent 推荐）**：运行 `nocobase-app login --server <应用地址>`，在浏览器 `/device` 页面确认设备码即可完成登录。会话令牌默认写入系统钥匙串（macOS Keychain / Linux secret-service / Windows Credential Manager），无钥匙串环境回退为权限 `0600` 的本地配置文件；可用 `--profile <名称>` 同时登录并切换多个环境。
- **API 密钥环境变量（无头服务器 / CI 脚本推荐）**：在**个人设置**或 **系统设置 › API 密钥** 中创建按动作最小授权的 API 密钥，通过环境变量传入：

  ```bash
  export NOCOBASE_APP_SERVER=https://your-app.example.com
  export NOCOBASE_APP_API_KEY=<your-api-key>
  nocobase-app whoami
  ```

- **安装与检查内置 Skill**：运行 `nocobase-app skills install` 会把随包分发的 Skill（默认 `nocobase-app-cli`）离线同步到 `~/.claude/skills/` 与 `~/.agents/skills/`（无需联网或先登录），让外部 Agent 自动掌握如何检查会话、发现命令并遵守安全护栏；运行 `nocobase-app skills status` 可随时检查同步状态。

## 动态命令发现与日常使用（以支持工单为例）

应用 CLI 不会把业务命令硬编码在客户端里。登录或配置密钥后，客户端会向运行中的应用请求 `GET /api/cli/manifest`，服务端会按**调用者的实际身份与角色权限**动态返回可见命令列表。

### 1. 检查身份并发现可用命令

```bash
# 查看当前登录身份、已授权动作与缺失权限的命令
nocobase-app whoami --json

# 查看内置命令与从服务端动态发现的业务命令
nocobase-app --help

# 查看某个业务分组与单条命令的完整参数、输出列和权限说明
nocobase-app docs support-tickets
nocobase-app docs support-tickets list
```

以客户支持工单模块为例，`nocobase-app docs support-tickets` 只会列出允许通过 CLI 调用的四个业务命令，标记为人工专属的关单操作不会出现在命令树里：

```text
nocobase-app support-tickets create            Create a support ticket
nocobase-app support-tickets get               Get a support ticket
nocobase-app support-tickets list              List support tickets
nocobase-app support-tickets update            Update support ticket triage notes or status
```

### 2. 同一命令在不同角色下的行级数据范围

在支持工单场景中，管理员可以查看全队工单，而客服专员 `Maya Lin`（`support-agent`）只被授权查看分配给自己的工单（`Own assigned tickets`）：

```bash
# 以管理员身份执行：返回全队 5 条工单
nocobase-app support-tickets list
```

```text
TICKETNO      SUBJECT                                           CUSTOMERNAME         PRIORITY  STATUS       ASSIGNEENAME
TK-2026-0005  Custom role cannot preview uploaded invoice PDFs  Contoso Retail       high      resolved     Maya Lin
TK-2026-0004  Bulk import job exceeds memory limit on 50k rows  Stark Manufacturing  urgent    in_progress  Liam Park
TK-2026-0003  CSV export truncates Japanese customer names      Globex Logistics     medium    open         Liam Park
TK-2026-0002  SSO SAML login redirects to blank callback page   Northwind Health     high      in_progress  Maya Lin
TK-2026-0001  Webhook delivery retries stall after 502 timeout  Acme Corp            urgent    open         Maya Lin
```

```bash
# 切换为客服专员 Maya Lin 登录后执行同一条命令：只返回她本人负责的 3 条工单
nocobase-app support-tickets list
```

```text
TICKETNO      SUBJECT                                           CUSTOMERNAME      PRIORITY  STATUS       ASSIGNEENAME
TK-2026-0005  Custom role cannot preview uploaded invoice PDFs  Contoso Retail    high      resolved     Maya Lin
TK-2026-0002  SSO SAML login redirects to blank callback page   Northwind Health  high      in_progress  Maya Lin
TK-2026-0001  Webhook delivery retries stall after 502 timeout  Acme Corp         urgent    open         Maya Lin
```

### 3. 结构化 `--json` 输出、安全写入与自更新

给脚本或外部 Agent 调用时，加上 `--json` 会返回统一格式的 `cli-envelope` 文档（包含 `schemaVersion`、`ok`、`command`、`status`、`result` / `error`、`warnings`），并配合标准退出码（`0` 成功、`1` 运行或服务端错误、`2` 参数用法错误）：

```bash
nocobase-app support-tickets get TK-2026-0001 --json
```

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "support-tickets get",
  "status": "success",
  "result": {
    "data": {
      "ticketNo": "TK-2026-0001",
      "subject": "Webhook delivery retries stall after 502 timeout",
      "customerName": "Acme Corp",
      "priority": "urgent",
      "status": "open",
      "assigneeName": "Maya Lin"
    }
  },
  "warnings": []
}
```

日常使用中还有几个高频辅助能力：

- **幂等写入与试运行**：声明支持幂等的写命令支持 `--operation-key <key>` 防重放，以及 `--dry-run` 试运行；需要二次确认的命令在脚本中可按需加 `-y / --yes`。
- **多环境配置管理**：通过 `nocobase-app profile list`、`nocobase-app profile use <name>` 或全局参数 `--profile <name>` 在开发、测试与生产环境间切换。
- **一键自更新**：应用发布新版本后，本机只需执行 `nocobase-app update` 即可从当前登录的服务端拉取新版 CLI 并自动同步随包更新的内置 Skill。

## 让本地 Agent 扩展业务命令与定制 Skill

当你用本地 Agent 新增了业务模块后，只需明确告诉它哪些接口应暴露为 CLI 命令、哪些敏感动作应排除在外，并把团队业务约定写进随包分发的 Skill：

### 1. 把业务接口暴露为应用 CLI 命令

```prompt
请为客户支持工单的列表、详情、新建和更新排查记录接口补充 cliRoute 元数据，注册为 support-tickets list/get/create/update 命令并设置表格默认展示列；将关闭工单接口保持为 humanOnly 并显式标记 cliRoute(false)，确保永远不会出现在应用 CLI 中。
```

### 2. 定制随包分发的内置 CLI Skill

项目里的 `ai/skills/<bin>-cli/SKILL.md` 会随着应用 CLI 一并打包，在成员执行 `<bin> skills install` 或 `<bin> update` 时自动同步到外部 Agent。你可以让本地 Agent 把核心业务约定写进这份 Skill：

```prompt
更新 ai/skills/nocobase-app-cli/SKILL.md 的 Application-specific workflows 章节，补充客户支持工单的常用 CLI 命令（list、get、update）以及“严禁尝试通过 CLI 或直接请求接口关闭工单，关单必须由主管在页面人工确认”的业务规范，然后运行 pnpm nocobase cli build --universal 重新打包应用 CLI。
```

## 权限与安全边界

- **与界面和在线 Agent 共享同一套权限模型**：所有业务命令都走应用标准认证与授权中间件，不绕过角色权限、行级数据规则或字段校验。
- **`humanOnly` 与 `cliRoute(false)` 双重护栏**：标记为仅限人工确认或明确禁止 CLI 暴露的接口不会出现在 `/api/cli/manifest` 中，直接调用接口也会被服务端拒绝。
- **下载令牌短时限且仅限真人会话签发**：弹窗内的 CLI 下载令牌 30 分钟过期、最多下载 3 次；API 密钥和在线 Agent 运行令牌无法签发下载令牌，也无法越权下载安装包。
- **凭据按运行身份隔离**：本机交互会话默认存入系统钥匙串；CI 与外部集成使用按动作最小授权的 API 密钥；在线 Coding Agent 运行时使用由运行环境注入、任务结束即销毁的临时运行令牌。

## 下一步

- 解剖客户支持工单，看清 Agent 只写业务逻辑、其余全部复用底座的分工全景：[让 Agent 复用底座能力](built-in-capabilities.md)
- 了解如何在应用内与在线 Agent 协同处理日常业务：[在线 Agent](online-agent.md)
- 回到源码层继续扩展业务表、页面与接口：[用本地 Agent 搭建应用](local-agent.md)
- 配置角色动作与行级数据范围：[角色与权限](../foundation/roles-and-permissions.md)
- 为 CI 或自动化脚本签发最小权限密钥：[API 密钥](../foundation/api-keys.md)
