---
title: 启动生命周期
metaDescription: 深入解析 NocoBase 3 服务端、客户端与 CLI 三端运行时的启动顺序、阶段屏障、路由装配、失败回滚与优雅关闭机制。
---

NocoBase 3 将应用按运行环境划分为服务端、客户端与 CLI 三个运行时，通过统一的阶段屏障推进服务注册、异步初始化、消费者启动与逆序释放。本文基于运行时源码说明三端各自的启动顺序、失败回滚机制、作用域清理以及宿主边界。

## 三端运行时概览

三个运行时在进程模型、浏览器隔离与启动时机上各有边界，同时复用同一套容器与生命周期契约：

| 运行时 | 核心包与入口类 | 宿主环境 | 启动模式与职责 |
| --- | --- | --- | --- |
| 服务端 | `@nocobase/app-server`（`Application`） | Node.js 进程 | 完整执行配置校验、存储锁、数据库优先启动、配置存储挂载、路由注册与后台服务启动 |
| 客户端 | `@nocobase/app-client`（`ClientApplication`） | 浏览器页面 | 解析 HTML 注入配置与客户端扩展，启动浏览器服务并冻结渲染配置，再挂载 React 根节点 |
| CLI | `@nocobase/app-cli`（`AppCommand`） | 终端命令进程 | 定位应用根目录并组装命令树，仅在命令显式调用 `withApp()` 时按需创建服务端 `Application` |

服务端与客户端均基于 `@nocobase/service-provider` 提供的 `ServiceContainer` 与 `ServiceProviderRegistry` 管理服务实例和阶段流转，但进程与浏览器边界严格隔离：两端各自维护独立的容器、实例和生命周期，共享类型或契约不会在网络两端共享内存对象。

如需分别深入其他框架机制，可查阅[依赖注入容器](dependency-injection.md)、[插件装配机制](plugin-assembly.md)、[配置加载机制](configuration-loading.md)与 [App Host 托管架构](app-host.md)。

## 服务端启动与阶段顺序

服务端将“运行时装配”、“应用内部启动”与“网络端口监听”分为三层，使同一 `Application` 实例既可运行于独立进程，也可嵌入托管宿主、CLI 命令或无端口测试中。

### 运行时组装与内置 Provider

服务端应用按如下装配流水线进入启动阶段：

```text
server/runtime.ts (defineAppRuntime)
  → resolveAppRuntime(appRuntime, scope)
  → createAppFromRuntime(runtime) / createApp(runtime)
  → startApplicationInScope(scope, app)
  → app.start()
```

1. `server/runtime.ts` 通过 `defineAppRuntime()` 声明配置工厂、默认配置、服务端插件、应用 `ServiceProvider`、路由、API 路由覆盖（`apiRouteOverrides`）与语言包。
2. `resolveAppRuntime()` 解析路径、环境变量、部署配置文件、插件集合与配置规则，生成 `AppRuntimeContext`。
3. `createAppFromRuntime()` 创建 `Application` 实例（透传 `config`、`mode`、`nodeEnv`、`strictStartup`、`paths`、`configurationFile`、`runtimeLogging`、`managedConfig` 与 `consoleLogStream`，并在宿主提供 `scope.restartOrchestrator` 时向容器绑定 `restartOrchestratorToken`）。随后应用的 `createApp(runtime)` 注册框架 Provider、HTTP 中间件、内置路由以及 `app.addRuntimeContributions(runtime)`。
4. `startApplicationInScope(scope, app)` 先将 `app.shutdown()`（经 `onceAsync` 去重）注册为宿主作用域的清理器，再调用 `await app.start()`。

在应用代码添加任何框架或业务 Provider 之前，`Application` 构造函数已自动向 `ServiceProviderRegistry` 注册以下内置 Provider：

| 内置 Provider | 注册条件 | 职责 |
| --- | --- | --- |
| `MailSenderFactoryProvider` | 始终注册 | 注册邮件发送器工厂服务 |
| `ConfigStoreProvider` | 始终注册 | 管理运行时配置存储注册表与激活存储解析 |
| `ConfigNotifierProvider` | 始终注册 | 管理跨实例配置变更通知适配器 |
| `ConfigCapabilityProvider` | 始终注册 | 向 `app.config` 挂载错误映射与重启协调能力 |
| `RouterProvider` | 始终注册 | 向容器注册根 Hono 路由器（`routerToken`） |
| `RealtimeProvider` | 仅在使用默认 WebSocket 时注册 | 当构造选项未提供自定义 `websocket` 工厂时，注册默认实时通信服务 |

### startServiceProviders() 的七步执行时序

首次调用 `app.start()` 时，`Application` 缓存 `startPromise` 并执行 `startServiceProviders()`，严格按以下七步推进：

```text
1. validateConfig({ storeIndependent })
     ↓
2. enterRunningApplication(paths)        [存在 drive 或 database 分区时获取共享存储锁]
     ↓
3. registerProviders()                   [registerAll() + 默认 WebSocket 实时路由注册]
     ↓
4. bootAll({ first: '@nocobase/app-server/database', afterFirst })
     ├─ 首个 boot：database 连接并执行迁移
     ├─ afterFirst：attachConfigStore() → registerLocales()
     └─ 其余全部 registered 状态的 Provider 依次 boot()
     ↓
5. reportConfigWarnings() + reportQueueJobPlugins()
     ↓
6. registerRoutes()
     ├─ httpMiddleware 挂载至根 Router
     ├─ 构建 /api 子路由（requestId → noSniff → apiMiddleware → installApiLimits → apiErrorHandler）
     ├─ 构造 API 路由、apiRouteOverrides、/swagger 与 /cli 路由，收集 forwardedApiRoutes
     ├─ assertNoDuplicateApiRoutes() → planApiRouteOverrides() → apiNotFoundHandler
     └─ 先挂载 /api，再挂载根级路由（如 SPA /*），最后 apiDocs.attach()
     ↓
7. startAll() → readyAll() → subscriptionIssues() → buildSampleData()
```

各阶段的具体行为与失败策略如下：

| 步骤 | 执行动作 | 核心约束与边界 |
| --- | --- | --- |
| 1. 引导配置校验 | `validateConfig({ storeIndependent })` | 当配置支持 `attachStore` 时，仅校验不依赖存储的规则；存在 `error` 级问题即抛出 `AppConfigInvalidError` 阻断启动，警告保留至步骤 5 输出 |
| 2. 获取存储锁 | `enterRunningApplication(paths)` | 通过 `config.raw()` 检查是否声明了 `drive` 或 `database` 分区（不触发可写配置早读）；若存在，则对 `.nocobase-backup/application.sqlite` 申请共享存储锁，正在执行备份恢复时立即抛出 `RESTORE_IN_PROGRESS` |
| 3. 同步注册服务 | `registerProviders()` | 调用 `providerRegistry.registerAll()` 完成全部 Provider 的同步 `register()`；若使用默认 WebSocket 且容器已绑定 `routerToken`，随即调用 `registerRealtimeWebSocketRoutes(this.router)`。若配置不支持 `attachStore`，则在 `bootAll()` 前直接执行 `registerLocales()` |
| 4. 分段异步启动 | `bootAll({ first, afterFirst })` | 先运行 `@nocobase/app-server/database` 的 `boot()` 建立连接并执行迁移；紧接着在 `afterFirst` 中依次执行 `attachConfigStore()`（挂载运行时存储并完成全量配置校验）与 `registerLocales()`（注册应用及插件语言加载器并锁定默认语言）；随后按注册顺序对所有其余 Provider 执行 `boot()` |
| 5. 输出启动期告警 | `reportConfigWarnings()` 与 `reportQueueJobPlugins()` | 输出步骤 1 收集的配置警告，并对仍声明已废弃 `queue.jobs` 贡献的插件各输出一次弃用警告 |
| 6. 路由装配与校验 | `registerRoutes()` | 在 `boot()` 之后、`start()` 之前运行路由工厂。先执行根 `httpMiddleware`，再构建统一 `/api` 路由器（依次安装 `requestIdMiddleware`、`noSniffMiddleware`、`apiMiddleware`、`installApiLimits` 与兜底 `apiErrorHandler`），汇总全部 API 路由、OpenAPI 文档路由（`/swagger`）、CLI 清单路由（`/cli`）以及运行期分发器声明的 `forwardedApiRoutes`。在任何路由实际挂载前执行 `assertNoDuplicateApiRoutes()` 防冲突和 `planApiRouteOverrides()` 就地替换覆盖路由，追加 `apiNotFoundHandler` 后先挂载 `/api` 再挂载根路由（避免 SPA `/*` 吞掉未知 API 路径），最后调用 `apiDocs.attach()` |
| 7. 启动、就绪与示例数据 | `startAll()`、`readyAll()`、`subscriptionIssues()`、`buildSampleData()` | 依次执行全部 Provider 的 `start()` 与 `ready()`，检查声明了订阅热更新却缺少监听器的配置告警，最后通过 `sampleDataToken` 运行已注册的示例数据构建器。示例数据失败仅记录错误日志，不会中断启动，且保留重试资格，可随后执行 `nocobase db sample` 补跑 |

### 请求入口与宿主监听边界

`Application` 暴露 `app.fetch` 与 `app.websocket` 作为与具体运行宿主无关的请求边界。两者在分发请求前都会自动执行 `await this.start()`，然后分别转交 `this.router.fetch()` 或 WebSocket 处理器（自定义 `options.websocket` 工厂或 `createDefaultWebSocketHandler()`）。由于 `start()` 内部复用同一个 `startPromise`，并发到达的早期请求会等待同一次启动完成。

`Application` 本身不打开任何 TCP 监听端口，也不注册操作系统信号监听。端口绑定、HTTP 服务器、WebSocket 升级与进程管理完全归宿主负责（例如独立运行的 `server/standalone.ts` 或托管平台使用的 `@nocobase/app-host`）。因此，Provider 的 `ready()` 仅表示应用内部阶段全部就绪，不代表外部端口已可访问。HTTP 路由规则见 [HTTP API 参考](../reference/http-api.md)，宿主托管与生产健康检查见 [App Host 托管架构](app-host.md)与[部署概览](../../manual/operations/deployment/overview.md)。

## 客户端启动与渲染边界

客户端运行时负责在浏览器中完成公开配置解析、客户端服务启动和渲染配置冻结，在所有启动阶段成功后才把控制权交给 React 渲染树。

### 运行时解析与 ClientApplication 阶段

客户端启动遵循以下顺序：

```text
client/runtime.ts (defineAppRuntime)
  → resolveAppRuntime(appRuntime)
  → createApp(runtime, createRenderConfig)
  → app.start()
      1. providerRegistry.registerAll()
      2. providerRegistry.bootAll()
      3. resolvedRenderConfig = Object.freeze(createRenderConfig(this))
      4. runtime.validate?.(this)
      5. providerRegistry.startAll()
      6. providerRegistry.readyAll()
  → root.render(<AppClientRoot app={app} />)
```

1. **解析运行时**（`resolveAppRuntime()`）：从页面 DOM 读取 `<script id="nocobase-runtime-config" type="application/json">` 中的版本 1 负载（含 `config` 与可选 `public`，按 DOM 元素缓存避免重复解析），构造 `AppClientConfig` 与 `I18nRuntime`，合并应用与插件的 `serviceProviders`、`reactProviders`、`routes`、`headerActions`、`userMenuItems`，并应用 `excludedRouteIds` 与 `routeComponentOverrides`。
2. **创建应用实例**（`createApp()` / `ClientApplication`）：`ClientApplication` 构造函数首先注册内置的 `CoreClientServiceProvider`（名称为 `@nocobase/app-client/core`），随后按顺序注册 `runtime.serviceProviders`：
   - `register()`：向容器注册 `apiClientToken`（每次请求动态计算 `Accept-Language: i18n.getLocale()` 请求头，并支持测试注入进程内 `fetch`）以及 `realtimeClientToken`（按 `api.realtimeURL` 或 `${baseURL}/../ws` 解析连接地址）。
   - `start()`：立即调用 `applyDocumentLocale()` 同步文档语言，并监听 `i18n` 的 `languageChanged` 事件保持同步。
   - `shutdown()`：移除 `languageChanged` 监听，并通过 `container.resolveIfCreated(realtimeClientToken)?.close()` 仅在实时客户端已创建时关闭连接。
3. **执行启动状态机**（`app.start()`）：`ClientApplication` 内部维护 `created`、`starting`、`started`、`failed`、`shutting-down` 与 `shutdown` 六种状态。启动时依次完成 `registerAll()`、`bootAll()`、冻结 `resolvedRenderConfig`、执行可选 `runtime.validate?.(this)`、`startAll()` 与 `readyAll()`，最后切入 `started`。在进入 `started` 之前访问 `app.renderConfig` 会直接抛出错误。若任一步骤抛错，状态切为 `failed` 并自动调用 `shutdownAfterFailure()` 回滚。

### React 挂载边界与测试路由器

入口文件（如 `client/index.tsx`）会等待 `await app.start()` 完成后再调用 `root.render(<AppClientRoot app={app} />)`；若启动失败，或启动完成后挂载阶段抛错，入口会清理已启动的应用并渲染错误页面。

`AppClientRoot` 与 `AppClientProviders` 的组件树层级如下：

```text
AppClientRoot
  └─ BrowserRouter (basename)
       └─ AppClientProviders
            └─ ClientApplicationContext.Provider (value={app})
                 └─ NavigationGuardProvider
                      └─ reactProviders (按声明顺序由外向内包裹)
                           └─ RoutesQueryClientProvider (每次挂载独立的 QueryClient)
                                └─ routes / children
```

由于 `AppClientRoot` 自带 `BrowserRouter`，当测试需要自定义路由器（如 `MemoryRouter`）时，应直接在自建路由器下挂载 `AppClientProviders`（避免嵌套两个 `BrowserRouter`）。页面与导航声明见[页面与菜单](../app/client/pages-and-menus.md)，客户端测试渲染工具见[测试与验证](../plugins/delivery/testing.md)。

## CLI 运行时与按需启动

`@nocobase/app-cli` 将内置命令、应用自定义命令与插件命令汇总为统一命令树，并根据运行位置决定可用命令集合，避免在不需要完整服务时产生启动开销。

### 应用根目录识别与环境分流

`runAppCli()` 按以下优先级定位目标应用根目录：

1. 入口显式传入的 `options.root`：构建生成的 `dist/cli/index.js` 会传入自身所在目录，实现自定位运行，无需全局安装 CLI 或依赖 `pnpm`。
2. 环境变量 `NOCOBASE_APP_ROOT`：显式指定目标应用路径，同时保持当前进程工作目录不变，确保命令行参数中的相对路径仍按调用者的工作目录解析。
3. 从 `process.cwd()` 向上逐级查找最近的 `package.json`。

根据定位到的 `package.json` 中的 `nocobase` 字段，CLI 将运行环境分为三类：

| 识别条件 | 位置类型（`AppLocationKind`） | 加载的命令范围 |
| --- | --- | --- |
| 存在 `nocobase.buildTarget` | `deployment`（部署产物 `dist/`） | 仅加载运行期命令（如 `backup`、`collections`、`config`、`db`、`info`、`locales`、`openapi`、`secrets`、`app` 及插件运行期 `commands`）；自动剔除全部开发主题与插件的 `devCommands` / `devRootCommand` |
| 存在 `nocobase.templateKind` | `source`（源码工作区） | 同时加载运行期命令与开发期主题（`authorization`、`build`、`cli`、`dev`、`dist`、`package`、`plugin`、`screenshot`、`skills`、`start`）及插件开发命令 |
| 两者均不存在 | `none`（非应用目录） | 剔除依赖应用上下文的主题，仅保留无需当前应用或通过参数显式指定目标的命令（如 `commands`） |

### AppCommand.withApp() 的按需初始化

查看帮助（`--help`）、列出命令（`commands`）以及命令发现阶段都不会实例化服务端 `Application`，也不会建立数据库连接或网络连接。因此命令模块顶层只应声明命令元数据与参数，禁止在导入阶段产生数据库或网络副作用。

继承 `AppCommand` 的命令可通过以下两个边界按需访问应用：

- `this.rootDir`：同步返回已定位的应用根目录，零初始化开销。
- `this.withApp(async ({ app, env }) => ...)`：懒加载独立运行时并调用 `createApp(runtime)` 创建 `Application`，执行回调后无论成功还是抛错，都会依次执行 `app.shutdown()`（包含构造中途失败时遗留的半成品 `runtime.app`）和 `runtime.scope.destroy()`。

`withApp()` 交付给回调的是**已创建但尚未启动**的 `Application`：

- 仅读取配置或解析轻量服务的命令调用 `app.registerProviders()` 即可，必要时对已迁移数据库调用 `app.attachConfigStore()`。
- 只有真正依赖完整生命周期和后台服务的命令才应调用 `await app.start()`。
- 当回调已完成或已抛错时，后续清理阶段产生的异常会通过 `onCleanupFailure` 记录为警告，不会把已成功的命令改写为失败，也不会掩盖原始业务错误。

应用命令编写与插件 CLI 扩展分别见[应用命令开发](../app/cli/app-commands.md)、[命令行扩展](../plugins/extensions/cli.md)与[命令行参考](../reference/cli.md)。

## 失败回滚、作用域清理与优雅关闭

当启动中途失败或宿主收到停止信号时，NocoBase 3 在 Provider 注册表、宿主作用域与应用实例三个层级协同完成清理，保证已分配资源按逆序安全释放。

### ServiceProviderRegistry.shutdownAfterFailure 的自动回滚

在 `ServiceProviderRegistry` 中，当 `bootAll()`（包括 `first` Provider、`afterFirst` 回调或其余 Provider）、`startAll()` 或 `readyAll()` 任一环节抛出异常时：

1. 注册表将失败 Provider 与自身阶段标记为 `failed`。
2. 立即调用 `shutdownAfterFailure(startupError)` 触发 `shutdown()`。
3. `shutdown()` 按**注册的逆序**遍历全部 Provider，跳过仍处于 `new`（尚未初始化）或已处于 `shutdown` 状态的条目，仅对已参与启动的 Provider 调用 `shutdown()`。
4. 如果回滚过程中又有 Provider 清理失败，注册表不会静默吞掉异常，而是抛出包含 `[startupError, shutdownError]` 的 `AggregateError`；如果回滚全部成功，则重新抛出原始 `startupError`。

在客户端，`ClientApplication.startApplication()` 在 `try / catch` 中捕获包括 `registerAll()` 和 `createRenderConfig()` 在内的全部启动错误，并按同样规则调用 `shutdownAfterFailure()`，失败合并同样以 `AggregateError` 抛出。

### AppScopeLifecycle 与宿主作用域销毁

服务端宿主的取消信号与资源释放由 `AppScopeLifecycle` 统一管理。`destroy()` 经 `onceAsync` 去重，重复调用共享同一次销毁过程，具体按以下顺序执行：

```text
scope.destroy()
  1. abortController.abort(abortReason)      通知所有监听 scope.signal 的任务取消
  2. onBeforeDestroy 处理器（按注册正序执行）   收集错误，不因单个失败提前中断
  3. registerDisposer 清理器（按注册逆序执行） 每个清理器经 onceAsync 去重并附带资源名报错
  4. 汇总错误：单错直抛，多错抛出 AggregateError
```

一旦 `destroy()` 开始，再次调用 `onBeforeDestroy()` 或 `registerDisposer()` 会立即抛错。由于 `startApplicationInScope(scope, app)` 在调用 `app.start()` 之前就将 `app.shutdown()` 注册为 `application` 清理器，即使应用启动中途失败或被中断，宿主销毁作用域时仍会确保清理链路完整执行。

### Application.shutdown() 与资源归属原则

服务端 `Application.shutdown()` 同样通过 `shutdownPromise` 保证幂等，其内部执行顺序为：

1. `await this.startPromise?.catch(() => undefined)`：等待可能仍在进行中的启动过程收敛，避免关闭与启动并发竞争。
2. `await this.providerRegistry.shutdown()`：按 Provider 注册逆序关闭所有已初始化的 Provider；若多个 Provider 关闭失败，汇总为 `AggregateError` 抛出。
3. 在 `finally` 块中无条件释放 `this.releaseStorage`（存储共享锁），确保即使 Provider 关闭失败也不会遗留锁句柄。

编写 `ServiceProvider.shutdown()` 时必须遵守三条资源归属原则：

- **使用 `resolveIfCreated()` 避免关闭期实例化**：延迟 `singleton` 可能在启动失败前从未被解析过，清理时应调用 `this.app.container.resolveIfCreated(token)`，绝不要用 `resolve()` 触发首次创建。
- **只关闭自己拥有的资源**：释放本 Provider 创建的订阅、定时器、消费者循环或私有连接，不要关闭从容器取得的共享框架服务（如 `DatabaseManager` 或日志服务），这些共享实例由其所属 Provider 在逆序关闭阶段负责回收。
- **容忍部分初始化且不吞错**：清理代码应允许部分字段尚未建立，但遇到真实关闭失败时应让错误正常向上冒泡，交由注册表与宿主决定退出状态。

## 相关文档

- 容器状态机、Token 身份与 Provider 契约：[依赖注入容器](dependency-injection.md)
- 插件三端声明、合并与扩展装配：[插件装配机制](plugin-assembly.md)
- 五层配置合并、存储挂载与热更新机制：[配置加载机制](configuration-loading.md)
- 多应用隔离、托管作用域与进程管理：[App Host 托管架构](app-host.md)
- 核心包职责与默认模板插件清单：[包与插件参考](../reference/packages-and-plugins.md)
- 框架内置服务 Token 索引：[服务 Token 参考](../reference/service-tokens.md)
- 服务端默认配置项与环境变量：[配置项参考](../reference/configuration.md)
