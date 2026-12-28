---
title: Kiểm thử
metaDescription: "Viết bộ kiểm thử phân tầng cho cơ sở dữ liệu, server, client và CLI của plugin NocoBase 3 với @nocobase/app-testing, kết hợp chuyển đổi đa hệ quản trị cơ sở dữ liệu, kiểm tra manifest ejectable và xác minh build trong ứng dụng đích."
---

Vượt qua kiểm thử đơn vị của riêng plugin, đăng ký plugin vào ứng dụng và xác nhận các luồng nghiệp vụ thực tế của người dùng vận hành trơn tru là ba tầng xác minh tách biệt. Hãy tiến hành xác minh từng tầng theo phạm vi ảnh hưởng của thay đổi: chạy kiểm thử đơn vị và tích hợp của riêng plugin trước, sau đó kiểm chứng hành vi lúc chạy cùng bản build đầy đủ trong ứng dụng đích; khi phát hành ra bên ngoài, kiểm tra thêm manifest gói và quá trình cài đặt từ phía người dùng.

## Thư mục kiểm thử và các điểm vào `@nocobase/app-testing`

Khai báo `@nocobase/app-testing` trong `devDependencies` của plugin và import các tiện ích từ subpath `/server`, `/client` hoặc `/cli` tương ứng với thư mục kiểm thử (gói này không export `/database` hay `/playwright`). Đặt dữ liệu mẫu kiểm thử trong `tests/fixtures/` và hàm trợ giúp dùng chung trong `tests/helpers/`, đồng thời giữ nguyên cách phân tách môi trường trong `vitest.config.ts` do bộ khung sinh ra (`createNodeVitestConfig()` cho các bộ kiểm thử Node và `createReactVitestConfig()` cho `tests/client/**/*.test.{ts,tsx}`).

| Thư mục | Môi trường và điểm vào | Phạm vi kiểm thử |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `describeMigration()` kiểm tra up, down và chạy lại; `createDatabaseTest()` xác minh repository và seed |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createRouter()`, `testEjectableRoutes()`, `createAppTest()` / `createTestApp()` cho API, service và phân quyền |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` và `answerApi()` cho component, bản dịch, tương tác và hợp đồng request |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()`, `runAppCommand()`, `bindTestAppCommand()` và `validateEjectableManifest()` |
| `tests/playwright/` của ứng dụng đích | Trình duyệt thật, `@playwright/test` | Đăng nhập thật, điều hướng giữa các trang, tải lại trang, focus và luồng đầu cuối trên trang |

Chạy các kiểm thử mục tiêu từ thư mục gốc ứng dụng (chạy tuần tự các bộ kiểm thử cơ sở dữ liệu, server và CLI để tránh xung đột trạng thái):

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## Kiểm thử trực tiếp phần triển khai production

Các bài kiểm thử phải chạy trực tiếp trên khai báo và mã triển khai thật của plugin thay vì viết lại các route, service hay mô hình rút gọn bên trong tệp kiểm thử.

### Kiểm thử cơ sở dữ liệu và migration đa hệ quản trị

Sử dụng `describeMigration()` và `createDatabaseTest({ migrations })` từ `@nocobase/app-testing/server` để xác minh trên cơ sở dữ liệu thật thay vì ghi cứng kết nối SQLite trong kiểm thử plugin:

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

Mặc định, kiểm thử chạy trên một cơ sở dữ liệu SQLite cô lập. Để xác minh trên các hệ quản trị đích như PostgreSQL hoặc MySQL, chuyển trực tiếp thông qua biến môi trường:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

Để xem thêm các mẫu kiểm thử migration và seed, tham khảo [Bảng và migration](../../app/database/migrations.md) và [Seed và dữ liệu mẫu](../../app/database/seeds.md).

### Kiểm thử route server, phân quyền và OpenAPI

- **Kiểm thử đơn vị route gọn nhẹ**: gọi trực tiếp `apiRoutes.createRouter({ container })` dùng cho production với một đối tượng `Request` thật để kiểm tra xác thực tham số, mã trạng thái và phản hồi lỗi.
- **Kiểm thử tích hợp toàn ứng dụng**: khi liên quan tới xác thực, phân quyền, transaction hoặc phối hợp liên plugin, hãy duy trì một ứng dụng mẫu tối giản trong `tests/fixtures/app/`, đăng ký plugin production thông qua `createStandaloneServer` thật truyền vào `createAppTest({ createServer: createStandaloneServer })`, đăng nhập bằng `signIn()` từ `@nocobase/app-plugin-authentication/testing` và xác minh đủ cả ba nhánh: **truy cập ẩn danh (`401`)**, **đã đăng nhập nhưng không đủ quyền (`403`)** và **truy cập hợp lệ**.
- **Kiểm tra OpenAPI và route có thể eject**: khẳng định `findUndeclaredApiRoutes()` và `findApiDocumentSchemaProblems()` trả về mảng rỗng trong kiểm thử tích hợp; nếu plugin khai báo `nocobase.ejectable`, hãy dùng thêm `validateEjectableManifest()` và `testEjectableRoutes()` để xác minh manifest và chính sách chặn truy cập ẩn danh của từng endpoint (xem [Tùy biến mã nguồn](source-customization.md)).

### Kiểm thử Client component và `answerApi()`

`renderWithApp()` gắn trực tiếp Client plugin, service container, router và runtime đa ngôn ngữ thật (không cần bọc thủ công bằng `MemoryRouter`). Tuân thủ ba nguyên tắc sau khi giả lập request:

- Khớp cả `call.method` lẫn `call.path` (tương đối theo gốc API) trong `answerApi()`, và trả về `404` hoặc phản hồi lỗi cho mọi yêu cầu ngoài dự kiến.
- Đặt các lời khẳng định `expect(...)` bên ngoài callback để lỗi assertion không bị bắt nhầm và biến thành phản hồi HTTP 500.
- Khi kiểm thử trạng thái đang tải và cơ chế chống gửi trùng lặp, hãy treo request bằng `Promise.withResolvers<Response>()` và giải phóng bên trong `act()` ở khối `finally` thay vì dùng `sleep` cố định.

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('renders empty state in Chinese', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
    locale: 'zh-CN',
    fetch: answerApi((call) => {
      calls.push({ method: call.method, path: call.path });
      if (call.method === 'GET' && call.path === 'announcements') {
        return { data: [], meta: { total: 0 } };
      }
      return new Response(null, { status: 404 });
    }),
  });

  expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
});
```

### Kiểm thử lệnh CLI

Dùng `bindAppCommand()` / `runAppCommand()` từ `@nocobase/app-testing/cli` để gắn trực tiếp lớp lệnh production và kiểm tra đầu ra `--json` cùng mã thoát. Khi lệnh cần mở một ứng dụng đầy đủ có cơ sở dữ liệu, kết hợp `createTestAppConfig()` với `bindTestAppCommand()` (và dọn thư mục cấu hình cùng cơ sở dữ liệu tạm trong `finally`). Xem [Mở rộng CLI](../extensions/cli.md).

## Giữ bộ kiểm thử gọn gàng và các bước kiểm tra trước bàn giao

- **Chứng minh hành vi ở tầng ít tốn kém nhất**: đặt câu chữ, tương tác và các trạng thái trống/lỗi/đang tải vào kiểm thử đơn vị component; đặt kiểm tra đầu vào, phân quyền và ranh giới dữ liệu vào kiểm thử tích hợp route hoặc ứng dụng; đặt điều hướng liên trang, tải lại trình duyệt và đăng nhập thật vào kiểm thử Playwright của ứng dụng đích.
- **Tránh chờ theo thời gian thực**: truyền giá trị ngắn qua cấu hình hoặc dùng fake timer cho chu kỳ polling, thời gian chờ thử lại (backoff) và TTL của cache, và không bao giờ dùng độ trễ timeout để chứng minh một việc "đã không xảy ra".
- **Dọn kiểm thử khi gỡ bỏ năng lực**: xóa hoặc cập nhật kiểm thử tương ứng ngay trong cùng thay đổi khi loại bỏ route, tùy chọn hay export; không giữ lại các bài kiểm thử thừa cho câu chữ tài liệu hoặc tính năng đã gỡ.
- **Xác nhận các ca kiểm thử thực sự được chạy**: không bao giờ coi một bộ kiểm thử rỗng vượt qua nhờ `--passWithNoTests` là lượt kiểm thử đạt yêu cầu.

Trước khi commit hoặc bàn giao, chạy lần lượt bộ kiểm tra plugin, kiểm tra phân quyền, kiểm tra OpenAPI và bản build toàn ứng dụng từ thư mục gốc ứng dụng:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # Khi plugin có khai báo tài nguyên và hành động phân quyền
pnpm nocobase openapi check         # Xác minh khai báo OpenAPI của các route
pnpm build
```

| Bề mặt thay đổi | Xác minh bổ sung trước bàn giao |
| --- | --- |
| Trang Client | Truy cập khi đã đăng nhập, mở URL trực tiếp, tải lại trang, điều hướng Quay lại/Tiến tới, giao diện sáng/tối và chuyển ngôn ngữ |
| API Server | Tiền tố triển khai thực tế, phản hồi cho ẩn danh/không đủ quyền/hợp lệ, cấu trúc lỗi và `/api/swagger/docs` |
| Migration và seed | Cài đặt trên cơ sở dữ liệu mới, nâng cấp trên dữ liệu sẵn có, rollback và chạy lại, cùng sản phẩm biên dịch `dist/database/` và `.manifest.json` |
| Lệnh CLI | Chạy thực tế cả lệnh đã đăng ký ở chế độ dev lẫn CLI production sau khi build |
| Export công khai hoặc phát hành ra ngoài | Kiểm tra bảng exports, phân loại phụ thuộc và nội dung tarball qua `pnpm pack`, đồng thời kiểm chứng cài đặt trên một ứng dụng tách biệt |

> `pnpm nocobase plugin inspect` chỉ đọc siêu dữ liệu đăng ký tĩnh và không thể thay thế cho kiểm thử hay xác minh lúc chạy. Tiếp theo, xem [Build và phát hành](build-and-publish.md).

## Tài liệu liên quan

- Kiểm tra nội dung gói tarball và phát hành lên registry nội bộ: [Build và phát hành](build-and-publish.md)
- Cấu trúc gói, cổng xuất theo cặp và quy tắc phân loại gói phụ thuộc: [Cấu trúc plugin](../start/plugin-structure.md)
- Xác thực bảng kê `nocobase.ejectable` và tương thích route tách mã nguồn: [Tùy biến mã nguồn](source-customization.md)
- Hạ tầng kiểm thử Vitest và Playwright ở phía ứng dụng chủ: [Kiểm thử](../../app/testing.md)
