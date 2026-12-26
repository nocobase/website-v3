---
title: "Cấu hình nghiệp vụ"
description: "Thiết lập NocoSupport trong System settings, bao gồm thẻ, quy tắc phân công, xác nhận tiếp nhận cho ticket mới và quy tắc tệp đính kèm, cùng vị trí của các cài đặt khác."
---

Mở **System settings** bằng biểu tượng bánh răng cạnh ảnh đại diện ở góc trên bên phải. Theo mặc định, Supervisor có thể thay đổi các cài đặt thuộc riêng NocoSupport:

| Trang | Nội dung quản lý |
| --- | --- |
| **Service catalog** | Giờ làm việc của từng dịch vụ và các mốc mục tiêu cho từng mức độ ưu tiên; xem [Dịch vụ và SLA](services-and-sla.md) |
| **Tags** | Danh mục phân loại ticket; xem bên dưới |
| **Assignment rules** | Ticket mới tự động được phân công cho ai; xem bên dưới |
| **Ticket rules** | Thời điểm đóng ticket đang chờ khách hàng và thời hạn cho phép mở lại ticket đã kết thúc; xem [Quy tắc ticket](ticket-rules.md) |
| **Connections** | Cổng khách hàng, email, biểu mẫu web, các nền tảng chat, truy cập API, cùng các nền tảng dùng cho tác vụ và để Agent đọc dữ liệu; xem [Kênh tiếp nhận và liên kết nhóm](channels.md) |
| **Ticket push** | Đẩy ticket mới và ticket quá hạn vào các nhóm chat của đội bạn; xem [Ticket push](ticket-push.md) |

<span id="tags"></span>
## Thẻ

Thẻ giúp phân loại ticket đồng thời thể hiện loại yêu cầu, chẳng hạn như "Bug", "Question" hoặc "Account issue". Mỗi thẻ có **Name**, **Color** và **Description**; bạn có thể vô hiệu hóa thẻ và kéo thả để sắp xếp lại thứ tự. Danh sách cũng hiển thị số lượng ticket đang gắn mỗi thẻ.

[Phân loại ticket](triage-and-grouping.md#ticket-triage) chỉ chọn trong các thẻ đã tồn tại và đang được bật, vì vậy tên và mô tả thẻ càng rõ ràng thì việc phân loại càng chính xác. Thẻ cũng được dùng để lọc danh sách ticket, làm điều kiện trong quy tắc phân công và để phân tách dữ liệu trong Insights.

<span id="assignment-rules"></span>
## Quy tắc phân công

Khi một ticket mới chưa có người phụ trách, hệ thống sẽ tự động phân công theo các quy tắc phân công. Quy tắc chỉ áp dụng cho các ticket được tạo mà chưa có người phụ trách, bao gồm cả ticket gửi qua cổng khách hàng.

Mỗi quy tắc gồm có:

- **Conditions**: **Service**, **Tags** (chứa bất kỳ thẻ nào trong danh sách), **Channel** và **Priority**, cộng thêm **Only at these times** (các ngày trong tuần, khoảng thời gian từ mấy giờ đến mấy giờ và múi giờ; nếu giờ kết thúc sớm hơn giờ bắt đầu thì khoảng thời gian sẽ vắt qua nửa đêm, ví dụ 22:00–08:00). Để trống tất cả điều kiện nếu muốn áp dụng cho mọi ticket.
- **Assign to**: **One person**, **Take turns within a group** hoặc **Whoever has the fewest open tickets (pending and paused)**.

Hệ thống kiểm tra lần lượt các quy tắc đang bật theo thứ tự, và quy tắc đầu tiên khớp sẽ quyết định người nhận ticket. Người được quy tắc chọn phải là đồng nghiệp đang hoạt động; bất kỳ ai không phù hợp sẽ được bỏ qua, và nếu không có ai phù hợp thì ticket sẽ không được phân công. Kéo thả các quy tắc để thay đổi thứ tự ưu tiên.

Công tắc **Auto-assignment** trên trang cho phép tắt toàn bộ tính năng tự động phân công; các ticket đã được phân công trước đó sẽ không bị ảnh hưởng.

<span id="acknowledgements"></span>
## Xác nhận tiếp nhận

Ngay khi một ticket mới được tạo, khách hàng có thể nhận được tin nhắn xác nhận tự động báo rằng ticket đã được tiếp nhận kèm theo mã số ticket. Tính năng này được bật trong cài đặt của từng kênh:

| Kênh | Vị trí bật |
| --- | --- |
| Email | **Send an acknowledgement for new tickets** trong cài đặt hộp thư hỗ trợ |
| Biểu mẫu web | **Acknowledgement** trong cài đặt biểu mẫu web |
| Nền tảng chat | **Send the new ticket confirmation** trong cài đặt của từng nền tảng |

Nội dung xác nhận được thiết lập sẵn bằng 12 ngôn ngữ và sẽ gửi theo ngôn ngữ của khách hàng, với `{{number}}` được thay bằng mã số ticket. Bạn có thể chỉnh sửa nội dung ở bất kỳ ngôn ngữ nào; sau khi sửa xong một ngôn ngữ, nhấn **Translate to other languages** để Agent dịch sang 11 ngôn ngữ còn lại, sau đó kiểm tra và lưu lại (tính năng này yêu cầu Agent đang bật). Những ngôn ngữ bạn không chỉnh sửa sẽ được tự động cập nhật theo nội dung của phiên bản mới khi nâng cấp NocoSupport.

Để biết cách hệ thống xác định ngôn ngữ của khách hàng, xem [Dịch thuật](translation.md#the-language-of-acknowledgements).

## Tệp đính kèm

Cả khách hàng lẫn đội của bạn đều có thể tải lên tệp đính kèm trên ticket. Các quy tắc cho tệp đính kèm là cố định: mỗi tệp tối đa 20 MB, mỗi bản ghi chứa tối đa 10 tệp và không được phép tải lên các tệp thực thi như chương trình hoặc script. Các tệp đã tải lên nhưng không được gắn vào bất kỳ bản ghi nào sẽ tự động bị xóa sau 24 giờ.

Tab **Attachments** trong trang chi tiết công ty liệt kê toàn bộ tệp đính kèm có trong các ticket của công ty đó.

## Tìm các cài đặt khác ở đâu

Các cài đặt dưới đây yêu cầu quyền quản trị viên, trừ trường hợp trang được liên kết có quy định khác:

| Cài đặt | Mục đích |
| --- | --- |
| **AI** | Dịch vụ model, kỹ năng, mức sử dụng và đánh giá; xem [Trang Agent](agents.md) và [Đánh giá](evaluations.md) |
| **Users**, **Roles & permissions** | Tài khoản và quyền hạn của từng vai trò; xem [Vai trò và phân quyền](roles-and-permissions.md) |
| **Authentication** | Cách thức đăng nhập của người dùng |
| **API keys** | Key để gọi API của chính ứng dụng. Với hệ thống của khách hàng, hãy dùng [Truy cập API](api.md) |
| **Notifications** | Kênh thông báo, mẫu thông báo và nhật ký gửi; xem [Hộp thư đến](inbox.md#choose-the-channels-you-receive-on) |
| **Approvals** | Tạm dừng luồng phê duyệt và xử lý các yêu cầu bị kẹt; xem [Phê duyệt](approvals.md#pause-approvals-and-resolve-stuck-ones) |
| **Schedules** | Các tác vụ chạy định kỳ như nhắc nhở và đồng bộ tài liệu, cùng kết quả chạy |
| **File storage** | Nơi lưu trữ các tệp đã tải lên |
| **Database** | Duyệt các bảng dữ liệu ở chế độ chỉ đọc |
| **Appearance** | Tên ứng dụng, logo và biểu tượng tab trình duyệt, ngôn ngữ và giao diện mặc định, kiểu thanh bên và vị trí nút vào System settings |
| **Plugins** | Các plugin mà ứng dụng đang sử dụng |
