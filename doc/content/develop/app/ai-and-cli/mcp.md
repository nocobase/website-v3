---
title: MCP integration
metaDescription: Expose NocoBase 3 business APIs as MCP tools over stateless Streamable HTTP at /api/mcp, control opt-in and opt-out with describeRoute, cliRoute, scopedKeys, and humanOnly, enforce API key and data-scope boundaries, and connect external MCP clients.
---

`@nocobase/app-plugin-agents` includes a stateless Streamable HTTP MCP Server at `<APP_BASE_PATH>/api/mcp`. Instead of registering one MCP tool per HTTP route, it exposes three meta-tools (`list_modules`, `list_actions`, and `invoke_action`) derived from the application's documented OpenAPI routes and CLI command catalog. Every invocation is dispatched internally as an ordinary HTTP request carrying the caller's API key, so route middleware, business permissions, and row-level policies run identically to direct API calls.

For administrator toggles and user setup in **System settings › AI › MCP**, see [App CLI and MCP](../../../manual/foundation/agents/cli-and-mcp.md). For terminal automation, file uploads, and bundled coding-agent Skills, see [Application CLI client](app-cli.md).

## Enable and configure the MCP Server

The MCP Server is disabled by default. While disabled, `/api/mcp` responds with `404 ROUTE_NOT_FOUND`.

You can configure baseline settings under `agents.mcp` in `config.yml`:

```yaml
agents:
  mcp:
    enabled: true
    readOnly: false
    excludedModules: []
```

- **`enabled`**: Turns `/api/mcp` on or off (default `false`).
- **`readOnly`**: When `true`, hides and blocks all non-read actions and annotates `invoke_action` as read-only (default `false`).
- **`excludedModules`**: Denylist of kebab-case module IDs (matching the first word of CLI commands, such as `support-tickets` or `user`). Every module not listed here is open, including newly added business modules.

When the runtime configuration store is enabled, administrators can also read and update these settings live across all instances through:

- `GET /api/agents/mcp/settings` (requires `agents.mcp/read`)
- `PATCH /api/agents/mcp/settings` (requires `agents.mcp/manage`, human-only, with optimistic `revision`)

`POST /api/mcp` serves stateless JSON-RPC requests (`enableJsonResponse: true`). Because the transport keeps no server-side session or SSE stream, `GET /api/mcp` and `DELETE /api/mcp` return JSON-RPC `405` with `Allow: POST`.

## Expose business endpoints as MCP tools

### Derive actions from OpenAPI and `cliRoute()`

The MCP catalog (`buildCatalog`) reads the application's OpenAPI document and CLI commands (`CliService.commandsOf()`). Every documented `/api` route using `describeRoute()` and `apiValidator()` becomes an MCP action grouped under the first word of its CLI command (for example, `orders:list` and `orders:cancel` appear under module `orders`).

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

Follow two naming and classification rules when exposing routes:

- **Keep module prefixes consistent**: Once one route under an OpenAPI tag sets a custom first word in `cliRoute({ command })`, set the same first word on sibling routes of that tag (or opt them out with `cliRoute(false)`). `pnpm nocobase openapi check` catches split modules.
- **Read-only and destructive classification**: `GET` routes and repository read actions (`findMany`, `findOne`, `count`, `aggregate`, `groupBy`, `exists`) are classified as `readOnly: true` and remain available when `agents.mcp.readOnly` is enabled. Non-read routes using `DELETE`, declaring `confirm`, or ending in `delete`, `remove`, `destroy`, `revoke`, `reset`, `purge`, or `clear` are flagged `destructive: true`.

See [HTTP routes and APIs](../server/routes-and-apis.md) for route declaration rules.

### Control opt-in and opt-out

Not every route belongs in the MCP catalog. The server applies automatic eligibility filters and supports explicit opt-out controls:

| Mechanism | Effect on `/api/mcp` |
| --- | --- |
| `cliRoute(false)` | Excludes the individual route from both CLI and MCP while keeping its HTTP endpoint active |
| `cliToken.exclude({ tags, paths, operationIds })` | Excludes an entire group of routes from CLI and MCP |
| `humanOnly` permission on `action` (or all `requiresAny` actions) | Automatically excluded because no API key may hold a `humanOnly` action |
| `identities` omitting `'person'` (for example, `['run']`) | Excluded; MCP serves person-facing actions only |
| Route `security` omitting `apiKeyAuth` (such as `[{ cookieAuth: [] }]`) | Excluded; MCP authenticates strictly with API keys |
| Downloads, `multipart/form-data`, or required `in: 'file'` inputs | Automatically excluded; MCP handles pure JSON requests and responses only |
| `agents.mcp.excludedModules` | Closes an entire module at runtime without changing route code |

## Authentication, permissions, and data-scope enforcement

### API key admission and `agents.mcpClient/use`

`/api/mcp` enforces three admission guards before entering MCP JSON-RPC handling:

1. **API key required (`apiKeyOnly`)**: Accepts a key via `X-API-Key` or `Authorization: Bearer <key>`. The middleware deletes `Cookie` and `Authorization` before forwarding the key as `x-api-key`, so browser sessions are never accepted. Requests without a key fail with `401 MCP_API_KEY_REQUIRED`.
2. **No issued run credentials**: Built-in Agent run tokens are rejected with `403 MCP_CREDENTIAL_FORBIDDEN`.
3. **Business permission `agents.mcpClient/use`**: Callers without `agents.mcpClient/use` fail with `403 MCP_FORBIDDEN`. When authenticating with a scoped API key, **both** the user's role and the API key's scope must include `agents.mcpClient/use`. Administrative permissions (`agents.mcp/read` and `agents.mcp/manage`) remain completely separate and are never required to connect an MCP client.

### Scoped keys and `auth.required({ scopedKeys: true })`

When a client connects with a scoped API key (a key carrying an explicit permission list rather than a "Same as me" key):

- The MCP catalog only offers commands that declare `action` or `requiresAny` matching permissions held by that key. Commands declaring no business action are omitted for scoped keys so they cannot bypass the key's narrow scope.
- The target HTTP route must still opt into scoped keys via `auth.required({ scopedKeys: true })`. Routes using plain `auth.required()` reject scoped keys at execution even if an action were invoked directly.

See [API keys](../capabilities/api-keys.md) and [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md).

### Internal dispatch and response guardrails

Each `invoke_action` call re-checks `enabled`, `excludedModules`, `readOnly`, and caller eligibility, then dispatches a fresh HTTP request through the application router with:

- Forwarded caller headers (`x-api-key`, `accept-language`, `origin`, `referer`, `sec-fetch-site`, `user-agent`, `x-forwarded-for`, `x-real-ip`), never cookies, plus `x-nocobase-client: mcp`.
- Automatic `Idempotency-Key` generation (`<13-digit-ms>.<uuid>`) when the route declares an idempotency or operation-key header.
- Automatic `readBinding` resolution (performing one authorized `GET` first when an update route binds a missing revision field).

Because the route executes with the caller's real API key, role permissions and `RepositoryPolicy` row and field scopes apply without exception. The MCP service also enforces built-in safety caps:

- **`list_actions` cap**: Returns at most `50` actions per call (`truncated: true` when more match; narrow by `modules` or `query`).
- **Page size cap**: Clamps pagination parameters (`pageSize`, `limit`, and similar page-size fields) to `50` and defaults omitted page sizes to `50`.
- **Response size cap and redaction**: Stops reading and truncates responses above `65536` characters (`64 KiB`) with a truncation notice, and passes output through the secret redactor before returning it to the client.

## Connect external MCP clients

Signed-in users with `agents.mcpClient/use` can open **Use in MCP client** in the account menu (backed by `GET /api/agents/mcp/info`) to copy the application's endpoint URL and ready-made client configuration snippets.

Replace `<APP_URL>` with your full endpoint (for example `https://your-app.example.com/main/api/mcp`) and supply a scoped API key holding `agents.mcpClient/use` plus only the business actions needed:

### Claude Code

```bash
claude mcp add --transport http nocobase-app \
  <APP_URL> \
  --header "Authorization: Bearer <YOUR_API_KEY>"
```

Or in `.mcp.json`:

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

In `.cursor/mcp.json`:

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

## Verify locally

1. **Check OpenAPI and CLI command grouping** before starting the server:

   ```bash
   pnpm nocobase openapi check
   ```

2. **Verify admission boundaries** against your running local app (adjust the base path and port to your `Local:` URL):

   ```bash
   # Without an API key (when MCP is enabled) -> 401 MCP_API_KEY_REQUIRED
   curl -i -X POST http://127.0.0.1:13000/main/api/mcp \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

   # With a scoped API key holding agents.mcpClient/use -> lists list_modules, list_actions, invoke_action
   curl -s -X POST http://127.0.0.1:13000/main/api/mcp \
     -H "Content-Type: application/json" \
     -H "Accept: application/json, text/event-stream" \
     -H "X-API-Key: <YOUR_API_KEY>" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

3. **Call `list_modules`, `list_actions`, and `invoke_action`** with a scoped key and verify four outcomes:
   - Routes marked `cliRoute(false)`, `humanOnly`, or cookie-only do not appear in `list_actions`.
   - `invoke_action` returns only records allowed by the key owner's `RepositoryPolicy` row scopes.
   - Calling a write action while `agents.mcp.readOnly: true` returns an MCP tool error with code `MCP_READ_ONLY` and leaves data unchanged.
   - Revoking `agents.mcpClient/use` on either the role or the API key immediately rejects requests with `403 MCP_FORBIDDEN`.
