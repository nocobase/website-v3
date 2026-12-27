---
title: Cấu hình ứng dụng
metaDescription: "Bắt đầu từ tệp config.yml được tạo khi cài đặt, tìm hiểu kho cấu hình runtime (config.store.type=database), các thiết lập có thể chỉnh sửa trực tuyến, mô hình ưu tiên 4 lớp, khóa vận hành, lệnh CLI và xoay vòng secrets.keys."
---

Cấu hình ứng dụng quyết định cách NocoBase 3 vận hành — từ kết nối cơ sở dữ liệu, khóa mã hóa chính, lưu trữ tệp, giao diện, phương thức đăng nhập cho đến kênh thông báo. Hướng dẫn này đi theo đúng trình tự bạn sẽ gặp sau khi cài đặt một ứng dụng.

## Cài đặt và tệp config.yml

Khi bạn tạo và khởi tạo một ứng dụng, NocoBase tự sinh tệp `config.yml` ở thư mục gốc của dự án (đi kèm tệp mẫu có chú thích đầy đủ `config.example.yml`). Nếu tệp bị thiếu, hãy chạy `pnpm nocobase config init` để tạo mới.

Các mục bạn thường thao tác nhất trong `config.yml` gồm:

| Mục cấu hình | Công dụng |
| --- | --- |
| `app.publicOrigin` | Giao thức, tên miền và cổng công khai mà trình duyệt truy cập (không gồm đường dẫn mount như `/main`), dùng cho callback và các liên kết |
| `database` | Loại cơ sở dữ liệu mặc định và thông tin kết nối (SQLite, PostgreSQL, MySQL, v.v.); bắt buộc có trước lần khởi chạy đầu tiên |
| `secrets.keys` | Các khóa chính dùng để dẫn xuất khóa phiên (session) và mã hóa những cấu hình nhạy cảm được lưu trữ |
| `users.initialAdmin` | Tài khoản quản trị viên ban đầu, chỉ được tạo khi bảng người dùng còn trống (sửa lại sau này không đặt lại người dùng hiện có) |
| `drive` | Ổ đĩa lưu trữ tệp — mặc định là `storage/` cục bộ, hoặc S3 / Alibaba Cloud OSS trên production (xem [Lưu trữ tệp](../foundation/file-storage.md)) |
| `logging` / `api` | Mức log và xoay vòng tệp log, giới hạn kích thước body yêu cầu, timeout và giới hạn tần suất (rate limit) |
| `config` | Kho cấu hình runtime, khóa chỉ đọc `config.locked` và các thiết lập đồng bộ đa instance |

Khi chỉnh sửa `config.yml`, hãy ghi nhớ ba nguyên tắc:

- **Tuyệt đối không commit lên Git**: `config.yml` thường chứa mật khẩu cơ sở dữ liệu và khóa chính; chỉ giữ tệp này tại đúng môi trường triển khai.
- **YAML không tự giải mã `${VAR}`**: Viết `${DB_PASSWORD}` trong `config.yml` sẽ bị hiểu là chuỗi ký tự thuần. Để truyền giá trị từ môi trường, hãy đặt trực tiếp biến môi trường được khai báo (chạy `pnpm nocobase config env` để xem danh sách tên biến hỗ trợ).
- **Kiểm tra hợp lệ trước khi khởi động lại**: Thay đổi ở tầng khởi động yêu cầu khởi động lại ứng dụng; hãy chạy `pnpm nocobase config check` trước để kiểm tra cú pháp, quy tắc và kết nối cơ sở dữ liệu.

## Bật kho cấu hình runtime

Nếu chỉ dùng `config.yml`, mỗi lần đổi tiêu đề ứng dụng, tùy chọn đăng nhập hay kênh email bạn đều phải sửa tệp trên máy chủ và khởi động lại. Để quản trị viên có thể **chỉnh sửa cấu hình trực tuyến** — lưu bền vững qua các lần khởi động lại và đồng bộ giữa các instance — NocoBase sử dụng kho cấu hình runtime (runtime configuration store).

Các template chính thức đã đăng ký sẵn `@nocobase/app-plugin-config` cùng kết nối cơ sở dữ liệu mặc định, nên **`database` được bật sẵn theo mặc định**. Với các bản dựng tùy chỉnh hoặc khi muốn khai báo tường minh, bạn cấu hình trong `config.yml`:

```yaml
config:
  store:
    type: database # Mặc định đang bật; đặt thành none để tắt chỉnh sửa trực tuyến
```

Bạn cũng có thể bật/tắt bằng biến môi trường `APP_CONFIG_STORE=database` hoặc `APP_CONFIG_STORE=none`. Một số điểm cần lưu ý:

- **Thông tin bí mật được mã hóa tự động**: Các giá trị nhạy cảm lưu trực tuyến (mật khẩu SMTP, secret của OAuth, khóa riêng web-push) đều được mã hóa bằng `secrets.keys` trước khi ghi vào cơ sở dữ liệu và được che đi trên giao diện cũng như đầu ra CLI. Do đó hãy cấu hình đầy đủ và sao lưu `secrets.keys`.
- **Đồng bộ đa instance**: Khi một instance lưu thay đổi, các instance khác sẽ cập nhật phiên bản mới thông qua cơ chế thăm dò mặc định mỗi 30 giây (`config.sync.pollIntervalMs`), hoặc nhận tức thì nếu đã cấu hình bộ thông báo dùng chung (`config.notifier.adapter`).
- **Trung tâm cấu hình bên ngoài**: Ngoài kho `database` dựng sẵn, các plugin có thể đăng ký backend bên ngoài như Nacos hoặc Consul.
- **Tắt đi không làm mất dữ liệu đã lưu**: Chuyển `config.store.type` sang `none` chỉ tạm dừng áp dụng các giá trị ghi đè trực tuyến và quay về đọc `config.yml`, không xóa các bản ghi trong cơ sở dữ liệu — bật lại sẽ kích hoạt ngay. Để xóa vĩnh viễn, chạy `pnpm nocobase config store clear`.

## Các thiết lập có thể chỉnh sửa trực tuyến

Khi kho cấu hình được bật, mỗi tính năng sẽ quản lý các thiết lập cho phép ghi của riêng mình ngay trong trang System settings tương ứng, tuân theo đúng phân quyền truy cập của tính năng đó:

| Trang trong System settings | Cho phép chỉnh sửa trực tuyến | Cách áp dụng thay đổi |
| --- | --- | --- |
| [Giao diện](../foundation/appearance.md) (`/settings/appearance`) | Tiêu đề ứng dụng, ngôn ngữ mặc định, logo / favicon / watermark, bảng màu & chủ đề mặc định, bố cục thanh bên & chân trang | Áp dụng ngay |
| [Xác thực](../foundation/authentication.md) (`/settings/authentication`) | Bật/tắt đăng ký và đăng nhập bằng email/mật khẩu, đặt lại mật khẩu, các bộ xác thực OAuth / SSO / LDAP | Tùy chọn thông thường áp dụng ngay; tùy chọn tầng thấp cần khởi động lại |
| [Khóa API](../foundation/api-keys.md) (`/settings/api-keys`) | Thời hạn tối đa/mặc định của khóa cá nhân, tùy chọn "cùng quyền như tôi", số ngày nhàn rỗi tự động vô hiệu hóa | Áp dụng ngay |
| [Thông báo](../foundation/notifications.md) (`/settings/notifications`) | Hộp thư đến trong ứng dụng, kênh email & bộ gửi thư, webhook, SMS và kênh web-push | Áp dụng ngay |
| [Hộp thư](../foundation/mail.md) (`/settings/mail`) | Nhà cung cấp thư (OAuth / IMAP / SMTP), chu kỳ đồng bộ và thiết lập xử lý theo lô | Áp dụng ngay |
| [Tác vụ định kỳ](../foundation/schedules.md) (`/settings/automation/schedules`) | Số ngày lưu lịch sử chạy và số lần chạy tối đa cho mỗi lịch trình | Áp dụng ngay (đổi backend cần khởi động lại) |
| [CLI và MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Bật ứng dụng thành máy chủ MCP, giới hạn yêu cầu và danh sách công cụ được phép | Áp dụng ngay |
| [Nhật ký kiểm toán](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Số ngày lưu nhật ký kiểm toán | Áp dụng ngay |

Một số thiết lập cho phép ghi nhưng không có trang cấu hình riêng (chẳng hạn `logging.level` hoặc `concurrency.default`) cũng có thể cập nhật trực tuyến qua `pnpm nocobase config set`. Mọi giá trị ghi đè trực tuyến đều có thể hoàn nguyên bất cứ lúc nào bằng nút **Reset to default** trên giao diện hoặc lệnh `pnpm nocobase config unset <path>` — **không cố xóa ghi đè bằng cách lưu một chuỗi rỗng**.

## Các lớp cấu hình và thứ tự ưu tiên

Khi giá trị mặc định trong code, `config.yml`, kho cấu hình runtime (Store) và biến môi trường cùng tồn tại, sơ đồ dưới đây cho thấy cách chúng xếp chồng và lớp nào chiếm ưu tiên cao nhất:

::figure config-layers | Các lớp cấu hình và quyền sở hữu trong NocoBase 3

### Bốn lớp cấu hình và ba bậc quyền

Các lớp được gộp từ **trái sang phải (từ ưu tiên thấp nhất đến cao nhất)**, lớp đứng sau ghi đè lớp đứng trước:

1. **Giá trị mặc định trong code (`server/config/*.ts`)**: Định nghĩa mặc định dựng sẵn và phân loại mọi khóa cấu hình vào một trong ba bậc (người vận hành chỉ có thể siết chặt quyền, không bao giờ nới lỏng được):
   - **Bootstrap (Khởi tạo)**: Cần có trước khi kết nối cơ sở dữ liệu (`database`, `secrets`, `server`, `config`, `snowflake`) — **không bao giờ cho chỉnh sửa trực tuyến**;
   - **Read-only (Chỉ đọc — mặc định)**: Thiết lập triển khai tĩnh (`app.publicOrigin`, `drive`, `api`) — chỉ cấu hình qua `config.yml` hoặc biến môi trường;
   - **Writable (Cho phép ghi)**: Được phép thay đổi khi ứng dụng đang chạy thông qua UI hoặc CLI khi Store được bật.
2. **`config.yml`**: Đường cơ sở triển khai do đội ngũ vận hành quản lý. Chứa các khóa bootstrap, chỉ đọc và có thể chứa thêm giá trị nền cho các khóa cho phép ghi.
3. **Store (mặc định là `database`, hoặc backend từ plugin bên ngoài)**: Lớp phủ runtime chỉ lưu **đúng các khóa cho phép ghi thực sự được thay đổi trực tuyến**. Khi đặt lại (reset) hoặc gỡ bỏ (unset), giá trị sẽ quay về lấy từ `config.yml` hoặc mặc định trong code.
4. **Biến môi trường (`ENV`)**: Mức ưu tiên cao nhất — ghi đè cả `config.yml` lẫn Store (lý tưởng để bơm secret vào container hoặc ghi đè khẩn cấp). Hệ thống chỉ đọc các tên biến được khai báo tường minh, và các trường bị ghi đè bởi ENV sẽ hiển thị ở trạng thái chỉ đọc trên UI.

*(Lưu ý: các lệnh CLI ngoại tuyến cũng có thể áp dụng một lớp ghi đè `runtime` tạm thời cho riêng tiến trình đó và không bao giờ lưu xuống đĩa.)*

### Hai chế độ triển khai: phân tách và tĩnh hoàn toàn

- **Chế độ phân tách (mặc định, khuyên dùng)**: Giữ `config.store.type: database`. Đội vận hành quản lý cơ sở dữ liệu, khóa chính, lưu trữ và cấu hình khởi động trong `config.yml` (hoặc biến môi trường container), còn quản trị viên điều chỉnh giao diện, đăng nhập, thông báo và email ngay trực tuyến với cơ chế mã hóa tự động và đồng bộ đa instance.
- **Chế độ tĩnh hoàn toàn (tùy chọn)**: Đặt `config.store.type: none` (hoặc `APP_CONFIG_STORE=none`). Phù hợp với quy trình GitOps nghiêm ngặt không cho phép thay đổi lúc chạy — mọi tùy chỉnh nằm trọn trong `config.yml` và biến môi trường, có hiệu lực khi khởi động lại và không bao giờ lệch cấu hình.

Trong các môi trường container hoặc PaaS tối giản, bạn cũng có thể bỏ hẳn `config.yml` và khởi chạy hoàn toàn bằng biến môi trường kết hợp cùng Store.

### Khóa vận hành, ghi đè biến môi trường và xử lý sự cố

- **Khóa các khóa cho phép ghi (`config.locked`)**: Để ngăn quản trị viên chỉnh sửa trực tuyến một số thiết lập nhất định, hãy liệt kê đường dẫn khóa trong `config.yml`:

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

Các trường bị khóa sẽ chuyển sang chỉ đọc trên cả UI lẫn khi ghi vào Store.

- **Tại sao thay đổi trong `config.yml` không có tác dụng?** Nguyên nhân phổ biến nhất là kho `database` đang giữ một giá trị ghi đè trực tuyến hoặc có biến môi trường đang ghi đè. Hãy chạy lệnh kiểm tra giải trình để xem giá trị ở từng lớp và lớp nào đang thắng:

```bash
pnpm nocobase config get logging.level --explain
```

Nếu Store đang ghi đè đường cơ sở của bạn, hãy chạy `pnpm nocobase config unset logging.level --target store` để quay về dùng giá trị trong `config.yml`.

- **Lưu ý cho môi trường đa instance**: Không duy trì mỗi máy chủ một tệp `config.yml` riêng — hãy chia sẻ cùng một tệp `config.yml` (hoặc cùng bộ biến môi trường) cho cả cụm, chỉ truyền riêng các biến định danh từng instance (`APP_CONFIG_NODE_ID`, `SNOWFLAKE_WORKER_ID`) và để Store dùng chung lo phần đồng bộ thay đổi runtime.

## Các lệnh CLI thường dùng và xoay vòng khóa

Chạy `pnpm nocobase ...` trong dự án mã nguồn (hoặc `node dist/cli/index.js ...` trong gói bản dựng production):

```bash
# 1. Kiểm tra trước khi khởi chạy (quy tắc cấu hình, trường bắt buộc và kết nối DB)
pnpm nocobase config check

# 2. Xem giá trị hiệu lực/nguồn gốc và kiểm tra biến môi trường bắt buộc còn thiếu
pnpm nocobase config get <path> --explain
pnpm nocobase config env --missing-required

# 3. Chỉnh sửa hoặc hoàn nguyên an toàn (--target auto tự đưa khóa cho phép ghi vào Store, khóa khác vào config.yml)
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. Kiểm tra trạng thái đồng bộ đa instance, các thay đổi chờ khởi động lại và độ lệch cấu hình
pnpm nocobase config status

# 5. Xuất, nhập hoặc xóa sạch Store runtime (nên xóa sau khi nhân bản DB sang môi trường khác)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **Xoay vòng `secrets.keys`**: Đặt khóa mới có số phiên bản cao hơn (tạo bằng `openssl rand -hex 32`) lên vị trí đầu tiên trong `secrets.keys` đồng thời **giữ lại khóa cũ** (dạng biến môi trường: `SECRETS_KEYS=2:<new>,1:<old>`). Chạy `pnpm nocobase secrets rotate --dry-run`, sau đó chạy `pnpm nocobase secrets rotate` để mã hóa lại toàn bộ dữ liệu bí mật đang lưu, rồi xác minh bằng `pnpm nocobase secrets status` trước khi gỡ bỏ khóa cũ. Đổi khóa hiện hành sẽ làm hết hiệu lực các phiên đang hoạt động, vì vậy người dùng sẽ cần đăng nhập lại.

Nếu khi khôi phục cơ sở dữ liệu sang môi trường khác mà log báo `CONFIG_STORE_UNSEALABLE`, nghĩa là `secrets.keys` của môi trường đích không thể giải mã các giá trị được niêm phong ở nơi khác — hãy khôi phục lại khóa gốc rồi tiến hành xoay vòng, hoặc ghi đè/xóa bằng `config set --target store --from-env` hay `config store clear`.

## Tài liệu liên quan

- Chỉnh sửa nhận diện thương hiệu và ngôn ngữ mặc định trực tuyến: [Giao diện](../foundation/appearance.md)
- Cấu hình ổ đĩa cục bộ và lưu trữ đối tượng (object storage): [Lưu trữ tệp](../foundation/file-storage.md)
- Triển khai production và thiết lập đa instance: [Triển khai production](deployment/overview.md) và [Triển khai cụm](cluster/overview.md)
- Tra cứu đầy đủ các trường cấu hình, biến môi trường và CLI: [Tài liệu tham khảo cấu hình](../../core/reference/configuration.md) và [Tài liệu tham khảo CLI](../../core/reference/cli.md)
- Định nghĩa mục cấu hình tùy chỉnh hoặc backend Store bên ngoài trong code: [Phát triển cấu hình ứng dụng](../../core/developing-apps/configuration-and-settings.md)
