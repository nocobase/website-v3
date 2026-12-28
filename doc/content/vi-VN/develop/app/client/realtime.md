---
title: Đăng ký thời gian thực
metaDescription: "Sử dụng useRealtimeRefresh, refreshRealtimeQueries, useRealtimeReadiness, useRealtimeTopic và realtimeClientToken phía client trong NocoBase 3 theo từng bước: làm mới trang trực tiếp, loại bỏ điều kiện tranh chấp khi tải ban đầu, tái sử dụng trong dịch vụ ngoài React, cấu hình phía client, tạm ngắt ở tab nền và khôi phục resync."
---

Đăng ký thời gian thực (realtime) phía client trong NocoBase 3 tuân theo mô hình **máy chủ đẩy tín hiệu vô hiệu hóa gọn nhẹ, client tải lại qua HTTP có xác thực**. Client không cung cấp phương thức `publish()`. Container ứng dụng mặc định đăng ký singleton toàn cục khởi tạo theo nhu cầu `realtimeClientToken`, tích hợp sẵn tự động kết nối lại khi đổi phiên, vô hiệu hóa quyền trực tiếp và thanh trạng thái ngoại tuyến để các trang không bao giờ phải tự quản lý WebSocket thủ công.

> [!TIP]
> Mọi thao tác ghi nghiệp vụ và đọc snapshot dữ liệu chuẩn xác vẫn tiếp tục đi qua [Yêu cầu API](api-requests.md). Để khai báo chủ đề (topic) trên máy chủ, thực thi kiểm tra lại quyền ở cấp tài nguyên và phát tín hiệu sau khi giao dịch hoàn tất (commit), xem [Thời gian thực](../server/realtime.md).

## Bắt đầu nhanh: làm mới màn hình bằng `useRealtimeRefresh`

Đối với hầu hết các trang nghiệp vụ, việc nối cơ chế làm mới trực tiếp chỉ cần kết hợp `useRealtimeRefresh` và `refreshRealtimeQueries` từ `@nocobase/app-client`:

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          Thử kết nối lại cập nhật trực tiếp
        </button>
      )}
      {/* Kết xuất ordersQuery.data */}
    </div>
  );
}
```

### Ba quy tắc cốt lõi cần tuân thủ

1. **Luôn ghép TanStack Query với `refreshRealtimeQueries` thay vì gọi trực tiếp `invalidateQueries`**: nếu tín hiệu vô hiệu hóa tới trong khi một yêu cầu HTTP cũ vẫn đang bay trên mạng, `refreshRealtimeQueries()` sẽ chờ `query.promise` đang chạy kết thúc (tôn trọng `signal` của riêng nó mà không đột ngột hủy các bộ quan sát khác) rồi mới phát yêu cầu tải lại chính xác, ngăn phản hồi cũ ghi đè lên trạng thái mới hơn. Nếu lần làm mới gặp `ApiClientError` mã `401` hoặc `403`, hàm lập tức xóa dữ liệu nhạy cảm trong bộ nhớ đệm rồi ném lại lỗi.
2. **`refresh(signal)` phải trả về `Promise` thực của yêu cầu và không được nuốt lỗi**: các hàm callback nội tuyến được giữ ổn định bên trong qua `callbacksRef` nên không gây đăng ký lại liên tục, nhưng nếu truyền hàm kích hoạt đồng bộ không trả về `Promise` (như `useListData().reload` của mẫu mặc định) hoặc bắt lỗi rồi trả về `undefined`, bộ lập lịch sẽ không thể tuần tự hóa các lượt chạy chồng chéo, theo dõi trạng thái lỗi hay tự động thử lại.
3. **Tự động hiệu chuẩn `onReady` ban đầu**: sau khi gắn `useRealtimeRefresh`, việc nhận gói xác nhận `subscribed` đầu tiên từ máy chủ sẽ kích hoạt một lượt làm mới hiệu chuẩn để lấp khoảng trống giữa lần đọc HTTP đầu tiên và thời điểm gói đăng ký bắt đầu có hiệu lực. Để loại bỏ hoàn toàn việc gọi tải trùng lúc đầu, xem `useRealtimeReadiness` bên dưới.

### Gộp sự kiện chống dội, tạm dừng ở tab nền và tùy chọn thử lại

`useRealtimeRefresh(topic, refresh, options?)` hỗ trợ các tùy chọn phổ biến sau:

| Tùy chọn | Mặc định | Mô tả |
| --- | --- | --- |
| `enabled` | `true` | Truyền `false` hoặc `topic` rỗng (`null` / `undefined`) để tạm dừng và hủy đăng ký |
| `delayMs` | `100` | Cửa sổ chống dội (ms) để gộp các đợt sự kiện dồn dập trong thời gian ngắn |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | Thử lại theo lũy thừa khi gặp lỗi làm mới tạm thời (kèm độ lệch ngẫu nhiên `0.5..1.0x`) |
| `shouldRetry` | `isTransientRefreshError` | Mặc định thử lại với lỗi mạng, lỗi không phải `ApiClientError`, `<400`, `>=500`, `408` và `429`; dừng ngay với `401`, `403`, `404` và các lỗi 4xx khác |
| `refreshIntervalMs` | Tắt | Chu kỳ thăm dò hiệu chuẩn định kỳ tần suất thấp tùy chọn (bật theo yêu cầu khôi phục) |
| `onError` / `onStateChange` | — | Callback khi có lỗi làm mới và khi trạng thái bộ lập lịch thay đổi |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | Callback cho lỗi phân quyền đăng ký và thay đổi trạng thái đăng ký (độc lập với lỗi làm mới) |

Trong đối tượng trả về `{ status, stale, failures, error, lastSuccessfulRefresh, retry }`, `status` mang một trong các giá trị `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'`, và gọi `retry()` sẽ thử lại cả gói đăng ký bên dưới lẫn bộ lập lịch làm mới. Khi trang nằm ở tab nền, sự kiện đến chỉ đánh dấu trạng thái bẩn mà không gửi yêu cầu HTTP; khi quay lại tab hiện hành (`visibilitychange`), hệ thống chỉ xả một lượt làm mới đã gộp nếu từng có sự kiện chờ hoặc lỗi có thể thử lại trong lúc ẩn, còn khi có mạng trở lại (`online`) sẽ chủ động kiểm tra một lần. Khi đã rơi vào `'failed'`, các sự kiện thông thường tới sau sẽ không tự xóa trạng thái lỗi: cần khôi phục bằng cách gọi `retry()`, chờ chủ đề trở lại `onReady`, hoặc để lỗi tạm thời tự thử lại khi quay về tab hiện hành hay có mạng lại.

## Cách dùng nâng cao: điều kiện tranh chấp lúc tải đầu, sự kiện thô và mã ngoài React

### Loại bỏ điều kiện tranh chấp khi tải ban đầu với `useRealtimeReadiness`

Với những trang nhạy cảm cao về tính tức thời (như quản lý phân quyền hoặc hàng đợi nhận phiếu yêu cầu), hãy chặn lần tải snapshot HTTP ban đầu bằng `useRealtimeReadiness(topics, onRecovery?)` để truy vấn đầu tiên chỉ chạy sau khi toàn bộ các chủ đề xác nhận đã sẵn sàng:

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error('Không thể làm mới danh sách đơn hàng.', error);
    });
  }, [queryClient]);

  // Chờ xác nhận đăng ký; rơi về HTTP sau 1 giây (FALLBACK_MS) hoặc khi gặp sự cố kết nối, rồi chạy refresh khi khôi phục
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **Không bao giờ chặn vô thời hạn lần tải đầu**: nếu gói xác nhận không tới trong `1,000` ms (`FALLBACK_MS`), nếu kết nối đang ở `'reconnecting' | 'closed'`, hoặc nếu bất kỳ chủ đề nào báo lỗi đăng ký, `useRealtimeReadiness` lập tức trả về `true` để cho phép kết xuất bằng HTTP tiếp tục, rồi gọi `onRecovery()` ngay khi các gói đăng ký thiết lập hoặc khôi phục sau đó nhằm bắt kịp những cập nhật đã bỏ lỡ. Truyền mảng rỗng sẽ trả về `true` ngay lập tức.
- **Xử lý lỗi và sự kiện dồn dập**: khi kích hoạt `refreshRealtimeQueries()` trực tiếp từ `useRealtimeTopic`, luôn bắt lỗi từ chối (như `.catch(...)` ở ví dụ trên); nếu trang thường xuyên nhận đợt sự kiện dày đặc và cần gộp chống dội cùng thử lại lỗi tạm thời, hãy kết hợp với `createRealtimeRefresh` dưới đây.

### Nhận trực tiếp sự kiện thô và trạng thái kết nối

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**: nhận trực tiếp sự kiện thô từ máy chủ `{ type: 'event', eventId?, topic, payload, publishedAt }`, phù hợp cho cập nhật trạng thái cục bộ có mục tiêu hoặc phản hồi tương tác; hỗ trợ `{ enabled?, onReady?, onError?, onStateChange? }` với các callback nội tuyến ổn định.
- **`useRealtimeConnectionState()`**: đăng ký theo dõi trạng thái kết nối toàn cục `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` qua `useSyncExternalStore`.

### Module ngoài React và chia sẻ giữa nhiều bộ quan sát

Bên ngoài cây component React (chẳng hạn trong một `ServiceProvider` phía client, dịch vụ hộp thư trong ứng dụng hoặc module điều phối nhiều chủ đề), hãy dùng các hàm nền tảng độc lập framework do `@nocobase/app-client` xuất ra:

- Phân giải `realtimeClientToken` từ container để lấy `RealtimeClient` (cung cấp `watch(topic, options)`, `subscribe(topic, listener)`, `reconnect()`, `close()` và các phương thức lắng nghe trạng thái).
- Dùng `createRealtimeRefresh(refresh, options?)` để tái sử dụng cơ chế gộp sự kiện, nhận biết hiển thị tab và thử lại lũy thừa, đồng thời dùng `watchReadiness(realtime, topics, options?)` để phối hợp chốt sẵn sàng nhiều chủ đề; luôn hủy cả hai trình dọn dẹp khi thành phần chủ tắt.
- **Chia sẻ một đăng ký duy nhất**: khi nhiều component hoặc dịch vụ cùng đăng ký một chủ đề, client tự động chia sẻ **một gói đăng ký duy nhất trên máy chủ**; những bộ quan sát tham gia sau vào chủ đề đã sẵn sàng hoặc đang lỗi sẽ nhận `onReady` hoặc `onStateChange('error')` / `onError` bất đồng bộ thông qua `queueMicrotask`.

## Quản lý kết nối tích hợp sẵn, cấu hình và xử lý sự cố

### Tự động kết nối và các năng lực toàn cục tích hợp sẵn

- **Kết nối theo nhu cầu và tự động giải phóng**: `realtimeClientToken` do `CoreClientServiceProvider` đăng ký mặc định suy ra URL `/ws` cùng nguồn gốc từ `api.realtimeURL` hoặc `api.baseURL` (`http:` sang `ws:`, `https:` sang `wss:`). Không có kết nối WebSocket nào được mở cho đến khi có đăng ký đầu tiên; đóng đăng ký cuối cùng sẽ tự động giải phóng socket, và `app.shutdown()` sẽ dọn dẹp hoàn toàn.
- **Tự động kết nối lại khi đổi danh tính**: `AuthenticationProvider` theo dõi `[session?.user.id, session?.session.id]` và tự động gọi `realtime.reconnect()` khi đăng nhập, đăng xuất, chuyển tài khoản hoặc thay thế phiên do đặt lại mật khẩu mỗi khi realtime client đã được khởi tạo và còn đăng ký đang hoạt động. Quá trình kết xuất trang không bao giờ bị chặn chờ bắt tay WebSocket.
- **Vô hiệu hóa quyền và thanh trạng thái mạng tích hợp sẵn**: `AuthorizationServiceProvider` đăng ký các chủ đề thay đổi quyền ngay khi khởi động qua `watchReadiness()` và lập tức làm mới quyền trong bộ nhớ đệm khi có cập nhật hoặc khi khôi phục kết nối. Trong các bố cục yêu cầu xác thực, `<NetworkStatusBar />` hiển thị một thanh cảnh báo không chặn thao tác ở phía trên khi ngoại tuyến hoặc kẹt ở `'connecting' | 'reconnecting'` quá `3,000` ms (`NETWORK_STATUS_DELAY_MS`), kèm nút thử lại thủ công (gọi `realtime.reconnect()`) khi kết nối không ổn định.

### Cấu hình phía client, tạm ngắt ở tab nền và phân định mã lỗi

1. **Tùy chọn cấu hình phía client**: cấu hình `realtimeURL` (endpoint WebSocket tùy chỉnh) và `realtimeHiddenDisconnectMs` (thời gian chờ ngắt kết nối nhàn rỗi khi tab ẩn liên tục; mặc định `600,000` ms tức 10 phút, `0` để tắt) tại thời điểm chạy dưới `client.api` trong `config.yml`, được máy chủ nhúng trực tiếp khi phục vụ trang mà không cần build lại frontend. Bạn cũng có thể chỉnh giá trị mặc định trong mã nguồn tại `client/config/api.ts` (sửa mã nguồn cần build lại tài nguyên frontend).
2. **Duy trì kết nối ở tab hiện hành và tạm ngắt ở tab nền**: khi trang đang hiển thị, client gửi gói `ping` tầng ứng dụng mỗi 30 giây (quá thời gian chờ `pong` 10 giây sẽ kích hoạt kết nối lại); khi tab bị ẩn, `ping` chủ động từ trình duyệt tạm dừng (duy trì sống bằng nhịp tim nguyên bản từ máy chủ) cho đến khi tab ẩn liên tục đủ `realtimeHiddenDisconnectMs`, lúc này client ngắt về trạng thái `'idle'`, rồi tự kết nối lại và kích hoạt `onReady` khi quay về tab hiện hành hoặc có mạng trở lại.
3. **Kiểm tra hợp lệ chủ đề đồng bộ**: `watch()` và `subscribe()` kiểm tra tên chủ đề đồng bộ theo biểu thức `/^[a-z][a-z0-9:-]{0,127}$/`; chữ in hoa hoặc dấu gạch dưới sẽ **ném đồng bộ `RealtimeProtocolError('INVALID_TOPIC')`**.
4. **Lỗi đăng ký tạm thời so với vĩnh viễn**: chỉ `SUBSCRIPTION_TIMEOUT` (mặc định 10 giây), `AUTHORIZATION_TIMEOUT`, `AUTHORIZATION_BUSY`, `REALTIME_ERROR` và `SERVICE_CLOSED` mới tự động thử lại theo lũy thừa (mặc định 5 lần, từ 1 giây đến 30 giây có độ lệch ngẫu nhiên); `FORBIDDEN`, `TOPIC_NOT_FOUND`, `TOPIC_CLOSED` và `AUTHENTICATION_REQUIRED` là lỗi vĩnh viễn, giữ nguyên ở trạng thái `'error'` cho đến khi gọi `retry()` tường minh hoặc thay đổi phiên kích hoạt kết nối lại.
5. **Khôi phục `resync` từ máy chủ và kiểm thử đơn vị**: khi máy chủ gửi khung `{ type: 'resync' }` (ví dụ sau khi Redis broker trên phiên bản Enterprise kết nối lại), client tự động hủy socket cũ, kết nối lại có độ lệch ngẫu nhiên, xác nhận lại mọi chủ đề và phát các lượt làm mới hiệu chuẩn `onReady`. Trong kiểm thử Vitest, phân giải `realtimeClientToken` từ container ứng dụng kiểm thử để giả lập `watch`, hoặc dựng `createRealtimeClient` từ `@nocobase/realtime/client` với WebSocket giả lập nhằm kiểm thử gộp sự kiện chống dội, xóa bộ nhớ đệm khi gặp 401/403 và cơ chế dự phòng sẵn sàng sau 1 giây.

## Tài liệu liên quan

- [Thời gian thực](../server/realtime.md): khai báo chủ đề phía máy chủ, kiểm tra lại quyền ở cấp tài nguyên, phát tín hiệu sau khi commit và mở rộng Redis trên bản Enterprise
- [Yêu cầu API](api-requests.md): `useApiClient`, yêu cầu Repository, TanStack Query và gửi biểu mẫu
- [Dịch vụ và container](services-and-container.md): `ServiceProvider` phía client, phân giải token trong container và vòng đời khởi động/tắt
- [Cấu hình](configuration.md): giá trị mặc định trong `client/config/` và ranh giới mục `client` trong `config.yml`
- [Xác thực và phân quyền](auth.md): theo dõi trạng thái phiên ở frontend và làm mới phân quyền theo thời gian thực
- [Service token](../../reference/service-tokens.md): tra cứu nhanh đường dẫn import cho các token lõi phía client và server
