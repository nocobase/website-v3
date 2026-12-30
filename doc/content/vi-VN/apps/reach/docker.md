---
title: Triển khai bằng Docker
description: Cài đặt NocoReach bằng trình cài đặt Docker, tùy chỉnh địa chỉ và cổng, tìm hiểu vị trí các tệp dữ liệu, nâng cấp và gỡ bỏ.
---

Trình cài đặt Docker khởi chạy NocoReach cùng PostgreSQL 16 trên Linux, macOS hoặc Windows trên WSL. Hệ thống yêu cầu Docker đi kèm Docker Compose v2.

## Lệnh cài đặt và các tùy chọn

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Các tùy chọn được đặt sau `sh -s --`, ví dụ `| sh -s -- --origin https://reach.example.com`:

| Tùy chọn | Tác dụng |
| --- | --- |
| `--origin <url>` | Địa chỉ người dùng mở NocoReach, chẳng hạn `https://reach.example.com`. Mặc định là `http://127.0.0.1:<port>`. |
| `--port <port>` | Cổng lắng nghe trên máy chủ. Mặc định là 13000, hoặc cổng trống kế tiếp nếu 13000 đã được dùng. |
| `--host <address>` | Địa chỉ mạng để mở cổng. Mặc định là `127.0.0.1` nên chỉ bản thân máy chủ truy cập được; dùng `0.0.0.0` để mở cho toàn mạng. |
| `--lang zh-CN` | Dùng tiếng Trung giản thể cho thông báo của trình cài đặt và ngôn ngữ mặc định của NocoReach. Mặc định là tiếng Anh. |
| `--sample-data` | Nạp [dữ liệu mẫu](demo-data.md) trong lần khởi chạy đầu tiên để dùng thử NocoReach. Không dùng cho môi trường thực tế. |
| `--version <version>` | Chạy đúng phiên bản chỉ định thay vì bản mới nhất, ví dụ `1.0.0-beta.103`. |
| `--dry-run` | Hiển thị các thao tác sẽ thực hiện mà không thay đổi bất cứ thứ gì. |

Khi hoàn tất, trình cài đặt hiển thị địa chỉ truy cập, tài khoản quản trị viên (`admin` hoặc `admin@example.com`) và mật khẩu tạo tự động. Mật khẩu này cũng được lưu trong `~/.nocoreach/.env`; hãy đổi mật khẩu sau khi đăng nhập. Trình cài đặt đồng thời tạo sẵn mật khẩu cơ sở dữ liệu và khóa mã hóa, nên bạn không cần thiết lập thêm gì trước khi đưa vào sử dụng.

## Truy cập từ máy tính khác

Mặc định chỉ bản thân máy chủ mới mở được NocoReach. Để đội ngũ của bạn truy cập từ bên ngoài, hãy đặt một reverse proxy như Nginx phía trước cổng này và truyền tên miền vào `--origin`; xem [Cấu hình reverse proxy và HTTPS](../../manual/operations/deployment/reverse-proxy.md). Nếu không dùng proxy, hãy dùng `--host 0.0.0.0 --origin http://<server address>:<port>`.

Trước khi kết nối Google hoặc [môi trường thực thi](agents.md#runtimes), hãy đặt `--origin` thành địa chỉ sẽ dùng lâu dài: Google sẽ chuyển về địa chỉ này sau khi cấp quyền, và tác nhân AI cục bộ cũng nhận tác vụ qua địa chỉ đó.

## Tệp cấu hình và dữ liệu

Mọi thứ đều nằm trong thư mục `~/.nocoreach`:

- `compose.yml`: định nghĩa hai container, được ghi đè lại mỗi lần chạy trình cài đặt.
- `.env`: các thiết lập của trình cài đặt và các mật khẩu được tạo tự động. Để đổi một thiết lập, chỉ cần chạy lại trình cài đặt với tùy chọn tương ứng.
- `config/config.yml`: tệp cấu hình của NocoReach, bao gồm cả các khóa mã hóa. Tệp này chỉ được tạo một lần và bạn có thể tự chỉnh sửa về sau; sau mỗi lần chỉnh sửa, hãy chạy `docker compose -f ~/.nocoreach/compose.yml restart nocoreach`.
- `data/`: chứa cơ sở dữ liệu và các tệp tải lên.
- `backups/`: các bản sao lưu của `data/` được tạo trước khi khởi chạy phiên bản mới, giữ tối đa 3 bản gần nhất.

Hãy lưu giữ `.env` và `config/config.yml` đi cùng với `data/`, vì mật khẩu cơ sở dữ liệu và các khóa mã hóa đều nằm trong hai tệp này.

## Các lệnh thường dùng

```bash
docker compose -f ~/.nocoreach/compose.yml logs -f nocoreach   # follow the logs
docker compose -f ~/.nocoreach/compose.yml down              # stop
docker compose -f ~/.nocoreach/compose.yml up -d             # start again
```

<span id="upgrade"></span>
## Nâng cấp

Chạy lại chính lệnh cài đặt ban đầu:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Trình cài đặt sẽ tải phiên bản mới nhất, sao lưu `~/.nocoreach/data/` sang `~/.nocoreach/backups/` rồi khởi chạy phiên bản mới, đồng thời tự động cập nhật cơ sở dữ liệu khi khởi động. Các thiết lập, cấu hình, dữ liệu cũng như các tùy chọn bạn đã truyền ở lần đầu đều được giữ nguyên.

Nếu muốn chuyển sang một phiên bản cụ thể, hãy thêm `--version`, ví dụ `| sh -s -- --version 1.0.0-beta.103`. Bản cài đặt sẽ giữ nguyên ở phiên bản đó cho đến khi bạn chạy lại trình cài đặt với một `--version` khác; dùng `--version latest` để quay lại theo dõi bản mới nhất.

Nếu bạn đã chỉnh sửa mã nguồn NocoReach, hãy nâng cấp theo hướng dẫn tại [Nâng cấp và hợp nhất mã nguồn gốc](upgrading.md).

## Gỡ bỏ

Chạy lệnh cài đặt kèm tham số `--uninstall`. Thao tác này xóa các container nhưng vẫn giữ lại `~/.nocoreach`; thêm `--purge` nếu bạn muốn xóa sạch cả dữ liệu và cấu hình.
