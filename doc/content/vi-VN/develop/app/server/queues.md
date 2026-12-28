---
title: Hàng đợi
metaDescription: "Hướng dẫn từng bước về @nocobase/queue và queueServiceToken trong NocoBase 3: tiêu thụ và xuất bản theo kênh trong hai bước, độ trễ, ưu tiên và khử trùng lặp qua jobIdProducer, fan-out đa handler, giới hạn tần suất và hủy tác vụ lúc chạy, tiêu thụ bằng worker thread và backend Enterprise Redis."
---

Khi khối lượng công việc của bạn cần nhiều hơn khả năng thực thi nền cơ bản — chẳng hạn **giao chậm có độ trễ, mức độ ưu tiên thông điệp, khóa khử trùng lặp tùy chỉnh, giới hạn tần suất toàn cục trên nhiều instance hoặc hủy chủ động tác vụ đang chạy** — hãy dùng dịch vụ hàng đợi tích hợp sẵn của NocoBase 3 (`@nocobase/queue` và `@nocobase/app-server/queue`).

Mẫu mặc định đã đăng ký sẵn `QueueServiceProvider` (cung cấp `queueServiceToken`) trong `server/app.ts` và cấu hình sẵn backend `inMemory` đơn tiến trình dùng được ngay trong `server/config/queue.ts`. **Không cần cấu hình thêm trong quá trình phát triển: bạn chỉ cần viết consumer và publisher rồi chạy ngay lập tức.**

> [!TIP]
> Ưu tiên dùng [Tác vụ nền](jobs.md) cho các tác vụ nền chạy một lần thông thường và tác vụ định kỳ. Với các sự kiện bất đồng bộ cần commit nguyên tử cùng giao dịch cơ sở dữ liệu nghiệp vụ (Outbox / Inbox), xem [Message broker](message-broker.md).

## Khi nào nên dùng hàng đợi

| Năng lực | [Tác vụ nền](jobs.md) (`@nocobase/jobs`) | Hàng đợi (`@nocobase/queue`, trang này) |
| --- | --- | --- |
| Giao chậm (`delay`) và độ ưu tiên thông điệp (`priority`) | Không hỗ trợ | Hỗ trợ |
| Khử trùng lặp tùy chỉnh bằng `jobIdProducer` và gửi hàng loạt (`publishMany`) | Không hỗ trợ | Hỗ trợ |
| Giới hạn tần suất toàn cục đa instance (`rateLimit`) và `configure` / `drain` lúc chạy | Không hỗ trợ | Hỗ trợ |
| Hủy chủ động các tác vụ đang chạy (`cancelJob` / `cancelAllJobs`) | Không hỗ trợ | Hỗ trợ |
| Phân phối song song đa handler theo kênh (`withChannel`) trong cùng một instance tiêu thụ | Không hỗ trợ | Hỗ trợ |
| Phát sự kiện giao dịch và khử trùng lặp khi tiêu thụ lũy đẳng | Xem [Message broker](message-broker.md) | Xem [Message broker](message-broker.md) |

## Bắt đầu nhanh: Tiêu thụ và xuất bản

Trong NocoBase 3, hàng đợi được tổ chức xoay quanh **tên hàng đợi logic (`queue`) và kênh thông điệp (`channel`)**. Consumer phải được đăng ký trước khi quá trình khởi động ứng dụng hoàn tất (`ServiceProvider.boot()`), còn code nghiệp vụ xuất bản thông điệp sau khi ứng dụng đã sẵn sàng.

### Bước 1: Đăng ký consumer trong Provider

Trong `ServiceProvider.boot()` (trước khi `QueueServiceProvider.start()` chạy `setup()`), hãy phân giải `queueServiceToken`, lọc theo kênh bằng `withChannel()` để đăng ký handler tiêu thụ và `await` hàm hủy đăng ký trong `shutdown()`:

```ts
// server/providers/order-queue.ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **Tuyệt đối không `await unregister()` bên trong handler tiêu thụ**: `unregister()` chờ toàn bộ các handler đang chạy kết thúc, nên gọi nó từ chính bên trong handler sẽ gây tắc nghẽn vĩnh viễn (deadlock). Khi handler cuối cùng trên một hàng đợi được hủy đăng ký, việc tiêu thụ cục bộ tự động tạm dừng.

### Bước 2: Xuất bản thông điệp trong route hoặc dịch vụ

Sau khi `QueueServiceProvider.start()` hoàn tất khởi tạo, hãy gọi `producer.publish()` hoặc `publishMany()` từ route handler hoặc dịch vụ nghiệp vụ:

```ts
// Bên trong route handler hoặc dịch vụ nghiệp vụ
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// Xuất bản đơn lẻ (hỗ trợ delay, priority và hàm sinh khóa khử trùng lặp tùy chỉnh)
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// Xuất bản hàng loạt (kiểm tra tuần tự hóa và tùy chọn của mọi phần tử trước khi ghi cùng lúc)
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **ID tác vụ tùy chỉnh chỉ được đặt thông qua `jobIdProducer`**: `PublishOptions` áp dụng kiểm tra danh sách trường cho phép nghiêm ngặt và không có trường `jobId`; truyền trường không khai báo sẽ ném `TypeError` lúc chạy.
- **Ràng buộc cố định khóa backend**: Lần gọi đầu tiên tới `producer`, `consumer` hoặc `manager(queue, configKey?)` sẽ gắn cố định tên hàng đợi logic đó với khóa cấu hình backend đã phân giải. Các lần gọi tiếp theo cho cùng hàng đợi với `configKey` phân giải sang backend khác sẽ ném lỗi ngay lập tức.

## Ngữ nghĩa cốt lõi và điều khiển lúc chạy

### Ngữ nghĩa tiêu thụ, thứ tự ưu tiên và ranh giới khử trùng lặp

- **Cạnh tranh giữa các instance, fan-out song song cục bộ**: Trong một cụm, mỗi thông điệp chỉ được nhận bởi **một** instance duy nhất. Instance đó gọi song song tất cả các handler đã đăng ký trên hàng đợi (mỗi handler nhận một bản sao đã giải tuần tự riêng của thông điệp). Nếu bất kỳ handler nào ném lỗi, toàn bộ tác vụ thất bại và **tất cả handler sẽ chạy lại khi thử lại**. Nếu mọi handler đều bỏ qua kênh thông qua `withChannel`, tác vụ được coi là hoàn tất.
- **Lưu ý bẫy thứ tự ưu tiên**: Tương đồng với BullMQ, **các tác vụ không đặt ưu tiên (`priority: 0` hoặc bỏ trống) sẽ chạy trước**, tiếp theo mới đến các tác vụ có ưu tiên theo thứ tự tăng dần `1..2097151` (số càng nhỏ ưu tiên càng cao).
- **Quy tắc cho `jobId` tùy chỉnh**: `jobIdProducer` phải trả về chuỗi không rỗng, **không được là chuỗi thuần số** (như `'123'`), và **không được chứa dấu `:` trừ khi gồm đúng 3 đoạn phân tách bởi dấu hai chấm**. Khử trùng lặp chỉ có hiệu lực khi tác vụ còn đang chờ, bị trì hoãn, đang chạy hoặc còn nằm trong lịch sử hoàn tất/thất bại (`inMemory` không lưu lịch sử qua các lần khởi động lại).
- **Tuần tự hóa và ngân sách xuất bản 10 giây**: Thông điệp cấp cao nhất là `undefined` sẽ chuyển thành `{}`, `Date` chuyển thành chuỗi ISO, còn `BigInt` hoặc tham chiếu vòng sẽ ném lỗi. Mỗi thao tác xuất bản có giới hạn cứng **10 giây** (bao gồm cả thời gian mở hàng đợi trễ); lỗi timeout không đảm bảo thông điệp chưa được lưu. Trên Redis, `publishMany` dùng pipeline nên có thể ghi một phần khi gặp lỗi mạng, vì vậy hãy kết hợp thử lại theo lô với một `jobIdProducer` ổn định.

### Cấu hình động, làm trống hàng đợi, hủy tác vụ và tắt êm ái

Quản lý một hàng đợi lúc chạy qua `const manager = queue.manager('order-sync')`:

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`**: Điều chỉnh động các tham số runtime. Lưu ý rằng chỉ **`rateLimit` có hiệu lực toàn cục trên mọi instance** (truyền `null` để xóa giới hạn đã lưu); tất cả các tùy chọn khác chỉ áp dụng trên instance hiện tại.
- **`await manager.drain({ delayed?: boolean })`**: Xóa các tác vụ đang chờ (và tùy chọn cả các tác vụ đang trì hoãn) trong hàng đợi vật lý, ảnh hưởng tới mọi instance dùng chung hàng đợi vật lý đó.
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`** (**phương thức đồng bộ, không dùng `await`**): Chỉ gửi tín hiệu hủy tới các tác vụ **đang chạy trên chính instance này**; `cancelJob` trả về `boolean` cho biết có khớp tác vụ đang chạy nào không. Tác vụ bị hủy thất bại với `UnrecoverableError` và không thử lại, kể cả khi handler phớt lờ `signal` và trả về bình thường.
- **Tắt êm ái và xếp hàng lại khi bị gián đoạn**: Sau khi ngừng nhận tác vụ mới, `queueService.shutdown()` chờ các tác vụ đang chạy hoàn tất (tối đa `shutdownTimeoutMs`, mặc định 30 giây; trong cửa sổ này tác vụ đang chạy vẫn có thể gọi `publish`). Quá thời hạn, hệ thống phát tín hiệu ngắt do tắt ứng dụng và chờ thêm `cancellationGraceMs` (mặc định 5 giây). Tác vụ bị hủy do ngắt tắt ứng dụng được trả lại hàng đợi chờ **mà không tiêu tốn `attempts`**; nếu handler phớt lờ tín hiệu vượt quá thời gian gia hạn, `shutdown()` sẽ bị reject.

## Nâng cao: Tiêu thụ bằng worker thread

Khi logic tiêu thụ có xử lý nặng CPU, hãy dùng `queue.createWorker(entry, options?)` để tạo đồng bộ một `ConsumeHandler` chạy trong Node.js Worker Thread:

```ts
// server/workers/export-order.ts (chế độ module, default export WorkerConsumeHandler)
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// Đăng ký trong Provider.boot() (chỉ dùng import type để tránh tác dụng phụ trên luồng chính)
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- Bên cạnh chế độ module, hệ thống còn hỗ trợ chế độ native `{ mode: 'native', workerOptions }` (dùng cùng `defineWorker`; khi truyền `transferList`, `workerOptions` phải là một hàm trả về cấu hình cho từng lần chạy), cùng RPC hai chiều qua `createWorkerRpc` từ `@nocobase/worker-thread`.
- Khi hết thời gian gia hạn tắt ứng dụng hoặc hủy tác vụ, `createWorker` sẽ kết thúc thẳng worker thread. Lưu ý rằng `concurrency` cao sẽ nhân số lượng worker thread theo số khe đồng thời.

## Cấu hình production: Tinh chỉnh và backend Enterprise Redis

### Tinh chỉnh mức độ đồng thời và số lần thử lại cục bộ (config.yml)

Tương tự `jobs`, mục gốc cấu hình `queue` chỉ cho phép `default` và `backends` (các khóa phẳng cấp cao nhất kiểu cũ bị `validateAppQueueConfig` từ chối, và không có biến môi trường `QUEUE_*` tích hợp sẵn). **Đặc biệt lưu ý: adapter bộ nhớ tích hợp sẵn cho hàng đợi có tên dạng camelCase là `inMemory`** (không phải `memory`).

Tệp `server/config/queue.ts` của mẫu mặc định chỉ cấu hình sẵn backend `inMemory` đơn tiến trình (mặc định `persistence.path: storage/queue`, mặc định `concurrency` và `attempts` đều là `1`). Ghi đè mức độ đồng thời, số lần thử lại hoặc backoff trong `config.yml` khi cần:

```yaml
# Ví dụ tinh chỉnh trong config.yml
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

Đầy đủ các tùy chọn backend và thứ tự ưu tiên (tùy chọn theo từng lượt publish > `manager.configure()` > cấu hình backend > mặc định):

| Tùy chọn | Mặc định | Mô tả |
| --- | --- | --- |
| `adapter` | Bắt buộc | `'inMemory'` (tích hợp sẵn) hoặc `'redis'` (plugin Enterprise) |
| `namespace` | `appName` | Không gian tên vật lý (không rỗng, không chứa ký tự điều khiển, tối đa 256 byte UTF-8) |
| `concurrency` | `1` | Mức độ đồng thời theo từng instance, từng hàng đợi (số nguyên dương) |
| `rateLimit` | Không | `{ max, duration }` (mili-giây, giới hạn tần suất toàn cục trên nhiều instance); truyền `null` để xóa giới hạn đã lưu |
| `attempts` | `1` | Số lần thực thi tối đa khi thất bại (bao gồm lần chạy đầu tiên) |
| `backoff` | Không | Số mili-giây hoặc `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }` (chỉ hỗ trợ các chiến lược tích hợp của BullMQ) |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | Chính sách lưu giữ lịch sử hoàn tất và thất bại (`age` tính bằng giây) |
| `jobIdProducer` | Không | Chỉ cấu hình bằng code: `(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | Chỉ dành cho `inMemory` (truyền cho adapter khác sẽ ném lỗi) |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | Ngân sách thời gian khởi tạo, chờ tắt êm ái và gia hạn trước khi cưỡng bức ngắt (mili-giây) |

Adapter `inMemory` tích hợp sẵn cấm khai báo `connection` và `queueBackend`. Tệp trạng thái của nó chỉ được ghi xuống `<persistence.path>/queue.<base64url>.state.json` khi tắt sạch sẽ; sự cố sập tiến trình sẽ làm mất các thay đổi chưa ghi, vì vậy chỉ dùng nó cho phát triển và kiểm thử đơn tiến trình.

### Triển khai đa instance: Chuyển sang backend Enterprise Redis

> [!NOTE]
> Backend hàng đợi Redis được cung cấp bởi plugin Enterprise `@nocobase/app-plugin-queue-redis` (xây dựng trên BullMQ). Các mẫu Community và Professional không bao gồm plugin này; mẫu Enterprise cài đặt sẵn nhưng chưa bật, vì vậy trước khi dùng bạn phải đăng ký tường minh `@nocobase/app-plugin-queue-redis/server` trong `server/plugins.ts` trên mọi instance.

Sau khi đăng ký plugin, chuyển backend mặc định sang `redis` trong `config.yml`:

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- **Không tự hạ cấp âm thầm**: Chọn một adapter chưa đăng ký sẽ ném lỗi trực tiếp lúc khởi động và không bao giờ âm thầm quay về `inMemory`. `setup()` kiểm tra toàn bộ cấu hình backend có adapter đã được đăng ký.
- **Yêu cầu vận hành Redis**: Bật lưu trữ bền vững và `maxmemory-policy noeviction`. **Không hỗ trợ Redis Cluster và `keyPrefix` của ioredis.** Để cung cấp `BackendFactory` tùy chỉnh cho BullMQ, hãy đăng ký `new RedisQueueImplementation({ custom: factory })` trong một Provider thuộc ứng dụng và chọn nó qua `queueBackend`.

> [!NOTE]
> **Lưu ý chuyển đổi khai báo plugin cũ**: Khai báo `defineServerPlugin({ queue: { jobs } })` cũ đã bị ngừng khuyến nghị và bị bỏ qua lúc chạy (khởi động sẽ ghi cảnh báo, còn `pnpm nocobase plugin inspect` báo `SERVER_QUEUE_JOBS_DEPRECATED`). Hãy đăng ký consumer hàng đợi qua `queueServiceToken` trong `ServiceProvider.boot()`, hoặc chuyển các tác vụ thông thường sang [Tác vụ nền](jobs.md).

## Tài liệu liên quan

- [Tác vụ nền](jobs.md): Tác vụ nền chạy một lần thông thường, bộ thực thi lịch định kỳ và worker thread
- [Message broker](message-broker.md): Sự kiện bất đồng bộ liên module dựa trên Outbox giao dịch và Inbox lũy đẳng
- [Danh mục Service token](../../reference/service-tokens.md): Tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Kiểm thử](../testing.md): Môi trường kiểm thử cô lập, kiểm thử hàng đợi đơn nút và kiểm thử tích hợp Redis đa instance
