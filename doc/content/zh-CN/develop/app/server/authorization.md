---
title: 授权
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/app-plugin-authorization 声明统一资源与动作权限、绑定单表与多表 Repository 策略、配置四层数据规则、控制 API 密钥与 Agent 准入，以及扩展角色、主体与静态检查。"
---

NocoBase 3 将「能不能进入页面」和「能不能调用接口、操作哪些行和字段」拆为统一授权模型。权限判定由底层 `@nocobase/authorization` 与 `@nocobase/app-plugin-authorization` 承担，行级数据规则由默认预装的三个数据规则插件协同生效。

> [!TIP]
> 管理员在后台界面维护角色、权限集与数据规则，见 [角色与权限](../../../manual/foundation/roles-and-permissions.md)；服务端身份识别与四档登录守卫见 [认证](authentication.md)；前端页面路由守卫与 `useCan()` 按钮显隐见 [认证与授权](../client/auth.md)。

## 核心模型与配置装配

### 页面权限、操作权限与四类调用身份

授权围绕两类标识展开（来自 `@nocobase/authorization/core`）：

- **页面权限（`pageAccess('<key>')`）**：控制菜单显隐与前端路由进入（`page:<key>/access`），**绝不授予任何后端数据接口权限**。
- **操作权限（`actionAccess('<resource>', '<action>')`）**：控制服务端业务动作、可读写的数据表、允许操作的字段白名单与行级数据范围。

同一份操作声明会沿三个维度被解释：归属区域（`surface`：`app`、`settings` 或门户 `portalSurface(id)`）、是否绑定数据表（`collection` / `collections`）以及风险分级（`risk`：`normal`、`sensitive`、`high`）。四类调用身份的最终有效权限如下：

| 身份类型 | 权限计算规则 | 关键边界 |
| --- | --- | --- |
| **自然人登录会话** | 所属全部角色权限集与四层数据规则叠加 | 持有受保护的 `root` 角色时绕过四层数据规则（仍受 `surface.beforeAuthorize` 拦截） |
| **个人作用域 API 密钥** | 本人当前权限 ∩ 密钥勾选动作与对象范围 | 仅允许调用显式开启 `auth.required({ scopedKeys: true })` 的接口 |
| **系统 API 密钥（服务账号）** | 系统密钥绑定权限集 | 仅支持 `allRecords` 或显式 `records` 对象列表范围，无「本人负责」类个人范围 |
| **应用内 Agent（`runToken`）** | 默认跟随调用方（`caller_business`）或自定义（`custom`）模式 | 在跟随调用方模式下，非 `settings` 区域的 `normal` 与 **`sensitive`** 动作均默认包含，仅排除 `surface === 'settings'`、`risk === 'high'` 与 `humanOnly`；`custom` 模式则按显式勾选与 `agentDefault` 决定 |

### 在 server/config/authorization.ts 中启用数据规则插件

三个数据规则插件（`app-plugin-authz-default-access`、`app-plugin-authz-sharing-rules`、`app-plugin-authz-restriction-rules`）在默认模板中已预装并在 `server/plugins.ts` 注册，但**仅注册插件不会自动生效**，必须在 `server/config/authorization.ts` 的 `plugins` 数组中装配：

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` 指定受保护的超级管理员权限集（不可设为 `'member'`）。
- 当 `defaultSet` 为 `'member'` 时，系统不会将其作为全局隐式回退，而是通过 `auth.addUserInitializer` 为每位新建自然人用户自动分配 `member` 角色（跳过 `user.kind === 'service'` 的服务账号）。

## 声明资源、操作与关联规则

### 共享权限标识与旧权限迁移

推荐在应用中新建无副作用的共享模块（如 `shared/access.ts`），集中导出页面与操作常量，供前后端路由、守卫和 Seed 共用：

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

重命名历史动作或升级旧版权限时，在资源定义上声明 `legacyAliases`，并配合 `@nocobase/app-plugin-authorization/server` 导出的 `defineAuthorizationMigrationV1` 迁移已保存的角色授权，避免老角色失权。

### 三档资源声明方式

在服务端 Provider 的 `boot()` 中解析 `authorizationToken`（`@nocobase/app-plugin-authorization/server`），通过 `authz.resources.define(...)` 按数据绑定复杂度选择三档声明方式：

| 声明方式 | 绑定写法 | 适用场景与边界 |
| --- | --- | --- |
| **无表功能开关** | 省略 `collection` 与 `collections`，仅声明 `actions` | 纯命令、重建索引或全局配置开关 |
| **单表快捷绑定** | 顶层写 `collection: '<表名>'`，动作按名称自动映射或用 `on` 覆盖 | 简单单表资源；默认全字段（`fields: '*'`）且不开放嵌套关联写入（`relations: false`），**不可**在动作上直接写 `fields`、`relations` 或 `scopes` |
| **命名槽位与精细控制** | 顶层写 `collections: { <slot>: '<表名>' }`，动作写 `scopes: [...]` 数组 | 多表协作操作，**或单表但需要显式 `fields` 白名单与 `relations` 嵌套写入**；不可与 `collection` 混用 |

**单表快捷绑定示例**（`view` / `read` 自动映射为 `read`，`create` / `delete` 映射到同名操作，其他领域动词默认映射为 `update`，也可通过 `on` 显式指定）：

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // 同资源内的动作名字符串，不可传 AccessCheck 对象
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**命名槽位与精细字段 / 关联写入示例**（一次操作涉及多张表，或需要限制可写字段与嵌套关联时，使用 `collections` + 顶层 `objectSlot` + 动作级 `scopes` 数组）：

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // 顶层声明，供 API 密钥按记录限权时定位主记录槽位
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

在 `scopes` 中开放 `relations` 嵌套写入时，只放行必需操作（例如 `create` 或 `connect: { through: { fields: ['note'] } }`），并避免在 `fields` 中同时暴露可绕过关联校验的原始外键字段。

### 区域、风险分级、依赖动作与命名约定

- **`requires` 参与运行期校验**：`requires` 填写同一资源下的动作名字符串数组（如 `['view']`，不可形成环），授予动作前与运行时鉴权都会强制校验前置动作；`usedOn` 与 `defaultFor` 仅为管理界面的分组和默认勾选提示，不授予任何权限。
- **`risk` 与 `humanOnly`**：敏感或高危操作标记 `risk: 'sensitive'` 或 `risk: 'high'`（两者均不会被「全选」或模板默认勾选，`risk: 'high'` 还会要求确认并在跟随调用方的 Agent 模式下被排除）；`humanOnly` 仅用于页面访问（`page:*`），任何 API 密钥或 Agent 均不会持有。
- **`agentDefault` 与动作命名**：`agentDefault` 用于自定义模式 Agent 的默认建议动作；动作名优先采用 `view`、`create`、`update`、`delete`、`approve`、`export`、`manage` 等清晰动词，保持跨模块一致。

## 接口鉴权与 Repository 数据策略

### 路由守卫与上下文方法边界

在认证中间件之后挂载 `authz.guard(action)`（传数组为 OR，需要 AND 时依次挂载多个守卫），即可在参数校验前拦截无权限调用，并在 `c.var.authz` 上提供完整授权上下文（未挂载 `guard` 的接口须先挂载 `authz.middleware()`）：

| 上下文方法 | 适用场景与返回值 | 必知边界 |
| --- | --- | --- |
| `c.var.authz.can(check)` | 检查是否具备某动作，返回 `boolean` | 适合判断条件分支或组装响应能力标记，不能替代行级数据校验 |
| `c.var.authz.require(check)` | 仅用于**无表功能开关**；拒绝时抛 `403` | 对任何绑定了 `collection` / `collections` 的动作**必抛 `403`**（因结果是 `conditional` 而非无条件 `permit`） |
| `c.var.authz.policy(check)` | 单表动作（`collection`）；返回 `RepositoryPolicy` | 用于多表 `collections` 会抛 `403 SINGLE_COLLECTION_REQUIRED`；`on: 'update'` / `'delete'` 会自动把 `read` 对齐到同一行范围与**同一 `fields` 列表**；**`on: 'create'` 返回 `read: false`** |
| `c.var.authz.policies(check)` | 多表或命名槽位动作（`collections`）；返回按 `slot` 索引的策略字典 | 每个 slot 遵守与 `policy()` 相同的 `read` 对齐规则 |
| `c.var.authz.snapshot()` | 返回当前调用方的权限快照 | 供前端渲染菜单与按钮使用，切勿当作后端行级策略执行 |
| `authz.for(identity)` | 后台任务、CLI 或非 HTTP 场景 | **不会**自动补齐 `authenticated:*` 或调用 `subjects.resolveFor(principal)`，调用方必须显式传入 `subjects` |

### 单表与多表数据策略绑定

**单表读取或无字段收窄的更新**可直接把 `c.var.authz.policy(...)` 传给 `repository.withPolicy(policy)`：

```ts
// 在挂载了 auth.required(...) 与 authz.guard(ORDERS_VIEW) 的 Hono 处理函数中
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**字段受限更新 / 多表状态流转的必避陷阱**：当某个槽位只允许写少数字段（如 `{ slot: 'quote', on: 'update', fields: ['status'] }`），`c.var.authz.policies()` 生成的 `policies.quote.read.fields` 也只有 `['status']`（且 `relations: false`）。如果直接用 `policies.quote` 去读取 `draft.customerId` 或 `draft.amount`，Repository 会立即抛出 **`FIELD_READ_FORBIDDEN`**。

正确做法是：**用 `write.scope` 构造仅供服务端内部流转校验的只读策略**（绝不原样返回给客户端），真正落库写入时仍严格绑定原始动作策略 `policies.quote` 与 `policies.order`；对于 `on: 'create'`（其 `read` 为 `false`），若 `createOne()` 需要回读创建的记录，可显式组合授权字段投影：

```ts
// 在挂载了 auth.required({ scopedKeys: true }) 与 authz.guard(QUOTES_SUBMIT) 的处理函数中
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: 'Quote submission is not allowed.',
  });
}

await database.transaction(async (tx) => {
  // 1. 仅在 update 行范围内读取内部流转校验所需字段（绝不原样返回给调用方）
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: 'Quote is missing, out of scope, or not in draft state.',
    });
  }

  // 2. 写入动作严格绑定原始策略，并在过滤条件中再次校验预期状态
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. create 策略默认 read: false，如需返回新记录须显式组合受控 read 投影
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### 通用 Repository 接口授权

若路由使用 `defineRepositoryApiRoutes()` 暴露 `POST /api/{name}/{action}`，应在独立子路由器上先挂认证中间件，再挂载 `authz.database.authorizeRepository(...)`，最后挂载生成的 Repository 路由：

```ts
// 在 defineApiRoutes<Application>(async (app) => { ... }) 中
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // 等价于 { type: 'resource', id: 'orders' }
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` 要求目标资源是单表（`collection`）且动作包含对应的数据库操作，未列入 `actions` 的端点统一返回 `403 AUTHORIZATION_DENIED`。
- **关于 `createOne` 的重要提醒**：`authorizeRepository()` 对每个动作直接调用 `c.var.authz.policy(...)`。由于 `on: 'create'` 产出的策略为 `read: false`，而 `DefaultRepository.createOne()` 在写后回读返回字段时会校验 `read` 权限，直接把 `createOne` 绑定到纯 `create` 动作会在运行时抛出 **`403 READ_FORBIDDEN`**（且幂等重放也会触发 `403 REPLAY_FORBIDDEN`）。涉及复杂创建校验或自定义返回的创建接口，优先编写自定义 `POST /orders` 路由（见 [路由](routes.md#幂等写操作与-executeidempotentmutation)）。

### 七类后端入口的隔离边界

| 后端入口 | 鉴权与策略要求 |
| --- | --- |
| 自定义业务 API | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| Repository 数据 API | 认证中间件 + `authz.database.authorizeRepository(...)`（仅暴露业务表，严禁暴露系统表） |
| 实时通信主题（`@nocobase/realtime`） | 在主题或主题族的 `authorize()` 中按订阅人身份校验，见 [实时通信](realtime.md) |
| 文件上传与私有下载 | 元数据路由与 `<accessPath>/*` 内容路由均需独立鉴权，见 [文件存储](file-storage.md) |
| 应用 CLI 命令 | 服务端本地运维工具默认受信任；若代表用户执行，显式使用 `authz.for(identity)` |
| 后台任务与定时任务 | 无 HTTP 会话；代表用户执行时显式调用 `authz.for(identity)` 并传入 `subjects` |
| Migration 与 Seed | 结构与基线初始化在受限数据库上下文中运行，不走用户授权链路 |

## 行级数据范围与四层数据规则

### 四层规则叠加与空范围语义

对绑定了数据表的动作，每个作用域分支的最终行级可见与可写范围按以下规则计算：

**有效范围 =（角色范围 ∪ 默认访问 ∪ 共享规则）∩ 限制规则 ∩ 适用密钥对象范围**

- 持有 `root` 权限集时直接绕过四层数据规则（仍受 `surface.beforeAuthorize` 约束）。
- **`NO_RECORD_ACCESS`（`403`）与空求值范围（空列表 / `404`）的区别**：如果正向三层均未配置任何记录范围，授权直接抛出 `403 NO_RECORD_ACCESS`；如果已配置范围但对当前主体求值为空（例如用户不属于任何部门），则授权通过并下发 `noRowsScope`，列表返回 `[]`、`count` 返回 `0`、按 ID 查询返回 `404`（不泄露记录是否存在）。

### 内置与自定义记录范围

系统内置 4 种记录范围：**`allRecords`**、**`recordsIOwn`**（基于 `ownerId`）、**`recordsICreated`**（基于 `createdById`）与 **`customFilter`**（单表标量条件）。业务模块可在 Provider 的 `boot()` 中结合 `@nocobase/authorization/core` 的 `defineRecordAccess` 与 `@nocobase/app-plugin-authorization/server` 的条件构造器注册自定义范围：

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- 注册后，若资源显式列出了 `recordAccess` 白名单，须把 `'sales.myTeamOrders'` 一并加入该资源的 `recordAccess` 数组。
- 可组合 `condition(field, op, value)`、`anyScope([...])`、`idsScope(ids)` 构造过滤树。
- **标量直列限制（`assertDatabaseScope`）**：自定义记录范围与 `customFilter` 只允许引用当前 Collection 的**直接标量列**（`path.length === 1`），不支持跨关系路径查询或 JSON 运算符；HTTP 传入的 `customFilter` 额外限制最多 100 个节点、最大深度 8。
- 标记 `.personal()` 的范围表示依赖自然人身份，系统 API 密钥（服务账号）不会从中获得任何行权限。

### 默认访问、共享规则与限制规则

三个在 `server/config/authorization.ts` 中装配的数据规则插件各有严格不变式，且每条规则既可针对 `{ type: 'resource', id }`（配合 `scopeKey` 精确到单个动作分支），也可针对 `{ type: 'database.collection', id }`（不传 `scopeKey`，覆盖该表全部动作分支）：

| 插件 | 叠加方式 | 关键不变式 |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | 正向并集（`expand`） | 不按主体区分（`bySubject: false`）、允许 `allRecords`；**每个目标最多 1 条规则**（重复创建返回 `409 DEFAULT_ACCESS_CONFLICT`） |
| `@nocobase/app-plugin-authz-sharing-rules` | 正向并集（`expand`） | 按主体生效（`bySubject: true`）、**禁止 `allRecords`**（`allowAll: false`）；HTTP 创建要求至少 1 个主体并经 `SubjectType.filterShareable` 校验 |
| `@nocobase/app-plugin-authz-restriction-rules` | 硬性交集（`restrict`） | 按主体生效（`bySubject: true`）、允许 `allRecords`；规则表达式写的是**仍允许访问的正向白名单条件**（而非排除条件） |

## API 密钥与应用内 Agent

### 作用域密钥、对象级限权与模板

- **路由放行**：允许作用域密钥或 Agent 调用的接口必须使用 `auth.required({ scopedKeys: true })`；个人安全与偏好设置接口继续叠加 `requireSignInSession()`。
- **对象级限权（`authz.credentials.objectSources.add`）**：如需在 API 密钥编辑器里按具体记录收窄范围，按资源 ID 注册 `CredentialObjectSource`；其 `list({ identity, search?, ids? })` 用 `await authz.for(identity).policy(ORDERS_VIEW)` 过滤签发人可见的候选项，并返回最小 `{ id, title, description? }` 数组（**无分页参数，也不返回 `total`**）。多表资源须在顶层声明 `objectSlot`，否则开启对象限权时会默认拒绝（fail-closed）。
- **权限模板（`authz.credentials.templates.add`）**：可为常见集成场景预置只读或限定动作模板，简化管理员创建密钥步骤。

### 应用内 Agent 准入与 OpenAPI 声明

业务只读 `GET` 接口应同时使用 `auth.required({ scopedKeys: true })`、`authz.guard(...)`、`security: credentialRouteSecurity` 与 `...cliRoute({ action })`（完整路由示例见 [认证](authentication.md) 与 [路由](routes.md)），确保既通过 `pnpm nocobase openapi check`，又能在运行时准确接受 Agent `runToken`：

- 凡不向 Agent 开放的应用自有 `GET` 接口（含 `hide: true`），必须在 `describeRoute()` 中声明非空的 `'x-agent-read-opt-out': '<原因>'`。
- 写接口默认不接受 `runToken`；若确需对 Agent 开放高危写操作，在资源动作上标记 `risk: 'high'` 并在 Agent 权限配置中显式勾选。
- Agent 的有效权限为「当前对话人权限 ∩ 调用密钥范围（如有）∩ Agent 允许列表」，每次会话均须按当前身份重新计算行级策略，切勿跨用户缓存。

## 角色初始化与高级扩展

### 角色定义、修订号并发与受保护角色

使用 `@nocobase/authorization/permission-sets` 的 `definePermissionSet()` 在初始化 Seed 中仅当角色不存在时写入默认角色（重启不覆盖管理员的界面修改）：

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('North sales manager')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

对于拥有多个 `scopes` 槽位的资源（如 `sales.quotes` 的 `submit`），单槽位简写 `{ scope }` 无法表达多份独立范围，需传入完整授权对象 `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }`。

运行时维护角色与分配的安全约定：

- **禁止放宽全员默认权限**：不要把业务权限授予 `authenticated:*`，也不要塞进默认 `member` 角色；通过用户管理或 `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)` 显式分配。
- **乐观并发修订号**：服务层 `permissionSets.update(key, fullInput, expectedRevision)` 接收完整定义，HTTP `PATCH /api/authorization/permissionSets/:key` 支持部分字段更新（传入 `grants` 时会整份替换），两者均要求 `expectedRevision`，冲突返回 `409 PERMISSION_SET_CONFLICT`。
- **受保护角色与事务联动**：`root` 等关键角色受 `authz.permissionSets.protect(...)` 保护（确保至少保留一名活跃管理员）。禁用或删除账号时，在同一事务中通过 `authz.permissionSets.withTransaction(tx)` 调用 `assertSubjectRemovable(subject)` 与 `notifyAssignmentsChanged(subject)`。

### 扩展授权主体与自定义区域

- **自定义授权主体（团队 / 部门）**：在 Provider 的 `boot()` 调用 `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })`，并在 `shutdown()` 中调用其返回的注销函数（`filterActive(ids, tx?)` 接受可选事务连接，成员关系变化后在同一事务内调用 `notifyAssignmentsChanged`）。
- **自定义区域（`surface`）**：独立子系统或门户在声明资源前调用 `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`。注意 `beforeAuthorize` 会统一拦截**包括 `root` 在内**的 `authorize`、`can`、`policy`、`policies` 与 `snapshot` 全链路，且禁止在回调内重入同一区域（会抛 `Circular surface check`）。

## 静态检查与权限诊断

修改权限声明、路由守卫或角色 Seed 后，运行内置静态检查与默认模板自带的安全基线测试：

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **静态检查**：`authorization check` 扫描页面路由、资源声明、多语言标签与守卫绑定；`openapi check` 校验 `runToken` 与 `cliRoute` 匹配。
- **开发态严格启动检查**：在 `NODE_ENV !== 'production'` 时，`AuthorizationProvider.start()` 会对已存储的无效授权和工作区放置错误直接抛错阻断启动（生产环境记录告警）。
- **权限诊断接口**：管理员可通过 `/api/authorization/inspector/*` 排查指定主体在某一动作与记录上的实际决策来源与生效规则。

## 相关文档

- [认证](authentication.md)：四档路由认证守卫、声明式认证器、API 密钥与用户管理
- [路由](routes.md)：自定义 API、Repository 路由挂载与幂等写操作
- [认证与授权](../client/auth.md)：前端会话 Hooks、`pageAccess` / `actionAccess` 路由守卫与 `useCan()`
- [角色与权限](../../../manual/foundation/roles-and-permissions.md)：管理员在后台界面中维护角色与数据规则的操作指南
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [测试](../testing.md)：隔离测试环境与应用安全测试的组织方式
