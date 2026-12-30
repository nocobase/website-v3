---
title: Sự kiện thay đổi dữ liệu
metaDescription: "Đăng ký theo dõi sự kiện thay đổi cấp dòng của Repository trong NocoBase 3 (gồm cả ghi quan hệ lồng nhau) với connection.onRepositoryMutation: đăng ký theo vòng đời, ngữ nghĩa inTransaction và afterCommit, tối ưu ghi hàng loạt bằng keys: false, truyền meta và values, và ranh giới triển khai đa nút."
---

Một lệnh ghi Repository duy nhất có thể đồng thời thay đổi bản ghi gốc, các bản ghi đích liên quan và các bảng trung gian nhiều-nhiều. `connection.onRepositoryMutation()` cho phép các phân hệ quan tâm đến những Collection cụ thể đăng ký lắng nghe tập trung các thay đổi cấp dòng này mà không cần tự phát thông báo thủ công ở từng điểm ghi. Nếu bạn chỉ cần dọn dẹp sau khi commit cho một điểm ghi xác định, hãy ưu tiên [`afterCommit` của giao dịch](transactions.md) gọn nhẹ hơn.

## Đăng ký lắng nghe và cấu trúc sự kiện

### Đăng ký, tùy chọn và quản lý vòng đời

Trong ứng dụng hoặc plugin, thông thường bạn phân giải `databaseManagerToken` bên trong hook `boot()` hoặc `ready()` của một [ServiceProvider](../server/services-and-container.md) để đăng ký lắng nghe, và gọi hàm hủy đăng ký trả về trong `shutdown()` nhằm giải phóng listener:

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

Các tùy chọn đăng ký:

| Tùy chọn | Mặc định | Mô tả |
| --- | --- | --- |
| `collections` | Bắt buộc | Mảng không rỗng các tên Collection logic; kích hoạt bất cứ khi nào một Collection trong danh sách bị tác động |
| `id` | Không có | Định danh chẩn đoán hiển thị trong ngữ cảnh callback lỗi và kết quả `explainRepositoryEvents()` |
| `keys` | `true` | Có bắt buộc thao tác ghi hàng loạt thu thập khóa cấp dòng hay không; đặt `false` khi bạn chỉ cần biết bảng có thay đổi để tránh chi phí khóa dòng |
| `values` | `false` | Các thay đổi `created` / `updated` có kèm theo giá trị logic đã chuẩn hóa vừa ghi hay không (cẩn trọng rò rỉ trường nhạy cảm; chỉ bật khi thực sự cần) |

Các đăng ký được gắn vào kết nối gốc và chia sẻ trên toàn bộ kết nối giao dịch cũng như kết nối `withPolicies()` sinh ra từ đó, trong khi các kết nối có tên khác nhau vẫn độc lập với nhau (đối tượng bị giới hạn từ `restrict()` không mở `onRepositoryMutation()`). Khi không có đăng ký nào khớp với một Collection, thao tác ghi Repository hoàn toàn không phát sinh thêm chi phí nào.

### Tải trọng sự kiện và thay đổi cấp dòng

Thực thi một lệnh cập nhật đơn dòng trên `orders` (`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`) sẽ gửi mảng sự kiện sau tới `afterCommit`:

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

- **Các trường dùng chung**: `operationId` định danh duy nhất lời gọi (các lệnh ghi chuỗi kích hoạt bên trong listener sẽ có thêm `parentOperationId`); `collection` là Collection gốc điểm vào; `operation` là tên phương thức ghi Repository; `scope` cho biết thao tác ghi chạy trong giao dịch tường minh (`'transaction'`) hay một lệnh gọi ngầm định đơn lẻ (`'connection'`).
- **Hai mức độ chi tiết**: `granularity === 'rows'` mang theo `changes: RowChange[]`; `granularity === 'count'` chỉ mang theo số dòng bị tác động `count`. Luôn kiểm tra `event.granularity === 'rows'` trước khi truy cập `event.changes`.
- **`key` và `fields`**: `key` lấy từ khóa chính của bảng hoặc ràng buộc duy nhất đầu tiên mà tất cả cột đều không cho phép null; `fields` liệt kê tên các trường logic được ghi trong lệnh gọi (bao gồm cả trường phiên bản khi bật khóa lạc quan); thay đổi `deleted` không có `fields` và `values`.

### Ánh xạ sự kiện cho ghi quan hệ lồng nhau

Khi một thao tác ghi đơn dòng đồng thời làm thay đổi nhiều quan hệ, mọi dòng gốc, dòng con và dòng bảng trung gian bị tác động đều được gom vào cùng mảng `changes` của sự kiện đó:

| Loại quan hệ | Hành động quan hệ | `RowChange` trong sự kiện |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | Trường khóa ngoại bảng nguồn ghi nhận là `updated` (bảng đích không bị đụng tới) |
| `belongsTo` | `create` / `delete` | Bảng đích ghi nhận là `created` / `deleted`; trường khóa ngoại bảng nguồn ghi nhận là `updated` |
| `hasOne` / `hasMany` | `create` / `delete` | Bảng đích ghi nhận là `created` / `deleted` |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | Trường khóa ngoại bảng đích ghi nhận là `updated` |
| `belongsToMany` | `connect` / `create` | Dòng bảng trung gian ghi nhận là `created` (cập nhật trường payload trên liên kết sẵn có là `updated`); `create` ghi nhận thêm `created` ở bảng đích |
| `belongsToMany` | `disconnect` / gỡ bằng `set` | Dòng bảng trung gian ghi nhận là `deleted` |
| `belongsToMany` | `delete` | Dòng đích và các dòng bảng trung gian tham chiếu tới nó đều ghi nhận là `deleted` |

> [!NOTE]
> - **Quy tắc `key` của bảng trung gian nhiều-nhiều**: `key` của bảng trung gian luôn được ghép từ cả hai khóa ngoại (như `{ orderId, tagId }`), bất kể bảng trung gian có tự định nghĩa khóa chính riêng hay không.
> - **Đối khớp đăng ký và lọc**: quy tắc khớp đánh giá Collection gốc cộng với mọi Collection thực sự bị ghi trong `changes`. Ví dụ, `customer: { connect }` chỉ sửa `orders.customerId` mà không ghi vào `customers`, nên sẽ không kích hoạt listener chỉ đăng ký theo dõi `customers`. Để theo dõi thay đổi liên kết đơn hàng và thẻ, hãy đăng ký trên bảng trung gian `orderTags`, đồng thời lọc `event.changes` theo `change.collection` bên trong listener.

## `inTransaction` và `afterCommit`

Khi đăng ký lắng nghe, cần cung cấp ít nhất một trong hai callback `inTransaction` hoặc `afterCommit`. Nhiều đăng ký trong cùng một giai đoạn sẽ được chờ (`await`) tuần tự theo thứ tự đăng ký:

| Giai đoạn | Thời điểm và tham số | Hệ quả khi phát sinh lỗi | Trường hợp sử dụng điển hình |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | Sau khi lệnh ghi hoàn tất, trước khi giao dịch kết thúc; nhận một sự kiện đơn lẻ và **kết nối giao dịch hiện tại** | Dừng các listener kế tiếp, hủy `afterCommit` của lệnh gọi này và rollback giao dịch | Ghi dòng nhật ký kiểm toán cùng giao dịch, bảng dẫn xuất, bản ghi outbox hoặc kiểm tra bất biến sau ghi |
| `afterCommit(events, rootConn)` | Sau khi giao dịch ngoài cùng commit; nhận mảng toàn bộ sự kiện khớp từ giao dịch đó và **kết nối gốc** | Không rollback dữ liệu đã commit và không ảnh hưởng các đăng ký khác; được chuyển tiếp tới `onRepositoryEventError` | Vô hiệu hóa bộ nhớ đệm dùng chung, đẩy tác vụ nền, gửi thông báo realtime |

### Kiểm tra sau ghi, kiểm toán cùng giao dịch và điều phối sau commit

Dùng `inTransaction` để kiểm tra trạng thái sau khi ghi và ném lỗi để rollback, hoặc ghi nhật ký kiểm toán nguyên tử cùng thao tác nghiệp vụ:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // Kiểm tra sau ghi: từ chối xóa đơn hàng khi vẫn còn dòng hàng đang chờ xử lý
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`Đơn hàng ${String(change.key.id)} vẫn còn dòng hàng đang chờ xử lý.`);
          }
        }
      }

      // Ghi các dòng nhật ký kiểm toán trong cùng giao dịch với thao tác nghiệp vụ
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` chủ đích không cung cấp pha `before` hay các hook sự kiện làm thay đổi `values`: giá trị mặc định, bộ mã hóa/giải mã và danh sách cho phép ghi thuộc về định nghĩa Collection và [chính sách phân quyền](repositories.md#gắn-chính-sách-và-danh-sách-cho-phép-ghi). Khi cần từ chối một thao tác ghi, hãy kiểm tra trạng thái sau ghi trong `inTransaction` và ném lỗi; cả lệnh xóa đơn dòng, xóa hàng loạt `deleteMany` lẫn xóa lồng từ bảng cha đều không thể lách qua kiểm tra này.

Dùng `afterCommit` cho các thông báo bất đồng bộ sau khi commit hoặc đưa tác vụ vào hàng đợi; nhiều thao tác ghi trong cùng một giao dịch ngoài được gom vào một mảng `events` duy nhất theo đúng thứ tự:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### Quy tắc giao dịch, chính sách và đệ quy

- **Rollback và savepoint**: khi giao dịch ngoài rollback, `afterCommit` sẽ không chạy; khi một savepoint `tx.transaction()` lồng nhau rollback, chỉ các sự kiện trong savepoint đó bị loại bỏ. Bên trong một giao dịch tường minh, tuyệt đối không nuốt ngoại lệ của `inTransaction` bằng `try / catch` rồi tiếp tục commit (SQL đã chạy vẫn sẽ commit trong khi `afterCommit` đã bị hủy); thay vào đó hãy bọc các bước tùy chọn trong một savepoint `tx.transaction()` lồng nhau.
- **Không kế thừa chính sách của bên gọi**: thao tác ghi thực hiện qua `withPolicies()` hoặc `restrict()` vẫn phát sự kiện, nhưng `tx` và `rootConn` truyền vào listener **không** mang theo giới hạn chính sách của bên gọi; hãy gọi tường minh `tx.withPolicies(...)` hoặc `tx.restrict(...)` khi thao tác ghi của listener cần áp đặt chính sách.
- **Ngăn vòng lặp phản hồi**: khi các listener trên hai Collection ghi đệ quy qua lại vượt ngưỡng độ sâu (mặc định `8`), lệnh ghi tiếp theo sẽ bị từ chối trước khi thực thi với mã lỗi `REPOSITORY_EVENT_RECURSION`.
- **Callback lỗi và giới hạn độ sâu**: `db.transaction()` chờ toàn bộ listener `afterCommit` hoàn tất trước khi giải quyết xong, vì vậy hãy đẩy công việc chậm sang [Tác vụ nền](../server/jobs.md). Cấu hình giới hạn đệ quy và callback lỗi `afterCommit` dưới kết nối đích trong `server/config/database.ts`:

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Listener sự kiện Repository gặp lỗi:', subscriptionId, operationIds, error);
},
```

> [!TIP]
> Khi ghi tiếp vào cơ sở dữ liệu bên trong một listener, luôn dùng tham số `tx` hoặc `rootConn` được truyền cho callback thay vì đi vòng qua `db.repository(...)` bên ngoài, nếu không bạn sẽ mất theo dõi `parentOperationId` và mất cơ chế bảo vệ độ sâu đệ quy. Đồng thời nhớ rằng giao dịch gốc đã kết thúc vào thời điểm `afterCommit` chạy, nên không bao giờ dùng lại kết nối giao dịch ban đầu.

## Tối ưu ghi hàng loạt (`keys: false`) và chẩn đoán

Các thao tác ghi đơn dòng vốn đã biết khóa dòng của mình nên mức chi tiết luôn là `rows`. Với các thao tác ghi hàng loạt (`updateMany`, `deleteMany`, `createMany`), giữ mặc định `keys: true` buộc hệ thống phải thu thập toàn bộ khóa chính bị tác động: `updateMany` và `deleteMany` phải khóa dòng trước để gom khóa rồi mới ghi theo lô, còn `createMany` với khóa chính do cơ sở dữ liệu sinh ra cũng phát sinh chi phí truy xuất khóa bổ sung.

- **Tắt `keys` cho thông báo cấp bảng**: khi listener chỉ cần biết bảng có thay đổi để xóa toàn bộ một mục bộ nhớ đệm, hãy đặt tường minh `keys: false` để đi theo đường dẫn một câu lệnh duy nhất (nhận `granularity: 'count'`) và tránh chi phí khóa dòng:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **Quy tắc dùng chung bảng**: nếu **bất kỳ** đăng ký khớp nào trên cùng một Collection vẫn giữ mặc định `keys: true` (hoặc lệnh gọi có truyền `select` để trả về bản ghi), thao tác ghi hàng loạt sẽ đi theo đường dẫn có khóa và mọi đăng ký khớp đều nhận `granularity: 'rows'`.
- **Kiểm tra đường dẫn thực thi**: khi chẩn đoán hiệu năng ghi hàng loạt, gọi `await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })` để xem các đăng ký đang hoạt động, chiến lược thực thi (`strategy`), mức độ chi tiết và liệu có mở giao dịch ngầm định hay không.

## Truyền ngữ cảnh (`meta`) và giá trị đã ghi (`values`)

### Truyền ngữ cảnh nghiệp vụ bằng `meta`

Mặc định, sự kiện không chứa thông tin ai đã kích hoạt lệnh ghi hay lý do vì sao. Để truyền tác nhân kiểm toán, nguồn gốc yêu cầu hoặc ngữ cảnh nghiệp vụ khác, hãy khai báo một namespace handle có định kiểu bằng `defineRepositoryEventMeta<T>(namespace)`, truyền nó vào mảng `meta` của lệnh ghi, rồi đọc lại bằng `.read(event)` bên trong listener:

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// Định nghĩa trong một module dùng chung; namespace khác nhau giúp tránh xung đột giữa các plugin
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// Truyền tại điểm ghi
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Yêu cầu của khách hàng' })],
});

// Đọc bên trong listener
db.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

- **Bao phủ ghi lồng nhau, không tự kế thừa qua các listener**: `meta` truyền cho một lời gọi sẽ đi cùng toàn bộ thay đổi lồng nhau của lời gọi đó, nhưng các lệnh ghi mới được khởi phát bên trong listener sẽ không tự động kế thừa `meta`; hãy truyền tường minh lại nếu cần lan truyền tiếp.
- **Khác biệt với `context`**: tùy chọn `context` của Repository chỉ dùng để tính giá trị các biến trong bộ lọc và dữ liệu ghi, không bao giờ đi vào sự kiện; ngược lại `meta` chỉ dành riêng cho listener sự kiện và không ảnh hưởng tới quyết định phân quyền.

### Bật `values` theo nhu cầu

Mặc định, `RowChange` chỉ chứa tên các trường đã ghi (`fields`) mà không kèm giá trị cụ thể. Khi một listener thực sự cần các giá trị vừa ghi, hãy bật `values: true` trong tùy chọn đăng ký:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

Ghi nhớ ba giới hạn trước khi bật tùy chọn này:

- **Cô lập theo từng đăng ký**: các đăng ký khác trên cùng bảng không đặt `values: true` sẽ không nhận được `values`.
- **Chỉ chứa giá trị đã chuẩn hóa được ghi trong chính lời gọi này**: `values` không phải bản chụp trước khi ghi (nên bạn không thể so sánh trực tiếp giá trị cũ và mới), và cũng không chứa giá trị mặc định của cơ sở dữ liệu, giá trị bị trigger sửa đổi hoặc số phiên bản khóa lạc quan mới tăng.
- **Rủi ro trường nhạy cảm**: `values: true` đưa nguyên văn mã băm mật khẩu, token và các trường nhạy cảm khác đã ghi vào sự kiện. Chỉ bật `values: true` thật tiết chế; khi cần góc nhìn sau ghi đầy đủ và có kiểm soát, hãy ưu tiên đọc lại đúng các trường cần thiết theo `change.key` bên trong `inTransaction`.

## Ranh giới và triển khai đa nút

### Các đường dẫn ghi không phát sự kiện

| Đường dẫn ghi | Nguyên nhân và hướng dẫn |
| --- | --- |
| `query` hoặc `connection.client()` cấp thấp | Đi qua dưới lớp ghi Repository; hãy dùng các phương thức ghi của Repository khi cần phát sự kiện |
| Dòng con bị sửa bởi khóa ngoại cơ sở dữ liệu `ON DELETE CASCADE` / `SET NULL` | Được thực thi nội bộ trong engine cơ sở dữ liệu và tầng ứng dụng không nhìn thấy; hãy xóa tường minh các bản ghi con qua Repository khi cần theo dõi |
| Mọi thao tác ghi trong [Migration cơ sở dữ liệu](migrations.md) và [Seed và dữ liệu mẫu](seeds.md) | Các dịch vụ nghiệp vụ có thể chưa sẵn sàng lúc chạy nên sự kiện bị cưỡng chế tắt; hãy ghi tường minh dữ liệu dẫn xuất ngay trong migration hoặc seed |
| Lệnh gọi khớp 0 dòng hoặc thất bại (như `RECORD_NOT_FOUND`, `VERSION_CONFLICT`) | Không có thay đổi dòng thực tế nào xảy ra |
| Thao tác ghi từ tiến trình Node.js khác hoặc công cụ bên ngoài vào cùng cơ sở dữ liệu | Sự kiện chỉ phát trong phạm vi tiến trình đã thực hiện lệnh ghi; xem hướng dẫn đa nút bên dưới |

### Triển khai đa nút và lựa chọn mức độ tin cậy

Sự kiện thay đổi của Repository chỉ được phân phối **bên trong chính tiến trình hiện tại vừa thực hiện lệnh ghi**: chúng không được phát tán sang tiến trình khác và cũng không được lưu bền vững. Hãy chọn cách tiếp cận phù hợp cho triển khai đa nút tùy vào việc listener của bạn làm gì:

| Việc listener thực hiện | Trạng thái đa nút | Lưu ý |
| --- | --- | --- |
| `inTransaction` ghi bảng kiểm toán, tổng hợp hoặc outbox | Hợp lệ | Được ghi nguyên tử cùng dữ liệu nghiệp vụ trong cùng cơ sở dữ liệu dùng chung |
| `afterCommit` đẩy [Tác vụ nền](../server/jobs.md) | Hợp lệ (nỗ lực tối đa) | Được tiêu thụ một lần từ hàng đợi dùng chung; nếu yêu cầu bảo đảm không mất khi sập tiến trình, hãy ghi dòng outbox trong `inTransaction` rồi đối soát qua tác vụ nền |
| `afterCommit` vô hiệu hóa [Cache](../server/cache.md) dùng chung (như Redis) | Hợp lệ | Bộ nhớ đệm được chia sẻ giữa các nút, và kết hợp với `keys: false` giúp tránh chi phí khóa dòng |
| `afterCommit` đẩy tin nhắn [Realtime](../server/realtime.md) | Phụ thuộc triển khai | Đến được mọi client đang kết nối khi dịch vụ realtime được cấu hình phân phối liên nút |
| `afterCommit` xóa bộ nhớ đệm cục bộ trong tiến trình | Không hợp lệ | Chỉ có hiệu lực trên nút xử lý lệnh ghi trong khi các nút khác vẫn giữ dữ liệu cũ; hãy chuyển sang bộ nhớ đệm dùng chung |

## Tài liệu liên quan

- Ranh giới giao dịch cơ sở dữ liệu và callback `afterCommit` / `afterRollback`: [Giao dịch](transactions.md)
- Các phương thức ghi của Repository kích hoạt sự kiện thay đổi: [Đọc và ghi dữ liệu với Repository](repositories.md)
- Chuyển giao xử lý sau commit đáng tin cậy sang tác vụ nền hoặc message broker: [Tác vụ nền](../server/jobs.md), [Message broker](../server/message-broker.md)
- Vô hiệu hóa bộ nhớ đệm dùng chung và đẩy cập nhật thời gian thực sau commit: [Cache](../server/cache.md), [Thời gian thực](../server/realtime.md)
