---
title: Chủ đề và kiểu dáng
metaDescription: "Làm chủ chủ đề frontend và Tailwind CSS v4 trong NocoBase 3: preset chủ đề và biến CSS thời điểm chạy, màu ngữ nghĩa và tầng bề mặt, tùy chỉnh màu thương hiệu cùng preset mới, đọc và đồng bộ giao diện với useAppTheme và kiểm thử hợp đồng chủ đề."
---

Kiểu dáng frontend của NocoBase 3 được xây dựng trên Tailwind CSS v4 và các biến CSS ngữ nghĩa ở thời điểm chạy. Màu sắc, khoảng cách, kiểu chữ, chiều cao dòng, bo góc và đổ bóng được quản lý tập trung trong tệp CSS chủ đề để trang nghiệp vụ, component nền tảng shadcn và khối NocoBase UI Library chuyển đổi tức thì theo chế độ sáng/tối và preset mà không cần build lại.

> [!TIP]
> Nếu bạn chỉ cần thay đổi tên ứng dụng, logo, favicon, hình mờ, giao diện mặc định hoặc kiểu thanh bên, không cần sửa mã nguồn: quản trị viên có thể cấu hình trực tiếp trên giao diện (xem [Hướng dẫn sử dụng › Giao diện](../../../manual/foundation/appearance.md)) hoặc thiết lập mục `client.*` trong `config.yml` (xem [Tham chiếu cấu hình](../../reference/configuration.md)). Trang này tập trung vào viết kiểu cho component, tùy biến mã chủ đề và API giao diện lúc chạy.

## Kiến trúc chủ đề và cơ chế hoạt động

`client/styles.css` kết nối các biến preset chủ đề vào Tailwind CSS v4:

- **Chuyển đổi tại thời điểm chạy**: `AppThemeProvider` ghi preset hiện tại vào thuộc tính `data-theme="<id>"` trên `<html>`, còn `next-themes` quản lý lớp `.light` / `.dark` và `color-scheme`. `@theme inline` ánh xạ trực tiếp lớp tiện ích ngữ nghĩa sang biến CSS runtime (ví dụ `bg-card` biên dịch thành `var(--card)`, `p-4` thành `calc(var(--spacing) * 4)`).
- **Bộ chuyển đổi đổ bóng runtime**: mặc định Tailwind biên dịch bóng có tên thành giá trị tĩnh. `client/styles.css` đặt lại `--shadow-2xs` đến `--shadow-2xl` thành `initial` trong `@theme` rồi định nghĩa lại bằng `@utility shadow-*` (`@apply shadow-(--shadow-*)`), giúp đổ bóng vẫn theo biến runtime và giữ nguyên khả năng kết hợp với `ring-*`.
- **Thứ tự nhập preset**: `client/styles.css` bắt buộc nhập `@import './theme/themes/default.css'` đầu tiên. Chỉ `default.css` khai báo bộ chọn `:root` và `:root.dark` trần làm giá trị dự phòng trước khi gắn preset; mọi preset khác đứng sau nó.

Mẫu ứng dụng mặc định đi kèm hai preset dùng chung toàn bộ màu, phông chữ và bóng, chỉ khác nhau về mật độ và chiều cao dòng:

| ID preset | Nhãn hiển thị | Vai trò | `--spacing` | Chiều cao dòng |
| --- | --- | --- | --- | --- |
| `compact` | Gọn (Compact) | Mục đầu tiên trong `themePresets`; mặc định và dự phòng tích hợp | `0.225rem` | Chặt hơn mặc định Tailwind |
| `default` | Rộng rãi (Spacious) | Lựa chọn thoáng hơn | `0.25rem` | Chiều cao dòng mặc định Tailwind |

`default` giữ nguyên ID cũ để tương thích với bộ nhớ trình duyệt và `config.yml`, trong khi nhãn giao diện là **Rộng rãi / Spacious** chứ không phải "Mặc định" — không đổi lại nhãn thành "Mặc định". Ngoài `--spacing` và `--text-*--line-height`, `compact.css` còn bù mật độ cho hai điều khiển có kích thước pixel cố định: `[data-slot='switch']` tính lại `width` và `height` thanh trượt bằng `calc(var(--spacing) * ...)` cho hai cỡ `default` và `sm`, còn `[data-slot='chart']:has(.recharts-pie)` khôi phục cục bộ `--spacing: 0.25rem` để vòng biểu đồ tròn không bị mảnh.

## Viết kiểu component bằng biến ngữ nghĩa

### Màu ngữ nghĩa và các tầng bề mặt

Luôn dùng lớp ngữ nghĩa trong trang và component nghiệp vụ thay cho bảng màu Tailwind cứng (như `bg-blue-600`, `text-gray-500`) hoặc mã màu hex:

| Mục đích | Lớp ngữ nghĩa hoặc biến khuyến nghị | Cần tránh |
| --- | --- | --- |
| Nền trang | `bg-background` | `bg-white`, `bg-gray-50` |
| Thẻ và bảng nội dung | `bg-card text-card-foreground` | `bg-white` |
| Lớp phủ (hộp thoại, ngăn kéo, menu) | `bg-popover text-popover-foreground` | Màu nền cố định |
| Vùng phụ và chữ thứ cấp | `bg-muted`, `text-muted-foreground` | `bg-gray-100`, `text-gray-500` |
| Chữ chính và hành động chính | `text-foreground`, `bg-primary text-primary-foreground`, `text-primary` | `text-black`, `bg-blue-600` |
| Di chuột và mục nổi bật | `hover:bg-hover`, `bg-accent text-accent-foreground` | `hover:bg-gray-100` |
| Hành động phá hủy và lỗi | `text-destructive`, `bg-destructive/10` (`/20` ở chế độ tối) | `bg-red-500` |
| Viền, ô nhập và vòng tiêu điểm | `border` (`border-border`), `border-input`, `ring-ring` | `border-gray-200` |
| Chuỗi biểu đồ | `fill-chart-1` đến `fill-chart-5`, `var(--chart-1)` đến `var(--chart-5)` | Mã màu hex cứng |
| Thanh bên | `bg-sidebar`, `text-sidebar-foreground`, `border-sidebar-border` | Ghi đè `--card` trong thanh bên |

Tuân thủ bốn quy ước màu sắc:

- **Chọn bề mặt theo tầng độ cao**: `bg-background` (nền trang) -> `bg-card` (thẻ và bảng) -> `bg-popover` (hộp thoại và menu thả xuống). Ở biến thể thanh bên `inset`, bố cục tự động ánh xạ lại `--background` sang `var(--card)` bên trong thẻ nội dung, nên lớp ngữ nghĩa tự thích ứng cả chế độ sáng/tối lẫn mọi biến thể bố cục mà không cần viết tiền tố `dark:` thủ công.
- **Không có token `--destructive-foreground`**: nút và cảnh báo mang tính phá hủy hiển thị `text-destructive` trên nền mờ `bg-destructive/10` (`/20` ở chế độ tối), vì vậy bản thân `--destructive` phải đủ độ tương phản trên nền trang, thẻ và popover.
- **Phân biệt viền chung và viền ô nhập**: `--border` chủ đích mờ hơn `--input` cho thẻ, bảng và đường ngăn; giữ `border-input` cho trường biểu mẫu để vùng nhập liệu luôn rõ ràng.
- **Thẻ trạng thái và biểu đồ**: biểu diễn trạng thái liệt kê bằng `<StatusBadge>` từ `#components/status-badge` (`tone` gồm `'neutral'`, `'info'`, `'warning'` hoặc `'success'`, dùng `--status-success*` và `--status-warning*`) thay vì `<Badge>` màu chính đặc. Trong `ChartConfig` của Recharts, gán `'var(--chart-1)'` đến `'var(--chart-5)'` (`--chart-1` tự theo `var(--primary)`).

### Khoảng cách, kiểu chữ, bo góc, đổ bóng và kiểu toàn cục

- **Đi theo thang đo của chủ đề**: dùng lớp thang đo Tailwind tiêu chuẩn (`p-4`, `gap-3`, `h-8`, `text-sm`, `rounded-md`, `shadow-sm`) để tự động đáp ứng `--spacing`, `--text-*`, `--radius` (`rounded-sm` đến `rounded-4xl` suy ra từ `0.6x` đến `2.6x` của `--radius`) và `--shadow-*`. Kiểm tra UI trong `pnpm lint` sẽ chặn màu cứng và giá trị pixel tùy ý (`text-[13px]`, `p-[7px]`) trên trang nghiệp vụ; khi thực sự cần kích thước cố định, thêm `// ui-component-exception: <lý do>` ở dòng ngay trước đó.
- **Phông chữ và độ rộng nội dung**: `body`, `h1`–`h6` và `code`/`pre` đã gắn sẵn `--font-sans`, `--font-heading` và `--font-mono`. Độ rộng tối đa nội dung do `--app-content-max-width` (mặc định `1440px`, không co giãn theo `--spacing`) quyết định; trang cần tràn toàn bộ cột nội dung khai báo `layout: 'fullWidth'` trên route (xem [Trang và menu](pages-and-menus.md)).
- **Tận dụng quy tắc toàn cục của `client/styles.css`**: tệp kiểu đã thống nhất con trỏ bàn tay cho điều khiển bấm được (trừ trạng thái vô hiệu), vòng tiêu điểm mảnh 2px (không ghi đè từng điều khiển bằng `focus-visible:ring-*`), nền tiêu đề và hàng di chuột của bảng (`--hover`), kích thước Badge gọn và thanh cuộn chỉ hiện khi cuộn (`[data-scrolling]`). Thêm lớp `.scroll-shown` cho bảng rộng hoặc bảng kanban cần luôn hiện thanh cuộn ngang.

## Tùy chỉnh màu thương hiệu và thêm preset chủ đề

### Đổi màu chủ đạo thương hiệu hoặc preset sẵn có

Nếu bạn chỉ muốn đổi màu xanh mặc định sang màu thương hiệu của riêng mình, không cần tạo preset mới:

1. **Cập nhật đồng thời cả hai tệp preset sẵn có**: chỉnh `--primary` và `--primary-foreground` (cùng `--accent` / `--accent-foreground` nếu cần) trong cả quy tắc sáng và tối của `client/theme/themes/compact.css` và `client/theme/themes/default.css`. `--ring`, `--chart-1`, `--sidebar-primary` và `--sidebar-primary-foreground` tham chiếu `var(--primary)` nên tự động cập nhật theo.
2. **Giữ hợp đồng đồng nhất giữa hai preset**: `tests/client/theme-tokens.test.ts` yêu cầu `compact.css` và `default.css` giống hệt nhau ở cả chế độ sáng và tối ngoại trừ các token kích thước (`--spacing`, `--radius`, `--text-*`). Mọi thay đổi về màu sắc, phông chữ, đổ bóng hoặc `--app-content-max-width` phải áp dụng cho cả hai tệp; khi đổi phông chữ, giữ nguyên `--font-heading` ở mọi quy tắc và bổ sung phông dự phòng cho ngôn ngữ sử dụng.
3. **Đồng bộ màu thanh trình duyệt di động và màn hình tải đầu**: sau khi đổi màu chủ đạo, cập nhật `THEME_COLORS` trong `client/theme/theme-preferences.ts`, thẻ `<meta name="theme-color">` trong `index.html` và màu khởi tạo trên `.app-bootstrap-loading`.

### Thêm một preset chủ đề tùy chỉnh

Để thêm preset cho người dùng lựa chọn (ví dụ `brand`), thực hiện năm bước sau. Lưu ý `package.json#imports` **không định nghĩa bí danh `#theme/*`**, vì vậy hãy nhập tệp dưới `client/theme/` bằng đường dẫn tương đối.

1. **Tạo tệp CSS với đủ bốn bộ chọn chính xác**: sao chép `compact.css` hoặc `default.css` (theo mật độ mong muốn) sang `client/theme/themes/brand.css` (tên tệp phải trùng khít ID preset chỉ gồm chữ thường, chữ số và gạch nối). Nếu sao chép từ `default.css`, **bắt buộc xóa bộ chọn `:root` và `:root.dark` trần**. Khai báo đủ 32 màu lõi, 4 màu trạng thái cùng toàn bộ token chữ, khoảng cách, bo góc, đổ bóng và độ rộng ở quy tắc sáng, và 32 màu lõi cộng 4 màu trạng thái ở quy tắc tối. Giữ nguyên chính xác bốn bộ chọn sau (kể cả dấu nháy đơn mà `theme-tokens.test.ts` đối chiếu nguyên văn):

```css
/* client/theme/themes/brand.css */
:root[data-theme='brand'],
.theme-preview[data-theme='brand'] {
  /* Sao chép toàn bộ biến từ compact.css hoặc default.css rồi tùy chỉnh màu và bo góc */
  --primary: oklch(0.45 0.12 150);
  --primary-foreground: oklch(0.985 0.005 150);
  /* ... các màu lõi, màu trạng thái, phông chữ, cỡ chữ, khoảng cách, bóng và --app-content-max-width còn lại */
}

:root.dark[data-theme='brand'],
:root.dark .theme-preview[data-theme='brand'] {
  --primary: oklch(0.72 0.13 150);
  --primary-foreground: oklch(0.18 0.02 150);
  /* ... đủ 32 màu lõi tối và 4 màu trạng thái tối */
}
```

2. **Nhập vào `client/styles.css`**: thêm ngay sau `default.css` và `compact.css`:

```css
@import './theme/themes/default.css';
@import './theme/themes/compact.css';
@import './theme/themes/brand.css';
```

3. **Đăng ký trong `client/theme/theme-presets.ts`**: thêm mục mới và giữ `compact` ở vị trí đầu tiên (mục đầu là dự phòng tích hợp được các bài kiểm thử mẫu kiểm tra). Cả bộ chuyển giao diện lẫn `server/config/client.ts` đều đọc mảng này, nên kiểu `ThemePresetId` và kiểm tra `client.app.defaultTheme` tự động cập nhật:

```ts
// client/theme/theme-presets.ts
export const themePresets = [
  { id: 'compact', labelKey: 'appearance.themes.compact' },
  { id: 'default', labelKey: 'appearance.themes.default' },
  { id: 'brand', labelKey: 'appearance.themes.brand' },
] as const;

export type ThemePresetId = (typeof themePresets)[number]['id'];
```

4. **Bổ sung nhãn bản địa hóa trong `client/locales/*.ts`**: mở rộng `appearance.themes` trong `en-US.ts`, `zh-CN.ts` và các tệp ngôn ngữ khác. **Luôn trải nhóm hệ thống trước** để không ghi đè các nhãn giao diện sẵn có (xem [Đa ngôn ngữ](i18n.md)):

```ts
// client/locales/en-US.ts
const enUS = {
  ...systemEnUS,
  ...fileUi,
  appearance: {
    ...systemEnUS.appearance,
    themes: {
      ...systemEnUS.appearance.themes,
      brand: 'Brand Green',
    },
  },
};
```

5. **Tái sử dụng bộ chuyển sẵn có và đồng bộ màu trình duyệt nếu cần**: sau khi đăng ký, menu con Chủ đề trong menu tài khoản và thẻ xem trước ở **Cài đặt cá nhân › Tùy chọn** (dùng `.theme-preview[data-theme='brand']`) sẽ tự động hiển thị preset mới mà không cần tự viết UI chuyển đổi. Nếu đặt preset mới làm mặc định với màu chủ đạo khác, hãy cập nhật `THEME_COLORS` và `index.html`.

### Xóa preset tùy chỉnh

Xóa đồng thời bốn nơi: mục trong `client/theme/theme-presets.ts`, dòng `@import` trong `client/styles.css`, tệp `client/theme/themes/<id>.css` và các khóa `appearance.themes.<id>` trong tệp ngôn ngữ. Cập nhật `client.app.defaultTheme` trong `config.yml` hoặc phần cài đặt Giao diện nếu vẫn đang trỏ tới ID này; ID cũ còn lưu trên trình duyệt sẽ tự được bỏ qua khi khởi động và quay về preset mặc định mà không cần di chuyển dữ liệu. Không xóa hoặc đổi thứ tự hai preset tích hợp `compact` và `default`.

## Đọc và chuyển đổi giao diện ở thời điểm chạy

### Dùng useAppTheme và thứ tự ưu tiên

`AppThemeProvider` được gắn ở tầng `'root'` (`name: 'theme'`) trong `client/react-providers.ts`. Component đọc và thay đổi giao diện qua `useAppTheme()`:

```tsx
import { Button } from '#components/ui/button';
import { useAppTheme } from '../theme/index.js';

export function ThemeQuickSwitch() {
  const { mode, resolvedMode, setMode, preset, setPreset } = useAppTheme();

  return (
    <Button
      variant="outline"
      onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}
    >
      {preset} ({mode})
    </Button>
  );
}
```

- **Dùng `useAppTheme()`, không dùng `useTheme()`**: `client/theme/index.ts` cũng xuất lại `useTheme()` từ `next-themes`, nhưng `useTheme().setTheme()` chỉ đổi trạng thái cục bộ trên trình duyệt hiện tại và không lưu vào tài khoản đang đăng nhập. Luôn gọi `useAppTheme()` khi thay đổi giao diện, không tự đọc ghi khóa lưu trữ hay sửa thuộc tính trên `<html>`.
- **Không truyền prop `defaultTheme` trực tiếp cho `AppThemeProvider`**: `initializeTheme()` chạy trước khi React mount nên không đọc được prop React, gây nhấp nháy giao diện lúc khởi động. Cấu hình giá trị mặc định qua `client.app.defaultColorScheme` / `client.app.defaultTheme` trong `config.yml` hoặc **Cài đặt hệ thống › Giao diện**.

Chế độ màu và preset được phân giải độc lập theo thứ tự ưu tiên sau:

| Mức ưu tiên | Chế độ màu (`mode`) | Preset chủ đề (`preset`) |
| --- | --- | --- |
| 1. Tùy chọn tài khoản đang đăng nhập | Tùy chọn người dùng `theme.mode` | Tùy chọn người dùng `theme.preset` |
| 2. Bộ nhớ đệm trình duyệt (chưa đăng nhập hoặc first paint) | Chế độ hợp lệ trong `localStorage` | ID preset đã đăng ký trong `localStorage` |
| 3. Mặc định ứng dụng | `client.app.defaultColorScheme` | `client.app.defaultTheme` |
| 4. Dự phòng tích hợp | `system` | Mục đầu tiên trong `themePresets` (`compact`) |

### Khởi tạo không nhấp nháy, đồng bộ tài khoản và cách ly tab

- **Khởi tạo không nhấp nháy**: `client/index.tsx` gọi đồng bộ `initializeTheme(resolveAppBase(), presetIds)` trước khi React mount, đọc khóa được tách theo đường dẫn triển khai (`nocobase:<scope>:theme:color-scheme` và `nocobase:<scope>:theme:preset`, tránh xung đột giữa nhiều ứng dụng chung origin), thiết lập ngay thuộc tính `<html>` cùng `<meta name="theme-color">` và dọn giá trị không hợp lệ.
- **Đồng bộ hai chiều theo tài khoản**: `ThemeAccountSync` trong `AppLayout` đồng bộ `theme.mode` và `theme.preset` với `@nocobase/app-plugin-users/client/preferences` (`useUserPreferenceStore`). Tài khoản chưa từng lưu tùy chọn sẽ dùng mặc định ứng dụng thay vì thừa hưởng lựa chọn của người dùng trước trên cùng trình duyệt.
- **Cách ly giữa các tab khi đã đăng nhập và hoàn tác khi lỗi**: khi người dùng đã đăng nhập, `AppThemeProvider` chặn sự kiện `StorageEvent` liên tab để tab khác đăng nhập tài khoản khác không ghi đè giao diện hiện tại qua `localStorage` dùng chung (phiên khách vẫn đồng bộ liên tab). Nếu lưu tùy chọn trực tuyến thất bại, `ThemeAccountSync` hiển thị lỗi qua `useToaster()` và hoàn tác về chế độ cùng preset trước đó.

## Kiểm chứng và xử lý sự cố

Sau khi chỉnh sửa biến chủ đề, preset hoặc quy tắc kiểu dáng, thực hiện ba bước kiểm tra:

1. **Chạy bộ kiểm thử hợp đồng chủ đề và bản địa hóa**:

```bash
pnpm exec vitest run \
  tests/client/theme-tokens.test.ts \
  tests/client/theme-preferences.test.ts \
  tests/client/client-theme.test.tsx \
  tests/client/app-locale-coverage.test.ts
pnpm lint
pnpm typecheck
```

`theme-tokens.test.ts` xác minh đủ 32 màu lõi và các token phi màu cho từng preset, sự khớp chính xác của cả bốn bộ chọn, tính đồng nhất giữa `compact` và `default` ngoài các token kích thước, đồng thời biên dịch thực tế `client/styles.css` bằng Tailwind để bảo đảm mọi lớp tiện ích đều trỏ tới biến runtime `var(--...)`. `pnpm lint` phát hiện màu cứng và giá trị pixel tùy ý trong các trang nghiệp vụ.

2. **Kiểm tra trên trang xem trước tương tác có sẵn**: khi `pnpm dev` đang chạy, mở `<URL-gốc-ứng-dụng>/tests/fixtures/theme-tokens.html` (ví dụ `http://127.0.0.1:13000/main/tests/fixtures/theme-tokens.html`). Trang này hiển thị đầy đủ thanh bên, menu chủ đề, nút bấm, ô nhập, lớp phủ, thẻ, bảng màu biểu đồ cùng mọi mức bo góc và đổ bóng.
3. **Kiểm tra nhanh độ tương phản và mật độ**: chuyển đổi giữa chế độ sáng/tối cùng `compact`, `default` và các preset tùy chỉnh trong ứng dụng, kiểm tra khả năng đọc của chữ và `--primary-foreground`, độ tương phản tối thiểu `3:1` giữa chuỗi biểu đồ và `--card`, cũng như hiển thị của công tắc, hộp thoại, thẻ trạng thái và giao diện di động.

## Tài liệu liên quan

- Quy ước shadcn Base UI, React Provider toàn cục và tích hợp UI Library: [Component giao diện](components.md)
- Cấu hình client hai kênh và ghi đè `server/config/client.ts`: [Cấu hình](configuration.md)
- Bảo trì `client/locales/` và mở rộng nhóm văn bản hệ thống: [Đa ngôn ngữ](i18n.md)
- Từ điển đầy đủ tùy chọn `client.app.*` và `client.layout.*`: [Tham chiếu cấu hình](../../reference/configuration.md)
- Cấu hình trực tuyến cho tên, logo, hình mờ, giao diện mặc định và thanh bên: [Hướng dẫn sử dụng › Giao diện](../../../manual/foundation/appearance.md)
