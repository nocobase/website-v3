---
title: 接入 MCP 服务
metaDescription: 通过 @nocobase/app-plugin-agents 在 /api/mcp 以无状态 Streamable HTTP 将 NocoBase 3 业务接口暴露为 MCP 工具，掌握 describeRoute、cliRoute、scopedKeys 与 humanOnly 控制边界、API Key 鉴权与外部客户端接入验证。
---

`@nocobase/app-plugin-agents` 在 `<APP_BASE_PATH>/api/mcp` 内置了一个无状态 Streamable HTTP MCP Server。它不会为每个接口单独注册一个工具，而是基于应用的 OpenAPI 文档与 CLI 命令目录，统一提供三个元工具（`list_modules`、`list_actions`、`invoke_action`）。每次工具调用都会携带调用者的 API Key 在应用内部作为普通 HTTP 请求派发，因此路由中间件、业务权限和行级数据规则与直接调用接口完全一致。

后台开关配置与用户接入引导见[应用 CLI 与 MCP](../../../manual/foundation/agents/cli-and-mcp.md)。若需要终端脚本自动化、文件上传下载或向本地编码 Agent 分发应用技能，见[为应用提供 CLI 客户端](app-cli.md)。

## 启用与配置 MCP 服务

MCP 服务默认关闭。未启用时，访问 `/api/mcp` 返回 `404 ROUTE_NOT_FOUND`。

可以在 `config.yml` 的 `agents.mcp` 下配置部署基线：

```yaml
agents:
  mcp:
    enabled: true
    readOnly: false
    excludedModules: []
```

- **`enabled`**：是否开启 `/api/mcp`（默认 `false`）。
- **`readOnly`**：设为 `true` 时，隐藏并拦截所有非只读操作，同时将 `invoke_action` 标记为只读（默认 `false`）。
- **`excludedModules`**：采用黑名单机制的模块 ID 列表（kebab-case，对应 CLI 命令的第一个词，例如 `support-tickets`、`user`）。未列入其中的模块默认开放，包括新开发的业务模块。

当启用了运行时配置存储（config store）时，管理员也可以通过接口修改配置并立即同步到所有实例：

- `GET /api/agents/mcp/settings`（需要 `agents.mcp/read`）
- `PATCH /api/agents/mcp/settings`（需要 `agents.mcp/manage`，`humanOnly`，支持 `revision` 乐观并发检查）

`POST /api/mcp` 处理无状态 JSON-RPC 请求（`enableJsonResponse: true`）。由于不维护服务端会话和 SSE 流，`GET /api/mcp` 与 `DELETE /api/mcp` 会返回 JSON-RPC `405` 及 `Allow: POST`。

## 将业务接口暴露为 MCP 工具

### 从 OpenAPI 与 `cliRoute()` 自动发现动作

MCP 目录（`buildCatalog`）直接读取应用的 OpenAPI 文档与 CLI 命令清单（`CliService.commandsOf()`）。使用 `describeRoute()` 和 `apiValidator()` 声明的 `/api` 路由会自动转为 MCP 动作，并按其 CLI 命令的第一个词归入对应模块（例如 `orders:list` 与 `orders:cancel` 归入 `orders` 模块）。

```ts
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required({ scopedKeys: true }),
  authorization.middleware(),
  requireOrderCancel,
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'orders cancel',
      confirm: 'Cancel the order?',
      action: 'orders/cancel',
    }),
    responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  cancelOrderHandler,
);
```

暴露业务路由时注意两条约定：

- **保持同一标签下模块前缀一致**：当同一个 OpenAPI `tags` 中有一条路由在 `cliRoute({ command })` 中自定义了首词时，同一标签下的其他路由也应使用相同首词，或通过 `cliRoute(false)` 显式排除。运行 `pnpm nocobase openapi check` 可以检出不一致的分组。
- **只读与破坏性动作判定**：`GET` 请求以及 Repository 只读查询动作（`findMany`、`findOne`、`count`、`aggregate`、`groupBy`、`exists`）会被标记为 `readOnly: true`，在 `agents.mcp.readOnly` 模式下仍可调用；非只读路由中，使用 `DELETE`、声明了 `confirm`，或命令末词为 `delete`、`remove`、`destroy`、`revoke`、`reset`、`purge`、`clear` 的动作会被标记为 `destructive: true`。

完整的路由声明规范见[编写路由与接口](../server/routes-and-apis.md)。

### 控制接口的开放与排除

并非所有接口都适合进入 MCP 目录。服务端会自动过滤不合规路由，并提供细粒度的显式排除方式：

| 控制方式 | 对 `/api/mcp` 的影响 |
| --- | --- |
| `cliRoute(false)` | 将单条路由同时从 CLI 与 MCP 隐藏，但保留其 HTTP 接口 |
| `cliToken.exclude({ tags, paths, operationIds })` | 按标签、路径或 `operationId` 批量排除路由 |
| `action`（或全部 `requiresAny`）标记为 `humanOnly` | 自动排除，因为任何 API Key 都不能持有 `humanOnly` 动作 |
| `identities` 未包含 `'person'`（如仅限 `'run'`） | 自动排除，MCP 仅面向用户态动作 |
| 路由 `security` 未包含 `apiKeyAuth`（如仅 `[{ cookieAuth: [] }]`） | 自动排除，MCP 仅接受 API Key 鉴权 |
| 文件下载、`multipart/form-data` 或必填 `in: 'file'` 参数 | 自动排除，MCP 仅处理纯 JSON 请求与响应 |
| `agents.mcp.excludedModules` | 无需改动路由代码，在运行时关闭整个模块 |

## 认证、权限与数据范围执行

### API Key 准入与 `agents.mcpClient/use`

请求进入 MCP JSON-RPC 处理前会依次经过三道准入校验：

1. **必须使用 API Key（`apiKeyOnly`）**：支持 `X-API-Key` 或 `Authorization: Bearer <key>`。中间件会先剥离 `Cookie` 和 `Authorization` 请求头，再以 `x-api-key` 向下游传递，浏览器 Cookie 会话永远不会被接受。未携带 Key 时返回 `401 MCP_API_KEY_REQUIRED`。
2. **拒绝签发凭据**：内置 Agent 的运行令牌（run token）会被拒绝，返回 `403 MCP_CREDENTIAL_FORBIDDEN`。
3. **业务权限 `agents.mcpClient/use`**：缺少该权限时返回 `403 MCP_FORBIDDEN`。使用限定范围（scoped）的 API Key 时，**用户所属角色与该 API Key 的权限范围必须同时授予 `agents.mcpClient/use`**。后台管理权限（`agents.mcp/read` 与 `agents.mcp/manage`）与此独立，客户端连接无需持有管理权限。

### 限定范围 API Key 与 `auth.required({ scopedKeys: true })`

当外部客户端使用限定范围的 API Key（带明确权限列表，而非“与我相同”的全量 Key）连接时：

- MCP 目录只会向其展示声明了 `action` 或 `requiresAny` 且命中该 Key 权限范围的命令；未声明业务动作的命令不会暴露给 scoped key，避免绕过权限收窄。
- 目标 HTTP 路由本身仍须声明 `auth.required({ scopedKeys: true })` 才会放行 scoped key。仅使用默认 `auth.required()` 的路由在执行阶段仍会拒绝 scoped key。

API Key 作用域与服务端鉴权细节见[API 密钥](../capabilities/api-keys.md)和[认证、权限与数据范围](../server/auth-permissions-and-data-scopes.md)。

### 内部派发与输出护栏

每次执行 `invoke_action` 时，服务端都会重新校验 `enabled`、`excludedModules`、`readOnly` 与调用者资格，随后向应用路由器派发内部 HTTP 请求：

- 仅透传白名单请求头（`x-api-key`、`accept-language`、`origin`、`referer`、`sec-fetch-site`、`user-agent`、`x-forwarded-for`、`x-real-ip`），绝不透传 Cookie，并附加 `x-nocobase-client: mcp`。
- 当路由声明了幂等键或操作键请求头时，自动生成 `Idempotency-Key`（`<13位毫秒时间戳>.<UUID>`）。
- 当更新类路由声明了 `readBinding` 且调用方省略了版本号字段时，自动先以同一凭据发起一次 `GET` 读取当前版本。

由于目标路由直接以调用者的真实 API Key 执行，角色权限与 `RepositoryPolicy` 行级和字段级策略会完整生效。此外，MCP 服务内置了三项输出护栏：

- **`list_actions` 条数上限**：单次最多返回 `50` 条动作（超出时返回 `truncated: true`，需通过 `modules` 或 `query` 缩小范围）。
- **分页上限**：将 `pageSize`、`limit` 等分页字段钳制在 `50` 以内，未指定分页大小时默认按 `50` 发送。
- **响应体截断与脱敏**：单次响应超过 `65536` 字符（`64 KiB`）时停止读取并附带截断提示，返回给客户端前会对敏感值执行自动脱敏。

## 连接外部 MCP 客户端

拥有 `agents.mcpClient/use` 权限的登录用户可在右上角账号菜单中打开 **在 MCP 客户端中使用**（由 `GET /api/agents/mcp/info` 提供状态与端点地址），直接复制端点和客户端配置片段。

将下列配置中的 `<APP_URL>` 替换为应用实际端点（例如 `https://your-app.example.com/main/api/mcp`），并填入具备 `agents.mcpClient/use` 及最小业务动作权限的 scoped API Key：

### Claude Code

```bash
claude mcp add --transport http nocobase-app \
  <APP_URL> \
  --header "Authorization: Bearer <YOUR_API_KEY>"
```

或在 `.mcp.json` 中配置：

```json
{
  "mcpServers": {
    "nocobase-app": {
      "type": "http",
      "url": "<APP_URL>",
      "headers": {
        "Authorization": "Bearer <YOUR_API_KEY>"
      }
    }
  }
}
```

### Cursor

在 `.cursor/mcp.json` 中配置：

```json
{
  "mcpServers": {
    "nocobase-app": {
      "url": "<APP_URL>",
      "headers": {
        "Authorization": "Bearer <YOUR_API_KEY>"
      }
    }
  }
}
```

### Codex

```bash
export NOCOBASE_API_KEY="<YOUR_API_KEY>"

codex mcp add nocobase-app --url <APP_URL> \
  --bearer-token-env-var NOCOBASE_API_KEY
```

### OpenCode

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "nocobase-app": {
        "type": "remote",
        "url": "<APP_URL>",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:NOCOBASE_API_KEY}"
        }
      }
    }
  }
}
```

## 本地验证

1. **启动前检查 OpenAPI 声明与 CLI 模块分组**：

   ```bash
   pnpm nocobase openapi check
   ```

2. **验证 `/api/mcp` 准入与工具列表**（按本地 `Local:` 地址调整端口与基础路径）：

   ```bash
   # 开启 MCP 后不带 API Key 请求 -> 返回 401 MCP_API_KEY_REQUIRED
   curl -i -X POST http://127.0.0.1:13000/main/api/mcp \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

   # 使用具备 agents.mcpClient/use 的 scoped API Key -> 返回 list_modules、list_actions、invoke_action
   curl -s -X POST http://127.0.0.1:13000/main/api/mcp \
     -H "Content-Type: application/json" \
     -H "Accept: application/json, text/event-stream" \
     -H "X-API-Key: <YOUR_API_KEY>" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

3. **依次调用 `list_modules`、`list_actions` 与 `invoke_action`**，核对四项边界：
   - 标记了 `cliRoute(false)`、`humanOnly` 或仅允许 Cookie 会话的路由不会出现在 `list_actions` 中。
   - `invoke_action` 返回的数据严格受 Key 所属用户的 `RepositoryPolicy` 行级规则约束。
   - 在 `agents.mcp.readOnly: true` 模式下调用写操作会返回 `MCP_READ_ONLY` 错误且不修改数据库。
   - 从角色或 API Key 作用域任一侧移除 `agents.mcpClient/use` 后，请求会立即被 `403 MCP_FORBIDDEN` 拦截。
