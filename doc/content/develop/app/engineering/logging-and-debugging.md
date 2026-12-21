---
title: Logging and debugging
metaDescription: Configure structured logging with @nocobase/logging (logging.level, APP_LOG_LEVEL, child loggers, request logs, and redaction), debug locally across pnpm dev modes (LAN access, app.publicOrigin 403 INVALID_ORIGIN, PROXY_TARGET_URL, NOCOBASE_STRICT_STARTUP), run diagnostic CLI commands, and stop processes safely.
---

NocoBase 3 applications use `@nocobase/logging` (built on Pino) for structured JSON Lines file logging and readable terminal output, pair `pnpm dev` with flexible local and remote debugging modes, and provide offline diagnostic CLI commands for configuration, routes, permissions, and plugins.

## Structured logging with `@nocobase/logging`

### Resolve loggers and derive child loggers

In server code, resolve `loggingToken` from `@nocobase/app-server/logging`, obtain a named source logger with `getLogger(source)` (recorded in the `logger` field; omitting `source` defaults to `'system'`), and bind per-operation context with `.child(...)`:

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { getRequestId } from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersProvider extends ServiceProvider {
  public readonly name = 'app/orders';

  public override async boot(): Promise<void> {
    const logging = this.app.container.resolve(loggingToken);
    const ordersLog = logging.getLogger('orders');

    ordersLog.info({ worker: 'orders' }, 'Orders provider initialized');

    // Inside a request handler or job, create a child logger carrying correlation fields:
    // const reqLog = ordersLog.child({ requestId: getRequestId(context), orderId });
    // reqLog.info({ total }, 'Order approved');
  }
}
```

### Configure levels, files, console output, and per-source routing

Default application settings live in `server/config/logging.ts` and can be customized in `config.yml` or overridden from the environment:

```yaml
logging:
  level: info
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  console:
    enabled: true
    pretty: false
    color: false
  loggers:
    request:
      file:
        name: request
    scheduler:
      level: debug
      file:
        name: scheduler
```

Key configuration behaviors:

- **Log levels and live updates**: Built-in levels are `fatal`, `error`, `warn`, `info`, `debug`, `trace`, and `silent` (default `info`). Set `APP_LOG_LEVEL=debug` to override from the environment. In `server/config/logging.ts`, `logging.level` applies live (`apply: { '*': 'restart', level: 'live' }`), while file and console output changes require a restart.
- **Persistent JSON Lines files**: Applications always write structured JSON Lines under `storage/logs/` (rotating on UTC date boundaries and `maxFileSizeMB`, capping individual records at `32 KiB`, and enforcing `retentionDays` and `maxTotalSizeMB` across all `.log` files in the directory). The default template routes the `request` source to `request.<UTC-date>.<part>.log` and every other source to `app.<UTC-date>.<part>.log`.
- **Console output**: Enabled by default, with `console.pretty: true` in development and `false` (JSON) in production. Terminal color respects `console.color`, then `FORCE_COLOR` and `NO_COLOR`.
- **Hosted and legacy limits**: Hosted applications obey the host's logging level, directory, and output policy (custom transports cannot bypass it). Avoid deprecated keys (`logging.default`, top-level `logging.pretty`, and `logging.file.maxSizeMB`; use `getLogger(name)`, `console.pretty`, and `file.maxTotalSizeMB` instead).

See [Configuration and secrets](configuration-and-secrets.md) and [Configuration reference](../../reference/configuration.md).

### HTTP request logging and sensitive field redaction

`requestLoggingMiddleware` logs every request under `/api` and `/api/*` (skipping `/api/healthz`) on the `request` logger with `requestId` matching the `x-request-id` response header:

- **Request start and input headers**: Logged at `DEBUG` (along with configuration loading and AI registration diagnostics). Set `APP_LOG_LEVEL=debug` or `logging.level: debug` when investigating headers or startup loading.
- **Completion summaries**: `2xx`/`3xx` responses log at `INFO`, `4xx` at `WARN`, and `5xx` or uncaught errors at `ERROR`. Failed requests (`>= 400`) include selected safe headers (`x-role`, `x-locale`, `x-timezone`, `user-agent`, origin-only `referer`, and similar fields) and safe query parameters even at `INFO`.
- **Built-in redaction**: `@nocobase/logging` redacts sensitive keys to `[REDACTED]` by default (`password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey`, `secret`, `authorization`, `Authorization`, `cookie`, `Cookie`, plus `*.<key>`, `headers.*`, and `req.headers.*`), sanitizes serialized errors (`err`), and strips sensitive query or path parameters. Never log credentials intentionally; append custom sensitive paths to `logging.redact` if your domain introduces additional secret fields.

## Local debugging modes

### Full-stack watch mode (`pnpm dev`)

In normal development, `pnpm dev` starts both the Hono server (default `APP_SERVER_PORT=13000`) and Vite (starting from `5173`), proxying Vite behind the Hono server. Always open the `Local:` URL printed by `pnpm dev` (including `APP_BASE_PATH`, default `/main`) rather than Vite's internal port or an assumed port, because occupied ports advance automatically.

Understand how reloads work during development:

- **`.env` and `.env.local` edits**: Restart the full development run after previous processes exit (explicit shell variables still take precedence).
- **`config.yml` edits**: Restart only the local backend server.
- **`package.json` and lockfile changes**: Wait for writes to settle before restarting once, avoiding half-installed `node_modules`.
- **Seamless backend reload**: While the backend restarts on a private loopback port, the public entry port holds new connections for up to `30` seconds so client HMR keeps working. In-flight API calls or WebSocket connections are not replayed.
- **Single server lock**: Only one `pnpm dev` runs per application root so duplicate servers do not collide on database migration locks. Pass `NOCOBASE_DEV_ALLOW_MULTIPLE=true` only when you deliberately need a second instance.
- **Watcher and log flags**: If the host runs out of inotify watchers, `pnpm dev` falls back to polling (or set `CHOKIDAR_USEPOLLING=true` explicitly). Keep `dist/` excluded from Vite watching. `pnpm dev` sets `APP_SERVER_START_LOG=false` so the ready banner appears once.

### LAN debugging and `403 INVALID_ORIGIN` troubleshooting

`pnpm dev` binds both the application listener and Vite to `127.0.0.1` by default. To test from another device on a trusted LAN, expose both listeners and configure the trusted browser origin:

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.1.20:13000 \
pnpm dev
```

Replace `192.168.1.20` and `13000` with your machine's LAN IP and the printed `Local:` port, and make sure the client device can also reach Vite's port for HMR.

If sign-in or another state-changing request returns **`403 INVALID_ORIGIN`**:

1. Check `app.publicOrigin` (or `APP_PUBLIC_ORIGIN`): it must match the exact `protocol://host:port` the browser opens, **without** the application base path (for example `http://192.168.1.20:13000`, not `http://192.168.1.20:13000/main`).
2. Check whether `.env` or `.env.local` sets an older `APP_PUBLIC_ORIGIN`, because environment variables override `config.yml`.
3. Verify with an actual sign-in `POST` sending the browser's `Origin` header—checking only `GET` pages or `/api/healthz` will not surface an origin mismatch. Always fix the origin setting rather than disabling origin checks.

### Remote backend proxy mode (`PROXY_TARGET_URL`)

To debug client code locally against a running remote backend without starting a local server or database:

```bash
PROXY_TARGET_URL=https://backend.example.com/main pnpm dev
```

- Include the remote application's mount path in `PROXY_TARGET_URL` and omit `/api`. Local `APP_BASE_PATH` and the remote mount path can differ (for example `APP_BASE_PATH=/local PROXY_TARGET_URL=http://127.0.0.1:13000/crm pnpm dev`).
- Vite becomes the local entry (using `APP_SERVER_PORT`, default `5173`), proxies API and WebSocket traffic, and rewrites same-origin HTTP and WebSocket `Origin` and `Referer` headers to match the remote target.
- To share this proxy-only Vite server on a LAN, set only `APP_VITE_DEV_HOST=0.0.0.0`. Remember that every request and write operates on the remote backend's live data and permissions.

### Strict startup mode (`NOCOBASE_STRICT_STARTUP=true`)

Run `NOCOBASE_STRICT_STARTUP=true pnpm dev` when diagnosing boot failures or running deterministic automated checks. Strict startup disables automatic restarts on `.env` and `config.yml` edits and bypasses the 30-second reload connection proxy so startup errors fail immediately.

## Diagnostic CLI commands

Run these commands from the application root to inspect configuration, routes, permissions, and plugin wiring without guessing:

| Command | What it inspects |
| --- | --- |
| `pnpm nocobase config get <path> --explain` | Prints effective values and every layer (code default, deployment config, config store, environment variable) with secrets redacted |
| `pnpm nocobase config manifest --section logging` | Shows declared configuration paths, types, and supported enum values for a section |
| `pnpm nocobase commands --json` | Outputs the machine-readable catalog of built-in, `app`, and plugin CLI commands, arguments, flags, and dev-only status |
| `pnpm nocobase openapi check` | Boots offline on temporary SQLite to check application route declarations, schemas, `cliRoute` grouping, and Agent `runToken` / `'x-agent-read-opt-out'` declarations (add `--all` for plugin/framework routes, `--verbose` for full app logs) |
| `pnpm nocobase authorization check` | Statically checks page, action, and resource permission declarations, bindings, translations, and grants without starting the server |
| `pnpm nocobase plugin inspect <plugin> --json` | Checks package installation, dependency placement, Client/Server/CLI registration order, and synchronized Skills without modifying files |

Example debugging sequence:

```bash
pnpm nocobase config get logging.level app.publicOrigin --explain
pnpm nocobase plugin inspect agents --json
pnpm nocobase openapi check --verbose
pnpm nocobase authorization check
```

See [Testing and checks](testing-and-checks.md) and [CLI reference](../../reference/cli.md).

## Stop development processes safely

- **Foreground server**: Press `Ctrl+C` in the terminal running `pnpm dev`.
- **Background server**: Record the exact PID when launching it and send `SIGTERM` only to that PID. If you only know the listening port, find its listener PID and verify that the process's working directory belongs to this project before signaling it; if you cannot verify ownership, leave the process alone.
- **Never use broad pattern kills**: Do not run `pkill -f`, `pgrep | kill`, `killall`, or name/path-matching kills. Development hosts and Runners often run other tasks and dev servers concurrently, and force-killing a server before graceful shutdown (`APP_SHUTDOWN_TIMEOUT_MS`) can leave behind an active database migration lock.
