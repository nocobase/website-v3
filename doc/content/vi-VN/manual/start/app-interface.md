---
title: Giao diện ứng dụng
metaDescription: Khám phá bốn khu vực cốt lõi của ứng dụng NocoBase — menu chính và trang chủ, thanh trên cùng, System settings và Personal settings.
---

Sau khi đăng nhập, ứng dụng NocoBase khởi đầu với bố cục bốn khu vực, nơi các plugin tích hợp sẵn và các trang nghiệp vụ do coding agent xây dựng được gắn vào một cách tự động. Đây là bố cục mặc định đi kèm mẫu khởi đầu — nếu bạn muốn đổi bố cục, kiểu điều hướng hoặc giao diện, chỉ cần nói với coding agent.

## Bốn khu vực chính

![Bốn khu vực cốt lõi của một ứng dụng NocoBase: 1 Menu chính & Trang chủ, 2 Thanh trên cùng, 3 System settings, 4 Personal settings](https://static-docs.nocobase.com/v3/manual/start/interface-regions-v2.webp)

1. **Main menu & Home** (`/main/`): Dành cho mọi thành viên — chứa Trang chủ, các trang nghiệp vụ và các không gian làm việc tích hợp sẵn (như phê duyệt, hộp thư và kho tri thức). Những trang nghiệp vụ bạn thêm về sau sẽ tự động gắn vào đây và tuân theo phân quyền theo vai trò.
2. **Top bar**: Dành cho mọi thành viên — chứa các lối vào nhanh dùng xuyên suốt mọi trang gồm thông báo hộp thư đến, bảng bên của agent nghiệp vụ (`⌘J` / `Ctrl+J`) cùng các phím tắt bổ sung như phê duyệt hoặc thao tác tùy chỉnh do plugin và mô-đun nghiệp vụ gắn thêm.
3. **System settings** (`/main/settings`): Dành cho quản trị viên — tập trung quản lý người dùng, phòng ban, phân quyền, xác thực, AI, thông báo, phê duyệt, lưu trữ, cơ sở dữ liệu, giao diện và plugin.
4. **Personal settings** (`/main/me`): Dành cho mọi thành viên — nơi tự quản lý bảo mật tài khoản, ngôn ngữ và giao diện cá nhân, tùy chọn agent, đăng ký nhận thông báo và API key cá nhân.

## Thanh trên cùng

Nằm ở góc trên bên phải, thanh trên cùng giúp thành viên xử lý các tác vụ xuyên trang ngay trên bất kỳ màn hình nào mà không làm mất ngữ cảnh đang làm việc:

- **Hộp thư đến & thông báo**: Kiểm tra các cảnh báo chưa đọc và đi thẳng tới yêu cầu chờ phê duyệt hoặc bản ghi nghiệp vụ liên quan.
- **Bảng bên của agent nghiệp vụ**: Nhấn biểu tượng AI (hoặc bấm `⌘J` / `Ctrl+J`) để mở bảng trượt bên cạnh nhằm tra cứu hoặc thao tác dữ liệu trong đúng phạm vi quyền tài khoản của bạn.
- **Lối vào nhanh tùy chỉnh**: Các plugin và mô-đun nghiệp vụ (như phê duyệt) có thể gắn thêm các lối tắt tần suất cao tại đây (xem [Trang và menu](../foundation/pages-and-menus.md)).

![Sử dụng thanh trên cùng cho thông báo hộp thư đến và bảng trượt của agent nghiệp vụ](https://static-docs.nocobase.com/v3/manual/start/agent-panel-v2.webp)

## System settings

`/main/settings` là trung tâm điều khiển của quản trị viên. Màn hình này chỉ hiển thị những mô-đun mà tài khoản của bạn được phép quản trị — bao gồm người dùng, kiểm soát truy cập, thông báo, thư điện tử, lưu trữ, cơ sở dữ liệu, AI, giao diện và plugin.

![Màn hình System settings](https://static-docs.nocobase.com/v3/manual/start/system-settings-v2.webp)

## Personal settings

Mở **Personal settings** (`/main/me`) từ menu tài khoản ở góc trên bên phải để quản lý bảo mật tài khoản của riêng bạn, tùy chọn ghi đè ngôn ngữ/giao diện, thiết lập agent, thiết bị nhận thông báo đẩy và API key cá nhân.

![Màn hình Personal settings](https://static-docs.nocobase.com/v3/manual/start/personal-settings-v2.webp)

## Bước tiếp theo

- Xây dựng mô-đun nghiệp vụ thực tế đầu tiên cùng coding agent: [Xây dựng tính năng nghiệp vụ đầu tiên](first-feature.md)
- Tổ chức nhóm điều hướng và các điểm truy cập: [Trang và menu](../foundation/pages-and-menus.md)
