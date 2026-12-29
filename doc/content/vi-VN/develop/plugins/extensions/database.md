---
title: Mở rộng cơ sở dữ liệu
metaDescription: "Khai báo migration và seed cho kết nối mặc định và kết nối đặt tên trong plugin NocoBase 3 thông qua defineServerPlugin, bao gồm thứ tự tên toàn cục, tính bất biến, kiểm thử describeMigration, mở Repository qua HTTP và đóng gói nocobase-db-manifests."
---

Plugin đóng góp các migration và seed cơ sở dữ liệu thông qua `defineServerPlugin({ baseDir, database })`, và ứng dụng chủ sẽ áp dụng chúng khi khởi động hoặc thông qua lệnh `pnpm nocobase db apply`. Các API cốt lõi về mô hình hóa dữ liệu, truy vấn, migration và seed được trình bày trong [Collection và trường dữ liệu](../../app/database/collections.md), [Migration cơ sở dữ liệu](../../app/database/migrations.md), [Seed và dữ liệu mẫu](../../app/database/seeds.md) và [Repository](../../app/database/repositories.md); hướng dẫn này tập trung vào **cách khai báo đặc thù cho plugin, nhắm tới nhiều kết nối, checksum manifest và ranh giới nâng cấp/gỡ bỏ**.

## Khai báo tài nguyên cơ sở dữ liệu qua `defineServerPlugin`

### Kết nối mặc định và các kết nối đặt tên `connections`

Khởi tạo khung với `--with database` sẽ tạo `database/migrations/`, `database/seeds/` (các bản nháp `.ts.example` chưa kích hoạt cho đến khi đổi thành `.ts`) cùng script build manifest. Thư mục trong plugin bỏ qua thư mục con `main/` của ứng dụng và khai báo đường dẫn trong `server/plugin.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-notice-data',
  baseDir: path.resolve(import.meta.dirname, '..'),
  database: {
    // Migration / seed ở cấp cao nhất nhắm tới kết nối mặc định của ứng dụng (database.default, không mặc định phải tên là "main")
    migrations: './database/migrations',
    seeds: './database/seeds',
    // Nhắm tới các kết nối có tên của ứng dụng khi plugin tham gia vào kết nối phụ:
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- `migrations` và `seeds` ở cấp cao nhất luôn nhắm tới `database.default`; bỏ qua `seeds` nếu không cần bản ghi khởi tạo.
- Dùng `database.connections` để nhắm tới các kết nối có tên của ứng dụng (mục rỗng mặc định tương ứng `database/<connection>/{migrations,seeds}` tính tương đối từ `baseDir`).

### Phân giải `baseDir` giữa mã nguồn và mã biên dịch

`baseDir` phải là đường dẫn tuyệt đối, và đường dẫn tài nguyên phải bắt đầu bằng `./` không có đoạn leo lên thư mục cha:
- Khi chạy từ mã nguồn (`server/plugin.ts`), `baseDir` phân giải tới thư mục gốc plugin (`database/migrations/`, `database/seeds/`).
- Khi chạy từ mã biên dịch (`dist/server/plugin.js`), `baseDir` phân giải tới `dist/` (`dist/database/migrations/`, `dist/database/seeds/`), và **không có cơ chế dự phòng** quay ngược giữa mã nguồn và bản biên dịch.

Sự tồn tại của thư mục, khai báo trong plugin, đăng ký tại ứng dụng (`server/plugins.ts`) và thực thi tác vụ (`db apply`) là các bước tách biệt; khai báo tài nguyên cơ sở dữ liệu không bao giờ tự động mở CRUD route hay menu.

## Viết migration bất biến và seed tất định

### Thứ tự liên plugin và tính bất biến

```ts
// database/migrations/202611040020_notice_data_create_categories.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611040020_notice_data_create_categories',
  async up({ builder }) {
    await builder.createCollection('noticeCategories', (c) => {
      c.string('code', { length: 32 }).primary().notNull();
      c.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('noticeCategories');
  },
});

export default migration;
```

Tuân thủ ba quy tắc nghiêm ngặt cho migration của plugin:

- **Tên duy nhất toàn cục và sắp xếp toàn cục**: các tác vụ từ ứng dụng và mọi plugin trên cùng một kết nối được gộp chung và **sắp xếp toàn cục theo `name`** (`packageName` chỉ lưu nguồn gốc và không ảnh hưởng tới thứ tự hay danh tính). Đặt tên tệp khớp hoàn toàn với `name` được export, có tiền tố dấu thời gian và định danh plugin.
- **Migration đã merge hoặc phát hành là bất biến**: checksum băm trực tiếp văn bản mã nguồn (SHA-256). Một khi đã merge hoặc đưa vào bất kỳ bản phát hành nào (kể cả beta), tuyệt đối không sửa tại chỗ — ngay cả định dạng lại mã hay sửa chú thích cũng làm đổi checksum. Hãy luôn tạo một migration mới hơn thay thế.
- **Giữ migration khép kín**: không bao giờ import các định nghĩa lược đồ đang thay đổi trực tiếp vào migration lịch sử; hãy dùng `CollectionBuilder` hoặc bọc câu lệnh DDL gốc trong `connection.notifySchemaChange()`.

### Seed bắt buộc so với dữ liệu mẫu tùy chọn (`sample` / `sampleDataToken`)

- **Seed bắt buộc**: chỉ chứa các bản ghi khởi tạo ổn định mà plugin cần để vận hành, dùng ID cố định và logic chạy lại lũy đẳng (idempotent) không bao giờ ghi đè các chỉnh sửa của quản trị viên. Không bao giờ tạo lược đồ hay seed lặp lại bên trong các hook khởi động của `ServiceProvider`.
- **Dữ liệu mẫu tùy chọn**: đặt dữ liệu minh họa trong các seed `sample: true` riêng biệt, được kiểm soát bởi thiết lập lần khởi chạy đầu tiên và `app.sampleData`. Khi việc sinh dữ liệu mẫu cần gọi service của plugin khác, hãy đăng ký bộ sinh có gắn namespace plugin lên `sampleDataToken` trong `ServiceProvider.boot()`.

## Truy vấn trong mã server và mở Repository qua HTTP

- **Truy vấn phía server**: phân giải `databaseManagerToken` (`@nocobase/db`) và dùng `database.repository<T>(collection, connection?)` để tận dụng siêu dữ liệu collection logic cùng xử lý tiền tố bảng (`database.query()` bỏ qua siêu dữ liệu collection).
- **Mở qua HTTP (`defineRepositoryApiRoutes`)**: mở danh sách hành động được cho phép tại `POST /api/{name}/{action}` với hai ranh giới trọng yếu:
  - Tên mở ra (`name`) phải là đoạn tên collection dạng camelCase (`/^[a-z][a-zA-Z0-9]*$/`), **tuyệt đối không** phải namespace của plugin.
  - `defineRepositoryApiRoutes()` **không tự cài xác thực hay phân quyền**: hãy gắn tường minh `authenticationToken` và các chính sách do server sở hữu (`buildRepositoryPolicy()` hoặc `authz.database.authorizeRepository`); các nhánh chính sách bị bỏ trống mặc định từ chối truy cập, và luôn giới hạn `findMany.maxLimit`.

## Kiểm thử cài đặt, nâng cấp và đóng gói manifest

### Kiểm thử với `describeMigration` và `createDatabaseTest`

Kiểm thử migration với cơ sở dữ liệu thật dưới `tests/database/` bằng `@nocobase/app-testing/server`:

```ts
import { fileURLToPath } from 'node:url';
import { describeMigration } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

describeMigration('202611040020_notice_data_create_categories', {
  sources: [
    {
      packageName: metadata.name,
      directory: fileURLToPath(
        new URL('../../database/migrations/', import.meta.url),
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').toHaveField('code', {
      type: 'string',
      nullable: false,
      length: 32,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').not.toExist();
  },
});
```

`describeMigration()` áp dụng các migration tiền đề, chạy `up()`, kiểm tra tính nhất quán giữa lược đồ vật lý và lược đồ logic, hoàn tác `down()` rồi áp dụng lại. Hãy đưa thư mục migration của các plugin tiền đề vào `sources` khi tham chiếu collection của chúng. Dùng `createDatabaseTest()` từ cùng điểm vào để viết kiểm thử tích hợp cho seed, repository và HTTP.

### `nocobase-db-manifests`, đóng gói và ranh giới gỡ cài đặt

- **Giữ `nocobase-db-manifests` trong quy trình build plugin**: sau khi TypeScript biên dịch, `nocobase-db-manifests` đánh dấu từng tác vụ đã biên dịch và xuất tệp `.manifest.json` (`sourceChecksum` và `artifactChecksum`) để tác vụ ở mã nguồn và bản biên dịch dùng chung một danh tính. Không bao giờ sửa tay manifest; manifest bị thiếu hoặc lệch sẽ làm lỗi khi nạp mà không quay về mã nguồn.
- **Ranh giới tarball**: đóng gói `dist/database/` kèm các tệp `.manifest.json` và giữ thư mục mã nguồn `database/` thô ngoài tarball phát hành để nó không che khuất đầu ra biên dịch.
- **Gỡ cài đặt không bao giờ xóa bảng**: `plugin unregister` và `remove` bảo toàn lược đồ và dữ liệu; `db rollback` hoàn tác các đợt migration trên toàn ứng dụng qua nhiều plugin chứ không phải lệnh gỡ cài đặt plugin.

## Tài liệu liên quan

- Hướng dẫn cơ sở dữ liệu cốt lõi: [Collection và trường dữ liệu](../../app/database/collections.md), [Migration cơ sở dữ liệu](../../app/database/migrations.md), [Seed và dữ liệu mẫu](../../app/database/seeds.md), [Đọc và ghi dữ liệu với Repository](../../app/database/repositories.md)
- Điểm vào plugin server và phân quyền route: [Mở rộng Server](server.md)
- Cấu trúc, kiểm thử và phát hành: [Cấu trúc plugin](../start/plugin-structure.md), [Kiểm thử](../delivery/testing.md), [Build và phát hành](../delivery/build-and-publish.md)
