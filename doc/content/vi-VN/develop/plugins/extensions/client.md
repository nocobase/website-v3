---
title: Mở rộng Client
metaDescription: "Xây dựng plugin client NocoBase 3 xoay quanh defineClientPlugin, bao gồm route nghiệp vụ và cài đặt, thanh bên workspace, nút thao tác header, mục menu người dùng, mở rộng bố cục, ghi đè component route, client provider và trang có thể eject."
---

Một plugin cung cấp các năng lực trên trình duyệt thông qua `./client` bằng **`defineClientPlugin()`**, hàm này trả về một factory để ứng dụng chủ gọi trong `client/plugins.ts`. Các khái niệm cốt lõi về định tuyến, component và container được trình bày trong [Trang và menu](../../app/client/pages-and-menus.md) và [Client service và container](../../app/client/services-and-container.md); hướng dẫn này tập trung vào **toàn bộ các vị trí đóng góp của `defineClientPlugin()` và ranh giới liên gói đặc thù của plugin**.

## Tổng quan `defineClientPlugin` và các vị trí đóng góp

Khác với `defineServerPlugin()`, `defineClientPlugin<TOptions>()` trả về một **factory đăng ký** `AppClientPluginFactory<TOptions>`. Hầu hết các vị trí đóng góp đều chấp nhận giá trị tĩnh hoặc hàm phân giải `(options) => ...`:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import headerActions from './header-actions.js';
import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface HelpCenterOptions {
  readonly enabled?: boolean;
}

const helpCenter: AppClientPluginFactory<HelpCenterOptions> =
  defineClientPlugin<HelpCenterOptions>({
    packageName: '@nocobase/app-plugin-help-center',
    serviceProviders,
    reactProviders,
    routes: (options) =>
      options.enabled === false ? routes.map((r) => ({ ...r, disabled: true })) : routes,
    locales,
    headerActions,
  });

export default helpCenter;
```

| Trường | Hỗ trợ `(options) =>` | Mục đích |
| --- | --- | --- |
| `packageName` | Không | Tên gói có scope khớp `package.json#name`; xác định namespace đa ngôn ngữ mặc định và ID route toàn cục (`<packageName>:<name>`) |
| `routes` | Có | Các đóng góp route từ `defineAppRoutes()`, `defineSystemSettingsRoutes()` và `definePersonalSettingsRoutes()` |
| `serviceProviders` | Có | Các lớp khởi tạo `ServiceProvider` phía Client nhận `(app, { packageName, source, options })` |
| `reactProviders` | Có | React Provider thuộc lớp `root` hoặc `application` kèm thứ tự `before` / `after` tùy chọn |
| `locales` | Không | Manifest đa ngôn ngữ phía Client nạp lười 12 ngôn ngữ; xem [Mở rộng đa ngôn ngữ](i18n.md) |
| `headerActions` | Có | Các nút thao tác ở khu vực góc trên bên phải header, bên trái menu tài khoản |
| `userMenuItems` | Có | Các mục bên trong trình đơn thả xuống của tài khoản đã đăng nhập (kèm `overlay` tách rời tùy chọn) |
| `layoutExtensions` | Có | `provider` bọc khung giao diện sau đăng nhập và bảng `aside` bên phải (ví dụ bảng trợ lý luôn mở) |
| `routeComponentOverrides` | Có | Thay thế component của một route hiện có trong khi giữ nguyên đường dẫn, xác thực, phân quyền, menu và route con |

> [!NOTE]
> `defineClientPlugin()` không có mục đóng góp `config` phía client: các giá trị mặc định giao diện ứng dụng nằm trong `client/config/` của ứng dụng chủ, còn các thiết lập do server công bố được đọc qua `app.config.public.get()` (xem [Mở rộng cấu hình](configuration.md)). Mọi thành phần đăng ký tĩnh lúc khởi động (provider, header action, layout extension) đều được nạp trên mọi trang — hãy giữ lớp bọc thật gọn nhẹ và nạp lười phần giao diện nặng bằng `React.lazy()`.

## Đóng góp route: nghiệp vụ, cài đặt hệ thống và cài đặt cá nhân

### Ba khu vực route và cờ `disabled`

Tệp `client/routes.ts` có thể export một mảng kết hợp cả ba bề mặt sau:

| Hàm trợ giúp | Tiền tố mount | Quyền mặc định và tình huống sử dụng |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | Gốc ứng dụng | Các trang nghiệp vụ và không gian làm việc; khai báo tường minh `auth` và `authz` (ví dụ `pageAccess('orders')`) |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` | Cài đặt quản trị; gán `parent: SYSTEM_SETTINGS_CATEGORIES.<cat>` (`account`, `ai`, `messages`, `automation`, `data`, `application`, `system`, `other`); bỏ qua `authz` sẽ giới hạn chỉ dành cho quản trị viên toàn quyền |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` | Trang tự phục vụ của người dùng (tùy chọn cá nhân, khóa cá nhân); gán `parent: PERSONAL_SETTINGS_CATEGORIES.<cat>` (`account` hoặc `integrations`); mặc định mở cho mọi người dùng đã đăng nhập |

Khi tùy chọn plugin tắt các trang tích hợp sẵn (như `agents({ chatRoutes: false })`), hãy truyền `{ disabled: true }` thay vì bỏ hẳn phần đóng góp — cách này giải phóng đường dẫn cho ứng dụng chủ, đồng thời giúp các bản ghi đè, nút header và mục menu người dùng nhắm vào ID route đó tự rút gọn êm ái mà không ném lỗi.

```ts
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';

export function buildRoutes(enablePages = true): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          name: 'help',
          path: '/help',
          auth: 'required',
          authz: pageAccess('help'),
          navigation: { title: 'navigation.help', order: 100 },
          breadcrumb: { title: 'navigation.help' },
          componentLoader: () => import('./pages/help/index.js'),
        },
      ],
      { disabled: !enablePages },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.application,
        name: 'helpSettings',
        path: '/help', // Phân giải thành /settings/help
        authz: pageAccess('settings.help'),
        navigation: { title: 'settings.title', order: 100 },
        breadcrumb: { title: 'settings.title' },
        componentLoader: () => import('./pages/help/settings.js'),
      },
    ]),
  ];
}
```

### Gắn liên gói, thanh bên workspace và huy hiệu (badge)

- **Gắn liên gói (`parent`)**: các mục cấp gốc trong `defineAppRoutes()` có thể chỉ định `parent: '<packageName>:<groupName>'` để gắn dưới nhóm điều hướng hoặc layout route của một plugin khác; đường dẫn được phân giải tương đối theo đích trong khi bản dịch vẫn giữ nguyên namespace của plugin đóng góp. Đặt `navigation.visibility: 'optional'` cho các mục mặc định ẩn cho đến khi ứng dụng chủ đưa chúng vào `client/config/app-menu.ts` hoặc `settings-menu.ts`.
- **Thanh bên workspace (`route.sidebar`)**: chỉ cho phép trên các route có khung shell và `auth: 'required'` trong `defineAppRoutes()` (không được lồng nhau và không dùng trong phần settings). Hỗ trợ `primaryAction`, `footerItems` và `contentLoader` nạp lười cho điều hướng theo dữ liệu; bên trong trang, hãy gọi `useRouteSidebarActive()` để xử lý dự phòng khi shell tùy chỉnh tắt thanh bên.
- **Huy hiệu điều hướng (`navigation.badge`)**: nhận một React Hook trả về `{ count, tone?: 'default' | 'attention' }` hoặc `undefined` (`0` sẽ ẩn huy hiệu). Hãy đọc từ query cache được làm mới bởi realtime topic hoặc mutation thay vì gửi yêu cầu mạng mỗi lần render.

## Nút thao tác header, mục menu người dùng và mở rộng bố cục

### `headerActions` và `userMenuItems`

Mọi `name` phải là duy nhất trên toàn bộ ứng dụng và tất cả plugin vì ứng dụng chủ ẩn hoặc thay thế các mục theo `name`:

```ts
import {
  defineHeaderActions,
  defineUserMenuItems,
} from '@nocobase/app-client/plugins';

export const headerActions = defineHeaderActions([
  {
    name: 'notificationsInbox',
    order: 20,
    placement: 'beforeAccount', // Giữ nút ngay cạnh menu tài khoản kể cả trên thiết bị di động
    auth: 'required',           // Mặc định 'required'; đặt 'optional' cho header khi chưa đăng nhập
    routeId: '@nocobase/app-plugin-notification:inbox', // Tự động ẩn nếu route bị loại trừ hoặc không đủ quyền
    component: InboxButton,
  },
]);

export const userMenuItems = defineUserMenuItems([
  {
    name: 'switchWorkspace',
    order: 50,
    component: SwitchWorkspaceMenuItem,
    // Gắn bên ngoài dropdown để hộp thoại vẫn giữ nguyên khi menu đóng lại
    overlay: SwitchWorkspaceDialog,
  },
]);
```

Khi liên kết tới trang của một plugin tùy chọn khác, hãy bỏ `routeId` và bảo vệ việc hiển thị bên trong component bằng `useHasRoute('<packageName>:<routeName>')`.

### `layoutExtensions` và `routeComponentOverrides`

- **`layoutExtensions`**: bọc khung giao diện sau đăng nhập bằng một `provider` dùng chung và/hoặc hiển thị một bảng `aside` cố định cạnh nội dung chính (như ngăn trợ lý AI), được định danh bằng `name` duy nhất.
- **`routeComponentOverrides`**: cho phép plugin mở rộng hoặc plugin thương mại thay component của một route sẵn có trong khi giữ nguyên đường dẫn, xác thực, phân quyền và route con. Luôn truyền **`presentation: 'inherit'`** khi giữ nguyên kiểu hiển thị vùng chứa của route gốc (dialog, drawer, trang con) — bỏ trống `presentation` không tự động kế thừa:

```ts
routeComponentOverrides: () => [
  {
    routeId: '@nocobase/app-plugin-approvals:center',
    componentLoader: () => import('./pages/pro-center.js'),
    presentation: 'inherit',
  },
],
```

## Client `ServiceProvider`, React Provider và export component

### Điều khiển service và React Context bằng `options`

- **Client `ServiceProvider`**: chữ ký hàm khởi tạo là `constructor(app: ClientApplication, context: ClientServiceProviderContext<TOptions>)`, cho phép truy cập `context.options` xuyên suốt `register()`, `boot()` và `shutdown()`.
- **`reactProviders`**: khai báo `name`, `component`, `layer` (`'root'` hoặc `'application'`) và thứ tự `before` / `after` tùy chọn. Thay đổi trạng thái trong service không tự động kích hoạt React re-render; hãy kết nối cập nhật thông qua cơ chế đăng ký theo dõi (subscription) hoặc Context.

### Quyền sở hữu component UI của plugin và trang có thể eject

- **Quyền sở hữu component và `#imports`**: các component gốc từ shadcn / UI Library của NocoBase cài vào plugin thuộc quyền sở hữu của plugin trong `client/components/`, được phân giải thông qua `package.json#imports` và `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`). Giữ mọi import giá trị runtime phía Client (`react`, `react-router`, `@base-ui/react`, `cn`, `lucide-react`) trong `peerDependencies`. Gói chỉ chứa component có thể export các subpath công khai mà không cần điểm vào plugin `./client`, tuy nhiên các bản dịch thuộc sở hữu của plugin vẫn cần đăng ký một điểm vào locales.
- **Trang có thể eject (`nocobase.ejectable.client`)**: các trang đăng ký cho `nocobase plugin eject` phải là các mô-đun kết hợp thuần túy, không chứa import tương đối (`./` hay `../`), và gọi tường minh `useTranslation('<packageName>')` bất cứ khi nào chính trang đó hiển thị văn bản dịch (xem [Tùy biến mã nguồn](../delivery/source-customization.md)).

## Xác minh và kiểm thử

Dùng `@nocobase/app-testing/client` (`renderWithApp`, `answerApi`) để xác minh đăng ký plugin thực tế, điều hướng route, ẩn mục theo phân quyền và chuyển đổi ngôn ngữ (xem [Kiểm thử](../delivery/testing.md)):

```bash
pnpm --filter @nocobase/app-plugin-help-center check
```

## Tài liệu liên quan

- Hướng dẫn Client cốt lõi: [Trang và menu](../../app/client/pages-and-menus.md), [Client › Dịch vụ và container](../../app/client/services-and-container.md), [Component giao diện](../../app/client/components.md)
- Các hướng dẫn mở rộng plugin đi kèm: [Mở rộng Server](server.md), [Mở rộng cấu hình](configuration.md), [Mở rộng đa ngôn ngữ](i18n.md)
- Trang có thể eject và cấu trúc thư mục: [Tùy biến mã nguồn](../delivery/source-customization.md), [Cấu trúc plugin](../start/plugin-structure.md)
