---
title: App Host 托管架构
metaDescription: 深入理解 NocoBase 3 独立与嵌入式宿主契约（AppScope 与 AppInstance）、App Host 存储分层与 Standalone/Managed 模式、按需激活与内存预算准入、Docker 激活后端及企业版远程节点守护进程。
---

NocoBase 3 将业务应用实例 `Application` 与网络端口监听、进程守护彻底解耦。同一份编译后的应用产物无需修改代码，即可作为独立单进程运行，也可嵌入多应用宿主 `@nocobase/app-host` 中按需托管，或在独立 Docker 容器与远程节点上由控制面统一编排。

本文深入介绍嵌入式宿主契约、App Host 的存储分层与运行模式、按需激活与内存预算机制、Docker 激活后端以及企业版远程节点守护进程。关于应用内部启动顺序，见[启动生命周期](startup-lifecycle.md)；关于常规单应用与多应用部署方式，见[应用部署](../app/deployment.md)。

## 独立与嵌入式宿主契约

通过将 HTTP 入口与宿主生命周期抽象为 `AppInstance` 和 `AppScope` 两个契约，应用代码只需关注业务运行时，不必耦合端口绑定或进程托管方式。

### AppInstance 与 AppScope 边界

默认应用模板同时提供两个服务端入口，共享同一份 `server/runtime.ts` 与 `server/app.ts`：

- **独立进程入口（`server/standalone.ts`）**：调用 `@nocobase/app-server/node` 的 `defineStandaloneServer({ rootDir, appRuntime, createServer })`，为单应用进程创建独立 `AppScope`、应用 `createPublicBasePathAdapter()` 挂载基路径（并支持可选的监听级 `proxy` 转发），最终拉起 Node HTTP/WebSocket 服务器并监听退出信号。
- **宿主嵌入入口（`server/embedded.ts`）**：导出标准工厂 `createServer(scope)`，按固定顺序执行 `resolveAppRuntime(appRuntime, scope)` → `createApp(runtime)` → `startApplicationInScope(scope, app)`。其中 `startApplicationInScope()` 会通过 `scope.registerDisposer('application', onceAsync(() => app.shutdown()))` 把应用关闭绑定到宿主作用域，随后调用 `app.start()`。

两个核心接口由 `@nocobase/app-server/runtime` 定义（App Host 仅导入其类型声明，不直接加载 `@nocobase/app-server` 运行时模块）：

| 契约 | 持有方 | 核心成员与职责 |
| --- | --- | --- |
| `AppInstance` | 应用（`Application` 直接实现） | `fetch`（Web Fetch 请求处理器）、`config`（`AppConfigAccessor` 配置访问器）、可选的 `websocket`（`AppWebSocketHandler`，由 `@nocobase/app-websocket` 在宿主与应用间共享） |
| `AppScope` | 宿主传入 | `id`、`basePath`、`mode`（`'embedded' \| 'standalone'`）；`signal`（`AbortSignal`）、`onBeforeDestroy()` 与 `registerDisposer(name, dispose)` 生命周期钩子；`paths`、`env`、`configPath`、`managedConfig`、`logging` 与 `restartOrchestrator` |

作用域销毁时，`AppScopeLifecycle` 先中止 `signal`，再依次执行 `onBeforeDestroy` 回调，最后按**注册逆序**执行所有 `registerDisposer` 清理函数。嵌入模式下 `scope.env` 默认为空映射，不会隐式读取工作目录中的 `.env` 文件；仅单机进程内 Host 会注入 `restartOrchestrator`，允许应用请求宿主在响应返回后重启自身。

### 窄路由归属与前缀剥离

App Host 要求部署产物必须包含 `dist/server/embedded.js`，并将路由归属严格收敛到两条规则：

```text
/<app>/assets/*  →  dist/client/assets/*   （可选静态资源兜底，可由 Nginx、CDN 或对象存储直接承接）
/<app>/*         →  dist/server/embedded.js （剥离 /<app> 前缀后派发给嵌入式应用运行时）
```

路径剥离后，外部请求 `/demo/api/info` 会以 `/api/info` 到达嵌入式应用，WebSocket 连接 `ws://<host>/demo/ws` 会以 `/ws` 到达应用。需要特别注意：`dist/client/index.html` **不是**宿主的静态兜底文件，SPA 入口 HTML、服务端渲染、重定向与认证回调全部由 `dist/server/embedded.js` 自行接管。在托管模式下，部署声明还可指定 `HostDeploymentSpec.hostname` 实现独立子域名路由（在对应域名下以 `/` 为根路径运行）。

## App Host 存储分层与运行模式

`@nocobase/app-host` 为多应用托管提供隔离的存储布局、产物安全校验，以及面向单机和受控集群的两种运行模式。

### 四类目录隔离与产物校验

App Host 将不可变代码、可变业务数据与控制面状态分离在四类独立生命周期的目录中：

```text
storage/
  apps/artifacts/              不可变 .tar.gz 发布归档（本地 FS 或 S3 Drive）
  apps/revisions/<appId>/<sha256>/  按内容寻址的展开代码目录（不可变，最多保留最近 3 个版本）
  apps/volumes/<appId>/        持久化配置（configs/）、业务 storage/、应用日志与 backups/
control/                       受控模式的操作日志（operations/<scopeId>/）与容量策略持久化
```

各目录职责与安全边界如下：

- **不可变修订与快速回滚**：受控部署通过 SHA-256 校验归档并展开到 `apps/revisions/<appId>/<sha256>`，同时写入已安装标记与原子指针 `<appId>/.active-revision`。运行中实例始终锁定自己启动时的修订目录，替换版本时互不干扰；替换成功后保留最近使用的 3 个修订版本以便秒级回滚，更旧版本在后台清理。
- **卷与日志隔离**：应用运行日志写入 `storage/apps/volumes/<appId>/storage/logs/app.<UTC-date>.<part>.log`；进程内备份归档存放在 `<appVolumesDir>/<appId>/backups/`，刻意位于应用 `storage/` 目录之外，避免备份套娃。
- **归档安全与超时防护**：解压前先列举归档条目，拒绝符号链接、特殊文件、绝对路径、`..` 穿越与保留路径 `.nocobase-artifact.json`。校验和与解压在单个串行 Worker 中执行，默认超时 120 秒（`host.artifactWorker.timeoutMs`）；远端归档读取默认 60 秒空闲超时（`host.artifactRead.idleTimeoutMs`）与 10 分钟总超时（`host.artifactRead.timeoutMs`），读取超时自动重试一次。

### Standalone 模式与 Managed 模式

Host 启动时通过 `APP_HOST_MODE`（或配置 `host.mode`）确定模式，且在进程生命周期内固定不变，受控模式绝不会在控制面失联时退回本地目录发现：

- **Standalone 模式（`APP_HOST_MODE=standalone`，默认）**：扫描 `appRevisionsDir` 下的本地应用目录（读取 `<appId>/.active-revision` 或直接识别 `<appId>/`），在首个请求到达时懒启动对应应用。
- **Managed 模式（`APP_HOST_MODE=managed`）**：面向发布管理或控制面平台。HTTP 端口仅保留最小存活与就绪探针，不暴露任何管理 HTTP 接口；所有编排指令通过 `AppHostSupervisor` 建立的已认证 Node IPC 通道（`HostManagementService`）执行。当子进程意外退出时，Supervisor 按指数退避自动拉起并重放最近接受的部署集。

Managed 模式的核心控制面能力包括：

| 控制面能力 | 核心机制 |
| --- | --- |
| **`HostScope` 作用域隔离** | 部署集与部署规格可绑定 `scope`（`id`、`backend?`、`backendConfig?`、`secret?`），各作用域拥有独立修订号，跨作用域操作返回 `APP_OWNED_BY_OTHER_SCOPE`，凭据永不写入应用定义 |
| **幂等 `operationId` 与日志** | 每次部署、备份或恢复在同一作用域内按 `operationId` 最多执行一次，结果持久化在 `control/operations/<scopeId>/`（保留 30 天、每作用域最多 500 条），跨重启可查询 `running`、`succeeded`、`failed` 或 `interrupted` |
| **增量恢复 `restoreDeploymentSet`** | 启动时根据本地已安装修订元信息恢复注册表，不重新下载或解压归档；开启 `partial: true`（需检查 `capabilities.partialRestore`）后按条目返回 `rejected` 列表，不影响其他正常应用 |
| **在线配置发布 `publishAppConfig`** | `capabilities.configPublish` 为 `2` 时启用。在单应用队列中先写入 `preflight/` 并调用应用的 `config.preview()` 预检（脱敏返回 `CONFIG_INVALID`），支持 `mode: 'live-only'`（拒绝需重启变更并返回 `CONFIG_REQUIRES_RESTART`）与 `mode: 'any'`（默认）；原地覆盖前保留最近 3 份 `.bak.<revision>` 备份并更新 `config-published.json`，重载失败时自动回滚（`CONFIG_PUBLISH_FAILED` / `CONFIG_ROLLBACK_FAILED`），详见[配置加载机制](configuration-loading.md) |
| **宿主编排备份与恢复** | `createBackup`、`restoreBackup`、`deleteBackup` 与 `removeDeploymentKeepingBackups` 调用应用自带的 `@nocobase/app-cli` `backup` 命令（`create`、`verify`、`inspect`、`restore`）。恢复前在应用仍运行时校验完整性、产物与 `configSha256`，写入 `checkpoint: 'restored'` 防重复覆盖；针对独立外部数据库支持 `filesOnly: true`（`--files-only`），仅备份与恢复本地文件 |

## 按需激活、生命周期状态与内存预算

为了在有限的服务器内存上托管数十甚至上百个低频或间歇访问的应用，App Host 将激活、休眠与内存准入纳入统一的状态机管理。

### 四种生命周期状态与冷启动体验

每个已注册应用在 Host 中处于四种生命周期状态之一，由后台驱逐循环（`evictionIntervalMs`，默认 60 秒）推进流转：

```text
  [dormant] ── 首次请求（重新展开归档） ──▶ [starting] ── 启动就绪 ──▶ [running]
      ▲                                       ▲                          │
      │ 超过 dormantAfterMs（仅 Managed）      │ 首次请求                  │ 超过 idleStopMs
      └────────────── [stopped] ◀─────────────┴──────────────────────────┘
```

- **`running` / `starting`**：运行中或正在激活。活跃 HTTP 请求、尚未关闭的 WebSocket 连接、`activation: 'eager'` 或显式设置 `idleTtlMs: 0` 的应用不会触发空闲停止。
- **`stopped`**：无运行中实例，但展开后的修订代码仍在磁盘。由 `idleStopMs`（对应 `resourcePolicy.idleTtlMs`，未指定时默认使用 Host 全局 5 分钟）驱动，从最后一次有效访问开始计时。
- **`dormant`（仅 Managed 模式）**：停止运行时并删除 `apps/revisions/<appId>/` 下全部展开代码，仅保留部署定义、配置与数据卷。由 `dormantAfterMs` 驱动，并将最后访问时间与休眠态持久化到 `.lifecycle.json` 中供 Host 重启恢复。针对休眠应用的静态资源请求会按需展开文件而不启动运行时。

冷启动过程中的交互体验与防风暴保护如下：

- **浏览器与接口分流等待**：应用激活期间，浏览器页面导航请求（`GET`/`HEAD`、`Accept: text/html`、`Sec-Fetch-Mode: navigate`）等待 `activationHoldMs`（默认 1.5 秒）后，返回每 2 秒自动刷新的 503 启动等待页；API 请求与 WebSocket 升级等待 `activationWaitMs`（默认 60 秒），超时返回带 `Retry-After` 的 503（`code: 'APP_STARTING'`）。激活失败后 10 秒内直接返回错误页或 `APP_START_FAILED`，避免瞬时雪崩重试。
- **拒绝唤醒保护（Rejected-wake guard）**：返回 `401` 或 `403` 的请求与握手不会刷新最近访问时间。应用空闲停止后，携带 `Authorization` 或 `X-API-Key` 且命中历史拒绝记录的后台轮询请求会被直接返回 503 与 `Retry-After`，防止失效凭据反复冷启动应用。Host 仅在内存中保存最多 1024 条 SHA-256 指纹（不保存明文凭据，不记录纯 Cookie 或无凭据表单，重启即清空，绝不作为认证缓存）。

### 内存预算准入、容量淘汰与优雅轮换

进程内冷启动严格**串行执行**，并在加载新模块前实时采样内存，由 `host.memoryBudget` 控制：

| 参数 | 默认值 | 作用 |
| --- | --- | --- |
| `targetRatio` | `0.7` | V8 堆预算比例，要求 `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | 单次冷启动预留内存 headroom（MiB） |
| `reserveMb` | `0` | 系统与主进程额外保留内存，要求 `availableMemory >= appMemoryMb + reserveMb`（结合 cgroup 感知的 `process.availableMemory()` 与 Linux `MemAvailable`） |
| `rssBudgetMb` | `0` | 可选进程 RSS 上限（非 0 时独立校验 `rss + appMemoryMb <= rssBudgetMb`） |
| `startupTimeoutMs` | `120000` | 单次冷启动超时时间（毫秒） |
| `maxPendingStarts` | `32` | 运行中与排队中的冷启动总数上限 |
| `maxActiveApps` | 未设置 | 可选的人工并发活跃应用数上限 |

上述内存条件互相独立，且准入过程绝不强制触发 GC。Host 状态通过 `counters.startCapacity` 对外报告当前是否还能容纳下一个冷启动应用（给出 `availableMemoryBytes` 与阻断原因 `'maxActiveApps'`、`'memory'` 或 `null`）。

当容量不足时，Host 依次采用两层治理策略：

1. **安全空闲淘汰（`host.evictIdleOnCapacity`，默认 `true`）**：优先淘汰最近最少访问且安全可停的空闲应用（1 分钟内被访问过、有在途请求或 WebSocket 连接、正在启动或常驻的应用均排除在外）。若找不到安全候选或淘汰后仍不足，则返回 503 `APP_CAPACITY_EXCEEDED` 与 `Retry-After`。受控模式下可通过 `setCapacityPolicy({ evictIdleOnCapacity })` 在线调整并持久化到 `controlDir`。
2. **宿主优雅轮换（`prepareRotation`）**：Node.js 进程内无法卸载已导入的 ESM/CJS 模块，停止应用并不能完全回收模块缓存占用的内存。Host 状态会暴露 `counters`（`activations`、`idleStops`、`dormancies`、`materializations`、`startupTimeouts` 及已加载但无活跃实例的修订计数）。控制面在连续 3 次间隔至少 10 秒采样确认存在内存拒绝与非活跃已加载修订后，先暂停新修订加载，再调用 `prepareRotation` 原子预留 Host：监听器在任意 `await` 前同步获取入口租约，在达到等待上限后按 `drainTimeoutMs`（如 30 秒）排空在途响应并对新请求返回 503 与 `Retry-After`，重启后通过带 `rotationRecovery: true` 的作用域部分恢复重建实例（频率受限于每小时最多 2 次、间隔不少于 15 分钟）。

## Docker 激活后端

`@nocobase/app-host-docker` 实现了 `external-service` 类型的激活后端（名称为 `docker`），让每个应用在独立容器中运行，同时完整复用 App Host 的注册表状态机、按需启停、休眠与备份编排。

### 凭证隔离、容器网络与无间隙切换

Docker 后端持有本机 Docker Engine 凭据，因此**禁止与不可信的进程内应用共享同一 Host 进程**（`createAppHost` 默认拒绝此组合，除非显式声明 `trustedApps`）。生产中通过独立可执行文件 `app-host-docker`（`@nocobase/app-host-docker/cli`）运行专门的 Docker Host。

Docker 后端内置以下约定与安全边界：

- **容器与网络约定**：容器名称前缀 `nb-`，接入统一共享网络 `nb-apps`，容器内部监听端口 `13000`，持久化数据卷挂载到 `/app/storage`，配置文件复制到 `/app/config.yml`，每个应用除正在使用的镜像外最多保留 3 个历史发布镜像，停止与排空超时为 30 秒。
- **最小权限隔离**：容器永不挂载 Docker Socket，移除全部 Linux Capabilities 并启用 `no-new-privileges`，环境变量仅透传 `NODE_ENV` 与必需的 `APP_*` 变量。作用域拉取凭据（`HostScope.secret.registryAuth`）仅在绑定作用域时传给后端，永不写入应用定义或磁盘文件。
- **双拓扑容器连通**：当 Host 直接运行在宿主机上时，容器端口仅绑定到 `127.0.0.1` 的随机端口，不对外暴露；当 Host 本身运行在同一 Docker Engine 的容器中时，Host 自动加入 `nb-apps` 网络直连容器地址。
- **先启后切的无间隙部署（`replacement: 'start-first'`）**：
  1. 按目标平台摘要（digest）拉取 CI 预先构建并推送的镜像（`HostDeploymentSpec.images`，标记为 `nb-<app>:d-<12位摘要>`），后端绝不在宿主机现建镜像。
  2. 在旧容器旁创建新容器，并在每次启动前将配置文件复制进容器。
  3. 通过容器内 `<basePath>/api/healthz` 健康检查（最长 180 秒，轮询间隔 `pollIntervalMs: 1000`）并验证 Host 可达性（`reachTimeoutMs: 15000`）。
  4. 新容器就绪后，注册表瞬时将流量切换至新实例，再优雅排空并移除旧容器。

### Host 作为统一入口、容器接管与一次性备份

Docker 模式下无需额外引入独立路由容器，App Host 自身即作为流式 HTTP 与 WebSocket 反向代理入口：

- **统一按需生命周期**：所有路径模式（`/<appId>/...`）与子域名模式（`hostname`）流量经由 Host 转发至对应容器。空闲停止仅停止并保留容器以实现快速重启；休眠则移除容器但保留数据卷和镜像，下次访问时按原定义重建容器。
- **跨 Host 重启的容器接管**：Host 关闭时执行 `detach`，运行中的容器继续对外服务（配合 `unless-stopped` 策略）；新 Host 启动后按确定性容器命名执行 `inspect` 并直接接管健康容器，无需重启应用。
- **一次性容器备份**：执行 `createBackup`、`restoreBackup` 或 `deleteBackup` 时，后端使用该应用对应版本的镜像启动一次性容器，挂载应用 `/app/storage` 卷与独立备份卷 `nb-<app>-backups`（挂载点 `/app/backups`），执行 `node dist/cli/index.js backup ...` 并在退出后立即删除容器。删除备份时仅挂载备份卷且断开网络。

## 企业版远程节点守护进程

在企业版多节点部署架构中，`@nocobase/app-daemon` 运行在每台远程 Linux 或 macOS 服务器（需 Node.js 24 及以上）上，接管该节点上的单个受控进程内 App Host，使主应用（Main）能够跨主机编排子应用与租户实例。

### 节点托管、独占卷锁与指标上报

App Daemon 默认将状态保存在 `~/.nocobase-daemon`（可通过 `NOCOBASE_DAEMON_HOME` 覆盖），其核心运行机制如下：

- **一次性令牌注册与双地址解耦**：管理员从 Main 复制安装命令，安装器校验归档 SHA-256、写入 `config.yml` 并使用一次性令牌完成注册（令牌绝不落盘），节点获得 12 位 Nano ID 身份。配置文件将本地 Host 监听地址（`node.appHost.listen` / `port`）与 Main 可达的 `node.addresses.internal`、用户访问的 `node.addresses.public` 明确分开，管理链路基于 `@nocobase/app-daemon-protocol` 运行在已认证的 HTTPS/WSS 通道上。
- **独占卷锁与故障恢复**：受控 Host 子进程在存活期间持续持有存储卷的独占锁。Daemon 崩溃重启后，新子进程最多等待 30 秒获取独占锁（以及最多 45 秒重新打开操作日志），超时则以 `HOST_START_FAILED` 拒绝启动，防止双进程并发破坏同一数据目录。
- **实时资源、存储与备份协同**：
  - **主机资源上报**：连上 Main 后每分钟通过管理 WebSocket 上报 `cpuPercent`、cgroup 感知的 `memory.totalBytes` / `availableBytes`、`loadAverage` 以及 `node.appHost.directory` 所在文件系统的 `disk` 容量。
  - **实例存储上报**：建连时及每 5 分钟扫描 `volumes/<instanceId>/storage` 下常规文件的逻辑字节数（跳过符号链接），涵盖本地数据库、上传文件与日志。
  - **远程实例备份与容量策略**：建连时探测 `PATH` 上的数据库客户端工具（PostgreSQL、MySQL、MariaDB）并随状态上报；备份归档传输使用 Main 来源与短期授权令牌。授权调用方还可通过 Main 接口 `PUT /api/deployment/nodes/{id}/capacityPolicy` 在线调整节点的 `evictIdleOnCapacity` 策略。

### 受控自动轮换与定时自动更新

针对长期运行的远程节点，App Daemon 在稳定性与运维自动化上提供两项受控机制：

- **受控自动 Host 轮换**：节点级开关默认关闭。管理 WebSocket 握手通过请求头 `x-nocobase-daemon-recycle: 1` 协商扩展能力，私有指令 `setRecyclePolicy`、`recycleHost`、`recoverHost` 与 `confirmRecovery` 严格绑定节点 ID、Host 世代号、策略修订号与递增序列号。Daemon 在存在未完成写操作或未确认部署结果时拒绝轮换；一旦在磁盘确认接受轮换指令，即使管理链路短暂断开也能完成排空与重建，而在纯管理断连期间原有租户流量不受影响。
- **定时自动更新（`nocobase-daemon update`）**：Daemon 每次连接 Main 时检查新版本。默认配置 `update.auto: cron` 在节点本地时间每日 02:00 起叠加每节点固定的 0–59 分钟抖动执行更新（也支持 `auto: off` 与 `auto: immediate`）。更新过程保留上一版本，若新 Host 启动失败则自动回退到旧版本并跳过该故障版本，直到有更新版本发布或人工介入执行 `nocobase-daemon update`。

## 相关文档

- 客户端、服务端与 CLI 启动顺序及生命周期钩子：[启动生命周期](startup-lifecycle.md)
- 服务端五层配置模型、`config.preview()` 与热重载机制：[配置加载机制](configuration-loading.md)
- 构建发布产物、环境变量与单机/容器部署指南：[应用部署](../app/deployment.md)
- 核心包与商业版插件总览：[核心包与插件列表](../reference/packages-and-plugins.md)
- 多应用平台架构与运行模式：[多应用架构](../../manual/platform/multi-app.md)
- 企业版多租户隔离与远程节点调度：[多租户概述](../../manual/platform/multi-tenant/overview.md)
