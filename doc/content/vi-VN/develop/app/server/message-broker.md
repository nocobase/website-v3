---
title: Message broker
metaDescription: "Hướng dẫn từng bước về @nocobase/message-broker và @nocobase/app-plugin-message-broker trong NocoBase 3: Outbox giao dịch và Inbox lũy đẳng, kiểm tra Schema và điều khiển kết toán, bộ chuyển tiếp dùng khóa đồng thời đa instance, cấu hình ràng buộc và tích hợp Enterprise RabbitMQ."
---

Hãy sử dụng message broker của NocoBase 3 (`@nocobase/message-broker`) khi ứng dụng của bạn gặp một trong hai tình huống sau:

- **Sự kiện nghiệp vụ nhất quán theo giao dịch**: Thao tác ghi dữ liệu nghiệp vụ và phát sự kiện phải commit nguyên tử — không phát gì nếu giao dịch rollback, và không bao giờ mất sự kiện một khi giao dịch đã commit.
- **Nhiều phân hệ tiêu thụ độc lập ở hạ nguồn**: Nhiều module cùng phản ứng với một sự kiện, có cơ chế thử lại, xử lý thư chết (dead-letter) và khử trùng lặp lũy đẳng độc lập mà không chặn lẫn nhau.

Mẫu mặc định đã đăng ký sẵn `MessageBrokerServiceProvider` trong `server/app.ts`, cài đặt và bật sẵn `@nocobase/app-plugin-message-broker` (cung cấp bảng Outbox, bảng Inbox và bộ chuyển tiếp relay), đồng thời cấu hình sẵn backend `inMemory` trong tiến trình dùng được ngay tại `server/config/message-broker.ts`.

> [!TIP]
> Nếu bạn chỉ cần làm mới các trang trình duyệt đang mở, xem [Realtime](realtime.md). Với tác vụ nền chạy một lần hoặc tác vụ định kỳ, xem [Tác vụ nền](jobs.md). Với hàng đợi tác vụ có độ trễ, ưu tiên hoặc giới hạn tần suất toàn cục, xem [Hàng đợi](queues.md).

## Các thành phần cốt lõi và trách nhiệm

| Thành phần | Phiên bản và trạng thái mặc định | Trách nhiệm |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community (đăng ký sẵn trong mẫu mặc định) | Dịch vụ cốt lõi (`messageBrokerServiceToken`), backend `inMemory` tích hợp sẵn, codec, kiểm tra năng lực và bộ kiểm thử hợp đồng |
| `@nocobase/app-plugin-message-broker` | Community (cài đặt và bật sẵn mặc định) | Migration bảng `messageBrokerOutbox` và `messageBrokerInbox`, `OutboxRelay` (`messageBrokerOutboxRelayToken`) và tác vụ dọn dẹp định kỳ |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Enterprise (cài sẵn trong mẫu Enterprise; phải đăng ký tường minh trước khi bật) | Adapter RabbitMQ dựa trên `amqplib` (`adapter: 'rabbitmq'`), kiểm tra topology dựng sẵn, thử lại có độ trễ và định tuyến dead-letter |

Code nghiệp vụ chỉ tham chiếu **tên publisher logic** và **tên subscription logic** (khớp biểu thức `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`), còn cấu hình sẽ ánh xạ chúng tới backend cụ thể cùng queue hoặc exchange vật lý.

## Bắt đầu nhanh: Outbox giao dịch và Inbox lũy đẳng

Lấy luồng đặt đơn hàng (`orderEvents`) sang tạo vận đơn (`orderShipments`) làm ví dụ, dưới đây là cách hoàn thiện trọn vẹn vòng lặp Outbox + Inbox trong hai bước.

### Bước 1: Phát sự kiện bên trong giao dịch nghiệp vụ (Outbox)

Truyền `{ transaction }` từ kết nối cơ sở dữ liệu mặc định vào `publish()` để thao tác ghi bảng nghiệp vụ và dòng outbox cùng commit nguyên tử trong một giao dịch cơ sở dữ liệu duy nhất:

```ts
// Bên trong dịch vụ nghiệp vụ hoặc route handler
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

Ba ràng buộc quan trọng của việc xuất bản trong giao dịch:

- **Bắt buộc dùng giao dịch trên kết nối mặc định**: Truyền kết nối không phải giao dịch hoặc không phải kết nối CSDL mặc định sẽ bị từ chối ngay lập tức. Cả xuất bản giao dịch lẫn `inbox: true` đều thất bại nếu `@nocobase/app-plugin-message-broker` chưa được bật.
- **Giới hạn kích thước thân thông điệp `65.535` byte**: Payload lưu trong outbox bị giới hạn chặt (đồng nhất theo giới hạn `BLOB` của MySQL trên mọi hệ quản trị CSDL; vượt quá sẽ ném `RangeError` đồng bộ). Với đối tượng lớn, chỉ truyền ID nghiệp vụ.
- **Chuyển tiếp bất đồng bộ sau commit**: Xuất bản giao dịch trả về `{ messageId, deferred: true }` và đánh thức relay bất đồng bộ tại `afterCommit` mà không làm chậm giao dịch nghiệp vụ. Gọi trực tiếp `publish()` không kèm `{ transaction }` chỉ thực hiện được sau khi ứng dụng đã sẵn sàng (timeout `10.000` ms) và chỉ phù hợp khi không cần tính nguyên tử với cơ sở dữ liệu.

### Bước 2: Tiêu thụ lũy đẳng với Inbox trong Provider

Đăng ký subscription trong `ServiceProvider.boot()`, bật `inbox: true`, kiểm tra payload bằng bộ kiểm định Standard Schema như Zod và `await` hàm hủy đăng ký trong `shutdown()`:

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> Trên backend `inMemory` mặc định, nếu một publisher và subscription có cùng tên (ví dụ đều tên `'orderEvents'`), framework tự động liên kết ngầm chúng với nhau. Khi một hoặc nhiều subscription (`'orderShipments'`, `'customerOrderStats'`) cùng đăng ký theo dõi một topic dùng chung `'orderEvents'` như ví dụ trên, hãy khai báo `topic: orderEvents` trong `config.yml` (xem mục cấu hình bên dưới).

Ba nguyên tắc thiết yếu khi bật `inbox: true`:

- **Tự động khử trùng lặp trong giao dịch**: Framework mở một giao dịch trên kết nối mặc định và chèn `(subscription, messageId, processedAt)` vào bảng `messageBrokerInbox` trước. Chỉ xung đột ràng buộc duy nhất trên lệnh chèn này mới xác nhận ngay (ack) và bỏ qua handler (xung đột duy nhất trên các bảng nghiệp vụ bên trong handler vẫn được xử lý như lỗi có thể thử lại).
- **Mọi truy cập cơ sở dữ liệu phải đi qua `context.transaction`**: Tất cả thao tác đọc và ghi CSDL bên trong handler tiêu thụ bắt buộc dùng `context.transaction`; nếu không, tính nguyên tử bị phá vỡ và SQLite sẽ rơi vào deadlock. Trả về `retry()` hoặc `reject()` từ một handler `inbox` sẽ rollback toàn bộ giao dịch, hoàn tác đồng thời cả dữ liệu nghiệp vụ lẫn bản ghi inbox.
- **Tác dụng phụ bên ngoài vẫn cần khóa lũy đẳng**: Inbox chỉ bảo vệ giao dịch cơ sở dữ liệu của chính ứng dụng hiện tại. Khi gọi HTTP API bên ngoài hoặc gửi email, bạn vẫn phải truyền `message.messageId` làm khóa lũy đẳng phía ngoài.

## Ngữ nghĩa tiêu thụ, cơ chế relay và phối hợp bất đồng bộ

### Codec, kiểm tra schema và điều khiển kết toán

- **Codec và kiểm tra hợp lệ**: Mặc định sử dụng `jsonCodec`; truyền `rawCodec` (`Buffer`) hoặc `Codec` tùy chỉnh cho payload nhị phân thô. Mỗi subscription chỉ được gắn duy nhất một tổ hợp `{ codec, schema, inbox }` và duy nhất một handler; yêu cầu lại cùng một subscription với tùy chọn khác sẽ ném lỗi. **Cả lỗi giải mã codec lẫn lỗi kiểm tra schema đều chuyển thẳng sang `deadLetter` mà không gọi handler hay thử lại.** Các `headers` của thông điệp chỉ chấp nhận giá trị kiểu chuỗi.
- **Kết quả kết toán tường minh**: Trả về bình thường sẽ xác nhận hoàn tất (`ack()`), ném lỗi sẽ thử lại tới tối đa `maxAttempts`, hoặc bạn có thể trả về các hàm kết toán tường minh được export từ `@nocobase/message-broker`:
  - `ack()`: xác nhận đã xử lý xong;
  - `retry({ delay })`: yêu cầu thử lại (`delay > 0` đòi hỏi backend có năng lực `delayedRetry`, nếu không sẽ chuyển thẳng sang `deadLetter` lúc chạy);
  - `reject(reason)`: chuyển thẳng sang thư chết mà không thử lại.
- **Kiểm tra năng lực lúc khởi động và bảo vệ khi tắt ứng dụng**: Trong `setup()`, broker đối chiếu yêu cầu của subscription với ma trận năng lực của backend (`deadLetter` là bắt buộc, `concurrency > 1` yêu cầu `perMessageAck`, `retryDelay > 0` yêu cầu `delayedRetry`, và `ordered: true` yêu cầu `orderedByKey`; thiếu năng lực sẽ ném `UnsupportedCapabilityError`). Khi quá trình tắt ứng dụng hủy `context.signal`, việc ném lỗi hoặc trả về `retry()` sẽ thử lại ngay với `delay: 0` (ngay cả khi đã chạm `maxAttempts`) để thông điệp bị ngắt do tắt máy không bị đẩy oan sang thư chết.

### Outbox relay và khóa đồng thời đa instance

- **Khóa đồng thời đa instance**: Relay trên mỗi instance kiểm tra trước xem có dòng đến hạn nào không bằng một truy vấn có chỉ mục duy nhất. Khi có việc, nó thử lấy khóa không chặn `tryRun(..., 0)` trên `message-broker:outbox` qua [Khóa đồng thời](concurrency.md) và xử lý tối đa `100` dòng mỗi lô theo thứ tự `id ASC`. Cấu hình khóa đồng thời Redis dùng chung giúp tránh nhiều instance quét relay trùng nhau; khi không có khóa dùng chung, `messageId` ổn định và `inbox` sẽ hấp thụ các lần giao trùng lặp.
- **Backoff hàm mũ không giới hạn và hoãn cùng khóa trong từng lượt quét**: Các lần chuyển tiếp thất bại sẽ thử lại theo backoff hàm mũ (`2s, 4s, 8s...`, trần tối đa **5 phút**) với **số lần thử lại không giới hạn**, không bao giờ vứt bỏ bản ghi đã commit (`lastError` được cắt ở `1024` ký tự). Trong một lượt quét, lỗi trên một `key` sẽ tạm hoãn các dòng phía sau cùng `(publisher, key)` trong lượt đó, nhưng **không đảm bảo thứ tự toàn cục nghiêm ngặt giữa các lượt khác nhau**.
- **Dọn dẹp định kỳ và giới hạn của `inMemory`**: Relay dọn các dòng `messageBrokerOutbox` và `messageBrokerInbox` đã hết hạn mỗi giờ một lần dưới khóa đồng thời. Lưu ý rằng backend `inMemory` không lưu bền vững sau khi xác nhận trong bộ nhớ, nên tiến trình thoát vẫn làm mất các thông điệp chưa tiêu thụ; hãy chuyển sang message broker bền vững ở môi trường production.

### Chuyển công việc tốn thời gian sang Hàng đợi hoặc Tác vụ nền

Consumer thông điệp không nên bị chặn trong thời gian dài. Hãy bàn giao công việc nặng sang [Hàng đợi](queues.md) hoặc [Tác vụ nền](jobs.md) và khử trùng lặp bằng `message.messageId`:

- **Chuyển sang [Hàng đợi](queues.md)**: Tạo một job ID hợp lệ từ `message.messageId` thông qua `jobIdProducer` (ví dụ `` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``) để ngăn xếp hàng trùng lặp khi giao lại;
- **Chuyển sang [Tác vụ nền](jobs.md)**: Khử trùng lặp lũy đẳng qua một khóa duy nhất sinh từ `message.messageId` trên bảng nghiệp vụ đích.

## Cấu hình production và tích hợp Enterprise RabbitMQ

### Ràng buộc logic và thiết lập Outbox

Tệp `server/config/message-broker.ts` của mẫu mặc định dùng `validateAppMessageBrokerConfig` để áp đặt lược đồ gốc nghiêm ngặt (chỉ cho phép `default` và `backends`, và hai backend không được khai báo trùng tên publisher hay subscription), mặc định là `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }`. Hãy khai báo ánh xạ topic, mức độ đồng thời và tham số thử lại tường minh trong `config.yml`:

```yaml
# Ví dụ khai báo ràng buộc subscription tường minh trong config.yml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **Phân giải ràng buộc**: Backend khai báo tường minh tên đó sẽ được chọn. Nếu không, backend mặc định chỉ được dùng khi nó hỗ trợ ràng buộc ngầm định (chỉ `inMemory` đặt `implicitBindings === true`). Các backend production như RabbitMQ luôn bắt buộc khai báo tường minh mọi publisher và subscription.
- **Yêu cầu động sau khi khởi động (`lateBinding`)**: Một tên mới được truy cập lần đầu sau `setup()` sẽ kích hoạt kiểm tra năng lực và topology trực tiếp. Các lần kiểm tra thất bại không bị lưu đệm, nên ngay khi đội vận hành tạo đủ tài nguyên broker còn thiếu, ứng dụng sẽ hoạt động ngay mà không cần khởi động lại.

`@nocobase/app-plugin-message-broker` còn đọc mục `messageBrokerOutbox` để cấu hình chu kỳ quét relay và thời gian lưu giữ (tất cả đều là số nguyên mili-giây, không có biến môi trường tích hợp sẵn):

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # Chu kỳ quét, mặc định 5000 ms (1..2147483647)
  outboxRetention: 86400000 # Thời gian giữ dòng outbox đã gửi, mặc định 1 ngày (0 sẽ xóa ở đợt dọn kế tiếp)
  inboxRetention: 604800000 # Thời gian giữ dòng khử trùng lặp inbox, mặc định 7 ngày
```

> [!NOTE]
> Tệp `server/config/index.ts` của mẫu mặc định không khai báo tường minh `messageBrokerOutbox` qua `defineAppConfig`. Đặt mục này trong `config.yml` vẫn có hiệu lực và được relay kiểm tra hợp lệ, nhưng nó sẽ không hiển thị trong `pnpm nocobase config manifest`.

### Tích hợp Enterprise RabbitMQ

> [!NOTE]
> Adapter RabbitMQ được cung cấp bởi plugin Enterprise `@nocobase/app-plugin-message-broker-rabbitmq`. Các mẫu Community và Professional không bao gồm plugin này; mẫu Enterprise cài đặt sẵn nhưng chưa bật, nên trước khi dùng bạn phải đăng ký tường minh `@nocobase/app-plugin-message-broker-rabbitmq/server` trong `server/plugins.ts` và ánh xạ biến môi trường mật khẩu trong `server/config/message-broker.ts` bằng `rabbitmqPasswordEnvironment` (từ `@nocobase/app-plugin-message-broker-rabbitmq/config`).

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

Bốn ranh giới trọng yếu khi triển khai RabbitMQ trên production:

- **Kết nối và kiểm tra topology dựng sẵn**: `connection` hỗ trợ các trường tách rời (`host` / `port` / `vhost` / `username` / `password` / `tls`, đi kèm `rabbitmqPasswordEnvironment`) hoặc URL kết nối (`amqp://` / `amqps://`; tùy chọn TLS chỉ được phép khi dùng `amqps:`). Toàn bộ exchange và queue phải do đội vận hành tạo sẵn trước; lúc khởi động hệ thống chạy kiểm tra thụ động `checkExchange` / `checkQueue` và chặn khởi động với `MissingTopologyError` nếu thiếu bất kỳ thành phần nào.
- **Năng lực và bẫy `maxAttempts`**: RabbitMQ cung cấp `perMessageAck: true`, `delayedRetry: true`, `deadLetter: true` và **`orderedByKey: false`**. **Khi không có tuyến `retry`, `maxAttempts` mặc định là `1` (chỉ mặc định là `3` khi đã cấu hình `retry`), và đặt `maxAttempts` lớn hơn `1` khi không có `retry` sẽ ném `TypeError`**; cấu hình `retryDelay` mà không có `retry` sẽ ghi cảnh báo và bị bỏ qua.
- **Các queue tách biệt và thử lại có độ trễ**: `queue` đầu vào, `retry.queue` và `deadLetter.queue` phải hoàn toàn khác nhau. Thử lại có độ trễ được cài đặt qua `expiration` AMQP trên từng thông điệp kết hợp dead-letter quay ngược lại queue đầu vào (trộn nhiều mức độ trễ trong cùng một queue có thể gây nghẽn đầu hàng do TTL).
- **Publisher confirms và dự phòng dead-letter**: Publisher dùng `ConfirmChannel` (`mandatory: true`, `persistent: true`, timeout xác nhận `9.000` ms); thông điệp không định tuyến được sẽ kích hoạt `basic.return` và làm `publish()` thất bại. Framework dành riêng các header giao thức `x-nocobase-*`. Bỏ qua tuyến `deadLetter` sẽ ghi cảnh báo lúc khởi động, và lỗi cuối cùng chỉ ghi nhận danh mục lỗi đã lọc dữ liệu nhạy cảm trước khi gọi `nack(delivery, false, false)`.

## Công cụ kiểm thử và bộ kiểm thử hợp đồng

- **Chủ động đẩy relay trong kiểm thử tích hợp**: Trong các bài kiểm thử cơ sở dữ liệu cô lập (xem [Kiểm thử](../testing.md)) với backend `inMemory`, phân giải `messageBrokerOutboxRelayToken` từ `@nocobase/app-plugin-message-broker/server` rồi gọi tường minh `await relay.round()` và `await relay.idle()` để đẩy luồng chuyển tiếp outbox một cách xác định mà không phải chờ chu kỳ quét 5 giây. Kiểm tra thư chết qua `inMemory.deadLetters(subscription)` và xem trạng thái `outbox` / `inbox` bằng `broker.describe()`.
- **Kiểm thử tuân thủ hợp đồng cho adapter tùy chỉnh**: Khi xây dựng một adapter message broker bên thứ ba, chạy `defineMessageBrokerContract` được export từ `@nocobase/message-broker/contract` để xác minh đáp ứng đầy đủ hợp đồng.

## Tài liệu liên quan

- [Khóa đồng thời](concurrency.md): Cấu hình khóa dùng chung cho outbox relay trên nhiều instance
- [Hàng đợi](queues.md): Hàng đợi hỗ trợ giao chậm, độ ưu tiên, giới hạn tần suất và khử trùng lặp bằng `jobIdProducer`
- [Tác vụ nền](jobs.md): Tác vụ nền chạy một lần thông thường và tác vụ định kỳ
- [Realtime](realtime.md): Thông báo đẩy thời gian thực gọn nhẹ cho trình duyệt đang hoạt động
- [Danh mục Service token](../../reference/service-tokens.md): Tra cứu nhanh đường dẫn import cho các service token cốt lõi và plugin
- [Kiểm thử](../testing.md): Môi trường kiểm thử CSDL cô lập và tổ chức kiểm thử tích hợp ứng dụng
