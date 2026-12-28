---
title: Kiểm thử
metaDescription: "Làm chủ cổng kiểm tra chất lượng của NocoBase 3 (pnpm check), thiết lập Vitest hai môi trường, các chế độ gỡ lỗi và proxy của pnpm dev, kiểm thử server và cơ sở dữ liệu đa hệ quản trị, kiểm thử tích hợp với renderWithApp, kiểm thử CLI và Playwright E2E."
---

Trước khi bàn giao một tính năng, hãy kiểm chứng đồng thời logic nghiệp vụ, ranh giới phân quyền, khả năng tương thích giữa nhiều hệ quản trị cơ sở dữ liệu và các hợp đồng dự án. NocoBase 3 tích hợp sẵn cổng kiểm tra tĩnh toàn diện (`pnpm check`), công cụ chẩn đoán CLI, gỡ lỗi hot-reload cục bộ và hệ thống kiểm thử nhiều tầng với `Vitest`, `@nocobase/app-testing` và `Playwright`.

## Cổng kiểm tra chất lượng và các tầng kiểm thử

Hãy tổ chức bài kiểm thử theo runtime bên trong `tests/` thay vì đặt `*.test.ts` cạnh tệp mã nguồn hoặc ghi đè `@vitest-environment` ở đầu từng tệp riêng lẻ:

```text
tests/
├── database/     # Migration, seed, ràng buộc và giao dịch (Node)
├── server/       # HTTP route, service, xác thực, phân quyền và OpenAPI (Node)
├── client/       # Trang, thành phần, client service, độ phủ đa ngôn ngữ và tích hợp trong cùng tiến trình (application)
├── cli/          # Kiểm thử lệnh CLI của ứng dụng (Node)
├── project/      # Cấu hình gốc, siêu dữ liệu gói, plugin override và kiểm tra sản phẩm build (Node)
├── fixtures/     # Dữ liệu mẫu kiểm thử dùng chung (không chứa tệp test)
├── helpers/      # Hàm tiện ích kiểm thử dùng chung (không chứa tệp test)
├── setup/        # Tệp môi trường và thiết lập toàn cục của Vitest
└── playwright/   # Kiểm thử end-to-end trên trình duyệt thật (Playwright)
```

### Cổng kiểm tra pnpm check và thiết lập Vitest hai môi trường

Chạy `pnpm check` trước khi commit hoặc phát hành để thực thi tuần tự toàn bộ cổng kiểm tra kỹ thuật:

```text
pnpm check
  = pnpm check:packages          # Kiểm tra và chạy script check trên toàn bộ ./packages/**
  && pnpm nocobase openapi check # Kiểm tra hợp đồng describeRoute, schema và cliRoute
  && pnpm lint                   # ESLint cùng bộ quy chuẩn UI scripts/lint-ui.mjs
  && pnpm format:check           # Kiểm tra định dạng mã bằng Prettier
  && pnpm typecheck              # Kiểm tra kiểu trên nhiều tsconfig (client, server, tests)
  && pnpm test                   # Toàn bộ bộ kiểm thử Vitest
  && pnpm build                  # Build production đầy đủ và xác minh phụ thuộc server
```

Lưu ý rằng `pnpm nocobase authorization check` và `pnpm nocobase locales check` **không** nằm trong `pnpm check`; hãy chạy riêng chúng khi bạn thay đổi phân quyền hoặc tệp đa ngôn ngữ.

Tệp `vitest.config.ts` ở thư mục gốc tách kiểm thử thành hai project Vitest:

| Project | Mẫu đường dẫn (Glob) | Runtime và cơ chế chạy song song |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Runtime Node; các tệp kiểm thử chạy **song song** theo mặc định, trong đó `@nocobase/app-testing` cấp phát thư mục tạm và cơ sở dữ liệu cô lập riêng cho mỗi ứng dụng kiểm thử |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | Sử dụng môi trường tùy chỉnh `./tests/setup/application-environment.ts` (`name: 'application'`, `viteEnvironment: 'ssr'`, mở rộng từ `jsdom`) với `setupFiles: ['./tests/setup/client-config.ts']` và `server.deps.inline`, hỗ trợ cả bài kiểm thử React giả lập lẫn kiểm thử tích hợp thực tế với Node server trong cùng tiến trình |

### Lệnh CLI chẩn đoán và kiểm chứng ảnh chụp cô lập

Bên cạnh các bộ kiểm thử tự động, NocoBase 3 cung cấp sẵn các lệnh CLI chẩn đoán và kiểm chứng giao diện trực quan:

| Lệnh | Phạm vi và lưu ý |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | Kiểm tra `describeRoute()`, các schema có tên và `cliRoute({ action })` trên các route dùng `{ runToken: [] }` |
| `pnpm nocobase authorization check [--dir \| --json]` | Kiểm tra tĩnh quyền truy cập trang, định nghĩa tài nguyên, preset và các route guard |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | Kiểm tra schema cấu hình, phép nội suy biến môi trường và tùy chọn kiểm tra kết nối dịch vụ |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | Chẩn đoán sai lệch giữa bảng vật lý và bộ nhớ đệm siêu dữ liệu `database/<conn>/collections/`, có tùy chọn tự sửa |
| `pnpm nocobase locales check [--json]` | **Chỉ** so sánh tên tệp `*.ts` giữa `client/locales/` và `server/locales/`; không kiểm tra khóa dịch bị thiếu (độ phủ khóa dịch được kiểm tra bởi `tests/client/app-locale-coverage.test.ts`) |
| `pnpm nocobase plugin eject --status \| --check` | Liệt kê các đơn vị plugin đã `eject` và phát hiện sai lệch so với phiên bản gốc |
| `pnpm nocobase commands --json` | In danh mục lệnh CLI được phát hiện cùng nguồn cung cấp |
| `pnpm nocobase screenshot` | Khởi chạy một ứng dụng dev cô lập tạm thời (`NOCOBASE_DEV_ISOLATED=true`) và chụp ảnh màn hình theo `--widths`, `--locales`, `--themes`, `--serve`, `--setup`, `--script`, `--sample-data` và `--guest` |

## Máy chủ dev cục bộ và các chế độ gỡ lỗi

Chạy `pnpm dev` (gọi xuống `pnpm nocobase dev`) để có hot-reload full-stack trong quá trình phát triển hằng ngày. Để xem các trường log phía server và ghi nhật ký có cấu trúc, xem [Nhật ký (Logging)](server/logging.md).

### Hot reload full-stack, origin mạng LAN và chế độ proxy từ xa

Ở chế độ full-stack mặc định, `pnpm dev` điều phối ba thành phần:

1. **Máy chủ dev client Vite** (mặc định `127.0.0.1:5173`): Phục vụ các mô-đun HMR và proxy `/api` cùng `/ws` tới cổng đầu vào của server.
2. **Đầu vào connection-proxy Hono** (mặc định `127.0.0.1:13000`): Giữ cổng ổn định cho trình duyệt và đệm kết nối trong lúc backend khởi động lại.
3. **Worker server `tsx watch`** (cổng nội bộ `14000`): Tự khởi động lại khi có thay đổi trong `server/` và `database/` với `APP_SHUTDOWN_TIMEOUT_MS=4000` (nhỏ hơn ngưỡng `SIGKILL` 5 giây của `tsx watch`) để đóng kết nối gọn gàng.

Các hành vi runtime và cờ gỡ lỗi quan trọng:

- **Khóa đơn tiến trình**: `storage/.dev-server.lock` ngăn việc vô tình chạy hai máy chủ dev cùng lúc trên một thư mục; đặt `NOCOBASE_DEV_ALLOW_MULTIPLE=true` khi bạn chủ ý muốn chạy thêm phiên bản thứ hai.
- **Khởi động lại khi đổi cấu hình**: Sửa `.env` hoặc `.env.local` sẽ khởi động lại cả Vite và server; sửa `config.yml`, `package.json` hoặc tệp lockfile chỉ khởi động lại server. Điều khiển việc làm mới bộ nhớ đệm collection bằng `NOCOBASE_COLLECTIONS_REFRESH`.
- **Origin cục bộ và mạng LAN**: Chế độ dev tự động bổ sung `localhost` và `127.0.0.1` vào `BETTER_AUTH_TRUSTED_ORIGINS`. Khi xem thử từ thiết bị khác trong mạng LAN, hãy gắn địa chỉ host phù hợp và khai báo tường minh `APP_PUBLIC_ORIGIN` để tránh lỗi `403 INVALID_ORIGIN`:

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **Chế độ proxy từ xa (`PROXY_TARGET_URL`)**: Đặt `PROXY_TARGET_URL=https://staging.example.com` để phát triển client gắn với backend từ xa. Chế độ proxy bỏ qua server cục bộ và khóa dev, proxy `/api` cùng `/ws` (bao gồm cả WebSocket), viết lại `Origin`, `Referer` cùng `Domain`/`Path` của cookie, và nạp `#nocobase-runtime-config` từ HTML phía máy chủ từ xa.

### Khởi động nghiêm ngặt, theo dõi tệp dạng polling và dừng tiến trình an toàn

- **Khởi động nghiêm ngặt (`NOCOBASE_STRICT_STARTUP=true`)**: Tắt bộ theo dõi `.env`, `tsx watch`, connection proxy và các bộ theo dõi cấu hình/phụ thuộc, thoát ngay lập tức (`process.exit(1)`) nếu gặp lỗi khởi động — rất hữu ích cho các script kiểm tra nhanh trong CI.
- **Theo dõi tệp dạng polling (`CHOKIDAR_USEPOLLING=true` hoặc `1`)**: **Chỉ bật tường minh khi cần** (không có cơ chế tự động chuyển dự phòng) cho các mount thư mục của container hoặc hệ thống tệp mạng nơi `inotify` không hoạt động. Tinh chỉnh chu kỳ bằng `CHOKIDAR_INTERVAL` (mặc định `300` ms); bật polling sẽ tự động đặt `AGENT_ANNOTATIONS_ENABLED='false'`.
- **Dừng tiến trình dev an toàn**: Dùng `Ctrl+C` khi chạy ở foreground, hoặc gửi `SIGTERM` tới đúng PID đã xác minh. Tuyệt đối không chạy các lệnh diện rộng như `pkill -f` hay `killall` vì có thể giết nhầm máy chủ dev ở các worktree khác.

## Kiểm thử server, cơ sở dữ liệu và đa hệ quản trị

`@nocobase/app-testing/server` xuất lại (re-export) `@nocobase/db-testing/vitest`, nhờ đó các bài kiểm thử server và cơ sở dữ liệu đều import từ một điểm vào duy nhất.

### Sử dụng createAppTest và createDatabaseTest

- **`createAppTest()`**: Khởi chạy một ứng dụng cô lập hoàn chỉnh (route, xác thực, phân quyền, container và cơ sở dữ liệu) và tiêm sẵn các fixture như `fetch`, `database`, `expectCollection` cùng các tiện ích liên quan. Kiểm soát mức độ chia sẻ vòng đời bằng `scope: 'test' | 'file'`:

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('orders API', () => {
  test('từ chối yêu cầu ẩn danh với mã 401', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`**: Chạy kiểm thử cơ sở dữ liệu hoặc Repository mà không chịu chi phí tầng HTTP. Chế độ `isolation: 'schema'` (mặc định) chạy migration và seed trên cơ sở dữ liệu sạch cho từng bài kiểm thử và tự động cô lập các trường hợp `test.concurrent`; còn `isolation: 'none'` dùng chung một `DatabaseManager` trong toàn tệp. Bên dưới, `createTestDatabase({ template: true })` lưu đệm các bản mẫu SQLite đã chạy migration để bộ kiểm thử chạy nhanh.

### Kiểm thử migration, seed và các route đã eject

- **Kiểm chứng migration**: Dùng `describeMigration()` và `verifyMigration()` để xác nhận `up()` / `down()` cùng ảnh chụp lược đồ kết quả (xem [Migration](database/migrations.md)).
- **Bộ dữ liệu kiểm thử**: Đặt `APP_TEST_DATA=quality` hoặc `APP_TEST_DATA=perf` để nạp các bộ dữ liệu seed phong phú hơn (xem [Seed](database/seeds.md)).
- **Kiểm thử hồi quy cho route đã `eject`**: Với các API route của plugin được tiếp quản bằng `nocobase plugin eject`, gọi `requestOverriddenApiRoutesAnonymously()` để đảm bảo yêu cầu ẩn danh không vượt qua lớp xác thực và `testEjectableRoutes()` để đối chiếu tính nhất quán khi đăng ký (xem [Tùy chỉnh mã nguồn](../plugins/delivery/source-customization.md)).

### Chạy kiểm thử đa hệ quản trị và kiểm soát theo năng lực

Các bài kiểm thử xây dựng trên `@nocobase/app-testing/server` hoặc `@nocobase/db-testing` mặc định dùng SQLite và chuyển sang PostgreSQL, MySQL hoặc MariaDB thông qua `NOCOBASE_TEST_DB_DIALECT` cùng các biến môi trường kết nối tương ứng.

Kiểm soát hành vi đặc thù theo hệ quản trị bằng `testDatabaseCapabilities()` và `test.skipIf(...)` thay vì ghi cứng tên dialect:

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('trả về các cột vừa chèn qua RETURNING', async () => {
  // ...
});
```

Những người duy trì dialect phát triển các bộ chuyển đổi tầng thấp hơn cũng có thể dùng `@nocobase/db-testkit`; xem [Kết nối và dialect](database/connections-and-dialects.md).

## Kiểm thử thành phần client và lệnh CLI

### Kiểm thử giả lập và tích hợp thực trong cùng tiến trình với renderWithApp

`@nocobase/app-testing/client` cung cấp `renderWithApp()` và `answerApi()` cho hai chế độ:

1. **Kiểm thử client giả lập**: Truyền `fetch: answerApi(...)` để giả lập các endpoint `/api/*` và kiểm chứng kiểm tra biểu mẫu, khả năng hiển thị theo `useCan()` và danh sách `toasts()`.
2. **Kiểm thử tích hợp với server thật trong cùng tiến trình**: Nhờ `application-environment.ts`, bạn có thể truyền thẳng một `server: testApp` thật (tạo từ `createTestApp()`) cùng `cookie` phiên vào `renderWithApp()` để kiểm thử trọn luồng từ React xuống cơ sở dữ liệu mà không cần mở socket mạng hay trình duyệt:

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('tải danh sách đơn hàng và hiển thị phản hồi toast', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### Kiểm thử lệnh ứng dụng với bindTestAppCommand

Đặt các bài kiểm thử CLI trong `tests/cli/` và dùng `createTestAppConfig()`, `bindTestAppCommand()` cùng `runAppCommand()` từ `@nocobase/app-testing/cli`. `bindTestAppCommand()` đã tự động cấu hình `configPath`, `storageDir` và `consoleLogStream: 'stderr'` — không tự gọi nối `loadRuntime()` thủ công. Xem [Viết lệnh ứng dụng](cli/app-commands.md) để tham khảo ví dụ kiểm thử đầy đủ.

## Kiểm thử end-to-end với Playwright và các lỗi thường gặp

Các bài kiểm thử trình duyệt end-to-end nằm trong `tests/playwright/*.test.ts` và được cấu hình tại `playwright.config.ts` (`workers: 1`, `timeout: 120_000` ms), bao phủ đầy đủ luồng chuyển hướng đăng nhập, tải lên/tải xuống tệp, cập nhật WebSocket thời gian thực và kiểm tra hồi quy giao diện.

Lưu ý các lỗi thường gặp sau:

- **Vượt qua âm thầm với `passWithNoTests`**: Khi bật `passWithNoTests: true` hoặc cờ `--pass-with-no-tests`, việc gõ sai đường dẫn tệp kiểm thử sẽ khớp 0 bài test nhưng vẫn thoát với mã `0`. Luôn kiểm tra số bài kiểm thử thực tế đã chạy khi nhắm vào một tệp đơn lẻ.
- **Kiểm tra khởi chạy với cấu hình tối giản**: `tests/server/app-server.test.ts` khởi chạy server với tập plugin tối thiểu để đảm bảo mã lõi vẫn vận hành ổn định khi thiếu các dịch vụ tùy chọn như `authorizationToken`. Luôn kiểm tra các token tùy chọn trong container bằng `app.container.has(token)`.
- **Kiểm tra hợp đồng dự án**: `tests/project/` giám sát `config.example.yml`, các phần ghi đè plugin và các ràng buộc bất biến của bản build. Sau khi sửa schema cấu hình hoặc script build, hãy chạy `pnpm check` hoặc chạy lại `tests/project/` song song với các bước kiểm tra trong [Build](build.md).

## Tài liệu liên quan

- Xác minh sản phẩm `dist/`, gói phụ thuộc native và nâng cấp bản mẫu: [Build](build.md)
- Viết kiểm thử migration hai chiều (`describeMigration`) và kiểm tra tính bất biến của seed: [Migration cơ sở dữ liệu](database/migrations.md), [Seed và dữ liệu mẫu](database/seeds.md)
- Kiểm thử route tùy chỉnh, cấp độ xác thực và ranh giới phân quyền: [Định tuyến](server/routes.md), [Phân quyền](server/authorization.md)
- Thực hành kiểm thử cho plugin và danh sách kiểm tra trước khi phát hành: [Phát triển plugin › Kiểm thử](../plugins/delivery/testing.md)
