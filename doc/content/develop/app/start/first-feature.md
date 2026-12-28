---
title: Anatomy of your first feature
metaDescription: "Walk through a full-stack sales orders feature in NocoBase 3: database migration, resource authorization and record scopes, OpenAPI and cliRoute protected routes, transactional notifications, client UI, and quality checks."
---

In [Build your first feature](../../../manual/start/first-feature.md), a sales **orders** feature is built from requirements and verified in the interface. This guide walks through the underlying application source code layer by layer — data model, authorization, server routes and notifications, client UI, and quality checks — showing how a feature that passes `pnpm check` fits together.

## Scope and file layout

Following the directory and registration conventions in [Project structure](project-structure.md), the sales orders module spans these files:

| Layer | Business file | Registration entry | Responsibility |
| --- | --- | --- | --- |
| **Database migration** | `database/main/migrations/202612180001_create_orders.ts` | Loaded by `pnpm nocobase db apply` | Declares `orders` columns, defaults, unique constraint, and indexes |
| **Shared access constants** | `shared/access.ts` | Imported by client and server | Defines `pageAccess` and `actionAccess` descriptors once |
| **Server provider** | `server/providers/orders.ts` | `server/providers/index.ts` | Registers authorization resources and the order approval notification kind in `boot()` |
| **Server routes** | `server/routes/orders.ts` | `server/routes/index.ts` | Applies auth and authorization guards, OpenAPI and `cliRoute` metadata, transactional updates, and post-commit notifications |
| **Client route and page** | `client/pages/orders/index.tsx` | `client/routes.ts` | Adds navigation entry, gates actions with `useCan()`, calls APIs, and reports feedback via toast |
| **Locales and tests** | `client/locales/{en-US,zh-CN}.ts`, `tests/server/orders.test.ts` | Auto-loaded by template, `pnpm test` | Provides translations and tests non-root roles against a real database |

A single approval request flows end to end as follows:

```text
User clicks Approve (client/pages/orders/index.tsx)
  -> POST /api/orders/:id/approve (server/routes/orders.ts)
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) validates payload
  -> c.var.authz.policy(ORDERS_APPROVE) resolves single-table RepositoryPolicy
  -> db.transaction() conditionally updates via tx.repository('orders').withPolicy(policy)
  -> tx.afterCommit() calls notification.notify('orders.approved', ...) asynchronously
```

## Data model and migrations

In NocoBase 3, immutable migrations under `database/<connection>/migrations/` are the single source of truth for schema definitions; there are no separate Model files alongside migrations:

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

Three modeling practices stand out here:

- **Database-enforced invariants**: Uniqueness on `orderNo`, default `'draft'` for `status`, and default `0` for `discount` live in the database schema so concurrent writes stay consistent.
- **Logical names decoupled from physical columns**: Application code always uses camelCase logical names (`orderNo`, `ownerId`) while the dialect maps and quotes physical identifiers.
- **Ownership column for row-level security**: Storing the assigned salesperson's user ID in `ownerId` enables the built-in `recordsIOwn` scope without custom filter resolvers.

Running `pnpm nocobase db apply` creates the table and refreshes cached collection metadata under `database/main/collections/`. See [Migrations](../database/migrations.md).

## Resource permissions and record scopes

Declare page and action access descriptors once in `shared/access.ts` so client and server reference identical keys:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Register both the authorization resource and the user-facing notification kind inside `server/providers/orders.ts` (`boot()`), then add `OrdersProvider` to the array exported by `server/providers/index.ts`:

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns must match root package.json#name and exist in client/locales/{en-US,zh-CN}.ts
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

Key conventions when defining resources:

- **Namespace and action labels**: Set `ns` to match root `package.json#name` and provide translations in both `client/locales/en-US.ts` and `client/locales/zh-CN.ts`. Keep action titles to short generic verbs (`View`, `Create`, `Edit`, `Approve`) without repeating the resource noun.
- **Automatic record scopes**: Binding `collection: 'orders'` lets administrators assign `recordsIOwn` to sales representatives and `allRecords` to sales managers in **System settings > Roles & permissions**.
- **Sensitive action isolation**: Marking `approve` with `on: 'update'` and `risk: 'sensitive'` displays a sensitive badge in the role editor and prevents bulk select-all templates from granting it accidentally.

See [Authorization](../server/authorization.md) and [Notifications](../server/notifications.md).

## Server routes, OpenAPI, and business actions

`server/routes/orders.ts` registers `/api/orders` endpoints with `defineApiRoutes()` and is added to `server/routes/index.ts`.

### Declaring protected list and approval routes

Every route must combine authentication, authorization, OpenAPI metadata, and CLI metadata. In particular, any route declaring `{ runToken: [] }` in `security` must include `...cliRoute({ action: '...' })` or `pnpm nocobase openapi check` fails:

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

  // Scope auth middleware to this module rather than wildcard '*'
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

- **Import server auth from `@nocobase/app-plugin-authentication/server`**: Keep server imports scoped to the `/server` subpath.
- **Name response schemas with `.meta({ ref: 'Order' })`**: Produces reusable OpenAPI component schemas instead of untyped `z.record(...)` blobs.
- **Resolve services once at setup**: `db`, `auth`, `authz`, and `notification` are resolved once in the route factory, and both `findMany()` and `count()` share the same `policy`.

### Transactional updates, concurrency checks, and notifications

Approval mutations combine state preconditions, concurrency handling, and post-commit notifications. Always pass the required `domain` property to `new ApiError(...)`, and translate `RECORD_NOT_FOUND` from a conditional `updateOne({ filter: { id, status: 'pending' } })` into `400 FAILED_PRECONDITION` so concurrent approvals report a precondition conflict instead of `404`:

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

        // Dispatch notifications in afterCommit so rolled-back transactions never notify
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

Calling `notification.notify('orders.approved', ...)` instead of low-level `notification.send()` honors registered templates, recipient locales, and channel preferences while `idempotencyKey` prevents duplicate sends on retry. See [HTTP routes](../server/routes.md), [Repositories](../database/repositories.md), and [Transactions](../database/transactions.md).

## Client routes, pages, and permission-aware UI

Connecting the page to the application shell and authorization state takes two steps.

### Registering routes and menu entries

Append the orders route inside `defineAppRoutes([...])` in `client/routes.ts`, reusing `ORDERS_PAGE` from `shared/access.ts`:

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

- Omit any deployment base path (such as `/main`) from `path`; the client runtime prepends it automatically.
- Setting `authz: ORDERS_PAGE` filters the sidebar menu per user and exposes the page in **Roles & permissions > Page access**.

### Calling APIs, gating buttons, and showing feedback

Inside `client/pages/orders/index.tsx`, call APIs with `useApiClient()`, destructure `can` from `useCan()`, guard mutations with `useSubmission()`, and report outcomes with `useToaster()`:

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

// ApiClient uses api.request() with `query` (not `params`)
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
    toaster.show({ type: 'success', title: `Order ${order.orderNo} approved.` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : 'Could not approve order.',
    });
  }
}
```

Watch for three common pitfalls:

- **`ApiClient` does not expose `.get()` or `.post()` helpers**: Always use `api.request({ method, path, query, json, signal })` with paths relative to `/api`.
- **`useCan()` returns `{ can, isPending, error, retry }`**: Destructure `can` (for example `const { can: canApprove } = useCan(ORDERS_APPROVE)`) instead of treating the return object as a boolean. `can` defaults to `false` (fail-closed) while loading or on error.
- **Report every submitted action through `useToaster()`**: Do not build a custom alert banner or add colored borders to toasts.

See [Pages and menus](../client/pages-and-menus.md), [Client auth](../client/auth.md), and [API requests](../client/api-requests.md).

## Static checks and automated tests

Before wrapping up a feature, add translations, tests, and run the engineering checks:

- **Locale coverage**: Add `navigation.orders` and resource action keys to `client/locales/en-US.ts` and `client/locales/zh-CN.ts` (never edit `client/locales/system/`), then verify coverage with `pnpm test tests/client/app-locale-coverage.test.ts`.
- **Server integration tests**: In `tests/server/orders.test.ts`, use `createAppTest` from `@nocobase/app-testing/server` with regular **sales rep** and **sales manager** accounts (not a root admin) to verify four paths: unauthenticated `401`, sales rep record isolation and `403` on approve, manager approval updating status and creating a notification, and duplicate approval returning `400 FAILED_PRECONDITION`.
- **Assignment safety guard**: The default template includes `tests/server/authorization-assignment-safety.test.ts`, which checks new resources and presets for privilege escalation.
- **Verification commands**:

```bash
pnpm nocobase db apply              # Apply migrations and refresh collection metadata
pnpm nocobase authorization check   # Validate pages, resources, and route guards
pnpm nocobase openapi check         # Validate describeRoute, schemas, and cliRoute metadata
pnpm lint                           # Run ESLint and scripts/lint-ui.mjs UI checks
pnpm test tests/server/orders.test.ts
pnpm check                          # Full pre-commit engineering gate
```

For full test helpers and local dev debugging, see [Testing](../testing.md). To explore individual layers in depth, continue with [Services and container](../server/services-and-container.md), [HTTP routes](../server/routes.md), and [Application CLI](../cli/app-cli.md).

## Next steps

- Model tables, field types, relations, and versioned migrations: [Collections and fields](../database/collections.md), [Database migrations](../database/migrations.md)
- Organize domain services, HTTP routes, and authorization guards: [Services and container](../server/services-and-container.md), [Routes](../server/routes.md), [Authorization](../server/authorization.md)
- Build frontend pages, menus, and typed API requests: [Pages and menus](../client/pages-and-menus.md), [API requests](../client/api-requests.md)
- Set up isolated Vitest integration tests and Playwright E2E suites: [Testing](../testing.md)
