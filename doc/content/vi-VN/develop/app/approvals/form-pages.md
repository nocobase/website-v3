---
title: Trang biểu mẫu tùy chỉnh
minimumEdition: professional
metaDescription: "Trang biểu mẫu bước phê duyệt tùy chỉnh trên NocoBase 3 Pro: giới hạn và cơ chế dự phòng, thiết lập host, component @nocobase/approval-ui, mô-đun được phép và giới hạn biên dịch."
---

Bản Pro cho phép tùy biến bố cục và điều khiển nhập liệu theo từng bước thông qua `steps/start.tsx` (khởi tạo và gửi lại) và `steps/<node key>.tsx` (các bước phê duyệt, xử lý hoặc gửi bản sao) bên trong gói phê duyệt. Việc viết hoặc nhập mã trang biểu mẫu tùy chỉnh yêu cầu quyền rủi ro cao **Edit approval code** (`approvalFlows.flows/code`).

## Giới hạn năng lực và cơ chế dự phòng

Mỗi bước phê duyệt tự động sinh biểu mẫu mặc định từ phân quyền trường của bước đó. Bạn không cần trang biểu mẫu tùy chỉnh chỉ để đổi thứ tự trường trên biểu mẫu khởi tạo. Khi cần bố cục nhiều cột, điều khiển nhập liệu tùy biến hoặc gợi ý theo thời gian thực dựa trên giá trị đang nhập, hãy nhấn **Customize the interface with the Agent** trên tab Interface của nút trong trình thiết kế, hoặc nhờ agent cục bộ xây dựng.

Các ranh giới cần lưu ý:

- **Chỉ phụ trách bố cục và trình bày**: các nút thao tác, khung nhận xét, quy trình gửi và phân quyền trường vẫn do hệ thống Phê duyệt quản lý. Trang tùy chỉnh không thể vượt qua phân quyền trường trên máy chủ hay ghi trực tiếp vào bảng nghiệp vụ.
- **Gợi ý phía trình duyệt không thay thế kiểm tra trên máy chủ**: các giá trị tính toán trực tiếp trên giao diện chỉ dùng để hiển thị và không bao giờ được lưu vào yêu cầu. Hãy dùng sự kiện cho tính toán phía máy chủ đáng tin cậy hoặc các kiểm tra chặn thao tác.
- **Biên dịch và xem trước theo từng phiên bản**: trang được biên dịch theo từng phiên bản phê duyệt, nhờ đó các yêu cầu đã gửi luôn giữ nguyên bố cục của phiên bản đó. Bạn có thể xem trước theo chiều rộng máy tính và di động trong trình thiết kế; công cụ cũng cảnh báo nếu bỏ sót trường được sửa hoặc bắt buộc.
- **Tự động dự phòng khi gặp lỗi**: nếu trang tùy chỉnh tải hoặc kết xuất lỗi, hoặc bản nâng cấp gỡ bỏ một gói hay component đang tham chiếu, hệ thống Phê duyệt sẽ tự động quay về biểu mẫu chuẩn và cảnh báo quản trị viên trong phần quản lý phê duyệt để công việc không bao giờ bị tắc nghẽn.
- **Các giới hạn đã biết**: quan hệ và bảng con chưa có điều khiển chuyên biệt cho trang tùy chỉnh, và không hỗ trợ import trực tiếp tài nguyên tĩnh (hình ảnh, phông chữ).

## Thiết lập host

Các trang biểu mẫu tùy chỉnh bản Pro dựa vào `@nocobase/app-plugin-approvals-pro/vite` để dùng chung `@nocobase/approval-ui` với ứng dụng host. Các mẫu ứng dụng mặc định đã gọi sẵn `loadAppVitePlugins()` trong `vite.config.ts`; nếu bạn đã tùy biến `vite.config.ts`, hãy giữ nó trong mảng `plugins`:

```ts
import { loadAppVitePlugins } from '@nocobase/dev-config/vite/plugins';

// Bên trong createAppViteConfig(async (environment) => ({ ... })):
plugins: [
  ...(await loadAppVitePlugins({ appRoot: __dirname, environment })),
],
```

Khi nhiều quy trình phê duyệt dùng chung các gói npm bên thứ ba hoặc component shadcn bổ sung:

- **Cho phép thêm gói npm**: cài gói vào `dependencies` của ứng dụng (bản triển khai bỏ qua `devDependencies`), liệt kê gói trong `approvals.ui.packages` của `config.yml` (hoặc phân cách bằng dấu phẩy trong `APPROVALS_UI_PACKAGES`), rồi khởi động lại. Không liệt kê `react`, `react-dom`, `@nocobase/approval-ui` hoặc các gói phụ thuộc provider toàn cục của host (như `sonner` hay `next-themes`).
- **Cài component shadcn trên host**: chạy `yes n | pnpm exec shadcn add <name>` tại thư mục gốc ứng dụng rồi build lại để các trang bước import được `#components/ui/<name>`. Nếu chỉ một quy trình cần một component mà không muốn sửa mã host, hãy đặt nó trong `components/ui/<name>.tsx` bên trong gói phê duyệt (hoặc tải lên trên ứng dụng đang chạy bằng `nocobase-app approvals versions file put <key> <version> components/ui/<name>.tsx --revision <revision> --content-file ...`).

## Viết trang bước và các component lõi

Mỗi tệp export mặc định một React component không nhận props, chỉ chịu trách nhiệm bố trí và kết xuất các trường bằng `@nocobase/approval-ui`:

| Thành phần xuất | Mục đích |
| --- | --- |
| `<ApprovalFields names? className?>` | Kết xuất danh sách trường với điều khiển mặc định (bỏ qua `names` để hiển thị mọi trường được xem; trường ẩn tự động bỏ qua) |
| `<ApprovalField name label? className? render?>` | Kết xuất một trường tuân thủ trạng thái chỉ xem/ẩn; truyền `render` để dùng điều khiển tùy chỉnh |
| `useField(name)` | Trả về `FieldState` (`name`, `title`, `value`, `permission`, `required`, `error`, `onChange`), hoặc `null` nếu trường bị ẩn |
| `useRecord()` | Giá trị biểu mẫu hiện tại theo thời gian thực (không gồm trường ẩn), chỉ dùng hiển thị và gợi ý — không thay thế kiểm tra trên máy chủ |
| `useTask()` | Ngữ cảnh bước: `nodeKey`, `mode` (`start`/`resubmit`/`task`/`view`), `task` và `document` |
| `useT()` | Hàm đa ngôn ngữ `t(key, vars?)` đọc `locales/` trong gói trước, rồi đến bản dịch ứng dụng |

Ví dụ bố cục gom nhóm và gợi ý theo điều kiện (`steps/start.tsx`):

```tsx
import { ApprovalField, ApprovalFields, useRecord, useT, useTask } from '@nocobase/approval-ui';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { TriangleAlert } from 'lucide-react';

export default function Start() {
  const { mode } = useTask();
  const values = useRecord();
  const t = useT();
  const overLimit = Number(values.amount ?? 0) > 5000;

  return (
    <div className='grid gap-4'>
      {mode === 'resubmit' ? (
        <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{t('page.returned')}</p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t('page.basics')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3 sm:grid-cols-2'>
          <ApprovalField name='title' className='sm:col-span-2' />
          <ApprovalField name='expenseType' />
          <ApprovalField name='amount' />
        </CardContent>
      </Card>
      {overLimit ? (
        <p className='flex items-center gap-2 text-sm text-amber-700'>
          <TriangleAlert className='size-4 shrink-0' />
          {t('page.overLimit', { limit: 5000 })}
        </p>
      ) : null}
      <ApprovalFields names={['expenseDate', 'description']} />
    </div>
  );
}
```

Khi dùng `<ApprovalField render={...} />`, bạn tự kết xuất nhãn, dấu bắt buộc và thông báo lỗi, đồng thời vô hiệu hóa tương tác khi `field.permission === 'read' || mode === 'view'`. Định dạng giá trị trường khớp với biểu mẫu mặc định: chuỗi cho `decimal`, `YYYY-MM-DD` cho ngày, chuỗi ISO cho ngày giờ, boolean cho công tắc và giá trị tùy chọn cho hộp chọn. Đặt bố cục dùng chung trong `components/` của gói, nhưng giữ trực tiếp các thẻ `<ApprovalField>` có thể ghi trong `steps/<key>.tsx` để trình thiết kế phát hiện chính xác các trường bị bỏ sót.

## Mô-đun được phép và giới hạn biên dịch

| Import được phép | Ghi chú |
| --- | --- |
| `@nocobase/approval-ui`, `react`, `react/jsx-runtime` | Các component, hook biểu mẫu phê duyệt và thực thể React dùng chung từ host |
| `cn`, `class-variance-authority`, `lucide-react` | Tiện ích kiểu dáng và bộ biểu tượng hỗ trợ tree-shaking |
| `@base-ui/react/<subpath>` | Chỉ cho phép import subpath (không dùng gốc `@base-ui/react`) |
| `#components/ui/<name>` | Các component shadcn trong `client/components/ui/` của host hoặc `components/ui/` nội bộ của gói |
| Đường dẫn tương đối `./`, `../` | `components/`, `lib/`, các tệp `steps/` khác và `*.css` trong gói (không gồm `hooks/`) |
| Gói npm bổ sung từ host | Cài trong `dependencies` của ứng dụng và liệt kê trong `approvals.ui.packages` |

- Các trang được biên dịch trên server theo từng phiên bản với CSS giới hạn phạm vi trong khung biểu mẫu (các portal gắn vào `body` nên dùng các lớp sẵn có của host) và luôn khóa theo phiên bản lúc gửi.
- Import gói npm ngoài danh sách báo lỗi `UI_IMPORT`; import `node:*` hoặc mô-đun nội bộ của ứng dụng báo lỗi `UI_COMPILE`. Phiên bản có lỗi biên dịch không thể kích hoạt; lỗi lúc chạy tự động quay về biểu mẫu mặc định.
- Quan hệ và bảng con chưa có điều khiển chuyên biệt cho trang tùy chỉnh, không hỗ trợ import tài nguyên tĩnh (hình ảnh, phông chữ) và trang bước không bao giờ được gọi trực tiếp API ghi.
