---
title: "Rà soát phê duyệt (Approval review)"
description: "Agent Approval review đối chiếu yêu cầu phê duyệt với các tiêu chuẩn phê duyệt, rồi viết khuyến nghị cùng bản nháp nhận xét quyết định cho người phê duyệt."
---

Khi có người gửi yêu cầu phê duyệt, agent Approval review sẽ phân tích yêu cầu đó dựa trên tiêu chuẩn phê duyệt của bạn và viết khuyến nghị gửi tới người phê duyệt. Chỉ những người phê duyệt nhận yêu cầu mới nhìn thấy thẻ này: người gửi yêu cầu không thấy, và quản trị viên không phải người phê duyệt cũng không thấy. Thẻ cũng nằm chờ trong trang [To decide](inbox.md) của người phê duyệt.

![Một yêu cầu phê duyệt kèm thẻ Approval review dành cho người phê duyệt](https://static-docs.nocobase.com/v3/apps/crm/approval-detail.webp)

## Khi nào agent chạy

Agent chạy tự động ngay khi một yêu cầu phê duyệt được gửi đi (trình kích hoạt **An approval is submitted**). Để phân tích lại, nhấp **Run Approval review** trên trang yêu cầu. Về công tắc bật/tắt, xem [Quản lý các agent](agents.md#automatic-triggers).

## Thẻ khuyến nghị

| Phần | Nội dung |
| --- | --- |
| Khuyến nghị | **Approve**, **Approve on conditions**, **Reject** hoặc **Ask for more** |
| **Why** | Lập luận tóm gọn trong vài câu |
| **Asked vs standard** | So sánh nội dung yêu cầu với tiêu chuẩn hiện hành và tác động đến giá trị đơn hàng |
| **Conditions** | Các điều kiện cần đi kèm nếu phê duyệt |
| **Grounds** | Các dữ kiện làm căn cứ cho khuyến nghị |
| **Taken together** | Các yêu cầu phê duyệt khác của cùng cơ hội, được xem xét tổng thể |
| **Earlier requests** | Những yêu cầu tương tự đã được quyết định trước đây |
| **Risks** và **To add** | Những rủi ro tiềm ẩn và thông tin còn thiếu trong yêu cầu |
| **Decision comment** | Bản nháp nhận xét cho quyết định của bạn |

Các nút **Approve as advised** và **Reject as advised** sẽ thực hiện quyết định kèm theo bản nháp nhận xét sẵn có. Bạn cũng có thể tự ra quyết định trực tiếp trên trang yêu cầu. Về các nút **Ignore**, **Adjust** và **Discuss**, xem [Xử lý đề xuất](agents.md#handle-suggestions).

Nếu yêu cầu đã được quyết định ở nơi khác hoặc bị thu hồi, khuyến nghị sẽ được đánh dấu là không còn áp dụng. Về cách gửi và quyết định yêu cầu, xem [Phê duyệt](approvals.md).

<span id="approval-standards"></span>
## Tiêu chuẩn phê duyệt

Các tiêu chuẩn phê duyệt được quy định trong hai [skill](agents.md#skills) là `approval-review` và `opportunity-follow-up`. Opportunity follow-up dựa vào chúng để xác định điều khoản nào cần xin phê duyệt. Các skill tích hợp sẵn chứa bộ tiêu chuẩn mẫu dưới đây; hãy chỉnh sửa lại cho đúng quy định của công ty bạn:

| Điều khoản | Trong tiêu chuẩn | Cần phê duyệt |
| --- | --- | --- |
| Chiết khấu | Tối đa 10% | Trên 10% |
| Điều khoản thanh toán | Thanh toán toàn bộ trong vòng 30 ngày | Mọi trường hợp khác |
| Điều khoản hợp đồng | Hợp đồng tiêu chuẩn | Điều khoản phi tiêu chuẩn |
| Cam kết bàn giao | Không có | Có ngày go-live cam kết hoặc tính năng tùy chỉnh |

Khi điều chỉnh các tiêu chuẩn này, hãy cập nhật đồng nhất ở cả hai skill.
