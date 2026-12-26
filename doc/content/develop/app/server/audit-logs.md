---
title: Audit logs
metaDescription: "Record and govern business audit events in NocoBase 3 with Community @nocobase/audit (describeAudit, redaction and bounds, backpressure, JSONL file transport, custom drivers) and Enterprise @nocobase/app-plugin-audit (database driver, risk: high settings permissions, scoped API keys, and private-disk async Excel exports)."
---

Audit logs in NocoBase 3 capture who performed a sensitive or mutating operation, when it ran, which records were targeted, and whether the outcome was `success`, `failure`, or `denied`.

For the administrator guide to **System settings › Audit logs**, see [Audit logs](../../../manual/foundation/audit-logs.md).

## Community and Enterprise split

| Package | Edition and policy | Core capabilities |
| --- | --- | --- |
| `@nocobase/audit` (`.`, `./runtime`, `./locales`) | Community (`AuditProvider` wired in `server/app.ts`; `defineAuditConfig()` in `server/config/index.ts`) | `describeAudit`, `auditRecordKey`, `auditServiceToken`, built-in `file` JSON Lines rotating archive, redaction/truncation bounds, delivery backpressure, and custom transport drivers |
| `@nocobase/app-plugin-audit` | **Enterprise** (`edition: "enterprise"`, `pluginPolicy: "do-not-preinstall"`) | Database storage (`driver: 'database'`), `auditStoreToken` / `auditExportsToken`, 8 ejectable management/query routes, daily retention cleanup schedule, private-disk async Excel exports, and the `audit.storage` cluster check |

Note that `@nocobase/audit` is a standalone library—there is no `@nocobase/app-server/audit` subpath.

## Recording business audit events (@nocobase/audit)

### Declaring route audits and target resolution with describeAudit

Attach `describeAudit()` middleware to custom HTTP routes to record structured `AuditEvent` entries. `describeAudit` accepts either a static options object or a dynamic function `(ctx) => AuditRouteOptions`:

```ts
import { Hono } from 'hono';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { defineApiRoutes } from '@nocobase/app-server/router';

export default defineApiRoutes(() =>
  new Hono().post(
    '/orders/:id/refund',
    describeAudit({
      resource: 'orders',
      action: 'refund',
      operationName: 'Refund order',
      operationNameI18n: { ns: 'orders', key: 'audit.refundOrder' },
      resolveTargets: (c, result) => [
        {
          collection: 'orders',
          key: auditRecordKey(c.req.param('id') ?? result.body?.data?.id),
        },
      ],
      captureBody: false,
    }),
    async (c) => {
      // Execute refund logic
      return c.json({ data: { id: c.req.param('id'), status: 'refunded' } });
    },
  ),
);
```

- Creation routes (where the record ID does not exist before execution) extract target keys from the handler response via `resolveTargets(c, result)`.
- Provide localized labels through `operationNameI18n: { ns, key }` with matching keys in `server/locales/` and `client/locales/`.
- Client IP extraction respects `auth.advanced.ipAddress.trustedProxies` and `auth.advanced.ipAddress.ipAddressHeaders`.

### Automatic audit coverage, auth attempts, and idempotency replays

Beyond explicit `describeAudit()` routes, the runtime handles three common cases automatically:

- **Automatic mutations**: generated Repository write routes (`createOne`, `updateOne`, `deleteOne`, with `captureBody: false`) and dynamic config store updates are audited automatically, while ordinary read queries are not.
- **Idempotency replay skipping**: requests answered from idempotency cache (`Idempotency-Replayed: true`) are skipped so one business mutation never produces duplicate audit rows.
- **Authentication attempts**: pass `authenticationAttempt: true` on sign-in or credential routes so failed attempts record `outcome: 'failure'` (rather than `'denied'`) and strip actor identity details and request/response snapshots.

### Redaction rules, payload truncation, and backpressure limits

Built-in safety bounds keep audit logging fast and secret-free:

- **String scrubbing and custom rules**: automatically scrubs `Bearer` / `Basic` tokens, JWTs, URL userinfo/query/fragment segments, and webhook tokens, in addition to custom `audit.redact` rules.
- **JSON body capture limits**: body capture runs only for JSON content types when `captureBody: true` is set, bounded by `256 KiB` raw read, `16 KiB` snapshot, `1` s read timeout, and depth `32` (marking truncated payloads with `$auditTruncated: true`). Leave `captureBody: false` unless explicitly needed.
- **Target and role caps**: up to `64` targets and `256` roles per event.
- **Delivery backpressure**: each destination enforces a `1` s per-write timeout and a queue ceiling of `64` pending writes. Overflow events are dropped with 60-second rate-limited warnings so degraded audit storage never blocks business traffic.

### Configuring file transport and custom drivers

The built-in `file` transport can run standalone or alongside additional destinations in `config/config.yaml`:

```yaml
audit:
  retentionDays: 180 # default 180 days (range 7..3650; read at startup by file transport)
  transports:
    - name: localArchive
      driver: file
      options:
        path: storage/audit/audit.jsonl
        maxFileSizeMB: 50
        retentionDays: 180
```

- **Rotation and permissions**: rotates by UTC date and `maxFileSizeMB` (default `50`) as `<stem>.<YYYY-MM-DD>.<000000>.jsonl` with `0o700` directories and `0o600` files. Relative paths must remain inside `storage/`.
- **Custom drivers and actor resolvers**: resolve `auditServiceToken` from `@nocobase/audit` and call `registerDriver(driver)` (for external SIEMs or object archives) or `registerActorResolver(resolver)`.

## Enterprise database auditing and exports (@nocobase/app-plugin-audit)

### Enabling the database driver, retention, and daily cleanup

For searchable database storage, live retention settings, and Excel exports, enable the Enterprise plugin **`@nocobase/app-plugin-audit`** (`edition: "enterprise"`, `pluginPolicy: "do-not-preinstall"`).

Register the plugin in `server/plugins.ts` and add `driver: database` in `config/config.yaml` (optionally alongside `driver: file`):

```ts
// server/plugins.ts
import auditPlugin from '@nocobase/app-plugin-audit/server';

export default [
  // ...other plugins
  auditPlugin,
];
```

```yaml
audit:
  retentionDays: 180
  transports:
    - name: primaryDb
      driver: database
    - name: localArchive
      driver: file
      options:
        path: storage/audit/audit.jsonl
```

- **No `options` allowed on `driver: database`**: supplying an `options` object for the database transport throws at startup.
- **Daily UTC purge**: schedules `0 3 * * *` (UTC) to purge expired database rows and export artifacts.
- **Tokens**: `@nocobase/app-plugin-audit/server/tokens` exports `auditStoreToken` and `auditExportsToken` for extensions and ejected routes.

### Management routes, risk: high permissions, and scoped API keys

The plugin registers page access `pageAccess('settings.auditLogs')` and resource `audit.logs` (`surface: 'settings'`) with three actions: `read`, `export` (`risk: 'sensitive'`), and **`manage` (`risk: 'high'`)**.

All 8 routes are ejectable (`pnpm nocobase plugin eject audit`), send `Cache-Control: private, no-store`, and authenticate via `authenticationToken.required({ scopedKeys: true })`:

| Permission action | Routes | Behavior |
| --- | --- | --- |
| `audit.logs/read` | `GET /api/audit/logs`, `GET /api/audit/logs/:id`, `GET /api/audit/filterOptions` | Window capped at `page × pageSize <= 10_000` (`AUDIT_LIST_WINDOW`); `pageSize` `1..100` (default `20`) |
| `audit.logs/manage` (`risk: 'high'`) | `GET /api/audit/settings`, `PATCH /api/audit/settings` | Both require `manage` and use `credentialRouteSecurity`; `PATCH` updates `retentionDays` or accepts `restore: true` and requires current `revision` (`409 CONFIG_REVISION_CONFLICT` on mismatch) |
| `audit.logs/export` (`risk: 'sensitive'`) | `POST /api/audit/exports`, `GET /api/audit/exports/:id/meta`, `GET /api/audit/exports/:id` | Starts async exports, checks readiness, and downloads artifacts |

> **API keys and Agents**: at runtime `audit.logs/manage` is `risk: 'high'` (not `humanOnly`). Scoped API keys explicitly ticked for `audit.logs/manage` and "Same as me" keys are accepted, whereas Agents following their person exclude all `risk: 'high'` actions.

### Private-disk async Excel exports and cluster checks

- **Async export flow**: `POST /api/audit/exports` is rate-limited, returns HTTP `202`, generates an `.xlsx` file via [Background jobs](jobs.md) (omitting request/response snapshots), and notifies the requester through the in-app inbox. Exports expire after `24` hours and are downloadable only by the requesting user.
- **Private disk requirement**: exports require a **private** `@nocobase/drive` disk without a public `url`. In multi-instance deployments, configure shared storage (S3 / OSS); the plugin's `audit.storage` cluster readiness check warns when a cluster targets a local disk.

## Verification and testing

Cover four checks when testing audit integrations:

1. Confirm `success`, `failure`, and `denied` outcomes are all recorded accurately, and idempotency replays (`Idempotency-Replayed: true`) are skipped.
2. Verify unauthorized callers receive `403` on query, settings, and export endpoints, and stale revisions on `PATCH /api/audit/settings` return `409 CONFIG_REVISION_CONFLICT`.
3. Verify built-in scrubbing and custom `redact` rules keep tokens, passwords, and `authenticationAttempt` payloads out of persisted records.
4. If Enterprise audit units were ejected, run `pnpm nocobase plugin eject --check` to confirm override registrations stay valid.
