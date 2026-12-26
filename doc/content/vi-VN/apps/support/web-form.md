---
title: "Biểu mẫu web"
description: "Biểu mẫu web của NocoSupport là trang công khai không cần tài khoản: khách truy cập điền tên, email, công ty và câu hỏi, nhân viên hỗ trợ xác nhận để tạo ticket và cuộc trao đổi tiếp tục qua email. Bạn có thể dẫn liên kết hoặc nhúng trực tiếp vào website."
---

**Web form** cho phép cả những người chưa có tài khoản cổng khách hàng gửi câu hỏi: đây là một trang "liên hệ hỗ trợ" công khai nơi khách truy cập điền **Name**, **Email**, **Company**, **Subject** và **How can we help?** rồi gửi đi. Biểu mẫu này không hỗ trợ tệp đính kèm.

![Biểu mẫu web công khai với các trường tên, email, công ty, tiêu đề và nội dung câu hỏi](https://static-docs.nocobase.com/v3/apps/support/web-form.webp)

## Mở biểu mẫu

Trong nhóm **Ticket channels** của **System settings › Connections**, mở **Web form**:

1. Trong **Form settings**, chọn **Mailbox that answers**. Người điền biểu mẫu chỉ nhận được phản hồi qua email, vì vậy hãy [kết nối hộp thư hỗ trợ](mail.md#connect-a-support-mailbox) trước.
2. Bật **Open the form**. Mặc định biểu mẫu đang đóng.
3. Tùy chọn: bật **Acknowledgement**: ngay khi một yêu cầu từ biểu mẫu trở thành ticket, thư xác nhận sẽ được gửi tới người gửi từ hộp thư đã chọn, trong đó `{{number}}` được thay bằng mã số ticket.

**Address of the form** có dạng `<application address>/support-request`; bạn có thể gắn liên kết này trên website hoặc các trang trợ giúp của mình. Mục **Embed in a web page** cung cấp một đoạn mã HTML để bạn dán vào trang web, và biểu mẫu sẽ hiển thị ngay tại vị trí đó. Khi được nhúng, biểu mẫu không hiển thị logo NocoSupport và ngôn ngữ tự động đi theo trình duyệt của khách truy cập.

## Xử lý yêu cầu từ biểu mẫu

Nội dung khách gửi trước tiên trở thành một **yêu cầu biểu mẫu** và xuất hiện tại **Support › Channels › Web form** trên thanh điều hướng:

- Mọi yêu cầu đều nằm trong mục **Waiting** cho đến khi nhân viên hỗ trợ xác nhận: chọn **Create ticket** (chọn hoặc tạo công ty và liên hệ) hoặc **Set aside**. Trước khi được xác nhận, hệ thống không gửi email nào và Agent cũng không xử lý yêu cầu đó.
- Khi địa chỉ email thuộc về một liên hệ của công ty đang hoạt động, yêu cầu sẽ hiển thị sẵn liên hệ và công ty đó. Vì biểu mẫu không xác minh địa chỉ email, hãy kiểm tra xem yêu cầu có phù hợp với họ hay không trước khi tạo ticket.

Các yêu cầu đã xử lý và đã gác lại lần lượt nằm ở mục **Processed** và **Set aside**. Nếu lỡ gác lại nhầm, bạn có thể nhấp **Process again** để đưa yêu cầu trở về **Waiting**.

Ticket tạo ra sẽ có kênh là **Web form**, và cuộc trao đổi tiếp tục qua email; khách hàng chỉ cần trả lời trực tiếp email nhận được. Xem [Email](mail.md).

Biểu mẫu có cơ chế chống gửi spam: khi có quá nhiều lượt gửi liên tiếp, khách truy cập sẽ thấy thông báo "Too many requests have come in. Please try again later." (quá nhiều yêu cầu gửi đến, vui lòng thử lại sau).
