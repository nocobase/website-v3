---
title: Thư viện component giao diện
metaDescription: "Hiểu về NocoBase UI Library và mối liên hệ với mẫu giao diện mặc định: các component mã nguồn và khối nghiệp vụ phân phối qua shadcn Registry để Coding Agent tự động tìm kiếm, cài đặt, lắp ghép và tùy biến."
---

**[NocoBase UI Library](https://ui.nocobase.com/)** cung cấp các React component mã nguồn mở và các khối giao diện nghiệp vụ cho phần mềm doanh nghiệp, phân phối thông qua **shadcn Registry**. Thay vì khóa chặt bạn trong những thư viện đóng gói khó can thiệp, việc cài đặt một component sẽ sao chép **mã nguồn dễ đọc, sửa được trực tiếp** vào ngay ứng dụng để coding agent lắp ghép màn hình nhanh chóng và tùy biến thoải mái từng chi tiết.

- **Xem trước trực tuyến**: Truy cập **[ui.nocobase.com](https://ui.nocobase.com/)** để thử từng component và khối nghiệp vụ trên kích thước màn hình máy tính, máy tính bảng và điện thoại ở cả giao diện sáng lẫn tối.

![Trang xem trước NocoBase UI Library hiển thị danh mục component nghiệp vụ bên trái, khung hiển thị trực tiếp ở giữa cùng lệnh cài đặt sao chép được và nút chuyển kích thước màn hình phía trên](https://static-docs.nocobase.com/v3/manual/foundation/ui-library-overview.webp)

## Mối liên hệ với mẫu giao diện mặc định

Bố cục mặc định giới thiệu trong [Giao diện ứng dụng](../start/app-interface.md) và [Trang và menu](pages-and-menus.md) được lắp ghép trực tiếp từ thư viện này. Mỗi ứng dụng mới đều đi kèm sẵn:

- **Khung ứng dụng và bộ khung trang**: Khung bốn vùng (menu chính, menu trên cùng, cài đặt hệ thống, cài đặt cá nhân) cùng khung chứa trang, tiêu đề trang, bảng dữ liệu, hộp thoại, ngăn kéo và trang con.
- **Các khối nghiệp vụ phổ biến**: Biểu mẫu đăng nhập, bố cục đăng nhập chia đôi, xác nhận thiết bị, cùng các khối tải lên, danh sách và xem trước tệp.
- **Component cơ sở và biến giao diện**: Các component nền chuẩn shadcn gắn liền với biến giao diện sáng/tối do mục [Giao diện](appearance.md) điều khiển.
- **Registry và MCP cấu hình sẵn**: Registry `@nocobase` chính thức, bộ Skills và máy chủ shadcn MCP đã sẵn sàng ngay từ đầu để coding agent tự tìm và cài bổ sung các khối mới khi cần.

![Trang Đơn bán hàng lắp ghép từ mẫu mặc định và các component NocoBase UI, kết hợp thanh điều hướng, bộ lọc, bảng dữ liệu, nhãn trạng thái và nút thao tác](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

Vì khung ứng dụng, bộ khung trang và các khối đều là tệp mã nguồn chuẩn nằm ngay trong kho mã nguồn của bạn, bố cục mặc định chỉ là điểm xuất phát — bất cứ lúc nào bạn cũng có thể yêu cầu coding agent chỉnh lại phong cách, đổi sang thanh điều hướng phía trên hoặc dựng lại màn hình từ một bản mẫu HTML.

## Các nhóm component và khối đi kèm

Ngoài các component nền tảng chuẩn shadcn, [NocoBase UI Library](https://ui.nocobase.com/) cung cấp các component nghiệp vụ cấp cao hơn cho các tình huống doanh nghiệp trọng tâm:

| Nhóm | Thành phần tiêu biểu | Tình huống sử dụng phổ biến |
| --- | --- | --- |
| **Khung trang và hiển thị dữ liệu** | Page container, page header, data table, route dialog, route drawer, record link | Trang danh sách đồng nhất, thanh lọc, hộp thoại/ngăn kéo chỉnh sửa và trang chi tiết |
| **Giao diện Agent nghiệp vụ** | Agent chat, agent queue, run history, composer, agent picker | Nhúng khung chat, hàng đợi agent trực tuyến, lịch sử chạy hoặc khung nhập tùy biến vào không gian làm việc |
| **Phê duyệt và vòng đời** | Approval progress, timeline, action bar, lifecycle status bars | Hiển thị các bước phê duyệt, dòng thời gian chuyển trạng thái và thanh thao tác trên bản ghi nghiệp vụ |
| **Xác thực và phân quyền** | Sign-in forms, auth methods, centered/split login layouts, device approval, permission editor, role list | Tùy biến luồng đăng nhập hoặc tái sử dụng màn hình vai trò và phân quyền trong các phân hệ chuyên biệt |
| **Tệp, hộp thư và trung tâm tác vụ** | File upload & preview, in-app inbox, notification logs, task center | Gắn khung xem trước tài liệu vào hợp đồng hoặc đưa cảnh báo và tác vụ bất đồng bộ ra bất kỳ màn hình nào |

## Cách coding agent sử dụng thư viện

Bạn không cần ghi nhớ tên component hay gõ tay lệnh cài đặt:

1. **Ưu tiên tái sử dụng component đã có trong ứng dụng**: Giữ bảng dữ liệu, tiêu đề, hộp thoại và chế độ sáng/tối đồng bộ trên toàn bộ màn hình.
2. **Tải thêm khối chính thức theo nhu cầu**: Tự tìm kiếm trên registry `@nocobase` qua MCP khi tính năng cần các khối như dòng thời gian phê duyệt, xem trước tệp hay hàng đợi agent, sau đó sao chép mã nguồn vào dự án rồi nối route và bản dịch.
3. **Kết nối API thực tế và tùy biến tự do**: Các khối giao diện chỉ đảm nhiệm phần hiển thị và tương tác (ẩn nút bấm không bao giờ thay thế được kiểm tra quyền trên máy chủ). Coding agent của bạn sẽ nối chúng với API thực tế cùng [Vai trò và phân quyền](roles-and-permissions.md), đồng thời điều chỉnh mã nguồn theo đúng quy trình nghiệp vụ của bạn.

## Yêu cầu coding agent lắp ghép hoặc tùy biến giao diện

```prompt
Thêm thanh tiến độ phê duyệt, dòng thời gian phê duyệt và khu vực tải lên/xem trước tệp vào trang chi tiết Hợp đồng mua hàng. Tái sử dụng các component hiện có của ứng dụng cùng các khối phê duyệt và tệp từ NocoBase UI Library, nối với API phê duyệt hợp đồng và lưu trữ tệp của chúng ta, hỗ trợ cả giao diện sáng và tối.
```

```prompt
Tôi muốn bảng dữ liệu hiển thị gọn mật độ hơn: thu nhỏ chiều cao dòng mặc định của danh sách, cố định hàng tiêu đề khi cuộn và thêm thanh bộ lọc phía trên đồng nhất cho các trang danh sách. Hãy cập nhật trang Đơn hàng trước để tôi xem thử.
```

## Tài liệu liên quan

- Khung bốn vùng mặc định và cách tổ chức menu: [Trang và menu](pages-and-menus.md)
- Nhận diện thương hiệu, giao diện mặc định và kiểu thanh bên: [Giao diện](appearance.md)
- Dựng bản mẫu HTML cho màn hình trước khi lập trình: [Phát triển liên tục](../agent/workflow.md)
- Tài liệu lập trình viên về quy ước component và bố cục: [Phát triển › Component giao diện và tương tác](../../core/developing-apps/pages-and-interactions.md) · [Phát triển › Bố cục trang](../../core/developing-apps/page-layouts.md)
