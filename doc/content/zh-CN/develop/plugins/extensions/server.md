---
title: 服务端扩展
metaDescription: 围绕 defineServerPlugin 组织 NocoBase 3 插件服务端入口，涵盖 ServiceToken、ServiceProvider 生命周期归属、独立路由与权限目录、后台任务/队列/事务性消息接入及测试验证。
---

插件的服务端能力统一通过 `./server` 入口导出 **`defineServerPlugin()`** 静态定义，由宿主应用在 `server/plugins.ts` 中显式注册。容器、路由、认证授权与异步引擎的通用 API 见「开发应用 › 服务端」各篇；本页聚焦 **`defineServerPlugin()` 声明契约与插件独有的跨包边界**。

## `defineServerPlugin` 入口与贡献全览

在 `server/plugin.ts` 中通过 `defineServerPlugin()` 声明插件向服务端宿主贡献的全部插槽，在 `server/index.ts` 中默认导出该定义并按需命名导出公开契约：

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| 字段 | 必需 | 职责与延伸阅读 |
| --- | --- | --- |
| `packageName` | 是 | 与 `package.json#name` 一致的带作用域包名；用作重复注册检查与默认命名空间 |
| `baseDir` | 是 | 插件绝对路径基准（始终用 `path.resolve(import.meta.dirname, '..')`），源码态指向包根，编译态指向 `dist/` |
| `serviceProviders` | 否 | `ServiceProvider` 构造函数数组，承载服务注册、权限目录、后台任务、队列订阅与生命周期释放 |
| `routes` | 否 | `defineApiRoutes()` / `defineRootRoutes()` / `defineRepositoryApiRoutes()` 路由贡献数组 |
| `database` | 否 | 迁移与 Seed 目录声明（支持默认连接及命名 `connections`）；详见[数据库扩展](database.md) |
| `locales` | 否 | 服务端 12 语种懒加载清单；详见[多语言扩展](i18n.md) |
| `requiredConfigSections` / `configVariants` | 否 | 声明必需配置段与动态条目变体；详见[配置扩展](configuration.md) |

> [!NOTE]
> 旧版的 `queue: { jobs }` 字段已废弃并在启动时被忽略。后台任务、队列消费者与消息代理统一在 `serviceProviders` 中注册。

## 服务契约、ServiceToken 与生命周期

### 导出原始 Token 与无 HTTP 耦合的服务

当插件能力需要被宿主路由、CLI 命令或兄弟插件复用时，在 `server/tokens.ts` 定义接口与原始 `ServiceToken`，通过 `server/index.ts` 公开导出（`@nocobase/service-provider` 与 `@nocobase/app-server` 保持在 `peerDependencies`）：

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

消费方必须直接从提供方 `./server` 导入该原始 Token 对象——用相同字符串重复调用 `createServiceToken()` 会创建不同标识，无法解析提供方的绑定。领域服务实现放在 `server/services/` 中，保持与 Hono 上下文、HTTP 状态码解耦；单次调用的用户身份、权限策略与事务对象均通过方法参数传入，禁止保存在单例字段中。

### 在 ServiceProvider 中注册、初始化与安全释放

在 `server/providers/` 中编写 `ServiceProvider<AppPluginApplication>`，`server/providers/index.ts` 默认导出构造函数数组（不要在数组里实例化）：

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // 仅释放本 Provider 自行创建的资源
    }
  }
}
```

插件必须严格遵守宿主生命周期与所有权边界（完整启动时序见[服务与容器](../../app/server/services-and-container.md)）：

- **`register()` 保持同步纯绑定**：只做 `container.singleton()` / `container.instance()` 及注册表追加，不做网络 I/O，也不读取 `writable` 配置段（避免 `CONFIG_READ_BEFORE_STORE`）。
- **`boot()` 完成初始化与声明**：读取可写配置、订阅热更新、注册权限目录与队列/消息消费者。
- **`start()` / `ready()` 启动后台工作器**：启动本插件拥有的执行器、监听器或定时器；不要假设 `ready()` 时外部 HTTP 端口已开始监听。
- **`shutdown()` 严禁越权**：使用 `resolveIfCreated()` 避免为清理而新建惰性实例；**绝不关闭**宿主共享的 `DatabaseManager`、日志、缓存、队列或任务服务。

## HTTP 路由与安全边界

### 使用 `defineApiRoutes` 与 `defineRootRoutes` 贡献接口

插件路由通过 `defineApiRoutes()`（挂载于 `/api` 下）或 `defineRootRoutes()`（挂载于应用根路径下，适用于 Webhook 回调或文件下载）贡献，并在 `server/plugin.ts` 的 `routes` 中传入。编写插件路由须遵守四条跨包约束（完整规范见[路由](../../app/server/routes.md)）：

- **每条路由独立拥有安全边界**：切勿依赖其他插件的中间件或注册顺序保护接口；每条受保护路由必须显式挂载认证（`authenticationToken`）与授权守卫（`authorizationToken`），公开协议端点必须显式声明 `security: []` 并在测试中验证未登录行为。
- **使用插件自身 camelCase 命名空间路径**：业务自定义路由置于 `/<namespace>/...` 下，遵循 `{ data }` 响应、`ApiError` 错误（稳定 `reason`）、`apiValidator()` 校验与 `describeRoute()` OpenAPI 声明；面向集合的通用 CRUD 走 `defineRepositoryApiRoutes()`（详见[数据库扩展](database.md)）。
- **通过 `app.container.resolve()` 获取宿主服务**：在 `defineApiRoutes((app) => ...)` 工厂内解析所需 Token，绝不在模块顶层实例化连接或客户端。
- **可弹出接口遵循无相对导入规范**：计划支持 `nocobase plugin eject` 的路由文件须在 `package.json#nocobase.ejectable.server` 以 `operationId` 为键登记，详见[开放源码定制](../delivery/source-customization.md)。

### 权限目录注册与数据策略执行

插件不应自建独立权限表，而是直接接入宿主授权服务（详见[授权](../../app/server/authorization.md)）：

1. 在 `shared/access.ts` 通过 `@nocobase/authorization/core` 导出跨前后端共享的 `pageAccess(...)` 与 `actionAccess(...)` 常量。
2. 在服务端 `ServiceProvider.boot()` 解析 `authorizationToken`，通过 `authz.resources.define(...)` 注册操作资源（开关类省略 `collection`，单表声明 `collection`，多表声明 `collections` 与 `objectSlot`），并为 `title`、`description`、`humanOnly` 提供 `{ ns: '<packageName>', key }` 多语言描述符。
3. 在路由中按顺序执行 `authentication` → `authz.guard(check)` → `apiValidator()`，并在处理器内通过 `ctx.require(check)`、`ctx.policy(check)` 或 `ctx.policies(check)` 施加数据策略；对支持作用域 API Key 的非 `humanOnly` 路由启用 `authentication.required({ scopedKeys: true })`。
4. 关键变更路由上使用 `@nocobase/audit` 的 `describeAudit()` 记录审计事件，不要在审计元数据中放入敏感明文。

## 后台任务、队列与事务性消息

插件一律复用宿主应用提供的异步执行基础设施，由宿主配置底层驱动（单进程开发 `memory` / `inMemory`，多实例生产 `redis` / `rabbitmq`），插件不覆盖全局后端配置。各类机制的选型与完整 API 见[后台任务](../../app/server/jobs.md)、[定时任务](../../app/server/scheduler.md)、[队列](../../app/server/queues.md)与[消息代理](../../app/server/message-broker.md)。

### `JobExecutor` 与 `ScheduleExecutor` 生命周期

插件注册一次性后台任务（`JobExecutor`）或周期规则（`ScheduleExecutor`）时，需遵守以下所有权约束：

- **任务名与作用域带插件包名**：`static readonly jobName = '@acme/app-plugin-announcements/summary'`、执行器作用域使用完整包名，避免跨插件冲突；重构代码时保持 `jobName` 稳定以免丢失排队中的历史任务。
- **载荷纯 JSON、依赖闭包注入**：`Job` 载荷仅传业务 ID 等纯 JSON 数据，业务服务通过工厂闭包注入，不在任务类内部解析容器；在 `execute()` 中检查 `context.signal.throwIfAborted()` 并保证业务写入幂等。
- **先注册、再 `setup()`、最后开放投递**：在 `ServiceProvider.start()` 中通过 `jobExecutorServiceToken` 获取执行器，在 `executor.setup()` **之前**注册全部任务类，并在 `shutdown()` 中先停止接收新投递再调用 `await executor.shutdown()`（切勿关闭宿主 `jobExecutorServiceToken`）。周期规则跨重启持久化，`shutdown()` 中不要删除已注册的定时规则。

```ts
// server/jobs/provider.ts（核心生命周期骨架）
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* 注入服务 */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // 必须在 setup() 前注册全部任务类，确保重启恢复的任务能找到处理器
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### 队列消费者与事务发件箱 / 幂等收件箱

- **队列（`@nocobase/queue`）**：在 `boot()` 解析 `queueServiceToken`（`@nocobase/app-server/queue`），使用 `queue.consumer('<packageName>/...').consume(withChannel(...))` 注册处理器，在 `shutdown()` 中等待返回的注销函数。
- **消息代理（`@nocobase/message-broker`）**：在 `boot()` 解析 `messageBrokerServiceToken`（`@nocobase/app-server/message-broker`），注册逻辑订阅（开启 `inbox: true` 实现幂等消费）并在 `shutdown()` 中注销；发布时在业务事务内调用 `publish(message, { transaction })` 并附带稳定 `messageId`。

## 验证与测试

插件服务端测试优先使用 `@nocobase/app-testing/server` 与真实路由、真实容器验证生产导出（详见[插件测试](../delivery/testing.md)）：

- **容器与 Token 测试**：验证惰性单例、重复解析返回同一实例、`resolveIfCreated()` 清理行为。
- **生产路由测试**：通过 `apiRoutes.createRouter(app)` 验证未登录拒绝、越权角色拒绝、越权猜测 ID、`humanOnly` 拒绝、作用域 API Key 限制，以及 `findUndeclaredApiRoutes()` 和 `findApiDocumentSchemaProblems()` OpenAPI 检查。
- **静态检查与整机验证**：

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## 相关文档

- 应用侧通用 API 详解：[服务与容器](../../app/server/services-and-container.md)、[路由](../../app/server/routes.md)、[授权](../../app/server/authorization.md)、[后台任务](../../app/server/jobs.md)
- 插件其他专题扩展：[数据库扩展](database.md)、[配置扩展](configuration.md)、[多语言扩展](i18n.md)
- 插件结构与可弹出接口规则：[插件结构](../start/plugin-structure.md)、[开放源码定制](../delivery/source-customization.md)
