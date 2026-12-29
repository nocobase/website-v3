---
title: Component giao diện
metaDescription: "Tuân thủ quy ước shadcn Base UI và kiểm tra lint giao diện qua pnpm lint trong NocoBase 3, tái sử dụng PageHeader, DataTable, StatusBadge, FeedbackForm, PendingButton và RouteDialog, dùng useToaster cùng bộ chặn đóng hộp thoại ngoài route, và bảo trì mã nguồn NocoBase UI Library."
---

NocoBase 3 áp dụng mô hình **shadcn Base UI (`base-nova`)**: mã nguồn các component giao diện nền tảng nằm trực tiếp trong thư mục `client/components/ui/` của ứng dụng và được đóng gói cùng với các trang nghiệp vụ của bạn.

## Quy ước shadcn Base UI và kiểm tra lint giao diện

### Quy tắc Base UI, token ngữ nghĩa và biểu tượng

Tệp `components.json` của mẫu mặc định cấu hình `style: "base-nova"` và `iconLibrary: "lucide"` trên nền `@base-ui/react` (không dùng Radix UI):

- **Dùng `render` thay cho `asChild`**: khi kết xuất một `Button` dưới dạng phần tử không phải `<button>` như `<Link>`, hãy truyền `render` kết hợp với `nativeButton={false}`:

```tsx
import { Link } from 'react-router';
import { Button } from '#components/ui/button';

<Button nativeButton={false} render={<Link to="/orders/new" />}>
  Đơn hàng mới
</Button>
```

- **Tiện ích và biểu tượng**: import `cn` từ gói `'cn'` (`client/lib/utils.ts` chỉ tồn tại để tương thích với shadcn CLI); dùng biểu tượng từ `lucide-react`; hiển thị trạng thái liệt kê (enum) bằng `<StatusBadge>` (`#components/status-badge`), tuyệt đối không dùng `<Badge variant="default">` nền đặc.
- **Chỉ sử dụng token ngữ nghĩa**: tạo kiểu bằng các token ngữ nghĩa (`bg-background`, `text-muted-foreground`, `border-border`, `bg-hover`) thay vì mã màu cứng trong bảng màu Tailwind, giá trị hex hay kích thước tùy ý (xem [Chủ đề và kiểu dáng](themes-and-styles.md)).

### Kiểm tra lint giao diện tự động qua pnpm lint

`pnpm lint` tự động chạy `scripts/lint-ui.mjs` trên các trang nghiệp vụ trong `client/pages/` (loại trừ các thư mục tích hợp sẵn `auth`, `home`, `me` và `settings`):

- Cảnh báo các thẻ nguyên bản `<button>`, `<input>`, `<select>`, `<textarea>` và `<dialog>` để thay bằng các component nền tảng từ `#components/ui/*`.
- Cảnh báo `<input type="date">` cùng các thuộc tính kiểm tra hợp lệ nguyên bản của HTML (`required`, `min`, `max`, `pattern`); thay vào đó hãy ghép `DatePicker` và dùng `FeedbackForm`.
- Cảnh báo màu viết cứng, biểu tượng không thuộc `lucide-react`, lạm dụng `Badge` cho nhãn trạng thái và bảng danh sách tự dựng thay vì dùng `DataTable`.
- **Các quy tắc kiểm tra `FeedbackForm` và bộ chặn hủy thay đổi `values` / `savedValues` không được miễn trừ**; những quy tắc cho phép miễn trừ chỉ được bỏ qua bằng `// ui-component-exception: <reason>` khi thực sự cần thiết.

## Tái sử dụng các component ứng dụng có sẵn

### Component khung trang và danh sách (PageHeader, DataTable)

Các module `#components/*` tích hợp sẵn đáp ứng đầy đủ khung trang chuẩn và danh sách bản ghi:

| Component | Đường dẫn import | Khả năng hỗ trợ |
| --- | --- | --- |
| `PageContainer` / `PageHeader` | `#components/page-container`, `#components/page-header` | Chiều rộng tiêu chuẩn, tiêu đề, mô tả, khu vực thao tác và `eyebrow` (tự ẩn ở mức `< 640px`) |
| `BackButton` / `RecordLink` | `#components/back-button`, `#components/record-link` | Điều hướng quay lại mà vẫn giữ tham số truy vấn của danh sách cha, và liên kết mở bản ghi |
| Bộ `DataTable` | `#components/data-table` | Xuất `DataTable`, `DataTableColumnHeader`, `DataTablePagination`, `DataTableViewOptions`, `DataTableSortMenu`, `DataTableSearch`, `DataTableFilter` và `DataTableConditionFilter`; hỗ trợ `search` / `searchBox`, `filters` / `filterCount` (tự động chuyển sang sheet trên di động), `conditions`, `summary`, `views?: DataTableViews` (đổi độ rộng cột, cố định cột, mật độ hiển thị, tự động thẻ di động), `renderCard`, `listState`, `loadingIdentity` và `sortableColumns` |
| `RowActions` / `ListFeedback` | `#components/row-actions`, `#components/list-feedback` | Menu thao tác từng dòng và các trạng thái đang tải/rỗng/lỗi thống nhất dựa trên `resolveListState` |

Truyền ô tìm kiếm và bộ lọc qua `searchBox`, `filters` và `conditions` thay vì nhét `<Input>` vào một `toolbar` tự dựng:

```tsx
import { DataTable, DataTableConditionFilter } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';

<PageContainer>
  <PageHeader title={t('orders.title')} actions={headerActions} />
  <DataTable
    columns={columns}
    data={rows}
    listState={listState}
    sortableColumns={tableState.sortableColumns}
    searchBox={{ value: search, onChange: setSearch, placeholder: t('orders.search') }}
    conditions={<DataTableConditionFilter {...conditionProps} />}
  />
</PageContainer>;
```

### Component biểu mẫu, nhãn trạng thái và phản hồi

| Component | Đường dẫn import | Khả năng hỗ trợ |
| --- | --- | --- |
| `StatusBadge` | `#components/status-badge` | Nhãn trạng thái liệt kê với `tone?: 'neutral' | 'info' | 'warning' | 'success'` và `size?: 'sm'` |
| `FeedbackForm` | `#components/feedback-form` | Ánh xạ `fieldViolations` từ máy chủ, đặt tiêu điểm vào trường lỗi theo thứ tự DOM và kết nối `values` / `savedValues` với bộ chặn hủy thay đổi |
| `PendingButton` | `#components/pending-button` | Dùng `usePendingFeedback` (độ trễ 300ms + chú giải chờ lâu sau 10 giây) kèm cơ chế giữ nguyên bề rộng bằng CSS Grid |
| Widget chuyên biệt | `#components/*` | `Loading`, `TaskProgress`, `FlowDiagram`, `LifecycleDiagram`, `SetupReadiness`, `AttachmentList` |

## Các thành phần nền tảng cho phản hồi và tương tác ứng dụng

### Báo cáo kết quả thao tác với useToaster

Mọi thao tác gửi đi phải được thông báo kết quả thông qua `useToaster()` từ `@nocobase/app-client` (hoặc `resolveToaster(services)` / `toasterToken` bên ngoài React), do một `<Toaster />` duy nhất được gắn trong `client/react-providers.ts` đảm nhận hiển thị (khung nhìn ở `z-index: 100`):

- Không bao giờ tự dựng thanh thông báo riêng hoặc chỉnh sửa kiểu toast bằng viền màu hay thanh nhấn màu; trạng thái chỉ thể hiện qua biểu tượng chuẩn.
- `Toaster` chỉ cung cấp `show(options: ToastOptions): string` và `close(id: string): void` (`type?: 'success' | 'info' | 'warning' | 'error' | 'loading'`); trải `errorToastOptions(error)` để tự động đính kèm `requestId`.
- **Chi tiết vận hành**: toast `error` dạng văn bản thuần không có `action` được gán `priority: 'high'`, còn toast có JSX hoặc `action` giữ `priority: 'low'`; `duration: 0` hoặc `type: 'loading'` sẽ không tự đóng; dùng lại một `id` sẽ cập nhật tại chỗ mà không gọi `onClose` trước đó; các toast kích hoạt trước khi `<Toaster />` được gắn sẽ bị bỏ qua.

### FormFeedback, usePendingFeedback và bộ chặn đóng ngoài route

- **`FormFeedback` & `formFeedbackErrors`**: khi tích hợp React Hook Form, truyền `shouldFocusError: false` để `FormFeedback` kiểm soát nhất quán việc đặt tiêu điểm theo thứ tự DOM và tự động mở thẻ `<details>`.
- **`usePendingFeedback(busy, identity?)`**: hook thuần hiển thị (không khóa hành vi gửi biểu mẫu), chuyển `visible: true` sau `300ms` và `longWaiting: true` sau `10,000ms`.
- **Bộ chặn đóng cho hộp thoại ngoài route**: với các hộp thoại quản lý bằng state của component (hoặc modal thuộc plugin nằm ngoài hệ thống route), sử dụng các hàm nền tảng không gắn giao diện `useUnsavedChangesGuard(dirty?)`, `useUnsavedChanges(dirty)` (trả về `markSaved`) và `useGuardedClose(guard, onClose)` từ `@nocobase/app-client`.

### Ngăn xếp đóng bằng nút Quay lại trên di động và chữ viết tắt ảnh đại diện

- **`useOverlayBackDismiss`**: được tích hợp sẵn trong các tệp mẫu `dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx` và `drawer.tsx` để nút Quay lại trên điện thoại đóng các lớp phủ ngoài route ở màn hình `< 768px` mà không rời khỏi trang. Các lớp phủ do route điều khiển truyền `backDismiss={false}` để hệ thống route tự quản lý lịch sử trình duyệt.
- **`getAvatarInitials(name, { cjk?, fallback? })`**: lấy 2 ký tự không phải khoảng trắng cuối cùng đối với tên CJK và 2 chữ cái đầu của từ đối với tên chữ Latinh (dự phòng về `fallback` hoặc `'?'`).

## Lớp phủ route và bảo vệ thay đổi chưa lưu

### Quy ước cho RouteDialog, RouteDrawer và RouteChildPage

Các route con khai báo `presentation: { kind: 'dialog' | 'drawer' | 'child-page' }` phải kết xuất duy nhất một phần tử gốc ổn định là `<RouteDialog>`, `<RouteDrawer>` hoặc `<RouteChildPage>`, và có thể đọc trạng thái lớp phủ qua `useRouteOverlay()`. Với các wrapper React Context toàn cục và bảng cạnh bố cục, xem [React Provider toàn cục](#react-provider-toàn-cục) bên dưới và phần mở rộng bố cục trong [Trang và menu](pages-and-menus.md).

### DiscardScope tự động và đối chiếu giá trị trong FeedbackForm

`<RouteDialog>`, `<RouteDrawer>` và `<RouteChildPage>` **tự động bọc nội dung con trong `DiscardScope`**. Truyền `values` và `savedValues` cho `<FeedbackForm>` (cùng prop bổ sung tùy chọn `dirty?: boolean | (() => boolean)` trên lớp phủ) để bảo vệ đồng nhất cho thao tác nhấn nền tối, nhấn `Esc`, nút Quay lại của trình duyệt và điều hướng trong ứng dụng:

```tsx
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-overlay';

export default function EditOrderDialog() {
  return (
    <RouteDialog>
      <FeedbackForm
        values={draft}
        savedValues={initialValues}
        onSubmit={handleSubmit}
      >
        {/* các trường nhập liệu của biểu mẫu */}
        <PendingButton type="submit" pending={submission.submitting}>
          Lưu
        </PendingButton>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

**Tuyệt đối không tự nối thêm một `AlertDialog`, `useNavigationGuard` và `beforeClose` thứ hai bên trong `<RouteDialog>`**: làm vậy sẽ xung đột với `DiscardScope` tích hợp sẵn và gây hiện hộp thoại xác nhận hủy hai lần.

## React Provider toàn cục

Khi bạn cần bao bọc toàn bộ cây component của ứng dụng bằng một React Context dùng chung, vùng hiển thị lớp phủ toàn cục hoặc Error Boundary, hãy khai báo trong `client/react-providers.ts` thông qua `defineClientReactProviders()` (các dịch vụ nghiệp vụ liên trang ngoài React cùng tài nguyên khởi động/tắt ứng dụng được quản lý ở `client/service-provider.ts`; xem [Dịch vụ và container](services-and-container.md)).

Khi thêm component bao bọc tùy chỉnh, luôn giữ nguyên hai mục tích hợp sẵn của mẫu ứng dụng là `theme` (tầng `'root'`) và `toaster` (tầng `'application'`):

```ts
// client/react-providers.ts
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

import { Toaster } from '#components/ui/toast';

import { WorkspaceUiProvider } from './providers/workspace-ui-provider.js';
import { AppThemeProvider } from './theme/theme-provider.js';

export const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    { name: 'theme', layer: 'root', component: AppThemeProvider },
    // Vùng hiển thị toast duy nhất của mẫu ứng dụng; các trang không được gắn thêm Toaster thứ hai
    { name: 'toaster', layer: 'application', component: Toaster },
    {
      name: 'workspace-ui',
      layer: 'application',
      component: WorkspaceUiProvider,
    },
  ]);

export default reactProviders;
```

`<AppClientRoot>` kết xuất cây component theo thứ tự cố định từ ngoài vào trong: `<BrowserRouter>` -> `<ClientApplicationContext.Provider>` / `<NavigationGuardProvider>` -> lớp bọc cố định của mẫu (`AppI18nProvider`, `AppSidebarPreferenceProvider`) -> các `reactProviders` sắp theo tầng (`'root'` -> `'application'` -> `'extension'`) -> **`<RoutesQueryClientProvider>`** -> `<AppRouter>`. Khi cấu hình `client/react-providers.ts`, cần tuân thủ ba ràng buộc cứng:

- **Cách ly theo tầng**: mã ứng dụng chỉ được khai báo `layer: 'root'` (như chủ đề toàn cục hoặc Error Boundary) hoặc `layer: 'application'` (tầng mặc định, dùng cho `toaster` và các ngữ cảnh giao diện). `'extension'` dành riêng cho plugin client (như provider xác thực và phân quyền); vi phạm tầng sẽ gây lỗi lúc khởi động.
- **Sắp xếp tô-pô trong cùng tầng**: dùng `before` và `after` để kiểm soát thứ tự lồng nhau trong cùng một tầng, tham chiếu bằng ID đầy đủ kèm tên gói (`<packageName>:<name>`). Tham chiếu chéo tầng hoặc vòng lặp sẽ báo lỗi lúc khởi động (xem thuật toán sắp xếp tại [Lắp ráp plugin](../../framework/plugin-assembly.md)).
- **Dùng được hook router và container nhưng không đọc được cache Query của trang**: vì `<BrowserRouter>` và `<ClientApplicationContext.Provider>` bao bên ngoài, bạn có thể gọi an toàn `useService()`, hook đa ngôn ngữ và hook React Router bên trong React Provider. Tuy nhiên `<RoutesQueryClientProvider>` nằm ở lớp trong cùng quanh các route (và được gắn lại mới hoàn toàn khi đổi phiên đăng nhập), nên không React Provider nào đọc được bộ nhớ đệm TanStack Query của trang route — hãy dùng dịch vụ client hoặc component trong route để chia sẻ dữ liệu giữa các trang.

## Sử dụng NocoBase UI Library và bảo trì mã nguồn component

### Cấu hình registry, thêm khối giao diện và quản lý devDependencies

`components.json` cấu hình sẵn registry `@nocobase` (`https://ui.nocobase.com/r/{name}.json`). Luôn đặt `yes n |` trước lệnh `shadcn add` để không bao giờ ghi đè các component nền tảng đã tùy biến, đồng thời chuyển các gói chỉ dùng phía client vừa cài đặt sang `devDependencies` (mã client được đóng gói ở bước build; chỉ giữ các phụ thuộc phía máy chủ và `@nocobase/i18n` với dải phiên bản `^` trong `dependencies`):

```bash
# Thêm component nền shadcn hoặc khối @nocobase mà không ghi đè tệp hiện có
yes n | pnpm exec shadcn add calendar
yes n | pnpm exec shadcn add @nocobase/auth-forms
```

Đối với trường nhập ngày tháng, hãy cài `calendar`, chuyển `react-day-picker` sang `devDependencies` và lắp ghép thành `DatePicker` thay vì dùng `<input type="date">`.

### Bảy component nền tảng tùy biến không được ghi đè và cách nâng cấp

**7** tệp sau trong `client/components/ui/` chứa phần tích hợp riêng của NocoBase và **tuyệt đối không được ghi đè** bằng `shadcn add`:

1. `dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, nền `forceRender`, `useTranslation`)
2. `alert-dialog.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`)
3. `sheet.tsx` (`useOverlayBackDismiss`, `backDismiss`, `forceRender`, `useTranslation`)
4. `drawer.tsx` (dùng `@base-ui/react/drawer`, không dùng `vaul`, tích hợp `useOverlayBackDismiss` và `useTranslation`)
5. `spinner.tsx` (xuất lại `BrandSpinner`)
6. `toast.tsx` (trình quản lý Base UI Toast, `BrandSpinner`, `useTranslation`)
7. **`sidebar.tsx`** (xuất `SidebarExpandedScope` cần thiết cho chế độ hộp thoại Cài đặt cá nhân)

Khi nâng cấp các component nền tảng từ thượng nguồn, hãy kiểm tra thay đổi bằng `pnpm exec shadcn diff <name>`, hợp nhất thủ công rồi xác minh lại bằng `pnpm lint` và `pnpm test`.

## Tài liệu liên quan

- Biến chủ đề ngữ nghĩa, chế độ sáng/tối và cấu hình mật độ hiển thị: [Chủ đề và kiểu dáng](themes-and-styles.md)
- Đăng ký route, bố cục, hộp thoại, ngăn kéo và mục menu: [Trang và menu](pages-and-menus.md)
- Đa ngôn ngữ hóa nhãn component, thông báo toast và trạng thái trống: [Đa ngôn ngữ](i18n.md)
- Tổng quan khối giao diện nghiệp vụ và cách sử dụng thư viện UI: [Sổ tay › Thư viện component giao diện](../../../manual/foundation/ui-components.md)
