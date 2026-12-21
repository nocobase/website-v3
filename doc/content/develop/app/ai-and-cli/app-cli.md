---
title: Application CLI client
metaDescription: Provide a branded standalone CLI client for a NocoBase 3 application using @nocobase/app-cli-client, expose dynamic OpenAPI commands with cliRoute(), enforce scopedKeys and humanOnly boundaries, ship ai/skills/ bundles, and enable one-click account-menu install.
---

Every NocoBase 3 application can ship its own branded standalone CLI such as `my-app`. People and external coding agents (Claude Code, Codex, T3 Code, and similar tools) sign in from their own workstations and run server-side business operations over HTTP without local source code or database credentials.

`@nocobase/app-cli-client` handles sign-in, dynamic command discovery from `GET /api/cli/manifest`, structured `--json` output, and HTTP calls. All business logic, validation, and permission enforcement execute on the server.

## When to provide an application CLI

| Scenario | Entry point |
| --- | --- |
| Run maintenance or export data inside the application directory | [Application and plugin commands](commands.md), such as `pnpm nocobase app statuses export` |
| Run local maintenance or dev commands shipped by a plugin | [Application and plugin commands](commands.md), such as `pnpm nocobase notice-cli preview` |
| Let people, CI scripts, or coding agents operate a running app over the network | Standalone application CLI, such as `my-app orders list` or `my-app user options` |

The standalone CLI derives business commands from the server's OpenAPI document and CLI manifest. Adding a file under `cli/commands/` never exposes it as a remote business command.

## Configure the CLI brand and server prerequisites

### Single source of truth in `package.json`

Configure `nocobase.cli` in `package.json` and include a compatible `@nocobase/app-cli-client` version in `devDependencies`:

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

`package.json -> nocobase.cli` is the single source of truth for the CLI brand (`bin`, `displayName`, `stateDir`, `homeEnv`, `envPrefix`, `auth.clientId`, and `skills`):

- `server/config/auth.ts` reads `auth.clientId` for browser device authorization and the `/device` confirmation page.
- `server/config/agents.ts` reads `bin` so the Agents plugin serves and labels the application's CLI consistently.
- `create-app` derives a conflict-free brand and bundled skill (`ai/skills/<bin>-cli/SKILL.md`) from the project name so multiple NocoBase applications can coexist on one workstation. Never use the reserved names `nocobase` or `nocobase-runner`.

See the [CLI configuration reference](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-cli/README.md#the-applications-own-cli-cli-build-and-cli-link), [default template auth configuration](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/server/config/auth.ts), and [Agents CLI identity integration](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/plugins/app-plugin-agents/server/cli/surface.ts).

### Server integrations required

In addition to `nocobase.cli`, the server needs:

- **OpenAPI route declarations**: Hand-written `/api` routes declare `describeRoute()` and `apiValidator()` so the server can publish `/api/cli/manifest`.
- **Caller identity**: `@nocobase/app-plugin-agents` connects authenticated person and Agent run identity resolution to the CLI service alongside authentication, users, and authorization.
- **Browser device authorization and API keys**: Default templates enable device authorization, bearer sessions, `/device`, and API keys.

## Expose dynamic business commands with `cliRoute()`

The server publishes every documented OpenAPI operation (except Repository data endpoints and excluded routes) as a CLI command at `GET <APP_BASE_PATH>/api/cli/manifest`, filtered to the caller's identity and permitted actions.

By default, command names derive automatically from tag, path, and HTTP method:

- `GET /api/orders` → `orders list`
- `GET /api/orders/{orderId}` → `orders get`
- `POST /api/orders` → `orders create`
- `PATCH /api/orders/{orderId}` → `orders update`
- `DELETE /api/orders/{orderId}` → `orders delete`
- `POST /api/orders/{orderId}/cancel` → `orders cancel`

Refine the derived command, flags, file inputs, confirmation prompt, or required business actions by spreading `cliRoute()` from `@nocobase/app-server/router` into `describeRoute()`:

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

Key `cliRoute()` options verified from the router contract:

- **`command` and `args`**: Override the command name and positional argument list (path parameters are positional by default). Once one route under a tag customizes its first word (such as `user list`), customize sibling routes in the same tag (such as `user get`) or exclude them with `cliRoute(false)`; `pnpm nocobase openapi check` verifies consistent grouping.
- **`flags`**: Rename flags (`name`), add short `alias`, read values from files (`contentFile`, parsed as JSON for JSON fields), load secrets safely via `--from-env` (`fromEnv: '<nameField>'`), read CI defaults from environment variables or JSON event files (`env`), prompt interactively (`prompt`), or hide flags.
- **Files and formatting**: `bodyFile` accepts a JSON request body from a file; `uploads`, `ticketUpload`, and `changedFiles` handle file uploads and multipart sync; `columns` chooses table columns for list output; `confirm` prompts before mutating; `examples` documents usage.
- **Visibility and permission hints**: `identities` restricts exposure to `'person'` or `'run'`; `action`, `requiresAll`, and `requiresAny` filter the manifest and Agent default policy by business actions.
- **Excluding routes**: Pass `cliRoute(false)` to keep an individual route out of the CLI without disabling its HTTP endpoint, or call `exclude({ tags, paths, operationIds })` on `cliToken` to hide whole sections.

See [HTTP routes and APIs](../server/routes-and-apis.md), the [users-plugin route](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/plugins/app-plugin-users/server/routes/index.ts), and the [CLI route contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/router/cli/types.ts).

## Safety boundaries: `scopedKeys` and `humanOnly`

Manifest filtering improves discoverability, but **never replaces server-side authorization**. Every API route exposed to the CLI enforces its own credential and permission boundaries:

- **`scopedKeys`**: Only routes declaring `auth.required({ scopedKeys: true })` accept scoped API keys or built-in Agent `runToken` credentials. Keep sensitive management endpoints closed to scoped keys.
- **`humanOnly`**: Actions marked with a localized `humanOnly` reason (such as creating accounts, assigning roles, or modifying credentials) reject all API keys (including "Same as me" keys) and built-in Agents; only a live human sign-in session can call them.
- **Agent read vs write separation**: Routes without `{ runToken: [] }` in `describeRoute().security` reject built-in Agent run credentials at admission with `403 CREDENTIAL_NOT_ACCEPTED`.
- **Row-level and field-level policies**: Every CLI call runs under the authenticated user's real business permissions and `RepositoryPolicy`, identical to the browser UI.

See [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md).

## Bundle coding-agent skills in `ai/skills/`

New applications scaffold a bundled skill under `ai/skills/<bin>-cli/SKILL.md` (for example `ai/skills/nocobase-app-cli/SKILL.md`). When users or coding agents install the CLI, `<bin> skills install` installs these bundled skills directly into their agent workspace.

Customize `ai/skills/<bin>-cli/SKILL.md` with your application's recurring domain workflows, terminology, and safe mutation rules so coding agents consistently:

1. Check active sessions with `<bin> whoami --json` (or headless `<ENV_PREFIX>_SERVER` and `<ENV_PREFIX>_API_KEY`).
2. Discover live commands with `<bin> --help` and `<bin> docs <command>` instead of guessing endpoints.
3. Pass `--json` to consume the standard `cli-envelope` (`schemaVersion`, `ok`, `result`, `error`, `warnings`) and respect permission refusals and confirmations.

## Account menu one-click install and distribution

### Account menu installation (`Use <App> in agent`)

Signed-in users with the `agents.cli/use` permission (granted to administrators by default and assignable to any role in **Roles and permissions**) see **Use `<App>` in agent** in the account menu. Opening it mints a short-lived download token and presents:

- A copy-ready prompt that lets an external coding agent download, install, sign in, and run `<bin> skills install`.
- Manual setup commands covering macOS, Linux, Windows WSL, browser device login, API key environment variables, and skill installation.

### Local development and automatic build packaging

During local development (`pnpm dev`), link the CLI binary into `node_modules/.bin` and test against your running server:

```bash
pnpm nocobase cli link
pnpm exec my-app --help
pnpm exec my-app login --server https://your-app.example.com
pnpm exec my-app whoami --json
pnpm exec my-app docs
pnpm exec my-app user options --help
pnpm exec my-app user options --json
```

Use `--profile` to isolate multiple environments, or set `<ENV_PREFIX>_SERVER` and `<ENV_PREFIX>_API_KEY` for headless CI and automation.

When `@nocobase/app-plugin-agents` is registered in `cli/plugins.ts`, `pnpm build` automatically packs the universal CLI archive (`<bin>-v<version>-universal.tar.gz`, requiring Node.js 24+) into `dist/runners` through its `afterServerBuild` hook. Set `NOCOBASE_SKIP_CLI_BUILD=1` when CI builds per-platform standalone tarballs separately.

To pack archives explicitly during development or release CI:

```bash
pnpm nocobase cli build --help
pnpm nocobase cli build --universal --json
```

Archives and manifests are written under `storage/runners/dist/` by default. At runtime (unless `agents.dist.dir` is explicitly configured), the server serves `storage/runners/dist` first and falls back to the built-in `dist/runners`. Before delivery, unpack the archive into a clean directory and verify `bin/my-app --help`, `login`, `whoami`, and an authorized business command against the target server.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `pnpm exec` cannot find the command | `nocobase.cli.bin`, installed `@nocobase/app-cli-client`, and successful `pnpm nocobase cli link` |
| Sign-in cannot complete | Server address (including base path), `app.publicOrigin`, device authorization, `auth.clientId`, and `/device` page |
| No command manifest after sign-in | `/api/cli/manifest`, `@nocobase/app-plugin-agents` registration, and caller-identity integration |
| A business command is missing | Server version, `describeRoute()` declaration, `cliRoute(false)` or `cliToken.exclude()`, and `action` / `identities` filtering |
| A listed command returns `403` | Account permissions, row scopes, `scopedKeys`, `humanOnly`, or missing `runToken` on Agent runs |
| Account menu has no install entry | User lacks `agents.cli/use` permission, or CLI tarball is missing from `storage/runners/dist` and `dist/runners` |

See [CLI reference](../../reference/cli.md) for the complete reference of local and remote CLI commands.
