---
title: "Triển khai từ mã nguồn"
description: "Build NocoCRM từ mã nguồn và triển khai lên máy chủ, cấu hình tài khoản quản trị và khóa mã hóa, cũng như vận hành trên PostgreSQL hoặc MySQL."
---

Hãy triển khai từ mã nguồn khi bạn đã chỉnh sửa code của NocoCRM. Nếu không, [Triển khai bằng Docker](docker.md) sẽ đơn giản hơn nhiều.

## Build và triển khai

Bạn triển khai NocoCRM giống như bất kỳ ứng dụng NocoBase nào khác; xem [Tổng quan triển khai production](../../manual/operations/deployment/overview.md). Cách được khuyến nghị là [Triển khai bằng PM2 (app-installer)](../../manual/operations/deployment/pm2.md); nếu chạy sau Nginx hoặc một proxy khác, xem [Cấu hình reverse proxy và HTTPS](../../manual/operations/deployment/reverse-proxy.md). Bạn cũng có thể giao toàn bộ việc này cho một coding agent.

Hệ thống dùng cho vận hành thực tế cần khởi tạo trên một cơ sở dữ liệu mới không có dữ liệu mẫu, vì vậy không đặt biến `APP_SAMPLE_DATA`. Nếu chạy trên PostgreSQL hoặc MySQL, hãy thiết lập cơ sở dữ liệu trước khi build; xem [Dùng PostgreSQL hoặc MySQL](#use-postgresql-or-mysql).

## Cấu hình trước khi vận hành chính thức

Thiết lập các mục sau trong tệp `config.yml` của ứng dụng hoặc thông qua các biến môi trường tương ứng:

- **Quản trị viên ban đầu** (`users.initialAdmin`, hoặc `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` và `INITIAL_ADMIN_PASSWORD`): tài khoản dùng để đăng nhập lần đầu. Hãy thay mật khẩu ví dụ bằng mật khẩu riêng.
- **Khóa mã hóa** (`secrets.keys`, hoặc `SECRETS_KEYS`): NocoCRM dùng khóa này để mã hóa các thông tin xác thực lưu trong hệ thống như API key của model, token hộp thư và token WhatsApp. Hãy thiết lập trước khi đưa vào vận hành và giữ nguyên không thay đổi khi nâng cấp.

<span id="use-postgresql-or-mysql"></span>
## Dùng PostgreSQL hoặc MySQL

Mặc định NocoCRM lưu dữ liệu trong SQLite và cũng hỗ trợ PostgreSQL và MySQL (MariaDB dùng chung driver MySQL). Hãy chọn cơ sở dữ liệu trước lần khởi chạy đầu tiên: đổi cơ sở dữ liệu về sau sẽ không tự chuyển dữ liệu cũ sang, và cơ sở dữ liệu mới sẽ bắt đầu hoàn toàn trống.

1. Tạo một cơ sở dữ liệu trống cùng tài khoản có quyền tạo bảng trong đó. Với MySQL, sử dụng bộ ký tự `utf8mb4`.
2. Trong thư mục NocoCRM, tạo tệp cấu hình cho loại cơ sở dữ liệu tương ứng:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   Bản build mặc định đã kèm driver SQLite và PostgreSQL; driver MySQL vốn chỉ cài cho môi trường phát triển và kiểm thử, nên cờ `--dialect mysql` cũng sẽ đưa driver này vào danh sách gói phụ thuộc của bản build. Nếu `config.yml` đã tồn tại, cờ `--force` sẽ ghi đè tệp này cùng toàn bộ khóa mã hóa bên trong, do đó hãy chạy bước này trước khi lưu bất kỳ khóa bí mật nào.
3. Điền thông tin kết nối vào `config.yml` theo hướng dẫn tại [Kết nối cơ sở dữ liệu và dialect](../../develop/app/database/connections-and-dialects.md#postgresql), sau đó kiểm tra bằng lệnh `pnpm nocobase config check`. Trên máy chủ, các biến môi trường `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` và `DB_PASSWORD` sẽ ghi đè cấu hình trong `config.yml`.
4. Khởi chạy NocoCRM, hoặc build rồi triển khai. Hệ thống sẽ tự tạo các bảng dữ liệu trong lần khởi động đầu tiên.
