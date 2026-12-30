---
title: "Tác vụ"
description: "Lên lịch cuộc gọi, cuộc họp và các đầu việc khác trong NocoCRM, xem dưới dạng danh sách hoặc lịch, nhận nhắc nhở và ghi nhận kết quả."
---

Tác vụ là một đầu việc mà thành viên trong đội cần thực hiện: cuộc gọi, cuộc họp, buổi demo hoặc gửi báo giá. Một tác vụ có thể gắn với khách hàng tiềm năng, công ty hoặc cơ hội, và bạn sẽ ghi lại kết quả sau khi hoàn thành.

![Danh sách tác vụ được nhóm theo Overdue, Today và Tomorrow and later](https://static-docs.nocobase.com/v3/apps/crm/tasks.webp)

## Lên lịch tác vụ

Tác vụ được tạo từ tab **Tasks** của một bản ghi sẽ tự động gắn với bản ghi đó. Tác vụ gắn với cơ hội cũng đồng thời xuất hiện trên công ty của cơ hội ấy. Một tác vụ không thể đồng thời gắn với cả khách hàng tiềm năng lẫn công ty hoặc cơ hội. Mục **Participants** là các đồng nghiệp cùng tham gia, không phải người phía khách hàng.

Tác vụ có giờ cụ thể sẽ gửi nhắc nhở cho người phụ trách và người tham gia trước giờ bắt đầu, mặc định là trước 30 phút; quản trị viên có thể điều chỉnh mốc này trong [Giới hạn thời gian](settings.md#time-limits). Tác vụ chỉ có ngày mà không có giờ sẽ không gửi nhắc nhở. Tác vụ trở thành quá hạn khi vượt qua thời gian đã đặt theo múi giờ làm việc.

<span id="complete-a-task"></span>
## Hoàn thành tác vụ

Khi hoàn thành tác vụ, hãy điền vào mục **Result**: buổi trao đổi diễn ra thế nào, khách hàng đã nói gì và hai bên thống nhất ra sao. Tính năng **AI organise** có thể biến các ghi chú rời rạc thành phần kết quả mạch lạc. Nếu tác vụ gắn với khách hàng tiềm năng hoặc cơ hội, bạn có thể đánh dấu tùy chọn để agent theo dõi tương ứng rà soát lại bản ghi ngay sau khi lưu.

Hủy tác vụ sẽ gửi thông báo cho tất cả người tham gia. Tác vụ đã hoàn thành hoặc đã hủy đều có thể mở lại.

## Những hoạt động nào được tính là đã liên hệ

Một tác vụ đã hoàn thành, một bình luận, hoặc trao đổi qua email hay WhatsApp đều được tính là điểm chạm liên hệ với khách hàng: khách hàng tiềm năng mới sẽ tự chuyển sang **Working**, đồng thời bộ đếm số ngày kể từ lần liên hệ gần nhất trên khách hàng tiềm năng, cơ hội và công ty được đặt lại từ đầu. Việc chỉ lên lịch tác vụ không được tính. Với cuộc gọi hoặc cuộc họp đã diễn ra, hãy ghi nhận dưới dạng bình luận hoặc tác vụ đã hoàn thành.

## Để AI hỗ trợ chuẩn bị

Agent Task preparation có thể chuẩn bị sẵn cho tác vụ của bạn: các điểm cần trao đổi, câu hỏi nên đặt ra, những người tham gia liên quan, tài liệu cần mang theo và các rủi ro có thể phát sinh. Xem [Task preparation](task-preparation.md).
