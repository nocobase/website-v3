---
title: 集群部署
metaDescription: "面向企业版多实例与高可用运维：使用集群就绪检查（/settings/distributed）评估当前应用缺口，备齐共享基础设施与企业版分布式后端插件，理解运行时配置同步与统一发布流程，并完成双实例上线验收。"
minimumEdition: enterprise
---

当单机实例的 CPU、并发承载或容灾能力不足，或者希望在停止某个节点时业务持续在线，可以将同一份 NocoBase 3 应用运行为多个实例，由负载均衡器统一分发流量。所有实例共用同一个业务数据库、共享存储与对外访问地址，对外表现为一套完整应用。

单纯多启动几个进程并不能构成集群——如果登录态缓存、后台定时任务、并发锁、实时消息、文件存储或 ID 生成仍停留在进程本地，用户两次请求落到不同实例就会出现状态不一致、任务重复触发或文件读不到的问题。正确顺序是：**先用「集群就绪检查」评估缺口 → 切换共享基础设施与分布式后端 → 按部署形态启动多实例 → 在真实双实例上完成业务验收**。

| 部署形态 | 适用场景 | 详细指南 |
| --- | --- | --- |
| **PM2 集群 / Docker Compose 多副本** | 单台高配服务器多核利用，或传统 Linux 主机多实例 | [PM2 集群与 Docker Compose 多实例](pm2-and-docker.md) |
| **Kubernetes / Helm** | 跨物理节点高可用、自动拉起、滚动升级与容器编排 | [Kubernetes 与 Helm 部署](kubernetes.md) |

## 什么时候需要集群部署

- **适合保持单机**：中小团队日常使用、单台服务器硬件余量充足、允许短维护窗口停机升级的场景，沿用[生产部署](../deployment/index.md)的单实例 Docker 或 PM2 方案更省心。
- **需要升级为集群**：需要充分利用多核或跨节点分担流量、避免单点故障导致服务中断、后台异步任务与定时调度需要多节点协同承载，或者组织要求运行在 Kubernetes 平台上。

## 使用集群就绪检查评估现状

企业版应用默认预装并启用了 **集群就绪检查**（`@nocobase/app-plugin-cluster-readiness`），提供只读诊断页 **系统设置 › 集群就绪检查**（`/settings/distributed`），直接按多实例集群标准扫描当前运行实例的生效配置。

### 查看就绪总览与分级检查项

![集群就绪检查主界面，顶部展示检查进度与三张环境快照卡片，下方按必须处理、建议确认和已通过列出阻断项及调整入口](/assets/manual/operations/cluster-readiness-overview.webp)

- **就绪结论与进度条**：页面顶部汇总当前是否满足集群条件（尚不满足、基本满足有项需确认、已满足），并给出 **必须处理**、**建议确认** 与 **已通过** 数量，点击数字或筛选标签即可过滤检查列表。
- **全面覆盖阻断项**：内置检查项涵盖主数据库与辅助连接是否为 SQLite、文件表与默认磁盘是否落在本地磁盘、核心共享服务（缓存、并发锁、后台任务、队列、实时消息及启用时的消息代理）是否仍仅限本机（包含业务代码按名称显式选用的后端）、Snowflake `workerId` 是否仍为手动模式、是否缺少 `secrets.keys` 或 `app.publicOrigin`，以及动态配置同步与漂移问题。
- **插件自动扩展检查**：已安装的其他企业版插件也会把各自的集群约束注册到这里。例如启用[审计日志](../../foundation/audit-logs.md)时，若审计导出落在本地文件系统磁盘会提示为 **必须处理**，若使用本地 `file` 传输会提示为 **建议确认**；展开任一待处理项即可看到调整说明与可复制的 `config.yml` 片段。

### 检查共享服务明细、配置同步与 ID 生成

总览下方的三张 **环境快照** 卡片汇总了集群最核心的三块运行态，并可一键打开明细抽屉：

![核心共享服务明细抽屉，展开展示缓存等服务的当前适配器、用途、对应企业版插件包名与可复制的 config.yml 切换片段](/assets/manual/operations/cluster-readiness-services.webp)

- **共享服务明细**：点开抽屉查看 Caching、Concurrency、Jobs、Queue、Realtime（以及启用时的 Message Broker）各自当前使用的后端、配置来源、用途与对应的企业版插件包名，并直接复制 `config.yml` 切换片段。
- **配置存储与同步详情**：查看当前 `config.store.type`、`config.notifier.adapter`、最新配置修订号以及在线实例状态（是否有节点修订落后、应用报错或部署配置与环境变量不一致）。
- **ID 生成与运行中实例**：手动模式下可直接定位检查项；若已安装并注册 `@nocobase/app-plugin-snowflake-worker`（含客户端入口）且设为 `mode: auto`，页面下方还会直接展示 **运行中实例** 列表（含主机、进程 ID、最近心跳与状态）。对于超过 2 分钟无心跳的 **疑似失联** 槽位，持有高风险、仅限人工会话的 `snowflakeWorker` 释放权限的运维可在确认进程已永久停止后，先预览再安全释放编号。

### 权限与只读诊断边界

- **访问权限**：在[角色与权限](../../foundation/roles-and-permissions.md)的 **系统设置** 中，页面受 `settings.distributed` 访问权保护，接口 `GET /api/distributed/status` 受 `cluster.readiness`（查看集群状态）操作权保护（支持持该权限的 API 密钥读取以便外部巡检）。返回体经过封闭白名单过滤，绝不包含连接地址、账号、密码或令牌，且携带 `Cache-Control: no-store`。
- **只读诊断不等于已完成验证**：启用该页面不会自动安装 Redis 插件，也不会把应用变为分布式；它**只反映当前应答这一个实例的配置快照**，无法替代真实双实例验收。只有当 **必须处理** 清零后，页面底部的 **上线前核对** 清单才会展开，提醒运维在至少两个实例上完成人工实测。

## 准备共享基础设施与分布式插件

### 共享数据库、文件存储、密钥与入口

在增加第二个实例前，先备齐所有副本共用的基础设施：

- **共享服务端数据库**：全部实例连接同一个 PostgreSQL 或 MySQL 等服务端数据库（不可把 SQLite 文件复制到多个容器）。若现有应用使用 SQLite，先完成数据迁移并在源码依赖中安装目标数据库驱动。
- **共享文件存储**：用户从实例 A 上传的文件必须能被实例 B 和后台任务读取。配置对象存储（如 S3、阿里云 OSS，见[文件存储](../../foundation/file-storage.md)）或支持多节点读写的共享文件系统，并逐一检查每张文件表显式绑定的存储盘；仅改默认存储盘不会迁移历史文件，也不会覆盖显式指定。各实例自身的 `APP_STORAGE_DIR` 只作本地临时目录。
- **共享 Redis（及按需 RabbitMQ）**：为需要跨实例共享的缓存、并发锁、后台任务、队列和实时消息准备共享 Redis；承载 Jobs 和 Queue 的 Redis 务必开启持久化并设置 `maxmemory-policy noeviction`，防止待处理任务被淘汰。若应用使用 Message Broker 跨实例发事件或对接外部系统，另备共享 RabbitMQ 与专用 vhost（交换机、队列、绑定与死信路由需由 RabbitMQ 管理员预先创建）。
- **一致的密钥、公开地址与命名空间**：所有实例沿用同一套 `secrets.keys`、认证与会话密钥、`APP_PUBLIC_ORIGIN` 和 `APP_BASE_PATH`。同一应用的所有实例使用相同的 Redis 命名空间、缓存 `keyPrefix` 和 RabbitMQ vhost；测试、预发布、生产环境则必须分别隔离。反向代理与负载均衡器需正确透传协议头、Cookie 与 WebSocket 升级（见[配置反向代理与 HTTPS](../deployment/reverse-proxy.md)），会话粘滞（sticky session）不能替代共享后端。

### 按需接入企业版分布式后端插件

所有依赖安装与插件注册都必须在**应用源码目录**完成并重新构建，不要进入运行中的容器或发布目录临时安装。不同应用用到的服务不同，按「集群就绪检查」的提示只接入实际需要的插件即可（安装与注册不会自动切换内存配置，还需在生产 `config.yml` 中显式选用对应共享后端）：

| 能力 | 典型使用方 | 对应企业版插件 | 关键注意 |
| --- | --- | --- | --- |
| **Caching（缓存）** | 查询缓存、登录与认证临时状态、限流计数 | `@nocobase/app-plugin-caching-redis` | 配置项用 `providers` + `driver: redis`；另若直接使用 `@nocobase/session`，需单独切换 `session.default` |
| **Concurrency（并发锁）** | 资源互斥、消息代理事务发件箱中继锁 | `@nocobase/app-plugin-concurrency-redis` | 保留开源 `@nocobase/app-plugin-concurrency`；使用事务型 Message Broker 时必配 |
| **Jobs（后台任务）** | [定时任务](../../foundation/schedules.md)、通知发送、邮件同步、知识库索引 | `@nocobase/app-plugin-jobs-redis` | 逐一核查 `scheduler.jobs`、`notification.jobs`、`mail.jobs`、`knowledge.jobs` 是否显式指向了本地 `memory` |
| **Queue（队列）** | 延迟执行、优先级队列、跨实例统一限速 | `@nocobase/app-plugin-queue-redis` | 独立于 Jobs；切换前先排空本地状态文件中的旧任务 |
| **Realtime（实时消息）** | 站内信推送、任务进度、列表实时刷新 | `@nocobase/app-plugin-realtime-redis` | Redis Pub/Sub 不按 `db` 编号隔离，不同环境必须使用不同 `realtime.namespace` |
| **Message Broker（消息代理）** | 事务内业务事件发布、外部系统集成 | `@nocobase/app-plugin-message-broker-rabbitmq` | 保留开源 `@nocobase/app-plugin-message-broker`，启动时校验交换机与队列是否存在 |
| **Snowflake ID 自动分配** | 多实例并发生成数值型主键 ID | `@nocobase/app-plugin-snowflake-worker` | 通过默认服务端数据库自动分配 `0` 至 `31` 共 32 个 `workerId`，需保持各节点 NTP 时钟同步 |

上述插件的注册顺序、完整 `config.yml` 契约与 `server/config/snowflake.ts` 替换细节，详见[开发 › 集群与分布式后端适配](../../../develop/app/engineering/cluster-adaptation.md)。

### 运行时配置同步与多节点一致性

结合[应用配置](../configuration.md)的动静分离机制，多实例运行需保持配置一致：

- **静态层全集群统一**：所有节点挂载同一份 `config.yml` 并注入相同的配置环境变量，仅在单节点上按需区分 `APP_CONFIG_NODE_ID`（和手动模式下的 `SNOWFLAKE_WORKER_ID`）。
- **动态层共享同步**：使用默认的 `config.store.type: database` 时，动态配置保存在共享服务端数据库中，任一节点在系统设置页修改后，其余节点默认每 30 秒自动轮询拉取新修订（`config.sync.pollIntervalMs`）；若追求零延迟传播，可接入自定义共享变更通知器（`config.notifier.adapter`）。严格 GitOps 场景可将 `config.store.type` 设为 `none` 进入纯静态模式。
- **同步巡检**：随时通过 `/settings/distributed` 的 **配置同步** 抽屉或命令行 `pnpm nocobase config status` 查看各在线节点的修订号、待重启项以及部署配置/环境变量是否发生漂移。

## 统一发布流程与双实例验收

### 分离数据库迁移与实例启动

无论采用 PM2、Docker Compose 还是 Kubernetes，多实例发布都必须遵循同一原则：**不要让多个实例在启动时同时跑数据库迁移或种子初始化**。在生产 `config.yml` 中为受管理数据库连接显式关闭自动执行：

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

每次首次部署或升级统一按四步串行推进：

1. **校验与备份**：准备同一版本的构建产物或镜像、生产配置与共享服务，备份数据库与业务文件；首次从单机切换时先停止旧实例接收新工作并排空本地待处理任务。
2. **单次执行数据库更新**：由独立命令或一次性 Job 执行一次 `node dist/cli/index.js db apply --connection main --json`（多连接可用 `--all`）；若失败立即中止，不启动新实例。
3. **启动或滚动更新多实例**：迁移确认完成后，启动所有应用副本并等待健康接口 `/main/api/healthz` 就绪。
4. **双实例业务验收**：切入正式流量前，按下方清单验证真实跨实例协作。

### 双实例上线前验收清单

`config check`、`/api/healthz` 与 `/settings/distributed` 通过都不代表跨实例协作已生效。正式放量前，务必在连接同一套共享基础设施的两个真实实例（实例 A、实例 B）上完成以下验证：

| 验证维度 | 预期可观察结果 |
| --- | --- |
| **登录、权限与密钥** | 在实例 A 登录后，请求切到实例 B 无需重登且权限规则不变；退出登录后两实例均失效 |
| **文件存储** | 经实例 A 上传的文件可经实例 B 按原权限下载，后台任务可正常读取附件 |
| **缓存与并发锁** | 经 A 写入或失效的共享缓存对 B 可见；同时向 A、B 发起同一受锁保护操作时严格互斥 |
| **后台任务与队列** | 从 A 提交的任务可由 B 消费；定时任务每周期仅执行一次，不会随实例数翻倍 |
| **实时消息与 WebSocket** | 浏览器连接在 B 时，A 产生的站内信或状态更新能实时送达，断线重连后能恢复最新状态 |
| **ID 生成与配置同步** | 并发在 A、B 创建记录无 ID 冲突；在 A 在线修改外观或设置，B 在轮询周期内同步生效 |
| **节点容灾** | 停止其中一个实例后，反向代理能将请求切至存活实例，业务访问与会话保持连续 |

## 用自然语言让 Agent 协助改造与部署

在把单机应用改造为集群前，可以先让本地开发 Agent 结合应用的集群 Skill 做一次只读诊断，确认需要哪些插件和共享服务：

```prompt
我准备把这个应用部署为负载均衡器后的两个实例，共用同一个访问地址。
请先检查现有配置、已启用插件、文件存储和业务模块，列出哪些本地状态（数据库、缓存、并发锁、后台任务、队列、实时消息、消息代理、文件存储、ID 生成和动态配置）必须改成共享后端，以及需要安装哪些企业版插件。先输出改造清单，不要直接修改代码或部署。
```

确认方案并准备好共享数据库、Redis、对象存储和服务器访问后，再交给 Agent 推进改造与部署（凭据通过本地文件或环境变量提供，不要直接写进提示词）：

```prompt
请按刚确认的方案完成集群适配，并用双实例部署到测试环境验证。
共享数据库、Redis、对象存储和服务器地址已放在本地部署目录的配置文件中。
请安装并注册所需的企业版分布式插件、关闭多实例自动迁移、完成数据库更新后启动两个实例，按双实例验收清单逐项验证登录、文件读写、定时任务不重复、实时消息跨实例送达和停掉一个实例后服务可用，完成后告诉我每项实测结果。
```

## 相关文档

- 在单台或多台 Linux 主机运行多进程/多容器：[PM2 集群与 Docker Compose 多实例](pm2-and-docker.md)
- 在容器编排平台部署、滚动升级与 Helm 化：[Kubernetes 与 Helm 部署](kubernetes.md)
- 理解 `config.yml` 分层、运行时配置库与密钥轮换：[应用配置](../configuration.md)
- 单机部署基础与反向代理 HTTPS 配置：[生产部署](../deployment/index.md)、[配置反向代理与 HTTPS](../deployment/reverse-proxy.md)
- 源码级分布式插件注册、完整后端配置与扩展 API：[开发 › 集群与分布式后端适配](../../../develop/app/engineering/cluster-adaptation.md)
