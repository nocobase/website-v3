---
title: "Theo dõi cơ hội (Opportunity follow-up)"
description: "Agent Opportunity follow-up đánh giá cơ hội và đề xuất bước tiếp theo, đồng thời kiểm tra các điều khoản và đề xuất những phê duyệt cần gửi."
---

Agent Opportunity follow-up đọc toàn bộ thông tin trên một cơ hội: các trường dữ liệu, công ty, liên hệ, tác vụ, bình luận, phê duyệt, email và tin nhắn WhatsApp, sau đó đề xuất bước tiếp theo. Agent cũng đọc các [tín hiệu công ty](company-signals.md) của công ty đó trong 30 ngày gần nhất. Agent không bao giờ tự ý thay đổi dữ liệu. Đề xuất xuất hiện dưới dạng một thẻ trên dòng thời gian của cơ hội và nằm chờ trong trang [To decide](inbox.md) của người phụ trách.

![Thẻ Opportunity follow-up kèm khuyến nghị, các điều khoản và bước tiếp theo](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Khi nào agent chạy

| Trình kích hoạt | Mô tả |
| --- | --- |
| **An opportunity is opened** | Một cơ hội được tạo mới trực tiếp hoặc chuyển đổi từ khách hàng tiềm năng |
| **The daily check** | Cơ hội bị chững lại, cơ hội sắp đến hoặc đã quá ngày chốt dự kiến, cơ hội tạm dừng đến lịch tiếp tục và cơ hội có công ty xuất hiện tin tức mới |
| **A task is completed** | Một tác vụ thuộc cơ hội được đánh dấu hoàn thành |
| **Its approvals are decided** | Toàn bộ yêu cầu phê duyệt gửi cùng nhau đã có quyết định |
| **The customer writes** | Email của khách hàng được đồng bộ lên dòng thời gian của cơ hội, hoặc sau 30 phút kể từ tin nhắn WhatsApp gần nhất của khách hàng |

Mốc số ngày được lấy từ [Giới hạn thời gian](settings.md#time-limits). Các cơ hội đã chốt thắng hoặc thất bại sẽ không được theo dõi nữa. Để chủ động kích hoạt theo dõi, nhấp **Run Opportunity follow-up** ở đầu trang cơ hội. Về công tắc bật/tắt và quy tắc kiểm tra hằng ngày, xem [Quản lý các agent](agents.md#automatic-triggers).

<span id="opportunity-card"></span>
## Thẻ cơ hội

| Phần | Nội dung |
| --- | --- |
| Khuyến nghị | **Advance** sang giai đoạn tiếp theo, **Keep at it**, **Pause** (kèm tác vụ hẹn tiếp tục) hoặc **Mark lost** (kèm lý do thất bại) |
| Mức độ tự tin | **Likely**, **Possible** hoặc **Unlikely** |
| **Risks** | Những rủi ro có thể khiến cơ hội thất bại |
| **Terms** | Từng điều kiện khách hàng yêu cầu, được gắn nhãn **Within the standard**, **Approved**, **Awaiting approval**, **Rejected** hoặc **Needs approval** |
| **Approvals to request** | Các điều khoản vượt ngoài [tiêu chuẩn phê duyệt](approval-review.md#approval-standards); khi chấp nhận, yêu cầu sẽ được gửi tới quản lý bán hàng |
| **Contacts and roles** | Những người phía khách hàng và vai trò của họ trong quá trình ra quyết định |
| **Suggested changes** | Giá trị hợp đồng, đơn vị tiền tệ, ngày chốt dự kiến và các trường khác |
| **Next step** | Một tác vụ hoặc email, tương tự như trên [thẻ khách hàng tiềm năng](lead-follow-up.md#lead-card) |

Nếu hồ sơ công ty của cơ hội chưa đầy đủ (thiếu website, ngành nghề, quy mô, địa điểm hoặc phần giới thiệu) và chưa được tra cứu trong 90 ngày gần nhất, agent Opportunity follow-up sẽ dùng model của mình để tra cứu công ty trên web trước khi theo dõi. Thẻ sẽ hiển thị mục **Looked the company up on the web**, và bạn có thể đánh dấu chọn những thông tin tìm được để điền vào trang công ty. Về các model hỗ trợ tìm kiếm, xem [Tìm kiếm trên web](agents.md#web-search).

Khi vẫn còn bất kỳ điều khoản nào cần phê duyệt hoặc đang chờ phê duyệt, agent sẽ không đề xuất chuyển cơ hội sang giai đoạn Contract hoặc Won.

Về cách xử lý thẻ đề xuất nói chung, xem [Xử lý đề xuất](agents.md#handle-suggestions). Nút **Accept and submit** sẽ gửi đi các yêu cầu phê duyệt được liệt kê. Đừng cam kết các điều khoản này với khách hàng trước khi chúng được phê duyệt.

## Điều chỉnh cách theo dõi

- Thay đổi thời hạn xác định cơ hội bị chững lại và thời điểm rà soát ngày chốt dự kiến trong [Giới hạn thời gian](settings.md#time-limits).
- Mô tả sản phẩm bạn bán, mức giá và trường hợp cần xin phê duyệt trong [Business guidance](agents.md#business-guidance).
- Phương pháp thực hiện nằm trong skill `opportunity-follow-up`, bao gồm các giai đoạn bán hàng và bằng chứng cần có ở từng giai đoạn; xem [Skills](agents.md#skills).
