---
title: 授权
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/app-plugin-authorization 配置权限与四层数据规则：资源与嵌套关联声明、单表与多表策略绑定、Repository 接口授权、API 密钥与 Agent 准入、角色与自定义主体扩展。"
---

NocoBase 3 将「能不能进入页面」和「能不能调用接口、操作哪些行和字段」拆为统一授权模型。权限判定由底层 `@nocobase/authorization` 与 `@nocobase/app-plugin-authorization` 承担，行级数据规则由默认预装的三个数据规则插件协同生效。管理员在界面配置角色与规则的说明见 [权限管理](../../../manual/foundation/roles-and-permissions.md)。

## 核心模型与配置装配

### 页面权限、操作权限与三类身份交集

授权围绕两类标识展开（来自 `@nocobase/authorization/core`）：

- **页面权限（`pageAccess('<key>')`）**：控制菜单显隐与前端路由进入（`page:<key>/access`），**绝不授予任何后端数据接口权限**。
- **操作权限（`actionAccess('<resource>', '<action>')`）**：控制服务端业务动作、可读写的数据表、允许操作的字段白名单与行级数据范围。

同一份操作声明会沿三个维度被解释：归属区域（`surface`：`app`、`settings` 或门户 `portalSurface(id)`）、是否绑定 Collection（`collection` / `collections`）以及风险分级（`risk`：`normal`、`sensitive`、`high`）。不同调用身份的最终有效权限如下：

| 身份类型 | 权限计算规则 | 关键边界 |
| --- | --- | --- |
| **自然人登录会话** | 所属全部角色权限集与四层数据规则叠加 | 持有受保护的 `root` 角色时绕过四层数据规则（仍受 `surface.beforeAuthorize` 拦截） |
| **个人作用域 API 密钥** | 本人当前权限 ∩ 密钥勾选动作与对象范围 | 仅允许调用显式开启 `auth.required({ scopedKeys: true })` 的接口 |
| **系统 API 密钥（服务账号）** | 系统密钥绑定权限集 | 仅支持 `allRecords` 或显式 `records` 对象列表范围，无「本人负责」类个人范围 |
| **应用内 Agent（`runToken`）** | 默认跟随调用方（`caller_business`）或自定义（`custom`）模式 | 在跟随调用方模式下，非 `settings` 区域的 `normal` 与 **`sensitive`** 动作均默认包含，仅排除 `surface === 'settings'`、`risk === 'high'` 与 `humanOnly`；`custom` 模式则按显式勾选与 `agentDefault` 决定 |

### 在 server/config/authorization.ts 中启用数据规则插件

三个数据规则插件（`app-plugin-authz-default-access`、`app-plugin-authz-sharing-rules`、`app-plugin-authz-restriction-rules`）在默认模板中已预装并在 `server/plugins.ts` 注册，但**仅注册插件不会自动生效**，必须在 `server/config/authorization.ts` 的 `plugins` 数组中装配：

```ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  () => ({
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

在 `shared/access.ts` 中集中定义页面与操作常量，供前后端路由、守卫和 Seed 共享：

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

重命名历史动作或升级旧版权限时，在资源定义上声明 `legacyAliases`，并配合 `defineAuthorizationMigrationV1` 迁移已保存的角色授权，避免老角色失权。

### 三档资源注册与嵌套关联写入

在服务端 Provider 的 `boot()` 中解析 `authorizationToken`（`@nocobase/app-plugin-authorization/server`），按资源复杂度选择三档声明方式：

1. **无表功能开关**：不写 `collection`/`collections`，仅声明 `actions`，适合纯命令或配置开关。
2. **单表资源（`collection`）**：所有操作作用于同一张表，可声明 `on`（`'read' | 'create' | 'update' | 'delete'`）、允许字段白名单 `fields` 与嵌套关联写入规则 `relations`：

```ts
authz.resources.define({
  id: 'orders',
  title: { key: 'authz.orders.title', ns: APP_NS },
  collection: 'orders',
  surface: 'app',
  usedOn: ['sales.orders'],
  actions: {
    view: {
      title: { key: 'authz.orders.view', ns: APP_NS },
      on: 'read',
      fields: ['id', 'orderNo', 'status', 'amount', 'customerId', 'ownerId'],
    },
    create: {
      title: { key: 'authz.orders.create', ns: APP_NS },
      on: 'create',
      fields: ['orderNo', 'amount', 'customerId'],
      relations: {
        items: { create: { fields: ['sku', 'quantity'] } },
      },
    },
    update: {
      title: { key: 'authz.orders.update', ns: APP_NS },
      on: 'update',
      fields: ['amount', 'customerId'],
    },
    approve: {
      title: { key: 'authz.orders.approve', ns: APP_NS },
      on: 'update',
      fields: ['status'],
      risk: 'sensitive',
      requires: [ORDERS_VIEW],
    },
  },
});
```

3. **多表协作资源（`collections`）**：一次业务操作同时涉及多张表（例如提交报价单时既更新 `quotes` 又创建 `orders`），使用命名 `slot` 分别声明每张表的操作和字段：

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: { key: 'authz.quotes.title', ns: APP_NS },
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  surface: 'app',
  actions: {
    submit: {
      title: { key: 'authz.quotes.submit', ns: APP_NS },
      objectSlot: 'quote',
      risk: 'sensitive',
      slots: {
        quote: { on: 'update', fields: ['status'] },
        order: { on: 'create', fields: ['quoteId', 'customerId', 'amount'] },
      },
    },
  },
});
```

### 区域、风险分级、依赖动作与命名约定

- **`requires` 会参与运行期校验**：授予动作前以及运行时授权都会强制检查前置动作（如 `approve` 要求 `ORDERS_VIEW`）；而 `usedOn` 与 `defaultFor` 仅为管理界面的分组与默认勾选提示。
- **`risk` 与 `humanOnly`**：高危管理操作标注 `risk: 'high'`（在跟随调用方的 Agent 模式下被排除，作用域 API 密钥仍可在显式勾选后使用）；仅当确实禁止任何非人工凭证（包括所有 API 密钥与 Agent）调用页面级交互动作时才声明 `humanOnly`（传多语言原因标签）。
- **`agentDefault`**：用于 `custom` 范围的 Agent 角色预设默认动作。
- **标准动作名**：优先采用 `view`、`create`、`update`、`delete`、`approve`、`export`、`manage` 等清晰动词，保持资源内与跨模块命名一致。

## 接口鉴权与 Repository 数据策略

### 路由守卫与上下文方法边界

在认证中间件之后挂载 `authz.guard(action)`，即可在参数校验前拦截无权限调用，并在 `c.var.authz` 上提供完整的授权上下文：

| 上下文方法 | 适用场景与返回值 | 必知边界 |
| --- | --- | --- |
| `c.var.authz.can(check)` | 检查是否具备某动作，返回 `boolean` | 适合判断条件分支或组装响应能力标记 |
| `c.var.authz.require(check)` | 仅用于**无表功能开关**；拒绝时抛 `403` | 对任何绑定了 `collection`/`collections` 的动作**必抛 `403`**（因结果是 `conditional` 而非无条件 `permit`） |
| `c.var.authz.policy(check)` | 单表动作（`collection`）；返回 `RepositoryPolicy` | 用于多表 `collections` 会抛 `403 SINGLE_COLLECTION_REQUIRED`；`on: 'update'`/`'delete'` 会自动把 `read` 对齐到同一行范围与**同一 `fields` 列表**；**`on: 'create'` 返回 `read: false`** |
| `c.var.authz.policies(check)` | 多表动作（`collections`）；返回按 `slot` 索引的策略字典 | 每个 slot 遵守与 `policy()` 相同的 `read` 对齐规则 |
| `authz.for(identity)` | 后台任务、CLI 或非 HTTP 场景 | **不会**自动补齐 `authenticated:*` 或调用 `subjects.resolveFor(principal)`，调用方必须显式传入 `subjects` |

### 单表与多表数据策略绑定

**单表读取或无字段收窄的更新**可直接把 `c.var.authz.policy(...)` 传给 `repository.withPolicy(policy)`：

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**字段受限更新 / 多表状态流转的必避陷阱**：当动作只允许写少数字段（如 `quote: { on: 'update', fields: ['status'] }`），`c.var.authz.policies()` 生成的 `policies.quote.read.fields` 也只有 `['status']`（且 `relations: false`）。此时如果直接用 `policies.quote` 去 `findOne({ filter: { id: quoteId } })` 或读取 `draft.customerId`，Repository 会立即抛出 **`FIELD_READ_FORBIDDEN`**。

正确做法（与官方示例一致）：**用 `write.scope` 构造仅供服务端内部流转检查的只读策略**（绝不返回给客户端），真正落库写入时仍绑定原始动作策略 `policies.quote` 与 `policies.order`；对于 `on: 'create'`（其 `read` 为 `false`），`createOne()` 若需返回创建后的记录，可合并读取权限策略或在事务内按需返回明确投影：

```ts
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
  // 1. 仅在 update 行范围内读取内部校验所需字段（绝不原样返回给调用方）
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

  // 2. 写入动作严格绑定原始策略
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. create 策略的 read 为 false，若需返回新记录可组合已授权的 read 策略或使用自定义返回值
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

若路由使用 `defineRepositoryApiRoutes()` 暴露 `POST /api/{name}/{action}`，可在认证中间件后挂载 `authz.database.authorizeRepository(...)`，把端点动作映射到单表资源动作：

```ts
router.use(
  '/orders/*',
  auth.required({ scopedKeys: true }),
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: { type: 'resource', id: 'orders' },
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
```

- `authorizeRepository()` 要求目标资源是单表（`collection`）且动作包含对应的数据库操作，未列入 `actions` 的端点统一返回 `403 AUTHORIZATION_DENIED`。
- **关于 `createOne` 的重要提醒**：`authorizeRepository()` 对每个动作直接调用 `c.var.authz.policy(...)`。由于 `on: 'create'` 产出的策略 `read: false`，而 `DefaultRepository.createOne()` 在写后回读返回字段时会校验 `read` 权限，直接把 `createOne` 绑定到纯 `create` 动作会在运行时抛出 **`403 READ_FORBIDDEN`**（且幂等重放也会触发 `403 REPLAY_FORBIDDEN`）。涉及复杂创建校验或自定义返回的创建接口，优先编写自定义 `POST /orders` 路由（见 [路由](routes.md#幂等写操作与-executeidempotentmutation)）。

### 七类后端入口的隔离边界

| 后端入口 | 鉴权与策略要求 |
| --- | --- |
| 自定义业务 API | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()`/`policies()` |
| Repository 数据 API | 认证中间件 + `authz.database.authorizeRepository(...)`（或 `principal` 驱动策略） |
| 实时通信主题（`@nocobase/realtime`） | 主题或主题族的 `authorize()` 中按订阅人身份校验，见 [实时通信](realtime.md) |
| 文件上传与私有下载 | 元数据路由与 `<accessPath>/*` 内容路由均需独立鉴权，见 [文件存储](file-storage.md) |
| 应用 CLI 命令 | 服务端本地运维工具默认受信任；若代表用户执行，显式使用 `authz.for(identity)` |
| 后台任务与定时任务 | 无 HTTP 会话；代表用户执行时显式调用 `authz.for(identity)` 并传入 `subjects` |
| Migration 与 Seed | 结构与基线初始化在受限数据库上下文中运行，不走用户授权链路 |

## 行级数据范围与四层数据规则

### 四层规则叠加与空范围语义

对绑定了 Collection 的动作，最终行级可见/可写范围由四层规则共同决定：

```text
有效范围 = (角色范围 ∪ 默认访问 ∪ 共享规则) ∩ 限制规则
```

- 持有 `root` 权限集时直接绕过四层数据规则（仍受 `surface.beforeAuthorize` 约束）。
- **`NO_RECORD_ACCESS`（`403`）与 `EMPTY_RECORD_ACCESS`（空列表 / `404`）的区别**：如果正向三层均未配置任何记录范围，授权直接抛出 `403 NO_RECORD_ACCESS`；如果已配置范围但对当前主体求值为空（例如用户不属于任何部门），则授权通过并下发 `noRowsScope`，列表返回 `[]`、`count` 返回 `0`、按 ID 查询返回 `404`（不泄露记录是否存在）。

### 内置与自定义记录范围

系统内置 `allRecords`、`ownRecords`（依赖表上的所有者字段）以及 `customFilter`（单表标量条件）。业务模块可通过 `defineRecordAccess`（`@nocobase/app-plugin-authorization/server`）注册自定义范围（如按部门或团队过滤）：

```ts
import {
  anyScope,
  condition,
  defineRecordAccess,
} from '@nocobase/app-plugin-authorization/server';

authz.database.recordAccess.add(
  defineRecordAccess('sales.myTeamOrders')
    .title({ key: 'authz.scopes.myTeamOrders', ns: APP_NS })
    .personal()
    .collections(['orders'])
    .resolve(async ({ principal }) => {
      if (principal.type !== 'user') return false;
      const deptIds = await departmentsFor(principal.id);
      return anyScope([
        condition('ownerId', '$eq', principal.id),
        ...(deptIds.length
          ? [condition('departmentId', '$in', deptIds)]
          : []),
      ]);
    }),
);
```

- 可组合 `condition(field, op, value)`、`anyScope([...])`、`idsScope(ids)` 构造过滤树。
- **标量直列限制（`assertDatabaseScope`）**：自定义记录范围与 `customFilter` 只允许引用当前 Collection 的**直接标量列**（`path.length === 1`），不支持跨关系路径查询或 JSON 运算符；HTTP 传入的 `customFilter` 额外限制最多 100 个节点、最大深度 8。
- 标记 `.personal()` 的范围表示依赖当前自然人身份，系统 API 密钥（服务账号）不可选用。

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
- **对象级限权（`objectSources.add`）**：如需在 API 密钥编辑器里按具体记录收窄范围，注册 `CredentialObjectSource`；`list({ identity, search?, ids? })` 用 `await authz.for(identity).policy(ORDERS_VIEW)` 过滤候选项，并返回最小 `{ id, label }` 数组（**无分页参数、也不返回 `total`**）。多表资源须声明 `objectSlot`，否则开启对象限权时会默认拒绝（fail-closed）。
- **权限模板（`templates.add`）**：可为常见集成场景预置只读或限定动作模板，简化管理员创建密钥步骤。

### 应用内 Agent 准入与 OpenAPI 声明

业务只读 `GET` 接口应同时使用 `auth.required({ scopedKeys: true })`、`credentialRouteSecurity` 与 `...cliRoute({ action })`，确保既通过 `pnpm nocobase openapi check`，又能在运行时准确接受 Agent `runToken`：

```ts
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: credentialRouteSecurity,
    ...cliRoute({ action: 'orders/view' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

- 凡不向 Agent 开放的应用自有 `GET` 接口（含 `hide: true`），必须在 `describeRoute()` 中声明非空的 `'x-agent-read-opt-out': '<原因>'`。
- 写接口默认不接受 `runToken`；若确需对 Agent 开放高危写操作，在资源动作上标记 `risk: 'high'` 并在 Agent 权限配置中显式勾选。

## 角色初始化与高级扩展

### 角色定义、修订号并发与受保护角色

使用 `@nocobase/authorization/permission-sets` 的 `definePermissionSet()` 在初始化 Seed 中仅当角色不存在时写入默认角色（重启不覆盖管理员的界面修改）：

```ts
import { actionAccess, pageAccess, selection } from '@nocobase/authorization/core';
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

运行时维护角色与分配的安全约定：

- **禁止放宽全员默认权限**：不要把业务权限授予 `authenticated:*`，也不要塞进默认 `member` 角色；通过用户管理或 `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)` 显式分配。
- **乐观并发修订号**：服务层 `permissionSets.update(key, fullInput, expectedRevision)` 接收完整定义，HTTP `PATCH /api/authorization/permissionSets/:key` 支持部分更新，两者均要求 `expectedRevision`，冲突返回 `409 PERMISSION_SET_CONFLICT`。
- **受保护角色与事务联动**：`root` 等关键角色受 `authz.permissionSets.protect(...)` 保护（确保至少保留一名活跃管理员）。禁用或删除账号时，在同一事务中通过 `authz.permissionSets.withTransaction(tx)` 调用 `assertSubjectRemovable(subject)` 与 `notifyAssignmentsChanged(subject)`。

### 扩展授权主体与自定义区域

- **自定义授权主体（团队 / 部门）**：在 `Provider.boot()` 调用 `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })`，返回注销函数并在 `shutdown()` 释放（`filterActive(ids, tx?)` 接受可选事务连接，成员关系变化后在同一事务内调用 `notifyAssignmentsChanged`）。
- **自定义区域（`surface`）**：独立子系统或门户在声明资源前调用 `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`。注意 `beforeAuthorize` 会统一拦截**包括 `root` 在内**的 `authorize`、`can`、`policy`、`policies` 与 `snapshot` 全链路，且禁止在回调内重入同一区域（会抛 `Circular surface check`）。

## 静态检查、权限诊断与验证

修改权限声明、路由守卫或角色 Seed 后，运行内置静态检查与安全测试：

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **静态检查**：`authorization check` 扫描页面路由、资源声明、多语言标签与守卫绑定；`openapi check` 校验 `runToken` 与 `cliRoute` 匹配。
- **开发态严格启动检查**：在 `NODE_ENV !== 'production'` 时，`AuthorizationProvider.start()` 会对已存储的无效授权和工作区放置错误直接抛错阻断启动（生产环境记录告警）。
- **权限诊断接口**：管理员可通过 `/api/authorization/inspector/*` 排查指定主体在某一动作与记录上的实际决策来源与生效规则。
- **运行时测试**：使用**普通业务账号**验证匿名返回 `401`、仅有页面权调接口返回 `403`、范围外记录与不存在记录统一返回 `404`、字段受限更新不报 `FIELD_READ_FORBIDDEN`、API 密钥与 Agent 严守范围边界，以及撤销权限后立即生效。前端权限组件见 [客户端认证与授权](../client/auth.md)，测试组织方式见 [测试](../testing.md)。
