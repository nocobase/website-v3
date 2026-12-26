---
title: 服务与容器
metaDescription: "在 NocoBase 3 客户端中注册与解析服务容器 Token、编写 ServiceProvider、订阅共享状态、区分 app.config.get 与 app.config.public.get，并掌握五阶段启动生命周期与三层 React Providers 约束。"
---

客户端服务用于在多个页面或组件间复用业务操作、共享跨视图状态或管理应用级长生命周期资源。服务本身不依赖 React 组件树，由 `ServiceProvider` 统一注册到 `ClientApplication` 的依赖注入容器中，再通过 React Hooks 按需解析。

容器设计与应用启动模型的框架级原理，见 [依赖注入与服务容器](../../framework/dependency-injection.md) 与 [启动与生命周期](../../framework/startup-lifecycle.md)。

## 适用场景与内置服务令牌

满足以下任一条件时，应将逻辑抽离为客户端服务，而不是直接写在组件内部或零散的 React Context 中：

- 多个页面需要共享同一份状态、缓存或订阅源（例如实时消息状态、权限快照、全局 Toast 控制器）。
- 服务需要在启动阶段注入 `apiClientToken`、`realtimeClientToken` 或其他插件服务，并在启动失败回滚或测试结束时统一释放资源。
- 业务模块既希望被页面组件调用，也希望被其他插件的服务提供者在 `boot()` / `start()` 阶段消费。

应用启动时框架与默认模板会自动注册以下核心客户端令牌：

| 服务令牌 | 来源包 | 注册提供者 | 职责 |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | HTTP 与 Repository 客户端单例，默认自动携带 `Accept-Language` |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | 懒连接 WebSocket 实时客户端单例，在 `shutdown()` 中自动关闭 |
| `toasterToken` | `@nocobase/app-client` | 默认模板 `DefaultClientServiceProvider` | 全局 Toast 通知服务（`show` / `close`） |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | 认证客户端插件 | Better Auth 浏览器客户端单例 |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | 授权客户端插件 | 前端权限快照与实时失效客户端 |

## 编写与注册客户端服务

### 定义 Token 与实现 ServiceProvider

使用 `@nocobase/service-provider` 的 `createServiceToken<T>(name)` 创建唯一冻结对象令牌（同名调用两次仍会返回两个互不相等的令牌，必须从单一模块导出并复用）。

在 `ClientApplication` 中，服务提供者构造函数签名支持第二个参数 `context`（`{ packageName, source, options }`），用于读取插件配置项：

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

在默认模板的 `client/service-provider.ts`（或自定义提供者文件并在 `client/runtime.ts` 注册）中绑定到容器：

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // 始终使用 resolveIfCreated，避免在关闭阶段反向触发未初始化单例的构造
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton、instance 与容器约束

容器在客户端同样执行严格校验：

- **`singleton(token, factory)`**：惰性实例化，首次 `resolve(token)` 时执行工厂函数并缓存实例；如果工厂函数抛出异常，容器会缓存失败状态（`state: 'failed'`），后续解析同样抛出错误，同时自动检测循环依赖（如 `A -> B -> A`）。
- **`instance(token, value)`**：立即注册已有实例（默认模板中的 `toasterToken` 即以此方式注册）。
- **重复名称与令牌拒绝**：重复注册同一个 `ServiceToken` 或两个 `ServiceProvider` 声明相同的 `name` 都会在启动期直接抛错。
- **只读视图 `app.services`**：业务代码若只需解析而无需注册，优先依赖只读 `ServiceResolver`（`has`、`resolve`、`resolveIfCreated`）。

## 在组件与测试中使用服务

### 使用 useService、useClientApplication 与状态订阅

`@nocobase/app-client` 导出以下容器访问 Hooks：

- `useService(token)`：从当前 `ClientApplication` 解析服务；在 `AppClientRoot` / `AppClientProviders` 之外调用会抛错。
- `useClientApplication()`：获取当前 `ClientApplication` 实例（可访问 `app.config`、`app.runtime`、`app.services`）。
- `useApiClient()`：解析 `apiClientToken` 的快捷 Hook。
- `useToaster()`：解析 `toasterToken`；未注册或在应用外调用时会回退为写入控制台的安全空实现，不会抛错。

当多个组件需要订阅服务内部状态变化时，直接使用 React 的 `useSyncExternalStore`：

```tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

### 请求取消与 AppClientProviders 单元测试

- **组件卸载取消请求**：服务上的异步方法应接收可选 `AbortSignal`，由调用组件在 `useEffect` 清理函数或重新触发时中止旧请求。面向用户的表单写操作建议优先配合 [接口请求](api-requests.md) 中的 `useSubmission` 管理幂等键与防重复提交。
- **单元测试挂载**：浏览器入口使用 `<AppClientRoot app={app} />`（内置 `<BrowserRouter basename>`）；编写 Vitest / Testing Library 单元测试时，应在外层自行包裹 `<MemoryRouter>`，内层使用 `<AppClientProviders app={app}>` 渲染待测组件，并在 `afterEach` 中调用 `await app.shutdown()` 释放服务与订阅。

## 客户端配置与服务端公开配置

### app.config.get 与 app.config.public.get 边界

浏览器启动时从服务端注入的 `<script id="nocobase-runtime-config">` 读取两块**严格隔离**的配置空间：

| 接口 | 数据来源 | 典型字段 |
| --- | --- | --- |
| `app.config.get(path, defaultValue?)` | 客户端默认配置（`client/config/index.ts` 通过 `defineAppConfig` 与 `defaultAppConfigs` 合并）叠加服务端 `client` 配置段 | `api.baseURL`、`api.realtimeURL`、`app.title`、`app.logo`、`layout.sidebarVariant` |
| `app.config.public.get(path, defaultValue?)` | 服务端各配置段通过 `defineAppConfig({ public: [...] })` 显式公开的只读配置 | `i18n.defaultLocale`、`app.displayName`、`app.version`、`auth.emailAndPassword.enabled` |

**重要陷阱**：

1. **禁止用 `config.get()` 读取服务端公开配置**：对已在服务端通过 `public` 发布的路径调用 `app.config.get(path)`，**在开发环境下会直接抛出 Error**（提示改用 `config.public.get(...)`），在生产环境下则会返回 `undefined` 或默认值。
2. **可选公开字段先用 `has()` 判断**：在开发环境下对未发布的路径调用 `config.public.get(path)` 会输出告警；若字段可能未发布，请先通过 `app.config.public.has(path)` 检查。

### 扩展 PublicAppConfig 类型声明

当应用或插件在服务端公开了新的配置项时，可通过模块增强为 `app.config.public.get()` 补充强类型提示：

```ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    'orders.maxBatchSize'?: number;
  }
}

const maxBatch = app.config.public.has('orders.maxBatchSize')
  ? app.config.public.get('orders.maxBatchSize', 50)
  : 50;
```

## 启动生命周期与 React Providers 层级

### 五阶段启动顺序与关闭时机

客户端入口（`client/index.tsx`）按 `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)` 启动，遇到启动失败会渲染 `<AppStartupError>` 并回滚清理。

服务提供者按固定顺序注册：`CoreClientServiceProvider`（首位） -> 应用 `client/service-provider.ts` -> `client/plugins.ts` 中各插件声明的 `serviceProviders`。`app.start()` 严格执行以下阶段序：

1. `register()`（同步注册所有令牌）
2. `await boot()`（异步初始化并解析跨插件依赖）
3. 冻结 `renderConfig`（`createRenderConfig(this)`）并执行 `await runtime.validate?.(this)`
4. `await start()`（启动运行时监听，例如 `CoreClientServiceProvider` 同步文档语言）
5. `await ready()`（全部服务就绪后执行收尾动作，并将应用置为 `'started'`；此前读取 `app.renderConfig` 会抛错）

任一阶段抛错都会自动转入 `'failed'` 并逆序调用已启动提供者的 `shutdown()`（跳过 `'new'` 与已 `'shutdown'` 状态，多重错误合并为 `AggregateError`）。需注意：**正常关闭浏览器标签页不会触发 `app.shutdown()`**，`shutdown()` 主要运行于启动失败回滚、单元测试拆卸及嵌入式卸载场景。

### 三层 React Providers 与 QueryClient 位置约束

`<AppClientProviders>` 渲染的固定嵌套层级由外到内如下：

1. `<ClientApplicationContext.Provider>` 与 `<NavigationGuardProvider>`
2. 模板固定外层提供者（`AppI18nProvider`、`AppSidebarPreferenceProvider`）
3. 按层级排序的 `reactProviders`：
   - **`'root'` 层**：仅应用 `client/react-providers.ts` 可声明（如主题 `theme`）
   - **`'application'` 层**：仅应用 `client/react-providers.ts` 可声明（默认层，如 `toaster`）
   - **`'extension'` 层**：仅客户端插件可声明（如 `authentication` -> `authorization`）
4. **`<RoutesQueryClientProvider>`（最内层）**，包裹 `<AppRouter>`

配置 `client/react-providers.ts` 或插件 `reactProviders` 时必须遵守三条硬规则：

- **层级隔离**：应用代码声明 `layer: 'extension'` 或插件声明 `layer: 'root' | 'application'` 均会在启动时抛错。
- **同层拓扑排序**：`before` 与 `after` 必须使用完整包限定 ID（`<packageName>:<name>`），不可跨层引用，存在循环依赖会直接抛错。
- **QueryClient 位于最内层**：由于 `<RoutesQueryClientProvider>` 处于所有 `reactProviders` 的最内层，**任何 React Provider 内部都无法直接读取路由页面的 TanStack Query 缓存**；跨路由共享数据请通过客户端服务或路由内部组件访问。
