---
title: Database explorer and audit logs
metaDescription: Integrate read-only schema browsing with @nocobase/app-plugin-database-explorer and business operation auditing with @nocobase/audit and Enterprise @nocobase/app-plugin-audit.
---

NocoBase 3 provides two operational inspection capabilities for application developers and administrators:

- **`@nocobase/app-plugin-database-explorer`** (Community edition) exposes read-only APIs and a typed client for inspecting configured database connections, logical Collections, fields, and physical schemas.
- **`@nocobase/audit`** and **`@nocobase/app-plugin-audit`** (**Enterprise edition**) record who performed which business operation, when, on which records, and whether it succeeded, failed, or was denied. File-based JSON Lines output (`driver: file`) comes from `@nocobase/audit` (included in the default template), while database storage (`driver: database`), the **System settings › Audit logs** UI, retention controls, and Excel exports require the commercial Enterprise plugin `@nocobase/app-plugin-audit`.

For administrator UI usage in **System settings › Data and files › Database** and **System settings › Audit logs**, see [Database](../../../manual/foundation/database.md) and [Audit logs](../../../manual/foundation/audit-logs.md).

## Database explorer (`@nocobase/app-plugin-database-explorer`)

### Register and protect read-only schema APIs

Register `@nocobase/app-plugin-database-explorer/server` and `@nocobase/app-plugin-database-explorer/client` after Authentication and Authorization. The plugin contributes APIs only (no built-in page; the default template ships its own application-owned Database Explorer page).

Both the explorer UI and all four endpoints share `DATABASE_EXPLORER_ACCESS` (`page:database-explorer/access`). System Administrators already hold `page:*/access`; grant `{ resource: { type: 'page', id: 'database-explorer' }, actions: [{ action: 'access' }] }` to let another role inspect schemas.

| Query | Endpoint (`Cache-Control: private, no-store`) |
| --- | --- |
| Configured connections | `GET /api/databaseExplorer/connections` |
| Paginated Collections (`pageSize` 1–500, opaque `pageToken`, optional `refresh=true`) | `GET /api/databaseExplorer/connections/:connection/collections` |
| Logical Collection definition, fields, and resolution warnings | `GET /api/databaseExplorer/connections/:connection/collections/:collection` |
| Physical columns, indexes, keys, and constraints | `GET /api/databaseExplorer/connections/:connection/collections/:collection/physicalSchema` |

Use `DatabaseExplorerClient` from `@nocobase/app-plugin-database-explorer/client` in application pages (`allCollections()` traverses paginated results and reports `truncated` when its limit is reached), or import server helpers (`listConnections`, `listCollections`, `readCollection`, `readPhysicalCollection`, `DATABASE_EXPLORER_PAGE`) from `@nocobase/app-plugin-database-explorer/server`. All four routes are ejectable via `pnpm nocobase plugin eject database-explorer --list` (see [Plugin eject and overrides](plugin-eject.md)).

### Security and read-only boundaries

- Connection summaries use a strict allow-list (name, dialect, management mode) and never expose passwords, user names, hosts, ports, socket paths, SQLite file paths, or TLS credentials. Do not widen that allow-list.
- Database Explorer exposes no write endpoints; schema edits belong in [Migrations and seeds](../database/migrations-and-seeds.md). On a managed connection, the first Collection read may initialize internal `__nocobase_collection_metadata` bookkeeping without altering business tables.

## Audit logs (`@nocobase/audit` and Enterprise `@nocobase/app-plugin-audit`)

### Record business operations with `describeAudit`

Attach `describeAudit(...)` from `@nocobase/audit` to server business routes alongside your existing authentication, authorization, and validation middleware (see [Routes and APIs](../server/routes-and-apis.md)):

```ts
import { describeAudit } from '@nocobase/audit';

const auditProductUpdate = describeAudit({
  action: 'products.update',
  resource: 'products',
  operationName: {
    ns: 'my-app',
    key: 'audit.products.update',
    defaultValue: 'Update a product',
  },
  target: (context) => ({
    collection: 'products',
    key: context.req.param('id'),
  }),
  captureBody: false,
});

router.patch('/products/:id', auditProductUpdate, ...productUpdateHandlers);
```

- Return record identifiers (not full business rows) from `target`, or use `resolveTargets` when a new primary key exists only after creation succeeds.
- Use `describeAudit(false)` to explicitly exclude routes (such as configuration updates that record their own value-free audit event).
- Translate `operationName` keys in **both** `client/locales/` (for list/detail screens) and `server/locales/` (for server-generated Excel exports), using your application's `package.json` `name` (or the owning plugin package name) as `ns`.

### Configure transports and redaction in `config.yml`

`audit.transports` fans out each audit record to every configured destination:

```yaml
audit:
  enabled: true
  autoDetect: false
  captureBody: false
  retentionDays: 180
  transports:
    history:
      driver: database
    localFile:
      driver: file
      options:
        path: audit/events.jsonl
        maxFileSizeMB: 50
        retentionDays: 180
  redact:
    fields: [identityNumber, appSecret]
    paths:
      - payload.profile.mobile
      - data.payload.profile.mobile
```

- **`driver: database`** (Enterprise `@nocobase/app-plugin-audit`): stores records in the application database for querying, filtering, and Excel `.xlsx` exports. Configure only one database transport per application to avoid duplicate writes. Retention is controlled through `audit.retentionDays` (`AUDIT_RETENTION_DAYS` or dynamic config; the legacy `auditSettings` table is no longer read).
- **`driver: file`** (`@nocobase/audit`, no commercial plugin needed): writes rotating UTC-dated JSON Lines files with independent `maxFileSizeMB` (default `50`) and `retentionDays` (default `180`). Multi-instance deployments must use separate output paths or prefixes.
- **Sensitive data redaction**: Built-in redaction masks passwords and tokens with `******`. Enable `captureBody: true` only on routes that genuinely need body capture (remove global `captureBody: false` first), and layer route-level `redact: { fields, paths }` alongside application-level `audit.redact`.

![Audit detail with sensitive fields masked and ordinary values preserved](https://static-docs.nocobase.com/v3/core/audit-logs/redacted-detail.png)

### Permissions, exports, and customization (Enterprise `@nocobase/app-plugin-audit`)

Install and register `@nocobase/app-plugin-audit/client` and `@nocobase/app-plugin-audit/server` and run migrations to enable **System settings › Audit logs**:

![Audit log list showing filters, affected objects and outcomes](https://static-docs.nocobase.com/v3/core/audit-logs/list.png)

![Audit log details showing the actor, affected record and result](https://static-docs.nocobase.com/v3/core/audit-logs/detail.png)

- **Authorization**: Page access is `pageAccess('settings.auditLogs')`; actions are `actionAccess('audit.logs', 'read' | 'manage' | 'export')`. `manage` (retention settings) is `humanOnly` and refuses API keys; updating retention requires a non-empty config `revision`. Only the requesting user can download a completed export (24-hour link; Excel exports exclude request/response bodies).
- **Ejectable pages and routes**: Run `pnpm nocobase plugin eject audit --list` to customize `auditLogs`, `auditLogsList`, `auditLogDetail`, `auditLogsSettings`, `auditExportDownload`, or any of the eight `/api/audit*` route units. Reuse `@nocobase/app-plugin-audit/client/page-kit` and `@nocobase/app-plugin-audit/server/route-kit` (preserving date-range checks via `safeExtend()`).

## Scenarios and Coding Agent prompt

### Example: add product auditing with redaction alongside schema diagnostics

```text
1. Verify @nocobase/app-plugin-database-explorer is registered after Authentication
   and Authorization, and confirm DatabaseExplorerClient pages enforce
   DATABASE_EXPLORER_ACCESS, handle opaque pageToken and truncated search results,
   and expose no connection secrets or write controls.
2. Add describeAudit declarations from @nocobase/audit to product create, update,
   and delete routes (using resolveTargets on create and redacting sensitive fields).
   Add translated operationName entries to both client/locales/ and server/locales/.
   Configure audit.transports in config.yml (driver: database if Enterprise
   @nocobase/app-plugin-audit is licensed and registered, plus driver: file if
   needed), keeping captureBody disabled unless explicitly required.
Verify ordinary-user 403 denials on both capabilities, redacted audit details,
and translated operation names across languages.
```

## Constraints and verification

- **Keep Database Explorer read-only and secret-free**: test anonymous/denied calls (`403 DATABASE_EXPLORER_FORBIDDEN`), unavailable connections (`503`), missing Collections (`404`), and multi-page traversal.
- **Do not duplicate framework audits or log secrets**: avoid auditing ordinary read queries unless required, never log raw credentials or API keys, and test successful, failed, and denied operation outcomes.
- **Verify Enterprise licensing and migrations separately**: confirm whether an application uses file-only `@nocobase/audit` or full Enterprise `@nocobase/app-plugin-audit`, and run `pnpm nocobase plugin eject --check` if any audit units are ejected.

Related guides: [Database engine](../../framework/database-engine.md), [Migrations and seeds](../database/migrations-and-seeds.md), [Routes and APIs](../server/routes-and-apis.md), [Dynamic config, appearance, and i18n](config-appearance-and-i18n.md), [Managing plugins](plugin-management.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
