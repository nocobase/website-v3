---
title: Seed và dữ liệu mẫu
metaDescription: "Viết seed nền tảng bắt buộc, seed dữ liệu mẫu cấp cơ sở dữ liệu và dữ liệu mẫu cấp ứng dụng với sampleDataToken trong NocoBase 3, cấu hình tự động thực thi, chạy db apply và db sample, và viết kiểm thử tính idempotent."
---

Dữ liệu khởi tạo dùng để điền sẵn các từ điển mặc định, vai trò tích hợp và cấu hình hệ thống cho ứng dụng mới cài đặt, hoặc nạp bản ghi mẫu theo nhu cầu ở môi trường phát triển và trình diễn. Dữ liệu khởi tạo không đảm nhận việc tạo bảng, sửa bảng hay tiến hóa lược đồ khi nâng cấp; những việc đó thuộc về [Migration cơ sở dữ liệu](migrations.md).

## Chọn giữa seed nền tảng và dữ liệu mẫu

NocoBase 3 cung cấp ba cơ chế khởi tạo dữ liệu tùy theo mục đích dữ liệu và việc có cần dịch vụ nghiệp vụ hay không:

| Cơ chế | Nơi khai báo | Thời điểm thực thi | Trường hợp sử dụng phù hợp |
| --- | --- | --- | --- |
| **Seed nền tảng bắt buộc** | `database/<conn>/seeds/`, `defineSeed({ name, run })` | Tự động chạy cùng `db apply` hoặc lúc ứng dụng khởi động trên cả môi trường production và phát triển | Bản ghi mặc định thiết yếu để hệ thống vận hành bình thường, như từ điển trạng thái, bộ quyền tích hợp và thiết lập mặc định cấp hệ thống |
| **Seed dữ liệu mẫu cấp cơ sở dữ liệu** | `database/<conn>/seeds/`, `defineSeed({ name, sample: true, run })` | Mặc định bị bỏ qua; chỉ chạy khi bật `app.sampleData` hoặc khi chạy `pnpm nocobase db sample` | Bản ghi demo thuần tầng dữ liệu (khách hàng, đơn hàng, dòng chi tiết giả lập) không phụ thuộc vào dịch vụ nghiệp vụ |
| **Dữ liệu mẫu cấp ứng dụng** | Đăng ký qua `sampleDataToken` trong `register()` hoặc `boot()` của một Provider | Chạy sau khi tất cả Provider đã sẵn sàng; cũng được kích hoạt bởi `app.sampleData` hoặc `pnpm nocobase db sample` | Dữ liệu demo cần gọi các dịch vụ nghiệp vụ như quản lý người dùng, xác thực, phê duyệt hoặc tệp tin |

> **Không viết dữ liệu demo phụ thuộc vào dịch vụ nghiệp vụ bên trong `defineSeed()`**
>
> `defineSeed()` chạy ở giai đoạn khởi động sớm của tầng cơ sở dữ liệu khi các Provider nghiệp vụ tầng trên chưa sẵn sàng, và `SeedContext.container` chỉ mở đúng hai token hạ tầng (`idGeneratorToken` và `secretsServiceToken`); việc phân giải bất kỳ dịch vụ nghiệp vụ nào sẽ ném lỗi ngay lập tức. Hãy luôn đăng ký tài khoản demo có băm mật khẩu, gán phạm vi vai trò hoặc dữ liệu cần điều phối nghiệp vụ thông qua `sampleDataToken`, và tuyệt đối không tự ghép dữ liệu vào các bảng xác thực nội bộ trong `defineSeed()` để đi vòng qua dịch vụ.

## Viết dữ liệu khởi tạo nền tảng (`defineSeed`)

### Cấu trúc thư mục và các quy ước cốt lõi

Đặt các tệp seed cơ sở dữ liệu trong thư mục `database/<connection>/seeds/` tương ứng với kết nối `managed`, trong đó `main` là kết nối mặc định:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

Ghi nhớ bốn quy ước cốt lõi trước khi viết seed:

- **Export mặc định và khớp tên chính xác**: Mọi tệp phải dùng `export default defineSeed({ ... })`, `name` phải khớp chính xác tên tệp bỏ phần mở rộng, và giá trị `name` trên toàn ứng dụng cùng mọi plugin trên cùng một kết nối phải duy nhất toàn cục. Không đặt tệp tiện ích hỗ trợ trực tiếp ở cấp gốc của `seeds/`.
- **Migration chạy trước, sau đó sắp xếp theo tên**: Trong cùng một kết nối, toàn bộ migration đang chờ luôn chạy trước; các seed do ứng dụng và plugin đóng góp sau đó được gộp lại và chạy theo thứ tự từ điển của `name`, không phụ thuộc thứ tự đăng ký plugin.
- **Chỉ thêm mới, không rollback**: Các seed đã phát hành không nên bị sửa trực tiếp hoặc chèn sai thứ tự thời gian, và cũng không có cơ chế rollback hay `down()`. Để bổ sung hoặc hiệu chỉnh dữ liệu mặc định, hãy tạo một tệp seed mới với dấu thời gian sau đó.
- **Giao dịch cô lập cho từng seed**: `transaction` mặc định là `'auto'`, chạy mỗi seed trong giao dịch riêng để thao tác ghi dữ liệu và bản ghi lịch sử cùng commit hoặc cùng rollback. Một seed bị lỗi sẽ lập tức dừng các seed kế tiếp, và lần chạy lại sau khi sửa sẽ tiếp tục từ điểm lỗi. Chỉ đặt tường minh `transaction: false` cho trường hợp đặc biệt như chèn lô lớn chia nhỏ (khi đó chính bạn phải bảo đảm an toàn khi chạy lại).

### Viết dữ liệu idempotent có thể chạy lặp lại

Đừng nhầm lẫn việc "hệ thống bỏ qua các tệp đã chạy nhờ `__nocobase_seeds`" với logic ghi idempotent. Ngay cả khi bảng lịch sử bị xóa trắng hoặc script bị phát lại, mã seed vẫn phải an toàn khi thực thi nhiều lần.

Trước hết hãy tạo ràng buộc duy nhất trên khóa nghiệp vụ tự nhiên của mỗi bảng trong migration, rồi chọn chiến lược ghi tùy theo việc quản trị viên có thể chỉnh sửa bản ghi trên giao diện về sau hay không:

- **Bản ghi mặc định quản trị viên có thể sửa sau này** (như tên hiển thị trạng thái hoặc danh mục mặc định): Kiểm tra theo khóa nghiệp vụ trước khi chèn và bỏ qua bản ghi đã tồn tại để tránh ghi đè tùy chỉnh đang chạy thực tế.
- **Siêu dữ liệu tích hợp hoặc quyền liên kết do hệ thống bắt buộc**: Đồng bộ theo khóa nghiệp vụ duy nhất bằng `repository.upsertOne()`.

Ví dụ chỉ chèn khi chưa tồn tại (bỏ qua bản ghi đã có):

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Nháp' },
      { code: 'paid', title: 'Đã thanh toán' },
      { code: 'cancelled', title: 'Đã hủy' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

Đồng bộ bản ghi tích hợp và ghi quan hệ trực tiếp bằng `upsertOne()` mà không cần tự quản lý bảng trung gian:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Thành viên',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Thành viên' },
    });
  },
});
```

Dữ liệu ghi qua `context.repository()` không phát [Sự kiện thay đổi dữ liệu](events.md), giúp kết quả khởi tạo không bị ảnh hưởng bởi tác dụng phụ của các listener nghiệp vụ chưa khởi chạy hoặc không bắt buộc.

### Năng lực và giới hạn của `SeedContext`

Các thuộc tính tùy chọn duy nhất trên `defineSeed()` là `sample` (mặc định `false`) và `transaction` (mặc định `'auto'`, nhận `true`, `false` hoặc `'auto'`). `SeedContext` được truyền vào `run(context)` cung cấp các năng lực sau:

| Thuộc tính | Mô tả |
| --- | --- |
| `repository(name)` | Mặc định khuyến nghị. Gắn với kết nối hoặc giao dịch hiện tại; tự động xử lý mã hóa/giải mã trường, dấu thời gian và ghi quan hệ mà không phát sự kiện thay đổi dữ liệu |
| `query` | Truy vấn và ghi cấp dòng ở mức thấp; chỉ dùng khi thao tác trên bảng vật lý chưa đăng ký Collection |
| `connection` | Thông tin kết nối bị giới hạn (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); không mở `collections` |
| `config` | Bản chụp cấu hình ứng dụng chỉ đọc, truy cập qua `config.get(key)` |
| `container` | Chỉ cho phép `idGeneratorToken` (để sinh tường minh khóa chính Snowflake) và `secretsServiceToken`; phân giải `databaseManagerToken` hay bất kỳ dịch vụ nghiệp vụ nào sẽ ném lỗi ngay lập tức |

`SeedContext` chủ đích lược bỏ `builder`. Nếu bảng, cột hoặc ràng buộc duy nhất đích chưa tồn tại, hãy viết [Migration cơ sở dữ liệu](migrations.md) trước.

## Viết dữ liệu mẫu tùy chọn

### Seed dữ liệu mẫu cấp cơ sở dữ liệu (`sample: true`)

Đặt các bản ghi giả lập không cần dịch vụ nghiệp vụ (đơn hàng, khách hàng, phiếu yêu cầu, v.v.) vào cùng thư mục `database/<connection>/seeds/` và thêm `sample: true`:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### Dữ liệu mẫu cấp ứng dụng (`sampleDataToken`)

Khi cần tạo tài khoản demo, gán phạm vi vai trò hoặc gọi dịch vụ nghiệp vụ từ các plugin khác, hãy phân giải `sampleDataToken` từ `@nocobase/app-server/sample-data` và đăng ký tác vụ trong giai đoạn `register()` hoặc `boot()` của một `ServiceProvider`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` cấm trùng `name` trong cùng ứng dụng; hãy đặt tiền tố phân hệ hoặc gói trong `name` (ví dụ `sales/demo-users`).

### Hành vi chính và lưu ý đối với dữ liệu mẫu

- **Mặc định tắt và không ghi lịch sử**: `app.sampleData` tắt theo mặc định, khiến cả các tác vụ `sample: true` lẫn `sampleDataToken` đều được bỏ qua mà không ghi bản ghi vào `__nocobase_seeds`. Khi bật công tắc này về sau hoặc chạy `pnpm nocobase db sample`, hệ thống sẽ tự động chạy chúng.
- **Thời điểm thực thi và chống trùng lặp**: Tác vụ dữ liệu mẫu cấp ứng dụng chạy sau khi tất cả Provider hoàn tất `ready()`, khi toàn bộ seed nền tảng bắt buộc (gồm vai trò và bộ quyền) cũng như các dịch vụ nghiệp vụ đều đã sẵn sàng. Sau khi thành công, mỗi mục được ghi vào bảng `__nocobase_seeds` của kết nối mặc định dưới tên `sample-data:<name>` và tự động bỏ qua ở những lần khởi động kế tiếp.
- **Cô lập lỗi theo từng mục**: Các tác vụ dữ liệu mẫu cấp ứng dụng chạy độc lập lần lượt từng mục; nếu một mục ném lỗi, hệ thống chỉ ghi log lỗi và không ghi dòng lịch sử mà không làm gián đoạn quá trình khởi động ứng dụng hay chặn các tác vụ khác. Chạy lại bằng `pnpm nocobase db sample` sau khi sửa.
- **Lưu ý điều kiện `seeds.autoRun` trên kết nối mặc định**: Hệ thống chỉ gắn sổ lịch sử cho `sampleDataToken` khi kết nối mặc định cho phép tự động chạy seed (`seeds.autoRun: true`, giá trị mặc định). Đặt `database.connections.main.seeds.autoRun` thành `false` sẽ ngăn các tác vụ dữ liệu mẫu cấp ứng dụng chạy ở cả lúc khởi động lẫn khi gọi `db sample`.

## Lệnh CLI và cấu hình

### Các lệnh CLI thường dùng

```bash
# Xem trước và chạy migration cùng seed bắt buộc (dữ liệu mẫu mặc định không chạy)
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# Khởi động máy chủ phát triển và nạp luôn toàn bộ dữ liệu mẫu đang chờ (cả sample: true lẫn sampleDataToken)
APP_SAMPLE_DATA=true pnpm dev

# Chạy bổ sung toàn bộ dữ liệu mẫu đang chờ trên cơ sở dữ liệu phát triển hiện có (chỉ dùng trong môi trường phát triển mã nguồn)
pnpm nocobase db sample
pnpm nocobase db sample --all

# Căn chỉnh checksum lịch sử khi lệch chỉ do định dạng hoặc chú thích (không chạy lại mã)
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

Cách mỗi lệnh cơ sở dữ liệu xử lý seed và dữ liệu mẫu:

| Lệnh | Hành vi đối với seed bắt buộc và dữ liệu mẫu |
| --- | --- |
| `pnpm nocobase db apply` | Chạy các seed bắt buộc đang chờ sau migration trên từng kết nối đã chọn (hỗ trợ `--dry-run`). Mặc định bỏ qua `sample: true`; khi đặt `APP_SAMPLE_DATA=true` sẽ chạy thêm seed cơ sở dữ liệu `sample: true`, nhưng không khởi động ứng dụng hay chạy `sampleDataToken` |
| `pnpm nocobase db sample` | **Chỉ dành cho môi trường phát triển mã nguồn** (chạy trong thư mục triển khai đã build `dist/` sẽ báo lỗi `DEVELOPMENT_ONLY`). Bỏ qua giá trị `app.sampleData`, bỏ qua seed bắt buộc thông thường, chạy các seed cơ sở dữ liệu `sample: true` đang chờ trên kết nối đã chọn, sau đó khởi tạo ứng dụng chạy nền (không lắng nghe cổng HTTP) để chạy các tác vụ `sampleDataToken`; hỗ trợ `--connection <name>` và `--all` |
| `pnpm nocobase db rollback` / `redo` | `rollback` không hoàn tác cũng không chạy lại seed; `redo` chạy lại migration rồi thực thi các seed đang chờ chưa được ghi lịch sử |
| `pnpm nocobase db repair` | Căn chỉnh checksum lịch sử của các tệp seed đã chạy khớp với tệp nguồn hiện tại mà không chạy lại mã; không ảnh hưởng các dòng lịch sử do `sampleDataToken` ghi |
| `pnpm nocobase db reset` | Xóa cấu trúc bảng được quản lý (kể cả `__nocobase_seeds`) và chạy lại toàn bộ migration cùng seed bắt buộc; cũng chạy thêm seed `sample: true` nếu `app.sampleData` đang bật |
| `pnpm nocobase db unlock` | Kiểm tra và giải phóng đồng thời cả khóa migration lẫn khóa seed trên các kết nối đã chọn (cần `--force` cho khóa đang hoạt động) |

### Cấu hình ứng dụng

Cấu hình seed theo từng kết nối dưới `database.connections.<name>.seeds` trong `config.yml` (hoặc `server/config/database.ts`), và điều khiển công tắc dữ liệu mẫu bằng `app.sampleData` hoặc biến môi trường `APP_SAMPLE_DATA=true` (luôn tắt trên môi trường production):

```yaml
# config.yml
app:
  # Chỉ bật ở môi trường phát triển hoặc demo; luôn tắt trên production
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

Các tùy chọn cấu hình thường dùng:

| Tùy chọn | Mặc định | Mô tả |
| --- | --- | --- |
| `autoRun` | `true` cho kết nối mặc định, `false` cho các kết nối khác | Có tự động chạy seed cho kết nối này khi khởi động hay không |
| `directory` | `database/<connection>/seeds` | Đường dẫn thư mục seed tùy chỉnh (tính từ thư mục gốc ứng dụng); loại trừ lẫn nhau với `sources` |
| `sources` | Không thiết lập | Khai báo tường minh nhiều nguồn seed; loại trừ lẫn nhau với `directory` |
| `onChecksumMismatch` | `'warn'` | Chính sách khi checksum nguồn của một seed đã chạy bị thay đổi (`'warn'` hoặc `'error'`) |
| `tableName` | `'__nocobase_seeds'` | Tên bảng lịch sử seed tùy chỉnh |
| `lockTableName` | `'__nocobase_seed_lock'` | Tên bảng khóa đồng thời seed tùy chỉnh |
| `packageName` | Trường `name` trong `package.json` của ứng dụng | Tên gói nguồn được ghi trong bảng lịch sử |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Các phần mở rộng tệp được phép nạp |

> Khác với migration, seed cho phép giữ nguyên bản ghi lịch sử của các plugin hiện đang tắt trong bảng lịch sử (thuận tiện cho việc bật tắt plugin), nên không có tùy chọn `onMissingSource`. Tuy nhiên, nếu `directory` hoặc `sources` được cấu hình tường minh mà thư mục đích không tồn tại, bước lập kế hoạch khởi động sẽ báo lỗi ngay lập tức.

## Cơ chế thực thi nội bộ và kiểm thử

### Bảng lịch sử, checksum và khóa đồng thời

- **Bảng lịch sử riêng**: Seed mặc định lưu tên gói nguồn, tên seed, checksum và thời điểm chạy vào `__nocobase_seeds`; tệp seed ghi theo tên tệp bỏ phần mở rộng, còn tác vụ dữ liệu mẫu cấp ứng dụng ghi dưới dạng `sample-data:<name>`. Vì seed không hỗ trợ rollback theo lô nên không có khái niệm `batch` như migration.
- **Checksum và khóa đồng thời**: Xác minh tệp build qua `.manifest.json` cho tệp seed, xử lý `onChecksumMismatch`, `db repair` và bảo vệ chống chạy chồng chéo đồng thời qua `__nocobase_seed_lock` đều hoạt động giống hệt [Migration cơ sở dữ liệu](migrations.md).
- **API lập trình**: Trong script tùy chỉnh hoặc kiểm thử, dùng `database.createSeeder(options)` (hoặc `createSeeder()`) để gọi `run()`, `runSamples()`, `history()`, `repair()`, `lock()` và `unlock()`, hoặc gọi `validateSeeds()` để kiểm tra tĩnh phần export và đặt tên seed mà không cần kết nối cơ sở dữ liệu.

### Viết kiểm thử

Dùng `createDatabaseTest()` từ `@nocobase/app-testing/server` để kiểm chứng bốn tính chất cốt lõi: tính hợp lệ tĩnh của tệp, bỏ qua `sample: true` theo mặc định, tính idempotent thật sự khi phát lại trên bảng lịch sử mới mà không ghi đè chỉnh sửa của người dùng, và chạy `runSamples()` theo yêu cầu:

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('order seeds', () => {
  test('kiểm tra tĩnh các tệp seed', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('ghi dữ liệu mặc định một lần và giữ tính idempotent ngay cả khi không có lịch sử', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. Lần chạy đầu tiên: chỉ chạy seed bắt buộc và bỏ qua sample: true
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // Mô phỏng quản trị viên chỉnh sửa tiêu đề trạng thái trên giao diện
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: 'Đang nháp' } });

    // 2. Phát lại với bảng lịch sử mới: xác nhận logic ghi idempotent và giữ nguyên chỉnh sửa tùy biến
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('Đang nháp');

    // 3. Chạy seed dữ liệu mẫu theo yêu cầu
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

Để kiểm thử đầu-cuối các tác vụ `sampleDataToken` có phụ thuộc dịch vụ nghiệp vụ, hãy dùng `createAppTest({ createServer, config: { app: { sampleData: true } } })` từ `@nocobase/app-testing/server` để khởi động một ứng dụng kiểm thử cô lập, sau đó kiểm chứng cả bản ghi nghiệp vụ thông qua dịch vụ lẫn dòng lịch sử `sample-data:<name>` qua `seeder.history()`.

Bạn có thể chạy cùng bộ kiểm thử này trên các cơ sở dữ liệu khác nhau bằng cách chuyển `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...`. Để biết thêm các công cụ kiểm thử, xem [Kiểm thử](../testing.md).

## Tài liệu liên quan

- Quản lý thay đổi lược đồ, checksum và khóa migration: [Migration cơ sở dữ liệu](migrations.md)
- Định nghĩa collection logic, trường và quan hệ cho tập lệnh seed: [Collection và trường dữ liệu](collections.md)
- Thực hiện đọc và ghi bất biến thông qua API Repository: [Đọc và ghi dữ liệu với Repository](repositories.md)
- Môi trường kiểm thử cô lập và tổ chức bộ kiểm thử ứng dụng: [Kiểm thử](../testing.md)
