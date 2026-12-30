---
title: "Tùy chỉnh"
description: "Những điều bạn có thể điều chỉnh trong NocoSupport mà không cần sửa mã nguồn: dịch vụ, thẻ, quy tắc phân công, quy tắc ticket, xác nhận tiếp nhận, thông tin nền và kỹ năng của Agent, vai trò; cùng điểm bắt đầu khi bạn cần chỉnh sửa mã nguồn."
---

Rất nhiều điều chỉnh không hề cần tới mã nguồn: bạn thực hiện ngay trên giao diện, cấu hình được lưu trong cơ sở dữ liệu và được giữ nguyên vẹn khi nâng cấp. Trước tiên, hãy xem các tùy chọn sau đã đáp ứng nhu cầu của bạn hay chưa.

## Điều chỉnh trên giao diện

| Nội dung cần điều chỉnh | Vị trí |
| --- | --- |
| Các dịch vụ bạn cung cấp, giờ làm việc và mốc mục tiêu theo từng mức độ ưu tiên | **System settings › Service catalog**; xem [Dịch vụ và SLA](services-and-sla.md) |
| Danh mục phân loại ticket | **Tags**; xem [Cấu hình nghiệp vụ](settings.md#tags) |
| Ticket mới được phân công cho ai | **Assignment rules**; xem [Cấu hình nghiệp vụ](settings.md#assignment-rules) |
| Thời hạn mở lại ticket, lời nhắc và tự động đóng ticket đang chờ khách hàng | **System settings › Ticket rules**; xem [Quy tắc ticket](ticket-rules.md) |
| Tên ứng dụng, logo, ngôn ngữ và giao diện mặc định | **System settings › Appearance** |
| Từng mức ảnh hưởng của khách hàng ánh xạ sang mức độ ưu tiên nào | **Manage** trên thẻ cổng khách hàng ở trang Connections; xem [Mức độ ưu tiên](tickets.md#priority) |
| Nội dung tin nhắn xác nhận tiếp nhận | Cài đặt của từng kênh; xem [Xác nhận tiếp nhận](settings.md#acknowledgements) |
| Những gì Agent biết về công ty, sản phẩm và chính sách của bạn | **Background** trên trang Agent; xem [Trang Agent](agents.md#basics) |
| Cách Agent làm việc và giọng điệu khi trả lời | **System settings › AI › Skills**; xem [Kỹ năng](agents.md#skills) |
| Năng lực nào đang bật và mức độ tự động trả lời | Danh sách năng lực trên trang Agent; xem [Tự động trả lời](auto-reply.md) |
| Ai được làm gì | **System settings › Roles & permissions**; xem [Vai trò và phân quyền](roles-and-permissions.md) |
| Ticket nào được đẩy vào các nhóm chat của đội bạn | **System settings › Ticket push**; xem [Ticket push](ticket-push.md) |
| Nội dung của trung tâm trợ giúp | **Knowledge** trên thanh bên; xem [Kho tri thức](knowledge.md) |

Sau khi chỉnh sửa một kỹ năng, hãy kiểm tra hiệu quả bằng [đánh giá](evaluations.md).

## Chỉnh sửa mã nguồn

Khi cần thêm trường mới, trang mới, kênh mới hoặc năng lực Agent mới, bạn sẽ cần chỉnh sửa mã nguồn. Chúng tôi khuyến nghị giao việc này cho một coding agent ngay trong thư mục NocoSupport; bạn chỉ cần nêu rõ mục tiêu nghiệp vụ, chẳng hạn:

- "Thêm trường 'Phiên bản bị ảnh hưởng' vào ticket để khách hàng có thể chọn khi gửi trên cổng khách hàng, đồng thời hiển thị trường đó trên trang ticket và trong danh sách."
- "Thêm một kênh kết nối với hệ thống live chat riêng của chúng tôi."
- "Bổ sung số lượng ticket mà mỗi nhân viên hỗ trợ đã xử lý vào Insights hằng tuần."

Agent sẽ đọc các quy ước trong `AGENTS.md` và `.agents/rules/`, tìm đúng những nơi cần sửa, đồng thời bổ sung migration, phân quyền, chuỗi dịch và bài kiểm thử. Để xem cấu trúc mã nguồn và các lệnh phổ biến, xem [Tổng quan phát triển](development.md).

Khi tự chỉnh sửa, hãy lưu ý những điểm sau:

- **Văn bản giao diện**: mọi chuỗi giao diện đều nằm trong `client/locales/` và phải được điền đủ cho cả 12 ngôn ngữ.
- **Phân quyền**: các đối tượng và thao tác nghiệp vụ mới phải được đăng ký trong trình chỉnh sửa vai trò với quyền mặc định phù hợp cho vai trò Agent và Supervisor.
- **Agent**: mọi nội dung viết cho khách hàng đều tuân theo kỹ năng `customer-voice`; một năng lực mới cần có kỹ năng, công tắc và bộ đánh giá riêng.
- **Dữ liệu**: nếu một bảng nghiệp vụ mới có dữ liệu mẫu, hãy đảm bảo bước xóa dữ liệu mẫu cũng bao phủ bảng đó.

## Giúp việc nâng cấp sau này dễ dàng hơn

Hãy đặt các tùy chỉnh vào các tệp mới bất cứ khi nào có thể, hạn chế sửa các tệp lớn của bản gốc (upstream) và ghi chú rõ lý do ở nơi bạn chỉnh sửa. Cách làm này giúp giảm thiểu xung đột khi hợp nhất các phiên bản mới của NocoSupport; xem [Nâng cấp](upgrading.md).
