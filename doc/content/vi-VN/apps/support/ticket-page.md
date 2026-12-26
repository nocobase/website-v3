---
title: "Xử lý ticket"
description: "Trên trang chi tiết ticket của NocoSupport, theo dõi dòng thời gian, trả lời khách hàng, viết ghi chú nội bộ, xem tóm tắt, ticket tương tự và gộp ticket."
---

Khi mở một ticket, danh sách ticket nằm ở bên trái, dòng thời gian và khung soạn phản hồi nằm ở giữa, còn thuộc tính và các mục liên quan của ticket nằm ở bên phải. Trên cửa sổ hẹp, khung bên phải sẽ tự thu gọn; bấm **Details** trên thanh trên cùng để mở lại.

![Một ticket với dòng thời gian và bản tóm tắt ở giữa, cùng thuộc tính, thông tin khách hàng, ticket tương tự và SLA ở bên phải](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

## Dòng thời gian

Dòng thời gian liệt kê mọi diễn biến trên ticket theo đúng thứ tự: tin nhắn của khách hàng, phản hồi của đội bạn, ghi chú nội bộ và nhật ký hoạt động (như đổi trạng thái, đổi người phụ trách hay liên kết tác vụ). Chọn **Only messages with the customer** để chỉ hiển thị trao đổi giữa khách hàng và đội hỗ trợ. Bạn có thể sao chép liên kết đến bất kỳ tin nhắn nào và gửi cho đồng nghiệp để đưa họ tới đúng vị trí đó.

Chỉ đội ngũ của bạn mới thấy ghi chú nội bộ. Chỉ tác giả mới có thể chỉnh sửa hoặc xóa ghi chú, và ghi chú đã xóa vẫn để lại một dòng dấu vết trên dòng thời gian.

Khi khách hàng viết bằng ngôn ngữ khác, bấm biểu tượng dịch cạnh tin nhắn để dịch sang ngôn ngữ của bạn. Nội dung gốc vẫn được giữ nguyên; xem [Dịch thuật](translation.md).

## Tóm tắt

Khi [tóm tắt ticket](summary-and-drafts.md#ticket-summary) đang bật, bản tóm tắt xuất hiện ở cuối dòng thời gian, ngay phía trên khung trả lời: nêu rõ khách hàng cần gì, ticket đang chờ ai và kết thúc bằng một câu bắt đầu bằng "Next:" chỉ rõ một việc cần làm tiếp theo. Bản tóm tắt tự động cập nhật khi dòng thời gian thay đổi, và bạn cũng có thể bấm **Regenerate summary** để tạo lại.

## Phản hồi và ghi chú

Khung soạn thảo có hai chế độ:

- **Reply**: gửi trực tiếp cho khách hàng. Nội dung đi ngược lại qua đúng kênh mà ticket xuất phát, chẳng hạn chuỗi email gốc hoặc nhóm chat tương ứng.
- **Internal note**: chỉ hiển thị cho đội ngũ nội bộ. Dùng để ghi lại kết quả kiểm tra hoặc nhờ đồng nghiệp hỗ trợ.

Nút gửi hỗ trợ chỉ **Reply**, hoặc chọn **Reply & Waiting on customer**, **Reply & resolve** hay **Reply & close** để vừa trả lời vừa đổi trạng thái chỉ trong một bước.

Bên cạnh khung soạn thảo có hai công cụ AI:

- **Draft a reply**: Agent soạn sẵn bản nháp dựa trên kho tri thức, ghi chú nội bộ và kết quả tìm hiểu. Bạn có thể chọn **Use and send** để gửi ngay, **Edit** để chỉnh sửa rồi gửi hoặc **Reject** để từ chối; xem [Soạn phản hồi](summary-and-drafts.md#draft-a-reply).
- **Ticket assistant**: hỏi đáp với Agent về ticket hiện tại, đồng thời nhờ Agent tra cứu thông tin, viết ghi chú hoặc soạn sẵn tác vụ; xem [Trợ lý ticket](ticket-assistant.md).

Khi khách hàng viết bằng ngôn ngữ khác, khung trả lời có thể dịch nội dung bạn soạn sang ngôn ngữ của khách hàng. Hãy kiểm tra lại bản dịch trước khi gửi.

Một số kênh có giới hạn về việc gửi tin. Ví dụ, sau cửa sổ 24 giờ WhatsApp chỉ cho phép gửi tin nhắn mẫu (template message), còn WeChat customer service không cho phép trả lời sau 48 giờ kể từ tin nhắn gần nhất của khách hàng. Khi không thể gửi phản hồi, khung trả lời sẽ giải thích lý do, và bạn có thể viết ghi chú nội bộ hoặc liên hệ khách hàng qua kênh khác; xem [Nền tảng chat](chat-platforms.md).

## Khung bên phải

| Mục | Nội dung hiển thị |
| --- | --- |
| Properties | Trạng thái, mức độ ưu tiên, thẻ, người phụ trách, người tham gia, dịch vụ, SLA và các ticket đã được gộp vào ticket này |
| Customer | Công ty, người liên hệ và dịch vụ mà ticket đang áp dụng. Bấm **Choose service** để chọn dịch vụ khác; ngay cả khi dịch vụ đã hết hạn, SLA vẫn tuân theo dịch vụ đó |
| Similar tickets | Các ticket trong mục **The tickets that report it** và **Possibly related** do tính năng [Tìm vấn đề tương tự](triage-and-grouping.md#find-the-same-problem) phát hiện |
| Tasks | Các tác vụ và issue bên ngoài được liên kết: tạo tác vụ mới, liên kết tác vụ có sẵn hoặc thêm mục trên GitHub, Linear, Jira hay NocoBase Studio qua **From an integration**; xem [Tác vụ và issue bên ngoài](tasks-and-approvals.md) |
| Approvals | Các yêu cầu phê duyệt gắn với ticket này. Bạn có thể tạo **New approval**, ví dụ để hoàn tiền hoặc gia hạn dịch vụ; xem [Phê duyệt](approvals.md) |

Phần SLA hiển thị thời gian còn lại hoặc đã quá hạn bao lâu, cũng như tình trạng đạt hay không đạt của từng mục tiêu phản hồi đầu tiên, phản hồi tiếp theo và giải quyết; xem [Dịch vụ và SLA](services-and-sla.md).

<span id="merge-tickets"></span>
## Gộp ticket

Khi cùng một khách hàng mở hai ticket cho cùng một vấn đề, bạn có thể gộp một ticket vào ticket còn lại: chọn **Merge ticket** trong menu thao tác của ticket, sau đó chọn ticket đích. Cả hai ticket phải thuộc cùng một công ty và cùng một người liên hệ.

Sau khi gộp:

- Ticket bị gộp sẽ tự động đóng và chuyển sang chế độ chỉ đọc; bạn chỉ có thể thêm ghi chú vào đó. Các tin nhắn trước đó vẫn được giữ nguyên trên ticket này.
- Email hoặc tin nhắn nhóm mà khách hàng gửi tiếp vào ticket cũ sẽ tự động chuyển sang ticket đích.
- Khi bạn trả lời trên ticket đích, mặc định phản hồi sẽ đi qua kênh gần nhất mà khách hàng vừa nhắn. Bạn có thể đổi kênh gửi ra tại mục **Send to**.
- Nếu khách hàng gửi tin nhắn vào ticket đã bị gộp từ cổng khách hàng hoặc qua API, hệ thống sẽ từ chối và thông báo cho họ biết ticket đã được gộp vào ticket nào.

Mặc định cả nhân viên hỗ trợ lẫn quản lý đều có quyền gộp ticket.

## Ticket tương tự

Tính năng [Tìm vấn đề tương tự](triage-and-grouping.md#find-the-same-problem) gom các ticket báo cáo cùng một lỗi thành nhóm, và mỗi ticket trong nhóm sẽ xuất hiện ở mục **Similar tickets** tại khung bên phải của các ticket còn lại. Chỉ cần tìm ra nguyên nhân một lần, bạn có thể phản hồi cho toàn bộ khách hàng bị ảnh hưởng.

Nếu một ticket bị gom nhầm nhóm, bạn có thể đánh dấu **Not the same problem** hoặc tách ticket này khỏi nhóm. Với các ticket ở mục **Possibly related**, bạn có thể xác nhận xem chúng có thuộc cùng một vấn đề hay không. Danh sách vấn đề nổi bật trong [Insights](insights.md) cũng được thống kê theo các nhóm này.
