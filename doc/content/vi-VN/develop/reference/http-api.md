---
title: Đặc tả HTTP API
metaDescription: "Tra cứu các điểm import công khai của NocoBase 3, quy ước URL và vỏ phản hồi HTTP API, ánh xạ trạng thái lỗi, xác thực đầu vào bằng Zod, khai báo OpenAPI describeRoute, phạm vi thông tin xác thực, biên nhận Idempotency-Key, yêu cầu phía client và các API HTTP, cấu hình phía server."
---

Trang này tổng hợp quy ước thiết kế HTTP API của NocoBase 3 cùng bảng tra cứu nhanh các API runtime công khai phổ biến về HTTP, yêu cầu phía client và cấu hình. Hãy tra cứu tệp khai báo kiểu đã cài đặt để xem đầy đủ chữ ký và hàm nạp chồng. Về khái niệm vòng đời runtime, xem [Vòng đời khởi động](../framework/startup-lifecycle.md); về quy trình định tuyến và xác thực đầu vào, xem [Routes](../app/server/routes.md); về truy vấn dữ liệu và hợp đồng Repository, xem [Đọc và ghi với Repository](../app/database/repositories.md).

## Các điểm import công khai

| Điểm vào | Các mục xuất phổ biến | Mục đích |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`, `useService`, `useApiClient`, `useSubmission`, `useToaster`, `ApiClientError` | Lắp ráp runtime client, resolve dịch vụ, gọi API, chống gửi trùng lặp và hiển thị toast |
| `@nocobase/app-client/plugins` | `defineClientPlugin`, `defineClientPlugins`, `defineAppRoutes`, `defineSystemSettingsRoutes`, `definePersonalSettingsRoutes`, `pageAccess`, `actionAccess` | Khai báo plugin client, route ứng dụng và cài đặt cùng trợ giúp quyền trang/hành động |
| `@nocobase/app-server/plugins` | `defineServerPlugin`, `defineServerPlugins` | Khai báo plugin server |
| `@nocobase/app-server/router` | `defineApiRoutes`, `defineRepositoryApiRoutes`, `defineRootRoutes`, `defineHttpMiddleware`, `describeRoute`, `cliRoute`, `apiValidator`, `ApiError`, `apiErrorHandler`, `dataResponse`, `listResponse`, `emptyResponse`, `apiErrorResponse`, `apiErrorResponses`, `executeIdempotentMutation`, `apiDocsToken`, `cliToken` | HTTP endpoint, kiểm tra đầu vào, lỗi, siêu dữ liệu OpenAPI, gợi ý CLI và thao tác ghi lũy đẳng |
| `@nocobase/app-server/config` | `defineAppConfig`, `defaultAppConfigs`, `envString`, `envInteger`, `envBoolean`, `envStrings` | Mục cấu hình server và ánh xạ biến môi trường |
| `@nocobase/service-provider` | `ServiceProvider`, `ServiceContainer`, `createServiceToken` | Service container phía client và server cùng vòng đời provider |
| `@nocobase/api-client` | `createApiClient`, `ApiClientError` | Trình khách HTTP dựa trên Fetch và Repository từ xa độc lập |
| `@nocobase/db` | `createDatabaseManager`, `databaseManagerToken`, `isUniqueConstraintViolation`, `repositoryErrorStatuses` | Quản lý cơ sở dữ liệu, Repository và phân loại lỗi |

Cấu trúc thư mục mã nguồn và mục xuất của gói npm có thể khác nhau. Luôn import từ các điểm vào công khai khai báo trong `package.json`, tuyệt đối không import từ `src/` nội bộ hoặc tệp build của gói phụ thuộc. Xem [Các gói lõi và plugin](packages-and-plugins.md) để biết vai trò của từng gói.

## Thiết kế HTTP API và quy ước URL

Mọi route dưới `/api` tuân thủ hướng dẫn thiết kế API của Google ([aip.dev](https://google.aip.dev)) với một điều chỉnh duy nhất: phương thức tùy chỉnh dùng dấu gạch chéo (`/orders/{orderId}/cancel`) thay cho dấu hai chấm (`/orders/{orderId}:cancel`). Các root route khai báo bằng `defineRootRoutes()` tuân theo giao thức bên ngoài mà chúng phục vụ (như webhook) và được miễn quy tắc này.

### Cấu trúc URL và namespace

- **Các phân đoạn dùng `camelCase`.** Dùng `/apiKeys` và `/permissionSets`, không dùng `/api-keys` hay `/api_keys`. Phân đoạn đại diện collection dùng danh từ số nhiều.
- **Namespace của plugin:** các route của một plugin bắt đầu bằng namespace của nó — là tên gói bỏ `app-plugin-`, viết theo `camelCase`, ở dạng số ít hoặc số nhiều sao cho tự nhiên với tài nguyên chính (ví dụ `/scheduler/schedules` hoặc `/notificationInApp/...`). Khi tài nguyên chính trùng tên với chính plugin, không lặp lại nó (`/users` và `/users/{userId}/disable`, không viết `/users/users`). Route thuộc ứng dụng không có namespace plugin (`/orders`).
- **Route điều phối và lưu trữ (dispatched / hosted):** các plugin gắn sau bộ điều phối của một plugin khác giữ nguyên namespace và miền lỗi của host (ví dụ `/authorization/defaultAccess`, `/authorization/sharingRules`, `/authorization/restrictionRules`). Một plugin điều phối được sở hữu tối đa một namespace điều phối bổ sung dạng `/{dispatchNamespace}/{hostedKey}/...` (như `/portals/{portalKey}/...` của Multi-portal), đăng ký qua `apiDocsToken.addApiRouter()`.
- **Tiền tố dành riêng:** `/swagger`, `/auth` và `/healthz` được dành riêng cho tài liệu API tự sinh, Better Auth và kiểm tra sức khỏe hệ thống.
- **Thứ tự ưu tiên và xung đột route:** đăng ký phân đoạn cố định trước tham số đường dẫn (`/orders/archived` trước `/orders/:orderId`), và từ chối các ID do người dùng tự chọn trùng với phân đoạn cố định ngang hàng (`400 INVALID_ARGUMENT`). Đăng ký trùng lặp cặp phương thức + đường dẫn sẽ làm ứng dụng lỗi khi khởi động (tên tham số không phân biệt hai route khác nhau). Client phải URL-encode các ID có chứa `/` hoặc `:`.

### Phương thức chuẩn và phương thức tùy chỉnh

| Thao tác | Phương thức | Đường dẫn | Phản hồi thành công |
| --- | --- | --- | --- |
| Liệt kê | `GET` | `/orders` | `200 { data: [], meta }` |
| Lấy một bản ghi | `GET` | `/orders/{orderId}` | `200 { data }` |
| Tạo mới | `POST` | `/orders` | `201 { data }` |
| Cập nhật các trường chỉ định | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| Thay thế cấu hình đơn lẻ | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| Xóa | `DELETE` | `/orders/{orderId}` | `204` (không có body) |
| Phương thức tùy chỉnh trên một tài nguyên | `POST` | `/orders/{orderId}/cancel` | `200 { data }`, `202` hoặc `204` |
| Phương thức tùy chỉnh trên một collection | `POST` | `/orders/archiveCompleted` | `200 { data }`, `202` hoặc `204` |

- `GET` tuyệt đối không được thay đổi trạng thái, xóa bản ghi hết hạn hoặc ghi đè cookie phiên. Việc dọn dẹp thuộc về thao tác ghi hoặc tác vụ định kỳ.
- `DELETE` không mang body yêu cầu; truyền cờ xác nhận dưới dạng tham số query (ví dụ `DELETE /users/5?confirm=true`). Thao tác xóa bất đồng bộ có thể trả về `202`.
- Chỉ dùng phương thức tùy chỉnh khi CRUD chuẩn không diễn đạt được thao tác (như `deploy`, `enable`, `disable`, `send`, `cancel`). Đặt tên bằng động từ hoặc động từ + danh từ dạng `camelCase` (`/markRead`, `/batchDelete`), không dùng động từ CRUD chuẩn (`/getDetails`, `/listAll`), giới từ (`/sendToUser`) hay hậu tố `Async` (`/deployAsync`). Ghép các thao tác đối nghịch thành cặp động từ tương ứng (`enable` / `disable`). Mỗi thao tác chỉ có một URL chuẩn duy nhất trên toàn hệ thống.

### Vỏ phản hồi, phân trang, sắp xếp và lọc

Mọi phản hồi JSON thành công đều dùng `{ data }`; mọi danh sách đều dùng `{ data: [...], meta }`. Tuyệt đối không trả về mảng hoặc đối tượng trần, và không đặt trường dữ liệu ngang hàng với `data`.

- **Phân trang:** chọn một trong hai kiểu cho mỗi endpoint danh sách:
  - **Phân trang theo con trỏ (cursor pagination)** (cho nguồn cấp dữ liệu và bên gọi ngoài): tham số query `pageSize` và `pageToken`; `meta` trả về `nextPageToken` (bỏ qua ở trang cuối).
  - **Phân trang theo số trang (page-number pagination)** (cho bảng quản trị): tham số query `page` và `pageSize`; `meta` trả về `page`, `pageSize` và `total`.
  - `pageSize` mặc định là `20` và trần tối đa là `100` (ghi chú rõ trong mã nguồn nếu chủ ý đặt trần lớn hơn).
  - Các danh sách cấu hình hữu hạn (vai trò, nhà cung cấp, mẫu, danh mục) có thể bỏ qua phân trang, nhưng vẫn trả về `{ data, meta }` với tối thiểu `meta.total`.
- **Tìm kiếm, sắp xếp và lọc:** dùng `q` để tìm kiếm và `orderBy` để sắp xếp. Chấp nhận lọc nhiều giá trị trên cùng một trường trong một yêu cầu (ví dụ `GET /orders?status=open,closed`) theo ngữ nghĩa OR, kiểm tra giá trị hợp lệ và giới hạn độ dài danh sách qua `apiValidator()`.
- **Định dạng dữ liệu:** ID luôn là chuỗi (Snowflake ID vượt quá `Number.MAX_SAFE_INTEGER`), dấu thời gian là chuỗi RFC 3339 (`2026-10-04T08:00:00.000Z`), giá trị logic là `true` / `false` của JSON và tên trường JSON dùng `camelCase`.

### Vỏ lỗi và ánh xạ mã trạng thái

Hãy ném `ApiError` từ `@nocobase/app-server/router` thay vì tự viết tay JSON lỗi. Handler `onError` trên route tùy chỉnh chỉ nên chuyển đổi các lỗi riêng của miền nghiệp vụ sang `ApiError` và chuyển phần còn lại cho `apiErrorHandler(error, context)`.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

Mọi phản hồi `/api` thất bại đều trả về vỏ lỗi sau, khớp với header phản hồi `x-request-id`:

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | Sử dụng cho |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | Yêu cầu sai định dạng hoặc trường không hợp lệ (`fieldViolations: [{ field, description }]`) |
| `FAILED_PRECONDITION` | `400` | Yêu cầu hợp lệ, nhưng trạng thái tài nguyên hiện tại không cho phép thao tác |
| `UNAUTHENTICATED` | `401` | Thiếu hoặc không hợp lệ phiên đăng nhập hay API key |
| `PERMISSION_DENIED` | `403` | Người gọi đã xác thực nhưng không có quyền |
| `NOT_FOUND` | `404` | Người gọi có quyền, nhưng tài nguyên nêu trong URL không tồn tại |
| `ALREADY_EXISTS` | `409` | Tạo một tài nguyên đã tồn tại (ví dụ vi phạm ràng buộc duy nhất) |
| `ABORTED` | `409` | Xung đột sửa đổi đồng thời (như phiên bản bản ghi cũ) |
| `RESOURCE_EXHAUSTED` | `429` | Vượt quá giới hạn tốc độ hoặc hạn mức |
| `INTERNAL` | `500` | Lỗi server ngoài dự kiến (không bao giờ chủ động ném) |
| `UNAVAILABLE` | `503` | Phụ thuộc phía sau không sẵn sàng hoặc yêu cầu hết thời gian chờ; an toàn để thử lại sau |

- **Ngoại lệ về mã trạng thái:** chỉ `413` (thân yêu cầu vượt giới hạn route hoặc `api.bodyLimit`) và `415` (`Content-Type` không được hỗ trợ) ghi đè mã trạng thái HTTP thông qua `INVALID_ARGUMENT` kèm `httpStatus`. API của NocoBase không trả về `422` (hãy dùng `400 INVALID_ARGUMENT` hoặc `400 FAILED_PRECONDITION`) hay `502` (hãy dùng `503 UNAVAILABLE`).
- **Các trường trong vỏ lỗi:** `reason` là định danh `UPPER_SNAKE_CASE` ổn định, duy nhất trong phạm vi `domain` (client rẽ nhánh theo `reason`, tuyệt đối không theo `message`). `domain` là namespace của plugin định nghĩa, tên ứng dụng hoặc `app` đối với lỗi framework; lỗi ném tiếp từ plugin khác phải giữ nguyên `domain` gốc. Các trường tùy chọn gồm `localizedMessage` (`{ locale, message }`), `fieldViolations` (`[{ field, description }]`) và `metadata` cho máy đọc.
- **Thứ tự kiểm tra:** luôn chạy middleware xác thực và phân quyền **trước** khi kiểm tra tồn tại tài nguyên và **trước** `apiValidator()`, để người gọi không có quyền nhận `403` mà không dò ra được ID có tồn tại hay lược đồ yêu cầu là gì. Tài nguyên nêu trong URL không tồn tại trả về `404 NOT_FOUND`; tham chiếu không tồn tại bên trong body hoặc query trả về `400 INVALID_ARGUMENT` kèm một mục `fieldViolations`.
- **Lỗi do framework xử lý:** ngoại lệ ngoài dự kiến chuyển thành `500 INTERNAL` (`INTERNAL_ERROR`) mờ đục. Đường dẫn `/api` không tồn tại trả về `404 ROUTE_NOT_FOUND`. Lỗi Repository từ `@nocobase/db` mang sẵn ánh xạ trạng thái trong `repositoryErrorStatuses` (`400`, `403`, `404`, `409`, hoặc `500` mờ đục cho lỗi chính sách nội bộ) và cần được để lan truyền tự nhiên.

### Giới hạn API và các ngoại lệ có chủ đích

Có thể cấu hình các giới hạn toàn ứng dụng cho `/api` dưới mục `api` trong `config.yml` (`api.bodyLimit` → `413 BODY_TOO_LARGE`, `api.timeout` → `503 REQUEST_TIMEOUT`, `api.rateLimit` → `429 RATE_LIMITED` kèm `Retry-After`). Giới hạn theo từng route có thể dùng `bodyLimit` của Hono kết hợp `apiErrorHandler`.

Các route `/api` sau đây chủ ý giữ hình thức giao thức riêng của chúng:

- **Endpoint dữ liệu Repository** (`defineRepositoryApiRoutes`): `POST /api/{name}/{action}` (như `findMany`, `createOne`), luôn dùng `POST` để truyền cây bộ lọc, và sử dụng vỏ lỗi chuẩn.
- **Endpoint tải tệp lên**: `POST /api/{name}/uploadOne` và `POST /api/{name}/uploadMany` nhận `multipart/form-data` và dùng vỏ lỗi chuẩn.
- **Route Better Auth**: `/api/auth/*` giữ nguyên hợp đồng của Better Auth.
- **Đầu dò sức khỏe**: `GET /api/healthz` giữ định dạng đầu dò cho bộ cân bằng tải.
- **Phản hồi streaming**: `text/event-stream` và `application/x-ndjson` giữ định dạng khung của riêng chúng sau khi mở luồng, trong khi lỗi trước khi mở luồng vẫn trả về vỏ lỗi chuẩn.

## Xác thực đầu vào, OpenAPI và gợi ý CLI

Kiểm tra hợp lệ mọi tham số đường dẫn, chuỗi truy vấn và body JSON bằng Zod qua `apiValidator(target, schema)` từ `@nocobase/app-server/router`. Chỉ đọc dữ liệu đã xác thực qua `context.req.valid(...)` (tuyệt đối không đọc thô `context.req.json()` hay `context.req.query()`):

- Body JSON: `z.strictObject(...)` — từ chối các trường không xác định với `400 INVALID_INPUT` và `fieldViolations`.
- Chuỗi truy vấn và tham số đường dẫn: `z.object(...)`.
- Tránh `z.any()`; chỉ dùng `z.unknown()` cho payload thực sự tự do kèm ghi chú giải thích lý do.

Mọi route `/api` viết tay đều phải tự khai báo bằng `describeRoute()` import từ `@nocobase/app-server/router` (tuyệt đối không import trực tiếp từ `hono-openapi`, vì sẽ tạo ra một sổ đăng ký siêu dữ liệu tách biệt):

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Hủy một đơn hàng',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Xác nhận hủy đơn hàng?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'Đơn hàng đã hủy.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'Đơn hàng đã được hủy trước đó (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

- **`tags` / `summary` / `operationId`:** `tags` dùng tên plugin hoặc tài nguyên dạng `PascalCase`. `operationId` là chuỗi `camelCase` duy nhất toàn cục: `<pluginNamespace><Verb><Resource>` cho plugin (`schedulerListOccurrences`), `<verb><Resource>` cho route ứng dụng (`cancelOrder`), hoặc `<hostedKey><Verb><Resource>` cho route điều phối lưu trữ (`salesListOrders`).
- **Hàm trợ giúp phản hồi:** dùng `dataResponse(schema)`, `listResponse(itemSchema, metaSchema?)`, `emptyResponse()`, `apiErrorResponse(status, description?)` và `apiErrorResponses` (`401`, `403`, `500`). Các route có dùng `apiValidator()` tự động ghi nhận `400` cho lỗi kiểm tra đầu vào.
- **Route ẩn (`describeRoute({ hide: true })`):** chỉ được phép cho các endpoint khung ứng dụng/khởi động, bắt tay OAuth/phiên chỉ dành cho trình duyệt, chính các route tài liệu, truyền tải phi HTTP (nâng cấp WebSocket) hoặc router dự phòng `503` khi chưa cấu hình.
- **Endpoint và kiểm tra OpenAPI:**
  - `GET <APP_BASE_PATH>/api/swagger` phục vụ tài liệu JSON OpenAPI 3.1.
  - `GET <APP_BASE_PATH>/api/swagger/docs` phục vụ Swagger UI (đóng gói sẵn trong `@nocobase/app-server`, không dùng CDN ngoài).
  - Quyền truy cập được bảo vệ bởi kiểm tra của `apiDocsToken` (cookie phiên đã đăng nhập hoặc header `x-api-key`); người gọi chưa xác thực nhận `401 API_DOCS_UNAUTHENTICATED`, và ứng dụng không có kiểm tra truy cập trả về `404 ROUTE_NOT_FOUND`.
  - Chạy `pnpm nocobase openapi check` để xác minh khai báo route, lược đồ và quy tắc truy cập agent, và `pnpm nocobase openapi export --output openapi.json` để xuất tài liệu ngoại tuyến.
- **Gợi ý CLI (`cliRoute()`):** tinh chỉnh cách một thao tác được công bố qua `GET <APP_BASE_PATH>/api/cli/manifest` (`command`, `args`, `flags`, `bodyFile`, `columns`, `confirm`, `action`, `requiresAll`, `requiresAny`, hoặc `cliRoute(false)` để loại trừ). Xem [CLI ứng dụng](../app/cli/app-cli.md).

## Phạm vi thông tin xác thực (`scopedKeys`, `humanOnly`) và `Idempotency-Key`

### Scoped key, `runToken` của Agent và `humanOnly`

- **`auth.required({ scopedKeys: true })`:** chủ động cho phép route phù hợp chấp nhận scoped API key và `runToken` của Agent trong ứng dụng.
- **Quyền đọc của Agent:** các endpoint đọc thuộc ứng dụng (`GET` danh sách và chi tiết) hướng tới Agent tích hợp sẵn cần khai báo `auth.required({ scopedKeys: true })` và liệt kê `{ runToken: [] }` cùng các phương thức khác trong `describeRoute.security` (vì `security` cấp thao tác sẽ ghi đè mặc định cấp tài liệu):

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  Giữ các endpoint ghi (`POST`, `PATCH`, `PUT`, `DELETE`) đóng mặc định đối với thông tin xác thực của agent (trả về `403 CREDENTIAL_NOT_ACCEPTED`). Với bất kỳ route `GET` thuộc ứng dụng nào cố ý đóng đối với Agent (kể cả route `GET` ẩn), hãy khai báo lý do không rỗng trong `'x-agent-read-opt-out'` của `describeRoute()`. Lệnh `pnpm nocobase openapi check` kiểm tra mọi route `GET` thuộc ứng dụng đều có `runToken` hoặc `'x-agent-read-opt-out'`.
- **`humanOnly`:** trên định nghĩa hành động phân quyền (`@nocobase/authorization`), khai báo lý do `humanOnly` đã bản địa hóa sẽ loại trừ **toàn bộ** API key (bao gồm cả khóa "Same as me") và Agent trong ứng dụng, yêu cầu phiên đăng nhập tương tác của người thật. Dành cài đặt này cho các thao tác nhạy cảm như tạo tài khoản, gán vai trò hoặc thay đổi thông tin xác thực. Xem [Phân quyền](../app/server/authorization.md).

### `Idempotency-Key` và chống gửi trùng lặp

Ứng dụng mặc định đăng ký `SubmissionProvider`, yêu cầu header `Idempotency-Key` trên các endpoint Repository chuẩn `createOne`, `updateOne` và `deleteOne` cũng như các thao tác ghi quản trị gốc (người dùng, vai trò, quyền truy cập mặc định):

- **Định dạng header:** `<dấu thời gian Unix mili giây 13 chữ số>.<UUID v4>`, có hiệu lực trong cửa sổ thử lại 24 giờ và tối đa vượt trước 1 phút so với thời gian server.
- **Phía client:** dùng `useSubmission({ scope })` từ `@nocobase/app-client` để thao tác bấm nút, nhấn Enter và thử lại dùng chung một khóa thao tác cùng mã băm SHA-256 của yêu cầu. Dùng `deriveSubmissionKey(groupKey, stepLabel)` cho thao tác ghi nhiều bước.
- **Phía server:** biên nhận được lưu nguyên tử trong bảng nội bộ `mutationReceipts` trên cùng kết nối cơ sở dữ liệu được quản lý. Yêu cầu phát lại trả về đúng phản hồi gốc kèm header `Idempotency-Replayed: true` sau khi kiểm tra lại xác thực, phân quyền và khả năng nhìn thấy kết quả hiện tại. Đối với các HTTP endpoint tùy chỉnh có tác dụng phụ, hãy dùng `executeIdempotentMutation()` từ `@nocobase/app-server/router`.
- **Các mã lý do lũy đẳng chuẩn:** `OPERATION_EXPIRED` (quá cửa sổ thử lại), `OPERATION_CONFLICT` (payload khác dưới cùng một khóa), `REPLAY_FORBIDDEN` (chính sách của người gọi hoặc phạm vi nhìn thấy bản ghi đã thay đổi trước khi phát lại) và `IDEMPOTENCY_UNAVAILABLE` (chưa tích hợp kho biên nhận).

## Yêu cầu phía client

Gọi `useApiClient()` trong thành phần React của ứng dụng để lấy trình khách đã cấu hình. Bên gọi độc lập có thể dùng `createApiClient({ baseURL })` từ `@nocobase/api-client`, khai báo gói đó làm phụ thuộc trực tiếp.

| API | Giá trị trả về / ràng buộc |
| --- | --- |
| `api.request<T>(options)` | `Promise<T>` chứa thân phản hồi đã phân tích |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | Trình khách từ xa cho các endpoint Repository server tương ứng |
| `ApiClientError` | Lỗi HTTP có cấu trúc mang mã trạng thái, `reason`, `domain`, `fieldViolations` và `requestId` |

Các tùy chọn yêu cầu gồm `path`, `method`, `query`, `headers`, `signal` và `credentials`. Dùng `json` cho body JSON hoặc `body` cho loại nội dung khác; không truyền cả hai cùng lúc. Phương thức mặc định là `GET`; `credentials` mặc định là `include`.

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` giữ nguyên vỏ `{ data, meta }`; tham số kiểu generic của TypeScript không xác thực payload lúc chạy. Lời gọi `repository()` từ xa đòi hỏi phải có endpoint server tương ứng đã đăng ký bằng `defineRepositoryApiRoutes()`; chỉ tạo bảng cơ sở dữ liệu không tự động mở nó qua HTTP.

## Các API HTTP và cấu hình phía server

| API | Mục đích |
| --- | --- |
| `defineApiRoutes(createRouter)` | Khai báo các route Hono dưới `/api` |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../app/server/routes.md) | Khai báo các endpoint dữ liệu Repository với Collection, hành động và chính sách tường minh |
| `defineRootRoutes(createRouter)` | Khai báo các route dưới gốc ứng dụng (ngoài `/api`) |
| `defineHttpMiddleware({ name, register })` | Đăng ký HTTP middleware có tên |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | Định nghĩa mục cấu hình server, siêu dữ liệu và quy tắc |
| `defaultAppConfigs({ section: factory })` | Kết hợp các mục cấu hình server |
| `config.get<T>(key)` | Đọc giá trị cấu hình đang có hiệu lực; có thể trả về `undefined` |
| `config.update(changes, options)` | Lưu các thay đổi cấu hình ghi được lúc chạy vào kho đang hoạt động |
| `config.reload()` | Nạp lại các nguồn cấu hình |

Xem [Routes](../app/server/routes.md), [Đọc và ghi với Repository](../app/database/repositories.md), [Mở rộng phía server](../plugins/extensions/server.md) và [Tham chiếu cấu hình](configuration.md).

## Tài liệu liên quan

- [Routes](../app/server/routes.md): hướng dẫn trọn vẹn về route server tùy chỉnh, middleware và endpoint Repository.
- [Yêu cầu API](../app/client/api-requests.md): gọi API từ client với `useApiClient()`, TanStack Query và `useSubmission()`.
- [Dependency injection container](../framework/dependency-injection.md): `ServiceContainer`, hook vòng đời `ServiceProvider` và DI phía client/server.
- [Service tokens](service-tokens.md): mục lục tra cứu các service token công khai của framework và plugin tích hợp sẵn.
- [Đọc và ghi với Repository](../app/database/repositories.md): `databaseManagerToken`, truy vấn, ghi dữ liệu, giao dịch và chính sách phân quyền của Repository.
- [Tham chiếu CLI](cli.md): các lệnh `pnpm nocobase`, bao gồm `openapi check` và `openapi export`.
