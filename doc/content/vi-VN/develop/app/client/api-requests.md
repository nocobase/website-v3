---
title: Yêu cầu API
metaDescription: "Gọi endpoint tùy chỉnh, phản hồi dạng luồng và Repository bằng useApiClient trong NocoBase 3, kết hợp TanStack Query, useListData của mẫu mặc định và resolveListState với bảng đồng bộ URL, đồng thời xây dựng cơ chế gửi biểu mẫu lũy đẳng với useSubmission, FeedbackForm, useToaster, createUuid và copyText."
---

Phía client của NocoBase 3 kết hợp `@nocobase/api-client`, TanStack Query tích hợp sẵn, các hook danh sách đồng bộ URL và bộ điều khiển gửi biểu mẫu lũy đẳng (idempotent) để việc tải dữ liệu, làm mới liên màn hình, chống gửi trùng lặp và phản hồi lỗi cùng tuân theo một quy ước thống nhất.

## Gửi yêu cầu với API Client

### Endpoint tùy chỉnh, phản hồi dạng luồng và thao tác Repository

Phân giải singleton toàn cục `apiClientToken` bên trong component bằng `useApiClient()` từ `@nocobase/app-client`. Mặc định nó thiết lập `baseURL = config.get('api.baseURL') ?? resolveAppUrl('/api')`, `credentials: 'include'` và tự động gửi kèm `Accept-Language: i18n.getLocale()` trên mọi yêu cầu.

`ApiClient` cung cấp ba giao diện gửi yêu cầu:

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. Route HTTP tùy chỉnh (mặc định GET và Accept: application/json; tự đặt Content-Type cho json)
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. Phản hồi dạng luồng (mặc định Accept: text/event-stream; ném ApiClientError khi không OK, mã 204 hoặc thiếu body)
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. API Repository (POST /<collection>/<action>, tự động bóc lớp response.data)
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany trả về RemoteRepositoryQuery triển khai đồng thời PromiseLike<Order[]> và AsyncIterable<Order> dạng NDJSON
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// Đọc luồng NDJSON (Accept: application/x-ndjson); không trộn await với for await và không duyệt hai lần (ném QUERY_ALREADY_CONSUMED)
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// Thao tác ghi hỗ trợ idempotencyKey (header Idempotency-Key) và kiểm soát đồng thời lạc quan ifVersion
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Giao hàng ưu tiên' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` hỗ trợ đầy đủ 9 thao tác (`findMany`, `findOne`, `aggregate`, `groupBy`, `count`, `exists`, `createOne`, `updateOne`, `deleteOne`) và kết hợp tốt với các hàm dựng từ `@nocobase/repository-input` (`buildFilter`, `buildSelect`, `buildSort`, `buildAggregate`, `buildCreateValues`, `buildUpdateValues`).

### ApiClientError, phản hồi toast và hàm hỗ trợ URL

- **Thuộc tính của `ApiClientError`**: các phản hồi ngoài dải 2xx sẽ ném ra `ApiClientError` với `status`, `payload`, `reason` (`payload.error.reason`), `domain`, `requestId` (`x-request-id` hoặc `payload.error.requestId`) và `retryAfter` (`retry-after`).
- **Phản hồi toast tiêu chuẩn**: gọi `useToaster()`, giao diện này **chỉ cung cấp `show(options)` và `close(id)`** (không có các hàm rút gọn như `toaster.success()` hay `toaster.error()`). Kết hợp toast lỗi với `errorToastOptions(error)` để tự động đính kèm `requestId`:

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// Thông báo thành công
toaster.show({ type: 'success', title: t('orders.saved') });

// Thông báo lỗi
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **Phân giải URL**: `@nocobase/app-client` xuất `resolveAppBase()` (đọc `app.basePath` từ `<script id="nocobase-runtime-config">`), `resolveAppUrl(path)` và `resolveAssetUrl(path)` (tôn trọng `BASE_URL` tuyệt đối của CDN).

## Truy vấn dữ liệu, trạng thái danh sách và lưu trạng thái trên URL

### TanStack Query và làm mới liên màn hình với useListData của mẫu mặc định

`<AppClientProviders>` gắn `<QueryClientProvider>` ở lớp trong cùng bao quanh các route với cấu hình `APP_QUERY_DEFAULTS` (`{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`) và tự động đặt lại sạch sẽ mỗi khi phiên làm việc đang hoạt động thay đổi. Bạn có thể kết hợp `useQuery` và `useApiClient` cùng `refreshRealtimeQueries` ở tài liệu [Đăng ký thời gian thực](realtime.md).

Mẫu mặc định cũng cung cấp `#hooks/use-list-data` và `#hooks/use-data-changes` với cơ chế **đồng bộ liên màn hình** tích hợp sẵn (thay thế cho việc tự truyền `<Outlet context={{ reload }} />`):

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// Trang danh sách và trang chi tiết dùng chung phạm vi (scopes)
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// Phát thông báo thay đổi sau khi lưu: màn hình một phạm vi cập nhật trực tiếp từ results; màn hình giao nhau sẽ hợp nhất hoặc tải lại (trì hoãn khi không hoạt động)
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` xóa dữ liệu `data` trong bộ nhớ đệm khi gặp mã phản hồi `401`, `403` và `404` để dữ liệu cũ hoặc bản ghi không còn quyền xem không bao giờ lưu lại trên màn hình.

### Ánh xạ đầy đủ trạng thái danh sách với resolveListState

`resolveListState(snapshot, rowCount, filtered)` từ `@nocobase/app-client` quy gọn trạng thái truy vấn thành 8 giá trị xác định (`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`), đi cặp cùng `listStateShowsData(state)` và `<ListFeedback>` (`#components/list-feedback`).

**Khác biệt về cấu trúc snapshot**: `resolveListState` yêu cầu đối tượng `ListSnapshot` (`{ data?, error?, isPending?, isFetching?, isPlaceholderData? }`). Bạn có thể truyền trực tiếp kết quả từ TanStack Query, nhưng phải **ánh xạ tường minh `isPending`** khi sử dụng `useListData` của mẫu mặc định (vì hook này trả về `{ data, loading, error }`):

```ts
import { resolveListState } from '@nocobase/app-client';

// Với TanStack Query
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// Với useListData của mẫu mặc định
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### Lưu bộ lọc, phân trang và sắp xếp trên URL

Mẫu mặc định cung cấp `#hooks/use-list-location` (`{ params, setParams, active }` dựa trên `useRouteSearches()`) và `#hooks/use-table-url-state`:

- `useTableUrlState` đồng bộ các khóa `TABLE_URL_KEYS` (`['page', 'pageSize', 'sort', 'order', 'orderBy']`), hỗ trợ `sortFormat: 'sort-order' | 'orderBy'` và `defaultSorting`.
- Trang nằm ngoài phạm vi (chẳng hạn sau khi xóa dòng cuối cùng trên trang cuối) được tự động hiệu chỉnh trong khi vẫn giữ nguyên bộ lọc, giới hạn tối đa 2 lần thử cho mỗi ngữ cảnh trước khi phát ra `ListRecoveryError`.
- Trang chi tiết con sử dụng `useAncestorSearch(pathname, publicKeys)` để quay về danh sách cha mà giữ nguyên tham số truy vấn.

## Gửi biểu mẫu an toàn và phản hồi tương tác

### Chống gửi trùng lặp với useSubmission và Idempotency-Key

Sử dụng `useSubmission({ scope, timeoutMs? })` (mặc định `30_000` ms) từ `@nocobase/app-client` cho các biểu mẫu ghi dữ liệu. Hook này tạo khóa thao tác an toàn cho HTTP qua `createOperationKey()` và mã băm SHA-256 của dữ liệu đầu vào bằng `@noble/hashes/sha2.js` (tránh phụ thuộc `crypto.subtle` vốn chỉ chạy trên HTTPS), đồng thời chỉ lưu `{ key, digest }` trong `sessionStorage`:

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // Luôn kiểm tra hợp lệ phía client TRƯỚC KHI gọi submission.run()!
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

Tệp `server/providers/submission.ts` của mẫu mặc định kết nối sẵn `repositoryIdempotencyToken` (`required: true`) và tự động dọn biên nhận ghi dữ liệu hết hạn mỗi giờ. Các thao tác ghi nhiều bước có thể dẫn xuất khóa xác định theo từng bước bằng `deriveSubmissionKey(key, label)`.

### Cơ chế khôi phục, bảo toàn bản nháp và xác nhận kết quả

Cần ghi nhớ ba quy tắc của `useSubmission`:

1. **Kiểm tra hợp lệ trước khi gọi `run()`**: nếu hàm `execute` kết thúc bình thường (bao gồm cả `return undefined`), trạng thái `pending` sẽ bị xóa ngay lập tức và mục trong `sessionStorage` bị loại bỏ. Không bao giờ đặt kiểm tra hợp lệ phía client kèm lệnh `return` sớm bên trong `execute`, nếu không một lần thử khôi phục có thể làm mất khóa lũy đẳng đang lưu.
2. **`recovering` và các ngoại lệ xóa trạng thái trên lỗi 4xx**: tham số callback thứ tư `recovering: boolean` cho biết có đang phát lại một kết quả chưa xác định từ trước hay không. Khi gặp `ApiClientError`, `pending` chỉ tự động được xóa **khi `!recovering` VÀ `400 <= status < 500` VÀ `reason` không nằm trong `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']`**. Mọi lỗi khác (`SubmissionTimeoutError`, 5xx, lỗi mạng hoặc lỗi 4xx trong lúc khôi phục) đều giữ nguyên `pending` cùng bản nháp biểu mẫu cho tới khi gửi lại hoặc giải quyết qua `submission.acknowledgeOutcome('committed' | 'not-committed')`.
3. **Chặn xung đột**: chỉnh sửa dữ liệu đầu vào khi một kết quả `pending` chưa được giải quyết sẽ ném ra `PendingSubmissionError` cho đến khi lần gửi trước được xử lý xong.

### Sử dụng FeedbackForm và usePendingFeedback

- **`<FeedbackForm>` (`#components/feedback-form`)**: bọc `FormFeedback` và `formFeedbackErrors`, ánh xạ `error.payload.error.fieldViolations` từ máy chủ tới các trường nhập liệu tương ứng, đặt tiêu điểm vào trường không hợp lệ đầu tiên theo thứ tự DOM (gọi `field.reveal?.()`), liên kết `values` và `savedValues` với hộp thoại xác nhận hủy thay đổi tự động của `RouteOverlay`, đồng thời phát sự kiện `nocobase:form-submit` để ngăn đóng lớp phủ giữa chừng khi yêu cầu đang chạy.
- **`usePendingFeedback(busy, identity?)` và `<PendingButton>`**: trì hoãn hiển thị vòng xoay tải `300ms` để tránh nhấp nháy, bật cờ `longWaiting: true` sau `10,000ms` và đặt lại đồng bộ mỗi khi `busy` hoặc `identity` thay đổi.

## Tiện ích trình duyệt an toàn cho HTTP và mạng nội bộ LAN

Các API trình duyệt `crypto.randomUUID()` và `navigator.clipboard.writeText()` đòi hỏi ngữ cảnh bảo mật (HTTPS hoặc `localhost`) và sẽ lỗi trên các địa chỉ HTTP trong mạng LAN. Hãy dùng các hàm hỗ trợ an toàn từ `@nocobase/app-client` để thay thế.

### Tạo UUID bằng createUuid

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // dựa trên crypto.getRandomValues, hoạt động cả trên HTTP thuần
```

### Sao chép văn bản an toàn với copyText

`copyText(text, { container? })` ưu tiên dùng `navigator.clipboard.writeText` và tự động dự phòng đồng bộ trên HTTP sang một thẻ `<textarea>` ẩn cùng `document.execCommand('copy')` bên trong hộp thoại đang mở (hoặc `container`), đồng thời khôi phục lại tiêu điểm và vùng chọn trước đó:

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## Xác minh và kiểm thử

Nên bao phủ bốn kiểm tra sau trong bài kiểm thử tích hợp và kiểm thử đơn vị:

1. **Chu trình lưu và khôi phục trạng thái URL**: bộ lọc, sắp xếp và số trang được giữ trên tham số truy vấn URL, còn nguyên sau khi vào trang chi tiết rồi quay lại, và tự co về trang hợp lệ khi xóa mục cuối cùng trên trang cuối.
2. **Trạng thái danh sách**: xác nhận các mã `401`, `403`, `500`, danh sách trống và bộ lọc không có kết quả ánh xạ đúng sang giá trị `resolveListState` kỳ vọng, đồng thời xóa sạch dữ liệu cũ khi gặp `401/403`.
3. **Gửi lũy đẳng và khôi phục**: mô phỏng `503 REQUEST_TIMEOUT` hoặc phản hồi bị ngắt để chắc chắn bản nháp và trạng thái `pending` được giữ lại, lần thử lại tái sử dụng chính xác `Idempotency-Key`, và thành công thì dọn sạch `sessionStorage`.
4. **Tương thích HTTP thuần**: xác minh `createUuid()` cùng nhánh dự phòng của `copyText()` hoạt động bên ngoài ngữ cảnh bảo mật và báo kết quả qua `toaster.show(...)`.

## Tài liệu liên quan

- Định nghĩa route server, kiểm tra Zod và `executeIdempotentMutation`: [Định tuyến](../server/routes.md)
- Định dạng phản hồi, mã lỗi, phân trang và tiêu đề `Idempotency-Key`: [Đặc tả HTTP API](../../reference/http-api.md)
- Tự động làm mới bộ nhớ đệm TanStack Query từ sự kiện chủ đề WebSocket: [Đăng ký thời gian thực](realtime.md)
- Trạng thái phiên phía client và kiểm tra quyền quanh các lời gọi API: [Xác thực và phân quyền](auth.md)
