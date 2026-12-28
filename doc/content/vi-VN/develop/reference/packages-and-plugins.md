---
title: Các gói lõi và plugin
metaDescription: "Mục lục đầy đủ các runtime, thư viện lõi, dialect cơ sở dữ liệu mã nguồn mở và thương mại, công cụ agent và CLI, bản mẫu ứng dụng, cùng các plugin chính thức bản Community, Professional và Enterprise kèm pluginPolicy và các plugin đã lỗi thời trong NocoBase 3."
---

Trang này lập mục lục các runtime, thư viện, dialect cơ sở dữ liệu, công cụ, bản mẫu ứng dụng và plugin chính thức của NocoBase 3 trên cả kho mã nguồn mở và kho thương mại. Đây là danh bạ năng lực chứ không phải danh sách phụ thuộc bắt buộc; tệp `package.json` và `pnpm-lock.yaml` của từng ứng dụng quyết định những gói nào được cài đặt. Xem [Đặc tả HTTP API](http-api.md) để biết các giao diện công khai và [Quản lý plugin](../plugins/delivery/build-and-publish.md) để bật, tắt và cập nhật plugin.

## Các phiên bản và chính sách cài đặt plugin

Mọi plugin chính thức đều khai báo phiên bản (`nocobase.edition`) và chính sách cài đặt (`nocobase.pluginPolicy`) trong `package.json`:

- **Phiên bản (Editions):**
  - `community` (bỏ qua trường này): khả dụng trong các bản mẫu Community, Professional và Enterprise.
  - `pro`: yêu cầu phiên bản Professional hoặc Enterprise.
  - `enterprise`: yêu cầu phiên bản Enterprise.
- **Chính sách cài đặt (`pluginPolicy`):**
  - `preinstall-and-enable`: khai báo trong `dependencies` cùng các điểm vào Client, Server và CLI đã xuất được đăng ký sẵn trong bản mẫu phiên bản tương ứng.
  - `preinstall-only`: cài sẵn trong `devDependencies` (mặc định chưa đăng ký) để các Agent Skills của plugin sẵn sàng sử dụng ngay; bật plugin bằng `pnpm nocobase plugin register <name>`.
  - `do-not-preinstall`: không đi kèm sẵn trong bản mẫu; cài đặt và đăng ký theo nhu cầu.
  - `deprecated`: chỉ giữ lại cho các ứng dụng hiện có; không khuyến nghị dùng cho ứng dụng mới.

Chỉ import từ gốc gói hoặc các subpath công khai được khai báo trong `package.json`, tuyệt đối không import từ đường dẫn nội bộ `src/` hay `dist/`. Giữ các gói phía server tách khỏi bundle phía client.

## Runtime ứng dụng, host và bản mẫu

| Gói | Phiên bản | Mục đích |
| --- | --- | --- |
| `@nocobase/app-client` | Community | Runtime React, route, menu, dịch vụ, bộ điều khiển gửi biểu mẫu và phần mở rộng client |
| `@nocobase/app-server` | Community | Runtime server, HTTP router, OpenAPI, cấu hình, bộ gửi thư, cơ chế lũy đẳng và tài nguyên |
| `@nocobase/app-cli` | Community | CLI ứng dụng (`pnpm nocobase`), lệnh lúc chạy, quản lý plugin, công cụ phát triển và build |
| `@nocobase/app-websocket` | Community | Hợp đồng WebSocket và bộ điều hợp Node server |
| `@nocobase/app-host` | Community | Runtime host độc lập cho ứng dụng NocoBase |
| `@nocobase/app-host-docker` | Community | Backend kích hoạt Docker cho App Host |
| `@nocobase/app-daemon` | Enterprise | NocoBase App Daemon độc lập cho các App Host được quản lý |
| `@nocobase/app-template-default` | Community | Bản mẫu ứng dụng mặc định với các năng lực Community tiêu chuẩn |
| `@nocobase/app-template-pro` | Professional | Bản mẫu ứng dụng kết hợp Default với các gói Professional |
| `@nocobase/app-template-enterprise` | Enterprise | Bản mẫu ứng dụng kết hợp Default với các gói Professional và Enterprise |

## Thư viện lõi

| Gói | Phiên bản | Mục đích |
| --- | --- | --- |
| `@nocobase/api-client` | Community | Trình khách HTTP dựa trên Fetch, hỗ trợ streaming và Repository từ xa |
| `@nocobase/audit` | Community | Sự kiện kiểm toán yêu cầu theo hướng khai báo, transport cấu hình được và đầu ra tệp JSON Lines |
| `@nocobase/authorization` | Community | Mô hình phân quyền, tập quyền, quyền truy cập bản ghi và phạm vi dữ liệu |
| `@nocobase/backup` | Community | Sao lưu và khôi phục cơ sở dữ liệu ứng dụng cùng tệp cục bộ |
| `@nocobase/caching` | Community | Giao diện và adapter bộ nhớ đệm (Cache) |
| `@nocobase/concurrency` | Community | Giao diện xử lý đồng thời nghiệp vụ, hợp đồng mutex và các lớp lỗi dùng chung |
| `@nocobase/config` | Community | Các provider cấu hình có thể kết hợp, bộ phân tích và cơ chế gộp |
| `@nocobase/db` | Community | Mô hình dữ liệu, truy vấn, Repository, migration, seed, giao dịch và chính sách dữ liệu |
| `@nocobase/document-extractor` | Community | Trích xuất văn bản tài liệu cục bộ cô lập trong worker |
| `@nocobase/drive` | Community | Trình quản lý lưu trữ tệp và các driver lưu trữ (`fs`, `s3`, `oss`, tùy chỉnh) |
| `@nocobase/i18n` | Community | Runtime đa ngôn ngữ dùng chung cho client và server |
| `@nocobase/jobs` | Community | Lập lịch tác vụ nền và tác vụ định kỳ |
| `@nocobase/lifecycle` | Community | Trạng thái bản ghi, chuyển trạng thái khai báo và hiệu ứng sau commit |
| `@nocobase/logging` | Community | Giao diện ghi nhật ký có cấu trúc, bộ định dạng và xoay vòng tệp |
| `@nocobase/mailer` | Community | Gửi email qua SMTP và Resend có kiểm soát giới hạn |
| `@nocobase/markdown-mermaid` | Community | Kết xuất Mermaid nạp trễ, thích ứng giao diện sáng/tối trong React Markdown |
| `@nocobase/message-broker` | Community | Xuất bản và đăng ký thông điệp độc lập với middleware |
| `@nocobase/queue` | Community | Hàng đợi (Queue) ứng dụng, producer và consumer |
| `@nocobase/realtime` | Community | Giao thức thời gian thực, trình khách trình duyệt và các topic server có phân quyền |
| `@nocobase/repository-input` | Community | Bộ dựng đầu vào bộ lọc và truy vấn Repository khả chuyển dùng chung giữa client và server |
| `@nocobase/secrets` | Community | Vòng khóa có phiên bản, dẫn xuất khóa theo mục đích và niêm phong AES-256-GCM |
| `@nocobase/service-provider` | Community | Service container, token có kiểu, DI và vòng đời provider |
| `@nocobase/session` | Community | Phiên làm việc và kho lưu trữ phiên có thể thay thế |
| `@nocobase/snowflake` | Community | Sinh ID phân tán Snowflake |
| `@nocobase/tar` | Community | Tạo, kiểm tra và giải nén an toàn các gói lưu trữ tar |
| `@nocobase/worker-thread` | Community | Thực thi tác vụ đơn lẻ cô lập trong một worker thread của Node.js |
| `@nocobase/app-daemon-protocol` | Enterprise | Giao thức truyền tải cho NocoBase App Daemon |
| `@nocobase/im-platform` | Professional | Khối nền tảng dùng chung cho các plugin nhắn tin tức thời: đăng nhập trong ứng dụng, danh tính tài khoản, access token, yêu cầu HTTP và tra cứu người nhận |
| `@nocobase/portal-metadata` | Enterprise | Xác thực manifest của portal và siêu dữ liệu đa ngôn ngữ dùng chung giữa Multi-portal và Deployment |

## Dialect cơ sở dữ liệu

`@nocobase/db` tích hợp với các hệ quản trị cơ sở dữ liệu thông qua tám gói dialect chính thức — năm gói mã nguồn mở và ba gói thương mại. Dialect là bộ điều hợp cơ sở dữ liệu được nạp khi cấu hình (không phải plugin ứng dụng). Xem [Kết nối và dialect cơ sở dữ liệu](../app/database/connections-and-dialects.md).

| Gói | Cơ sở dữ liệu | Phiên bản | Ghi chú |
| --- | --- | --- | --- |
| `@nocobase/db-sqlite` | SQLite | Community | Dialect phát triển cục bộ mặc định |
| `@nocobase/db-postgres` | PostgreSQL | Community | Mã nguồn mở |
| `@nocobase/db-mysql` | MySQL và MariaDB | Community | Mã nguồn mở |
| `@nocobase/db-mssql` | Microsoft SQL Server | Community | Mã nguồn mở |
| `@nocobase/db-oracle` | Oracle Database | Community | Mã nguồn mở |
| `@nocobase/db-dameng` | Dameng (DM) | Professional / Enterprise | Phân phối qua Pro registry; ở mức thử nghiệm cho đến khi được xác nhận trên phiên bản máy chủ Dameng đích |
| `@nocobase/db-kingbase` | KingbaseES | Professional / Enterprise | Phân phối qua Pro registry; chế độ tương thích PostgreSQL |
| `@nocobase/db-oceanbase` | OceanBase CE | Professional / Enterprise | Phân phối qua Pro registry; tenant tương thích MySQL |

## Các gói Agent và CLI từ xa

| Gói | Mục đích |
| --- | --- |
| `@nocobase/acp-bridge` | Kết nối các coding agent cục bộ qua Agent Client Protocol (ACP) |
| `@nocobase/agent-protocol` | Lược đồ giao thức truyền tải và mã lỗi dùng chung giữa ứng dụng, runner và CLI từ xa |
| `@nocobase/agent-runner` | Đăng ký máy với ứng dụng, nhận các lượt chạy agent trong hàng đợi và điều khiển coding agent cục bộ |
| `@nocobase/app-cli-client` | CLI nghiệp vụ mang thương hiệu riêng đăng nhập qua xác thực thiết bị trên trình duyệt và thực thi lệnh từ `/api/cli/manifest` |
| `@nocobase/app-cli-distribution` | Phân phối gói cài đặt CLI phía server và tiện ích cài đặt |
| `@nocobase/cli-envelope` | Hợp đồng vỏ JSON chuẩn `--json` dùng chung cho CLI và bộ kiểm tra phiên bản Node |

## Công cụ phát triển, kiểm thử và triển khai

| Gói | Phiên bản | Mục đích |
| --- | --- | --- |
| `@nocobase/app-skills` | Community | Agent Skills chính thức cho phát triển ứng dụng, phát triển plugin, nâng cấp và triển khai |
| `@nocobase/app-testing` | Community | Fixture kiểm thử ứng dụng, CLI và trang client trên các dialect cơ sở dữ liệu được hỗ trợ |
| `@nocobase/db-testing` | Community | Fixture cơ sở dữ liệu cô lập khả chuyển cho kiểm thử đơn vị và tích hợp |
| `@nocobase/db-testkit` | Community | Bộ kiểm thử tích hợp chuẩn dùng chung cho các dialect `@nocobase/db` |
| `@nocobase/dev-config` | Community | Cấu hình dùng chung cho TypeScript, Oxlint, ESLint, Prettier, Vitest và Vite |
| `@nocobase/create-app` | Community | Công cụ khởi tạo dự án ứng dụng (`pnpm create @nocobase/app@beta`) |
| `@nocobase/create-plugin` | Community | Công cụ khởi tạo plugin (`pnpm create @nocobase/plugin@beta`) |
| `@nocobase/app-installer` | Community | Cài đặt, nâng cấp và hoàn tác các gói ứng dụng đã build trên máy chủ |
| `@nocobase/typescript7` | Community | Bộ công cụ biên dịch TypeScript gốc phục vụ phát triển ứng dụng |
| `@nocobase/create-portal` | Enterprise | Khởi tạo một portal nghiệp vụ bên trong ứng dụng Multi-portal |
| `@nocobase/deploy-cli` | Enterprise | Lệnh xuất bản gói nội bộ dự án và triển khai ứng dụng |

## Các plugin Community chính thức

Kho mã nguồn mở cung cấp 29 plugin ứng dụng đang hoạt động (xếp theo thứ tự bảng chữ cái):

| Gói | Chính sách (`pluginPolicy`) | Mục đích |
| --- | --- | --- |
| `@nocobase/app-plugin-agents` | `preinstall-and-enable` | Agent, dịch vụ model, hội thoại, runner và phân phối gói CLI cùng runner |
| `@nocobase/app-plugin-api-keys` | `preinstall-and-enable` | API key hệ thống và cá nhân kèm phạm vi phân quyền và chính sách hết hạn |
| `@nocobase/app-plugin-approvals` | `preinstall-only` | Luồng phê duyệt với trường biểu mẫu tùy chỉnh, định nghĩa có phiên bản, trung tâm phê duyệt và bàn giao qua kho mã nguồn |
| `@nocobase/app-plugin-auth-ldap` | `do-not-preinstall` | Đăng nhập bằng tài khoản thư mục LDAP hoặc Microsoft Active Directory |
| `@nocobase/app-plugin-authentication` | `preinstall-and-enable` | Phương thức đăng nhập, phiên, khôi phục mật khẩu và bảo mật tài khoản |
| `@nocobase/app-plugin-authorization` | `preinstall-and-enable` | Vai trò, quyền nghiệp vụ, kiểm tra truy cập và giao diện quản lý phân quyền |
| `@nocobase/app-plugin-authz-default-access` | `preinstall-and-enable` | Phạm vi truy cập bản ghi mặc định cho các tài nguyên nghiệp vụ |
| `@nocobase/app-plugin-authz-restriction-rules` | `preinstall-and-enable` | Quy tắc hạn chế có điều kiện giúp thu hẹp phạm vi nhìn thấy bản ghi |
| `@nocobase/app-plugin-authz-sharing-rules` | `preinstall-and-enable` | Quy tắc chia sẻ bản ghi mở rộng phạm vi nhìn thấy giữa các thành viên |
| `@nocobase/app-plugin-concurrency` | `preinstall-and-enable` | Dịch vụ khóa đồng thời thuộc ứng dụng và mutex cục bộ trong tiến trình |
| `@nocobase/app-plugin-config` | `preinstall-and-enable` | Kho lưu trữ cấu hình lúc chạy trên cơ sở dữ liệu, đồng bộ giữa các instance và cài đặt giao diện hiển thị (Appearance) |
| `@nocobase/app-plugin-database-explorer` | `preinstall-and-enable` | Trình duyệt chỉ đọc cho kết nối cơ sở dữ liệu, collection, trường, chỉ mục và ràng buộc |
| `@nocobase/app-plugin-demo-mode` | `do-not-preinstall` | Tập dữ liệu demo cô lập, tài khoản khách tham quan, bảo vệ ghi, đặt lại theo lịch và mô phỏng model agent |
| `@nocobase/app-plugin-department` | `preinstall-and-enable` | Dịch vụ danh bạ phòng ban dùng chung, quản lý thành viên và các điểm mở rộng |
| `@nocobase/app-plugin-file` | `preinstall-and-enable` | File Repository, endpoint tải lên và URL nội dung ổn định |
| `@nocobase/app-plugin-foundation` | `preinstall-and-enable` | Danh mục plugin hiển thị các plugin đã cài đặt và đã đăng ký, phiên bản cùng lệnh quản lý |
| `@nocobase/app-plugin-i18n` | `preinstall-and-enable` | Tích hợp đa ngôn ngữ ứng dụng và chuyển đổi ngôn ngữ giao diện |
| `@nocobase/app-plugin-knowledge` | `preinstall-only` | Không gian tài liệu Markdown có phiên bản hỗ trợ tìm kiếm, lập chỉ mục vector, đề xuất chỉnh sửa, duyệt và xuất ảnh chụp |
| `@nocobase/app-plugin-mail` | `preinstall-only` | Hộp thư nhóm và cá nhân, gửi thư, đồng bộ tiếp nối và nhà cung cấp cắm thêm |
| `@nocobase/app-plugin-message-broker` | `preinstall-and-enable` | Outbox, inbox theo giao dịch và relay để xuất bản sự kiện và tiêu thụ lũy đẳng |
| `@nocobase/app-plugin-notification` | `preinstall-and-enable` | Loại thông báo, lưu trữ, runtime phân phối, nhật ký gửi và tùy chọn nhận cá nhân |
| `@nocobase/app-plugin-notification-in-app` | `preinstall-and-enable` | Kênh hộp thư trong ứng dụng có xác thực, trang hộp thư và lối tắt thông báo trên thanh tiêu đề |
| `@nocobase/app-plugin-notification-providers` | `preinstall-and-enable` | Các kênh và nhà cung cấp thông báo tích hợp sẵn (email, bot Feishu và DingTalk, SMS) |
| `@nocobase/app-plugin-notification-web-push` | `preinstall-and-enable` | Đăng ký và gửi thông báo đẩy Web Push cho trình duyệt và di động |
| `@nocobase/app-plugin-scheduler` | `preinstall-and-enable` | Tác vụ định kỳ khai báo bằng mã nguồn, lịch sử chạy và điều khiển bật hoặc tắt |
| `@nocobase/app-plugin-table-views` | `preinstall-only` | Tùy chỉnh hiển thị cột bảng cá nhân, độ rộng, sắp xếp, bộ lọc mặc định và xuất dữ liệu kèm cấu hình mặc định dùng chung |
| `@nocobase/app-plugin-template-print` | `preinstall-and-enable` | Kết xuất DOCX phía server và kiểm tra mẫu in cho các plugin NocoBase |
| `@nocobase/app-plugin-users` | `preinstall-and-enable` | Quản trị người dùng, hồ sơ, lời mời, gán vai trò và thu hồi phiên |
| `@nocobase/app-plugin-verification` | `do-not-preinstall` | Mã xác minh một lần, số điện thoại đã xác minh và xác minh danh tính tăng cường |

## Các plugin thương mại chính thức (Professional và Enterprise)

Kho thương mại cung cấp 19 plugin ứng dụng đang hoạt động (xếp theo thứ tự bảng chữ cái). Việc phân phối thực hiện qua Pro npm registry và tuân theo giấy phép thương mại tương ứng.

| Gói | Phiên bản tối thiểu | Chính sách (`pluginPolicy`) | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | Trình thiết kế trực tuyến, giao diện bước tùy chỉnh, kết nối ngoài, ủy quyền cá nhân, bàn giao, bỏ phiếu và Agent trực tuyến cho Phê duyệt |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | Transport kiểm toán vào cơ sở dữ liệu, trang quản lý nhật ký kiểm toán, xuất Excel và chính sách lưu trữ |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | Chia sẻ giá trị bộ nhớ đệm, bộ đếm và bộ lọc Bloom giữa các instance bằng Redis |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | Chẩn đoán mức độ sẵn sàng đa instance và Agent Skills cho cấu hình cụm |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | Backend Redis Mutex điều phối khóa và giới hạn đồng thời giữa các instance |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `preinstall-only` | Phần mở rộng bản Enterprise cho danh bạ phòng ban (`@nocobase/app-plugin-department`) |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | Quản lý nút runtime và instance ứng dụng, triển khai gói ứng dụng và xem lịch sử |
| `@nocobase/app-plugin-feishu` | `pro` | `preinstall-only` | Đăng nhập bằng Feishu hoặc Lark trên trình duyệt và trong ứng dụng khách, đồng thời gửi thông báo dạng tin nhắn trực tiếp |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | Nhà cung cấp danh tính OpenID Connect cho phép ứng dụng chính xác thực thành viên cho các ứng dụng kết nối |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | Backend Redis cho các tác vụ nền thông thường và tác vụ định kỳ giữa các instance |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | Điều phối vòng đời bản ghi cha chờ các nhánh điều kiện và quy trình con |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | Xuất bản và tiêu thụ thông điệp qua các exchange và queue RabbitMQ đã cấp phát sẵn |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | Quản lý các ứng dụng con mà thành viên có thể mở từ không gian làm việc chính |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | Quản lý các portal nghiệp vụ cô lập và chuyển đổi portal bên trong một ứng dụng duy nhất |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | Đăng nhập một lần (SSO) cho phép thành viên đăng nhập vào các ứng dụng con bằng tài khoản nền tảng |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | Backend hàng đợi Redis và BullMQ giữa các instance ứng dụng |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | Phân phối sự kiện thời gian thực qua Redis Pub/Sub giữa các instance ứng dụng |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | Cấp phát tự động Snowflake worker ID giữa các instance và chẩn đoán vận hành |
| `@nocobase/app-plugin-tenant-license` | `enterprise` | `preinstall-only` | Đồng bộ giấy phép khách thuê và áp dụng kiểm soát truy cập portal |

## Các plugin đã lỗi thời

Các plugin sau mang đánh dấu `nocobase.pluginPolicy: "deprecated"`. Các ứng dụng hiện có vẫn có thể tiếp tục sử dụng, nhưng ứng dụng mới nên dùng các gói thay thế được liệt kê tương ứng:

| Gói | Phiên bản | Trạng thái và gói thay thế khuyến nghị |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | Đã lỗi thời; dùng `@nocobase/app-plugin-department` cho ứng dụng mới |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | Đã lỗi thời; dùng `@nocobase/app-plugin-department` kèm tùy chọn `@nocobase/app-plugin-department-pro` cho ứng dụng mới |
| `@nocobase/app-plugin-approval` | `pro` | Plugin phê duyệt cũ gắn chặt với lifecycle đã lỗi thời; dùng `@nocobase/app-plugin-approvals` (và tùy chọn `@nocobase/app-plugin-approvals-pro`) cho ứng dụng mới |
| `@nocobase/app-plugin-task-center` | `pro` | Đã lỗi thời; không khuyến nghị cho ứng dụng mới (ứng dụng hiện có vẫn có thể tiếp tục dùng) |

## Đánh phiên bản và khởi tạo dự án

- Các gói được đánh phiên bản độc lập; chỉ riêng số phiên bản chính (major) không phân biệt NocoBase 2 hay 3. Luôn tái lập cài đặt từ `pnpm-lock.yaml` và kiểm tra đồng bộ `peerDependencies` trong quá trình nâng cấp.
- Tạo ứng dụng mới bằng `pnpm create @nocobase/app@beta` (`@nocobase/create-app`) và plugin mới bằng `pnpm create @nocobase/plugin@beta` (`@nocobase/create-plugin`); các ứng dụng Multi-portal bản Enterprise còn có thể khởi tạo portal nghiệp vụ bằng `@nocobase/create-portal`.
- Xem [Tham chiếu CLI](cli.md) cho các lệnh `plugin register`, `plugin unregister`, `plugin remove`, `plugin update`, `plugin inspect` và `plugin eject`, cùng [Thích ứng triển khai cụm](../app/deployment.md) để kết hợp Redis, RabbitMQ, Snowflake Worker và Cluster Readiness trong mô hình đa instance.

## Tài liệu liên quan

- Đăng ký, cập nhật, kiểm tra và tách mã nguồn plugin qua lệnh `pnpm nocobase`: [Tham chiếu CLI](cli.md)
- Cách plugin lắp ráp trên các điểm vào client, server, cơ sở dữ liệu và CLI: [Lắp ráp plugin](../framework/plugin-assembly.md)
- Kết hợp các plugin phân tán Enterprise cho triển khai đa instance: [Triển khai](../app/deployment.md)
