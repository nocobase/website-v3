---
title: "Quy tắc ticket"
description: "Thiết lập thời điểm tự động đóng ticket đang chờ khách hàng và khoảng thời gian cho phép mở lại ticket đã kết thúc."
---

Có hai việc diễn ra tự động trên ticket: ticket chờ khách hàng quá lâu sẽ tự động đóng lại, và ticket đã kết thúc sẽ tự mở lại nếu khách hàng phản hồi đủ sớm. Bạn có thể thiết lập số ngày cho cả hai tại **System settings › Ticket rules**. Theo mặc định, chỉ Supervisor mới mở được trang này.

![Trang Ticket rules với các thiết lập cho ticket chờ khách hàng và cho phép mở lại](https://static-docs.nocobase.com/v3/apps/support/ticket-rules.webp)

## Chờ khách hàng

Khi một ticket ở trạng thái Waiting on customer, NocoSupport sẽ nhắc người phụ trách trước rồi mới đóng ticket:

| Thiết lập | Tác dụng | Phạm vi | Mặc định |
| --- | --- | --- | --- |
| **Enabled** | Bật hoặc tắt đồng thời cả lời nhắc và việc tự động đóng | | Bật |
| **Remind the owner after** | Gửi thông báo cho người phụ trách ticket (**Customer has not replied**) | 1 đến 60 ngày | 3 ngày |
| **Close after** | Đóng ticket; số ngày phải lớn hơn mốc nhắc nhở | 2 đến 90 ngày | 7 ngày |

Đây là các ngày theo lịch, tính từ thời điểm ticket bắt đầu chuyển sang trạng thái chờ khách hàng. Mọi thay đổi trạng thái đều sẽ đặt lại bộ đếm từ đầu.

## Mở lại ticket

Thiết lập **Days after a ticket ends that it can be reopened** nằm trong khoảng từ 1 đến 90 ngày, mặc định là 7 ngày. Trong khoảng thời gian này, phản hồi của khách hàng gửi tới một ticket đã giải quyết sẽ mở lại ticket đó.

Sau thời hạn này, tin nhắn mới sẽ không còn mở lại ticket cũ nữa. Chẳng hạn với email, thư sẽ chuyển vào mục [email chờ xử lý](mail.md#waiting-mail), nơi nhân viên hỗ trợ có thể ghép vào ticket cũ hoặc tạo ticket mới.

## Thời điểm thay đổi có hiệu lực

Mọi thay đổi chỉ áp dụng cho các ticket được tạo sau khi bạn lưu thiết lập. Các ticket đã tạo trước đó vẫn giữ nguyên số ngày được áp dụng tại thời điểm chúng ra đời.
