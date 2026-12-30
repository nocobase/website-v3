---
title: App Host 托管架构
metaDescription: 深入解析 NocoBase 3 宿主解耦契约（AppInstance 与 AppScope）、四种托管形态与隔离光谱、面向开发者的可托管编码红线、App Host 存储分层与按需内存治理、Docker 容器后端及企业版远程节点架构。
---

NocoBase 3 将业务应用实例 `Application` 与网络端口监听、进程守护彻底解耦。同一份 `pnpm build` 产出的 `dist/` 无需修改代码，即可作为独立单进程运行，也可嵌入开源多应用宿主 `@nocobase/app-host` 按需托管，或切换至 Docker 容器后端与企业版远程节点由控制面统一编排。

> [!TIP]
> 本页面向系统架构师以及希望理解多应用托管机制与应用编码约束的开发者。如需了解应用内部启动顺序与作用域销毁流程，见 [启动生命周期](startup-lifecycle.md)；如需查看单机生产运行时与集群部署实操，见 [部署](../app/deployment.md)；如需了解企业版多应用与多租户平台操作，见 [多应用](../../manual/platform/multi-app.md) 与 [多租户概览](../../manual/platform/multi-tenant/overview.md)。

## 宿主解耦契约与四种托管形态

通过将请求入口与宿主生命周期抽象为 `AppInstance` 和 `AppScope` 两层契约，应用代码只需关注业务运行时，不必耦合端口绑定或进程托管模型：

::figure app-host-architecture | NocoBase 3 宿主解耦契约、四种托管形态与存储分层示意图

### 四种托管形态与隔离光谱

四种形态共用同一份编译产物，在隔离强度、冷启动延迟与单机承载密度上形成清晰梯度：

| 托管形态 | 核心包 / 入口 | 版本 | 隔离级别 | 冷启动与单机密度 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| **独立单进程** | `server/standalone.ts` | 社区版 | 独立 OS 进程 | 常驻无冷启，单进程单应用 | 常规单应用生产、Docker / K8s 横向多副本 |
| **进程内多应用 Host** | `@nocobase/app-host` | 社区版 | 同进程协作式隔离（独立容器与数据卷，共享进程与模块缓存） | 秒级冷启，单机高密度承载数十至上百低频应用 | 内部多系统托管、受信任低频或间歇访问应用 |
| **Docker 容器后端** | `@nocobase/app-host-docker` | 社区版 | 容器级强隔离（独立进程与权限边界） | 容器级冷启，中等密度 | 不可信应用、多租户或需强资源与凭据隔离的场景 |
| **远程节点守护进程** | `@nocobase/app-daemon` | 企业版扩展 | 跨服务器物理/进程隔离 | 多节点弹性扩展 | 企业版多应用平台与多租户跨主机统一编排 |

### `AppInstance` / `AppScope` 双向契约与窄路由

默认应用模板提供两个服务端入口，共享同一份 `server/runtime.ts` 与 `server/app.ts`：

- **独立进程入口（`server/standalone.ts`）**：自建 `AppScope`，挂载公开基路径（支持可选监听级 `proxy`），拉起 Node HTTP / WebSocket 服务器并监听系统退出信号。
- **宿主嵌入入口（`server/embedded.ts`）**：导出标准工厂 `createServer(scope)`，依次执行 `resolveAppRuntime()` → `createApp()` → `startApplicationInScope()`（将 `app.shutdown()` 绑定至宿主作用域清理器后启动应用）。

两个核心契约由 `@nocobase/app-server/runtime` 定义（App Host 仅导入类型声明，不耦合业务运行时实现）：

| 契约 | 持有方 | 核心成员与职责 |
| --- | --- | --- |
| `AppInstance` | 应用（`Application` 实现） | Web Fetch 处理器 `fetch`、配置访问器 `config`、可选实时处理器 `websocket`（经 `@nocobase/app-websocket` 在宿主与应用间共享） |
| `AppScope` | 宿主传入 | `id`、`basePath`、`mode`（`'embedded' \| 'standalone'`）；`signal`、`onBeforeDestroy()` 与 `registerDisposer()` 生命周期钩子；`paths`、`env`、`configPath`、`managedConfig`、`logging` 与可选 `restartOrchestrator`（仅单机进程内 Host 注入） |

作用域销毁时的逆序清理步骤见 [启动生命周期](startup-lifecycle.md)。App Host 将托管路由归属严格收敛到两条规则：

- `/<app>/assets/*` 指向 `dist/client/assets/*`（可选由 Nginx、CDN 或对象存储直接承接）；
- `/<app>/*` 在剥离 `/<app>` 前缀后派发给 `dist/server/embedded.js`（外部 `/demo/api/info` 以 `/api/info` 到达应用，WebSocket 同样剥离前缀；配置独立 `hostname` 时则在该域名下以 `/` 为根路径）。

务必注意：`dist/client/index.html` **不是**宿主的静态兜底文件。SPA 首屏 HTML 需在运行时动态注入配置与改写 `publicBasePath`，认证回调与重定向亦由 `dist/server/embedded.js` 接管。

### 面向应用与插件开发者的可托管编码红线

编写既能单机运行又能安全嵌入 App Host（支持冷启动、空闲停机、在线改配置与优雅轮换）的代码，必须遵守五条红线：

1. **禁止在模块顶层存放业务状态或共享连接**：同一进程会同时运行多个应用实例（甚至同一应用的多个修订版），所有服务实例与连接池必须经 `Application.container` 隔离，切勿依赖模块级全局变量。
2. **不要假设进程永远常驻**：托管实例随时可能因空闲停止被 `shutdown()` 并在下次请求时冷启动；任何需要跨请求保留的业务状态必须持久化到数据库或 `paths.storageDir`。
3. **不把 `dist/client/index.html` 交给静态托管**：仅可将带哈希指纹的 `assets/` 交给 CDN，HTML 入口必须经由服务端应用响应。
4. **嵌入模式下不隐式读取 `.env`**：宿主不会加载工作目录中的 `.env` 文件，环境变量由宿主经 `scope.env` 显式注入。
5. **所有外部资源必须挂入关闭钩子**：定时器、队列消费者、订阅与私有连接务必在 `ServiceProvider.shutdown()` 或 `scope.registerDisposer()` 中释放，避免空闲停机与宿主轮换泄漏句柄。

## 存储分层与两种运行模式

`@nocobase/app-host` 将不可变代码、可变数据卷与控制面状态拆入四类独立生命周期目录（对应上方架构图下半区），并实施严格的归档安全防护：

- **归档校验与安全解压（`apps/artifacts/`）**：支持本地文件系统或 S3 对象存储。解压前先扫描归档条目，拒绝符号链接、特殊文件、绝对路径、`..` 穿越与保留元数据路径；校验和与解压在串行 Worker 中执行，具备空闲与总超时防护及读取自动重试。
- **内容寻址修订与秒级回滚（`apps/revisions/`）**：通过 SHA-256 校验后展开至 `<appId>/<sha256>/`，以原子指针 `.active-revision` 切换激活版本。运行中实例锁定启动时的修订目录不受替换干扰，替换后保留最近 3 个修订版本支持秒级回滚，更旧版本后台清理。
- **数据卷与备份隔离（`apps/volumes/`）**：按 `<appId>/` 隔离配置文件、业务 `storage/` 与运行日志；进程内 `backups/` 目录刻意放在 `storage/` 之外，避免备份套娃，且在应用休眠清除代码时完整保留。

Host 通过 `APP_HOST_MODE`（或 `host.mode`）在启动时锁定运行模式，进程生命周期内固定不变，**受控模式在控制面失联时绝不会静默退回本地目录发现**：

- **Standalone 模式（默认）**：扫描本地修订目录识别 `<appId>`，在首个请求到达时懒启动对应应用。
- **Managed 模式**：面向平台控制面。HTTP 端口仅保留最小存活与就绪探针，不暴露管理接口；所有编排指令经 `AppHostSupervisor` 建立的认证 Node IPC 通道执行，子进程异常退出时按指数退避自动拉起并重放最近部署集。

Managed 模式提供五项核心控制面能力：

| 控制面能力 | 核心机制 |
| --- | --- |
| **`HostScope` 作用域隔离** | 部署集与规格绑定独立作用域，跨作用域操作直接拒绝，镜像拉取等凭据永不写入应用定义或磁盘 |
| **幂等 `operationId` 与日志** | 同一作用域内的部署、备份与恢复按 `operationId` 最多执行一次，结果持久化至 `control/`，跨重启可查状态 |
| **增量与部分恢复** | 启动时根据本地已安装修订恢复注册表，不重新下载解压归档；支持部分恢复隔离单条异常而不拖垮正常应用 |
| **在线配置预检发布** | 在单应用队列中先调用应用 `config.preview()` 预检（支持仅热更新或全量发布），落盘前自动保留历史备份，重载失败自动回滚（底层对账见 [配置加载机制](configuration-loading.md)） |
| **宿主编排备份与恢复** | 调用应用自带 CLI `backup` 命令，恢复前在线校验归档完整性与配置一致性；针对外部独立数据库支持 `--files-only` 仅备本地文件 |

## 按需激活、内存预算与优雅轮换

为在有限内存上稳定托管数十至上百个低频应用，App Host 将状态流转、冷启动防风暴与内存治理纳入统一机制：

::figure app-host-lifecycle-budget | App Host 按需四态生命周期与内存预算治理示意图

### 四态生命周期与冷启动防风暴

后台驱逐循环（默认每 60 秒）驱动应用在 `dormant`（仅 Managed，删展开代码留数据卷；静态资源请求按需展开而不启动运行时）、`stopped`（停实例留代码）、`starting` 与 `running` 四态间流转。活跃 HTTP 请求、尚未关闭的 WebSocket、`activation: 'eager'` 或 `idleTtlMs: 0` 会阻止空闲停止。

冷启动期间内置三项保护：

- **浏览器与接口分流等待**：浏览器页面导航请求等待 `activationHoldMs`（默认 1.5 秒）后返回自动刷新的 503 等待页；API 与 WebSocket 最长等待 `activationWaitMs`（默认 60 秒），超时返回带 `Retry-After` 的 503。
- **失败短路**：激活失败后 10 秒内直接返回错误响应，防止瞬时并发重试引发雪崩。
- **拒绝唤醒保护（Rejected-wake guard）**：返回 `401` 或 `403` 的请求不刷新活跃时间。应用空闲停止后，命中历史拒绝记录的 `Authorization` / `X-API-Key` 后台轮询会被直接返回 503 与 `Retry-After`，防止失效凭据反复冷启应用。Host 仅在内存保存有限条 SHA-256 指纹，绝不作认证缓存。

### 串行内存预算准入与两层容量治理

进程内冷启动严格**串行执行**，加载模块前实时采样内存且**绝不强制触发 GC**，由 `host.memoryBudget` 控制：

| 参数 | 默认值 | 作用 |
| --- | --- | --- |
| `targetRatio` | `0.7` | V8 堆预算比例，要求 `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | 单次冷启动预留内存（MiB） |
| `reserveMb` | `0` | 系统与主进程额外保留内存（结合 cgroup 感知可用内存与 Linux `MemAvailable`） |
| `rssBudgetMb` | `0` | 可选进程 RSS 上限（非 0 时独立校验） |
| `startupTimeoutMs` | `120000` | 单次冷启动超时时间（毫秒） |
| `maxPendingStarts` | `32` | 运行中与排队中的冷启动总数上限 |
| `maxActiveApps` | 未设置 | 可选并发活跃应用数上限 |

容量不足时依次触发两层治理：

1. **安全空闲淘汰（`host.evictIdleOnCapacity`，默认开启）**：优先淘汰最近最少访问且安全可停的空闲应用（排除刚访问、存在在途请求/WebSocket、正在启动或常驻的应用）；若仍不足则返回 503 `APP_CAPACITY_EXCEEDED` 与 `Retry-After`。
2. **宿主优雅轮换（`prepareRotation`）**：Node.js 进程无法卸载已导入的 ESM / CJS 模块缓存，单纯停止应用无法完全回收内存。当控制面持续确认存在内存拒绝且积压了非活跃已加载修订时，会先暂停新修订加载，调用 `prepareRotation` 同步锁定入口租约并排空在途响应（新请求返回 503 与 `Retry-After`），重启后按作用域增量恢复，同时受频控保护避免抖动重启。

## Docker 容器激活后端

`@nocobase/app-host-docker` 将激活后端切换为独立 Docker 容器，同时完整复用 App Host 的状态机、按需启停、休眠与备份编排：

- **凭据与权限最小化隔离**：Docker 后端持有本机 Docker Engine 凭据，**默认禁止与不可信的进程内应用共享同一 Host 进程**，生产中应使用独立 `app-host-docker` 进程运行。业务容器永不挂载 Docker Socket，移除全部 Linux Capabilities 并启用 `no-new-privileges`，仅透传必需环境变量；拉取凭据不写入磁盘或应用定义。
- **双拓扑连通与 `start-first` 无间隙部署**：Host 跑在宿主机时容器仅绑定 `127.0.0.1` 随机端口，Host 跑在同引擎容器内时自动接入共享网络 `nb-apps` 直连容器内 `13000` 端口。部署严格按平台 digest 拉取 CI 预构建镜像（绝不在宿主机现建），在旧容器旁启动新容器，经 `<basePath>/api/healthz` 与可达性验证后瞬时切流，再排空移除旧容器（每应用额外保留最多 3 个历史镜像）。
- **统一入口、跨重启接管与一次性备份**：Host 自身即作为流式 HTTP 与 WebSocket 反向代理，支持路径与子域名路由。Host 退出时执行 `detach` 保持容器持续服务，新 Host 启动后按确定性命名直接接管健康容器。备份、恢复与删除均使用对应版本镜像拉起一次性容器执行，退出即删（删除备份时断开网络且仅挂载独立备份卷）。

## 企业版远程节点守护进程（App Daemon）

> [!NOTE] 企业版扩展
> `@nocobase/app-daemon` 属于企业版多应用与多租户平台的跨节点托管组件，运行在远程 Linux 或 macOS 服务器（需 Node.js 24+）上，接管单台服务器上的受控进程内 App Host，使主应用（Main）能够跨主机统一编排子应用与租户实例。

其核心架构保障体现在四个方面：

- **一次性令牌注册与三类地址解耦**：安装器校验归档后使用一次性令牌完成节点注册（令牌绝不落盘）；配置明确分离本地 Host 监听地址、Main 可达的内网控制地址与用户访问的公网地址，管理链路运行在已认证的 HTTPS / WSS 通道上。
- **独占卷锁防重启脑裂**：受控 Host 子进程在存活期间持续持有存储卷独占锁。Daemon 崩溃重启时会等待锁与操作日志释放，超时则拒绝启动，防止双进程并发损坏同一数据目录。
- **资源、存储与备份协同**：定期向 Main 上报主机 CPU、cgroup 感知内存、磁盘及各实例存储占用，并自动探测本机数据库客户端工具（PostgreSQL、MySQL、MariaDB），支持远程备份归档传输与在线调整节点容量淘汰策略。
- **受控轮换与安全自动更新**：在无未完成写操作时支持控制面编排的 Host 轮换，**纯管理链路短暂断开期间原有租户访问流量不受影响**；支持按计划带随机抖动执行版本自动更新并保留上一版本，若新 Host 启动失败则自动回退到旧版本并跳过故障版本。

## 相关文档

- 应用内部启动阶段与作用域销毁顺序：[启动生命周期](startup-lifecycle.md)
- 五层配置合并、`config.preview()` 与热重载：[配置加载机制](configuration-loading.md)
- 单机生产契约、环境变量与集群部署：[部署](../app/deployment.md)
- 核心包与商业版插件总览：[核心包与插件索引](../reference/packages-and-plugins.md)
- 企业版多应用平台操作指南：[使用手册 › 多应用](../../manual/platform/multi-app.md)
- 企业版多租户隔离与远程节点运维：[使用手册 › 多租户](../../manual/platform/multi-tenant/overview.md)
