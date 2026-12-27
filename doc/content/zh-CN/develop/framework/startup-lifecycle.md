---
title: 启动生命周期
metaDescription: 深入解析 NocoBase 3 ServiceProvider 五阶段生命周期与全局阶段屏障，服务端、客户端与 CLI 三端运行时的启动顺序、宿主插槽、失败回滚与优雅关闭机制。
---

NocoBase 3 将应用按运行环境划分为服务端、客户端与 CLI 三个运行时，并将“服务装配”“应用启动”与“宿主监听”解耦为清晰边界。服务端与客户端复用同一套 `@nocobase/service-provider` 阶段屏障模型，使同一 `Application` 实例既可运行在独立进程中，也可嵌入托管宿主、CLI 命令或无端口测试环境。

> [!TIP]
> 本页面向希望理解底层启停机制、排查启动顺序或编写自定义 `ServiceProvider` 的开发者。如需按步骤编写业务服务，见 [服务端服务与容器](../app/server/services-and-container.md) 与 [客户端服务与容器](../app/client/services-and-container.md)；如需查阅容器状态机与 Token 身份规则，见 [依赖注入容器](dependency-injection.md)；如需了解多应用进程托管，见 [App Host 托管架构](app-host.md)。

## `ServiceProvider` 生命周期与阶段屏障

`ServiceProvider` 通过五个标准钩子（`register`、`boot`、`start`、`ready`、`shutdown`）将服务注册与资源启停接入应用生命周期。`ServiceProviderRegistry` 对所有已注册 Provider 强制执行**全局阶段屏障（Phase Barrier）**：

- **全体过闸再推进**：按注册顺序执行完**全部** Provider 的当前阶段后，才统一进入下一阶段，而不是让单个 Provider 连续跑完四个方法；
- **启动即冻结注册表**：进入 `registerAll()` 后不允许动态追加 Provider，且同名 Provider 禁止重复注册；
- **关闭与回滚按注册逆序**：后注册的业务服务总先于其依赖的基础设施（如数据库、配置存储）关闭，跳过仍处于 `new` 或已处于 `shutdown` 的条目。

::figure service-provider-lifecycle | NocoBase 3 ServiceProvider 生命周期与全局阶段屏障示意图

五个生命周期钩子的职责与边界如下：

| 钩子 | 执行模式 | 执行时机 | 核心职责 | 必须遵守的边界 |
| --- | --- | --- | --- | --- |
| `register()` | 同步 | 启动首批执行 | 向容器写入 `instance()` / `singleton()` 绑定，注册配置存储或通知等扩展点 | 严禁异步 I/O，严禁在服务端早读可写配置分区 |
| `boot()` | 异步 | 全部 `register()` 完成后 | 解析依赖、建立外部连接、读取全量配置、注册队列处理或订阅配置与业务事件 | 服务端会优先完成 `database` 与配置存储挂载，再执行业务 Provider |
| `start()` | 异步 | 宿主插槽（路由装配或配置冻结）完成后 | 启动队列消费者、定时任务、长连接监听以及客户端文档语言同步 | 此时全部服务已完成 `boot()` 且路由或渲染配置已就绪 |
| `ready()` | 异步 | 全部 `start()` 完成后 | 执行依赖全服务就绪的后置钩子与启动收尾 | 仅代表应用内部就绪，不代表外部端口已开始监听 |
| `shutdown()` | 逆序异步 | 优雅关闭或启动失败自动回滚 | 停止定时器、退订监听并关闭本 Provider 创建的私有连接 | 须用 `resolveIfCreated()` 避免反向构造，只释放自有资源，容忍部分初始化且不吞错 |

在 `bootAll()` 与 `startAll()` 之间，运行时会插入各自的**宿主插槽**：服务端完成 HTTP 中间件与路由树装配，客户端冻结渲染配置并执行运行时校验，确保后台任务与首屏渲染开始前应用契约已完全锁定。

## 三端运行时与启动时序

三个运行时在进程模型与启动策略上各有侧重，同时在进程与浏览器边界严格隔离（两端容器独立，内存对象不跨网络共享）：

| 运行时 | 核心包与入口类 | 宿主环境 | 启动模式与职责 |
| --- | --- | --- | --- |
| 服务端 | `@nocobase/app-server`（`Application`） | Node.js 进程 | 执行启动守卫、分段 `bootAll`（数据库与配置存储优先）、路由装配、后台服务启动与容错示例数据构建 |
| 客户端 | `@nocobase/app-client`（`ClientApplication`） | 浏览器页面 | 解析首屏注入配置，按状态机完成服务启动并冻结渲染配置，最后移交 React 挂载根节点 |
| CLI | `@nocobase/app-cli`（`AppCommand`） | 终端命令进程 | 定位应用根目录并按运行环境裁剪命令树，仅在命令显式调用 `withApp()` 时按需创建服务端 `Application` |

::figure startup-lifecycle | NocoBase 3 服务端启动时序与三端运行时边界示意图

### 服务端：分层装配、五步启动与宿主边界

服务端将运行链路拆分为三层：**运行时装配** → **应用内部启动** → **宿主端口监听**。

1. **运行时装配**：`server/runtime.ts` 通过 `defineAppRuntime()` 声明配置、插件、应用 Provider、路由及覆写规则；`resolveAppRuntime()` 解析路径、环境变量与部署源生成上下文；`createApp()` 创建 `Application`（构造函数会先预装邮件工厂、配置存储与通知、根路由器及默认实时通信等基础框架 Provider），再汇总插件与应用贡献；最后由 `startApplicationInScope(scope, app)` 先将幂等去重的 `app.shutdown()` 挂入宿主作用域清理器，再调用 `await app.start()`。
2. **应用内部启动（五步核心时序）**：首次调用 `app.start()` 会缓存 `startPromise` 并严格按以下顺序推进：

| 阶段 | 核心动作 | 设计原因与约束 |
| --- | --- | --- |
| 1. 启动守卫 | `validateConfig({ storeIndependent })` 与 `enterRunningApplication(paths)` | 支持配置存储时先只校 `bootstrap` 规则（`error` 直接阻断，警告延后输出）；若配置含 `drive` 或 `database` 分区（通过 `config.raw()` 检查而不触发早读），申请共享存储锁，正在备份恢复时立即抛出 `RESTORE_IN_PROGRESS` |
| 2. 同步注册 | `registerProviders()` | 调用 `providerRegistry.registerAll()` 冻结注册表；使用默认 WebSocket 且已绑定根路由器时同步注册实时路由。无配置存储时在此之后直接执行 `registerLocales()` |
| 3. 分段 `bootAll` | `bootAll({ first: '@nocobase/app-server/database', afterFirst })` | 默认配置存储位于业务数据库中，因此必须先 `boot` 数据库 Provider 完成建连与迁移，再在 `afterFirst` 中依次执行 `attachConfigStore()`（挂载存储并全量校验配置）与 `registerLocales()`（锁定默认语言），最后对其余 Provider 依次执行 `boot()`，并统一输出启动期配置告警（配置两阶段细节见 [配置加载机制](configuration-loading.md)） |
| 4. 路由装配插槽 | `registerRoutes()` | 安排在 `boot()` 之后、`start()` 之前，使路由工厂可安全读取已完成启动的服务与全量配置，同时赶在后台任务与流量进入前锁定路由表。挂载前执行重复路由拦截与覆写规划，并先挂 `/api`（含 `/swagger` 与 `/cli`）再挂根级路由（避免 SPA 通配路径吞掉未知 API）。中间件与覆写细节见 [插件装配机制](plugin-assembly.md) 与 [HTTP API 规范](../reference/http-api.md) |
| 5. 启动、就绪与示例数据 | `startAll()` → `readyAll()` → 订阅体检 → `buildSampleData()` | 启动队列、调度与事件监听，检查声明了热更新订阅却缺少监听器的配置告警，最后通过 `sampleDataToken` 构建示例数据。示例数据失败仅记错误日志，不阻断启动，可随后执行 `nocobase db sample` 补跑 |

3. **请求入口与宿主监听边界**：`Application` 对外暴露宿主无关的 `app.fetch` 与 `app.websocket`，两者在分发请求前均自动执行 `await this.start()`；由于内部复用同一个 `startPromise`，并发到达的早期请求会等待同一次启动收敛。`Application` 本身不打开 TCP 端口，也不注册操作系统信号监听——端口绑定、HTTP 服务器、WebSocket 升级与进程管理完全归宿主负责（如独立进程 `server/standalone.ts` 或托管平台 `@nocobase/app-host`，详见 [App Host 托管架构](app-host.md) 与 [生产部署概览](../../manual/operations/deployment/overview.md)）。

### 客户端：状态机、配置冻结与 React 渲染边界

客户端在浏览器中完成受控配置解析、前端服务启动与渲染配置冻结，只有全部阶段进入 `started` 后才把控制权交给 React：

1. **解析首屏注入配置**：`resolveAppRuntime()` 从 DOM 读取 `<script id="nocobase-runtime-config" type="application/json">` 中的外壳（`config`）与公开白名单（`public`）负载（按 DOM 元素缓存避免重复解析），构造 `AppClientConfig` 与 `I18nRuntime`，并合并应用与插件的 Provider、路由及界面扩展。
2. **六态机与配置冻结**：`ClientApplication` 预装内置核心 Provider（提供 `apiClientToken`、`realtimeClientToken` 以及文档语言同步与关闭期连接释放），并在内部维护 `created`、`starting`、`started`、`failed`、`shutting-down`、`shutdown` 六种状态。调用 `app.start()` 时依次执行 `registerAll()` → `bootAll()` → `Object.freeze(createRenderConfig(this))` → `runtime.validate?.(this)` → `startAll()` → `readyAll()`，随后切入 `started`。进入 `started` 前访问 `app.renderConfig` 会直接抛错。
3. **React 挂载边界与测试路由器**：前端入口等待 `await app.start()` 成功后挂载 `<AppClientRoot app={app} />`；若启动或挂载阶段抛错，则清理应用并渲染错误页。`AppClientRoot` 内部依次包裹 `BrowserRouter` → `AppClientProviders`（含 `ClientApplicationContext`、`NavigationGuardProvider`、按序嵌套的 `reactProviders` 与独立的 `QueryClient`）→ 路由树。因为 `AppClientRoot` 已内置 `BrowserRouter`，在测试中需要自建路由器（如 `MemoryRouter`）时应直接挂载 `AppClientProviders`。页面声明与前端测试工具见 [页面与菜单](../app/client/pages-and-menus.md) 与 [插件测试](../plugins/delivery/testing.md)。

### CLI：根目录识别、命令裁剪与按需启动

`@nocobase/app-cli` 将内置命令、应用命令与插件命令汇总为统一命令树，核心设计原则是**避免在不需要完整服务时付出启动成本**。

- **根目录定位与命令裁剪**：`runAppCli()` 按 `options.root`（构建产物自定位，无需全局 CLI 或 `pnpm`）> `NOCOBASE_APP_ROOT`（显式指定应用目录同时保留调用者 `cwd` 以正确解析相对路径参数）> 从 `process.cwd()` 向上查找最近 `package.json` 的顺序确定目标目录，并依据其中的 `nocobase` 字段分流：

| 识别条件 | 位置类型（`AppLocationKind`） | 加载的命令范围 |
| --- | --- | --- |
| 存在 `nocobase.buildTarget` | `deployment`（部署产物 `dist/`） | 仅加载运行期命令与插件运行期 `commands`，自动剔除开发期主题与插件开发命令 |
| 存在 `nocobase.templateKind` | `source`（源码工作区） | 同时加载运行期与开发期命令及插件开发命令 |
| 两者均不存在 | `none`（非应用目录） | 剔除依赖应用上下文的主题，仅保留无需当前应用或显式指定目标的命令 |

- **`AppCommand.withApp()` 的按需三档初始化**：命令发现、列出命令、`--help` 以及读取 `this.rootDir` 均为零初始化开销，不会实例化 `Application` 或连接数据库（因此命令模块顶层禁止数据库或网络副作用）。需要访问应用时通过 `this.withApp(async ({ app, env }) => ...)` 懒创建**尚未启动**的 `Application`：
  - 仅读取配置或解析轻量服务：调用 `app.registerProviders()` 即可，必要时对已迁移数据库补充 `app.attachConfigStore()`；
  - 依赖完整生命周期或后台服务：再调用 `await app.start()`。
- **自动清理与错误保护**：回调无论成功或抛错，都会依次执行 `app.shutdown()`（涵盖构造中途遗留的半成品实例）与 `runtime.scope.destroy()`；清理阶段产生的异常经 `onCleanupFailure` 记录为警告，不会把已成功的命令改写为失败，也不会掩盖原始业务异常。命令开发与清单见 [编写应用命令](../app/cli/app-commands.md)、[CLI 扩展](../plugins/extensions/cli.md) 与 [CLI 命令参考](../reference/cli.md)。

## 失败回滚、作用域清理与优雅关闭

当启动中途抛错或宿主收到停机信号时，注册表、宿主作用域与应用实例三层协同按逆序释放已分配资源。

### `ServiceProviderRegistry.shutdownAfterFailure` 的自动回滚

- **服务端异步阶段自动回滚**：在 `ServiceProviderRegistry` 中，当 `bootAll()`（含 `first` Provider、`afterFirst` 回调或其余 Provider）、`startAll()` 或 `readyAll()` 任一环节抛错时，注册表将失败项与自身标记为 `failed`，随即调用 `shutdownAfterFailure(startupError)` 触发逆序 `shutdown()`，跳过仍为 `new` 或已为 `shutdown` 的条目。若回滚本身再次失败，抛出包含 `[startupError, shutdownError]` 的 `AggregateError`；若回滚全部成功，则重抛原始 `startupError`。
- **客户端全阶段自动回滚**：`ClientApplication.startApplication()` 在外层统一捕获包含 `registerAll()` 与 `createRenderConfig()` 在内的全部启动错误，状态切为 `failed` 后执行同样的逆序回滚与 `AggregateError` 合并规则。

### `AppScopeLifecycle` 与宿主作用域销毁

服务端宿主的取消信号与外部资源释放由 `AppScopeLifecycle` 统一管理。`scope.destroy()` 经 `onceAsync` 去重，重复调用共享同一次销毁过程，按以下四步收敛（进入销毁后禁止继续注册新钩子）：

1. 触发 `abortController.abort(abortReason)`，通知所有监听 `scope.signal` 的异步任务取消；
2. 按注册**正序**执行 `onBeforeDestroy` 处理器，收集全部异常而不因单个失败提前中断；
3. 按注册**逆序**执行 `registerDisposer` 清理器（每个清理器经 `onceAsync` 去重并附带资源名报错）；
4. 汇总错误：单个错误直接抛出，多个错误合并为 `AggregateError`。

由于 `startApplicationInScope(scope, app)` 在调用 `app.start()` 之前就已将 `app.shutdown()` 注册为作用域清理器，即便服务端在同步 `registerAll()` 或 `registerRoutes()` 阶段失败，宿主销毁作用域时仍会确保清理链路完整执行。

### `Application.shutdown()` 幂等收敛与清理原则

服务端 `Application.shutdown()` 通过 `shutdownPromise` 保证幂等，按三步安全收敛：

1. `await this.startPromise?.catch(() => undefined)`：等待可能仍在进行中的启动过程收敛，避免关闭与启动并发竞争；
2. `await this.providerRegistry.shutdown()`：按 Provider 注册逆序关闭所有已初始化的 Provider，多个关闭异常汇总为 `AggregateError`；
3. 在 `finally` 块中无条件释放 `this.releaseStorage`（共享存储锁），确保即便 Provider 关闭失败也不会遗留锁句柄。

编写 `ServiceProvider.shutdown()` 时，除遵守 [依赖注入容器](dependency-injection.md) 中使用 `resolveIfCreated()` 避免反向构造、只释放本 Provider 自有资源的约束外，还必须**容忍部分初始化状态且不静默吞错**，让真实的关闭失败向上冒泡，交由注册表与宿主决定退出状态。

## 相关文档

- 容器状态机、Token 身份与测试替身：[依赖注入容器](dependency-injection.md)
- 插件三端贡献装配、路由冲突与覆写：[插件装配机制](plugin-assembly.md)
- 五层配置合并、两阶段加载与热更新：[配置加载机制](configuration-loading.md)
- 多应用隔离、托管作用域与进程管理：[App Host 托管架构](app-host.md)
- 核心包职责与默认模板插件清单：[核心包与插件索引](../reference/packages-and-plugins.md)
- 框架内置服务 Token 索引：[服务 Token 索引](../reference/service-tokens.md)
- 服务端默认配置项与环境变量：[配置项参考](../reference/configuration.md)
