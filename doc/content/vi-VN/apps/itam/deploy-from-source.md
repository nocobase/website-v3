---
title: "Triển khai từ mã nguồn"
description: "Build NocoITAM từ mã nguồn và triển khai lên máy chủ, thiết lập ngôn ngữ, tài khoản quản trị, khóa mã hóa, địa chỉ truy cập, và chạy với PostgreSQL hoặc MySQL."
---

Hãy triển khai từ mã nguồn khi bạn đã chỉnh sửa code của NocoITAM. Nếu không, [Triển khai bằng Docker](docker.md) sẽ đơn giản hơn.

## Build và triển khai

Triển khai NocoITAM tương tự như mọi ứng dụng NocoBase khác; xem [Tổng quan triển khai production](../../manual/operations/deployment/overview.md). Cách được khuyến nghị là [Triển khai bằng PM2 (app-installer)](../../manual/operations/deployment/pm2.md); nếu đặt sau Nginx hoặc reverse proxy khác, hãy xem [Cấu hình reverse proxy và HTTPS](../../manual/operations/deployment/reverse-proxy.md). Bạn cũng có thể giao việc này cho một coding agent.

Hệ thống dùng cho vận hành thực tế phải khởi chạy trên cơ sở dữ liệu mới không có dữ liệu mẫu, vì vậy không đặt biến `APP_SAMPLE_DATA`. Nếu muốn chạy trên PostgreSQL hoặc MySQL, hãy thiết lập trước khi build; xem [Sử dụng PostgreSQL hoặc MySQL](#use-postgresql-or-mysql).

## Cấu hình trước khi đưa vào vận hành

Trước lần khởi chạy đầu tiên, hãy thiết lập các mục sau trong tệp `config.yml` của ứng dụng hoặc qua các biến môi trường tương ứng:

- **Ngôn ngữ mặc định** (`i18n.defaultLocale` hoặc `APP_DEFAULT_LOCALE`): ngôn ngữ dùng cho dữ liệu khởi tạo. Mặc định là tiếng Anh nếu bạn không thiết lập; đặt `zh-CN` để dữ liệu khởi tạo dùng tiếng Trung giản thể.
- **Quản trị viên ban đầu** (`users.initialAdmin`, hoặc `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` và `INITIAL_ADMIN_PASSWORD`): tài khoản dùng để đăng nhập lần đầu. Hãy thay mật khẩu mẫu bằng mật khẩu riêng của bạn.
- **Khóa mã hóa** (`secrets.keys` hoặc `SECRETS_KEYS`): NocoITAM dùng các khóa này để mã hóa khóa model và thông tin xác thực MDM đã lưu. Hãy thiết lập trước khi đưa vào vận hành, sao lưu an toàn và giữ nguyên khi nâng cấp. Nếu làm mất, bạn sẽ phải nhập lại toàn bộ các thông tin xác thực đó.
- **Địa chỉ công khai** (`app.publicOrigin` hoặc `APP_PUBLIC_ORIGIN`): địa chỉ truy cập vào hệ thống, không bao gồm phần đường dẫn. Nếu thiếu thiết lập này, trình duyệt sẽ bị từ chối khi lưu thay đổi.

<span id="use-postgresql-or-mysql"></span>
## Sử dụng PostgreSQL hoặc MySQL

NocoITAM lưu dữ liệu bằng SQLite theo mặc định, đồng thời hỗ trợ chạy trên PostgreSQL và MySQL (MariaDB dùng chung driver MySQL). Hãy chọn cơ sở dữ liệu trước lần khởi chạy đầu tiên: đổi sau đó sẽ không tự chuyển dữ liệu sang, và cơ sở dữ liệu mới sẽ bắt đầu hoàn toàn trống.

1. Tạo một cơ sở dữ liệu trống cùng tài khoản có quyền tạo bảng trong đó. Với MySQL, sử dụng bộ ký tự `utf8mb4`.
2. Trong thư mục NocoITAM, tạo cấu hình cho cơ sở dữ liệu đó:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   Bản build đi kèm sẵn driver SQLite và PostgreSQL; driver MySQL mặc định chỉ cài cho môi trường phát triển và kiểm thử, và `--dialect mysql` sẽ đồng thời chuyển nó vào nhóm phụ thuộc đi kèm bản build. Nếu tệp `config.yml` đã tồn tại, `--force` sẽ ghi đè tệp này cùng với các khóa mã hóa bên trong, nên hãy làm bước này trước khi lưu bất kỳ khóa nào.
3. Điền thông tin kết nối trong `config.yml` theo hướng dẫn tại [Kết nối cơ sở dữ liệu và dialect](../../develop/app/database/connections-and-dialects.md#postgresql), sau đó kiểm tra bằng lệnh `pnpm nocobase config check`. Trên máy chủ, các biến môi trường `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` và `DB_PASSWORD` sẽ ghi đè cấu hình trong `config.yml`.
4. Khởi chạy NocoITAM, hoặc build và triển khai ứng dụng. Lần khởi chạy đầu tiên sẽ tự động tạo các bảng dữ liệu.
