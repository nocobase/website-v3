---
title: "Cài đặt nghiệp vụ"
description: "Các cài đặt nghiệp vụ của NocoITAM dành cho quản trị viên: đơn vị tiền tệ, múi giờ, ngôn ngữ làm việc của AI, người phê duyệt, ngưỡng nhắc nhở, quy tắc đánh mã và vị trí các cài đặt khác."
---

**System settings › Business settings** giúp điều chỉnh NocoITAM phù hợp với cách vận hành của công ty bạn; các thay đổi áp dụng cho tất cả mọi người. Nhấn nút bánh răng ở góc trên bên phải để mở System settings. Trang Business settings gồm bốn tab: **General**, **Reminder thresholds**, **Numbering rules** và **MDM**. Mặc định, cả IT Asset Manager và IT Support đều có thể xem và thay đổi các cài đặt này.

<span id="general"></span>
## Cài đặt chung

![Tab General trong trang Business settings](https://static-docs.nocobase.com/v3/apps/itam/settings.webp)

| Cài đặt | Tác dụng |
| --- | --- |
| **Currency** | Đơn vị tiền tệ mặc định cho bản ghi mới, nhập theo mã tiền tệ như `CNY` hoặc `USD` |
| **Time zone** | Các tác vụ định kỳ chạy theo múi giờ này và AI dùng nó để xác định ngày hiện tại; nhập tên múi giờ như `Asia/Shanghai` |
| **Date format** | Định dạng hiển thị ngày tháng, ví dụ `YYYY-MM-DD` |
| **AI working language** | Ngôn ngữ cho nội dung AI viết ở chế độ nền: theo ngôn ngữ mặc định của hệ thống, 中文（简体） hoặc English. Xem [Ngôn ngữ làm việc của AI](agents.md#ai-working-language) |

Các giá trị ban đầu phụ thuộc vào ngôn ngữ mặc định của hệ thống: CNY và múi giờ Thượng Hải đối với tiếng Trung, đô la Mỹ và múi giờ miền Đông Hoa Kỳ đối với các ngôn ngữ khác.

<span id="who-may-approve"></span>
### Phạm vi người phê duyệt

**Who may approve purchases** và **Who may approve disposals** quy định những người phê duyệt mà người yêu cầu có thể chọn khi gửi phê duyệt. Bạn có thể chọn theo **Roles**, theo **People** hoặc cả hai, chỉ cần thỏa mãn một trong hai điều kiện; nếu không chọn mục nào, tất cả những người có quyền phê duyệt đều có thể được chọn. Mặc định là IT Asset Manager.

Thẻ thông tin sẽ liệt kê danh sách những người phê duyệt hiện có thể chọn. Người phê duyệt phải đang hoạt động và có quyền phê duyệt. Thay đổi chỉ áp dụng cho các yêu cầu tạo về sau; các yêu cầu đã tồn tại (kể cả bản nháp) vẫn giữ phạm vi tại thời điểm khởi tạo.

<span id="reminder-thresholds"></span>
## Ngưỡng nhắc nhở

Các mốc số ngày và tỷ lệ được dùng cho nhắc nhở và số liệu trên [Workbench](workbench-and-reports.md#needs-attention):

| Cài đặt | Mặc định | Tác dụng |
| --- | --- | --- |
| **Warranty expiry notice** | 30 | Bắt đầu nhắc trước khi hết hạn bảo hành bao nhiêu ngày |
| **Perpetual maintenance expiry notice (days)** | 30 | Bắt đầu nhắc trước khi gói bảo trì của bản quyền phần mềm vĩnh viễn hết hạn bao nhiêu ngày |
| **Subscription expiry notice (days)** | 7 | Bắt đầu nhắc trước khi gói thuê bao gia hạn hoặc hết hạn bao nhiêu ngày |
| **Idle stock threshold** | 90 | Số ngày tối đa một thiết bị nằm trong tồn kho trước khi bị tính là nhàn rỗi |
| **Audit overdue threshold** | 365 | Số ngày tối đa một thiết bị chưa được kiểm kê trước khi phát sinh nhắc nhở |
| **Idle seat ratio** | 30% | Khi tỷ lệ suất bản quyền chưa cấp phát vượt mức này trên tổng số suất bản quyền, bản quyền phần mềm đó bị tính là nhàn rỗi |
| **Default stock minimum** | 5 | Mức tồn kho tối thiểu mặc định của bản ghi tồn kho mới |
| **Days to ready a joiner’s device** | 3 | Số ngày cần thiết sau khi thiết bị được thu hồi hoặc giao về để xóa dữ liệu, cài đặt hệ điều hành và dán nhãn; quy trình nhận việc dùng mốc này để đánh giá liệu có đủ thời gian chuẩn bị hay không |
| **Purchase lead time (days)** | 7 | Số ngày từ lúc đặt hàng đến lúc nhận hàng; hạn đặt hàng muộn nhất cho phần thiết bị còn thiếu của nhân viên mới sẽ được tính ngược từ mốc này |

## Quy tắc đánh mã

Thiết lập **Prefix**, **Width** và **Start** cho mã thiết bị, đơn mua hàng, phiếu thanh lý và phiếu sửa chữa. Các tiền tố mặc định là `DE-`, `PO-`, `DP-` và `RP-`, độ rộng 6 chữ số bắt đầu từ 1, ví dụ `DE-000001`.

Start là giá trị tối thiểu cho số tiếp theo; giảm giá trị này xuống sẽ không đặt lại dãy số hiện tại.

## MDM

Kết nối Intune và Jamf Pro cũng như thiết lập quy tắc đối soát; xem [Kết nối Intune và Jamf](device-sync.md).

## Tìm các cài đặt khác ở đâu

| Nội dung bạn muốn thiết lập | Vị trí |
| --- | --- |
| Thành viên, vai trò và phân quyền | **Users** và **Roles & permissions** trong System settings; xem [Vai trò và phân quyền](roles-and-permissions.md) |
| Dịch vụ model, kỹ năng, hướng dẫn nghiệp vụ và mức sử dụng | **AI** trong System settings; xem [Agents](agents.md) |
| Công tắc bật/tắt, model, kỹ năng và chỉ dẫn của các agent, cùng **Ask box at the bottom of pages** | [Trang Agents](agents.md#the-agents-page) trong menu |
| Kênh thông báo, mẫu thông báo và nhật ký gửi | **Notifications** trong System settings; xem [Inbox](inbox.md#inbox) |
| Tắt phê duyệt hoặc xử lý yêu cầu đang bị kẹt | **Approvals** trong System settings; xem [Phê duyệt đơn mua hàng](purchases.md#manage-approvals) |
| Chủ đề, logo và phong cách giao diện | **Appearance** trong System settings |
| Xem lịch sử chạy của các tác vụ định kỳ | **Schedules** trong System settings |

NocoITAM có bốn tác vụ nghiệp vụ chạy theo lịch trình và không cần cấu hình thêm:

| Tác vụ | Thời điểm chạy | Tác dụng |
| --- | --- | --- |
| **Device sync** | Mỗi ngày lúc 01:30 | Kéo danh sách thiết bị từ các nền tảng MDM đã kết nối và liên kết với thiết bị trong sổ tài sản theo số sê-ri |
| **People employment status update** | Mỗi ngày lúc 01:50 | Nhân viên mới đến ngày nhận việc sẽ chuyển sang đang làm việc; nhân sự đến ngày nghỉ việc sẽ được đánh dấu đã nghỉ việc |
| **Asset daily maintenance** | Mỗi ngày lúc 02:00 | Tự động đẩy ngày hết hạn của các gói thuê bao tự gia hạn, giải phóng các lượt giữ chỗ quá hạn và gửi thông báo cho các thiết bị cho mượn quá hạn |
| **Asset monthly depreciation** | 03:00 ngày mùng 1 hằng tháng | Tính lại giá trị còn lại và khấu hao lũy kế của từng thiết bị theo phương pháp khấu hao tương ứng |
