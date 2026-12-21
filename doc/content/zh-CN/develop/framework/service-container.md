---
title: 服务容器、Token 与依赖注入
metaDescription: 掌握 @nocobase/service-provider 服务容器、Token 契约、前后端服务接入，以及 ServiceProvider 的注册与生命周期管理。
---

服务容器将服务的使用者与创建方式分开。调用方依赖接口和 Token，应用在组装时决定使用哪个实现。`@nocobase/service-provider` 为应用和插件提供同一套容器、Token 与 `ServiceProvider` 生命周期机制。浏览器和服务端各自拥有容器和实例；共享契约不表示跨网络共享内存对象。

业务行为写在 Service，注册和资源生命周期写在 Provider。只有一个调用方的纯函数通常不需要容器；当多个入口共享能力、需要替换实现或管理启动与清理资源时，再使用 `ServiceProvider`。

## ServiceContainer API

### 注册与解析

```ts
import { ServiceContainer, createServiceToken } from '@nocobase/service-provider';

interface Titles { normalize(value: string): string }
const titlesToken = createServiceToken<Titles>('example.titles');
const container = new ServiceContainer();
container.singleton(titlesToken, () => ({ normalize: (value) => value.trim() }));

const titles = container.resolve(titlesToken);
console.log(titles.normalize('  Order  ')); // Order
```

这是可独立运行的容器示例。应用代码应使用已有 `app.container`，不要为每个页面、请求或插件新建全局容器。

| 方法 | 行为 |
| --- | --- |
| `instance(token, value)` | 注册已经创建的值 |
| `singleton(token, factory)` | 第一次解析时同步创建，之后返回同一实例 |
| `resolve(token)` | 解析服务；缺失或循环依赖时报错 |
| `has(token)` | 检查是否绑定，不触发创建 |
| `resolveIfCreated(token)` | 只返回已创建值，未创建时为 `undefined` |

### 依赖如何传入

`singleton` 工厂接收 resolver，可以解析其他已注册服务，再通过构造函数传入业务实现。业务类因此可以在测试中直接接收替身，无需知道应用对象。

工厂是同步的。数据库连接、SDK 登录或其他异步准备放在 `ServiceProvider` 的生命周期中，避免把 Promise 错当成服务实例。

### 作用域和失败

这里的单例属于一个容器，不是跨进程或跨浏览器单例。容器不自动创建请求作用域；用户身份、事务和取消信号作为方法参数传递。

同一个 Token 重复绑定会报错；循环依赖也会被检测。工厂失败后该绑定保留失败状态，不应将首次解析当成自动重试循环。需要可恢复连接时，由服务实现明确的恢复策略。

## 服务契约与 Token

服务契约描述调用方能够做什么；Token 用来在容器中找到实现。将接口与 Token 放在公开模块，可以让应用、插件和测试使用同一约定，而无需引用内部类。

### 定义稳定的入口

```ts
import { createServiceToken } from '@nocobase/service-provider';

export interface TitleService {
  normalize(value: string): string;
}

export const titleServiceToken =
  createServiceToken<TitleService>('@example/orders/title-service');
```

实现类可以变化，消费方继续依赖 `TitleService`。跨插件使用时，从提供方的公开 `client` 或 `server` 入口重新导出接口与 Token，并在消费者依赖中声明该包。

### 对象身份与打包边界

`createServiceToken()` 每次都会创建新对象。即使字符串相同，两个 Token 也不是同一标识。消费方必须导入提供方导出的原始 Token，不能自行重建。

包重复安装、私有深层路径和错误的打包方式都可能让相同源码产生两份运行时模块。共享运行时依赖按公开包的 peer 范围对齐；用包管理器检查重复版本和导出边界。

### 契约设计、演进与替身

契约优先返回业务数据，明确异步结果、错误和资源归属。避免将整个 Application、Hono Context 或组件实例作为所有方法的必需参数；这些会让服务与具体宿主紧密耦合。

前后端可以共享数据类型，但服务 Token 并不会跨网络解析。浏览器服务调用服务端能力时，通过 API 客户端实现其契约。服务端私密依赖不能因为共享接口进入浏览器包。

新增必需方法或改变返回语义会影响所有消费者，应与版本和测试一起更新。容器拒绝重复绑定；测试替身应在测试组装时选择，而不是在应用启动后偷偷覆盖原绑定。

## 前后端服务接入

| 位置 | 注册方式 | 使用方式 |
| --- | --- | --- |
| 应用客户端 | 应用客户端 ServiceProvider，由运行时接入 | React 中用 `useService()`，普通服务通过构造参数取得依赖 |
| 插件客户端 | `client/plugin.ts` 的 `serviceProviders` | 从插件公开入口导入 Token，使用当前客户端容器 |
| 应用服务端 | 应用 Provider 聚合入口，由运行时接入 | 通过 `app.container.resolve()` 解析后传给业务代码 |
| 插件服务端 | `server/plugin.ts` 的 `serviceProviders` | 使用宿主容器，生命周期由应用统一调度 |

应用的 Provider 汇总通常位于 `client/service-provider.ts` 和 `server/providers/index.ts`，以项目当前运行时引用为准。文件存在不等于已经注册。具体接入见[客户端服务](../app/client/client-services.md)、[服务与 Provider](../app/server/services-and-providers.md)与[插件清单与导出](../plugins/start/manifest-and-exports.md)。

### 客户端服务与可订阅状态

客户端服务适合保存跨页面的业务协作逻辑、请求封装或共享状态。组件负责展示，服务负责可独立调用的行为；短暂的表单输入通常仍放在组件或 React Context 中。

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { useService } from '@nocobase/app-client';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { useSyncExternalStore } from 'react';

export class CompactPreference {
  private value = false;
  private listeners = new Set<() => void>();
  getSnapshot = () => this.value;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  set(value: boolean) {
    if (value === this.value) return;
    this.value = value;
    for (const listener of this.listeners) listener();
  }
}
export const compactToken = createServiceToken<CompactPreference>('orders.compact');

export class CompactServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'orders.compact';
  register() {
    this.app.container.singleton(compactToken, () => new CompactPreference());
  }
}

export function useCompact() {
  const service = useService(compactToken);
  const value = useSyncExternalStore(service.subscribe, service.getSnapshot);
  return { value, set: (next: boolean) => service.set(next) };
}
```

将 `CompactServiceProvider` 加入应用的客户端 `serviceProviders`，或插件贡献中的同名数组。组件调用 `useCompact()` 读取和更新偏好。

`useService()` 只解析服务，不会订阅变化。示例通过 `useSyncExternalStore` 把服务状态接入 React，并在卸载时移除监听。快照必须在值不变时稳定；返回新对象作为每次快照可能导致无意义的更新。

**与后端通信：** 通过 `useApiClient()`、`apiClientToken` 或构造函数参数使用已配置的 HTTP 客户端。服务收到取消信号时向请求继续传递，界面按请求状态处理加载、失败和重试。不要将浏览器缓存的权限或当前用户对象作为服务端授权依据。登录切换时，应清理与旧身份有关的状态和请求缓存。

**资源与测试：** 示例只有内存状态，不进行持久化。连接和全局监听由 Provider 生命周期建立与关闭；组件局部订阅由组件卸载清理。验证单例共享、值更新后重渲染和卸载后的监听数量。

相关主题：[HTTP 路由、中间件、Repository 路由与 API Client](http-and-repository-routes.md)、[框架概览与运行时生命周期](overview-and-runtime.md)。

### 服务端服务与请求边界

服务端服务集中处理业务规则，让 HTTP、CLI 和后台工作复用同一行为。输入校验与身份提取发生在入口，数据范围和业务约束在调用链中显式传递。

以下片段假设已有包含 `id`、`title` 的 `orders` Collection：

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrdersService {
  constructor(private readonly database: DatabaseManager) {}

  async list(policy: RepositoryPolicy) {
    return this.database.repository('orders').withPolicy(policy).findMany({
      select: (s) => s.fields('id', 'title'),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
  }
}
```

`ServiceProvider` 从 `databaseManagerToken` 解析应用数据库，将它注入 `OrdersService`，再用业务 Token 注册服务。路由从应用容器取得服务并传入授权产生的策略；不能直接信任请求中的策略对象。

**请求状态不属于单例：** 不要在服务字段中保存当前用户、当前事务或本次请求的输入，否则并发请求可能互相覆盖。将这些值放进方法参数。HTTP Context 可在路由层转换成业务需要的小型上下文，避免服务绑定某个 Web 框架。

**事务与外部效果：** 需要多步原子写入时，在服务方法中创建事务，并使用回调连接取得 Repository。事务连接不能从方法返回后继续使用。邮件、HTTP 调用和队列投递通常不随数据库回滚；将它们安排在提交后的流程，并按业务要求记录重试和幂等键。不要把“数据库已提交”与“通知已送达”合并成一个无法恢复的状态；强一致的投递需求需要明确设计持久化待投递记录及恢复过程。

**多入口复用与测试：** CLI 或任务没有浏览器请求身份，应明确系统执行者和允许的数据范围。不能因为复用同一服务就默认拥有管理员权限。对规则用单元测试，对策略、事务和并发行为用真实数据库测试。完整接入见[服务与 Provider](../app/server/services-and-providers.md)和[数据库引擎与查询语法](database-engine.md)。

## ServiceProvider 插件示例与生命周期

按运行端接入插件时，可以参考[客户端服务与国际化](../plugins/client/services-and-i18n.md)和[业务服务与权限](../plugins/server/services-and-permissions.md)；任务资源的启动和关闭见[后台任务与国际化](../plugins/server/background-jobs-and-i18n.md)。React 组件上下文另见[React Context 与 Provider](../plugins/client/context-and-providers.md)。

### 准备带 ServiceProvider 的插件

如果使用 Agent 协助组织代码，可以直接描述需求：

```text
请为公告功能整理 ServiceProvider：服务端提供可复用的文本预览服务，
客户端提供页面间共享的布局偏好服务。分别注册到各自的容器，
明确 Token 和公开入口，验证延迟创建及实例复用。
```

下面的示例插件名为 `notice-services`，命令在 App 根目录执行，文件路径相对于 `packages/app-plugin-notice-services/`：

```bash
pnpm create @nocobase/plugin@beta notice-services --with server.service-providers --with client.service-providers
```

脚手架已生成两端的 Provider、聚合文件和插件声明。保留这些连接，修改各自实现即可。

### 服务端：契约、Token、实现与注册

替换 `server/tokens.ts`：

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreview {
  readonly text: string;
  readonly length: number;
}
export interface NoticeServicesService {
  preview(text: string): NoticePreview;
}
export const noticeServicesServiceToken: ServiceToken<NoticeServicesService> =
  createServiceToken<NoticeServicesService>(
    '@nocobase/app-plugin-notice-services/service',
  );
```

替换 `server/services/notice-services.ts`：

```ts
import type { NoticePreview, NoticeServicesService } from '../tokens.js';

export class DefaultNoticeServicesService implements NoticeServicesService {
  public preview(text: string): NoticePreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

`server/providers/notice-services.ts` 使用生成的注册方式：

```ts
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { DefaultNoticeServicesService } from '../services/notice-services.js';
import { noticeServicesServiceToken } from '../tokens.js';

export interface NoticeServicesProviderApplication {
  readonly container: ServiceContainer;
}

export class NoticeServicesProvider extends ServiceProvider<NoticeServicesProviderApplication> {
  public readonly name: string = '@nocobase/app-plugin-notice-services';

  public override register(): void {
    this.app.container.singleton(
      noticeServicesServiceToken,
      () => new DefaultNoticeServicesService(),
    );
  }
}
```

`singleton` 在第一次解析时创建实例，同一个 App 容器内后续解析得到同一个实例。`instance(token, value)` 则注册已经创建好的值。工厂是同步的，异步准备放到生命周期方法里。

`server/providers/index.ts` 导出 Provider 的构造函数数组，`server/plugin.ts` 将它作为 `serviceProviders` 贡献给 App。不要在数组里写 `new NoticeServicesProvider(...)`，也不要在模块导入时启动连接或定时器。

路由或其他 Provider 可通过 `app.container.resolve(noticeServicesServiceToken)` 使用服务。如果其他插件也需要它，在 `server/index.ts` 保留默认导出并增加：

```ts
export { noticeServicesServiceToken } from './tokens.js';
export type { NoticeServicesService, NoticePreview } from './tokens.js';
```

调用方从 `@nocobase/app-plugin-notice-services/server` 导入原始 Token，不能用相同字符串重新创建一个。共享运行时 `@nocobase/service-provider` 必须作为 peer，避免安装两份产生不同的身份。

### 客户端：独立的服务和容器

新增 `client/services/preferences.ts`：

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreferences {
  isCompact(): boolean;
  setCompact(value: boolean): void;
}
export const noticePreferencesToken: ServiceToken<NoticePreferences> =
  createServiceToken<NoticePreferences>(
    '@nocobase/app-plugin-notice-services/preferences',
  );

export class DefaultNoticePreferences implements NoticePreferences {
  private compact = false;
  public isCompact(): boolean {
    return this.compact;
  }
  public setCompact(value: boolean): void {
    this.compact = value;
  }
}
```

替换 `client/providers/notice-services.ts`：

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  DefaultNoticePreferences,
  noticePreferencesToken,
} from '../services/preferences.js';

export class NoticeServicesServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-notice-services';
  public override register(): void {
    this.app.container.singleton(
      noticePreferencesToken,
      () => new DefaultNoticePreferences(),
    );
  }
}
```

保留 `client/providers/index.ts` 和 `client/plugin.ts` 中的注册。在已有 React 组件里，使用 `useService(noticePreferencesToken)`；它来自 `@nocobase/app-client`。普通函数可以接收服务作为参数，不要依赖全局容器变量。

这个偏好只在当前浏览器 App 实例内共享，刷新后恢复默认值。调用 `setCompact()` 不会自动触发 React 更新：界面状态仍需通过 state、订阅机制或 React Provider 驱动。ServiceProvider 管理服务，React Provider 管理组件树上下文，两者不是同一个概念。需要服务端持久化时，通过 API 保存，而不是认为前后端容器共享了状态。

### 生命周期职责

| 阶段 | 合适的工作 |
| --- | --- |
| `register()` | 同步注册实例或延迟工厂，不做网络和数据库操作 |
| `boot()` | 检查依赖、完成异步准备 |
| `start()` | 启动自己拥有的订阅、连接、消费者或定时器 |
| `ready()` | 所有 Provider 启动后完成内部就绪切换 |
| `shutdown()` | 停止并等待自己创建的资源释放 |

每一阶段会先完成所有 Provider，再进入下一阶段；清理按相反顺序执行。Server 的路由工厂在 `boot()` 后、`start()` 前运行，所以可以解析服务，但不能假设后台任务已经启动。`ready()` 也不表示外部 HTTP 端口已经监听。

清理需要容忍启动失败和未创建的实例。使用 `resolveIfCreated()` 检查已有实例，避免关闭时才创建它。只释放自己拥有的资源，不要销毁从 App 取得的共享数据库或日志服务。本例没有外部资源，因此不添加空生命周期方法。

### 验证服务注册

替换生成的 `tests/server/service-provider.test.ts`：

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';
import { NoticeServicesProvider } from '../../server/providers/notice-services.js';
import { noticeServicesServiceToken } from '../../server/tokens.js';

describe('notice service', () => {
  it('registers a lazy singleton and normalizes text', () => {
    const container = new ServiceContainer();
    new NoticeServicesProvider({ container }).register();
    expect(container.resolveIfCreated(noticeServicesServiceToken)).toBeUndefined();
    const service = container.resolve(noticeServicesServiceToken);
    expect(service.preview('  欢迎 👋  ')).toEqual({
      text: '欢迎 👋',
      length: 4,
    });
    expect(container.resolve(noticeServicesServiceToken)).toBe(service);
  });
});
```

```bash
pnpm --filter @nocobase/app-plugin-notice-services format
pnpm --filter @nocobase/app-plugin-notice-services check
```

```bash
pnpm nocobase plugin register @nocobase/app-plugin-notice-services --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-services --no-install
```

注册后，在 App 中实际调用服务端入口和使用客户端服务的页面，并运行 App 的 `pnpm build`。单元测试证明容器行为，无法代替两端接入验证。客户端服务测试可使用 `renderWithApp()` 注册真实 Client 插件，方法见[测试与验证](../plugins/delivery/testing-and-verification.md)。

## 接口与实现

- [Container](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/container.ts)
- [Token identity](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/service-provider/src/token.ts)
- [Client service integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/README.md)
- [React hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/src/hooks.ts)
- [Database service integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/database/index.ts)
- [Repository policies](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/db/docs/api-reference/permissions.md)
