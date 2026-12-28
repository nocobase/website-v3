---
title: Tùy biến mã nguồn
metaDescription: "Cho phép ghi đè an toàn các trang và API của plugin NocoBase 3 bằng nocobase plugin eject thông qua manifest nocobase.ejectable trong package.json, các export công khai page-kit và route-kit, quy tắc đóng gói mã nguồn cùng kiểm tra validateEjectableManifest() và testEjectableRoutes()."
---

Sau khi một plugin khai báo các đơn vị có thể eject, ứng dụng sử dụng plugin đó có thể chạy `pnpm nocobase plugin eject` để sao chép mã nguồn của riêng một trang hoặc một API endpoint vào `client/overrides/` hoặc `server/overrides/` và tùy biến theo nhu cầu mà không cần fork toàn bộ plugin. Các trang, service, mô hình dữ liệu còn lại của plugin và các lần nâng cấp phiên bản sau này vẫn tiếp tục lấy từ gói đã cài đặt.

## Cơ chế hoạt động và các hợp đồng tương thích

Khi một ứng dụng sử dụng chạy `pnpm nocobase plugin eject <plugin> <unit>`, CLI sẽ ghi một dòng tiêu đề nguồn gốc ở dòng đầu tiên của tệp được sao chép (ghi lại tên gói gốc, phiên bản, đường dẫn mã nguồn, 12 ký tự đầu của mã băm SHA-256 và tên đơn vị), đồng thời sinh lại `client/overrides/index.ts` hoặc `server/overrides/index.ts`:

```bash
pnpm nocobase plugin eject <plugin> --list     # Liệt kê các đơn vị có thể eject do plugin khai báo
pnpm nocobase plugin eject <plugin> <unit>     # Eject một trang hoặc một API endpoint đơn lẻ
pnpm nocobase plugin eject --status            # Kiểm tra các bản sao đã eject và thay đổi phiên bản từ gói gốc
pnpm nocobase plugin eject --check             # Xác minh tính nhất quán của đăng ký ghi đè
```

Để đảm bảo mã nguồn sau khi eject chạy được ngay trong ứng dụng sử dụng và gộp thay đổi trơn tru sau khi nâng cấp plugin, plugin cần giữ vững ba hợp đồng:

- **Sao chép là chạy được ngay**: mọi tệp trong manifest đều vượt qua kiểm tra kiểu và chạy được ngay sau khi sao chép vào cây thư mục ứng dụng mà không phải chỉnh tay đường dẫn import.
- **Giữ logic dùng chung trong các export công khai**: đặt phần tải dữ liệu, quản lý trạng thái, lược đồ Zod, bộ bảo vệ phân quyền và ánh xạ lỗi trong các subpath export công khai của plugin để bản sao đã eject tự động thừa hưởng các bản sửa lỗi khi nâng cấp plugin.
- **Hợp đồng tương thích công khai**: khóa tên đơn vị trong manifest, phương thức HTTP và đường dẫn endpoint, cùng các biểu tượng công khai được tệp đơn vị import đều thuộc hợp đồng công khai. Phá vỡ chúng sẽ gây lỗi build hoặc lỗi lúc chạy trên các ứng dụng đã eject các đơn vị đó.

## Khai báo `nocobase.ejectable` trong `package.json`

Khai báo các trang và API route cho phép tùy biến dưới `nocobase.ejectable` trong tệp `package.json` của plugin:

- **`nocobase.ejectable.client`**: ánh xạ từng `name` của Client route đã đăng ký tới một đường dẫn mã nguồn tương đối từ gốc plugin nằm trong `client/` (`.ts`, `.tsx`, `.js` hoặc `.jsx`, tuyệt đối không phải `.d.ts`). Tên đơn vị phải là định danh hợp lệ (phía client cho phép dấu gạch ngang); nhiều route liên quan (như trang tạo và trang sửa) có thể trỏ tới cùng một tệp mã nguồn.
- **`nocobase.ejectable.server`**: ánh xạ `operationId` OpenAPI của từng endpoint tới một đường dẫn mã nguồn tương đối từ gốc plugin nằm trong `server/`. Tên đơn vị phải là định danh JavaScript hợp lệ (**không có dấu gạch ngang**), vì tệp chỉ mục server overrides mà ứng dụng sinh ra sẽ dùng chính tên đó làm tên biến import.
- Trong cùng một plugin, tên đơn vị không được trùng nhau giữa hai phía `client` và `server`.

```json
{
  "name": "@my-company/app-plugin-announcements",
  "nocobase": {
    "ejectable": {
      "client": {
        "announcementsList": "client/pages/announcements/list.tsx",
        "announcementDetail": "client/pages/announcements/detail.tsx"
      },
      "server": {
        "announcementsList": "server/routes/announcements/list.ts",
        "announcementsCreate": "server/routes/announcements/create.ts"
      }
    }
  }
}
```

## Quy tắc viết mã nguồn có thể eject

`validateEjectableManifest()` phân tích tĩnh các tệp được liệt kê bằng bộ phân tích AST mà không chạy mã plugin và không yêu cầu cài đặt phụ thuộc trước. Mọi tệp khai báo là có thể eject đều phải đáp ứng bốn quy tắc sau.

### Server: mỗi tệp một endpoint

Mỗi tệp trong `nocobase.ejectable.server` phải export mặc định một đóng góp `defineApiRoutes(({ container }) => new Hono()...)` và **chỉ đăng ký duy nhất một endpoint**:

- Viết đầy đủ đường dẫn bên dưới `/api` (ví dụ `/announcements` hoặc `/announcements/:id`).
- Gắn trực tiếp mọi middleware ngay trong lời gọi phương thức endpoint (`.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`), đặt các lớp bảo vệ xác thực và phân quyền lên đầu (trừ các endpoint chủ đích công khai).
- **Không bao giờ gọi `.use()`** và không đăng ký route đại diện (wildcard); cho phép gắn một bộ xử lý `.onError()` ở cấp router.
- Giữ `server/routes/index.ts` là một mảng có thứ tự các đóng góp route, gắn các đường dẫn cố định (như `/announcements/options`) trước các đường dẫn tham số hóa ngang cấp (`/announcements/:id`).

```ts
// server/routes/announcements/list.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  AnnouncementSchema,
  guardAnnouncements,
  handleAnnouncementApiError,
  ListAnnouncementsQuery,
  requireSignIn,
} from '@my-company/app-plugin-announcements/server/route-kit';
import { announcementServiceToken } from '@my-company/app-plugin-announcements/server/tokens';

const announcementsList: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const service = container.resolve(announcementServiceToken);
    return new Hono()
      .onError(handleAnnouncementApiError)
      .get(
        '/announcements',
        requireSignIn(container, { scopedKeys: true }),
        guardAnnouncements(container, 'view'),
        describeRoute({
          tags: ['Announcements'],
          summary: 'List announcements',
          operationId: 'announcementsList',
          responses: {
            200: listResponse(AnnouncementSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListAnnouncementsQuery),
        async (context) => {
          const query = context.req.valid('query');
          const result = await service.list(query);
          return context.json({
            data: result.items,
            meta: { total: result.total },
          });
        },
      );
  });

export default announcementsList;
```

### Client: giữ trang là lớp lắp ghép gọn nhẹ

Chuyển phần gọi dữ liệu, trạng thái gửi biểu mẫu, logic xác thực và các khối tái sử dụng vào các hook và component được export công khai. Giữ bản thân tệp trang chỉ đảm nhận việc lắp ghép các mô-đun đó và export mặc định component trang, đồng thời chừa sẵn điểm mở rộng trên hook (như nối thêm cột hoặc truyền `extraFields` / `validate`).

### Import theo tên gói và tái sử dụng `page-kit` cùng `route-kit`

Khi một tệp được sao chép vào cây thư mục ứng dụng, các đường dẫn tương đối trỏ tới mô-đun nội bộ của plugin sẽ hỏng ngay lập tức:

- **Không dùng import tương đối nội bộ**: import các năng lực dùng chung từ các subpath công khai của plugin bằng đầy đủ tên gói (thường là `<package>/client` hoặc `<package>/client/page-kit` ở phía client, và `<package>/server/route-kit` cùng `<package>/server/tokens` ở phía server). Export lược đồ request và response dưới dạng đối tượng Zod để ứng dụng có thể mở rộng trường bằng `.extend()`.
- **Chỉ dùng bí danh `#` ở phía client**: trang client có thể import các mô-đun dùng chung `#components/*`, `#hooks/*` và `#lib/*` của ứng dụng. Tệp route server tuyệt đối không được import bí danh `#` (bộ kiểm tra sẽ báo lỗi `server-package-import`), vì ứng dụng không cung cấp bí danh `#` ở phía server.
- Nếu một tệp dùng import tương đối trỏ đúng vào một tệp điểm vào công khai của chính gói đã khai báo trong `exports`, lệnh `plugin eject` sẽ tự động viết lại sang tên gói khi sao chép. Dù vậy, hãy viết thẳng import bằng tên gói để mã nguồn plugin và bản sao đã eject hoàn toàn đồng nhất.

### Khai báo tường minh namespace dịch thuật

Bất kỳ component trang nào tự hiển thị chuỗi đã dịch đều phải truyền tường minh tên gói plugin làm namespace cho `useTranslation()`:

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

Khi một trang đã được sao chép vào `client/overrides/` của ứng dụng, namespace mặc định của nó không còn suy ra được từ đường dẫn thư mục nữa; truyền namespace tường minh giúp bản dịch nạp chính xác và được bộ kiểm tra ngôn ngữ của ứng dụng nhận diện. Các trang chỉ lắp ghép component con hoặc chuyển hướng mà không tự hiển thị văn bản thì không cần gọi `useTranslation()`.

### Các ranh giới route không phù hợp để mở eject

Tất cả các trang nghiệp vụ và endpoint nghiệp vụ `/api` chuẩn đều nên đưa vào `nocobase.ejectable`. Chỉ các route nâng cấp WebSocket tầng thấp, bộ điều phối động lúc chạy, callback giao thức OAuth/OIDC gốc và endpoint phục vụ tài nguyên build tĩnh mới nên loại trừ khỏi `nocobase.ejectable.server`.

## Quy tắc đóng gói cho mã nguồn và `dist`

Khi đóng gói và phát hành một plugin khai báo `nocobase.ejectable`, hãy đóng gói mã nguồn `client/` và `server/` song song với `dist/` đã biên dịch, đồng thời **luôn loại trừ mã nguồn `database/`**:

| Trường trong `package.json` | Yêu cầu cho plugin có thể eject |
| --- | --- |
| `files` | Bao gồm `"client"`, `"server"` và `"dist"` (cùng `"shared"` và `"skills"` nếu cần), loại trừ `"!dist/client/**/*.js"` và `"!dist/client/**/*.js.map"`; **luôn loại trừ `"database"` và `"CHANGELOG.md"`** |
| `exports` | Các điểm vào mã nguồn phát triển (`./server`, `./server/route-kit`, `./client`, `./client/page-kit`, `./package.json`) |
| `publishConfig.exports` | Mỗi mục `./client*` giữ `./dist/client/...d.ts` cho `types` và trỏ `import` tới mã nguồn `./client/...ts`; mỗi mục `./server*` trỏ cả `types` lẫn `import` tới đầu ra biên dịch `./dist/server/...` |
| `imports` và `publishConfig.imports` | Ánh xạ `#components/*`, `#hooks/*` và `#lib/*` tới `./client/.../*.js` để việc phân giải mô-đun nhất quán giữa workspace và gói đã cài đặt |

```json
{
  "files": [
    "client",
    "server",
    "shared",
    "dist",
    "!dist/client/**/*.js",
    "!dist/client/**/*.js.map",
    "README.md",
    "skills"
  ],
  "publishConfig": {
    "access": "public",
    "exports": {
      "./server": {
        "types": "./dist/server/index.d.ts",
        "import": "./dist/server/index.js"
      },
      "./server/route-kit": {
        "types": "./dist/server/route-kit.d.ts",
        "import": "./dist/server/route-kit.js"
      },
      "./client": {
        "types": "./dist/client/index.d.ts",
        "import": "./client/index.ts"
      },
      "./client/page-kit": {
        "types": "./dist/client/page-kit.d.ts",
        "import": "./client/page-kit.ts"
      },
      "./package.json": "./package.json"
    }
  }
}
```

> **Vì sao mã nguồn `server/` có thể đóng gói còn mã nguồn `database/` bắt buộc loại trừ**: runtime phía server không còn quét thư mục `server/` theo đường dẫn hệ thống tệp, nên mã nguồn `server/` được đóng gói chỉ phục vụ thao tác sao chép của `nocobase plugin eject` và không che khuất `dist/server/`. Ngược lại, migration và seed cơ sở dữ liệu vẫn được nạp theo đường dẫn tương đối từ `baseDir`, do đó gói phát hành chỉ được chứa bản đã biên dịch `dist/database/` cùng `.manifest.json`.

## Kiểm tra tự động

Kết hợp `validateEjectableManifest()` và `testEjectableRoutes()` trong kiểm thử của plugin để bảo vệ đồng thời quy tắc manifest tĩnh và tính an toàn truy cập ẩn danh của từng endpoint:

```ts
// tests/server/ejectable.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { describe, expect, it } from 'vitest';
import packageMetadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/plugin.js';

describe('ejectable units', () => {
  it('passes static ejectable manifest validation', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // Gắn riêng từng endpoint có thể eject và xác minh yêu cầu ẩn danh không thể vượt qua xác thực để chạm vào service nghiệp vụ
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` trả về các mã lỗi có cấu trúc sau:

| Mã lỗi | Ý nghĩa |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | Thiếu `nocobase.ejectable`, nhóm phía không hợp lệ, tên đơn vị không hợp lệ hoặc trùng lặp giữa hai phía, hoặc đường dẫn tệp vượt phạm vi |
| `file-missing` / `file-unreadable` | Tệp được liệt kê không tồn tại hoặc có lỗi cú pháp |
| `relative-import` | Tệp chứa import tương đối không trỏ tới điểm vào công khai |
| `server-package-import` | Tệp server có thể eject import một bí danh `#` |
| `server-use` | Tệp server có thể eject gọi `.use()` thay vì gắn trực tiếp middleware trên một endpoint duy nhất |

## Tài liệu liên quan

- Quy tắc eject và ghi đè phía ứng dụng: [Routes](../../app/server/routes.md), [Trang và menu](../../app/client/pages-and-menus.md), [Tài liệu tham khảo CLI](../../reference/cli.md)
- Kiểm thử và phát hành plugin: [Kiểm thử](testing.md), [Build và phát hành](build-and-publish.md)
