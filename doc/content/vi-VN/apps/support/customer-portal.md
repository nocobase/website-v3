---
title: "Cổng khách hàng"
description: "Cổng khách hàng của NocoSupport: nơi khách hàng gửi, theo dõi và xác nhận giải quyết ticket trực tuyến, cùng cách cấp quyền đăng nhập, đặt lại mật khẩu và tắt truy cập cho người liên hệ."
---

**Customer portal** là trang web dành riêng cho khách hàng của bạn: người liên hệ đăng nhập vào đây để gửi ticket, theo dõi tiến độ, trao đổi với đội hỗ trợ và xác nhận khi sự cố đã được giải quyết. Cổng này nằm ngay trong cùng ứng dụng đội ngũ của bạn đang dùng, tại địa chỉ `<địa chỉ ứng dụng>/portal`, ví dụ `https://support.example.com/main/portal`.

## Khách hàng có thể làm gì

- **Gửi ticket**: điền **Subject** và **How can we help?**, chọn mức **Impact** (chỉ mình tôi, một số đồng nghiệp, hoạt động kinh doanh bị gián đoạn hoặc chưa rõ) và đính kèm tệp nếu cần. Mức độ tác động sẽ quyết định mức độ ưu tiên ban đầu của ticket; xem [Mức độ ưu tiên](tickets.md#priority).
- **Xem danh sách ticket**: mục **Mine** liệt kê các ticket do chính họ gửi; nếu công ty đã bật **Share tickets**, họ sẽ thấy thêm mục **My company's**. Khách hàng có thể lọc theo trạng thái và người gửi, cũng như sắp xếp theo hoạt động mới nhất hoặc thời điểm gửi mới nhất.
- **Theo dõi và trao đổi**: ticket có câu trả lời mới được gắn nhãn **New reply**, còn trang chủ hiển thị số lượng ticket đang chờ khách hàng phản hồi. Khi khách hàng trả lời trên ticket, tin nhắn sẽ xuất hiện ngay trên dòng thời gian của ticket.
- **Xác nhận đã giải quyết**: khi vấn đề đã xong, họ bấm **Mark as resolved**. Sau khi ticket chuyển sang đã giải quyết, một phản hồi trong khoảng thời gian cho phép mở lại sẽ mở lại ticket; ticket đã đóng sẽ không thể trả lời thêm.
- **Tài khoản và mật khẩu**: tự đổi mật khẩu của mình.

Trang chủ cũng hiển thị mục **Support services** của công ty kèm thời hạn hiệu lực tương ứng.

Khách hàng nhìn thấy bộ trạng thái đơn giản hơn so với đội ngũ của bạn: **In progress**, **Waiting for you**, **Resolved** và **Closed**; xem [Trạng thái](tickets.md#statuses). Ghi chú nội bộ, người phụ trách và SLA đều không hiển thị cho khách hàng.

![Cổng khách hàng nơi khách hàng xem danh sách ticket, các gói dịch vụ đã mua và số lượng ticket](https://static-docs.nocobase.com/v3/apps/support/portal.webp)

## Cấp quyền đăng nhập cho người liên hệ

Cổng khách hàng không cho phép tự đăng ký. Đội của bạn sẽ mở tài khoản cho từng người liên hệ:

1. Bật **Portal sign-in** cho người liên hệ. Người liên hệ cần có địa chỉ email, vẫn đang công tác và thuộc một công ty đang hoạt động.
2. Địa chỉ email của người liên hệ chính là tên đăng nhập. Hệ thống tạo một **Initial password** và chỉ hiển thị duy nhất một lần; hãy gửi mật khẩu này cho khách hàng qua kênh an toàn.
3. Sau khi đăng nhập, khách hàng có thể đổi mật khẩu tại **Account and password**.

Khi quên mật khẩu, khách hàng có thể tự khôi phục từ trang đăng nhập (yêu cầu đã cấu hình dịch vụ gửi email), hoặc đội bạn có thể bấm **Reset password** trên hồ sơ người liên hệ. Khi khách hàng không còn cần truy cập nữa, hãy tắt **Portal sign-in**. Tài khoản cổng khách hàng không thể xóa mà chỉ có thể tắt quyền truy cập.

Nếu tài khoản thành viên nội bộ mở `/portal`, hệ thống sẽ hiển thị "This page is for customers"; ngược lại, tài khoản khách hàng cũng không thể mở các trang nội bộ của đội ngũ.

## Bật và tắt cổng khách hàng

Trên thẻ **Customer portal** tại **System settings › Connections**, công tắc **Turn on the support portal** điều khiển toàn bộ cổng khách hàng và mặc định đang bật. Bạn cũng có thể thiết lập bảng ánh xạ [Priority by impact](tickets.md#priority) trong mục **Manage** trên thẻ này.

## Trung tâm trợ giúp

**Help center** không yêu cầu đăng nhập và nằm tại địa chỉ `<địa chỉ ứng dụng>/help`. Khách hàng có thể tìm kiếm và đọc các bài viết hướng dẫn mà bạn xuất bản; xem [Trung tâm trợ giúp](knowledge.md#help-center). Những khách hàng không muốn dùng tài khoản cũng có thể gửi câu hỏi thông qua [biểu mẫu web](web-form.md).
