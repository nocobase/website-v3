---
title: Tham chiếu cấu hình
metaDescription: "Tài liệu tra cứu toàn bộ các mục cấu hình server trong bản mẫu mặc định NocoBase 3, các khóa kho lưu trữ và khóa cứng config.*, các khóa giao diện client.*, biến môi trường, ma trận năng lực runtime và các mã lỗi, mã cảnh báo CONFIG_*."
---

Trang này là bảng tra cứu cho bản mẫu mặc định của NocoBase 3 (`@nocobase/app-template-default`): các mục cấu hình tích hợp sẵn, thiết lập kho lưu trữ `config.*`, các khóa giao diện `client.*`, biến môi trường, năng lực theo từng runtime và mã lỗi/cảnh báo. Bạn có thể kiểm tra siêu dữ liệu thực tế của một ứng dụng đã cài đặt bằng `pnpm nocobase config manifest --json` và `pnpm nocobase config variables --json`.

| Mục tiêu của bạn | Tài liệu cần đọc |
| --- | --- |
| Sửa `config.yml`, biến môi trường và xoay vòng khóa khi triển khai | [Hướng dẫn sử dụng > Cấu hình](../../manual/operations/configuration.md) |
| Khai báo, đọc và mở cấu hình sửa được lúc chạy trên server | [Server > Cấu hình](../app/server/configuration.md) |
| Khai báo giá trị mặc định trong `client/config/` và đọc cấu hình hai kênh trên trình duyệt | [Client > Cấu hình](../app/client/configuration.md) |
| Đóng gói cấu hình hai phía không cần chỉnh bản mẫu, biến thể động và migration nâng cấp trong plugin | [Phát triển plugin > Mở rộng cấu hình](../plugins/extensions/configuration.md) |
| Xác định ranh giới cấu hình và chính sách lưu giữ khi gỡ cài đặt trong portal bản Enterprise | [Phát triển portal > Mở rộng cấu hình](../portal/extensions/configuration.md) |
| Hiểu mô hình gộp 5 lớp, bộ đối soát và đồng bộ cụm | [Framework > Nạp cấu hình](../framework/configuration-loading.md) |
| Tra cứu toàn bộ 29 mục tích hợp sẵn của bản mẫu, biến môi trường và mã lỗi | **Tham chiếu cấu hình (trang này)** |

## Kho cấu hình lúc chạy và khóa cứng (`config.*`)

Mục `config` được runtime tự động đăng ký qua `defineConfigStoreSettings` (`bootstrap: true`, luôn chỉ đọc); không khai báo lại nó trong `server/config/index.ts`. Giá trị mặc định là `database` khi `@nocobase/app-plugin-config` đã đăng ký và tồn tại kết nối cơ sở dữ liệu mặc định, nếu không sẽ rơi về `none`.

| Đường dẫn | Mặc định | Biến môi trường | Mục đích |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | Backend kho lưu trữ đang hoạt động: `database`, tên một kho khác đã đăng ký hoặc `none` (chuyển đổi vẫn giữ nguyên các dòng ở kho cũ) |
| `config.locked` | `[]` | — | Các đường dẫn ngăn cách bởi dấu chấm hoặc mẫu glob do người vận hành khóa cứng; các đường dẫn bị khóa chỉ đọc trên giao diện cài đặt và khi ghi vào `store` |
| `config.notifier.adapter` | `inProcess` | — | Tên bộ thông báo thay đổi giữa các instance (`inProcess` chỉ cục bộ; đăng ký adapter dùng chung cho cụm) |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | Chu kỳ kiểm tra dự phòng phiên bản cấu hình tính bằng mili giây (`0` để tắt polling) |
| `config.node.id` | Tự sinh | `APP_CONFIG_NODE_ID` | Định danh duy nhất của instance hiển thị trong `configNodes` và `config status` (1–100 ký tự khớp `[\w.:-]`) |

## Các mục cấu hình server tích hợp sẵn

Bản mẫu mặc định đăng ký 28 mục trong `server/config/index.ts` (tổng cộng 29 mục tính cả `config` tự động đăng ký):

| Mục | Pha bootstrap | Phạm vi ghi được lúc chạy | Mục đích |
| --- | --- | --- | --- |
| `config` | Có | Không | Backend kho cấu hình lúc chạy, khóa cứng đường dẫn, bộ thông báo thay đổi và đồng bộ đa instance |
| `server` | Có | Không | Địa chỉ lắng nghe HTTP `host` (`127.0.0.1`), `port` (`13000`) và `startLog` (`true`) |
| `database` | Có | Không | `default` (`main`) và dialect của `connections.<name>`, thông tin xác thực, pool và `schemaManagement` (`managed` / `external`) |
| `secrets` | Có | Không | `keys` (dạng có phiên bản `version:key`, khóa đang hoạt động đứng đầu) để niêm phong AES-256-GCM và dẫn xuất khóa mô-đun |
| `snowflake` | Có | Không | Snowflake số nguyên an toàn 53-bit gồm `workerId` (`0` đến `31`) và `epoch` |
| `app` | Không | Không | `publicOrigin` (nguồn gốc hướng trình duyệt không kèm đường dẫn gắn), `sampleData` và `testData` |
| `api` | Không | Ghi được (`restart`) | Giới hạn toàn cục `/api` gồm `bodyLimit`, `timeout` và `rateLimit` (`max`, `window`), mặc định tắt |
| `apiKeys` | Không | Ghi được (`live`) | `allowSameAsMe`, `personalMaxDays`, `personalDefaultDays`, `idleDisableDays` |
| `auth` | Không | Ghi được một phần | Bí mật xác thực, `emailAndPassword.disableSignUp`, `passwordReset.*`, các mục động `authenticators.*` |
| `authorization` | Không | Không | Tập quyền vai trò (`rootSet`, `defaultSet`) và tùy chọn plugin quy tắc dữ liệu |
| `session` | Không | Không | Bí mật phiên, cờ cookie và backend phiên (`memory`, `fs`, `redis`, `null`) |
| `users` | Không | Không | `initialAdmin` (`username`, `email`, `password`), chỉ áp dụng khi bảng người dùng đang trống |
| `client` | Không | Ghi được toàn bộ (`live`) | Giao diện hiển thị tiêm vào trình duyệt, lối vào cài đặt và tùy chọn bố cục (xem mục tiếp theo) |
| `i18n` | Không | `defaultLocale` (`live`) | Ngôn ngữ mặc định của ứng dụng (`en-US`) và các ngôn ngữ hỗ trợ |
| `spa` | Không | Không | `viteDevUrl` (URL proxy Vite dev; `false` hoặc `0` phục vụ trực tiếp tài nguyên đã build) |
| `logging` | Không | `level` (`live`); tùy chọn console và file (`restart`) | Mức log, định dạng console và xoay vòng tệp (`retentionDays`, `maxFileSizeMB`, `maxTotalSizeMB`) |
| `audit` | Không | `retentionDays` (`live`) | Transport kiểm toán, che ẩn bí mật và số ngày lưu trữ kiểm toán cơ sở dữ liệu bản Enterprise |
| `drive` | Không | `default` (`live`); `disks.*` (động, `live`; `local` được bảo vệ, chỉ đổi được `maxFileSizeMb`) | Ổ đĩa lưu trữ tệp (`fs`, `s3`, `oss` và các loại từ plugin) cùng ổ đĩa mặc định |
| `caching` | Không | Không | Nhà cung cấp mặc định cho namespace cache (trên bộ nhớ hoặc Redis bản Enterprise) |
| `concurrency` | Không | `default` (`live`) | Backend khóa đồng thời (`mutex` cục bộ hoặc Redis bản Enterprise) |
| `queue` | Không | Không | Backend hàng đợi (`inMemory` hoặc Redis bản Enterprise) và tùy chọn kênh |
| `jobs` | Không | Không | Backend bộ thực thi tác vụ nền (`memory` hoặc Redis bản Enterprise) và tùy chọn worker |
| `scheduler` | Không | Lưu giữ lịch sử (`live`); `jobs` / `autoPrune` (`restart`) | Lưu giữ lịch sử chạy tác vụ định kỳ, tự dọn dẹp và chuyển đổi bộ thực thi |
| `messageBroker` | Không | Không | Backend broker, ràng buộc logic, polling Outbox / Inbox và RabbitMQ bản Enterprise |
| `realtime` | Không | Không | Backend WebSocket, giới hạn kết nối, heartbeat và phát tán Redis bản Enterprise |
| `mailers` | Không | Mục động (`live`) | Dịch vụ gửi thư dùng chung (`default` và các mailer theo tên dùng cho thông báo và đặt lại mật khẩu) |
| `notification` | Không | `channels.*` (động, `live`) | Kênh thông báo (email, SMS, webhook, WeCom, Feishu/DingTalk và các kênh bản Pro) |
| `push` | Không | Không | Khóa VAPID và subject cho Web Push |
| `agents` | Không | Ghi được một phần | Giới hạn lượt chạy Agent trong ứng dụng, chính sách hội thoại, máy chủ MCP và xuất bản CLI |

> [!NOTE]
> Các plugin tùy chọn cài sẵn (như `mail` từ `@nocobase/app-plugin-mail`) tự động đăng ký khai báo `config` tích hợp sẵn khi được bật bằng `pnpm nocobase plugin register`; ứng dụng host chỉ cần tạo `server/config/<name>.ts` khi muốn tùy chỉnh giá trị mặc định hoặc quy tắc. Để xem chi tiết kết nối nhiều cơ sở dữ liệu, xem [Kết nối và dialect cơ sở dữ liệu](../app/database/connections-and-dialects.md).

## Giao diện hiển thị và điều hướng (`client.*`)

Được định nghĩa trong `server/config/client.ts`, tiêm vào HTML đầu vào và cho phép ghi `live` toàn bộ cùng với `i18n.defaultLocale` tại **System settings › Appearance** (`/settings/appearance`, `/api/config/appearance`). Xem [Giao diện hiển thị](../../manual/foundation/appearance.md).

| Khóa | Giá trị / định dạng hợp lệ | Mô tả |
| --- | --- | --- |
| `client.app.title` | Chuỗi không rỗng | Tiêu đề ứng dụng hiển thị trên thẻ trình duyệt và khung giao diện |
| `client.app.logo` | Đường dẫn / URL ảnh hoặc `{ light, dark, mark, markDark }` | Các biến thể logo thương hiệu; đường dẫn tương đối từ gốc (`/assets/...`), URL HTTP(S) hoặc tài nguyên tải lên (`/api/config/appearance/assets/<name>`) |
| `client.app.favicon` | Đường dẫn tương đối từ gốc, URL HTTP(S) hoặc ảnh nội tuyến | Biểu tượng thẻ trình duyệt |
| `client.app.watermark` | Đường dẫn / URL ảnh hoặc `''` (tắt); vẫn chấp nhận `true` / `false` cũ | Hình mờ nền; mặc định dùng hình mờ NocoBase khi chưa đặt |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | Chế độ màu mặc định khi người dùng chưa chọn |
| `client.app.defaultTheme` | ID bộ chủ đề từ `client/theme/theme-presets.ts` (ví dụ `default`, `compact`) | Bộ chủ đề mặc định khi người dùng chưa chọn |
| `client.systemSettings.entry` | `sidebar` (mặc định), `header`, `none` | Vị trí hiển thị lối vào System settings trong khung ứng dụng |
| `client.personalSettings.openMode` | `page` (mặc định), `dialog` | Mở Personal settings dưới dạng trang độc lập hoặc hộp thoại |
| `client.layout.sidebarVariant` | `sidebar` (mặc định), `floating`, `inset` | Biến thể khung chứa thanh bên |
| `client.layout.sidebarFooter` | `default`, `compact`, `false` hoặc `{ title, subtitle?, href? }` | Kiểu chân thanh bên; các trường văn bản tùy chỉnh có thể ghi trong bản Pro và Enterprise |

Các tệp điều hướng ở mức mã nguồn (`client/config/app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` và `systemSettings.enabled` trong `client/config/shell.ts`) không do `config.yml` điều khiển.

## Biến môi trường

Chạy `pnpm nocobase config env` để liệt kê mọi biến được ứng dụng hiện tại và các plugin đang bật nhận diện.

### Biến môi trường ánh xạ theo mục cấu hình

| Biến môi trường | Đường dẫn cấu hình |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` (kết nối bổ sung dùng `connectionEnvironment()`) |
| `SECRETS_KEYS` | `secrets.keys` (chuỗi `version:key` phân tách bằng dấu phẩy, khóa đang hoạt động đứng đầu) |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / danh sách CLI client của `auth` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` (miền hợp lệ `0` đến `31`) |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### Biến môi trường lúc chạy và lúc build

Các biến này được runtime hoặc chuỗi công cụ build đọc trực tiếp thay vì qua bảng ánh xạ `env` của một mục nghiệp vụ:

| Biến môi trường | Đọc vào thời điểm | Mô tả |
| --- | --- | --- |
| `APP_BASE_PATH` | Runtime server | Đường dẫn cơ sở gắn ứng dụng (ví dụ `/main` hoặc `/crm`); một bản build `dist/` chạy được dưới mọi đường dẫn gắn |
| `APP_CONFIG_FILE` | Runtime server | Ghi đè đường dẫn tới `config.yml` tương đối với thư mục gốc triển khai |
| `NOCOBASE_STRICT_STARTUP` | Runtime server | Khi `true`, tắt theo dõi tệp dev và thoát với mã khác 0 ngay lập tức nếu khởi động thất bại |
| `APP_STORAGE_DIR` | Runtime standalone | Ghi đè thư mục `storage/` mặc định cho dữ liệu standalone |
| `NOCOBASE_DEV_ISOLATED` | Runtime dev / kiểm thử | Khi `true`, bỏ qua các tệp `.env` và `.env.local` cục bộ, chỉ dùng môi trường truyền tường minh |
| `CDN_BASE_URL` | Lúc build (`pnpm build`) | Tiền tố tài nguyên HTTPS tuyệt đối kết thúc bằng `/` được nướng sẵn vào `base` của Vite; thay đổi giá trị này cần build lại |

## Ma trận năng lực theo runtime

| Năng lực | Server (`app.config`) | Client (`app.config` / `app.config.public`) | CLI (`pnpm nocobase config`) |
| --- | --- | --- | --- |
| Đọc giá trị | `app.config.get(path)` (đọc được cả thông tin xác thực chưa che ẩn) | `app.config.get()` (`config` client của plugin và host cùng `client.*` của shell, định kiểu qua `ClientAppConfig`) và `app.config.public.get()` (danh sách `public` cho phép từ server) | `config get <path> [--explain]`, `config list` (đã che ẩn bí mật) |
| Kiểm tra lớp cấu hình và siêu dữ liệu | `items()`, `layers()`, `provenance()`, `revisions()`, `status()`, `manifest()` | Không truy cập được các lớp hay quy tắc phía server | `config manifest`, `config env`, `config variables`, `config status` |
| Chỉnh sửa tệp triển khai (`config.yml`) | Không ghi tệp | Không ghi được | `config init`, `config set --target file`, `config unset --target file` |
| Chỉnh sửa kho lúc chạy (`store`) | Route mô-đun gọi `sectionSettings()`, `namedEntryConfig()`, hoặc cấp thấp `update()` / `planLeafPatch()` | Gián tiếp thông qua route được bảo vệ thuộc mô-đun (ví dụ `/api/config/appearance`) | `config set --target store`, `config unset --target store`, `config store export/import/clear` |
| Phản ứng với cập nhật trực tuyến | `subscribe(namespace, listener)` hoặc `read-on-use` | Tải lại HTML trang hoặc làm mới API mô-đun | Theo từng lần chạy lệnh (qua `AppCommand.withApp()`) |
| Kích hoạt điều phối khởi động lại | `app.config.requestRestart()` (cần `restartOrchestratorToken`) | Qua endpoint cài đặt của mô-đun | Thủ công hoặc qua trình quản lý tiến trình bên ngoài |

## Mã lỗi và mã cảnh báo

### Mã lỗi ghi, kiểm tra hợp lệ và API

Được `app.config.toApiError()` ánh xạ sang phản hồi `ApiError` chuẩn hoặc ném qua `ConfigStoreError`, `AppConfigInvalidError` và `ConfigRestartError`:

| Mã lỗi | Mã trạng thái HTTP | Nguyên nhân và cách khắc phục |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | Giá trị vi phạm quy tắc trường, kiểm tra chéo khi chuyển đổi hoặc `validate()`; sửa các đường dẫn liệt kê trong `metadata.paths` |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | Đường dẫn không khớp `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u`, vượt quá `300` ký tự hoặc dùng tên mục không hợp lệ |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | Đường dẫn không có `writable`, thuộc mục `bootstrap`, bị khóa cứng trong `config.locked` hoặc là trường phân biệt được bảo vệ |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | Kiểu dữ liệu không khớp với đường dẫn đích hoặc lược đồ trường |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | Ghi đối tượng ánh xạ vào một đường dẫn nằm ngoài `dynamicEntries` |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | Giá trị JSON đã tuần tự hóa vượt quá `64 KiB` (65,536 byte) |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | Kho lưu trữ đạt ngưỡng tối đa `2000` mục (`maxConfigStoreEntries`) |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | Cần niêm phong nhưng `secrets.keys` chưa sẵn sàng, hoặc kho khai báo `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` là `none` hoặc chưa đăng ký plugin kho lưu trữ; hãy sửa `config.yml` hoặc bật một kho lưu trữ |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | `expectedRevision` đã cũ sau một lượt ghi đồng thời hoặc migration; đọc lại và thử lại |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | Không thể kết nối cơ sở dữ liệu nền hoặc trung tâm cấu hình ngoài |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | Chưa đăng ký `restartOrchestratorToken`; hãy khởi động lại các instance bằng trình quản lý tiến trình |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | Không có thay đổi nào đang chờ khởi động lại và không truyền `force: true` |

### Mã cảnh báo khi khởi động, đối soát và vận hành

Được báo cáo bởi `app.config.status().warnings`, `pnpm nocobase config check` hoặc `pnpm nocobase config status`:

| Mã cảnh báo | Ý nghĩa và hành động xử lý |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | Một `ServiceProvider.register()` đã đọc mục có quy tắc `writable` trước khi kho được gắn; chuyển lệnh đọc sang `boot()` hoặc lúc chạy |
| `CONFIG_STORE_ORPHAN` | Mục lưu trong kho không có khai báo `writable` hợp lệ, trỏ vào mục bootstrap hoặc trúng nút không phải lá; tự động bỏ qua — dọn bằng `config unset --target store` |
| `CONFIG_STORE_UNSEALABLE` | Dòng niêm phong giải mã thất bại (`keyMismatch`, `corrupted` hoặc `plaintext` ngoài dự kiến); đã rơi về lớp thấp hơn — khôi phục đúng `secrets.keys` hoặc ghi đè lại |
| `CONFIG_NOTIFIER_LOCAL` | Phát hiện nhiều nút đang hoạt động khi vẫn dùng bộ thông báo cục bộ `inProcess`; cấu hình bộ thông báo dùng chung để đồng bộ tức thì |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` phát hiện kho cấu hình lúc chạy đang tắt hoặc không kết nối được |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | Lệnh `config set` của CLI phát hiện bị biến môi trường có ưu tiên cao hơn che phủ, hoặc trộn lẫn đường dẫn `file` và `store` trong cùng một lệnh |

## Tài liệu liên quan

- Thiết lập `config.yml` hằng ngày và xoay vòng khóa: [Sổ tay › Cấu hình ứng dụng](../../manual/operations/configuration.md)
- Cấu hình ứng dụng tùy chỉnh và route cài đặt được bảo vệ: [Máy chủ › Cấu hình](../app/server/configuration.md), [Client › Cấu hình](../app/client/configuration.md)
- Cấu hình plugin hai phía không cần chỉnh bản mẫu, biến thể động và migration nâng cấp: [Phát triển plugin › Mở rộng cấu hình](../plugins/extensions/configuration.md)
- Mô hình năm lớp, bộ đối soát và các token mở rộng: [Tải cấu hình](../framework/configuration-loading.md)
- Đầy đủ tùy chọn CLI: [Tham chiếu CLI](cli.md)
