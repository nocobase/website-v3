---
title: 集群与分布式后端适配
metaDescription: 使用 @nocobase/app-plugin-cluster-readiness、Redis 分布式后端、RabbitMQ 消息代理与 @nocobase/app-plugin-snowflake-worker，将 NocoBase 3 应用改造为无状态多实例集群架构。
minimumEdition: enterprise
---

在负载均衡器后运行同一 NocoBase 3 应用的多个实例，核心前提是消除进程内本地状态，在扩容前将需要跨实例协作的能力切换为共享后端。本文聚焦应用代码改造、企业版插件注册、配置契约与跨实例验证；PM2 集群、Docker Compose、Kubernetes 与反向代理运维步骤见[集群部署](../../../manual/operations/cluster/overview.md)和[部署](../../../manual/operations/deployment/overview.md)。

## 无状态运行时约束

不要仅凭 `package.json` 决定改造范围，应完整核查 `server/plugins.ts`、`server/config/`、生产配置以及业务代码和插件实际调用的服务（例如认证依赖 Caching，通知、邮件、定时任务与知识索引依赖 Jobs，站内消息与任务进度依赖 Realtime，事务内事件发布依赖 Message Broker 与 Concurrency）。

### 共享基础设施与单一职责边界

所有副本必须运行相同兼容版本的构建产物，并满足以下无状态约束：

- **业务数据库**：所有实例连接同一个服务端数据库与表结构。切勿把单机 SQLite 文件复制到多个容器或进程；扩容前先迁移至服务端数据库并安装对应驱动（见[数据库配置与兼容性](../database/database-configuration-and-compatibility.md)）。在生产配置中关闭托管连接的自动迁移与种子执行，改为每次发布统一执行一次，避免多实例启动竞争：

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

- **共享文件存储**：经由实例 A 上传的文件必须能被实例 B 及后台任务读取。应使用对象存储或共享文件系统，并逐一检查每张文件表显式指定的存储盘；仅更改默认存储盘不会迁移历史文件，也不会覆盖显式盘选择。每个实例的 `APP_STORAGE_DIR` 仅视为本地临时工作目录。
- **运行时配置存储与共享密钥**：所有副本必须使用同一套 `secrets.keys`、认证与会话密钥、`APP_PUBLIC_ORIGIN` 和 `APP_BASE_PATH`。启用运行时配置存储（`config.store.type`）时，确保其落盘于共享服务端数据库（而非 SQLite），并保持各节点的部署配置层与环境变量层一致，避免配置版本漂移。
- **会话存储**：若应用直接使用 `@nocobase/session`，检查并将 `session.default` 切换为共享存储。该项独立于认证插件通过 Caching 维护的状态，启用 Caching Redis 不会自动修改它。
- **环境隔离**：同一应用的所有实例必须使用相同的 Redis 命名空间、缓存 `keyPrefix` 和 RabbitMQ vhost；测试、预发布、生产环境则必须使用不同的命名空间、前缀和 vhost。会话粘滞（sticky session）不能替代共享缓存、分布式锁、共享队列或实时代理。

### 本地实现与分布式能力对照

| 能力 | 常见使用方 | 多实例仍使用本地实现时的后果 |
| --- | --- | --- |
| **Caching** | 查询缓存、认证临时状态、限流与使用计数 | 实例 A 写入或失效的状态对实例 B 不可见，登录流程与计数限制表现不一致 |
| **Concurrency** | 共享资源互斥锁、消息代理事务发件箱中继锁 | 本地互斥锁仅保护单进程，多个实例可同时持锁并并发修改同一资源 |
| **Jobs** | 通知发送、文档处理、邮件同步、定时任务 | 待执行任务留在单进程内，各实例会分别重复触发同一条定时计划 |
| **Queue** | 延迟执行、优先级队列、跨实例统一限速 | 消息、去重记录与 `rateLimit` 计数无法在多实例间共享 |
| **Realtime** | 站内通知、任务进度、列表实时刷新 | 事件仅能送达连接在发布实例上的浏览器 |
| **Message Broker** | 事务内业务事件发布、外部系统消息集成 | 默认 `inMemory` 仅在进程内投递，其他实例订阅收不到消息且进程退出即丢失 |
| **ID Generator（Snowflake）** | 数值型主键 ID | 多个实例使用相同 `workerId` 可能生成重复 ID，造成写入冲突 |

同时核查各业务的独立后端配置，如 `scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs`、业务代码中显式命名的缓存／队列／并发后端，以及 `server/config/message-broker.ts` 中的发布者与订阅绑定。仅修改 `*.default` 不会覆盖显式选择。

## 集群就绪检查

### 使用 cluster-readiness 检查实例生效配置

`@nocobase/app-plugin-cluster-readiness`（`@nocobase/app-template-enterprise` 已预注册）提供只读诊断页 **系统设置 › 系统 › 集群就绪状态**（`/settings/distributed`，受 `pageAccess('settings.distributed')` 保护）以及对应的状态接口 `GET /api/distributed/status`（受 `actionAccess('cluster.readiness', 'read')` 保护，支持具备该权限的 API Key 调用）。

手动接入企业版应用时同时注册服务端与客户端：

```ts
// server/plugins.ts（位于 Authentication、Authorization 以及可选的 File、Concurrency 之后）
clusterReadiness;

// client/plugins.ts
clusterReadiness();
```

`GET /api/distributed/status` 基于封闭 Schema 返回诊断信息（绝不泄露连接地址、用户名、密码或令牌），包含：

- **`services`**：Caching、Concurrency、Jobs、Queue、Realtime 以及（启用时的）Message Broker 的默认与命名后端、各适配器声明的共享属性（`sharing: 'shared' | 'local'`）以及适配器是否已注册。
- **`configSync`**：运行时配置存储类型与共享状态、变更通知器状态、当前配置版本号、在线节点统计，以及部署层或环境变量层是否存在分歧。
- **`idGeneration`**：Snowflake 是否通过 `idGeneratorImplementationToken` 运行于 `auto` 模式，或处于 `manual` 模式及其 `workerId`。
- **`checks`**：按 `required`、`recommended`、`ok` 分级输出检查项与可复制的 `config.yml` 修复片段，覆盖数据库方言（标记 SQLite）、本地文件存储盘、本地共享服务、手工 `workerId`、缺失 `secrets.keys` 或 `app.publicOrigin`，以及配置同步漂移。

注册 `@nocobase/app-plugin-cluster-readiness` 不会自动安装 Redis 适配器或使应用变为分布式，且 `GET /api/distributed/status` 仅反映当前应答实例的生效状态。应先用它核对单实例配置，再执行真实双实例验证。

### 扩展或接管集群就绪页面

自定义服务端插件可在 `boot()` 中通过 `@nocobase/app-plugin-cluster-readiness/server` 的 `distributedStatusToken` 注册领域检查项与脱敏扩展数据：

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

客户端插件可通过 `@nocobase/app-plugin-cluster-readiness/client` 的 `distributedStatusSlotsToken` 向 `overview`、`services`、`idGeneration` 或 `checklist` 插槽注册区块（`@nocobase/app-plugin-snowflake-worker` 即借此展示运行实例列表）。应用也可通过 `pnpm nocobase plugin eject cluster-readiness distributedStatus distributedGetStatus` 弹出并接管页面与接口（见[插件管理](../capabilities/plugin-management.md)）。

## 企业版分布式后端插件

### 安装并注册所需商业插件

所有依赖与插件注册均在**应用源码目录**完成并重新构建，不要在运行中的容器或发布目录里临时安装插件。先完成商业源认证（见[开发者总览](../../index.md)），再按核查清单注册需要的插件：

| 能力 | 企业版插件 | 注册入口 |
| --- | --- | --- |
| 集群就绪诊断 | `@nocobase/app-plugin-cluster-readiness` | Server、Client |
| Caching（Redis） | `@nocobase/app-plugin-caching-redis` | Server |
| Concurrency（Redis） | `@nocobase/app-plugin-concurrency-redis` | Server |
| Jobs（Redis） | `@nocobase/app-plugin-jobs-redis` | Server |
| Queue（Redis） | `@nocobase/app-plugin-queue-redis` | Server |
| Realtime（Redis） | `@nocobase/app-plugin-realtime-redis` | Server |
| Message Broker（RabbitMQ） | `@nocobase/app-plugin-message-broker-rabbitmq` | Server |
| Snowflake Worker ID 自动分配 | `@nocobase/app-plugin-snowflake-worker` | Server、CLI、Client（可选集群状态页展示） |

注册前核对版本与 peer 依赖兼容性：

```bash
pnpm view @nocobase/app-plugin-jobs-redis versions --json
pnpm view '@nocobase/app-plugin-jobs-redis@<兼容版本>' peerDependencies --json
pnpm nocobase plugin register @nocobase/app-plugin-jobs-redis --version '<兼容版本>'
pnpm nocobase skills sync
```

注册商业后端时保留既有开源架构装配：

- 保留 `server/app.ts` 中原有的 Caching、Jobs、Queue、Message Broker 与 ID Generator 服务提供者。
- 保留 `@nocobase/app-plugin-concurrency`，并在其后注册 `@nocobase/app-plugin-concurrency-redis`。
- 保留 `@nocobase/app-plugin-message-broker`（提供事务发件箱与收件箱去重），再配合注册 `@nocobase/app-plugin-message-broker-rabbitmq`。
- 调整 `server/plugins.ts` 顺序，使商业后端插件位于依赖它们的业务插件之前，尤其是将 `@nocobase/app-plugin-caching-redis` 放在认证等启动阶段读取缓存的插件之前。
- **安装并注册插件不会自动把内存配置切换为 Redis 或 RabbitMQ。** 须在生产 `config.yml` 中合并以下后端配置（敏感凭据注入见[配置参考](../../reference/configuration.md)）。

### 在 Redis 上配置 Caching、Concurrency、Jobs、Queue 与 Realtime

以下配置中 `redis.internal:6379` 代表所有实例均可访问的 Redis 地址（容器内 `127.0.0.1` 仅指向容器自身）。用于 Jobs 和 Queue 的 Redis 应开启持久化并设置 `maxmemory-policy noeviction`，防止内存淘汰导致待处理任务丢失。

**Caching（`@nocobase/app-plugin-caching-redis`）**——使用 `providers` 与 `driver`（新增 `shared` 项，不要直接修改 `memory` 项，以免把 `maxSize` 等内存专用选项带入 Redis）：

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

Redis 缓存保存 JSON 数据：原内存缓存中的 `Date`、`Buffer` 或类实例须显式序列化并在读取时还原类型。共享缓存不是分布式锁，跨实例互斥应使用 Concurrency。

**Concurrency（`@nocobase/app-plugin-concurrency-redis`）**——使用 `backends` 与 `adapter`：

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

`ttl`（毫秒）是插件自动续期的锁租约时长，并非业务最大执行时间。关键写入仍需依赖数据库约束、事务与幂等设计。

**Jobs（`@nocobase/app-plugin-jobs-redis`）**——跨实例协同一次性后台任务与定时任务：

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

`concurrency` 按每个实例的每个执行器分别计算。保留原有开源 Scheduler 插件（用于 Scheduler 的 Jobs 后端保持 `attempts: 1`），并检查 `scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs` 是否显式指向了 `memory`。

**Queue（`@nocobase/app-plugin-queue-redis`）**——独立于 Jobs，用于延迟执行、优先级与跨实例统一限速：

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

多个实例竞争消费同一共享队列（`rateLimit` 为全集群共享限速）。从本地切换至 Redis 不会自动导入旧的内存状态文件，切换前应先排空本地待处理任务。

**Realtime（`@nocobase/app-plugin-realtime-redis`）**——跨实例转发实时事件，无需改动前端订阅代码：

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

确认 `server/config/realtime.ts` 导出了 `@nocobase/app-server/realtime` 的 `defineRealtimeConfig()` 并在 `server/config/index.ts` 中登记。Redis Pub/Sub 不按 `db` 编号隔离频道，不同环境必须使用不同的 `realtime.namespace`。实时推送不是离线重放队列，客户端断线重连后应通过受权限保护的 API 重新拉取权威状态。

### 在 RabbitMQ 上配置 Message Broker

当业务通过逻辑发布者与订阅名称发送领域事件或与外部系统集成时，将 `@nocobase/app-plugin-message-broker` 从 `inMemory` 切换至 `@nocobase/app-plugin-message-broker-rabbitmq`：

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
        password: <RabbitMQ 密码>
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

RabbitMQ Message Broker 的关键架构要求：

- **预先创建拓扑资源**：应用启动时会校验配置的交换机与队列是否存在（缺失则直接启动失败），但不会自动创建交换机、队列、绑定或死信路由。需在 RabbitMQ 中预先创建，并为对应 vhost 的应用账号授予交换机 `write` 权限与队列 `read` 权限。
- **事务发件箱依赖 Redis Concurrency**：在数据库事务内发布的消息会与业务数据一起落库，提交后再通过 Concurrency 锁保证同一时间只有一个实例执行中继发送。多实例环境下 Concurrency 必须使用 `@nocobase/app-plugin-concurrency-redis`，否则多个实例可能重复发送。
- **至少一次投递与幂等处理**：发布时提供稳定的 `messageId`，对写数据库的订阅开启 `inbox: true` 以便在同一事务内跳过重复消息；外部 API 调用或发信等非事务副作用需独立做好幂等保护。超过 RabbitMQ `consumer_timeout`（通常默认 30 分钟）的耗时任务应转移至 Jobs。

### 分布式 Snowflake Worker ID 分配

Snowflake 在各进程本地生成数值 ID，依赖 5 位 `workerId`（`0` 到 `31`）区分不同进程。PM2 进程序号或容器名不会自动成为 Snowflake `workerId`。

使用 `@nocobase/app-plugin-snowflake-worker` 实现自动分配：

1. 注册插件的 Server、CLI 与 Client 入口（保留 `server/app.ts` 中的 `IdGeneratorProvider` 及 `server/config/index.ts` 中的 `snowflake` 配置项）。
2. 将原 `server/config/snowflake.ts` **替换**为：

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

3. 在 `config.yml` 中启用自动模式：

```yaml
snowflake:
  mode: auto
  releasePolicy:
    strategy: manual
```

运行与架构注意事项：

- **共享服务端数据库**：`mode: auto` 通过独立协调连接池与 30 秒心跳在默认服务端数据库中分配唯一 `workerId`。SQLite 不支持自动分配，会输出告警并回退至手工模式。
- **槽位容量**：共 32 个编号（`0`～`31`），运行中实例、滚动更新期间尚未退出的旧实例以及需要生成记录 ID 的 CLI 命令进程共同占用这些编号。
- **排查与释放**：正常退出会立即归还编号；默认 `manual` 策略不会自动释放异常崩溃遗留的占用。各节点需做好时钟同步（NTP），并在确认旧进程已永久停止后通过 CLI 释放：

```bash
pnpm nocobase snowflake-worker list --json
pnpm nocobase snowflake-worker inspect <worker-id> --json
# 默认仅预览；确认旧进程已永久停止后再附加 --apply 执行：
pnpm nocobase snowflake-worker release <worker-id> \
  --expect-owner '<owner>' --confirmed-stopped --reason '<reason>' --apply
```

若同时安装了 `@nocobase/app-plugin-cluster-readiness`，注册 `@nocobase/app-plugin-snowflake-worker` 的客户端入口后，**系统设置 › 系统 › 集群就绪状态**的 **ID 生成**区域会自动展示**运行中实例**列表（并提供 `/api/snowflakeWorker/workers` 接口）。从界面或接口释放疑似失联的 `workerId` 需要单独的仅限自然人权限 `actionAccess('snowflakeWorker', 'release')` 以及 `Idempotency-Key` 请求头。

## Agent 评审与跨实例验证

### 使用 Agent 审视待改造项

在修改代码或扩容之前，可借助同步后的 `nocobase-app-plugin-cluster-readiness` Skill 让 Agent 审视项目：

```text
我准备把这个应用改造为负载均衡器后的无状态多实例集群。
请检查 package.json、server/plugins.ts、server/config/、已启用插件、文件表以及业务服务。
列出所有需要切换为共享基础设施的本地能力（Caching、Concurrency、Jobs、Queue、Realtime、Message Broker、会话、文件存储、运行时配置存储、Snowflake ID），给出所需企业版插件和配置清单，先不要修改文件。
```

### 正式扩容前的跨实例验收清单

单实例的 `config check`、`/api/healthz` 或 `/api/distributed/status` 通过都不能证明跨实例协作已生效。在正式扩容前，使用连接同一组隔离共享基础设施的两个真实应用进程完成验证：

| 能力 | 跨实例验收依据 |
| --- | --- |
| **认证与会话** | 在实例 A 登录后，后续请求路由至实例 B 无需重新登录；退出登录后两实例均不再认可旧会话 |
| **Caching** | 在实例 A 写入或失效共享缓存键，在实例 B 观察到一致结果 |
| **Concurrency** | 向 A 和 B 并发发起受同一锁保护的请求，验证互斥与等待／忙碌行为符合预期 |
| **Jobs 与 Queue** | 在 A 提交的任务可由 B 消费；周期任务每次触发只执行一次，不随实例数翻倍 |
| **Realtime** | 浏览器 WebSocket 连接在 B 时，能收到 A 发布的受权限保护事件，断线重连后能补读权威状态 |
| **Message Broker** | 在 A 事务提交后消息到达 RabbitMQ，回滚事务不发消息；同订阅仅一个实例处理，重复 `messageId` 被 `inbox: true` 跳过，失败经重试与死信队列流转 |
| **Snowflake** | `mode: auto` 下 A 和 B 获得不同 `workerId`，并发创建记录无 ID 冲突 |
| **文件存储** | 经 A 上传的文件可经 B 按原权限下载，后台任务可正常读取附件 |

完成上述跨实例验证后，按[集群部署](../../../manual/operations/cluster/overview.md)与[部署](../../../manual/operations/deployment/overview.md)指引进行 PM2 集群、Docker Compose、Kubernetes 及反向代理上线。
