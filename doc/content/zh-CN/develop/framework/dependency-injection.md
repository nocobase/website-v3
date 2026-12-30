---
title: 依赖注入容器
metaDescription: 深入解析 @nocobase/service-provider 的架构设计：ServiceContainer 四态状态机、ServiceToken 对象身份与跨包副本分裂机理、ServiceProvider 与容器的协作边界，以及前后端运行约束与测试替身机制。
---

`@nocobase/service-provider` 为 NocoBase 3 服务端（`Application.container`）与客户端（`ClientApplication.container` / `services`）提供统一的服务容器与 Token 契约模型。

与依赖装饰器（`@Injectable`）、`reflect-metadata` 或隐式自动扫描的框架不同，NocoBase 3 刻意采用**显式、轻量、零构建魔法**的设计：以强类型 `ServiceToken` 对象作为查找键，由每个应用实例持有独立的惰性单例容器 `ServiceContainer`，再由 `ServiceProvider` 将服务注册接入应用启停流程。服务端与浏览器各自维护完全隔离的容器与生命周期，内存对象不跨网络共享。

> [!TIP]
> 本页面向希望理解底层容器机制或排查跨包依赖问题的开发者。如需按步骤在应用中编写业务服务，见 [服务端服务与容器](../app/server/services-and-container.md) 与 [客户端服务与容器](../app/client/services-and-container.md)；如需查看完整阶段屏障与三端启动顺序，见 [启动生命周期](startup-lifecycle.md)；如需速查内置 Token，见 [服务 Token 索引](../reference/service-tokens.md)。

::figure di-container | NocoBase 3 依赖注入容器与 Token 身份机制示意图

## `ServiceContainer` 状态机与核心保证

容器在类型层拆分为只读解析视图 `ServiceResolver`（供业务工厂与受限上下文读取）和完整绑定接口 `ServiceContainer`（供 `ServiceProvider.register()` 注册）：

| 方法 | 所属接口 | 行为与边界 |
| --- | --- | --- |
| `instance(token, value)` | `ServiceContainer` | 绑定已有对象，直接进入 `created` 状态；重复绑定抛错 |
| `singleton(token, factory)` | `ServiceContainer` | 注册同步惰性工厂，初始为 `pending`；首次 `resolve()` 时创建并缓存单例 |
| `has(token)` | `ServiceResolver` | 判断是否已注册，不触发工厂执行 |
| `resolve(token)` | `ServiceResolver` | 返回实例；未注册、存在循环依赖或工厂曾失败时立即抛错 |
| `resolveIfCreated(token)` | `ServiceResolver` | 仅当绑定处于 `created` 状态时返回实例，否则返回 `undefined`（绝不触发构造或重抛失败） |

每个绑定在容器内部沿示意图中的四态流转（`pending` → `creating` → `created` / `failed`），提供四项运行时保证：

- **拒绝重复绑定**：对同一 Token 再次调用 `instance()` 或 `singleton()` 会直接抛出 `Service "<name>" is already registered.`，阻止后注册者静默覆盖先注册者。
- **循环依赖检测**：工厂执行期间该 Token 处于 `creating` 状态并压入解析栈；若嵌套解析再次命中栈中任意 Token，立即抛出完整循环链路（`A -> B -> A`）。
- **失败状态永久缓存**：工厂抛错后绑定进入 `failed` 并缓存原异常，后续 `resolve()` 直接重抛同一错误，不会隐式重试构造；需要重连或降级恢复时应在服务内部实现。
- **工厂严格同步**：`singleton` 工厂必须同步返回服务实例，不得在工厂内执行数据库或网络 I/O；异步初始化统一交给 `ServiceProvider.boot()` 或 `start()`。

在应用与插件代码中应始终使用宿主提供的 `app.container`，不为单个请求、页面或插件另建全局容器。

## `ServiceToken` 对象身份与跨包副本分裂

`createServiceToken<T>(name)` 校验名称非空白后返回冻结对象 `Object.freeze({ name })`。`ServiceContainer` 内部以 `Map<ServiceToken<unknown>, ServiceBinding>` 存储绑定，查找依据是**对象引用相等性（`===`）**而非字符串 `name`：

- 连续调用两次 `createServiceToken('orders.service')` 会生成两个不同对象，在容器中互不匹配；
- `name` 仅用于报错信息与循环依赖链路诊断。

在多包或插件协作场景下，只要依赖安装或打包产生了两份模块副本，提供方注册的 `tokenA` 与消费方导入的 `tokenB` 就会因引用不等而抛出 `Service "..." is not registered.`（见示意图下半区对比）。框架通过三条工程约束根治该问题（详见 [工程约定](../reference/project-conventions.md) 与 [服务端扩展](../plugins/extensions/server.md)）：

1. **单一契约出口**：服务提供方在独立契约模块声明接口与 Token，并从公开子路径统一导出；消费方只从公开出口导入，不自行重建也不深层导入内部源文件。
2. **`peerDependencies` 对齐实例**：插件必须将 `@nocobase/service-provider` 以及被消费 Token 的提供方插件声明在 `peerDependencies` 中，确保与宿主解析为同一份运行时模块实例。
3. **构建 External 保护**：插件打包时将运行时依赖子路径标记为外部依赖，避免被内联复制到产物中形成私有副本。

## `ServiceProvider` 与容器的协作边界

`ServiceProvider` 是向容器写入绑定并挂接应用启停阶段的统一入口，其完整的阶段屏障调度、优先启动机制与三端启动顺序见 [启动生命周期](startup-lifecycle.md)。在容器协作层面需遵守三条约束：

- **绑定只在 `register()` 同步完成**：所有 `instance()` / `singleton()` 绑定必须在同步阶段结束前登记完毕；启动开始后注册表冻结，不再允许动态追加 Provider。
- **停机清理一律用 `resolveIfCreated()`**：若应用在启动中途失败，系统会对已触达的 Provider 倒序执行 `shutdown()`。通过 `resolveIfCreated()` 仅释放已经创建过的单例，可防止为了关闭而反向触发惰性工厂首次构造。
- **只释放自有资源**：切勿在 `shutdown()` 中关闭从容器解析借用的共享框架服务（如 `DatabaseManager` 或日志服务）。

## 双端运行边界与测试替身机制

### 客户端与服务端运行约束对比

两端共享同一套容器实现，但分别受限于浏览器 React 渲染模型与 Node.js 并发请求模型：

| 维度 | 客户端（`ClientApplication`） | 服务端（`Application`） |
| --- | --- | --- |
| **容器定位** | `ServiceProvider` 运行在 React 渲染树之外，管理跨页面应用级服务与资源释放；`React Provider` 负责组件树内 UI 上下文，二者职责分离 | `ServiceProvider` 装配进程级单例服务，供 HTTP 路由、CLI 命令与后台任务共同调用 |
| **状态与并发边界** | `useService(token)` 仅同步返回服务引用，不监听字段变化也不触发重渲染；需要驱动界面的可变状态须经 `useSyncExternalStore` 桥接并保证快照引用稳定 | 单例被所有并发请求共享，**严禁在实例字段中存放请求态数据**（当前用户、活跃事务 `tx`、`RepositoryPolicy`、`AbortSignal`）；每次调用必须通过方法参数显式传入 |
| **身份与授权传递** | 随浏览器会话由前端服务统一承载 | CLI 与后台任务无浏览器会话，调用业务服务时须由入口显式构造执行主体与数据策略（见 [Repository 读写](../app/database/repositories.md)） |

### 不可覆盖约束下的测试替身机制

因为 `ServiceContainer` 拒绝重复绑定同一 Token，测试替身必须在**组装阶段**注入，而不能在启动后篡改已有绑定。工程上按粒度分为三层：

1. **纯单元测试（绕过容器）**：直接通过业务类构造函数传入依赖替身，零容器与生命周期开销。
2. **隔离容器测试**：构造独立的 `new ServiceContainer()`，先用 `instance()` 预绑定依赖替身，再调用待测 Provider 的 `register()` / `shutdown()` 验证延迟创建、单例复用与资源清理。
3. **装配集成测试**：通过测试应用组装工具启动真实容器与插件注册链路，避免单测独立容器时漏掉 Token 副本分裂或注册遗漏问题（详见 [插件测试](../plugins/delivery/testing.md)）。

## 相关文档

- 三端启动顺序、全局阶段屏障与失败回滚：[启动生命周期](startup-lifecycle.md)
- 插件三端贡献装配与 React Provider 排序：[插件装配机制](plugin-assembly.md)
- 框架内置服务 Token 索引：[服务 Token 索引](../reference/service-tokens.md)
- 应用侧上手实践：[服务端 › 服务与容器](../app/server/services-and-container.md)、[客户端 › 服务与容器](../app/client/services-and-container.md)
- 插件侧扩展规范：[开发插件 › 服务端扩展](../plugins/extensions/server.md)、[开发插件 › 客户端扩展](../plugins/extensions/client.md)
