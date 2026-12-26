---
title: "Email"
description: "Kết nối hộp thư hỗ trợ với NocoSupport qua Gmail, Microsoft 365 hoặc IMAP/SMTP: email khách hàng trở thành ticket, phản hồi quay về đúng ticket gốc, còn những email hệ thống chưa thể phân bổ sẽ được tạo ticket hoặc bỏ qua thủ công."
---

Sau khi kết nối hộp thư hỗ trợ (ví dụ `support@example.com`) với NocoSupport, email từ khách hàng sẽ trở thành ticket, email trả lời của khách hàng sẽ quay về đúng ticket gốc, và các phản hồi nhân viên hỗ trợ viết trên ticket sẽ được gửi đi từ chính hộp thư này.

<span id="connect-a-support-mailbox"></span>
## Kết nối hộp thư hỗ trợ

Trong nhóm **Ticket channels** của **System settings › Connections**, mở **Email** và thêm hộp thư hỗ trợ của bạn:

- **Gmail** hoặc **Microsoft 365**: cấp quyền theo hướng dẫn trên màn hình.
- **IMAP/SMTP**: điền máy chủ và cổng IMAP/SMTP, chọn có dùng TLS xuyên suốt hay không, cùng tên đăng nhập và mật khẩu. Với mục **Sent copies**, hãy chọn máy chủ email hay NocoSupport sẽ lưu bản sao thư đã gửi: phản hồi của khách hàng được khớp vào ticket dựa trên các email đã gửi đi, nên nếu máy chủ của bạn không tự lưu thư gửi qua SMTP, hãy chọn NocoSupport.

Hệ thống kiểm tra thư mới mỗi 15 giây. Mỗi hộp thư hỗ trợ còn có thể cấu hình thêm:

| Thiết lập | Mô tả |
| --- | --- |
| **Sender display name** | Tên người gửi mà khách hàng nhìn thấy trên các email họ nhận được |
| Giá trị mặc định cho ticket mới | Dịch vụ, mức ưu tiên và thẻ mặc định cho ticket mới |
| **Ignored senders** | Email từ các địa chỉ hoặc tên miền này sẽ không tạo ticket |
| **Send an acknowledgement for new tickets** | Tự động gửi thư xác nhận ngay khi một ticket mới được tạo; xem [Thư xác nhận](settings.md#acknowledgements) |

Mục **Mail activity** liệt kê các email hộp thư này đã nhận và đã gửi, kèm cách mỗi email được xử lý.

## Cách email trở thành ticket

- **Email mới**: khi người gửi là một liên hệ thuộc công ty đang hoạt động, email sẽ trở thành một ticket mới của liên hệ đó.
- **Email phản hồi**: khi email trả lời một thư thuộc ticket có sẵn, hoặc tiêu đề chứa mã số ticket, email sẽ được đưa vào dòng thời gian của ticket đó. Một ticket đã giải quyết nếu nhận được phản hồi trong thời hạn mở lại sẽ tự động mở lại.
- **Cc**: các địa chỉ Cc trong email được ghi nhận lại và giữ nguyên khi bạn trả lời.

Các email gửi từ địa chỉ tự động như `noreply` và `mailer-daemon`, hoặc có tiêu đề đánh dấu trả lời tự động hay thư trả lại (bounce), sẽ được tự động lọc bỏ và không tạo ticket.

<span id="waiting-mail"></span>
## Email chờ xử lý

Những email hệ thống chưa chắc chắn cách xử lý sẽ được chuyển vào **Support › Channels › Mail** trên thanh điều hướng để nhân viên hỗ trợ quyết định. Các lý do thường gặp gồm:

- Không rõ người gửi: địa chỉ email không thuộc bất kỳ liên hệ nào.
- Liên hệ không còn làm việc, hoặc công ty đang ở trạng thái ngừng hoạt động.
- Email mà thư này đang trả lời không có trong hệ thống, ví dụ khách hàng trả lời một email gửi từ hộp thư cá nhân, hoặc mã số ticket trong tiêu đề không tồn tại.
- Mã số ticket trong tiêu đề và chuỗi trả lời của email trỏ tới hai ticket khác nhau.
- Ticket gốc đã quá thời hạn cho phép mở lại.

Chọn một email để thực hiện:

- **Create ticket**: chọn **Add to ticket** (thêm vào ticket có sẵn) hoặc **Create a new ticket** (tạo ticket mới). Chọn công ty và liên hệ; khi người gửi chưa phải là liên hệ có sẵn, bạn có thể tạo **New contact** hoặc thêm địa chỉ email này vào một liên hệ đã có.
- **Ignore mail**: chọn phạm vi **Ignore**: chỉ bỏ qua email này, bỏ qua mọi email từ địa chỉ này hoặc bỏ qua mọi email từ tên miền này. Email bị bỏ qua sẽ chuyển sang mục "Ignored", và bạn có thể xử lý lại bất cứ lúc nào.

Các email gặp lỗi trong quá trình xử lý sẽ tự động được thử lại ở mỗi chu kỳ kiểm tra thư mới, và bạn cũng có thể nhấp **Retry** thủ công.

![Danh sách email chờ xử lý, mỗi email hiển thị rõ lý do chưa trở thành ticket](https://static-docs.nocobase.com/v3/apps/support/pending-mail.webp)

## Phản hồi

Khi nhân viên hỗ trợ trả lời trên một ticket, email sẽ được gửi từ hộp thư hỗ trợ này vào đúng chuỗi email gốc, và khách hàng chỉ cần trả lời lại email đó. Phản hồi gửi thất bại sẽ được đánh dấu trên ticket để có thể gửi lại, đồng thời người phản hồi nhận được thông báo (**Reply not delivered**).

Khi một hộp thư hỗ trợ bị vô hiệu hóa, các ticket thuộc hộp thư đó không còn gửi được phản hồi qua email nữa và khung trả lời sẽ hiển thị thông báo rõ ràng.
