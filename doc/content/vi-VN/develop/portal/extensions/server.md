---
title: Mở rộng Server
metaDescription: "Xây dựng gói server cho portal NocoBase 3 quanh defineServerPlugin, đăng ký portal và tài nguyên phân quyền trong PortalProvider, cung cấp API nghiệp vụ dưới /api/portals/<key> bằng definePortalApiRoutes, và cộng tác giữa các portal với ServiceToken và phụ thuộc vòng đời."
---

Tầng server của một portal tái sử dụng container plugin server, hệ thống định tuyến và runtime bất đồng bộ tiêu chuẩn của NocoBase 3, đồng thời bổ sung các hợp đồng riêng của portal cho việc đăng ký vào trung tâm portal, không gian điều phối `/api/portals/<key>`, bề mặt phân quyền và cơ chế cộng tác giữa các portal. Để tìm hiểu năng lực plugin server chung, hãy xem [Mở rộng Server](../../plugins/extensions/server.md), [Route và API](../../app/server/routes.md) và [Tham chiếu HTTP API](../../reference/http-api.md); về phân quyền, tác vụ cơ sở dữ liệu và lời gọi từ trình duyệt, hãy xem [Phân quyền và ranh giới](../permissions-and-isolation.md), [Mở rộng cơ sở dữ liệu](database.md) và [Mở rộng Client](client.md).

## Điểm vào server và đăng ký portal

### Định nghĩa điểm vào `server/plugin.ts`

Khai báo tĩnh các đóng góp phía server của portal trong `server/plugin.ts` bằng `defineServerPlugin`, rồi xuất lại định nghĩa đó làm export mặc định từ `server/index.ts`:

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

- `packageName` phải khớp với `name` trong `package.json`, dùng để định danh cả portal lẫn chủ sở hữu các tài nguyên runtime của portal.
- `baseDir` luôn dùng `path.resolve(import.meta.dirname, '..')`, trỏ tới thư mục gốc gói ở chế độ mã nguồn và trỏ tới `dist/` trong bản biên dịch `dist/server/plugin.js`.
- Ngoài việc đăng ký portal và route portal, một portal có thể tái sử dụng mọi tính năng plugin server chuẩn — bao gồm DI container, tác vụ nền và consumer hàng đợi đăng ký qua `serviceProviders`, `locales` phía server và khai báo phân mục cấu hình (xem [Mở rộng Server](../../plugins/extensions/server.md), [Mở rộng cơ sở dữ liệu](database.md), [Mở rộng cấu hình](configuration.md) và [Mở rộng đa ngôn ngữ](i18n.md)).
- Trong `server/plugins.ts` của ứng dụng chủ, luôn đăng ký các gói portal **sau** `@nocobase/app-plugin-multi-portal/server`; nếu không, bước phân giải `portalCenterServiceToken` sẽ thất bại lúc khởi động.

### Đăng ký portal và tài nguyên nghiệp vụ trong `PortalProvider`

Trong `server/providers/portal-provider.ts`, `PortalProvider` đăng ký định nghĩa portal một cách đồng bộ ở `register()` và khai báo các tài nguyên phân quyền nghiệp vụ ở `boot()`:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // Tùy chọn: dependencies: ['@nocobase/app-portal-shared'],
      // Tùy chọn: async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **Đăng ký đồng bộ portal và bề mặt phân quyền trong `register()`**: Gọi `portalCenterServiceToken.register(...)` sẽ xác thực siêu dữ liệu `package.json` và tự động đăng ký bề mặt phân quyền `portalSurface(PORTAL_ID)` (`portal:<portalId>`). Giữ cho `register()` không thực hiện I/O mạng, ghi cơ sở dữ liệu, đặt bộ hẹn giờ hay tạo đăng ký lắng nghe.
- **Khai báo tài nguyên nghiệp vụ trong `boot()`**: Định nghĩa mọi tài nguyên nghiệp vụ qua `authz.resources.define(...)` trên `portalSurface(PORTAL_ID)`. Khi đó mọi bước kiểm tra các thao tác này — từ route portal, API key hay Agent trong ứng dụng — đều tự động áp đặt điều kiện đã cài đặt, đang bật, quyền sử dụng theo chính sách ứng dụng chủ và công tắc tổng của portal (xem [Phân quyền và ranh giới](../permissions-and-isolation.md)).
- **`dependencies` và `start(onStop)`**: Truyền thêm tùy chọn `dependencies` cho các portal tiên quyết và `start(onStop)` cho tài nguyên runtime dài hạn ngay trong lời gọi `register(...)`; xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md) để nắm rõ khóa vòng đời và thứ tự dọn dẹp.

## API nghiệp vụ dưới `/api/portals/<key>`

### Không gian điều phối `/api/portals/<key>`

Multi-portal sở hữu không gian điều phối `/api/portals/*` (`portalApiPrefix = '/api/portals'`), trong khi các endpoint quản trị của chính nó (danh mục portal, cài đặt, bật/tắt và My portals) nằm dưới `/api/portalCenter/*`:

- **Dành riêng trước các plugin khác**: Lúc khởi động, Multi-portal quét toàn bộ đóng góp route và dừng khởi động ngay — chỉ rõ tên plugin vi phạm — nếu bất kỳ plugin nào khác đăng ký route tại `/api/portals` hoặc bên dưới `/api/portals/*` mà không đi qua `definePortalApiRoutes`.
- **Tiền tố trần không phục vụ yêu cầu**: Các yêu cầu tới tiền tố trần `/api/portals` hoặc `/api/portals/<key>` đều trả về `404`. Endpoint của portal bắt buộc phải đặt trên đường dẫn con dưới `/api/portals/<key>/...`.
- **Giữ cố định `nocobase.portal.key`**: Trường `nocobase.portal.key` trong `package.json` quyết định `/portals/<key>`, `/api/portals/<key>/*` và tiền tố `operationId` dạng camelCase. Thay đổi trường này sau khi phát hành sẽ làm lệch mọi endpoint API cũng như các đường dẫn trang đã lưu.

### Định nghĩa route portal bằng `definePortalApiRoutes`

Khai báo các endpoint của portal trong `server/routes.ts` bằng `definePortalApiRoutes` từ `@nocobase/app-plugin-multi-portal/server/http`, rồi đăng ký chúng trong `server/plugin.ts` với `routes: [routes]`. Viết đường dẫn tương đối theo `/api/portals/<key>` và sử dụng `Hono<PortalApiEnv>()` để các handler có đầy đủ kiểu cho `c.var.portal` (`PortalDefinition`) và `c.var.authz`:

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // Gắn tại GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'List materials',
          description: 'Requires the inventory.materials view action.',
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // Phân giải chính sách cấp dòng và cấp trường cho bên gọi (vai trò, API key hoặc Agent)
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### Xác thực route lúc khởi động và hợp đồng OpenAPI

Bên trong `/api/portals/<key>`, hãy tuân thủ [Tham chiếu HTTP API](../../reference/http-api.md) của ứng dụng như thể tiền tố đó là `/api` riêng của portal:

- **Không lặp lại namespace**: Dùng `/materials`, không dùng `/inventory/materials`.
- **Quy ước đặt tên và thứ tự**: Dùng đoạn đường dẫn dạng camelCase và tên tài nguyên số nhiều; khai báo đường dẫn cố định trước đường dẫn `:id`; biểu diễn thao tác trên bản ghi theo dạng `POST /materials/:id/approve` và các phép tính phi tài nguyên theo dạng `/calculateStock`.
- **Cấu trúc phản hồi và kiểm tra đầu vào**: Trả về `{ data }` cho bản ghi đơn và `{ data, meta }` cho danh sách, xác thực đầu vào bằng `apiValidator`, và ném `ApiError` khi có lỗi.
- **OpenAPI và tiền tố `operationId`**: Chú thích mọi route bằng `describeRoute`, đặt tên portal trong `tags` và nêu rõ quyền yêu cầu trong `description`. Mọi `operationId` phải bắt đầu bằng khóa portal dạng camelCase nối tiếp một động từ viết hoa chữ đầu (`^<camelCaseKey>[A-Z][a-zA-Z0-9]*$` — ví dụ `inventory` -> `inventoryListMaterials`, `sales-crm` -> `salesCrmGetOrder`) và duy nhất trên toàn bộ ứng dụng.
- **Tự động đăng ký OpenAPI**: `definePortalApiRoutes` tự đăng ký router thông qua `apiDocsToken.addApiRouter(...)`, giúp route hiển thị trong tài liệu OpenAPI và Swagger, đồng thời kiểm tra được bằng `pnpm nocobase openapi check --all` và `findUndeclaredApiRoutes(app)`.

Quá trình khởi động sẽ báo lỗi ngay lập tức — nêu rõ tên gói portal vi phạm — nếu vi phạm bất kỳ kiểm tra nào sau đây:

1. Ứng dụng chủ chưa đăng ký plugin server Multi-portal (`portalCenterServiceToken`).
2. Hai portal dùng chung khóa API portal, hoặc hai khóa khác nhau cùng gộp về một tiền tố `operationId` dạng camelCase (như `sales-1` và `sales1`).
3. Có route đăng ký trực tiếp trên tiền tố trần `/api/portals/<key>`.
4. Một route đã khai báo (không bị ẩn) thiếu hoặc có tiền tố `operationId` không hợp lệ, hoặc trùng `operationId` với một route khác trong ứng dụng.
5. Cùng một phương thức HTTP và chữ ký đường dẫn bị đăng ký hai lần trong portal (ngay cả khi tên tham số khác nhau).

## Chuỗi tiền kiểm của bộ điều phối và miền lỗi

### Chuỗi tiền kiểm bốn bước

Trước khi chuyển tiếp yêu cầu tới router Hono của portal, bộ điều phối `/api/portals/:key/*` chạy tuần tự bốn bước kiểm tra đồng thời giữ nguyên các đoạn đường dẫn đã mã hóa URL và header `X-Request-Id`:

| Bước | Nội dung kiểm tra | Phản hồi khi thất bại (mã trạng thái, `domain`, `reason`) |
| --- | --- | --- |
| 1 | Xác thực qua `authenticationToken.required({ scopedKeys: true })` (phiên đăng nhập, API key giới hạn phạm vi và token của Agent) | `401`, `portalCenter`, `PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | Đăng ký router portal, khớp định nghĩa và đã hoàn tất cài đặt (`requireInstalled`) | `404`, `portalCenter`, `PORTAL_NOT_AVAILABLE` |
| 3 | Công tắc tổng của portal `c.var.authz.can(portalAccess(portal.id))` (bao gồm phạm vi hạn chế của API key) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |
| 4 | Trạng thái bật của portal (`installation.enabled !== false`) và quyền sử dụng từ chính sách ứng dụng chủ (`getPolicy(portal.id).entitled`) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |

Khi yêu cầu đã đi tới router của portal:

1. **Kiểm tra phân quyền nghiệp vụ trước bước xác thực đầu vào**: Đặt `authz.guard(...)` trước `apiValidator(...)` để bên gọi không có quyền không thể dò lược đồ đầu vào.
2. **Áp dụng chính sách dữ liệu cấp dòng và cấp trường**: Gọi `await c.var.authz.policy(...)` rồi truyền chính sách đó vào `db.repository(...).withPolicy(policy)`. Không bao giờ kiểm tra quyền trang (`pageAccess`) trong endpoint server vì chỉ phiên trình duyệt của người dùng mới mang quyền trang.

### Miền lỗi và quy ước lỗi nghiệp vụ

- **Các mã `reason` dành riêng cho bộ điều phối**: Trong miền `portalCenter`, ba mã `PORTAL_AUTHENTICATION_REQUIRED` (`401`), `PORTAL_ACCESS_DENIED` (`403`) và `PORTAL_NOT_AVAILABLE` (`404`) được dành riêng cho tín hiệu từ chối ở cấp toàn portal của bộ điều phối.
- **Lỗi nghiệp vụ do portal định nghĩa**: Các lỗi `ApiError` tùy chỉnh ném ra từ route của portal sử dụng `domain: 'portalCenter'` kèm tiền tố `reason` duy nhất cho portal (chẳng hạn `INVENTORY_MATERIAL_NOT_FOUND` hoặc `INVENTORY_STOCK_INSUFFICIENT`) để không trùng với bộ điều phối hay các portal khác.
- **Lỗi truyền qua từ plugin khác**: Lỗi lan truyền lên từ plugin khác hoặc dịch vụ tích hợp ngoài giữ nguyên `domain` và `reason` gốc — bao gồm cả lỗi `401` truyền qua — để client không nhận nhầm là phiên portal đã hết hạn.

## API collection chung và ranh giới route gốc

- **API collection chung (`defineRepositoryApiRoutes`)**: Các thao tác CRUD chuẩn trên collection vẫn nằm trên `defineRepositoryApiRoutes` của framework tại `/api/<collection>/...` (xem [Repository](../../app/database/repositories.md)). Lưu ý rằng route collection chung chịu sự chi phối của quyền collection thay vì công tắc tổng portal; mọi endpoint cần tuân theo công tắc tổng và thao tác nghiệp vụ của portal nên được mở qua `definePortalApiRoutes` dưới `/api/portals/<key>`.
- **Không chiếm `/portals/<key>` trong route gốc**: Các route phi API đăng ký bằng `defineRootRoutes` tuyệt đối không được gắn dưới `/portals/<key>` hay các đường dẫn con của nó, vì không gian này dành riêng cho các trang client của portal.

## Service trong portal và cộng tác giữa các portal

### Tổ chức service miền nghiệp vụ bằng `ServiceToken` và `ServiceProvider`

Khi portal có logic nghiệp vụ hoặc tầng lưu trữ phức tạp, hãy tách logic nghiệp vụ khỏi handler HTTP bằng các server provider tiêu chuẩn (xem [Service và container](../../app/server/services-and-container.md)):

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # Xuất định nghĩa plugin server và các ServiceToken công khai
    ├── plugin.ts                   # Điểm vào defineServerPlugin
    ├── access.ts                   # PORTAL_ID và các kiểm tra thao tác nghiệp vụ
    ├── routes.ts                   # Các route API portal (definePortalApiRoutes)
    ├── services/
    │   └── materials.ts            # Service nghiệp vụ và truy cập repository (không phụ thuộc HTTP)
    └── providers/
        ├── index.ts                # Xuất toàn bộ danh sách hàm tạo ServiceProvider
        ├── portal-provider.ts      # Đăng ký portal và các tài nguyên nghiệp vụ
        └── materials.ts            # Đăng ký service nghiệp vụ và ServiceToken
```

- Giữ các service nghiệp vụ trong `server/services/` tách biệt khỏi context Hono; lấy repository qua `databaseManagerToken` và nhận chính sách của bên gọi cũng như transaction thông qua tham số phương thức.
- Với các service cần tái sử dụng, định nghĩa `ServiceToken` gốc trong `server/providers/` hoặc `server/tokens.ts` rồi xuất ra từ `server/index.ts`; xuất toàn bộ mảng hàm tạo `ServiceProvider` từ `server/providers/index.ts`.
- Quản lý tài nguyên nền dài hạn (bộ hẹn giờ, đăng ký lắng nghe hoặc kết nối bền bỉ) trong `start(onStop)` khi đăng ký portal thay vì tạo tác dụng phụ lúc chạy trong `register()` (xem [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)).

### Cộng tác service giữa các portal và phụ thuộc vòng đời

Nhiều portal trong cùng ứng dụng chủ thường dùng chung dữ liệu danh mục gốc — ví dụ portal Orders đọc danh sách vật tư do portal Inventory quản lý. Việc cộng tác giữa các portal phải tôn trọng đồng thời quyền sở hữu lược đồ lẫn ranh giới phân quyền:

- **Quy tắc một chủ sở hữu cho bảng dùng chung**: Chỉ một portal cung cấp sở hữu mỗi bảng dùng chung và toàn bộ migration của bảng đó (xem [Mở rộng cơ sở dữ liệu](database.md)). Portal tiêu thụ không được nhân bản migration hoặc import tệp nội bộ riêng tư từ portal cung cấp.
- **Tương tác qua hợp đồng công khai**: Portal tiêu thụ phân giải `ServiceToken` gốc được portal cung cấp xuất công khai hoặc gọi HTTP API có xác thực của portal đó.
- **Khai báo phụ thuộc gói npm**: Khi portal tiêu thụ import `ServiceToken` hoặc kiểu dữ liệu dùng chung của portal cung cấp ở lúc chạy, hãy khai báo gói đó trong `peerDependencies` hoặc `dependencies` của `package.json`.
- **Cùng tiến trình không đồng nghĩa miễn phân quyền**: Dùng chung tiến trình hay cơ sở dữ liệu không bao giờ bỏ qua bước kiểm tra quyền truy cập. Các service và endpoint dùng chung vẫn phải kiểm tra định danh bên gọi, trạng thái khả dụng của portal và phạm vi dữ liệu.

Trong `PortalProvider.register()` của portal tiêu thụ, truyền các ID portal tiên quyết (tên gói đầy đủ) vào `dependencies`:

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

Khai báo `dependencies` đảm bảo các quy tắc vòng đời sau:

| Bảo đảm | Hành vi |
| --- | --- |
| Thứ tự cài đặt | Mọi portal tiên quyết phải đang ở trạng thái `installed` trước khi portal phụ thuộc có thể được cài đặt |
| Bảo vệ khi gỡ cài đặt | Không thể gỡ cài đặt một portal tiên quyết khi vẫn còn portal phụ thuộc đang cài đặt cần đến nó; phải gỡ các portal phụ thuộc trước |
| Không có vòng lặp | Các phụ thuộc vòng tròn giữa portal bị từ chối trong quá trình xác thực vòng đời |

Lưu ý những gì `dependencies` **không** làm:

- Không cấp cho bên gọi quyền truy cập vào portal tiên quyết hay dữ liệu nghiệp vụ của nó.
- Không cấu hình kết nối cơ sở dữ liệu hay chia sẻ migration cho portal tiêu thụ.
- Không thay thế khai báo `dependencies` hoặc `peerDependencies` npm trong `package.json`.

Để viết kiểm thử tích hợp server bao phủ các trường hợp ẩn danh, chưa cài đặt, thiếu công tắc tổng, thiếu thao tác nghiệp vụ, lời gọi hợp lệ và `findUndeclaredApiRoutes(app)`, hãy xem [Kiểm thử](../delivery/testing.md).

## Tài liệu liên quan

- Xây dựng trang giao diện, điều hướng và lời gọi `usePortalApi()` của portal: [Mở rộng Client](client.md)
- Migration của portal, thực thi theo vòng đời và nguyên tắc sở hữu đơn nhất bảng dùng chung: [Mở rộng cơ sở dữ liệu](database.md)
- Quyền truy cập portal, chính sách bản ghi và vòng đời trên ứng dụng chủ: [Phân quyền và ranh giới](../permissions-and-isolation.md), [Vòng đời và tích hợp ứng dụng chủ](../lifecycle-and-host.md)
- Kiểm thử các cấp phân quyền portal và kiểm tra route chưa khai báo: [Kiểm thử](../delivery/testing.md)
