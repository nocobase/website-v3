---
title: Triển khai từ mã nguồn
description: Build NocoReach từ mã nguồn và triển khai lên máy chủ, đặt quản trị viên, khóa mã hóa và địa chỉ truy cập, và chạy trên PostgreSQL hoặc MySQL.
---

Hãy triển khai từ mã nguồn khi bạn đã thay đổi code của NocoReach. Nếu không, [Triển khai bằng Docker](docker.md) đơn giản hơn.

## Build và triển khai

NocoReach được triển khai như mọi ứng dụng NocoBase khác; xem [Tổng quan triển khai production](../../manual/operations/deployment/overview.md). Cách được khuyến nghị là [Triển khai bằng PM2 (app-installer)](../../manual/operations/deployment/pm2.md); khi chạy sau Nginx hoặc proxy khác, hãy xem [Cấu hình reverse proxy và HTTPS](../../manual/operations/deployment/reverse-proxy.md). Bạn cũng có thể giao việc này cho coding agent.

Hệ thống dùng thực tế bắt đầu với cơ sở dữ liệu mới không có dữ liệu mẫu, vì vậy không đặt `APP_SAMPLE_DATA`.

NocoReach chạy dưới dạng một tiến trình ứng dụng duy nhất. Không chạy nhiều tiến trình trên cùng một cơ sở dữ liệu, kể cả PostgreSQL hay MySQL.

## Cấu hình trước khi sử dụng

Đặt các mục sau trong `config.yml` của ứng dụng hoặc qua biến môi trường tương ứng:

- **Quản trị viên ban đầu** (`users.initialAdmin`, hoặc `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` và `INITIAL_ADMIN_PASSWORD`): tài khoản cho lần đăng nhập đầu tiên. Hãy đổi mật khẩu ví dụ.
- **Khóa mã hóa** (`secrets.keys`, hoặc `SECRETS_KEYS`): NocoReach dùng khóa này để mã hóa thông tin xác thực được lưu, chẳng hạn khóa model, ủy quyền Google và token của từng nguồn dữ liệu. Hãy đặt trước khi đưa hệ thống vào sử dụng và không thay đổi khi nâng cấp.
- **Địa chỉ truy cập** (`APP_PUBLIC_ORIGIN` và `APP_BASE_PATH`): tên miền và đường dẫn mà mọi người thực sự mở. Địa chỉ callback của ủy quyền Google được tạo từ đây, và agent cục bộ cũng kết nối qua địa chỉ này.

Máy chủ cần truy cập được các nguồn dữ liệu bạn kết nối. Nếu phải đi qua proxy, hãy xem [Proxy và truy cập ra ngoài](projects-network-schedules.md#proxy-and-outbound-access).

## Sử dụng PostgreSQL hoặc MySQL

NocoReach mặc định lưu dữ liệu trong SQLite và cũng chạy trên PostgreSQL và MySQL. Kiểm thử cơ sở dữ liệu trong kho mã dùng PostgreSQL 16 và MySQL 8.4. Hãy chọn cơ sở dữ liệu trước lần khởi chạy đầu tiên: việc đổi về sau không chuyển dữ liệu sang, và cơ sở dữ liệu mới bắt đầu ở trạng thái trống.

1. Tạo một cơ sở dữ liệu trống và một tài khoản có quyền tạo bảng trong đó. Với MySQL, dùng bộ ký tự `utf8mb4`.
2. Trong thư mục NocoReach, tạo cấu hình cho cơ sở dữ liệu đó:

   ```bash
   pnpm nocobase config init --dialect postgres   # hoặc mysql
   ```

   Nếu `config.yml` đã tồn tại, không tạo lại: chỉ thay đổi kết nối cơ sở dữ liệu và giữ nguyên `secrets.keys` ban đầu.
3. Điền kết nối trong `config.yml` theo hướng dẫn ở [Cấu hình kết nối cơ sở dữ liệu](../../develop/app/database/connections-and-dialects.md#postgresql), rồi kiểm tra bằng `pnpm nocobase config check`. Trên máy chủ, các biến môi trường `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` và `DB_SSL` ghi đè giá trị trong `config.yml`.
4. Khởi chạy NocoReach, hoặc build rồi triển khai. Các bảng được tạo trong lần khởi chạy đầu tiên.

Bản build đã bao gồm driver SQLite và PostgreSQL. Với MySQL, trước khi build hãy bảo đảm `@nocobase/db-mysql` nằm trong `dependencies` của `package.json`, không chỉ trong `devDependencies`.
