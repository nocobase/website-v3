---
title: Migration cơ sở dữ liệu
metaDescription: "Viết và chạy migration cơ sở dữ liệu trong NocoBase 3: cấu trúc thư mục và defineMigration, thay đổi lược đồ an toàn và backfill dữ liệu lịch sử, thao tác CLI và cấu hình, checksum và khóa đồng thời, cùng kiểm thử khép kín up/down."
---

Trong NocoBase 3, **Migration** đảm nhận việc phát triển lược đồ lâu dài và điền bổ sung (backfill) dữ liệu lịch sử lúc nâng cấp. Mỗi thay đổi lược đồ tương ứng với một tệp migration bất biến, được thực thi theo thứ tự tên và ghi nhận vào bảng lịch sử.

Trước khi bắt đầu, hãy xem qua các tài liệu liên quan theo từng phạm vi trách nhiệm:

- Cú pháp khai báo đầy đủ cho trường, chỉ mục, ràng buộc, quan hệ và view: [Collection và trường dữ liệu](collections.md).
- Bản ghi mặc định khi cài đặt và dữ liệu mẫu cho môi trường phát triển: [Seed và dữ liệu mẫu](seeds.md).
- Trình dựng truy vấn cấp thấp dùng cho backfill hàng loạt trong migration: [Truy vấn cấp thấp với Query](query.md).
- Thiết lập nhiều kết nối và cơ sở dữ liệu ngoài chỉ đọc: [Kết nối cơ sở dữ liệu ngoài](external-databases.md).

## Viết migration đầu tiên của bạn

### Cấu trúc thư mục và các quy ước cốt lõi

Các migration của ứng dụng được tổ chức trong thư mục theo từng kết nối cơ sở dữ liệu `managed`, với `main` là kết nối mặc định:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # Bộ nhớ đệm Collection tự sinh sau khi chạy migration (đã nằm trong .gitignore)
```

> Tên thư mục phải khớp với tên các kết nối `managed` được cấu hình trong `server/config/database.ts`; việc tạo thư mục không tự động đăng ký kết nối. Các kết nối ngoài đánh dấu `schemaManagement: 'external'` không cho phép chạy migration (`--all` tự động bỏ qua chúng). Hãy giữ nguyên tệp `database/tsconfig.json` từ mẫu để các tệp migration luôn nằm trong phạm vi kiểm tra kiểu.

Ghi nhớ bốn quy ước cốt lõi khi viết migration:

- **Export mặc định và khớp tên chính xác**: Mỗi tệp phải dùng `export default defineMigration({ ... })`. Giá trị `name` phải khớp tuyệt đối với tên tệp không gồm phần mở rộng, và các giá trị `name` trên toàn bộ ứng dụng cùng mọi plugin trên cùng một kết nối phải là duy nhất toàn cục. Không đặt các tệp tiện ích hỗ trợ trực tiếp ở cấp gốc của thư mục `migrations/`.
- **Thứ tự toàn cục theo tên**: Migration của ứng dụng và tất cả plugin đang bật trên cùng một kết nối được gộp chung và thực thi theo thứ tự từ điển của `name`, **không phụ thuộc thứ tự đăng ký plugin**. Hãy dùng tiền tố dấu thời gian cố định độ dài (chẳng hạn `202612010001_<slug>`) để bảo đảm thứ tự tất định.
- **Đúng một trong hai: `down` hoặc `irreversible: true`**: Mọi migration phải cung cấp hàm rollback `down(context)` hoặc khai báo tường minh `irreversible: true`; bạn không được bỏ trống cả hai và cũng không được đặt cả hai cùng lúc.
- **Tệp đã thực thi là bất biến**: Một khi migration đã được hợp nhất vào nhánh chính hoặc chạy trên môi trường dùng chung, không sửa trực tiếp logic bên trong nó và không chèn thêm tệp có dấu thời gian cũ hơn sai thứ tự; luôn tạo một migration mới với dấu thời gian sau đó cho các thay đổi tiếp theo.

### `defineMigration()` và các tùy chọn

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

Toàn bộ tùy chọn mà `defineMigration()` hỗ trợ:

| Tùy chọn | Bắt buộc | Mô tả |
| --- | --- | --- |
| `name` | Có | Định danh migration duy nhất; phải khớp tuyệt đối với tên tệp không có phần mở rộng |
| `up` | Có | Logic nâng cấp chiều tiến với chữ ký `(ctx: MigrationContext) => Promise<void>` |
| `down` | Một trong hai: `down` hoặc `irreversible` | Logic rollback; khi đã khai báo `down` thì không được đặt `irreversible: true` |
| `irreversible` | Một trong hai: `down` hoặc `irreversible` | Đặt `true` và bỏ `down` cho các thao tác xóa hoặc tái cấu trúc dữ liệu không thể đảo ngược; rollback một lô chứa migration này sẽ thất bại và chặn thực thi |
| `transaction` | Không (mặc định `'auto'`) | Nhận `true`, `false` hoặc `'auto'`; đặt tường minh là `false` khi chạy câu lệnh DDL mà cơ sở dữ liệu cấm đặt trong giao dịch |
| `shouldRun` | Không | Hàm kiểm tra điều kiện tiên quyết chỉ đọc cho các migration đang chờ chạy; trả về `false` sẽ bỏ qua mà không ghi vào bảng lịch sử |

### Năng lực và giới hạn của `MigrationContext`

`MigrationContext` được truyền vào `up()`, `down()` và `shouldRun()` cung cấp các năng lực bị giới hạn sau:

| Thuộc tính | Mô tả |
| --- | --- |
| `builder` | Điểm vào duy nhất cho mọi thao tác tạo bảng, sửa bảng, xóa cột, chỉ mục, ràng buộc, quan hệ và view |
| `query` | Điểm vào mặc định cho backfill dữ liệu lịch sử và chuyển đổi hàng loạt; tuân theo quy tắc đặt tên của kết nối mà không phụ thuộc vào thay đổi Collection trong tương lai |
| `repository(name)` | Repository gắn với kết nối migration hiện tại; không phát sự kiện thay đổi dữ liệu. Chỉ dùng tiết chế trong `up()` khi `query` không biểu diễn được thao tác ghi, và không nên dựa vào nó trong `down()` |
| `connection` | Đối tượng kết nối bị giới hạn (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); không mở `collections` |
| `config` | Bản chụp cấu hình ứng dụng chỉ đọc, truy cập qua `config.get(key)` |
| `container` | Trình phân giải dịch vụ bị giới hạn, **chỉ cho phép đúng hai token hạ tầng**: `idGeneratorToken` (sinh khóa chính phân tán) và `secretsServiceToken` (bọc lại bản mã); phân giải `databaseManagerToken` hay bất kỳ dịch vụ nghiệp vụ nào sẽ ném lỗi ngay lập tức |

## Các mẫu thay đổi lược đồ và backfill thường gặp

### Thêm, sửa và xóa cột cùng chỉ mục

Để thêm trường hoặc chỉ mục ở các vòng phát triển sau, hãy tạo một migration mới và gọi `builder.alterCollection()`:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### Thêm cột không cho phép null, backfill dữ liệu và đổi tên trường

Khi thêm một cột bắt buộc (`notNull()`) vào bảng đã có sẵn dữ liệu, tuyệt đối không thêm trực tiếp cột không cho phép null mà thiếu giá trị mặc định, và **không** gọi lại `collection.string(...)` sau khi backfill (làm vậy sẽ sinh thêm một lệnh `ADD COLUMN` và báo lỗi trùng cột).

Hãy áp dụng mẫu ba bước chuẩn: **thêm cột ở trạng thái cho phép null trước, backfill các dòng hiện có bằng `query`, rồi gọi `builder.alterField()` để siết lại thành không cho phép null kèm giá trị mặc định**:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. Thêm trường dưới dạng cột cho phép null trước
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. Backfill giá trị mặc định cho các dòng hiện có
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. Chuyển sang không cho phép null và đặt mặc định bằng alterField (không gọi lại collection.string)
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

- **Đổi tên trường**: `CollectionBuilder` không có phương thức `renameField` độc lập. Để đổi tên cột mà vẫn giữ dữ liệu lịch sử, hãy áp dụng cùng quy trình: thêm cột đích cho phép null, sao chép giá trị từ cột cũ sang cột mới, siết thành không cho phép null bằng `alterField()` nếu cần, rồi xóa cột cũ bằng `dropField()` (thao tác cập nhật toàn bảng không có mệnh đề `where` phải nối tường minh `.allowAllRows()` trên `query.updateTable()`). Với các phép gộp dữ liệu hoặc xóa cột không thể đảo ngược, hãy đặt `irreversible: true` và bỏ `down()`.
- **Sinh khóa chính phân tán**: Khi thao tác backfill cần Snowflake ID, lấy bộ sinh từ `container.resolve(idGeneratorToken)` (nhập từ `@nocobase/app-server/id-generator`).

### Chọn giữa `query` và `repository()`

| Khía cạnh | `query` (mặc định khuyến nghị) | `repository(name)` (dùng khi cần thiết) |
| --- | --- | --- |
| Độ ổn định dài hạn | Chỉ phụ thuộc quy tắc đặt tên của kết nối, không phụ thuộc định nghĩa Collection trong tương lai nên lộ trình nâng cấp bền vững | Phân giải trường và quan hệ từ định nghĩa Collection lúc chạy; thay đổi lược đồ sau này có thể lệch với giả định của migration cũ |
| Phù hợp nhất cho | Backfill dữ liệu lịch sử, chuyển đổi giá trị trạng thái, dọn dẹp hàng loạt và cập nhật liên bảng | Mã hóa/giải mã giá trị đa cơ sở dữ liệu (như `json`, `boolean` và ngày giờ) hoặc ghi quan hệ |
| Dùng trong `down()` | Được phép | **Không khuyến nghị** (lúc rollback, định nghĩa Collection hiện tại thường không còn khớp trạng thái lịch sử) |
| Sự kiện thay đổi dữ liệu | Không phát | **Cũng không phát** (các listener nghiệp vụ có thể chưa khởi chạy lúc migration; xem [Sự kiện thay đổi dữ liệu](events.md)) |

### DDL ngoài giao dịch và bỏ qua có điều kiện (`shouldRun`)

Một số cơ sở dữ liệu áp đặt giới hạn riêng đối với DDL bên trong giao dịch:

- **Câu lệnh PostgreSQL cấm chạy trong giao dịch**: Ví dụ `CREATE INDEX CONCURRENTLY` và `ALTER TYPE ... ADD VALUE` bắt buộc phải khai báo `transaction: false`.
- **Commit ngầm định trong MySQL và Oracle**: Cả hai hệ quản trị đều ngầm commit giao dịch đang mở trên hầu hết câu lệnh DDL; ngay cả khi bật giao dịch, các lệnh DDL trước đó vẫn không thể rollback nếu bước sau gặp lỗi.

Khi viết migration có `transaction: false` hoặc DDL nhiều bước, hãy kết hợp `IF NOT EXISTS` hoặc kiểm tra trạng thái bằng `builder.getCollection()` để việc chạy lại sau sự cố gián đoạn luôn an toàn:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

Nếu một migration chỉ nên chạy khi thỏa một điều kiện cụ thể, hãy khai báo `shouldRun(context)`:

- Chỉ được đánh giá cho các migration đang chờ chạy trước khi mở giao dịch `up`; hàm phải trả về giá trị `boolean` chặt chẽ và chỉ thực hiện kiểm tra chỉ đọc (không ghi bảng hay sửa lược đồ).
- Trả về `false` sẽ bỏ qua migration **mà không ghi vào bảng lịch sử và không tăng số `batch`**, nhờ đó nó sẽ được đánh giá lại ở lần chạy kế tiếp.
- `--dry-run` không thực thi `shouldRun()` (nên migration vẫn hiện trong danh sách chờ), và `rollback` cũng bỏ qua `shouldRun()`.

## Lệnh CLI và cấu hình

### Các lệnh CLI thường dùng

```bash
# 1. Kiểm tra cấu hình và xem trước tác vụ đang chờ trước khi phát hành (--dry-run hoàn toàn chỉ đọc: không khóa, không tạo bảng)
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. Áp dụng migration đang chờ và seed bắt buộc trên kết nối mặc định hoặc toàn bộ kết nối managed
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. Xác minh bộ nhớ đệm Collection sinh cục bộ khớp với cơ sở dữ liệu
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

Toàn bộ lệnh vận hành cơ sở dữ liệu (`--connection <name>` và `--all` loại trừ lẫn nhau):

| Lệnh | Mục đích | Cờ thường dùng |
| --- | --- | --- |
| `pnpm nocobase db apply` | Chạy lần lượt migration đang chờ và seed bắt buộc; kiểm tra trước các driver phụ thuộc cho các kết nối đã cấu hình | `--connection <name>`, `--all`, `--dry-run`, `--no-collections` |
| `pnpm nocobase db rollback` | Rollback toàn bộ migration thuộc **lô (`batch`) gần nhất**, thực thi `down()` theo thứ tự ngược lại (không có cờ `--steps`) | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db redo` | Rollback lô migration gần nhất, sau đó chạy lại các migration và seed đang chờ | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db repair` | Căn chỉnh lại checksum bị lệch trong lịch sử migration và seed theo tệp nguồn hiện tại **mà không chạy mã migration hay sửa lược đồ** | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db reset` | Xóa toàn bộ đối tượng lược đồ được quản lý (gồm cả bảng lịch sử) trên các kết nối `managed` đã chọn, rồi chạy lại toàn bộ migration và seed từ cơ sở dữ liệu trống | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db unlock` | Kiểm tra và giải phóng khóa migration cùng khóa seed; mặc định giải phóng khóa đã hết hạn, còn `--force` cưỡng chế giải phóng khóa đang hoạt động | `--connection <name>`, `--all`, `--force` |

> Trong terminal tương tác, `rollback`, `redo`, `repair` và `reset` sẽ hiển thị danh sách kết nối và migration bị ảnh hưởng rồi hỏi xác nhận; trong môi trường không tương tác như CI, bỏ qua `--force` sẽ bị từ chối ngay để tránh thay đổi ngoài ý muốn.

### Xử lý lệch checksum và ranh giới rollback

Khi tệp nguồn của một migration đã chạy bị chỉnh sửa, lần chạy migration tiếp theo sẽ báo lệch checksum. Hãy chọn đúng lệnh cho từng tình huống:

| Tình huống | Thao tác khuyến nghị | Tác động thực tế |
| --- | --- | --- |
| Chỉ thay đổi định dạng mã, chú thích hoặc import kiểu, **hoàn toàn không thay đổi ngữ nghĩa lược đồ hay dữ liệu** | `pnpm nocobase db repair` | Xem danh sách bằng `--dry-run` trước, sau đó căn chỉnh checksum lịch sử khớp với mã băm nguồn hiện tại mà không chạy `up()` hay `down()` |
| Đã sửa logic lô migration gần nhất trên một **nhánh phát triển chưa hợp nhất** và cần chạy lại | `pnpm nocobase db redo` | Rollback lô gần nhất trước, sau đó chạy lại migration và các seed đang chờ (seed đã ghi nhận không chạy lại) |
| Migration **đã hợp nhất vào nhánh chính hoặc đã chạy trên môi trường dùng chung hay production**, và cần thay đổi thêm | Thêm tệp migration mới + `pnpm nocobase db apply` | Giữ các migration lịch sử bất biến và tiến hóa theo chiều tiến bằng migration mới |

Lưu ý hai ranh giới khi dùng các lệnh rollback và reset:

- **`db rollback` hoàn tác trọn vẹn cả một lô**: Toàn bộ migration chạy trong cùng một lần `apply` (bao gồm cả migration của ứng dụng lẫn plugin trong lô đó) dùng chung một số `batch` và chạy `down()` cùng nhau theo thứ tự đảo ngược. Nếu bất kỳ migration nào trong lô bị thiếu tệp nguồn, đặt `irreversible: true` hoặc thiếu `down()`, toàn bộ quá trình rollback sẽ hủy trước khi chạy bất kỳ `down()` nào. Rollback không chạy lại seed.
- **`db reset` chỉ dành cho phát triển và kiểm thử**: Lệnh này xóa trực tiếp các đối tượng lược đồ được quản lý mà không gọi `down()`. Với `--all`, nếu một kết nối phía sau gặp lỗi, các kết nối đã reset trước đó sẽ không được hoàn tác.

### Cấu hình ứng dụng và thực hành phát hành dev/prod

Cấu hình migration theo từng kết nối dưới `database.connections.<name>.migrations` trong `config.yml` (hoặc `server/config/database.ts`):

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # Tắt tự chạy khi khởi động nếu bản phát hành production nhiều bản sao chạy db apply tường minh trong pipeline
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # Các kết nối managed không phải mặc định có autoRun mặc định là false; bật khi cần
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

Các tùy chọn cấu hình thường dùng:

| Tùy chọn | Mặc định | Mô tả |
| --- | --- | --- |
| `autoRun` | `true` cho kết nối mặc định, `false` cho các kết nối khác | Có tự động chạy migration cho kết nối này lúc khởi động hay không |
| `directory` | `database/<connection>/migrations` | Đường dẫn thư mục migration tùy chỉnh (tính từ thư mục gốc ứng dụng); loại trừ lẫn nhau với `sources` |
| `sources` | Không thiết lập | Khai báo tường minh nhiều nguồn migration; loại trừ lẫn nhau với `directory` |
| `onChecksumMismatch` | `'warn'` | Chính sách khi checksum nguồn của một migration đã chạy bị thay đổi (`'warn'` hoặc `'error'`) |
| `onMissingSource` | `'warn'` | Chính sách khi một migration đã chạy của gói đang tham gia bị thiếu tệp nguồn (`'warn'` hoặc `'error'`) |
| `tableName` | `'__nocobase_migrations'` | Tên bảng lịch sử migration tùy chỉnh |
| `lockTableName` | `'__nocobase_migration_lock'` | Tên bảng khóa đồng thời migration tùy chỉnh |
| `packageName` | Trường `name` trong `package.json` của ứng dụng | Tên gói nguồn được ghi trong bảng lịch sử |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Các phần mở rộng tệp được phép nạp |

Hành vi lúc khởi động và thực hành phát hành:

- **Thứ tự thực thi và gộp plugin**: Khi khởi động, kết nối mặc định chạy trước, tiếp đến các kết nối `managed` còn lại theo thứ tự bảng chữ cái của tên kết nối. Trong mỗi kết nối, mọi migration đang chờ đều chạy trước seed đang chờ, và các migration do ứng dụng cùng plugin đóng góp được tự động gộp lại.
- **Chế độ phát triển và bộ nhớ đệm `collections/`**: Giữ `autoRun: true` trên kết nối mặc định sẽ chạy trơn tru ở môi trường cục bộ. Sau khi `pnpm dev` hoặc các lệnh `db apply`, `rollback`, `redo` hay `reset` chạy trong thư mục mã nguồn làm thay đổi lược đồ, NocoBase tự động làm mới `database/<connection>/collections/` (truyền `--no-collections` để bỏ qua).
- **Phát hành production**: Với mô hình triển khai nhiều bản sao hoặc môi trường production có kiểm soát thay đổi, hãy đặt `autoRun` thành `false` và chạy tường minh `pnpm nocobase db apply --dry-run` cùng `pnpm nocobase db apply` trong một bước pipeline trước khi triển khai. Thư mục triển khai đã build (`dist/`) không bao giờ ghi tệp bộ nhớ đệm `collections/`.

## Cơ chế thực thi nội bộ và an toàn đồng thời

### Bảng lịch sử và giao dịch riêng cho từng migration

- **Bảng lịch sử**: Sau khi mỗi migration hoàn tất, engine chèn một dòng vào bảng lịch sử mặc định `__nocobase_migrations` trong cùng giao dịch, ghi lại tên gói nguồn, tên migration, số `batch`, checksum SHA-256 dài 64 ký tự và thời lượng thực thi. `batch` tăng thêm 1 mỗi khi có ít nhất một migration mới được chạy.
- **Giao dịch cô lập theo từng migration**: Khi `transaction` là `'auto'` (mặc định) hoặc `true`, mỗi migration chạy trong giao dịch riêng biệt để DDL và dòng lịch sử cùng commit hoặc cùng rollback. Nếu migration thứ hai trong lô bị lỗi, các thay đổi và lịch sử đã commit của migration thứ nhất vẫn nguyên vẹn, engine tự động vô hiệu hóa bộ nhớ đệm lược đồ, và lần chạy lại sau khi sửa lỗi sẽ tiếp tục từ migration thứ hai. Với `transaction: false`, các câu lệnh đã chạy trước điểm lỗi sẽ không tự động rollback.

### Checksum, tệp build và cơ chế chặn hạ cấp

Ở chế độ mã nguồn (`.ts`), SHA-256 được tính trực tiếp từ nội dung tệp migration. Các gói plugin đã build và xuất bản sẽ phát sinh `.manifest.json` trong thư mục đầu ra build để xác minh toàn vẹn sản phẩm biên dịch trước khi nạp, đồng thời đối chiếu mã băm nguồn gốc với bảng lịch sử, giữ cho checksum đồng nhất giữa bản phát triển và bản build production.

| Tình huống ngoại lệ | `'warn'` (mặc định) | `'error'` | Chặn cứng không thể bỏ qua |
| --- | --- | --- | --- |
| Lệch checksum tệp nguồn (`onChecksumMismatch`) | Ghi log cảnh báo và tiếp tục | Ném lỗi và dừng, yêu cầu kiểm tra và chạy `db repair` | Dưới `'error'`, `rollback` chỉ chặn khi lệch checksum nằm trong chính lô cần rollback |
| Thiếu tệp nguồn của migration đã chạy (`onMissingSource`) | Giữ nguyên lịch sử, ghi log cảnh báo và tiếp tục | Ném lỗi và dừng | 1. Nếu tiền tố dấu thời gian của một bản ghi lịch sử **mới hơn tệp nguồn mới nhất hiện tại của gói**, hệ thống luôn ném lỗi `The database is newer than the code` để chặn hạ cấp. 2. `rollback` luôn ném lỗi nếu thiếu bất kỳ tệp nguồn nào thuộc lô đích |

### Khóa đồng thời và xử lý sự cố

Khi nhiều bản sao khởi động cùng lúc hoặc các pipeline phát hành chồng chéo nhau, engine dùng bảng khóa mặc định `__nocobase_migration_lock` để bảo đảm mỗi kết nối chỉ chạy duy nhất một tiến trình migration tại một thời điểm: thao tác xin khóa chờ tối đa 30 giây theo mặc định và định kỳ làm mới nhịp tim (heartbeat) trong khi giữ khóa; nếu tiến trình trước bị chấm dứt đột ngột và nhịp tim hết hạn (khoảng 30 giây), lần chạy tiếp theo sẽ tự động tiếp quản khóa cũ.

Để kiểm tra trạng thái khóa hoặc dọn khóa sót thủ công:

```bash
# Kiểm tra trạng thái khóa hiện tại; tự động giải phóng khóa hết hạn hoặc báo tiến trình đang giữ khóa
pnpm nocobase db unlock --connection main

# Chỉ dùng --force sau khi đã chắc chắn tiến trình migration ban đầu hoàn toàn kết thúc
pnpm nocobase db unlock --connection main --force
```

> Không bao giờ chạy `db unlock --force` khi một tiến trình migration khác vẫn đang chạy, nếu không hai tiến trình có thể đồng thời sửa đổi cùng một cơ sở dữ liệu.

Để điều khiển migration bằng mã trong script tùy chỉnh hoặc kiểm thử, dùng `database.createMigrator(options)` (hoặc `createMigrator()`) để gọi `latest()`, `upTo()`, `rollback()`, `repair()`, `history()`, `lock()` và `unlock()`, hoặc gọi `validateMigrations()` để kiểm tra tĩnh các tệp migration mà không cần kết nối cơ sở dữ liệu.

## Kiểm thử migration

### Kiểm thử vòng khép kín up/down với `describeMigration()`

`describeMigration(name, options)` từ `@nocobase/app-testing/server` tự động thực hiện quy trình xác minh khép kín 5 bước trên một cơ sở dữ liệu kiểm thử cô lập:

1. Chạy toàn bộ các migration tiền đề đứng trước `name`.
2. Chụp ảnh lược đồ logic của tất cả các bảng vật lý hiện có và chạy `before()` để chèn dữ liệu kiểm thử ban đầu.
3. Chạy migration đích `name`, xác minh siêu dữ liệu khớp với bảng vật lý và chạy các khẳng định trong `up()`.
4. Tự động rollback migration, khẳng định ảnh lược đồ vật lý khớp tuyệt đối với bước 2 và chạy các khẳng định trong `down()`.
5. Chạy lại migration đích một lần nữa và chạy lại khẳng định `up()` để xác nhận độ ổn định khi phát lại.

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

Với các migration khai báo `irreversible: true`, truyền `reversible: false` để bỏ qua bước rollback và chạy lại. Để kích hoạt thủ công cùng quy trình xác minh khép kín bên trong một test case tùy chỉnh, gọi `await verifyMigration(name, options)`.

### Kịch bản phức tạp và kiểm chứng đa cơ sở dữ liệu

- Để kiểm thử rollback nhiều lô, sửa checksum hoặc tranh chấp khóa, hãy kết hợp `createDatabaseTest()` và `expectCollection()` từ `@nocobase/app-testing/server` với `validateMigrations()` và `database.createMigrator()` từ `@nocobase/db`.
- `expectCollection(name)` kiểm chứng cấu trúc bảng vật lý thông qua mô hình logic, che đi sự khác biệt về kiểu chữ hoa thường và quy tắc đặt tên giữa các cơ sở dữ liệu, đồng thời hỗ trợ `toExist()`, `toHaveField()`, `toHaveIndex()`, `toHaveForeignKey()` và các khẳng định phủ định `.not`.
- Kiểm thử migration mặc định chạy trên SQLite mà không cần dịch vụ bên ngoài; đổi biến môi trường để chạy chính xác cùng bộ kiểm thử đó trên PostgreSQL, MySQL hoặc các cơ sở dữ liệu đích khác:

```bash
# Chạy với SQLite mặc định
pnpm test tests/database/migrations.test.ts

# Chuyển sang cơ sở dữ liệu đích
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

Để biết thêm các test fixture và chế độ cô lập, xem [Kiểm thử](../testing.md).

## Tài liệu liên quan

- Định nghĩa collection logic, kiểu trường, chỉ mục và quan hệ: [Collection và trường dữ liệu](collections.md)
- Khởi tạo dữ liệu nền bắt buộc và dữ liệu mẫu tùy chọn theo kiểu bất biến: [Seed và dữ liệu mẫu](seeds.md)
- Ranh giới giao dịch, ràng buộc duy nhất và khóa đồng thời: [Giao dịch](transactions.md)
- Môi trường kiểm thử cơ sở dữ liệu cô lập và kiểm thử đa dialect: [Kiểm thử](../testing.md)
