---
title: 应用专属 CLI
metaDescription: "基于 OpenAPI、cliRoute() 与 @nocobase/app-cli-client 构建 NocoBase 3 应用专属品牌 CLI，掌握外部 CLI 访问的运行时开关、只读与模块管控、跨平台打包分发及本地联调排错。"
---

每个 NocoBase 3 应用都可以发布一个带有自有品牌名的独立 CLI 客户端（例如 `my-app`），让成员和外部 Coding Agent（如 Claude Code、Codex、T3 Code）在本机登录后通过 HTTP 执行服务端业务操作，无需接触源码或数据库连接。

与面向本地应用目录的 `pnpm nocobase app ...` 不同（见 [编写应用命令](app-commands.md)），应用专属 CLI 由服务端 OpenAPI 清单动态派生命令，全部业务逻辑、入参校验、行级权限与纵深访问控制均在服务端执行。面向管理员的界面操作说明另见 [CLI 与 MCP](../../../manual/foundation/cli-and-mcp.md)。

## 架构与命令派生原理

服务端由 `@nocobase/app-server/router` 内置的 `CliService`（`cliToken`）与客户端 `@nocobase/app-cli-client` 配合工作：客户端本身只固化通用认证和本地工具命令，所有业务命令在连接服务器时实时派生。

### 从 OpenAPI 到 /api/cli/manifest 与 llms.txt

服务端自动扫描所有通过 `describeRoute()` 注册的路由并暴露两个发现端点：

- **`GET /api/cli/manifest`**：输出版本 4（`CLI_MANIFEST_VERSION = 4`）的命令清单，支持 `ETag` 与 `304 Not Modified`。清单包含当前调用者身份（`identity`）、当前允许执行的业务命令列表（`commands`），以及因身份或权限被扣留的条目说明（`withheld`，按 `identity` 或 `action` 分类）。
- **`GET /api/cli/llms.txt`**：面向外部 Coding Agent 生成紧凑的 Markdown 命令参考，展示命令语法、参数与提示说明，可通过 `cli.describe()` 补充应用级使用说明。

`@nocobase/app-cli-client` 在客户端内置以下基础子命令，其余业务子命令完全来自清单动态挂载：

| 内置子命令 | 作用 |
| --- | --- |
| `login` / `logout` / `whoami` | 发起设备授权登录、登出当前会话、查询登录用户与服务器信息 |
| `profile` | 管理多套服务器环境与默认配置 |
| `docs` | 拉取命令帮助与服务端 `llms.txt` 参考 |
| `skills` | 安装与更新应用随 CLI 分发的 Agent Skills |
| `completion` / `logs` / `acp` | 生成 Shell 补全、查看本地日志、提供 ACP 协议接入 |
| `update` | 检查并在线更新 CLI 版本，或自动同步管理员重命名后的新命令名 |

### 使用 cliRoute 定制参数、readBinding 与幂等键

在服务端路由的 `describeRoute()` 中展开 `...cliRoute(options)` 可以精确控制命令映射；传入 `...cliRoute(false)` 可显式将该路由隐藏出 CLI 清单。常用配置项如下：

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({
    tags: ['Orders'],
    operationId: 'approveOrder',
    summary: 'Approve or return a sales order',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({
      command: 'orders approve',
      action: 'orders/approve',
      args: [{ name: 'id', from: 'path', param: 'id', description: 'Order ID' }],
      flags: {
        decision: { name: 'decision', alias: 'd', description: 'approved or draft' },
      },
      confirm: 'Approve this sales order?',
      examples: ['orders approve ord_123 --decision approved'],
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('json', ApproveBody),
  handler,
);
```

除基础 `command`、`args`、`flags`（支持 `alias`、`contentFile`、`contentFileNonEmpty`、`prompt`、`fromEnv`、`env`、`hidden`）、`columns`、`confirm`、`identities`、`examples`、`action`、`requiresAll`、`requiresAny` 与 `hidden` 外，还支持三类高阶协议能力：

- **文件与分片上传**：通过 `bodyFile`、`uploads`、`ticketUpload` 与 `changedFiles` 声明文件读取或受控上传流程。
- **`readBinding`（自动读后写）**：对带有乐观锁版本号或 `ETag` 约束的写接口，配置 `readBinding` 后 CLI 会先自动请求对应的读取端点提取当前版本再提交变更，避免人工复制版本号。
- **幂等键自动派生（`x-idempotency: true`）**：当非只读路由在必填请求头 Schema 中标记 `x-idempotency: true` 时，`CliService` 会自动为该命令派生 `--operation-key` 标志（50 字符的 `timestamp.UUID` 格式）。注意该标记禁止用于 `GET` / `HEAD` / `OPTIONS` 方法，也不可与包含多次往返的 `readBinding`、`uploads`、`ticketUpload` 或 `changedFiles` 组合使用。

详见 [HTTP 路由与接口](../server/routes.md) 与 [认证](../server/authentication.md)。

## 开启与管控外部 CLI 访问

外部 CLI 访问由 `@nocobase/app-plugin-agents` 提供运行时治理能力，所有管控开关均为动态生效配置（`apply: 'live'`、`liveMode: 'read-on-use'`），修改后无需重启服务端。

### 系统设置中的开关、只读模式与模块排除

> **默认关闭**：`agents.cli.enabled` 的默认值为 `false`。新部署或刚启动的应用在管理员显式开启之前，客户端无法拉取命令清单、无法下载安装脚本，普通成员也不会在账号菜单看到 CLI 安装入口。

管理员可在 **系统设置 › AI › CLI**（前端路径 `/settings/cli`，接口 `GET / PATCH /api/agents/cli/settings`，对应权限 `agents.cliAccess/read` 与高风险权限 `agents.cliAccess/manage`）中管理五项运行时配置：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | 是否允许外部 CLI 登录、下载与调用应用接口 |
| `agents.cli.readOnly` | `false` | 开启后仅允许只读操作，所有写命令在清单隐藏且直调接口被拦截 |
| `agents.cli.bin` | `''` | 在线自定义对外分发的 CLI 命令名，覆盖 `package.json` 中的打包默认值 |
| `agents.cli.displayName` | `''` | CLI 展示名称；留空时依次回退到在线 `client.app.title` 与打包期 `displayName` |
| `agents.cli.excludedModules` | `[]` | 按模块 ID（命令 ID 的首个词，例如 `users`、`orders`）成批关闭对应模块的 CLI 访问 |

### 在线重命名命令与纵深鉴权拒绝码

- **在线重命名校验**：配置 `agents.cli.bin` 时，名称必须满足 2 至 32 位小写字母、数字和连字符格式（`/^[a-z][a-z0-9-]{1,31}$/`），且不允许使用 37 个以上的系统保留命令名（如 `node`、`npm`、`pnpm`、`git`、`sh`、`bash`、`sudo`、`nocobase` 等）。启用 npm 包分发模式时，在线改名不可用，命令名由已发布的 npm 包决定。
- **双层纵深拦截**：外部 CLI 策略同时作用于发现端点（`/api/cli/manifest`、`/api/cli/llms.txt`）与所有直接发往 `/api/*` 的业务请求。只要请求携带设备登录会话 `Authorization: Bearer` 令牌或 `X-Nocobase-Client: cli` 请求头，就会经过 `createCliAccessMiddleware` 校验；托管 Runner 令牌、在线 Agent、浏览器 Cookie 会话、MCP 以及未标记为 CLI 的普通 API Key 不受该开关影响。

策略或权限不满足时，服务端返回标准 `403` 拒绝码：

| 拒绝码 | 触发原因 |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` 为 `false`，应用尚未开放外部 CLI 访问 |
| `CLI_FORBIDDEN` | 当前用户缺少敏感权限 `agents.cli/use` |
| `CLI_MODULE_CLOSED` | 目标命令所属模块被列入 `agents.cli.excludedModules` |
| `CLI_READ_ONLY` | 应用处于 `agents.cli.readOnly: true` 状态，拒绝写操作 |

详见 [授权](../server/authorization.md) 与 [API 密钥](../../../manual/foundation/api-keys.md)。

## 定制 CLI 品牌、打包与分发

开发阶段在根 `package.json` 声明 CLI 品牌信息，构建阶段由 `cli build` 或 `pnpm build` 产出可分发包，运行阶段由服务端提供安装脚本或 npm 引导。

### package.json 中的 nocobase.cli 品牌配置

在根 `package.json` 的 `nocobase.cli` 字段中维护客户端默认品牌元数据，并在 `devDependencies` 中声明 `@nocobase/app-cli-client`：

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "description": "Command line for My App",
      "stateDir": ".my-app",
      "homeEnv": "MY_APP_HOME",
      "envPrefix": "MY_APP",
      "keychainEnv": "MY_APP_KEYCHAIN",
      "keychainService": "my-app-cli",
      "runCredentialsFile": "credentials.json",
      "exampleServer": "https://app.example.com",
      "auth": {
        "clientId": "my-app-cli",
        "basePath": "/api/auth"
      },
      "manifestPath": "/api/cli/manifest",
      "skills": "ai/skills"
    }
  }
}
```

字段中 `bin`、`displayName`、`description` 定义默认命令与说明；`stateDir`、`homeEnv`、`envPrefix`、`keychainEnv`、`keychainService` 与 `runCredentialsFile` 隔离不同 NocoBase 应用的本机登录态与钥匙串；`skills` 指向随客户端一起打包的 `ai/skills/` 目录。

### 使用 cli build 构建跨平台包与 installScript 安装

- **自动构建**：在应用根执行 `pnpm build` 时，`@nocobase/app-plugin-agents/cli` 的 `afterServerBuild` 钩子会自动将通用 CLI 包构建到 `dist/runners/` 并写入 `dist/runners/runner-npm.json`。在不需要 CLI 分发产物的构建场景下，可设置 `NOCOBASE_SKIP_CLI_BUILD=1` 跳过该步骤。
- **手动构建与自定义目标**：运行 `pnpm nocobase cli build` 可按需生成通用包或带内置 Node 运行时的平台独立包：

```bash
# 生成依赖目标机 Node.js 24+ 的轻量通用包
pnpm nocobase cli build --universal

# 生成多平台独立包（默认目标：darwin-arm64,darwin-x64,linux-x64,linux-arm64；暂不支持原生 Windows，请使用 WSL）
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

`cli build` 还支持 `--host-node`、`--runner`、`--package <pkg>`、`--out`、`--channel`、`--version` 与 `--skip-build` 等选项。服务端分发时优先读取 `storage/runners/dist/`（方便运行期热替换产物），不存在时自动回退到构建产物 `dist/runners/`。

- **通过 `installScript` 一键安装**：服务端公开端点 `GET /api/agents/dist/installScript` 返回跨平台 Shell 安装脚本，默认将 CLI 解压到 `~/.local/share/<cli>`、软链到 `~/.local/bin/<bin>`，并写入记录品牌与来源的 `brand.json`。脚本支持 `--token`（短期下载凭证）、`--runner`、`--prefix`、`--bin-dir` 与 `--dry-run` 选项。当 `agents.cli.enabled` 为 `false` 时，除显式携带 `--runner` 的托管 Runner 安装外，该端点拒绝下载。

### 账号菜单入口与 npm 分发模式

- **账号菜单可见性**：前端通过 `offersCli()` 决定是否在用户菜单显示「在 Agent 中使用 CLI」入口——用户必须拥有 `agents.cli/use` 权限，且满足以下条件之一：外部 CLI 已启用（`enabled: true`）并且分发产物可用或用户可管理；或外部 CLI 尚未启用（`enabled: false`）但当前用户拥有 `agents.cliAccess/manage` 权限（便于管理员快速前往配置）。
- **npm 分发模式**：除了由服务端直接托管压缩包外，还可在配置项 `agents.dist.npm` 中指定精确版本的 npm 包名与版本号（需精确锁版本，安装流程通过 `accept=npm` 协商）。在该模式下，安装界面指引用户直接通过 npm 安装已发布包，同时禁用服务端在线 `agents.cli.bin` 改名。

## 本地联调、更新与常见问题排查

本地验证新接口在 CLI 中的表现可按以下顺序操作：

1. 在本地启动应用（`pnpm dev`），使用管理员账号进入 **系统设置 › AI › CLI** 开启外部 CLI 访问（`agents.cli.enabled = true`）。
2. 运行 `pnpm nocobase openapi check`，确保涉及 `{ runToken: [] }` 的路由全部声明了 `cliRoute({ action: '...' })`。
3. 确认分发包已构建（`pnpm nocobase cli build --universal` 或 `pnpm build`），然后从账号菜单复制安装命令在本机安装，或直接执行登录验证：

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

当管理员在后台修改了 `agents.cli.bin`（例如从 `my-app` 改为 `sales-cli`）或发布了新版 CLI 包时，已安装该工具的用户只需执行一次在线更新：

```bash
my-app update
```

`update` 会读取本地 `brand.json` 与服务器最新配置，自动安装新包、更新软链为新命令名，并完整保留当前登录凭据与 Profile，无需重新登录。

常见排错对照：

| 现象 | 原因与处理方式 |
| --- | --- |
| 请求 `/api/cli/manifest` 或命令执行返回 `403 CLI_DISABLED` | `agents.cli.enabled` 默认关闭，需在 **系统设置 › AI › CLI** 中开启 |
| 账号菜单看不到 CLI 入口 | 确认当前用户角色已授予 `agents.cli/use`，且管理员已开启 CLI 访问并存在 `dist/runners` 或 `storage/runners/dist` 产物 |
| 某条新路由没有出现在 `my-app --help` | 确认路由添加了 `describeRoute()` 且未标记 `cliRoute(false)`，检查当前用户是否拥有对应权限，并核对模块是否在 `excludedModules` 中或处于 `readOnly` 模式 |
| 执行 `pnpm nocobase openapi check` 报缺少 CLI action | 为声明了 `{ runToken: [] }` 的路由补充 `...cliRoute({ action: '<resource>/<action>' })` |
| Windows 本机无法直接构建或运行安装脚本 | 跨平台构建目标仅支持 macOS 与 Linux（`darwin-*`、`linux-*`），Windows 环境请在 WSL 中安装与使用 |

## 相关文档

- 在 `cli/commands/` 中编写面向运维与开发者的应用命令：[编写应用命令](app-commands.md)
- 在服务端路由中声明 `describeRoute`、`cliRoute` 与 `credentialRouteSecurity`：[路由](../server/routes.md)、[认证](../server/authentication.md)
- 在 `pnpm build` 中打包分发产物并校验跨平台构建目标：[构建](../build.md)
- 管理员启用应用 CLI、MCP 访问与终端连接的操作指南：[使用手册 › CLI 与 MCP](../../../manual/foundation/cli-and-mcp.md)
