---
title: Người dùng
metaDescription: "Quản lý tài khoản thành viên, gửi lời mời, gán vai trò, đặt lại mật khẩu, thu hồi phiên đang hoạt động và vô hiệu hóa tài khoản trong System settings › Users."
---

**Người dùng** quản lý toàn bộ vòng đời tài khoản thành viên, lời mời tham gia, phân công vai trò và kiểm soát phiên đăng nhập. Phương thức đăng nhập và chính sách phiên nằm trong [Xác thực](authentication.md), còn phân quyền trang và dữ liệu được cấu hình tại [Vai trò và phân quyền](roles-and-permissions.md).

- **Lối vào quản trị**: **System settings › Users** (`/main/settings/users`)
- **Trang chấp nhận lời mời**: `/invite/:token` (hỗ trợ cả đăng ký tài khoản mới lẫn liên kết tài khoản đã có)

## Thêm thành viên và gán vai trò

![Trang System settings › Users liệt kê tài khoản thành viên, trạng thái, vai trò được gán cùng hai nút New user và Invite](https://static-docs.nocobase.com/v3/manual/foundation/users-list-v2.webp)

Có hai cách thêm thành viên:

- **New user**: Tạo trực tiếp tài khoản với họ tên, tên đăng nhập, email, mật khẩu ban đầu và vai trò — tiện lợi cho bước thiết lập ban đầu hoặc tạo tài khoản kiểm thử.
- **Invite users**: Tạo lời mời hàng loạt theo email kèm vai trò chỉ định sẵn. Khi đã cấu hình kênh gửi email, thư mời sẽ tự động gửi đi; nếu chưa, lời mời vẫn được tạo để quản trị viên có thẩm quyền sao chép liên kết mời trực tiếp (tạo lại liên kết mới sẽ vô hiệu hóa liên kết cũ).

> [!TIP] Gửi lời mời không yêu cầu plugin Mail
> Email lời mời sử dụng bộ gửi thư hệ thống cấu hình trong [Thông báo](notifications.md); bạn không cần bật plugin [Thư điện tử](mail.md) hai chiều.

Cập nhật hồ sơ và gán vai trò được lưu đồng bộ trong cùng một giao dịch, và quản trị viên chỉ có thể gán các vai trò nằm trong phạm vi được ủy quyền. Các vai trò nghiệp vụ mới tạo không bao giờ tự động gán cho toàn bộ người dùng đang đăng nhập.

## So sánh các thao tác với tài khoản

| Thao tác | Tác động | Khi nào nên dùng |
| --- | --- | --- |
| **Reset password** | Đặt trực tiếp mật khẩu mới | Thành viên quên mật khẩu và tính năng đặt lại qua email đang tắt |
| **Revoke sessions** | Đăng xuất người dùng khỏi mọi trình duyệt và thiết bị CLI ngay lập tức; họ vẫn có thể đăng nhập lại | Nghi ngờ thất lạc thiết bị hoặc rò rỉ token |
| **Disable** | Chặn đăng nhập và vô hiệu hóa toàn bộ [API key](api-keys.md) cá nhân; có thể khôi phục bất kỳ lúc nào | Nhân sự nghỉ việc, tạm dừng cộng tác viên hoặc khóa tạm thời |
| **Delete** | Yêu cầu xác nhận rõ ràng; giữ lại vết sở hữu dữ liệu lịch sử và giữ chỗ email/tên đăng nhập (chặn tự xóa bản thân hoặc quản trị viên gốc cuối cùng) | Xóa vĩnh viễn tài khoản |

Ở lần khởi động đầu tiên với cơ sở dữ liệu trống, NocoBase tạo tài khoản quản trị viên ban đầu từ mục `users.initialAdmin` trong `config.yml`; hãy đổi mật khẩu mặc định trước khi đưa vào vận hành chính thức.

## Yêu cầu coding agent tái sử dụng Người dùng trong phân hệ nghiệp vụ

```prompt
Thêm trường "Người phụ trách" cho phiếu hỗ trợ bằng cách tái sử dụng danh sách người dùng hệ thống, chỉ hiển thị các thành viên đang hoạt động thuộc vai trò Support agent và Support lead. Đồng thời tạo sẵn hai tài khoản mẫu thuộc các vai trò này để phục vụ kiểm thử nghiệm thu.
```

Nếu muốn bổ sung các cột riêng như Mã nhân viên hoặc ngày vào làm trên màn hình Người dùng, hãy yêu cầu coding agent chỉ tách riêng (eject) phần giao diện Users để các phân hệ tích hợp sẵn khác vẫn nâng cấp bình thường.

## Tài liệu liên quan

- Quản lý phòng ban, chức danh và tuyến báo cáo: [Cơ cấu tổ chức](organization.md)
- Đồng bộ tài khoản và phòng ban từ LDAP / Active Directory: [Đồng bộ người dùng](user-sync.md)
- Cấu hình quyền trang, thao tác và phân quyền theo dòng: [Vai trò và phân quyền](roles-and-permissions.md)
- Cấu hình phương thức đăng nhập, tự đăng ký và quản lý thiết bị: [Xác thực](authentication.md)
- Tài liệu lập trình viên: [Phát triển › Xác thực](../../develop/app/server/authentication.md)
