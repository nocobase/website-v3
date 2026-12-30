---
title: "Theo dõi khách hàng tiềm năng (Lead follow-up)"
description: "Agent Lead follow-up đánh giá các khách hàng tiềm năng và đề xuất bước tiếp theo, đồng thời đề xuất phương án gộp các khách hàng tiềm năng trùng lặp."
---

Agent Lead follow-up đọc toàn bộ thông tin trên một khách hàng tiềm năng: các trường dữ liệu, tác vụ, bình luận, email, tin nhắn WhatsApp và bản ghi liên quan, sau đó đề xuất bước tiếp theo. Agent không bao giờ tự ý thay đổi dữ liệu. Đề xuất xuất hiện dưới dạng một thẻ trên dòng thời gian của khách hàng tiềm năng và nằm chờ trong trang [To decide](inbox.md) của người phụ trách.

![Thẻ Lead follow-up đang chờ quyết định trên dòng thời gian của một khách hàng tiềm năng](https://static-docs.nocobase.com/v3/apps/crm/lead-detail.webp)

## Khi nào agent chạy

| Trình kích hoạt | Mô tả |
| --- | --- |
| **A lead is created** | Được tạo qua biểu mẫu, nhập liệu bằng AI hoặc Sales Expert. Dữ liệu nhập hàng loạt và dữ liệu mẫu không kích hoạt. |
| **The daily check** | Khách hàng tiềm năng mới chưa được liên hệ đúng hạn, khách hàng tiềm năng bị chững lại, và khách hàng tiềm năng đang nuôi dưỡng đến kỳ rà soát |
| **A task is completed** | Một tác vụ thuộc khách hàng tiềm năng được đánh dấu hoàn thành |
| **The customer writes** | Email của khách hàng được đồng bộ lên dòng thời gian của khách hàng tiềm năng, hoặc sau 30 phút kể từ tin nhắn WhatsApp gần nhất của khách hàng |
| **The company changes** | Có người thay đổi tên công ty hoặc website của khách hàng tiềm năng |
| **Leads are merged** | Các khách hàng tiềm năng trùng lặp vừa được gộp |

Mốc số ngày được lấy từ [Giới hạn thời gian](settings.md#time-limits). Các khách hàng tiềm năng đang nằm trong [bể khách hàng tiềm năng](leads.md#the-lead-pool) sẽ chưa được theo dõi cho đến khi có người nhận phụ trách. Để chủ động kích hoạt theo dõi, nhấp **Run Lead follow-up** ở đầu trang khách hàng tiềm năng. Về công tắc bật/tắt và quy tắc kiểm tra hằng ngày, xem [Quản lý các agent](agents.md#automatic-triggers).

<span id="lead-card"></span>
## Thẻ khách hàng tiềm năng

| Phần | Nội dung |
| --- | --- |
| Đánh giá | **Follow up**, **Nurture**, **Convert** hoặc **Invalid** |
| **Grade** | Hạng A, B hoặc C. Hạng được giữ nguyên trừ khi có dữ kiện mới làm thay đổi. |
| **Why** và **Reasons** | Cơ sở đưa ra đánh giá |
| **Edition** | Phiên bản nên tư vấn, dựa trên [Business guidance](agents.md#business-guidance) của bạn |
| **Next step** | Một tác vụ hoặc email: việc cần làm, **To prepare**, **To ask**, kèm **Email draft** nếu bước tiếp theo là gửi email |
| **Since last time** | Những gì đã thay đổi kể từ lần theo dõi trước |
| Trình kích hoạt | Lý do lượt chạy này được kích hoạt, chẳng hạn chưa liên hệ trong 7 ngày |

Trước khi đề xuất hướng theo dõi, agent Lead follow-up có thể dùng model của mình để tra cứu công ty trên web: công ty đó là ai, gần đây có thay đổi gì và liệu họ đã dùng sản phẩm của bạn hay chưa. Agent không bao giờ tra cứu cá nhân. Về các model hỗ trợ tìm kiếm, xem [Tìm kiếm trên web](agents.md#web-search). Thẻ sẽ hiển thị mục **Looked the company up on the web**; bạn có thể mở rộng để xem kết quả và nguồn tham khảo. Trong **Found on the web** và **Suggested field updates**, hãy đánh dấu chọn các giá trị bạn muốn ghi vào bản ghi.

Về cách xử lý thẻ đề xuất nói chung, xem [Xử lý đề xuất](agents.md#handle-suggestions). Ngoài ra:

- Khi bước tiếp theo là gửi email, bạn có thể chỉnh sửa bản nháp rồi gửi trực tiếp từ hộp thư của mình, hoặc tự gửi bên ngoài. Không có email nào được gửi đi cho đến khi bạn nhấp **Send email**.
- Khi chấp nhận đề xuất chuyển đổi, hộp thoại chuyển đổi sẽ mở ra; xem [Khách hàng tiềm năng](leads.md#convert-a-lead).

## Gộp khách hàng tiềm năng trùng lặp

Khi bạn gộp các khách hàng tiềm năng trùng lặp, agent Lead follow-up sẽ đề xuất phương án gộp; xem [Khách hàng tiềm năng trùng lặp và gộp](leads.md#duplicate-leads-and-merging). Việc tạo khách hàng tiềm năng từ văn bản dán vào do agent [Form capture](form-capture.md#new-lead) đảm nhiệm.

## Điều chỉnh cách theo dõi

- Thay đổi thời hạn xác định khách hàng tiềm năng bị "chững lại" hoặc "đến hạn" trong [Giới hạn thời gian](settings.md#time-limits).
- Mô tả sản phẩm bạn bán và mức giá tương ứng trong [Business guidance](agents.md#business-guidance).
- Phương pháp thực hiện nằm trong skill `lead-follow-up`; xem [Skills](agents.md#skills).
