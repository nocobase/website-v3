---
title: Chủ đề và kiểu dáng
metaDescription: "Tạo kiểu giao diện NocoBase 3 bằng token chủ đề ngữ nghĩa và Tailwind CSS v4, nắm rõ khác biệt giữa bộ chủ đề compact và default cùng cơ chế bù mật độ, đăng ký chủ đề tùy chỉnh, đồng bộ tùy chọn tài khoản bằng useAppTheme và cấu hình thương hiệu, bố cục hiển thị."
---

Hệ thống kiểu dáng của NocoBase 3 được xây dựng trên Tailwind CSS v4 và các biến CSS ngữ nghĩa ở thời điểm chạy. Màu sắc, khoảng cách, kiểu chữ, độ bo góc và đổ bóng nằm trong các tệp stylesheet chủ đề để các trang nghiệp vụ, component nền shadcn và các khối từ NocoBase UI Library tự động thích ứng mượt mà qua mọi bộ chủ đề và chế độ màu.

## Chế độ màu và kiến trúc bộ chủ đề

### Danh mục token ngữ nghĩa và ánh xạ đổ bóng Tailwind v4

`client/styles.css` import các bộ chủ đề theo thứ tự nghiêm ngặt: `@import './theme/themes/default.css'` **phải đứng đầu tiên** làm nền tảng, tiếp theo mới đến `compact.css` và các bộ chủ đề tùy chỉnh. Tệp này cũng đặt lại `--shadow-*: initial` bên trong `@theme` và ánh xạ `@utility shadow-*` sang `shadow-(--shadow-*)` để các lớp đổ bóng luôn duy trì ở dạng biến CSS tại thời điểm chạy.

Danh mục token đầy đủ cho mỗi bộ chủ đề:

| Phạm vi | Số lượng | Danh sách token |
| --- | --- | --- |
| Khối sáng (tổng 79) | 32 màu cốt lõi + 4 màu trạng thái + 3 màu thương hiệu xác thực + 40 token thang đo/kiểu chữ/đổ bóng | 32 màu cốt lõi (bao gồm `--hover` xuất ra thành `bg-hover`), 4 màu trạng thái (`--status-success`, `--status-success-background`, `--status-warning`, `--status-warning-background`), 3 màu thương hiệu trang xác thực (`--auth-brand-background`, `--auth-brand-highlight`, `--auth-brand-muted`), 4 bộ phông chữ, `--spacing`, 26 token cỡ chữ/chiều cao dòng `--text-*`, 7 token đổ bóng `--shadow-*`, `--app-content-max-width: 1440px`, `--radius: 0.5rem` |
| Khối tối (tổng 36) | 32 màu cốt lõi + 4 màu trạng thái | Giá trị ghi đè chế độ tối cho toàn bộ 32 màu cốt lõi (bao gồm `--hover`) và 4 màu trạng thái |
| Bố cục toàn cục (`styles.css`) | Biến hỗ trợ khung ứng dụng | `--app-header-height: calc(var(--spacing) * 16)` và các biến tỉ lệ `.theme-preview` (`--preview-pad`, `--preview-gap`, `--preview-row`) |

### Khác biệt giữa bộ chủ đề compact và default

Mẫu mặc định đi kèm sẵn hai bộ chủ đề là `compact` (bố cục gọn mật độ cao mặc định) và `default` (bố cục thoáng rộng):

- **Mật độ nền**: `default.css` đặt `--spacing: 0.25rem`; `compact.css` đặt `--spacing: 0.225rem`.
- **Bù mật độ cho từng component**: `compact.css` khôi phục tường minh `--spacing: 0.25rem` trên `[data-slot='switch']` và `[data-slot='chart']:has(.recharts-pie)` để công tắc chuyển đổi và biểu đồ tròn giữ được tỉ lệ cân đối.
- **Quy ước kiểm thử**: `tests/client/theme-tokens.test.ts` cho phép `--spacing`, `--radius` và `--text-*` khác nhau giữa các bộ chủ đề (khẳng định `compact --spacing < default --spacing`) nhưng bắt buộc các token màu sắc và phông chữ không thuộc nhóm kích thước phải khớp nhau.

## Viết component thích ứng chủ đề

### Màu sắc, trạng thái di chuột, nhãn trạng thái và phản hồi tương tác

Chỉ sử dụng các lớp ngữ nghĩa, tuyệt đối không viết cứng sắc độ từ bảng màu Tailwind (`bg-blue-600`) hay mã hex (sẽ bị `pnpm lint` tự động cảnh báo):

- **Bề mặt và văn bản**: `bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`.
- **Trạng thái di chuột (hover)**: dùng `hover:bg-hover` (ánh xạ từ `--hover`) cho dòng bảng, mục menu và thẻ tương tác.
- **Trạng thái liệt kê (enum)**: kết xuất bằng `<StatusBadge tone="neutral | info | warning | success" />` (`#components/status-badge`) thay vì `<Badge>` nền màu chính đặc.

### Khoảng cách, bo góc, kiểu chữ và thanh cuộn

- Dùng các lớp thang đo chuẩn của Tailwind (`p-4`, `gap-3`, `rounded-md`, `text-sm`) thay vì giá trị pixel tùy ý (`p-[13px]`) để khoảng cách và kiểu chữ tự co giãn theo bộ chủ đề.
- `client/styles.css` sử dụng thanh cuộn tự ẩn (`[data-scrolling]`) theo mặc định; thêm lớp tiện ích `.scroll-shown` vào các bảng rộng hoặc khối mã cần luôn hiển thị thanh cuộn.

## Tùy biến và đăng ký bộ chủ đề

### Chỉnh sửa bộ chủ đề hiện có và kiểm thử theme-tokens

Sau khi chỉnh sửa `client/theme/themes/default.css` hoặc `compact.css`, chạy `pnpm test` để kiểm tra `tests/client/theme-tokens.test.ts`:

- Xác nhận mọi bộ chủ đề đã đăng ký đều khai báo đầy đủ 32 màu cốt lõi, toàn bộ token dùng chung và các bộ chọn `.theme-preview` tương ứng.
- Xác nhận Tailwind biên dịch các lớp màu sắc, phông chữ, kích thước, khoảng cách, đổ bóng và bo góc thành `var(--...)`.

### Đăng ký bộ chủ đề tùy chỉnh và theme-color trên di động

Thêm một bộ chủ đề mới (ví dụ `brand`) theo năm bước (lưu ý **không có bí danh import `#theme/*`** trong `package.json#imports`; hãy dùng đường dẫn tương đối tới `client/theme/`):

1. Tạo `client/theme/themes/brand.css` chứa `[data-theme='brand']`, `.dark[data-theme='brand']` và `.theme-preview[data-theme='brand']`.
2. Import `@import './theme/themes/brand.css'` trong `client/styles.css` sau `default.css`.
3. Thêm bộ chủ đề vào `client/theme/theme-presets.ts` (được cả trang cài đặt phía client lẫn tệp máy chủ `server/config/client.ts` cùng đọc):

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;
```

4. Thêm bản dịch `appearance.themes.brand` trong `client/locales/en-US.ts`, `client/locales/zh-CN.ts` và `client/locales/ja-JP.ts`.
5. **Màu thanh công cụ trình duyệt di động**: hàm `applyThemeColor()` trong `client/theme/theme-preferences.ts` hiện đặt `<meta name="theme-color">` là `#002ad1` (sáng) / `#070707` (tối); hãy cập nhật `THEME_COLORS` tại đó nếu sắc màu thương hiệu của bạn thay đổi.

## Đọc và chuyển đổi chủ đề ở thời điểm chạy

### Sử dụng useAppTheme và đồng bộ tùy chọn tài khoản

`AppThemeProvider` được gắn ở lớp `'root'` (`name: 'theme'`) thông qua `client/react-providers.ts`. Đọc và cập nhật chế độ màu hoặc bộ chủ đề bằng `useAppTheme()`:

```tsx
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <button
      type="button"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} / {mode}
    </button>
  );
}
```

- **Khởi tạo trước lần vẽ đầu tiên**: `client/index.tsx` chạy đồng bộ `initializeTheme(base, presets)` trước khi React mount, đọc `nocobase:<encodedBase>:theme:color-scheme` và `nocobase:<encodedBase>:theme:preset` từ `localStorage` hoặc giá trị mặc định thời điểm chạy.
- **Đồng bộ khi đã đăng nhập**: `ThemeAccountSync` (được gắn bên trong `AppLayout`) đồng bộ `theme.mode` và `theme.preset` tới `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`).

### Cô lập giữa các tab và khôi phục khi lưu thất bại

- **Cô lập liên tab khi đã đăng nhập**: trong khi người dùng đang đăng nhập, `AppThemeProvider` tắt đồng bộ sự kiện `StorageEvent` của `localStorage` để một tab trình duyệt khác đang đăng nhập tài khoản khác không làm thay đổi giao diện của tab hiện tại; các tab chưa đăng nhập vẫn đồng bộ bình thường.
- **Hoàn tác khi lỗi lưu**: nếu việc lưu tùy chọn chủ đề vào tài khoản thất bại, `ThemeAccountSync` báo lỗi bằng toast qua `useToaster()` và khôi phục giao diện về chế độ và bộ chủ đề trước đó.

## Cấu hình thương hiệu và bố cục

### Tiêu đề, chuỗi dự phòng logo đa biến thể và hình mờ watermark

Cấu hình nhận diện thương hiệu trong mục `client.app` tại `config/config.yaml`:

```yaml
client:
  app:
    title: Acme Commerce
    defaultColorScheme: system # light | dark | system
    defaultTheme: compact
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
      mark: /assets/mark.svg
      markDark: /assets/mark-dark.svg
    favicon: /assets/favicon.png
    watermark: "" # '' ẩn hình mờ; bỏ trống dùng họa tiết mặc định; hỗ trợ đường dẫn, URL https, data:image/ hoặc boolean kiểu cũ
```

Quy tắc phân giải chính xác:

- **Chuỗi dự phòng logo**: `base = light ?? mark ?? dark ?? markDark`; `light = base`, `dark = dark ?? base`, `mark = mark ?? base`, và **`markDark` phân giải theo thứ tự `markDark -> mark -> dark -> light`**. Cấu hình bất kỳ logo tùy chỉnh nào đều bật `customLogo: true` và ẩn bảng giới thiệu NocoBase trên các trang xác thực.
- **Chèn thẻ HTML phía máy chủ & `og:image`**: `runtime-html.ts` viết lại `<title>`, thay thế `<link rel="icon">` (giữ nguyên `apple-touch-icon` và `mask-icon`), đồng thời điền `og:image` / `twitter:image` theo thứ tự **`mark -> light -> dark -> markDark`**. Chuỗi `data:image/` nội tuyến hoạt động cho `favicon` và logo phía client nhưng **không bao giờ dùng cho `og:image` / `twitter:image`**; đường dẫn tương đối từ gốc chỉ chuyển thành URL tuyệt đối khi `app.publicOrigin` được cấu hình.

### Biến thể thanh bên, tùy chọn chân trang và ranh giới cấu hình công khai

- **Biến thể thanh bên**: `client.layout.sidebarVariant` nhận `'sidebar'`, `'floating'` hoặc `'inset'` (biến thể này ánh xạ lại các biến màu bề mặt nội dung).
- **Chân thanh bên và giới hạn theo phiên bản**: `client.layout.sidebarFooter` nhận `'default'`, `'compact'`, `false` hoặc `{ title, subtitle?, href? }`. **Dạng đối tượng chỉ mở trên phiên bản Pro và Enterprise**; phiên bản Community âm thầm rơi về `'default'`.
- **Không gian tên cấu hình**: `client.app.*` và `client.layout.*` là các khóa thuộc mục client được đọc qua `app.config.get(...)`, tách biệt hoàn toàn với `app.config.public.get(...)` do máy chủ công bố (xem [Dịch vụ và container](services-and-container.md)).

## Xác minh hành vi chủ đề

Thực hiện ba bước kiểm tra sau khi thay đổi chủ đề hoặc nhận diện thương hiệu:

1. Chạy `pnpm test` để xác minh `tests/client/theme-tokens.test.ts`.
2. Chạy `pnpm lint` để bảo đảm các trang nghiệp vụ không chứa màu viết cứng hoặc giá trị khoảng cách tùy ý.
3. Kiểm tra thực tế cả chế độ sáng và tối trên `compact`, `default` cùng các bộ chủ đề tùy chỉnh với bảng dữ liệu, công tắc, hộp thoại, nhãn trạng thái và khung thương hiệu trang đăng nhập.

## Tài liệu liên quan

- Quy ước component, tệp nền được bảo vệ và tích hợp UI Library: [Component giao diện](components.md)
- Đọc cấu hình runtime `client.app.*` cho thương hiệu và chủ đề mặc định: [Cấu hình](configuration.md)
- Cấu hình kiểu thanh bên, bố cục trang và cấu trúc điều hướng: [Trang và menu](pages-and-menus.md)
- Hướng dẫn quản trị chỉnh logo, hình mờ, chủ đề mặc định và kiểu thanh bên: [Sổ tay › Giao diện](../../../manual/foundation/appearance.md)
