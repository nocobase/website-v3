---
title: "Cài đặt nghiệp vụ"
description: "Cài đặt nghiệp vụ của NocoCRM dành cho quản trị viên: đơn vị tiền tệ, múi giờ, ngôn ngữ làm việc của AI, tự động trả khách hàng tiềm năng về kho và số ngày áp dụng cho nhắc nhở cũng như bản ghi bị chững lại."
---

Quản trị viên thiết lập các quy tắc nghiệp vụ chung cho toàn công ty trong **System settings › Business settings**, gồm hai tab: **Defaults** và **Time limits**. Nhấn nút bánh răng ở góc trên bên phải để mở System settings.

<span id="defaults"></span>
## Mặc định

![Tab Defaults trong trang Business settings](https://static-docs.nocobase.com/v3/apps/crm/settings.webp)

| Cài đặt | Tác dụng |
| --- | --- |
| **Currency** | Đơn vị tiền tệ mặc định cho các cơ hội mới. |
| **Business timezone** | Múi giờ áp dụng cho hạn hoàn thành, tác vụ quá hạn và lượt kiểm tra hằng ngày. |
| **AI working language** | Ngôn ngữ các agent sử dụng khi tự động thực hiện công việc, chọn từ 12 ngôn ngữ mà giao diện hỗ trợ. Xem [Ngôn ngữ làm việc của AI](agents.md#ai-working-language). |
| **Stalled leads return to the lead pool** | Kiểm tra mỗi ngày một lần và tự động trả các khách hàng tiềm năng bị chững lại về kho, đồng thời thông báo cho người phụ trách trước một ngày. Tắt theo mặc định. Xem [Kho khách hàng tiềm năng](leads.md#the-lead-pool). |

Đơn vị tiền tệ và múi giờ ban đầu tuân theo ngôn ngữ mặc định của hệ thống: đô la Mỹ và múi giờ miền Đông Hoa Kỳ đối với tiếng Anh.

<span id="time-limits"></span>
## Giới hạn thời gian

| Cài đặt | Mặc định | Dùng cho |
| --- | --- | --- |
| **Task reminder (minutes before)** | 30 | Nhắc nhở cho các tác vụ có đặt thời gian cụ thể |
| **Opportunity close reminder (days before)** | 7 | Mục **Closing soon** trên Overview và lượt kiểm tra hằng ngày |
| **New lead uncontacted after (days)** | 2 | Khách hàng tiềm năng mới chưa được liên hệ kịp thời do lượt kiểm tra hằng ngày phát hiện |
| **Lead and opportunity stall threshold (days)** | 7 | Mục **Stalled leads** và **Stalled opportunities**, tự động trả khách hàng tiềm năng về kho và lượt kiểm tra hằng ngày |
| **Company inactivity threshold (days)** | 14 | Mục **Quiet companies** trên Overview |
| **Nurture review after (days)** | 90 | Thời điểm xem xét lại khách hàng tiềm năng đang nuôi dưỡng nếu khách hàng không hẹn thời gian cụ thể |

Phần [hướng dẫn nghiệp vụ](agents.md#business-guidance) tích hợp sẵn cũng sử dụng cùng các mốc số ngày này.

## Tìm các cài đặt khác ở đâu

| Nội dung bạn muốn thiết lập | Vị trí trong System settings |
| --- | --- |
| Trường bổ sung cho công ty và liên hệ | **Custom fields**; xem [Trường tùy chỉnh](custom-fields.md) |
| Thành viên, vai trò và phân quyền | **Users** và **Roles & permissions**; xem [Vai trò và phân quyền](roles-and-permissions.md) |
| Dịch vụ model, kỹ năng, hướng dẫn nghiệp vụ và mức sử dụng | **AI**; xem [Quản lý các agent](agents.md) |
| Kênh thông báo, mẫu thông báo và nhật ký gửi | **Notifications**; xem [Inbox](inbox.md#inbox) |
| Nhà cung cấp email và trạng thái đồng bộ | **Mailboxes**; xem [Email](mail.md) |
| Số điện thoại WhatsApp | **WhatsApp**; xem [WhatsApp](whatsapp.md#connect-a-number) |
| Tắt tính năng phê duyệt hoặc xử lý yêu cầu đang bị kẹt | **Approvals**; xem [Phê duyệt](approvals.md#who-can-approve) |
| Giao diện và phong cách hiển thị | **Appearance** |
