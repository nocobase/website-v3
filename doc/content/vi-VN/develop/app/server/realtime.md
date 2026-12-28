---
title: Thời gian thực
metaDescription: "Hướng dẫn từng bước sử dụng @nocobase/realtime và realtimeServiceToken trên server NocoBase 3: khai báo topic và phát tín hiệu sau khi commit giao dịch trong hai bước, áp dụng tái phân quyền tài nguyên động và ngắt phiên, giữ kết nối qua proxy Nginx, cấu hình giới hạn trong config.yml và phát tán liên instance với Redis bản Enterprise."
---

Khi dữ liệu ở backend thay đổi và các trang đang mở trên trình duyệt cần cập nhật kịp thời, hãy dùng `@nocobase/realtime` để đẩy tín hiệu làm mất hiệu lực cache gọn nhẹ (hoặc bản chụp thay thế được) tới các kết nối đang đăng ký, giúp frontend tải lại dữ liệu mới nhất qua các endpoint HTTP có phân quyền.

Khi `options.websocket` không được tùy biến, bản mẫu mặc định tự động nối sẵn `RealtimeProvider` (đi kèm broker `inMemory` đơn tiến trình tích hợp sẵn) và endpoint nâng cấp kết nối `/ws`. **Trong quá trình phát triển, bạn không cần cấu hình thêm: chỉ cần resolve `realtimeServiceToken` và sử dụng ngay lập tức.**

> [!TIP]
> Thông điệp thời gian thực được thiết kế có chủ đích theo hướng **một chiều từ server tới client, nỗ lực tối đa (best-effort) và không lưu trữ bền vững**. Tuyệt đối không đưa trường nhạy cảm hoặc toàn bộ đối tượng nghiệp vụ vào payload đẩy xuống. Với sự kiện miền bền vững gắn nguyên tử với giao dịch cơ sở dữ liệu, hãy xem [Message broker](message-broker.md); với tác vụ bất đồng bộ hoặc lịch chạy định kỳ, hãy xem [Tác vụ nền](jobs.md) và [Hàng đợi](queues.md); với việc đăng ký trên trình duyệt và tải lại có chống dội (debounce), hãy xem [Đăng ký thời gian thực](../client/realtime.md).

## Bắt đầu nhanh: hoàn thiện chu trình đẩy tín hiệu trong hai bước

Trong NocoBase 3, client không thể đăng ký vào các topic chưa khai báo và bị cấm gửi khung `publish` (giao thức sẽ từ chối với mã `PUBLISH_FORBIDDEN`). Ở phía server, bạn chỉ cần hai bước để hoàn thiện trọn vẹn chu trình.

### Bước 1: Khai báo topic trong `ServiceProvider.boot()`

Resolve `realtimeServiceToken` từ `@nocobase/app-server/realtime`, khai báo các topic trong giai đoạn `boot()` của ứng dụng và đóng các handle của chúng trong `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // Topic phát quảng bá: trả về publish(payload), gửi tới mọi client được phép đang đăng ký topic này
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // Topic theo từng người dùng: yêu cầu chủ thể đã xác thực và trả về publishFor(userId, payload)
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **Quy tắc đặt tên và xung đột**: tên topic phải bắt đầu bằng chữ cái thường, dài tối đa 128 ký tự và chỉ chứa chữ cái thường, chữ số, dấu hai chấm `:` và dấu gạch ngang `-` (`/^[a-z][a-z0-9:-]{0,127}$/`; chữ hoa hoặc dấu gạch dưới sẽ ném `INVALID_TOPIC`). Mọi mẫu tên trùng khớp hoặc chồng chéo với topic hay họ topic đã đăng ký sẽ ném `TOPIC_ALREADY_REGISTERED`.
- **Đóng handle**: gọi `close()` sẽ hủy đăng ký định nghĩa và gửi khung `unsubscribed` tới các client đang kết nối. Những lần gọi publish sau đó qua handle này sẽ ném `TOPIC_CLOSED`.

### Bước 2: Phát tín hiệu sau khi giao dịch cơ sở dữ liệu commit

Tín hiệu làm mới thời gian thực phải được gửi **sau khi** giao dịch cơ sở dữ liệu đã commit. Nếu gửi sớm hơn, trình duyệt tải lại ngay có thể đọc phải dữ liệu cũ chưa commit, hoặc làm mới không cần thiết sau khi giao dịch bị rollback.

Hãy phát tín hiệu bên trong callback `tx.afterCommit(...)` của kết nối giao dịch và bắt lỗi broker ngay trong callback để sự cố đẩy tín hiệu phụ trợ không bao giờ làm hỏng thao tác nghiệp vụ đã commit:

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Phát tín hiệu làm mới thời gian thực thất bại');
    }
  });
});
```

Hãy nhớ ba ranh giới sau khi phát tín hiệu:

1. **Chỉ dùng `afterCommit` trên kết nối giao dịch**: đăng ký trên kết nối gốc sẽ chạy ngay lập tức và không được `await`. Bất cứ khi nào công việc cần đợi giao dịch ngoài commit, hãy đăng ký trên handle giao dịch `tx.afterCommit(...)` (xem [Giao dịch](../database/transactions.md)).
2. **Kiểm tra JSON nghiêm ngặt đồng bộ và giới hạn 64 KiB**: `publish()` và `publishFor()` kiểm tra payload một cách đồng bộ trước ranh giới bất đồng bộ đầu tiên (từ chối ngay cả khi không có client nào đăng ký). Các giá trị như `undefined`, `NaN`, `Infinity`, đối tượng `Date`, tham chiếu vòng và mảng thưa sẽ ném `INVALID_PAYLOAD`, và mỗi khung sau mã hóa không được vượt quá `65,536` byte (`REALTIME_MAX_MESSAGE_BYTES`). Truyền `parsePayload` khi bạn cần phân tích hoặc kiểm tra theo quy tắc miền nghiệp vụ.
3. **Không bao giờ bỏ qua bước phát tín hiệu dựa trên số lượng kết nối cục bộ**: `realtime.subscriptionCount(topic)` chỉ đếm kết nối trong **tiến trình hiện tại** và tuyệt đối không được dùng để quyết định bỏ qua phát tín hiệu khi triển khai nhiều instance.

## Nâng cao: phân quyền tài nguyên động, gộp tín hiệu và ngắt phiên

### Topic động theo ID tài nguyên và tái phân quyền (`defineTopicFamily`)

Khi mỗi bản ghi nghiệp vụ cần kênh riêng (ví dụ `orders:detail:ord-1001`), hãy dùng `defineTopicFamily(pattern, options)`:

```ts
const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// Định dạng tên topic cụ thể: 'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// Phát tín hiệu làm mới tới kênh của đơn hàng đó sau khi commit
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **Ràng buộc mẫu tên và đối tượng nhận**: `defineTopicFamily` chỉ hỗ trợ `audience: 'public'`. Mỗi biến giữ chỗ `{paramName}` phải chiếm trọn một phân đoạn ngăn cách bởi dấu hai chấm và không được nằm ở phân đoạn `0` (`{domain}:list` và `orders:detail-{orderId}` đều không hợp lệ). Giá trị tham số lúc chạy phải khớp `/^[a-z0-9-]+$/`.
- **Phân quyền hai pha lúc đăng ký và lúc phân phối**: `authorize` chạy không chỉ khi client đăng ký, mà còn **trước mỗi lần phân phối sự kiện** tới đăng ký đó (hãy tái sử dụng cùng chính sách phân quyền với endpoint HTTP xem chi tiết tương ứng). Nếu hàm trả về `false`, ném lỗi hoặc hết thời gian chờ, server sẽ từ chối phân phối và tự động gỡ bỏ đăng ký.
- **Luôn truyền tiếp `signal`**: khi `authorize` quá thời gian chờ (mặc định 5 giây), lượt thử hiện tại bị từ chối ngay, nhưng Promise nền chưa kết thúc vẫn chiếm một khe đồng thời toàn cục (`maxConcurrentAuthorizations`) cho đến khi chạy xong. Các truy vấn phía dưới phải tôn trọng `signal` được truyền vào.

### Lựa chọn giữa `delivery: 'all'` và `'latest'`

- **`delivery: 'all'` (mặc định)**: phân phối từng sự kiện đúng thứ tự. Hãy giữ mặc định `'all'` khi client cần ID bản ghi trong payload để làm mới đích danh, hoặc khi thông điệp đại diện cho dòng log hay thay đổi gia tăng (delta).
- **`delivery: 'latest'`**: trong khi sự kiện trước của một đăng ký chưa kịp gửi đi, payload mới hơn sẽ ghi đè payload cũ đang xếp hàng, giảm áp lực ngược trên các kết nối chậm. Chỉ dùng tùy chọn này cho tín hiệu làm mới toàn bộ danh sách (như `{ changed: true }`) hoặc bản chụp đầy đủ có thể thay thế của một tài nguyên đơn lẻ.

### Chủ động ngắt kết nối người dùng hoặc phiên

Khi logic nghiệp vụ cần thu hồi kết nối trực tuyến ngay lập tức, hãy gọi các phương thức kiểm soát phiên trên `RealtimeService`:

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// Ngắt mọi socket của người dùng này trong tiến trình hiện tại, và phát tán sang các nút khác ở chế độ Redis bản Enterprise
const localUserSockets = await realtime.disconnectUser(userId);

// Chỉ ngắt các socket trực tuyến gắn với một sessionId cụ thể
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- Các plugin xác thực và người dùng đã tự động gọi `disconnectUser` khi vô hiệu hóa tài khoản, xóa người dùng hoặc đặt lại mật khẩu. Để buộc đăng xuất ngay một phiên đăng nhập đơn lẻ, hãy gọi tường minh `disconnectSession(sessionId)` (hoặc dựa vào cơ chế tái kiểm tra phiên định kỳ như phương án dự phòng).
- Các socket khớp điều kiện sẽ đóng với mã trạng thái WebSocket `1001`. Giá trị trả về luôn là số lượng socket đã đóng trong **tiến trình hiện tại**. Ở chế độ nhiều instance, nếu việc phát tán lệnh điều khiển thất bại, lời gọi sẽ reject sau khi hoàn tất ngắt kết nối cục bộ, và các nút chưa nhận được lệnh vẫn sẽ cắt kết nối qua cơ chế tái kiểm tra phiên bền vững.

## Triển khai production, giới hạn cấu hình và mở rộng bằng Redis bản Enterprise

### Reverse proxy, kiểm tra cùng nguồn gốc và giữ kết nối

Endpoint nâng cấp mặc định là `/ws` (`REALTIME_WEBSOCKET_PATH`). Khi định tuyến `/ws` qua Nginx, Caddy hoặc bộ cân bằng tải đám mây, bạn bắt buộc bật HTTP/1.1 và chuyển tiếp các header nâng cấp cùng nguồn gốc ban đầu; nếu không yêu cầu sẽ thất bại với `403` hoặc kết nối bị ngắt sớm:

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

- **Bắt tay và bảo vệ cùng nguồn gốc (same-origin)**: yêu cầu HTTP thuần `GET /ws` trả về `426 Upgrade Required`. Header `Origin` của trình duyệt phải khớp với nguồn gốc phân giải từ `Host` và `X-Forwarded-Proto`; sai lệch sẽ trả về `403`.
- **Heartbeat gốc và tái kiểm tra phiên phân tán thời điểm**: tầng truyền tải gửi khung WebSocket `ping` gốc mỗi 30 giây để phát hiện đầu cuối đã mất kết nối, nên không cần tự làm heartbeat ở tầng ứng dụng. Các kết nối đã xác thực sẽ tái kiểm tra phiên bền vững trên server theo các khoảng thời gian rải đều trong `sessionCheckIntervalMs` (mặc định 30 giây) và đóng bằng mã `1008` nếu phiên đã hết hạn, bị thu hồi hoặc kiểm tra thất bại.
- **Ranh giới thông tin xác thực**: trình phân giải chủ thể mặc định không gia hạn phiên, bỏ qua cookie cache và loại trừ tường minh các thông tin xác thực cấp phát tự động như API key hay `runToken` của Agent, vốn không đại diện cho phiên thời gian thực trên trình duyệt.

### Cấu hình và các giới hạn cốt lõi (`config.yml`)

Bản mẫu mặc định đăng ký `defineRealtimeConfig()` trong `server/config/realtime.ts` (không có biến môi trường riêng tích hợp sẵn và được cấu hình qua `config.yml` tại thư mục gốc ứng dụng; các khóa cũ `realtime.adapter`, `realtime.redis` và `realtime.broker.namespace` sẽ báo lỗi xác thực ngay). Các tùy chọn thường tinh chỉnh gồm:

| Đường dẫn cấu hình | Mặc định | Mô tả |
| --- | --- | --- |
| `realtime.namespace` | Tên ứng dụng (mặc định `default`) | Namespace logic cô lập các kênh phát tán giữa nhiều ứng dụng trên cụm dùng chung |
| `realtime.broker.adapter` | `'inMemory'` khi bỏ qua `broker` | Tên adapter của broker; bắt buộc khi khai báo tường minh `broker` |
| `realtime.broker.setupTimeoutMs` | `5000` | Thời gian chờ kết nối broker ban đầu (ms) |
| `realtime.authorizationTimeoutMs` | `5000` | Thời gian chờ cho mỗi callback `authorize` (ms) |
| `realtime.sessionCheckIntervalMs` | `30000` | Cửa sổ tái kiểm tra phiên phân tán thời điểm cho các kết nối đã xác thực (ms) |
| `realtime.limits.maxConnections` | `10000` | Số kết nối WebSocket đồng thời tối đa trên mỗi instance |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | Số lượng đăng ký đồng thời tối đa trên mỗi kết nối (tính cả các lượt phân quyền đang chờ) |

Các giới hạn an toàn kết nối khác đã có giá trị mặc định an toàn sẵn (khung đơn tối đa `65,536` byte và không thể vượt quá giới hạn giao thức; `64` thông điệp chờ gửi mỗi kết nối; bộ đệm gửi `1 MiB` mỗi kết nối; `256` lượt phân quyền đồng thời toàn cục; hàng đợi `2,048` lượt phân quyền đang chờ; cửa sổ khử trùng lặp `10,000` sự kiện gần nhất) và có thể siết chặt thêm trong `realtime.limits` khi cần.

### Triển khai nhiều instance: chuyển sang phát tán liên instance với Redis bản Enterprise

> [!NOTE]
> Khả năng phát tán qua Redis Pub/Sub giữa nhiều instance được cung cấp bởi plugin bản Enterprise `@nocobase/app-plugin-realtime-redis`. Bản mẫu Community và Professional không bao gồm plugin này; bản mẫu Enterprise cài sẵn nhưng chưa bật, nên bạn phải đăng ký tường minh trong `server/plugins.ts` trên mọi instance trước khi sử dụng.

Bước 1: Đăng ký plugin trong `server/plugins.ts`:

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...các plugin khác
]);

export default serverPlugins;
```

Bước 2: Bật `adapter: redis` trong `config.yml` tại thư mục gốc của ứng dụng (chuỗi YAML mang giá trị nguyên văn và không tự động mở rộng `${...}`; hãy nạp bí mật qua quyền hạn tệp hạn chế, kho cấu hình hoặc ánh xạ biến môi trường riêng của ứng dụng, tuyệt đối không commit mật khẩu thật vào kho mã nguồn):

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

Bốn ràng buộc quan trọng khi chạy Redis broker trên production:

- **Chỉ hỗ trợ Redis standalone**: truyền `connection.sentinels` hoặc `connection.cluster` sẽ ném `TypeError`.
- **Tham số an toàn không thể ghi đè, không âm thầm fallback**: plugin bắt buộc `lazyConnect: true`, `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `autoResubscribe: false` và `autoResendUnfulfilledCommands: false`. Giá trị xung đột hoặc lỗi kết nối sẽ báo lỗi trực tiếp và không bao giờ âm thầm rơi về `inMemory`.
- **Cô lập kênh và giới hạn payload**: tất cả các instance của cùng một ứng dụng dùng chung một kênh Pub/Sub `nocobase:realtime:${namespace}` với giới hạn gói tin `128 KiB`. Vì chỉ số `db` của Redis không cô lập Pub/Sub, các môi trường khác nhau dùng chung một máy chủ Redis phải đặt `realtime.namespace` khác nhau (kết hợp Redis ACL và cô lập mạng).
- **Kết nối lại và khôi phục `resync`**: sau khi Redis mất kết nối, kết nối lại và đăng ký lại kênh thành công, server sẽ gửi khung `{ type: 'resync' }` tới mọi client đang kết nối. Các client chủ động ngắt kết nối, kết nối lại kèm độ trễ ngẫu nhiên (jitter), tái phân quyền các đăng ký và tải lại dữ liệu chuẩn qua HTTP trong `onReady` để bù lại mọi tín hiệu bị bỏ lỡ trong thời gian gián đoạn.

### Gỡ lỗi, kiểm thử đơn vị và đường dẫn WebSocket tùy chỉnh

- **Chẩn đoán lúc chạy và xả hàng đợi**: gọi `realtime.diagnostics()` để kiểm tra số lượng kết nối, số lượng đăng ký, mức sử dụng phân quyền đồng thời, bộ đếm gộp/phân phối và `brokerState` (không làm lộ dữ liệu người dùng hay payload). Gọi `realtime.flush()` để chờ hàng đợi phân phối cục bộ của tiến trình hiện tại xả xong (không chờ xác nhận từ trình duyệt).
- **Kiểm thử đơn vị thuần túy**: không cần khởi động socket server thật, bạn có thể import trực tiếp `createRealtimeService({ namespace: 'test' })` từ `@nocobase/realtime/server`, gọi `setup()` và kết hợp với `ws` stub trên bộ nhớ để chạy `connect()`, `subscribe()`, `publish()` và `flush()`, qua đó kiểm chứng từ chối phân quyền, gộp tín hiệu và mã đóng kết nối của `disconnectUser()`.
- **Đường dẫn WebSocket tùy chỉnh**: khi bạn cần một giao thức độc lập ngoài `/ws`, hãy resolve `webSocketRegistryToken` từ `@nocobase/app-server/application` để đăng ký đường dẫn chính xác (các client không phải trình duyệt thiếu header `Origin` sẽ nhận `401` nếu bỏ qua header `Authorization`). Chỉ việc truyền tường minh `options.websocket` vào `Application` để tự tiếp quản nâng cấp cấp thấp mới vô hiệu hóa đồng thời `RealtimeProvider`, route `/ws` và `webSocketRegistryToken` mặc định.

## Tài liệu liên quan

- [Đăng ký thời gian thực](../client/realtime.md): `useRealtimeRefresh`, `refreshRealtimeQueries` và khôi phục sau ngắt kết nối phía trình duyệt
- [Giao dịch](../database/transactions.md): callback sau commit `tx.afterCommit` và ranh giới giao dịch
- [Message broker](message-broker.md): sự kiện miền bền vững gắn nguyên tử với giao dịch cơ sở dữ liệu và tiêu thụ lũy đẳng
- [Tác vụ nền](jobs.md): tác vụ bất đồng bộ chạy một lần và thực thi tác vụ định kỳ
- [Hàng đợi](queues.md): điều tiết tải thông lượng cao và tiêu thụ có giới hạn tốc độ toàn cụm
- [Cấu hình](configuration.md): mô hình cấu hình `config.yml` và quản lý bí mật
- [Service tokens](../../reference/service-tokens.md): tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Tổng quan triển khai cụm](../../../manual/operations/cluster/overview.md): kiểm tra sẵn sàng đa instance bản Enterprise và hạ tầng dùng chung
