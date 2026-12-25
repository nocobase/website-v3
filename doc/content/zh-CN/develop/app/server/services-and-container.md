---
title: 服务与容器
metaDescription: "在 NocoBase 3 服务端通过 ServiceToken、ServiceContainer 与 ServiceProvider 组织无状态业务服务，掌握应用真实启动与关闭阶段顺序、HTTP/CLI/后台任务入口调用方式，以及权限策略、事务和业务错误边界。"
---

服务端业务服务负责封装校验、数据读写、事务编排与领域规则，使 HTTP 路由、应用 CLI 命令与后台任务复用同一套实现。NocoBase 3 通过 `@nocobase/service-provider` 提供的轻量容器与生命周期注册表装配所有框架能力、插件服务与应用自定义服务。

## 服务职责与容器契约

### 服务设计边界与依赖注入

把**可复用的业务规则**放进服务，把**传输层细节**留在入口：

| 层级 | 负责什么 | 不负责什么 |
| --- | --- | --- |
| **入口层（路由 / CLI / 后台任务）** | 认证、解析请求参数或命令行选项、计算权限策略、格式化 HTTP 状态码或 CLI 输出 | 跨表业务校验、事务编排、直接操作数据库细节 |
| **业务服务** | 读取与写入数据、校验领域状态、管理事务与 `afterCommit`、抛出带业务语义的领域错误 | 依赖 Hono `Context`、缓存单次请求状态、返回 HTTP `Response` |

服务类通过构造函数接收长期依赖（如 `DatabaseManager`、`Logging`），将每次调用变化的值（如当前操作者、权限策略 `RepositoryPolicy` 或外层事务连接）作为方法参数传入：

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
  constructor(private readonly database: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy: RepositoryPolicy,
  ) {
    return this.database.transaction(async (tx) => {
      const orders = tx.repository('orders').withPolicy(policy);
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

### ServiceToken 与容器方法

使用 `createServiceToken<T>(name)` 创建强类型标识，在容器注册与解析时保持类型安全：

```ts
import { createServiceToken } from '@nocobase/service-provider';
import type { OrderService } from './order-service.js';

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

`ServiceContainer` 提供 5 个核心方法，覆盖全部注册与解析场景：

| 方法 | 说明 |
| --- | --- |
| `instance(token, value)` | 注册已创建好的常量或实例对象，不做延迟构造 |
| `singleton(token, factory)` | 注册惰性单例工厂（工厂必须**同步**，首次 `resolve` 时创建并缓存） |
| `has(token)` | 判断该 Token 是否已在容器中注册 |
| `resolve(token)` | 解析已注册服务；未注册或存在循环依赖时直接抛错 |
| `resolveIfCreated(token)` | 仅返回已实例化的单例（或 `instance`），未创建时返回 `undefined` 而**不触发构造** |

容器的几个关键约束：

- **按对象引用查找**：容器内部以 `token` 对象本身为 `Map` 键，而不是按 `name` 字符串查找；跨模块必须导入同一个 `token` 常量（不可重复 `createServiceToken('同名')`）。
- **禁止覆盖与无请求作用域**：重复注册同一个 `token` 会直接抛错；容器不提供 `transient` 或请求级作用域，请求上下文一律通过方法参数传递。
- **循环依赖与失败缓存**：出现循环依赖时抛出完整调用链；若 `singleton` 工厂抛错，该绑定会停留在失败状态并持续重抛缓存的异常，不会重复构造。

## Provider 注册与应用装配

### 编写 ServiceProvider

继承 `ServiceProvider<Application>`，在同步的 `register()` 中登记服务，在异步生命周期钩子中执行初始化与清理：

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService } from '../services/order-service.js';
import { orderServiceToken } from '../services/tokens.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (container) => new OrderService(container.resolve(databaseManagerToken)),
    );
  }

  override async boot(): Promise<void> {
    // 依赖数据库连接或配置存储的初始化放在 boot()
  }

  override async shutdown(): Promise<void> {
    // 清理资源时使用 resolveIfCreated，避免在关闭阶段反向触发未创建服务的构造
    const service = this.app.container.resolveIfCreated(orderServiceToken);
    if (!service) return;
  }
}
```

- 每个 Provider 的 `name` 在同一应用中必须唯一，否则 `addServiceProvider()` 会抛错。
- `app.addServiceProvider(ProviderClass, ...args)` 支持向构造函数传递额外参数；静态属性 `requiredConfigSections` 可声明该 Provider 依赖的配置段。
- 如需挂载自定义非 `/ws` WebSocket 路径，可在默认 WebSocket 模式下解析 `@nocobase/app-server/application` 导出的 `webSocketRegistryToken`。

### 默认模板装配与加载顺序

默认应用模板将服务端装配拆为三个清晰层级：

1. **`server/app.ts`**：通过 `createAppFromRuntime(runtime)` 构造 `Application`。框架构造器先自动注册核心配置、路由、发信与默认实时通信 Provider；`app.ts` 接着注册 12 个基础框架 Provider（数据库、多语言、日志、缓存、ID 生成器、密钥、会话、文件驱动、队列、后台任务、消息代理与运行时模块）、HTTP 中间件、`/api/healthz`，再调用 `app.addRuntimeContributions(runtime)` 接入业务代码，最后挂载 SPA 兜底路由与 `AuditProvider`。
2. **`server/runtime.ts`**：通过 `defineAppRuntime({ deploymentRootDir, createAppConfig, defaultConfigs, plugins, serviceProviders, routes, apiRouteOverrides, locales })` 汇总应用配置、插件、Provider、路由和服务端文案。
3. **`server/providers/index.ts`**：导出应用自有 Provider 数组。默认模板已包含 `SubmissionProvider`、`ConversationSharingProvider` 与 `TestDataProvider`；新增业务 Provider 时追加到该数组，保留默认项：

```ts
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import TestDataProvider from './test-data.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

`addRuntimeContributions()` 总是先注册 `plugins` 中的服务提供者，再注册应用自有的 `serviceProviders`，因此应用 Provider 在 `boot()` 和 `start()` 中可以安全解析官方插件导出的 Token。

## 应用生命周期与资源释放

### 启动阶段顺序与路由挂载时机

调用 `await app.start()`（或在首次 `app.fetch()` / WebSocket 升级触发惰性启动）时，应用按以下严格顺序推进：

1. **配置预校验与实例锁**：先校验不依赖配置存储的规则（失败抛 `AppConfigInvalidError`），并在存在 `drive` 或 `database` 配置段时获取应用存储锁。
2. **`register()`**：同步执行全部 Provider 的 `register()`，完成服务 Token 绑定并注册实时通信 `/ws` 路由。此时不要发起数据库查询或网络 I/O。
3. **数据库优先启动与配置存储挂载**：优先执行 `DatabaseProvider.boot()`，随即挂载数据库配置存储（完成全量配置校验）并执行 `registerLocales()` 固化多语言资源，然后才运行其余所有 Provider 的 `boot()`。
4. **挂载 HTTP 路由（`registerRoutes()`）**：在全部 `boot()` 之后、**`start()` 之前**执行。路由工厂可以安全解析在 `register()` 和 `boot()` 阶段准备好的服务，但**不能**假定 `start()` 才初始化的资源（如后台队列 `setup()`、并发锁管理器）在挂载路由时已经就绪——这类资源应在请求处理器运行时解析或使用。
5. **`start()`**：启动后台执行器、队列消费、定时调度、并发锁后端等运行时工作组件。
6. **`ready()`**：全部服务已就绪，适合执行依赖启动后状态的钩子（例如首次获取并发锁管理器或发出就绪信号）。
7. **示例数据构建（`buildSampleData()`）**：在所有 Provider `ready()` 之后按需运行通过 `sampleDataToken` 注册的示例数据构建器。

更多框架启动底层细节见 [启动生命周期](../../framework/startup-lifecycle.md) 与 [依赖注入](../../framework/dependency-injection.md)。

### 优雅关闭与失败回滚

- **倒序关闭**：`app.shutdown()` 按注册的**逆序**调用所有已进入过 `register()` 及后续阶段的 Provider 的 `shutdown()`（包括中途只完成了 `register()` 或 `boot()` 的 Provider）。
- **启动失败自动回滚**：若 `boot()`、`start()` 或 `ready()` 任意一步抛错，注册表会自动对所有已触达的 Provider 倒序执行 `shutdown()`（关闭再抛错时合并为 `AggregateError`）；而 `register()` 阶段抛错不会触发 `shutdown()`。
- **编写幂等的 `shutdown()`**：关闭代码必须容忍服务尚未初始化或被重复调用，一律通过 `container.resolveIfCreated(token)` 获取待释放资源，避免在停机时反向触发惰性工厂创建新连接。

## 从不同入口调用服务

### 从 HTTP 路由调用

HTTP 路由负责认证、授权、参数校验、调用服务并把领域错误映射为标准 `ApiError`（路由完整规范见 [路由](routes.md) 与 [授权](authorization.md)）：

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_CONFIRM } from '../../shared/access.js';
import { OrderServiceError } from '../services/order-service.js';
import { orderServiceToken } from '../services/tokens.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.post(
    '/orders/:id/confirm',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_CONFIRM),
    describeRoute({
      tags: ['Orders'],
      operationId: 'confirmOrder',
      summary: 'Confirm an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/confirm' }),
      responses: {
        200: dataResponse(z.object({ id: z.string(), status: z.string() })),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      const policy = await c.var.authz.policy(ORDERS_CONFIRM);
      try {
        const result = await orders.confirmOrder(
          c.req.param('id'),
          user.id,
          policy,
        );
        return c.json({ data: result });
      } catch (error) {
        if (error instanceof OrderServiceError) {
          throw new ApiError({
            status:
              error.code === 'ORDER_NOT_FOUND'
                ? 'NOT_FOUND'
                : 'FAILED_PRECONDITION',
            reason: error.code,
            domain: 'orders',
            message: error.message,
          });
        }
        throw error;
      }
    },
  );

  return router;
});
```

### 从应用命令调用

应用 CLI 命令（见 [应用命令](../cli/app-commands.md)）通过 `this.withApp()` 创建应用实例并在结束或抛错时自动执行 `shutdown()`。按命令实际需要选择启动级别：

- 仅需静态解析已注册配置或纯内存服务时，调用 `app.registerProviders()` 即可，不必启动数据库与后台执行器；
- 需要读写数据库或调用完整运行时服务时，调用 `await app.start()`：

```ts
await this.withApp(async (app) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  await orders.confirmOrder(orderId, 'cli-operator', fullSystemPolicy);
});
```

### 从后台任务调用

后台任务在无 HTTP 请求的上下文中运行，通常在 Provider 的 `boot()`/`start()` 中通过 `jobExecutorServiceToken`（见 [后台任务](jobs.md)）把已解析的业务服务注入到任务类或定时处理函数中。若任务需要按特定身份执行受权限约束的操作，必须显式调用 `authz.for(identity)` 并传入 `subjects`（详见 [授权](authorization.md)）。

## 权限策略、事务与业务错误

- **显式传递权限策略**：面向用户请求的方法应接收由入口计算好的 `RepositoryPolicy`（或策略映射），在内部用 `tx.repository(name).withPolicy(policy)` 执行读写，避免服务隐式绕过行级与字段级约束。
- **事务与提交后动作**：多步写入放在 `database.transaction(async (tx) => ...)` 中，回调内全部使用 `tx` 而非外层 `database`；需要在提交后发送实时信号或清理缓存时使用 `tx.afterCommit(...)`（注意不可在事务结束后再调用 `afterCommit()`），详见 [事务](../database/transactions.md) 与 [数据变更事件](../database/events.md)。
- **领域错误与传输解耦**：服务层抛出带有稳定错误码的领域异常（如 `OrderServiceError`），不在服务中拼装 HTTP 状态码或响应体，让 HTTP 路由将其转换为 `ApiError`、CLI 命令转换为退出码、后台任务据此决定重试或失败。

## 验证与测试

使用真实应用容器或隔离测试数据库验证服务与生命周期（测试框架见 [测试](../testing.md)）：

- **容器与生命周期**：验证 Provider 重复注册被拒、`boot()` 失败能触发已启动 Provider 倒序 `shutdown()`、以及在未曾调用 `resolve()` 时执行 `shutdown()` 不会触发惰性工厂。
- **路由挂载时机**：运行 `app.fetch()` 确认路由工厂没有在挂载阶段误访问 `start()` 才就绪的组件。
- **业务边界**：分别用正常策略、越权策略与非法状态测试服务方法，确认领域错误与事务回滚符合预期。
