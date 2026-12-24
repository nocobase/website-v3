---
title: Anatomy of your first feature
metaDescription: "Walk through the full-stack source code behind the sales orders module: database migration, unified authorization and record scopes, API routes with in-app notifications, frontend pages with permission checks, and testing."
---

In [Build your first business feature](../../../manual/start/first-feature.md), you used natural language to have a Coding Agent build a **sales orders** (`orders`) module and verified its table, role permissions, and in-app notifications in the UI. This guide opens the codebase and traces how each layer—database, permissions, server routes, client UI, and tests—fits together.

## Feature overview and file map

Following the registration entry points in [Project structure](project-structure.md), the sales orders feature lives across six areas wired into explicit composition roots:

| Layer | Files | Wiring entry | Responsibility |
| --- | --- | --- | --- |
| **Database** | `database/main/migrations/202612180001_create_orders.ts` | Loaded by `pnpm nocobase db apply` | Defines the `orders` table, defaults, unique constraint, and indexes |
| **Shared access constants** | `shared/access.ts` | Imported by client and server | Declares `pageAccess` and `actionAccess` checks in one place |
| **Authorization catalog** | `server/providers/orders.ts` | `server/providers/index.ts` | Registers operations, record scopes, and risk metadata via `authz.resources.define` |
| **Server routes** | `server/routes/orders.ts` | `server/routes/index.ts` | Enforces guards, validates input, binds policies, and sends notifications after commit |
| **Client page** | `client/pages/orders/index.tsx` | `client/routes.ts` | Mounts the sidebar entry, calls the API, and toggles controls with `useCan` |
| **Locales & tests** | `client/locales/{en-US,zh-CN}.ts`, `tests/server/orders.test.ts` | Loaded by template / `pnpm test` | Stores UI copy; verifies role scopes and notifications against a real database |

End-to-end flow of an approval request:

```text
User clicks Approve (client/pages/orders)
  → POST /api/orders/:id/approve (server/routes/orders.ts)
  → auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  → apiValidator('json', ApproveBody) validates payload
  → c.var.authz.policy(ORDERS_APPROVE) builds a single-table RepositoryPolicy
  → db.transaction() updates status via tx.repository('orders').withPolicy(policy)
  → tx.afterCommit() dispatches the in-app notification via notificationServiceToken
```

## Tables and constraints

The `orders` table you inspected under **System settings › Database** comes from `database/main/migrations/202612180001_create_orders.ts`. In NocoBase 3, schemas are always declared through immutable migrations using `builder`—there are no separate model files maintained alongside migrations:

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

Three design details to note:

- **Database-enforced invariants**: Uniqueness on `orderNo`, default `'draft'` for `status`, and default `0` for `discount` live in the database itself so concurrent writes stay consistent.
- **Logical vs. physical names**: Code always uses camelCase logical names (`orderNo`, `ownerId`); the dialect adapter maps them to physical column names automatically.
- **Ownership ready for row scopes**: Storing the responsible salesperson in `ownerId` lets you reuse the built-in `recordsIOwn` scope directly without writing a custom resolver.

Running `pnpm nocobase db apply` creates the table and regenerates the read-only `database/main/collections/orders/` cache. See [Tables and migrations](../database/migrations.md).

## Permission resources and record scopes

First, declare stable page and action checks in `shared/access.ts` so both client and server reference the same identifiers:

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Next, register the resource once in `server/providers/orders.ts` inside `ServiceProvider.boot()`. This single declaration drives the **System settings › Roles and permissions › Business operations** card, row-scope options, and the sensitive-action marker:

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

Append `OrdersProvider` to `server/providers/index.ts`. With this registration in place:

- **Automatic row-level scopes**: Binding `collection: 'orders'` wires the table into authorization automatically, letting administrators grant `recordsIOwn` to sales representatives and `allRecords` to sales managers without hardcoding role names.
- **Sensitive action isolation**: `approve` sets `on: 'update'` and `risk: 'sensitive'`, displaying the sensitive badge in editors and excluding it from select-all and templates.
- **Page-to-action guidance**: `usedOn` and `defaultFor` link the card to the Orders page and suggest companion read access when enabling the page, while keeping page and action grants strictly separate underneath.

See [Authorization](../server/authorization.md) for full registration rules.

## Server routes and notification loop

`server/routes/orders.ts` registers `/api/orders` handlers with `defineApiRoutes()` and is appended to `server/routes/index.ts`. Below are the list and approval handlers:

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

  // Scope authentication to this module's paths rather than '*'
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

        // Dispatch after commit so rolled-back transactions never send notifications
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

Four server conventions demonstrated here:

1. **Resolve services once**: Resolve `db`, `auth`, `authz`, and `notification` in the route factory instead of per request.
2. **Guard before validation**: Mount `authz.guard(...)` ahead of `describeRoute()` and `apiValidator()` so unauthorized requests fail fast with `403`. Inside the handler, fetch `c.var.authz.policy(...)` and bind the same policy to both `findMany()` and `count()`.
3. **Check state predicates on write**: Include `status: 'pending'` in `updateOne`'s `filter` to prevent concurrent double approvals.
4. **Defer side effects to `afterCommit`**: Send the in-app notification via `notificationServiceToken` with a stable `idempotencyKey` and a deployment-prefix-free `target.path`.

See [Routes](../server/routes.md), [Reading and writing with Repository](../database/repositories.md), [Transactions](../database/transactions.md), and [Notifications](../server/notifications.md).

## Client page, menu, and permission visibility

Wiring the frontend takes two steps.

First, append the Orders route in `client/routes.ts` using `ORDERS_PAGE` from `shared/access.ts`:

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

- `navigation` adds the item to the sidebar menu;
- `authz: ORDERS_PAGE` filters the menu automatically and registers the page under **Roles and permissions › Page access**;
- `path` omits the deployment prefix (`/main`), which the runtime restores.

Second, call the API with `useApiClient()` and gate action buttons with `useCan()` in `client/pages/orders/index.tsx`:

```tsx
import { useApiClient } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

const api = useApiClient();
const canCreate = useCan(ORDERS_CREATE);
const canApprove = useCan(ORDERS_APPROVE);

// Paths are relative to /api; never hardcode /main/api
const list = await api.get<{ data: OrderRow[]; meta: { total: number } }>('orders', {
  params: { status, branch, q },
});
await api.post(`orders/${order.id}/approve`, { decision: 'approved' });
```

`useCan()` fails closed (`can: false`) while loading or on error so sales representatives never see the Approve button. UI visibility is only a presentation layer—server routes remain the real security boundary. See [Pages and menus](../client/pages-and-menus.md), [Authentication and authorization](../client/auth.md), and [API requests](../client/api-requests.md).

## Locales and verification tests

- **Translations**: Put menu labels (`navigation.orders`), resource titles, and status labels in `client/locales/en-US.ts` and `client/locales/zh-CN.ts` (never edit `client/locales/system/`).
- **What to test**: In `tests/server/orders.test.ts`, test against a real database with ordinary **sales representative** and **sales manager** accounts (never root): unauthenticated requests return `401`, sales reps only see their own orders and get `403` on approval, managers update status to `approved` and trigger an inbox message, and repeating approval on an already-approved order returns `400 FAILED_PRECONDITION`.
- **Verification commands**:
  ```bash
  pnpm nocobase db apply              # Apply migrations and refresh collections cache
  pnpm nocobase authorization check   # Statically verify pages, resources, and guards
  pnpm nocobase openapi check         # Verify describeRoute and schema contracts
  pnpm test tests/server/orders.test.ts
  pnpm check                          # Full pre-commit quality gate
  ```

See [Testing](../testing.md) for test helpers and fixtures.

## Next steps

Dive deeper into each layer:

- Database: [Tables and migrations](../database/migrations.md) · [Reading and writing with Repository](../database/repositories.md)
- Server: [Services and container](../server/services-and-container.md) · [Routes](../server/routes.md) · [Authorization](../server/authorization.md)
- Client: [Pages and menus](../client/pages-and-menus.md) · [Authentication and authorization](../client/auth.md) · [API requests](../client/api-requests.md)
