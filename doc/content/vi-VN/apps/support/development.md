---
title: "Tổng quan phát triển"
description: "Cấu trúc mã nguồn của NocoSupport, cách phát triển ứng dụng, các lệnh phổ biến, tài liệu API và những năng lực kế thừa từ nền tảng NocoBase 3."
---

NocoSupport là một ứng dụng NocoBase 3 hoàn chỉnh: được tạo từ mẫu ứng dụng NocoBase và xây dựng mô hình dữ liệu, dịch vụ, API cùng giao diện riêng trên nền tảng đó. Toàn bộ mã nguồn nằm trong [kho lưu trữ GitHub](https://github.com/nocobase/NocoSupport), và bạn có thể chỉnh sửa trực tiếp để thêm trường, trang, kênh hoặc năng lực Agent phục vụ nghiệp vụ của riêng mình. Để tải mã nguồn và khởi chạy cục bộ, xem [Bắt đầu](get-started.md#run-from-the-source-code).

**Các năng lực nền tảng mà NocoSupport sử dụng**

Các năng lực dùng chung như phân quyền, agent, kho tri thức, thông báo và tác vụ định kỳ đều đến từ NocoBase 3; NocoSupport không xây dựng lại chúng. Trước khi chỉnh sửa bất kỳ phần nào trong số này, hãy đọc tài liệu của plugin tương ứng.

| Từ NocoBase 3 | Mục đích sử dụng trong NocoSupport |
| --- | --- |
| Máy chủ ứng dụng, tầng cơ sở dữ liệu và dòng lệnh | Máy chủ, migration và dữ liệu seed, cấu hình, build và triển khai |
| Mẫu ứng dụng và thư viện thành phần giao diện | Bố cục, định tuyến, giao diện, trang đăng nhập và các thành phần dùng trên mọi trang |
| Xác thực, người dùng và API key | Đăng nhập cho đội của bạn và khách hàng, tài khoản thành viên và các tài khoản dịch vụ đứng sau truy cập API |
| Phân quyền (bộ quyền, quy tắc truy cập bản ghi) | Vai trò Agent và Supervisor, quyền bản ghi và quyền trường dữ liệu, quyền truy cập trang và trang thiết lập vai trò |
| Plugin Agents | Từng năng lực Agent trên ticket, trợ lý ticket, thư viện kỹ năng, dịch vụ model và mức sử dụng |
| Plugin knowledge | Trung tâm trợ giúp, không gian nội bộ và tài liệu ngoài |
| Plugin mail | Gửi và nhận email qua các hộp thư hỗ trợ |
| Các plugin thông báo | Hộp thư đến và Ticket push |
| Thư viện lifecycle | Các trạng thái và bước chuyển trạng thái của ticket và tác vụ |
| Plugin approvals | Luồng phê duyệt, bản ghi phê duyệt và thông báo liên quan |
| Tác vụ định kỳ | Kiểm tra email, nhắc nhở SLA, xử lý ticket chờ khách hàng, đồng bộ tài liệu ngoài, Insights hằng tuần |
| Plugin file và i18n | Tệp đính kèm và 12 ngôn ngữ giao diện |
| Plugin chế độ demo | Tạo mới, đặt lại và bảo vệ chỉ đọc cho dữ liệu của trang demo công khai |

**Các plugin cục bộ trong kho mã nguồn này**

Thư mục `packages/` chứa các plugin cục bộ đi kèm NocoSupport. Chúng chỉ cung cấp các năng lực dùng chung; phần nghiệp vụ hỗ trợ khách hàng được viết trực tiếp trong ứng dụng:

| Plugin | Chức năng |
| --- | --- |
| `app-plugin-connections` | Trang Connections và phần dùng chung cho mọi kết nối nền tảng |
| `app-plugin-messaging` | Phần dùng chung cho tính năng nhắn tin hai chiều với các nền tảng chat |
| `app-plugin-slack`, `-discord`, `-teams`, `-feishu`, `-whatsapp`, `-wechat` | Kết nối, nhắn tin và thông báo của từng nền tảng chat |
| `app-plugin-issue-tracking` | Phần dùng chung cho việc theo dõi các issue bên ngoài |
| `app-plugin-github`, `-linear`, `-jira`, `-nocobase-studio` | Kết nối, đọc và ghi cho từng nền tảng quản lý issue |

**Phát triển cùng coding agent**

Chúng tôi khuyến nghị giao việc chỉnh sửa mã nguồn cho một coding agent như Claude Code hoặc Codex. Tệp `AGENTS.md` ở thư mục gốc của kho mã nguồn là hướng dẫn phát triển viết riêng cho agent: nơi đặt mã nguồn, cách viết migration, quy tắc cho API và phân quyền, cùng những kiểm tra cần chạy sau mỗi thay đổi. Thư mục `.agents/rules/` ghi lại các quy ước và quyết định riêng của NocoSupport theo từng chủ đề như xử lý ticket, lượt chạy Agent, kênh tiếp nhận, issue ngoài, vòng đời trạng thái và dữ liệu mẫu; tệp `AGENTS.md` có bảng mục lục chỉ rõ cần đọc tệp nào khi chỉnh sửa từng phần. Lệnh `pnpm install` cũng đồng bộ các kỹ năng phát triển NocoBase 3 vào `.agents/skills/`.

Khi giao yêu cầu cho agent, bạn chỉ cần nêu rõ mục tiêu nghiệp vụ, ví dụ: "Thêm trường 'Phiên bản bị ảnh hưởng' vào ticket, hiển thị trường này trên trang ticket và trong danh sách, đồng thời để bước phân loại tính đến trường này." Agent sẽ dựa theo các hướng dẫn trên để xác định những nơi cần chỉnh sửa.

**Cấu trúc mã nguồn**

Mã nguồn riêng của NocoSupport chủ yếu nằm ở các vị trí sau:

```text
client/
  routes.ts                    Định tuyến và menu của mọi trang
  pages/support/               Các trang nghiệp vụ: ticket, khách hàng, tác vụ, phê duyệt, kênh, tri thức, Insights, Agent, cài đặt
  pages/portal/                Cổng khách hàng
  pages/help/                  Trung tâm trợ giúp công khai
  components/                  Các thành phần của ứng dụng; components/ui/ chứa thành phần cơ sở shadcn/ui, chỉ thêm qua CLI
  locales/                     Chuỗi giao diện, mỗi ngôn ngữ trong 12 ngôn ngữ có một tệp
server/
  support/                     Phần lõi nghiệp vụ: ticket, SLA, phân công, kênh, cổng khách hàng, báo cáo, dữ liệu mẫu và các thành phần khác
  providers/support*.ts        Các dịch vụ và vòng đời của chúng, cùng phần kết nối với từng plugin
  providers/support-agents/    Các năng lực của Agent: phân loại, gom nhóm cùng vấn đề, tìm hiểu, tóm tắt, bản nháp, tự động trả lời, dịch thuật, Insights, trợ lý ticket
  routes/support/              Các endpoint nghiệp vụ dưới /api; integration.ts là API dành cho hệ thống của khách hàng
  lifecycles/                  Định nghĩa chuyển đổi trạng thái cho ticket và tác vụ
approvals/support-request/     Luồng phê duyệt: trường dữ liệu, các bước, phân quyền và hành động sau khi quyết định
ai/skills/                     Tệp SKILL.md của các kỹ năng tích hợp sẵn
ai/evals/                      Bộ đánh giá của từng kỹ năng
cli/commands/                  Các lệnh riêng của ứng dụng: đánh giá và phát lại demo
database/main/migrations/      Các tệp migration cơ sở dữ liệu
database/main/seeds/           Dữ liệu khởi tạo: trạng thái ticket, dịch vụ, vai trò và phân quyền, v.v.
packages/                      Các plugin cục bộ
tests/                         Kiểm thử logic, kiểm thử thành phần và kiểm thử trình duyệt
```

Các thư mục này tuân theo cấu trúc chung của một ứng dụng NocoBase 3; xem [Cấu trúc dự án](../../core/developing-apps/project-structure.md). Để nắm cách viết trang, API, phân quyền và kiểm thử nói chung, xem [Tổng quan phát triển ứng dụng](../../core/developing-apps/overview.md).

**Các lệnh phổ biến**

| Lệnh | Tác dụng |
| --- | --- |
| `pnpm dev` | Khởi chạy server và client với hot reload; tự động chạy các migration đang chờ khi khởi động |
| `pnpm build` | Build vào thư mục `dist/`; thêm `--tar` để đóng gói luôn thành tệp nén phục vụ triển khai |
| `pnpm start` | Chạy bản đã build |
| `pnpm test` | Chạy các bài kiểm thử trong `tests/` |
| `pnpm typecheck` | Kiểm tra kiểu dữ liệu cho cả client và server |
| `pnpm lint` | Kiểm tra quy chuẩn mã nguồn (lint) |
| `pnpm nocobase db apply` | Chạy các migration và dữ liệu seed đang chờ mà không cần khởi động lại |
| `pnpm nocobase db sample` | Thêm dữ liệu mẫu vào hệ thống đã có |
| `pnpm nocobase app eval-triage --runs 3` | Chạy đánh giá cho một kỹ năng (gọi model thật); xem [Đánh giá](evaluations.md) |
| `pnpm nocobase --help` | Liệt kê tất cả các lệnh khác |

Với các thay đổi hằng ngày, bạn chỉ cần kiểm tra những tệp bị ảnh hưởng, ví dụ `pnpm exec vitest run tests/server/support-github.test.ts`. Lệnh `pnpm check` chạy toàn bộ các bước kiểm tra cùng lệnh build, phù hợp trước khi phát hành.

**Chạy kiểm thử trên PostgreSQL hoặc MySQL**

Các bài kiểm thử mặc định chạy trên SQLite, và các bài kiểm thử phía server đều vượt qua trên cả ba hệ quản trị cơ sở dữ liệu. Để chạy kiểm thử cơ sở dữ liệu trên máy chủ PostgreSQL hoặc MySQL, hãy đặt `NOCOBASE_TEST_DB_DIALECT` thành `postgres` hoặc `mysql`. Thông tin kết nối được đọc từ `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` và `PGDATABASE`, hoặc từ `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER` và `MYSQL_ADMIN_PASSWORD`.

**Tài liệu API và API key**

Mọi endpoint của NocoSupport đều được khai báo trong tài liệu API:

- Tài liệu OpenAPI: `<địa chỉ ứng dụng>/api/swagger`
- Trang Swagger tương tác: `<địa chỉ ứng dụng>/api/swagger/docs`, thường là `http://127.0.0.1:13000/main/api/swagger/docs` khi phát triển cục bộ

Các yêu cầu có thể dùng phiên đã đăng nhập hoặc gửi kèm `x-api-key` trong header của yêu cầu. Mỗi người tự quản lý key của mình tại **System settings › API keys**, và mỗi key sẽ gọi API với danh tính cùng quyền hạn của người tạo ra nó. API dành cho hệ thống của khách hàng là một bộ API riêng; xem [Truy cập API](api.md).

Khi thành công, API trả về `{ data }`, và khi gặp lỗi sẽ trả về một cấu trúc lỗi thống nhất.
