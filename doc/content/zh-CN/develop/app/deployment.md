---
title: 部署
metaDescription: "全面掌握 NocoBase 3 生产运行时契约（standalone/embedded 双入口、健康检查、优雅停机、HTML 注入与 PM2 陷阱）、企业版无状态多实例集群改造以及多应用托管控制面架构。"
---

本篇从应用开发者和架构师视角说明 NocoBase 3 生产运行时的工程契约，涵盖单机生产运行（开源社区版默认能力）、企业版多实例无状态集群改造，以及开源 App Host 与企业版多应用平台控制面架构。服务器环境准备、反向代理、Docker Compose、PM2 与 Kubernetes 运维手册详见 [部署指南](../../manual/operations/deployment/overview.md) 与 [集群部署](../../manual/operations/cluster/overview.md)。

## 生产运行时与单机部署契约

`pnpm build` 产出的 `dist/` 同时支持独立进程运行和宿主嵌入式托管，并在启动、健康检查、停机和恢复阶段遵循统一的运行时契约。

### standalone 与 embedded 双入口及健康检查

`dist/package.json` 通过 `exports` 暴露三个入口：`.` 与 `./embedded` 指向 `dist/server/embedded.js`，`./standalone` 指向 `dist/server/standalone.js`。

| 入口文件 | 导出与触发方式 | 适用场景 |
| --- | --- | --- |
| `dist/server/standalone.js` | 由 `server/standalone.ts` 的 `defineStandaloneServer()` 编译而成，仅在 `if (import.meta.main)` 成立时自动调用 `startServer()` | 单机裸进程、`node dist/server/standalone.js`、Docker 容器、PM2 直接运行 |
| `dist/server/embedded.js` | 导出 `createServer(scope)`，不自行监听端口 | 由 `@nocobase/app-host` 托管引擎在同一控制面下按需拉起与路由分发 |

健康检查端点 `GET <APP_BASE_PATH>/api/healthz` 具有以下固定契约：

- 无需认证，豁免限流中间件与常规 `info` 请求日志；
- 直接返回扁平 JSON 对象（**不包裹**在 `{ data: ... }` 中）：

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### 优雅停机、启动期信号保护与恢复锁

- **连接排空与超时预算**：生产服务器默认预留 `30_000` ms HTTP 优雅排空、`35_000` ms 强制退出兜底与 `600_000` ms 请求超时，并受 `APP_SHUTDOWN_TIMEOUT_MS` 停机预算控制。
- **启动期信号保护（`watchStartupShutdownSignals`）**：即使在应用尚未完成启动（例如正在执行数据库迁移或种子初始化）时收到 `SIGINT` 或 `SIGTERM`，运行时也会拦截信号并完成锁与连接释放后再退出，防止数据库迁移锁残留。在 CI 或编排器中要求启动失败直接退出时，可设置 `NOCOBASE_STRICT_STARTUP=true`。
- **备份恢复并发锁**：备份与恢复操作会在 `storage/.nocobase-backup/application.sqlite` 持有共享锁。当另一个进程正在恢复备份时，新启动的服务端会检测到锁并以 `RESTORE_IN_PROGRESS` 拒绝启动，避免半恢复状态对外提供服务。

### 运行时 HTML 注入、环境变量与 PM2 启动陷阱

服务端在响应 SPA 入口页面时通过 `runtime-html.ts` 动态重写 `dist/client/index.html`：将 `./` 相对静态资源路径改写为 `publicBasePath`，按实时配置注入 `client.app` 品牌信息（`title`、`favicon` 及结合 `APP_PUBLIC_ORIGIN` 拼接的 `og:image`）、`<html lang>` 以及 `<script id="nocobase-runtime-config">`。

生产部署最常配置的环境变量如下（完整配置层级见 [服务端配置](server/configuration.md)）：

| 环境变量 | 默认值与说明 |
| --- | --- |
| `APP_BASE_PATH` | 应用挂载路径前缀（如 `/` 或 `/main`） |
| `APP_CONFIG_FILE` | 生产配置文件路径（如 `/app/config.yml`） |
| `APP_STORAGE_DIR` | 本地存储与工作目录（集群中仅视为临时本地目录） |
| `APP_PUBLIC_ORIGIN` | 对外公开访问源站（如 `https://app.example.com`），用于认证回调、Origin 校验与绝对链接生成 |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | 监听地址与端口（运行时默认 `127.0.0.1:13000`，官方 `Dockerfile` 默认覆写为 `0.0.0.0:13000`） |
| `APP_SHUTDOWN_TIMEOUT_MS` | 优雅停机超时毫秒预算 |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | 数据库连接、会话密钥与手工节点 ID 配置 |

> **PM2 启动关键陷阱**：`dist/server/standalone.js` 依赖 `import.meta.main` 判断是否作为主模块直接运行。如果在 PM2 的 `ecosystem.config.js` 中把 `script` 直接设为 `./dist/server/standalone.js`（默认 fork 包装器加载），`import.meta.main` 会评估为 `false`，进程会静默退出并反复重启。正确写法是将 `node` 作为 `script` 并关闭解释器包装：

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Docker 镜像运行与内置备份工具

模板 `Dockerfile` 基于 `node:24.15.0-bookworm-slim` 构建，默认以非 root 用户 `USER node` 运行，预创建 `/app/storage` 与 `/app/backups` 目录，并在镜像层内置了指向 `<APP_BASE_PATH>/api/healthz` 的 `HEALTHCHECK`。镜像中同时预装了 PostgreSQL 17 客户端工具（`pg_dump`、`pg_restore`、`psql`）、MySQL 8.4 客户端（`mysql`、`mysqldump`）、`mariadb-dump` 与 `pigz`，可直接在容器内运行 `node dist/cli/index.js backup ...` 执行逻辑备份与恢复。

## 企业版多实例无状态集群

当需要在负载均衡器后横向扩展同一应用的多个实例时，必须先消除全部进程内本地状态，并将跨实例协作服务切换为共享后端。

### 使用集群就绪检查评估本地依赖项

企业版模板已默认预装并启用 `@nocobase/app-plugin-cluster-readiness`（策略 `preinstall-and-enable`）。管理员可访问 **系统设置 › 系统 › 集群就绪检查**（前端路径 `/settings/distributed`，页面权限 `pageAccess('settings.distributed')`，可弹出单元 `distributedStatus` 与 `distributedGetStatus`），或调用受保护接口 `GET /api/distributed/status`（要求 `actionAccess('cluster.readiness', 'read')`，支持 `scopedKeys: true`，响应头强制 `Cache-Control: no-store`）。

就绪报告会扫描所有已注册服务，按 `sharing: 'local' | 'shared' | 'unknown'` 分类，并在发现仍使用本地内存/单机文件的服务或未声明共享属性的服务（`sharing: 'unknown'` 触发 `service.undeclared`）时给出具体阻塞项。注意：`config.yml` 中没有顶层 `distributed:` 配置段，集群就绪检查读取的是各子系统的真实运行时状态。

### 启用分布式后端插件与外部存储配置

横向扩容前先满足四项共享基础设施前提：

1. **共享服务端数据库并关闭自动迁移**：所有副本连向同一 PostgreSQL / MySQL / MariaDB 实例（见 [数据库连接与方言](database/connections-and-dialects.md)），并在生产配置中将 `database.connections.main.migrations.autoRun` 与 `seeds.autoRun` 设为 `false`，改为发布前统一执行一次 `node dist/cli/index.js db apply`。
2. **共享文件存储**：为所有文件表配置对象存储或共享文件系统，避免只改默认盘而遗漏显式指定本地盘的表（见 [文件存储](server/file-storage.md)）。
3. **一致的密钥、配置存储与会话存储**：所有副本共享同一套 `secrets.keys`、认证密钥、`APP_PUBLIC_ORIGIN` 与 `APP_BASE_PATH`；运行时配置存储落盘于共享服务端数据库（当前节点间配置同步依赖约 30 秒周期的数据库轮询，尚未提供共享推送适配器）。若应用直接使用 `@nocobase/session`，其内置的 `session.stores.redis` 属于**开源社区版内置能力**，无需额外商业插件即可切换，且独立于认证插件依赖的 Caching 服务。
4. **注册企业版分布式后端插件**：以下 7 个插件在企业版模板中采用 `preinstall-only` 策略（已在 `devDependencies` 中预装但默认未启用），按需执行 `pnpm nocobase plugin register <package>` 接入：

| 企业版插件包 | 替代的本地能力 | 关联专题 |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | 进程内缓存（认证状态、业务缓存） | [缓存](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | 进程内分布式锁与互斥控制 | [并发控制](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | 进程内异步作业与定时调度（BullMQ） | [后台任务](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | 通用队列驱动（BullMQ） | [队列](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | 单机 WebSocket 房间与事件广播 | [实时通信](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | 进程内事件总线与跨节点消息投递 | [消息代理](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | 静态环境变量 `SNOWFLAKE_WORKER_ID` 分配 | [ID 生成](server/id-generator.md) |

### Redis 与 RabbitMQ 适配器的拓扑与配置约束

各分布式插件在配置校验阶段实施严格约束，常见踩坑点如下：

- **`realtime-redis`**：**仅支持单机（standalone）Redis**，显式拒绝 `sentinels` 与 `cluster` 拓扑；同时拒绝旧键 `realtime.adapter` / `realtime.redis`，禁止配置 `realtime.broker.namespace`，并禁止覆写 5 项内部安全连接标志。
- **`caching-redis`**：配置键采用严格白名单，仅允许 `host`、`port`、`db`、`username`、`password`（**不支持 `url` 或 `tls`**），且必须提供 `keyPrefix`。
- **`concurrency-redis`**：仅支持单机 Redis，接受 `host`、`port`、`db`、`username`、`password`、`tls`、`connectTimeout`、`commandTimeout`（不支持 `url`、Cluster 或 Sentinel），且必须提供 `namespace`。
- **`jobs-redis` 与 `queue-redis`**：基于 BullMQ 连接配置；切到共享 Redis 作业执行器时，逐项核查 `scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs` 等模块的显式作业通道覆盖，避免个别模块仍回落本地执行器。
- **`message-broker-rabbitmq`**：连接配置为严格互斥联合类型——要么使用 `{ url, tls? }`，要么使用 `{ host, port, username, password, vhost, ... }`，严禁混写；当 `maxAttempts > 1` 时**必须配置 `retry` 路由**；`queue`、`retry.queue` 与 `deadLetter.queue` 名称必须互不相同；适配器不会自动创建交换机或队列拓扑，需在 RabbitMQ 侧预先建好。密码环境变量可使用 `@nocobase/app-plugin-message-broker-rabbitmq` 导出的 `rabbitmqPasswordEnvironment()` 声明。

### Snowflake 自动 Worker ID 分配、预建表与释放权限

在弹性伸缩集群中，使用 `@nocobase/app-plugin-snowflake-worker` 从共享数据库自动租约分配 Snowflake `workerId`，无需为每个副本手工编排 `SNOWFLAKE_WORKER_ID`：

- **提前建表（关键）**：因为生产集群通常会关闭 `migrations.autoRun: false`，在首次启动多副本之前必须先运行 CLI 命令创建租约表，否则节点无法申请 `workerId`：

```bash
node dist/cli/index.js snowflake-worker prepare   # 预建 worker 租约池表
node dist/cli/index.js snowflake-worker list      # 查看所有租约状态
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **租约范围与释放策略**：可通过 `workerIds` 限定该集群可用的 Worker ID 子集；`releasePolicy` 支持 `manual`（默认，需显式释放）与 `heartbeat-timeout`（超时自动回收，为防时钟回拨或长 GC 造成 ID 冲突，超时门槛须大于等于 `86400` 秒）。
- **释放接口与权限要求**：在线释放租约接口为 `POST /api/snowflakeWorker/workers/:workerId/release`，其权限级别为 `risk: 'high'`（**并非**仅限自然人的 `humanOnly`，支持 `scopedKeys: true` 的受限 API Key 或 Run Token 调用），调用方必须**同时持有** `cluster.readiness/read` 与 `snowflakeWorker/release` 两项权限。请求体中 `apply: false` 仅预览释放影响；只有当 `apply: true` 实际执行释放时才要求携带 `Idempotency-Key` 请求头。

## 多应用托管与平台控制面概览

除单应用的横向扩容外，NocoBase 3 还提供在同一基础设施上托管多个独立应用的框架层与企业版平台能力。

### 开源 App Host 与 Docker 托管后端

- **`@nocobase/app-host`**：开源多应用托管引擎，支持 `APP_HOST_MODE=standalone` 与 `managed` 两种模式，以 `dist/server/embedded.js` 契约加载并隔离每个业务应用，对外提供 `/__health`、`/__live`、`/__ready` 探针，并具备冷激活（cold activation）、空闲驱逐（idle eviction）以及 `trustedApps` 受信任应用调用机制。详细机制见 [App Host](../framework/app-host.md)。
- **`@nocobase/app-host-docker`**：基于 Docker 的容器级托管后端，统一使用 `nb-` 容器名前缀、容器内 `13000` 监听端口，并按标准挂载 `/app/storage`、`/app/config.yml` 与 `/app/backups`。

### 企业版部署管理、多应用插件与能力预设

企业版在开源宿主之上提供完整的平台控制面插件，并通过根脚本 `pnpm run app:enable <preset>` 按能力预设组合启用（如 `multi-app`、`sub-app`、`multi-portal`、`tenant` 及其组合预设）：

- **`@nocobase/app-plugin-deployment`**：提供应用包管理、不可变版本仓库、本地或远程 Daemon 节点管理、应用实例生命周期控制、备份与在线迁移（online move）。
- **`@nocobase/app-plugin-multi-app`**：面向业务用户提供「我的应用」（`/multiApp/myApps`）工作台与原生单点登录（SSO），让主应用与子应用独立部署运行的同时共享统一身份入口。

平台级多应用与租户架构指南详见 [多应用管理](../../manual/platform/multi-app.md)。

## 相关文档

- 构建可重定位 `dist/` 产物、切换原生依赖目标平台与打包镜像：[构建](build.md)
- 开源多应用托管引擎、冷激活与嵌入式运行契约：[App Host 托管架构](../framework/app-host.md)
- 单机生产部署与企业版多实例集群运维指南：[使用手册 › 生产部署概览](../../manual/operations/deployment/overview.md)、[使用手册 › 集群部署概览](../../manual/operations/cluster/overview.md)
- 企业版多应用平台操作与统一单点登录管理：[使用手册 › 多应用](../../manual/platform/multi-app.md)
