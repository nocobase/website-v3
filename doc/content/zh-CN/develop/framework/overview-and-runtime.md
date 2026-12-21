---
title: 框架概览与运行时生命周期
metaDescription: 了解 NocoBase 3 核心包职责，以及客户端、服务端与 CLI 运行时、启动生命周期、插件加载和 React Provider 的工作机制。
---

本节介绍应用和插件共同使用的框架机制，以及 `@nocobase/*` 核心包的职责、使用方式和运行边界。需要实现页面、接口或插件时，可以从[开发应用](../index.md)和[开发插件](../plugins/start/when-to-write.md)开始，遇到具体机制再回到这里查阅。

## 架构与核心包

应用负责组装客户端、服务端和 CLI 运行时；插件通过公开入口提供扩展。两者使用相同的服务契约，但注册位置不同。

| 想了解的问题 | 阅读入口 |
| --- | --- |
| 应用如何启动、插件如何参与运行以及 React 上下文如何接入页面树 | 本页（客户端、服务端、CLI、生命周期、插件加载与 React Provider） |
| 业务服务如何注册、共享与释放 | [服务容器、Token 与依赖注入](service-container.md) |
| 如何声明和调用 HTTP 接口 | [HTTP 路由、中间件、Repository 路由与 API Client](http-and-repository-routes.md) |
| 数据库连接、数据模型、查询与迁移如何工作 | [数据库引擎与查询语法](database-engine.md) |

服务容器与依赖注入在前后端都适用。浏览器和服务端各有自己的容器、实例和生命周期；共享 Token 定义不会让两端共享内存对象，跨端调用仍通过 API。

### 核心包

本节按功能组织，每篇说明对应包的机制与宿主接入方式：

| 包 | 职责 | 阅读入口 |
| --- | --- | --- |
| `@nocobase/service-provider` | 服务容器、Token、依赖注入与 Provider 生命周期 | [服务容器、Token 与依赖注入](service-container.md) |
| `@nocobase/db` | 连接、数据模型、查询、事务与结构演进 | [数据库引擎与查询语法](database-engine.md) |
| `@nocobase/caching` | 命名空间缓存、计数器与布隆过滤器 | [缓存、文件存储驱动、日志与 ID 生成](support-utilities.md) |
| `@nocobase/drive` | 文件读写与存储驱动 | [缓存、文件存储驱动、日志与 ID 生成](support-utilities.md) |
| `@nocobase/jobs` | 后台任务执行与周期调度 | [后台任务、消息队列与 Worker 线程](background-queues-and-workers.md) |
| `@nocobase/queue` | 任务排队、延迟、优先级与限流 | [后台任务、消息队列与 Worker 线程](background-queues-and-workers.md) |
| `@nocobase/message-broker` | 事务后发布事件、多订阅消费与外部系统消息 | [后台任务、消息队列与 Worker 线程](background-queues-and-workers.md) |
| `@nocobase/realtime` | 实时主题、发布与订阅 | [实时通信与 WebSocket](realtime-and-websocket.md) |
| `@nocobase/logging` | 结构化日志、输出与轮换 | [缓存、文件存储驱动、日志与 ID 生成](support-utilities.md) |
| `@nocobase/snowflake` | 基于时间、Worker 和序列的 ID 生成 | [缓存、文件存储驱动、日志与 ID 生成](support-utilities.md) |

数据库专题按连接与方言、建模、读写、关联、事务、迁移和初始数据逐步展开。应用目录中怎么建表、初始化数据，见[迁移与初始数据](../app/database/migrations-and-seeds.md)；插件如何声明数据资源，见[数据库资源与迁移](../plugins/server/database-and-migrations.md)。

### 在应用与插件中使用

底层包定义能力，应用运行时负责把配置和实例接入宿主。大多数服务端服务通过公开 Token 从 `app.container` 取得；数据库的 Token 来自 `@nocobase/db`，缓存、文件、任务等的宿主 Token 来自相应的 `@nocobase/app-server/*` 入口。

应用和插件都应复用宿主实例。业务服务可以通过构造函数接收依赖，Provider 负责解析和组装。插件管理自己注册的执行器、订阅和主题；数据库连接、队列服务等共享实例由宿主关闭。各篇示例会分别说明资源归属，完整接入位置见[服务容器、Token 与依赖注入](service-container.md)。

独立脚本或测试可以自行创建包实例，同时负责配置、启动和释放。标明“独立使用”的示例展示这种生命周期，不应直接复制到每个请求中。

### 与插件功能的关系

文件存储包提供磁盘和文件读写，文件插件在其上提供文件记录、上传与授权访问。Jobs 提供任务执行与调度，定时任务插件进一步提供管理页面与执行记录。实时通信传递变更消息，通知插件可以提供持久通知和个人收件箱。

需要把现成功能接入业务时，查阅[插件管理](../app/capabilities/plugin-management.md)；需要编写底层逻辑或理解运行行为时，查阅本节。公开入口与参数索引见 [API 与 HTTP 约定](../reference/api-and-http-conventions.md)。

## 客户端运行时

客户端运行时把配置、服务、插件、路由与 React 扩展组合成一个浏览器应用。应用与插件都向同一套运行时提供声明，最终的页面布局与组件由应用决定。

### 组装与渲染

```text
client/runtime.ts
  → resolveAppRuntime()
  → ClientApplication
  → app.start()
  → AppClientRoot
  → React Providers + routes
```

`client/runtime.ts` 聚合应用自己的扩展及 `client/plugins.ts` 中的插件。`resolveAppRuntime()` 解析声明和页面中的公开配置；`ClientApplication` 持有配置、服务容器和生命周期。宿主等待 `app.start()` 成功后再渲染 `AppClientRoot`。

启动所需的声明使用静态导入。页面组件、大型 SDK 和语言消息可放在延迟加载边界；不要在声明模块顶层启动连接或访问 DOM。

### 应用持有哪些资源

| 资源 | 职责 |
| --- | --- |
| `app.config` | 已合并的浏览器公开配置 |
| `app.services` / `app.container` | 应用级服务的解析与注册 |
| `apiClientToken` | HTTP 客户端 |
| `realtimeClientToken` | 实时连接与主题订阅 |
| 路由声明 | 页面路径、加载方式、身份与访问约束 |
| `reactProviders` | 包裹页面树的 React 上下文 |

这些资源属于当前浏览器应用实例。多个浏览器窗口、服务端以及另一个应用不会共享这个容器。

### 修改应用时的入口

新增页面先接入 `client/routes.ts`；新增可复用服务通过客户端 ServiceProvider 注册；树内上下文通过 React Provider 声明。模板已完成运行时连接时，通常只改对应聚合文件。

`AppClientRoot` 自带浏览器路由。测试需要自选路由器时，可以在自己的 Router 下使用 `AppClientProviders`，或使用 `@nocobase/app-testing/client` 的应用渲染工具，避免嵌套两个 BrowserRouter。

### 状态与释放

服务值改变不会自动引起 React 重渲染。界面通过 state、Context 或订阅读取最新值。离开应用时，宿主卸载 React 根节点，并调用 `app.shutdown()` 释放 Provider 拥有的资源。

客户端服务注册与页面路由见[服务容器、Token 与依赖注入](service-container.md)和[页面、路由与导航](../app/client/pages-routes-and-navigation.md)。

## 服务端运行时

服务端运行时负责配置、资源路径、服务生命周期以及 HTTP 和 WebSocket 接入。它将业务应用与监听端口的宿主分开，使同一应用可以用于独立服务、命令或测试。

### 运行时与应用实例

```text
server/runtime.ts + server/config/
  → resolved runtime
  → createApp(runtime)
  → Application + ServiceProviders
  → app.start()
  → HTTP / WebSocket host
```

`server/runtime.ts` 声明配置加载、插件、ServiceProvider、路由和语言资源；`server/app.ts` 的 `createApp(runtime)` 组装应用及框架服务。`Application` 持有 `config`、`paths`、`container` 和请求处理入口。

`app.start()` 完成应用内部启动。真正的网络监听由宿主负责，所以 Provider 的 `ready()` 不等于端口已可访问。测试可通过应用的 `fetch` 边界发送请求，无需额外监听端口。

### 注册业务能力

| 内容 | 接入位置 |
| --- | --- |
| 配置分区 | `server/config/` 与其聚合入口 |
| 业务服务 | `server/providers/` 或插件 `serviceProviders` |
| HTTP 接口 | 应用路由数组或插件 `routes` |
| 数据资源 | `database/<connection>/` 或插件数据库声明 |
| 插件 | `server/plugins.ts` |

从现有容器解析数据库、日志、任务等框架服务。插件不应另建一个应用容器或复制宿主服务，避免连接、状态和关闭顺序分裂。

### 请求与全局状态

应用容器通常存活整个进程；用户身份和本次输入属于请求。不要把“当前用户”写入单例字段。路由验证身份后将必要参数传给业务服务，需要事务时显式传递事务连接。

路径使用 `app.paths` 解析，避免依赖启动命令的工作目录。业务上传和 SQLite 文件等运行数据必须使用持久化位置，不能写入可替换的构建目录。

### 故障与关闭

在异步生命周期中建立、检查和释放资源。清理函数应允许部分初始化，仅关闭自己拥有的资源。严格启动策略、健康检查与进程管理属于宿主接入，需要与应用内部就绪状态一起检查。

服务端服务与部署方式见[服务容器、Token 与依赖注入](service-container.md)和[部署应用](../../manual/operations/deployment/overview.md)。

## 命令行运行时

`@nocobase/app-cli` 将框架命令、应用业务命令与插件命令组成一棵命令树。它根据应用清单识别源码工作区或部署产物，加载对应入口。

### 如何定位应用

源码入口从工作目录向上寻找应用 `package.json`。`nocobase.templateKind` 表示源码应用，构建后的 `nocobase.buildTarget` 表示部署产物。也可通过 `NOCOBASE_APP_ROOT` 指定目标；它不会改变当前工作目录。

部署的 `dist/cli/index.js` 传入自己的位置，不需要全局安装 CLI 或 pnpm。使用实际构建产物中的入口，避免另一个项目的命令版本参与解析。

```bash
pnpm nocobase commands --json
node dist/cli/index.js commands --json
```

### 业务命令的命名空间

| 来源 | 声明 | 调用示例 |
| --- | --- | --- |
| 应用 | `cli/commands/orders/sync.ts` | `nocobase app orders sync` |
| 插件 | `cli/plugins.ts` 注册的 CLI 贡献 | `nocobase orders info` |
| 开发工具 | 插件 `devCommands`、开发钩子 | 只在源码环境保留 |

插件 topic 通常来自去掉 scope 和 `app-plugin-` 的包名。不同包得到同一 topic 时会冲突，不能靠注册顺序覆盖。

### 按需启动服务

继承 `AppCommand` 的命令可用 `withApp()` 创建、使用并清理应用。读取配置或处理数据库迁移通常不需要启动所有后台消费者。只有业务依赖完整生命周期时才执行 `app.start()`。

模块导入只应声明命令。不要在顶层连接数据库，否则连查看帮助和列命令也会产生副作用。开发构建钩子通过注册的 CLI 运行时汇总，不能绕过入口直接调用内部构建脚本。

### 输出与交付

面向程序的数据从命令返回值进入统一 JSON 的 `result`；进度写 stderr。调用方还需检查退出码、`ok`、`status` 和警告。源码新增命令后重新构建，才能进入部署产物。

应用侧的命令编写与插件命令接入见[命令开发](../app/ai-and-cli/commands.md)，插件命令声明见[命令行扩展](../plugins/delivery/cli-extensions.md)，完整内置参数见[命令行参考](../reference/cli.md)。通过 HTTP 调用业务接口的独立入口见[应用 CLI 客户端](../app/ai-and-cli/app-cli.md)。

## 应用启动与生命周期

生命周期把服务声明、异步初始化、消费者启动和清理放在明确阶段。应用与插件共用这个顺序，因此可在使用依赖前知道它已经完成哪一阶段。

### 阶段顺序

```text
Server: validate → register → locales → boot → routes → start → ready
Client: register → boot → render configuration → validation → start → ready
Shutdown: reverse Provider order
```

每阶段先遍历全部 Provider，再进入下一阶段，不是某个 Provider 一次执行完所有钩子。服务端还会在就绪阶段之后处理模板的示例数据逻辑；这不属于业务请求的事务。

| 钩子 | 合适的工作 |
| --- | --- |
| `register()` | 同步绑定实例或延迟工厂 |
| `boot()` | 解析依赖、异步准备、登记处理器 |
| `start()` | 开始监听、订阅或消费后台工作 |
| `ready()` | 全部 Provider 已启动后的应用内部准备 |
| `shutdown()` | 停止并等待自己拥有的资源 |

服务端路由工厂在 `boot()` 后、`start()` 前执行，可以解析服务，但不能假设消费者已经开始工作。客户端 React 树在应用启动成功之后由宿主渲染。

### 依赖与资源归属

需要其他 Provider 的服务时，注册阶段只声明工厂，将解析放到适当阶段。一个 Provider 依赖另一个资源的启动顺序，必须在聚合入口明确安排，不能依赖文件名的偶然顺序。

关闭时使用 `resolveIfCreated()` 检查已创建实例，避免为了关闭服务而首次创建它。数据库等共享资源由其所有者关闭，消费方只释放自己的订阅、任务处理器或连接句柄。

### 启动失败与验证

清理需要容忍部分初始化，并可重复执行。关闭失败不能用空 `catch` 隐藏；记录原因，让宿主判断进程能否干净退出。业务代码应验证正常启动、依赖缺失、初始化失败和正在处理任务时关闭这几条路径。

`ready()` 只表示应用内部阶段完成，外部端口、反向代理和数据库可用性还需相应健康检查。完整 Provider 示例见[服务容器、Token 与依赖注入](service-container.md)。

## 插件加载与扩展

插件通过公开入口声明贡献，由目标应用显式组装。依赖安装、运行端注册和最终业务接入是三个需要分别确认的步骤。

### 三个运行端独立注册

| 运行端 | 插件入口 | 应用入口 |
| --- | --- | --- |
| Client | `package/client` | `client/plugins.ts` |
| Server | `package/server` | `server/plugins.ts` |
| CLI | `package/cli` | `cli/plugins.ts` |

插件按需提供入口；只分发 Skills 的包可能没有任何运行时入口。客户端注册不自动启用服务端，服务端注册也不会给页面安装组件。

### 声明如何进入应用

`defineClientPlugin()`、`defineServerPlugin()` 和 `defineCliPlugin()` 描述贡献。目标应用导入插件工厂，将注册结果加入各端聚合声明。运行时解析这些贡献后，在相应阶段注册服务、构造路由、加载资源或挂载 React Provider。

导入声明时不应该读业务数据、启动任务或建立连接。声明选项用于稳定的组装参数；部署凭据放在服务端配置，不能放入客户端插件选项。

### 依赖和扩展边界

插件向其他插件公开服务接口和 Token，由消费者从公开导出使用。缺少依赖应在组装或启动阶段给出清楚错误，而不是深层相对导入另一个包的私有文件。

页面替换可以使用客户端路由组件覆盖：替换页面加载器，保留插件定义的路径、身份与权限元数据。需要源码级自由组合的 UI 资产，通过独立 Registry 分发；它不自动注册运行时插件。

### 验证接入

检查三端实际注册、数据库资源是否执行、路由是否可访问，以及应用构建后的运行结果。`plugin inspect` 读取静态接入面，不能证明业务已工作；注册快照也只表示已声明的插件，不表示全部能力都被使用。

操作流程见[插件管理](../app/capabilities/plugin-management.md)，源码资产见[组件与 Token](../plugins/client/components-and-tokens.md)。

## React Provider

React Provider 为页面树提供上下文，例如表单状态、主题或共享交互。它是接收 `children` 的 React 组件，和注册应用服务的 ServiceProvider 各有职责。

### 声明 Provider

下面的模块可放在应用的 React Provider 聚合位置，或作为插件的 `reactProviders` 贡献：

```tsx
import { createContext, useState, type PropsWithChildren } from 'react';
import { defineClientReactProviders } from '@nocobase/app-client/plugins';

export const CompactContext = createContext({
  compact: false,
  setCompact: (_value: boolean) => {},
});

function CompactProvider({ children }: PropsWithChildren) {
  const [compact, setCompact] = useState(false);
  return <CompactContext.Provider value={{ compact, setCompact }}>
    {children}
  </CompactContext.Provider>;
}

export default defineClientReactProviders([
  { name: 'orders.compact', layer: 'extension', component: CompactProvider },
]);
```

示例的偏好只存在当前 React 树内，刷新后恢复默认。若组件需要持久化，另行接入浏览器存储或服务端接口。

### 排序与挂载时机

运行时按照 `layer` 和显式 `before` / `after` 关系从外到内排列 Provider。只有确实依赖另一个上下文时才声明顺序，名称应稳定且避免冲突。

解析声明不会执行组件。宿主在应用启动后渲染 `AppClientRoot`，Provider 才挂载。Effect 的订阅必须返回清理函数，并能应对 React 开发环境中的重复挂载检查。

### 与服务容器配合

应用服务的注册和生命周期放在 ServiceProvider；React Provider 可以通过应用上下文解析服务，再把可订阅状态适配给组件。不要在 React render 中新建共享连接，也不要认为 `useService()` 自动订阅服务对象的变化。

测试同时检查消费者是否拿到上下文、更新是否重渲染、卸载是否清理。已有应用应加入原聚合声明，不要绕过框架再创建一套不相连的页面树。

进一步阅读[服务容器、Token 与依赖注入](service-container.md)与[组件与 Token](../plugins/client/components-and-tokens.md)。

## 接口与实现

- [Client runtime、plugin composition 与 React Provider contract](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/README.md)
- [Default client runtime declaration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/templates/app-template-default/client/runtime.ts)
- [Server Application 与 lifecycle](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/application/index.ts)
- [Default server runtime declaration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/templates/app-template-default/server/runtime.ts)
- [Server plugin contracts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/plugins/index.ts)
- [CLI runtime 与 contributions](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-cli/README.md)
- [Provider registry](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/registry.ts)
