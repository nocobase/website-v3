---
title: Truy vấn cấp thấp với Query
metaDescription: "Viết truy vấn SQL và thao tác ghi khả chuyển đa cơ sở dữ liệu với QueryAdapter của @nocobase/db: selectFrom, biểu thức where, phép join, tổng hợp và gom nhóm, rào chắn ghi toàn bảng, tái sử dụng bất biến và kiểm tra biên dịch, cùng quy tắc độ chính xác BIGINT/DECIMAL."
---

**Query** (`QueryAdapter`) là trình dựng truy vấn ở tầng cơ sở dữ liệu trong `@nocobase/db`, sở hữu API lấy cảm hứng từ Kysely để viết các truy vấn SQL và thao tác ghi giữ được tính khả chuyển trên nhiều hệ quản trị cơ sở dữ liệu. Hãy ưu tiên [Repository](repositories.md) cho bản ghi Collection và quan hệ thông thường; chỉ chuyển sang Query khi bạn cần báo cáo đa bảng phức tạp không khai báo quan hệ, kết quả gom nhóm có phân trang, truy vấn con hoặc backfill dữ liệu hàng loạt trong migration.

## Điểm vào và ranh giới tầng

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // Kết nối mặc định; dùng db.query('analytics') cho kết nối có tên

await db.transaction(async (tx) => {
  // Lưu ý: db.query() là phương thức khi ở ngoài giao dịch, còn tx.query là thuộc tính bên trong giao dịch
  await tx.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Trước khi dùng Query, hãy nắm rõ ranh giới giữa nó với Repository:

- **Không đọc siêu dữ liệu Collection**: bỏ qua các quan hệ đã khai báo, ghi đè đặt tên ở cấp Collection (`collection.naming(...)`) và trường khóa lạc quan.
- **Không tự động áp dụng chính sách phân quyền**: không có `withPolicy()`; bên gọi phải tự viết tường minh mọi điều kiện cô lập khách thuê, bộ lọc hiển thị và danh sách trường cần lấy trong `where` và `select`.
- **Không phát sự kiện thay đổi dữ liệu**: các thao tác ghi qua `query` không kích hoạt [Sự kiện thay đổi dữ liệu](events.md).
- **Không có điểm vào SQL thuần**: chỉ khi thực sự không thể tránh khỏi cú pháp đặc thù theo dialect (chẳng hạn tạo chỉ mục đồng thời trên PostgreSQL), bạn mới nên lấy driver client bên dưới qua `await connection.client()`, và khi đó không có bảo đảm khả chuyển đa cơ sở dữ liệu.

## Truy vấn dữ liệu

### Chọn trường và các phương thức kết thúc

`selectFrom(table)` hỗ trợ mảng tên cột, callback biểu thức và `selectAll()`, đi kèm `distinct()` để khử trùng lặp:

```ts
const rows = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount', 'createdAt'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .execute();
```

Các phương thức kết thúc thường dùng:

| Phương thức kết thúc | Giá trị trả về |
| --- | --- |
| `execute()` | Mảng chứa toàn bộ các dòng khớp điều kiện |
| `executeTakeFirst()` | Dòng đầu tiên khớp điều kiện hoặc `undefined` |
| `executeTakeFirstOrThrow()` | Dòng đầu tiên khớp điều kiện; ném lỗi nếu không có dòng nào khớp |
| `value(column)` | Giá trị đơn lẻ của cột chỉ định từ dòng đầu tiên |
| `pluck(column)` | Mảng các giá trị của cột chỉ định trên toàn bộ các dòng khớp |
| `exists()` | `boolean` |

### Điều kiện và xây dựng biểu thức

Các điều kiện đơn giản dùng cú pháp **ba tham số** `where(lhs, op, rhs)` với các toán tử khả chuyển `=`, `!=`, `<>`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not`, `like` và `not like`. Query không phải Knex; **không** dùng `where(col, val)` hai tham số hoặc các helper như `orWhere`, `whereIn` hay `whereNull`.

Xây dựng logic boolean phức tạp, mẫu `LIKE` có ký tự thoát và truy vấn con bằng dạng callback `where((eb) => ...)`:

```ts
const matched = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where((eb) =>
    eb.and([
      eb('status', 'in', ['paid', 'shipped']),
      eb.or([
        eb('amount', '>=', '500.00'),
        // escapedLike dùng ! làm ký tự thoát, khớp chính xác tiền tố vip_ thay vì ký tự đại diện đơn
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip!_%')),
      ]),
      eb.exists(
        eb
          .selectFrom('orderItems')
          .select('id')
          .whereRef('orderItems.orderId', '=', 'orders.id'),
      ),
    ]),
  )
  .execute();
```

Các hàm `eb.between(col, start, end)`, `eb.not(...)`, `eb.parens(...)` và `whereRef(lhs, op, rhs)` cũng hoàn toàn khả chuyển giữa các cơ sở dữ liệu.

### Join nhiều bảng

Query hỗ trợ `innerJoin`, `leftJoin`, `rightJoin` và `crossJoin`, chấp nhận cặp cột nối hoặc callback cho điều kiện join tổ hợp:

```ts
const report = await db
  .query()
  .selectFrom('orders')
  .innerJoin('customers', 'customers.id', 'orders.customerId')
  .select([
    'orders.id',
    'orders.orderNo',
    'orders.amount',
    'customers.name',
  ])
  .where('orders.paid', '=', true)
  .execute();
```

### Tổng hợp, gom nhóm, sắp xếp và phân trang

Kết hợp `select((eb) => [...])` và `eb.fn` (`count`, `countAll`, `sum`, `avg`, `min`, `max`, mỗi hàm đều hỗ trợ `.as(alias)` và `.distinct()`) với `groupBy`, `having`, `orderBy`, `limit` và `offset` cho các báo cáo phân tích phức tạp:

```ts
const stats = await db
  .query()
  .selectFrom('orders')
  .select((eb) => [
    'status',
    eb.fn.countAll().as('orderCount'),
    eb.fn.sum('amount').as('totalAmount'),
  ])
  .groupBy('status')
  .having((eb) => eb(eb.fn.countAll(), '>=', 5))
  .orderBy('orderCount', 'desc')
  .limit(10)
  .offset(0)
  .execute();
```

## Ghi dữ liệu và rào chắn an toàn

```ts
// insertInto().values() nhận một object đơn lẻ hoặc một mảng các object
await db
  .query()
  .insertInto('orders')
  .values({ orderNo: 'SO-1001', amount: '99.50', status: 'draft', paid: false })
  .execute();

await db
  .query()
  .updateTable('orders')
  .set({ status: 'paid', paid: true })
  .where('orderNo', '=', 'SO-1001')
  .execute();

await db
  .query()
  .deleteFrom('orders')
  .where('status', '=', 'cancelled')
  .execute();
```

- **Giá trị trả về và upsert**: `insertInto`, `updateTable` và `deleteFrom` trả về đối tượng kết quả chứa số dòng bị tác động (`insertedCount`, `updatedCount`, `deletedCount`). Query không cung cấp upsert đa cơ sở dữ liệu; hãy dùng `upsertOne()` trên [Repository](repositories.md) khi cần hành vi upsert.
- **Rào chắn ghi toàn bảng**: `updateTable()` và `deleteFrom()` từ chối thực thi khi thiếu mệnh đề `where` để ngăn cập nhật hoặc xóa nhầm toàn bảng; chỉ nối tường minh `.allowAllRows()` khi bạn chủ đích muốn tác động lên mọi dòng.
- **Backfill hàng loạt trong migration**: khi viết [Migration cơ sở dữ liệu](migrations.md), chạy trực tiếp các lệnh backfill theo tập qua `up({ query })` để tránh ràng buộc migration vào định nghĩa Collection có thể thay đổi về sau; cập nhật toàn bảng không có bộ lọc vẫn yêu cầu `.allowAllRows()`.

## Tái sử dụng truy vấn, gỡ lỗi biên dịch và độ chính xác số học

### Tái sử dụng bất biến và kiểm tra biên dịch

Các trình dựng Query là bất biến, nhờ đó bạn có thể dẫn xuất an toàn cả truy vấn chi tiết lẫn truy vấn đếm tổng từ cùng một truy vấn nền (hỗ trợ `clearSelect()`, `clearWhere()`, `clearJoins()`, `clearOrderBy()`, `clearLimit()` và `clearOffset()`). Gọi `.compile()` để xem `{ sql, parameters }` sinh ra khi gỡ lỗi hoặc viết khẳng định kiểm thử:

```ts
const base = db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc');

const rows = await base.limit(20).offset(0).execute();

const countQuery = base
  .clearSelect()
  .clearOrderBy()
  .select((eb) => [eb.fn.countAll().as('total')]);

const { sql, parameters } = countQuery.compile();
const totalRow = await countQuery.executeTakeFirst();
```

### Chuẩn hóa đặt tên và độ chính xác `BIGINT` / `DECIMAL`

- **Chuẩn hóa đặt tên ở cấp kết nối**: Query nhận định danh logic tương đối theo kết nối (như `orders` và `orderNo`) và tự động áp dụng các thiết lập `underscored` cùng `tablePrefix` của kết nối. Không tự ghép thủ công tiền tố kết nối, và lưu ý rằng Query không đọc ghi đè `tablePrefix` cục bộ ở cấp Collection.
- **`BIGINT` trả về chuỗi**: dưới các driver mặc định, cột `BIGINT` vật lý (kể cả bí danh và cột từ bảng join) luôn nhất quán trả về dạng chuỗi chính xác để giá trị vượt `Number.MAX_SAFE_INTEGER` không bao giờ bị mất độ chính xác. Trên SQLite, cột `INTEGER` tự tăng không thể phân biệt là `bigInt` logic ở tầng Query; hãy dùng Repository khi cần giải mã theo kiểu Collection logic.
- **`DECIMAL` trả về chuỗi**: cột `DECIMAL` và kết quả tổng hợp luôn nhất quán trả về dạng chuỗi hoặc `null` (không ép định dạng số chữ số 0 ở cuối đồng nhất, nên `'42.00'` và `'42'` có giá trị số học bằng nhau). Tránh ép kiểu mù quáng các giá trị tiền tệ bằng `Number()`.

## Tài liệu liên quan

- Thao tác CRUD nghiệp vụ tiêu chuẩn kèm tải quan hệ và áp dụng chính sách quyền: [Đọc và ghi dữ liệu với Repository](repositories.md)
- Thực thi nhiều câu lệnh đồng bộ trong cùng một giao dịch cơ sở dữ liệu: [Giao dịch](transactions.md)
- Khác biệt giữa các dialect, driver kết nối và truy vấn cơ sở dữ liệu ngoài: [Kết nối cơ sở dữ liệu và dialect](connections-and-dialects.md), [Kết nối cơ sở dữ liệu ngoài](external-databases.md)
