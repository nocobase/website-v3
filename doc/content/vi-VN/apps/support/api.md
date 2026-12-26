---
title: "Truy cập API"
description: "Cho phép hệ thống riêng của khách hàng tạo ticket qua API của NocoSupport, gửi tin nhắn với tư cách khách hàng, đọc phản hồi cùng tệp đính kèm của đội hỗ trợ và nhận thông báo thay đổi qua webhook. Mỗi quyền truy cập thuộc về một công ty."
---

Một số khách hàng muốn gửi ticket ngay từ hệ thống riêng của họ, chẳng hạn thêm mục "liên hệ hỗ trợ nhà cung cấp" vào hệ thống ERP hoặc cổng nội bộ. **API access** cung cấp cho các khách hàng này một bộ endpoint: tạo ticket, gửi tin nhắn với tư cách một liên hệ của khách hàng, cũng như đọc phản hồi và tải tệp đính kèm.

## Tạo quyền truy cập

Trong nhóm **Ticket channels** của **System settings › Connections**, mở **API access**, nhấp để thêm mới, nhập tên hệ thống đối tác và chọn công ty sở hữu. Sau khi lưu, khóa API sẽ hiển thị **duy nhất một lần này**; hãy bàn giao cho đội ngũ lập trình của hệ thống đối tác để lưu trữ an toàn. Về sau, danh sách chỉ hiển thị vài ký tự đầu của khóa cùng thời điểm sử dụng gần nhất.

Mỗi quyền truy cập thuộc về một công ty duy nhất và chỉ truy cập được những ticket do chính công ty đó tạo qua API. Quyền truy cập này không thể xem ticket từ cổng khách hàng, email hay do nhân viên nhập thủ công, cũng như mọi tính năng dành cho nhân viên. Khi công ty chuyển sang trạng thái ngừng hoạt động, các quyền truy cập của công ty đó sẽ ngừng hoạt động.

![Trang API access liệt kê quyền truy cập của hai hệ thống khách hàng cùng bảng ánh xạ mức độ ảnh hưởng sang mức ưu tiên](https://static-docs.nocobase.com/v3/apps/support/api-access.webp)

## Các endpoint

Gửi khóa API trong header `x-api-key` của request. Mỗi request ghi dữ liệu cũng mang theo header `Idempotency-Key`; nếu cùng một khóa được gửi lại trong vòng 24 giờ, hệ thống sẽ trả về kết quả của lần gọi đầu tiên để tránh tạo trùng ticket.

| Endpoint | Mục đích |
| --- | --- |
| `POST /api/integration/tickets` | Tạo ticket cho một liên hệ, có thể kèm mã số bên hệ thống đối tác `externalId` và mức độ ảnh hưởng `impact` |
| `GET /api/integration/tickets` | Liệt kê danh sách ticket, hỗ trợ lọc theo thời gian cập nhật hoặc `externalId` |
| `GET /api/integration/tickets/:id` | Đọc thông tin một ticket |
| `GET /api/integration/tickets/:id/messages` | Đọc danh sách tin nhắn |
| `POST /api/integration/tickets/:id/messages` | Gửi tin nhắn với tư cách liên hệ của ticket |
| `POST /api/integration/files` | Tải tệp đính kèm lên để tham chiếu khi tạo ticket hoặc gửi tin nhắn |
| `GET /api/integration/files/:id` | Tải xuống tệp đính kèm của ticket hoặc tin nhắn |

Các endpoint chỉ trả về những thông tin mà khách hàng được phép xem: trạng thái ticket (đang xử lý, đang chờ bạn, đã giải quyết, đã đóng), tin nhắn của khách hàng và phản hồi của đội bạn. Ghi chú nội bộ, người phụ trách, SLA và tác vụ không bao giờ được trả về. Tin nhắn gửi qua API hoạt động giống hệt tin nhắn khách hàng gửi trên cổng khách hàng: đưa ticket đang chờ khách hàng quay lại trạng thái xử lý và mở lại ticket đã giải quyết nếu còn trong thời hạn mở lại.

Tài liệu tham chiếu đầy đủ các trường nằm trong tài liệu API của ứng dụng tại `<application address>/api/swagger/docs`.

## Giới hạn tần suất

Mặc định, mỗi quyền truy cập được thực hiện tối đa 300 lượt đọc, 60 lượt ghi và 30 lượt tải tệp mỗi phút. Nếu vượt ngưỡng, hệ thống trả về mã 429 kèm header `Retry-After`, và hệ thống đối tác chỉ cần chờ rồi thử lại. Cột **Last refused** trên trang API access hiển thị các request bị giới hạn tần suất. Các ngưỡng giới hạn này có thể điều chỉnh qua biến môi trường của máy chủ.

## Webhook

Hệ thống đối tác có thể đăng ký nhận sự kiện thay đổi thay vì phải gửi truy vấn định kỳ (polling). Bạn thiết lập webhook trong menu thao tác của quyền truy cập: nhập địa chỉ nhận, chọn các sự kiện cần gửi và bật công tắc. Khóa ký (signing secret) chỉ hiển thị duy nhất một lần vào lần lưu đầu tiên.

| Sự kiện | Thời điểm gửi |
| --- | --- |
| `ticket.created` | Công ty tạo một ticket mới qua API |
| `ticket.statusChanged` | Trạng thái hiển thị cho khách hàng thay đổi |
| `message.created` | Khách hàng gửi tin nhắn hoặc đội của bạn gửi phản hồi |
| `ping` | Bạn nhấp nút kiểm tra trong phần cài đặt |

Thông báo webhook chỉ mang theo mã số ticket và mã số tin nhắn chứ không chứa nội dung chi tiết; khi nhận được, hệ thống đối tác sẽ gọi các endpoint tương ứng để đọc dữ liệu. Mỗi thông báo đều được ký bằng signing secret, và hệ thống đối tác cần xác minh chữ ký cũng như dấu thời gian (timestamp). Thông báo gửi thất bại sẽ được tự động thử lại 8 lần trong khoảng từ 1 phút đến 12 giờ; sau đó bạn có thể gửi lại thủ công trong phần cài đặt. Địa chỉ nhận bắt buộc phải là địa chỉ `https` công khai.
