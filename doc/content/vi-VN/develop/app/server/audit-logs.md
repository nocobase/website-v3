---
title: Nhật ký kiểm toán
metaDescription: "Hướng dẫn dành cho nhà phát triển server về nhật ký kiểm toán NocoBase 3: khai báo kiểm toán trên route bằng describeAudit() (một mục tiêu, khóa sau khi tạo, quan hệ nhiều mục tiêu và ranh giới che ẩn), cùng cấu hình và xây dựng driver audit.transports tùy chỉnh."
---

Chức năng kiểm toán nghiệp vụ trong NocoBase 3 do thư viện lõi độc lập `@nocobase/audit` cung cấp (không có subpath `@nocobase/app-server/audit`) và sử dụng kiến trúc server hai giai đoạn rõ ràng:

- **Tầng thu thập (khai báo kiểm toán)**: middleware khai báo trên route `describeAudit()` kết hợp với phạm vi bao phủ tự động tích hợp sẵn chuyển các thao tác ghi quan trọng thành các đối tượng `AuditEvent` có cấu trúc và đã được che ẩn dữ liệu nhạy cảm (không có lệnh gọi thủ công `audit.log()` bên trong dịch vụ nghiệp vụ);
- **Tầng đầu ra (`audit.transports`)**: phân phối song song từng `AuditEvent` tới một hoặc nhiều đích transport cấu hình trong `config.yml`, bao gồm driver `file` mã nguồn mở tích hợp sẵn, driver `database` bản Enterprise và các cài đặt `AuditTransportDriver` tùy chỉnh của bạn.

Bản mẫu mặc định tự động nối dây đường ống runtime kiểm toán, **nhưng sẽ chưa có sự kiện nào được thu thập cho đến khi ít nhất một đích `audit.transports` được cấu hình trong `config.yml`**.

> [!TIP]
> Sử dụng [Ghi nhật ký](logging.md) cho gỡ lỗi vận hành, đầu ra debug và dấu vết yêu cầu HTTP. Với quản trị viên cần truy vấn bản ghi, điều chỉnh thời gian lưu trữ và tải tệp xuất Excel trong **System settings › Audit logs**, hãy xem [Nhật ký kiểm toán](../../../manual/foundation/audit-logs.md).

## 1. Khai báo kiểm toán cho route theo hướng khai báo

### Nắm rõ phần nào được bao phủ tự động và phần nào cần khai báo thêm

Khi bất kỳ đích transport nào được bật, framework tự động ghi nhận các thao tác sau mà không cần khai báo thêm:

- **Các endpoint ghi dữ liệu chuẩn**: `createOne`, `updateOne` và `deleteOne` sinh ra từ `defineRepositoryApiRoutes` (áp dụng bắt buộc `captureBody: false`; các truy vấn đọc tự động được loại trừ);
- **Thay đổi cấu hình lúc chạy**: các thao tác cập nhật cấu hình và khởi động lại thực hiện qua kho cấu hình (`resource: 'config'`);
- **Thao tác ghi quan trọng trong các plugin chính thức**: xác thực, người dùng, phân quyền, API keys, tác vụ định kỳ và các plugin chính thức khác đã tích hợp sẵn khai báo `describeAudit()`.

Hãy gắn `describeAudit()` cho các **route ghi nghiệp vụ tùy chỉnh** còn lại khi cần. Hệ thống cung cấp thêm ba cơ chế điều khiển:

- **Loại trừ tường minh**: gắn `describeAudit(false)` cho các route không muốn ghi kiểm toán (có độ ưu tiên cao hơn mặc định của Repository và `autoDetect`).
- **Tự động phát hiện toàn cục (bật theo nhu cầu)**: `audit.autoDetect` mặc định là `false`; khi đặt `true`, framework sẽ tự động thu thập thêm mọi route `POST`, `PATCH`, `PUT` và `DELETE` không ẩn có khai báo `operationId`.
- **Tự động khử trùng lặp khi phát lại lũy đẳng**: khi dùng cùng `executeIdempotentMutation()` từ [Routes](routes.md), các yêu cầu thử lại trả về `2xx` hoặc `3xx` kèm header phản hồi `Idempotency-Replayed: true` sẽ tự động bị bỏ qua.

### Bốn mẫu khai báo kiểm toán phổ biến

#### 1. Khóa chính đã biết trước khi thực thi: `target(c)`

Đối với các thao tác mà đường dẫn route đã chứa sẵn khóa chính (chẳng hạn hoàn tiền, đổi trạng thái hoặc xóa), hãy khai báo mục tiêu ngay từ đầu bằng `target(c)`:

```ts
// server/routes/orders.ts (tập trung vào khai báo kiểm toán; xem tài liệu Routes và Phân quyền để biết đầy đủ phần xác thực/kiểm tra đầu vào)
import { describeAudit } from '@nocobase/audit';

router.post(
  '/orders/:id/refund',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_REFUND),
  describeAudit({
    action: 'orders:refund',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.refund',
      defaultValue: 'Hoàn tiền đơn hàng',
    },
    target: (c) => ({ collection: 'orders', key: c.req.param('id') }),
    captureBody: false,
  }),
  async (c) => {
    const record = await refundOrder(c.req.param('id'));
    return c.json({ data: record });
  },
);
```

- **Vì sao đặt sau `authz.guard()` vẫn ghi được khóa mục tiêu khi trả về `403`**: `describeAudit()` gắn một dấu khai báo lên route. Middleware kiểm toán ở vòng ngoài kiểm tra dấu khai báo này và chạy `target(c)` trước khi đi vào các lớp bảo vệ phân quyền, nhờ đó vẫn bảo toàn mục tiêu ban đầu ngay cả khi yêu cầu bị từ chối hoặc phát sinh ngoại lệ.

#### 2. Khóa chính được tạo ra trong lúc thực thi: `resolveTargets(result, c)`

Khi tạo tài nguyên mới hoặc khởi chạy tác vụ bất đồng bộ mà khóa chính chỉ xuất hiện sau khi thực thi thành công, hãy điền mục tiêu qua `resolveTargets` (chữ ký cố định `(result, context) => AuditTarget | AuditTargets | undefined`, trả về một đối tượng chứ không phải mảng; nếu callback ném lỗi, hệ thống sẽ rơi về giữ kết quả của `target()`):

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

// Cách A: khi bật ghi nhận body, trích khóa từ JSON phản hồi bằng auditRecordKey và che ẩn trường nhạy cảm
router.post(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_CREATE),
  describeAudit({
    action: 'orders:create',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.create',
      defaultValue: 'Tạo đơn hàng',
    },
    target: () => ({ collection: 'orders' }),
    captureBody: true,
    redact: { fields: ['customerMobile'] },
    resolveTargets: ({ response }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'orders', key: id };
    },
  }),
  async (c) => {
    const record = await createOrder(c);
    return c.json({ data: record }, 201);
  },
);

// Cách B: khi phản hồi chứa bí mật (captureBody: false), truyền khóa qua biến ngữ cảnh Hono
router.post(
  '/tokens',
  auth.required(),
  describeAudit({
    action: 'tokens:create',
    resource: 'tokens',
    captureBody: false,
    target: () => ({ collection: 'tokens' }),
    resolveTargets: (_result, c) => {
      const id = c.get('createdTokenId');
      return id ? { collection: 'tokens', key: id } : undefined;
    },
  }),
  async (c) => {
    const { id, secret } = await issueToken();
    c.set('createdTokenId', id);
    return c.json({ data: { id, secret } }, 201);
  },
);
```

#### 3. Quan hệ và thao tác trên nhiều bản ghi: `{ source, targets }`

Khi một thao tác ảnh hưởng đồng thời nhiều bản ghi mục tiêu xoay quanh một bản ghi nguồn (như xoay vòng khóa hoặc gán hàng loạt người dùng vào một vai trò), hãy trả về đối tượng `AuditTargets`:

```ts
describeAudit({
  action: 'roles:assignUsers',
  resource: 'roles',
  target: (c) => ({ collection: 'roles', key: c.req.param('roleId') }),
  resolveTargets: (_result, c) => ({
    source: { collection: 'roles', key: c.req.param('roleId') },
    targets: (c.get('assignedUserIds') ?? []).map((id) => ({
      collection: 'users',
      key: id,
    })),
  }),
});
```

#### 4. Tên thao tác đa ngôn ngữ, khai báo động và gộp nhiều lớp

- **`operationName` đa ngôn ngữ**: truyền chuỗi tĩnh hoặc `{ ns, key, defaultValue? }` (tự động tách thành `operationName` và `operationNameI18n`). Đặt `ns` là tên gói của ứng dụng hoặc plugin, đồng thời duy trì bản dịch trong cả `server/locales/` (phục vụ bản dịch khi xuất tệp) và `client/locales/` (phục vụ hiển thị trên giao diện); xem [Đa ngôn ngữ](i18n.md). Khi bỏ qua `action` hoặc `resource`, giá trị sẽ lần lượt rơi về hành động phân quyền, `operationId` / thẻ đầu tiên của OpenAPI hoặc đường dẫn route.
- **Khai báo động và gộp nhiều lớp**: `describeAudit` chấp nhận hàm `(c) => AuditRouteOptions | false | undefined` để quyết định theo từng yêu cầu xem có thu thập sự kiện không hoặc trả về siêu dữ liệu khác nhau. Khi gắn nhiều lời gọi `describeAudit()` lên cùng một route, chúng được gộp theo thứ tự: trường khác `undefined` phía sau ghi đè trường phía trước, còn các quy tắc `redact` được cộng dồn qua các lớp.

### Bảo mật, ranh giới giao dịch và định danh chủ thể

- **Tách rời khỏi giao dịch nghiệp vụ**: sự kiện kiểm toán được gửi bất đồng bộ sau khi yêu cầu hoàn tất và **không tham gia vào giao dịch cơ sở dữ liệu nghiệp vụ**. Thao tác nghiệp vụ bị rollback vẫn ghi nhận các lượt thực hiện thất bại hoặc bị từ chối, còn lỗi ghi nhật ký kiểm toán không bao giờ làm chậm hay rollback endpoint chính.
- **Phân loại kết quả và `authenticationAttempt: true`**: HTTP `200..399` ghi nhận `outcome: 'success'`, `401` / `403` ghi nhận `'denied'`, còn mọi mã trạng thái khác hoặc ngoại lệ chưa bắt ghi nhận `'failure'`. Luôn đặt **`authenticationAttempt: true`** trên các route xác minh thông tin đăng nhập (như đăng nhập, xác thực hai yếu tố và đặt lại mật khẩu): các lần kiểm tra thất bại sẽ thống nhất ghi `'failure'`, ép chủ thể thành `anonymous`, xóa `roles`, xóa giá trị `key` của mục tiêu và bỏ qua ghi nhận body để ngăn rò rỉ mật khẩu hoặc dò quét tài khoản.
- **Tắt ghi nhận body mặc định và che ẩn hai cấp**: body JSON chỉ được đọc khi ít nhất một trong `audit.captureBody` cấp ứng dụng hoặc `captureBody` cấp route là `true` và **không có nơi nào đặt tường minh là `false`** (`audit.captureBody: false` ở cấp ứng dụng đóng vai trò công tắc tắt tổng toàn cục). Trước khi ghi, bộ lọc tích hợp sẵn che ẩn mật khẩu, token, secret, `authorization`, cookie, OTP cùng các token `Bearer` / `Basic` / JWT nhúng trong chuỗi, chuỗi truy vấn URL và webhook token, xếp chồng cùng `audit.redact` và `redact: { fields, paths }` cấp route (các đoạn có tên trong `paths` tự động duyệt qua mảng, ví dụ `members.mobile`). Body thô vượt quá `256 KiB` hoặc ảnh chụp vượt quá `16 KiB` tự động bị cắt gọn.
- **Chủ thể và IP thực của client**: framework tự động nhận diện bốn loại `AuditActor` (`anonymous`, `user`, `apiKey` và `agentRun`), và phân giải IP thực của client dựa trên `auth.advanced.ipAddress.trustedProxies` cùng `ipAddressHeaders` từ [Xác thực](authentication.md). Nếu ứng dụng dùng header xác thực tùy chỉnh không chuẩn, hãy đăng ký thêm trình phân giải chủ thể qua `auditServiceToken` trong `ServiceProvider.boot()`:

```ts
const audit = this.app.container.resolve(auditServiceToken);
audit.registerActorResolver((c) => {
  const apiKeyId = c.req.header('x-internal-key-id');
  const userId = c.req.header('x-internal-user-id');
  return apiKeyId && userId ? { type: 'apiKey', userId, apiKeyId } : undefined;
});
```

## 2. Cấu hình và mở rộng `audit.transports`

### Phân phối song song nhiều đích và các driver tích hợp sẵn

`audit.transports` trong `config.yml` là một **bảng ánh xạ đối tượng lấy tên đích làm khóa** (không phải mảng). Khi cấu hình nhiều đích, bộ điều phối sẽ gửi song song một bản sao độc lập `structuredClone(event)` tới từng đích để bạn có thể ghi đồng thời ra tệp cục bộ, cơ sở dữ liệu và hệ thống SIEM bên ngoài:

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
    # Ghi song song vào cơ sở dữ liệu sau khi bật plugin Enterprise (tuyệt đối không truyền options)
    history:
      driver: database
```

- **Driver `file` mã nguồn mở tích hợp sẵn**: ghi các tệp JSON Lines xoay vòng theo ngày UTC và `maxFileSizeMB` (mặc định `50`) với tên `<stem>.<YYYY-MM-DD>.<000000>.jsonl`, đồng thời tự động dọn các tệp lưu trữ hết hạn theo `retentionDays` khi khởi động và sau mỗi lần xoay vòng. Đường dẫn `path` tương đối được tính từ `storage/` và không thể thoát ra khỏi thư mục gốc lưu trữ (cũng hỗ trợ đường dẫn tuyệt đối). **Mỗi đường dẫn tệp phải thuộc quyền sở hữu độc quyền của một instance duy nhất**; dùng chung một tệp giữa nhiều tiến trình sẽ gây ghi đan xen làm hỏng dữ liệu. Khi triển khai cụm, hãy dùng driver `database` bản Enterprise hoặc cấp cho từng nút một đường dẫn riêng để công cụ thu gom bên ngoài tổng hợp.
- **Driver `database` bản Enterprise (`@nocobase/app-plugin-audit`)**: cài đặt plugin theo nhu cầu, đăng ký `@nocobase/app-plugin-audit/server` bằng `defineServerPlugins([...])` trong `server/plugins.ts` (để có giao diện quản trị, gọi thêm export mặc định `audit()` từ `@nocobase/app-plugin-audit/client` trong `client/plugins.ts`), chạy migration cơ sở dữ liệu và cấu hình `driver: database` trong `config.yml`. Hãy nhớ bốn quy tắc sau:
  1. `driver: database` **không được phép cấu hình `options`** (truyền bất kỳ khóa nào sẽ ném lỗi khi khởi động), và mỗi ứng dụng chỉ nên cấu hình một đích `database` duy nhất;
  2. Thời hạn lưu trữ đọc từ cấu hình lúc chạy `audit.retentionDays`; plugin tự động dọn nhật ký và tệp xuất hết hạn hằng ngày lúc `03:00` UTC thông qua [Tác vụ nền](jobs.md);
  3. Chức năng xuất Excel bất đồng bộ yêu cầu một ổ đĩa riêng tư trong [Lưu trữ tệp](file-storage.md) có `visibility: 'private'` và không có `url` công khai (cụm đa instance cần dùng S3 / OSS dùng chung; xem [Tổng quan triển khai cụm](../../../manual/operations/cluster/overview.md));
  4. Trong [Phân quyền](authorization.md), plugin đăng ký các hành động cho `audit.logs` gồm `read`, `export` (`risk: 'sensitive'`) và `manage` (`risk: 'high'`, có thể gọi bởi scoped API key đã được cấp quyền tường minh, mặc định bị loại trừ với Agent chạy theo người gọi). Phần mở rộng có thể tái sử dụng `@nocobase/app-plugin-audit/server/tokens` (`auditStoreToken`, `auditExportsToken`) và `route-kit`, hoặc chạy `pnpm nocobase plugin eject audit --list` để eject và tùy biến trang và endpoint.

### Hợp đồng `AuditEvent` truyền vào driver

Trước khi triển khai một transport driver tùy chỉnh cho SIEM bên ngoài, Kafka, ClickHouse, lưu trữ đối tượng hoặc webhook, hãy xem qua cấu trúc sự kiện đã chuẩn hóa được truyền vào `write(event, { signal })` (đã qua che ẩn và giới hạn kích thước):

```ts
// Xuất từ @nocobase/audit
export type AuditActor =
  | { readonly type: 'anonymous' }
  | { readonly type: 'user'; readonly userId: string }
  | { readonly type: 'apiKey'; readonly userId: string; readonly apiKeyId: string }
  | { readonly type: 'agentRun'; readonly userId: string; readonly runId: string };

export interface AuditTarget {
  readonly collection: string;
  readonly key?: unknown; // Khóa chính vô hướng hoặc đối tượng khóa chính tổ hợp
}

export interface AuditEvent {
  readonly requestId: string;
  readonly resource: string;
  readonly action: string;
  readonly operationName: string;
  readonly operationNameI18n?: { readonly ns: string; readonly key: string };
  readonly source?: AuditTarget;
  readonly targets: readonly AuditTarget[];
  readonly actor: AuditActor;
  readonly roles: readonly string[];
  readonly ip?: string;
  readonly userAgent?: string;
  readonly outcome: 'success' | 'failure' | 'denied';
  readonly status: number;
  readonly durationMs: number;
  readonly occurredAt: string; // Dấu thời gian UTC theo chuẩn ISO 8601
  readonly request?: unknown;  // Chỉ có mặt khi bật captureBody
  readonly response?: unknown; // Chỉ có mặt khi bật captureBody
  readonly metadata?: unknown; // Có thể được đính kèm bởi sự kiện nội bộ như thay đổi cấu hình
}
```

### Mở rộng `AuditTransportDriver` tùy chỉnh trong ba bước

#### Bước 1: Triển khai hàm tạo driver

Triển khai `AuditTransportDriver`, kiểm tra tính hợp lệ cấu hình một cách đồng bộ trong `createTransport(options, context)`, chuyển tiếp `signal` bên trong `write()` và báo lỗi bằng mã máy hợp lệ trong `error.code`:

```ts
// server/providers/audit-webhook.ts
import type { Application } from '@nocobase/app-server/application';
import {
  auditServiceToken,
  type AuditEvent,
  type AuditTransportDriver,
} from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

const webhookAuditDriver: AuditTransportDriver = {
  name: 'webhook',
  createTransport(options, context) {
    const endpoint = options.endpoint;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')) {
      throw new Error('webhook audit driver requires an https endpoint.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (typeof options.token === 'string' && options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    return {
      async write(event: AuditEvent, { signal }) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ destination: context.name, event }),
          signal: AbortSignal.any([signal, controller.signal]),
        });
        if (!res.ok) {
          throw Object.assign(new Error('Audit webhook rejected event.'), {
            code: String(res.status),
          });
        }
      },
      close() {
        controller.abort();
      },
    };
  },
};
```

#### Bước 2: Đăng ký driver trước giai đoạn lắp ráp route

Resolve `auditServiceToken` trong phương thức vòng đời `register()` hoặc `boot()` của một `ServiceProvider` tùy chỉnh để đăng ký driver (phải hoàn tất trước khi middleware route được gắn; tên driver phải bắt đầu bằng chữ cái hoặc chữ số, có thể chứa `_`, `.`, `-` và dài tối đa 64 ký tự):

```ts
export default class AuditWebhookProvider extends ServiceProvider<Application> {
  readonly name = 'app/audit-webhook';

  override boot(): void {
    const audit = this.app.container.resolve(auditServiceToken);
    audit.registerDriver(webhookAuditDriver);
  }
}
```

#### Bước 3: Bật driver trong `config.yml`

Tham chiếu tên driver dưới mục `audit.transports`. Driver mới có thể ghi song song cùng driver `file` tích hợp sẵn hoặc driver `database` bản Enterprise:

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
    siem:
      driver: webhook
      options:
        endpoint: https://siem.example.com/ingest/audit
```

### Năm quy chuẩn cho driver đạt chuẩn production

1. **Kiểm tra cấu hình đồng bộ, kết nối trễ**: `createTransport(options, context)` phải chạy đồng bộ để các tùy chọn thiếu hoặc không hợp lệ ném lỗi ngay lập tức, ngăn ứng dụng khởi động với cấu hình sai. Hãy hoãn việc tạo pool kết nối hoặc khởi tạo phiên từ xa sang lần `write()` đầu tiên và tái sử dụng một Promise singleton. `context` cung cấp `{ name, paths: { storageDir }, report? }`.
2. **Tuân thủ thời hạn `1` giây mỗi lần ghi và `AbortSignal`**: `AuditCoordinator` áp đặt giới hạn **`1` giây** cho mỗi lệnh gọi `write()` và hủy `signal`. Hãy chuyển tiếp `signal` và giải phóng I/O mạng hoặc ổ đĩa kịp thời khi bị hủy để các đích chậm không chiếm giữ khe thực thi.
3. **Xử lý áp lực ngược (backpressure) giới hạn `64` lượt ghi đồng thời trên mỗi đích**: mỗi đích chỉ cho phép tối đa **`64`** lượt ghi đang xử lý song song; sự kiện vượt ngưỡng sẽ bị loại bỏ và ghi nhận vào số lượng cảnh báo. Các đích từ xa có thông lượng lớn hoặc độ trễ cao (như HTTP SIEM, lưu trữ đối tượng hoặc Kafka) nên triển khai **bộ đệm gom lô nhẹ trên bộ nhớ** bên trong driver (để `write()` đẩy vào hàng đợi và trả về nhanh, còn bộ xả chạy nền gửi theo lô dựa trên số lượng hoặc cửa sổ thời gian) và xả hết phần tử còn lại theo cơ chế nỗ lực tối đa trong `close()`.
4. **Báo cáo lỗi an toàn mà không làm lộ nội dung sự kiện**: khi `write()` ném lỗi, bộ điều phối chỉ trích xuất `error.code` khớp cú pháp mã máy (định danh chữ hoa như `EACCES`, `WEBHOOK_TIMEOUT`, hoặc chữ số như `503`, tối đa 32 ký tự); mọi giá trị khác được ánh xạ về `UNKNOWN`. Lỗi được ghi vào logger `audit` với tần suất tiết lưu tối đa một lần mỗi `60` giây cho từng đích, **tuyệt đối không in `error.message`**. Khi gọi trực tiếp `context.report?.(message)`, tuyệt đối không đưa nội dung sự kiện hoặc thông tin xác thực vào thông báo.
5. **Thời gian xả của `close()` và thứ tự tắt ứng dụng**: khi ứng dụng tắt, bộ điều phối hủy các lượt ghi đang chạy trước rồi cấp cho mỗi đích hạn mức **`1` giây** để chạy `close()`. Nếu bạn tự lắp ráp `server/app.ts` trong một ứng dụng tùy chỉnh, hãy luôn đăng ký `AuditProvider` **sau** các provider đăng ký driver, các provider cơ sở dữ liệu và `addRuntimeContributions(runtime)` (giống bản mẫu mặc định) để quá trình tắt ứng dụng xả xong các transport kiểm toán trước khi đóng các kết nối tầng dưới.

## Phụ lục: tham chiếu cấu hình `audit`

Để tìm hiểu về phân tầng cấu hình và khóa bằng `config.locked`, hãy xem [Cấu hình](configuration.md):

| Tùy chọn | Mặc định | Chế độ áp dụng | Mô tả |
| --- | --- | --- | --- |
| `audit.retentionDays` | `180` | Cập nhật trực tuyến (`read-on-use`) | Số nguyên `7..3650` ngày, ánh xạ từ `AUDIT_RETENTION_DAYS`; tác vụ dọn cơ sở dữ liệu đọc trực tiếp lúc chạy, còn đích tệp chỉ kế thừa khi khởi động |
| `audit.enabled` | `true` | Cần khởi động lại | Công tắc tổng; quá trình thu thập chỉ kích hoạt khi có ít nhất một đích `transports` được cấu hình |
| `audit.autoDetect` | `false` | Cần khởi động lại | Khi `true`, tự động thu thập thêm các route ghi không ẩn có khai báo `operationId` |
| `audit.captureBody` | Chưa đặt (tắt) | Cần khởi động lại | Công tắc ghi nhận body toàn cục; đặt `false` sẽ ghi đè mọi khai báo `captureBody: true` ở cấp route |
| `audit.redact` | Không có | Cần khởi động lại | Quy tắc che ẩn cấp ứng dụng (`{ fields?, paths? }`), được gộp với quy tắc tích hợp sẵn và cấp route |
| `audit.transports` | Không có | Cần khởi động lại | Bảng ánh xạ đích theo tên (`<name>: { driver, options? }`); mỗi sự kiện được gửi song song tới tất cả các đích |

## Tài liệu liên quan

- [Ghi nhật ký](logging.md): nhật ký vận hành có cấu trúc, nhật ký truy cập HTTP và cấu hình che ẩn Pino
- [Routes](routes.md): endpoint nghiệp vụ tùy chỉnh, route dữ liệu Repository và thao tác ghi lũy đẳng
- [Xác thực](authentication.md): phân giải danh tính, scoped API key và trích xuất IP từ proxy tin cậy
- [Phân quyền](authorization.md): quyền trang và hành động, các mức `risk` và ranh giới phân quyền của API key / Agent
- [Cấu hình](configuration.md): phân tầng cấu hình, biến môi trường `AUDIT_RETENTION_DAYS` và `config.locked`
- [Tác vụ nền](jobs.md): worker xuất tệp bất đồng bộ, lịch dọn dẹp hằng ngày và backend Redis bản Enterprise
- [Lưu trữ tệp](file-storage.md): cấu hình ổ đĩa cục bộ riêng tư hoặc S3 / OSS cho tệp xuất nhật ký kiểm toán
- [Service tokens](../../reference/service-tokens.md): mục lục nhanh `auditServiceToken` và các service token lõi/plugin
- [Nhật ký kiểm toán](../../../manual/foundation/audit-logs.md): hướng dẫn quản trị viên truy vấn, lọc, xuất tệp và điều chỉnh thời hạn lưu trữ trong System settings
