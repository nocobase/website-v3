---
title: "Kênh liên hệ và liên kết nhóm"
description: "Tổng quan về các kênh tiếp nhận ticket của NocoSupport: các nhóm trên trang Connections, cách từng kênh tạo thành ticket và gửi phản hồi ngược lại, cùng cách liên kết nhóm và cuộc trò chuyện chat với công ty khách hàng."
---

Khách hàng có thể liên hệ với bạn qua các kênh dưới đây. Mọi tin nhắn đều đi vào dòng thời gian của ticket, và câu trả lời sẽ được gửi ngược lại đúng theo kênh khách hàng đã nhắn:

| Kênh | Cách khách hàng gửi yêu cầu | Chi tiết |
| --- | --- | --- |
| Cổng khách hàng | Đăng nhập vào cổng để gửi yêu cầu và trả lời | [Cổng khách hàng](customer-portal.md) |
| Email | Gửi email tới hộp thư hỗ trợ của bạn | [Email](mail.md) |
| Biểu mẫu web | Điền và gửi trên trang biểu mẫu công khai | [Biểu mẫu web](web-form.md) |
| Slack, Discord, Microsoft Teams | @nhắc bot trong kênh được chia sẻ với bạn | [Nền tảng chat](chat-platforms.md) |
| Lark / Feishu | Tạo chủ đề mới trong nhóm chủ đề, hoặc @nhắc bot trong nhóm chat | [Nền tảng chat](chat-platforms.md#lark--feishu) |
| WhatsApp | Gửi tin nhắn tới số điện thoại của bạn | [Nền tảng chat](chat-platforms.md#whatsapp) |
| WeChat customer service | Gửi tin nhắn qua WeChat customer service của WeCom | [Nền tảng chat](chat-platforms.md#wechat-customer-service) |
| API | Hệ thống riêng của khách hàng gọi trực tiếp API | [Truy cập API](api.md) |

Nhân viên hỗ trợ cũng có thể tự nhập ticket thủ công, ví dụ để ghi nhận một cuộc gọi điện thoại.

## Trang Connections

Mọi kênh đều được thiết lập trong **System settings › Connections**. Trang này được chia thành các nhóm theo mục đích sử dụng:

| Nhóm | Nội dung bao gồm |
| --- | --- |
| **Ticket channels** | Các kênh khách hàng gửi ticket: cổng khách hàng, email, biểu mẫu web, từng nền tảng chat và truy cập API |
| **Ticket push** | Các bot đẩy ticket mới và ticket quá hạn vào nhóm nội bộ của đội bạn; xem [Ticket push](ticket-push.md) |
| **Tasks** | GitHub, Linear, Jira và NocoBase Studio, dùng để tạo hoặc theo dõi issue bên ngoài; xem [Theo dõi issue bên ngoài](tasks-and-approvals.md#follow-external-issues) |
| **Agent reading** | Các nguồn tài liệu Agent chỉ được phép đọc, chẳng hạn kho mã nguồn GitHub |

Nhấp vào một thẻ để mở trang chi tiết của kết nối đó: trạng thái và công tắc bật/tắt nằm ở trên cùng, bên dưới là các thẻ cho chính kết nối, từng tính năng đi kèm (như cuộc trò chuyện và thông báo) và lịch sử chạy. Việc thiết lập kết nối yêu cầu quyền quản lý.

![Trang Connections liệt kê cổng khách hàng, email, biểu mẫu web, các nền tảng chat và truy cập API](https://static-docs.nocobase.com/v3/apps/support/connections.webp)

## Mục Channels trên thanh điều hướng

Mục **Support › Channels** trên thanh điều hướng là nơi xử lý công việc hằng ngày của các kênh:

- **Mail**: các email hệ thống chưa xác định được người gửi sẽ chờ nhân viên hỗ trợ xử lý; xem [Email](mail.md#waiting-mail).
- **Web form**: các yêu cầu gửi từ biểu mẫu web chờ nhân viên hỗ trợ xác nhận; xem [Biểu mẫu web](web-form.md).
- **Discord**, **Slack**, **Teams**, **WhatsApp**, **Feishu / Lark**, **WeChat**: danh sách nhóm và cuộc trò chuyện của từng nền tảng, cùng các nhóm đang chờ liên kết. Một nền tảng chỉ hiển thị sau khi đã được kết nối hoặc đã có sẵn nhóm.

Mail và Web form cũng chỉ hiển thị khi đang được sử dụng.

<span id="bind-groups-and-chats"></span>
## Liên kết nhóm và cuộc trò chuyện

Một nhóm hoặc cuộc trò chuyện trên nền tảng chat phải được **liên kết** với một công ty thì tin nhắn trong đó mới trở thành ticket của công ty ấy. Khi bot được thêm vào một nhóm mới, hoặc một khách hàng mới nhắn tin lần đầu, mục đó sẽ xuất hiện trong danh sách của nền tảng tương ứng trên thanh điều hướng với trạng thái **Not bound**, và những người có quyền sẽ nhận thông báo (**Group waits to be bound**).

Chọn nhóm trong danh sách và nhấp **Bind**:

1. Chọn công ty tương ứng.
2. Tùy chọn: chọn một **Default contact**.
3. Sau khi lưu, các tin nhắn nhận được trong thời gian nhóm chờ liên kết sẽ được chuyển thành ticket, và các tin nhắn về sau sẽ được xử lý bình thường.

Khi một người nhắn tin trong nhóm lần đầu tiên, hệ thống tìm kiếm liên hệ có cùng tên thuộc công ty đó và tự tạo liên hệ mới nếu chưa có. Bạn có thể thay đổi các liên kết ghép nối này trong mục **Channels** ở chi tiết liên hệ; xem [Công ty và liên hệ](customers.md#contacts).

Các nhóm trong danh sách mang trạng thái **Not bound**, **External** (đã liên kết với một công ty khách hàng) hoặc **Internal** (nhóm nội bộ của đội bạn). Bạn có thể chọn **Change binding**, **Unbind** hoặc **Remove** đối với nhóm không còn sử dụng.

Liên kết nhóm là công việc hằng ngày, vì vậy quyền này có thể được cấp riêng cho nhân viên hỗ trợ mà không cần cấp quyền thiết lập kết nối; xem [Vai trò và phân quyền](roles-and-permissions.md).

## Nơi gửi phản hồi

Phản hồi luôn đi ngược lại đúng kênh mà ticket đã gửi đến: phản hồi email quay lại đúng chuỗi email gốc, phản hồi chat gửi về đúng nhóm hoặc cuộc trò chuyện ban đầu, còn với ticket từ cổng khách hàng và API thì phản hồi hiển thị trên cổng và qua API. Với ticket đã gộp, bạn có thể chọn gửi phản hồi qua kênh của ticket nào; xem [Gộp ticket](ticket-page.md#merge-tickets).

Khi phản hồi không thể chuyển đi — ví dụ đã quá khung thời gian phản hồi của nền tảng, nhóm chat đã bị xóa hoặc hộp thư bị vô hiệu hóa — khung trả lời sẽ giải thích nguyên nhân và người gửi phản hồi sẽ nhận thông báo (**Reply not delivered**).

## Thư xác nhận

Mỗi ticket mới có thể nhận thư xác nhận tự động thông báo cho khách hàng rằng yêu cầu đã được tiếp nhận kèm mã số ticket. Với email, bạn bật tính năng này trong phần cài đặt của hộp thư hỗ trợ; với biểu mẫu web và từng nền tảng chat, bạn bật trong phần cài đặt riêng của từng kênh; xem [Thư xác nhận](settings.md#acknowledgements).
