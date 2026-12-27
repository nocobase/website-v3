---
title: Logging
metaDescription: "Use @nocobase/logging and loggingToken in NocoBase 3 server apps step by step: acquire named and child loggers, correlate requestId, understand two-layer secret redaction, adjust logging.level live, and configure config.yml file rotation and custom Pino transports."
---

NocoBase 3 wraps Pino in `@nocobase/logging`, wired by `LoggingProvider` as the container singleton `loggingToken` to handle structured JSON Lines file logs, console output, HTTP access logs, and sensitive field redaction.

The default template already registers `LoggingProvider` and `requestLoggingMiddleware` in `server/app.ts` and preconfigures rolling file and console outputs in `server/config/logging.ts`. **No extra setup is needed during development: resolve `loggingToken` directly to write structured logs.**

> [!TIP]
> This guide covers **application runtime logs** used by developers and operators for troubleshooting. For business records used in security compliance, actor accountability, and data change trails, use [Audit logs](audit-logs.md). For custom configuration sections and live reload, see [Configuration](configuration.md).

## Quick start: write structured logs and correlate requests

### 1. Acquire a named logger and derive child loggers

Call `logging.getLogger(source)` to get and cache a named Pino `Logger` (automatically recording `logger: source`, or `'system'` when omitted). Follow Pino's convention: **pass the structured fields object first and a short static message second**, and place error objects under the `err` key for automatic stack extraction and redaction:

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // Derive a child logger for this business operation to avoid repeating fields on every entry
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Processing order payment');

  try {
    // Perform charge and update order status
    log.info({ status: 'paid' }, 'Order payment completed');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Order payment failed');
    throw err;
  }
}
```

### 2. Propagate `requestId` in HTTP routes

The framework does not attach a `Logger` instance to Hono's `c.var`. In custom routes, resolve `loggingToken` from the container to get a named `Logger`, and retrieve the current request ID with `getRequestId(c)` exported from `@nocobase/app-server/router` to link business logs with framework-recorded HTTP access logs:

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

For full production endpoint patterns covering authentication, authorization, and validation, see [Routes](routes.md). To inject `Logger` through a constructor in a `ServiceProvider`, see [Services and container](services-and-container.md).

## Core mechanics and safety boundaries

### Log levels and single-line size cap

Built-in levels ordered from highest to lowest severity are `fatal`, `error`, `warn`, `info` (default), `debug`, `trace`, and `silent` (disabled). Additional custom levels can be declared via `logging.customLevels`.

- **Do not interpolate dynamic values into message strings**: place IDs, statuses, and durations in the structured fields object so they can be searched and aggregated. Base fields (`time`, `level`, `logger`, `service`, `appId`) are injected automatically by the framework.
- **Single-line `32 KiB` overflow protection**: built-in file and console outputs automatically compact any serialized entry exceeding `32 KiB` and mark it with `truncated: true` (retaining only core metadata, trimmed error stacks, and key correlation fields). Never log full request bodies or large arrays directly.

### Automatic HTTP access logging and `requestId`

The framework automatically mounts `requestIdMiddleware()` on the `/api` router, and the default template registers `requestLoggingMiddleware` on the root router in `server/app.ts` (recording only `/api` and `/api/*`):

- **`requestId` propagation**: reuses a valid incoming `x-request-id` header or generates a UUID automatically. The same value is written to access logs, echoed in the `x-request-id` response header, and included in `error.requestId` on `ApiError` responses.
- **Status-based log levels**: automatically logs `/api` and `/api/*` requests (skipping non-API paths and `/api/healthz`, using logger source `'request'`): request start at `debug`, `< 400` at `info`, `400..499` at `warn`, and `>= 500` or thrown exceptions at `error`.
- **Path and parameter protection**: `req.path` records only the Hono route pattern (such as `/api/orders/:id`), never raw URLs that may contain tokens. Route and query parameters undergo allowlist and sensitive-name checks: disallowed `req.params` values are replaced with `'[REDACTED]'`, and disallowed `req.query` entries are dropped. Controlled allowlisted request headers are logged only on `debug` or `>= 400`.

### Two-layer automatic secret redaction

Server logging enables two independent redaction layers by default to prevent accidental credential leaks:

1. **Layer 1: Pino `redact`** (26 built-in default paths): covers top-level and single-level nested `password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey`, and `secret`, as well as top-level and request-header `authorization` and `cookie` (covering both lowercase and capitalized forms). Custom `redact` rules are automatically merged with the built-in paths rather than overwriting them.
2. **Layer 2: Mandatory redaction in built-in outputs and the `err` serializer (`sanitizeLog()`)**: enforced at the built-in file/console write and error serialization boundaries, remaining active even if `logging.redact: false` is configured. It recursively scrubs sensitive key names (while preserving usage counter keys such as `inputTokens`, `maxTokens`, and `tokensUsed`), PEM private keys, `Bearer` / `Basic` tokens, URL credentials, and common API token prefixes.

> [!WARNING]
> Configuring a custom Pino `transport` bypasses the built-in file and console output pipeline, leaving only Layer 1 Pino `redact` and `err` serializer redaction in place. Never set `logging.redact: false` when using a custom `transport`, and ensure downstream log collection pipelines handle redaction properly.

## Production configuration and live tuning

### `config.yml` configuration and default template differences

The default template's `server/config/logging.ts` presets `level: 'info'`, enables rolling file logs (`storage/logs`, prefix `app`, 7-day retention, 10 MB per file, 500 MB total), and routes `request` access logs to a dedicated file prefix. In code, `console.pretty` defaults automatically based on `NODE_ENV !== 'production'`.

> [!NOTE]
> The template's `config.example.yml` targets production deployments and explicitly sets `console.pretty: false`. If you copy it directly to `config.yml` for local development, the console also outputs JSON lines; change `console.pretty` to `true` or remove that entry to restore human-readable output.

Override settings in `config.yml` for production as needed, or split high-volume modules into dedicated log files:

```yaml
# config.yml production override example
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| Option | Default | Apply mode | Description |
| --- | --- | --- | --- |
| `level` | `'info'` | Live update (`live`) | Mapped from environment variable `APP_LOG_LEVEL` |
| `console.enabled` / `pretty` | `true` / `true` in dev | Restart required | When `pretty: true`, `INFO` logs from `request` omit verbose details in console output (file logs remain complete) |
| `console.color` | Auto (`FORCE_COLOR` > `NO_COLOR` > `isTTY`) | Restart required | Effective only when `console.pretty: true` |
| `file.enabled` | `true` | Restart required | When set to `false` globally, per-source `loggers.<source>.file.enabled: true` cannot re-enable file output |
| `file.directory` / `name` | `storage/logs` / `'app'` | Restart required | Hosted multi-app environments lock the directory to `storage/logs`; `name` allows only `[a-zA-Z0-9_-]+` |
| `file.retentionDays` | `7` | Restart required | Retention period in days for archived log files (positive integer) |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | Restart required | Per-file size cap and total directory size cap (the former must be `<=` the latter) |
| `loggers.<source>` | Only `request` split by default | Restart required | Per-source overrides for `level`, `enabled`, `base`, `redact`, and `file` (per-source `file` supports only `enabled`, `name`, and `directory`; multiple sources may share the same `file.name`) |

- **CLI output isolation**: when running commands through the application CLI, console logs switch to `stderr` automatically so `--json` standard output stays clean.
- **Deprecated fields**: legacy `logging.default`, `logging.pretty`, and `logging.file.maxSizeMB` are deprecated and emit warnings; use `getLogger(name)`, `logging.console.pretty`, and `logging.file.maxTotalSizeMB` instead.

### Temporarily adjusting the log level online

Only `logging.level` supports live reload (updates apply immediately to existing and future enabled loggers). During live troubleshooting, temporarily raise the level to `debug` via the config CLI (see [CLI reference](../../reference/cli.md)):

```bash
# Inspect the active source to verify whether APP_LOG_LEVEL or hosted policy shadows it
pnpm nocobase config get logging.level --explain --json

# Temporarily switch to debug (takes effect immediately without restart)
pnpm nocobase config set logging.level=debug --target store

# Revert the override after troubleshooting to restore the baseline level
pnpm nocobase config unset logging.level --target store
```

If `APP_LOG_LEVEL` is set in the environment or a hosted multi-app runtime enforces a logging policy, changes in the runtime store are shadowed by the higher-priority source.

## Advanced: file rotation, custom transports, and programmatic control

### Built-in file rotation and programmatic control

- **Built-in rolling archives**: files are named `<name>.<YYYY-MM-DD>.<000000>.log`. Restarts automatically resume writing to the latest file for the current day. Size is checked before each write to prevent cap overruns and truncation, and older files exceeding `retentionDays` or `maxTotalSizeMB` are asynchronously pruned by modification time (always keeping the currently active file).
- **Programmatic level control and unit testing**: call `logging.setLevel(level, loggerName?)` to change levels dynamically at runtime (`LoggingProvider.shutdown()` automatically flushes and closes file streams on shutdown). In unit tests, use `createSilentLoggingConfig()` exported from `@nocobase/logging` to keep test output quiet (see [Testing](../testing.md)).

### Custom Pino transports

To forward logs to external collectors such as OpenTelemetry or Loki, configure a standard Pino transport under `logging.transport` or `logging.loggers.<source>.transport` (`destination` and `file` support the `{logger}` placeholder):

```yaml
# config.yml custom Pino transport example (standalone deployments only)
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

Keep three constraints in mind when using a custom `transport`:

- It takes over and ignores the logger's built-in `file` and `console` outputs;
- The underlying stream must be closeable (implementing `end()` and `once()`);
- **In hosted multi-app environments, host policy automatically strips custom transports**, falling back to built-in outputs.

## Related documentation

- [Audit logs](audit-logs.md): business write compliance trails, redaction and truncation, and Enterprise database auditing
- [Configuration](configuration.md): config file precedence, environment variable mapping, and live reload
- [Configuration reference](../../reference/configuration.md): `logging` and full configuration section index
- [Routes](routes.md): `getRequestId`, `ApiError`, and custom business endpoint patterns
- [Services and container](services-and-container.md): injecting `Logger` into services and `ServiceProvider` lifecycle
- [Service tokens](../../reference/service-tokens.md): `loggingToken` and core service token import paths
- [Testing](../testing.md): isolated test environments and server unit testing patterns
