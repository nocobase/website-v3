---
title: Định tuyến
metaDescription: "Xây dựng API nghiệp vụ tùy chỉnh, endpoint dữ liệu Repository và Web route trong NocoBase 3: kiểm tra đầu vào, ghi lũy đẳng với executeIdempotentMutation, ApiError, giới hạn yêu cầu toàn cục, ghi đè an toàn route của plugin và kiểm tra hợp đồng OpenAPI 3.1 / CLI."
---

NocoBase 3 tổ chức định tuyến HTTP phía máy chủ trên Hono, đưa các API nghiệp vụ tùy chỉnh, endpoint dữ liệu Repository khai báo sẵn và các Web route hướng tới trình duyệt đi qua một đường ống gắn kết thống nhất. Đường ống này tự động cung cấp request ID, chuyển đổi lỗi, giới hạn tần suất (rate limit), timeout, giới hạn dung lượng body, kiểm tra xung đột lúc khởi động và kiểm định tĩnh OpenAPI 3.1.

> [!TIP]
> Để xem đặc tả giao thức HTTP đầy đủ và từ điển mã lỗi, hãy xem [Đặc tả HTTP API](../../reference/http-api.md). Để hiểu cơ chế khử trùng lặp route `/api` và đường ống ghi đè tại chỗ bên dưới, xem [Lắp ráp plugin](../../framework/plugin-assembly.md). Các trang và điều hướng ở frontend thuộc về định tuyến phía client; xem [Trang và menu](../client/pages-and-menus.md).

## Các loại route và quy ước gắn kết

### Ba hàm factory tạo route

| Hàm factory (`@nocobase/app-server/router`) | Điểm gắn (mount point) | Phù hợp nhất cho |
| --- | --- | --- |
| `defineApiRoutes(factory)` | Sub-router `/api` thống nhất | JSON API nghiệp vụ tùy chỉnh, phản hồi dạng luồng (streaming), điều phối liên bảng và thao tác ghi lũy đẳng |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}` (`POST`) | Truy vấn Collection chuẩn, tổng hợp dữ liệu, đọc luồng và thao tác ghi đơn bản ghi |
| `defineRootRoutes(factory)` | Router gốc `/` (sau `/api`, trước SPA fallback) | Trang HTML, chuyển hướng, manifest ứng dụng (như `/manifest.webmanifest`) và liên kết tải tệp |

### Điểm gắn kết, đường dẫn gốc và các tiền tố dành riêng

Trong mẫu mặc định, `server/routes/index.ts` đã định nghĩa sẵn `manifest` (`/manifest.webmanifest`) nội tuyến để hỗ trợ cài đặt ra màn hình chính di động và Web Push. Sau khi thêm một module route mới, hãy nối nó vào cùng mảng export đó:

```ts
// server/routes/index.ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderApiRoutes } from './orders.js';

// Giữ nguyên định nghĩa route manifest nội tuyến của mẫu mặc định
const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderApiRoutes,
];

export default routes;
```

Framework tự động gắn `requestIdMiddleware()`, `noSniffMiddleware()`, các middleware mở rộng đăng ký qua `app.addApiMiddleware()`, lớp bảo vệ yêu cầu toàn cục (giới hạn tần suất -> timeout -> giới hạn dung lượng body), cùng phản hồi dự phòng `404 ROUTE_NOT_FOUND` và bộ xử lý lỗi thống nhất (`toApiError`) vào router `/api`. Khi viết đường dẫn, hãy ghi nhớ hai ranh giới sau:

- **Luôn viết đường dẫn tương đối không kèm `APP_BASE_PATH`**: Viết `/orders` hoặc `/manifest.webmanifest`. Ở môi trường production, bộ chuyển đổi runtime được gắn sẵn sẽ tự động tách tiền tố đầu vào và viết lại header `Location` tương đối trên các phản hồi chuyển hướng `301`, `302`, `303`, `307` và `308`. Lưu ý rằng gọi trực tiếp `app.fetch()` trong kiểm thử đơn vị không đi qua bộ chuyển đổi base-path.
- **Không chiếm dụng các tiền tố `/api` dành riêng**: `/api/auth`, `/api/healthz`, `/api/swagger` và `/api/cli` thuộc quyền dành riêng của framework; cả route tùy chỉnh lẫn tên công khai Repository (`name`) đều không được sử dụng các tiền tố này.

## Viết API tùy chỉnh

### Kiểm tra dữ liệu đầu vào, guard phân quyền và phản hồi chuẩn

Với các API tùy chỉnh cần bảo vệ, hãy ghép middleware theo một thứ tự cố định: **xác thực -> guard phân quyền nghiệp vụ -> `describeRoute()` -> `apiValidator()` -> handler**.

`apiValidator(target, schema, options?)` hỗ trợ sáu đích kiểm tra: `param`, `query`, `json`, `header`, `form` và `cookie` (có tùy chọn `{ media }` để chỉ định media type). Khi dữ liệu đầu vào không hợp lệ, hệ thống tự động trả về `400 INVALID_ARGUMENT` kèm `fieldViolations` và tự bổ sung phản hồi `400` vào tài liệu OpenAPI (tầng tài liệu tự động bỏ qua ba header chuẩn `accept`, `authorization` và `content-type`).

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ORDERS_VIEW là hằng số hành động tài nguyên được khai báo trong module phân quyền của ứng dụng; xem Phân quyền
export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const db = app.container.resolve(databaseManagerToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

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
      responses: {
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = db.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  // Endpoint xem chi tiết dùng dataResponse(OrderSchema) và apiValidator('param', ...); ném ApiError khi không tìm thấy
  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Get an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await db.repository('orders').withPolicy(policy).findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Không tìm thấy đơn hàng.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- Các schema `z.object(...)` thông thường mặc định cho phép thuộc tính dư thừa trong OpenAPI; hãy dùng `z.strictObject(...)` khi bạn cần `additionalProperties: false`. Đưa các schema dùng chung lên `components.schemas` bằng `.meta({ ref: 'Order' })`.
- Dùng `dataResponse()`, `listResponse()` và `emptyResponse()` tương ứng cho phản hồi chi tiết, danh sách và rỗng, đồng thời tái sử dụng `apiErrorResponses` hoặc `apiErrorResponse(status, description)` cho phản hồi lỗi. Hãy chuyển logic nghiệp vụ phức tạp vào dịch vụ nghiệp vụ; xem [Dịch vụ và container](services-and-container.md).

### Ghi dữ liệu lũy đẳng với executeIdempotentMutation

Với các endpoint ghi như tạo mới, phê duyệt hoặc tính phí mà tuyệt đối không được thực thi hai lần khi mạng thử lại, hãy sử dụng `executeIdempotentMutation()` dựa trên bảng `mutationReceipts` trên cùng kết nối cơ sở dữ liệu để đảm bảo tính lũy đẳng trong một giao dịch duy nhất:

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: 'Thiếu header Idempotency-Key bắt buộc.',
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: db.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await db
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'Bạn không còn quyền xem đơn hàng vừa tạo.',
      });
    }
  },
  execute: async (tx) => {
    // Chính sách on: 'create' mặc định có read: false; hãy kết hợp thêm chính sách đọc được cấp phép để createOne() đọc lại dòng vừa tạo
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    return tx
      .repository('orders')
      .withPolicy({ ...createPolicy, read: viewPolicy.read })
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

Các chi tiết vận hành quan trọng:

- **Thứ tự kiểm tra và định dạng khóa**: `authorize()` chạy trước, sau đó hệ thống kiểm tra định dạng khóa thao tác `<13-digit ms timestamp>.<UUID v4>`. Khóa sai định dạng trả về `400 INVALID_OPERATION_KEY`, khóa quá 24 giờ trả về `400 OPERATION_EXPIRED`, khóa sớm hơn đồng hồ máy chủ quá 60 giây trả về `400 OPERATION_CLOCK_SKEW`, và tái sử dụng cùng khóa với bản băm đầu vào khác nhau trả về `409 OPERATION_CONFLICT`.
- **Chuyển đổi khứ hồi JSON ngay ở lần chạy đầu**: Giá trị trả về của `execute()` đi qua `JSON.parse(JSON.stringify(data))` ngay ở lần thực thi đầu tiên (chuyển giá trị `Date` thành chuỗi ISO) để phản hồi lần đầu và lần phát lại khớp nhau hoàn toàn.
- **Tự động dọn dẹp**: `SubmissionProvider` của mẫu mặc định đăng ký `repositoryIdempotencyToken` và tự động gọi `pruneMutationReceipts()` mỗi giờ để xóa các biên nhận đã hết hạn.

## Mở các endpoint dữ liệu Repository

### Cấu hình Collection, gắn policy và chín hành động

Khi một endpoint chủ yếu phục vụ các thao tác dữ liệu chuẩn trên một Collection đơn lẻ, hãy dùng `defineRepositoryApiRoutes()` để nhanh chóng gắn `POST /api/{name}/{action}`. Chín hành động được hỗ trợ gồm: `findMany`, `findOne`, `count`, `exists`, `aggregate`, `groupBy`, `createOne`, `updateOne` và `deleteOne`:

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **Policy động và phân quyền nghiệp vụ**: Bên cạnh `policy` tĩnh, bạn có thể cung cấp `principal(context)` kết hợp với `policy: (principal) => RepositoryPolicy` (`principal` rỗng trả về `403 PRINCIPAL_REQUIRED`), hoặc gắn `authz.database.authorizeRepository()` sau middleware xác thực để tiêm chính sách vai trò động (xem [Phân quyền](authorization.md#phân-quyền-cho-các-endpoint-repository)). Các policy không được sử dụng `ref()`.
- **Ràng buộc bảo mật và kích thước**: Mọi endpoint Repository đều yêu cầu `Content-Type: application/json` (nếu không sẽ trả về `415 UNSUPPORTED_MEDIA_TYPE`), áp đặt giới hạn dung lượng body tích hợp **1 MiB** (`413 BODY_TOO_LARGE`), từ chối `idempotencyKey` trong JSON body (hãy dùng header `Idempotency-Key`), và kiểm tra `computedFields` đối chiếu với các cột của Collection.

### Đọc luồng, khác biệt phản hồi và biên nhận lũy đẳng

- **Giới hạn trang mặc định**: `findMany` đặt mặc định `maxLimit` là **`100`**; khi yêu cầu bỏ qua `limit`, giá trị mặc định sẽ là `maxLimit`.
- **Đọc luồng NDJSON**: Gửi `Accept: application/x-ndjson` tới `POST /api/{name}/findMany` sẽ chuyển sang phản hồi luồng NDJSON, xuất lần lượt từng dòng `{"type":"record","data":...}` và kết thúc bằng `{"type":"end"}` hoặc `{"type":"error","error":...}`.
- **Giá trị trả về của `findOne` giữa HTTP và client**: Khi không có bản ghi nào khớp, HTTP endpoint trả về `200` kèm `{ "data": null }`; khi gọi qua `@nocobase/api-client` (`api.repository('products').findOne(...)`), client tự động ánh xạ `null` thành `undefined`.
- **Biên nhận thao tác ghi**: Khi bật `repositoryIdempotencyToken`, phản hồi của thao tác ghi luôn kèm header `Idempotency-Replayed: true | false`, và khi phát lại hệ thống xác minh cả bản băm policy lẫn quyền đọc hiện tại (trả về `403 REPLAY_FORBIDDEN` nếu không còn quyền). Khi `deleteOne` chạy dưới một policy `read` không bao phủ toàn bảng, nó trả về `{ "data": { "deleted": true } }`.

## Viết Web route

Đăng ký các đoạn HTML hướng tới trình duyệt, đường dẫn chuyển hướng hoặc liên kết tải tệp riêng tư trên router gốc `/` bằng `defineRootRoutes`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    // Dùng hono/html để tự động thoát ký tự nội suy và ngăn XSS
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

Khi phục vụ tải xuống tệp riêng tư, luôn xác thực và phân quyền phía máy chủ trước, đồng thời thiết lập `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` và header `Content-Disposition` an toàn. Tuyệt đối không nối đường dẫn do client gửi lên vào đường dẫn hệ thống tệp máy chủ; với luồng xử lý tệp đính kèm, hãy tái sử dụng [Lưu trữ tệp](file-storage.md).

## Xử lý lỗi, giới hạn toàn cục và ghi đè route của plugin

### `ApiError` và chuyển đổi lỗi thống nhất

Khi một dịch vụ hoặc route ném `ApiError` (bắt buộc: `status`, `reason`, `domain`, `message`; tùy chọn: `httpStatus`, `localizedMessage`, `fieldViolations`, `metadata`), bộ xử lý lỗi `/api` sẽ tự động xuất ra cấu trúc gói lỗi thống nhất kèm `requestId`:

- `recognizeApiError()` tự động nhận diện `ApiError`, `HTTPException` của Hono, `RepositoryError` không thuộc lỗi nội bộ của `@nocobase/db` (giữ nguyên `fieldViolations` và `metadata`), cùng các ngoại lệ mang `status` 4xx (chẳng hạn `AuthorizationDeniedError`).
- Các ngoại lệ không được nhận diện sẽ được chuẩn hóa ở tầng trên cùng của `/api` thành lỗi ẩn chi tiết `500 INTERNAL_ERROR`, tránh làm lộ stack trace hay thông tin nội bộ.

### Cấu hình giới hạn dung lượng body, timeout và giới hạn tần suất

Tệp `server/config/api.ts` trong mẫu mặc định khai báo các thiết lập bảo vệ toàn cục cho `/api` (tất cả đều tắt theo mặc định; thay đổi cần khởi động lại):

```yaml
# config.yml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- Các biến môi trường `API_BODY_LIMIT` và `API_TIMEOUT` lần lượt ghi đè `api.bodyLimit` và `api.timeout` (`api.rateLimit` không có biến môi trường tích hợp sẵn).
- **`bodyLimit`**: Vượt giới hạn sẽ trả về `413` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`).
- **`timeout`**: Vượt thời gian chờ sẽ trả về **`503 UNAVAILABLE`** (`reason: 'REQUEST_TIMEOUT'`), chứ không phải `504`. Cơ chế này không ngắt phản hồi luồng đã bắt đầu gửi, và **không thể hủy một async handler vẫn đang chạy nền** (các tác vụ chạy lâu nên chủ động kiểm tra timeout hoặc đẩy sang [Tác vụ nền](jobs.md)). `/api/healthz` được miễn trừ timeout.
- **`rateLimit`**: Áp dụng **giới hạn tần suất cửa sổ cố định trong tiến trình** theo IP của client (theo dõi tối đa 100.000 IP, bỏ qua khi không xác định được IP client, miễn trừ `/api/healthz`), trả về `429 RESOURCE_EXHAUSTED` (`reason: 'RATE_LIMITED'` kèm `Retry-After`). Trong triển khai nhiều instance, mỗi nút đếm độc lập; hãy cấu hình giới hạn toàn cục tại API gateway hoặc reverse proxy.

### Ghi đè an toàn route của plugin

Khi khởi động, framework chạy bộ kiểm tra xung đột đã chuẩn hóa tham số trên toàn bộ các route được gắn và chuyển tiếp dưới `/api`, và chặn khởi động ngay lập tức nếu phát hiện bất kỳ xung đột nào (xem chi tiết đường ống tại [Lắp ráp plugin](../../framework/plugin-assembly.md)). Khi cần tùy biến một API endpoint của plugin chính thức, hãy ưu tiên sử dụng lệnh CLI `eject`:

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

Sau khi thêm hoặc xóa thủ công các tệp ghi đè dưới `server/overrides/_app/`, hãy chạy `pnpm nocobase plugin eject --sync` để sinh lại `server/overrides/index.ts`. Các router ghi đè phải gắn middleware trực tiếp trên từng route, không được dùng `router.use()` hay `router.all()`, và không được ghi đè route thuộc sở hữu ứng dụng, route chuyển tiếp hoặc ghi đè cùng một endpoint hai lần; xem [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md).

## Tài liệu OpenAPI và kiểm tra hợp đồng CLI

### `describeRoute`, khai báo bảo mật và quyền truy cập của Agent

Luôn import `describeRoute()` từ `@nocobase/app-server/router`. Trường `security` của nó tham gia trực tiếp vào **bước kiểm tra thông tin xác thực lúc chạy**:

- Khi `auth.required()` hoặc `auth.optional()` thực thi, framework **chỉ đọc `describeRoute({ security })` từ chính endpoint đích** (mô tả gắn qua `router.use(...)` không có hiệu lực) để quyết định thông tin xác thực hiện tại (như `runToken` của Agent) có được phép gọi route đó hay không.
- Thuộc tính `security` cấp route ghi đè cấu hình mặc định toàn cục. Các API nghiệp vụ chuẩn nên dùng `credentialRouteSecurity` được export từ `@nocobase/app-plugin-authentication/server` (bao phủ `cookieAuth`, `bearerAuth`, `apiKeyAuth` và `runToken`) kết hợp với `auth.required({ scopedKeys: true })`.
- **Hai quy tắc bắt buộc của `openapi check`**:
  1. Mọi route chấp nhận `{ runToken: [] }` phải đồng thời khai báo `...cliRoute({ action: '<resource>/<action>' })` (hoặc `requiresAny`), nếu không kiểm tra sẽ thất bại.
  2. Mọi route `GET` thuộc sở hữu ứng dụng (kể cả khi đặt `hide: true`) phải mở `{ runToken: [] }` + `cliRoute` hoặc khai báo `'x-agent-read-opt-out': '<reason>'` không rỗng.

### Tài liệu Swagger và kiểm thử hợp đồng tự động

Lúc chạy, bạn có thể xem tài liệu được sinh tự động tại `/api/swagger` (giao diện tương tác) và `/api/swagger/docs` (đặc tả JSON); để kiểm soát quyền hiển thị theo phân quyền hoặc gắn thêm đoạn tài liệu tùy chỉnh, hãy phân giải `apiDocsToken`. Sau khi thay đổi route hoặc schema, hãy chạy kiểm tra tĩnh và xuất đặc tả:

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

Trong bài kiểm thử ứng dụng, gọi `findApiDocumentProblems(app, { applicationOnly: true })` để kiểm tra đồng thời các route chưa khai báo, cấu hình từ chối quyền đọc của Agent, liên kết hành động `runToken`, thiếu hoặc trùng `operationId`, `tags`, `summary` và tính hợp lệ của `$ref` trong một lượt chạy (về thiết lập môi trường kiểm thử, xem [Kiểm thử](../testing.md)):

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('passes OpenAPI and CLI contract checks', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## Tài liệu liên quan

- Tham chiếu đầy đủ về giao thức HTTP và mã lỗi: [Đặc tả HTTP API](../../reference/http-api.md)
- Middleware xác thực máy chủ, guard vai trò và phạm vi dữ liệu: [Phân quyền](authorization.md)
- Chuyển logic nghiệp vụ phức tạp sang dịch vụ tái sử dụng: [Dịch vụ và container](services-and-container.md)
- Đường ống khử trùng lặp route `/api` và ghi đè tại chỗ bên dưới: [Lắp ráp plugin](../../framework/plugin-assembly.md)
- Tách mã nguồn và ghi đè route phía máy chủ của plugin: [Tùy biến mã nguồn](../../plugins/delivery/source-customization.md)
