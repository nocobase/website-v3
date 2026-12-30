---
title: Mở rộng cấu hình
metaDescription: "Tìm hiểu các quy ước cấu hình riêng của portal trong NocoBase 3: tách biệt siêu dữ liệu tĩnh package.json#nocobase.portal khỏi cấu hình runtime, đăng ký portal bằng tên gói đầy đủ, đọc theo từng yêu cầu trong definePortalApiRoutes và giữ nguyên cấu hình khi tắt hoặc gỡ cài đặt."
---

Là một miền nghiệp vụ độc lập được gắn bên trong ứng dụng chủ, portal Enterprise cũng cần quản lý các thiết lập runtime như thông tin xác thực dịch vụ ngoài, ngưỡng thời gian chờ và cờ bật/tắt tính năng. Portal dùng chung chính xác cùng hạ tầng `AppConfig` với plugin chuẩn, bao gồm factory cấu hình, gắn cấu hình không cần mẫu (`zero-template`), `sectionSettings()`, biến thể động và migration kho cấu hình (xem [Phát triển plugin > Mở rộng cấu hình](../../plugins/extensions/configuration.md) và [Cấu hình server](../../app/server/configuration.md)).

Tuy nhiên, portal có đôi chút khác biệt so với plugin thông thường ở siêu dữ liệu định danh, cách đăng ký gói và vòng đời tắt/gỡ cài đặt. Trang này tập trung vào ba quy ước riêng đó của portal để bạn dễ dàng nối tiếp ngay sau khi đã nắm cấu hình plugin.

## 1. Tách biệt siêu dữ liệu tĩnh `nocobase.portal` khỏi cấu hình runtime

Portal có thêm một tầng siêu dữ liệu định danh tĩnh được cố định lúc khởi động. Đừng nhầm lẫn tầng này với cấu hình runtime:

| Loại cấu hình | Chủ sở hữu và điểm khai báo | Phù hợp nhất cho |
| --- | --- | --- |
| **Siêu dữ liệu định danh tĩnh của portal** | `nocobase.title`, `nocobase.description` và `nocobase.portal` trong `package.json` | Tên portal, mô tả ngắn, khóa URL `key`, `icon` và `tone` (xem [Cấu trúc portal](../start/portal-structure.md)) |
| **Cấu hình runtime server và client** | `defineServerPlugin({ config })` (đánh dấu `public: true` cho trường trình duyệt được đọc) và tùy chọn `defineClientPlugin({ config })` | Tham số triển khai, thông tin xác thực dịch vụ ngoài, ngưỡng chỉnh sửa trực tiếp và hook mã chạy trên trình duyệt |
| **Bảng nghiệp vụ của portal** | `database/main/migrations/` | Quy tắc nghiệp vụ nhiều bản ghi, biểu mẫu và dữ liệu phân theo phạm vi vai trò (xem [Mở rộng cơ sở dữ liệu](database.md)) |

Tên, mô tả, biểu tượng và tông màu của portal hiển thị trong **System settings › Portals** đều lấy từ siêu dữ liệu định danh tĩnh trong `package.json`, không lấy từ `AppConfig` runtime:

![Danh sách System settings › Portals: tên, mô tả, biểu tượng và tông màu lấy từ siêu dữ liệu tĩnh package.json#nocobase.portal, tách biệt hoàn toàn với trạng thái cài đặt và cấu hình runtime](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

- **Không bao giờ đặt tham số runtime thay đổi được hay bí mật vào `package.json`**: `nocobase.portal` được xác thực nghiêm ngặt bởi `@nocobase/portal-metadata`; khóa lạ sẽ gây `PortalManifestError`, và siêu dữ liệu này được đóng gói cùng manifest route phía client.
- **Không bao giờ đọc hoặc ghi trực tiếp `config.yml` hay đọc `process.env` tùy tiện**: hãy khai báo ánh xạ `env` bên trong `fields` của `defineAppConfig()` và đọc giá trị thông qua `app.config`.

## 2. Gắn cấu hình không cần mẫu và đăng ký bằng tên gói đầy đủ

Gắn trực tiếp factory cấu hình thuần (không tác dụng phụ) qua trường `config` trong `server/plugin.ts` của portal. Bạn không cần thư mục `templates/` hay `nocobase.appConfig` trong gói portal (`package.json` chỉ giữ định danh portal dưới `nocobase.portal`):

```ts
// packages/app-portal-inventory/server/plugin.ts
import path from 'node:path';
import { defineServerPlugin, type AppServerPlugin } from '@nocobase/app-server/plugins';
import { defineInventoryConfig } from './config.js';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    inventory: defineInventoryConfig(),
  },
  serviceProviders,
  routes: [routes],
  database: { connections: { main: {} } },
});

export default plugin;
```

> [!IMPORTANT]
> Luôn truyền **tên gói đầy đủ có scope** của portal (ví dụ `@nocobase/app-portal-inventory`) khi chạy `plugin register` hoặc `plugin unregister`. Tên rút gọn sẽ mở rộng thành `@nocobase/app-plugin-*` và sẽ không khớp với các gói portal.

Sau khi đăng ký, kiểm tra cấu hình bằng các lệnh CLI chuẩn (thư mục `server/config/` và `client/config/` của ứng dụng chủ không cần chỉnh sửa gì trừ khi ứng dụng chủ tạo một tệp phân mục cùng tên để ghi đè giá trị mặc định):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section inventory
```

## 3. Đọc cấu hình an toàn trong route portal và giữ nguyên khi tắt/gỡ cài đặt

### Đọc theo từng yêu cầu trong `definePortalApiRoutes`

`definePortalApiRoutes({ manifest, createRouter: (app) => ... })` nhận đối tượng `AppPluginApplication`. Hãy gọi `app.config.get()` bên trong từng handler của yêu cầu thay vì lưu đệm các trường `writable` ở closure bên ngoài `createRouter`, nhờ đó các thay đổi có `apply: 'live'` phát huy hiệu lực ngay lập tức (`liveMode: 'read-on-use'` là mặc định và không cần tự đăng ký theo dõi):

```ts
// packages/app-portal-inventory/server/routes.ts
const routes: AppApiRouteContribution<AppPluginApplication> = definePortalApiRoutes({
  manifest,
  createRouter: (app) => {
    const authz = app.container.resolve(authorizationToken);
    return new Hono<PortalApiEnv>().get('/materials', authz.guard(MATERIALS.view), async (c) => {
      // Đọc trên từng yêu cầu để cập nhật trực tuyến có hiệu lực ngay lập tức
      const config = app.config.get<InventoryConfig>('inventory');
      return c.json({
        data: [],
        meta: { pageSize: config?.defaultPageSize ?? 20 },
      });
    });
  },
});
```

Nếu portal duy trì một kết nối dài hạn hoặc client định kỳ có lưu đệm cấu hình bên trong `start(onStop)`, hãy khai báo `liveMode: 'subscribe'` trên phân mục cấu hình, đăng ký lắng nghe qua `app.config.subscribe()` và hủy đăng ký trong `onStop`.

### Giữ nguyên cấu hình đã lưu khi tắt và gỡ cài đặt

Khi bạn tắt hoặc gỡ cài đặt một portal trong trình quản lý Portal, hệ thống sẽ dừng các tài nguyên dài hạn của portal và chặn toàn bộ quyền truy cập trang cùng API, nhưng **không xóa các giá trị cấu hình đã lưu của portal**:

![Hộp thoại xác nhận gỡ cài đặt portal: dữ liệu nghiệp vụ và cấu hình runtime được giữ nguyên khi gỡ cài đặt và tự động khôi phục khi cài đặt lại](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

- Các tệp ghi đè của ứng dụng chủ, phân mục trong `config.yml` và các giá trị `writable` do quản trị viên lưu trong `configEntries` đều còn nguyên vẹn và tự động có hiệu lực trở lại khi portal được bật lại hoặc cài đặt lại.
- Khi phiên bản tương lai đổi tên hoặc xóa một đường dẫn `writable`, hãy sử dụng các tiện ích migration cấu hình chuẩn từ `@nocobase/app-plugin-config/server/migration` để di chuyển giá trị đã lưu và các khóa bí mật đã mã hóa (xem [Phát triển plugin > Mở rộng cấu hình](../../plugins/extensions/configuration.md) và [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)).

## Tài liệu liên quan

- Factory cấu hình hai phía không cần mẫu, quy tắc ghi đè, biến thể động và migration khi nâng cấp: [Phát triển plugin › Mở rộng cấu hình](../../plugins/extensions/configuration.md)
- Kiến thức cơ bản về cấu hình server và client ở cấp ứng dụng: [Máy chủ › Cấu hình](../../app/server/configuration.md), [Client › Cấu hình](../../app/client/configuration.md)
- Điểm vào server và mở rộng cơ sở dữ liệu cho portal: [Mở rộng Server](server.md), [Mở rộng cơ sở dữ liệu](database.md)
