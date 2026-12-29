---
title: 解剖第一个业务功能
metaDescription: "以销售订单（orders）模块为例拆解 NocoBase 3 应用全栈骨架：数据库迁移、资源权限与行级范围、带 OpenAPI 与 cliRoute 的受保护路由、事务内并发校验与通知、前端交互与静态门禁。"
---

在 [开发第一个业务功能](../../../manual/start/first-feature.md) 中，应用从业务需求出发落地了一套**销售订单**（`orders`）模块。本篇回到应用源码，沿「数据模型、权限资源、服务端接口与通知、前端页面、质量验证」五个层次逐层拆解，说明一个可直接通过 `pnpm check` 的全栈功能如何组织。

## 功能范围与文件分布

对照 [项目结构](project-structure.md) 中的目录与显式注册约定，销售订单模块落在以下业务文件中：

| 层次 | 业务文件 | 接入入口 | 职责 |
| --- | --- | --- | --- |
| **数据库迁移** | `database/main/migrations/202612180001_create_orders.ts` | `pnpm nocobase db apply` 自动加载 | 声明 `orders` 表字段、默认值、唯一约束与复合索引 |
| **共享权限标识** | `shared/access.ts` | 前后端共同导入 | 定义 `pageAccess` 与 `actionAccess` 常量，保持前后端标识一致 |
| **服务端提供者** | `server/providers/orders.ts` | `server/providers/index.ts` | 在 `boot()` 中注册权限资源与订单审批通知类型 |
| **服务端路由** | `server/routes/orders.ts` | `server/routes/index.ts` | 挂载认证与授权守卫、OpenAPI 与 `cliRoute` 元数据、事务更新与提交后通知 |
| **前端路由与页面** | `client/pages/orders/index.tsx` | `client/routes.ts` | 声明侧栏入口、按权限控制按钮显隐、发起接口请求并反馈 Toast |
| **多语言与测试** | `client/locales/{en-US,zh-CN}.ts`、`tests/server/orders.test.ts` | 模板自动加载、`pnpm test` | 维护界面与权限标签译文，用非超级管理员账号验证权限与业务流程 |

一条审批请求的完整执行链路如下：

```text
浏览器点击「审批」（client/pages/orders/index.tsx）
  -> POST /api/orders/:id/approve（server/routes/orders.ts）
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) 校验请求体
  -> c.var.authz.policy(ORDERS_APPROVE) 解析当前用户的单表 RepositoryPolicy
  -> db.transaction() 内通过 tx.repository('orders').withPolicy(policy) 条件更新状态
  -> tx.afterCommit() 调用 notification.notify('orders.approved', ...) 异步投递通知
```

## 数据模型与迁移

NocoBase 3 的数据表结构以 `database/<connection>/migrations/` 下的不可变迁移作为唯一事实源，不单独维护与迁移平行的 Model 文件：

```ts
// database/main/migrations/202612180001_create_orders.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('orderNo', { length: 32 }).notNull();
      collection.string('customerName', { length: 120 }).notNull();
      collection.decimal('amount', { precision: 12, scale: 2 }).notNull();
      collection.decimal('discount', { precision: 5, scale: 2 }).notNull().defaultTo(0);
      collection.string('status', { length: 24 }).notNull().defaultTo('draft');
      collection.string('ownerId', { length: 64 }).notNull();
      collection.string('branch', { length: 64 }).notNull();
      collection.date('orderDate').notNull();
      collection.unique('orderNo');
      collection.index(['status', 'branch']);
      collection.index('ownerId');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});
```

这里体现了三项建模原则：

- **约束下沉到数据库**：`orderNo` 唯一约束、`status` 默认值 `'draft'` 与 `discount` 默认值 `0` 由数据库强制保证，避免并发写入产生脏数据。
- **逻辑名与物理名分离**：业务代码始终使用小驼峰逻辑字段名（如 `orderNo`、`ownerId`），底层由方言统一处理命名与引号转义。
- **为行级权限预留归属列**：`ownerId` 存储负责销售的用户 ID，后续可直接配合内置的 `recordsIOwn` 行级范围，无需手写额外的数据过滤函数。

运行 `pnpm nocobase db apply` 后，迁移会在物理库建表并自动更新 `database/main/collections/` 元数据缓存。详见 [建表与迁移](../database/migrations.md)。

## 资源权限与数据范围声明

先在 `shared/access.ts` 集中声明页面与操作标识，让前后端共享同一组常量：

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

随后在 `server/providers/orders.ts` 的 `boot()` 中注册权限资源和面向用户的通知类型，并将 `OrdersProvider` 加入 `server/providers/index.ts` 的导出数组：

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns 应与根 package.json 的 name 一致，并在 client/locales/{en-US,zh-CN}.ts 提供译文
const label = (key: string) => ({ key, ns: 'my-app' });

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app.orders';

  override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: 'orders',
      title: label('orders.title'),
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: { title: label('orders.actions.view'), defaultFor: ['sales.orders'], agentDefault: true },
        create: { title: label('orders.actions.create'), requires: ['view'] },
        edit: { title: label('orders.actions.edit'), requires: ['view'] },
        approve: {
          title: label('orders.actions.approve'),
          requires: ['view'],
          on: 'update',
          risk: 'sensitive',
        },
      },
    });

    if (this.app.container.has(notificationTemplateRegistryToken)) {
      const templates = this.app.container.resolve(notificationTemplateRegistryToken);
      templates.register({
        id: 'orders.approved',
        contributor: 'my-app',
        category: 'Orders',
        name: 'Order approval result',
        trigger: 'When a pending sales order is approved or returned',
        recipients: 'The sales owner of the order',
        businessRule: 'Sent after the order status update commits',
        locales: ['en-US', 'zh-CN'],
        languagePolicy: 'Uses each recipient preference, falling back to app default',
        variables: [
          { name: 'orderNo', description: 'Sales order number' },
          { name: 'decision', description: 'Approval decision (approved or draft)' },
        ],
        channels: { 'in-app': 'required', email: 'on' },
        content: ({ locale, data }) => {
          const orderNo = String(data.orderNo ?? '');
          const decision = String(data.decision ?? '');
          if (locale === 'zh-CN') {
            return {
              title: `订单 ${orderNo} 审批结果更新`,
              body: `订单 ${orderNo} 状态已变更为 ${decision}。`,
            };
          }
          return {
            title: `Order ${orderNo} ${decision}`,
            body: `Order ${orderNo} status changed to ${decision}.`,
          };
        },
        sample: { orderNo: 'SO-2026-0001', decision: 'approved' },
      });
    }
  }
}
```

声明权限资源时有三项关键约定：

- **译文键与命名空间一致**：`label()` 中的 `ns` 必须与根 `package.json` 的 `name` 匹配，且在 `client/locales/en-US.ts` 与 `client/locales/zh-CN.ts` 中补齐译文；操作标题保持简短通用动词（如 `View`、`Create`、`Edit`、`Approve`），避免在动作文案中重复资源名。
- **自动绑定行级范围**：声明 `collection: 'orders'` 后，系统自动关联数据库表；管理员可在 **系统设置 › 角色与权限** 中为销售代表勾选 `recordsIOwn`，为销售经理勾选 `allRecords`。
- **敏感操作隔离**：审批操作 `approve` 显式声明 `on: 'update'` 与 `risk: 'sensitive'`，在权限编辑器中显示敏感标记，不会被普通角色模板批量勾选。

详见 [授权](../server/authorization.md) 与 [通知](../server/notifications.md)。

## 服务端接口、OpenAPI 与业务动作

`server/routes/orders.ts` 通过 `defineApiRoutes()` 注册 `/api/orders` 下的业务路由，并追加到 `server/routes/index.ts`。

### 声明受保护的列表与审批路由

每个业务路由必须同时满足认证、授权、OpenAPI 描述与 CLI 映射检查。特别注意：只要路由的 `security` 声明了 `{ runToken: [] }`，就必须通过 `...cliRoute({ action: '...' })` 声明对应的操作边界，否则 `pnpm nocobase openapi check` 会报错失败：

```ts
// server/routes/orders.ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, isDatabaseError, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    customerName: z.string(),
    amount: z.union([z.number(), z.string()]),
    discount: z.union([z.number(), z.string()]),
    status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']),
    ownerId: z.string(),
    branch: z.string(),
    orderDate: z.string(),
  })
  .meta({ ref: 'Order' });

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

const ORDER_SECURITY = [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }];

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // 认证中间件只挂在当前模块路径下，不挂通配符 '*'
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List sales orders',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const criteria = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q
              ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])]
              : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...criteria, limit: 100 }),
        repo.count(criteria),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );
```

- **从 `app-plugin-authentication/server` 导入认证模块**：避免从根入口导入服务端符号。
- **命名 Schema 挂 `.meta({ ref: 'Order' })`**：避免在 OpenAPI 中输出大量匿名 `z.record(z.string(), z.unknown())`，同时便于客户端类型复用与文档生成。
- **容器解析一次、复用全程**：`db`、`auth`、`authz`、`notification` 在工厂函数中解析一次，列表查询与 `count()` 共用同一份 `policy`。

### 事务更新、并发校验与业务通知

审批动作涉及状态前置校验、并发竞争处理与通知投递。注意两点：一是 `new ApiError(...)` 必须传入必填的 `domain` 字段；二是并发重复审批时，`updateOne({ filter: { id, status: 'pending' } })` 在第二个请求进入时会抛出数据库 `RECORD_NOT_FOUND` 错误，应将其转换为业务状态冲突错误 `400 FAILED_PRECONDITION`，而不是误报 `404`：

```ts
  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Approve or return a sales order',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/approve', command: 'orders approve' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('json', ApproveBody),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_APPROVE);
      const id = c.req.param('id');
      const { decision: nextStatus } = c.req.valid('json');

      const updated = await db.transaction(async (tx) => {
        const repo = tx.repository('orders').withPolicy(policy);
        const current = await repo.findOne({ filter: { id } });
        if (!current) {
          throw new ApiError({
            status: 'NOT_FOUND',
            domain: 'orders',
            reason: 'ORDER_NOT_FOUND',
            message: 'Order not found.',
          });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            domain: 'orders',
            reason: 'ORDER_NOT_PENDING',
            message: 'Only pending orders can be approved.',
          });
        }

        let record: Record<string, unknown>;
        try {
          ({ record } = await repo.updateOne({
            filter: { id, status: 'pending' },
            values: { status: nextStatus },
          }));
        } catch (error) {
          if (isDatabaseError(error, 'RECORD_NOT_FOUND')) {
            throw new ApiError({
              status: 'FAILED_PRECONDITION',
              domain: 'orders',
              reason: 'ORDER_NOT_PENDING',
              message: 'Order status changed before approval completed.',
            });
          }
          throw error;
        }

        // 通知放在 afterCommit 内执行，避免事务回滚后仍发送误报
        tx.afterCommit(() =>
          notification.notify('orders.approved', {
            to: [String(current.ownerId)],
            data: { orderNo: String(current.orderNo), decision: nextStatus },
            target: { type: 'route', path: `/orders/${id}` },
            source: { type: 'sales.order', referenceId: id },
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
          }),
        );
        return record;
      });

      return c.json({ data: updated });
    },
  );

  return router;
});
```

使用 `notification.notify('orders.approved', ...)` 而不是低层的 `notification.send()`，可以让通知遵循模板注册、多语言渲染和用户个人通知偏好；同时通过 `idempotencyKey` 保证重试不会重复投递。详见 [HTTP 路由与接口](../server/routes.md)、[Repository 读写](../database/repositories.md) 与 [事务与后置回调](../database/transactions.md)。

## 前端路由、页面与权限交互

前端把页面接入应用外壳、请求受保护接口并反馈结果只需要两步。

### 注册路由与菜单入口

在 `client/routes.ts` 的 `defineAppRoutes([...])` 中追加订单路由，直接复用 `shared/access.ts` 导出的 `ORDERS_PAGE`：

```ts
// client/routes.ts
import { ShoppingCart } from 'lucide-react';
import { ORDERS_PAGE } from '../shared/access.js';

{
  name: 'orders',
  path: '/orders',
  auth: 'required',
  authz: ORDERS_PAGE,
  navigation: { title: 'navigation.orders', icon: ShoppingCart },
  componentLoader: () => import('./pages/orders/index.js'),
}
```

- `path` 不带应用部署前缀（如 `/main`），运行时会自动拼接。
- `authz: ORDERS_PAGE` 让前端守卫按当前用户权限裁剪菜单与路由，并将该页自动纳入 **角色与权限 › 页面访问**。

### 调用接口、控制按钮显隐与反馈提示

在 `client/pages/orders/index.tsx` 中，使用 `useApiClient()` 发起请求、`useCan()` 解构权限状态、`useSubmission()` 防重提交，并通过 `useToaster()` 统一反馈提交结果：

```tsx
import { useApiClient, useSubmission, useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

interface OrderRow {
  id: string;
  orderNo: string;
  customerName: string;
  status: string;
}

const api = useApiClient();
const toaster = useToaster();
const { can: canCreate } = useCan(ORDERS_CREATE);
const { can: canApprove } = useCan(ORDERS_APPROVE);

// ApiClient 使用 api.request()，查询参数字段名为 query（不是 params）
async function fetchOrders(filters: { status?: string; branch?: string; q?: string }, signal?: AbortSignal) {
  return api.request<{ data: OrderRow[]; meta: { total: number } }>({
    path: 'orders',
    query: filters,
    signal,
  });
}

const approveSubmission = useSubmission(async (orderId: string) => {
  await api.request({
    method: 'POST',
    path: `orders/${orderId}/approve`,
    json: { decision: 'approved' },
  });
});

async function handleApprove(order: OrderRow) {
  try {
    await approveSubmission.run(order.id);
    toaster.show({ type: 'success', title: `订单 ${order.orderNo} 已审批通过` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : '审批提交失败',
    });
  }
}
```

需要注意三处常见误用：

- **`ApiClient` 没有 `.get()` 或 `.post()` 快捷方法**：统一通过 `api.request({ method, path, query, json, signal })` 调用，路径相对于 `/api`。
- **`useCan()` 返回 `{ can, isPending, error, retry }` 对象**：必须解构 `can` 属性（例如 `const { can: canApprove } = useCan(ORDERS_APPROVE)`），不要把返回值直接当作布尔值。加载中或失败时 `can` 默认为 `false`（fail-closed）。
- **使用 `useToaster()` 反馈动作结果**：不要自建提示条组件，也不要给 Toast 添加额外彩色边框。

详见 [页面与菜单](../client/pages-and-menus.md)、[客户端认证与授权](../client/auth.md) 与 [接口请求](../client/api-requests.md)。

## 静态检查与自动化验证

新功能完成后，按顺序补齐多语言、自动化测试与静态门禁：

- **多语言文件**：在 `client/locales/en-US.ts` 与 `client/locales/zh-CN.ts` 中补齐 `navigation.orders` 与权限资源操作译文（不修改 `client/locales/system/`），再运行 `pnpm test tests/client/app-locale-coverage.test.ts` 验证键覆盖率。
- **服务端集成测试**：在 `tests/server/orders.test.ts` 中使用 `@nocobase/app-testing/server` 的 `createAppTest`，用真实的**销售代表**与**销售经理**账号（而非超级管理员）覆盖四类场景：未登录返回 `401`、销售代表仅见本人订单且审批返回 `403`、销售经理审批成功并生成通知、重复审批返回 `400 FAILED_PRECONDITION`。
- **权限分配安全测试**：默认模板自带 `tests/server/authorization-assignment-safety.test.ts`，会核查新增权限资源与角色预设是否存在越权风险。
- **质量门禁命令**：

```bash
pnpm nocobase db apply              # 应用迁移并更新 collections 元数据缓存
pnpm nocobase authorization check   # 静态检查页面、资源定义与路由守卫一致性
pnpm nocobase openapi check         # 检查 describeRoute、Schema 与 cliRoute 契约
pnpm lint                           # 运行 ESLint 与 scripts/lint-ui.mjs 界面规范检查
pnpm test tests/server/orders.test.ts
pnpm check                          # 提交前运行完整工程门禁
```

更多测试工具与本地调试技巧见 [测试](../testing.md)；若需要深入单个子系统，可继续阅读 [服务与容器](../server/services-and-container.md)、[HTTP 路由与接口](../server/routes.md) 与 [应用专属 CLI](../cli/app-cli.md)。

## 下一步

- 深入掌握数据表建模、关系定义与版本化迁移：[数据表与字段](../database/collections.md)、[数据库迁移](../database/migrations.md)
- 组织领域服务、自定义 HTTP 路由与权限守卫：[服务与容器](../server/services-and-container.md)、[路由](../server/routes.md)、[授权](../server/authorization.md)
- 编写前端页面路由、菜单挂载与类型安全接口请求：[页面与菜单](../client/pages-and-menus.md)、[接口请求](../client/api-requests.md)
- 搭建隔离数据库集成测试与 Playwright 端到端测试：[测试](../testing.md)
