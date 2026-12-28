---
title: Trang và menu
metaDescription: "Hiểu rõ bốn khu vực giao diện mặc định đi kèm mẫu khởi đầu của NocoBase, gắn trang nghiệp vụ hoặc thanh bên không gian làm việc riêng, tự do sắp xếp menu và yêu cầu coding agent tùy biến bố cục hay giao diện."
---

Bốn khu vực đã giới thiệu ở [Giao diện ứng dụng](../start/app-interface.md) — **Main menu, Top bar, System settings và Personal settings** — là **bố cục mặc định đi kèm mẫu khởi đầu của NocoBase**. Cả các plugin tích hợp sẵn lẫn những phân hệ nghiệp vụ do coding agent tạo ra đều gắn thẳng vào bốn khu vực này mà không cần chỉnh sửa khung ứng dụng.

> [!TIP] Bạn hoàn toàn làm chủ bố cục mặc định
> Khung giao diện bốn khu vực này chỉ là điểm khởi đầu, không phải khuôn cứng. Nếu bạn muốn dùng thanh điều hướng trên cùng, bố cục dạng cổng thông tin, khung giao diện riêng hay một chủ đề hoàn toàn khác, chỉ cần nói với coding agent.

## Gắn các trang tích hợp sẵn và trang nghiệp vụ

Cả plugin có sẵn và trang nghiệp vụ tùy chỉnh đều gắn vào cùng bốn khu vực:

- **Trang nghiệp vụ tiêu chuẩn**: Các phân hệ như Khách hàng, Đơn hàng hay Bảng điều khiển gắn vào **Main menu**; màn hình quy tắc đi kèm đặt trong **System settings**; các thao tác dùng chung nhiều trang đặt trên **Top bar**; các tùy chọn tự phục vụ của cá nhân nằm trong **Personal settings**.
- **Thanh bên chuyên biệt cho phân hệ phức tạp**: Những phân hệ giàu tính năng như **Approvals** hoặc **Mailboxes** chỉ chiếm một mục trong menu chính, và khi mở vào sẽ chuyển thanh bên trái sang thanh điều hướng riêng của không gian làm việc đó — giúp menu chính luôn gọn gàng mà không tạo hai thanh bên lồng nhau.

![Thanh bên không gian làm việc chuyên biệt của Approvals thay thế thanh bên chính với các chế độ xem riêng và số lượng chưa xử lý](https://static-docs.nocobase.com/v3/manual/foundation/pages-and-menus-workspace-v2.webp)

## Tự do sắp xếp menu

Định nghĩa trang và vị trí hiển thị trên menu được tách rời nhau trong thư mục `client/config/`, nên việc sắp xếp lại menu không chạm vào code trang và không ảnh hưởng tới các đợt nâng cấp về sau:

- **Tổ chức lại menu chính**: Đổi thứ tự, gom nhóm, tạo menu con đóng mở được, thêm đường phân cách, đổi tiêu đề/biểu tượng hoặc ẩn bớt mục.
- **Di chuyển giữa các khu vực**: Đưa các trang quản trị thường dùng (như **Users** hoặc **Roles & permissions**) ra thẳng menu chính, hoặc thêm **My chats** và **Inbox** vào thanh bên.
- **Tinh chỉnh thanh trên cùng và cài đặt**: Sắp xếp lại mục trong System/Personal settings, ẩn nút đổi ngôn ngữ/giao diện khi cố định cấu hình, hoặc thêm phím tắt thao tác nhanh trên thanh trên cùng.

## Phân quyền cho trang và menu

Hệ thống điều hướng tự động đồng bộ với [Vai trò và phân quyền](roles-and-permissions.md):

- Quản trị viên cấp quyền hiển thị trang tại **Roles & permissions › Page access** (các trang nghiệp vụ và quản trị chưa được cấp quyền mặc định chỉ quản trị viên mới thấy; Personal settings luôn mở cho người dùng đã đăng nhập để quản lý thông tin cá nhân).
- Các mục không có quyền sẽ tự động ẩn khỏi menu, thanh trên cùng và đường dẫn breadcrumb; nhóm rỗng tự thu gọn và truy cập trực tiếp bằng URL sẽ bị chặn.
- **Ranh giới cần lưu ý**: Ẩn một mục menu không đồng nghĩa với thu hồi quyền, và quyền truy cập trang chỉ kiểm soát việc mở màn hình — quyền đọc, ghi API và phạm vi dữ liệu theo dòng vẫn được kiểm soát độc lập bởi quyền thao tác nghiệp vụ.

## Yêu cầu Coding Agent điều chỉnh trang, menu hoặc bố cục

```prompt
Đưa Khách hàng và Đơn hàng vào một menu con đóng mở được tên là "Kinh doanh" trên menu chính, đồng thời thêm trang "Quy tắc đánh số đơn hàng" vào System settings. Cho phép các vai trò Kinh doanh mở Khách hàng và Đơn hàng, còn quy tắc đánh số chỉ dành cho quản trị viên.
```

```prompt
Đưa Users và Roles & permissions thành nhóm "Đội ngũ" trên menu chính, ẩn bộ chọn ngôn ngữ và giao diện trong menu tài khoản, và thêm liên kết "Trung tâm trợ giúp" trên thanh công cụ trên cùng.
```

```prompt
Chuyển bố cục thanh bên trái mặc định sang thanh điều hướng ngang phía trên với bảng điều khiển khổ rộng và phong cách doanh nghiệp tông xanh navy đậm. Chia sẻ kế hoạch trước khi chỉnh sửa.
```

## Tài liệu liên quan

- Khám phá bốn khu vực mặc định: [Giao diện ứng dụng](../start/app-interface.md)
- Nhận diện thương hiệu, giao diện mặc định và kiểu thanh bên: [Giao diện và thương hiệu](appearance.md)
- Phân quyền trang và thao tác nghiệp vụ: [Vai trò và phân quyền](roles-and-permissions.md)
- Khám phá các khối nghiệp vụ, biểu mẫu và thành phần bảng tích hợp sẵn: [Thư viện component giao diện](ui-components.md)
- Tài liệu dành cho lập trình viên: [Phát triển › Trang và menu](../../develop/app/client/pages-and-menus.md)
