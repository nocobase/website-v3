---
title: "Ticket và trạng thái"
description: "Các chế độ xem, bộ lọc và sắp xếp ticket trong NocoSupport, năm trạng thái ticket cùng cách chuyển đổi giữa chúng, mức độ ưu tiên, kênh tiếp nhận và tự động phân công."
---

Ticket là trung tâm của NocoSupport: mọi câu hỏi khách hàng gửi đến từ bất kỳ kênh nào đều trở thành một ticket, và toàn bộ diễn biến tiếp theo — tin nhắn, ghi chú, tác vụ và phê duyệt — đều gắn chặt vào ticket đó. Để biết cách thao tác trên từng ticket, xem [Xử lý ticket](ticket-page.md).

![Danh sách ticket với một ticket đang mở ở bên phải, dòng thời gian hiển thị các thay đổi phân loại, ghi chú tìm hiểu và bản tóm tắt](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

## Các chế độ xem ticket

Nhóm **Support** trên thanh bên có hai danh sách ticket:

- **My tickets**: các ticket do bạn phụ trách hoặc tham gia xử lý. Cột **My role** hiển thị **Owner** hoặc **Participant**. Bạn có thể chuyển đổi giữa **Not done**, **Done** và **All**.
- **All tickets**: mở rộng ra **Unassigned** và **Awaiting reply**; **Breached** và **At risk** trong mục **SLA risk**; cùng **Open**, **Waiting on customer**, **Postponed**, **Resolved** và **Closed** trong mục **Status** (mặc định thu gọn). Bộ chuyển chế độ xem phía trên danh sách cũng cung cấp **Not done**, **My tickets** và **All tickets**.

Mục **Tags** ở cuối thanh bên liệt kê ticket theo từng thẻ và mặc định được thu gọn.

Bạn có thể tìm kiếm danh sách theo từ khóa và lọc theo **Status**, **Priority**, **Owner**, **Company**, **Service**, **Tags**, **Channel** và **Created**. Các tùy chọn sắp xếp gồm **Needs attention first**, **Recently updated**, **Newest first**, **Highest priority first** và **SLA due soonest**.

Mỗi dòng hiển thị mã ticket, tiêu đề, khách hàng, SLA và người phụ trách. Những ticket đang chờ đội bạn trả lời có nhãn **Awaiting reply**, và những ticket có tác vụ hoặc phê duyệt liên kết chưa hoàn tất cũng có dấu hiệu nhận biết. SLA chỉ hiển thị theo đơn vị thời gian lớn nhất, chẳng hạn "quá hạn 9 ngày".

> [!NOTE]
> Khi tìm theo mã số, ticket khớp chính xác mã đó luôn hiện lên đầu tiên. Bạn cũng có thể tìm nhanh ticket từ bất kỳ trang nào bằng phím tắt ⌘K (Ctrl+K trên Windows).

<span id="statuses"></span>
## Trạng thái

Mỗi ticket có năm trạng thái cố định:

| Trạng thái | Ý nghĩa | Trạng thái khách hàng thấy trên cổng khách hàng |
| --- | --- | --- |
| **Open** | Đang đến lượt đội hỗ trợ xử lý | In progress |
| **Waiting on customer** | Đang chờ khách hàng phản hồi hoặc bổ sung thông tin; ticket tự động quay về Open ngay khi khách hàng trả lời | Waiting for you |
| **Postponed** | Tạm hoãn xử lý; ticket tự động quay về Open khi đến mốc **Postpone until** | In progress |
| **Resolved** | Vấn đề đã được giải quyết; nếu khách hàng trả lời trong khoảng thời gian cho phép mở lại, ticket sẽ tự mở lại | Resolved |
| **Closed** | Ticket đã kết thúc và không thể mở lại | Closed |

Để tạm hoãn một ticket, hãy chọn thời điểm **Postpone until**. Bạn có thể thêm **Reason** để chỉ đội ngũ nội bộ nhìn thấy.

Trạng thái chủ yếu thay đổi qua các thao tác sau:

- Khi trả lời, chọn **Reply & Waiting on customer**, **Reply & resolve** hoặc **Reply & close** để vừa gửi phản hồi vừa đổi trạng thái trong một bước.
- Khi khách hàng phản hồi trong lúc ticket đang chờ họ, ticket tự động chuyển về Open.
- Khách hàng bấm **Mark as resolved** trên cổng khách hàng.
- Khi một ticket ở trạng thái Resolved nhận được phản hồi từ khách hàng trong thời gian cho phép mở lại, ticket sẽ tự động mở lại.
- Khi một ticket ở trạng thái chờ khách hàng quá lâu, hệ thống sẽ nhắc người phụ trách trước rồi tự động đóng ticket.

Thời gian cho phép mở lại cũng như số ngày trước khi nhắc nhở và tự động đóng được cấu hình tại [Quy tắc ticket](ticket-rules.md). Giá trị mặc định lần lượt là 7, 3 và 7 ngày.

<span id="priority"></span>
## Mức độ ưu tiên

Mức độ ưu tiên gồm **Urgent**, **High**, **Normal** hoặc **Low**, mặc định là Normal. Mức độ ưu tiên quyết định ticket sẽ áp dụng bộ mục tiêu SLA nào của dịch vụ; xem [Dịch vụ và SLA](services-and-sla.md).

Khi khách hàng gửi ticket trên cổng khách hàng (hoặc tạo qua API), họ có thể chọn mức **Impact**: **Only me**, **Some of my colleagues**, **Our business has stopped** hoặc **Not sure**. Hệ thống gán mức độ ưu tiên ban đầu dựa trên bảng ánh xạ trong **Priority by impact**. Mặc định, Only me và Not sure tương ứng Normal, Some of my colleagues tương ứng High, còn Our business has stopped tương ứng Urgent. Sau đó [Phân loại ticket](triage-and-grouping.md) có thể nâng mức độ ưu tiên lên cao hơn, nhưng không bao giờ hạ xuống thấp hơn mức tương ứng với tác động mà khách hàng đã chọn.

## Kênh tiếp nhận

Mỗi ticket đều lưu lại **Channel** nguồn: **Entered by staff**, **Customer portal**, **Email**, **Web form**, **Discord**, **Slack**, **Microsoft Teams**, **WhatsApp**, **Lark / Feishu**, **WeChat** hoặc **API**. Phản hồi sẽ đi ngược lại qua đúng kênh mà ticket đến; xem [Kênh tiếp nhận và liên kết nhóm](channels.md).

Chỉ những ticket do nhân viên tự nhập và chưa có yêu cầu phê duyệt nào mới có thể xóa, và mặc định chỉ quản lý (supervisor) có quyền xóa. Với các ticket khác khi không còn cần dùng, hãy chuyển sang trạng thái Closed.

## Người phụ trách và người tham gia

- **Owner** (Người phụ trách): người chịu trách nhiệm chính cho ticket. Khi ticket chưa có người phụ trách, bất kỳ nhân viên hỗ trợ nào cũng có thể bấm **Claim** để nhận. Quản lý có thể phân công ticket cho thành viên khác.
- **Participants** (Người tham gia): những người cùng phối hợp xử lý ticket. Khi bạn trả lời hoặc viết ghi chú trên ticket do người khác phụ trách, bạn sẽ tự động trở thành người tham gia; bạn cũng có thể thêm hoặc gỡ người tham gia thủ công. Nếu một người tham gia trở thành người phụ trách, họ sẽ được gỡ khỏi danh sách người tham gia.

Nhân viên hỗ trợ có thể thao tác trên mọi ticket, không giới hạn chỉ những ticket họ phụ trách.

## Tự động phân công

Ticket được tạo mà chưa có người phụ trách sẽ được phân công tự động theo **System settings › Assignment rules**: các quy tắc đang bật được kiểm tra lần lượt từ trên xuống, và quy tắc đầu tiên khớp điều kiện sẽ quyết định người nhận.

- **Điều kiện**: dịch vụ, thẻ, kênh tiếp nhận, mức độ ưu tiên và khung thời gian áp dụng quy tắc (các ngày trong tuần và giờ trong ngày, hỗ trợ khung giờ vắt qua nửa đêm).
- **Phương thức**: giao cho một người cố định, xoay vòng trong một nhóm hoặc giao cho người đang có ít ticket mở nhất.

Công tắc **Auto-assignment** trên trang cho phép tắt toàn bộ tính năng tự động phân công; mặc định tính năng này đang bật. Xem thêm tại [Cấu hình nghiệp vụ](settings.md#assignment-rules).
