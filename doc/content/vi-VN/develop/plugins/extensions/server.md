---
title: Mở rộng Server
metaDescription: "Xây dựng plugin server NocoBase 3 xoay quanh defineServerPlugin, bao gồm ServiceToken, quyền sở hữu vòng đời ServiceProvider, route và phân quyền khép kín, tác vụ nền, hàng đợi, thông điệp giao dịch và kiểm thử."
---

Một plugin cung cấp các năng lực phía server thông qua `./server` bằng **`defineServerPlugin()`**, và ứng dụng chủ sẽ đăng ký tường minh plugin đó trong `server/plugins.ts`. Các API server tổng quát cho container, route, phân quyền và runtime bất đồng bộ được trình bày trong mục Phát triển ứng dụng › Server; hướng dẫn này tập trung vào **hợp đồng `defineServerPlugin()` và các ranh giới liên gói đặc thù của plugin**.

## Tổng quan `defineServerPlugin` và các vị trí đóng góp

Khai báo tĩnh toàn bộ đóng góp phía server trong `server/plugin.ts`, sau đó re-export định nghĩa plugin cùng các hợp đồng công khai có chủ đích từ `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| Trường | Bắt buộc | Trách nhiệm và tài liệu liên quan |
| --- | --- | --- |
| `packageName` | Có | Tên gói có scope khớp `package.json#name`; chống đăng ký trùng lặp và xác định namespace mặc định |
| `baseDir` | Có | Thư mục gốc tuyệt đối (`path.resolve(import.meta.dirname, '..')`); trỏ về gốc gói khi chạy từ mã nguồn và `dist/` sau khi build |
| `serviceProviders` | Không | Mảng các lớp khởi tạo `ServiceProvider` dùng cho service, danh mục phân quyền, tác vụ nền, consumer hàng đợi và dọn dẹp tài nguyên |
| `routes` | Không | Các đóng góp từ `defineApiRoutes()`, `defineRootRoutes()` và `defineRepositoryApiRoutes()` |
| `database` | Không | Thư mục migration và seed (kết nối mặc định và các kết nối có tên trong `connections`); xem [Mở rộng cơ sở dữ liệu](database.md) |
| `locales` | Không | Manifest đa ngôn ngữ phía server nạp lười 12 ngôn ngữ; xem [Mở rộng đa ngôn ngữ](i18n.md) |
| `requiredConfigSections` / `configVariants` | Không | Các mục cấu hình bắt buộc và biến thể mục động; xem [Mở rộng cấu hình](configuration.md) |

> [!NOTE]
> Trường `queue: { jobs }` cũ đã bị loại bỏ và bị bỏ qua lúc khởi động. Hãy đăng ký tác vụ nền, consumer hàng đợi và bộ xử lý message broker bên trong `serviceProviders`.

## Hợp đồng service, `ServiceToken` và vòng đời

### Export Token gốc và các service không phụ thuộc HTTP

Khi một năng lực của plugin được chia sẻ cho route của ứng dụng chủ, lệnh CLI hoặc các plugin ngang hàng, hãy khai báo interface và `ServiceToken` gốc trong `server/tokens.ts` rồi export chúng từ `server/index.ts` (giữ `@nocobase/service-provider` và `@nocobase/app-server` trong `peerDependencies`):

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

Bên sử dụng bắt buộc phải import đối tượng Token gốc từ điểm vào `./server` của plugin cung cấp — gọi lại `createServiceToken()` với cùng chuỗi tên sẽ tạo ra một danh tính khác và không thể phân giải được binding. Hãy đặt phần triển khai miền nghiệp vụ trong `server/services/` hoàn toàn tách rời khỏi ngữ cảnh Hono hay mã trạng thái HTTP, đồng thời truyền danh tính người gọi, chính sách và transaction theo từng lời gọi dưới dạng tham số phương thức thay vì lưu trên thuộc tính của singleton.

### Đăng ký, khởi tạo và tắt an toàn trong `ServiceProvider`

Triển khai các lớp `ServiceProvider<AppPluginApplication>` trong `server/providers/` và export mặc định mảng constructor từ `server/providers/index.ts` (không bao giờ tự khởi tạo instance provider trong mảng):

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // Chỉ giải phóng các tài nguyên do chính Provider này tạo ra và sở hữu
    }
  }
}
```

Tuân thủ nghiêm ngặt ranh giới quyền sở hữu vòng đời của ứng dụng chủ (xem [Service và container](../../app/server/services-and-container.md) để nắm toàn bộ trình tự khởi động):

- **Giữ `register()` đồng bộ và không có tác dụng phụ**: chỉ đăng ký singleton/instance hoặc factory mở rộng; không thực hiện I/O mạng hay đọc các mục cấu hình `writable` (làm vậy sẽ phát lỗi `CONFIG_READ_BEFORE_STORE`).
- **Dùng `boot()` cho khởi tạo và khai báo**: đọc cấu hình có thể ghi, đăng ký theo dõi thay đổi cấu hình trực tiếp, định nghĩa tài nguyên phân quyền và đăng ký consumer hàng đợi hoặc message broker.
- **Dùng `start()` / `ready()` cho các worker hoạt động**: khởi chạy executor, listener hoặc timer thuộc quyền sở hữu của plugin mà không giả định cổng HTTP bên ngoài đã lắng nghe ở pha `ready()`.
- **Không can thiệp quá phạm vi trong `shutdown()`**: luôn dùng `resolveIfCreated()` để quá trình tắt không bao giờ khởi tạo các singleton nạp lười, và **tuyệt đối không tắt** các dịch vụ dùng chung của ứng dụng chủ như `DatabaseManager`, logging, caching, queue hay job.

## HTTP route và ranh giới bảo mật

### Đóng góp route với `defineApiRoutes` và `defineRootRoutes`

Đóng góp các endpoint dưới `/api` qua `defineApiRoutes()` và các endpoint cấp gốc (như webhook hoặc tải tệp) qua `defineRootRoutes()`, rồi truyền chúng vào `defineServerPlugin({ routes })`. Tuân thủ bốn ràng buộc liên gói sau (xem [Routes](../../app/server/routes.md)):

- **Tự chịu trách nhiệm ranh giới bảo mật của từng route**: không bao giờ dựa vào middleware hay thứ tự đăng ký của plugin khác. Gắn tường minh xác thực (`authenticationToken`) và phân quyền (`authorizationToken`) trên các route cần bảo vệ, hoặc khai báo `security: []` và kiểm thử truy cập ẩn danh đối với các ranh giới giao thức công khai.
- **Đặt namespace đường dẫn tùy chỉnh theo camelCase**: đặt các endpoint tùy chỉnh dưới `/<namespace>/...`, trả về `{ data }`, ném `ApiError` kèm mã `reason` ổn định, xác thực đầu vào bằng `apiValidator()` và mô tả mọi route bằng `describeRoute()`. Dùng `defineRepositoryApiRoutes()` cho thao tác CRUD trên collection (xem [Mở rộng cơ sở dữ liệu](database.md)).
- **Phân giải service của ứng dụng chủ bên trong factory tạo route**: lấy Token qua `app.container.resolve()` bên trong `defineApiRoutes((app) => ...)` thay vì khởi tạo client ở cấp top-level của mô-đun.
- **Tuân thủ quy tắc ejectable khi mở tùy biến mã nguồn**: đăng ký các route cho phép eject trong `package.json#nocobase.ejectable.server` theo khóa `operationId` (xem [Tùy biến mã nguồn](../delivery/source-customization.md)).

### Đăng ký danh mục phân quyền và áp dụng chính sách dữ liệu

Tích hợp trực tiếp với dịch vụ phân quyền của ứng dụng chủ thay vì tự tạo bảng phân quyền riêng (xem [Phân quyền](../../app/server/authorization.md)):

1. Export các hằng số `pageAccess(...)` và `actionAccess(...)` dùng chung từ `shared/access.ts` bằng `@nocobase/authorization/core`.
2. Trong `ServiceProvider.boot()`, phân giải `authorizationToken` và gọi `authz.resources.define(...)` (bỏ `collection` cho tài nguyên bật/tắt, khai báo `collection` cho tài nguyên một bảng, hoặc `collections` cùng `objectSlot` cho tài nguyên nhiều bảng) kèm mô tả `{ ns: '<packageName>', key }` cho `title`, `description` và cờ `humanOnly`.
3. Bảo vệ route theo thứ tự `authentication` → `authz.guard(check)` → `apiValidator()`, sau đó áp dụng chính sách dữ liệu bên trong handler bằng `ctx.require(check)`, `ctx.policy(check)` hoặc `ctx.policies(check)`. Chỉ bật `authentication.required({ scopedKeys: true })` trên các route không có `humanOnly`.
4. Chú thích các endpoint làm thay đổi trạng thái bằng `describeAudit()` từ `@nocobase/audit`, tuyệt đối không đưa thông tin bí mật vào siêu dữ liệu kiểm toán.

## Tác vụ nền, hàng đợi và thông điệp giao dịch

Plugin luôn tái sử dụng các runtime bất đồng bộ do ứng dụng chủ quản lý và cấu hình (`memory` / `inMemory` ở môi trường cục bộ, `redis` / `rabbitmq` ở production), không bao giờ ghi đè thiết lập backend toàn cục. Xem [Tác vụ nền](../../app/server/jobs.md), [Tác vụ định kỳ](../../app/server/scheduler.md), [Hàng đợi](../../app/server/queues.md) và [Message broker](../../app/server/message-broker.md) để nắm chi tiết ngữ nghĩa runtime.

### Vòng đời `JobExecutor` và `ScheduleExecutor`

Tuân thủ các quy tắc sở hữu sau khi đăng ký tác vụ chạy một lần (`JobExecutor`) hoặc tác vụ định kỳ (`ScheduleExecutor`):

- **Gắn namespace theo tên gói cho tên tác vụ và phạm vi**: ví dụ `static readonly jobName = '@acme/app-plugin-announcements/summary'`, giữ `jobName` ổn định qua các lần tái cấu trúc để các tác vụ đang xếp hàng vẫn chạy được sau khi triển khai mới.
- **Giữ payload thuần JSON và tiêm service qua closure**: truyền ID thay vì instance sống hay thông tin xác thực, kiểm tra `context.signal.throwIfAborted()` và đảm bảo các thao tác ghi có tính lũy đẳng (idempotent) trong cơ chế giao nhận ít nhất một lần (at-least-once).
- **Đăng ký job trước `setup()`, nhận việc sau `setup()`, ngừng nhận trước khi `shutdown()`**: phân giải `jobExecutorServiceToken` trong `ServiceProvider.start()`, đăng ký mọi lớp job trước khi gọi `executor.setup()`, và chặn xếp hàng tác vụ mới trước khi chờ `executor.shutdown()`. Không bao giờ xóa các lịch chạy bền vững trong `shutdown()`, và không bao giờ tắt `jobExecutorServiceToken` của ứng dụng chủ.

```ts
// server/jobs/provider.ts (khung vòng đời cốt lõi)
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* tiêm service */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // Đăng ký mọi lớp job trước setup() để các tác vụ phục hồi tìm thấy handler của chúng
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### Consumer hàng đợi và outbox / inbox theo giao dịch

- **Hàng đợi (`@nocobase/queue`)**: phân giải `queueServiceToken` (`@nocobase/app-server/queue`) trong `boot()`, đăng ký handler qua `queue.consumer('<packageName>/...').consume(withChannel(...))` và chờ hàm hủy đăng ký trả về trong `shutdown()`.
- **Message broker (`@nocobase/message-broker`)**: phân giải `messageBrokerServiceToken` (`@nocobase/app-server/message-broker`) trong `boot()`, đăng ký nhận kèm `inbox: true` để xử lý lũy đẳng và hủy đăng ký trong `shutdown()`. Xuất bản thông điệp ngay trong transaction nghiệp vụ bằng `publish(message, { transaction })` cùng `messageId` ổn định.

## Xác minh và kiểm thử

Kiểm thử trực tiếp các export server dùng cho production bằng `@nocobase/app-testing/server`, container thật và đóng góp route thật (xem [Kiểm thử](../delivery/testing.md)):

- **Kiểm thử container và Token**: xác minh việc khởi tạo singleton nạp lười, danh tính Token dùng chung và dọn dẹp qua `resolveIfCreated()`.
- **Kiểm thử route production**: gọi `apiRoutes.createRouter(app)` để bao phủ yêu cầu chưa xác thực, vai trò không đủ quyền, ID đoán mò, từ chối `humanOnly`, API key giới hạn phạm vi và xác thực OpenAPI (`findUndeclaredApiRoutes()` cùng `findApiDocumentSchemaProblems()`).
- **Kiểm tra tĩnh và toàn workspace**:

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## Tài liệu liên quan

- Các API server cốt lõi: [Dịch vụ và container](../../app/server/services-and-container.md), [Định tuyến](../../app/server/routes.md), [Phân quyền](../../app/server/authorization.md), [Tác vụ nền](../../app/server/jobs.md)
- Hướng dẫn mở rộng plugin chuyên sâu: [Mở rộng cơ sở dữ liệu](database.md), [Mở rộng cấu hình](configuration.md), [Mở rộng đa ngôn ngữ](i18n.md)
- Cấu trúc và API có thể eject: [Cấu trúc plugin](../start/plugin-structure.md), [Tùy biến mã nguồn](../delivery/source-customization.md)
