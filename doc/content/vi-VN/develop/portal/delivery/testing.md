---
title: Kiểm thử
metaDescription: "Viết kiểm thử đa tầng cho portal NocoBase 3: lệnh kiểm tra từ thư mục gốc ứng dụng và chạy Vitest có mục tiêu, kiểm thử tích hợp route server, phân quyền và hợp đồng OpenAPI với createAppTest, kiểm thử migration và seed cài đặt, kiểm thử client usePortalApi, cùng danh sách kiểm tra vòng đời, lưu trữ và đầu cuối."
---

Đạt kiểm tra ở cấp gói, đăng ký portal vào ứng dụng chủ và chứng minh luồng người dùng đầu cuối thực tế tương ứng với ba tầng xác minh độc lập. Trang này trình bày các nội dung xác minh đặc thù của portal: các lệnh kiểm tra từ thư mục gốc ứng dụng, kiểm thử tích hợp route server và kiểm soát truy cập năm tầng, kiểm thử migration cơ sở dữ liệu cùng seed cài đặt, kiểm thử `usePortalApi()` và namespace dịch thuật phía client, cũng như danh sách kiểm tra vòng đời và đầu cuối. Để xem fixture kiểm thử plugin/ứng dụng chung và công cụ đa dialect, hãy tham khảo [Kiểm thử plugin](../../plugins/delivery/testing.md) và [Kiểm thử ứng dụng](../../app/testing.md).

## Các lệnh kiểm tra thiết yếu và chạy kiểm thử có mục tiêu

Chạy các lệnh sau từ thư mục gốc của ứng dụng chủ để xác thực gói portal, khai báo phân quyền, hợp đồng OpenAPI và bản build production đầy đủ:

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint, format:check, typecheck, test và build
pnpm nocobase authorization check                    # xác thực khai báo tài nguyên/thao tác của portal và ứng dụng
pnpm nocobase openapi check --all                    # xác thực hợp đồng OpenAPI và schema cho /api/portals/<key>/*
pnpm build                                           # xác minh bản build ứng dụng production đầy đủ kèm mọi portal
```

Mỗi lệnh xác minh một tầng riêng biệt:

- `pnpm --filter @nocobase/app-portal-<name> check`: chạy lint, kiểm tra định dạng, kiểm tra kiểu TypeScript, kiểm thử đơn vị/tích hợp và biên dịch (bao gồm `nocobase-db-manifests`).
- `pnpm nocobase authorization check`: xác minh tài nguyên nghiệp vụ portal khai báo trên `portalSurface(PORTAL_ID)`, phụ thuộc thao tác, phạm vi truy cập bản ghi và quyền trang (xem [Phân quyền và ranh giới](../permissions-and-isolation.md)).
- `pnpm nocobase openapi check --all`: xác minh khai báo `describeRoute`, độ phủ route, tính duy nhất của tiền tố `operationId` dạng camelCase và tính hợp lệ của schema trên toàn bộ endpoint ứng dụng và portal (xem [Mở rộng Server](../extensions/server.md) và [Tham chiếu HTTP API](../../reference/http-api.md)).
- `pnpm build`: chứng minh bundle client, export server và manifest cơ sở dữ liệu đóng gói trơn tru vào đầu ra `dist/` của ứng dụng chủ.

Giữ nguyên sự tách biệt dự án Node và jsdom trong `vitest.config.ts` được tạo sẵn, đồng thời import fixture từ `@nocobase/app-testing` qua các đường dẫn con `/server`, `/client` hoặc `/cli`:

| Thư mục | Môi trường và điểm vào | Trọng tâm kiểm thử portal |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | Áp dụng/hoàn tác `database/main/migrations/` trên các dialect và tính lũy đẳng của `seedPortalInstallation` |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createAppTest()` (`scope: 'test'`) cho trạng thái cài đặt, công tắc tổng, thao tác nghiệp vụ, chính sách cấp dòng và OpenAPI |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` và `answerApi()` cho `usePortalApi()`, phân loại lỗi truy cập và chuỗi bản dịch `NamespaceScope` |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()` và `runAppCommand()` khi portal bổ sung các lệnh `./cli` tùy chọn |
| `tests/playwright/` của ứng dụng chủ | Trình duyệt thực, `@playwright/test` | Đăng nhập thực tế, truy cập trực tiếp URL lồng nhau, tải lại trình duyệt, đường dẫn gốc (base path), thanh bên máy tính và ngăn kéo di động |

Chạy các bộ kiểm thử Vitest theo mục tiêu từ thư mục gốc ứng dụng (giữ các bộ kiểm thử cơ sở dữ liệu, server và CLI chạy tuần tự để tránh ảnh hưởng trạng thái chéo giữa các tệp):

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## Kiểm thử tích hợp route server, phân quyền và OpenAPI của portal

### Phụ thuộc kiểm thử và cô lập fixture

Thêm các gói sau vào `devDependencies` trong `package.json` của gói portal:

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

Trong `tests/server/routes.test.ts`, khởi chạy factory `createStandaloneServer` thực của ứng dụng chủ thông qua `createAppTest()` từ `@nocobase/app-testing/server` với `scope: 'test'`. Portal mới sinh ra bắt đầu ở trạng thái chưa cài đặt; đặt `scope: 'test'` sẽ cấp một cơ sở dữ liệu cô lập cho từng test để việc cài đặt hay cấp quyền portal ở một kịch bản không bao giờ rò sang kịch bản kế tiếp. Đăng nhập tài khoản kiểm thử bằng `signIn` và `DEFAULT_ADMIN_CREDENTIALS` từ `@nocobase/app-plugin-authentication/testing`.

### Hàm trợ giúp cài đặt và cấp quyền portal

Kiểm thử tích hợp portal cần hai hàm trợ giúp đặc thù: cài đặt portal đi qua khóa vòng đời thực (`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`) và cấp cho người dùng kiểm thử `portalAccess(id)` kèm các thao tác nghiệp vụ cần thiết:

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry: /portals/<key>; API là /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** Portal mới tạo bắt đầu ở trạng thái chưa cài đặt; cài đặt qua khóa vòng đời thực. */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** Cấp cho người dùng công tắc tổng của portal cùng các thao tác nghiệp vụ tùy chọn. */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// Trong kiểm thử, chỉ cấp công tắc tổng hoặc bổ sung thao tác nghiệp vụ cụ thể:
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> Cả `request()` từ `createAppTest` lẫn `fetch()` trên client trả về từ `signIn()` đều phân giải đường dẫn tương đối theo gốc `/api` của ứng dụng: `${entry}/materials` gọi `/api/portals/<key>/materials`, còn `/swagger` lấy tài liệu OpenAPI trực tiếp.

### Các kịch bản kiểm thử bắt buộc và kiểm chứng hợp đồng OpenAPI

Tệp `tests/server/routes.test.ts` của mọi portal nên bao phủ tối thiểu năm kịch bản kiểm soát truy cập HTTP sau cùng bước kiểm chứng hợp đồng OpenAPI:

| STT | Kịch bản | Mã trạng thái và kiểm chứng kỳ vọng |
| --- | --- | --- |
| 1 | Bên gọi chưa xác thực | `401` với `error.domain === 'portalCenter'` và `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | Bên gọi đã đăng nhập nhưng portal chưa cài đặt | `404` với `error.domain === 'portalCenter'` và `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | Bên gọi đã đăng nhập trên portal đã cài đặt nhưng thiếu công tắc tổng | `403` với `error.domain === 'portalCenter'` và `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | Bên gọi có công tắc tổng nhưng thiếu thao tác nghiệp vụ | `403` (bị chặn bởi `authz.guard(...)` trên route) |
| 5 | Bên gọi có cả công tắc tổng lẫn thao tác nghiệp vụ | `200`, với các bản ghi trả về bị giới hạn đúng theo chính sách cấp dòng (`withPolicy`) |
| 6 | Độ phủ route OpenAPI và tính hợp lệ của schema | Cả `findUndeclaredApiRoutes(app)` và `findApiDocumentSchemaProblems(document)` đều trả về `[]` |

Ví dụ kiểm chứng hợp đồng OpenAPI (đọc tài liệu trực tiếp từ `GET /swagger`):

```ts
test('declares every portal route and valid OpenAPI schemas', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## Kiểm thử cơ sở dữ liệu, client và CLI

### Migration cơ sở dữ liệu và seed cài đặt

Dùng `describeMigration` và `createDatabaseTest` từ `@nocobase/app-testing/server` trên `database/main/migrations/` (và mọi thư mục kết nối định danh bổ sung) để kiểm thử migration chạy linh hoạt trên nhiều hệ quản trị thay vì ghi cứng kết nối SQLite (xem [Mở rộng cơ sở dữ liệu](../extensions/database.md)):

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **Xác minh đa dialect**: mặc định kiểm thử chạy trên một cơ sở dữ liệu SQLite cô lập. Trước khi triển khai lên PostgreSQL hoặc một dialect được hỗ trợ khác, chuyển đổi dialect kiểm thử bằng biến môi trường:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **Xác minh tính lũy đẳng của `seedPortalInstallation`**: khi chạy lại `database/main/seeds/portal_<id>_installation.ts` trong kiểm thử cơ sở dữ liệu, khẳng định rằng lần chạy đầu tiên chèn một dòng ban đầu `installed: false` còn các lần chạy tiếp theo không bao giờ ghi đè một dòng `portalInstallations` đã tồn tại (như `installed: true` hay `enabled: false`).

### Thành phần Client, `usePortalApi()` và namespace dịch thuật

Dùng `renderWithApp()` và `answerApi()` từ `@nocobase/app-testing/client` để chạy thử trên plugin client, router và runtime i18n thực của portal (xem [Mở rộng Client](../extensions/client.md) và [Mở rộng đa ngôn ngữ](../extensions/i18n.md)):

- **Đường dẫn và khóa bộ nhớ đệm của `usePortalApi()`**: kiểm chứng các yêu cầu gửi qua `usePortalApi()` phân giải thành `portals/<key>/...` tính tương đối theo `/api` (tức `/api/portals/<key>/...`) và `api.portalQueryKey(...)` sinh ra `['portal', key, userId, ...parts]`. Vì `usePortalApi()` đọc ID người dùng đang đăng nhập, hãy bọc các bài kiểm thử thành phần độc lập trong `<AuthenticationProvider>` và đăng ký một bản giả lập `authenticationClientToken` qua `services`.
- **Phân loại bằng `isPortalAccessFailure`**: xác minh các lỗi từ bộ điều phối (`401 PORTAL_AUTHENTICATION_REQUIRED`, `403 PORTAL_ACCESS_DENIED`, `404 PORTAL_NOT_AVAILABLE` thuộc `domain: 'portalCenter'`) được phân loại là lỗi truy cập portal do `PortalGate` xử lý, còn các từ chối từ route nghiệp vụ vẫn ở lại bên trong trang đang hiển thị.
- **Bản dịch trong `NamespaceScope`**: các thành phần bên trong `PortalLayout` tự động phân giải namespace của portal qua `<NamespaceScope>`; khi kiểm thử thành phần bên ngoài `PortalLayout`, truyền `namespace: manifest.name` và `locale` mục tiêu vào `renderWithApp()`. Đặt các câu lệnh `expect(...)` bên ngoài callback `answerApi()` để lỗi kiểm chứng không bị biến thành phản hồi HTTP 500.

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('calls /api/portals/<key>, applies portal namespace, and classifies access failures', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'en-US',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### Kiểm thử lệnh CLI

Khung `minimal` từ `@nocobase/create-portal` mặc định không sinh `./cli`. Khi portal bổ sung lệnh CLI (xem [Mở rộng CLI](../extensions/cli.md)), hãy kiểm thử các lớp lệnh production trong `tests/cli/` bằng `bindAppCommand()` và `runAppCommand()` từ `@nocobase/app-testing/cli` để kiểm chứng cấu trúc JSON (`--json`), xác thực tham số và mã thoát — kết hợp thêm `bindTestAppCommand()` và `createTestAppConfig()` khi lệnh cần mở ứng dụng có kết nối cơ sở dữ liệu. Để xem các fixture tổng quát cho mọi tầng, hãy tham khảo [Kiểm thử plugin](../../plugins/delivery/testing.md) và [Kiểm thử ứng dụng](../../app/testing.md).

## Danh sách kiểm tra vòng đời, lưu trữ và đầu cuối

Bên cạnh các bài kiểm thử tự động, hãy kiểm chứng hành vi runtime thực tế bất cứ khi nào có thay đổi về vòng đời cài đặt, tầng lưu trữ hoặc bố cục giao diện.

### Vòng đời và phụ thuộc giữa các portal

Thực thi trọn vẹn luồng vòng đời trên một ứng dụng dùng thử (không bao giờ gỡ cài đặt một portal đang hoạt động của người dùng chỉ để làm danh sách kiểm tra):

- Chạy chuỗi cài đặt → truy cập bình thường → tắt hoặc gỡ cài đặt → API nghiệp vụ bị từ chối → cài đặt lại, xác nhận dữ liệu nghiệp vụ và thiết lập hiện có vẫn nguyên vẹn sau khi cài đặt lại.
- Khi khai báo `dependencies` giữa các portal (xem [Mở rộng Server](../extensions/server.md)), xác nhận việc cài đặt portal phụ thuộc sẽ thất bại trước khi portal tiên quyết được cài đặt, và portal phụ thuộc đang cài đặt sẽ chặn thao tác gỡ cài đặt portal tiên quyết.
- Khi cấp phát bộ hẹn giờ, listener hoặc kết nối bền bỉ trong `start(onStop)` (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)), xác nhận chúng được giải phóng sạch sẽ theo thứ tự LIFO khi gỡ cài đặt và khi tắt server êm ái.

### Lưu trữ và ranh giới dữ liệu

Chạy migration và seed trên cơ sở dữ liệu kiểm thử — không bao giờ dùng dữ liệu production làm fixture kiểm thử:

- Xác minh luồng tạo mới → tải lại trình duyệt → đọc lại để đảm bảo dữ liệu ghi vẫn tồn tại sau khi làm mới trang.
- Xác minh bằng một vai trò nghiệp vụ thông thường (không dùng `root`) và một API key giới hạn phạm vi rằng các bản ghi bị cấm và các trường hạn chế không thể bị đọc hoặc sửa đổi (xem [Phân quyền và ranh giới](../permissions-and-isolation.md)).
- Khi triển khai production trên PostgreSQL hoặc dialect khác, kiểm chứng lại việc áp dụng/hoàn tác migration và các truy vấn chính trên đúng dialect mục tiêu.

### Định tuyến frontend, bố cục và kiểu dáng

Kiểm chứng hành vi trên trình duyệt thực cho các thay đổi giao diện portal (xem [Mở rộng Client](../extensions/client.md)):

- **Định tuyến và tải lại trang**: nhập trực tiếp URL của các route lồng nhau, tải lại toàn trình duyệt và điều hướng qua lại giữa trang chủ với trang con đều thành công — kể cả khi triển khai dưới một `APP_BASE_PATH` khác gốc.
- **Bố cục thích ứng và thanh điều hướng**: thanh bên thu gọn trên máy tính và ngăn kéo di động đóng mở mượt mà; các mục menu không được phép vẫn ẩn và việc truy cập trực tiếp URL của chúng bị chặn.
- **Đa ngôn ngữ, trình chuyển portal và thanh tiêu đề dùng chung**: tiêu đề và mô tả theo ngôn ngữ hiển thị đúng, `<PortalSwitcher />` chuyển đổi giữa các portal ổn định, và các thao tác thanh tiêu đề dùng chung khớp với cấu hình `headerActions`.
- **Phạm vi quét lớp Tailwind**: nếu trang hoặc thành phần mới bị thiếu kiểu dáng Tailwind, xác nhận cấu hình quét mã nguồn Tailwind của ứng dụng chủ đã bao gồm `packages/app-portal-*`.

Khi mọi kiểm thử và bước kiểm tra runtime đều đạt, hãy tiếp tục sang [Build và xuất bản](build-and-publish.md).

## Tài liệu liên quan

- Build, kiểm tra gói lưu trữ, phát hành portal dùng chung và đồng bộ Skills portal: [Build và xuất bản](build-and-publish.md)
- Ranh giới phân quyền và các chuyển trạng thái vòng đời portal cần kiểm thử: [Phân quyền và ranh giới](../permissions-and-isolation.md), [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)
- Các tầng kiểm thử plugin chung và thực hành trước khi bàn giao: [Phát triển plugin › Kiểm thử](../../plugins/delivery/testing.md)
