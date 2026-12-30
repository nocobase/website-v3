---
title: 服务与容器
metaDescription: "由浅入深掌握 NocoBase 3 服务端业务服务与依赖注入：核心概念、4 步新增并调用第一个业务服务、高频内置 Token、生命周期钩子避坑规则，以及权限策略、事务和多入口复用。"
---

把业务逻辑直接写在 HTTP 路由里，很快会在应用 CLI 命令、后台任务和集成测试复用时受阻；直接把服务挂成模块级全局变量，又拿不到运行时才装配好的数据库、日志和插件依赖，还会造成多应用或并发测试互相污染，停机时也无从按序释放资源。

纯工具函数或无状态计算（如格式化、纯校验）直接用普通 TypeScript `export` 导入即可，**不必**放进容器。当一段业务能力需要依赖框架或插件服务、跨路由 / CLI / 后台任务复用，或需要在启停阶段初始化与清理资源时，应封装为业务服务交给 `@nocobase/service-provider` 管理——框架采用显式 `ServiceToken` 与零装饰器设计，每个 `Application` 维护独立的惰性单例容器 `ServiceContainer`，无隐式请求作用域。

> [!TIP]
> 本篇聚焦服务端应用开发实战。如需深入了解容器四态状态机、Token 跨包身份分裂机理以及完整阶段屏障与三端启动时序，见 [依赖注入容器](../../framework/dependency-injection.md) 与 [启动生命周期](../../framework/startup-lifecycle.md)。

## 四个核心概念

动手写代码前，先理清四个概念的分工：

| 概念 | 扮演的角色 | 常见写法 |
| --- | --- | --- |
| **Service（业务服务）** | 封装具体业务逻辑的普通 TypeScript 类 | `class OrderService { ... }` |
| **ServiceToken（服务标识）** | 给服务贴的强类型“取件码”，读写容器时保留完整类型 | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer（服务容器）** | 应用级单例“寄存柜”，统一管理实例与依赖解析 | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider（服务提供者）** | 负责把服务注册进容器，并挂接应用启停生命周期 | `class OrdersProvider extends ServiceProvider<Application>` |

整体链路只有四步：**定义 Service 与 Token → 在 Provider 的 `register()` 中注册到容器 → 把 Provider 加入 `server/providers/index.ts` → 在路由、命令或任务中 `resolve(token)` 调用**。

## 快速上手：新增并调用第一个业务服务

下面用最简代码跑通一个端到端业务服务（暂不叠加权限、事务和 OpenAPI 注解，先把骨架跑通）。

### 第 1 步：编写服务类与 Token

新建 `server/services/order-service.ts`，通过构造函数接收长期依赖（如 `DatabaseManager`），并在同一模块导出对应的 `ServiceToken`：

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### 第 2 步：编写 ServiceProvider 注册到容器

新建 `server/providers/orders.ts`，在同步方法 `register()` 中将 `OrderService` 注册为惰性单例（工厂参数 `resolver` 为只读视图，可解析其他框架或业务 Token）：

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

每个 Provider 的 `name` 在应用内必须唯一，否则注册时会直接抛错。服务间互相依赖时，只需在工厂内继续调用 `resolver.resolve(otherServiceToken)`；编写纯单元测试时则可直接绕过容器 `new OrderService(fakeDb)`（详见 [应用测试](../testing.md)）。

### 第 3 步：加入应用 Provider 清单

将 `OrdersProvider` 追加到 `server/providers/index.ts`（保留默认模板自带的 Provider）：

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

启动时，插件注册的 Provider 总是先于应用自身的 `serviceProviders`，因此在应用 Provider 中可以安全解析官方插件导出的 Token。

### 第 4 步：在 HTTP 路由中解析并挂载

新建 `server/routes/orders.ts`，通过 `app.container.resolve(orderServiceToken)` 取出服务（生产路由所需的认证、授权、校验与 OpenAPI 声明见 [路由](routes.md) 与 [授权](authorization.md)）：

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

随后把 `orderRoutes` 追加到 `server/routes/index.ts` 的导出数组即可生效（访问路径为 `/api/orders/:id/summary`）：

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## 常用内置服务 Token 与生命周期避坑

### 高频注入的服务端内置 Token

在 `ServiceProvider` 工厂或生命周期钩子中，优先从专用子路径导入以下高频内置 Token（完整清单见 [服务 Token 索引](../../reference/service-tokens.md)）：

| Token | 推荐导入子路径 | 用途 |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | 数据库连接、Repository 与事务管理 |
| `loggingToken` | `@nocobase/app-server/logging` | 按模块划分的结构化日志记录器（`getLogger('orders')`） |
| `cachingToken` | `@nocobase/app-server/caching` | 应用缓存、计数器与布隆过滤器 |
| `driveManagerToken` | `@nocobase/app-server/drive` | 本地、S3、OSS 等文件存储驱动 |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | 注册与调度异步后台任务与周期任务 |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | 认证实例与路由守卫中间件（`required()` / `optional()`） |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | 服务端权限守卫中间件与数据策略解析 |

### 生命周期钩子选型与避坑红线

除 `register()` 外，`ServiceProvider` 还按阶段屏障依次执行 `boot()` → *(挂载 HTTP 路由)* → `start()` → `ready()`，停机或启动失败时按**注册逆序**执行 `shutdown()`（完整时序与容器约束见 [启动生命周期](../../framework/startup-lifecycle.md) 与 [依赖注入容器](../../framework/dependency-injection.md)）。业务开发重点避开四类常见坑：

- **`register()` 严格同步，禁止 I/O 与早读可写配置**：只做 `singleton()` / `instance()` 绑定；依赖数据库、全量配置或事件订阅的初始化一律放进 `boot()`，队列消费、定时调度等运行期组件放进 `start()`。
- **路由工厂顶层不要调用 `start()` 才就绪的组件**：因为 `defineApiRoutes` 在 `boot()` 后、`start()` 前执行，路由工厂顶层可以解析业务服务，但依赖 `start()` 启动的能力应在请求处理函数运行时调用。
- **按 Token 对象引用查找且禁存请求态**：始终从单一模块导入同一个 Token（不要重复调用 `createServiceToken('同名')`）；单例被所有并发请求共享，当前用户、事务 `tx` 与 `RepositoryPolicy` 必须经方法参数传入。
- **`shutdown()` 必须幂等，且用 `resolveIfCreated()` 释放自有资源**：若启动中途失败，系统会倒序调用已触达 Provider 的 `shutdown()`。切勿用 `resolve()` 反向触发惰性构造，也不要关闭借用的共享框架服务：

```ts
override async boot(): Promise<void> {
  // 依赖数据库或已挂载配置存储的初始化放在 boot()
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## 生产实践与多入口复用

### 服务层与入口层的职责边界

把**可复用的领域规则**留在服务层，把**传输与协议细节**留在入口层：

| 层级 | 负责什么 | 不负责什么 |
| --- | --- | --- |
| **入口层（路由 / CLI / 后台任务）** | 认证、解析请求参数或命令选项、计算权限策略、转换 HTTP 状态码或 CLI 输出 | 跨表业务校验、事务编排、直接拼装数据库写入逻辑 |
| **业务服务** | 数据读写、校验领域状态、管理事务与 `afterCommit`、抛出带业务语义的领域错误 | 依赖 Hono `Context`、缓存单次请求状态、拼装 HTTP `Response` |

### 传入权限策略、事务与领域错误

将**随单次调用变化的上下文**（如操作者 `actorId`、可选权限策略 `policy`）作为方法参数传入服务，在事务中配合 `withPolicy()` 执行，并抛出与 HTTP 解耦的领域异常：

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError('ORDER_NOT_FOUND', 'Order not found.');
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Only draft orders can be confirmed.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

在 HTTP 路由中解析 `authenticationToken`（`auth`）与 `authorizationToken`（`authz`），计算当前请求的 `policy` 传入服务，再把领域异常统一映射为 `@nocobase/app-server/router` 导出的 `ApiError`（事务与提交后事件见 [事务](../database/transactions.md) 与 [数据变更事件](../database/events.md)）：

```ts
// auth / authz 从容器分别解析自 authenticationToken / authorizationToken
// ApiError 导入自 @nocobase/app-server/router
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### 在 CLI 命令与后台任务中复用

- **应用 CLI 命令**（见 [编写应用命令](../cli/app-commands.md)）：通过 `this.withApp(async ({ app }) => ...)` 按需创建应用并在回调结束或异常时自动清理。仅需轻量服务或静态配置时调用 `app.registerProviders()` 即可；需要操作数据库与完整运行时服务时调用 `await app.start()`：

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // 系统级运维命令可省略 policy；若需按特定用户受权限约束，显式构造 RepositoryPolicy 传入
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **后台任务**（见 [后台任务](jobs.md)）：后台任务没有 HTTP 请求上下文，通常在 Provider 的 `boot()` 中解析 `jobExecutorServiceToken` 注册任务处理器，并在 `start()` 中启动执行器。若任务需要按特定用户身份受权限约束，显式调用 `authz.for(identity)` 并传入 `subjects`（详见 [授权](authorization.md)）。

## 相关文档

- 底层容器状态机、Token 身份与测试替身：[依赖注入容器](../../framework/dependency-injection.md)
- `ServiceProvider` 阶段屏障与三端启停时序：[启动生命周期](../../framework/startup-lifecycle.md)
- 框架与官方插件 Token 全量查询：[服务 Token 索引](../../reference/service-tokens.md)
- 客户端服务注册与状态订阅：[客户端 › 服务与容器](../client/services-and-container.md)
- HTTP 路由定义、校验与权限守卫：[路由](routes.md)、[授权](authorization.md)
