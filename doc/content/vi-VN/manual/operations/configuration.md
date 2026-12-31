---
title: Cấu hình ứng dụng
metaDescription: "Tìm hiểu những tham số triển khai NocoBase 3 bắt buộc cấu hình trong config.yml hoặc biến môi trường, các thiết lập hằng ngày có thể chỉnh trực tiếp trong System settings, cùng cách dùng khóa vận hành, lệnh CLI thường dùng và xoay vòng khóa chính secrets.keys."
---

NocoBase 3 bật sẵn kho lưu trữ cấu hình trong cơ sở dữ liệu theo mặc định (`config.store.type: database`). Khi triển khai hoặc điều chỉnh hạ tầng nền tảng, bạn chỉ cần thiết lập các tham số khởi động và hạ tầng thiết yếu trong tệp `config.yml` (hoặc biến môi trường) tại thư mục triển khai. Các thiết lập vận hành hằng ngày (giao diện, phương thức đăng nhập, thông báo, email và nhiều mục khác) có thể **chỉnh sửa trực tiếp trong System settings trên giao diện** mà không cần động vào tệp cấu hình.

## Những mục bắt buộc cấu hình trong `config.yml` (hoặc biến môi trường)

Các thiết lập dưới đây phải sẵn sàng trước khi khởi chạy hoặc thuộc tầng hạ tầng nền tảng. Bạn không thể thay đổi chúng từ giao diện quản trị; hãy ghi vào `config.yml` (hoặc truyền qua biến môi trường) và **khởi động lại ứng dụng** để thay đổi có hiệu lực.

### 1. Bắt buộc cho lần đưa lên production đầu tiên

| Mục cấu hình | Công dụng | Biến môi trường |
| --- | --- | --- |
| `server` | Địa chỉ lắng nghe HTTP (`host`, mặc định `127.0.0.1`) và cổng (`port`, mặc định `13000`) | `APP_SERVER_HOST`, `APP_SERVER_PORT` |
| `app.publicOrigin` | Giao thức, tên miền và cổng mà trình duyệt truy cập (**không gồm đường dẫn mount như `/main`**), dùng cho callback xác thực và kiểm tra origin; không khớp sẽ trả về `403 INVALID_ORIGIN` khi đăng nhập | `APP_PUBLIC_ORIGIN` (dùng `APP_BASE_PATH` cho đường dẫn mount) |
| `database` | Kết nối và hệ quản trị cơ sở dữ liệu mặc định (SQLite, PostgreSQL, MySQL, SQL Server, Oracle) | `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` |
| `secrets.keys` | Danh sách khóa mã hóa chính có đánh phiên bản (khóa đang hoạt động đứng đầu), dùng để dẫn xuất khóa phiên đăng nhập và niêm phong thông tin xác thực được lưu | `SECRETS_KEYS` |
| `users.initialAdmin` | Tài khoản quản trị viên ban đầu được tạo ở lần khởi chạy đầu tiên khi bảng người dùng đang trống (sửa lại sau này không đặt lại các tài khoản hiện có) | `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` |

Một đoạn `config.yml` cốt lõi tối thiểu tiêu biểu cho production có dạng như sau (hãy truyền mật khẩu qua biến môi trường thay vì lưu dưới dạng văn bản thuần):

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # Truyền mật khẩu thông qua biến môi trường DB_PASSWORD

secrets:
  keys:
    - version: 1
      key: "<khóa thập lục phân 64 ký tự được tạo bằng openssl rand -hex 32>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # Truyền mật khẩu ban đầu thông qua biến môi trường INITIAL_ADMIN_PASSWORD
```

> [!CAUTION] Phân biệt cú pháp `secrets.keys` giữa YAML và biến môi trường
> Trong `config.yml`, `secrets.keys` bắt buộc viết dưới dạng mảng đối tượng (`- version` / `key`) như ví dụ trên, không viết thành chuỗi `version:key`. Chỉ biến môi trường `SECRETS_KEYS` mới sử dụng các cặp `version:key` phân tách bằng dấu phẩy (ví dụ `SECRETS_KEYS=2:<new-key>,1:<old-key>`).

### 2. Cấu hình hạ tầng tùy chọn

Mô hình triển khai đơn node hoạt động ngay với các giá trị mặc định. Hãy bổ sung các mục sau vào `config.yml` khi cần cho môi trường production:

| Mục cấu hình | Khi nào cần cấu hình | Ghi chú |
| --- | --- | --- |
| `drive` | Lưu tệp đính kèm trên S3 hoặc Alibaba Cloud OSS | Mặc định dùng ổ đĩa cục bộ `storage/`; có thể thêm, sửa ổ đĩa và chọn ổ mặc định trên trang quản trị [Lưu trữ tệp](../foundation/file-storage.md) với hiệu lực ngay lập tức, hoặc cấu hình trong `config.yml` rồi khởi động lại |
| `logging` | Điều chỉnh số ngày lưu tệp log, dung lượng tệp tối đa hoặc định dạng console | `logging.level` có thể đổi trực tiếp qua CLI; xoay vòng tệp và định dạng đầu ra cần sửa `config.yml` rồi khởi động lại |
| `api` | Áp đặt giới hạn dung lượng body yêu cầu toàn cục, timeout hoặc giới hạn tần suất (rate limit) API | Kiểm soát `bodyLimit`, `timeout` và `rateLimit` (biến môi trường `API_BODY_LIMIT`, `API_TIMEOUT`) |
| `audit.transports` | Bật thu thập sự kiện kiểm toán | Mặc định tắt; cấu hình tệp `.jsonl` cục bộ (`driver: file`) hoặc kho kiểm toán cơ sở dữ liệu bản Enterprise (`driver: database`, xem [Nhật ký kiểm toán](../foundation/audit-logs.md)) |
| **Backend cụm dùng chung** | Vận hành mô hình triển khai đa instance có tính sẵn sàng cao | Bao gồm cấp phát `snowflake.workerId` theo từng node cùng các backend dùng chung Redis / RabbitMQ bản Enterprise (`caching`, `concurrency`, `jobs`, `queue`, `realtime`, `messageBroker`); xem [Triển khai cụm](cluster/overview.md) |

## Khởi tạo và chỉnh sửa `config.yml`

Quá trình tạo và khởi tạo ứng dụng sẽ sinh tệp `config.yml` kèm tệp mẫu tham khảo có chú thích `config.example.yml` tại thư mục gốc. Nếu thư mục triển khai chưa có tệp cấu hình, hãy chạy trình hướng dẫn khởi tạo:

```bash
# Chọn loại cơ sở dữ liệu theo chế độ tương tác, kiểm tra kết nối và sinh khóa chính secrets.keys đầu tiên
pnpm nocobase config init

# Môi trường không tương tác (container hoặc script): chỉ định trực tiếp hệ quản trị cơ sở dữ liệu
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

Hãy ghi nhớ bốn nguyên tắc sau khi duy trì tệp cấu hình:

- **Tuyệt đối không commit `config.yml` hay `.env` lên Git**: các tệp này thường chứa mật khẩu cơ sở dữ liệu và khóa chính. Chỉ giữ chúng trong thư mục triển khai của từng môi trường và chỉ commit `config.example.yml`.
- **YAML không tự giải mã `${VAR}`**: viết `${DB_PASSWORD}` trong `config.yml` sẽ bị đọc như một chuỗi ký tự thuần (`config check` sẽ phát cảnh báo). Để truyền giá trị từ môi trường, hãy đặt chúng vào `.env` / `.env.local` trong thư mục triển khai hoặc truyền trực tiếp biến môi trường tiến trình (thứ tự nạp `.env < .env.local < biến môi trường tiến trình`; `.env` hỗ trợ mở rộng `$VAR` / `${VAR}`).
- **Hỗ trợ đường dẫn tệp tùy chỉnh**: đặt `APP_CONFIG_FILE` để nạp tệp cấu hình từ đường dẫn khác (đường dẫn tương đối được tính từ thư mục gốc triển khai). Khi không đặt, NocoBase lần lượt tìm `config.yml`, `config.yaml`, `config.toml` và `config.json`. Trong các môi trường container tối giản hoặc PaaS, bạn có thể bỏ hẳn `config.yml` và cấu hình toàn bộ bằng biến môi trường.
- **Thay đổi tệp cần khởi động lại**: hãy khởi động lại ứng dụng sau khi chỉnh sửa `config.yml`, `.env` hoặc biến môi trường.

## Các thiết lập có thể chỉnh sửa trực tiếp trên UI (không cần sửa `config.yml`)

Khi ứng dụng đã chạy, các thiết lập hằng ngày của những phân hệ dưới đây được lưu mặc định vào kho lưu trữ cấu hình trong cơ sở dữ liệu. Quản trị viên có thể chỉnh sửa trực tiếp tại **System settings**. Thông tin xác thực được mã hóa tự động, từng trường hỗ trợ **Reset to default**, và mọi thay đổi tự động đồng bộ trên toàn bộ cụm đa instance (mặc định thăm dò mỗi 30 giây, không cần sửa tệp trên từng máy chủ):

| Trang trong System settings | Các thiết lập chỉnh sửa trực tuyến | Cách áp dụng thay đổi |
| --- | --- | --- |
| [Giao diện](../foundation/appearance.md) (`/settings/appearance`) | Tiêu đề ứng dụng, ngôn ngữ mặc định, logo / favicon / watermark, bảng màu và chủ đề mặc định, kiểu thanh bên và chân trang | Áp dụng ngay |
| [Xác thực](../foundation/authentication.md) (`/settings/authentication`) | Tự đăng ký, chính sách mật khẩu và đặt lại qua email, chính sách phiên đăng nhập, phương thức đăng nhập OAuth / SSO / LDAP | Tùy chọn thông thường áp dụng ngay; tùy chọn tầng thấp cần khởi động lại |
| [Khóa API](../foundation/api-keys.md) (`/settings/api-keys`) | Thời hạn tối đa và mặc định của khóa cá nhân, cho phép tùy chọn "Same as my permissions", số ngày nhàn rỗi tự động vô hiệu hóa | Áp dụng ngay |
| [Thông báo](../foundation/notifications.md) (`/settings/notifications`) | Thông báo trong ứng dụng, kênh email và bộ gửi thư dùng chung, webhook, SMS, kênh web push | Áp dụng ngay |
| [Hộp thư](../foundation/mail.md) (`/settings/mail`) | Nhà cung cấp Gmail / Microsoft 365 / IMAP / SMTP, chính sách đồng bộ và thiết lập tài khoản | Áp dụng ngay |
| [Tác vụ định kỳ](../foundation/schedules.md) (`/settings/automation/schedules`) | Số ngày lưu lịch sử chạy, số lượt chạy tối đa được giữ lại cho mỗi tác vụ và các chính sách liên quan | Áp dụng ngay (đổi backend lập lịch cần khởi động lại) |
| [CLI và MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Công tắc bật/tắt MCP Server toàn cục, chế độ chỉ đọc toàn cục và phạm vi phân hệ được mở | Áp dụng ngay |
| [Nhật ký kiểm toán](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Số ngày lưu nhật ký kiểm toán trong cơ sở dữ liệu | Áp dụng ngay |

## Kiểm soát nâng cao, lệnh thường dùng và bảo vệ khóa chính

### Thứ tự ưu tiên và khóa vận hành

Khi cùng một thiết lập được khai báo ở nhiều nơi, thứ tự ưu tiên luôn đi từ thấp nhất đến cao nhất:

```text
Mặc định trong code  <  config.yml  <  Chỉnh sửa trực tuyến của admin (cơ sở dữ liệu)  <  Biến môi trường
```

Ghi nhớ ba nguyên tắc cho công tác vận hành hằng ngày:

- **Biến môi trường khóa điều khiển trên UI**: khi container hoặc `.env` truyền một biến môi trường đã khai báo, giá trị này ghi đè cả `config.yml` lẫn các chỉnh sửa trực tuyến, đồng thời ô nhập tương ứng trong System settings tự động chuyển sang chỉ đọc.
- **Khóa từng mục cụ thể hoặc tắt hoàn toàn chỉnh sửa trên UI**: thêm các đường dẫn vào `config.locked` trong `config.yml` để ngăn quản trị viên chỉnh sửa các chuẩn tuân thủ trên UI. Với triển khai GitOps nghiêm ngặt không cho phép mọi chỉnh sửa trực tuyến, đặt `config.store.type` thành `none` (hoặc `APP_CONFIG_STORE=none`):

```yaml
config:
  store:
    type: database # Đặt thành none để tắt toàn bộ chỉnh sửa trực tuyến trên UI (vẫn giữ các bản ghi hiện có trong store)
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(Tắt `store` không xóa các giá trị ghi đè đã lưu trong cơ sở dữ liệu; chuyển lại sang `database` sẽ kích hoạt lại chúng. Để xóa hoàn toàn, hãy chạy `pnpm nocobase config store clear`.)*

- **Giữ tệp tĩnh đồng nhất giữa các instance**: tất cả node trong cụm phải dùng chung một tệp `config.yml` (hoặc cùng bộ biến môi trường tĩnh) và hoàn toàn giống nhau ở `secrets.keys`, chỉ truyền riêng `APP_CONFIG_NODE_ID` (và `SNOWFLAKE_WORKER_ID` ở chế độ thủ công) cho từng node.

### Các lệnh vận hành thường dùng

Chạy `pnpm nocobase ...` trong thư mục mã nguồn; trong thư mục bản dựng production (`dist/`), thay phần tiền tố bằng `node dist/cli/index.js ...`.

```bash
# 1. Kiểm tra sức khỏe trước khi khởi động lại (xác thực cú pháp, khóa bắt buộc, secret và kết nối DB ngoài SQLite)
pnpm nocobase config check
pnpm nocobase config check --connect      # Kiểm tra thêm kết nối SQLite
pnpm nocobase config check --no-connect   # Kiểm tra tĩnh ngoại tuyến không kết nối DB
pnpm nocobase config check --strict       # Trả về mã thoát khác 0 nếu có bất kỳ cảnh báo nào

# 2. Xử lý sự cố "sửa config.yml không có tác dụng" và kiểm tra biến môi trường
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # Liệt kê tất cả mục đã sửa trực tuyến
pnpm nocobase config env --missing-required       # Kiểm tra biến môi trường bắt buộc bị thiếu

# 3. Gán giá trị an toàn hoặc gỡ ghi đè trực tuyến để quay về đường cơ sở trong config.yml
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. Kiểm tra trạng thái đồng bộ cấu hình đa instance và độ lệch cấu hình
pnpm nocobase config status

# 5. Xuất, nhập hoặc xóa sạch kho cấu hình cơ sở dữ liệu (khuyến nghị xóa sau khi nhân bản DB sang môi trường khác)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### Bảo vệ và xoay vòng `secrets.keys`

> [!IMPORTANT] Luôn giữ nguyên các khóa chính hiện có trong quá trình nâng cấp và di chuyển
> Khi nâng cấp phiên bản hoặc di chuyển máy chủ, luôn bảo toàn `secrets.keys` đang dùng và không bao giờ ghi đè bằng `config init --force`. Thực hiện nghiêm ngặt bốn bước sau khi xoay vòng khóa chính:
>
> 1. Tạo một khóa thập lục phân 32 byte mới (`openssl rand -hex 32`), đặt ở vị trí **đầu tiên** trong `secrets.keys` với số phiên bản cao hơn, và **giữ lại khóa cũ ở phía sau**;
> 2. Chạy `pnpm nocobase secrets rotate --dry-run` để xem trước các mục cần mã hóa lại;
> 3. Chạy `pnpm nocobase secrets rotate` để mã hóa lại toàn bộ dữ liệu bí mật đang lưu bằng khóa mới (an toàn khi chạy lúc ứng dụng đang hoạt động; có thể tiếp tục nếu bị gián đoạn);
> 4. Chạy `pnpm nocobase secrets status` để xác nhận không còn mục nào dùng khóa cũ, sau đó mới gỡ bỏ khóa cũ.
>
> Thay đổi khóa chính đang hoạt động sẽ làm hết hiệu lực các phiên đăng nhập hiện tại, nên người dùng sẽ cần đăng nhập lại.

Nếu khôi phục bản sao lưu cơ sở dữ liệu sang một môi trường mới mà lúc khởi động ghi nhận lỗi `CONFIG_STORE_UNSEALABLE`, nghĩa là `secrets.keys` của môi trường mới không thể giải mã các thiết lập trực tuyến đã được niêm phong từ môi trường gốc:

- **Để giữ nguyên các thiết lập mã hóa gốc**: bổ sung khóa cũ của môi trường gốc vào `secrets.keys` rồi xoay vòng theo bốn bước ở trên;
- **Để bỏ các giá trị ghi đè trực tuyến cũ**: chạy `pnpm nocobase config store clear` để xóa ghi đè cũ, hoặc lưu lại các thiết lập bị ảnh hưởng trong System settings.

## Dùng coding agent để kiểm tra và chỉnh sửa cấu hình

Ngay trong thư mục mã nguồn ứng dụng hoặc thư mục triển khai, bạn có thể yêu cầu một coding agent cục bộ thực hiện kiểm tra chỉ đọc hoặc soạn thảo thay đổi cấu hình (luôn truyền mật khẩu và secret qua biến môi trường; tuyệt đối không dán trực tiếp vào prompt):

```prompt
Hãy chạy kiểm tra chỉ đọc đối với cấu hình hiện tại của ứng dụng: chạy config check, config list --status customized và config env --missing-required, sau đó tóm tắt mọi cảnh báo, biến còn thiếu hoặc mục đang chờ khởi động lại mà không chỉnh sửa config.yml hay cơ sở dữ liệu.
```

```prompt
Tôi muốn chuyển cơ sở dữ liệu production sang PostgreSQL và khóa audit.retentionDays cùng apiKeys.personalMaxDays để không cho chỉnh sửa trực tuyến trên UI. Hãy cung cấp bản diff config.yml tối giản và các bước xác minh, truyền mật khẩu qua biến môi trường thay vì ghi mật khẩu dạng văn bản thuần vào bất kỳ tệp nào.
```

## Tài liệu liên quan

- Quản lý nhận diện thương hiệu, giao diện và ngôn ngữ mặc định trên UI: [Giao diện](../foundation/appearance.md)
- Cấu hình lưu trữ đối tượng và chạy kiểm tra kết nối trên UI: [Lưu trữ tệp](../foundation/file-storage.md)
- Triển khai production và backend cụm dùng chung: [Triển khai production](deployment/overview.md), [Triển khai cụm](cluster/overview.md)
- Đầy đủ 29 mục cấu hình tích hợp sẵn, biến môi trường và từ điển mã lỗi: [Tài liệu tham khảo cấu hình](../../develop/reference/configuration.md), [Tài liệu tham khảo CLI](../../develop/reference/cli.md)
- Tìm hiểu sâu mô hình nạp 5 lớp và phát triển cấu hình tùy chỉnh: [Nạp cấu hình](../../develop/framework/configuration-loading.md), [Cấu hình server](../../develop/app/server/configuration.md)
