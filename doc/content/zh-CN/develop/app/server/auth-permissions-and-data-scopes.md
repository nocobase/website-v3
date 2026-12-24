---
title: 认证、权限与行级数据范围
metaDescription: 为 NocoBase 3 接口接入登录认证、声明业务操作与行级 Repository 策略，配置 scopedKeys、humanOnly、内置 Agent 的 runToken 与退出声明，并用 authorization check 验证。
---

Customer Access 示例中，销售可以维护自己负责的客户，并为自己的订单更换客户；只读销售只能查看。接口使用真实的认证、授权和数据库，页面沿用默认模板的 shadcn 组件与用户、角色管理。完整源码和启动步骤见[示例源码与运行](#示例源码与运行)。

## 认证、操作权限与数据范围的职责

认证确认调用者的身份，操作权限决定能否执行业务操作，数据策略决定这次操作能访问哪些记录、读写哪些字段。

| 检查 | 接入方式 | 拒绝时的结果 |
| --- | --- | --- |
| 身份认证 | `authenticationToken` 的 `auth.required()` | 未登录返回 `401` |
| 操作权限 | `authz.guard(check)` 或 `c.get('authz').authorize(...)` | 无操作权限返回 `403` |
| 记录与字段范围 | 把决策中的 `RepositoryPolicy` 绑定到 Repository | 范围外记录不可访问，未声明的字段不可读写 |

页面权限和按钮可见性帮助用户找到可用功能。接口仍需独立执行上述检查；隐藏按钮不能阻止直接请求。

## 在接口中接入认证

### 要求登录与获取当前用户

默认模板已经注册认证插件。在应用路由中解析 `authenticationToken`，将 `auth.required()` 挂载到业务路径，然后从 `c.get('auth')` 取得已验证的会话。创建客户时，使用会话的用户 ID 写入 `ownerId`，不接受客户端指定所有者。

```ts
import { authenticationToken } from '@nocobase/app-plugin-authentication';

const auth = app.container.resolve(authenticationToken);
// 在 required() 之后的请求处理器中：
const ownerId = c.get('auth')!.user.id;
```

未登录请求 `GET /api/customers` 返回 `401`；登录后还需要取得查看客户的操作权限。登录方式和会话配置属于 `server/config/auth.ts`，与业务接口分离。

查看源码：[业务路由][routes]、[认证配置][auth-config]。

### 挂载认证与授权中间件

路由工厂接收应用实例。`authz.middleware()` 在认证之后为当前请求建立授权上下文；`AuthEnv & AuthorizationEnv` 为 Hono 的上下文变量提供类型。

```ts
import { Hono } from 'hono';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';

const router = new Hono<AuthEnv & AuthorizationEnv>();
const authz = app.container.resolve(authorizationToken);
for (const path of ['/customers', '/customers/*', '/orders', '/orders/*']) {
  router.use(path, auth.required(), authz.middleware());
}
```

中间件仅覆盖本模块的路径，避免影响登录等其他入口。每个请求使用自己的授权上下文，不把用户或决策保存在模块变量中。`describeRoute()` 中的 `security` 仅用于文档声明凭证，不代替认证中间件。

查看源码：[路由及注册入口][routes]。路由类型与注册方式见[HTTP 路由与接口](routes-and-apis.md)。

## 声明业务操作

### 注册资源目录与数据库访问能力

现代 NocoBase 3 应用在 `Provider.boot()` 中通过 `authz.resources.define()` 注册业务和设置资源，并在 `shared/access.ts` 中共享来自 `@nocobase/authorization/core` 的 `pageAccess(pageId)` 与 `actionAccess(resourceId, action)` 常量：

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  collection: 'orders',
  usedOn: ['sales.orders'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'] },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

默认 `surface` 为 `'app'`，管理设置资源使用 `'settings'`，门户自有资源使用 `portalSurface(id)`。对于 `defineRepositoryApiRoutes` 暴露的标准数据接口，可通过 `authz.database.authorizeRepository({ repository, resource, actions })` 直接把仓储方法绑定到业务操作。

在 Customer Access 示例中，`defineDatabasePermission()` 声明字段级数据访问能力，`defineCompositeResource()` 将它们组合成可授权的业务操作：

```ts
import { defineDatabasePermission } from '@nocobase/app-plugin-authorization/server';
import { defineCompositeResource } from '@nocobase/authorization/core';

const customers = defineDatabasePermission((p) =>
  p.collection('accessCustomers')
    .read(['id', 'name', 'email', 'notes', 'ownerId']),
);

// 摘录自 accessResource，省略标题与其他操作。
const resource = defineCompositeResource('customerAccess', (r) =>
  r.action('editCustomer', (a) =>
    a.grant('customers', customers.update(['name', 'email', 'notes'])),
  ),
);
```

`read()` 限制返回字段，`create()` 和 `update()` 限制写入字段。`internalNote` 不在读取声明中，`ownerId` 不在更新声明中，销售既看不到内部备注，也无法通过篡改请求更换负责人。

查看源码：[完整权限声明][permissions]。以只读销售登录 Customers，只能查看列表，不显示新建和编辑入口。

![只读销售查看自己负责的客户，没有新建和编辑操作](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customers-readonly.png)

### 组合多个集合的权限

为订单更换客户时，必须同时有权修改订单和选择目标客户。`assignCustomer` 在一个操作中声明两组数据能力：

```ts
const orders = defineDatabasePermission((p) =>
  p.collection('accessOrders').read(['id', 'number', 'customerId', 'ownerId']),
);

// 在同一个 customerAccess 资源中：
.action('assignCustomer', (a) =>
  a.grant('orders', orders.update(['customerId']))
    .grant('customers', customers),
)
```

`orders` 和 `customers` 是角色配置中使用的范围键（在 `authz.resources.define()` 中对应多表 `collections` 与 `scopes` 的策略槽位）；授权结果 `conditions.database` 则以集合名 `accessOrders`、`accessCustomers` 为键。不要把二者混用，也不要拿 `viewCustomers` 的结果代替 `assignCustomer` 中的客户范围。

在 Orders 的行菜单选择 **Change customer**，候选列表调用受 `assignCustomer` 保护的 `/api/orders/customerOptions`，按该操作的客户范围分页查询。

查看源码：[权限声明][permissions]、[关联选择页面][assignment]。

### 注册业务操作与权限编辑器入口

在 Provider 的 `boot()` 中注册集合、资源和权限分组，再把 Provider 加入 `server/providers/index.ts`。`CustomerAccessProvider` 还注册业务服务和“我负责的记录”策略。

```ts
const authz = this.app.container.resolve(authorizationToken);
authz.database.collections.add({ name: 'accessCustomers', title: title('customers') });
authz.database.collections.add({ name: 'accessOrders', title: title('orders') });
const resource = authz.compositeResources.define(accessResource);
authz.ui.sections.add({
  name: 'customer-access', title: title('title'), parent: 'business',
});
authz.ui.place(resource, { section: 'customer-access' });
```

集合必须显式注册，数据库建表不等于自动参与授权。在复合工作区中，于 `client/pages/settings/permission-workspace.ts` 选入这些操作：

```ts
{
  type: 'composite',
  id: 'customerAccess',
  actions: ['viewCustomers', 'createCustomer', 'editCustomer', 'viewOrders', 'assignCustomer'],
  scopeTitles: {
    accessCustomers: { key: 'access.customers' },
    accessOrders: { key: 'access.orders' },
  },
  hiddenActionScopes: { createCustomer: ['customers'] },
}
```

`hiddenActionScopes` 仅影响编辑器展示，不改变已存储的授权。在 `client/routes.ts` 注册模板准备好的 `settingsRoutes`，管理员即可在三标签页角色编辑器（**页面访问**、**业务操作**与**系统设置**）中管理权限。

查看源码：[Provider][provider]、[权限编辑器配置][workspace]、[页面注册][client-routes]。

## 在接口中检查操作权限

### 获取授权决策与路由守卫

对于通过 `authz.resources.define()` 注册的资源，在路由的认证中间件之后、`describeRoute()` 与 `apiValidator()` 之前挂载 `authz.guard(check)`，处理器内使用 `await c.var.authz.policy(check)`（单表）、`await c.var.authz.policies(check)`（多表槽位）或 `await c.var.authz.require(check)`（无数据表开关）获取策略。

使用 `defineCompositeResource` 时，通过 `c.get('authz').authorize(...)` 获取完整决策：

```ts
const decision = await c.get('authz').authorize({
  resource: { type: 'composite', id: 'customerAccess' },
  action: 'assignCustomer',
});
const database = decision.conditions?.database;
```

`authorize()` 返回 `permit`、`deny` 或带条件的 `conditional`。带条件的允许必须落实到数据库策略；`can()` 仅用于前端可见性判断，不提供数据库策略。

### 处理拒绝与缺失的数据策略

```ts
if (
  decision.effect === 'deny' ||
  !database?.accessOrders?.read ||
  !database?.accessCustomers?.read
) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'CUSTOMER_ACCESS_DENIED',
    domain: 'customer-access',
    message: 'This operation is not allowed.',
  });
}
```

检查通过后将订单与客户策略分别传给服务，由 Repository 继续强制执行实际读写能力和范围。缺少策略时绝不回退到无策略查询。始终在输入校验之前检查操作权限，并对包括幂等重放在内的每次请求重新校验当前权限。代表用户执行的后台任务应通过 `authz.for(identity)` 解析并执行相同策略。

查看源码：[authorizeAccess()][authorize]、[业务路由][routes]。输入与错误规范见[请求校验与错误处理](validation-and-errors.md)。

## 将权限策略用于数据访问

### 行级数据范围公式与自定义范围策略

在授予某项业务操作后，最终可访问的行范围按以下规则计算：

`(默认访问 ∪ 角色范围 ∪ 共享规则) ∩ 限制规则 ∩ 密钥范围限制`

宽泛的默认访问规则无法仅靠较小的角色范围收窄。内置范围包含 `allRecords`、`recordsIOwn`、`recordsICreated` 及受支持场景下的 `customFilter`。使用 `defineRecordAccess()` 定义可复用范围，并对依赖主体身份的策略标记 `.personal()`，确保无主体 API Key 不会借此获得任何行数据：

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import { buildFilter } from '@nocobase/repository-input';

const ownedRecords = defineRecordAccess('customerAccess.owned', (r) =>
  r.title(title('owned'))
    .collections('accessCustomers', 'accessOrders')
    .personal()
    .resolver(({ principal }) =>
      principal.type === 'user'
        ? buildFilter((f) => f.string('ownerId').eq(principal.id))
        : false,
    ),
);
// 在 Provider.boot() 中注册：
authz.recordAccess.define(ownedRecords);
```

将解析出的 `RepositoryPolicy` 同时绑定到列表查询和总数统计，且共用同一筛选条件：

```ts
const repository = connection.repository('accessCustomers').withPolicy(policy);
const filter = (f) => f.string('name').includes(q, { mode: 'insensitive' });
const data = await repository.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize });
const total = await repository.count({ filter });
```

Alice 和 Bob 各自只能看到自己的客户，分页总数也不会包含他人的记录。切勿读取全量数据再到浏览器端过滤。

![销售查看自己负责的客户，列表支持搜索和分页](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customers.png)

查看源码：[列表服务][service]、[范围声明][permissions]。

### 限制创建和更新的字段

创建客户接口只接受 `name`、`email` 和 `notes`，由服务生成 ID 并从会话写入 `ownerId`：

```ts
const result = await transaction.repository('accessCustomers')
  .withPolicy(policy)
  .createOne({ values: { ...values, id: randomUUID(), ownerId } });
```

![创建客户时不提供负责人或内部备注字段](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customer-create.png)

更新操作对查找和写入同时绑定策略：

```ts
await this.get(policy, id, transaction);
const result = await transaction.repository('accessCustomers')
  .withPolicy(policy)
  .updateOne({ filter: { id }, values: { ...values } });
```

严格输入 Schema 拒绝多余的 `ownerId` 和 `internalNote`，Repository 在数据访问层再次收紧可写字段。查看源码：[创建与更新服务][service]、[客户表单][customer-form]。

![客户编辑表单只允许修改名称、邮箱和备注](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customer-edit.png)

### 检查关联记录的数据范围

更换客户服务在同一事务中同时检查订单和目标客户，再更新 `customerId`：

```ts
const orders = transaction.repository('accessOrders').withPolicy(policies.orders);
await this.getOrder(policies.orders, id, transaction);
const customer = await transaction.repository('accessCustomers')
  .withPolicy(policies.customers)
  .findOne({ filter: { id: customerId } });
if (!customer) {
  throw new ApiError({
    status: 'INVALID_ARGUMENT', reason: 'CUSTOMER_UNAVAILABLE',
    domain: 'customer-access', message: 'The selected customer is unavailable.',
  });
}
await orders.updateOne({ filter: { id }, values: { customerId } });
```

每次从事务获取 Repository 时必须重新绑定策略，事务不会继承外部 Repository 的策略。订单不存在与越界统一返回 `404`；客户不存在与不可选统一返回 `400 CUSTOMER_UNAVAILABLE`，并保持原关联不变。

查看源码：[关联服务][service]、[事务接入][routes]。多集合事务与服务复用见[服务端服务与提供者](services-and-providers.md)。

![为订单选择允许访问的客户，保存时同时检查两边的数据范围](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/order-customer.png)

## 作用域 API Key、`humanOnly` 与内置 Agent 权限

自动化凭证（作用域 API Key 与内置 Agent 运行令牌）遵循显式准入边界，防止敏感接口被非预期调用。

### 作用域 API Key 与 `humanOnly` 标记

- **显式开启作用域密钥**：仅在允许作用域 API Key 或 Agent 运行令牌调用的路由上设置 `auth.required({ scopedKeys: true })`。仅限会话或高敏感管理路由保持 `auth.required({ scopedKeys: false })` 或默认非作用域限制。
- **使用 `humanOnly` 保护人工操作**：为敏感操作（如创建账号、分配角色、修改凭证）配置多语言的 `humanOnly` 原因。带有 `humanOnly` 的操作会拒绝所有 API Key（包括“与我相同”权限的密钥）和内置 Agent，只接受实时人工登录会话。
- **按对象限权的密钥**：资源支持对象级密钥限制时，需按签发者身份过滤 `objectSources` 选择器与计数，并为多表操作配置 `objectSlot`。

### 为内置 Agent 开放只读 `runToken` 或显式退出

开发业务功能时，默认应允许内置 Agent 通过应用 CLI 只读访问业务列表和详情 `GET` 接口：

```ts
router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.middleware(),
  authz.guard(actionAccess('orders', 'view')),
  describeRoute({
    tags: ['Orders'],
    summary: 'List orders',
    operationId: 'listOrders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({ command: 'orders list', action: 'orders/view' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

配置 Agent 凭证时需遵循以下规则：

- **保留既有认证方案**：路由级 `security` 会覆盖文档默认声明，因此加入 `{ runToken: [] }` 时必须同时保留 `{ cookieAuth: [] }` 和 `{ apiKeyAuth: [] }`。
- **沿用调用者行范围与权限交集**：Agent 执行时使用发起用户的行级范围，操作权限取调用者权限、可选密钥限制与 Agent 已启用操作的交集。设置类资源默认关闭，仅对合适的业务操作启用 `agentDefault`。
- **写操作默认对 Agent 关闭**：创建、更新、删除与状态流转路由默认不加入 `{ runToken: [] }`；Agent 调用未开放接口会在凭证准入阶段直接返回 `403 CREDENTIAL_NOT_ACCEPTED`。
- **显式声明 `'x-agent-read-opt-out'`**：若某个应用自有 `GET` 接口（包括带有 `hide: true` 的隐藏 `GET` 接口）有意不对 Agent 开放，必须在其 `describeRoute()` 中填写非空的 `'x-agent-read-opt-out': '<原因>'`。`pnpm nocobase openapi check` 会逐个校验应用自有 `GET` 接口是否声明了 `runToken` 或退出原因。

## 配置角色、页面访问与安全分配

### 分配业务操作、参数化过滤与记录范围

首次初始化创建两个可编辑角色（**Sales representative** 和 **Read-only sales**），且不自动分配给普通用户。管理员在 **系统设置 → 权限管理 → 角色与权限** 中编辑业务操作与数据范围，再在 **用户管理** 中显式分配角色（通过 `PUT /api/users/:userId/roleScopes/app` 或 `UsersClient.replaceRoleScope()`）。严禁把业务权限集默认授予 `authenticated:*` 或写入平台 `member` 角色；演示账号应放在按需启用的 `sampleDataToken` 注册中。

使用 `definePermissionSet()` 初始化角色。为 `customFilter` 传递参数化过滤条件时，必须传入 `.root` 节点：

```ts
import { actionAccess, selection } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const north = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('region').eq('north')).root,
});

const regionalReader = definePermissionSet('north-reader')
  .title('Northern region reader')
  .grant(actionAccess('orders', 'view'), { scope: north })
  .build();
```

Customer Access 示例中，通过 `definePermissionSet()` 绑定复合资源的记录范围：

```ts
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { selection } from '@nocobase/authorization/core';

const role = definePermissionSet('customer-reader')
  .title(title('reader'))
  .grant(accessResource.reference().grant({
    viewCustomers: { customers: selection.recordAccess('customerAccess.owned') },
  }))
  .build();
```

Seed 仅初始化一次，重启不会覆盖管理员修改。查看源码：[角色 seed][roles]。

![角色编辑器分别配置业务操作与记录范围](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/permissions.png)

### 区分页面权限与接口权限

在 `client/routes.ts` 中为每个业务模块声明页面授权（使用 `pageAccess(...)` 或 `{ resource: { type: 'page', id }, action: 'access' }`），子路由自动继承。全员可见或公开页面使用 `'skip'`，`'unrestricted'` 仅保留给高权限诊断页。

```ts
{
  name: 'accessCustomers',
  path: '/customers',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'customerAccess.customers' }, action: 'access' },
  componentLoader: () => import('./pages/access/list.js'),
}
```

使用 `useCan()` 控制按钮显示，检查中或失败时保持隐藏或不可用：

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';

const { can } = useCan({
  resource: { type: 'composite', id: 'customerAccess' },
  action: 'createCustomer',
});
```

仅有页面权限时接口仍返回 `403`；仅有业务操作权限时用户不能打开受保护页面。查看源码：[页面注册][client-routes]、[列表按钮][list]。另见[页面、路由与导航](../client/pages-routes-and-navigation.md)。

## 静态检查与普通用户验证

### 运行 `authorization check` 与分配安全测试

修改资源声明、路由守卫或角色 Seed 后，运行内置检查和模板安全测试：

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts
```

`pnpm nocobase authorization check` 校验资源注册、路由守卫、多语言标签与策略绑定；`authorization-assignment-safety.test.ts` 在隔离数据库上启动真实应用，防止业务权限意外挂到全局 `authenticated:*` 或 `member` 默认角色上。

### 用普通账号验证范围、字段、密钥与撤销

静态检查无法替代运行时验证。使用普通账号（如 Alice 为 Sales representative，Bob 为 Read-only sales）验证以下场景：

| 操作 | 预期结果 |
| --- | --- |
| 未登录请求客户接口 | `401` |
| 无业务角色或仅有页面权限 | 客户接口返回 `403` |
| 只读销售查看列表 | 仅返回自己负责的记录及匹配总数 |
| 只读销售请求创建、修改或更换客户 | `403` |
| 销售读取或修改其他用户的客户 | 与不存在的记录同样返回 `404` |
| Agent 调用未声明 `runToken` 的写接口 | `403 CREDENTIAL_NOT_ACCEPTED` |
| API Key 或 Agent 调用 `humanOnly` 接口 | 被拒绝（`403`） |

同时确认响应不含 `internalNote`、提交 `ownerId` 或 `internalNote` 报错且原值不变、单独清空 `assignCustomer` 任一侧范围均会拦截更换操作，以及撤销权限后旧会话和幂等重试均立即失效。详见[测试与质量门禁](../engineering/testing-and-checks.md)。

## 示例源码与运行

[Customer Access 完整源码][source]包含完整权限声明、路由、权限工作区配置、角色 Seed 以及[接口测试][tests]与[浏览器测试][browser-tests]（详见 [README][readme]）。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 5c9b1dcae021f4e4ae94416e783e3e84a71a1781
cd apps/customer-access
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

管理员通过 Users 创建普通用户并分配角色后，可为指定用户注入演示数据：

```bash
pnpm nocobase app sample-customers --email alice@example.test --dry-run
pnpm nocobase app sample-customers --email alice@example.test
```

[source]: https://github.com/nocobase/docs-examples-v3/tree/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access
[routes]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/routes/customer-access.ts
[auth-config]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/config/auth.ts
[permissions]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/access/permissions.ts
[authorize]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/access/authorize.ts
[provider]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/providers/customer-access.ts
[service]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/providers/customer-access-service.ts
[workspace]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/settings/permission-workspace.ts
[client-routes]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/routes.ts
[assignment]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/assignment.tsx
[customer-form]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/customer-form.tsx
[roles]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/database/main/seeds/202610310001_customer_access_roles.ts
[list]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/list.tsx
[tests]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/tests/server/customer-access.test.ts
[browser-tests]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/tests/playwright/customer-access.test.ts
[readme]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/README.md
