---
title: Xác thực và phân quyền
metaDescription: "Đọc trạng thái phiên, các hook năng lực xác thực và thao tác headless phía client trong NocoBase 3, khai báo bộ chặn route với pageAccess và actionAccess, kiểm soát hiển thị giao diện bằng useCan, cũng như mở rộng trình chỉnh sửa vai trò và API key."
---

Xác thực và phân quyền phía client do `@nocobase/app-plugin-authentication/client` và `@nocobase/app-plugin-authorization/client` cung cấp. Bộ chặn ở frontend và việc ẩn hiện nút điều khiển theo điều kiện giúp tối ưu trải nghiệm người dùng và lược gọn menu, nhưng mọi thao tác đọc và ghi dữ liệu vẫn bắt buộc phải được thực thi kiểm tra độc lập trên máy chủ — xem [Xác thực phía server](../server/authentication.md) và [Phân quyền phía server](../server/authorization.md).

## Trạng thái phiên, năng lực xác thực và các hook xác thực headless

### useAuthentication, signedOut và định danh phiên

Đọc trạng thái phiên và kích hoạt đăng xuất thông qua các hook từ `@nocobase/app-plugin-authentication/client`:

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // Trả về "${userId}:${sessionId}" hoặc null (một chuỗi khóa, không phải đối tượng)
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // Luôn gọi signedOut() sau khi xác nhận đăng xuất thành công, không gọi refresh()
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Đăng xuất ({session.user.name})
    </button>
  );
}
```

Ba hành vi quan trọng cần nắm:

1. **`signedOut()` so với `refresh()`**: `refresh()` chỉ xóa `session` khi gặp `401` hoặc `data: null`. Với lỗi `5xx`, `429` hoặc mất kết nối mạng, `refresh()` **giữ nguyên `session` hiện tại** và ném `SessionReadError`. Sau khi xác nhận đã đăng xuất, luôn gọi `signedOut()`.
2. **`useSessionIdentity()` trả về chuỗi kết hợp**: có định dạng `${session.user.id}:${session.session.id}` hoặc `null`, phù hợp làm khóa bộ nhớ đệm hoặc `key` trong React chứ không phải đối tượng có cấu trúc.
3. **`adoptSession(token)`**: tiếp nhận một phiên đang chờ (đi cặp với `pendingSessionToken`) trong các luồng đăng nhập nhiều bước hoặc phê duyệt thiết bị.

### Khả năng tự đăng ký, năng lực đặt lại mật khẩu và các hook thao tác

Các hook thao tác được xuất từ cả `@nocobase/app-plugin-authentication/client` lẫn `@nocobase/app-plugin-authentication/client/actions`:

```tsx
import {
  usePasswordResetCapability,
  usePasswordSignInAvailable,
  useSignUpAvailable,
} from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  usePasswordLogin,
} from '@nocobase/app-plugin-authentication/client/actions';

const passwordSignInAvailable = usePasswordSignInAvailable(); // boolean, thay đổi theo công tắc trực tuyến
const signUpAvailable = useSignUpAvailable(); // boolean đọc từ config.public
const resetCapability = usePasswordResetCapability(); // đối tượng truy vấn, KHÔNG phải boolean!
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // chứa '@' sẽ điều hướng sang signIn.email, ngược lại sang signIn.username
const resolveAuthError = useAuthenticationErrorResolver();
```

- **Không xử lý `usePasswordResetCapability()` như một giá trị boolean**: hook này truy vấn `GET authentication/capabilities` (bộ nhớ đệm WeakMap 60 giây theo từng `ApiClient`) và trả về `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }`. Luôn kiểm tra `resetCapability.data?.passwordResetAvailable === true`.
- Khi đăng nhập bằng mật khẩu bị tắt trực tuyến, `usePasswordSignInAvailable()` trả về `false`, và trang đăng nhập tùy chỉnh nên ẩn biểu mẫu mật khẩu theo đó. Trạng thái bước xác thực hai yếu tố tích hợp sẵn có thể đọc bằng `useTwoFactorChallenge()`. Các hook thao tác bổ sung khác bao gồm `usePasswordRegistration()`, `usePasswordResetRequest()` và `usePasswordReset()`.

### Phương thức đăng nhập động, trình xác thực và mở rộng từ plugin

Trang đăng nhập mặc định (`client/pages/auth/login.tsx`) dùng `useAuthenticatorSignInMethods()` và `useAuthenticatorSignInButtons()` để lấy các trình xác thực đang bật trên máy chủ (`GET authentication/signIn`), hiển thị toast lỗi từ tham số callback OAuth `?error=...`, và kích hoạt SSO trong ứng dụng (`inApp.match()` / `inApp.signIn()`).

- **Khi nào nên truyền `authentication({ signInButtons, signInMethods })`**: hãy để trống cả hai khi dùng các hook đăng nhập động để những trình xác thực được bật trong Cài đặt hệ thống tự động xuất hiện. Chỉ truyền vào khi ứng dụng muốn cố định danh sách phương thức trên trang đăng nhập.
- **Đăng ký trình xác thực tùy chỉnh, phần giữ chỗ và plugin client của Better Auth**: plugin đăng ký loại trình xác thực vào `clientAuthenticatorTypesToken` trong giai đoạn `boot()` (`clientPlugin`, `signInForm`, `onSignInClick`, `inApp`, `accountSecurityPanel`, `settingsForm`) và mở rộng khai báo kiểu cho `AuthClient`. Với những plugin xác thực được cài sẵn nhưng mặc định chưa đăng ký, như passkey và các plugin nền tảng làm việc của bản Professional, `authenticatorPlaceholdersToken` có thể đưa một dòng lệnh kích hoạt để sao chép vào menu `+` của **System settings › Authentication**; sau khi đăng ký plugin phía máy chủ, biểu mẫu đầy đủ sẽ thay thế dòng lệnh này:

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

`<AuthenticatorSecurityPanels />` kết xuất các bảng liên kết trình xác thực tại trang Tài khoản & bảo mật, trong khi `AuthenticationGuard`, `RequiredAuthentication` và `GuestAuthentication` xử lý luồng điều hướng hai chiều `/login?redirect=<encodedPath>`.

## Bộ chặn route frontend và quyền truy cập trang

### Sáu nhóm route và các đường dẫn dành riêng

`pageAccess` và `actionAccess` được xuất từ **`@nocobase/app-client/plugins`** (không phải từ gói gốc `@nocobase/app-client`). `definePortalRoutes` thuộc plugin Enterprise **`@nocobase/app-plugin-multi-portal/client/routes`**.

| Nhóm route | Hàm hỗ trợ | `auth` | `authz` khuyến nghị |
| --- | --- | --- | --- |
| Trang khách (đăng nhập, đăng ký, đặt lại mật khẩu) | `defineAppRoutes` | `'guest'` (bắt buộc với đường dẫn dành riêng) | Bỏ trống (mặc định `'skip'`) |
| Trang công khai / bán công khai (ví dụ `/device`) | `defineAppRoutes` | `'optional'` | Bỏ trống (mặc định `'skip'`) |
| Trang không gian làm việc chính | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| Trang cài đặt hệ thống | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| Trang cài đặt cá nhân (`/me/*`) | `definePersonalSettingsRoutes` | `'required'` | Bỏ trống (mặc định `'skip'`) |
| Trang Portal (Enterprise) | `definePortalRoutes` | Cố định `'required'` (do gốc portal áp đặt; bỏ trống trên trang con) | Quy tắc phân quyền Portal (`pageAccess('<key>')`, `actionAccess(...)` hoặc `'skip'`) |

Kiểm tra khi khởi động thực thi ba quy tắc: các đường dẫn dành riêng `/login`, `/register`, `/forgot-password` và `/reset-password` bắt buộc dùng `auth: 'guest'`; route con không được thay đổi giá trị `auth` kế thừa; và trường `access` cũ đã bị loại bỏ sẽ báo lỗi ngay lập tức.

### Route con theo thao tác, mảng điều kiện HOẶC (OR) và giá trị dự phòng mặc định

- Dùng `actionAccess('orders', 'create')` trên các hộp thoại, ngăn kéo hoặc trang con thực hiện thao tác, hoặc truyền mảng không rỗng `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]` để đối khớp theo điều kiện HOẶC (OR).
- Route con tự kế thừa `authz` của route tổ tiên gần nhất khi bỏ trống. Ở các route cấp cao nhất có `auth: 'required'`, bỏ trống `authz` mặc định thành `'unrestricted'` (có cảnh báo ở chế độ phát triển) trong `defineAppRoutes` và `defineSystemSettingsRoutes`, nhưng mặc định là **`'skip'`** trong `definePersonalSettingsRoutes`.

### Đặt lại bộ nhớ đệm phiên và vô hiệu hóa quyền theo thời gian thực

- **Thứ tự tô-pô và đặt lại truy vấn**: `AuthorizationProvider` khai báo `after: ['@nocobase/app-plugin-authentication:authentication']`. Mỗi khi `sessionKey` thay đổi, nó gọi `authz.resetSession()` và gắn lại `<Fragment key={sessionKey}>`, xóa sạch bộ nhớ đệm TanStack Query của `RoutesQueryClientProvider` ở lớp trong cùng để tuyệt đối không rò rỉ dữ liệu giữa các tài khoản.
- **Vô hiệu hóa theo thời gian thực kèm bảo toàn bản nháp**: `AuthorizationServiceProvider` đăng ký qua [Đăng ký thời gian thực](realtime.md) các chủ đề `authorization:permissions-changed` và `authorization:permissions-changed:global`. Trong lúc kiểm tra lại trực tuyến, `ClientRoute` tạm ẩn trang đang hiển thị trong `<Activity mode="hidden">` của React 19 để bản nháp biểu mẫu chưa lưu vẫn còn nguyên nếu người dùng vẫn có quyền, và chỉ gỡ trang để chuyển sang màn hình từ chối khi quyền bị thu hồi.

## Hiển thị nút bấm và năng lực ở cấp dòng dữ liệu

### Sử dụng useCan, useRolePermission và AuthorizationClient

Sử dụng các hook từ `@nocobase/app-plugin-authorization/client` để kiểm soát các phần tử tương tác:

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Đóng an toàn (fail-closed): can là false khi đang chờ hoặc lỗi; hỗ trợ { enabled } và retry()
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Phê duyệt</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Làm mới quyền
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` so sánh `check` bằng `JSON.stringify`, luôn giữ cơ chế đóng an toàn (fail-closed) và trả về `{ can, isPending, error, retry }`.
- `useAuthorizationRevision()` theo dõi số phiên bản snapshot quyền; các dịch vụ ngoài React phân giải `authorizationClientToken` (`can`, `snapshot`, `revision`, `invalidate`, `onInvalidated`).

### Kết hợp năng lực cấp dòng do máy chủ tính toán

`useCan()` chỉ kiểm tra quyền thô ở cấp trang hoặc thao tác, không bao giờ kiểm tra quyền sở hữu bản ghi, quy tắc chia sẻ hay ràng buộc máy trạng thái. Hãy điều khiển các nút bấm theo từng dòng dựa trên cờ năng lực do máy chủ trả về (như `record.permissions?.canEdit` hoặc `availableTransitions` của vòng đời) giao với kết quả của `useCan()`.

## Mở rộng trình chỉnh sửa vai trò và API key

### Ánh xạ tiêu đề trang và thứ tự menu cài đặt

- **Định dạng và phạm vi của `pageTitles`**: `authorization({ pageTitles })` trong `client/plugins.ts` (lấy dữ liệu từ `client/pages/settings/page-permission-titles.ts`) nhận `Readonly<Record<string, string>>` ánh xạ **tên `name` của route ứng dụng** (chỉ áp dụng cho `route.source === 'application'`, không áp dụng cho route plugin) sang **khóa dịch đa ngôn ngữ của ứng dụng** (không dùng đối tượng `{ en-US, zh-CN }`).
- **Thứ tự menu và hàm tải lười `loadSettingsMenuSlots()`**: `client/pages/settings/permission-catalog.ts` căn chỉnh các mục trong trình chỉnh sửa cho khớp với thanh bên thông qua `permissionSettingsMenu(resolveSettingsMenu(...))`. Các trình chỉnh sửa tùy chỉnh cần lấy vị trí menu phải tải theo yêu cầu bằng **`loadSettingsMenuSlots()`** từ `@nocobase/app-plugin-authorization/client/settings`, vì `useSettingsMenuSlots` không được xuất trực tiếp.
- `client/pages/settings/permission-workspace.ts` đã đánh dấu `@deprecated` do `authz.resources.define` phía máy chủ hiện điều khiển trực tiếp trình chỉnh sửa vai trò.

### Mở rộng tab vai trò, quy tắc dữ liệu và đối tượng kiểm tra quyền

`authorizationSettingsToken` (`@nocobase/app-plugin-authorization/client/settings`) cung cấp bốn sổ đăng ký (registry):

| Sổ đăng ký | Mục đích |
| --- | --- |
| `pageTabs` | Các tab phân quyền cấp cao nhất (`roles`, `dataRules`, `permissionCheck`) |
| `ruleTabs` | Các tab quy tắc dữ liệu (truy cập mặc định, quy tắc giới hạn, quy tắc chia sẻ) |
| `roleTabs` | Các tab tùy chỉnh bên trong trình chỉnh sửa vai trò và API key |
| `checkSubjects` | Bộ chọn chủ thể trong mục Kiểm tra quyền (người dùng, system API key, personal API key) |

**Các trường bắt buộc khi `roleTabs` nhắm tới `'apiKey'`**: khi đăng ký một tab có `targets: ['role', 'apiKey']`, bạn **bắt buộc phải cung cấp `resourceTypes` hoặc `surfaces` không rỗng** (kèm tùy chọn `ownsResource`); nếu không, `tabsFor(tabs, 'apiKey')` sẽ âm thầm ẩn tab khỏi trình chỉnh sửa API key. Component của tab nhận `AuthorizationRoleTabProps` (`value`, `onChange`, `ceiling`, `lapsed`, `unrestricted`, `onSummary`, `onRisky`).

### Tích hợp plugin API key phía client

Plugin cài sẵn `@nocobase/app-plugin-api-keys/client` tự động đăng ký thông qua `ApiKeysServiceProvider`:

- Thêm `'api-key'` (`apiKeyClient()`) vào `clientAuthenticatorTypesToken`, kích hoạt `authClient.apiKey.*`.
- Thêm `'systemKey'` và `'personalKey'` vào `authorizationSettingsToken.checkSubjects` để mô phỏng trong công cụ Kiểm tra quyền.
- Gắn `/me/api-keys` và `/settings/api-keys` (`pageAccess('settings.apiKeys')`; thao tác tạo dùng `actionAccess('apiKeys', 'manage')`) đồng thời xuất `API_KEY_ROUTES` và các hàm hỗ trợ thời hạn hết hiệu lực.

## Tài liệu liên quan

- Lớp bảo vệ xác thực, bộ xác thực, API key và quản lý người dùng phía server: [Xác thực](../server/authentication.md)
- Khai báo quyền, lớp bảo vệ route và quy tắc dữ liệu bốn lớp phía server: [Phân quyền](../server/authorization.md)
- Gắn tùy chọn `auth` và `authz` cho route trang và mục cài đặt: [Trang và menu](pages-and-menus.md)
- Xử lý nhất quán phản hồi `401` / `403` và lỗi từ API client: [Yêu cầu API](api-requests.md)
