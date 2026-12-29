---
title: "Triển khai từ mã nguồn"
description: "Build NocoSupport từ mã nguồn và triển khai lên máy chủ, thiết lập tài khoản quản trị, khóa mã hóa, địa chỉ công khai và chạy trên PostgreSQL hoặc MySQL."
---

Hãy triển khai từ mã nguồn khi bạn đã chỉnh sửa code của NocoSupport. Nếu không, [Triển khai bằng Docker](docker.md) sẽ đơn giản hơn nhiều.

## Build và triển khai

Bạn triển khai NocoSupport tương tự bất kỳ ứng dụng NocoBase nào khác; xem [Tổng quan triển khai production](../../manual/operations/deployment/overview.md). Cách được khuyến nghị là [Triển khai bằng PM2 (app-installer)](../../manual/operations/deployment/pm2.md); khi đặt sau Nginx hoặc một proxy khác, xem [Cấu hình reverse proxy và HTTPS](../../manual/operations/deployment/reverse-proxy.md). Bạn cũng có thể giao bước này cho coding agent.

Hệ thống vận hành chính thức nên khởi chạy trên cơ sở dữ liệu mới không có dữ liệu mẫu, vì vậy đừng đặt `APP_SAMPLE_DATA`. Nếu chạy bằng PostgreSQL hoặc MySQL, hãy thiết lập trước khi build; xem [Sử dụng PostgreSQL hoặc MySQL](#use-postgresql-or-mysql).

<span id="configure-before-going-live"></span>
## Cấu hình trước khi vận hành chính thức

Trước lần khởi chạy đầu tiên, hãy cấu hình các mục sau trong tệp `config.yml` của ứng dụng hoặc thông qua biến môi trường tương ứng:

- **Ngôn ngữ mặc định** (`i18n.defaultLocale` hoặc `APP_DEFAULT_LOCALE`): ngôn ngữ thành viên mới nhìn thấy lần đầu. Mặc định là tiếng Anh nếu bạn không thiết lập, chẳng hạn có thể đổi thành `zh-CN` cho tiếng Trung Giản thể.
- **Quản trị viên khởi tạo** (`users.initialAdmin`, hoặc `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` và `INITIAL_ADMIN_PASSWORD`): tài khoản dùng để đăng nhập lần đầu. Nhớ thay mật khẩu mẫu.
- **Khóa mã hóa** (`secrets.keys` hoặc `SECRETS_KEYS`): NocoSupport dùng khóa này để mã hóa khóa model, mật khẩu hộp thư và thông tin kết nối nền tảng đã lưu. Hãy thiết lập trước khi đưa vào vận hành, sao lưu an toàn và giữ nguyên khi nâng cấp. Nếu làm mất khóa, các thông tin xác thực này sẽ phải nhập lại từ đầu.
- **Địa chỉ công khai** (`app.publicOrigin` hoặc `APP_PUBLIC_ORIGIN`): địa chỉ công khai mà người khác dùng để truy cập hệ thống, không kèm đường dẫn con. Nếu thiếu mục này, thao tác lưu trên trình duyệt sẽ bị từ chối; liên kết tới bài viết trung tâm trợ giúp trong phản hồi và địa chỉ callback của từng nền tảng cũng phụ thuộc vào giá trị này.

Khôi phục mật khẩu trong cổng khách hàng, email thông báo và các tính năng tương tự cần một dịch vụ gửi email, được cấu hình tại `mail.providers` trong tệp `config.yml`.

<span id="use-postgresql-or-mysql"></span>
## Sử dụng PostgreSQL hoặc MySQL

Mặc định NocoSupport lưu dữ liệu bằng SQLite, đồng thời hỗ trợ PostgreSQL và MySQL (MariaDB sử dụng driver MySQL). Hãy chọn hệ cơ sở dữ liệu ngay trước lần khởi chạy đầu tiên: việc đổi sau đó không tự di chuyển dữ liệu, và cơ sở dữ liệu mới sẽ bắt đầu từ trạng thái trống.

1. Tạo một cơ sở dữ liệu trống và một tài khoản có quyền tạo bảng trong đó. Với MySQL, hãy dùng bộ ký tự `utf8mb4`.
2. Trong thư mục NocoSupport, tạo cấu hình cho cơ sở dữ liệu tương ứng:

   ```bash
   pnpm nocobase config init --dialect postgres   # hoặc mysql
   ```

   Bản build mặc định đóng gói sẵn driver SQLite và PostgreSQL; riêng với MySQL, lệnh trên còn đưa driver MySQL vào danh sách phụ thuộc được đóng gói khi build. Nếu `config.yml` đã tồn tại, cờ `--force` sẽ ghi đè tệp này cùng khóa mã hóa bên trong, vì vậy hãy thực hiện bước này trước khi lưu bất kỳ khóa bí mật nào.
3. Điền thông tin kết nối vào `config.yml` theo hướng dẫn tại [Kết nối cơ sở dữ liệu và dialect](../../develop/app/database/connections-and-dialects.md#postgresql), sau đó kiểm tra bằng lệnh `pnpm nocobase config check`. Trên máy chủ, các biến môi trường `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` và `DB_PASSWORD` sẽ ghi đè cấu hình trong `config.yml`.
4. Khởi chạy NocoSupport, hoặc build rồi triển khai. Lần khởi chạy đầu tiên sẽ tự động tạo các bảng dữ liệu.
