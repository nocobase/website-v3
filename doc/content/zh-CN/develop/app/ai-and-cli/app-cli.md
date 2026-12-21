---
title: 为应用提供 CLI 客户端
metaDescription: 使用 @nocobase/app-cli-client 为 NocoBase 3 应用提供独立品牌 CLI 客户端，基于 OpenAPI 与 cliRoute() 动态暴露业务命令，落实 scopedKeys 与 humanOnly 安全边界，打包 ai/skills/ 技能并支持账号菜单一键安装。
---

每个 NocoBase 3 应用都可以拥有专属品牌的独立 CLI（例如 `my-app`）。用户和外部编码 Agent（如 Claude Code、Codex、T3 Code 等）可以在本机登录应用并通过网络执行服务端业务操作，无需应用源码或数据库连接配置。

`@nocobase/app-cli-client` 负责登录、从 `GET /api/cli/manifest` 动态发现命令、统一 `--json` 输出与 HTTP 调用；全部业务逻辑、参数校验和权限控制仍在服务端执行。

## 什么时候需要独立应用 CLI

| 场景 | 入口 |
| --- | --- |
| 在应用目录内执行维护或数据导出 | [编写应用命令与接入插件命令](commands.md)，如 `pnpm nocobase app statuses export` |
| 使用插件提供的本地维护或开发命令 | [编写应用命令与接入插件命令](commands.md)，如 `pnpm nocobase notice-cli preview` |
| 让用户、CI 脚本或编码 Agent 联网操作已运行应用 | 独立应用 CLI，如 `my-app orders list`、`my-app user options` |

独立 CLI 根据服务端的 OpenAPI 描述与命令清单动态生成命令。在 `cli/commands/` 下新增文件不会将其暴露为远程业务命令。

## 配置 CLI 品牌与服务端前提

### 以 `package.json` 为单一配置源

在 `package.json` 的 `nocobase.cli` 中配置客户端品牌，并在 `devDependencies` 中添加兼容版本的 `@nocobase/app-cli-client`：

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "displayName": "My App",
      "auth": {
        "clientId": "nocobase-cli"
      }
    }
  }
}
```

`package.json -> nocobase.cli` 是 CLI 品牌的单一配置源（包含 `bin`、`displayName`、`stateDir`、`homeEnv`、`envPrefix`、`auth.clientId` 和 `skills`）：

- `server/config/auth.ts` 读取 `auth.clientId`，用于浏览器设备授权登录与 `/device` 确认页。
- `server/config/agents.ts` 读取 `bin`，使 Agents 插件以统一名称提供和展示应用 CLI。
- `create-app` 会根据项目名称派生不冲突的命令名与内置技能目录（`ai/skills/<bin>-cli/SKILL.md`），让多个 NocoBase 应用的 CLI 能在同一台电脑共存。切勿占用保留名称 `nocobase` 或 `nocobase-runner`。

完整字段见 [CLI 配置说明](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-cli/README.md#the-applications-own-cli-cli-build-and-cli-link)、[默认模板认证配置](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/server/config/auth.ts)和 [Agents 的 CLI 身份集成](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/plugins/app-plugin-agents/server/cli/surface.ts)。

### 服务端所需接入

除 `nocobase.cli` 外，服务端需要具备以下能力：

- **OpenAPI 路由声明**：手写 `/api` 路由使用 `describeRoute()` 和 `apiValidator()`，服务端才能生成 `/api/cli/manifest`。
- **调用身份识别**：`@nocobase/app-plugin-agents` 配合认证、用户与权限插件，将登录用户与 Agent 运行身份接入 CLI 服务。
- **浏览器设备登录与 API Key**：默认模板已开启 device authorization、bearer session、`/device` 确认页以及 API Key 插件。

## 使用 `cliRoute()` 从 OpenAPI 动态暴露业务命令

服务端会在 `GET <APP_BASE_PATH>/api/cli/manifest` 上将所有已声明的 OpenAPI 操作（Repository 数据接口与显式排除路由除外）自动发布为 CLI 命令，并按当前调用者身份和可执行操作过滤。

默认命令名自动根据 tag、路径与 HTTP 方法推导：

- `GET /api/orders` → `orders list`
- `GET /api/orders/{orderId}` → `orders get`
- `POST /api/orders` → `orders create`
- `PATCH /api/orders/{orderId}` → `orders update`
- `DELETE /api/orders/{orderId}` → `orders delete`
- `POST /api/orders/{orderId}/cancel` → `orders cancel`

如需自定义命令名、参数选项、文件输入、二次确认或前置业务权限，可将 `@nocobase/app-server/router` 的 `cliRoute()` 展开到 `describeRoute()` 中：

```ts
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

describeRoute({
  tags: ['Orders'],
  summary: 'Cancel an order',
  operationId: 'cancelOrder',
  ...cliRoute({
    command: 'order cancel',
    flags: {
      orderId: { name: 'order' },
      reason: { contentFile: true },
    },
    confirm: 'Cancel the order?',
    action: 'orders/cancel',
  }),
  responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
});
```

`cliRoute()` 支持的核心能力如下：

- **`command` 与 `args`**：覆盖命令名与位置参数（默认以路径参数为位置参数）。若同一 tag 下有路由自定义了首词（例如 `user list`），该 tag 下其他会产生不同首词的路由也应统一命名（例如 `user get`）或使用 `cliRoute(false)` 排除；`pnpm nocobase openapi check` 会检查分组一致性。
- **`flags`**：重命名选项（`name`）、设置短参数（`alias`）、从文件读取内容（`contentFile`，JSON 字段会自动按 JSON 解析）、通过 `--from-env` 安全读取凭据（`fromEnv: '<字段名>'`）、从 CI 环境变量或 JSON 事件文件读取默认值（`env`）、交互提问（`prompt`）或隐藏选项。
- **文件上传与输出控制**：`bodyFile` 允许用 JSON 文件作为请求体；`uploads`、`ticketUpload` 和 `changedFiles` 支持文件上传与增量同步；`columns` 指定列表表格列；`confirm` 在变更前确认；`examples` 提供命令示例。
- **身份与权限过滤**：`identities` 限制为 `'person'` 或 `'run'`；`action`、`requiresAll` 和 `requiresAny` 控制清单可见性与 Agent 默认策略。
- **排除路由**：使用 `cliRoute(false)` 将单个路由移出 CLI（不关闭其 HTTP 接口）；使用 `cliToken` 的 `exclude({ tags, paths, operationIds })` 批量排除整组路由。

详见[HTTP 路由与接口](../server/routes-and-apis.md)、[用户插件路由](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/plugins/app-plugin-users/server/routes/index.ts)与 [CLI 路由契约](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/router/cli/types.ts)。

## 安全边界：`scopedKeys` 与 `humanOnly`

命令清单过滤只用于命令发现，**绝不替代服务端接口授权**。每个暴露给 CLI 的接口仍独立执行凭证和权限边界：

- **`scopedKeys`**：只有声明了 `auth.required({ scopedKeys: true })` 的接口才会接受作用域 API Key 或内置 Agent 的 `runToken`。高敏感管理接口应保持拒绝作用域密钥。
- **`humanOnly`**：声明了多语言 `humanOnly` 原因的操作（如创建账号、分配角色、修改凭证）会拒绝所有 API Key（包括“与我相同”密钥）和内置 Agent，仅允许实时人工登录会话调用。
- **Agent 读写分离**：未在 `describeRoute().security` 中声明 `{ runToken: [] }` 的接口，会在凭证准入阶段直接对 Agent 运行令牌返回 `403 CREDENTIAL_NOT_ACCEPTED`。
- **行级与字段级策略**：CLI 发起的每次调用均按当前登录用户的真实业务权限与 `RepositoryPolicy` 执行，与浏览器页面一致。

详见[认证、权限与行级数据范围](../server/auth-permissions-and-data-scopes.md)。

## 在 `ai/skills/` 中随 CLI 分发内置技能

新建应用会在 `ai/skills/<bin>-cli/SKILL.md` 下生成内置技能文件（默认模板为 `ai/skills/nocobase-app-cli/SKILL.md`）。用户或编码 Agent 安装 CLI 后，运行 `<bin> skills install` 即可将该技能直接安装到其 Agent 工作区。

建议在 `ai/skills/<bin>-cli/SKILL.md` 中补充应用的常用业务流程、领域术语和安全变更约定，引导外部编码 Agent：

1. 执行业务命令前先运行 `<bin> whoami --json` 检查当前登录配置（无头环境或 CI 使用 `<ENV_PREFIX>_SERVER` 与 `<ENV_PREFIX>_API_KEY`）。
2. 通过 `<bin> --help` 和 `<bin> docs <command>` 动态发现真实命令与参数，而不是猜测接口。
3. 传递 `--json` 解析标准 `cli-envelope`（`schemaVersion`、`ok`、`result`、`error`、`warnings`），并严格遵守权限拒绝和确认提示。

## 账号菜单一键安装与构建分发

### 账号菜单入口（Use `<App>` in agent）

拥有 `agents.cli/use` 权限的已登录用户（管理员默认具备，可在 **角色与权限** 中分配给任意角色）会在右上角账号菜单中看到 **Use `<App>` in agent** 入口。打开后会自动签发短时下载令牌，并提供：

- 一键复制的编码 Agent 提示词，指导外部 Agent 自动完成下载、安装、登录和 `<bin> skills install`。
- 面向 macOS、Linux、Windows WSL 的手动安装步骤、浏览器设备登录、API Key 环境变量及技能安装命令。

### 本地联调与自动打包分发

在本地开发（`pnpm dev`）期间，将客户端链接到 `node_modules/.bin` 并连接运行中的服务端验证：

```bash
pnpm nocobase cli link
pnpm exec my-app --help
pnpm exec my-app login --server https://your-app.example.com
pnpm exec my-app whoami --json
pnpm exec my-app docs
pnpm exec my-app user options --help
pnpm exec my-app user options --json
```

多环境切换使用 `--profile`；自动化脚本或 CI 可直接使用 `<ENV_PREFIX>_SERVER` 与 `<ENV_PREFIX>_API_KEY`。

只要 `cli/plugins.ts` 注册了 `@nocobase/app-plugin-agents`，执行 `pnpm build` 时插件的 `afterServerBuild` 钩子会自动将通用 CLI 压缩包（`<bin>-v<version>-universal.tar.gz`，需 Node.js 24+）打包进 `dist/runners`。当 CI 单独构建各平台独立运行时包时，可设置 `NOCOBASE_SKIP_CLI_BUILD=1` 跳过该步骤。

如需在本地或 CI 中显式构建客户端归档：

```bash
pnpm nocobase cli build --help
pnpm nocobase cli build --universal --json
```

默认输出到 `storage/runners/dist/`。运行时若未显式配置 `agents.dist.dir`，服务端会优先读取 `storage/runners/dist`（如 CI 挂载的平台包或本地构建包），再回落到内置的 `dist/runners`。交付前请将归档解压到独立目录，实际运行 `bin/my-app --help`、`login`、`whoami` 和一条授权业务命令验证端到端连通性。

## 排查常见问题

| 现象 | 检查项 |
| --- | --- |
| `pnpm exec` 找不到命令 | `nocobase.cli.bin`、`@nocobase/app-cli-client` 安装状态以及 `pnpm nocobase cli link` 是否成功 |
| 浏览器设备登录失败 | 服务端地址（含部署基础路径）、`app.publicOrigin`、设备授权配置、`auth.clientId` 与 `/device` 页面 |
| 登录后无法获取命令清单 | `/api/cli/manifest`、`@nocobase/app-plugin-agents` 注册及调用身份集成 |
| 某个业务命令未出现 | 服务端版本、`describeRoute()` 声明、`cliRoute(false)` 或 `cliToken.exclude()`，以及 `action` 与 `identities` 过滤 |
| 命令存在但返回 `403` | 账号操作权限、行级数据范围、`scopedKeys`、`humanOnly` 或 Agent 缺少 `runToken` 声明 |
| 账号菜单不显示一键安装入口 | 用户缺少 `agents.cli/use` 权限，或 `storage/runners/dist` 与 `dist/runners` 中均无客户端归档 |

本地与远程 CLI 的完整参考见[命令行参考](../../reference/cli.md)。
