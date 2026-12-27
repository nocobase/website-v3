---
title: "Công ty và người liên hệ"
description: "Quản lý công ty khách hàng, người liên hệ và các dịch vụ mỗi công ty đã mua trong NocoSupport, cùng cách ghép người liên hệ với tài khoản trên các kênh chat."
---

NocoSupport được xây dựng cho doanh nghiệp có khách hàng là doanh nghiệp (B2B): mọi ticket đều thuộc về một công ty cùng một người liên hệ của công ty đó, và các mục tiêu xử lý của ticket tuân theo gói dịch vụ mà công ty đã mua. Mở **Customers** trên thanh bên; các tab trên cùng cho phép chuyển qua lại giữa **Companies** và **Contacts**.

## Công ty

Mỗi hồ sơ công ty lưu thông tin cơ bản của khách hàng: tên đầy đủ, tên viết tắt, loại hình (trực tiếp, đối tác, nhà phân phối hoặc khác), ngành nghề, quốc gia hoặc khu vực, thành phố và địa chỉ, website, LinkedIn, doanh thu hằng năm, quy mô nhân sự, mô tả, người phụ trách và logo.

- **Status**: **Active** hoặc **Inactive**. Email từ công ty ở trạng thái không hoạt động sẽ không tự động tạo thành ticket mà được giữ lại để nhân viên hỗ trợ xử lý, đồng thời người liên hệ của công ty đó không thể đăng nhập cổng khách hàng.
- **Share tickets**: khi bật, các người liên hệ của công ty có thể xem cả ticket do đồng nghiệp mình gửi trên [cổng khách hàng](customer-portal.md), bên cạnh ticket của chính họ.

Mỗi dòng trong danh sách công ty hiển thị số ticket đang mở, được tô màu theo mức độ nghiêm trọng nhất: đỏ nếu có ticket vi phạm SLA, vàng hổ phách nếu có ticket sắp quá hạn. Di chuột lên số lượng để xem chi tiết số ticket vi phạm, sắp quá hạn và khẩn cấp. Danh sách cũng hiển thị gói dịch vụ hiện tại của công ty, kèm ghi chú khi dịch vụ sắp hết hạn hoặc đã hết hạn.

Trang chi tiết công ty gồm các tab **Contacts**, **Services**, **Tickets**, **Tasks** và **Attachments**.

![Trang chi tiết công ty hiển thị danh sách ticket và thông tin của công ty](https://static-docs.nocobase.com/v3/apps/support/company.webp)

<span id="contacts"></span>
## Người liên hệ

Người liên hệ là những cá nhân tại công ty khách hàng gửi yêu cầu hỗ trợ cho bạn, gồm thông tin: họ tên, công ty, số điện thoại, email, chức danh, người phụ trách và tình trạng còn công tác hay không. Mỗi công ty có thể chỉ định một **Primary contact**, được đánh dấu sao bên cạnh tên.

Trong danh sách người liên hệ cũng như danh sách liên hệ của một công ty, bấm vào số điện thoại hoặc địa chỉ email để sao chép nhanh.

Mục **Channels** trong chi tiết người liên hệ liệt kê danh tính của họ trên từng nền tảng chat. Khi có người nhắn trong nhóm chat lần đầu, hệ thống sẽ tìm người liên hệ có tên khớp trong công ty đó và tự tạo người liên hệ mới nếu chưa có. Nếu ghép nhầm, bạn có thể bấm **Let go** để gỡ rồi chọn **Match** để ghép lại đúng người liên hệ.

Để cho phép người liên hệ đăng nhập vào [cổng khách hàng](customer-portal.md), hãy bật **Portal sign-in** cho người đó.

<span id="services-a-company-buys"></span>
## Dịch vụ công ty đã mua

Tại tab **Services** trên trang chi tiết công ty, hãy ghi nhận các dịch vụ mà công ty đã mua: chọn một dịch vụ từ [danh mục dịch vụ](services-and-sla.md), sau đó điền **Start date** và **End date**.

Trạng thái dịch vụ tự động cập nhật theo ngày hiệu lực: **Not started**, **Active**, **Expiring soon** (hết hạn trong vòng 30 ngày) và **Expired**. Hai dịch vụ không thể có thời gian hiệu lực chồng lấn nhau.

Ticket mới sẽ áp dụng SLA theo dịch vụ đang hiệu lực của công ty; nếu không có dịch vụ nào đang hiệu lực, hệ thống sẽ dùng dịch vụ mặc định. Nhân viên hỗ trợ cũng có thể chọn lại dịch vụ khác cho từng ticket riêng lẻ.

Mặc định, nhân viên hỗ trợ có quyền xem dịch vụ của công ty, còn quản lý có quyền thêm, sửa và xóa.

## Xóa dữ liệu

Quản lý có thể xóa công ty và người liên hệ; nhân viên hỗ trợ chỉ có quyền tạo và chỉnh sửa. Với công ty không còn hợp tác, bạn có thể chuyển sang trạng thái **Inactive** thay vì xóa để vẫn lưu giữ toàn bộ ticket và lịch sử tin nhắn.
