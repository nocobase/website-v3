---
title: "Triển khai bằng Docker"
description: "Cài đặt NocoSupport bằng trình cài đặt Docker, tùy chỉnh địa chỉ và cổng truy cập, tìm vị trí các tệp dữ liệu, cũng như nâng cấp hoặc gỡ bỏ hệ thống."
---

Trình cài đặt Docker chạy NocoSupport cùng PostgreSQL 16 trên Linux, macOS hoặc Windows trong WSL. Hệ thống yêu cầu Docker kèm Docker Compose v2.

## Lệnh cài đặt và các tùy chọn

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Các tùy chọn được truyền sau `sh -s --`, ví dụ `| sh -s -- --origin https://support.example.com`:

| Tùy chọn | Công dụng |
| --- | --- |
| `--origin <url>` | Địa chỉ người dùng mở NocoSupport, ví dụ `https://support.example.com`. Mặc định là `http://127.0.0.1:<port>`. Các liên kết tới bài viết trung tâm trợ giúp trong phản hồi và địa chỉ callback của từng nền tảng đều dùng giá trị này. |
| `--port <port>` | Cổng lắng nghe trên máy chủ. Mặc định là 13000, hoặc cổng trống kế tiếp nếu 13000 đang bận. |
| `--host <address>` | Địa chỉ công bố cổng. Mặc định là `127.0.0.1`, tức chỉ máy chủ mới tự truy cập được; đặt `0.0.0.0` để mở ra mạng ngoài. |
| `--lang zh-CN` | Hiển thị trình cài đặt và đặt ngôn ngữ mặc định của NocoSupport là tiếng Trung Giản thể. Mặc định là tiếng Anh. |
| `--sample-data` | Nạp sẵn [dữ liệu mẫu](demo-data.md) theo ngôn ngữ mặc định ở lần khởi chạy đầu tiên để trải nghiệm NocoSupport. Không dùng cho vận hành thực tế. |
| `--version <version>` | Chạy phiên bản chỉ định thay vì bản mới nhất, ví dụ `1.0.0-beta.96`. |
| `--dry-run` | Hiển thị các bước sẽ thực hiện mà không thay đổi gì trên hệ thống. |

Khi hoàn tất, trình cài đặt sẽ hiển thị địa chỉ truy cập, tài khoản quản trị (`admin` hoặc `admin@example.com`) và mật khẩu được tạo tự động. Mật khẩu này cũng được lưu trong `~/.nocosupport/.env`; hãy đổi mật khẩu sau khi đăng nhập. Trình cài đặt cũng tự tạo mật khẩu cơ sở dữ liệu và khóa mã hóa nên bạn không cần cấu hình thêm trước khi vận hành. Các tính năng như khôi phục mật khẩu trên cổng khách hàng và email thông báo cần thêm dịch vụ gửi mail, được cấu hình dưới mục `mail.providers` trong tệp `config/config.yml`.

## Truy cập từ máy tính khác

Mặc định chỉ bản thân máy chủ mới mở được NocoSupport. Để đội ngũ và khách hàng truy cập được từ bên ngoài, hãy đặt một reverse proxy như Nginx phía trước cổng dịch vụ và khai báo tên miền của bạn trong `--origin`; xem [Cấu hình reverse proxy và HTTPS](../../manual/operations/deployment/reverse-proxy.md). Nếu không dùng proxy, hãy chạy với `--host 0.0.0.0 --origin http://<địa chỉ máy chủ>:<port>`.

## Tệp cấu hình và dữ liệu

Toàn bộ tệp được lưu trong thư mục `~/.nocosupport`:

- `compose.yml`: cấu hình hai container, được ghi đè mỗi khi chạy lại trình cài đặt.
- `.env`: các thiết lập của trình cài đặt và mật khẩu sinh tự động. Để đổi một thiết lập, hãy chạy lại trình cài đặt kèm tùy chọn tương ứng.
- `config/config.yml`: tệp cấu hình của NocoSupport, bao gồm khóa mã hóa. Tệp chỉ được tạo một lần để bạn tự quản lý; sau mỗi lần chỉnh sửa, hãy chạy `docker compose -f ~/.nocosupport/compose.yml restart nocosupport`.
- `data/`: dữ liệu cơ sở dữ liệu và các tệp tải lên.
- `backups/`: các bản sao lưu của `data/` được chụp trước khi khởi chạy phiên bản mới, lưu tối đa 3 bản gần nhất.

Hãy sao lưu `.env` và `config/config.yml` cùng với `data/` vì mật khẩu cơ sở dữ liệu và khóa mã hóa nằm trong đó. Nếu mất khóa mã hóa, bạn sẽ phải nhập lại toàn bộ khóa model, mật khẩu hộp thư và thông tin kết nối nền tảng đã lưu trong NocoSupport.

## Các lệnh thường dùng

```bash
docker compose -f ~/.nocosupport/compose.yml logs -f nocosupport   # theo dõi nhật ký
docker compose -f ~/.nocosupport/compose.yml down                  # dừng dịch vụ
docker compose -f ~/.nocosupport/compose.yml up -d                 # khởi động lại
```

<span id="upgrade"></span>
## Nâng cấp

Chạy lại đúng lệnh cài đặt ban đầu:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Trình cài đặt sẽ tải phiên bản mới nhất, sao lưu `~/.nocosupport/data/` vào `~/.nocosupport/backups/` rồi khởi chạy phiên bản mới và tự động cập nhật cơ sở dữ liệu. Toàn bộ thiết lập, cấu hình, dữ liệu và các tùy chọn bạn đã truyền từ lần đầu đều được giữ nguyên.

Nếu muốn chuyển sang một phiên bản cụ thể, hãy thêm `--version`, ví dụ `| sh -s -- --version 1.0.0-beta.96`. Hệ thống sẽ giữ cố định ở phiên bản đó cho tới khi bạn chạy lại trình cài đặt với một `--version` khác; dùng `--version latest` để quay lại theo dõi các bản phát hành mới nhất.

Nếu bạn đã chỉnh sửa mã nguồn của NocoSupport, hãy nâng cấp theo hướng dẫn [Nâng cấp](upgrading.md).

## Gỡ bỏ

Chạy lệnh cài đặt kèm tham số `--uninstall`. Lệnh này xóa các container nhưng vẫn giữ lại thư mục `~/.nocosupport`; thêm `--purge` nếu muốn xóa sạch cả dữ liệu lẫn cấu hình.
