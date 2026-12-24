---
title: 授权
metaDescription: 掌握 NocoBase 3 统一权限架构：页面权限与操作权限二维模型、authz.resources.define 三档注册、authz.guard 与 RepositoryPolicy 数据策略、四层数据规则、API 密钥与应用内 Agent 风险分级，以及静态检查与验证。
---

NocoBase 3 的权限体系由内核包 `@nocobase/authorization` 与预装插件 `@nocobase/app-plugin-authorization` 共同提供：前端用**页面权限**控制菜单与 URL 访问，服务端用**操作权限**统一控制接口、按钮与行级/字段级数据范围。身份认证与账号管理见[认证](authentication.md)。

## 核心模型与身份边界

### 页面权限与操作权限

整个平台收敛为两个基础概念，均由同构包 `@nocobase/authorization/core` 导出辅助函数构造：

- **页面权限（`pageAccess(pageId)`）**：生成 `{ resource: { type: 'page', id }, action: 'access' }`，只控制**人在浏览器中**能否看到菜单、打开页面 URL。页面权限天然为 `humanOnly`，API 密钥与应用内 Agent 永远不持有、也不校验页面权限。
- **操作权限（`actionAccess(resourceId, action)`）**：生成 `{ resource: { type: 'resource', id }, action }`，统一覆盖业务操作、系统设置管理和扩展区域操作，不再区分旧版的 `settings`、`composite` 或插件私有 `type`。

所有服务端资源通过单一事实源 `authz.resources.define(...)` 注册，用三个正交属性描述差异：

1. **归属区域（`surface`）**：默认为 `'app'`（主应用业务），系统设置使用 `'settings'`，独立容器插件可通过 `authz.surfaces.register(...)` 注册自定义区域（如多门户的 `portalSurface(portalId)`）。
2. **数据绑定（`collection` / `collections`）**：不绑定为纯布尔开关；单表绑定自动启用行级范围；多表槽位支持跨表复合策略与字段/关联细控。
3. **风险分级（`risk`）**：`'sensitive'` 与 `'high'` 标记高敏或高危操作，用于约束角色、API 密钥与 Agent 的默认勾选和二次确认行为。

### 三类身份的权限交集

底层操作目录只有一份，三类调用身份按权限交集逐层收窄：

| 身份 | 页面权限（`page`） | `risk: 'sensitive'` | `risk: 'high'` | 其余操作权限 | 行级数据范围 |
| --- | --- | --- | --- | --- | --- |
| **人（角色）** | 可配 | 可配（全选/模板不自动勾） | 可配（需确认） | 可配 | 四层数据规则 |
| **个人 API 密钥** | 不可持有 | 与我一致时继承；自定义时可按名勾选 | 与我一致时继承；自定义时按名勾选并确认 | 与持有者角色取交集 | 沿用持有者，可按记录再收窄 |
| **系统 API 密钥** | 不可持有 | 可按名勾选（不含个人相对范围） | 可按名勾选并确认 | 显式勾选集合 | 按服务身份计算，可按记录收窄 |
| **应用内 Agent** | 不可持有 | 按名勾选后可用 | 跟随用户时排除；按名授予后可用 | 当前对话人 ∩ Agent 允许集（叠加调用密钥） | 动态沿用当前对话人的行级范围 |

> [!NOTE]
> 通过 `/device` 浏览器授权登录的 CLI 拿到的是本人的用户会话，按「人」鉴权；外部工具持 API 密钥调用则按 API 密钥鉴权。

## 声明资源与业务操作

### 共享权限标识

先在无副作用的共享文件 `shared/access.ts` 中集中声明页面与操作常量，供 `client/`、`server/` 与 `database/seeds/` 共同导入，避免魔法字符串漂移：

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

权限 ID 应保持稳定，不随 URL、显示文案或组件名变化；一旦持久化到角色授权中，改名需要同步写数据迁移。

### 三档资源注册

在服务端 `ServiceProvider.boot()` 中解析 `authorizationToken`，按业务复杂度选择三档之一调用 `authz.resources.define(...)`（不要在同一资源上混用 `collection` 与 `collections` / `scopes`）：

**1. 纯布尔开关（无数据表）**：适用于系统配置、索引重建等无需行级范围的操作。

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';

const authz = this.app.container.resolve(authorizationToken);
const label = (key: string) => ({ key, ns: 'my-app' });

authz.resources.define({
  id: 'search.index',
  surface: 'settings',
  title: label('search.title'),
  usedOn: ['settings.search'],
  actions: {
    read: { title: label('search.read'), defaultFor: ['settings.search'] },
    rebuild: { title: label('search.rebuild'), requires: ['read'], risk: 'sensitive' },
  },
});
```

**2. 单表自动绑定（80% 业务场景）**：填写 `collection` 后自动注册数据库表并启用行级范围。动词默认映射为：`view`/`read` → `read`、`create` → `create`、`delete` → `delete`、`edit` 与其他领域动词 → `update`（可用 `on` 覆盖）。

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  usedOn: ['sales.orders'],
  collection: 'orders',
  recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'], agentDefault: true },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      requires: ['view'],
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

**3. 多表命名槽位（跨表或字段/关联细控）**：用 `collections` 定义槽位映射，每个动作通过 `scopes` 显式声明槽位、数据库操作、`fields` 与 `relations`，并用 `objectSlot` 指明 API 密钥按对象限权时对应的主槽位。

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('quotes.title'),
  usedOn: ['sales.quotes'],
  collections: { quote: 'quotes', project: 'projects' },
  objectSlot: 'quote',
  actions: {
    submit: {
      title: label('quotes.submit'),
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        { slot: 'project', on: 'read', fields: ['id', 'region'] },
      ],
    },
  },
});
```

### 归属区域、关联页面与风险分级

- **`surface`**：省略时为 `'app'`；系统设置填 `'settings'`；门户等扩展容器使用对应扩展区域（如 `portalSurface(id)`）。
- **`usedOn`**：将操作卡片关联到对应页面 ID，用于编辑器排布与「开了页面却没勾基础查看」的防呆提示（不会自动授权）。仅借位合卡的策略资源可写 `{ page: 'settings.apiKeys', linkPage: false }`，避免误报未开页。
- **`requires` 与 `defaultFor`**：`requires` 声明同资源内动作前置依赖（不得成环）；`defaultFor` 声明在界面勾选某页面时联动建议的默认查看动作。
- **`risk` 与 `humanOnly`**：`humanOnly` 仅保留给页面权限（`page:*`）；危险或敏感操作应使用 `risk: 'sensitive'` 或 `risk: 'high'`，避免全选和模板误勾，同时保留按名显式授权给 API 密钥或 Agent 的能力。
- **`agentDefault`**：标记为 `true` 时，应用内 Agent 默认可继承该业务动作（仅限合适且非高危的常规业务操作）。

### 标准动作命名约定

- **页面入口（`page`）**：固定为 `access`。
- **列表 / 数据表型资源**（主应用、门户及列表型系统设置，如 `users`、`authorization.roles`）：统一使用 `view`、`create`、`edit`、`delete` 及小驼峰领域动词（如 `approve`、`assignRole`、`resetPassword`）。
- **非列表配置 / 开关型系统设置**：统一使用 `read`、`manage` 及必要的独立运维动词（如 `export`、`rebuild`、`install`）。

## 接口鉴权与数据策略

### 路由守卫与上下文方法

在 Hono 路由上先挂载认证中间件，再挂载 `authz.guard(check)`，且**必须放在 `describeRoute()` 与 `apiValidator()` 之前**，确保无权请求在输入校验前直接返回 `403`。

- 传单个权限标识：`authz.guard(ORDERS_VIEW)`。
- 传数组表示 OR（满足任一即可）：`authz.guard([ORDERS_VIEW, ORDERS_APPROVE])`；需要 AND 时连续挂载多个 `authz.guard(...)`。
- 若处理器不使用 `authz.guard()`，需显式挂载 `authz.middleware()` 后再读取 `c.var.authz`。

处理器内通过 `const ctx = c.var.authz`（后台任务中通过 `authz.for(identity)`）执行鉴权：

| 方法 | 用途 |
| --- | --- |
| `ctx.can(check)` | 检查功能是否可用（布尔值），不能用来判断单条记录是否在范围内 |
| `ctx.require(check)` | 强制校验无表开关操作，未通过抛出 `AuthorizationDeniedError`（`403`） |
| `ctx.policy(check)` | 生成单表 `RepositoryPolicy`（写操作自动把 `read` 对齐到当前动作范围，并折入密钥对象限制） |
| `ctx.policies(check)` | 按槽位名返回 `{ [slot]: RepositoryPolicy }`，用于多表操作 |
| `ctx.snapshot()` | 生成前端权限快照，绝不能当作服务端行级策略执行 |

### 单表与多表数据策略绑定

授权层只产出 `RepositoryPolicy`，由业务代码将其绑定到 `db.repository()` 或事务连接 `tx.repository()`。切勿把策略缓存跨请求复用，也不要在捕获权限拒绝后回退到未绑定策略的 Repository。

单表审批示例（列表查询与 `count()` 同样须共用同一份 `withPolicy(policy)`）：

```ts
router.use('/orders', auth.required({ scopedKeys: true }));
router.use('/orders/*', auth.required({ scopedKeys: true }));

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({ /* ... */ }),
  apiValidator('json', ApproveBody),
  async (c) => {
    const policy = await c.var.authz.policy(ORDERS_APPROVE);
    const orderId = c.req.param('id');

    const record = await db.transaction(async (tx) => {
      const orders = tx.repository<OrderRow>('orders').withPolicy(policy);
      const current = await orders.findOne({ filter: { id: orderId } });
      if (!current) {
        throw new ApiError({ status: 'NOT_FOUND', reason: 'ORDER_NOT_FOUND', message: 'Order not found.' });
      }
      const { record: updated } = await orders.updateOne({
        filter: { id: orderId, status: 'pending' },
        values: { status: 'approved' },
      });
      return updated;
    });

    return c.json({ data: record });
  },
);
```

多表复合操作使用 `c.var.authz.policies(check)` 按槽位名解构，并在同一事务内分别绑定到对应表：

```ts
const { quote, project } = await c.var.authz.policies(QUOTES_SUBMIT);
await db.transaction(async (tx) => {
  const quotes = tx.repository<QuoteRow>('quotes').withPolicy(quote);
  const projects = tx.repository<ProjectRow>('projects').withPolicy(project);
  const draft = await quotes.findOne({ filter: { id: quoteId, status: 'draft' } });
  if (!draft) throw quoteNotFound();
  const parent = await projects.findOne({ filter: { id: draft.projectId } });
  if (!parent) throw projectNotFound();
  await quotes.updateOne({ filter: { id: draft.id, status: 'draft' }, values: { status: 'submitted' } });
});
```

事务内每次获取 Repository 都必须重新 `.withPolicy(...)`；对于范围外记录，返回统一的 `404`（不泄露记录是否存在）。幂等重放请求也必须重新执行当前权限检查。

### 通用 Repository 接口授权

若使用 `defineRepositoryApiRoutes` 暴露单表标准 CRUD，通过 `authz.database.authorizeRepository(...)` 将各 CRUD 方法映射到已注册资源的动作，并继续保留路由自身的静态限制策略：

```ts
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource,
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      createOne: 'create',
    },
  }),
);
routes.route('/', await orderRoutes.createRouter(app));
```

系统表与安全表不要暴露到通用 Repository CRUD 路由。

### 七类后端入口的隔离边界

后端接口永远不校验 `type: 'page'`，且**系统设置管理面接口（`surface: 'settings'`）与业务面接口（`surface: 'app'` / 门户）不得共享 HTTP 路径、Schema 或权限标识**（仅可复用内部 Service）：

| 入口类型 | 认证与会话要求 | 授权方式 |
| --- | --- | --- |
| **公开 / Webhook** | 无需登录 | 校验签名或一次性令牌，不读取隐式会话 |
| **个人自助（`/api/me/*`）** | `auth.required()`；高敏账号操作加 `requireSignInSession()` | 严格按当前登录用户 ID 隔离；受策略控制的个人动作再验操作权 |
| **系统设置管理面** | 按需启用 `auth.required({ scopedKeys: true })` | 独立 `surface: 'settings'` 资源 + `authz.guard(...)` + `risk` 分级 |
| **业务操作接口** | `auth.required({ scopedKeys: true })` | `authz.guard(...)` + `ctx.policy()` / `ctx.policies()` 绑定 Repository |
| **通用表 CRUD** | `auth.required({ scopedKeys: true })` | `authz.database.authorizeRepository(...)` |
| **多门户业务接口** | 门户分发器统一认证 | 自动校验安装启用与门户总开关，再验 `portalSurface(id)` 资源与策略，见[门户权限与隔离](../../portal/permissions-and-isolation.md) |
| **后台任务 / 队列** | 无 HTTP 会话 | 系统维护任务直跑；代用户执行时显式调用 `authz.for(identity)` 计算策略 |

## 行级数据范围与数据规则

### 四层规则叠加公式

当角色持有某项带数据表的操作权限后，最终可访问的记录集合按如下公式计算：

```text
有效记录 = (默认访问 ∪ 角色范围 ∪ 共享规则) ∩ 限制规则 ∩ 密钥对象限制
```

- 默认访问、角色范围和共享规则都是**并集扩张**；因此宽泛的默认访问（例如 `allRecords`）无法靠缩小单个角色的范围来收窄。
- 限制规则与 API 密钥的对象限制是**交集收窄**。
- 没有任何正向范围时不会退化为全部记录，而是拒绝（`NO_RECORD_ACCESS`）或返回空集合；数据规则本身也不能凭空授予缺失的操作权限。

### 内置与自定义记录范围

内置记录范围包括 `allRecords`、`recordsIOwn`（默认按 `ownerId`）、`recordsICreated`（默认按 `createdById`）和 `customFilter`。

当业务需要按部门、区域或父记录归属筛选时，在 `Provider.boot()` 中用 `defineRecordAccess` 注册自定义策略。依赖「当前用户身份」的解析器**必须调用 `.personal()`**，防止无用户主体的系统 API 密钥误获正向行范围：

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import { condition } from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myDepartment', (access) =>
    access
      .title({ key: 'scopes.myDepartment', ns: 'my-app' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return deptIds.length ? condition('departmentId', '$in', deptIds) : false;
      }),
  ),
);
```

若需要同时覆盖「本人负责」和「本部门」，可使用 `@nocobase/app-plugin-authorization/server` 导出的 `anyScope([condition('ownerId', '$eq', principal.id), condition('departmentId', '$in', deptIds)])`。

### 接入可选数据规则插件

默认访问、共享规则与限制规则由三个独立插件提供，使用前需确认对应插件已注册并执行迁移：

- `@nocobase/app-plugin-authz-default-access`：为拥有该操作的角色设置基线默认访问范围。
- `@nocobase/app-plugin-authz-sharing-rules`：向指定协作者、团队或部门额外共享记录。
- `@nocobase/app-plugin-authz-restriction-rules`：施加必须满足的硬性交集限制（如保密记录隔离）。

## API 密钥与应用内 Agent

### 作用域密钥与对象级限权

- **路由开启**：允许作用域 API 密钥或 Agent 调用的接口须显式传入 `auth.required({ scopedKeys: true })`。浏览器协议步骤或个人安全设置接口继续使用 `@nocobase/app-plugin-api-keys/server` 的 `requireSignInSession()`。
- **按对象限权**：需要支持在 API 密钥编辑器中按具体记录收窄范围时，通过 `authz.credentials.objectSources.add(...)` 注册记录选择器，并用 `await authz.for(identity).policy(ORDERS_VIEW)` 按签发者身份过滤候选项与总数，只返回最小 ID 与展示名称。多表资源须声明 `objectSlot`，否则在启用对象限权时会 fail-closed 拒绝。

### 应用内 Agent 准入与只读声明

业务列表与详情 `GET` 接口默认应对应用内 Agent 开放只读访问：在 `describeRoute()` 的 `security` 中加入 `{ runToken: [] }`，并同时保留 `{ cookieAuth: [] }` 与 `{ apiKeyAuth: [] }`（路由级 `security` 会覆盖全局默认声明）：

```ts
router.get(
  '/orders',
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

- 若某个应用自有 `GET` 接口（含 `hide: true`）有意不向 Agent 开放，必须在 `describeRoute()` 中填写非空的 `'x-agent-read-opt-out': '<原因>'`，`pnpm nocobase openapi check` 会强制核查。
- 写接口默认不加 `{ runToken: [] }`；对 Agent 显式开放高危操作时，需在资源上标记 `risk: 'high'` 并在 Agent 权限中按名勾选。

## 角色初始化与高级扩展

### 角色定义与安全分配

使用 `@nocobase/authorization/permission-sets` 的 `definePermissionSet()` 在初始化 Seed 中构造默认可编辑角色，并在 `database/main/seeds/` 中检查不存在时再写入（重启不覆盖管理员的界面修改）：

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

安全边界与运行时维护约定：

- **禁止默认放宽全员权限**：不要把业务角色授予 `authenticated:*`，也不要把业务操作塞进平台默认 `member` 角色；通过用户管理界面或 `authz.permissionSets.assign(...)` 显式分配给具体账号或主体。
- **并发修改带修订号**：运行时调用 `authz.permissionSets.update(key, input, expectedRevision)` 或 `PATCH /api/authorization/permissionSets/:key` 需携带 `expectedRevision`，遇到 `409 PERMISSION_SET_CONFLICT` 时重新读取再合并，不要盲目覆盖。
- **受保护角色与事务联动**：系统内置 `root` 等角色受 `authz.permissionSets.protect(...)` 保护（确保至少保留一名活跃管理员）。禁用或删除账号时，在同一数据库事务中通过 `authz.permissionSets.withTransaction(tx)` 调用 `assertSubjectRemovable(subject)` 与 `notifyAssignmentsChanged(subject)`。

### 扩展授权主体与自定义区域

- **自定义授权主体（团队 / 部门）**：在 `Provider.boot()` 调用 `authz.subjects.add('org.team', { resolveFor, filterActive, administration })`，返回卸载函数并在关闭时释放。成员关系变更后，在事务内调用 `authz.permissionSets.withTransaction(tx).notifyAssignmentsChanged({ type: 'user', id })` 通知对应客户端刷新权限快照。
- **自定义区域（`surface`）**：独立子系统容器可在声明资源前调用 `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`。`beforeAuthorize` 会统一拦截 `authorize`、`can`、`policy`、`policies` 与 `snapshot` 全链路，适合实现多门户等外层总开关。

## 静态检查与运行时验证

改动权限声明、路由守卫或角色 Seed 后，运行内置静态检查与模板分配安全测试：

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts
```

- `pnpm nocobase authorization check` 静态扫描页面路由、资源声明、多语言标签与守卫绑定是否一致。
- `authorization-assignment-safety.test.ts` 启动真实应用并核查 `authenticated:*` 与内置 `member` 角色未被意外赋予业务权限。

运行时测试应使用**普通业务账号**（而非 root 管理员）覆盖：未登录返回 `401`、仅有页面权调接口返回 `403`、行级范围外记录与不存在记录同样返回 `404`、API 密钥与 Agent 无法调用未授权或高危操作，以及撤销权限后立即生效。前端页面守卫与按钮显隐见[客户端认证与授权](../client/auth.md)，测试框架用法见[测试与检查](../testing.md)。
