---
title: 解剖第一个业务功能
metaDescription: 沿着销售订单（orders）模块拆解 NocoBase 3 应用的全栈代码骨架：数据表迁移、统一权限声明与行级范围、服务端路由与站内信通知、前端页面与按钮显隐，以及多语言与测试验证。
---

在[开发第一个业务功能](../../../manual/start/first-feature.md)中，你用自然语言让 Coding Agent 做出了一套**销售订单**（`orders`）功能，并在界面完成了数据表、角色权限与站内信验收。本篇打开代码库，按「数据 → 权限 → 接口与通知 → 页面 → 测试」拆解它背后的全栈骨架，看清各层如何协同工作。

## 功能全景与文件落点

对照[项目结构](project-structure.md)中的注册约定，销售订单功能落在以下业务文件，并通过显式入口接入应用：

| 层次 | 业务文件 | 接入入口 | 职责 |
| --- | --- | --- | --- |
| **数据库** | `database/main/migrations/202612180001_create_orders.ts` | `pnpm nocobase db apply` 自动加载 | 定义 `orders` 表结构、默认值、唯一约束与索引 |
| **共享权限标识** | `shared/access.ts` | 前后端共同导入 | 统一声明 `pageAccess` 与 `actionAccess` 常量 |
| **权限资源** | `server/providers/orders.ts` | `server/providers/index.ts` | 用 `authz.resources.define` 注册操作、行级范围与风险级别 |
| **服务端接口** | `server/routes/orders.ts` | `server/routes/index.ts` | 守卫鉴权、校验入参、绑定数据策略、审批提交后发站内信 |
| **前端页面** | `client/pages/orders/index.tsx` | `client/routes.ts` | 挂载侧栏菜单、请求接口、按权限控制按钮显隐 |
| **多语言与测试** | `client/locales/{en-US,zh-CN}.ts`、`tests/server/orders.test.ts` | 模板自动加载 / `pnpm test` | 维护界面文案；用真实数据库验证角色范围与审批通知 |

一条审批请求的完整链路如下：

```text
浏览器点击「审批」（client/pages/orders）
  → POST /api/orders/:id/approve（server/routes/orders.ts）
  → auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  → apiValidator('json', ApproveBody) 校验入参
  → c.var.authz.policy(ORDERS_APPROVE) 生成单表 RepositoryPolicy
  → db.transaction() 内通过 tx.repository('orders').withPolicy(policy) 更新状态
  → tx.afterCommit() 调用 notificationServiceToken 发送站内信
```

## 数据表与约束

使用手册中在 **系统设置 › 数据库** 核对到的 `orders` 表，来源于 `database/main/migrations/202612180001_create_orders.ts`。在 NocoBase 3 中，表结构一律通过不可变迁移的 `builder` 声明，不维护独立于迁移的 Model 文件：

```ts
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

这里有三个关键设计点：

- **约束下沉到数据库**：`orderNo` 的唯一性、`status` 默认 `'draft'` 与 `discount` 默认 `0` 直接写在迁移里，并发写入不会产生脏数据。
- **逻辑名与物理名解耦**：代码全程使用小驼峰逻辑名（如 `orderNo`、`ownerId`），底层由方言自动映射为物理列名。
- **为行级权限预留归属字段**：`ownerId` 保存负责销售的用户 ID，后续可直接复用内置的「本人拥有的记录」行级范围（`recordsIOwn`），无需手写自定义解析器。

执行 `pnpm nocobase db apply` 后，迁移会在物理库建表并自动刷新 `database/main/collections/orders/` 缓存快照。详细规则见[建表与迁移](../database/migrations.md)。

## 权限资源与数据范围

先在 `shared/access.ts` 声明页面与操作权限标识，供前后端共用：

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

随后在 `server/providers/orders.ts` 的 `boot()` 中调用 `authz.resources.define(...)` 注册为单一事实源，使用手册里 **系统设置 › 角色与权限 › 业务操作** 中的订单卡片、行级范围和「敏感操作」标记全部由这里驱动：

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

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
  }
}
```

把 `OrdersProvider` 追加到 `server/providers/index.ts` 的导出数组后，系统就具备了完整的权限约束：

- **自动行级范围**：声明 `collection: 'orders'` 后，系统自动绑定数据库表；角色管理界面即可为销售代表选择 `recordsIOwn`（仅本人负责），为销售经理选择 `allRecords`（全部订单）。
- **敏感操作隔离**：审批操作 `approve` 显式声明 `on: 'update'` 与 `risk: 'sensitive'`，在界面显示敏感操作标记，不会被全选或一键模板自动勾选。
- **页面与操作联动提示**：`usedOn` 与 `defaultFor` 让角色编辑器在勾选订单页面时自动建议基础查看权限，同时底层依然保持页面权限与操作权限完全分离。

详细用法见[授权](../server/authorization.md)。

## 服务端接口与通知闭环

`server/routes/orders.ts` 使用 `defineApiRoutes()` 注册 `/api/orders` 下的业务接口，再追加到 `server/routes/index.ts`。下面保留列表查询与审批通知两段核心逻辑：

```ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // 认证中间件只作用在当前模块路径，不挂通配符 '*'
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List sales orders',
      security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
      responses: { 200: listResponse(z.record(z.string(), z.unknown())), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const filter = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])] : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...filter, limit: 100 }),
        repo.count(filter),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );

  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Approve or return a sales order',
      responses: { 200: dataResponse(z.record(z.string(), z.unknown())), ...apiErrorResponses },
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
          throw new ApiError({ status: 'NOT_FOUND', reason: 'ORDER_NOT_FOUND', message: 'Order not found.' });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            reason: 'ORDER_NOT_PENDING',
            message: 'Only pending orders can be approved.',
          });
        }
        const { record } = await repo.updateOne({
          filter: { id, status: 'pending' },
          values: { status: nextStatus },
        });

        // 站内信放在 afterCommit 中发送，避免事务回滚仍发出误通知
        tx.afterCommit(() =>
          notification.send({
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
            source: { type: 'sales.order', referenceId: id },
            messages: {
              inbox: {
                to: String(current.ownerId),
                title: `Order ${current.orderNo} ${nextStatus}`,
                body: `Order ${current.orderNo} status changed to ${nextStatus}.`,
                target: { type: 'route', path: `/orders/${id}` },
              },
            },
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

这段代码体现了 NocoBase 3 服务端开发的四条核心约定：

1. **容器解析一次、复用全程**：`db`、`auth`、`authz`、`notification` 在路由工厂初始化时从 `app.container` 解析，不在每个请求里重复解析。
2. **先鉴权、再校验**：`authz.guard(...)` 挂在 `describeRoute()` 与 `apiValidator()` 之前，无权请求直接返回 `403`；处理器内通过 `c.var.authz.policy(...)` 取出 `RepositoryPolicy`，列表与 `count()` 共用同一份策略。
3. **写操作校验状态前置条件**：`updateOne` 的 `filter` 带上 `status: 'pending'`，防止并发重复审批。
4. **副作用延后到 `afterCommit`**：站内信通过 `notificationServiceToken` 投递到内置 `inbox` 通道，使用 `idempotencyKey` 防重，并附带不含部署前缀的 `target.path` 供前端点击直达。

更多细节见[HTTP 路由与接口](../server/routes.md)、[Repository 读写](../database/repositories.md)、[事务与后置回调](../database/transactions.md)与[通知](../server/notifications.md)。

## 前端页面、菜单与权限显隐

前端只需要两步就能把页面挂进应用外壳并接通权限控制。

第一步，在 `client/routes.ts` 的 `defineAppRoutes([...])` 中追加订单路由，直接复用 `shared/access.ts` 中的 `ORDERS_PAGE`：

```ts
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

- `navigation` 决定左侧主菜单的标题和图标；
- `authz: ORDERS_PAGE` 让前端路由守卫自动裁剪菜单，并将该页面纳入 **角色与权限 › 页面访问**；
- `path` 不写部署前缀 `/main`，运行时会自动补齐。

第二步，在 `client/pages/orders/index.tsx` 中通过 `useApiClient()` 调接口，通过 `useCan()` 控制操作按钮显隐：

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

const api = useApiClient();
const canCreate = useCan(ORDERS_CREATE);
const canApprove = useCan(ORDERS_APPROVE);

// 请求路径相对 /api，无需硬编码 /main/api
const list = await api.get<{ data: OrderRow[]; meta: { total: number } }>('orders', {
  params: { status, branch, q },
});
await api.post(`orders/${order.id}/approve`, { decision: 'approved' });
```

`useCan()` 在加载中或失败时默认返回 `can: false`（fail-closed），确保销售代表界面不露出审批按钮；前端隐藏只是体验层控制，真正的安全防线仍由服务端接口的 `authz.guard()` 与 `withPolicy()` 兜底。详细写法见[页面与菜单](../client/pages-and-menus.md)、[客户端认证与授权](../client/auth.md)与[接口请求](../client/api-requests.md)。

## 多语言与验证测试

- **多语言文案**：菜单标题（`navigation.orders`）、资源操作标题与状态文案写在 `client/locales/en-US.ts` 与 `client/locales/zh-CN.ts`（不改 `client/locales/system/`）。
- **测试重点**：在 `tests/server/orders.test.ts` 中使用真实测试数据库，分别用**销售代表**与**销售经理**两个普通账号（而非 root 管理员）覆盖四类场景：未登录返回 `401`、销售代表只看到本人订单且调审批接口返回 `403`、销售经理审批后状态变为 `approved` 且生成站内信、重复审批已通过的订单返回 `400 FAILED_PRECONDITION`。
- **日常校验命令**：
  ```bash
  pnpm nocobase db apply              # 应用迁移并刷新 collections 缓存
  pnpm nocobase authorization check   # 静态校验页面、资源与守卫声明
  pnpm nocobase openapi check         # 校验路由 describeRoute 与 Schema 声明
  pnpm test tests/server/orders.test.ts
  pnpm check                          # 提交前运行完整门禁
  ```

完整测试辅助工具见[测试与检查](../testing.md)。

## 下一步

看清一条完整功能的前后端脉络后，按需深入各层专题：

- 数据建模与读写：[建表与迁移](../database/migrations.md) · [Repository 读写](../database/repositories.md)
- 服务端架构：[服务与容器](../server/services-and-container.md) · [HTTP 路由与接口](../server/routes.md) · [授权](../server/authorization.md)
- 前端开发：[页面与菜单](../client/pages-and-menus.md) · [认证与授权](../client/auth.md) · [接口请求](../client/api-requests.md)
