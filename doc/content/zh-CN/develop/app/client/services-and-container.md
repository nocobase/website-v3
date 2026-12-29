---
title: 服务与容器
metaDescription: "由浅入深掌握 NocoBase 3 客户端业务服务与依赖注入：四个核心概念、4 步新增并订阅第一个客户端服务、高频内置 Token 与 Hooks、客户端注册顺序与生命周期避坑，以及非 React 复用与组件测试。"
---

把跨页面共享状态、轮询或实时订阅直接写进组件，很快会在多视图同步时变得难以维护；把对象直接挂成模块级全局变量，又拿不到运行期才装配好的 `ApiClient`、配置与插件服务，还会造成测试互相污染，在启动失败回滚或卸载时也无法按序释放资源。

不是所有前端逻辑都应该放进服务容器：

- **纯工具函数**（格式化、纯校验）直接用普通 TypeScript `export` 导入即可；
- **服务端数据读取与缓存**优先使用 TanStack Query（见 [接口请求](api-requests.md)）；
- **组件树内的界面上下文或全局包装组件**（如主题、Toast 宿主）由 `client/react-providers.ts` 负责（见 [前端组件 › 全局 React Provider](components.md#全局-react-provider)）。

当一段能力需要依赖 `apiClientToken`、`realtimeClientToken` 或其他插件服务、在多个页面间共享可变状态与业务操作，或在应用启停阶段管理长生命周期资源时，应封装为客户端服务交给 `@nocobase/service-provider` 管理——每个 `ClientApplication` 在 React 组件树之外维护独立的惰性单例容器 `ServiceContainer`，组件再通过 React Hooks 按需解析。

> [!TIP]
> 本篇聚焦客户端应用开发实战。如需深入了解容器四态状态机、Token 跨包身份分裂机理以及三端完整启动时序，见 [依赖注入容器](../../framework/dependency-injection.md) 与 [启动生命周期](../../framework/startup-lifecycle.md)。

## 四个核心概念

动手写代码前，先理清四个概念在客户端的分工：

| 概念 | 扮演的角色 | 常见写法 |
| --- | --- | --- |
| **Service（客户端服务）** | 封装跨视图操作、外部状态或长生命周期资源的普通 TypeScript 类 | `class OrderDraftService { ... }` |
| **ServiceToken（服务标识）** | 给服务贴的强类型“取件码”，按对象引用查找并保留完整类型 | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer（服务容器）** | 应用级单例“寄存柜”，统一管理实例与依赖解析（只读视图为 `app.services`） | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider（服务提供者）** | 在 React 树之外向容器注册服务，并挂接应用启停生命周期 | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

整体链路只有四步：**定义 Service 与 Token → 在 Provider 的 `register()` 中注册到容器 → 追加到 `client/service-provider.ts` 清单 → 在组件中用 `useService(token)` 调用与订阅**。

## 快速上手：新增并调用第一个客户端服务

下面用最简代码跑通一个端到端客户端服务：跨页面共享草稿订单数量，在组件挂载时拉取并在卸载时取消在途请求。

### 第 1 步：编写服务类与 Token

新建 `client/services/order-draft-service.ts`，通过构造函数接收依赖（如 `ApiClient`），并在同一模块导出对应的 `ServiceToken`：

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

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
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

### 第 2 步：编写 ServiceProvider 注册到容器

新建 `client/providers/orders.ts`，在同步方法 `register()` 中将 `OrderDraftService` 注册为惰性单例（工厂参数 `resolver` 为只读视图，可解析其他内置或业务 Token），并在 `shutdown()` 中释放自有资源：

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // 使用 resolveIfCreated，避免在关闭阶段反向触发未初始化单例的构造
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

每个 Provider 的 `name` 在应用内必须唯一，否则注册时会直接抛错。服务间互相依赖时，只需在工厂内继续调用 `resolver.resolve(otherToken)`；如果是在独立插件中编写客户端 Provider，还可以通过构造函数第二个参数 `context` 读取插件配置项（见 [客户端扩展](../../plugins/extensions/client.md)）。

### 第 3 步：加入应用 Provider 清单

将 `OrdersClientProvider` 追加到默认模板的 `client/service-provider.ts` 导出数组中（`client/runtime.ts` 会自动读取该默认导出，无需修改 `runtime.ts`）：

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... 保留模板原有的 register / boot / shutdown 实现
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> 追加自定义 Provider 时务必保留模板预置的 `DefaultClientServiceProvider`：它负责向容器注册 `toasterToken`（支撑全站 `useToaster()`）并在启动期同步 `document.title`，误删会导致全局 Toast 提示失效。

### 第 4 步：在组件中解析并订阅状态

在页面或共享组件中调用 `useService(orderDraftServiceToken)` 获取服务单例，并用 React 的 `useSyncExternalStore` 订阅状态变化：

```tsx
// client/components/draft-orders-badge.tsx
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

`useService()` 仅同步返回容器中的服务引用，本身不监听内部字段变化也不会触发重渲染；需要驱动界面更新的可变状态必须通过 `useSyncExternalStore` 桥接。

## 常用内置服务 Token 与生命周期避坑

### 高频客户端内置 Token 与访问 Hooks

在客户端 `ServiceProvider` 工厂、业务服务或组件中，高频使用以下内置 Token（完整清单见 [服务 Token 索引](../../reference/service-tokens.md)）：

| Token | 导入路径 | 用途与快捷 Hook |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | HTTP、流式响应与远程 Repository 客户端，默认自动携带 `Accept-Language`（组件内可用 `useApiClient()`） |
| `realtimeClientToken` | `@nocobase/app-client` | 懒连接 WebSocket 实时订阅客户端，关闭阶段自动断开（页面实时刷新优先使用 [实时订阅](realtime.md) Hooks） |
| `toasterToken` | `@nocobase/app-client` | 全局 Toast 提示服务（组件内用 `useToaster()`，非 React 代码用 `resolveToaster(app.services)`） |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Better Auth 浏览器认证客户端单例（组件内优先使用 `useAuthentication()`） |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | 前端权限快照与访问判定客户端（组件内优先使用 `useCan()`） |

`@nocobase/app-client` 导出以下容器访问接口：

- **`useService(token)`**：从当前 `ClientApplication` 解析服务；在 `<AppClientRoot>` / `<AppClientProviders>` 之外调用会直接抛错。
- **`useClientApplication()`**：获取当前 `ClientApplication` 实例，用于访问只读 `app.services`、`app.runtime` 或双通道配置 `app.config`（`app.config.get()` 与 `app.config.public.get()` 的隔离规则见 [客户端 › 配置](configuration.md)）。
- **`useApiClient()`**：`useService(apiClientToken)` 的快捷封装。
- **`useToaster()` 与 `resolveToaster(app.services)`**：分别面向 React 组件与非 React 服务代码；当容器未注册 `toasterToken` 或在应用树外调用时，二者都会安全降级为控制台输出，不会抛错。

### 客户端生命周期与注册顺序避坑

客户端启动时，`ClientApplication.start()` 按阶段屏障依次执行 `register()` → `boot()` → *(冻结 `renderConfig` 并执行 `runtime.validate`)* → `start()` → `ready()`，进入 `'started'` 后才移交 React 渲染 `<AppClientRoot app={app} />`（完整状态机与失败回滚机制见 [启动生命周期](../../framework/startup-lifecycle.md) 与 [依赖注入容器](../../framework/dependency-injection.md)）。业务开发重点避开四类客户端常见坑：

- **应用 Provider 排在插件之前（与服务端顺序相反）**：客户端按「框架核心 → 应用 `client/service-provider.ts` → 插件 `client/plugins.ts`」的顺序注册 Provider（模板的 `toasterToken` 因此可先于插件就绪）。虽然所有 `register()` 会统一先执行完毕、应用服务的惰性 `singleton()` 工厂可以安全解析插件 Token，但**应用 Provider 的 `boot()` 会早于插件的 `boot()` 执行**。若初始化逻辑依赖某个插件在 `boot()` 中建立的订阅或状态，应放进 `start()` / `ready()` 或延迟到首次调用。
- **`register()` 严格同步，且按 Token 对象引用查找**：只在 `register()` 中调用 `singleton()` 或 `instance()`，禁止发网络请求或做异步准备；Token 必须从单一模块导出复用（重复调用 `createServiceToken('同名')` 会生成互不相等的对象），重复注册同一 Token 或循环依赖都会直接抛错，且工厂首次抛错后会缓存失败状态。
- **关闭浏览器标签页不会触发 `shutdown()`**：`shutdown()` 仅在启动失败回滚、单元测试拆卸与嵌入式卸载时按注册逆序运行。编写 `shutdown()` 时须保持幂等、使用 `resolveIfCreated()` 避免反向构造，且只清理本 Provider 创建的资源，不要关闭借用的共享框架服务（如 `realtimeClientToken`）。
- **容器单例不会随登录态切换自动清空**：路由页面内的 TanStack Query 缓存会在账号登录、登出或切换会话时随授权上下文重建而清空，但容器中的客户端服务在整个页面生命周期内保持同一个实例。若服务缓存了与当前用户相关的私密数据或订阅状态，必须在会话变更或登出时主动重置，避免跨账号脏数据。

## 生产实践与测试

### 服务层与组件层的职责边界

把**跨视图状态与可复用操作**留在客户端服务，把**界面渲染与交互生命周期**留在组件层：

| 层级 | 负责什么 | 不负责什么 |
| --- | --- | --- |
| **组件层（页面 / 业务组件）** | 渲染界面、响应点击与表单事件、创建与中止 `AbortController`、通过 `useSubmission` 与 `useToaster` 处理防重与反馈 | 在多个页面复制相同的状态同步逻辑、在模块顶层缓存共享单例或长连接 |
| **客户端服务** | 封装跨页共享状态与操作编排、组合 `ApiClient` / `RealtimeClient` 调用、管理订阅与资源释放 | 持有单个组件的局部表单草稿、直接操作 DOM 或耦合特定页面布局 |

### 状态订阅、请求取消与非 React 场景复用

- **`useSyncExternalStore` 快照必须引用稳定**：`getSnapshot()` 在状态未变化时必须返回同一个对象引用，仅在状态更新时替换为新快照（例如 `this.snapshot = next`）。如果每次调用都返回新字面量对象（`() => ({ count: this.count })`），会直接触发 React 无限重渲染。
- **异步读取接收可选 `AbortSignal`**：读取方法应接收可选 `AbortSignal`，由调用方组件在 `useEffect` 清理函数或重新触发时取消过期请求；面向用户的表单提交建议配合 [接口请求](api-requests.md) 中的 `useSubmission` 管理幂等键与超时，避免重复提交。
- **在非 React 代码中复用容器服务与 Toast**：在另一个客户端服务或 `ServiceProvider` 生命周期钩子中，通过只读 `app.services` 或构造函数注入读取依赖；需要向用户提示执行结果时，使用 `resolveToaster(app.services)` 并配合 `errorToastOptions(error)` 保留服务端 `requestId`：

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: '刷新草稿数量失败',
    ...errorToastOptions(error),
  });
}
```

### 在单元测试与组件测试中注入服务

因为容器禁止重复绑定同一 Token，测试替身应在组装阶段注入，按粒度分为三层（完整测试体系见 [应用测试](../testing.md)）：

- **纯服务单元测试**：不启动容器，直接通过构造函数传入最小化替身（`new OrderDraftService(fakeApi)`），专注验证状态流转、取消信号与异常处理。
- **组件与容器集成测试（推荐）**：使用 `@nocobase/app-testing/client` 导出的 `renderWithApp()` 与 `answerApi()`。它会自动创建并启动测试用 `ClientApplication`，内置 `<MemoryRouter>`、`<AppClientProviders>`、`TestToaster`（可通过 `view.toasts()` 断言提示）并在测试结束时自动 `app.shutdown()`；通过 `services` 回调即可在启动期向容器注册业务服务或替身：

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **自定义运行时装配测试**：仅在需要验证完整的 `client/runtime.ts` 或自定义 `createRenderConfig` 时，再手动执行 `resolveAppRuntime()` → `createApp()` → `await app.start()`，在外层自行包裹 `<MemoryRouter>`、内层使用 `<AppClientProviders app={app}>`（浏览器入口 `<AppClientRoot>` 已内置 `<BrowserRouter>`），并在测试清理钩子中调用 `await app.shutdown()`。

## 相关文档

- 底层容器状态机、Token 身份与测试替身：[依赖注入容器](../../framework/dependency-injection.md)
- `ServiceProvider` 阶段屏障与三端启停时序：[启动生命周期](../../framework/startup-lifecycle.md)
- 框架与官方插件 Token 全量查询：[服务 Token 索引](../../reference/service-tokens.md)
- 服务端服务注册与多入口复用：[服务端 › 服务与容器](../server/services-and-container.md)
- 全局 React Context 包装与层级约束：[前端组件 › 全局 React Provider](components.md#全局-react-provider)、[插件装配机制](../../framework/plugin-assembly.md)
- 浏览器双通道配置、接口请求与前端测试：[客户端 › 配置](configuration.md)、[接口请求](api-requests.md)、[应用测试](../testing.md)
