---
title: Phân tích hằng ngày và quy tắc
description: Biết khi nào phân tích hằng ngày chạy, kiểm soát nội dung AI xem xét bằng bộ quy tắc, điều chỉnh và thêm quy tắc, chọn kỹ năng được sử dụng.
---

Phân tích hằng ngày trước tiên dùng quy tắc để chọn ra những biến động đáng chú ý từ dữ liệu, sau đó AI kiểm tra căn cứ và đánh giá từng biến động có nên xử lý không. Bạn có thể điều chỉnh quy tắc để kết quả phù hợp với ưu tiên của nhóm.

![Trang Quy tắc phân tích, liệt kê quy tắc và công tắc theo loại cơ hội](https://static-docs.nocobase.com/v3/apps/reach/en/analysis-rules.webp)

<span id="when-it-runs"></span>
## Khi nào phân tích chạy

Mặc định, phân tích hằng ngày chạy lúc 09:00 mỗi ngày và lần lượt xử lý mọi dự án. Phần lớn nguồn dữ liệu đã đồng bộ xong trong ngày trước thời điểm này. Bạn có thể đổi giờ, chạy ngay hoặc tạm dừng trong **Cài đặt › Chạy tự động**; xem [Thời gian chạy tự động](projects-network-schedules.md#automatic-run-times).

Phân tích thất bại được tự động thử lại, tối đa 3 lần. Nếu việc thử lại có thể tính phí hai lần, NocoReach dừng lại và để quản trị viên quyết định. Nếu cuối cùng vẫn thất bại, quản trị viên nhận được thông báo.

Nếu cần kết quả ngay, hãy chạy lại từ [Nhận định](insights.md#run-the-analysis-again).

## Bộ quy tắc

Bộ quy tắc là một nhóm quy tắc cùng tham số của chúng. Mỗi dự án có thể có tối đa 5 bộ và dùng một bộ tại một thời điểm: chẳng hạn bộ mặc định cho ngày thường, và một bộ chú trọng hơn vào thảo luận cộng đồng khi bạn ra mắt sản phẩm mới.

Sao chép một bộ quy tắc và thay đổi, rồi nhấp **Dùng bộ quy tắc**; bộ đó có hiệu lực từ lần phân tích tiếp theo. Bộ gốc không đổi, và bạn có thể chuyển lại bất cứ lúc nào.

<span id="adjust-the-rules"></span>
## Điều chỉnh quy tắc

Quy tắc được nhóm theo [bốn loại cơ hội](opportunities.md#four-types-of-opportunity) và **Tình hình hiện tại**. Có thể bật hoặc tắt từng quy tắc, và **Chỉnh sửa tham số** thay đổi các ngưỡng của quy tắc:

| Nhóm | Ví dụ về quy tắc |
| --- | --- |
| **Đang thịnh hành** | Chủ đề được thảo luận nhiều hơn, video nổi bật, lượt tìm kiếm tăng, dự án GitHub mới |
| **Nội dung mới** | Có người tìm nhưng chưa có trang, được hỏi nhiều lần, thị trường ngôn ngữ khác, tìm trên trang web nhưng chưa có trang |
| **Khoảng cách với đối thủ** | Đối thủ có mà bạn chưa có, AI giới thiệu đối thủ, danh sách chỉ có đối thủ, đối thủ vừa ra mắt |
| **Tối ưu nội dung** | Sắp lên trang đầu, hiển thị nhiều nhưng nhấp ít, thứ hạng giảm, nội dung lỗi thời, lỗi kỹ thuật trang |
| **Tình hình hiện tại** | Các dữ kiện hiển thị trực tiếp ở bên phải trang Nhận định, không qua đánh giá của AI |

Khi nguồn dữ liệu mà quy tắc cần chưa được kết nối, quy tắc sẽ cho biết còn thiếu nguồn nào.

Thời gian theo dõi tín hiệu quy định số ngày tối đa một biến động được theo dõi, mặc định là 14.

Nếu chưa biết nên thay đổi gì, nhấp **Nhờ AI điều chỉnh quy tắc** và nêu mong muốn, ví dụ “Báo cáo ít hơn về các trang có lưu lượng thấp.” AI xem gần đây mỗi quy tắc tìm được gì và đề xuất thay đổi; thay đổi chỉ có hiệu lực sau khi bạn xác nhận.

## Quy tắc tùy chỉnh

Với nội dung mà các quy tắc có sẵn chưa bao gồm, nhấp **Thêm quy tắc** và viết tên, nguồn dữ liệu, khi nào điều đó đáng chú ý và cần căn cứ gì. Một bộ quy tắc có thể có tối đa 20 quy tắc như vậy.

![Biểu mẫu thêm quy tắc tùy chỉnh](https://static-docs.nocobase.com/v3/apps/reach/en/custom-rule.webp)

Quy tắc tùy chỉnh chỉ dùng dữ liệu đã đồng bộ. Kết quả xuất hiện trong **Tình hình hiện tại** và không trực tiếp tạo cơ hội.

<span id="skills-for-the-analysis"></span>
## Kỹ năng cho phân tích

Ngoài quy tắc, phân tích hằng ngày có thể tìm cơ hội theo phương pháp trong [kỹ năng](skills.md), chẳng hạn tìm chủ đề theo phương pháp chiến lược nội dung, hoặc tìm khoảng cách theo phương pháp so sánh đối thủ. Chọn tối đa 5 kỹ năng cho mỗi bộ quy tắc. Mỗi kỹ năng đề xuất tối đa 3 cơ hội mỗi ngày, và loại bỏ những cơ hội không tính được dư địa tăng trưởng.

Mỗi kỹ năng thêm một lần gọi model mỗi ngày. Khi cơ hội do một kỹ năng tìm ra được giao cho agent, kỹ năng đó được gửi kèm.
