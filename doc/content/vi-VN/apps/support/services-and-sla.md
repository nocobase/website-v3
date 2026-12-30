---
title: "Dịch vụ và SLA"
description: "Trong danh mục dịch vụ của NocoSupport, thiết lập giờ làm việc cùng mục tiêu phản hồi đầu tiên, phản hồi tiếp theo và thời gian giải quyết cho từng mức độ ưu tiên, đồng thời theo dõi cách tính thời hạn và nhắc nhở SLA."
---

Thời hạn xử lý trong NocoSupport bám sát các gói dịch vụ khách hàng đã mua. Danh mục dịch vụ lưu giờ làm việc và các mục tiêu cho từng gói, còn việc mỗi công ty mua gói nào và hiệu lực ra sao được ghi nhận trên hồ sơ [công ty](customers.md#services-a-company-buys). Thời hạn của từng ticket được tính trực tiếp từ đây.

## Danh mục dịch vụ

Quản lý các gói dịch vụ tại **System settings › Service catalog**. Mỗi dịch vụ gồm các thiết lập sau:

| Thiết lập | Mô tả |
| --- | --- |
| **Name**, **Description** | Tên và mô tả dịch vụ. Khách hàng nhìn thấy các dịch vụ của chính họ trên trang chủ cổng khách hàng |
| **Enabled** | Dịch vụ đã tắt sẽ không thể gán thêm cho công ty nào nữa |
| **Default** | Khi khách hàng không có dịch vụ đang hiệu lực, ticket sẽ áp dụng dịch vụ mặc định. Hệ thống luôn phải có đúng một dịch vụ mặc định |
| **Working hours** | Chọn **24×7** hoặc tùy chỉnh các ngày làm việc, giờ bắt đầu, giờ kết thúc và múi giờ. Mục tiêu SLA chỉ tính trong giờ làm việc |
| **Targets** | Mỗi mức độ ưu tiên có ba mục tiêu: **First response**, **Next response** và **Resolution**, tính theo phút, giờ hoặc ngày. Bỏ trống mục nào nếu không cần theo dõi mục đó |
| **At risk** | Khi thời gian còn lại giảm xuống dưới ngưỡng này, ticket sẽ được đánh dấu sắp quá hạn |

Bản cài đặt mới chưa có dịch vụ nào, và dịch vụ đầu tiên bạn tạo sẽ tự động trở thành dịch vụ mặc định. Hãy tạo các gói khớp với dịch vụ bạn cung cấp, ví dụ:

| Dịch vụ | Giờ làm việc | Mục tiêu cho ticket khẩn cấp (phản hồi đầu tiên / phản hồi tiếp theo / giải quyết) |
| --- | --- | --- |
| **Standard support** (mặc định) | Thứ Hai đến Thứ Sáu, 9:00–18:00 | 1 giờ / 2 giờ / 1 ngày làm việc |
| **Premium support** | 24×7 | 30 phút / 1 giờ / 4 giờ |

Thay đổi mục tiêu chỉ áp dụng cho những ticket tạo về sau; còn thay đổi ngưỡng At risk có hiệu lực ngay lập tức đối với các ticket chưa hoàn tất.

![Danh mục dịch vụ liệt kê ba gói dịch vụ kèm giờ làm việc và số công ty đang sử dụng mỗi gói](https://static-docs.nocobase.com/v3/apps/support/services.webp)

## Ba mục tiêu SLA

- **First response** (Phản hồi đầu tiên): từ lúc ticket được tạo cho đến phản hồi đầu tiên của đội bạn gửi tới khách hàng.
- **Next response** (Phản hồi tiếp theo): từ mỗi tin nhắn phản hồi của khách hàng đến câu trả lời tiếp theo của đội bạn.
- **Resolution** (Giải quyết): từ lúc ticket được tạo cho đến khi chuyển sang đã giải quyết hoặc đã đóng.

Hai mục tiêu phản hồi vẫn tiếp tục đếm khi ticket đang tạm dừng (chờ khách hàng hoặc tạm hoãn) và chỉ dừng khi ticket kết thúc. Mục tiêu giải quyết chỉ đếm khi ticket chưa hoàn tất và đóng băng trong thời gian tạm dừng hoặc khi đã kết thúc. Thời gian giải quyết trong báo cáo cũng trừ bỏ khoảng thời gian chờ khách hàng.

## Nơi hiển thị SLA

- **Danh sách ticket**: mỗi dòng hiển thị thời gian còn lại của mục tiêu sắp đến hạn nhất hoặc khoảng thời gian đã quá hạn, chỉ theo đơn vị thời gian lớn nhất. Mục **Breached** và **At risk** dưới **All tickets › SLA risk** trên thanh bên liệt kê các ticket có rủi ro SLA.
- **Trang chi tiết ticket**: mục SLA ở khung bên phải hiển thị trạng thái từng mục tiêu — **On track**, **At risk**, **Breached** hoặc **Not tracked** — kèm kết quả đạt hay lỡ hạn.
- **Danh sách khách hàng**: số lượng ticket đang mở của mỗi công ty hoặc người liên hệ được tô màu theo ticket nghiêm trọng nhất.
- **Insights**: báo cáo thống kê tỷ lệ đạt SLA cùng danh sách ticket quá hạn SLA; xem [Insights](insights.md).

## Nhắc nhở

Khi một ticket sắp quá hạn hoặc đã quá hạn, hệ thống sẽ gửi thông báo cho người phụ trách (**SLA due soon**, **SLA overdue**). Các ticket quá hạn cũng có thể được đẩy thẳng vào nhóm chat của đội ngũ; xem [Ticket push](ticket-push.md).

Những ticket chờ khách hàng quá lâu có cơ chế nhắc riêng: khi ticket nằm ở trạng thái Waiting on customer vượt quá số ngày quy định, hệ thống nhắc người phụ trách và sau đó vài ngày sẽ tự động đóng ticket; xem [Quy tắc ticket](ticket-rules.md).
