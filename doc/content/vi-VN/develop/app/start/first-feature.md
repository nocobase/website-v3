---
title: Giải phẫu tính năng đầu tiên
metaDescription: "Đi qua toàn bộ mã nguồn full-stack của tính năng đơn bán hàng trong NocoBase 3: migration cơ sở dữ liệu, phân quyền tài nguyên và phạm vi bản ghi, route có bảo vệ với OpenAPI và cliRoute, thông báo theo giao dịch, giao diện client và các bước kiểm tra chất lượng."
---

Trong [Xây dựng tính năng nghiệp vụ đầu tiên](../../../manual/start/first-feature.md), một tính năng **đơn bán hàng** (`orders`) được xây dựng từ yêu cầu nghiệp vụ và kiểm chứng trên giao diện. Hướng dẫn này đi sâu phân tích mã nguồn ứng dụng bên dưới theo từng tầng — mô hình dữ liệu, phân quyền, route server và thông báo, giao diện client và các bước kiểm tra chất lượng — giúp bạn thấy cách các thành phần của một tính năng vượt qua `pnpm check` kết nối chặt chẽ với nhau.

## Phạm vi và bố cục tệp

Tuân thủ quy ước thư mục và đăng ký trong [Cấu trúc dự án](project-structure.md), phân hệ đơn bán hàng trải rộng trên các tệp sau:

| Tầng | Tệp nghiệp vụ | Điểm đăng ký | Trách nhiệm |
| --- | --- | --- | --- |
| **Migration cơ sở dữ liệu** | `database/main/migrations/202612180001_create_orders.ts` | Được nạp bởi `pnpm nocobase db apply` | Khai báo các cột của bảng `orders`, giá trị mặc định, ràng buộc duy nhất và chỉ mục |
| **Hằng số quyền dùng chung** | `shared/access.ts` | Được import bởi cả client và server | Định nghĩa một lần duy nhất các bộ mô tả `pageAccess` và `actionAccess` |
| **Server provider** | `server/providers/orders.ts` | `server/providers/index.ts` | Đăng ký tài nguyên phân quyền và loại thông báo phê duyệt đơn hàng trong `boot()` |
| **Server route** | `server/routes/orders.ts` | `server/routes/index.ts` | Áp dụng lớp bảo vệ xác thực và phân quyền, siêu dữ liệu OpenAPI và `cliRoute`, cập nhật trong giao dịch và gửi thông báo sau khi commit |
| **Client route và trang** | `client/pages/orders/index.tsx` | `client/routes.ts` | Thêm mục điều hướng, kiểm soát nút thao tác bằng `useCan()`, gọi API và báo kết quả qua toast |
| **Đa ngôn ngữ và kiểm thử** | `client/locales/{en-US,zh-CN}.ts`, `tests/server/orders.test.ts` | Tự động nạp bởi bản mẫu, `pnpm test` | Cung cấp bản dịch và kiểm thử các vai trò không phải root trên cơ sở dữ liệu thật |

Một yêu cầu phê duyệt đi xuyên suốt từ đầu đến cuối như sau:

```text
Người dùng nhấn Approve (client/pages/orders/index.tsx)
  -> POST /api/orders/:id/approve (server/routes/orders.ts)
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) kiểm tra dữ liệu đầu vào
  -> c.var.authz.policy(ORDERS_APPROVE) phân giải RepositoryPolicy trên một bảng
  -> db.transaction() cập nhật có điều kiện qua tx.repository('orders').withPolicy(policy)
  -> tx.afterCommit() gọi notification.notify('orders.approved', ...) bất đồng bộ
```

## Mô hình dữ liệu và migration

Trong NocoBase 3, các tệp migration bất biến dưới `database/<connection>/migrations/` là nguồn chân lý duy nhất cho định nghĩa lược đồ; không tồn tại các tệp Model tách biệt đi kèm migration:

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

Ba nguyên tắc mô hình hóa đáng chú ý ở đây:

- **Ràng buộc bất biến thực thi tại cơ sở dữ liệu**: Tính duy nhất trên `orderNo`, giá trị mặc định `'draft'` cho `status` và mặc định `0` cho `discount` nằm ngay trong lược đồ cơ sở dữ liệu để các thao tác ghi đồng thời luôn nhất quán.
- **Tên logic tách rời khỏi cột vật lý**: Mã ứng dụng luôn sử dụng tên logic dạng camelCase (`orderNo`, `ownerId`) trong khi dialect lo ánh xạ và bọc dấu trích dẫn cho định danh vật lý.
- **Cột sở hữu cho bảo mật cấp dòng**: Lưu mã người dùng của nhân viên kinh doanh phụ trách trong `ownerId` giúp kích hoạt ngay phạm vi `recordsIOwn` tích hợp sẵn mà không cần viết bộ phân giải bộ lọc tùy chỉnh.

Chạy `pnpm nocobase db apply` sẽ tạo bảng và làm mới bộ nhớ đệm siêu dữ liệu collection dưới `database/main/collections/`. Xem [Migration](../database/migrations.md).

## Quyền tài nguyên và phạm vi bản ghi

Khai báo các bộ mô tả quyền trang và hành động một lần duy nhất trong `shared/access.ts` để cả client và server tham chiếu cùng một bộ khóa:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Đăng ký cả tài nguyên phân quyền lẫn loại thông báo gửi tới người dùng trong `server/providers/orders.ts` (`boot()`), sau đó thêm `OrdersProvider` vào mảng được export bởi `server/providers/index.ts`:

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns phải khớp với root package.json#name và tồn tại trong client/locales/{en-US,zh-CN}.ts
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

Các quy ước cốt lõi khi định nghĩa tài nguyên:

- **Namespace và nhãn hành động**: Đặt `ns` khớp với trường `name` trong `package.json` gốc và cung cấp bản dịch ở cả `client/locales/en-US.ts` lẫn `client/locales/zh-CN.ts`. Giữ tiêu đề hành động là các động từ ngắn gọn, tổng quát (`View`, `Create`, `Edit`, `Approve`) mà không lặp lại tên tài nguyên.
- **Phạm vi bản ghi tự động**: Gắn `collection: 'orders'` cho phép quản trị viên gán `recordsIOwn` cho nhân viên kinh doanh và `allRecords` cho trưởng phòng kinh doanh ngay trong **System settings > Roles & permissions**.
- **Cô lập thao tác nhạy cảm**: Đánh dấu `approve` với `on: 'update'` và `risk: 'sensitive'` sẽ hiển thị nhãn nhạy cảm trong trình chỉnh sửa vai trò và ngăn các mẫu chọn tất cả cấp nhầm quyền này.

Xem [Phân quyền](../server/authorization.md) và [Thông báo](../server/notifications.md).

## Route server, OpenAPI và hành động nghiệp vụ

`server/routes/orders.ts` đăng ký các endpoint `/api/orders` bằng `defineApiRoutes()` và được thêm vào `server/routes/index.ts`.

### Khai báo route danh sách và phê duyệt có bảo vệ

Mọi route đều phải kết hợp đầy đủ xác thực, phân quyền, siêu dữ liệu OpenAPI và siêu dữ liệu CLI. Cụ thể, bất kỳ route nào khai báo `{ runToken: [] }` trong `security` đều bắt buộc có `...cliRoute({ action: '...' })`, nếu không lệnh `pnpm nocobase openapi check` sẽ báo lỗi:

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

  // Giới hạn middleware xác thực trong phạm vi phân hệ này thay vì ký tự đại diện '*'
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

- **Import xác thực phía server từ `@nocobase/app-plugin-authentication/server`**: Luôn giữ các import phía server trong đường dẫn con `/server`.
- **Đặt tên cho schema phản hồi bằng `.meta({ ref: 'Order' })`**: Tạo ra các component schema OpenAPI có thể tái sử dụng thay vì khối `z.record(...)` không rõ kiểu.
- **Phân giải service một lần khi khởi tạo**: `db`, `auth`, `authz` và `notification` được phân giải một lần trong hàm khởi tạo route, còn cả `findMany()` và `count()` đều dùng chung một `policy`.

### Cập nhật trong giao dịch, kiểm tra đồng thời và thông báo

Các thao tác phê duyệt kết hợp điều kiện tiên quyết theo trạng thái, xử lý ghi đồng thời và gửi thông báo sau khi commit. Luôn truyền thuộc tính `domain` bắt buộc cho `new ApiError(...)`, đồng thời chuyển đổi `RECORD_NOT_FOUND` từ lệnh cập nhật có điều kiện `updateOne({ filter: { id, status: 'pending' } })` thành `400 FAILED_PRECONDITION` để các yêu cầu phê duyệt song song trả về lỗi xung đột điều kiện tiên quyết thay vì `404`:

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

        // Gửi thông báo trong afterCommit để giao dịch bị rollback không bao giờ phát thông báo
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

Gọi `notification.notify('orders.approved', ...)` thay cho hàm cấp thấp `notification.send()` sẽ tuân thủ các mẫu thông báo đã đăng ký, ngôn ngữ của từng người nhận và tùy chọn kênh nhận, còn `idempotencyKey` ngăn gửi trùng lặp khi thử lại. Xem [HTTP route](../server/routes.md), [Repository](../database/repositories.md) và [Giao dịch](../database/transactions.md).

## Route client, trang giao diện và UI nhận biết quyền

Việc kết nối trang giao diện vào khung ứng dụng và trạng thái phân quyền gồm hai bước.

### Đăng ký route và mục menu

Thêm route đơn hàng vào trong `defineAppRoutes([...])` tại `client/routes.ts`, tái sử dụng `ORDERS_PAGE` từ `shared/access.ts`:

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

- Không đưa tiền tố đường dẫn triển khai (như `/main`) vào `path`; runtime phía client sẽ tự động gắn tiền tố đó.
- Thiết lập `authz: ORDERS_PAGE` sẽ tự lọc menu thanh bên theo từng người dùng và hiển thị trang này trong **Roles & permissions > Page access**.

### Gọi API, ẩn/hiện nút theo quyền và hiển thị phản hồi

Trong `client/pages/orders/index.tsx`, gọi API qua `useApiClient()`, tách thuộc tính `can` từ `useCan()`, bảo vệ các thao tác ghi bằng `useSubmission()` và thông báo kết quả bằng `useToaster()`:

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

// ApiClient dùng api.request() với `query` (không phải `params`)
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
    toaster.show({ type: 'success', title: `Đã phê duyệt đơn hàng ${order.orderNo}.` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : 'Không thể phê duyệt đơn hàng.',
    });
  }
}
```

Lưu ý ba lỗi thường gặp:

- **`ApiClient` không cung cấp các hàm tiện ích `.get()` hay `.post()`**: Luôn dùng `api.request({ method, path, query, json, signal })` với `path` tương đối so với `/api`.
- **`useCan()` trả về `{ can, isPending, error, retry }`**: Hãy destructure `can` (ví dụ `const { can: canApprove } = useCan(ORDERS_APPROVE)`) thay vì coi trực tiếp đối tượng trả về là kiểu boolean. `can` mặc định là `false` (đóng an toàn khi lỗi) trong lúc đang tải hoặc gặp sự cố.
- **Báo kết quả của mọi thao tác gửi đi qua `useToaster()`**: Không tự dựng thanh thông báo riêng hoặc thêm viền màu cho toast.

Xem [Trang và menu](../client/pages-and-menus.md), [Xác thực client](../client/auth.md) và [Yêu cầu API](../client/api-requests.md).

## Kiểm tra tĩnh và kiểm thử tự động

Trước khi hoàn tất tính năng, hãy bổ sung bản dịch, bài kiểm thử và chạy các bước kiểm tra kỹ thuật:

- **Độ phủ đa ngôn ngữ**: Thêm `navigation.orders` và các khóa hành động tài nguyên vào `client/locales/en-US.ts` và `client/locales/zh-CN.ts` (không bao giờ sửa `client/locales/system/`), sau đó kiểm tra độ phủ bằng `pnpm test tests/client/app-locale-coverage.test.ts`.
- **Kiểm thử tích hợp phía server**: Trong `tests/server/orders.test.ts`, dùng `createAppTest` từ `@nocobase/app-testing/server` với các tài khoản **nhân viên kinh doanh** và **trưởng phòng kinh doanh** thông thường (không dùng tài khoản quản trị root) để kiểm chứng bốn luồng: yêu cầu chưa xác thực trả `401`, cô lập bản ghi của nhân viên kinh doanh và lỗi `403` khi gọi phê duyệt, trưởng phòng phê duyệt thành công cập nhật trạng thái và tạo thông báo, cùng việc phê duyệt trùng lặp trả về `400 FAILED_PRECONDITION`.
- **Lớp kiểm tra an toàn gán quyền**: Bản mẫu mặc định có sẵn `tests/server/authorization-assignment-safety.test.ts` nhằm rà soát các tài nguyên và preset mới để ngăn leo thang đặc quyền.
- **Các lệnh xác minh**:

```bash
pnpm nocobase db apply              # Áp dụng migration và làm mới siêu dữ liệu collection
pnpm nocobase authorization check   # Kiểm tra trang, tài nguyên và route guard
pnpm nocobase openapi check         # Kiểm tra describeRoute, schema và siêu dữ liệu cliRoute
pnpm lint                           # Chạy ESLint và kiểm tra UI qua scripts/lint-ui.mjs
pnpm test tests/server/orders.test.ts
pnpm check                          # Cổng kiểm tra kỹ thuật đầy đủ trước khi commit
```

Để xem đầy đủ các hàm hỗ trợ kiểm thử và cách gỡ lỗi dev cục bộ, đọc [Kiểm thử](../testing.md). Để khám phá chuyên sâu từng tầng, tiếp tục với [Service và container](../server/services-and-container.md), [HTTP route](../server/routes.md) và [CLI ứng dụng](../cli/app-cli.md).

## Bước tiếp theo

- Tìm hiểu sâu về mô hình bảng, quan hệ và migration có phiên bản: [Collection và trường dữ liệu](../database/collections.md), [Migration cơ sở dữ liệu](../database/migrations.md)
- Tổ chức dịch vụ nghiệp vụ, định tuyến HTTP và lớp bảo vệ phân quyền: [Dịch vụ và container](../server/services-and-container.md), [Định tuyến](../server/routes.md), [Phân quyền](../server/authorization.md)
- Xây dựng trang giao diện, menu và lời gọi API an toàn kiểu: [Trang và menu](../client/pages-and-menus.md), [Yêu cầu API](../client/api-requests.md)
- Thiết lập kiểm thử tích hợp Vitest cô lập và kiểm thử E2E Playwright: [Kiểm thử](../testing.md)
