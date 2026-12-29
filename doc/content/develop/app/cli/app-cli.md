---
title: Application CLI
metaDescription: "Deliver a standalone branded CLI for NocoBase 3 applications using OpenAPI, cliRoute(), and @nocobase/app-cli-client, covering runtime CLI governance, cross-platform packaging, distribution, and troubleshooting."
---

Every NocoBase 3 application can publish a standalone branded CLI client (for example `my-app`) so users and external Coding Agents (such as Claude Code, Codex, or T3 Code) can sign in locally and run business actions over HTTP without access to source code or database credentials.

Unlike local maintenance commands under `pnpm nocobase app ...` (see [Writing app commands](app-commands.md)), the application CLI derives business commands dynamically from the server's OpenAPI manifest. All business logic, input validation, row-level policies, and access controls execute on the server. For administrator UI instructions, see [CLI and MCP](../../../manual/foundation/cli-and-mcp.md).

## Architecture and command derivation

On the server, `CliService` (`cliToken` from `@nocobase/app-server/router`) publishes the command catalog; on the client, `@nocobase/app-cli-client` ships built-in auth and utility commands and mounts business commands dynamically from the server.

### From OpenAPI to /api/cli/manifest and llms.txt

The server inspects every route registered with `describeRoute()` and serves two discovery endpoints:

- **`GET /api/cli/manifest`**: Returns the version 4 command manifest (`CLI_MANIFEST_VERSION = 4`) with `ETag` / `304 Not Modified` caching. The payload includes the caller's `identity`, available `commands`, and `withheld` entries grouped by reason (`identity` or `action`).
- **`GET /api/cli/llms.txt`**: Renders a compact Markdown command reference tailored for external Coding Agents, extensible with app-level guidance via `cli.describe()`.

`@nocobase/app-cli-client` includes these built-in subcommands alongside dynamically mounted business commands:

| Built-in subcommand | Purpose |
| --- | --- |
| `login` / `logout` / `whoami` | Perform device authorization login, revoke session, or inspect active user and server |
| `profile` | Manage multiple server profiles and defaults |
| `docs` | Fetch command help and server `llms.txt` reference |
| `skills` | Install and update Agent Skills bundled with the CLI |
| `completion` / `logs` / `acp` | Generate shell completions, inspect local logs, or run ACP integration |
| `update` | Self-update the CLI and apply live binary renames configured by an admin |

### Customizing arguments, readBinding, and idempotency keys with cliRoute

Spread `...cliRoute(options)` inside a route's `describeRoute()` to shape how the route appears in the CLI, or pass `...cliRoute(false)` to omit it from the manifest:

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

In addition to `command`, `args`, `flags` (`alias`, `contentFile`, `contentFileNonEmpty`, `prompt`, `fromEnv`, `env`, `hidden`), `columns`, `confirm`, `identities`, `examples`, `action`, `requiresAll`, `requiresAny`, and `hidden`, `cliRoute()` supports three advanced capabilities:

- **Files and uploads**: Declare file input and upload flows with `bodyFile`, `uploads`, `ticketUpload`, and `changedFiles`.
- **`readBinding` (automatic read-before-write)**: For mutations guarded by optimistic concurrency versions or `ETag` headers, `readBinding` instructs the CLI to fetch the current resource automatically and inject its version before mutating.
- **Automatic idempotency keys (`x-idempotency: true`)**: When a non-read-only route marks a required header schema with `x-idempotency: true`, `CliService` derives an `--operation-key` flag (50-character `timestamp.UUID` format). This marker is disallowed on `GET`, `HEAD`, and `OPTIONS`, and cannot be combined with multi-request flows (`readBinding`, `uploads`, `ticketUpload`, or `changedFiles`).

See [HTTP routes](../server/routes.md) and [Authentication](../server/authentication.md).

## Enabling and governing external CLI access

Runtime governance for external CLI access is provided by `@nocobase/app-plugin-agents`. All five settings take effect live (`apply: 'live'`, `liveMode: 'read-on-use'`) without restarting the server.

### Toggle, read-only mode, and excluded modules in System settings

> **Disabled by default**: `agents.cli.enabled` defaults to `false`. Until an administrator turns it on, manifest discovery and install script downloads are denied and standard users do not see the CLI entry in their account menu.

Administrators configure external CLI access under **System settings > AI > CLI** (`/settings/cli`, API `GET / PATCH /api/agents/cli/settings`, permissions `agents.cliAccess/read` and high-risk `agents.cliAccess/manage`):

| Setting | Default | Behavior |
| --- | --- | --- |
| `agents.cli.enabled` | `false` | Master toggle allowing external CLI sign-in, install download, and API calls |
| `agents.cli.readOnly` | `false` | Hides write commands from the manifest and blocks write requests at runtime |
| `agents.cli.bin` | `''` | Live custom command name overriding the packaged default from `package.json` |
| `agents.cli.displayName` | `''` | Display name for the CLI; falls back to live `client.app.title`, then packaged `displayName` |
| `agents.cli.excludedModules` | `[]` | List of module IDs (the first word of a command ID, e.g. `users`, `orders`) blocked from CLI access |

### Live command renaming and defense-in-depth denial codes

- **Live command name validation**: `agents.cli.bin` must be 2 to 32 lowercase letters, digits, or hyphens (`/^[a-z][a-z0-9-]{1,31}$/`) and cannot collide with 37+ reserved binary names (such as `node`, `npm`, `pnpm`, `git`, `sh`, `bash`, `sudo`, or `nocobase`). Live renaming is disabled when using npm distribution mode because the published package defines the binary name.
- **Defense-in-depth enforcement**: Access rules apply both to discovery endpoints (`/api/cli/manifest`, `/api/cli/llms.txt`) and to direct `/api/*` calls carrying a device-login `Authorization: Bearer` token or `X-Nocobase-Client: cli` header via `createCliAccessMiddleware`. Hosted runner tokens, online agents, browser cookies, MCP traffic, and untagged API keys are unaffected.

Blocked requests receive a `403` error with one of these reason codes:

| Denial code | Cause |
| --- | --- |
| `CLI_DISABLED` | `agents.cli.enabled` is `false` |
| `CLI_FORBIDDEN` | Caller lacks the sensitive `agents.cli/use` permission |
| `CLI_MODULE_CLOSED` | The target command's module is listed in `agents.cli.excludedModules` |
| `CLI_READ_ONLY` | `agents.cli.readOnly` is `true` and the request performs a mutation |

See [Authorization](../server/authorization.md) and [API keys](../../../manual/foundation/api-keys.md).

## Branding, packaging, and distribution

Brand defaults are declared in root `package.json`, packaged during `cli build` or `pnpm build`, and distributed through the server's install script or an npm package.

### Branding configuration under nocobase.cli in package.json

Configure default CLI metadata in root `package.json` under `nocobase.cli` and add `@nocobase/app-cli-client` to `devDependencies`:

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

`stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService`, and `runCredentialsFile` keep credentials isolated when a user connects to multiple NocoBase applications. `skills` points to the `ai/skills/` directory packaged alongside the CLI.

### Building cross-platform bundles with cli build and installScript

- **Automatic build hook**: During `pnpm build`, the `afterServerBuild` hook of `@nocobase/app-plugin-agents/cli` builds the universal CLI artifact into `dist/runners/` along with `dist/runners/runner-npm.json`. Set `NOCOBASE_SKIP_CLI_BUILD=1` to skip this step when CLI distribution artifacts are not needed.
- **Manual packaging and targets**: Run `pnpm nocobase cli build` for universal bundles or self-contained platform archives with an embedded Node runtime:

```bash
# Build a lightweight universal bundle requiring Node.js 24+ on target machines
pnpm nocobase cli build --universal

# Build platform bundles (default targets: darwin-arm64,darwin-x64,linux-x64,linux-arm64; native Windows is unsupported, use WSL)
pnpm nocobase cli build --targets darwin-arm64,linux-x64 --node-version 24
```

Additional flags include `--host-node`, `--runner`, `--package <pkg>`, `--out`, `--channel`, `--version`, and `--skip-build`. At runtime, the server serves artifacts from `storage/runners/dist/` first and falls back to `dist/runners/`.

- **One-line install via `installScript`**: The public endpoint `GET /api/agents/dist/installScript` serves a cross-platform shell installer that extracts the CLI under `~/.local/share/<cli>`, links `~/.local/bin/<bin>`, and writes `brand.json`. It accepts `--token`, `--runner`, `--prefix`, `--bin-dir`, and `--dry-run`. When `agents.cli.enabled` is `false`, downloads are blocked unless `--runner` is explicitly requested for a hosted runner.

### Account menu entry and npm distribution mode

- **Account menu visibility**: The client helper `offersCli()` shows the CLI install entry only when the signed-in user holds `agents.cli/use` AND either (1) `enabled` is `true` with artifacts available (or the user can manage CLI settings), or (2) `enabled` is `false` and the user holds `agents.cliAccess/manage` so admins can jump straight to configuration.
- **npm distribution mode**: Instead of hosting tarballs directly on the server, you can pin an exact npm package version via `agents.dist.npm` (negotiated with `accept=npm`). In npm mode, the install modal shows npm installation commands and live `agents.cli.bin` renaming is disabled.

## Local verification, self-update, and troubleshooting

To verify newly added routes through the branded CLI locally:

1. Start the dev server (`pnpm dev`), sign in as an administrator, and enable external CLI access under **System settings > AI > CLI** (`agents.cli.enabled = true`).
2. Run `pnpm nocobase openapi check` to confirm every route with `{ runToken: [] }` declares `cliRoute({ action: '...' })`.
3. Ensure the bundle exists (`pnpm nocobase cli build --universal` or `pnpm build`), install via the account menu snippet, and test commands:

```bash
my-app login --server http://127.0.0.1:13000/main
my-app whoami
my-app docs --json
my-app orders approve ord_123 --decision approved --json
```

When an administrator renames `agents.cli.bin` (for example from `my-app` to `sales-cli`) or publishes a newer build, existing users run:

```bash
my-app update
```

`update` reads local `brand.json`, installs the latest package, relinks the binary to the new command name, and preserves existing login credentials and profiles.

Common troubleshooting checks:

| Symptom | Cause and resolution |
| --- | --- |
| `403 CLI_DISABLED` on `/api/cli/manifest` or API calls | `agents.cli.enabled` defaults to `false`; turn it on in **System settings > AI > CLI** |
| CLI install entry missing from the account menu | Verify the user holds `agents.cli/use`, CLI access is enabled, and `dist/runners` or `storage/runners/dist` contains built artifacts |
| New route missing from `my-app --help` | Check `describeRoute()` and ensure `cliRoute(false)` is not set, confirm user permissions, and check `excludedModules` and `readOnly` |
| `pnpm nocobase openapi check` reports missing CLI action | Add `...cliRoute({ action: '<resource>/<action>' })` to every route declaring `{ runToken: [] }` |
| Build or install script fails on native Windows | Supported targets are macOS and Linux (`darwin-*`, `linux-*`); run inside WSL on Windows |

## Related documentation

- Write local operator and maintenance commands under `cli/commands/`: [Writing app commands](app-commands.md)
- Declare `describeRoute`, `cliRoute`, and `credentialRouteSecurity` on API routes: [Routes](../server/routes.md), [Authentication](../server/authentication.md)
- Package standalone runner artifacts during `pnpm build`: [Build](../build.md)
- Admin UI guide for enabling App CLI, MCP access, and client setup: [Manual › CLI and MCP](../../../manual/foundation/cli-and-mcp.md)
