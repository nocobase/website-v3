---
title: "Khách hàng tiềm năng"
description: "Tạo và theo dõi khách hàng tiềm năng trong NocoCRM từ trạng thái New đến Working, Nurturing, Invalid hoặc Converted, chia sẻ qua kho khách hàng tiềm năng và hợp nhất bản ghi trùng lặp."
---

Khách hàng tiềm năng là một cơ hội bán hàng chưa được xác thực. Bạn sẽ theo dõi cho đến khi chuyển đổi thành công ty, liên hệ và cơ hội, hoặc xác định là không hợp lệ hay cần nuôi dưỡng thêm.

![Bảng quản lý khách hàng tiềm năng với các cột New, Working, Nurturing và Converted](https://static-docs.nocobase.com/v3/apps/crm/leads.webp)

## Tạo khách hàng tiềm năng

Khi tạo một khách hàng tiềm năng, bạn có thể dán email, đoạn chat hoặc ghi chú để AI tự điền biểu mẫu (xem [Form capture](form-capture.md#new-lead)), hoặc tự nhập thủ công. Hãy giữ nguyên lời nhắn gốc của khách hàng trong trường **Original message**, vì các bước theo dõi về sau đều dựa vào nội dung này.

Khách hàng tiềm năng cũng mang theo các [trường tùy chỉnh](custom-fields.md) mà quản trị viên đã thêm cho công ty và liên hệ. Để gán người khác làm người phụ trách, bạn cần có quyền **Assign records to others**; xem [Vai trò và phân quyền](roles-and-permissions.md).

## Theo dõi khách hàng tiềm năng

| Trạng thái | Ý nghĩa |
| --- | --- |
| **New** | Chưa có ai liên hệ. |
| **Working** | Đang trong quá trình liên hệ. Khách hàng tiềm năng sẽ tự động chuyển sang **Working** khi có tác vụ được hoàn thành, có bình luận mới, hoặc có trao đổi qua email hay WhatsApp; việc chỉ lên lịch tác vụ không được tính. |
| **Nurturing** | Chưa có nhu cầu ngay lúc này; cần kiểm tra lại sau. |
| **Converted** | Đã chuyển đổi thành công ty, liên hệ và cơ hội. Chỉ đạt trạng thái này bằng thao tác [chuyển đổi khách hàng tiềm năng](#convert-a-lead). |
| **Invalid** | Không còn theo dõi nữa, kèm theo **Invalid reason**. |

Hãy ghi lại mọi diễn biến với khách hàng dưới dạng bình luận hoặc tác vụ đã hoàn thành để agent [Lead follow-up](lead-follow-up.md) dựa vào đó đề xuất bước tiếp theo.

Khi bạn chấp nhận đề xuất **Nurture** từ agent theo dõi, hệ thống sẽ tự lên lịch một tác vụ rà soát lại: đúng thời điểm khách hàng nhắc tới, hoặc sau số ngày được cấu hình trong [Giới hạn thời gian](settings.md#time-limits) (mặc định là 90 ngày). Khi đến hạn, lượt quét hằng ngày sẽ tiếp tục theo dõi khách hàng tiềm năng này. Nếu bạn tự chuyển trạng thái sang **Nurturing** thủ công, hệ thống sẽ không tự tạo lịch rà soát.

<span id="the-lead-pool"></span>
## Kho khách hàng tiềm năng

Những khách hàng tiềm năng chưa có người phụ trách sẽ nằm trong kho khách hàng tiềm năng để bất kỳ ai trong đội bán hàng cũng có thể nhận phụ trách. Chọn tab **Pool** phía trên danh sách để chỉ xem nhóm này.

![Tab Pool trong danh sách khách hàng tiềm năng, nơi mọi bản ghi đều có thể được nhận phụ trách](https://static-docs.nocobase.com/v3/apps/crm/lead-pool.webp)

- **Claim**: nhấp **Claim** trên danh sách hoặc trong chi tiết bản ghi để nhận làm người phụ trách. Không giới hạn số lượng nhận. Sau khi nhận, bạn có thể chỉnh sửa và theo dõi khách hàng tiềm năng đó.
- **Release to pool**: trả lại kho nếu bạn không thể tiếp tục theo dõi bằng cách chọn **Release to pool** và nêu lý do; lý do này được lưu trên dòng thời gian. Người có quyền **Assign records to others** có thể trả khách hàng tiềm năng của bất kỳ ai về kho, và người phụ trách cũ sẽ nhận được thông báo. Không thể trả về kho các bản ghi đã **Converted** hoặc **Invalid**.
- **Assign**: người có quyền **Assign records to others** có thể phân công trực tiếp người phụ trách cho bản ghi trong kho, hoặc tạo mới khách hàng tiềm năng mà chưa gán ai.

Khi một khách hàng tiềm năng được đưa về kho, các đề xuất AI đang chờ trên bản ghi đó sẽ không còn hiệu lực, và đội agent sẽ không theo dõi nữa cho đến khi có người nhận phụ trách.

### Tự động trả khách hàng tiềm năng bị chững về kho

Khi quản trị viên bật **Stalled leads return to the lead pool** trong [Cài đặt nghiệp vụ](settings.md#defaults), hệ thống sẽ kiểm tra lúc 08:30 mỗi ngày và trả về kho những khách hàng tiềm năng không có tương tác nào quá ngưỡng chững (mặc định 7 ngày) và cũng không có kế hoạch tiếp theo. Người phụ trách sẽ được thông báo trước một ngày: chỉ cần liên hệ khách hàng hoặc lên lịch một tác vụ trong ngày đó để giữ lại bản ghi. Tính năng này mặc định tắt.

<span id="duplicate-leads-and-merging"></span>
## Khách hàng tiềm năng trùng lặp và hợp nhất

Các khách hàng tiềm năng đang mở có thể bị trùng khi có cùng email, số điện thoại, hồ sơ LinkedIn, hoặc trùng họ tên với tên công ty tương tự nhau. Khi đó, thẻ **Possible duplicate leads** sẽ xuất hiện ở đầu bản ghi, nêu rõ lý do nghi trùng và hiển thị nút **Merge**.

Khi hợp nhất, bạn chọn bản ghi muốn giữ lại và chọn giá trị cần giữ cho từng trường dữ liệu khác nhau; AI sẽ đề xuất một phương án kèm lý do. Mọi tác vụ, bình luận và tệp đính kèm của bản ghi còn lại sẽ chuyển sang bản ghi được giữ, bản ghi kia bị xóa đi và các giá trị cũ của nó được ghi nhận lại trên dòng thời gian của bản ghi giữ lại. Để hợp nhất, bạn cần có quyền chỉnh sửa trên cả hai bản ghi.

Khi bạn tạo khách hàng tiềm năng bằng tính năng sắp xếp nhờ AI mà hệ thống đã có sẵn bản ghi của cùng người đó, bạn có thể gộp nội dung mới vào bản ghi hiện có thay vì tạo thêm một bản ghi khác.

<span id="convert-a-lead"></span>
## Chuyển đổi khách hàng tiềm năng

Một khách hàng tiềm năng cần có người phụ trách mới có thể chuyển đổi, vì vậy hãy nhận phụ trách trước nếu bản ghi đang ở trong kho. Khi chắc chắn đây là một cơ hội thực sự, chọn **Convert** trên bản ghi. Công ty, liên hệ và cơ hội đều có thể được tạo mới hoặc liên kết với bản ghi sẵn có: NocoCRM đối khớp công ty theo tên hoặc tên miền website, và đối khớp liên hệ theo email, số điện thoại hoặc họ tên trùng khớp, đồng thời tự động liên kết nếu chỉ tìm thấy đúng một kết quả phù hợp. Khi liên kết với bản ghi sẵn có, hệ thống chỉ điền vào các trường còn trống, trừ khi bạn đánh dấu chọn ghi đè.

![Hộp thoại chuyển đổi khách hàng tiềm năng với các phần công ty và liên hệ](https://static-docs.nocobase.com/v3/apps/crm/lead-convert.webp)

Công ty mới tạo sẽ bắt đầu ở trạng thái **Qualified**, còn cơ hội mới bắt đầu ở giai đoạn **Qualification**. Khách hàng tiềm năng sau khi chuyển đổi sẽ trở thành chỉ đọc, và các tác vụ của nó được chuyển sang công ty cùng cơ hội tương ứng.
