---
title: ID generator
metaDescription: "Step-by-step guide to @nocobase/snowflake and idGeneratorToken on the NocoBase 3 server for 53-bit JS-safe integer distributed IDs: out-of-the-box usage, reuse in migrations and parsing, overflow and clock-rollback boundaries, manual multi-instance setup, and Enterprise automatic worker ID allocation."
---

NocoBase 3 uses `@nocobase/snowflake` to generate trend-increasing 53-bit JavaScript-safe integer distributed IDs (within `Number.MAX_SAFE_INTEGER`), balancing database primary-key index locality, lossless JSON transport, and coordinator-free multi-instance generation.

The default template already registers `IdGeneratorProvider` in `server/app.ts` and preconfigures `workerId: 0` in `server/config/snowflake.ts`. **For single-instance development, no configuration is required: resolve `idGeneratorToken` and start generating IDs right away.**

> [!TIP]
> Multi-instance deployments must give every concurrent instance a unique `workerId` (`0..31`): assign static replicas manually via `SNOWFLAKE_WORKER_ID`, or use the Enterprise automatic allocation plugin below for container orchestration and autoscaling. For multi-instance architecture, see [Cluster deployment overview](../../../manual/operations/cluster/overview.md) and [PM2 cluster and Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md).

## Quick start: Generating and parsing IDs

### Generating IDs in services and routes

Resolve `idGeneratorToken` from `@nocobase/app-server/id-generator`, then synchronously call `generate()` (returns a 53-bit safe integer `number`) or `generateString()` (returns its decimal string representation):

```ts
// Inside a route handler or business service method
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // 53-bit safe integer number
const orderIdStr = idGenerator.generateString(); // decimal string form
```

When storing numeric Snowflake IDs in a database, the column type must be `bigInt` (a 32-bit `integer` overflows immediately; see [Collections and fields](../database/collections.md)). Use a `string` column when storing values from `generateString()`.

### Reusing the generator in database migrations and seeds

The `container` passed to database migration and seed callbacks is a whitelisted resolver that automatically bridges the application-layer `idGeneratorToken` (see [Database migrations](../database/migrations.md)). Even when Enterprise automatic slot allocation is enabled, the framework acquires a worker ID before running migration tasks, so business code and migrations always share the same generator:

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### Parsing ID components for troubleshooting

`IdGeneratorService` exposes only `generate()` and `generateString()`. To inspect an ID's embedded timestamp, worker ID, and sequence during troubleshooting or audits, construct a `SnowflakeIdGenerator` instance with the matching `epoch` and call its instance method `parse()` (it is not a static method, and accepts both `number` and decimal `string` inputs):

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// For parsing only; epoch must match the configuration used when the ID was generated (default SNOWFLAKE_EPOCH_SECONDS)
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (Unix seconds), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **Lifecycle call timing**: Calling `resolve(idGeneratorToken)` during `ServiceProvider.register()` is safe (the host returns a stable forwarding wrapper), but **never call `generate()` or `generateString()` during `register()`**. The first generation immediately locks in the underlying implementation; if triggered before an extension plugin registers, the application permanently falls back to the default manual generator. Calling it in `boot()` (after `IdGeneratorProvider`), route handlers, background jobs, and database migrations is always safe.

## Structure, edge cases, and manual multi-instance configuration

### 53-bit safe integer layout

Unlike common 64-bit millisecond Snowflakes, `@nocobase/snowflake` uses **second-level timestamps** encoded as `timestampOffset * 32 * 65536 + workerId * 65536 + sequence`, so every ID fits natively in a standard JavaScript `number` without losing low-bit precision during JSON serialization:

| Segment | Width and range | Description |
| --- | --- | --- |
| `timestampOffset` | High bits (up to 32 bits) | **Unix seconds** elapsed since `epoch`; defaults to `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000` (`2020-11-10T16:00:00Z`). Millisecond values greater than `1e12` are automatically divided by `1000` |
| `workerId` | 5 bits (`0..31`) | Unique node ID per concurrent instance, capped at `SNOWFLAKE_MAX_WORKER_ID = 31` (up to 32 concurrent workers) |
| `sequence` | 16 bits (`0..65535`) | Incrementing per-second counter allowing up to `65,536` IDs per second per worker |

### Overflow and clock-rollback behavior

`@nocobase/snowflake` uses a **fail-fast, non-spinning** strategy under abnormal conditions so it never blocks the Node.js event loop:

- **Per-second sequence exhaustion**: Generating more than `65,536` IDs within the same Unix second on one worker immediately throws `'Snowflake sequence exhausted for the current second.'` instead of busy-waiting until the next second.
- **System clock rollback**: If the system clock moves backward by 1 second or more relative to the last generation (`timestamp < lastTimestamp`), `generate()` immediately throws to prevent duplicate IDs. Production multi-node deployments must enable NTP clock synchronization.

### Manual multi-instance configuration (`workerId` `0..31`)

The default template's `server/config/snowflake.ts` declares bootstrap-only read-only configuration (`bootstrap: true`, requiring a restart on change) defaulting to `workerId: 0` and `epoch: 1605024000`, overridable via the **`SNOWFLAKE_WORKER_ID`** environment variable:

```yaml
# config.yml (at the application root)
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` is strictly restricted to integers in `0..31`**: Ignore any `0 to 1023` comment that may appear in templates; the validator strictly rejects values `32` and above, and the default generator constructs and validates lazily on first ID generation.
- **Manual multi-instance deployment**: Assign each concurrently running instance a non-overlapping `workerId` (`0..31`) through `SNOWFLAKE_WORKER_ID` or per-instance `config.yml`.
- **Never change `epoch` mid-life**: Keep the default epoch on applications with existing data; changing it mid-life causes ID collisions or distorted parsed timestamps.

## Enterprise automatic worker ID allocation

> [!NOTE]
> Automatic worker ID allocation is provided by the Enterprise plugin `@nocobase/app-plugin-snowflake-worker`. Community and Professional templates do not include this plugin; Enterprise templates preinstall it without enabling it, so you must explicitly replace the config factory, register the plugin, and set `mode: auto` in `config.yml`.

In container-orchestrated or autoscaled environments, maintaining `SNOWFLAKE_WORKER_ID` manually easily leads to collisions. With `@nocobase/app-plugin-snowflake-worker` enabled, instances automatically acquire and release `0..31` slots through the application's default shared relational database while business code keeps calling `idGeneratorToken` synchronously with no changes.

### Enable automatic allocation in three steps

Step 1: **Replace** `server/config/snowflake.ts` in your application (replace the file rather than stacking multiple config factories; leave `IdGeneratorProvider` positioned after `DatabaseProvider` in `server/app.ts` unchanged):

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

Step 2: Explicitly register the server and CLI plugin entries in `server/plugins.ts` and `cli/plugins.ts`:

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...other plugins
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...other CLI plugins
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

To view **Running instances** and safely release stuck slots online from **System settings › System › Cluster readiness**, also import `@nocobase/app-plugin-snowflake-worker/client` in `client/plugins.ts` and add `snowflakeWorker()` to `defineClientPlugins([...])` (this still starts cleanly even if the cluster readiness plugin is not installed).

Step 3: Explicitly enable `mode: auto` in `config.yml` at the application root (when omitted or set to `mode: manual`, the host manual mode remains active with zero database overhead; switching modes requires a restart):

```yaml
# config.yml (at the application root)
snowflake:
  mode: auto
  # Optional: restrict allocatable slots to a subset of 1..32 distinct integers in 0..31 (defaults to all 32;
  # useful during rolling migration from manual to auto mode to avoid IDs still used by manual nodes)
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # Safe default strategy; switching to heartbeat-timeout requires explicit timeoutSeconds (>= 86400)
    strategy: manual
```

### Four runtime and risk boundaries for production

1. **Database requirements and config scope**: Automatic allocation supports the default shared relational database (not limited to PostgreSQL or MySQL), automatically prepares its coordination table on startup, and acquires a worker ID before migrations and seeds run. On **SQLite**, even with `mode: auto`, it automatically falls back to the host manual mode and logs a warning. Non-SQLite auto mode always uses the standard epoch and ignores `workerId`, `epoch`, and `SNOWFLAKE_WORKER_ID`.
2. **Heartbeat diagnostics are isolated from local generation**: Each instance reports heartbeats every `30` seconds over a dedicated single-connection pool (backing off exponentially up to `300` seconds on failure) and runs a recycle sweep roughly every `5` minutes. Transient database blips or timeouts only log diagnostic warnings and **never block or interrupt** local ID generation on a node that already holds a slot.
3. **Graceful release, cooldowns, and release-policy risks**:
   - On graceful shutdown, an instance first synchronously and permanently disables local ID generation, then releases its slot. **Both graceful release and manual release default to zero extra cooldown (`0` seconds)**, advancing the slot's reuse boundary only to the highest second already generated by that process to prevent same-second reuse.
   - The default `strategy: manual` never auto-reclaims slots held by abnormally terminated instances. `strategy: heartbeat-timeout` requires an explicit `timeoutSeconds` (`86400..2147483647` seconds, at least 24 hours) and attaches a fixed `60`-second cooldown upon timeout reclamation (if the slot pool is exhausted on startup, a compensation sweep also runs according to each slot's stored policy). Policies are stored on each slot allocation record, so **changing `releasePolicy` applies only to newly allocated slots** and never retroactively reclaims previously held slots. Furthermore, **neither timeout recycling nor cooldown is a fencing mechanism**: if an unreachable old process is still alive and generating IDs, reallocating the same worker ID causes duplicate IDs. Keep the default `manual` strategy whenever strict safety is required.
4. **Local host clock synchronization requirement**: Slot allocation, cooldown checks, and timeout evaluation all rely on the **local clocks of application and CLI nodes** (not database time), and a new owner checks on every ID generation that its local clock is strictly greater than the inherited reuse boundary. Enable NTP clock synchronization on every application node and operations host.

### Operations troubleshooting, CLI commands, and HTTP endpoints

When you detect a lost instance, use the 4 CLI commands registered in `cli/plugins.ts` for offline inspection and safe release (admin commands neither boot the application nor occupy a slot; `list`, `inspect`, and `release` do not create tables automatically, so run `prepare` first if the application has never booted in `mode: auto`; slots with a heartbeat within the last 120 seconds are rejected with no forced takeover):

```sh
pnpm nocobase snowflake-worker prepare --json             # Auto-created on first mode: auto boot; run first for offline setup
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# After confirming the old process is permanently stopped and will not auto-restart, preview first then pass --apply (optional --cooldown-seconds)
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server` (and `@nocobase/app-plugin-snowflake-worker/server/tokens`) exports `snowflakeWorkerStoreToken`, and the plugin provides 3 ejectable HTTP endpoints (all responses carry `Cache-Control: no-store` and accept API keys holding the required permissions):

| HTTP endpoint | `operationId` | Permissions and behavior |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`; returns occupied and cooling-down slots (excluding free slots; total capacity is `capacity: 32`); in manual mode or on SQLite returns the fixed `workerId` and an empty list |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read` (non-SQLite auto mode only); inspects one slot's status and its 20 latest release audit entries |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | Requires both `resource:cluster.readiness` `read` and `resource:snowflakeWorker` `release` (high risk); `apply: false` previews only, while `apply: true` requires an `Idempotency-Key` header (strict format `<13-digit ms timestamp>.<UUIDv4>`, reusing the same key and body on retries), `expectOwner`, `confirmedStopped: true`, and `reason` (optional `cooldownSeconds`) |

## Custom implementations and unit testing

To replace the default Snowflake algorithm or integrate an external ID-segment service, register a single implementation on `idGeneratorImplementationToken` (from `@nocobase/app-server/id-generator`, implementing `IdGeneratorImplementation`, which extends `IdGeneratorService` with `initialize(): Promise<void>`) during a custom plugin's `ServiceProvider.register()`:

- `IdGeneratorProvider.boot()` automatically awaits the implementation's `initialize()`; registering multiple implementations throws directly under container rules.
- The host does not provide an extension cleanup hook, so the plugin must **synchronously disable generation before asynchronously releasing resources** in its own `shutdown()`. Neither initialization failure nor shutdown ever falls back silently to the default manual generator.

Unit tests can instantiate `SnowflakeIdGenerator` directly with an injectable `clock` to verify safe integers, parse round-trips, invalid `workerId` rejection, and clock rollback protection:

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs, parses parts, and rejects invalid inputs', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // Reject out-of-range workerId and clock rollback
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## Related documentation

- [Database migrations](../database/migrations.md): Reusing `idGeneratorToken` via the restricted container in migrations and backfills
- [Configuration](configuration.md): Bootstrap-only read-only config (`bootstrap: true`), `config.yml`, and environment variable mapping
- [Services and container](services-and-container.md): `ServiceProvider` lifecycle phases and container token registration and resolution
- [Service tokens](../../reference/service-tokens.md): Quick reference for core and plugin service token import paths
- [Cluster deployment overview](../../../manual/operations/cluster/overview.md): Enterprise cluster readiness page and running-instance diagnostics
- [PM2 cluster and Docker Compose](../../../manual/operations/cluster/pm2-and-docker.md): Multi-replica `workerId` assignment and rollout practices
