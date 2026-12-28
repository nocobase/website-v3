---
title: Tái sử dụng và tùy chỉnh các tính năng dựng sẵn
metaDescription: "Tìm hiểu cách coding agent tái sử dụng các tính năng dựng sẵn của NocoBase từ prompt nghiệp vụ bằng ngôn ngữ tự nhiên, cách kiểm tra nhanh trong System settings và cách bật hoặc tùy chỉnh cục bộ các tính năng tiêu chuẩn."
---

Khi xây dựng ứng dụng trên NocoBase, bạn **không** cần nhớ tên plugin hay nhắc đến bảng cơ sở dữ liệu, API hoặc module nội bộ trong prompt. Chỉ cần mô tả nhu cầu nghiệp vụ bằng ngôn ngữ tự nhiên, coding agent sẽ tự động tái sử dụng các thành phần từ nền móng.

## Tự động tái sử dụng

NocoBase đi kèm sẵn các quy ước dự án và bộ Skills. Bạn cứ mô tả quy tắc nghiệp vụ như bình thường, coding agent sẽ tự đấu nối chúng vào đúng các module nền móng:

| Yêu cầu của bạn | Tính năng dựng sẵn được tái sử dụng | Giá trị nhận được trên production |
| --- | --- | --- |
| Nhân viên kinh doanh chỉ xem được đơn hàng của mình; quản lý xem được tất cả và phê duyệt (thao tác nhạy cảm) | [Vai trò và phân quyền](../foundation/roles-and-permissions.md) | Phân quyền hiển thị trong System settings và áp dụng đồng nhất trên UI, agent nghiệp vụ và CLI — điều chỉnh được mà không cần sửa code |
| Thông báo cho nhân viên kinh doanh khi đơn hàng được phê duyệt, có thể gửi thêm qua email hoặc tin nhắn nội bộ | [Thông báo](../foundation/notifications.md) | Thông báo xuất hiện ở hộp thư đến (Inbox) trên thanh công cụ; quản trị viên có thể sửa mẫu, cấu hình kênh gửi, xem log và gửi lại |
| Tải lên, xem trước và kiểm tra quyền truy cập tệp đính kèm trên đơn hàng và hợp đồng | [Lưu trữ tệp](../foundation/file-storage.md) | Có thể chuyển từ ổ đĩa cục bộ sang S3 hoặc OSS sau này chỉ bằng cấu hình mà không cần sửa code nghiệp vụ |
| Kiểm tra các đơn hàng quá hạn mỗi sáng và cảnh báo cho người phụ trách | [Tác vụ định kỳ](../foundation/schedules.md) | Quản trị viên theo dõi lịch chạy, lịch sử thực thi, kích hoạt thủ công, thử lại và tạm dừng tất cả tại một nơi |

## Kiểm tra nhanh mức độ tái sử dụng

Trong quá trình phát triển thông thường, coding agent tự động kết nối vào các tính năng dựng sẵn thông qua Skills. Tuy nhiên, **đôi khi hiện tượng ảo giác của model hoặc trôi ngữ cảnh trong phiên dài** có thể khiến agent bỏ qua module dựng sẵn và tự viết một bản thay thế đơn giản. Chỉ cần kiểm tra nhanh trong **System settings** khi kiểm thử nghiệm thu, bạn sẽ phát hiện ra ngay mà không cần đọc code:

| Nhóm tính năng | Mức độ tái sử dụng kỳ vọng | Dấu hiệu cần yêu cầu làm lại |
| --- | --- | --- |
| **Phân quyền và phạm vi dữ liệu** | Các trang và thao tác xuất hiện trong **Roles & permissions**, tài khoản không phải quản trị viên bị giới hạn đúng phạm vi | Chỉ ẩn nút trên frontend; không có thao tác nghiệp vụ tương ứng trong Roles |
| **Thông báo** | Mẫu thông báo xuất hiện trong **Notifications › Notification templates** và gửi được vào Inbox trên thanh công cụ | Tự tạo bảng thông báo hoặc popup riêng, không hiển thị trong cấu hình Notifications |
| **Tệp đính kèm** | Mục cấu hình xuất hiện trong **File storage › Features** với ổ đĩa lưu trữ và chính sách truy cập rõ ràng | Ghi tệp trực tiếp vào thư mục không được quản lý nằm ngoài File storage |
| **Tác vụ định kỳ** | Tác vụ xuất hiện trong **Schedules** với quy tắc cron, lịch sử chạy và nút bật/tắt | Dùng timer chạy trong tiến trình (in-process) mà quản trị viên không nhìn thấy |

![Các mẫu thông báo nghiệp vụ được đăng ký tự động trong System settings › Notifications › Notification templates](https://static-docs.nocobase.com/v3/manual/agent/verify-notifications-v2.webp)

![Các bảng tệp đính kèm, ổ đĩa lưu trữ và chính sách truy cập được đăng ký trong System settings › File storage › Features](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

Nếu một tính năng nhìn bề ngoài chạy đúng nhưng lại vắng mặt trong **System settings**, hãy yêu cầu làm lại bằng ngôn ngữ tự nhiên:

```prompt
Nhắc nhở phê duyệt đơn hàng hiện chưa được đấu nối vào trung tâm Notifications dựng sẵn. Hãy gỡ phần gửi tin nhắn tự viết và chuyển sang dùng hệ thống thông báo dựng sẵn của ứng dụng để quản trị viên quản lý mẫu và kênh gửi ngay trong System settings.
```

## Bật thêm tính năng tùy chọn khi cần

Ngoài các module mặc định, NocoBase còn cung cấp các plugin tùy chọn như Phê duyệt (Approvals), Kho tri thức (Knowledge Base), In theo mẫu (Template Printing) và Nhật ký kiểm toán (Audit Logs). Bạn chỉ cần nêu nhu cầu nghiệp vụ cho coding agent, agent sẽ bật đúng plugin phù hợp; bạn có thể xem danh sách plugin đang bật và hiện có bất cứ lúc nào tại [Plugin](../foundation/plugins.md).

## Tùy chỉnh cục bộ (Eject)

Các tính năng dựng sẵn hoạt động ngay khi cài đặt nhưng không hề giới hạn khả năng tùy biến. Khi một màn hình hoặc API tiêu chuẩn cần điều chỉnh — chẳng hạn thêm cột Mã nhân viên vào bảng Users — tuyệt đối không sửa trực tiếp trong `node_modules`. Hãy yêu cầu coding agent tùy chỉnh riêng đúng thành phần đó:

```prompt
Hãy thêm trường Mã nhân viên (Employee ID) vào danh sách Users và ngăn kéo chỉnh sửa bằng cách chỉ eject giao diện quản lý Users, giữ nguyên các tính năng dựng sẵn khác để vẫn nâng cấp bình thường.
```

Agent sẽ chỉ tách (eject) đúng trang hoặc API route đó vào kho mã nguồn của bạn để bạn tự do phát triển tiếp, trong khi phần còn lại của nền móng vẫn tiếp tục nâng cấp đồng bộ cùng NocoBase.

## Bước tiếp theo

- Xem trạng thái các plugin đã bật, cài sẵn và thương mại: [Plugin](../foundation/plugins.md)
- Sao chép các mẫu prompt cho bước mô tả yêu cầu, nghiệm thu và nâng cấp: [Các prompt thường dùng](prompts.md)
- Tài liệu lập trình viên về cơ chế `plugin eject` và tương thích khi nâng cấp: [Phát triển › Tùy biến mã nguồn](../../develop/plugins/delivery/source-customization.md)
