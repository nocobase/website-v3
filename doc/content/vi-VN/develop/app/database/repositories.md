---
title: Đọc và ghi dữ liệu với Repository
metaDescription: "Đọc và ghi bản ghi nghiệp vụ bằng Repository của @nocobase/db: lọc truy vấn và phân trang theo con trỏ, duyệt luồng bất đồng bộ, tổng hợp và gom nhóm, CRUD và ghi quan hệ lồng nhau, khóa lạc quan và gắn chính sách phân quyền."
---

**Repository** là lớp truy cập dữ liệu chính dành cho mã phía máy chủ của ứng dụng. Xây dựng trên siêu dữ liệu Collection, Repository tự động xử lý tên trường logic, ánh xạ đặt tên, cả bốn loại quan hệ, khóa lạc quan và chính sách phân quyền. Các ví dụ dưới đây dùng các mô hình `customers`, `orders`, `orderItems`, `tags` và `orderTags` đã định nghĩa trong [Collection và trường dữ liệu](collections.md).

## Lấy Repository và chọn đúng tầng truy cập

Phân giải `databaseManagerToken` từ container trong route phía máy chủ hoặc dịch vụ nghiệp vụ, rồi yêu cầu một Repository theo tên Collection logic:

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

Bên trong callback của giao dịch, luôn lấy thực thể từ tham số callback `tx.repository(...)` thay vì dùng `db.repository(...)` bên ngoài (xem [Giao dịch](transactions.md)).

| Nhu cầu sử dụng | Điểm vào khuyến nghị |
| --- | --- |
| CRUD bản ghi nghiệp vụ, đọc quan hệ, ghi quan hệ lồng nhau | **Repository** |
| Chính sách phân quyền cấp dòng/trường (`withPolicy`), khóa lạc quan, sự kiện thay đổi | **Repository** |
| Phép join báo cáo phức tạp không khai báo quan hệ, truy vấn con hoặc backfill hàng loạt trong migration | [Truy vấn cấp thấp với Query](query.md) |
| Tạo hoặc sửa bảng, thêm chỉ mục và khóa ngoại | [CollectionBuilder](collections.md) trong migration |

## Truy vấn bản ghi

### Các phương thức truy vấn thường dùng

| Phương thức | Mô tả và lưu ý |
| --- | --- |
| `findOne(options)` | Trả về bản ghi đầu tiên khớp điều kiện hoặc `null`; yêu cầu có `filter` hoặc `sort` không rỗng |
| `findMany(options)` | Trả về một `RepositoryQuery<T>` có thể `await` trực tiếp để nhận mảng hoặc duyệt luồng bằng `for await` |
| `count(options?)` | Đếm số bản ghi khớp điều kiện; truy vấn danh sách và đếm tổng nên dùng chung chính xác cùng `withPolicy` và `filter` |
| `exists(options?)` | Trả về `boolean` cho biết có tồn tại bản ghi nào khớp điều kiện hay không |

### Lọc dữ liệu, chọn trường và đọc quan hệ

Với điều kiện so sánh bằng đơn giản, bạn có thể truyền thẳng một object thuần (như `orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`). Với điều kiện phức tạp, chọn cột trả về và đọc quan hệ, hãy dùng dạng callback an toàn kiểu:

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `select` liệt kê tường minh các trường cần trả về; các mệnh đề quan hệ `include()` cũng chịu sự kiểm soát bình đẳng của chính sách phân quyền và không bao giờ làm lộ các trường không được phép trên Collection đích.
- Khi cần lấy một dòng đại diện đã khử trùng lặp theo những trường cụ thể, hãy truyền `distinct` và kết hợp với phân trang.

### Sắp xếp, phân trang và duyệt luồng

- **Phân trang theo độ lệch (`limit` + `offset`)**: phù hợp cho điều hướng số trang chuẩn trên giao diện quản trị; luôn đặt khóa chính ở cuối `sort` để bảo đảm thứ tự trang ổn định.
- **Phân trang theo con trỏ (`cursor` + `direction`)**: phù hợp cho phân trang sâu và tình huống có chèn hoặc xóa đồng thời, tiếp tục từ một biên loại trừ dựa trên các giá trị sắp xếp (loại trừ lẫn nhau với `offset`):

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // Truyền 'backward' để lùi trang trong khi vẫn giữ nguyên thứ tự sắp xếp ban đầu
  limit: 20,
});
```

Phân trang theo con trỏ yêu cầu một `sort` tường minh không rỗng chỉ gồm các trường vô hướng không cho phép null trên bảng hiện tại và có chứa đầy đủ một khóa chính hoặc khóa duy nhất. Các khóa trong `cursor` phải khớp chính xác với các trường trong `sort`.

- **Duyệt luồng (streaming iteration)**: `findMany()` không có phương thức `stream()` riêng; hãy duyệt trực tiếp bằng `for await (const row of orders.findMany(...))` để tiêu thụ bản ghi theo nhu cầu mà không nạp toàn bộ tập kết quả lớn vào bộ nhớ cùng lúc. Lưu ý rằng mỗi thực thể `RepositoryQuery` chỉ được tiêu thụ một lần (tái sử dụng sẽ ném `QUERY_ALREADY_CONSUMED`), và các truy vấn tạo bên trong giao dịch phải được tiêu thụ xong hoàn toàn trước khi giao dịch kết thúc.

### Tổng hợp và gom nhóm

Với các nhu cầu thống kê thông thường, hãy dùng trực tiếp `aggregate()` và `groupBy()` mà không cần hạ xuống SQL thuần:

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` trả về số nguyên an toàn kiểu `number`; `sum()` và `avg()` trả về chuỗi đối với cột số nguyên và `decimal` để bảo toàn độ chính xác, và trả về `number` đối với cột `float` và `double`. Khi không có dòng nào khớp, `count` là `0` và mọi phép tổng hợp khác là `null`.
- Trong `groupBy()`, `having` và `sort` chỉ áp dụng cho các trường trong `by` và bí danh tổng hợp, đồng thời không hỗ trợ `limit`, `offset` và `cursor` (hãy dùng [Truy vấn cấp thấp với Query](query.md) khi cần phân trang kết quả gom nhóm).

## Ghi bản ghi và quan hệ lồng nhau

### Các phương thức ghi thường dùng

| Phương thức | Tùy chọn cốt lõi | Giá trị trả về và cơ chế bảo vệ |
| --- | --- | --- |
| `createOne` | `values`, `select?`, `meta?` | Trả về `{ record, createdTargets, version? }` |
| `createMany` | `values: [...]`, `select?`, `meta?` | Trả về `{ createdCount, records? }`; không hỗ trợ ghi quan hệ lồng nhau |
| `updateOne` | `filter`, `values`, `ifVersion?`, `select?`, `meta?` | Phải khớp đúng 1 dòng trong phạm vi; trả về `{ record, createdTargets, version? }` |
| `updateMany` | `filter`, `values`, `all?`, `select?`, `meta?` | Trả về `{ updatedCount, records? }`; mặc định từ chối cập nhật toàn bảng không có bộ lọc trừ khi truyền tường minh `all: true` |
| `upsertOne` | `filter`, `create`, `update`, `ifVersion?` | `filter` phải là điều kiện so sánh bằng trên trọn vẹn một khóa chính hoặc khóa duy nhất, `create` phải bao gồm các giá trị khóa đó, còn `ifVersion` chỉ ràng buộc nhánh cập nhật; không có `upsertMany` |
| `deleteOne` | `filter`, `select?`, `meta?` | Phải khớp đúng 1 dòng; trả về `{ deleted: true, record? }` |
| `deleteMany` | `filter`, `all?`, `select?`, `meta?` | Trả về `{ deletedCount, records? }`; mặc định từ chối xóa toàn bảng không có bộ lọc |

Ví dụ tạo một bản ghi, cập nhật kèm khóa lạc quan và xóa bản ghi:

```ts
// 1. Tạo một bản ghi và chỉ trả về các trường cần thiết
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. Cập nhật kèm phiên bản khóa lạc quan (ném VERSION_CONFLICT / HTTP 409 nếu có sửa đổi đồng thời)
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. Xóa một bản ghi
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### Ghi quan hệ lồng nhau

Trong `values` của `createOne`, `updateOne` và `upsertOne`, bạn có thể trực tiếp thay đổi các quan hệ đã khai báo; toàn bộ lệnh gọi hoàn tất nguyên tử bên trong một giao dịch:

```ts
await orders.updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

Các thao tác quan hệ được hỗ trợ bao gồm `connect`, `disconnect`, `create`, `update`, `upsert`, `delete` và `set` (thay thế toàn bộ tập đích). Khi xử lý yêu cầu từ bên ngoài, hãy luôn giới hạn chặt chẽ các thao tác được phép và các trường lồng nhau thông qua danh sách cho phép `relations` trong chính sách phân quyền.

### Khóa lạc quan, siêu dữ liệu sự kiện và kiểm tra trước

- **Khóa lạc quan (`ifVersion`)**: trên các Collection có khai báo `optimisticLock('version')`, truyền phiên bản hiện tại vào `ifVersion` khi cập nhật; nếu một thao tác ghi khác đã sửa bản ghi đồng thời, Repository sẽ ném `VERSION_CONFLICT` (HTTP `409`).
- **Siêu dữ liệu sự kiện (`meta`)**: mọi phương thức ghi đều nhận `meta`, kết hợp với `defineRepositoryEventMeta()` để truyền thông tin tác nhân hoặc nguồn gốc yêu cầu tới các listener của [Sự kiện thay đổi dữ liệu](events.md).
- **Năng lực nâng cao (lớp bọc API tổng quát)**: khi xây dựng tầng biểu mẫu hoặc endpoint tổng quát, dùng `describeMutation()` để kiểm tra bản số quan hệ cùng các thao tác được phép, và `validateMutation()` để xác thực cấu trúc đầu vào trước khi ghi xuống cơ sở dữ liệu (không thay thế ràng buộc cơ sở dữ liệu hay kiểm tra phân quyền).

## Gắn chính sách và danh sách cho phép ghi

Mặc định, Repository **không tự suy diễn người dùng hiện tại hay quyền hạn**. Khi xử lý yêu cầu từ bên ngoài, hãy lấy một `RepositoryPolicy` trước rồi gắn phạm vi dòng và danh sách trường được phép bằng `withPolicy()`.

### Kết hợp với lớp phân quyền (khuyến nghị)

Trong các route phía máy chủ, hãy truyền thẳng chính sách do bộ bảo vệ phân quyền sinh ra vào `withPolicy()` thay vì tự ghép đối tượng quy tắc thủ công (xem [Phân quyền](../server/authorization.md)):

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### Khởi tạo thủ công và chính sách ở cấp kết nối

Trong tác vụ độc lập, kiểm thử hoặc tình huống cần thu hẹp thêm quyền truy cập theo điều kiện nghiệp vụ, bạn cũng có thể truyền trực tiếp một đối tượng chính sách thủ công:

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

Tuân thủ bốn quy tắc bảo mật cốt lõi khi gắn chính sách:

- **Khai báo tường minh cả bốn thao tác**: `read`, `create`, `update` và `delete` đều phải được khai báo (`true`, `false` hoặc object chứa `scope`); `fields` và `relations` là danh sách cho phép (allowlist), nên bỏ trống nghĩa là từ chối truy cập.
- **Không làm lộ sự tồn tại bản ghi**: các dòng nằm ngoài `scope` có hành vi giống hệt bản ghi không tồn tại (`findOne` trả về `null`, còn `updateOne` / `deleteOne` ném `RECORD_NOT_FOUND`, HTTP `404`).
- **Xác minh phạm vi sau khi ghi và áp đặt danh sách trường**: bản ghi sau khi tạo hoặc cập nhật vẫn phải thỏa mãn `scope`, nếu không thao tác ghi sẽ rollback và ném `SCOPE_VIOLATION`; truy cập trường hoặc quan hệ không được phép sẽ ném ngay lỗi cấm `403`.
- **Chỉ cho phép thu hẹp thêm**: sau khi đã gắn chính sách, một `ScopedRepository` không còn mở `withPolicy()` nữa mà chỉ cho phép thu hẹp tiếp bằng `narrow(patch)`; đối với thao tác ghi nội bộ đơn lẻ cần siết thêm trường hoặc hành động quan hệ, truyền `writePolicy` trong tùy chọn của phương thức ghi.

Khi một yêu cầu tác động đến nhiều bảng và làm việc với nhiều Repository trong cùng một giao dịch, hãy gắn bản đồ chính sách ngay ở cấp kết nối:

- **`connection.withPolicies(policies, principal)`**: tự động truyền các chính sách theo từng bảng đã gắn vào bên trong giao dịch trong khi vẫn giữ lại các năng lực cấp thấp của kết nối.
- **`connection.restrict(policies, principal)`**: trả về một đối tượng cơ sở dữ liệu bị giới hạn chỉ cho phép truy cập những Collection có trong bản đồ chính sách, phù hợp cho các phân hệ cô lập hoặc không tin cậy.

## Tài liệu liên quan

- Định nghĩa collection logic, kiểu trường và mối quan hệ: [Collection và trường dữ liệu](collections.md)
- Viết truy vấn join tùy chỉnh, CTE và tổng hợp thống kê: [Truy vấn cấp thấp với Query](query.md)
- Giao dịch nguyên tử, khóa lạc quan và sự kiện thay đổi dữ liệu: [Giao dịch](transactions.md), [Sự kiện thay đổi dữ liệu](events.md)
- Tạo chính sách phạm vi dòng và danh sách trường cho phép từ lớp phân quyền: [Phân quyền](../server/authorization.md)
