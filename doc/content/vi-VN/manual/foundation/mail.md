---
title: Hộp thư
metaDescription: "Kết nối Gmail, Microsoft 365 hoặc bất kỳ hộp thư IMAP/SMTP nào trong NocoBase với tính năng hẹn giờ gửi, gửi riêng từng người, đánh dấu việc cần làm, ghi chú và nhãn riêng tư, chữ ký và mẫu email theo bản ghi, Team mailboxes cùng khả năng soạn thư nháp bằng agent."
---

**Hộp thư** cho phép thành viên kết nối **Gmail / Google Workspace**, **Microsoft 365** hoặc bất kỳ hộp thư công việc **IMAP / SMTP** nào ngay trong ứng dụng, quản lý nhiều tài khoản trên cùng một không gian làm việc và hiển thị các chuỗi trao đổi với khách hàng ngay bên cạnh đơn hàng và tài khoản khách hàng. Quản lý được cấp quyền cũng có thể xem lịch sử trao đổi khách hàng của cả nhóm ở chế độ chỉ đọc trong **Team mailboxes**. Các thông báo một chiều từ hệ thống (lời mời, đặt lại mật khẩu, cảnh báo nghiệp vụ) được tách riêng sang [Thông báo](notifications.md).

- **Không gian làm việc cá nhân**: **Mailboxes** (`/main/mailboxes`)
- **Hộp thư nhóm**: **Team mailboxes** (`/main/mailboxes/team`)
- **Cài đặt tài khoản**: **Mail settings** (`/main/mailboxes/accounts`)
- **Quản trị hệ thống**: **System settings › Mailboxes** (`/main/settings/mail`)

## Khả năng cốt lõi

| Khả năng | Chức năng mang lại |
| --- | --- |
| **Nhiều nhà cung cấp và nhiều tài khoản** | Kết nối **Gmail / Google Workspace**, **Microsoft 365** hoặc bất kỳ máy chủ **IMAP / SMTP** nào; liên kết nhiều hộp thư cho mỗi người dùng và chuyển đổi tài khoản gửi hoặc bí danh ngay trong một hộp thư đến |
| **Đồng bộ có thể tiếp tục và đẩy thư thời gian thực** | Mốc đồng bộ được lưu theo từng trang nên khi khởi động lại sẽ tiếp tục mượt mà, không bị trùng lặp hay thiếu thư; Gmail và Microsoft 365 hỗ trợ Webhook push để nhận thư gần như tức thì |
| **Hẹn giờ gửi, gửi riêng và chống gửi trùng** | Hẹn giờ gửi từ phía máy chủ (có thể hủy trước lúc phát đi), dùng **Send separately** cho tối đa `100` người nhận mà họ không thấy địa chỉ của nhau, và gắn khóa lũy đẳng (idempotency key) cho mọi lượt gửi để thử lại không bao giờ gửi hai lần |
| **Chữ ký và mẫu email gắn bản ghi** | Lưu chữ ký và mẫu dùng lại kèm biến giữ chỗ theo trường dữ liệu (như `{{record.customer.name}}`), sẵn sàng mở soạn trực tiếp từ trang khách hàng hoặc đơn hàng |
| **Đánh dấu việc cần làm, ghi chú và nhãn riêng tư** | Gắn cờ **to-dos** cho thư cần theo dõi, thêm **ghi chú riêng tư** và phân loại bằng nhãn màu lưu hoàn toàn cục bộ — không đồng bộ ngược lên máy chủ mail và không hiển thị trong Team mailboxes |
| **Liên kết bản ghi và lọc theo `@domain`** | Lọc theo địa chỉ chính xác hoặc `@domain` để kéo toàn bộ chuỗi email của khách hàng thẳng vào trang chi tiết khách hàng và đơn hàng |
| **Hộp thư nhóm và soạn thư nháp bằng agent** | Cho phép quản lý xem chuỗi trao đổi khách hàng của nhóm ở chế độ chỉ đọc (vẫn giữ nguyên khi nhân sự nghỉ việc) và để [agent nghiệp vụ](business-agents.md) soạn sẵn thư trả lời dựa trên ngữ cảnh đơn hàng và tồn kho để chủ hộp thư rà soát rồi gửi |

## Không gian làm việc cá nhân

Sau khi quản trị viên cấu hình nhà cung cấp email và thành viên kết nối tài khoản trong **Mail settings**, mọi thao tác email hằng ngày đều diễn ra trong một không gian làm việc thống nhất:

![Không gian làm việc Hộp thư: 1 nút soạn thư và chuyển đổi tài khoản, 2 lối vào hộp thư nhóm và cài đặt, 3 tìm kiếm và lọc theo @domain, 4 xem chi tiết chuỗi thư và trả lời nhanh](https://static-docs.nocobase.com/v3/manual/foundation/mail-workspace-v2.webp)

1. **Soạn thư và chuyển đổi tài khoản**: Gom hộp thư đến và thư mục từ các tài khoản đã kết nối; chuyển đổi tài khoản gửi hoặc bí danh, tự động lưu bản nháp cục bộ, áp dụng chữ ký và mẫu email, cũng như kích hoạt **Scheduled send** hoặc **Send separately**.
2. **Lối vào hộp thư nhóm và cài đặt**: Chuyển nhanh sang **Team mailboxes**, **Mail settings** (tài khoản, chữ ký, mẫu, nhãn, hoạt động) và **Mail management** tùy theo phân quyền mà không làm mất bản nháp đang soạn.
3. **Tìm kiếm và lọc `@domain`**: Lọc theo địa chỉ email chính xác hoặc `@domain` (chẳng hạn `@acme-corp.example`) để liệt kê mọi chuỗi thư đã đồng bộ với khách hàng, tránh khớp nhầm các lần nhắc tên miền trong nội dung thư.
4. **Xem chuỗi thư và phân loại riêng tư**: Đọc chuỗi nhiều thư, trả lời hoặc chuyển tiếp, gắn cờ **to-dos**, thêm ghi chú riêng tư hoặc gắn nhãn màu. (Đồng bộ nền qua IMAP tải sẵn nội dung tối đa `2 MiB` và tải theo yêu cầu với thư lớn hơn đến `16 MiB`; IMAP không hỗ trợ đồng bộ bản nháp từ xa hoặc di chuyển thư giữa các thư mục.)

## Team mailboxes và ranh giới quyền riêng tư

**Team mailboxes** (`/main/mailboxes/team`) tổng hợp các thư đã đồng bộ từ các thành viên — bao gồm cả những tài khoản đã vô hiệu hóa (chưa xóa) để bàn giao công việc trơn tru:

- **Mặc định chỉ đọc**: Mở xem một chuỗi thư sẽ không làm thay đổi trạng thái đã đọc của chủ hộp thư và không có nút trả lời hay chuyển tiếp; hỗ trợ lọc theo thành viên, tài khoản, địa chỉ hoặc `@domain` và tải tệp đính kèm.
- **Dữ liệu riêng tư luôn được giữ kín**: Ghi chú cá nhân, việc cần làm, nhãn cục bộ và các thư mục không đồng bộ sẽ không bao giờ xuất hiện trong Team mailboxes.
- **Xử lý hàng loạt theo phân quyền**: Quyền chỉ đọc (`mail.team` View) cũng có thể cấp cho agent nghiệp vụ để tóm tắt lịch sử khách hàng. Các thao tác hàng loạt như đánh dấu đã đọc, gắn sao và lưu trữ chỉ xuất hiện khi được cấp quyền `mail.team` **Process**.

## Kết nối tài khoản và cài đặt cá nhân

Trong **Mail settings** (`/main/mailboxes/accounts`), mỗi thành viên tự quản lý tài khoản, chữ ký, mẫu email, nhãn và nhật ký gửi/đồng bộ của mình:

- **Kết nối tài khoản**: Chọn nhà cung cấp đang bật, đặt mốc ngày bắt đầu đồng bộ ban đầu (bắt buộc), hoàn tất xác thực OAuth hoặc nhập thông tin IMAP / SMTP, sau đó chọn **All folders** hoặc **Selected folders**.
- **Disable so với Remove**: **Disable** tạm dừng đồng bộ và ẩn hộp thư khỏi không gian cá nhân nhưng vẫn giữ lại lịch sử đã đồng bộ trong Team mailboxes. **Remove** xóa bản sao cục bộ và thông tin đăng nhập khỏi ứng dụng mà không đụng chạm tới thư trên máy chủ mail.
- **Kiểm tra sự cố gửi thư**: Theo dõi từng thư đơn lẻ, thư hẹn giờ và các lô gửi riêng trong mục **Activity**, thử gửi lại thư lỗi hoặc hủy thư đang chờ gửi. Với trạng thái **unknown**, hãy kiểm tra thư mục Sent của hộp thư gốc trước khi gửi lại.

## Nhà cung cấp và cài đặt quản trị

Quản trị viên cấu hình nhà cung cấp email, tham số đồng bộ toàn hệ thống và xem nhật ký tài khoản/đồng bộ/gửi thư tại **System settings › Mailboxes** (`/main/settings/mail`). **Màn hình quản trị chỉ hiển thị tình trạng kết nối và siêu dữ liệu — tuyệt đối không lộ tiêu đề email, nội dung thư hay khóa bí mật gốc.**

![System settings › Mailboxes hiển thị danh sách nhà cung cấp đã cấu hình, trạng thái và số lượng tài khoản đang kết nối](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-v2.webp)

- **Nhà cung cấp email**: Thêm **Gmail / Google Workspace** (OAuth kèm tùy chọn Pub/Sub push), **Microsoft 365** (Entra OAuth kèm tenant) hoặc **IMAP / SMTP** (xác minh TLS và cách lưu bản sao thư đã gửi). Thông tin đăng nhập được mã hóa bằng `secrets.keys`, hoặc khai báo trong `config.yml`.
- **Cấu hình vận hành**: Điều chỉnh chu kỳ đồng bộ tự động (mặc định `5` phút), kích thước lô (mặc định `100`), thời gian lưu nhật ký (mặc định `90` ngày) và **Real-time mail push** (yêu cầu HTTPS Webhook công khai và secret cho Gmail / Microsoft 365). Khi triển khai đa thực thể theo [mô hình cụm](../operations/cluster/overview.md), nên dùng hàng đợi Redis dùng chung (`MAIL_JOBS`).
- **Tách bạch phân quyền**: [Vai trò và phân quyền](roles-and-permissions.md) tách riêng `mail.workspace` (sử dụng / gửi), `mail.team` (xem / xử lý), `mail.admin` (xem / quản lý tác vụ) và `mail.settings` (sửa nhà cung cấp và cấu hình vận hành — quyền nhạy cảm). Quyền vận hành hệ thống được tách khỏi quyền đọc nội dung email của thành viên khác.

## Yêu cầu Coding Agent nhúng hộp thư vào trang nghiệp vụ

```prompt
Thêm mục "Email khách hàng" vào trang chi tiết Khách hàng và Đơn hàng để hiển thị các chuỗi email đã đồng bộ của thành viên hiện tại khớp với tên miền công ty của khách hàng, kèm nút soạn thư bằng mẫu đã điền sẵn thông tin đơn hàng và khách hàng. Giữ kín hộp thư của các đồng nghiệp khác.
```

## Tài liệu liên quan

- Lời mời hệ thống, đặt lại mật khẩu và cảnh báo sự kiện: [Thông báo](notifications.md)
- Gán phân quyền hộp thư cá nhân, nhóm và quản trị: [Vai trò và phân quyền](roles-and-permissions.md)
- Hàng đợi đa thực thể và cấu hình khóa cứng: [Cấu hình ứng dụng](../operations/configuration.md) · [Triển khai cụm](../operations/cluster/overview.md)
- Tài liệu dành cho nhà phát triển: [Phát triển › Service tokens](../../develop/reference/service-tokens.md)
