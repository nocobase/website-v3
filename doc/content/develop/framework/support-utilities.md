---
title: "Caching, storage drives, logging, and IDs"
metaDescription: Reference for @nocobase/caching, @nocobase/drive, @nocobase/logging, and @nocobase/snowflake host services, configuration, and operational boundaries.
---

NocoBase 3 exposes four shared server support utilities through host service Tokens: `@nocobase/caching` (`cachingToken`), `@nocobase/drive` (`driveManagerToken`), `@nocobase/logging` (`loggingToken`), and `@nocobase/snowflake` (`idGeneratorToken`). Applications and plugins reuse these host instances rather than creating standalone services per request.

## Caching

`@nocobase/caching` provides namespaced caches, counters, and Bloom filters. Applications share the host instance through `cachingToken` from `@nocobase/app-server/caching`. Caches accelerate reads and are not authoritative business storage.

### Application and plugin integration

The caching Provider creates a shared service from application configuration. An application or plugin server Provider can call this helper with `app.container`, then pass the cache to a business service:

```ts
import { cachingToken } from '@nocobase/app-server/caching';
import type { ServiceResolver } from '@nocobase/service-provider';

export function orderSummaryCache(container: ServiceResolver) {
  return container.resolve(cachingToken).getCache({
    namespace: '@example/orders:summary',
    defaultTtl: '30s',
  });
}
```

Read through `cache.wrap(key, loader)` and invalidate affected keys after data changes commit. Applications and plugins must not dispose of host Caching themselves; creators own cleanup only for standalone instances.

### Cache reads, namespaces, and other capabilities

This standalone example uses the default memory driver:

```ts
import { createCaching } from '@nocobase/caching';

const caching = createCaching();
const cache = caching.getCache({ namespace: 'orders:summary', defaultTtl: '30s' });
try {
  const summary = await cache.wrap('today', async () => ({ count: 3 }));
  console.log(summary.count);
  await cache.delete('today');
} finally {
  await caching.dispose();
}
```

Application plugins resolve host Caching instead of creating and disposing an instance per request. `get()` returns `undefined` on a miss; `set()` writes, `delete()` invalidates, and `take()` reads and removes. `wrap()` loads missing data and coalesces concurrent loads for a key within this process. Numeric TTL values are milliseconds; configuration also accepts strings such as `30s`. Invalidate or update on writes rather than relying solely on expiration for correctness-sensitive reads.

Namespaces separate modules, not tenants, users, or permission scopes automatically. Include those dimensions in keys for filtered data, or cache only public data with no permission variation. Invalidate affected entries when permissions change.

Provider initialization options are fixed on first use; incompatible settings fail. The built-in `memory` driver is process-local. Register custom drivers with `registerCachingDriver()`; changing a string to `redis` cannot install a missing driver.

`getCounter()` supports atomic increments and applies TTL when first created. `getBloomFilter()` supports probabilistic membership checks. A positive Bloom result can be false and still requires authoritative lookup.

`wrap()` coalescing is not a distributed lock and cannot guarantee a payment or stock mutation runs once. Keep business constraints and transactions in the database. Hosts dispose Providers on shutdown; standalone callers own `dispose()`.

## File storage and drivers

`@nocobase/drive` provides storage drivers. The host exposes a manager through `driveManagerToken` from `@nocobase/app-server/drive`. The file plugin adds records, uploads, downloads, and access control.

### Configuring disks

```ts
// server/config/drive.ts
import { defineAppConfig } from '@nocobase/app-server/config';
import type { AppDriveConfig } from '@nocobase/drive';

export default defineAppConfig<AppDriveConfig>(({ paths }) => ({
  default: 'local',
  disks: {
    local: {
      driver: 'fs',
      location: paths.storage('files'),
      visibility: 'private',
    },
  },
}));
```

`default` selects a disk and `disks` declares the available ones. Resolve the manager, select `drive.use('local')`, and call the disk's file methods. Business configuration can reference disk names, so update those references when renaming a disk.

| Driver | Main settings | Use |
| --- | --- | --- |
| `fs` | `location`, `visibility`, optional `url` | Local or mounted shared filesystem |
| `s3` | bucket, region, credentials, optional endpoint | S3 and compatible services |
| `oss` | bucket, region, credentials | Alibaba Cloud OSS, including supported RAM Role configuration |

Provide server credentials through configuration and environment variables, never the browser. Generate and validate file keys in the business layer; never treat raw user input as an absolute filesystem path.

### File operations in applications and plugins

The application supplies disk configuration. Applications and plugins resolve the same manager Token. This helper writes business-generated text to the default disk:

```ts
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { ServiceResolver } from '@nocobase/service-provider';

export async function writeOrderExport(
  container: ServiceResolver,
  key: string,
  content: string,
): Promise<string> {
  const disk = container.resolve(driveManagerToken).use();
  await disk.put(key, content);
  return key;
}
```

Generate `key` on the server, for example `exports/orders/<id>.csv`, and retain the disk name and file key for later lookup. `get(key)` reads content and `delete(key)` removes the file. Authorize the business operation before creating an export.

This helper only writes a storage object. It creates neither a file-plugin record nor a public URL. Use the file plugin for complete upload, record, and access workflows. Plugins reuse host disk configuration instead of creating a manager per request.

### Storage boundaries, deployment, and testing

`visibility: 'private'` does not configure OS permissions or protect a publicly exposed HTTP directory. `url` builds URLs without mounting a download endpoint. The default filesystem driver has no built-in signed download or upload URLs. For private files, use the file plugin's authorized download API or enforce identity and resource checks in your own route. Object-store signing depends on the driver; disks do not all have identical capabilities.

The host prepares configured filesystem directories during startup; standalone callers prepare their own storage. Multiple instances need a shared volume or object storage.

`storage/files` is business data. Back it up together with database file metadata. Deleting metadata does not delete an object, or vice versa; plan retries and orphan cleanup. Test with temporary disks or fakes rather than real files. See [Plugin management](../app/capabilities/plugin-management.md) for application-level features.

## Logging

`@nocobase/logging` provides structured records, source labels, outputs, and rotation. Resolve `loggingToken` from `@nocobase/app-server/logging` in an application.

### Structured business context and shared logging

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import type { ServiceResolver } from '@nocobase/service-provider';

export function orderLogger(container: ServiceResolver) {
  return container.resolve(loggingToken).getLogger('@example/orders');
}
```

Use the returned logger, for example `logger.info({ orderId }, 'Order submitted')` or `logger.error({ err: error, orderId }, 'Order submission failed')`. Put searchable fields in the object instead of embedding everything in a string.

The source passed to `getLogger(source)` becomes the `logger` field; it does not select a separate file automatically. The no-argument source is normally `system`, while the default file stem remains `app`.

Pass `app.container` to `orderLogger()` from an application or plugin Provider, then inject the logger into the business service. Use a stable package or module name to filter by the `logger` field. The application manages outputs, levels, and rotation. Plugins neither reconfigure nor close the shared logging service.

Requests, jobs, and schedules may have different contexts. Pass business and correlation IDs explicitly when needed; HTTP context does not automatically accompany background work. Business tests can inject a recording logger substitute to check fields and error paths. File rotation belongs in output integration tests.

### Outputs, rotation, and data handling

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
  loggers:
    request:
      file:
        name: request
```

Files always contain JSON Lines. `console.pretty` affects terminals only. Application logs live in persistent `storage/logs/`; source names do not change the directory. This example routes request records to their own file while other sources share app files.

Files rotate at UTC date boundaries and segment limits. Retention days and total-size budgets cover log files in the directory. One process should own each directory; rotation state is not coordinated across processes. App Host output policies and identity bindings take precedence for hosted apps.

Retain correlation IDs, business record IDs, sources, and error objects to trace requests into tasks. Temporarily use debug for startup details or request-start information, then restore an appropriate level.

Do not deliberately log passwords, cookies, tokens, full personal records, or file contents. Built-in redaction does not replace careful field selection. Diagnostic logs need retention policies and do not replace durable business audit records. The host waits for cleanup at shutdown; standalone users own the lifecycle. Preserve the log directory during deployment and monitor disk use.

## ID generation

`@nocobase/snowflake` produces time-ordered JavaScript-safe integer IDs. Applications share a generator through `idGeneratorToken` from `@nocobase/app-server/id-generator`.

### Host generator and configuration

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import type { ServiceResolver } from '@nocobase/service-provider';

export function nextOrderId(container: ServiceResolver): string {
  return container.resolve(idGeneratorToken).generateString();
}
```

`generate()` returns a safe integer and `generateString()` its string representation. Keep API and database field types consistent; do not coerce arbitrarily large third-party IDs to JavaScript numbers.

Standalone callers can create `new SnowflakeIdGenerator({ workerId })`. Reuse one instance rather than recreating it for every call, which restarts the sequence within the same second.

Applications and plugins share the host generator, passing `app.container` through a service or Provider. Deployment configuration assigns the worker; plugins must not each create generators using the same worker. Browser code requests new record IDs through a business API that generates them on the server.

```yaml
snowflake:
  workerId: 1
```

This example configures one instance; assign different values across instances. Business tests can inject a fixed-sequence generator substitute. Algorithm tests use independent generators to check same-second sequences, clock rollback, and boundary values.

### Workers, clocks, and business boundaries

This implementation uses second-resolution time, five worker bits, and a 16-bit sequence. Configure worker IDs from 0–31 through `snowflake.workerId` or `SNOWFLAKE_WORKER_ID`. Concurrent generators in the same ID space require distinct worker IDs; configuration does not allocate them automatically.

Exhausting a second's sequence, moving the clock behind the last generated time, or exceeding the safe-integer range throws instead of silently producing duplicates. Deploy with stable clocks and worker allocation. Rapidly restarting a worker also requires accounting for same-second sequence reuse. Keep database uniqueness constraints.

Time ordering is not a strict global commit order. IDs from different workers do not prove transaction order. They reveal time and worker information and are not unpredictable credentials. Do not use Snowflakes for password-reset links, session secrets, or API tokens. Database keys, business numbers, and external random identifiers may use different mechanisms. Generating an ID does not replace authorization.

## Interfaces and implementation

- [Caching service](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/caching.ts)
- [Cache contracts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/types.ts)
- [Caching driver registration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/drivers.ts)
- [Host caching service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/caching/token.ts)
- [Disk configuration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/drive/src/types.ts)
- [Filesystem integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/drive/skills/nocobase-drive/references/fs.md)
- [Host drive provider](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/drive/provider.ts)
- [Host drive service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/drive/token.ts)
- [Logging configuration and guarantees](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/logging/README.md)
- [Host logging service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/logging/token.ts)
- [Snowflake implementation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/snowflake/src/snowflake.ts)
- [Host ID service](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/id-generator/provider.ts)
