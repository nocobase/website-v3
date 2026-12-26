---
title: "Phân loại và ticket tương tự"
description: "Tính năng phân loại ticket của NocoSupport tự động gắn thẻ và đặt mức độ ưu tiên cho ticket mới; tính năng tìm vấn đề giống nhau gom nhóm các ticket báo cáo cùng một lỗi để nhân viên xác nhận hoặc điều chỉnh."
---

Khi có ticket mới, Agent sẽ lần lượt thực hiện ba bước: **Ticket triage** (phân loại ticket), **Find the same problem** (tìm vấn đề giống nhau) và [điều tra ticket](investigation.md). Hai bước đầu giúp ticket có ngay thẻ, mức độ ưu tiên và danh sách ticket tương tự ngay khi vừa tiếp nhận, để nhân viên hỗ trợ không phải phân loại lại từ đầu khi mở ticket.

<span id="ticket-triage"></span>
## Phân loại ticket

Tính năng phân loại ticket đọc tiêu đề và nội dung ticket, chọn các thẻ phù hợp từ danh sách thẻ có sẵn trong **System settings › Tags**, đồng thời thiết lập mức độ ưu tiên. Mức độ ưu tiên này cũng tự động áp dụng các mục tiêu SLA tương ứng.

- Kết quả phân loại có hiệu lực ngay lập tức. Trên dòng thời gian sẽ xuất hiện một mục bắt đầu bằng "Ticket triage" kèm lý do.
- Bước phân loại không ghi đè các thẻ hoặc mức độ ưu tiên mà nhân viên hỗ trợ đã tự chỉnh tay, và một giá trị đã bị ai đó thay đổi sẽ không bị đề xuất lại trên ticket đó nữa.
- Với ticket mà khách hàng đã chọn mức độ ảnh hưởng, bước phân loại chỉ nâng mức độ ưu tiên lên chứ không bao giờ hạ xuống.
- Khi khách hàng gửi thêm tin nhắn mới, bước phân loại sẽ rà soát lại những phần chưa có ai xác nhận, có tính đến thông tin mới bổ sung.

Tính năng phân loại chỉ sử dụng các thẻ đã tồn tại, không bao giờ tự tạo thẻ mới. Để phân loại chính xác hơn, hãy thiết lập bộ thẻ rõ ràng và mô tả sản phẩm cùng các phiên bản trong phần thông tin nền trên [trang Agent](agents.md#basics).

<span id="find-the-same-problem"></span>
## Tìm vấn đề giống nhau

Sau bước phân loại, Agent rà soát các ticket trong 30 ngày gần nhất để tìm những ticket khác đang báo cáo cùng một vấn đề:

- **Các trường hợp chắc chắn trùng khớp** sẽ được gom nhóm trực tiếp. Mỗi ticket trong nhóm sẽ xuất hiện trong mục **Similar tickets** ở khung bên phải của các ticket còn lại, dưới nhãn **The tickets that report it**.
- **Các trường hợp chưa chắc chắn** được liệt kê dưới mục **Possibly related** để nhân viên xác nhận.

Mỗi nhóm đều có một đoạn mô tả về triệu chứng chung của các ticket trong nhóm; khi danh sách ticket trong nhóm thay đổi, mô tả này được viết lại tự động.

Trong mục ticket tương tự của một ticket, nhân viên hỗ trợ có thể:

- đánh dấu một ticket là **Not the same problem**, hoặc tách ticket hiện tại ra khỏi nhóm;
- với các ticket có thể liên quan, xác nhận **Same problem** hoặc **Not the same problem**;
- nhấp **Look again** để tìm kiếm lại.

Hệ thống ghi nhớ mọi quyết định của người dùng: một ticket đã bị đánh dấu không phải cùng vấn đề sẽ không bao giờ bị đưa lại vào nhóm đó nữa.

Bất kỳ ai có quyền xem các ticket trong nhóm đều thấy được nhóm đó; mỗi người chỉ nhìn thấy những ticket nằm trong phạm vi quyền xem của mình. Mục vấn đề nổi bật trong [Insights](insights.md#top-issues) cũng được thống kê theo các nhóm này.

![Mục Similar tickets ở khung bên phải của ticket, liệt kê một ticket có thể liên quan kèm lý do](https://static-docs.nocobase.com/v3/apps/support/similar.webp)

## Mức độ chấp nhận

Trên trang Agent, các thẻ của tính năng phân loại ticket và tìm vấn đề giống nhau đều hiển thị tỷ lệ chấp nhận: phân loại đã thực hiện bao nhiêu thay đổi và bao nhiêu trong số đó bị sửa lại; hệ thống đã gom nhóm bao nhiêu lần và bao nhiêu bị đánh dấu không phải cùng vấn đề. Khi các chỉ số này thấp, hãy kiểm tra lại hệ thống thẻ và thông tin nền, hoặc kiểm thử hiệu quả trên các trường hợp thực tế tại [Evaluations](evaluations.md).
