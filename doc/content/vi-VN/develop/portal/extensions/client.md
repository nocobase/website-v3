---
title: Mở rộng Client
metaDescription: "Xây dựng gói client cho portal NocoBase 3 quanh defineClientPlugin, khai báo route và thanh điều hướng portal với definePortalRoutes, tùy chỉnh khung bố cục bằng PortalLayout, gọi API portal qua usePortalApi() với bộ nhớ đệm cô lập và khôi phục truy cập thống nhất, cùng các quy ước trang portal."
---

Một portal được gắn tại đường dẫn gốc riêng `/portals/<key>` với `layout: 'none'`, vì vậy thanh bên và thanh tiêu đề của ứng dụng chủ không bao giờ xuất hiện bên trong portal. Ở phía client, `client/plugin.ts` xuất factory của plugin client, `client/routes.ts` khai báo toàn bộ danh mục trang và phân quyền của portal qua `definePortalRoutes`, `client/layout.tsx` cấu thành giao diện từ `PortalLayout`, còn các trang gọi API nghiệp vụ của portal thông qua `usePortalApi()`. Xem [Cấu trúc portal](../start/portal-structure.md) để nắm bố cục gói, [Mở rộng Client](../../plugins/extensions/client.md) cho các điểm mở rộng client chung, và [Mở rộng Server](server.md) cùng [Phân quyền và ranh giới](../permissions-and-isolation.md) cho API server và phân quyền.

## Điểm vào client của portal

Định nghĩa factory plugin client của portal trong `client/plugin.ts` bằng `defineClientPlugin`, và xuất lại làm export mặc định từ `client/index.ts`:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` phải khớp với `name` trong `package.json`, quyết định cả namespace dịch thuật lẫn tiền tố route toàn cục của portal.
- Ngoài `locales` và `routes`, portal có thể tái sử dụng các điểm mở rộng chung của plugin client như `serviceProviders`, `reactProviders`, tiện ích cấu hình phía client và tài nguyên bản dịch (xem [Mở rộng Client](../../plugins/extensions/client.md), [Mở rộng cấu hình](configuration.md) và [Mở rộng đa ngôn ngữ](i18n.md)). Các trang của portal luôn nằm trong `definePortalRoutes` thay vì đặt vào thanh bên chính của ứng dụng chủ.
- Trong `client/plugins.ts` của ứng dụng chủ, luôn đăng ký các gói portal **sau** `@nocobase/app-plugin-multi-portal/client` để context của Multi-portal và các provider đồng bộ giữa nhiều tab trình duyệt được khởi tạo trước.

## Khai báo route và thanh điều hướng portal bằng `definePortalRoutes`

### Chữ ký route và ví dụ đầy đủ

Import `definePortalRoutes` từ `@nocobase/app-plugin-multi-portal/client/routes` (nơi cũng xuất lại `pageAccess`, `actionAccess`, `portalAccess`, `portalAllPagesAccess` và `portalSurface`) rồi gọi `definePortalRoutes({ manifest, layout?, routes })`:

- `manifest`: Tệp `package.json` của gói portal, cung cấp ID portal, đường dẫn đầu vào (`/portals/<key>`), namespace bản dịch và siêu dữ liệu hiển thị.
- `layout` (tùy chọn): Hàm nạp lười `() => import('./layout.js')` trả về thành phần bố cục của portal; bỏ qua để dùng `PortalLayout` thanh bên mặc định.
- `routes`: Danh sách định nghĩa route cho các trang của portal.

`definePortalRoutes` tự động gắn route gốc yêu cầu đăng nhập tại `/portals/<key>` (`name: 'portal'`, `auth: 'required'`, `layout: 'none'`, gốc `authz: 'skip'`) và bọc bằng `PortalGate`. `PortalGate` kiểm tra xác thực, trạng thái cài đặt và bật, công tắc tổng của portal, và đảm bảo thành viên mở được ít nhất một trang trước khi hiển thị bố cục portal cùng route con tương ứng.

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // Trang chủ portal tại /portals/inventory
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Bỏ qua authz sẽ kế thừa pageAccess('materials') từ route cha
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Trang con gắn thao tác nghiệp vụ, tái sử dụng actionAccess thay vì thêm ô chọn trang riêng
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // Tham số tùy chọn mở rộng thành /portals/inventory/stock/:warehouse và /portals/inventory/stock;
      // mục điều hướng liên kết tới URL tĩnh
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // Dùng chung pageAccess('stock') để cả hai trang gộp thành một ô chọn trong trình chỉnh sửa vai trò
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // Mở cho mọi người được phép vào portal này (vẫn chịu sự kiểm soát của công tắc tổng portal)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Để xem quy tắc biên dịch quyền trang, hành vi trong trình chỉnh sửa vai trò và cơ chế kiểm tra thao tác ở backend, hãy tham khảo [Phân quyền và ranh giới](../permissions-and-isolation.md).

### Quy tắc xác thực route lúc khởi động

`definePortalRoutes` kiểm tra mọi định nghĩa route ngay tại thời điểm đăng ký và dừng khởi động nếu vi phạm bất kỳ ràng buộc nào:

| Quy tắc | Cách thực thi |
| --- | --- |
| **Tên route duy nhất** | Mọi `name` phải duy nhất trong phạm vi portal và khớp `/^[a-z0-9][a-z0-9._-]*$/i`. `'portal'` (`PORTAL_ROOT_ROUTE`) được dành riêng cho route gốc của portal. |
| **Một trang chủ dạng lá duy nhất** | Chỉ cho phép tối đa một trang chủ cấp cao nhất có `path: ''`, và trang này không được khai báo `children` (hãy đặt đường dẫn tương đối riêng cho các trang con). |
| **Chỉ dùng đường dẫn tương đối** | Đường dẫn được tính tương đối so với `/portals/<key>` (hoặc route cha). Hệ thống từ chối dấu `/` ở đầu, ký tự duyệt thư mục (`.`, `..`, `%2e`), dấu gạch chéo ngược `\`, chuỗi truy vấn `?` (ngoại trừ phân đoạn tham số tùy chọn `:param?`), dấu `#` và ký tự đại diện `*`. |
| **Cấm các trường do hệ thống quản lý và trường cũ** | Không cho phép `auth`, `layout`, `parent` và `components` vì `definePortalRoutes` tự quản lý các trường này. Các trường cũ đã gỡ bỏ như `access` và `group` cũng bị từ chối — hãy dùng `authz: pageAccess('<key>')` thay thế. |
| **URL tĩnh cho thanh điều hướng** | Mọi route khai báo `navigation` phải có ít nhất một biến thể URL tĩnh không chứa tham số. Các route có phân đoạn tùy chọn (như `stock/:warehouse?`) tự động mở rộng thành các biến thể cụ thể và thanh điều hướng sẽ liên kết đến dạng tĩnh. |

### Tự động sinh thanh điều hướng và phân giải trang đích khi mở portal

Các trang của portal không bao giờ xuất hiện trên menu điều hướng chính của ứng dụng chủ; chúng chỉ hiển thị bên trong khung riêng của portal:

- **Điều hướng portal tự động**: Các route khai báo `navigation: { title, icon, order? }` tự động đổ vào thanh bên hoặc thanh điều hướng trên cùng của portal, sắp xếp theo `order` giữa các mục cùng cấp và dịch tiêu đề theo namespace của portal. Route có phân đoạn tùy chọn tạo ra một liên kết trỏ tới URL tĩnh.
- **Lọc liên kết theo phân quyền**: Trước khi hiển thị liên kết, `PortalLayout` đánh giá toàn bộ chuỗi kiểm tra tổ tiên của từng mục và ẩn mọi trang mà thành viên đang đăng nhập không được mở — kể cả các mục tùy chỉnh truyền qua `sidebar` hay `topNav`.
- **Phân giải trang đích đầu vào**: Khi thành viên mở một portal từ **My portals** (`/portals`) hoặc `<PortalSwitcher />`, `useMyPortals()` chọn URL đích theo thứ tự:
  1. Mở trang chủ portal (`/portals/<key>`) nếu có quyền.
  2. Nếu không, mở trang tĩnh đầu tiên được cấp quyền (trang không yêu cầu tham số đường dẫn).
  3. Nếu mọi trang được cấp quyền đều yêu cầu tham số đường dẫn (như `:id`), mở `/portals/<key>` và hiển thị màn hình đón dẫn hướng tích hợp sẵn (`landing: true`) hướng dẫn thành viên mở trang thông qua liên kết bản ghi.

> [!NOTE]
> Các route chỉ đặt `authz: 'skip'` không tự đủ để làm portal xuất hiện trong **My portals**. Ngoài việc sở hữu công tắc tổng của portal, thành viên còn phải có quyền mở ít nhất một trang không phải `skip`.

## Tạo hình bố cục với `PortalLayout`

### Các thuộc tính (props) của `PortalLayout`

Import `PortalLayout` cùng các thành phần đi kèm từ `@nocobase/app-plugin-multi-portal/client/layout` trong `client/layout.tsx`:

| Thuộc tính | Kiểu | Mục đích |
| --- | --- | --- |
| `logo` | `ReactNode` | Thương hiệu portal hiển thị ở đầu thanh bên hoặc đầu thanh tiêu đề. Khi thanh bên thu gọn sẽ giữ lại `32px` đầu tiên, vì vậy hãy đặt biểu trưng (mark) ở trước. |
| `navigation` | `'sidebar' \| 'top'` | Vị trí đặt các liên kết sinh ra từ khai báo `navigation` của route (mặc định là `'sidebar'`; `'top'` đặt liên kết trên thanh tiêu đề). Bị bỏ qua khi có truyền `sidebar` hoặc `topNav`. |
| `sidebar` | `readonly PortalNavItem[]` | Danh sách liên kết thanh bên tùy chỉnh thay cho liên kết tự sinh; mỗi mục có dạng `{ path, title, icon?, end? }` với `title` đã dịch sẵn và tùy chọn khớp chính xác `end`. Vẫn được lọc theo quyền truy cập route. |
| `topNav` | `readonly PortalNavItem[]` | Các liên kết tùy chỉnh đặt trên thanh tiêu đề (không dùng thanh bên); tự động chuyển vào ngăn kéo di động trên điện thoại. |
| `switcher` | `ReactNode` | Thường là `<PortalSwitcher />`, đặt bên dưới logo trong thanh bên hoặc trên thanh tiêu đề khi không có thanh bên. Có thể bỏ qua đối với trải nghiệm chỉ có một portal. |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | Các thao tác trên thanh tiêu đề của ứng dụng chủ: `true` (mặc định) hiển thị tất cả, `include` hoặc `exclude` lọc theo ID thao tác, và `false` ẩn toàn bộ. Tuân thủ `headerActionOverrides` và quy tắc quyền trang của ứng dụng chủ. |
| `userMenu` | `ReactNode \| false` | Menu tài khoản ở cuối thanh tiêu đề; mặc định là `<PortalUserMenu />`, nhận node tùy chỉnh hoặc `false` để ẩn. |
| `children` | `ReactNode` | Thay thế vùng nội dung chính; mặc định là `<PortalOutlet />`. Bọc `<PortalOutlet />` để định dạng khung chứa chung cho mọi trang trong portal. |

### Hành vi thích ứng và runtime tích hợp sẵn

`PortalLayout` và `PortalGate` cung cấp sẵn các hành vi thích ứng và runtime sau:

- **Thanh bên thu gọn trên máy tính**: Chuyển đổi giữa trạng thái mở rộng (`w-64`) và chỉ hiển thị biểu tượng (`w-16`), lưu trạng thái riêng cho từng portal trong `localStorage` (`nocobase:portal-sidebar:collapsed:<portalId>`) và đồng bộ giữa các tab trình duyệt.
- **Ngăn kéo di động (`<= 767px`)**: Trên điện thoại, cả bố cục thanh bên lẫn thanh điều hướng trên cùng đều gom logo, trình chuyển portal và các liên kết điều hướng vào một ngăn kéo bên trái, tự động đóng lại sau khi điều hướng.
- **Tràn thao tác tiêu đề trên di động**: Khi có hơn hai thao tác hiển thị trên thanh tiêu đề ở màn hình điện thoại, các thao tác thừa sẽ gộp vào hộp bật lên More trong khi menu tài khoản luôn nằm ở vị trí cuối cùng.
- **Các provider bố cục và khung phụ của ứng dụng chủ**: Hiển thị `AppLayoutProviders`, `PageBreadcrumbProvider` và `<AppAsideOutlet />` ngay bên cạnh `<main>`, giúp các khung phụ của ứng dụng chủ (như bảng Agent trong ứng dụng) mở tự nhiên ngay trong portal; các thao tác tiêu đề đi qua `useHeaderActions` và tôn trọng `headerActionOverrides` của ứng dụng.
- **Tự động định phạm vi bản dịch và đồng bộ ngôn ngữ**: Cả `PortalGate` và `PortalLayout` đều bọc cây con bên trong `<NamespaceScope ns={context.portal.namespace}>`, nhờ đó gọi `useTranslation()` trong `client/layout.tsx` và mọi trang portal sẽ đọc thẳng namespace của portal (xem [Mở rộng đa ngôn ngữ](i18n.md)); `useSyncServerLocale()` giữ thông báo lỗi từ server đồng bộ với ngôn ngữ trình duyệt.
- **Thông báo trạng thái khả dụng và từ chối truy cập thống nhất**: `PortalGate` hiển thị `PortalNotice` toàn trang (kèm các nút đăng nhập, thử lại hoặc quay về My portals) khi phiên hết hạn, bị từ chối truy cập, portal bị tắt hoặc gỡ cài đặt, hay không có trang nào được cấp quyền; các trang con hoặc trang chỉ mục không đủ quyền sẽ hiển thị thông báo từ chối ngay bên trong bố cục.

### Các ví dụ bố cục thường gặp

Một portal dùng thanh điều hướng phía trên dành cho khách hàng bên ngoài, ẩn các thao tác tiêu đề dùng chung và trình chuyển portal:

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

Căn giữa và giới hạn độ rộng nội dung trên toàn bộ các trang bằng cách bọc `<PortalOutlet />`:

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

Nếu chỉ có một trang cần khung chứa hẹp hơn, hãy đặt thẻ bọc ngay bên trong thành phần của trang đó thay vì thay đổi bố cục dùng chung.

### Các export bố cục và tiện ích bổ trợ của portal

Ngoài `PortalLayout` và `PortalOutlet`, Multi-portal còn xuất các thành phần và hook sau:

| Export | Đường dẫn con import | Mục đích |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page` (cũng được xuất lại từ `/client/layout`) | Khung trang tối giản (`PageContainer` và `PageHeader`) đọc tiêu đề và mô tả portal từ siêu dữ liệu gói hoặc namespace bản dịch của portal. |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | Trả về `{ portal, routes, Index?, landing? }` bên trong một portal, hoặc `null` khi ở ngoài. |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | Phân giải `{ title, description }` đã địa phương hóa từ siêu dữ liệu gói hoặc namespace bản dịch của portal. |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | Trả về `{ portals, status, retry }` để xây dựng trình chuyển hoặc danh bạ portal tùy chỉnh (`status`: `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`). |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | Trả về `{ collapsed, mobile, closeNavigation }` bên trong thanh bên, ngăn kéo hoặc vị trí trình chuyển trên tiêu đề của `PortalLayout` (`null` khi ở ngoài). |
| `MyPortals`, `PortalCard`, `PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | Các thành phần dựng danh bạ `/portals`, từng thẻ portal và biểu tượng portal có tông màu (`size?: 'xs' \| 'sm' \| 'md'`). |
| `PortalHeaderActions`, `PortalUserMenu`, `PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | Các khối xây dựng tái sử dụng cho thao tác thanh tiêu đề, menu tài khoản và trình chuyển portal. |

## Gọi API portal bằng `usePortalApi()`

### Sử dụng TanStack Query và cô lập bộ nhớ đệm

Import `usePortalApi` từ `@nocobase/app-plugin-multi-portal/client/layout` và dùng trực tiếp với `useQuery` cùng `useMutation` của TanStack Query (xem quy ước gọi API phía client chung tại [Yêu cầu API](../../app/client/api-requests.md)):

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

Các hành vi trọng yếu:

- **Tự động nhận ngữ cảnh bên trong portal, truyền manifest tường minh khi ở ngoài**: Bên trong `Layout` và các trang của portal, gọi `usePortalApi()` không cần đối số. Khi ở ngoài portal (như trong thẻ bảng điều khiển của ứng dụng chính), truyền `package.json` manifest của portal bằng `usePortalApi(manifest)`; gọi `usePortalApi()` bên ngoài portal mà không có `manifest` sẽ ném lỗi.
- **Phân giải đường dẫn tương đối**: Cả `api.request({ path })` và `api.stream({ path })` đều nhận đường dẫn tương đối so với `/api/portals/<key>`; `'materials'` và `'/materials'` đều trỏ tới `/api/portals/<key>/materials`.
- **Cô lập và dọn sạch bộ nhớ đệm theo từng portal và từng người dùng**: `api.portalQueryKey(...parts)` trả về `['portal', key, userId, ...parts]`, nhờ đó các portal khác nhau và người dùng khác nhau không bao giờ xung đột trong TanStack Query. Vì mọi khóa đều có chung tiền tố `['portal', key]`, Multi-portal có thể vô hiệu hóa hoặc xóa trọn phạm vi truy vấn của một portal trong một thao tác khi gặp lỗi truy cập, tắt portal, gỡ cài đặt hoặc dọn dẹp lúc tháo gắn.
- **Vì sao `usePortalApi().repository()` chủ động ném lỗi**: Thao tác CRUD collection chung (`/api/<collection>/...`) không đi qua bộ điều phối `/api/portals/<key>`, nên gọi `usePortalApi().repository(...)` sẽ ném lỗi. Hãy dùng `useApiClient().repository(name)` cho các endpoint collection chung chịu sự quản lý của quyền collection (xem [Repository](../../app/database/repositories.md) và [Mở rộng Server](server.md)).

### Xử lý lỗi truy cập và tự động khôi phục

Hai hàm trợ giúp được xuất từ `@nocobase/app-plugin-multi-portal/client/layout` giúp phân biệt tín hiệu từ chối của bộ điều phối với lỗi nghiệp vụ cấp trang:

- `portalAccessFailureKind(error)`: Chỉ trả về loại lỗi khi `error` là `ApiClientError` thuộc miền `portalCenter` khớp một trong ba phản hồi dành riêng của bộ điều phối, ngược lại trả về `undefined`:
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)`: Hàm kiểm tra kiểu (type guard) trả về `true` khi `portalAccessFailureKind(error) !== undefined`.

Bên trong portal, hễ một lời gọi `usePortalApi()` (`request` hoặc `stream`) gặp lỗi truy cập portal đối với portal hiện tại, `PortalGate` sẽ tháo gắn `PortalLayout`, hiển thị `PortalNotice` thống nhất, đồng thời vô hiệu hóa `['portals']` cùng phạm vi truy vấn của portal trong khi vẫn reject promise trả về cho bên gọi. Thông báo sẽ tự động biến mất — gắn lại bố cục và tải lại dữ liệu trang mà không cần tải lại toàn trình duyệt — khi xảy ra bất kỳ sự kiện nào sau đây:

1. Phiên bản phân quyền của người dùng thay đổi (ví dụ quản trị viên khôi phục quyền truy cập).
2. Một tab trình duyệt khác cài đặt, bật hoặc gỡ cài đặt một portal (được đồng bộ qua `BroadcastChannel`).
3. Người dùng nhấn **Retry** trên màn hình thông báo.

Mọi lỗi khác — bao gồm lỗi xác thực đầu vào `400`, lỗi `403` cấp thao tác, lỗi nghiệp vụ portal như `INVENTORY_MATERIAL_NOT_FOUND` và lỗi `401` truyền qua từ plugin khác — đều được để lại cho trang tự xử lý qua `useToaster()` hoặc phản hồi trực tiếp trên giao diện.

## Quy ước trang trong portal

Các trang portal tuân theo cùng quy ước thành phần shadcn/ui và trải nghiệm người dùng như trang của ứng dụng (xem [Thành phần và quy ước giao diện](../../app/client/components.md) và [Đa ngôn ngữ cho plugin](../../plugins/extensions/i18n.md)), kèm theo một vài điểm khác biệt quan trọng về import, trạng thái truy vấn và URL.

### `#imports` cục bộ theo gói và kiểu dáng

- **Thành phần thuộc về gói portal**: Các import như `#components/*`, `#hooks/*` và `#lib/*` phân giải thông qua `package.json#imports` (và `publishConfig.imports`) của chính portal vào thư mục `client/` của portal — không bao giờ vào ứng dụng chủ. Các import cấp thư mục như `#components/data-table` yêu cầu mục khai báo chính xác trong `imports`.
- **Không bao giờ import tệp khung vỏ hoặc định tuyến riêng tư của ứng dụng chủ**: Không sao chép hay import các thành phần shell riêng tư hay tiện ích `client/routing/` của ứng dụng chủ (`back-button.tsx`, `breadcrumbs.tsx`). Hãy khai báo các thư viện client dùng chung trong `peerDependencies`.
- **Token giao diện và phạm vi quét Tailwind**: Ưu tiên dùng token giao diện của ứng dụng chủ (`bg-background`, `text-foreground`, `border-border`, `bg-sidebar`) và các lớp tiện ích chuẩn. Khi portal thêm lớp tiện ích chưa từng dùng ở ứng dụng chủ, đảm bảo cấu hình quét nội dung của Tailwind đã bao gồm `packages/app-portal-*`.

### Giữ nguyên tham số truy vấn danh sách và liên kết quay lại

Portal không duy trì bộ nhớ tham số truy vấn route `useRouteSearches()` hay `useAncestorSearch()` của ứng dụng chủ. Thay vào đó, trạng thái danh sách (tìm kiếm, bộ lọc, sắp xếp, phân trang) đi theo URL qua `location.search`:

- **Chuyển tiếp `location.search` qua mọi liên kết**: Mọi liên kết đi từ danh sách tới ngăn kéo bản ghi, trang chi tiết, trang chỉnh sửa hoặc trang in — cũng như liên kết quay lại — đều nên truyền `{ pathname, search: location.search }` thay vì chuỗi đường dẫn trần.
- **Hiển thị liên kết quay lại tường minh**: Thanh tiêu đề của `PortalLayout` hiển thị tiêu đề của route khớp sâu nhất (`breadcrumb.title ?? navigation.title`) thay vì breadcrumb thiết lập qua `usePageBreadcrumb`. Hãy đặt một liên kết quay lại rõ ràng ngay phía trên `PageHeader` ở các trang con:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

Khi trang cha về mặt logic của một trang con không trùng với route cha (ví dụ trang in quay về trang chi tiết), hãy trỏ tới đường dẫn tuyệt đối của portal thay vì `'..'`, đồng thời vẫn giữ nguyên `search`.

### Liên kết portal tuyệt đối và URL tải tệp

- **Liên kết router tuyệt đối**: Không bao giờ ghi cứng `/main` hay đường dẫn gốc triển khai. Hãy ghép tiền tố đường dẫn tuyệt đối bằng `usePortal()?.portal.entry`:

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // ví dụ '/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **URL tải tệp và truy cập tài nguyên trực tiếp**: Các liên kết thuần không đi qua `usePortalApi()` (như tải tệp đính kèm hoặc URL đa phương tiện) nên tạo địa chỉ bằng `resolveAppUrl` kết hợp `api${entry}/...` để hoạt động ổn định dưới mọi đường dẫn gốc triển khai:

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## Tài liệu liên quan

- Route API, dịch vụ nghiệp vụ và phụ thuộc liên portal: [Mở rộng Server](server.md)
- Phạm vi tài nguyên 12 ngôn ngữ của portal và kiểm tra bản dịch tại ứng dụng chủ: [Mở rộng đa ngôn ngữ](i18n.md)
- Kiểm soát truy cập portal, thẻ phân quyền và quy tắc cô lập dữ liệu: [Phân quyền và ranh giới](../permissions-and-isolation.md)
- Quy ước component shadcn dùng chung và NocoBase UI Library: [Component giao diện](../../app/client/components.md)
