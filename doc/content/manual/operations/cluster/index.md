---
title: Cluster deployment
metaDescription: "Run NocoBase 3 Enterprise across multiple instances behind a load balancer: inspect gaps with Cluster readiness (/settings/distributed), set up shared infrastructure and distributed backends, sync runtime configuration, and complete two-instance verification."
minimumEdition: enterprise
---

When a single instance runs short on CPU, concurrency headroom, or fault tolerance—or when you want service to remain available while stopping a node—you can run multiple instances of the same NocoBase 3 application behind a load balancer. All instances share one database, shared storage, and one public URL, appearing externally as a single application.

Starting more processes alone does not make an application clustered. If auth cache, scheduled jobs, concurrency locks, realtime delivery, file storage, or ID generation stay process-local, consecutive requests landing on different instances produce inconsistent sessions, duplicate jobs, or unreadable uploads. Follow the right sequence: **assess gaps in Cluster readiness → switch shared infrastructure and distributed backends → roll out multiple instances → verify end-to-end on two real instances**.

| Topology | Best fit | Detailed guide |
| --- | --- | --- |
| **PM2 cluster / Docker Compose replicas** | Multi-core utilization on one server or traditional Linux hosts | [PM2 cluster and Docker Compose](pm2-and-docker.md) |
| **Kubernetes / Helm** | Multi-node high availability, self-healing, rolling updates, and container orchestration | [Kubernetes and Helm deployment](kubernetes.md) |

## When you need cluster deployment

- **Stay single-instance**: Small-to-medium teams with comfortable hardware headroom and brief maintenance windows for upgrades are usually better served by the single-instance Docker or PM2 setups in [Production deployment](../deployment/index.md).
- **Move to a cluster**: When you need horizontal scaling across cores or nodes, resilience against individual process or node failures, coordinated multi-node background jobs and schedules, or deployment on Kubernetes.

## Assessing readiness with Cluster readiness

Enterprise applications preinstall and enable **Cluster readiness** (`@nocobase/app-plugin-cluster-readiness`), adding the read-only diagnostic page **System settings › Cluster readiness** (`/settings/distributed`), which evaluates the answering instance's effective configuration against multi-instance requirements.

### Readiness summary and leveled checks

![Cluster readiness overview showing check progress, three environment snapshot cards, and filterable Must fix, To confirm, and Passed checks with fix links](/assets/manual/operations/cluster-readiness-overview.webp)

- **Overall verdict and progress**: Summarizes whether the application is ready, mostly ready with items to confirm, or blocked, alongside counts for **Must fix**, **To confirm**, and **Passed**. Click any counter or filter tab to filter the check list.
- **Comprehensive built-in checks**: Audits whether the main database or secondary connections use SQLite, whether file collections or the default disk store files on the local host, whether core shared services (Caching, Concurrency locks, Background jobs, Queue, Realtime messages, and Message broker when active—including backends selected explicitly by name) remain instance-local, whether Snowflake `workerId` is still manual, whether `secrets.keys` or `app.publicOrigin` is missing, and whether runtime configuration sync shows lagging or diverged nodes.
- **Plugin-contributed checks**: Other installed Enterprise plugins register their own cluster rules here. For example, [Audit logs](../../foundation/audit-logs.md) flags a local filesystem export disk as **Must fix** and a local `file` audit transport as **To confirm**. Expanding any pending check shows guidance and a copyable `config.yml` snippet.

### Shared services drawer, configuration sync, and ID generation

Three **Environment snapshot** cards below the summary highlight core runtime state and open detailed drawers:

![Core shared services drawer expanded on Caching, showing its active adapter, usage, required Enterprise Redis plugin, and a copyable config.yml snippet](/assets/manual/operations/cluster-readiness-services.webp)

- **Shared services details**: Opens a side sheet listing Caching, Concurrency locks, Background jobs, Queue, Realtime messages (and Message broker when active) with each active adapter, configuration source, usage, required Enterprise package, and a copyable `config.yml` switch snippet.
- **Configuration sync details**: Displays `config.store.type`, `config.notifier.adapter`, current configuration revision, and online node health (lagging revisions, error counts, or deployment/environment layer divergence).
- **ID generation and running instances**: Jumps to the manual `workerId` check when manual; once `@nocobase/app-plugin-snowflake-worker` (including its client entry) is registered with `mode: auto`, the page also renders a **Running instances** table showing host, PID, heartbeat, and status. For **Possibly lost** slots (no heartbeat for 2 minutes), operators holding the high-risk, human-only `snowflakeWorker` release grant can preview and safely release the ID after confirming the process has permanently stopped.

### Permissions and diagnostic boundaries

- **Access control**: Under **System settings** in [Roles and permissions](../../foundation/roles-and-permissions.md), the page is guarded by `settings.distributed` and `GET /api/distributed/status` is guarded by `cluster.readiness` (**View cluster status**; API keys with that grant may call it for external monitoring). Responses pass through a closed schema that never exposes host addresses, usernames, passwords, or tokens, and always carry `Cache-Control: no-store`.
- **Read-only diagnosis is not full verification**: Enabling Cluster readiness neither installs Redis plugins nor makes an application distributed. It reflects **only the single instance that answered the request** and cannot substitute for two-instance testing. Once all **Must fix** items are cleared, the **Before going live** checklist expands at the bottom to guide manual verification across at least two instances.

## Preparing shared infrastructure and distributed plugins

### Shared database, file storage, secrets, and entry point

Prepare the shared foundation before starting a second instance:

- **Shared server database**: Connect all instances to the same PostgreSQL, MySQL, or other supported server database (never copy a SQLite file into multiple containers). Migrate off SQLite first and install the target database driver in application dependencies before building.
- **Shared file storage**: Files uploaded through instance A must be readable from instance B and background workers. Use object storage (such as S3 or Alibaba Cloud OSS, see [File storage](../../foundation/file-storage.md)) or a multi-node shared filesystem, and audit every file collection's explicit disk binding—changing `drive.default` neither migrates existing files nor overrides explicit disks. Treat each instance's `APP_STORAGE_DIR` strictly as local scratch space.
- **Shared Redis (and RabbitMQ if used)**: Provision shared Redis for cross-instance Caching, Concurrency, Jobs, Queue, and Realtime. Enable persistence and set `maxmemory-policy noeviction` on Redis serving Jobs and Queue so queued work is never evicted. If your app uses Message Broker for domain events or external integration, also provision shared RabbitMQ with a dedicated vhost (exchanges, queues, bindings, and dead-letter routing must be pre-created by the RabbitMQ administrator).
- **Consistent secrets, public URL, and namespaces**: Every instance must share the exact same `secrets.keys`, auth/session secrets, `APP_PUBLIC_ORIGIN`, and `APP_BASE_PATH`. Use the same Redis namespace, cache `keyPrefix`, and RabbitMQ vhost across replicas of one environment, while separating staging and production with distinct namespaces and vhosts. Configure your reverse proxy or load balancer to preserve protocol headers, cookies, and WebSocket upgrades (see [Reverse proxy and HTTPS](../deployment/reverse-proxy.md)); sticky sessions cannot replace shared backends.

### Adding Enterprise distributed backend plugins on demand

Install and register plugins in the **application source repository** and rebuild—never install packages inside a running container or release directory. Only add the backends your application actually needs according to Cluster readiness (installing and registering a plugin does not switch memory defaults automatically; you must still select the shared backend in production `config.yml`):

| Capability | Typical consumers | Enterprise plugin | Key notes |
| --- | --- | --- | --- |
| **Caching** | Query cache, auth temporary state, rate counters | `@nocobase/app-plugin-caching-redis` | Uses `providers` + `driver: redis`; if using `@nocobase/session` directly, also switch `session.default` |
| **Concurrency** | Shared resource locks, Message Broker transactional outbox relay lock | `@nocobase/app-plugin-concurrency-redis` | Keep open-source `@nocobase/app-plugin-concurrency`; required for transactional Message Broker |
| **Jobs** | [Schedules](../../foundation/schedules.md), notifications, mail sync, knowledge indexing | `@nocobase/app-plugin-jobs-redis` | Check `scheduler.jobs`, `notification.jobs`, `mail.jobs`, and `knowledge.jobs` for explicit `memory` selections |
| **Queue** | Delayed jobs, priorities, cluster-wide rate limits | `@nocobase/app-plugin-queue-redis` | Independent of Jobs; drain local pending work before switching |
| **Realtime** | In-app notifications, progress updates, live list refresh | `@nocobase/app-plugin-realtime-redis` | Redis Pub/Sub is not isolated by `db` index; give each environment a distinct `realtime.namespace` |
| **Message Broker** | Transactional domain events, external messaging | `@nocobase/app-plugin-message-broker-rabbitmq` | Keep open-source `@nocobase/app-plugin-message-broker`; verifies pre-created exchanges and queues at startup |
| **Automatic Snowflake worker IDs** | Numeric primary keys across replicas | `@nocobase/app-plugin-snowflake-worker` | Allocates 32 `workerId` slots (`0`–`31`) via the default server database; keep NTP clocks synchronized |

For plugin registration ordering, full `config.yml` schemas, and `server/config/snowflake.ts` setup, see [Develop › Cluster and distributed backend adaptation](../../../develop/app/engineering/cluster-adaptation.md).

### Runtime configuration sync and node consistency

Building on the layered configuration model in [Application configuration](../configuration.md), keep nodes consistent:

- **Identical static layer**: Mount the same `config.yml` and identical configuration environment variables on every replica, varying only per-instance identifiers (`APP_CONFIG_NODE_ID`, and `SNOWFLAKE_WORKER_ID` if manual).
- **Shared dynamic layer**: With default `config.store.type: database`, runtime settings saved on any instance are stored in the shared server database and polled by peers every 30 seconds by default (`config.sync.pollIntervalMs`), or broadcast immediately if a shared notifier adapter is registered (`config.notifier.adapter`). Strict GitOps teams can set `config.store.type: none` for pure static mode.
- **Sync diagnostics**: Inspect online node revisions, pending-restart flags, and deployment/environment drift anytime via the **Configuration sync** drawer on `/settings/distributed` or `pnpm nocobase config status`.

## Unified rollout workflow and two-instance verification

### Separating database migrations from instance startup

Whether you run PM2, Docker Compose, or Kubernetes, never let multiple replicas race to run migrations or seeds on startup. Explicitly disable auto-run in production `config.yml` for every managed connection:

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

Follow the same four serial steps on every initial rollout or upgrade:

1. **Validate and back up**: Prepare one consistent build or image, production config, and shared services, and back up the database and files. On first migration from single-instance, stop accepting new work and drain local pending jobs.
2. **Run database migrations once**: Execute `node dist/cli/index.js db apply --connection main --json` (or `--all`) from a dedicated command or one-off Job. If it fails, stop immediately without starting new replicas.
3. **Start or roll out replicas**: Once migration succeeds, start all replicas and wait for `/main/api/healthz` to report healthy.
4. **Complete two-instance verification**: Verify real cross-instance behavior before routing production traffic.

### Two-instance acceptance checklist

Passing `config check`, `/api/healthz`, and `/settings/distributed` does not prove cross-instance coordination. Before cutting over production traffic, verify every applicable item across two real instances (Instance A and Instance B) connected to the same shared services:

| Area | Expected observable result |
| --- | --- |
| **Auth, permissions, and secrets** | Signing in on Instance A stays valid when routed to Instance B with identical permissions; signing out invalidates the session on both |
| **File storage** | Files uploaded via A download via B under the same permission checks, and background jobs read attachments normally |
| **Caching and concurrency locks** | Shared cache writes/invalidations on A are visible on B; concurrent requests hitting A and B for the same locked resource stay mutually exclusive |
| **Jobs and Queue** | Jobs submitted on A are processed by B; scheduled tasks fire once per interval rather than once per replica |
| **Realtime and WebSocket** | A browser connected to B receives in-app notifications or progress events published on A and recovers state after reconnect |
| **ID generation and config sync** | Concurrent inserts on A and B have no ID collisions; online settings saved on A take effect on B within the sync interval |
| **Failover** | Stopping one instance keeps requests and sessions working seamlessly on the surviving instance |

## Using natural language to plan and run rollout with an Agent

Before modifying code or scaling out, ask your local development Agent to perform a read-only audit using the bundled Cluster readiness Skill:

```prompt
I plan to run this application as two instances behind a load balancer sharing one public URL.
Please inspect the current configuration, registered plugins, file storage, and business modules, and list every local state component (database, caching, concurrency locks, jobs, queue, realtime, message broker, file storage, ID generation, and runtime config) that must switch to a shared backend, along with the Enterprise plugins required. Share the checklist first without editing files or deploying.
```

Once the plan is confirmed and your shared database, Redis, object storage, and host access are ready, hand the rollout and verification to the Agent (keep secrets in local files or environment variables rather than the prompt):

```prompt
Please implement the confirmed cluster adaptation plan and verify it on two instances in our staging environment.
Connection details for the shared database, Redis, object storage, and target server are in the local deployment directory.
Install and register the required Enterprise distributed plugins, disable auto-migrations on startup, run the database migration once, start two replicas, and verify every item on the two-instance acceptance checklist—including cross-instance login, file access, non-duplicated schedules, realtime delivery, and stopping one replica. Report the actual result for each check.
```

## Related documentation

- Run multiple processes or containers on Linux hosts: [PM2 cluster and Docker Compose](pm2-and-docker.md)
- Deploy, roll out, and package Helm charts on Kubernetes: [Kubernetes and Helm deployment](kubernetes.md)
- Layered configuration, runtime store, and `secrets.keys` rotation: [Application configuration](../configuration.md)
- Single-instance deployment basics and reverse proxy HTTPS: [Production deployment](../deployment/index.md), [Reverse proxy and HTTPS](../deployment/reverse-proxy.md)
- Code-level distributed plugin registration, backend schemas, and extension APIs: [Develop › Cluster and distributed backend adaptation](../../../develop/app/engineering/cluster-adaptation.md)
