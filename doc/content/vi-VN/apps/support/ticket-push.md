---
title: "Ticket push"
description: "Đẩy ticket mới, ticket vi phạm SLA và ticket chưa có người nhận của NocoSupport vào các kênh và nhóm nội bộ của đội bạn trên Slack, Discord hoặc Lark / Feishu."
---

**Ticket push** gửi các ticket cần đội của bạn chú ý vào các kênh chat nội bộ của chính bạn, chẳng hạn nhóm trực hỗ trợ. Khác với kênh [nền tảng chat](chat-platforms.md), tin nhắn đẩy là để đội ngũ của bạn theo dõi, không phải gửi cho khách hàng.

## Các sự kiện được đẩy thông báo

| Sự kiện | Thời điểm đẩy |
| --- | --- |
| **New ticket** | Khi một ticket mới được tạo |
| **SLA breached** | Khi một ticket chưa hoàn tất vi phạm một trong các chỉ tiêu SLA |
| **Unassigned** | Khi một ticket chưa hoàn tất vẫn chưa có người phụ trách sau một khoảng số phút nhất định kể từ lúc tạo; thiết lập từ 5 đến 1.440 phút, mặc định là 60 phút |

Tin nhắn đẩy đi kèm tiêu đề, các thông tin chính của ticket và một nút bấm để mở thẳng ticket.

![Quy tắc Ticket push đẩy các sự kiện vi phạm SLA, ticket mới và ticket chưa phân công vào một kênh Slack](https://static-docs.nocobase.com/v3/apps/support/ticket-push.webp)

## Chuẩn bị bot

Thông báo đẩy được gửi qua bot; hệ thống hỗ trợ bot Discord, Lark / Feishu và Slack. Hãy kết nối bot trong nhóm **Ticket push** của **System settings › Connections** và bật tính năng **Notifications** trên trang kết nối (mặc định đang bật). Cùng một bot có thể vừa làm [kênh tiếp nhận ticket](chat-platforms.md) vừa dùng để đẩy thông báo.

Bot cần được mời trước vào kênh hoặc nhóm cần nhận thông báo và có quyền gửi tin nhắn.

## Thiết lập quy tắc đẩy thông báo

Thêm quy tắc tại **System settings › Ticket push**:

1. Chọn **Event**; với sự kiện Unassigned, điền thêm số phút chờ.
2. Chọn bot cùng kênh (Discord, Slack) hoặc nhóm (Lark / Feishu) nhận thông báo.
3. Lưu lại.

Mỗi quy tắc có thể bật hoặc tắt độc lập, và bạn có thể gửi tin nhắn thử để kiểm tra xem thông báo có đến nơi hay không. Chỉ được tạo tối đa một quy tắc cho cùng một sự kiện trên cùng một kênh. Khi kết nối của bot bị xóa, các quy tắc gắn với bot đó cũng sẽ bị xóa theo.

Mặc định, chỉ quản lý mới có quyền quản lý Ticket push.
