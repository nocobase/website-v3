---
title: 业务服务、ServiceProvider 与权限声明
metaDescription: 使用 ServiceToken 与 ServiceProvider 组织 NocoBase 3 插件服务端业务服务、管理生命周期与资源归属、注册权限目录并落实默认访问与数据范围策略。
---

插件将可复用的领域逻辑放在 `server/services/`，在 `server/tokens.ts` 定义公开契约与原始 `ServiceToken`，并通过 `server/providers/` 完成依赖注入、生命周期管理和权限资源目录注册。

服务容器基础与应用层业务服务见[服务容器与 ServiceProvider](../../framework/service-container.md)、[框架总览与运行时](../../framework/overview-and-runtime.md)和[服务与 Provider](../../app/server/services-and-providers.md)；应用层授权与数据规则见[认证、权限与数据范围](../../app/server/auth-permissions-and-data-scopes.md)和[权限与数据规则](../../app/capabilities/authorization-and-data-rules.md)。

## 使用 Agent

```text
把公告文本预览整理为插件的服务端服务，返回去空白后的文本与 Unicode 码点数量。
通过原始 Token 和 ServiceProvider 注册一个惰性单例，并公开契约供接口和命令复用。
在 Provider boot 阶段注册插件的权限目录，并在受保护路由上落实操作权限与行级数据策略。
```

## 构建插件服务与 ServiceProvider

### 1. 定义契约与原始 Token

在 `@nocobase/app-plugin-announcements` 中（路径相对于插件根目录，`@nocobase/service-provider` 与 `@nocobase/app-server` 保持在 `peerDependencies`），创建 `server/tokens.ts`：

```ts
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

通过 `server/index.ts` 导出该 Token 与契约类型。消费方必须始终导入这个原始 Token 对象；用相同字符串重新调用 `createServiceToken()` 会产生不同身份，无法解析提供方的绑定。

### 2. 编写与 HTTP 解耦的领域实现

创建 `server/services/preview.ts`：

```ts
import type {
  AnnouncementPreview,
  AnnouncementPreviewService,
} from '../tokens.js';

export class DefaultAnnouncementPreviewService implements AnnouncementPreviewService {
  public preview(text: string): AnnouncementPreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

服务实现不依赖 Hono 上下文、HTTP 状态码、路由路径或重试策略，从而能被 HTTP 接口、CLI 命令和后台任务共同复用。数据库（如 `databaseManagerToken`）和其他依赖在 Provider 中解析并通过构造参数注入；单次调用的用户身份、权限策略与事务对象一律通过方法参数传入，不要保存在单例字段中。

### 3. 通过 Provider 注册并遵守服务端生命周期

创建 `server/providers/preview.ts`：

```ts
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export interface AnnouncementPreviewApplication {
  readonly container: ServiceContainer;
}

export class AnnouncementPreviewProvider extends ServiceProvider<AnnouncementPreviewApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }
}
```

在 `server/providers/index.ts` 中聚合 Provider 构造函数数组（不要在数组里实例化类），在 `server/plugin.ts` 中通过 `serviceProviders` 传入，并在 `server/index.ts` 保留默认导出的同时公开契约：

```ts
export { default } from './plugin.js';
export { announcementPreviewToken } from './tokens.js';
export type {
  AnnouncementPreview,
  AnnouncementPreviewService,
} from './tokens.js';
```

`ServiceContainer` 提供 `container.instance(token, value)`（绑定已有实例）和 `container.singleton(token, factory)`（同步惰性工厂 `(resolver) => ...`）。服务端启动顺序如下：

```text
register 全部 Provider
→ 注册语言资源
→ boot 全部 Provider
→ 创建并挂载全部路由贡献
→ start 全部 Provider
→ ready 全部 Provider
```

| 阶段 | 适合执行的工作 | 禁止执行或假设 |
| --- | --- | --- |
| `register()` | 同步绑定实例和惰性工厂 | 异步 I/O、网络请求、定时器、结构变更 |
| `boot()` | 异步内部初始化、注册权限目录、校验已注册依赖 | 假设其他 Provider 已完成 `start()` |
| `start()` | 启动工作器、监听器、连接或定时器 | 注册新的容器绑定 |
| `ready()` | 在全部 Provider 启动完成后切换内部服务就绪状态 | 假设外部 HTTP 端口已经开始监听 |
| `shutdown()` | 停止并等待本 Provider 自行创建的资源释放 | 首次解析未创建过的惰性服务或关闭宿主共享服务 |

在 `shutdown()` 中始终通过 `this.app.container.resolveIfCreated(token)` 检查再清理，避免为清理而新建实例，且绝不关闭宿主共享的 `DatabaseManager`、日志或队列服务。

### 4. 消费与验证服务契约

- **HTTP 路由**：在校验输入后调用 `app.container.resolve(announcementPreviewToken).preview(text)` 并以 `{ data }` 返回；见[路由与 HTTP 接口](routes-and-apis.md)。
- **CLI 命令**：在 `this.withApp(async ({ app }) => ...)` 中解析同一 Token（前提是 App 已注册插件的 Server 入口）；见[命令行扩展](../delivery/cli-extensions.md)。
- **兄弟插件**：在 `peerDependencies` 声明提供方插件并从其 `./server` 导出导入原始 Token；见[插件清单与公开入口](../start/manifest-and-exports.md)。

在 `tests/server/service-provider.test.ts` 中验证惰性单例与身份共享：

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it } from 'vitest';

import { announcementPreviewToken } from '../../server/index.js';
import { AnnouncementPreviewProvider } from '../../server/providers/preview.js';

it('registers one lazy service behind the public Token', () => {
  const container = new ServiceContainer();
  expect(() => container.resolve(announcementPreviewToken)).toThrow();
  new AnnouncementPreviewProvider({ container }).register();
  expect(container.resolveIfCreated(announcementPreviewToken)).toBeUndefined();
  const service = container.resolve(announcementPreviewToken);
  expect(service.preview('  欢迎 👋  ')).toEqual({ text: '欢迎 👋', length: 4 });
  expect(container.resolve(announcementPreviewToken)).toBe(service);
});
```

## 插件权限目录注册

插件应直接接入宿主应用的授权服务，而不是自建独立权限表。按以下步骤保持页面路由、角色配置界面、服务端接口、API Key 与 Agent 的权限一致。

### 1. 跨层共享权限常量

在 `shared/access.ts` 中使用 `@nocobase/authorization/core` 导出稳定的 `pageAccess(...)` 与 `actionAccess(...)` 常量：

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const DELIVERY_SETTINGS_PAGE = pageAccess('settings.delivery');
export const DELIVERY_CONFIG_READ = actionAccess('delivery.configuration', 'read');
export const DELIVERY_CONFIG_MANAGE = actionAccess('delivery.configuration', 'manage');
```

页面权限（`pageAccess`）只用于浏览器导航和 `useCan`，绝不用于服务端 API 或 API Key 校验。

### 2. 在 Provider `boot()` 中注册权限目录

在服务端 Provider 的 `boot()` 阶段解析 `authorizationToken`，通过 `authz.resources.define(...)` 一次性注册操作资源：

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export class DeliveryPermissionsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-delivery/permissions';

  public override boot(): void {
    const authz = this.app.container.resolve(authorizationToken);
    const label = (key: string) => ({
      ns: '@nocobase/app-plugin-delivery',
      key,
    });

    authz.resources.define({
      id: 'delivery.configuration',
      surface: 'settings',
      title: label('permissions.configurationTitle'),
      usedOn: ['settings.delivery'],
      actions: {
        read: {
          title: label('permissions.read'),
          defaultFor: ['settings.delivery'],
        },
        manage: {
          title: label('permissions.manage'),
          requires: ['read'],
          humanOnly: label('permissions.manageHumanOnlyReason'),
        },
      },
    });
  }
}
```

按资源形态选择合适的声明方式：

- **开关类资源**（无数据行）：省略 `collection`，定义如 `read`、`manage` 等操作（适合 `surface: 'settings'` 下的单例配置）。
- **单表资源**：声明 `collection: 'orders'`，使用标准的 `view`、`create`、`edit`、`delete` 操作（领域动词如 `approve` 可指定 `on: 'update'`）。
- **多表资源**：声明 `collections: { order: 'orders', buyer: 'buyers' }` 以及基于槽位的 `scopes`、`fields`、`relations`，并在允许按记录授权 API Key 时指定 `objectSlot: 'order'` 以消除歧义。
- **元数据字段**：为 `title`、`description` 和 `humanOnly` 原因提供多语言描述符；`usedOn`、`defaultFor` 和 `requires` 用于界面关联、默认勾选建议和依赖声明，不替代实际授权记录。

## 默认访问策略与授权执行

### 在路由中执行操作门禁与数据策略

认证完成后，在 `apiValidator()` 之前安装 `authz.guard(check)`。`authz.guard()` 仅校验调用方是否具备该操作资格，处理函数内部仍必须应用对应的数据策略：

- **开关类操作**：调用 `await ctx.require(check)`。
- **单表操作**：获取 `const policy = await ctx.policy(check)` 并传入 `db.repository('orders').withPolicy(policy)`（或事务仓储的对应方法）。
- **多表操作**：获取 `const policies = await ctx.policies(check)` 并在数据库事务中为每个槽位分别绑定策略。
- **自动生成的单表 CRUD 路由**：通过 `authz.database.authorizeRepository` 施加保护。
- **委托执行的后台任务**：通过 `authz.for(identity)` 构造受限授权上下文。

### 行级数据筛选、默认访问与规则组合

通过操作门禁后，NocoBase 按确定顺序计算可见与可操作的数据行：

1. 将**默认访问（default access）**策略、角色配置的行范围与**共享规则（sharing rules）**取**并集**（前提是已安装对应规则插件）。
2. 与**限制规则（restriction rules）**以及**作用域 API Key** 的对象白名单（`keyScope.objects(id)`）取**交集**。
3. 与当前用户相关的 `defineRecordAccess` 策略必须标记 `.personal()`。创建操作没有已有行范围，但须单独校验关联目标记录的权限。
4. 通过 `definePermissionSet` 初始化可编辑的角色权限种子，并分别调用 `.grant(pageAccess(...))` 与 `.grant(actionAccess(...), { scope })`。

### API Key、Agent、宿主扩展与审计事件

- **作用域 API Key 与 Agent**：仅在非 `humanOnly` 端点启用 `authentication.required({ scopedKeys: true })`，敏感会话操作使用 `requireSignInSession()`。Agent 的有效权限取其允许列表、调用用户和可选 Key 的交集并继承行级范围；系统设置默认不勾选，谨慎使用 `agentDefault`。
- **扩展宿主授权引擎**：通过 `authz.subjects.add` 注册经校验的主体，通过 `authz.surfaces.register` 与 `beforeAuthorize` 扩展自定义界面面，通过 `authz.permissionSets.protect` 保护内置权限集，通过 `authorizationSettingsToken` 注册自定义角色标签页与校验主体。
- **审计事件**：在关键变更接口上使用 `@nocobase/audit` 的 `describeAudit()` 声明 `action`、`target`、`resolveTargets`、可选 `captureBody` 及敏感字段/路径 `redact` 规则。审计投递在响应后异步执行，不影响业务事务。

### 验证权限声明与运行时策略

在 App 根目录运行静态授权检查（在插件工作区可传入 `--dir <plugin-directory>`），并结合插件检查与生产路由测试进行验证：

```bash
pnpm nocobase authorization check
pnpm --filter @nocobase/app-plugin-announcements check
pnpm build
```

检查中英文权限文案、种子引用和界面边界，并在真实 `createRouter()` 测试中覆盖无权限角色、行级受限用户、越权猜测 ID、受限 API Key、`humanOnly` 拒绝与 Agent 调用。系统设置权限模式见[插件配置与系统设置](../delivery/configuration-and-settings.md)。
