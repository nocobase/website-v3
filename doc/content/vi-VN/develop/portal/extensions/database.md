---
title: Mở rộng cơ sở dữ liệu
metaDescription: "Khai báo kết nối cơ sở dữ liệu định danh trong server/plugin.ts của portal NocoBase 3, tuân thủ quy tắc migration bất biến, nocobase-db-manifests và seed cài đặt, đồng thời hiểu rõ cơ chế thực thi cơ sở dữ liệu theo vòng đời portal và quy tắc một chủ sở hữu bảng dùng chung."
---

Portal tái sử dụng runtime migration, seed và đa kết nối tiêu chuẩn của plugin server NocoBase 3, đồng thời bổ sung các quy ước riêng của portal cho khai báo kết nối định danh, seed cài đặt chạy một lần, ngữ nghĩa thực thi theo vòng đời và quyền sở hữu bảng dùng chung. Để xem các công cụ dựng lược đồ, truy vấn và cấu hình kết nối chung, hãy tham khảo [Mở rộng cơ sở dữ liệu](../../plugins/extensions/database.md) và [Kết nối và dialect](../../app/database/connections-and-dialects.md); về định tuyến và service phía server, xem [Mở rộng Server](server.md); về toàn bộ máy trạng thái cài đặt, xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md).

## Khai báo kết nối cơ sở dữ liệu định danh trong `server/plugin.ts`

Khai báo nguồn tác vụ cơ sở dữ liệu của portal dưới `database.connections` trong `server/plugin.ts` bằng `defineServerPlugin`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` là chủ sở hữu của các tác vụ cơ sở dữ liệu và phải khớp với `name` trong `package.json`.
- `baseDir` là thư mục gốc tuyệt đối để phân giải đường dẫn tương đối: nó trỏ tới thư mục gốc gói ở chế độ mã nguồn và trỏ tới `dist/` trong bản biên dịch `dist/server/plugin.js`.
- Không bao giờ thực thi thay đổi lược đồ hay ghi dữ liệu dưới dạng tác dụng phụ khi import module; mọi tiến hóa lược đồ và khởi tạo dữ liệu phải được viết thông qua migration và seed.

### Vì sao `main: {}` là chủ ý thiết kế

`main: {}` trong `database.connections` **không phải** chuỗi kết nối, **không phải** chỗ giữ chỗ thông tin đăng nhập trống và **không phải** yêu cầu tạo mới cơ sở dữ liệu. Nó khai báo rằng portal này đóng góp các tác vụ cơ sở dữ liệu vào kết nối định danh `main` do ứng dụng chủ sở hữu, sử dụng các thư mục theo quy ước tính tương đối từ `baseDir`:

```text
database/main/migrations/
database/main/seeds/
```

Tổng quát hơn, một đối tượng rỗng cho bất kỳ kết nối định danh `<conn>` nào sẽ mặc định trỏ tới `database/<conn>/migrations/` và `database/<conn>/seeds/`. Ứng dụng chủ sở hữu định nghĩa kết nối, driver cơ sở dữ liệu, thông tin xác thực và các thiết lập tác vụ (xem [Mở rộng cơ sở dữ liệu](../../plugins/extensions/database.md) và [Kết nối và dialect](../../app/database/connections-and-dialects.md)). Khi cần giữ lại bố cục thư mục phẳng sẵn có hoặc cấu trúc cũ, hãy chỉ rõ đường dẫn tương đối trên mục kết nối:

```ts
database: {
  connections: {
    main: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  },
},
```

Không di chuyển hay đổi tên các tệp migration hoặc seed đã thực thi chỉ để chuyển sang cấu trúc thư mục mặc định, vì làm vậy sẽ làm sai lệch lịch sử tác vụ đã ghi nhận và mã kiểm tra (checksum) mã nguồn.

### Khai báo thêm các kết nối định danh khác

Khi một portal lưu dữ liệu ở một cơ sở dữ liệu riêng do ứng dụng chủ cấu hình (ví dụ một kết nối định danh tên `warehouse`), hãy thêm khóa đó dưới `database.connections`:

```ts
database: {
  connections: {
    main: {},
    warehouse: {},
  },
},
```

Cần ghi nhớ các quy tắc sau đối với kết nối định danh bổ sung:

- **Ứng dụng chủ phải cấu hình kết nối và cài driver trước**: Khai báo một khóa kết nối không bao giờ tự tạo cơ sở dữ liệu. Ứng dụng chủ phải định nghĩa kết nối trong cấu hình và cài đặt driver dialect tương ứng.
- **`autoRun` lúc khởi động hoặc kế hoạch tác vụ đầy đủ**: Quá trình cài đặt portal kiểm tra và chạy các migration cùng seed đang chờ trên mọi kết nối đã khai báo. Hãy bật `autoRun` cho migration và seed trên kết nối để chạy lúc khởi động, hoặc thực thi một kế hoạch tác vụ cơ sở dữ liệu đầy đủ bao phủ mọi kết nối bắt buộc.
- **Không có transaction xuyên cơ sở dữ liệu**: Transaction không trải qua nhiều kết nối định danh khác nhau. Nếu một tác vụ thất bại trên bất kỳ kết nối nào, portal sẽ giữ trạng thái không khả dụng trong khi mỗi kết nối vẫn bảo toàn lịch sử thực thi của mình để có thể thử lại an toàn sau khi khắc phục nguyên nhân (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)).

## Migration, seed nghiệp vụ và `nocobase-db-manifests`

### Quy tắc bất biến và sinh tệp manifest

Migration và seed của portal tuân theo cùng các đảm bảo về tính bất biến và thứ tự toàn cục như các plugin khác (xem [Migration cơ sở dữ liệu](../../app/database/migrations.md) và [Seed và dữ liệu mẫu](../../app/database/seeds.md)):

- **Không bao giờ sửa hoặc xóa các migration hay seed đã thực thi**: Giữ nguyên vẹn các tệp mã nguồn của chúng trong gói ngay cả khi portal đang bị tắt hoặc đã gỡ cài đặt. Nâng cấp, cài đặt lại và xác thực lúc khởi động đều đối chiếu tên tác vụ và checksum SHA-256 nguồn dựa trên các tệp đó.
- **Giữ `nocobase-db-manifests` trong script `build`**: `package.json` được tạo sẵn chạy `nocobase-db-manifests` ngay sau bước biên dịch TypeScript để đầu ra `dist/` giữ nguyên định danh và checksum của tác vụ nguồn. Tuyệt đối không xóa lệnh này:

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json && nocobase-db-manifests"
  }
}
```

### Seed cài đặt so với seed nghiệp vụ

Trình khởi tạo portal sinh ra `database/main/seeds/portal_<id>_installation.ts`, gọi `seedPortalInstallation` từ `@nocobase/app-plugin-multi-portal/server`:

```ts
// database/main/seeds/portal_inventory_installation.ts
import { defineSeed, type SeedDefinition } from '@nocobase/db';
import { seedPortalInstallation } from '@nocobase/app-plugin-multi-portal/server';
import manifest from '../../../package.json' with { type: 'json' };

const seed: SeedDefinition = defineSeed({
  name: 'portal_inventory_installation',
  async run(context) {
    await seedPortalInstallation(context, manifest, false);
  },
});

export default seed;
```

- **Khởi tạo lũy đẳng chạy một lần**: `seedPortalInstallation(context, manifest, false)` chỉ tạo dòng `portalInstallations` (`installed: false`) khi chưa tồn tại và không bao giờ ghi đè trạng thái đã cài đặt hoặc trạng thái bật hiện có.
- **Không sửa tệp này để ép cài đặt lúc khởi động**: Không bao giờ sửa một seed cài đặt đã chạy để đặt lại portal hay ép cài đặt ở mỗi lần khởi động lại. Các ứng dụng chủ độc lập muốn cài đặt sẵn một số portal trên cơ sở dữ liệu mới hoàn toàn cần kiểm soát việc đó bằng một seed khởi tạo thuộc ứng dụng chủ (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)).
- **Tách riêng seed nghiệp vụ bắt buộc khỏi dữ liệu minh họa**: Seed nghiệp vụ chỉ nên chứa các bản ghi nền tảng ổn định cần thiết để portal vận hành và phải mang tính lũy đẳng. Đặt dữ liệu trình diễn hoặc dữ liệu mẫu vào một luồng khởi tạo demo tách biệt hoặc fixture kiểm thử thay vì đưa vào seed production chạy vô điều kiện.

## Thực thi cơ sở dữ liệu theo vòng đời portal và quyền sở hữu bảng

### Ngữ nghĩa cài đặt, nâng cấp và gỡ cài đặt

Các tác vụ cơ sở dữ liệu của portal chạy dưới khóa vòng đời Multi-portal và tuân theo trạng thái cài đặt của portal (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md) để biết đầy đủ máy sáu trạng thái và chi tiết thử lại):

| Giai đoạn vòng đời | Hành vi thực thi cơ sở dữ liệu |
| --- | --- |
| **Cài đặt (Install)** | Xác minh mọi portal tiên quyết trong `dependencies` đã được cài đặt, sau đó chạy toàn bộ migration và seed đang chờ trên mọi kết nối định danh đã khai báo trước khi gọi `start(onStop)` |
| **Nâng cấp (Upgrade)** | Khi ứng dụng khởi động lại, **chỉ** áp dụng các migration và seed tăng dần mới thêm cho các portal đã ở trạng thái `installed`; các portal chưa cài đặt không bao giờ bị tự động cài đặt bởi một bản cập nhật mã nguồn |
| **Gỡ cài đặt (Uninstall)** | Dừng các tài nguyên runtime và đặt `installed: false`, đồng thời **giữ nguyên toàn bộ dữ liệu nghiệp vụ, bản ghi cấu hình và lịch sử thực thi migration cùng seed** mà không xóa bảng hay hoàn tác lược đồ |
| **Lỗi và thử lại (Failure and retry)** | Bất kỳ tác vụ nào thất bại trên một kết nối đều đánh dấu portal là `failed` (`errorStep: 'database'`) trong khi vẫn bảo toàn lịch sử tác vụ đã hoàn tất trên mọi kết nối; khắc phục lỗi kết nối hoặc script rồi thử lại qua luồng vòng đời được hỗ trợ |

> [!WARNING]
> Không bao giờ chỉnh sửa thủ công các bảng nội bộ `portal*`, xóa dòng lịch sử tác vụ hoặc viết lại checksum để vượt qua trạng thái lỗi.

### Quy tắc một chủ sở hữu cho bảng dùng chung

Khi nhiều portal chia sẻ một cơ sở dữ liệu của ứng dụng chủ và cùng tham chiếu tới dữ liệu danh mục gốc (ví dụ portal Orders đọc vật tư do portal Inventory quản lý), hãy áp đặt chặt chẽ quyền sở hữu lược đồ:

- **Một chủ sở hữu duy nhất cho mỗi bảng dùng chung**: Chỉ duy nhất một portal cung cấp sở hữu mỗi bảng dùng chung cùng toàn bộ migration của nó. Các portal tiêu thụ tuyệt đối không được nhân bản migration lược đồ hoặc import tệp nội bộ riêng tư của portal cung cấp.
- **Cộng tác qua hợp đồng công khai**: Portal tiêu thụ truy cập dữ liệu dùng chung thông qua `ServiceToken` được portal cung cấp xuất công khai hoặc qua HTTP API có xác thực, đồng thời khai báo ID của portal tiên quyết trong `dependencies` ở `PortalProvider.register()` (song song với khai báo phụ thuộc gói npm trong `package.json`); xem [Mở rộng Server](server.md) và [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md).
- **Dùng chung cơ sở dữ liệu không bao giờ bỏ qua phân quyền**: Ngay cả khi hai portal dùng chung một kết nối định danh, mọi thao tác đọc và ghi đều phải thực thi quyền và phạm vi dữ liệu của bên gọi qua `c.var.authz.policy(...)` và `repository.withPolicy(policy)`. Khai báo `dependencies` không bao giờ tự động cấp quyền truy cập dữ liệu.

Sau khi hoàn thiện migration và lớp lưu trữ, hãy kiểm chứng migration up/down, luồng tạo và đọc bản ghi cũng như các trường hợp từ chối truy cập trái phép trên một cơ sở dữ liệu kiểm thử thực (xem [Kiểm thử](../delivery/testing.md)).

## Tài liệu liên quan

- Sử dụng bảng dùng chung giữa các portal qua `ServiceToken` và `dependencies`: [Mở rộng Server](server.md)
- Vòng đời portal sáu trạng thái, thử lại khi lỗi và chính sách giữ lại dữ liệu: [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)
- Kiểm thử migration portal, chạy lại seed và ranh giới lưu trữ dữ liệu: [Kiểm thử](../delivery/testing.md)
- Mẫu viết migration chung và kiểm thử bằng `describeMigration()`: [Migration cơ sở dữ liệu](../../app/database/migrations.md)
