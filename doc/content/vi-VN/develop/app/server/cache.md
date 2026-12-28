---
title: Cache
metaDescription: "Sử dụng @nocobase/caching và cachingToken trên máy chủ NocoBase 3, từ cache bộ nhớ tích hợp sẵn, Cache wrap và take, Counter cửa sổ cố định và kiểm tra BloomFilter đến tinh chỉnh config.yml và bộ nhớ đệm dùng chung Enterprise Redis."
---

Khi máy chủ cần lưu đệm kết quả truy vấn tốn kém, trao đổi token trạng thái dùng một lần, theo dõi giới hạn tần suất theo cửa sổ cố định hoặc kiểm tra xem một phần tử trong tập dữ liệu khổng lồ đã từng xuất hiện hay chưa với mức tiêu thụ bộ nhớ tối thiểu, hãy dùng dịch vụ bộ nhớ đệm tích hợp sẵn của NocoBase 3 (`@nocobase/caching` và `@nocobase/app-server/caching`).

Mẫu mặc định đã đăng ký sẵn `CachingProvider` trong `server/app.ts` (cung cấp singleton `cachingToken`) và cấu hình sẵn provider `memory` đơn tiến trình dùng được ngay trong `server/config/caching.ts`. **Không cần cấu hình gì trong quá trình phát triển: chỉ cần phân giải `cachingToken` và sử dụng ngay.** Khi triển khai đa instance, bạn chỉ việc chuyển cấu hình sang provider dùng chung mà không cần sửa code nghiệp vụ.

> [!TIP]
> Để tuần tự hóa đoạn găng giữa nhiều instance (thay vì chỉ lưu đệm kết quả), xem [Khóa đồng thời](concurrency.md). Để làm mất hiệu lực các mục cache sau khi ghi bảng nghiệp vụ commit thành công, xem [Sự kiện thay đổi dữ liệu](../database/events.md) hoặc [Giao dịch](../database/transactions.md). Để xử lý sự cố chia sẻ trạng thái xác thực trên nhiều instance, xem [Xác thực](authentication.md) và [Triển khai](../deployment.md).

## Chọn đúng thành phần cache phù hợp

`@nocobase/caching` cung cấp ba thành phần cơ bản được cô lập theo namespace. Hãy chọn giao diện phù hợp với ngữ nghĩa nghiệp vụ của bạn:

| Thành phần | Cách khởi tạo | Kịch bản sử dụng tiêu biểu | Hành vi TTL |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | Lưu đệm kết quả truy vấn, cấu hình nóng, trao đổi token dùng một lần (`take`) | Kế thừa `defaultTtl` của namespace và provider; có thể ghi đè theo từng lần ghi |
| `Counter` | `caching.getCounter(...)` | Giới hạn tần suất cửa sổ cố định, đếm số lần thử lại, theo dõi hạn mức ngắn hạn | **Không kế thừa** `defaultTtl`; chỉ hỗ trợ TTL cửa sổ cố định được đặt ở lần tạo khóa đầu tiên |
| `BloomFilter` | `caching.getBloomFilter(...)` | Sàng lọc khử trùng lặp khối lượng lớn (mã giảm giá đã dùng, ID đã xử lý, tiền lọc danh sách chặn) | **Không có TTL tự động**; gọi tường minh `delete(key)` khi kết thúc vòng đời nghiệp vụ |

## Bắt đầu nhanh: lưu đệm truy vấn và tiêu thụ một lần

Hầu hết tình huống đều làm việc trực tiếp với `Cache`, cung cấp các phương thức `get`, `getMany`, `has`, `set`, `setMany`, `delete`, `deleteMany`, `take` và `wrap`.

### Cách 1: tự động nạp và chủ động hủy hiệu lực (`wrap` + `delete`)

Phân giải `cachingToken` và lấy một cache theo namespace cho từng module. Ưu tiên dùng `wrap()` cho thao tác đọc: khi trượt cache (cache miss), nó chạy loader và ghi kết quả vào cache, đồng thời gộp các lượt nạp đồng thời cho cùng một khóa trong tiến trình hiện tại. Gọi `delete()` để chủ động hủy hiệu lực ngay sau khi dữ liệu gốc thay đổi:

```ts
// Bên trong dịch vụ nghiệp vụ hoặc route handler
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// Tự nạp khi miss bằng defaultTtl của namespace (1 phút); truyền tham số thứ 3 để ghi đè TTL theo từng lượt gọi (tính bằng ms)
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// Chủ động xóa cache sau khi cập nhật hạng khách hàng
await pricingCache.delete(`customer:${customerId}`);
```

### Cách 2: tiêu thụ nguyên tử một lần (`take`)

Khi xử lý trạng thái callback OAuth, mã ủy quyền dùng một lần hoặc trao đổi thông tin xác thực ngắn hạn, hãy dùng `take()` để đọc và xóa nguyên tử mục đó sao cho cùng một token chỉ có thể được tiêu thụ đúng một lần:

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// Đọc và xóa nguyên tử mục dữ liệu; trả về undefined nếu không tồn tại hoặc đã bị tiêu thụ
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **Phân vùng namespace theo module**: dùng dạng `<module>:<purpose>` (như `orders:pricing`); chuỗi rỗng sẽ bị từ chối. Gom tập trung lệnh gọi `getCache()` cho cùng một namespace vào một dịch vụ hoặc factory duy nhất (xem [Dịch vụ và container](services-and-container.md)) để các điểm gọi khác nhau không truyền `defaultTtl` xung đột nhau.
- **Thời điểm lấy handle thành phần**: `cachingToken` được đăng ký sớm lúc khởi động, trong khi các driver bên ngoài như Enterprise Redis được gắn vào trong pha `register()` của plugin. Hãy lấy handle `Cache`, `Counter` hoặc `BloomFilter` bên trong `boot()`, factory singleton của container hoặc request handler thay vì tra cứu ngay trong `register()` trước khi driver ngoài hoàn tất đăng ký.

## Sử dụng nâng cao và các bẫy cần tránh

### Đếm theo cửa sổ cố định (`Counter`)

`Counter` cung cấp `get(key)` (trả về `0` nếu khóa chưa tồn tại), `increment(key, amount = 1, ttl?)` và `reset(key)`, rất phù hợp cho giới hạn tần suất và theo dõi hạn mức ngắn hạn:

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// Đặt cửa sổ 60 giây khi khóa được tạo lần đầu; các lần tăng sau không làm mới thời điểm hết hạn
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error('Quá nhiều yêu cầu xuất dữ liệu trong phút này');
}
```

- **TTL cửa sổ cố định ở lần ghi đầu tiên**: `ttl` truyền vào `increment()` chỉ áp dụng khi khóa được tạo lần đầu, các lần tăng tiếp theo không gia hạn lại nó. `Counter` không kế thừa `defaultTtl` của provider; bỏ qua `ttl` sẽ tạo ra khóa không bao giờ hết hạn.
- **Không dùng cho sổ cái tài chính**: `amount` chấp nhận mọi số hữu hạn dương, âm hoặc số thực dấu phẩy động, nhưng `Counter` không cung cấp giao dịch cơ sở dữ liệu hay độ chính xác kiểu sổ cái. Tuyệt đối không dùng nó cho kế toán tài chính.

### Tiền kiểm tra khử trùng lặp khối lượng lớn (`BloomFilter`)

`BloomFilter` kiểm tra xem một phần tử có khả năng đã từng xuất hiện hay chưa bằng lượng bộ nhớ rất nhỏ (cho phép tỷ lệ dương tính giả nhỏ nhưng hoàn toàn không có âm tính giả):

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// Cấp phát trước sức chứa và tỷ lệ sai số khi thiết lập chiến dịch (lũy đẳng với cùng tùy chọn; không cần gọi ở mọi yêu cầu)
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false đảm bảo phần tử chưa từng xuất hiện; true nghĩa là có thể đã xuất hiện và vẫn cần kiểm tra lại trong CSDL
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **Cấp phát trước khi dùng, xóa khi xong**: đọc hoặc ghi trước `reserve()`, hoặc gọi lại `reserve()` với tùy chọn khác, đều ném lỗi. `BloomFilter` không bao giờ tự hết hạn, nên hãy gọi tường minh `delete(campaignId)` khi chiến dịch kết thúc để thu hồi bộ nhớ.
- **Sẵn sàng cho triển khai đa instance ngay lập tức**: driver Enterprise Redis chạy trên Redis chuẩn >= 6.2 mà không cần module RedisBloom. Tuy nhiên, vượt quá `capacity` hoặc để Redis đuổi khóa (eviction) sẽ làm tăng tỷ lệ dương tính giả và phá vỡ cam kết không có âm tính giả.

### Bốn ranh giới phát triển trọng yếu

1. **`wrap()` chỉ gộp các lượt nạp đồng thời trong một tiến trình**: các yêu cầu đồng thời cho cùng một khóa bị miss trên cùng một thực thể `Cache` chỉ chạy `loader` một lần, nhưng các instance khác nhau trong cụm đa instance vẫn có thể mỗi nút chạy `loader` một lần. Hãy kết hợp với [Khóa đồng thời](concurrency.md) khi cần tuần tự hóa chặt giữa nhiều instance.
2. **`undefined` không được lưu đệm, còn `null` và các giá trị falsy khác thì có**: nếu `loader` của `wrap()` trả về `undefined`, sẽ không có gì được ghi vào kho đệm (gọi trực tiếp `cache.set(key, undefined)` sẽ ném lỗi trên Enterprise Redis). `null`, `false`, `0` và `''` được lưu đệm bình thường. Hãy chủ động trả về và lưu đệm `null` để chống xuyên thủng cache (cache penetration).
3. **Thứ tự ưu tiên TTL và ràng buộc đơn vị**: thứ tự ưu tiên hiệu lực là "`ttl` từng thao tác > `defaultTtl` của namespace > `defaultTtl` cấu hình provider > không hết hạn" (khi driver `memory` cấu hình `maxTtl`, TTL hiệu lực cũng bị chặn trần tại `maxTtl`). Các trường cấu hình và `getCache({ defaultTtl })` chấp nhận số mili-giây dương hoặc chuỗi thời lượng viết thường (như `'500ms'`, `'30s'`, `'5m'`, `'1h'`, `'1d'`). Tham số `ttl` của phương thức lúc chạy bắt buộc phải là số mili-giây hữu hạn dương (`0`, số âm, `NaN` và `Infinity` đều ném lỗi).
4. **Chọn tường minh giữa nhiều provider, không tự hạ cấp âm thầm**: truyền `provider` vào `getCache`, `getCounter` hoặc `getBloomFilter` để chọn một provider khác mặc định (ví dụ giữ các mục nóng cục bộ trên `provider: 'memory'` trong khi dùng `redis` mặc định cho trạng thái chia sẻ toàn cụm). Tên provider chưa cấu hình hoặc driver chưa đăng ký sẽ ném lỗi ngay thay vì âm thầm quay về bộ nhớ.

## Cấu hình production và bộ nhớ đệm dùng chung Enterprise Redis

### Tinh chỉnh provider memory cục bộ (config.yml)

Tệp `server/config/caching.ts` trong mẫu mặc định cấu hình sẵn provider `memory` (mặc định: `default: 'memory'`, `defaultTtl: '5m'`, `maxSize: 2_000`, `useClone: true`) và không định nghĩa ánh xạ biến môi trường `CACHING_*` tích hợp sẵn. Bạn có thể ghi đè thiết lập trong `config.yml` ở thư mục gốc triển khai khi cần:

```yaml
# config.yml (tại thư mục gốc ứng dụng)
caching:
  default: memory
  providers:
    memory:
      driver: memory
      defaultTtl: 10m
      maxTtl: 1h
      maxSize: 5000
      checkInterval: 1m
      useClone: true
```

| Tùy chọn | Mặc định mẫu | Mô tả |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | TTL mặc định cấp provider cho `Cache` (số mili-giây dương hoặc chuỗi thời lượng) |
| `maxTtl` | Không | Mức trần TTL tối đa cho phép của `Cache` (số mili-giây dương hoặc chuỗi thời lượng) |
| `maxSize` | `2000` | Giới hạn mục LRU độc lập cho mỗi namespace của `Cache` hoặc `Counter` (số nguyên dương) |
| `checkInterval` | Không | Chu kỳ quét nền để dọn các mục `Cache` đã hết hạn (số mili-giây dương hoặc chuỗi thời lượng) |
| `useClone` | `true` | Sao chép sâu giá trị `Cache` khi đọc và ghi để thay đổi từ bên gọi không làm hỏng dữ liệu trong đệm |

### Triển khai đa instance: chuyển sang provider Enterprise Redis

> [!NOTE]
> Provider bộ nhớ đệm Redis được cung cấp bởi plugin Enterprise `@nocobase/app-plugin-caching-redis` và yêu cầu một máy chủ Redis độc lập chuẩn >= 6.2. Các mẫu Community và Professional không bao gồm plugin này. Mẫu Enterprise cài đặt sẵn nhưng chưa bật; trước khi sử dụng, hãy đăng ký tường minh `@nocobase/app-plugin-caching-redis/server` trong `server/plugins.ts` trên mọi instance.

Bước 1: đăng ký plugin trong `server/plugins.ts`, ưu tiên đặt lên đầu (ít nhất là trước plugin xác thực và mọi plugin khác dựa vào bộ nhớ đệm dùng chung; mẫu mặc định đã đăng ký `CachingProvider` cốt lõi trong `server/app.ts` trước các plugin, đảm bảo kết nối mở trước trong `boot()` và giải phóng xong xuôi trước khi ngắt kết nối theo thứ tự ngược lại trong `shutdown()`):

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... import các plugin khác

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... các plugin khác
]);

export default serverPlugins;
```

Bước 2: cấu hình `driver: redis` trong `config.yml` ở thư mục gốc triển khai và đặt `default` trỏ tới provider đó:

```yaml
# config.yml
caching:
  default: redis
  providers:
    memory:
      driver: memory
      defaultTtl: 5m
    redis:
      driver: redis
      keyPrefix: orders-prod
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

> [!WARNING]
> Không sử dụng ký hiệu giữ chỗ `${VAR}` trong `config.yml`: cấu hình YAML không tự động mở rộng biến môi trường, và plugin caching không có ánh xạ `REDIS_PASSWORD` ngầm tích hợp sẵn (xem [Cấu hình](configuration.md)). Để tiêm mật khẩu từ biến môi trường, hãy thêm ánh xạ `env` tường minh kèm `secret: true` trong `server/config/caching.ts` của ứng dụng.

```ts
// server/config/caching.ts (thêm ánh xạ env trên nền cấu hình của mẫu mặc định)
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... giữ nguyên các trường fields, secret và defaults ban đầu của mẫu
});
```

Đoạn `redis` trong đường dẫn phải khớp với tên provider trong `config.yml`, và chỉ nên đặt `REDIS_PASSWORD` ở những môi trường có khai báo provider đó (nếu không, quá trình hợp nhất cấu hình sẽ tạo ra một mục không hợp lệ thiếu `driver` và chặn khởi động). Nếu Redis bật ACL, hãy thiết lập thêm `username` trong `connection`.

Năm ràng buộc trọng yếu khi vận hành Redis cache trên production:

1. **Danh sách trường cho phép nghiêm ngặt và ranh giới kết nối**: bắt buộc có `driver: 'redis'`, `keyPrefix` không rỗng và `connection.host`. `connection` chỉ chấp nhận `host`, `port` (mặc định `6379`), `db` (mặc định `0`), `username` và `password`; không hỗ trợ `connection.url`, TLS, Redis Cluster, Sentinel hay các trường chỉ dành cho `memory`. Trong `boot()`, plugin kiểm tra và chủ động kết nối tới **toàn bộ** provider có `driver: 'redis'` trong `caching.providers` (ngay cả khi `default` vẫn là `memory`).
2. **Kiểm tra nghiêm ngặt giá trị JSON thuần**: giá trị ghi vào `Cache` chỉ được là `null`, boolean, chuỗi, số hữu hạn (loại trừ `-0`), mảng dày (dense array) và đối tượng thuần. `Date`, `Buffer`, `Map` / `Set`, thực thể lớp tùy chỉnh, thuộc tính có giá trị `undefined`, thuộc tính hàm, accessor và tham chiếu vòng đều ném lỗi ngay lập tức. Hãy chuyển ngày tháng và đối tượng nghiệp vụ về JSON thuần trước khi lưu đệm (ví dụ chuyển ngày thành chuỗi ISO).
3. **Giới hạn cứng về kích thước và lô**: các mức `limits` mặc định là cận trên cứng: `1 MiB` mỗi giá trị, `4 KiB` mỗi khóa vật lý, `1000` phần tử và `8 MiB` mỗi thao tác hàng loạt, cùng bitmap `8 MiB` với `32` hàm băm cho Bloom filter. Cấu hình `limits` chỉ có thể hạ thấp hơn chứ không thể nâng vượt trần. `setMany` không có tính giao dịch, nên lỗi giữa lô sẽ không hoàn tác các mục đã ghi trước đó.
4. **Thất bại nhanh và không tự động kết nối lại**: hàng đợi ngoại tuyến, thử lại lệnh và tự động kết nối lại đều bị tắt. Khi gặp lỗi, hệ thống ném lỗi đã lọc sạch dữ liệu nhạy cảm không làm lộ thông tin xác thực hay giá trị khóa, và kết nối TCP bị đứt hoàn toàn yêu cầu khởi động lại instance ứng dụng để khôi phục. Tuyệt đối không thử lại mù quáng một lệnh `take()` hoặc `increment()` chưa rõ kết quả.
5. **Cô lập môi trường và chẩn đoán vận hành**: dùng một `keyPrefix` riêng cho từng môi trường (giống nhau giữa mọi instance trong cùng môi trường, dù tiền tố không phải là ranh giới kiểm soát truy cập). Cấu hình `maxmemory-policy noeviction` trên các máy chủ Redis lưu trạng thái xác thực hoặc bộ đếm giới hạn tần suất, và tuyệt đối không chạy `FLUSHDB` / `FLUSHALL`. Gọi `caching.describe()` để đọc an toàn bản tóm tắt chế độ chia sẻ không chứa bí mật (các module như [Xác thực](authentication.md) dùng hàm này để xác minh `sharing === 'shared'`).

### Driver tùy chỉnh và cô lập kiểm thử đơn vị

- **Mở rộng bằng driver cache tùy chỉnh**: trong `ServiceProvider.register()` tùy chỉnh, gọi `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` để đăng ký driver ở cấp instance. `createProvider` phải đồng bộ, và bạn nên khai báo tường minh `sharing: 'local' | 'shared'` (nếu không `caching.describe()` sẽ báo `'unknown'`).
- **Cô lập trong kiểm thử đơn vị**: trong các bài kiểm thử đơn vị Vitest, gọi `createCaching()` từ `@nocobase/caching` để tạo một thực thể trong bộ nhớ cô lập cho dịch vụ đang kiểm thử và dọn dẹp nó trong `afterEach`:

```ts
import { afterEach, expect, it } from 'vitest';
import { createCaching, type Caching } from '@nocobase/caching';

let caching: Caching | undefined;

afterEach(async () => {
  await caching?.dispose();
  caching = undefined;
});

it('uses an isolated in-memory cache', async () => {
  caching = createCaching();
  const cache = caching.getCache({ namespace: 'orders:test' });
  await cache.set('customer:1', { tier: 'gold' });
  expect(await cache.get('customer:1')).toEqual({ tier: 'gold' });
});
```

## Tài liệu liên quan

- [Khóa đồng thời](concurrency.md): loại trừ tương hỗ đoạn găng giữa nhiều instance và bộ thực thi đồng bộ
- [Cấu hình](configuration.md): khai báo trong `server/config/`, ánh xạ biến môi trường tường minh và che dữ liệu bí mật
- [Xác thực](authentication.md): chia sẻ trạng thái xác thực đa instance và phối hợp qua `caching.describe()`
- [Sự kiện thay đổi dữ liệu](../database/events.md): hủy hiệu lực cache chính xác sau khi giao dịch cơ sở dữ liệu commit
- [Triển khai](../deployment.md): thiết lập production đơn node và cụm đa instance không trạng thái bản Enterprise
- [Tổng quan triển khai cụm](../../../manual/operations/cluster/overview.md): kiểm tra sẵn sàng cụm Enterprise và hạ tầng dùng chung
- [Danh mục Service token](../../reference/service-tokens.md): tra cứu nhanh đường dẫn import của `ServiceToken` cốt lõi và plugin
- [Kiểm thử](../testing.md): các tầng kiểm thử ứng dụng, môi trường Vitest cô lập và kiểm chứng tích hợp
