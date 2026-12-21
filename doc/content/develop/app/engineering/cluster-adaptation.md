---
title: Cluster and distributed backend adaptation
metaDescription: Adapt NocoBase 3 applications for stateless multi-instance clusters with @nocobase/app-plugin-cluster-readiness, Redis backends, RabbitMQ message broker, and @nocobase/app-plugin-snowflake-worker.
minimumEdition: enterprise
---

Running multiple instances of the same NocoBase 3 application behind a load balancer requires making every replica stateless and replacing process-local backends with shared services before scaling out. This guide focuses on application code, plugin registration, configuration contracts, and cross-instance verification. For PM2 cluster, Docker Compose, Kubernetes, and reverse proxy operations, see [Cluster deployment](../../../manual/operations/cluster/overview.md) and [Deployment](../../../manual/operations/deployment/overview.md).

## Stateless runtime constraints

Do not choose distributed plugins based only on `package.json`. Inspect `server/plugins.ts`, `server/config/`, runtime configuration, and the services your business code and plugins actually call (for example, authentication uses Caching; notifications, mail, scheduler, and knowledge indexing use Jobs; in-app notifications and progress tracking use Realtime; transactional event publishing uses Message Broker together with Concurrency).

### Shared infrastructure and single-responsibility boundaries

Every replica must run the same compatible build and obey these stateless constraints:

- **Business database**: all instances connect to the same server database and schema. Never copy a local SQLite file across containers or processes; migrate off SQLite and install the target driver before building (see [Database configuration and compatibility](../database/database-configuration-and-compatibility.md)). Disable `migrations.autoRun` and `seeds.autoRun` on managed connections in production so schema updates run once per release instead of racing across starting instances:

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

- **Shared file storage**: files uploaded through instance A must be readable through instance B and by background workers. Configure object storage or a shared filesystem and audit every file collection's explicitly selected disk; changing the default disk does not move existing files or override explicit disk selections. Treat each instance's `APP_STORAGE_DIR` as ephemeral local scratch space only.
- **Runtime configuration store and shared secrets**: all replicas must share identical `secrets.keys`, authentication and session keys, `APP_PUBLIC_ORIGIN`, and `APP_BASE_PATH`. When using a runtime configuration store (`config.store.type`), ensure it backs onto a shared server database (not SQLite) and keep deployment and environment layers consistent across nodes so runtime configuration revisions stay aligned.
- **Sessions**: if your application uses `@nocobase/session` directly, set `session.default` to a shared storage backend. This is independent of the authentication state stored through Caching: enabling Redis Caching does not switch `@nocobase/session` automatically.
- **Environment isolation**: replicas of one application must share the same Redis namespaces, cache `keyPrefix`, and RabbitMQ vhost, whereas test, staging, and production environments must use distinct namespaces, prefixes, and vhosts. Never rely on sticky sessions as a substitute for shared caches, locks, queues, or realtime brokers.

### Process-local vs distributed capabilities

| Capability | Typical consumers | Failure mode if kept process-local across replicas |
| --- | --- | --- |
| **Caching** | Query caches, authentication state, rate/usage counters | Writes or invalidations on instance A are invisible to instance B; sign-in flows and limits behave inconsistently |
| **Concurrency** | Distributed locks protecting shared resources and transactional message outbox relays | Local mutexes protect only one process; two instances can hold locks and mutate the same resource concurrently |
| **Jobs** | Notifications, document processing, mail sync, scheduled tasks | Pending jobs stay in one process; every replica triggers the same schedule independently |
| **Queue** | Delayed execution, priorities, shared rate limits | Messages, deduplication, and `rateLimit` counters are not shared across replicas |
| **Realtime** | In-app notifications, task progress, live list refreshes | Events reach only browsers connected to the publishing instance |
| **Message Broker** | Transactional business events and external system integrations | Default `inMemory` delivers only in-process; events are invisible to other replicas and lost on exit |
| **ID Generator (Snowflake)** | Numeric primary IDs | Replicas sharing the same `workerId` can generate duplicate IDs and fail writes |

Also inspect feature-level backend overrides such as `scheduler.jobs`, `notification.jobs`, `mail.jobs`, `knowledge.jobs`, named cache/queue/concurrency selectors in code, and explicit publisher or subscription bindings in `server/config/message-broker.ts`. Changing `*.default` does not override explicit selections.

## Cluster readiness diagnostics

### Inspect effective selections with cluster-readiness

`@nocobase/app-plugin-cluster-readiness` (pre-registered in `@nocobase/app-template-enterprise`) provides a read-only diagnostic page at **System settings › System › Cluster readiness** (`/settings/distributed`, guarded by `pageAccess('settings.distributed')`) backed by `GET /api/distributed/status` (`actionAccess('cluster.readiness', 'read')`, also callable with an API key holding that grant).

Register both sides in an Enterprise application when adding it manually:

```ts
// server/plugins.ts (after Authentication, Authorization, and optional File / Concurrency)
clusterReadiness;

// client/plugins.ts
clusterReadiness();
```

`GET /api/distributed/status` returns a closed-schema report (never exposing connection addresses, usernames, passwords, or tokens) covering:

- **`services`**: effective default and named backends for Caching, Concurrency, Jobs, Queue, Realtime, and (when used) Message Broker, whether each adapter declares `sharing: 'shared'` or `'local'`, and whether the adapter is registered.
- **`configSync`**: runtime configuration store type and sharing, change notifier status, store revision, online node counts, and whether deployment or environment layers have diverged.
- **`idGeneration`**: whether Snowflake runs in `auto` mode via `idGeneratorImplementationToken` or `manual` mode with its current `workerId`.
- **`checks`**: actionable `required`, `recommended`, and `ok` checks covering database dialects (flagging SQLite), local file disks, local shared services, manual worker IDs, missing `secrets.keys` or `app.publicOrigin`, and configuration sync drift, complete with copyable `config.yml` snippets.

Registering `@nocobase/app-plugin-cluster-readiness` does not install Redis adapters or make an application distributed, and `GET /api/distributed/status` inspects only the answering instance. Use it to verify effective selections before running two-instance acceptance tests.

### Extend or take over the readiness surface

Custom server plugins can add domain checks and sanitized metadata in `boot()` via `distributedStatusToken` from `@nocobase/app-plugin-cluster-readiness/server`:

```ts
import { distributedStatusToken } from '@nocobase/app-plugin-cluster-readiness/server';

if (container.has(distributedStatusToken)) {
  const status = container.resolve(distributedStatusToken);
  status.addCheck({
    id: 'acme.workers',
    run: () => [
      { id: 'acme.workers', level: 'ok', title: 'Workers', detail: '2 running' },
    ],
  });
  status.addData('acme', {
    fields: { workers: 'number', nodes: [{ name: 'string' }] },
    read: () => workerPool.stats(),
  });
}
```

Client plugins can mount custom UI blocks into the `overview`, `services`, `idGeneration`, or `checklist` slots through `distributedStatusSlotsToken` from `@nocobase/app-plugin-cluster-readiness/client` (as `@nocobase/app-plugin-snowflake-worker` does for its running-instances table). Applications can also eject the `distributedStatus` page and `distributedGetStatus` API route via `pnpm nocobase plugin eject cluster-readiness distributedStatus distributedGetStatus` (see [Plugin management](../capabilities/plugin-management.md)).

## Enterprise distributed backend plugins

### Install and register required commercial plugins

Modify dependencies and registrations in the **application source repository**, then rebuild; never install plugins directly inside a running container or release directory. Ensure your commercial registry credentials are configured (see [Developer overview](../../index.md)), then register only the plugins your review identified:

| Capability | Enterprise plugin | Registration entry points |
| --- | --- | --- |
| Cluster readiness diagnostics | `@nocobase/app-plugin-cluster-readiness` | Server, Client |
| Caching (Redis) | `@nocobase/app-plugin-caching-redis` | Server |
| Concurrency (Redis) | `@nocobase/app-plugin-concurrency-redis` | Server |
| Jobs (Redis) | `@nocobase/app-plugin-jobs-redis` | Server |
| Queue (Redis) | `@nocobase/app-plugin-queue-redis` | Server |
| Realtime (Redis) | `@nocobase/app-plugin-realtime-redis` | Server |
| Message Broker (RabbitMQ) | `@nocobase/app-plugin-message-broker-rabbitmq` | Server |
| Automatic Snowflake worker IDs | `@nocobase/app-plugin-snowflake-worker` | Server, CLI, Client (optional cluster-readiness UI) |

Check compatible versions against your application's peers before registering:

```bash
pnpm view @nocobase/app-plugin-jobs-redis versions --json
pnpm view '@nocobase/app-plugin-jobs-redis@<compatible-version>' peerDependencies --json
pnpm nocobase plugin register @nocobase/app-plugin-jobs-redis --version '<compatible-version>'
pnpm nocobase skills sync
```

Preserve existing architecture wiring when registering commercial backends:

- Keep the open-source providers for Caching, Jobs, Queue, Message Broker, and ID Generator in `server/app.ts`.
- Keep `@nocobase/app-plugin-concurrency` and register `@nocobase/app-plugin-concurrency-redis` after it.
- Keep `@nocobase/app-plugin-message-broker` (which supplies transactional outbox publishing and inbox deduplication) alongside `@nocobase/app-plugin-message-broker-rabbitmq`.
- Order `server/plugins.ts` so commercial backend plugins precede business plugins that consume them; in particular, place `@nocobase/app-plugin-caching-redis` before authentication and other plugins that read the cache at boot.
- **Registration alone does not switch backends from memory to Redis or RabbitMQ.** Merge the production `config.yml` sections below (see [Configuration reference](../../reference/configuration.md) for injecting credentials via environment variables).

### Caching, Concurrency, Jobs, Queue, and Realtime on Redis

In the examples below, replace `redis.internal:6379` with an address reachable by every replica (`127.0.0.1` inside a container points to that container alone). Provision Redis with persistence and `maxmemory-policy noeviction` for Jobs and Queue so pending work is never evicted under memory pressure.

**Caching (`@nocobase/app-plugin-caching-redis`)** — uses `providers` and `driver` (add a new `shared` provider instead of mutating the `memory` entry so memory-only fields like `maxSize` are not carried over):

```yaml
caching:
  default: shared
  providers:
    shared:
      driver: redis
      connection:
        host: redis.internal
        port: 6379
        db: 0
      keyPrefix: my-app-production
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
```

Redis Caching stores JSON values: serialize `Date`, `Buffer`, or class instances explicitly before caching and restore types on read. A shared cache is not a distributed lock; use Concurrency for cross-instance mutual exclusion.

**Concurrency (`@nocobase/app-plugin-concurrency-redis`)** — uses `backends` and `adapter`:

```yaml
concurrency:
  default: shared
  backends:
    shared:
      adapter: redis
      namespace: my-app-production
      ttl: 10000
      connection:
        host: redis.internal
        port: 6379
        db: 0
        connectTimeout: 1000
        commandTimeout: 1000
```

`ttl` (ms) is the lock lease duration automatically renewed by the plugin, not a hard operation timeout. Critical writes still require database constraints, transactions, and idempotency.

**Jobs (`@nocobase/app-plugin-jobs-redis`)** — coordinates one-off and scheduled tasks across replicas:

```yaml
jobs:
  default: shared
  backends:
    shared:
      adapter: redis
      namespace: my-app-production
      connection:
        host: redis.internal
        port: 6379
        db: 0
      concurrency: 2
      attempts: 1
```

`concurrency` applies per executor per instance. Keep the existing open-source Scheduler plugin (keep `attempts: 1` for Scheduler's Jobs backend), and check `scheduler.jobs`, `notification.jobs`, `mail.jobs`, and `knowledge.jobs` for explicit `memory` overrides.

**Queue (`@nocobase/app-plugin-queue-redis`)** — independent from Jobs, used for delayed execution, priorities, and shared rate limits:

```yaml
queue:
  default: shared
  backends:
    shared:
      adapter: redis
      namespace: my-app-production
      connection:
        host: redis.internal
        port: 6379
        db: 0
      concurrency: 2
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
```

Replicas compete to consume messages from the shared queue (`rateLimit` is shared across all instances). Switching from local storage to Redis does not migrate local in-memory files automatically; drain pending local work first.

**Realtime (`@nocobase/app-plugin-realtime-redis`)** — forwards pub/sub events across replicas without changing client subscription code:

```yaml
realtime:
  namespace: my-app-production
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: redis.internal
      port: 6379
      db: 0
```

Ensure `server/config/realtime.ts` exports `defineRealtimeConfig()` from `@nocobase/app-server/realtime` and is registered in `server/config/index.ts`. Redis Pub/Sub does not isolate channels by `db` number, so separate environments must always use distinct `realtime.namespace` values. Realtime is not offline replay: clients must reload authoritative state via authorized APIs after reconnecting.

### Message Broker on RabbitMQ

When business code publishes domain events or integrates with external systems through logical publisher and subscription names, switch `@nocobase/app-plugin-message-broker` from `inMemory` to `@nocobase/app-plugin-message-broker-rabbitmq`:

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5671
        vhost: my-app-production
        username: my-app
        password: <RabbitMQ password>
        tls: true
      publishers:
        orders:
          exchange: orders.events
          routingKey: order.created
      subscriptions:
        erpOrders:
          queue: orders.erp
          concurrency: 4
          maxAttempts: 3
          retryDelay: 30000
          retry:
            exchange: orders.retry
            routingKey: erp
            queue: orders.erp.retry
          deadLetter:
            exchange: orders.dead
            routingKey: erp
            queue: orders.erp.dead
```

Key architectural requirements for RabbitMQ Message Broker:

- **Pre-provisioned topology**: the application checks that configured exchanges and queues exist at startup (failing fast if any are missing), but never creates exchanges, queues, bindings, or dead-letter routing rules automatically. Provision them in RabbitMQ with `write` permissions on exchanges and `read` permissions on queues for the application vhost account.
- **Transactional outbox requires Redis Concurrency**: messages published inside a database transaction are persisted with the business write and relayed after commit under a Concurrency lock. In a cluster, Concurrency must use `@nocobase/app-plugin-concurrency-redis` so replicas do not race to relay the same outbox row.
- **At-least-once delivery and idempotency**: set a stable `messageId` on published messages and enable `inbox: true` on database-writing subscriptions to skip duplicates in the same transaction; protect external API or email side effects independently. Move work that exceeds RabbitMQ's `consumer_timeout` (commonly 30 minutes) into Jobs.

### Distributed Snowflake worker IDs

Snowflake generates numeric IDs locally inside each process using a 5-bit `workerId` (`0` to `31`). Process indexes from PM2 or container names do not become Snowflake worker IDs automatically.

To allocate worker IDs automatically across instances with `@nocobase/app-plugin-snowflake-worker`:

1. Register the plugin's Server, CLI, and Client entries (keep `IdGeneratorProvider` in `server/app.ts` and `snowflake` in `server/config/index.ts`).
2. **Replace** `server/config/snowflake.ts` with:

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

3. Enable `mode: auto` in `config.yml`:

```yaml
snowflake:
  mode: auto
  releasePolicy:
    strategy: manual
```

Operational and architecture constraints:

- **Shared server database**: `mode: auto` allocates distinct worker IDs through the application's default server database using an isolated coordination pool and 30-second heartbeats. SQLite does not support automatic allocation and falls back to manual mode with a warning.
- **Capacity budget**: 32 IDs (`0`–`31`) are shared by live app replicas, draining replicas during rolling updates, and CLI management commands that generate record IDs.
- **Inspection and release**: normal shutdown returns the worker ID immediately. Under the default `manual` release policy, inspect suspect allocations left by crashes before releasing them, and synchronize clocks (NTP) across all nodes:

```bash
pnpm nocobase snowflake-worker list --json
pnpm nocobase snowflake-worker inspect <worker-id> --json
# Preview first, then add --apply only after confirming the process is permanently stopped:
pnpm nocobase snowflake-worker release <worker-id> \
  --expect-owner '<owner>' --confirmed-stopped --reason '<reason>' --apply
```

When `@nocobase/app-plugin-cluster-readiness` is also installed, registering `@nocobase/app-plugin-snowflake-worker`'s client entry adds a **Running instances** table under **ID generation** on **System settings › System › Cluster readiness** (plus HTTP endpoints under `/api/snowflakeWorker/workers`). Releasing a suspect worker ID from the UI or API requires the separate human-only `actionAccess('snowflakeWorker', 'release')` grant and an `Idempotency-Key` header.

## Agent review and cross-instance verification

### Review the application with an agent

Before changing files or scaling replicas, ask your coding agent to audit the repository using the synchronized `nocobase-app-plugin-cluster-readiness` Skill:

```text
I want to adapt this application to run as multiple stateless instances behind one public URL.
Please inspect package.json, server/plugins.ts, server/config/, enabled plugins, file collections, and business services.
Identify every process-local capability (Caching, Concurrency, Jobs, Queue, Realtime, Message Broker, sessions, file storage, runtime config store, Snowflake IDs) that needs shared infrastructure, list required Enterprise plugins and configuration changes, and do not modify files yet.
```

### Verify cross-instance behavior before scaling production

Passing `config check`, `/api/healthz`, or `/api/distributed/status` on one instance does not prove cross-instance behavior. Verify all required capabilities against two real application instances connected to shared isolated infrastructure before scaling production:

| Capability | Cross-instance verification evidence |
| --- | --- |
| **Auth and sessions** | Sign in through instance A, route subsequent requests to instance B without re-authenticating, and confirm sign-out invalidates sessions on both instances |
| **Caching** | Write or invalidate a shared cache key on instance A and observe the updated state on instance B |
| **Concurrency** | Trigger competing lock-protected requests simultaneously against A and B and verify mutual exclusion |
| **Jobs and Queue** | Enqueue work on A and confirm B can execute it; verify scheduled jobs run once per trigger rather than once per replica |
| **Realtime** | Connect a browser WebSocket to B, publish an authorized event on A, confirm delivery on B, and confirm authoritative state recovery after disconnect |
| **Message Broker** | Publish inside a committed transaction on A and confirm single-consumer processing, `inbox: true` deduplication on repeated `messageId`, retry, and dead-letter handling; confirm rolled-back transactions publish nothing |
| **Snowflake** | Confirm A and B acquire distinct worker IDs in `mode: auto` and concurrent record creation produces no ID collisions |
| **File storage** | Upload a file on A, download it on B with authorization checks intact, and verify background workers can read attachments |

Once cross-instance verification passes, follow [Cluster deployment](../../../manual/operations/cluster/overview.md) and [Deployment](../../../manual/operations/deployment/overview.md) to roll out PM2 cluster, Docker Compose, Kubernetes, and reverse proxy routing.
