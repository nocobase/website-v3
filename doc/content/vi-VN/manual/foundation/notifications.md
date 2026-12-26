---
title: Thông báo
metaDescription: "Tìm hiểu 5 kênh thông báo NocoBase hỗ trợ (trong ứng dụng, email, bot Feishu/DingTalk, SMS, web push), cùng mẫu thông báo, nhật ký gửi, tùy chọn cá nhân và không gian Inbox."
---

**Thông báo** gửi các cảnh báo một chiều đến thành viên qua hộp thư trong ứng dụng, email, bot trò chuyện, SMS và thông báo đẩy trình duyệt khi có sự kiện hệ thống hoặc nghiệp vụ phát sinh, đi kèm tùy chọn cá nhân và không gian làm việc Inbox. Tính năng này tách biệt với hộp thư thành viên và chuỗi email khách hàng vốn do [Hộp thư](mail.md) đảm nhiệm.

- **Lối vào quản trị**: **System settings › Notifications** (`/main/settings/notifications`)
- **Tùy chọn cá nhân**: **Personal settings › Notifications** (`/main/me/notifications`)
- **Hộp thư thông báo**: Biểu tượng Inbox trên thanh công cụ trên cùng và đường dẫn `/main/inbox`

## Các kênh thông báo được hỗ trợ

| Kênh | Cấu hình chính | Ghi chú |
| --- | --- | --- |
| **In-app** | Tích hợp sẵn mặc định | Đẩy trực tiếp qua **WebSocket** lên biểu tượng Inbox trên thanh trên cùng và `/main/inbox` (số chưa đọc cập nhật ngay mà không cần thăm dò định kỳ), hỗ trợ thao tác nghiệp vụ trực tiếp ngay trong thông báo |
| **Email** | Thông tin xác thực **SMTP** hoặc **Resend** và địa chỉ người gửi | Dùng chung cho email đặt lại mật khẩu và mời người dùng; cần cấu hình `app.publicOrigin` để tạo đường dẫn trực tiếp chính xác |
| **Feishu / DingTalk bot** | URL Webhook và khóa ký tùy chọn | Gửi tin nhắn văn bản và liên kết vào nhóm trò chuyện |
| **SMS** | Chữ ký, mã mẫu và khóa của Alibaba Cloud hoặc Tencent Cloud | Yêu cầu mẫu đã được nhà cung cấp duyệt sẵn với hai biến `title` và `body` |
| **Web push** | Khóa riêng VAPID và thông tin liên hệ trong **Runtime configuration** | Gửi cảnh báo ngay cả khi đã đóng tab trình duyệt; xoay vòng khóa sẽ làm mất hiệu lực các đăng ký nhận tin hiện có |

Tại **System settings › Notifications › Channels**, bạn có thể thêm, sửa, vô hiệu hóa và gửi thử kênh trực tuyến (tin nhắn thử nghiệm đều được ghi lại trong **Delivery logs**). Các kênh khai báo trong `config.yml` có thể được ghi đè trên giao diện và khôi phục bất kỳ lúc nào; các trường lấy từ biến môi trường sẽ ở chế độ chỉ đọc.

![System settings › Notifications › Channels hiển thị tình trạng hoạt động và lượt gửi của kênh hộp thư tích hợp và web push](https://static-docs.nocobase.com/v3/manual/foundation/notifications-channels-v2.webp)

## Mẫu thông báo, nhật ký gửi và cấu hình vận hành

- **Notification templates**: Liệt kê các mẫu do nghiệp vụ đăng ký, chính sách kênh (bắt buộc, bật mặc định, tắt mặc định hoặc do nơi gửi chọn) và lưu lượng 7 ngày gần nhất. Với các mẫu cho phép tùy chỉnh, quản trị viên có thể chỉnh tiêu đề và nội dung theo từng ngôn ngữ, chèn biến và xem trước trực tiếp.

![System settings › Notifications › Notification templates được gom theo nhóm danh mục cùng chính sách kênh](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

- **Delivery logs**: Lọc từng lượt gửi theo trạng thái (lỗi, đang thử lại, không xác định, chờ gửi, đã tiếp nhận), kênh gửi và khoảng thời gian. Các lượt gửi lỗi có thể gửi lại kèm lý do; với trạng thái **unknown**, hãy kiểm tra phía kênh đích trước khi gửi lại.
- **Runtime configuration**: Điều chỉnh số lần thử lại (mặc định `1`), khoảng nghỉ giữa các lần thử (mặc định `5` giây), giới hạn tần suất theo từng người dùng, khóa VAPID cho Web Push và kiểm tra hệ thống hàng đợi tác vụ đang chạy.

## Tùy chọn cá nhân và Inbox

- **Personal settings (`/main/me/notifications`)**: Thành viên bật hoặc tắt các kênh tùy chọn cho từng nhóm thông báo (các mục bắt buộc được khóa cố định) và đăng ký thiết bị nhận thông báo đẩy trình duyệt qua HTTPS (trên iOS/iPadOS, cần thêm ứng dụng ra Màn hình chính trong Safari trước).
- **Inbox (`/main/inbox`)**: Lọc theo **Pending**, **Unread** hoặc **All**, đánh dấu đã đọc, mở thẳng bản ghi liên quan hoặc thực hiện thao tác nhanh do plugin đăng ký (như duyệt hay từ chối một yêu cầu).

![Không gian làm việc Inbox với bộ lọc Pending và Unread bên trái và chi tiết thông báo bên phải](https://static-docs.nocobase.com/v3/manual/foundation/notifications-inbox-v2.webp)

## Quyền quản trị

Trong [Vai trò và phân quyền](roles-and-permissions.md), quyền quản trị thông báo tách riêng quyền truy cập trang với **View**, **Manage** (gửi thử, thử lại, sửa nội dung mẫu — quyền nhạy cảm) và **Configure** (chỉnh sửa kênh và cấu hình vận hành — quyền nhạy cảm).

## Yêu cầu Coding Agent tích hợp thông báo

```prompt
Thêm hai thông báo cho quy trình phê duyệt mua sắm:
1. Khi yêu cầu được gửi đi, thông báo cho người phê duyệt (bắt buộc in-app, bật mặc định email, tắt mặc định web push), gắn liên kết mở trang phê duyệt cùng nút duyệt/từ chối trực tiếp trong Inbox.
2. Khi được duyệt hoặc bị từ chối, thông báo cho người tạo qua in-app và email theo mặc định.
Chặn gửi trùng nếu sự kiện bị kích hoạt lặp lại, và cho phép quản trị viên tùy chỉnh nội dung mẫu theo từng ngôn ngữ trong System settings.
```

## Tài liệu liên quan

- Hộp thư cá nhân và hộp thư nhóm: [Hộp thư](mail.md)
- Gán phân quyền cho thông báo: [Vai trò và phân quyền](roles-and-permissions.md)
- Tài liệu dành cho lập trình viên: [Phát triển › Thông báo](../../core/using-plugins/notifications/notification.md) · [Nhà cung cấp](../../core/using-plugins/notifications/providers.md) · [Trong ứng dụng](../../core/using-plugins/notifications/in-app.md) · [Web push](../../core/using-plugins/notifications/web-push.md)
