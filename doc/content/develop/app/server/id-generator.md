---
title: ID generator
metaDescription: "Generate 53-bit JS-safe Snowflake IDs in NocoBase 3 using @nocobase/snowflake, idGeneratorToken, and Enterprise @nocobase/app-plugin-snowflake-worker, covering the 0..31 workerId range, overflow and clock-rollback behavior, and automatic slot allocation."
---

NocoBase 3 generates trend-ordered 53-bit JavaScript-safe integer IDs (within `Number.MAX_SAFE_INTEGER`) using `@nocobase/snowflake`, combining database B-tree locality, lossless JSON transport, and lock-free distributed generation.

## 53-bit JS-safe Snowflake layout

Unlike 64-bit millisecond Snowflakes, `@nocobase/snowflake` uses **Unix seconds** so every ID fits in a standard JavaScript `number` without losing precision in JSON:

```text
id = timestampOffset * 32 * 65536 + workerId * 65536 + sequence
```

| Segment | Width / range | Description |
| --- | --- | --- |
| `timestampOffset` | High bits (up to 32) | **Unix seconds** (not milliseconds) elapsed since `epoch`; default `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000` (`2020-11-10T16:00:00Z`) |
| `workerId` | 5 bits (`0..31`) | Unique node ID per concurrent instance (`SNOWFLAKE_MAX_WORKER_ID = 31`, max 32 concurrent workers) |
| `sequence` | 16 bits (`0..65535`) | Per-second counter supporting up to `65,536` IDs/second/worker |

The constructor accepts `epoch` in either seconds or milliseconds (values `> 1e12` are divided by `1000` automatically).

## Generating IDs in app code and migrations

### Resolving idGeneratorToken and SnowflakeIdGenerator.parse

`IdGeneratorProvider` from `@nocobase/app-server/id-generator` (registered in `server/app.ts`) provides `idGeneratorToken` and bridges it into the database migration and seed task container so both runtime handlers and migrations share the same generator.

`IdGeneratorService` exposes `generate()` and `generateString()`. To inspect an ID's timestamp, worker ID, and sequence, call `SnowflakeIdGenerator.parse()` from `@nocobase/snowflake`:

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { SnowflakeIdGenerator } from '@nocobase/snowflake';

const idGenerator = container.resolve(idGeneratorToken);

const orderId = idGenerator.generate();          // 53-bit safe integer
const orderIdStr = idGenerator.generateString(); // decimal string form

// Inspect components during debugging (using the matching epoch)
const parts = SnowflakeIdGenerator.parse(orderId);
// -> { timestamp, workerId, sequence }
```

### Single-instance and manual multi-instance config (workerId 0..31)

The default template defines bootstrap-only config (`bootstrap: true`, not hot-reloaded) in `server/config/snowflake.ts`:

```ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { SnowflakeIdGeneratorConfig } from '@nocobase/snowflake';
import { SNOWFLAKE_EPOCH_SECONDS } from '@nocobase/snowflake';

const snowflake: AppConfigFactory<SnowflakeIdGeneratorConfig> = defineAppConfig({
  bootstrap: true,
  defaults: { workerId: 0, epoch: SNOWFLAKE_EPOCH_SECONDS },
  env: {
    SNOWFLAKE_WORKER_ID: envInteger('workerId', {
      description: 'Unique worker ID for each concurrently running instance (0..31).',
    }),
  },
});

export default snowflake;
```

- **Strict `0..31` range**: some template comments mistakenly mention `0 to 1023`, but `@nocobase/snowflake` strictly validates `workerId` within `0..31` and throws on `32` or higher.
- **Manual multi-instance setup**: assign each concurrent instance a distinct `SNOWFLAKE_WORKER_ID` (or `snowflake.workerId` in `config.yaml`). The default generator initializes lazily on first ID generation.

## Overflow and clock-rollback behavior

`@nocobase/snowflake` fails fast instead of spin-waiting so the Node.js event loop is never blocked:

- **Sequence overflow**: generating more than `65,536` IDs in the same Unix second on one worker throws `'Snowflake sequence exhausted for the current second.'` rather than waiting for the next second.
- **Clock rollback**: if the system clock moves backward by 1 second or more (`timestamp < lastTimestamp`), `generate()` throws immediately to avoid collisions. Keep NTP clock synchronization active on all production nodes.

## Enterprise automatic worker ID allocation

### Enabling @nocobase/app-plugin-snowflake-worker in auto mode

In orchestrated or autoscaled deployments, manually managing `SNOWFLAKE_WORKER_ID` is error-prone. The Enterprise plugin **`@nocobase/app-plugin-snowflake-worker`** (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`) automatically allocates and tracks `0..31` slots in the default SQL database.

Register the plugin in `server/plugins.ts`, switch `server/config/snowflake.ts` to `defineSnowflakeWorkerConfig()`, and enable `mode: 'auto'`:

```ts
// server/plugins.ts
import snowflakeWorkerPlugin from '@nocobase/app-plugin-snowflake-worker/server';

export default [
  // ...other plugins
  snowflakeWorkerPlugin,
];
```

```yaml
snowflake:
  mode: auto
  # Optional subset of 1..32 distinct integers in 0..31 (defaults to all 32)
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    strategy: manual # Safe default; alternatively heartbeat-timeout
```

During `register()`, the plugin binds `AutomaticIdGenerator` to `idGeneratorImplementationToken` and hooks `databaseTaskHooksToken` (`beforeTasks`) so migrations and seeds obtain a valid worker ID before full application startup.

### Database requirements, SQLite fallback, and release-policy risks

Automatic allocation requires a shared SQL database (PostgreSQL, MySQL, etc.) and follows these operational rules:

- **SQLite fallback**: on SQLite, `mode: 'auto'` falls back automatically to the manual generator (`workerId: 0` by default) and logs `SQLITE_MANUAL_WORKER`.
- **Cooldown and clock boundary**: graceful shutdown releases the slot with a `60`-second cooldown; subsequent owners enforce `second > worker.reuseAfterSecond` on every generated ID (`CLOCK_BEFORE_COOLDOWN`). Coordination uses **application host clocks** rather than DB time (`CLOCK_BOUNDARY`), so cluster nodes must run synchronized clocks.
- **Diagnostic heartbeats never halt local generation**: heartbeats run every `30` seconds (backing off up to `300` seconds) alongside a ~5-minute recycle scan. Temporary database outages log `CENTER_UNAVAILABLE` or `CENTER_TIMEOUT` warnings without interrupting local ID generation.
- **Timeout recycling risk**: `releasePolicy.strategy: 'heartbeat-timeout'` requires `timeoutSeconds >= 86400` (at least 24 hours, max `2147483647`) and logs `TIMEOUT_RECYCLING_RISK` because timeout recycling is not a fencing mechanism—if a partitioned process resumes generating IDs, collisions can occur. Prefer the default `strategy: 'manual'` when strict safety is required.

### Operational HTTP routes, permissions, and CLI commands

`@nocobase/app-plugin-snowflake-worker` exports `snowflakeWorkerStoreToken`, 3 ejectable HTTP routes (all sending `Cache-Control: private, no-store` and accepting scoped API keys), and 4 CLI commands:

| HTTP route | `operationId` | Permissions and behavior |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`; lists all 32 slots |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read` (`mode: 'auto'` only); returns slot details and the 20 latest release audits |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | Requires both `resource:cluster.readiness` `read` and `resource:snowflakeWorker` `release` (`risk: 'high'`); `apply: false` previews, while `apply: true` requires `Idempotency-Key`, `expectOwner`, `confirmedStopped: true`, and `reason` (refused if owner changed or heartbeats are recent) |

The plugin CLI also provides four commands for offline recovery: `prepare`, `list`, `inspect`, and `release`.

## Custom generators and testing

To replace Snowflake with another ID scheme, register a single implementation on `idGeneratorImplementationToken` (from `@nocobase/app-server/id-generator`, implementing `IdGeneratorService & { initialize(): Promise<void> }`) during a plugin's `register()` phase. `IdGeneratorProvider` calls its `initialize()` automatically during `boot()`.

Test monotonic generation, round-trip parsing, invalid `workerId` validation, and clock rollback directly against `SnowflakeIdGenerator`:

```ts
import { describe, expect, it } from 'vitest';
import { SnowflakeIdGenerator } from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs and rejects workerId above 31', () => {
    const gen = new SnowflakeIdGenerator({ workerId: 7 });
    const id = gen.generate();

    expect(Number.isSafeInteger(id)).toBe(true);
    expect(SnowflakeIdGenerator.parse(id).workerId).toBe(7);

    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
  });
});
```
