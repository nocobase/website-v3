---
title: Phân quyền và ranh giới
metaDescription: "Triển khai kiểm soát truy cập portal trên bộ máy phân quyền thống nhất của NocoBase 3 với mô hình năm tầng, thực thi tự động công tắc tổng portalAccess, quyền trang definePortalRoutes, tài nguyên portalSurface và chính sách cấp dòng, giới hạn cho API key và Agent, cùng ranh giới cô lập."
---

Multi-portal xây dựng trực tiếp trên hệ thống tài khoản, vai trò và bộ máy phân quyền thống nhất của ứng dụng — không cần hệ thống định danh riêng. Trên nền mô hình **quyền truy cập trang × thao tác nghiệp vụ** của ứng dụng, mỗi portal bổ sung một **công tắc tổng** duy nhất và cô lập toàn bộ thao tác nghiệp vụ của nó lên một bề mặt phân quyền (`surface`) riêng biệt. Để nắm các khái niệm phân quyền cốt lõi, hãy xem [Phân quyền](../app/server/authorization.md) và [Xác thực và phân quyền](../app/client/auth.md); về cách nối ghép endpoint, xem [Mở rộng Server](extensions/server.md).

## Mô hình kiểm soát truy cập năm tầng và công tắc tổng

Quyền truy cập vào portal được thực thi qua năm tầng phân tách rõ ràng:

| Tầng | Định danh và cơ chế | Trách nhiệm |
| --- | --- | --- |
| **Quản trị portal** | `pageAccess('settings.portals')` và `multiPortal.management` (`read`, `install`, `uninstall`) | Kiểm soát việc xem, cài đặt (`risk: 'sensitive'`), bật/tắt và gỡ cài đặt (`risk: 'high'`) portal trong **System settings › Portals** |
| **Công tắc tổng portal** | `portalAccess(portalId)` | Khi tắt, ẩn portal và chặn mọi trang lẫn thao tác nghiệp vụ — áp dụng đồng thời cho người dùng, API key và Agent |
| **Quyền truy cập trang Client** | `pageAccess('<key>')` trong `definePortalRoutes`, hoặc `portalAllPagesAccess(portalId)` cấp cho vai trò | Kiểm soát thanh điều hướng và quyền mở URL trên trình duyệt (chỉ dành cho người dùng; API key và Agent không bao giờ sở hữu) |
| **Thao tác nghiệp vụ** | `authz.resources.define({ surface: portalSurface(portalId), ... })` | Kiểm soát endpoint phía server và trạng thái hiển thị thao tác phía client bên trong portal |
| **Chính sách dữ liệu cấp dòng** | `c.var.authz.policy(action)` → `db.repository(...).withPolicy(policy)` | Giới hạn các bản ghi và trường dữ liệu được phép truy cập ngay cả khi nhiều portal dùng chung service hoặc cơ sở dữ liệu |

Khi `portalCenterService.register(...)` đăng ký một portal trên server, Multi-portal tự động đăng ký bề mặt phân quyền `portalSurface(portalId)` (`portal:<portalId>`) và thực thi công tắc tổng cùng các kiểm tra khả dụng tại bốn điểm — lập trình viên portal không phải tự viết mã kiểm tra công tắc tổng:

1. **Route gốc của portal** (`/portals/<key>`): `PortalGate` chặn truy cập bất cứ khi nào portal chưa cài đặt hoặc đang tắt, bên gọi thiếu công tắc tổng, hoặc bên gọi không thể mở ít nhất một trang.
2. **Danh sách My portals** (`GET /api/portalCenter/myPortals`): Server chỉ trả về những portal đã cài đặt, đang bật, có quyền sử dụng và bên gọi nắm công tắc tổng; trình duyệt lọc thêm một lần nữa để chỉ giữ các portal có ít nhất một trang được phép mở.
3. **Bộ điều phối API** (`/api/portals/<key>/*`): Xác minh xác thực, trạng thái cài đặt, công tắc tổng, trạng thái bật và quyền sử dụng từ ứng dụng chủ trước khi chuyển tiếp yêu cầu sang handler route của portal.
4. **Hook `beforeAuthorize` của bề mặt phân quyền**: Chạy trước mọi lần kiểm tra thao tác trên `portalSurface(portalId)` từ bất kỳ lối vào nào — route HTTP trong hay ngoài `/api/portals/<key>`, API key, Agent trong ứng dụng, tác vụ nền hay `snapshot()` — để kiểm tra quyền sử dụng từ ứng dụng chủ, trạng thái cài đặt, trạng thái bật và `portalAccess(portalId)`. Khi portal bị tắt, gỡ cài đặt hoặc không có quyền sử dụng, truy cập bị từ chối ngay cả với quản trị viên không giới hạn (`root`).

## Khai báo quyền truy cập trang phía client

Import `definePortalRoutes`, `pageAccess` và `actionAccess` từ `@nocobase/app-plugin-multi-portal/client/routes` trong `client/routes.ts` và truyền `{ manifest, layout?, routes }`:

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import { AlertTriangle, Boxes, LayoutDashboard, LifeBuoy } from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Bỏ qua authz sẽ kế thừa pageAccess('materials') từ route cha
          name: 'materialDetail',
          path: ':id',
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Trang con gắn thao tác nghiệp vụ, tái sử dụng actionAccess thay vì thêm ô chọn trang
          name: 'materialCreate',
          path: 'create',
          authz: actionAccess('inventory.materials', 'create'),
          componentLoader: () => import('./pages/materials/create.js'),
        },
      ],
    },
    {
      // Dùng chung khóa trang 'materials' để cả hai trang gộp chung một ô chọn trong vai trò
      name: 'materialAlerts',
      path: 'material-alerts',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materialAlerts', icon: AlertTriangle, order: 30 },
      componentLoader: () => import('./pages/materials/alerts.js'),
    },
    {
      // Mở cho mọi người được phép vào portal (vẫn chịu sự kiểm soát của công tắc tổng)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Các quy tắc biên dịch và kế thừa:

- **Biên dịch theo từng trang và All pages**: `definePortalRoutes` biên dịch `pageAccess('<key>')` thành `[pageAccess('portal:<portalId>/<key>'), portalAllPagesAccess(portalId)]`, trong đó `portalAllPagesAccess(portalId)` là `pageAccess('portal:<portalId>/*')`. Nhờ vậy vai trò có thể cấp từng trang riêng lẻ hoặc bật **All pages** (tự động bao phủ cả các trang thêm mới ở phiên bản sau).
- **Khóa trang dùng chung**: Nhiều trang cùng khai báo một `pageAccess('<key>')` sẽ gộp thành một ô chọn duy nhất trong trình chỉnh sửa vai trò.
- **Trang gắn thao tác nghiệp vụ**: Hộp thoại hoặc trang con tạo mới và chỉnh sửa nên tái sử dụng trực tiếp `actionAccess('<resource>', '<action>')` thay vì tạo thêm quyền trang riêng.
- **Kế thừa và mặc định ở cấp cao nhất**: Route con không khai báo `authz` sẽ kế thừa các điều kiện kiểm tra của route cha (mọi route tổ tiên trên nhánh đều phải đạt). Route cấp cao nhất không khai báo `authz` sẽ mặc định lấy `pageAccess('<name>')`.
- **Trang mở và mảng điều kiện HOẶC**: `authz: 'skip'` mở trang cho mọi thành viên được vào portal (vẫn bị chặn bởi công tắc tổng, hiển thị ở trạng thái đã chọn và khóa trong trình chỉnh sửa vai trò khi xuất hiện trên thanh điều hướng). Mảng `[checkA, checkB]` cho phép mở trang khi bất kỳ kiểm tra nào đạt.

> [!WARNING]
> Hãy coi các khóa `pageAccess('<key>')` đã phát hành như mã định danh cố định. Đổi tên một khóa trang sẽ làm mất quyền mà các vai trò hiện có đã được cấp cho trang đó.

Bên trong thành phần trang, dùng `useCan(MATERIALS.create)` để điều khiển hiển thị nút bấm, đồng thời luôn dựa vào endpoint server để thực thi kiểm tra quyền thực sự.

## Khai báo tài nguyên nghiệp vụ và chính sách dữ liệu phía server

### Hằng số truy cập dùng chung và đăng ký tài nguyên

Định nghĩa công tắc tổng, bề mặt phân quyền và các thao tác nghiệp vụ của portal một lần trong `shared/access.ts` để cả client và server đều import chung một bộ định danh:

```ts
// shared/access.ts
import {
  portalAccess,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import { actionAccess } from '@nocobase/authorization/core';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID = manifest.name;
export const INVENTORY_PORTAL = portalAccess(PORTAL_ID);
export const INVENTORY_SURFACE = portalSurface(PORTAL_ID);

export const MATERIALS = {
  view: actionAccess('inventory.materials', 'view'),
  create: actionAccess('inventory.materials', 'create'),
  update: actionAccess('inventory.materials', 'update'),
} as const;
```

Trong `boot()` của `server/providers/portal-provider.ts`, đăng ký portal (tự động tạo `portalSurface(PORTAL_ID)`) và định nghĩa các tài nguyên nghiệp vụ trên bề mặt đó. Truyền mã trang đầy đủ của portal (`portal:<portalId>/<key>`) vào `usedOn` để trình chỉnh sửa vai trò cảnh báo khi một thao tác được bật mà thiếu trang tương ứng:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { INVENTORY_SURFACE, PORTAL_ID } from '../../shared/access.js';

export class PortalProvider extends ServiceProvider {
  override async boot(): Promise<void> {
    const portals = this.container.resolve(portalCenterServiceToken);
    const authz = this.container.resolve(authorizationToken);

    portals.register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
    });

    authz.resources.define({
      id: 'inventory.materials',
      surface: INVENTORY_SURFACE,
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

### Bảo vệ route và chính sách dữ liệu cấp dòng

Trong `server/routes.ts`, sau khi bộ điều phối hoàn tất các kiểm tra cấp portal, hãy bảo vệ từng endpoint bằng `authz.guard(...)` và gắn `c.var.authz.policy(...)` vào repository:

```ts
// server/routes.ts (trích đoạn)
router.get('/materials', authz.guard(MATERIALS.view), async (c) => {
  const policy = await c.var.authz.policy(MATERIALS.view);
  const repository = db
    .repository<MaterialRow>('invMaterials')
    .withPolicy(policy);
  const [data, total] = await Promise.all([
    repository.findMany({ limit: 50 }),
    repository.count({}),
  ]);
  return c.json({ data, meta: { total } });
});
```

Endpoint server không bao giờ kiểm tra `type: 'page'`. Các endpoint quản trị dùng để điều khiển vòng đời portal hoặc thiết lập hệ thống phải được khai báo trên `surface: 'settings'`, tách biệt khỏi bề mặt thao tác nghiệp vụ của portal.

### Tự động hiển thị trong Roles and permissions

Sau khi đăng ký, mục **Roles and permissions › Portals** sẽ tự động hiển thị bộ chọn portal, công tắc tổng của portal và hai thẻ con — **Page access** và **Business operations** — mà không cần đăng ký phía client cho các thao tác nghiệp vụ (xem cách quản trị viên sử dụng tại [Hướng dẫn Multi-portal](../../manual/platform/multi-portal.md)):

- **Giữ nguyên các mục đã chọn khi tắt công tắc tổng**: Tắt công tắc tổng sẽ chặn quyền truy cập ngay lập tức trong khi vẫn giữ nguyên các ô quyền trang và thao tác ở trạng thái làm mờ để khi bật lại mọi lựa chọn được khôi phục nguyên vẹn.
- **Phạm vi bản ghi theo từng thao tác**: Các thao tác nghiệp vụ hiển thị theo cùng bố cục bảng như ứng dụng chính. Mỗi thao tác giữ phạm vi bản ghi riêng giới hạn trong các khóa khai báo ở `recordAccess` và được collection hỗ trợ; bộ lọc tùy chỉnh đã lưu vẫn nguyên vẹn, còn các thao tác đa phạm vi có phạm vi lệch nhau sẽ hiển thị ở chế độ chỉ đọc và lưu giữ nguyên trạng để không một điều khiển nào vô tình nới rộng quyền truy cập sang bảng khác.
- **Cô lập trạng thái cho portal chưa hoạt động**: Các portal hiện không chạy (đã tắt, chưa cài đặt, đang cài đặt, đang nâng cấp, đang gỡ cài đặt hoặc gặp lỗi) chỉ hiển thị tên và trạng thái vòng đời trong bộ chọn — không lộ danh sách trang hay tài nguyên (`GET /api/portalCenter/module-options` chỉ trả về tên và trạng thái cho cả trình chỉnh sửa vai trò lẫn API key). Quyền đã cấp vẫn được bảo lưu, còn các quyền đã hết hiệu lực do ứng dụng chủ báo về vẫn nằm ở phía dưới để quản trị viên gỡ bỏ khi cần.

## API key giới hạn phạm vi, Agent trong ứng dụng và endpoint ngoài tiền tố

Các bên gọi không phải con người tuân thủ nghiêm ngặt các ranh giới phân quyền của portal:

- **API key giới hạn phạm vi (Scoped API keys)**: Trình chỉnh sửa API key chỉ hiển thị công tắc tổng của portal và **Business operations** — tuyệt đối không có quyền trang và không có `multiPortal.management` theo chính sách thống nhất. Mỗi yêu cầu đều tính giao điểm thời gian thực với quyền hiện tại của người cấp key; phạm vi bản ghi theo từng tài nguyên có thể đi theo người cấp key hoặc chọn tường minh tối đa `100` bản ghi trong số các bản ghi người cấp key được phép xem.
- **Agent trong ứng dụng**: Agent không bao giờ nắm quyền trang và không bao giờ kế thừa các thao tác thuộc `surface: 'settings'`. Ở chế độ tùy chỉnh, Agent mặc định nhận các thao tác có `agentDefault: true`, và mọi lần gọi công cụ vẫn đi qua hook `beforeAuthorize` của bề mặt portal nhằm yêu cầu portal khả dụng và có bật công tắc tổng.
- **Thao tác nhạy cảm và rủi ro cao**: Các thao tác gắn `risk: 'sensitive'` hoặc `risk: 'high'` bị loại khỏi nút chọn tất cả và bắt buộc phải cấp tường minh. Quyền cài đặt và gỡ cài đặt portal (`multiPortal.management`) hoàn toàn tách biệt với `portalAccess`.
- **Endpoint và công cụ Agent nằm ngoài `/api/portals/<key>`**: Mọi route hoặc công cụ Agent kiểm tra một thao tác khai báo trên `portalSurface(portalId)` đều tự động kế thừa bước kiểm tra quyền sử dụng, trạng thái cài đặt/bật và công tắc tổng thông qua hook `beforeAuthorize` của bề mặt — không cần thêm middleware portal riêng. Để cho phép API key giới hạn phạm vi gọi một endpoint nằm ngoài `/api/portals/<key>`, hãy cấu hình tường minh `authenticationToken.required({ scopedKeys: true })`; nếu không, API key giới hạn phạm vi sẽ bị từ chối với lỗi `403 SCOPED_KEY_FORBIDDEN`.

## Cô lập runtime và ranh giới bảo mật kiến trúc

Các portal chạy bên trong cùng một tiến trình ứng dụng NocoBase, chia sẻ runtime, hệ thống xác thực, vai trò và (mặc định) kết nối cơ sở dữ liệu chính (xem [Khi nào nên viết portal](start/when-to-write.md) để chọn kiến trúc phù hợp):

- **Cô lập dữ liệu trong ứng dụng**: Áp đặt cô lập cấp dòng và cấp trường thông qua `c.var.authz.policy(...)` và `.withPolicy(policy)`, đồng thời cấu hình một kết nối cơ sở dữ liệu riêng khi cần tách lược đồ hoặc thông tin xác thực (xem [Mở rộng cơ sở dữ liệu](extensions/database.md) và [Vòng đời và tích hợp ứng dụng chủ](lifecycle-and-host.md)).
- **Yêu cầu cô lập cứng**: Khi bài toán đòi hỏi cô lập tiến trình, danh bạ người dùng riêng, triển khai độc lập hoặc cô lập chặt theo từng khách thuê, hãy dùng [Multi-app](../../manual/platform/multi-app.md) hoặc [Đa khách thuê (Multi-tenant)](../../manual/platform/multi-tenant/overview.md) thay cho Multi-portal.

Trước khi bàn giao, hãy xác minh bằng một vai trò nghiệp vụ thông thường (tuyệt đối không dùng `root`):

1. Khi tắt `portalAccess`, portal biến mất khỏi **My portals**, đồng thời truy cập trực tiếp vào `/portals/<key>` và `/api/portals/<key>/*` bị từ chối; khi bật lại, các lựa chọn trang và thao tác trước đó được khôi phục nguyên vẹn.
2. Khi bật `portalAccess` nhưng không cấp trang nào, việc mở `/portals/<key>` bị từ chối.
3. Khi chỉ cấp quyền trang, trang mở được nhưng yêu cầu API trả về `403`; khi chỉ cấp thao tác nghiệp vụ, trang không mở được nhưng yêu cầu API vẫn tuân theo chính sách cấp dòng.
4. Sau khi tắt hoặc gỡ cài đặt portal, mọi yêu cầu — bao gồm cả từ quản trị viên không giới hạn và các API key hiện có — đều bị từ chối ngay lập tức.

## Tài liệu liên quan

- Áp dụng lớp bảo vệ portal và chính sách bản ghi trong route API và dịch vụ: [Mở rộng Server](extensions/server.md), [Mở rộng Client](extensions/client.md)
- Máy trạng thái cài đặt, bật/tắt và tích hợp với ứng dụng chủ: [Vòng đời và tích hợp ứng dụng chủ](lifecycle-and-host.md)
- So sánh ranh giới cô lập giữa Multi-portal, Multi-app và Đa khách thuê: [Khi nào nên viết portal](start/when-to-write.md), [Sổ tay › Multi-portal](../../manual/platform/multi-portal.md)
