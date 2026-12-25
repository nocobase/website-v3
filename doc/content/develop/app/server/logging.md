---
title: Logging
metaDescription: "Configure structured server logging in NocoBase 3 with @nocobase/logging and loggingToken, including live level updates, file rotation and permissions, HTTP request logging, and two-layer Pino + sanitizeLog redaction."
---

NocoBase 3 wraps Pino in `@nocobase/logging`, wired by `LoggingProvider` in `@nocobase/app-server/logging` as the container singleton `loggingToken`. It handles structured JSON Lines log files, console formatting, HTTP request logging, and layered secret redaction.

## Core architecture and default config

### Resolving loggingToken and deriving child loggers

Resolve `loggingToken` from `@nocobase/app-server/logging`, call `getLogger(source)` to obtain a named source logger (recorded in the `logger` field; defaults to `'system'` when omitted), and derive request- or job-scoped child loggers with `.child(...)`:

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { getRequestId } from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersProvider extends ServiceProvider {
  public readonly name = 'app/orders';

  public override async boot(): Promise<void> {
    const logging = this.app.container.resolve(loggingToken);
    const ordersLog = logging.getLogger('orders');

    ordersLog.info({ stage: 'boot' }, 'Orders provider initialized');

    // Inside a route handler or job, attach correlation fields via child():
    // const reqLog = ordersLog.child({ requestId: getRequestId(c), orderId });
    // reqLog.info({ amountCents }, 'Order paid');
  }
}
```

During boot, `LoggingProvider` binds base fields (`service: 'app'`, `appId: app.appName`, plus any hosted runtime policy bindings), attaches `logging.getLogger('config')` to the config store, and flushes/closes streams during `shutdown()`.

### Levels, file rotation, console output, and live reload

The default template declares logging options and validation rules in `server/config/logging.ts`:

```yaml
logging:
  level: info
  console:
    enabled: true
    pretty: true # defaults to NODE_ENV !== 'production'
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  loggers:
    request:
      file:
        name: request
```

Key configuration rules:

- **Env override and live reload**: `APP_LOG_LEVEL` maps to `logging.level`. The config sets `apply: { '*': 'restart', level: 'live' }` with `liveMode: 'subscribe'` so updating `logging.level` takes effect **immediately** (unless a hosted multi-app runtime locks `runtimeLogging.level`). Changes to `console.*` or `file.*` require a restart.
- **Supported levels**: built-in `loggerLevels` (`fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`) plus any level declared in `logging.customLevels`.
- **File toggle and directory**: in standalone apps, `logging.file.enabled` defaults to `true`, is writable, and can be set to `false` (and `file.directory` can be overridden). Only hosted `runtimeLogging` locks the directory to `storage/logs` and enforces host policy.
- **Per-source routing and CLI streams**: `logging.loggers.<source>` routes individual sources (such as `request`) to dedicated file stems or levels. During CLI execution, `console.stream` switches to `stderr` automatically so `--json` stdout stays clean.
- **Pretty console filtering**: when `console.pretty: true`, `INFO` logs from `logger === 'request'` omit verbose `req`, `res`, and `requestId` objects in console output while keeping them in JSON Lines files and showing them on `DEBUG`, `WARN`, and `ERROR`.

### File permissions, size caps, and long-line truncation

`@nocobase/logging` enforces storage safety automatically:

- **Naming and permissions**: log files write to `storage/logs/` as `<name>.<YYYY-MM-DD>.<000000>.log` (UTC date + 6-digit zero-padded sequence). Directories use mode `0o700`, files use `0o600`, and **symlink log directories are rejected**.
- **Integer and size constraints**: `file.retentionDays`, `file.maxFileSizeMB`, and `file.maxTotalSizeMB` must be positive safe integers with `maxFileSizeMB <= maxTotalSizeMB`.
- **Oversized line compaction**: entries exceeding `32 KiB` after serialization are compacted with `truncated: true` while preserving correlation fields (`requestId`, `logger`, `appId`, `workflowId`, etc.).

## HTTP request logging and two-layer redaction

### requestLoggingMiddleware scope and allowlists

`@nocobase/app-server/logging` exports `requestLoggingMiddleware` and `requestLogger(options)`:

- **Scope**: skips non-`/api` paths and `/api/healthz`.
- **Safe route path and caller hint**: logs the matched route pattern `safePath` (never the raw URL with potential secret query parameters), `caller` (`runner`, `agentRun`, `cli`, `mcp`, `apiKey`, `browser`, or `anonymous`), `res.status`, `res.contentLength`, and `durationMs`.
- **Allowlisted params and headers**:
  - `req.params` is redacted when rejected; `req.query` keeps only allowlisted keys (up to 20 keys, values ≤ 100 chars, matching pagination/short/ID rules) and drops disallowed query entries.
  - On `DEBUG` request-start logs and `>= 400` completions, only allowlisted headers are logged: `x-role`, `x-hostname`, `x-timezone`, `x-locale`, `x-authenticator`, `x-data-source`, `x-request-source`, `referer` (origin only), and `user-agent`.

### Pino default redaction and non-disableable sanitizeLog

Server logging applies **two independent redaction layers**:

1. **Layer 1: Pino `defaultRedactPaths`**
   - Top-level and single-level wildcard `*.<field>` paths cover exactly 7 fields: `password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey`, and `secret`.
   - Header paths are **exact paths** (not `headers.*` wildcards): `headers.authorization`, `headers.Authorization`, `headers.cookie`, `headers.Cookie`, `req.headers.authorization`, `req.headers.Authorization`, `req.headers.cookie`, and `req.headers.Cookie`.
2. **Layer 2: Non-disableable `sanitizeLog()`**
   - Runs inside both the `err` serializer and `serializeJournalEntry()` on every file and console write.
   - Scrubs secret-like keys, PEM private keys, `Bearer` / `Basic` tokens, URL credentials, and common token prefixes (`sk-`, `ghp_`, `github_pat_`, `glpat-`, `xox*-`, `npm_`, `fg*_`).
   - Setting `logging.redact: false` disables only Pino's Layer 1 `redact`; **`sanitizeLog()` always stays active**.

## Programmatic control, custom transports, and testing

Additional APIs on `Logging` and `@nocobase/logging`:

- `logging.setLevel(level, loggerName?)`: change the global or per-source log level at runtime.
- `logging.flush()` / `logging.close()`: flush pending buffers and close output streams.
- `createDiagnosticLogger()` and `readJournal()` (cursor pagination with a 5-minute TTL and 256 KiB read budget).
- **Custom Pino `transport` caveat**: configuring `logging.transport` ignores `logging.file` and `logging.console` (printing a `stderr` warning), and hosted `runtimeLogging` strips custom `transport` entries completely.

Verify redaction and logger behavior in unit tests using `createSilentLoggingConfig()`, `createLogging()`, and `sanitizeLog()`:

```ts
import { describe, expect, it } from 'vitest';
import { sanitizeLog } from '@nocobase/logging';

describe('log sanitization', () => {
  it('scrubs bearer tokens and secret prefixes unconditionally', () => {
    const sanitized = sanitizeLog({
      headers: { authorization: 'Bearer secret-token-123' },
      note: 'leaked key sk-live-abcdef123456',
    });

    const text = JSON.stringify(sanitized);
    expect(text).not.toContain('secret-token-123');
    expect(text).not.toContain('sk-live-abcdef123456');
  });
});
```
