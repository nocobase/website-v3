---
title: Trang và menu
metaDescription: "Khai báo route phía client trong NocoBase 3 với defineAppRoutes, route cài đặt hệ thống và cài đặt cá nhân, defaultChild, lớp phủ route có DiscardScope tự động, thanh bên không gian làm việc, menu khai báo, chế độ hộp thoại Cài đặt cá nhân và ghi đè khi eject plugin."
---

NocoBase 3 sử dụng định nghĩa route dạng khai báo để mô tả URL, trình tải trang theo yêu cầu (lazy loader), khung chứa hiển thị, quy tắc xác thực và phân quyền, thanh bên không gian làm việc cùng đường dẫn breadcrumb, đồng thời tách việc gom nhóm và sắp xếp thứ tự menu vào các tệp cấu hình chuyên biệt.

## Đăng ký route và ba khu vực giao diện

### defineAppRoutes, cài đặt hệ thống và cài đặt cá nhân

`@nocobase/app-client/plugins` (và `@nocobase/app-client`) xuất ra ba hàm hỗ trợ riêng cho từng khu vực giao diện:

| Hàm hỗ trợ | Tiền tố gắn kết | Khu vực giao diện và danh mục tích hợp sẵn |
| --- | --- | --- |
| `defineAppRoutes(routes, options?)` | `/` | Các route không gian làm việc chính; `options` nhận `{ layout?: 'none' | 'fullWidth'; disabled?: boolean }` |
| `defineSystemSettingsRoutes(routes, options?)` | `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`) | Cài đặt hệ thống; `SYSTEM_SETTINGS_CATEGORIES` (`account`, menu con `ai` theo mặc định, `messages`, `automation`, `data`, `application`, `system`, dự phòng `other`) |
| `definePersonalSettingsRoutes(routes, options?)` | `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`) | Cài đặt cá nhân; `PERSONAL_SETTINGS_CATEGORIES` (dự phòng `account`, `integrations`; các bí danh cũ `preferences`/`messages`/`other` ánh xạ về `account`) |

Khai báo các route của ứng dụng trong `client/routes.ts` và kết nối chúng trong `client/runtime.ts`:

```ts
// client/routes.ts
import {
  actionAccess,
  defineAppRoutes,
  pageAccess,
} from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    componentLoader: () => import('./pages/orders/list.js'),
    auth: 'required',
    authz: pageAccess('orders'),
    navigation: { title: 'nav.orders', icon: 'shopping-bag', order: 10 },
    children: [
      {
        name: 'orders.new',
        path: 'new',
        componentLoader: () => import('./pages/orders/create-dialog.js'),
        authz: actionAccess('orders', 'create'),
        presentation: { kind: 'dialog', title: 'orders.newTitle' },
      },
      {
        name: 'orders.detail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
        presentation: { kind: 'child-page' },
      },
    ],
  },
]);
```

### Route con mặc định và loại trừ ở thời điểm chạy

- **`defaultChild` tích hợp sẵn**: các trang hoặc nhóm có đường dẫn và chứa route con có thể đặt `defaultChild: '<childName>'`. Quá trình kiểm tra khi khởi động sẽ đảm bảo mục tiêu là một trang con cháu có đường dẫn tĩnh và tự động gắn `<Route index element={<Navigate replace to={route.defaultChild.path} />} />` mà không cần viết thủ công `matchPath` hay `<Navigate>`.
- **Vô hiệu hóa và loại trừ route**: từng phần đóng góp route đều chấp nhận `{ disabled: true }`; runtime của ứng dụng chủ cũng có thể tắt cả khu vực hoặc danh sách ID trong `client/runtime.ts` thông qua `defineAppRuntime({ excludedRouteIds, systemSettingsRoutes: false, personalSettingsRoutes: false })`.
- **Lưu ý về `client.systemSettings.enabled`**: đặt `client.systemSettings.enabled: false` trong tệp tĩnh `config.yaml` sẽ gỡ `/settings` khỏi `AppRouter`, nhưng `server/config/client.ts` không đánh dấu trường này là `writable`, do đó không thể thay đổi thông qua `nocobase config set`.

## Tham số đường dẫn, lồng cấp và kiểu hiển thị

### Đường dẫn tĩnh, tham số động và trạng thái truy vấn

- Các phân đoạn tĩnh (`orders/new`) và tham số động (`orders/:id`) cùng tồn tại hoàn toàn rõ ràng; các đường dẫn chuẩn hóa bị trùng lặp hoặc tên tham số xung đột ở cùng cấp (`:id` so với `:orderId`) sẽ khiến kiểm tra khởi động báo lỗi.
- Lưu trữ bộ lọc danh sách, sắp xếp và phân trang trong tham số truy vấn URL bằng `useListLocation` và `useTableUrlState` ở tài liệu [Yêu cầu API](api-requests.md). Kiểm tra xem một route đích tùy chọn có được đăng ký hay không bằng `useHasRoute(routeId)`.

### Trang con, hộp thoại route và ngăn kéo route

Route con khai báo cách hiển thị đè lên route cha thông qua `presentation` (`AppClientRoutePresentation`):

| `presentation.kind` | Hành vi và component khung chứa |
| --- | --- |
| `'content'` | Kết xuất trực tiếp bên trong `<Outlet />` của route cha |
| `'child-page'` | Phủ lên vùng nội dung chính của route cha trong khi giữ nguyên trạng thái trang cha; bọc route con bằng `<RouteChildPage>` (`#components/route-child-page`) |
| `'dialog'` | Mở hộp thoại modal đè lên trang cha (bắt buộc có `presentation.title`, tùy chọn `namespace`); bọc route con bằng `<RouteDialog>` (`#components/route-overlay`) |
| `'drawer'` | Mở ngăn kéo trượt bên đè lên trang cha (bắt buộc có `presentation.title`, tùy chọn `namespace`); bọc route con bằng `<RouteDrawer>` |

`@nocobase/app-client/route-containers` chia sẻ `RouteOverlayContext`, `RouteOverlayHostContext` và `RouteChildPageHostContext` để lớp phủ của plugin và ứng dụng dùng chung một khung chứa duy nhất.

### Quay lại trang cha, DiscardScope tự động và bộ chặn điều hướng

- **Quay lại và giữ nguyên bộ lọc**: sử dụng `<BackButton>` (`#components/back-button`) hoặc `useAncestorSearch(pathname, publicKeys)` để quay về danh sách cha mà vẫn giữ nguyên các tham số tìm kiếm.
- **Bộ chặn thay đổi chưa lưu tự động (`DiscardScope`)**: `<RouteDialog>`, `<RouteDrawer>` và `<RouteChildPage>` **tự động bọc nội dung con bên trong `DiscardScope`**. Hãy truyền `values` và `savedValues` vào `<FeedbackForm>` (`#components/feedback-form`), hoặc truyền thêm prop tùy chọn `dirty` trên lớp phủ, để có hộp thoại xác nhận hủy thay đổi đồng nhất khi nhấn nền tối, nhấn `Esc`, bấm nút Quay lại của trình duyệt hoặc chuyển route. **Không tự thêm một `AlertDialog` và `useNavigationGuard` thủ công thứ hai bên trong `RouteDialog`.**
- **Chữ ký bộ chặn tùy chỉnh**: với các kiểm tra rời trang không thuộc biểu mẫu, truyền `(attempt: NavigationAttempt) => boolean | Promise<boolean>` vào `useNavigationGuard`, trong đó `attempt` cung cấp `{ action: 'push' | 'replace' | 'pop'; destination?: Partial<Path> }`. Các thay đổi độ sâu lớp phủ trên cùng một URL do `useOverlayBackDismiss` trên di động kích hoạt sẽ tự động bỏ qua bộ chặn trang.

## Xác thực, phân quyền và ràng buộc bố cục

### Chuyển hướng sau đăng nhập, kế thừa authz và giá trị mặc định của cài đặt cá nhân

- **Tự động chuyển hướng sau đăng nhập**: `auth` nhận `'required'` (mặc định), `'guest'` hoặc `'optional'`. Truy cập chưa xác thực vào route có `auth: 'required'` sẽ chuyển hướng sang `/login?redirect=<encodedPath>`, và `GuestAuthentication` đưa người dùng quay lại đúng đường dẫn nội bộ đã được kiểm định sau khi đăng nhập.
- **Kiểm tra `authz` và mảng điều kiện HOẶC (OR)**: nhận `'skip'`, `'unrestricted'`, một kiểm tra đơn lẻ (`pageAccess`, `actionAccess`), hoặc một mảng kiểm tra không rỗng (ngữ nghĩa HOẶC). Route con kế thừa `authz` từ route tổ tiên gần nhất khi bỏ trống.
- **Giá trị mặc định ở cấp cao nhất**:
  - Các trang cấp cao nhất có `auth: 'required'` trong `defineAppRoutes` và `defineSystemSettingsRoutes` mặc định dùng `'unrestricted'` khi bỏ trống `authz` (kèm cảnh báo ở chế độ phát triển).
  - **Ngoại lệ của `definePersonalSettingsRoutes`**: bỏ trống `authz` trên các trang cài đặt cá nhân có `auth: 'required'` sẽ mặc định là **`'skip'`** để mọi người dùng đã đăng nhập đều quản lý được tài khoản của mình.
  - Các route có `auth: 'guest'` và `'optional'` mặc định là `'skip'`.

### Quy tắc bố cục, bảo toàn bản nháp khi kiểm tra lại quyền và thử tải lại

- **Ma trận `layout`**: nhận `'fullWidth'` hoặc `'none'` và yêu cầu `auth: 'required'`. `defineSystemSettingsRoutes()` **chỉ cho phép `'fullWidth'`**; `definePersonalSettingsRoutes()` **không cho phép khai báo `layout`**; route con cháu không được ghi đè `layout` của trang tổ tiên.
- **Bảo toàn bản nháp khi kiểm tra lại quyền**: khi sự kiện vô hiệu hóa quyền theo thời gian thực kích hoạt việc kiểm tra lại trên trang đang hiển thị, `ClientRoute` tạm ẩn cây giao diện bên trong `<Activity mode="hidden">` của React 19 đồng thời chặn điều hướng thông qua `useNavigationGuard` và `beforeunload`. Nếu vẫn còn quyền, bản nháp chưa lưu được giữ nguyên vẹn; nếu bị thu hồi quyền, trang mới gỡ bỏ để chuyển sang màn hình từ chối truy cập.
- **Khôi phục lỗi tải chunk hai bước**: khi lệnh import theo yêu cầu thất bại, giao diện hiện nút **Thử lại (Retry)** trước, sau đó bổ sung thêm thao tác **Tải lại trang (Reload page)** nếu thử lại vẫn lỗi (vượt qua lỗi module-map cũ trên trình duyệt).

## Tổ chức menu, thanh bên không gian làm việc và mở rộng thanh tiêu đề

### Menu ứng dụng và menu cài đặt dạng khai báo

Bố cục menu nằm trong `client/config/` sử dụng các hàm cơ sở từ `@nocobase/app-client/menu` (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`):

- `client/config/app-menu.ts`: điều hướng chính (`appMenu`) và thanh bên theo từng không gian làm việc (`sidebarMenus`).
- `client/config/settings-menu.ts`: cài đặt hệ thống (`systemSettingsMenu`, thay thế cho `defineSettingsCategories()` đã ngừng dùng) và cài đặt cá nhân (`personalSettingsMenu`).
- `client/config/header-menu.ts`: thao tác trên thanh tiêu đề (`headerActionsMenu`) và menu người dùng (`userMenu`).

Cả sáu cấu hình xuất ra đều chấp nhận một **mảng mục tĩnh** hoặc một **hàm dựng `(context) => entries`**. Trạng thái đóng mở menu con được lưu giữ xuyên suốt các lần gỡ ngăn kéo di động thông qua `useMenuFolds` / `useSettingsFolds`, tự động mở rộng các mục cha của mục đang hoạt động.

### Thanh bên không gian làm việc và thao tác chính

Bên trong `defineAppRoutes()`, **cả trang lẫn nhóm thuần đều có thể khai báo `sidebar`** (yêu cầu `auth: 'required'`, `layout !== 'none'` và không nằm trong một `sidebar` tổ tiên nào khác):

```ts
{
  name: 'approvals',
  path: '/approvals',
  auth: 'required',
  navigation: { title: 'nav.approvals', icon: 'stamp' },
  sidebar: {
    backLabel: 'nav.backToWorkspace',
    primaryAction: {
      title: 'approvals.initiate',
      icon: 'plus',
      // Dùng routeId (tên thuần, <pkg>:<name> hoặc app:<name>) hay useAction tại chỗ
      useAction: () => ({ onSelect: () => openInitiateModal() }),
    },
    footerItems: [{ routeId: 'approvals.settings' }],
    contentLoader: () => import('./pages/approvals/sidebar-content.js'),
  },
  children: [/* ... */],
}
```

- Một nhóm thuần có khai báo `sidebar` sẽ thu gọn thành một liên kết duy nhất trên menu chính và điều hướng tới trang con đầu tiên mà người dùng có quyền truy cập.
- Khóa tên thuần trong `sidebarMenus` chỉ khớp với route của ứng dụng (`source === 'application'`); thanh bên thuộc plugin phải sử dụng dạng `<packageName>:<routeName>`.
- `useSidebarReturn` theo dõi lịch sử chuyển khu vực để nút quay lại ở đầu thanh bên đưa người dùng về đúng không gian làm việc trước đó.

### Thao tác thanh tiêu đề, mục menu người dùng, huy hiệu và mở rộng bố cục

- **Thao tác thanh tiêu đề (`defineHeaderActions` / `defineHeaderActionOverrides`)**: hỗ trợ `name`, `order`, `placement?: 'auto' | 'beforeAccount'`, `component`, `auth?: 'required' | 'optional'`, `routeId?`, `badge?` và `visibility?: 'default' | 'optional'`. Dưới mức `768px`, các thao tác thông thường giữ tối đa 2 mục hiển thị trực tiếp (gộp phần tràn vào popover Thêm và cộng dồn số lượng huy hiệu bị tràn với mức khẩn cấp cao nhất `danger > attention > default`), trong khi `beforeAccount` luôn giữ hiển thị trực tiếp.
- **Mục menu người dùng (`defineUserMenuItems` / `defineUserMenuItemOverrides`)**: `component` nhận `{ closeMenu }`; gắn hộp thoại modal qua `overlay?: ComponentType` để việc đóng trình đơn thả xuống không làm gỡ bỏ hộp thoại đang mở.
- **Huy hiệu (badge)**: `AppLayout` kết xuất menu chính, menu không gian làm việc và menu cài đặt qua `<ComposedNavigation>` và `<SettingsNavigation>` (`<NavigationMenu>` chỉ dùng cho nút Cài đặt hệ thống ghim ở chân thanh bên). Truyền huy hiệu động qua `<ComposedNavigation badges={...} />` hoặc `navigation.badge`; **các mục trang nằm trong menu con đóng mở được cũng hiển thị `SubEntryBadge`**.
- **Mở rộng bố cục (`defineLayoutExtensions`)**: plugin đóng góp `{ name, provider?, aside? }` được gắn trong `AppLayoutProviders` và `<AppAsideOutlet>` bên cạnh `<main>` (ví dụ các bảng AI gắn cạnh).

### Chế độ hộp thoại Cài đặt cá nhân và breadcrumb

- **Chế độ hộp thoại Cài đặt cá nhân**: đặt `client.personalSettings.openMode: 'dialog'` (mặc định `'page'`) trong `config/config.yaml` để `usePersonalSettingsNavigation()` mở `/me/*` bên trong hộp thoại modal thông qua `?personalSettings=<subpath>`, giữ nguyên trang nền đang mở và bỏ qua các bộ chặn rời trang của trang nền.
- **Breadcrumb động**: `Breadcrumbs` tự động bao gồm các trang menu tổ tiên, chèn cấp trang chủ khu vực cài đặt lên đầu và ẩn các trang tổ tiên không có quyền. Bổ sung các phân đoạn động (như mã đơn hàng) bằng `usePageBreadcrumb(levels)` (các cấp được so sánh bằng `JSON.stringify`, vì vậy hãy giữ chúng ở dạng có thể tuần tự hóa JSON).

## Gắn kết liên gói và ghi đè component

### Quy tắc gắn qua parent và phân loại nhóm cài đặt

- **Mục tiêu `parent`**: có thể trỏ tới một nhóm thuần hoặc một **trang bố cục có khai báo `children`**. Trong các đóng góp cài đặt hệ thống/cài đặt cá nhân, tên `parent` dạng thuần sẽ nhắm tới danh mục cài đặt dùng chung (rơi về `'other'` / `'account'` nếu không khớp).
- **Siêu dữ liệu nhóm cài đặt**: các danh mục cài đặt cấp cao nhất đặt `category: true` (chỉ ở cấp gốc, tùy chọn `submenu?: boolean`); nhóm cài đặt lồng bên trong bắt buộc khai báo `kind: 'module' | 'submenu'` (`kind: 'module'` kết xuất các trang con thành các tab gắn với URL qua `SettingsModulePage` và hỗ trợ `defaultOpen`).

### Ghi đè khi eject plugin và lưu ý về presentation

Tùy biến trang của plugin bằng lệnh `pnpm nocobase plugin eject <plugin>`, thao tác này sẽ ghi phần đăng ký vào `client/overrides/index.ts` (đã được nối sẵn trong `client/runtime.ts` thông qua `applyClientRouteComponentOverrides`).

**Lưu ý quan trọng**: `applyClientRouteComponentOverrides()` **mặc định bỏ qua `presentation` của route gốc**. Khi ghi đè một route dạng `dialog`, `drawer` hoặc `child-page` của plugin, hãy **khai báo tường minh `presentation: 'inherit'`** (hoặc cung cấp đối tượng `presentation` tùy chỉnh), nếu không trang sẽ kết xuất nội tuyến thay vì nằm trong lớp phủ:

```ts
// client/overrides/index.ts
import { defineClientRouteComponentOverrides } from '@nocobase/app-client/plugins';

export default defineClientRouteComponentOverrides([
  {
    packageName: '@nocobase/app-plugin-users',
    routeName: 'users.create',
    componentLoader: () => import('./users/create-dialog.js'),
    presentation: 'inherit', // giữ nguyên khung chứa dialog / drawer / child-page
  },
]);
```

## Tham chiếu cấu hình route

| Trường | Áp dụng cho | Mặc định / quy tắc |
| --- | --- | --- |
| `name` | Trang / nhóm | Bắt buộc, duy nhất trong phạm vi gói; kết hợp cùng tên gói để tạo `routeId` |
| `path` | Trang / nhóm có đường dẫn | Các phân đoạn tĩnh, tương đối hoặc `:param`; từ chối các route cùng cấp xung đột |
| `componentLoader` | Trang | `() => import('./page.js')`; được bọc trong `<NamespaceScope ns={route.packageName}>` |
| `defaultChild` | Trang / nhóm có đường dẫn | Tên trang con cháu có đường dẫn tĩnh dùng cho chuyển hướng `index` tự động |
| `auth` | Trang / nhóm | `'required'` (mặc định), `'guest'`, `'optional'`; không thể thay đổi ở route con cháu |
| `authz` | Trang / nhóm | `'skip'`, `'unrestricted'`, một kiểm tra đơn lẻ hoặc mảng điều kiện HOẶC không rỗng; cài đặt cá nhân mặc định `'skip'` |
| `layout` | Trang / nhóm | `'fullWidth' | 'none'`; yêu cầu `auth: 'required'`; cài đặt hệ thống chỉ cho phép `'fullWidth'`; cài đặt cá nhân không cho phép `layout` |
| `presentation` | Trang con | `{ kind: 'content' | 'child-page' | 'dialog' | 'drawer', title?, namespace? }` |
| `sidebar` | Trang ứng dụng / nhóm thuần | `true` hoặc `{ primaryAction?, footerItems?, backLabel?, contentLoader? }`; không được lồng nhau |
| `navigation` | Trang / nhóm | `{ title, icon?, order?, badge?, hidden? }` |
| `parent` | Gắn kết liên gói | `routeId` của nhóm hoặc trang bố cục đích (tên thuần trỏ tới danh mục cài đặt dùng chung) |
| `category` / `kind` / `submenu` / `defaultOpen` | Nhóm thuần cài đặt | Danh mục cấp cao nhất dùng `category: true`; nhóm con bắt buộc có `kind: 'module' | 'submenu'` |

## Tài liệu liên quan

- Xây dựng trang theo chuẩn shadcn và khối giao diện NocoBase UI Library: [Component giao diện](components.md)
- Bảo vệ route bằng `auth` và `authz`, đồng thời kiểm tra quyền trên giao diện: [Xác thực và phân quyền](auth.md)
- Đa ngôn ngữ hóa tiêu đề điều hướng, breadcrumb và nội dung trang: [Đa ngôn ngữ](i18n.md)
- Hướng dẫn sử dụng về các khu vực bố cục mặc định và tổ chức menu: [Sổ tay › Trang và menu](../../../manual/foundation/pages-and-menus.md)
