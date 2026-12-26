---
title: "NocoSupport là gì?"
description: "NocoSupport là hệ thống ticket hỗ trợ khách hàng mã nguồn mở xây dựng trên NocoBase 3 dành cho doanh nghiệp B2B. Ticket đến từ email, cổng khách hàng, biểu mẫu web, API và các ứng dụng chat mà khách hàng đang sử dụng. Agent phân loại, tìm hiểu và soạn phản hồi, còn đội ngũ của bạn quyết định nội dung gửi đi."
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span>Hệ thống ticket hỗ trợ</span><span><b>cho cả con người và agent</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport là **hệ thống ticket hỗ trợ khách hàng mã nguồn mở** xây dựng trên NocoBase 3, dành cho các doanh nghiệp phục vụ khách hàng B2B. Ticket được tiếp nhận từ email, cổng khách hàng, biểu mẫu web, hệ thống riêng của khách hàng và những ứng dụng chat mà khách hàng của bạn đang dùng sẵn. Thời hạn xử lý của mỗi ticket tuân theo gói dịch vụ mà khách hàng đã mua, và phản hồi sẽ được gửi ngược lại qua đúng kênh mà ticket xuất phát.

## Cách Agent và con người phối hợp công việc

| Agent | Đội ngũ của bạn |
| --- | --- |
| Tự động gắn thẻ, đặt mức độ ưu tiên khi có ticket mới và tìm các ticket trong 30 ngày gần nhất báo cáo cùng một vấn đề | Điều chỉnh lại khi cần hoặc đánh dấu một ticket không thuộc cùng vấn đề đó |
| Tra cứu các ticket gần đây của cùng công ty, các ticket tương tự, kho tri thức, các tác vụ liên kết và những kho lưu trữ GitHub mà bạn cấp quyền, sau đó viết ghi chú tìm hiểu kèm trích dẫn nguồn | Đọc kết quả tìm hiểu và quyết định hướng xử lý |
| Tóm tắt ngắn gọn trong hai câu về yêu cầu của khách hàng, ticket đang chờ ai và việc cần làm tiếp theo | Thực hiện bước tiếp theo |
| Soạn bản nháp phản hồi dựa trên kho tri thức, ghi chú nội bộ và kết quả tìm hiểu, đồng thời nêu rõ nguồn đã dùng | Gửi nguyên bản, chỉnh sửa rồi gửi hoặc từ chối |
| Tự trả lời những câu hỏi mà kho tri thức đã có lời giải và chuyển phần còn lại cho đội của bạn | Chạy thử nghiệm trước, rồi bật chế độ gửi trực tiếp khi chất lượng đạt chuẩn |
| Dịch tin nhắn của khách hàng sang ngôn ngữ của bạn và dịch phản hồi của bạn sang ngôn ngữ của khách hàng | Kiểm tra bản dịch trước khi gửi |
| Tổng hợp hằng tuần các chủ đề khách hàng thường hỏi và ghi nhận những câu hỏi chưa thể trả lời | Bổ sung vào kho tri thức |

Agent chỉ đọc những gì bạn cho phép. Mọi nội dung viết cho khách hàng sẽ không được gửi đi cho đến khi có người bấm gửi, ngoại trừ phản hồi tự động sau khi đã đạt tiêu chuẩn và được bạn bật lên.

## NocoSupport bao gồm những gì

- **Ticket**: [ticket và trạng thái](tickets.md), [xử lý ticket](ticket-page.md), [SLA](services-and-sla.md) áp dụng theo từng dịch vụ và cơ chế tự động phân công.
- **Khách hàng**: [công ty và người liên hệ](customers.md), các dịch vụ họ đã mua và [cổng khách hàng](customer-portal.md) nơi khách hàng gửi và theo dõi ticket.
- **Cộng tác**: [tác vụ](tasks-and-approvals.md), [phê duyệt](approvals.md), [theo dõi issue trên GitHub, Linear, Jira và NocoBase Studio](tasks-and-approvals.md#follow-external-issues) cùng **Inbox** ([xem chi tiết](inbox.md)).
- **Tri thức**: [kho tri thức](knowledge.md), [khoảng trống tri thức](knowledge-gaps.md) và [Insights](insights.md).
- **AI và Agent**: [trang Agent](agents.md) với các năng lực [phân loại và ticket tương tự](triage-and-grouping.md), [tìm hiểu ticket](investigation.md), [tóm tắt và soạn phản hồi](summary-and-drafts.md), [phản hồi tự động](auto-reply.md), [trợ lý ticket](ticket-assistant.md), [dịch thuật](translation.md) và [đánh giá](evaluations.md).
- **Kênh tiếp nhận**: [email](mail.md), [biểu mẫu web](web-form.md), [Slack, Discord, Teams, Lark / Feishu, WhatsApp và WeChat customer service](chat-platforms.md), [truy cập API](api.md) cùng [Ticket push](ticket-push.md) giúp đẩy ticket mới và ticket quá hạn vào nhóm chat của đội ngũ. Để xem tổng quan, hãy tham khảo [Kênh tiếp nhận và liên kết nhóm](channels.md).
- **Quản trị**: [vai trò và phân quyền](roles-and-permissions.md), [cấu hình nghiệp vụ](settings.md), [quy tắc ticket](ticket-rules.md) và [dữ liệu mẫu](demo-data.md).

Tại bất kỳ trang nào, nhấn ⌘K (Ctrl+K trên Windows) để tìm nhanh ticket, tác vụ, yêu cầu phê duyệt, công ty và người liên hệ theo mã số, tiêu đề hoặc tên.

NocoSupport chạy trên máy chủ của riêng bạn, sử dụng các model AI do bạn lựa chọn và có giao diện hỗ trợ 12 ngôn ngữ. Vì là một ứng dụng NocoBase, bạn có thể tùy biến trực tiếp trong [Studio](../../studio/index.md) hoặc bằng coding agent giống như bất kỳ ứng dụng NocoBase nào khác. Xem thêm tại [Tổng quan phát triển](development.md).

## Dùng thử trực tuyến

Bản [dùng thử trực tuyến](https://solutions.nocobase.com/support/) chạy NocoSupport kèm dữ liệu mẫu. Hệ thống sẽ tự động đăng nhập khi bạn mở trang; dữ liệu chỉ để xem và được đặt lại mỗi ngày.

Để tự triển khai NocoSupport, hãy xem hướng dẫn [Bắt đầu](get-started.md).
