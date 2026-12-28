---
title: Khóa đồng thời
metaDescription: "Sử dụng @nocobase/concurrency và concurrencyServiceToken trên server NocoBase 3: trình thực thi đồng bộ tích hợp sẵn, bỏ qua theo thời gian chờ và quản lý lease thủ công, lưu ý về tên tài nguyên có độ phân tán cao, cấu hình config.yml và khóa phân tán Redis bản Enterprise."
---

Khi nhiều yêu cầu hoặc tác vụ nền có thể thao tác đồng thời trên cùng một tài nguyên nghiệp vụ (chẳng hạn đối soát cho nhà bán hàng, đồng bộ lũy đẳng với cổng thanh toán bên ngoài hoặc tranh quyền điều phối outbox relay), bạn cần tuần tự hóa vùng găng (critical section) cho tên tài nguyên đó.

Bản mẫu mặc định của NocoBase 3 đã cài sẵn và bật `@nocobase/app-plugin-concurrency/server` trong `server/plugins.ts`, đồng thời cấu hình sẵn backend `mutex` đơn tiến trình trong `server/config/concurrency.ts`. **Trong quá trình phát triển, bạn không cần cấu hình thêm gì: chỉ cần resolve `concurrencyServiceToken` và sử dụng ngay lập tức.**

> [!TIP]
> Khóa đồng thời chỉ điều phối tính loại trừ lẫn nhau cho vùng găng ở tầng ứng dụng; nó không thể thay thế giao dịch cơ sở dữ liệu hay ràng buộc duy nhất, và cũng không cung cấp cơ chế giới hạn tốc độ (rate limiting) hay semaphore. Để đảm bảo tính nhất quán nguyên tử và khóa lạc quan trong cơ sở dữ liệu, hãy xem [Giao dịch](../database/transactions.md). Để điều tiết tải bất đồng bộ hoặc giới hạn tốc độ toàn cục trên nhiều instance, hãy xem [Hàng đợi](queues.md). Để phân phối sự kiện gắn kết nguyên tử với giao dịch cơ sở dữ liệu, hãy xem [Message broker](message-broker.md).

## Khi nào nên dùng khóa đồng thời

| Cơ chế | Bài toán giải quyết | Trường hợp sử dụng tiêu biểu |
| --- | --- | --- |
| [Giao dịch](../database/transactions.md), ràng buộc duy nhất và khóa lạc quan | Đảm bảo tính nguyên tử và nhất quán khi ghi nhiều bảng trong cơ sở dữ liệu | Trừ số dư, chuyển trạng thái đơn hàng, ngăn xung đột khóa duy nhất |
| **Khóa đồng thời (trang này)** | Tuần tự hóa vùng găng ở tầng ứng dụng cho cùng một tên tài nguyên logic | Đồng bộ lũy đẳng với API bên ngoài, đối soát nhà bán hàng, tranh quyền thực thi relay định kỳ trên một instance duy nhất |
| [Cache](cache.md) `wrap()` | Gộp các lượt tải đồng thời cho cùng một khóa cache bị thiếu trong một tiến trình | Ngăn hiện tượng cache stampede trên từ điển truy cập cao và truy vấn cấu hình |
| [Hàng đợi](queues.md) / [Tác vụ nền](jobs.md) | Điều tiết tải bất đồng bộ, thử lại, phân phối trễ và giới hạn tốc độ toàn cục trên nhiều instance | Xuất dữ liệu theo lô, gửi thông báo bất đồng bộ, gọi API bên ngoài có giới hạn tốc độ |

## Bắt đầu nhanh: tuần tự hóa vùng găng bằng trình thực thi đồng bộ

Trong phần lớn kịch bản, hãy ưu tiên `manager.createSynchronous(name, options?)`. Framework sẽ tự động lấy khóa và giải phóng ngay khi callback kết thúc, tránh rò rỉ khóa do quên `try / finally`.

### Cách 1: chờ khóa và tự động giải phóng (`run`)

Bên trong route handler hoặc phương thức dịch vụ nghiệp vụ, hãy resolve `concurrencyServiceToken`, lấy manager mặc định và chạy vùng găng:

```ts
// Bên trong route handler hoặc phương thức dịch vụ nghiệp vụ
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = app.container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});
```

### Cách 2: bỏ qua có giới hạn thời gian chờ hoặc không chặn (`tryRun`, khuyến nghị cho endpoint)

`executor.run()` không đặt thời gian chờ tối đa mặc định. Đối với các yêu cầu HTTP từ bên ngoài, hãy dùng `executor.tryRun(fn, timeoutMs, { signal? })` để giới hạn thời gian chờ và tránh dồn ứ yêu cầu không kiểm soát:

```ts
// Chờ tối đa 500ms; bỏ qua việc thực thi nếu không lấy được khóa kịp thời
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- Bỏ qua `timeoutMs` hoặc truyền `0` sẽ thực hiện **một lượt thử không chặn duy nhất** (trả về `{ acquired: false }` ngay lập tức nếu tiến trình khác đang giữ khóa), rất phù hợp cho relay chạy nền hoặc tranh quyền polling định kỳ. Truyền số nguyên dương (`1..2147483647` ms) sẽ chờ tối đa trong khoảng thời gian đó.

> [!IMPORTANT]
> **Thời điểm gọi theo vòng đời**: gọi `resolve(concurrencyServiceToken)` sớm trong `ServiceProvider.register()`, `boot()` hoặc ở cấp cao nhất của hàm khởi tạo route là hoàn toàn an toàn. Tuy nhiên, **`concurrency.getManager()` chỉ được gọi sau khi ứng dụng hoàn tất `start()`** (bên trong HTTP route handler, quá trình thực thi tác vụ nền hoặc `ServiceProvider.ready()`). Gọi sớm hơn sẽ ném lỗi `ConcurrentAcquireError`.

## Sử dụng nâng cao và các lưu ý quan trọng

### Quản lý lease thủ công (`createLock`)

Chỉ sử dụng `manager.createLock(name, options?)` khi quyền giữ khóa kéo dài qua nhiều bước điều kiện hoặc cần giải phóng sớm dựa trên trạng thái trung gian, và luôn giải phóng lease bên trong `try / finally`:

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // Thử không chặn; trả về undefined nếu không lấy được khóa
if (!lease) {
  return { skipped: true, processed: 0 };
}

try {
  const processed = await relayBatch();
  return { skipped: false, processed };
} finally {
  await lease.release();
}
```

Trong cùng một namespace, `createLock` và `createSynchronous` sẽ tranh chấp trên cùng một khóa bất cứ khi nào chúng sử dụng cùng `name` tài nguyên.

### Bốn ranh giới phát triển cốt lõi

1. **Tuyệt đối không dùng chuỗi có độ phân tán (cardinality) không giới hạn làm tên tài nguyên**: backend `mutex` đơn tiến trình tích hợp sẵn giữ lại mọi `name` từng gặp trong một `Map` trên bộ nhớ cho đến khi tắt ứng dụng. Không bao giờ nhúng UUID dùng một lần, dấu thời gian hoặc ID theo từng yêu cầu vào tên khóa (như `order:req:${uuid}`); hãy dùng khóa ổn định, hữu hạn như định danh tenant, nhà bán hàng, mô-đun hoặc shard cố định.
2. **`ttl` là thời hạn lease có thể gia hạn, không phải timeout thực thi**: thứ tự ưu tiên là `options.ttl` > `ttl` cấu hình ở backend > mặc định `10000` ms. Backend `mutex` cục bộ chỉ kiểm tra tính hợp lệ của `ttl` rồi bỏ qua. Backend Redis bản Enterprise tự động gia hạn lease trong khi đang giữ khóa; nếu gia hạn thất bại, nó ghi cảnh báo nhưng không cưỡng ép ngắt callback đang chạy.
3. **`AbortSignal` chỉ hủy giai đoạn chờ, và lỗi hạ tầng không bao giờ bị ngụy trang thành tranh chấp khóa**: hủy lúc chờ bằng `{ signal }` sẽ ném `ConcurrentAbortError`, không ảnh hưởng đến các tiến trình khác đang xếp hàng trên cùng tài nguyên và không tự động giải phóng lease đã đi vào vùng găng. Các lỗi hạ tầng như mất kết nối Redis, hết thời gian chờ hoặc dịch vụ chưa khởi động sẽ ném lỗi trực tiếp thay vì trả về `{ acquired: false }` hay `undefined`.
4. **Tra cứu nhanh các lớp lỗi chuẩn (đều được xuất từ `@nocobase/concurrency`)**:

| Lớp lỗi | Kịch bản kích hoạt phổ biến |
| --- | --- |
| `ConcurrentConfigurationError` | Cấu trúc cấu hình hoặc tùy chọn không hợp lệ, tên backend không tồn tại trong `getManager(name)`, trùng namespace cục bộ hoặc adapter chưa đăng ký |
| `ConcurrentAcquireError` | Gọi `getManager()` trước khi dịch vụ hoàn tất `start()`, lỗi giao tiếp Redis bên dưới hoặc hết thời gian thực thi lệnh |
| `ConcurrentAbortError` | `AbortSignal` kích hoạt trong lúc chờ, hoặc gọi `getManager()` / lấy khóa sau khi dịch vụ đã bước vào `shutdown()` hoặc đã đóng |
| `ConcurrentReleaseError` | Giải phóng ở tầng dưới thất bại khi gọi thủ công `lease.release()` (có thể thử lại trên cùng đối tượng `lease`) |
| `ConcurrentCloseError` | Đóng kết nối tầng dưới hoặc giải phóng tài nguyên khóa thất bại trong quá trình tắt ứng dụng |

## Cấu hình production và khóa phân tán Redis bản Enterprise

### Tinh chỉnh cục bộ và nhiều namespace (`config.yml`)

Tệp `server/config/concurrency.ts` trong bản mẫu mặc định sử dụng `defineConcurrencyConfig()` để cấu hình sẵn backend `memory` đơn tiến trình (`adapter: mutex`) và hỗ trợ ghi đè backend mặc định bằng biến môi trường **`CONCURRENCY_DEFAULT`**. Mục gốc chỉ chấp nhận đúng hai khóa là `default` và `backends`:

```yaml
# config.yml (tại thư mục gốc của ứng dụng)
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
      namespace: orders-main
    reports:
      adapter: mutex
      namespace: orders-reports
```

- Khi bỏ qua `namespace`, giá trị mặc định là tên ứng dụng. Khi khai báo nhiều backend `mutex` cục bộ trong cùng một ứng dụng, **mỗi backend bắt buộc phải có `namespace` khác nhau**, và `adapter: mutex` cấm cấu hình `connection`.
- `getManager(name)` tra cứu nghiêm ngặt: truyền tên không tồn tại hoặc `'default'` sẽ ném lỗi ngay lập tức mà không âm thầm fallback. Thay đổi `concurrency.default` trực tuyến khi đang chạy chỉ ảnh hưởng đến các lời gọi `getManager()` không tham số về sau (và phải trỏ tới backend đã khai báo từ lúc khởi động); thay đổi `connection`, `namespace` hoặc `ttl` yêu cầu khởi động lại ứng dụng.
- Backend `mutex` đơn tiến trình chỉ có tác dụng trong một tiến trình Node.js duy nhất (khởi tạo nó ngoài môi trường phát triển sẽ ghi cảnh báo).

### Triển khai nhiều instance: chuyển sang backend Redis bản Enterprise

> [!NOTE]
> Backend khóa phân tán Redis được cung cấp bởi plugin bản Enterprise `@nocobase/app-plugin-concurrency-redis`. Bản mẫu Community và Professional không bao gồm plugin này. Bản mẫu Enterprise cài sẵn nhưng chưa bật; trước khi sử dụng, hãy đăng ký tường minh trong `server/plugins.ts` trên mọi instance, và **phải đặt sau `@nocobase/app-plugin-concurrency/server`**.

Bước 1: đăng ký plugin trong `server/plugins.ts`:

```ts
// server/plugins.ts
import concurrency from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedis from '@nocobase/app-plugin-concurrency-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  concurrency,
  // ...các plugin khác
  concurrencyRedis,
]);

export default serverPlugins;
```

Bước 2: cấu hình `adapter: redis` trong `config.yml` tại thư mục gốc của ứng dụng và đặt làm mặc định (chuỗi YAML mang giá trị nguyên văn và không tự động mở rộng `${...}`; hãy nạp mật khẩu và chứng chỉ thông qua quyền hạn tệp hạn chế, kho lưu trữ cấu hình hoặc ánh xạ biến môi trường tường minh):

```yaml
# config.yml
concurrency:
  default: redis
  backends:
    memory:
      adapter: mutex
    redis:
      adapter: redis
      namespace: orders-prod
      ttl: 10000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: replace-with-your-redis-password
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

Bốn ràng buộc quan trọng khi dùng khóa phân tán Redis trên production:

- **Kết nối standalone chuyên biệt, fail-fast**: mỗi backend Redis được bật mở một kết nối standalone riêng biệt với hàng đợi ngoại tuyến (offline queueing) và tự động kết nối lại đều bị tắt. Adapter chưa đăng ký sẽ ném lỗi ngay và không bao giờ âm thầm rơi về `mutex` cục bộ. **Redis Cluster, Sentinel và chuỗi kết nối `url` không được hỗ trợ.**
- **Kiểm tra nghiêm ngặt các trường kết nối**: chỉ chấp nhận `host` (mặc định `'127.0.0.1'`), `port` (mặc định `6379`), `db` (mặc định `0`), `username`, `password`, `connectTimeout` / `commandTimeout` (mặc định `1000` ms) và `tls` (`true` hoặc `{ servername?, ca?, cert?, key? }`, trong đó các trường chứng chỉ tự động bị che ẩn và luôn bắt buộc xác minh chứng chỉ).
- **Cô lập nhiều ứng dụng**: các cấu hình dùng chung `namespace` trong cùng một Redis `db` sẽ tranh chấp cùng tập khóa. Hãy gán `namespace` riêng biệt khi nhiều ứng dụng dùng chung Redis. Gọi `concurrency.describe?.()` để đọc bản tóm tắt trạng thái backend không chứa thông tin xác thực.
- **Không có fencing token**: nếu tiến trình bị treo kéo dài hoặc xảy ra phân vùng mạng khiến lease hết hạn, tầng lưu trữ phía sau sẽ không tự động từ chối lượt ghi trễ từ bên giữ khóa đã hết hạn; vì vậy luồng ghi vẫn phải lũy đẳng hoặc kiểm tra phiên bản bản ghi trong cơ sở dữ liệu.

### Thứ tự tắt ứng dụng và backend tùy chỉnh

- **Dừng tác vụ nghiệp vụ trước khi dừng dịch vụ khóa**: khi tắt ứng dụng, `ConcurrencyService.shutdown()` lập tức từ chối các yêu cầu lấy khóa mới, giải phóng các lease đã xác nhận và đóng kết nối mà không chờ các callback đang chạy kết thúc. Do đó, các tác vụ định kỳ và vòng lặp relay phụ thuộc vào khóa đồng thời phải dừng trước khi dịch vụ khóa tắt.
- **Mở rộng với backend khóa tùy chỉnh**: để tích hợp kho khóa phân tán khác, hãy gọi `concurrency.registerImplementation(adapter, implementation)` trong `ServiceProvider.register()` để đăng ký cài đặt tùy chỉnh.

## Tài liệu liên quan

- [Giao dịch](../database/transactions.md): ranh giới giao dịch cơ sở dữ liệu, ràng buộc duy nhất và khóa lạc quan
- [Message broker](message-broker.md): điều phối outbox relay đa instance bằng khóa đồng thời
- [Cache](cache.md): gộp lượt tải đồng thời trong tiến trình và bộ nhớ đệm Redis dùng chung bản Enterprise
- [Cấu hình](configuration.md): tệp cấu hình, che ẩn bí mật và ánh xạ biến môi trường
- [Service tokens](../../reference/service-tokens.md): tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Tổng quan triển khai cụm](../../../manual/operations/cluster/overview.md): kiểm tra mức độ sẵn sàng cụm bản Enterprise và hạ tầng dùng chung
