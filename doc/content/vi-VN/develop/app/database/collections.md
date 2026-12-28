---
title: Collection và trường dữ liệu
metaDescription: "Tài liệu tham khảo CollectionBuilder của NocoBase 3: mô hình hai lớp và quy tắc đặt tên tự động, tạo và sửa bảng, 19 kiểu trường cùng ánh xạ vật lý đa cơ sở dữ liệu, các bổ ngữ, ràng buộc và chỉ mục, bốn loại quan hệ, view và materialized view, ma trận năng lực đa cơ sở dữ liệu và các lệnh bộ nhớ đệm cục bộ."
---

Trong NocoBase 3, **Collection** là mô hình logic đại diện cho một bảng dữ liệu nghiệp vụ, còn `CollectionBuilder` là công cụ dựng thống nhất để khai báo và phát triển bảng, trường, ràng buộc, chỉ mục, quan hệ và view. Các thay đổi lược đồ lâu dài cần được đặt trong [Migration cơ sở dữ liệu](migrations.md) và thực thi thông qua đối tượng `builder` do ngữ cảnh migration cung cấp.

Nếu bạn đã quen thuộc với Schema Builder của Knex.js, hãy lưu ý ba điểm khác biệt cốt lõi sau trước khi sử dụng `CollectionBuilder`:

1. **Dùng tên logic ở mọi nơi**: Truyền tên logic (như `orderItems` và `customerId`) cho toàn bộ tên bảng, tên trường, đích ràng buộc, khóa quan hệ và view có cấu trúc; quy tắc đặt tên sẽ tự động suy ra tên bảng và cột vật lý một cách nhất quán.
2. **Mô hình hai lớp (lược đồ vật lý + siêu dữ liệu bổ sung)**: Bảng vật lý, cột, khóa chính, ràng buộc duy nhất, khóa ngoại và chỉ mục lấy cơ sở dữ liệu làm nguồn chân lý; những thông tin mà cơ sở dữ liệu không thể biểu diễn đầy đủ như kiểu trường logic (`enum`, `datetimeTz`, `json`), định nghĩa quan hệ, khóa lạc quan, `title` và `description` được lưu trong siêu dữ liệu bổ sung và được Builder tự động đồng bộ.
3. **Nhận biết năng lực đa cơ sở dữ liệu và xem trước thay đổi**: Mọi phương thức làm thay đổi lược đồ đều trả về `BuilderResult` với hỗ trợ tích hợp cho `dryRun`, `previewSql`, `warnings` (thông báo hạ cấp hoặc bỏ qua tính năng), `impact` (mức độ ảnh hưởng) và chế độ `strict`.

## Mô hình cốt lõi và quy ước đặt tên

### Mô hình hai lớp và quy tắc đặt tên

Khi phân giải một Collection ở thời điểm chạy, NocoBase hợp nhất cấu trúc bảng vật lý bên dưới, siêu dữ liệu bổ sung và quy tắc đặt tên ở cấp kết nối hoặc cấp Collection thành một định nghĩa logic hoàn chỉnh:

- **Bảng vật lý là nguồn chân lý duy nhất về sự tồn tại**: Khi bảng vật lý không tồn tại, `collections.get(name)` vẫn trả về `undefined`, kể cả khi còn bản ghi dư trong siêu dữ liệu.
- **Ánh xạ đặt tên tự động** (mặc định: `underscored: true`, `tablePrefix: ''`):
  - Tên bảng và tên trường logic tự động được chuyển sang `snake_case`, và tên bảng tự động gắn thêm tiền tố `tablePrefix` ở cấp kết nối hoặc cấp Collection.
  - Tên chỉ mục tự sinh (`idx_...`) và tên khóa ngoại tự sinh (`fk_...`) dài hơn 63 ký tự sẽ tự động được cắt gọn kèm hậu tố băm ổn định. Với các chỉ mục và ràng buộc quan trọng trong migration cho production, bạn vẫn nên chỉ định rõ `name`.
- **Không hỗ trợ ghi đè tên vật lý**: Việc truyền `tableName`, `columnName` hoặc `namingStrategy` tùy chỉnh trong định nghĩa không được hỗ trợ và sẽ ném lỗi ngay lập tức. Khóa ngoại, quan hệ và view có cấu trúc phân giải tên vật lý dựa theo **quy tắc đặt tên đang có hiệu lực của bảng đích** (lưu ý rằng [Truy vấn cấp thấp với Query](query.md) chỉ áp dụng quy tắc đặt tên ở cấp kết nối và không đọc ghi đè `naming` ở cấp Collection).

### Lấy `builder` và ba phong cách khai báo

Trong migration, bạn giải nén trực tiếp `up({ builder })`; trong script tiện ích hoặc kiểm thử tích hợp, dùng `db.connection('main').builder` (hoặc `db.builder('main')`). `CollectionBuilder` hỗ trợ ba phong cách khai báo:

| Phong cách | Điểm vào | Phù hợp nhất cho |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | Các tệp migration TypeScript viết tay và kiểm thử (phong cách mặc định trong tài liệu này) |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | Đối tượng cấu hình, payload API hoặc định nghĩa bảng được sinh động |
| **Operation DSL** | `builder.apply(operations, options)` | Kế hoạch thay đổi cần tuần tự hóa, xem trước hàng loạt bằng `dryRun` và kiểm toán |

## Tạo, sửa và xóa bảng

Tất cả phương thức thay đổi lược đồ trên `CollectionBuilder` đều bất đồng bộ, trả về `Promise<BuilderResult>` và nhận đối tượng tùy chọn thực thi không bắt buộc ở tham số cuối:

| Phương thức | Mô tả |
| --- | --- |
| `createCollection(name, input, options?)` | Tạo một bảng duy nhất và đồng bộ siêu dữ liệu; truyền `{ ifNotExists: true }` để bỏ qua nếu bảng đã tồn tại (không đối chiếu lại bảng cũ theo định nghĩa mới) |
| `createCollections(items, options?)` | Tạo nhiều bảng trong một lần gọi theo thứ tự mảng; **không tự động sắp xếp tô-pô**, nên bảng cha được khóa ngoại tham chiếu phải đứng trước |
| `alterCollection(name, input, options?)` | Áp dụng nhiều thay đổi lên một bảng hiện có trong một lần gọi: thêm, sửa hoặc xóa cột, thêm hoặc xóa chỉ mục và ràng buộc, hoặc cập nhật khóa lạc quan |
| `dropCollection(name, options?)` | Xóa bảng vật lý và gỡ bỏ siêu dữ liệu tương ứng (`impact` được đánh dấu là `destructive`); hỗ trợ `{ ifExists: true }` |
| `renameCollection(oldName, newName, options?)` | Đổi tên một bảng thông thường; không hỗ trợ view, và từ chối thực thi nếu còn tham chiếu từ bên ngoài hoặc không thể di chuyển siêu dữ liệu bổ sung một cách nguyên tử |
| `hasCollection(name)` / `getCollection(name)` | Kiểm tra Collection có tồn tại hay không hoặc đọc ảnh chụp định nghĩa đầy đủ hiện tại (chỉ dùng khi thật sự cần, chẳng hạn khi xử lý tên chỉ mục tự sinh từ lịch sử) |
| Các phương thức rút gọn cho thao tác đơn lẻ | Gọi trực tiếp `addField`, `alterField`, `dropField`, `addIndex`, `dropIndex`, `addConstraint` hoặc `dropConstraint` mà không cần bọc trong `alterCollection()` |
| `apply(operations, options?)` | Thực thi hoặc xem trước một lô `CollectionOperation[]` có cấu trúc; toàn bộ phương thức cấp cao đều ủy quyền nội bộ tới `apply()` |

### Ví dụ tạo bảng và thuộc tính Collection

Callback builder hỗ trợ `naming({ underscored?, tablePrefix? })`, `dbSchema(schema)`, `title(text)`, `description(text)` và `optimisticLock(field)` (chỉ hỗ trợ trên bảng thông thường, trong đó trường chỉ định phải là kiểu **`integer` hoặc `bigInt` không cho phép null**):

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('Đơn hàng');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  collection
    .enum('status', { values: ['draft', 'paid', 'cancelled'] })
    .notNull()
    .defaultTo('draft');
  collection.boolean('isUrgent').notNull().defaultTo(false);
  collection.json('metadata').nullable();
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
  collection.datetimeTz('createdAt').notNull();

  collection.index(['status', 'createdAt'], {
    name: 'idx_orders_status_created_at',
  });
});
```

### Các phương thức riêng khi sửa bảng

Bên trong callback của `alterCollection()`, việc gọi các phương thức khai báo trường, phương thức quan hệ hoặc `index()`, `unique()`, `foreignKey()` và `primary()` luôn mang nghĩa **thêm mới**. Hãy dùng các phương thức dưới đây để chỉnh sửa hoặc gỡ bỏ mục hiện có:

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // Với một trường duy nhất, dropField('legacyCode') cũng hoạt động
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // Tắt khóa lạc quan nếu cần
});
```

- Khi xóa một quan hệ không sở hữu cột vật lý (`hasOne`, `hasMany`, `belongsToMany` hoặc `belongsTo` dùng lại một cột vô hướng đã có), `dropField` chỉ gỡ bỏ siêu dữ liệu và không phát sinh câu lệnh `DROP COLUMN`.
- `CollectionBuilder` **không có phương thức `renameField` độc lập**. Để xem mẫu migration ba bước khi đổi tên trường hoặc thêm cột không cho phép null vào bảng đã có dữ liệu, hãy tham khảo [Migration cơ sở dữ liệu](migrations.md).

### Tùy chọn thực thi, xem trước và các giới hạn

```ts
// Xem trước SQL, cảnh báo đa cơ sở dữ liệu và mức độ phá hủy với dryRun mà không sửa cơ sở dữ liệu
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// Thực thi thật sau khi đã xác nhận; strict: true ném lỗi ngay khi có bất kỳ hạ cấp năng lực đa cơ sở dữ liệu nào
await builder.apply(operations, { strict: true });
```

- **Các tùy chọn thường dùng**: `dryRun` (biên dịch và lập kế hoạch mà không thay đổi cơ sở dữ liệu; không ném lỗi ngay cả khi bật `strict: true`), `previewSql` (trả về mảng các câu lệnh DDL được sinh ra), `strict` (ném `UnsupportedCapabilityError` nếu có bất kỳ hạ cấp hoặc bỏ qua tính năng nào khi chạy thật; đây không phải công tắc xác nhận xóa, vì vậy hãy kiểm tra `result.impact` đối với các thay đổi có tính phá hủy) và `ifNotExists` / `ifExists`.
- **Ranh giới giao dịch**: Bản thân `builder` không tự mở giao dịch. Khi cần bọc DDL trong một giao dịch ngoài migration, hãy dùng `db.transaction(async (tx) => { await tx.builder.createCollection(...); })`.
- **Giới hạn kết nối ngoài**: Chạy DDL thật trên kết nối có `schemaManagement: 'external'` sẽ ném lỗi `SchemaManagementNotAllowedError`. Để tích hợp cơ sở dữ liệu ngoài sẵn có, xem [Kết nối cơ sở dữ liệu ngoài](external-databases.md).

## Kiểu trường và các bổ ngữ

Hãy chọn các kiểu trường khả chuyển theo ngữ nghĩa nghiệp vụ thay vì đoán những phương thức rút gọn không tồn tại từ các ORM khác.

### Cú pháp rút gọn không được hỗ trợ (không nên đoán)

| Cú pháp không hỗ trợ | Cú pháp đúng trong NocoBase 3 |
| --- | --- |
| `collection.timestamp()` | Dùng `datetimeTz()` cho mốc thời gian chính xác, hoặc `datetime()` cho ngày giờ lịch cục bộ |
| `collection.timestamps()` | Khai báo tường minh các trường `createdAt` và `updatedAt` |
| `collection.bigIncrements()` | Dùng `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | Dùng `collection.blob()` |
| `collection.jsonb()` | Dùng `collection.json()`, hoặc `collection.native('col', 'jsonb')` khi gắn cố định với PostgreSQL |

### Bảng tra cứu nhanh toàn bộ 19 kiểu trường vô hướng

Ngoài các phương thức rút gọn dưới đây, bạn có thể dùng `collection.field({ name, type, ... })` và tiếp tục nối chuỗi các bổ ngữ:

| Nhóm | Phương thức và chữ ký | Mục đích và lưu ý |
| --- | --- | --- |
| **Tự tăng và số nguyên** | `increments(name)` | Khóa chính số nguyên tự tăng; **bắt buộc truyền `name`** (không tự mặc định là `id`), luôn thiết lập khóa chính và tự tăng |
| | `integer(name)` | Số nguyên có dấu 32-bit, phù hợp cho số đếm, thứ tự sắp xếp hoặc khóa ngoại thông thường |
| | `bigInt(name)` | Số nguyên lớn 64-bit, phù hợp cho Snowflake ID; kết hợp `.primary().autoIncrement()` để tạo khóa chính tự tăng 64-bit |
| **Số thập phân** | `decimal(name, { precision?, scale? })` | Số thập phân dấu phẩy cố định chính xác; **luôn dùng kiểu này cho tiền tệ và thuế suất**, đồng thời truyền tường minh `precision` và `scale` |
| | `float(name)` / `double(name)` | Số dấu phẩy động xấp xỉ độ chính xác đơn hoặc kép, chỉ dùng cho tọa độ, trọng số hoặc giá trị chấp nhận sai số làm tròn |
| **Văn bản và enum** | `string(name, { length? })` | Chuỗi ngắn độ dài thay đổi; độ dài mặc định là `255` |
| | `char(name, { length })` | Chuỗi độ dài cố định; **`length` là số nguyên dương bắt buộc**. Cách xử lý khoảng trắng ở cuối chuỗi khác nhau giữa các cơ sở dữ liệu, nên ưu tiên `string()` cho văn bản thông thường |
| | `text(name)` | Nội dung văn bản dài; OceanBase không hỗ trợ giá trị mặc định trên cột `TEXT`, nên tránh dùng `defaultTo()` trên `text()` để bảo đảm tính khả chuyển đa cơ sở dữ liệu |
| | `enum(name, { values, length? })` | Kiểu enum logic trên tập chuỗi cố định, lưu vật lý dưới dạng cột chuỗi và được kiểm tra nghiêm ngặt ở tầng Repository |
| **Boolean** | `boolean(name)` | Giá trị đúng/sai; khuyến nghị dùng `.notNull().defaultTo(false)`. Repository chỉ chấp nhận chặt chẽ `true` hoặc `false` mà không ép kiểu ngầm `1`/`0` |
| **Ngày và giờ** | `date(name)` | Chỉ ngày lịch (không có giờ, không có múi giờ), trả về `YYYY-MM-DD` |
| | `time(name)` | Chỉ thời gian trong ngày (không có ngày, không có múi giờ), trả về `HH:mm:ss.SSS` |
| | `datetime(name)` | Ngày giờ lịch cục bộ (không có múi giờ), trả về `YYYY-MM-DDTHH:mm:ss.SSS` |
| | `datetimeTz(name)` | Mốc thời gian chính xác (chuẩn hóa về UTC), trả về `YYYY-MM-DDTHH:mm:ss.SSSZ`, phù hợp cho `createdAt` và các dấu thời gian tương tự |
| **Có cấu trúc và khác** | `json(name)` | Tài liệu JSON có cấu trúc; chấp nhận object hoặc mảng trong `defaultTo()` (OceanBase không hỗ trợ giá trị mặc định cho JSON nên mặc định sẽ bị bỏ qua kèm cảnh báo) |
| | `blob(name, { length? })` | Dữ liệu nhị phân nhỏ; hãy dùng [Lưu trữ tệp](../server/file-storage.md) cho tệp lớn như hình ảnh và tệp đính kèm |
| | `uuid(name)` | Định danh UUID, phù hợp cho khóa chính phân tán hoặc khóa idempotency |
| | `native(name, nativeType, options?)` | Khai báo kiểu SQL nguyên bản của cơ sở dữ liệu (như `inet` hoặc `jsonb` trên PostgreSQL); các dialect không hỗ trợ (như SQLite) sẽ phát cảnh báo và hạ cấp sang kiểu khả chuyển (mặc định là `text`) |

Hãy đặc biệt chú ý ba quy tắc khi sử dụng các kiểu trường có rủi ro cao:

- **Quy tắc cho `enum`**: `values` phải chứa từ 1 đến 256 chuỗi khác rỗng và không trùng lặp, đồng thời `defaultTo()` phải nằm trong tập giá trị hợp lệ. Phiên bản hiện tại **cấm dùng `enum` làm khóa chính, cột ràng buộc duy nhất, cột tự tăng hoặc khóa nối quan hệ**, và không hỗ trợ sắp xếp trực tiếp hay `min`/`max` trong Repository. Khi cập nhật enum bằng `alterField`, chỉ được phép thêm thành viên mới hoặc sắp xếp lại thứ tự các thành viên hiện có; không được xóa hay đổi tên trực tiếp thành viên cũ.
- **Quy tắc cho ngày và giờ**: Các cột thời gian thống nhất dùng độ chính xác 3 chữ số mili giây và chấp nhận năm từ `1000–9999`. Phiên bản hiện tại **không cho phép dùng bất kỳ kiểu trường thời gian nào trong bốn kiểu trên làm khóa nối quan hệ**, và Oracle không cho phép dùng `datetimeTz` làm khóa chính hoặc cột ràng buộc duy nhất.
- **Khớp kiểu khóa ngoại đa cơ sở dữ liệu**: Trên MySQL và OceanBase, `increments()` tạo ra kiểu `int unsigned`. Hãy luôn nối thêm `.unsigned()` trên cột khóa ngoại số nguyên tham chiếu tới nó, nếu không thao tác tạo khóa ngoại sẽ thất bại vì lỗi không tương thích kiểu dữ liệu.

### Các bổ ngữ nối chuỗi thường dùng

Mọi phương thức khai báo trường vô hướng đều hỗ trợ các bổ ngữ nối chuỗi sau:

| Nhóm | Bổ ngữ | Mô tả |
| --- | --- | --- |
| **Khóa chính và kiểu số** | `primary(options?)`, `autoIncrement()`, `unsigned()` | Khai báo khóa chính một cột, cột tự tăng hoặc cột số không dấu (dùng `collection.primary([...])` ở cấp bảng cho khóa chính tổ hợp) |
| **Tính rỗng và mặc định** | `notNull()`, `nullable()`, `defaultTo(value)` | Cấu hình cho phép null hay không và giá trị mặc định vật lý; áp dụng mẫu migration ba bước khi thêm cột không cho phép null vào bảng đã có dữ liệu |
| **Duy nhất và chỉ mục** | `unique(options?)`, `index(options?)` | Tạo ràng buộc duy nhất một cột hoặc chỉ mục truy vấn, hỗ trợ các tùy chọn như `name` và `predicate` |
| **Khóa ngoại thuần vật lý** | `references({ collection, field \| fields })` | **Chỉ tạo khóa ngoại vật lý trong cơ sở dữ liệu mà không đăng ký quan hệ cho Repository**; gọi phương thức này trên trường quan hệ sẽ ném lỗi |
| **Siêu dữ liệu và tùy chọn dialect** | `title(text)`, `description(text)`, `dbComment(text)`, `db(options)` | Hai bổ ngữ đầu ghi siêu dữ liệu cấp ứng dụng; hai bổ ngữ sau ghi chú thích cột vật lý hoặc tùy chọn mở rộng riêng theo dialect |

### Bảng ánh xạ kiểu vật lý đa cơ sở dữ liệu

Bảng dưới đây liệt kê các kiểu cột vật lý mà Builder biên dịch ra trên tất cả hệ quản trị cơ sở dữ liệu mã nguồn mở và thương mại (KingbaseES theo PostgreSQL, còn OceanBase theo MySQL):

| Kiểu logic | SQLite | PostgreSQL / KingbaseES<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- |
| `increments` | `integer primary key autoincrement` | `serial primary key` | `int unsigned auto_increment primary key` | `int identity(1,1) primary key` | `integer generated by default as identity` | `integer identity(1,1) primary key` |
| `bigInt` + `autoIncrement` | `integer primary key autoincrement` | `bigserial` | `bigint unsigned auto_increment` | `bigint identity(1,1)` | `number(20, 0) generated by default as identity` | `bigint identity(1,1)` |
| `integer` | `integer` | `integer` | `int` | `int` | `number(10, 0)` | `integer` |
| `bigInt` | `bigint` | `bigint` | `bigint` | `bigint` | `number(18, 0)` | `bigint` |
| `decimal(p, s)` | `float` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` |
| `float` | `float` | `real` | `float(8, 2)` | `float` | `binary_float` | `binary_float` |
| `double` | `float` | `double precision` | `double` | `float` | `binary_double` | `binary_double` |
| `string(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n)` | `varchar(n)` |
| `char(n)` | `char(n)` | `char(n)` | `char(n)` | `nchar(n)` | `char(n char)` | `char(n)` |
| `text` | `text` | `text` | `text` | `nvarchar(max)` | `clob` | `clob` |
| `enum(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n char)` | `varchar(n)` |
| `boolean` | `boolean` | `boolean` | `boolean` (`tinyint(1)`) | `bit` | `number(1, 0)` (kèm kiểm tra `0`/`1`) | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)` (kèm kiểm tra `is json`) | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

## Ràng buộc và chỉ mục ở cấp bảng

Dùng **ràng buộc** (`primary`, `unique`, `foreignKey`) để bảo đảm toàn vẹn dữ liệu và **chỉ mục** (`index`) để tối ưu hiệu năng truy vấn. Hãy đặt tên `name` tường minh cho các ràng buộc và chỉ mục quan trọng trong migration production để việc rollback và xóa bỏ luôn dự đoán được:

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // Khóa chính tổ hợp
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // Khóa ngoại vật lý
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // Chỉ mục duy nhất từng phần: chỉ bắt buộc sku duy nhất theo đơn hàng với các dòng chưa bị xóa
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // Chỉ mục truy vấn tổ hợp
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

Các ranh giới quan trọng giữa những cơ sở dữ liệu:

- **Chỉ mục duy nhất từng phần so với chỉ mục từng phần thông thường**: `predicate` hỗ trợ so sánh bằng cũng như `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$notNull` và `$is`. Trên các cơ sở dữ liệu không hỗ trợ chỉ mục từng phần (như MySQL, Oracle, Dameng và OceanBase), **`predicate` trên `index` thông thường sẽ hạ cấp thành chỉ mục thông thường toàn bảng** (`warning`), trong khi **ràng buộc `unique` từng phần sẽ bị bỏ qua hoàn toàn** (`unsafe` warning). Hãy tính đến điều này trong các dự án đa cơ sở dữ liệu.
- **Khác biệt về khóa ngoại vật lý**: `references.fields` là bắt buộc và phải có độ dài khớp với danh sách `fields` ở bảng hiện tại. Oracle không hỗ trợ `ON UPDATE`, và chỉ xuất `'cascade'` cùng `'set null'` cho `ON DELETE`; SQL Server và Dameng tự động ánh xạ `'restrict'` thành `'NO ACTION'`.
- **Ràng buộc trì hoãn (`deferrable`)**: Chỉ hỗ trợ trên PostgreSQL, KingbaseES và Oracle; các cơ sở dữ liệu khác sẽ hạ cấp thành ràng buộc thông thường.
- **Ràng buộc kiểm tra (`CHECK`)**: Chưa được biên dịch sang SQL vật lý ở phiên bản hiện tại (sẽ bị bỏ qua kèm cảnh báo `unsafe` khi thực thi). Hãy đặt kiểm tra miền giá trị nghiệp vụ trong lược đồ Zod ở tầng dịch vụ hoặc `enum()`; nếu thực sự cần ràng buộc `CHECK` vật lý, hãy thêm bằng SQL thuần trong migration áp dụng riêng cho cơ sở dữ liệu đích.

## Trường quan hệ

Trường quan hệ đăng ký các liên kết nghiệp vụ giữa những Collection vào siêu dữ liệu bổ sung để [Đọc và ghi dữ liệu với Repository](repositories.md) có thể hỗ trợ `include`, lọc theo quan hệ và ghi quan hệ lồng nhau. **Không có khóa quan hệ nào mang giá trị mặc định hay tự suy diễn từ tên trường; mọi khóa bắt buộc đều phải khai báo tường minh.**

### Khóa bắt buộc và hành vi của bốn loại quan hệ

| Loại quan hệ | Khóa bắt buộc (đều là tên logic) | Tạo cột cục bộ | Tạo chỉ mục mặc định | Tạo khóa ngoại vật lý mặc định |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey` (bảng hiện tại), `targetKey` (bảng đích) | Có, nếu trước đó chưa khai báo cột vô hướng trùng tên | Có (tắt bằng `.index(false)`) | Không (bật bằng `.constraints(true)`) |
| `hasOne` | `sourceKey` (bảng hiện tại), `foreignKey` (bảng đích) | Không | Không | Không |
| `hasMany` | `sourceKey` (bảng hiện tại), `foreignKey` (bảng đích) | Không | Không | Không |
| `belongsToMany` | `sourceKey` (bảng hiện tại), `targetKey` (bảng đích), `through` (bảng trung gian), `foreignKey` (bảng trung gian → bảng hiện tại), `otherKey` (bảng trung gian → bảng đích) | Không | Không | Không |

### Ví dụ khai báo

- **`belongsTo`**: Hãy khai báo tường minh cột khóa ngoại vô hướng trước rồi mới gắn quan hệ để kiểm soát hoàn toàn kiểu cột, tính cho phép null và `unsigned`. Nếu để `belongsTo` tự tạo cột, bạn bắt buộc phải gọi `.foreignKeyType(...)` tường minh:

```ts
await builder.createCollection('orders', (collection) => {
  collection.increments('id');
  collection.integer('customerId').unsigned().notNull();

  collection
    .belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

- **`hasOne` và `hasMany`**: Chỉ ghi siêu dữ liệu quan hệ mà không tạo cột trên bảng hiện tại; `foreignKey` trỏ tới trường nằm trên bảng đích:

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`**: Không tự tạo bảng trung gian. Hãy tạo tường minh bảng trung gian trước (khuyến nghị đặt ràng buộc duy nhất trên cặp khóa), sau đó mới khai báo quan hệ nhiều-nhiều:

```ts
await builder.createCollection('orderTags', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('tagId').unsigned().notNull();
  collection.string('note', { length: 120 }).nullable();
  collection.unique(['orderId', 'tagId'], { name: 'uk_order_tags_pair' });
});

await builder.alterCollection('orders', (collection) => {
  collection
    .belongsToMany('tags', 'tags')
    .sourceKey('id')
    .targetKey('id')
    .through('orderTags')
    .foreignKey('orderId')
    .otherKey('tagId');
});
```

Cả hai phía của một liên kết quan hệ phải thuộc cùng nhóm kiểu dữ liệu (cùng là kiểu số hoặc cùng là kiểu chuỗi, ngoại trừ `enum` và các trường thời gian), và tuyệt đối không được gọi `references()` trên trường quan hệ. Dùng `db.connection('main').collections.validateRelations()` để kiểm tra tính toàn vẹn quan hệ trên toàn bộ cơ sở dữ liệu.

## View và materialized view

`CollectionBuilder` hỗ trợ ánh xạ view thông thường (`createViewCollection` / `replaceViewCollection`) và materialized view (`createMaterializedViewCollection` / `refreshMaterializedViewCollection`) thành các Collection có thể phân giải được:

```ts
// 1. View thông thường: ưu tiên dùng as() có cấu trúc để tên vật lý biên dịch theo quy tắc đặt tên của bảng nguồn
await builder.createViewCollection('paidOrders', (view) => {
  view.title('Đơn hàng đã thanh toán');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. Materialized view (dùng asRaw khi dialect đích cố định và DSL có cấu trúc chưa biểu diễn được phép join hay tổng hợp)
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// Hỗ trợ làm mới đồng thời trên PostgreSQL / KingbaseES khi có chỉ mục duy nhất
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

Giới hạn sử dụng view:

- **Hỗ trợ materialized view**: Chỉ PostgreSQL, KingbaseES và Oracle hỗ trợ materialized view và thao tác làm mới; các cơ sở dữ liệu khác sẽ bỏ qua kèm cảnh báo `unsafe`.
- **Không hỗ trợ đổi tên hay `dropViewCollection`**: `renameCollection()` từ chối view, còn `dropCollection()` biên dịch thành `DROP TABLE`. Để xóa một view trong migration, hãy chạy `DROP VIEW` hoặc `DROP MATERIALIZED VIEW` thông qua client cấp thấp và dọn dẹp siêu dữ liệu tương ứng.
- **Giới hạn của view viết bằng `asRaw`**: Chỉ cần có bất kỳ view `asRaw` nào tồn tại trong cơ sở dữ liệu, `renameCollection()` sẽ thận trọng từ chối đổi tên các bảng khác vì không thể phân tích tĩnh các phụ thuộc SQL.

## Năng lực đa cơ sở dữ liệu và các lệnh bộ nhớ đệm cục bộ

### Ma trận năng lực cơ sở dữ liệu

Ở thời điểm chạy, hãy đọc `db.connection('main').capabilities` để kiểm tra 10 cờ năng lực lược đồ của kết nối hiện tại:

| Cờ năng lực | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | KingbaseES<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> | OceanBase<br><span class="edition-badge professional" title="Có sẵn trong phiên bản Professional và Enterprise">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | Không | Có | Không | Có | Có | Không | Có | Không |
| `views` | Có | Có | Có | Có | Có | Có | Có | Có |
| `replaceView` | Có | Có | Có | Có | Có | Có | Có | Có |
| `materializedViews` | Không | Có | Không | Không | Có | Không | Có | Không |
| `refreshMaterializedViews` | Không | Có | Không | Không | Có | Không | Có | Không |
| `foreignKeys` | Có | Có | Có | Có | Có | Có | Có | Có |
| `deferrableConstraints` | Không | Có | Không | Không | Có | Không | Có | Không |
| `partialIndexes` | Có | Có | Không | Có | Không | Không | Có | Không |
| `nativeTypes` | Không | Có | Có | Có | Có | Có | Có | Có |
| `comments` | Không | Có | Có | Có | Có | Có | Có | Có |

Mặc định Builder theo chiến lược **ưu tiên cảnh báo**: khi gặp một tính năng mà cơ sở dữ liệu đích không hỗ trợ, nó ghi nhận chi tiết hạ cấp hoặc bỏ qua vào `BuilderResult.warnings` (ví dụ: chú thích, ràng buộc trì hoãn, chỉ mục từng phần thông thường và kiểu `native` hạ cấp an toàn với mức `warning`, còn các mục không thể hạ cấp an toàn như ràng buộc duy nhất từng phần, ràng buộc kiểm tra và materialized view sẽ bị bỏ qua với mức `unsafe`). Hãy truyền `{ strict: true }` trong các migration trọng yếu hoặc trên CI để ném `UnsupportedCapabilityError` và chặn thực thi ngay khi có bất kỳ cảnh báo nào.

### Các lệnh bộ nhớ đệm cục bộ và đối tượng thao tác khi chạy

Sau khi chạy `pnpm nocobase db apply` trên một kết nối `managed`, NocoBase tự động làm mới các tệp bộ nhớ đệm cục bộ trong `database/<connection>/collections/` (đây là sản phẩm được sinh tự động; không chỉnh sửa thủ công). Các lệnh kiểm tra và xử lý sự cố thường dùng:

```bash
# Kiểm tra xem bộ nhớ đệm collections cục bộ có khớp với cơ sở dữ liệu hiện tại hay không
pnpm nocobase collections generate --connection main --check

# Sinh lại bộ nhớ đệm collections cục bộ
pnpm nocobase collections generate --connection main

# Chẩn đoán việc phân giải Collection, xung đột đặt tên, siêu dữ liệu mồ côi và lỗi quan hệ
pnpm nocobase collections doctor --connection main
```

Khi mã phía máy chủ cần đọc hoặc bảo trì siêu dữ liệu bằng chương trình (không chạy DDL), một kết nối cung cấp ba đối tượng phân lớp (kết nối bị giới hạn trong migration và seed sẽ lược bỏ hai đối tượng đầu):

- **`connection.collections`**: Đọc các định nghĩa hoàn chỉnh đã hợp nhất (cấu trúc vật lý + siêu dữ liệu) theo tên logic (`get()`, `list()`, `validateRelations()`, `diagnose()`). Gọi `refresh()` sau khi công cụ bên ngoài sửa đổi trực tiếp cơ sở dữ liệu.
- **`connection.collectionMetadata`**: Đọc và ghi siêu dữ liệu bổ sung (như tiêu đề, mô tả, quan hệ và bổ sung kiểu logic, có kiểm tra đồng thời lạc quan `expectedRevision`) mà không thay đổi cấu trúc bảng vật lý.
- **`connection.schemaInspector`**: Kiểm tra trực tiếp cấu trúc cơ sở dữ liệu vật lý bên dưới ở chế độ chỉ đọc theo tên bảng vật lý và schema vật lý.

## Bước tiếp theo

- [Migration cơ sở dữ liệu](migrations.md): tổ chức thao tác tạo, sửa Collection và backfill dữ liệu thành các tác vụ migration có theo dõi
- [Đọc và ghi dữ liệu với Repository](repositories.md): thực hiện CRUD nghiệp vụ và lọc phân quyền dựa trên các Collection, enum, trường thời gian và quan hệ đã định nghĩa
- [Kết nối cơ sở dữ liệu và dialect](connections-and-dialects.md): cấu hình driver cơ sở dữ liệu, tham số kết nối và yêu cầu phiên bản
- [Kết nối cơ sở dữ liệu ngoài](external-databases.md): cấu hình thêm cơ sở dữ liệu được quản lý hoặc viết ánh xạ đặt tên và siêu dữ liệu cho cơ sở dữ liệu ngoài sẵn có
