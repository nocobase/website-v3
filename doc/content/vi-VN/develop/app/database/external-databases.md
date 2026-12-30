---
title: Kết nối cơ sở dữ liệu ngoài
metaDescription: "Cấu hình nhiều kết nối cơ sở dữ liệu và kết nối tới cơ sở dữ liệu ngoài hiện có trong NocoBase 3: so sánh hai chế độ managed và external, thêm kết nối có tên qua config.yml và connectionEnvironment(), viết siêu dữ liệu và ánh xạ đặt tên cho cơ sở dữ liệu ngoài, và chọn kết nối tường minh trong dịch vụ và route HTTP."
---

Một ứng dụng NocoBase 3 có thể kết nối đồng thời tới nhiều cơ sở dữ liệu: bạn có thể gắn thêm các cơ sở dữ liệu được quản lý mà lược đồ thuộc quyền sở hữu của ứng dụng (`managed`), hoặc kết nối tới các cơ sở dữ liệu sẵn có mà lược đồ do hệ thống bên ngoài như CRM hay ERP duy trì (`external`). Tên kết nối ánh xạ trực tiếp tới thư mục `database/<connection>/` chỉ nhằm tổ chức các tác vụ cơ sở dữ liệu và Collection; đây không phải tên phân hệ nghiệp vụ hay quy tắc cô lập khách thuê.

## Hai chế độ kết nối: `managed` và `external`

Mỗi kết nối khai báo quyền sở hữu lược đồ thông qua `schemaManagement`:

| Chế độ | Quyền sở hữu lược đồ | Hành vi khi chạy và qua CLI |
| --- | --- | --- |
| `managed` (mặc định) | Thuộc ứng dụng này | Duy trì migration và seed trong `database/<connection>/migrations/` và `seeds/`. Mỗi cơ sở dữ liệu hoặc schema vật lý chỉ được phép có duy nhất một kết nối `managed` trỏ tới; đích trùng lặp sẽ bị từ chối |
| `external` | Thuộc hệ thống bên ngoài | Framework đọc cấu trúc bảng vật lý sẵn có và phủ lớp siêu dữ liệu viết tay từ `database/<connection>/metadata/`. Quá trình khởi động và `db apply --all` tự động bỏ qua kết nối này; cố tình chạy migration, seed hay DDL của Builder sẽ ném lỗi |

> [!IMPORTANT] `external` không phải là công tắc phân quyền chỉ đọc
> `schemaManagement: 'external'` chỉ ngăn ứng dụng thay đổi cấu trúc bảng vật lý (DDL), chứ không chặn ghi dữ liệu. Để áp đặt quyền chỉ đọc đối với cơ sở dữ liệu ngoài, hãy siết chặt đồng thời quyền của tài khoản cơ sở dữ liệu (chỉ cấp `SELECT`) cùng chính sách phân quyền và các thao tác API được mở ra của ứng dụng.

## Thêm kết nối có tên

Tên kết nối chỉ được chứa chữ cái, chữ số, dấu gạch dưới hoặc dấu gạch nối (ví dụ `analytics` hoặc `externalCrm`).

### 1. Khai báo kết nối trong `config.yml`

Khai báo thêm các kết nối ngay dưới `database.connections` trong `config.yml` (driver cơ sở dữ liệu tương ứng phải được cài sẵn trong `dependencies` production của ứng dụng; xem [Kết nối cơ sở dữ liệu và dialect](connections-and-dialects.md)):

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # Tình huống A: Cơ sở dữ liệu bổ sung do ứng dụng này quản lý (ví dụ: analytics)
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # Mật khẩu được truyền vào qua biến môi trường DB_ANALYTICS_PASSWORD
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # Tình huống B: Cơ sở dữ liệu hiện có với lược đồ do hệ thống ngoài duy trì
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # Mật khẩu được truyền vào qua biến môi trường DB_EXTERNAL_CRM_PASSWORD
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. Gắn biến môi trường riêng trong `server/config/database.ts` (khi cần)

`connectionEnvironment('main')` mặc định chỉ gắn các biến môi trường `DB_*` cho kết nối `main`. Nếu bạn cần tiền tố biến môi trường riêng cho các kết nối bổ sung (như `DB_ANALYTICS_*` hay `DB_EXTERNAL_CRM_*`) hoặc giá trị mặc định theo mã nguồn, hãy chỉnh sửa `server/config/database.ts`:

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

Hãy ghi nhớ ba nguyên tắc cốt lõi khi cấu hình nhiều kết nối:

- **Không đổi `database.default` chỉ để truy vấn cơ sở dữ liệu khác**: Migration của plugin, bảng tích hợp sẵn và các lệnh đọc ghi mặc định không chỉ định tên kết nối đều đi theo `database.default`.
- **Hai kết nối `managed` không bao giờ được trỏ cùng một cơ sở dữ liệu hay schema vật lý**: Bí danh hostname, symlink hoặc đổi tên bảng lịch sử migration đều không cô lập được quyền sở hữu Collection. Kết nối `external` không chịu kiểm tra này.
- **Kiểm tra cấu hình sau khi chỉnh sửa**: Chạy `pnpm nocobase config check` để xác minh gói driver phụ thuộc và khả năng kết nối của tất cả các kết nối mới thêm.

## Tình huống 1: Kết nối cơ sở dữ liệu ngoài hiện có (`external`)

Giả sử cơ sở dữ liệu CRM bên ngoài đã có sẵn hai bảng vật lý:

- `crm_customers`: `id`, `display_name`, `email`
- `crm_orders`: `id`, `order_no`, `customer_id` (tham chiếu tới `crm_customers.id`)

Hoàn thành việc tích hợp theo ba bước sau:

### Bước 1: Cấu hình ánh xạ đặt tên (`naming`)

Cấu hình `naming: { underscored: true, tablePrefix: 'crm_' }` trên `externalCrm` sẽ tự động ánh xạ bảng vật lý `crm_orders` thành Collection logic `orders` và cột vật lý `customer_id` thành trường logic `customerId`. Các tệp siêu dữ liệu và truy vấn Repository về sau đều thống nhất sử dụng những tên logic này.

### Bước 2: Viết siêu dữ liệu thủ công (`metadata/`)

Khi chạy, ứng dụng mặc định đọc `database/<connection>/metadata/<logical-collection>.json` để bổ sung tiêu đề, mô tả và quan hệ logic mà cơ sở dữ liệu vật lý không có (bạn có thể tùy biến đường dẫn bằng `metadataStore` ở cấp kết nối, miễn là không trỏ vào thư mục `collections/` được sinh tự động). Tệp siêu dữ liệu **chỉ mô tả cấu trúc sẵn có và không bao giờ tạo bảng, cột hay khóa ngoại**; hãy commit các tệp này vào Git.

Tạo tệp `database/externalCrm/metadata/customers.json`:

```json
{
  "version": 1,
  "name": "customers",
  "title": "Khách hàng CRM",
  "fields": {
    "displayName": { "title": "Tên khách hàng" },
    "email": { "title": "Địa chỉ email" }
  }
}
```

Tạo tệp `database/externalCrm/metadata/orders.json` (`foreignKey` và `targetKey` sử dụng tên trường logic sau ánh xạ):

```json
{
  "version": 1,
  "name": "orders",
  "title": "Đơn hàng CRM",
  "fields": {
    "orderNo": { "title": "Mã đơn hàng" }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Khách hàng"
    }
  }
}
```

### Bước 3: Sinh chế độ xem Collection và làm mới sau khi lược đồ ngoài thay đổi

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

Lệnh này hợp nhất cấu trúc vật lý của cơ sở dữ liệu ngoài với siêu dữ liệu viết tay của bạn và ghi kết quả vào `database/externalCrm/collections/` (không chỉnh sửa thủ công các tệp được sinh trong `collections/`).

> [!TIP] Cách đồng bộ sau khi hệ thống bên ngoài thay đổi bảng
> Khi hệ thống ngoài thêm hoặc xóa bảng hay cột, hãy cập nhật `database/externalCrm/metadata/*.json` nếu cần, chạy lại `pnpm nocobase collections generate --connection externalCrm` và khởi động lại ứng dụng đang chạy để làm mới bộ nhớ đệm trong bộ nhớ. Cột bị thiếu phải do đơn vị vận hành hệ thống ngoài xử lý; không thêm migration của ứng dụng vào kết nối `external`.

## Tình huống 2: Quản lý thêm một cơ sở dữ liệu ứng dụng (`managed`)

Với các cơ sở dữ liệu bổ sung do chính ứng dụng quản lý (như `analytics`), hãy tạo một thư mục riêng khớp với tên kết nối:

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

Tên thư mục phải khớp với tên kết nối đã cấu hình; kết nối nào không có tác vụ thì không cần tạo thư mục rỗng. Migration và seed sử dụng cú pháp hoàn toàn giống với cơ sở dữ liệu chính (xem [Migration cơ sở dữ liệu](migrations.md) và [Seed và dữ liệu mẫu](seeds.md)); khi chạy lệnh CLI, chỉ định kết nối đích bằng `--connection`:

```bash
# Xem trước và áp dụng migration cùng seed chỉ riêng cho analytics (không ảnh hưởng main)
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# Kiểm tra chế độ xem Collection được sinh ra cho kết nối này
pnpm nocobase collections generate --connection analytics --check

# Áp dụng lần lượt toàn bộ kết nối managed (kết nối mặc định trước, rồi tăng dần theo tên; tự động bỏ qua kết nối external và dừng ngay khi gặp lỗi đầu tiên)
pnpm nocobase db apply --all
```

Lúc ứng dụng khởi động, kết nối mặc định (`main`) tự động chạy migration và seed theo mặc định, trong khi các kết nối khác mặc định `autoRun: false`. Chạy `db apply` thủ công sẽ bỏ qua thiết lập `autoRun`.

## Chọn kết nối tường minh trong mã nghiệp vụ và API

### Truy vấn trong mã phía máy chủ

Phân giải `databaseManagerToken` từ container ứng dụng, chọn kết nối tường minh qua `db.connection('<connection>')` (hoặc cách viết gọn `db.repository('orders', 'externalCrm')`), và gắn chính sách phân quyền `RepositoryPolicy` của yêu cầu:

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **Luôn truyền tường minh tên kết nối**: Bỏ qua tham số này sẽ rơi về `database.default`, rất dễ truy vấn nhầm cơ sở dữ liệu khi hai cơ sở dữ liệu có bảng trùng tên. Không bao giờ khởi tạo tạm một `DatabaseManager` hay connection pool bên trong hàm xử lý yêu cầu.
- **Kiểm tra phân quyền quan hệ**: `include('customer', ...)` không tự động cấp quyền đọc trên Collection đích; đối tượng `policy` truyền vào phải cấp quyền cho cả các trường đơn hàng lẫn các trường khách hàng được include (xem [Đọc và ghi dữ liệu với Repository](repositories.md)).

### Mở kết nối ngoài một cách tường minh qua HTTP API

Việc thêm kết nối hoặc tệp siêu dữ liệu không bao giờ tự động mở endpoint HTTP. Để mở các endpoint truy vấn chuẩn, dùng `defineRepositoryApiRoutes()` để khai báo tường minh `connection`, các thao tác được phép và chính sách chỉ đọc (lưu ý rằng helper này không đi kèm middleware xác thực; hãy kết hợp với lớp xác thực và phân quyền trước khi đưa lên production; xem [Routes](../server/routes.md) để nắm cách dùng đầy đủ):

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## Ranh giới giữa nhiều kết nối

- **Giao dịch không trải dài qua nhiều kết nối**: Một giao dịch chỉ bao trùm duy nhất kết nối của chính nó (ví dụ `db.connection('analytics').transaction(...)`). Ghi vào `analytics` bên trong giao dịch của `main` không có tính nguyên tử liên cơ sở dữ liệu; hãy dùng cơ chế bù trừ tường minh hoặc đồng bộ bất đồng bộ thay thế (xem [Giao dịch](transactions.md)).
- **Không hỗ trợ truy vấn quan hệ xuyên kết nối**: Không cấu hình các Collection thuộc các kết nối khác nhau thành quan hệ để gọi `include()` trực tiếp. Hãy truy vấn riêng từng kết nối ở tầng dịch vụ rồi ghép kết quả lại.
- **Luôn gắn phân quyền nghiệp vụ nhất quán**: Dù kết nối là `managed` hay `external`, hãy luôn thực thi chính sách xác thực và phân quyền của ứng dụng khi mở ra cho client hoặc bên gọi bên ngoài.

## Tài liệu liên quan

- Driver cơ sở dữ liệu chính, tham số kết nối và giới hạn phiên bản: [Kết nối cơ sở dữ liệu và dialect](connections-and-dialects.md)
- Định nghĩa lược đồ, migration và dữ liệu khởi tạo: [Collection và trường dữ liệu](collections.md), [Migration cơ sở dữ liệu](migrations.md), [Seed và dữ liệu mẫu](seeds.md)
- Đọc ghi Repository, chính sách phân quyền và giao dịch: [Đọc và ghi dữ liệu với Repository](repositories.md), [Giao dịch](transactions.md)
- Mở API dữ liệu và cấu hình máy chủ: [Định tuyến](../server/routes.md), [Máy chủ › Cấu hình](../server/configuration.md)
