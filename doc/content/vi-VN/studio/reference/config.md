---
title: Tài liệu tham khảo cấu hình
metaDescription: Tài liệu tham khảo cấu trúc tệp config.yml và các biến môi trường ghi đè của Studio, bao gồm thiết lập ứng dụng, cơ sở dữ liệu, xác thực, email, Web Push, lưu trữ, bản xem trước lưu trữ cục bộ, sandbox HTML và tác vụ bảo trì.
---

Studio quản lý URL công khai, kết nối cơ sở dữ liệu, khóa mã hóa, thông báo, lưu trữ tệp, xem trước tệp HTML đính kèm trong sandbox và các chính sách bảo trì nền thông qua tệp `config.yml` trong thư mục triển khai cùng các biến môi trường tùy chọn. Hãy sử dụng trang này làm tài liệu tham khảo chính thức khi triển khai production và xử lý sự cố.

## Tệp cấu hình và biến môi trường

Khi triển khai bằng Docker, tệp `config.yml` từ thư mục triển khai trên máy chủ được gắn (mount) vào `/app/config.yml` bên trong container. Xem [Triển khai Studio](../setup/install.md) để trích xuất mẫu cấu hình mới nhất từ image của Studio.

- **Gộp vào các khối hiện có**: Thêm khóa mới vào đúng khối cấp cao tương ứng thay vì khai báo trùng lặp khóa trong cùng một tệp.
- **Không nội suy biến**: Giá trị trong `config.yml` là chuỗi nguyên văn — cú pháp `${NAME}` không được mở rộng. Hãy truyền thông tin nhạy cảm qua các biến môi trường được bảo vệ hoặc giới hạn quyền đọc đối với `config.yml`.
- **Áp dụng thay đổi**: Tạo lại container Studio sau khi chỉnh sửa cấu hình (ví dụ với Docker Compose):

```bash
docker compose up -d --force-recreate studio
```

### Ghi đè bằng biến môi trường

Các biến môi trường được hỗ trợ do nền tảng triển khai cung cấp sẽ ghi đè trường tương ứng trong `config.yml`. Những trường không có biến môi trường ánh xạ vẫn được cấu hình trong `config.yml`. Lưu ý rằng tệp `.env` của Docker Compose chỉ dùng để nội suy giá trị ngay trong chính tệp Compose — hãy truyền biến vào container một cách tường minh qua `services.studio.environment` hoặc `env_file`.

| Biến môi trường | Trường `config.yml` hoặc mục đích tương ứng |
| --- | --- |
| `APP_CONFIG_FILE` | Đường dẫn tệp cấu hình (mặc định của image: `/app/config.yml`) |
| `APP_BASE_PATH` | Đường dẫn gắn ứng dụng (mặc định của image: `/main`) |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Địa chỉ và cổng lắng nghe (mặc định của image: `0.0.0.0` / `13000`) |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`, định dạng `2:<new-key>,1:<old-key>` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | Thiết lập cơ sở dữ liệu chính `database.connections.main.*` |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## Ứng dụng và cơ sở dữ liệu

### URL ứng dụng, giao diện và bảo vệ yêu cầu

| Trường | Mô tả |
| --- | --- |
| `app.publicOrigin` | Origin truy cập bên ngoài trên trình duyệt, không kèm `/main` (ví dụ `https://studio.example.com`); dùng cho callback, liên kết trong email, Web Push và chính sách nhúng khung xem trước HTML |
| `app.sampleData` | Tạo dữ liệu mẫu khi thiết lập lần đầu; đặt thành `false` cho môi trường production sạch |
| `client.app.title` | Tiêu đề ứng dụng hiển thị trên giao diện; mọi cấu hình dưới `client` đều được gửi xuống trình duyệt nên tuyệt đối không lưu bí mật tại đây |
| `client.app.defaultColorScheme` / `defaultTheme` | Chế độ màu mặc định (`light` / `dark` / `system`) và bộ giao diện (theme) khi trình duyệt chưa lưu tùy chọn riêng |
| `i18n.defaultLocale` | Ngôn ngữ giao diện mặc định (ví dụ `zh-CN`); mặc định là tiếng Anh nếu bỏ trống |
| `api.bodyLimit` | Giới hạn kích thước thân yêu cầu API toàn cục (ví dụ `60mb`); mặc định tắt, tuy nhiên từng tuyến (route) riêng có thể áp giới hạn thấp hơn |
| `api.timeout` | Thời gian chờ tối đa của trình xử lý API (ví dụ `30s`); mặc định tắt và không bao giờ ngắt một phản hồi streaming đang hoạt động |
| `api.rateLimit` | Giới hạn tần suất yêu cầu (`max` và `window`, ví dụ `600` yêu cầu mỗi `1m`; `/api/healthz` được miễn trừ). Tính theo từng tiến trình và IP máy khách — cần lưu ý trường hợp dùng chung IP proxy phía sau reverse proxy |
| `snowflake.workerId` | ID worker dạng số nguyên duy nhất cho mỗi instance khi chạy đồng thời nhiều instance Studio (mặc định `0`) |

### Kết nối cơ sở dữ liệu

Khuyến nghị sử dụng **PostgreSQL** cho môi trường production (nên tắt JIT phía máy chủ; xem [Triển khai Studio](../setup/install.md)). Khi dùng thử nhanh trên máy cục bộ, bạn có thể dùng **SQLite** mặc định trong tệp mẫu. Studio cũng hỗ trợ **KingbaseES** (bắt buộc chạy ở chế độ tương thích PostgreSQL `DB_MODE=pg`, không phải chế độ Oracle, với `dialect: kingbase`), **Oracle** (`dialect: oracle` kèm `serviceName`) và **SQL Server** (`dialect: mssql`).

| Trường | Mô tả |
| --- | --- |
| `database.default` | Tên kết nối mặc định, thường là `main` |
| `database.connections.main.dialect` | Loại cơ sở dữ liệu: `postgres`, `sqlite`, `kingbase`, `oracle` hoặc `mssql` |
| `database.connections.main` | Tham số kết nối theo từng loại cơ sở dữ liệu: `host`, `port`, `database`, `schema`, `username`, `password` và `ssl` |
| `database.connections.main.schemaManagement` | Bắt buộc giữ nguyên là `managed` cho cơ sở dữ liệu chính của Studio |
| `database.connections.main.migrations.autoRun` | Đặt thành `true` để tự động chạy migration cơ sở dữ liệu khi khởi động |
| `database.connections.main.seeds.autoRun` | Đặt thành `true` để tự động chạy dữ liệu khởi tạo ban đầu khi khởi động |

### Khóa mã hóa chính và xoay vòng khóa

| Trường | Mô tả |
| --- | --- |
| `secrets.keys` | Danh sách các mục `{ version, key }` sắp xếp theo phiên bản giảm dần; mục đầu tiên là khóa chính đang hoạt động dùng để mã hóa mới và dẫn xuất phiên, các mục cũ hơn dùng để giải mã bản ghi đã có |

Tạo khóa thập lục phân 64 ký tự bằng lệnh `openssl rand -hex 32`. Luôn sao lưu đầy đủ danh sách `secrets.keys` — mất khóa sẽ khiến thông tin xác thực Git đã mã hóa, biến runtime và đăng ký Web Push không thể khôi phục.

**Cách xoay vòng khóa**: thêm khóa mới với số phiên bản lớn hơn lên đầu danh sách `secrets.keys` trong khi giữ các khóa cũ ở bên dưới, chạy `pnpm nocobase secrets rotate` để mã hóa lại dữ liệu cũ, và chỉ xóa các khóa cũ sau khi quá trình xoay vòng hoàn tất. Lưu ý rằng thay đổi khóa chính đang hoạt động sẽ vô hiệu hóa toàn bộ phiên đăng nhập hiện hành, yêu cầu thành viên đăng nhập lại.

## Xác thực, email và thông báo đẩy

| Trường | Mô tả |
| --- | --- |
| `users.initialAdmin` | `username`, `email` và `password` của quản trị viên khởi tạo; chỉ áp dụng khi bảng người dùng đang trống — chỉnh sửa về sau không đặt lại tài khoản đã tồn tại |
| `users.invitations.mailer` | Tên mailer dùng cho email mời thành viên; tự động dùng `mailers.default` nếu bỏ trống |
| `auth.emailAndPassword` | Đặt `enabled: true` để bật đăng nhập bằng email/mật khẩu; khi triển khai cho đội ngũ, nên đặt `disableSignUp: true` và `autoSignIn: false` |
| `auth.passwordReset` | Đặt `enabled: true` cho tính năng khôi phục mật khẩu, kèm `mailer` tùy chọn; yêu cầu có `app.publicOrigin` và một cấu hình `mailers` hoạt động |
| `auth.session.storeSessionInDatabase` | Đặt thành `true` để lưu bền vững phiên đăng nhập trong cơ sở dữ liệu |
| `mailers.default` / `mailers.<name>` | Cấu hình SMTP (`provider: smtp`, `host`, `port`, `secure`, `auth.user`, `auth.pass`, `from`) hoặc Resend (`provider: resend`, `apiKey`, `from`) |
| `notification.channels` | Khai báo các kênh thông báo: kênh tích hợp `type: in-app`, cùng các kênh tùy chọn `type: email`, `feishu-webhook` và `dingtalk-webhook`. Chỉ cấu hình `mailers` sẽ không tự động tạo kênh thông báo email |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | Khóa riêng VAPID P-256 dài 32 byte, địa chỉ liên hệ vận hành (`mailto:` hoặc `https://`) và proxy HTTP/HTTPS/SOCKS5 tùy chọn cho Web Push |

Để xem đầy đủ ví dụ chạy được cho SMTP, Resend và Web Push cùng các bước kiểm chứng, xem [Thông báo](../admin/notifications.md).

<span id="previews-and-release-artifacts"></span>

## Lưu trữ tệp và môi trường vận hành

### Lưu trữ tệp và artifact

| Trường | Mô tả |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | Ổ đĩa tải lên mặc định (mặc định là `local`) và driver ổ đĩa (`fs`, `s3`, `oss`) |
| `drive.disks.<name>.maxFileSizeMb` | Giới hạn kích thước mỗi tệp tải lên tính theo MiB cho từng ổ đĩa (số nguyên dương; mặc định `20`), áp dụng cho tệp đính kèm nhiệm vụ, bình luận và hội thoại |
| `agents.skills.disk` | Ổ đĩa lưu tệp skill (mặc định là `drive.default`); hãy sao chép thủ công `skills/blobs/` trước khi chuyển ổ đĩa |
| `releases.artifact` | Nơi lưu trữ artifact bản build phát hành (mặc định `/app/storage/releases/artifacts`, độc lập với `drive.default`); hỗ trợ tham chiếu đến ổ đĩa `fs` hoặc `s3` riêng tư |
| `releases.maxArtifactSizeMB` | Kích thước tối đa của một artifact bản build phát hành tính theo MiB (mặc định `256`) |

Xem [Cấu hình lưu trữ](storage.md) để tham khảo ví dụ từng driver và các bước chuyển đổi sang lưu trữ đối tượng.

### Bản xem trước và môi trường vận hành

| Trường | Mô tả |
| --- | --- |
| `releases.host.enabled` | Bật dịch vụ lưu trữ bản xem trước cục bộ |
| `releases.host.memoryBudget` | Ngân sách bộ nhớ cho điều phối tiếp nhận và khởi động nguội: `targetRatio` (mặc định `0.85`), `appMemoryMb` (mặc định `320`), `reserveMb` (mặc định `0`); `restartHeapRatio` kiểm soát việc thu hồi chủ động (mặc định `0.7`) |
| `releases.host.artifactRead` | Thời gian chờ tải artifact: `idleTimeoutMs` (mặc định `60000` ms) và `timeoutMs` (mặc định `600000` ms) |
| `releases.host.artifactWorker.timeoutMs` | Thời gian chờ tối đa của worker kiểm tra và giải nén tệp nén (mặc định `120000` ms) |
| `releases.host.maxActiveApps` | Giới hạn tùy chọn số ứng dụng chạy đồng thời (vẫn chịu ràng buộc bởi ngân sách bộ nhớ) |
| `releases.host.launchPrefix` | Tiền tố lệnh khởi chạy tiến trình xem trước, ví dụ chuyển sang người dùng hệ điều hành cô lập không có quyền đọc tệp cấu hình của Studio |
| `releases.docker` | Đặt `enabled: true` cho môi trường vận hành bằng Docker khi cần cổng vào cố định và cô lập bằng container |
| `studio.releases.previewPublicUrl` | Mẫu tên miền riêng cho ứng dụng xem trước, ví dụ `https://studio-preview.example.com/{appId}/` |
| `studio.releases.previewEnvironment` | Đặt thành `false` để bỏ qua việc tự động tạo môi trường xem trước mặc định khi khởi tạo |

Để xem hướng dẫn vận hành cho bản xem trước lưu trữ cục bộ và môi trường Docker, xem [Môi trường vận hành](../admin/environments.md).

<span id="html-file-previews"></span>

## Xem trước tệp HTML đính kèm trong sandbox

Các tệp `.html` và `.htm` tải lên nhiệm vụ, bình luận, hội thoại hoặc kho tri thức có thể xem trực tuyến ở cả hai chế độ **Page** và **Source** (tệp lớn hơn 10 MB chỉ cho phép tải xuống).

- **Chế độ tĩnh dự phòng mặc định**: Khi chưa thiết lập `studio.htmlPreview.origin`, Studio hiển thị HTML ở **chế độ tĩnh** — toàn bộ script bị tắt, chỉ cho phép CSS nội tuyến và phương tiện `data:`/`blob:`, đồng thời chặn điều hướng liên kết.
- **Origin sandbox riêng để chạy script**: Để cho phép nguyên mẫu tương tác hoặc báo cáo HTML thực thi script nội tuyến một cách an toàn mà vẫn cô lập hoàn toàn cookie đăng nhập, local storage và quyền truy cập API của Studio, hãy chỉ định một origin xem trước riêng có hostname khác với `app.publicOrigin` (khuyến nghị dùng tên miền gốc tách biệt như `https://preview.studio-usercontent.com`; chỉ nên dùng tên miền phụ dưới cùng tên miền gốc nếu không có cookie wildcard nào áp dụng cho tên miền cha):

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # Ghi đè qua STUDIO_HTML_PREVIEW_ORIGIN
    ticketTtlSeconds: 300                            # Thời hạn vé xem trước tính bằng giây (mặc định: 300)
    allowExternalResources: false                    # Ghi đè qua STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL
```

| Trường | Mặc định | Mô tả |
| --- | --- | --- |
| `studio.htmlPreview.origin` | Trống (chế độ tĩnh dự phòng) | Origin xem trước sandbox riêng (giao thức, hostname, cổng tùy chọn); hostname bắt buộc phải khác `app.publicOrigin` |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | Thời hạn tính bằng giây của vé xem trước có chữ ký dùng một lần. **Open in new tab** và **Copy link** chia sẻ URL tệp của Studio, cấp lại vé mới theo quyền của người xem mỗi lần mở |
| `studio.htmlPreview.allowExternalResources` | `false` | Khi là `true`, cho phép trang trong sandbox tải script, stylesheet, hình ảnh, phông chữ và phương tiện từ CDN ngoài qua `https:`. Tài nguyên `http:` thuần, yêu cầu mạng (`fetch`/XHR/WebSocket) và gửi biểu mẫu vẫn bị chặn |

### Yêu cầu cấu hình reverse proxy

Định tuyến tên miền xem trước riêng về cùng tiến trình máy chủ Studio theo hai nguyên tắc sau:

1. **Giữ nguyên header `Host` gốc** để Studio phân biệt yêu cầu xem trước với lưu lượng trang chính ngay tại biên.
2. **Proxy đường dẫn gốc và mọi đường dẫn con** — URL xem trước luôn được phục vụ tại gốc `GET /preview/<ticket>`, không có tiền tố `/main`. Trên hostname xem trước, Studio **chỉ phản hồi với `GET /preview/<ticket>`**; mọi đường dẫn khác và yêu cầu nâng cấp WebSocket đều trả về `404` và không bao giờ thiết lập cookie.

Ví dụ Nginx (giả sử Studio lắng nghe tại `127.0.0.1:13000`):

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## Bảo trì định kỳ và dịch vụ nền

### Lượt chạy agent, điều phối và ghi đè Git

| Trường | Mô tả |
| --- | --- |
| `studio.agents.queuedExpiryHours` | Thời hạn hết hiệu lực của nhiệm vụ đang xếp hàng chờ (mặc định `24` giờ; `0` là chờ vô thời hạn) |
| `studio.agents.managerIdleMinutes` | Ngưỡng thời gian nhàn rỗi để khôi phục agent điều phối (mặc định `15` phút; `0` là tắt tự động khôi phục) |
| `studio.agents.managerIdleSweepMinutes` | Chu kỳ kiểm tra các agent điều phối nhàn rỗi (mặc định `5` phút; phải là số dương) |
| `agents.runs.retentionDays` | Thời gian lưu giữ sự kiện lượt chạy đã hoàn tất và bản chụp prompt (mặc định `14` ngày; `0` là giữ vô thời hạn) |
| `agents.conversations.archivedRetentionDays` | Thời gian lưu giữ các hội thoại đã lưu trữ (mặc định `30` ngày; `0` là giữ vô thời hạn) |
| `studio.git.apiBaseUrls` | Ghi đè URL gốc REST API theo từng hostname cho các nền tảng Git tự triển khai; bỏ qua nếu đường dẫn mặc định hoạt động bình thường |

### Tác vụ nền, sự kiện thời gian thực và nhật ký

- **Tác vụ nền nội bộ (`jobs`)**: Mặc định dùng backend trong bộ nhớ đơn tiến trình (`memory`) đồng bộ với `storage/jobs` khi khởi động và tắt máy. Khi triển khai nhiều instance, bắt buộc chuyển sang Redis (`jobs.default: redis`, cấu hình `adapter: redis`, thông số kết nối và `namespace` dưới `jobs.backends.redis`, đồng thời bật lưu bền vững AOF/RDB trên Redis và đặt `maxmemory-policy` thành `noeviction`).
- **Phát sóng sự kiện thời gian thực (`realtime`)**: Mặc định phát sóng nội bộ trong tiến trình cho triển khai đơn instance. Khi triển khai nhiều instance, bắt buộc cấu hình `realtime.broker` (`adapter: redis`) dùng chung cùng một `namespace` trên tất cả các instance.
- **Nhật ký máy chủ (`logging`)**: Kiểm soát việc lưu nhật ký và phạm vi xuất chẩn đoán qua `logging.level` (mặc định `info`), `logging.file` (`enabled: true`, `retentionDays: 7`, `maxFileSizeMB: 10`, `maxTotalSizeMB: 500`), `logging.loggers.request.file.name` (mặc định `request`) và `logging.console` (`enabled`, `pretty`). Xem [Nhật ký chẩn đoán](../admin/logs.md) để biết chi tiết về xuất và che giấu thông tin nhạy cảm trong nhật ký.
