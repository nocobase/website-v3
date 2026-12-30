---
title: "Trợ lý ticket"
description: "Đặt câu hỏi cho trợ lý ticket ngay trên ticket NocoSupport: trợ lý tìm kiếm trong kho tri thức, các ticket khác của cùng công ty và GitHub, viết ghi chú nội bộ và gắn thẻ thay bạn, đồng thời soạn sẵn tác vụ hoặc issue."
---

**Ticket assistant** là cuộc trò chuyện giữa bạn và Agent ngay trên một ticket. Nhấp **Ticket assistant** cạnh khung trả lời và nhập câu hỏi, ví dụ:

- Công ty này từng gặp sự cố tương tự trước đây chưa?
- Tổng hợp những gì chúng ta đã tìm hiểu được cho đến lúc này thành một ghi chú nội bộ.
- Giúp tôi soạn một issue trên GitHub mô tả lỗi này.

![Trợ lý ticket đang mở trên một ticket cùng các câu hỏi gợi ý](https://static-docs.nocobase.com/v3/apps/support/ticket-assistant.webp)

## Những việc trợ lý có thể làm

| Khả năng | Mô tả |
| --- | --- |
| Xem ticket hiện tại | Đọc nội dung, dòng thời gian và bản tóm tắt của ticket |
| Xem các ticket của công ty | Tìm các ticket trước đây của cùng công ty đó |
| Tìm kiếm trong kho tri thức | Tìm kiếm và đọc các bài viết trong kho tri thức |
| Đọc GitHub | Trong các [kho mã nguồn mà agent được phép đọc](investigation.md#github): tìm kiếm và đọc issue, xem các bản phát hành kể từ một phiên bản nhất định, cũng như tìm kiếm và đọc mã nguồn |
| Viết ghi chú nội bộ, gắn thẻ | Viết ghi chú nội bộ với tư cách bạn, hoặc gắn thẻ cho ticket |
| Soạn tác vụ hoặc issue | Soạn bản nháp tác vụ, hoặc soạn issue trên nền tảng đã kết nối |

Bên dưới mỗi câu trả lời, trợ lý liệt kê những thao tác vừa thực hiện, ví dụ "Đã xem các ticket của công ty này" hoặc "Đã viết một ghi chú nội bộ". Mọi thay đổi do trợ lý ticket thực hiện đều được đánh dấu "(by the ticket assistant)" trên dòng thời gian.

Trợ lý ticket không bao giờ trả lời khách hàng, và không bao giờ thay đổi trạng thái hay người phụ trách của ticket.

## Soạn tác vụ hoặc issue

Tác vụ hoặc issue do trợ lý ticket soạn sẽ không được tạo tự động: trong câu trả lời sẽ có nút **Open New task** (hoặc nút tạo issue mới của nền tảng tương ứng). Khi bạn nhấp vào, bản nháp sẽ được điền sẵn vào hộp thoại tạo mới để bạn kiểm tra và chỉnh sửa trước khi xác nhận tạo. Bản nháp không bao giờ tiết lộ danh tính khách hàng; chỉ tiêu đề và mô tả bạn xác nhận mới được gửi đi; xem [Nội dung được gửi ra ngoài](tasks-and-approvals.md#what-is-sent-out).

Chỉ những người có quyền xử lý ticket và có quyền tạo tác vụ mới sử dụng được tính năng này.

## Cuộc trò chuyện

Mỗi người có thể có nhiều cuộc trò chuyện trên từng ticket: nhấp **New conversation** để bắt đầu cuộc trò chuyện mới và xem lại các cuộc trò chuyện trước trong **All conversations**. Chỉ bạn mới xem được các cuộc trò chuyện của mình. Trong lúc trợ lý đang trả lời, bạn có thể nhấp **Stop** để dừng.

Nhập `/` trong ô đặt câu hỏi để chọn một kỹ năng, ví dụ `/ticket-investigation` để tìm hiểu lại, `/ticket-brief` để tóm tắt tình hình hiện tại hoặc `/reply-draft` để soạn bản nháp phản hồi.

Trợ lý ticket có công tắc bật/tắt riêng trên [trang Agent](agents.md#capabilities); khi tắt đi, lối vào tính năng này sẽ không còn hiển thị trên các ticket.
