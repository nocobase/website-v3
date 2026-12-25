---
title: 依赖注入容器
metaDescription: 深入解析 @nocobase/service-provider 容器状态机、ServiceToken 对象身份与 peerDependencies 打包边界、ServiceProviderRegistry 阶段屏障，以及前后端容器集成与测试替身模式。
---

`@nocobase/service-provider` 为 NocoBase 3 服务端（`Application.container`）与客户端（`ClientApplication.container` / `services`）提供统一的服务容器、Token 契约与 `ServiceProvider` 生命周期模型。它将服务的调用契约与构造方式解耦，使应用在组装或测试阶段能够确定性地管理依赖与资源释放。

服务端与浏览器各自持有独立的容器、实例和生命周期；共享类型或 Token 模块不会跨网络共享内存对象。仅由单一模块调用的纯函数无需放进容器；当能力需要跨入口复用、可替换实现或绑定启动与关闭资源时，再通过容器与 `ServiceProvider` 管理。整体启动时序见[启动生命周期](startup-lifecycle.md)，框架内置 Token 清单见[服务 Token 参考](../reference/service-tokens.md)。

## ServiceContainer 状态机与 API

`ServiceContainer` 实现只读解析接口 `ServiceResolver`（`has`、`resolve`、`resolveIfCreated`），并额外提供 `instance` 与 `singleton` 两个绑定方法。

### 核心方法与独立示例

| 方法 | 行为与约束 |
| --- | --- |
| `instance(token, value)` | 绑定已经创建好的值，直接进入 `created` 状态；重复绑定同一 Token 会抛错 |
| `singleton(token, factory)` | 注册同步延迟工厂，初始为 `pending` 状态；首次 `resolve()` 时创建并缓存单例 |
| `has(token)` | 判断 Token 是否已注册，不触发工厂执行 |
| `resolve(token)` | 解析服务实例；未注册、存在循环依赖或工厂曾失败时立即抛错 |
| `resolveIfCreated(token)` | 仅在绑定已处于 `created` 状态时返回实例，否则返回 `undefined`（绝不触发创建或重抛失败） |

下面的独立示例演示延迟单例、依赖解析与 `resolveIfCreated()` 行为：

```ts
import {
  ServiceContainer,
  createServiceToken,
} from '@nocobase/service-provider';

interface Clock {
  now(): number;
}
interface AuditFormatter {
  format(message: string): string;
}

const clockToken = createServiceToken<Clock>('example.clock');
const formatterToken = createServiceToken<AuditFormatter>('example.formatter');

const container = new ServiceContainer();
container.instance(clockToken, { now: () => Date.now() });
container.singleton(formatterToken, (resolver) => {
  const clock = resolver.resolve(clockToken);
  return { format: (message) => `[${clock.now()}] ${message.trim()}` };
});

container.resolveIfCreated(formatterToken); // undefined（尚未创建）
const formatter = container.resolve(formatterToken);
formatter.format('  ready  ');
```

在应用或插件代码中应始终使用宿主提供的 `app.container`，不要为单个请求、页面或插件另建全局容器。

### 四态绑定转换与错误保证

每个绑定在容器内部维护 `pending`、`creating`、`created` 与 `failed` 四种状态：

```text
instance(token, value) ─────────────────────────▶ created
singleton(token, fn) ─▶ pending ─▶ creating ────▶ created
                                      │
                                      └─────────▶ failed（永久缓存错误）
```

状态转换提供四项严格保证：

- **拒绝重复绑定**：对同一 Token 再次调用 `instance()` 或 `singleton()` 会直接抛出 `Service "<name>" is already registered.`，防止后注册者静默覆盖先注册者。
- **循环依赖检测**：工厂执行期间该 Token 处于 `creating` 状态并压入解析栈 `resolving`；若嵌套调用再次解析栈中任意 Token，立即抛出 `Circular service dependency detected: A -> B -> A.`。
- **失败状态永久缓存**：若工厂抛出异常，绑定切换至 `failed` 并记录 `error`，后续所有 `resolve()` 调用直接重抛同一错误，不会隐式重试工厂。需要重连或降级恢复时，应在服务内部实现显式恢复策略。
- **工厂必须同步**：`ServiceFactory<T>` 是同步函数，不能把 `Promise` 当作服务实例返回，也不应在工厂中执行数据库或网络 I/O。异步初始化统一放到 `ServiceProvider.boot()` 或 `start()` 中完成。

## ServiceToken 身份与打包边界

`ServiceToken<T>` 同时承载 TypeScript 类型约束与容器内部的运行时查找键，正确理解其对象身份语义对跨插件协作至关重要。

### 引用相等性与公开导出规则

`createServiceToken<T>(name)` 会校验名称非空白，然后返回 `Object.freeze({ name })`。`ServiceContainer` 内部以 `Map<ServiceToken<unknown>, ServiceBinding>` 存储绑定，查找依据是**对象引用相等性**而非字符串 `name`：

- 连续调用两次 `createServiceToken('orders.service')` 会得到两个不同的冻结对象，二者在容器中互不匹配。
- `name` 字符串仅用于错误提示与循环依赖链路输出。

跨模块或跨插件共享服务时，必须遵循公开重导出规则：在独立的契约模块（如 `server/tokens.ts` 或 `client/tokens.ts`）中声明接口与 Token，并从包的公开子路径（`server/index.ts` 或 `client/index.ts`）统一导出：

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticeFormatter {
  format(text: string): string;
}

export const noticeFormatterToken: ServiceToken<NoticeFormatter> =
  createServiceToken<NoticeFormatter>('@example/notice/formatter');

// server/index.ts
export { noticeFormatterToken } from './tokens.js';
export type { NoticeFormatter } from './tokens.js';
```

消费方必须直接从提供方的公开子路径导入原始 Token，既不能用相同字符串自行重建，也不应通过深层路径导入提供方内部源文件。

### 通过 peerDependencies 防止双份副本分裂

即使源码完全一致，只要依赖安装或打包结果在运行期产生了两份模块副本，Token 身份就会分裂：

1. 提供方加载副本 A，执行 `createServiceToken()` 得到 `tokenA`，并以 `tokenA` 注册进 `app.container`。
2. 消费方加载副本 B，执行 `createServiceToken()` 得到 `tokenB`。
3. 尽管 `tokenA.name === tokenB.name`，由于 `tokenA !== tokenB`，消费方调用 `app.container.resolve(tokenB)` 时仍会抛出 `Service "..." is not registered.`。

因此，插件必须将 `@nocobase/service-provider` 以及所有被消费其 Token 的提供方插件声明在 `peerDependencies` 中，与宿主应用解析为同一份运行时实例，同时在构建配置中将运行时子路径标记为外部依赖，避免打包内联复制。包依赖与导出约束见[项目约定](../reference/project-conventions.md)与[服务端扩展](../plugins/extensions/server.md)。

## ServiceProvider 与 ServiceProviderRegistry 生命周期模型

`ServiceProvider<TApplication>` 将服务绑定与资源生命周期收拢到一处，由 `ServiceProviderRegistry` 按全局阶段屏障统一调度。

### 注册约束与阶段屏障

`ServiceProvider` 要求子类声明唯一标识 `readonly name: string`，并提供同步的 `register()` 以及异步的 `boot()`、`start()`、`ready()`、`shutdown()` 五个钩子（基类默认为空实现）。

`ServiceProviderRegistry` 维护以下不变式与阶段流转：

- **仅允许在注册前添加**：`add(provider)` 只能在注册表处于 `new` 阶段（即调用 `registerAll()` 之前）执行；启动开始后无法动态追加 Provider。
- **名称全局唯一**：重复添加相同 `provider.name` 会立即抛出 `Service provider "<name>" is already registered.`。
- **全员阶段屏障**：调度顺序为 `registerAll()` → `bootAll(options?)` → `startAll()` → `readyAll()` → 逆序 `shutdown()`。每一阶段都会等所有 Provider 全部完成后，再进入下一阶段，而不是单个 Provider 一次性跑完五个钩子。
- **可选优先启动钩子**：`bootAll({ first, afterFirst })` 支持先启动指定名称的 Provider 并运行 `afterFirst` 回调，再对其余处于 `registered` 状态的 Provider 执行 `boot()`。服务端 `Application` 借助该机制先启动 `@nocobase/app-server/database`，再依次挂载配置存储和注册语言包，最后启动其余业务 Provider，详见[启动生命周期](startup-lifecycle.md)。

### 各钩子职责与 resolveIfCreated() 安全清理

| 钩子 | 同步或异步 | 推荐工作 |
| --- | --- | --- |
| `register()` | 同步 | 使用 `instance()` 或 `singleton()` 绑定服务；不执行网络请求、数据库访问或可写配置读取 |
| `boot()` | 异步 | 解析所需依赖、读取已就绪配置、完成连接检查或注册事件与队列处理器 |
| `start()` | 异步 | 启动自己拥有的订阅、定时器、消费者或后台工作循环 |
| `ready()` | 异步 | 所有 Provider 均已启动后的应用内部就绪收尾 |
| `shutdown()` | 异步 | 按逆序停止并等待自己拥有的资源释放 |

在 `shutdown()` 中务必使用 `resolveIfCreated()` 检查已创建的延迟单例，防止应用在启动早期失败回滚时反而为了关闭而首次实例化服务：

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';

interface MetricsFlusher {
  start(): Promise<void>;
  close(): Promise<void>;
}

export const metricsFlusherToken =
  createServiceToken<MetricsFlusher>('app.metrics-flusher');

export class MetricsProvider extends ServiceProvider<Application> {
  public readonly name = 'app.metrics';

  public override register(): void {
    this.app.container.singleton(metricsFlusherToken, () => createFlusher());
  }

  public override async start(): Promise<void> {
    await this.app.container.resolve(metricsFlusherToken).start();
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolveIfCreated(metricsFlusherToken)?.close();
  }
}
```

若 Provider 只绑定纯计算服务而不持有外部资源，无需定义空的 `boot()`、`start()` 或 `shutdown()` 方法；同时切勿在 `shutdown()` 中关闭从容器解析来的共享框架服务（如 `DatabaseManager` 或日志服务）。

## 客户端与服务端容器集成模式

虽然两端共享同一套容器实现，但浏览器 React 渲染模型与 Node.js 并发请求模型对容器集成提出了各自明确的边界要求。

### 客户端容器、useService() 与 React Provider 边界

在客户端，`@nocobase/app-client` 通过 `useService(token)` 从当前 `ClientApplication.services` 同步解析服务：

```ts
export function useService<T>(token: ServiceToken<T>): T {
  return useClientApplication().services.resolve(token);
}
```

`useService()` 仅返回服务引用，**不会**监听服务内部字段变更，也不会触发 React 重渲染。当服务持有需要驱动界面的可变状态时，应通过 `useSyncExternalStore` 将订阅接口桥接到组件：

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { useService } from '@nocobase/app-client';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';
import { useSyncExternalStore } from 'react';

export class CompactPreferenceService {
  private compact = false;
  private readonly listeners = new Set<() => void>();

  public getSnapshot = (): boolean => this.compact;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public setCompact(value: boolean): void {
    if (value === this.compact) return;
    this.compact = value;
    for (const listener of this.listeners) listener();
  }
}

export const compactPreferenceToken =
  createServiceToken<CompactPreferenceService>('orders.compact-preference');

export class CompactPreferenceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'orders.compact-preference';

  public override register(): void {
    this.app.container.singleton(
      compactPreferenceToken,
      () => new CompactPreferenceService(),
    );
  }
}

export function useCompactPreference() {
  const service = useService(compactPreferenceToken);
  const compact = useSyncExternalStore(service.subscribe, service.getSnapshot);
  return { compact, setCompact: (next: boolean) => service.setCompact(next) };
}
```

使用 `useSyncExternalStore` 时需保证状态未变化时 `getSnapshot()` 返回稳定引用，避免每次渲染构造新对象造成死循环。

还需清晰区分客户端两类概念：

- **ServiceProvider**：向 `ClientApplication.container` 注册跨页面应用级服务，负责连接建立与 `shutdown()` 释放，运行在 React 渲染树之外。
- **React Provider**：接收 `children` 的 React 组件，挂载在 `AppClientProviders` 内部，为组件树提供上下文（如主题、表单或局部交互状态）。React Provider 的排序与组装见[插件装配机制](plugin-assembly.md)与[客户端扩展](../plugins/extensions/client.md)，应用侧客户端服务接入见[客户端服务与容器](../app/client/services-and-container.md)。

### 服务端容器、请求状态隔离与多入口复用

服务端业务类应通过构造函数接收底层依赖（如 `DatabaseManager`），由 `ServiceProvider` 在 `register()` 中从容器解析框架 Token 完成注入，避免业务类直接耦合整个 `Application` 或具体 HTTP 框架：

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  databaseManagerToken,
  type DatabaseManager,
  type RepositoryPolicy,
} from '@nocobase/db';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';

export class OrdersService {
  public constructor(private readonly database: DatabaseManager) {}

  public async list(policy: RepositoryPolicy) {
    return this.database.repository('orders').withPolicy(policy).findMany({
      select: (s) => s.fields('id', 'title'),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
  }
}

export const ordersServiceToken =
  createServiceToken<OrdersService>('app.orders-service');

export class OrdersServiceProvider extends ServiceProvider<Application> {
  public readonly name = 'app.orders';

  public override register(): void {
    this.app.container.singleton(
      ordersServiceToken,
      (resolver) => new OrdersService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

在服务端使用单例容器时，必须严守两条隔离边界：

- **严禁在单例字段中存放请求期状态**：容器单例存活于整个进程周期并被并发请求共享。绝不能把当前登录用户、活跃事务连接、`RepositoryPolicy` 或单次请求的 `AbortSignal` 写入服务实例字段，这些值必须作为方法参数显式传入，避免并发请求互相污染。事务连接与策略用法见 [Repository 与数据访问](../app/database/repositories.md)。
- **多入口显式传递执行主体**：同一容器服务同时支撑 HTTP 路由、CLI 命令与后台任务。CLI 与后台任务没有浏览器请求身份，调用业务服务时应由入口显式构造系统执行主体与允许的数据策略，而不能假设复用服务即自动拥有管理员权限。应用侧服务端服务接入见[服务端服务与容器](../app/server/services-and-container.md)。

## 容器测试与替身替换

由于 `ServiceContainer` 拒绝重复绑定同一 Token，测试替身应在容器或测试应用**组装阶段**注入，而不是试图在应用启动后篡改已注册的绑定。推荐按测试粒度分为三个层次：

1. **纯单元测试**（绕过容器）：直接 `new OrdersService(fakeDatabase)` 传入构造函数替身，零容器与生命周期开销，适合验证核心业务规则。
2. **隔离容器与 Provider 测试**：新建独立的 `new ServiceContainer()`，先用 `container.instance(depToken, fakeDep)` 注入依赖替身，再执行 `provider.register()`，验证延迟创建、单例复用与 `shutdown()` 清理逻辑：

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { databaseManagerToken, type DatabaseManager } from '@nocobase/db';
import { describe, expect, it, vi } from 'vitest';
import { OrdersServiceProvider, ordersServiceToken } from './orders-provider.js';

describe('OrdersServiceProvider', () => {
  it('binds a lazy singleton backed by the injected database', () => {
    const container = new ServiceContainer();
    const fakeDatabase = { repository: vi.fn() } as unknown as DatabaseManager;
    container.instance(databaseManagerToken, fakeDatabase);

    new OrdersServiceProvider({ container } as never).register();

    expect(container.resolveIfCreated(ordersServiceToken)).toBeUndefined();
    const first = container.resolve(ordersServiceToken);
    const second = container.resolve(ordersServiceToken);
    expect(second).toBe(first);
  });
});
```

3. **端到端装配集成测试**：通过测试应用组装工具（如服务端完整测试容器或客户端 `renderWithApp()` 与进程内 `fetch` 注入）验证真实插件注册、Token 公开导出与依赖解析链路，避免只测独立容器而漏掉打包副本或注册遗漏问题。

完整测试工具与断言方式见[测试与验证](../plugins/delivery/testing.md)，内置框架 Token 列表见[服务 Token 参考](../reference/service-tokens.md)，应用侧两端实践见[服务端服务与容器](../app/server/services-and-container.md)与[客户端服务与容器](../app/client/services-and-container.md)。

## 相关文档

- 三端启动顺序、失败回滚与优雅关闭：[启动生命周期](startup-lifecycle.md)
- 插件三端贡献装配与 React Provider 排序：[插件装配机制](plugin-assembly.md)
- 框架内置服务 Token 索引：[服务 Token 参考](../reference/service-tokens.md)
- 应用侧服务端服务注册实践：[服务端服务与容器](../app/server/services-and-container.md)
- 应用侧客户端服务注册实践：[客户端服务与容器](../app/client/services-and-container.md)
- 插件服务端服务与 Token 导出：[服务端扩展](../plugins/extensions/server.md)
- 插件客户端服务与 React Provider：[客户端扩展](../plugins/extensions/client.md)
- 服务端与客户端集成测试方法：[测试与验证](../plugins/delivery/testing.md)
