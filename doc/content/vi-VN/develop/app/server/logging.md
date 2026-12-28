---
title: Ghi nhật ký
metaDescription: "Hướng dẫn từng bước sử dụng @nocobase/logging và loggingToken trong ứng dụng server NocoBase 3: lấy logger có tên và child logger, liên kết requestId, hiểu cơ chế che ẩn bí mật hai lớp, điều chỉnh logging.level trực tuyến và cấu hình xoay vòng tệp config.yml cùng Pino transport tùy chỉnh."
---

NocoBase 3 bao bọc Pino trong `@nocobase/logging`, được `LoggingProvider` gắn làm singleton `loggingToken` trong container để xử lý nhật ký tệp dạng JSON Lines có cấu trúc, đầu ra console, nhật ký truy cập HTTP và che ẩn trường nhạy cảm.

Bản mẫu mặc định đã đăng ký sẵn `LoggingProvider` và `requestLoggingMiddleware` trong `server/app.ts`, đồng thời cấu hình sẵn đầu ra tệp xoay vòng và console trong `server/config/logging.ts`. **Trong quá trình phát triển, bạn không cần thiết lập thêm: hãy resolve trực tiếp `loggingToken` để ghi nhật ký có cấu trúc.**

> [!TIP]
> Hướng dẫn này trình bày về **nhật ký vận hành ứng dụng** dành cho nhà phát triển và đội vận hành phục vụ gỡ lỗi. Với bản ghi nghiệp vụ phục vụ tuân thủ bảo mật, truy cứu trách nhiệm chủ thể và dấu vết thay đổi dữ liệu, hãy sử dụng [Nhật ký kiểm toán](audit-logs.md). Để khai báo mục cấu hình tùy chỉnh và tải lại trực tuyến, hãy xem [Cấu hình](configuration.md).

## Bắt đầu nhanh: ghi nhật ký có cấu trúc và liên kết yêu cầu

### 1. Lấy logger có tên và tạo child logger

Gọi `logging.getLogger(source)` để lấy và lưu cache một Pino `Logger` có tên (tự động ghi nhận `logger: source`, hoặc `'system'` khi bỏ qua). Hãy tuân thủ quy ước của Pino: **truyền đối tượng chứa các trường có cấu trúc trước và thông điệp tĩnh ngắn gọn sau**, đồng thời đặt đối tượng lỗi dưới khóa `err` để tự động trích xuất stack trace và che ẩn thông tin nhạy cảm:

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // Tạo child logger cho thao tác nghiệp vụ này để tránh lặp lại trường trên từng dòng log
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Đang xử lý thanh toán đơn hàng');

  try {
    // Thực hiện thu tiền và cập nhật trạng thái đơn hàng
    log.info({ status: 'paid' }, 'Thanh toán đơn hàng thành công');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Thanh toán đơn hàng thất bại');
    throw err;
  }
}
```

### 2. Truyền `requestId` trong HTTP route

Framework không gắn thực thể `Logger` vào `c.var` của Hono. Trong các route tùy chỉnh, hãy resolve `loggingToken` từ container để lấy `Logger` có tên, và lấy mã yêu cầu hiện tại bằng `getRequestId(c)` xuất từ `@nocobase/app-server/router` nhằm liên kết nhật ký nghiệp vụ với nhật ký truy cập HTTP do framework ghi lại:

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

Để xem mẫu endpoint production hoàn chỉnh gồm xác thực, phân quyền và kiểm tra dữ liệu đầu vào, hãy xem [Routes](routes.md). Để tiêm `Logger` qua constructor trong một `ServiceProvider`, hãy xem [Dịch vụ và container](services-and-container.md).

## Cơ chế cốt lõi và các ranh giới an toàn

### Mức log và giới hạn kích thước mỗi dòng

Các mức tích hợp sẵn xếp từ nghiêm trọng nhất đến thấp nhất gồm `fatal`, `error`, `warn`, `info` (mặc định), `debug`, `trace` và `silent` (tắt). Bạn có thể khai báo thêm mức tùy chỉnh qua `logging.customLevels`.

- **Không nội suy giá trị động vào chuỗi thông điệp**: hãy đặt ID, trạng thái và thời lượng vào đối tượng trường có cấu trúc để dễ tìm kiếm và tổng hợp. Các trường nền (`time`, `level`, `logger`, `service`, `appId`) được framework tự động bổ sung.
- **Bảo vệ chống tràn dòng `32 KiB`**: đầu ra tệp và console tích hợp sẵn tự động nén gọn bất kỳ bản ghi đã tuần tự hóa nào vượt quá `32 KiB` và đánh dấu `truncated: true` (chỉ giữ lại siêu dữ liệu cốt lõi, stack lỗi đã cắt gọn và các trường liên kết chính). Tuyệt đối không ghi trực tiếp toàn bộ thân yêu cầu hoặc mảng lớn vào log.

### Ghi nhật ký truy cập HTTP tự động và `requestId`

Framework tự động gắn `requestIdMiddleware()` lên router `/api`, còn bản mẫu mặc định đăng ký `requestLoggingMiddleware` lên router gốc trong `server/app.ts` (chỉ ghi nhận `/api` và `/api/*`):

- **Truyền `requestId`**: tái sử dụng header `x-request-id` hợp lệ gửi đến hoặc tự động sinh UUID mới. Cùng giá trị đó được ghi vào nhật ký truy cập, phản hồi lại trong header `x-request-id` và đưa vào `error.requestId` trên các phản hồi `ApiError`.
- **Mức log theo mã trạng thái**: tự động ghi nhật ký các yêu cầu `/api` và `/api/*` (bỏ qua đường dẫn ngoài API và `/api/healthz`, dùng nguồn logger `'request'`): bắt đầu yêu cầu ở mức `debug`, `< 400` ở mức `info`, `400..499` ở mức `warn`, và `>= 500` hoặc ngoại lệ ném ra ở mức `error`.
- **Bảo vệ đường dẫn và tham số**: `req.path` chỉ ghi mẫu route của Hono (chẳng hạn `/api/orders/:id`), tuyệt đối không ghi URL thô có thể chứa token. Tham số route và query trải qua danh sách cho phép và kiểm tra tên nhạy cảm: giá trị `req.params` không nằm trong danh sách cho phép bị thay bằng `'[REDACTED]'`, và các mục `req.query` không được phép bị loại bỏ. Các header yêu cầu thuộc danh sách cho phép có kiểm soát chỉ được ghi ở mức `debug` hoặc khi mã trạng thái `>= 400`.

### Che ẩn bí mật tự động hai lớp

Ghi nhật ký phía server mặc định bật hai lớp che ẩn độc lập để ngăn rò rỉ thông tin xác thực ngoài ý muốn:

1. **Lớp 1: Pino `redact`** (26 đường dẫn mặc định tích hợp sẵn): bao phủ các khóa ở cấp cao nhất và lồng một cấp gồm `password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey` và `secret`, cùng với `authorization` và `cookie` ở cấp cao nhất và trong header yêu cầu (gồm cả dạng chữ thường và viết hoa chữ cái đầu). Quy tắc `redact` tùy chỉnh sẽ tự động gộp với các đường dẫn mặc định thay vì ghi đè chúng.
2. **Lớp 2: Che ẩn bắt buộc ở đầu ra tích hợp sẵn và bộ tuần tự hóa `err` (`sanitizeLog()`)**: được áp dụng tại biên ghi tệp/console tích hợp sẵn và biên tuần tự hóa lỗi, vẫn duy trì hiệu lực ngay cả khi cấu hình `logging.redact: false`. Lớp này đệ quy làm sạch các tên khóa nhạy cảm (đồng thời giữ nguyên các khóa đếm mức sử dụng như `inputTokens`, `maxTokens` và `tokensUsed`), khóa riêng PEM, token `Bearer` / `Basic`, thông tin đăng nhập trong URL và các tiền tố API token phổ biến.

> [!WARNING]
> Cấu hình một Pino `transport` tùy chỉnh sẽ đi vòng qua luồng đầu ra tệp và console tích hợp sẵn, khiến chỉ còn Lớp 1 Pino `redact` và lớp che ẩn trong bộ tuần tự hóa `err` hoạt động. Tuyệt đối không đặt `logging.redact: false` khi dùng `transport` tùy chỉnh, và đảm bảo hệ thống thu thập log phía sau xử lý che ẩn đúng cách.

## Cấu hình production và tinh chỉnh trực tuyến

### Cấu hình `config.yml` và điểm khác biệt của bản mẫu mặc định

Tệp `server/config/logging.ts` trong bản mẫu mặc định đặt sẵn `level: 'info'`, bật nhật ký tệp xoay vòng (`storage/logs`, tiền tố `app`, lưu 7 ngày, tối đa 10 MB mỗi tệp, tổng 500 MB) và tách riêng nhật ký truy cập `request` sang một tiền tố tệp riêng. Trong mã nguồn, `console.pretty` tự động chọn mặc định dựa trên `NODE_ENV !== 'production'`.

> [!NOTE]
> Tệp `config.example.yml` của bản mẫu hướng tới triển khai production nên đặt tường minh `console.pretty: false`. Nếu bạn sao chép trực tiếp nó thành `config.yml` để phát triển cục bộ, console cũng sẽ in từng dòng JSON; hãy đổi `console.pretty` thành `true` hoặc xóa mục này để khôi phục định dạng dễ đọc.

Ghi đè thiết lập trong `config.yml` cho production khi cần, hoặc tách các mô-đun phát sinh lưu lượng lớn sang tệp log riêng:

```yaml
# Ví dụ ghi đè config.yml cho môi trường production
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| Tùy chọn | Mặc định | Chế độ áp dụng | Mô tả |
| --- | --- | --- | --- |
| `level` | `'info'` | Cập nhật trực tuyến (`live`) | Ánh xạ từ biến môi trường `APP_LOG_LEVEL` |
| `console.enabled` / `pretty` | `true` / `true` ở môi trường dev | Cần khởi động lại | Khi `pretty: true`, log mức `INFO` từ `request` lược bớt chi tiết rườm rà trên console (nhật ký tệp vẫn đầy đủ) |
| `console.color` | Tự động (`FORCE_COLOR` > `NO_COLOR` > `isTTY`) | Cần khởi động lại | Chỉ có tác dụng khi `console.pretty: true` |
| `file.enabled` | `true` | Cần khởi động lại | Khi tắt toàn cục là `false`, khai báo `loggers.<source>.file.enabled: true` theo từng nguồn không thể bật lại đầu ra tệp |
| `file.directory` / `name` | `storage/logs` / `'app'` | Cần khởi động lại | Môi trường multi-app lưu trữ tập trung khóa thư mục vào `storage/logs`; `name` chỉ cho phép `[a-zA-Z0-9_-]+` |
| `file.retentionDays` | `7` | Cần khởi động lại | Thời hạn lưu giữ tính theo ngày cho các tệp log lưu trữ (số nguyên dương) |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | Cần khởi động lại | Giới hạn kích thước từng tệp và tổng dung lượng thư mục (giá trị trước phải `<=` giá trị sau) |
| `loggers.<source>` | Mặc định chỉ tách riêng `request` | Cần khởi động lại | Ghi đè theo nguồn cho `level`, `enabled`, `base`, `redact` và `file` (`file` theo nguồn chỉ hỗ trợ `enabled`, `name` và `directory`; nhiều nguồn có thể dùng chung một `file.name`) |

- **Cô lập đầu ra CLI**: khi chạy lệnh qua CLI ứng dụng, log console tự động chuyển sang `stderr` để đầu ra chuẩn `--json` luôn sạch sẽ.
- **Các trường đã lỗi thời**: `logging.default`, `logging.pretty` và `logging.file.maxSizeMB` cũ đã lỗi thời và phát sinh cảnh báo; hãy dùng `getLogger(name)`, `logging.console.pretty` và `logging.file.maxTotalSizeMB` thay thế.

### Tạm thời điều chỉnh mức log trực tuyến

Chỉ `logging.level` hỗ trợ tải lại trực tuyến (thay đổi áp dụng ngay lập tức cho các logger đang hoạt động và các logger khởi tạo sau đó). Khi gỡ lỗi trực tiếp trên hệ thống, hãy tạm thời nâng mức lên `debug` qua config CLI (xem [Tham chiếu CLI](../../reference/cli.md)):

```bash
# Kiểm tra nguồn cấu hình đang có hiệu lực để chắc chắn APP_LOG_LEVEL hoặc chính sách host không ghi đè nó
pnpm nocobase config get logging.level --explain --json

# Tạm chuyển sang debug (có hiệu lực ngay mà không cần khởi động lại)
pnpm nocobase config set logging.level=debug --target store

# Gỡ bỏ ghi đè sau khi xử lý xong sự cố để khôi phục mức nền ban đầu
pnpm nocobase config unset logging.level --target store
```

Nếu `APP_LOG_LEVEL` được thiết lập trong biến môi trường hoặc runtime multi-app lưu trữ tập trung áp đặt chính sách ghi nhật ký, các thay đổi trong kho lưu trữ cấu hình lúc chạy sẽ bị nguồn có độ ưu tiên cao hơn che phủ.

## Nâng cao: xoay vòng tệp, transport tùy chỉnh và điều khiển bằng mã

### Xoay vòng tệp tích hợp sẵn và điều khiển bằng mã

- **Lưu trữ xoay vòng tích hợp sẵn**: tệp được đặt tên theo mẫu `<name>.<YYYY-MM-DD>.<000000>.log`. Khi khởi động lại, hệ thống tự động ghi tiếp vào tệp mới nhất của ngày hiện tại. Kích thước được kiểm tra trước mỗi lần ghi để tránh vượt ngưỡng và bị cắt cụt, còn các tệp cũ vượt quá `retentionDays` hoặc `maxTotalSizeMB` sẽ được dọn bất đồng bộ theo thời gian sửa đổi (luôn giữ lại tệp đang mở ghi).
- **Điều khiển mức log bằng mã và kiểm thử đơn vị**: gọi `logging.setLevel(level, loggerName?)` để thay đổi mức log linh hoạt lúc chạy (`LoggingProvider.shutdown()` tự động xả bộ đệm và đóng luồng tệp khi tắt). Trong kiểm thử đơn vị, dùng `createSilentLoggingConfig()` xuất từ `@nocobase/logging` để giữ đầu ra kiểm thử gọn gàng (xem [Kiểm thử](../testing.md)).

### Pino transport tùy chỉnh

Để chuyển tiếp nhật ký tới hệ thống thu thập bên ngoài như OpenTelemetry hoặc Loki, hãy cấu hình một Pino transport tiêu chuẩn trong `logging.transport` hoặc `logging.loggers.<source>.transport` (`destination` và `file` hỗ trợ biến giữ chỗ `{logger}`):

```yaml
# Ví dụ cấu hình Pino transport tùy chỉnh trong config.yml (chỉ dùng cho triển khai standalone)
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

Cần lưu ý ba ràng buộc khi dùng `transport` tùy chỉnh:

- Nó tiếp quản hoàn toàn và bỏ qua đầu ra `file` và `console` tích hợp sẵn của logger;
- Luồng bên dưới phải đóng được (triển khai `end()` và `once()`);
- **Trong môi trường multi-app lưu trữ tập trung, chính sách của host tự động tước bỏ transport tùy chỉnh** và rơi về đầu ra tích hợp sẵn.

## Tài liệu liên quan

- [Nhật ký kiểm toán](audit-logs.md): dấu vết tuân thủ cho thao tác ghi nghiệp vụ, che ẩn và cắt gọn dữ liệu, cùng kiểm toán cơ sở dữ liệu bản Enterprise
- [Cấu hình](configuration.md): thứ tự ưu tiên tệp cấu hình, ánh xạ biến môi trường và tải lại trực tuyến
- [Tham chiếu cấu hình](../../reference/configuration.md): mục lục `logging` và toàn bộ các mục cấu hình
- [Routes](routes.md): `getRequestId`, `ApiError` và các mẫu endpoint nghiệp vụ tùy chỉnh
- [Dịch vụ và container](services-and-container.md): tiêm `Logger` vào dịch vụ và vòng đời `ServiceProvider`
- [Service tokens](../../reference/service-tokens.md): `loggingToken` và đường dẫn import các service token cốt lõi
- [Kiểm thử](../testing.md): môi trường kiểm thử cô lập và mẫu kiểm thử đơn vị phía server
